import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

// Fast, high-availability Gemini model chain (automatically fails over on 503/429 high-demand spikes)
const MODEL_FALLBACK_CHAIN: Array<{ model: string; thinkingLevel: ThinkingLevel }> = [
  { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
  { model: 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
];

let cachedAiClient: GoogleGenAI | null = null;
let cachedTtsAiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (cachedAiClient) return cachedAiClient;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  cachedAiClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return cachedAiClient;
}

// Dedicated v1beta client for Gemini 3.8 TTS (speechMetadata & speechConfig require v1beta on SDK 3.x)
function getGeminiTtsClient(): GoogleGenAI {
  if (cachedTtsAiClient) return cachedTtsAiClient;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  cachedTtsAiClient = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return cachedTtsAiClient;
}

function isRetryableAiError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  const status = (err as { status?: number; code?: number })?.status ?? (err as { code?: number })?.code;
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504 || status === 404) {
    return true;
  }
  return (
    lower.includes('503') ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded') ||
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('not_found') ||
    lower.includes('deadline') ||
    lower.includes('timeout') ||
    lower.includes('fetch failed')
  );
}

function delayMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithFallback(
  ai: GoogleGenAI,
  params: {
    contents: Parameters<GoogleGenAI['models']['generateContent']>[0]['contents'];
    config?: Omit<NonNullable<Parameters<GoogleGenAI['models']['generateContent']>[0]['config']>, 'thinkingConfig'>;
  },
) {
  let lastError: unknown;
  // Two passes across the fallback chain with brief exponential backoff
  for (let attempt = 0; attempt < 2; attempt++) {
    for (const candidate of MODEL_FALLBACK_CHAIN) {
      try {
        return await ai.models.generateContent({
          model: candidate.model,
          contents: params.contents,
          config: {
            ...params.config,
            thinkingConfig: { thinkingLevel: candidate.thinkingLevel },
          },
        });
      } catch (err) {
        lastError = err;
        if (!isRetryableAiError(err)) {
          throw err;
        }
        await delayMs(attempt === 0 ? 350 : 900);
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error('AI service is temporarily unavailable.');
}

// High-end deep-reasoning model chain for accurate literary/multilingual translation & print-press Vision OCR
const HIGH_END_TRANSLATE_CHAIN: Array<{ model: string; thinkingLevel: ThinkingLevel }> = [
  { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.HIGH },
  { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.MEDIUM },
  { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
  { model: 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
];

// Dedicated MEDIUM-thinking Vision OCR chain so tiny below-baseline Indic subscript consonants
// (Telugu ottulu, Kannada vattu, Devanagari half-forms, Malayalam/Odia/Bengali conjuncts) are inspected carefully
const INDIC_VISION_OCR_CHAIN: Array<{ model: string; thinkingLevel: ThinkingLevel }> = [
  { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.MEDIUM },
  { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
  { model: 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
];

const INDIC_SUBSCRIPT_OCR_RULE =
  'CRITICAL INDIC CONJUNCT & SUBSCRIPT ACCURACY: Carefully zoom in visually on EVERY below-baseline subscript consonant, secondary consonant sign, geminate, and conjunct cluster — including Telugu ottulu/వత్తులు (e.g. ప్రభుత్వం, రాష్ట్రం, విద్యార్థులు, శ్రీ, లక్ష్మి, క్తి, స్త్రీ, క్క, త్త, న్న, మ్మ, ల్ల, య్య, వ్వ, ప్ప, స్స), Kannada vattu/ವತ್ತು (e.g. ಪ್ರಭುತ್ವ, ರಾಷ್ಟ್ರ, ವಿದ್ಯಾರ್ಥಿ, ಶ್ರೀ), Devanagari half-consonants/reph/rakar (क्ष, त्र, ज्ञ, श्र, प्र, स्त, द्व, क्त), Malayalam stacked conjuncts & chillu letters, and Bengali/Odia/Gujarati/Gurmukhi phala/conjuncts. NEVER omit the virama/halant (్ / ್ / ् / ് / ্ / ୍ / ્) or drop tiny subscript glyphs below the baseline! Always output strict canonical Unicode NFC logical order: BaseConsonant + Virama + SubscriptConsonant + VowelSign.';

async function generateIndicVisionOcr(
  ai: GoogleGenAI,
  params: {
    contents: Parameters<GoogleGenAI['models']['generateContent']>[0]['contents'];
    config?: Omit<NonNullable<Parameters<GoogleGenAI['models']['generateContent']>[0]['config']>, 'thinkingConfig'>;
  },
) {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    for (const candidate of INDIC_VISION_OCR_CHAIN) {
      try {
        return await ai.models.generateContent({
          model: candidate.model,
          contents: params.contents,
          config: {
            ...params.config,
            thinkingConfig: { thinkingLevel: candidate.thinkingLevel },
          },
        });
      } catch (err) {
        lastError = err;
        if (!isRetryableAiError(err)) {
          throw err;
        }
        await delayMs(attempt === 0 ? 350 : 900);
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error('AI Vision OCR service is temporarily unavailable.');
}

async function generateHighEndTranslation(
  ai: GoogleGenAI,
  params: {
    contents: Parameters<GoogleGenAI['models']['generateContent']>[0]['contents'];
    config?: Omit<NonNullable<Parameters<GoogleGenAI['models']['generateContent']>[0]['config']>, 'thinkingConfig'>;
  },
) {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    for (const candidate of HIGH_END_TRANSLATE_CHAIN) {
      try {
        return await ai.models.generateContent({
          model: candidate.model,
          contents: params.contents,
          config: {
            ...params.config,
            thinkingConfig: { thinkingLevel: candidate.thinkingLevel },
          },
        });
      } catch (err) {
        lastError = err;
        if (!isRetryableAiError(err)) {
          throw err;
        }
        await delayMs(attempt === 0 ? 400 : 1000);
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error('High-end translation engine is temporarily unavailable.');
}

function parseJsonSafe<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4) return true;
    const [a, b] = parts;
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::' || lower.startsWith('fe80:') || lower.startsWith('fc') || lower.startsWith('fd')) {
      return true;
    }
    if (lower.startsWith('::ffff:')) {
      return isPrivateIp(lower.replace('::ffff:', ''));
    }
    return false;
  }
  return true;
}

function normalizeCloudPdfUrl(rawUrl: string): string {
  const parsed = new URL(rawUrl.trim());
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS URLs are supported.');
  }

  // Google Drive: https://drive.google.com/file/d/<FILE_ID>/view...
  if (parsed.hostname === 'drive.google.com') {
    const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileMatch) {
      return `https://drive.google.com/uc?export=download&id=${fileMatch[1]}`;
    }
    const idParam = parsed.searchParams.get('id');
    if (idParam && /^[a-zA-Z0-9_-]+$/.test(idParam)) {
      return `https://drive.google.com/uc?export=download&id=${idParam}`;
    }
  }

  // Dropbox: convert ?dl=0 to ?dl=1
  if (parsed.hostname === 'www.dropbox.com' || parsed.hostname === 'dropbox.com') {
    parsed.searchParams.set('dl', '1');
    return parsed.toString();
  }

  return parsed.toString();
}

async function assertSafePublicUrl(urlString: string): Promise<URL> {
  const parsed = new URL(urlString);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP/HTTPS URLs are permitted.');
  }
  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('Local or internal hostnames are not permitted.');
  }

  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) {
      throw new Error('Private or loopback IP addresses are not permitted.');
    }
    return parsed;
  }

  const resolved = await dns.lookup(hostname, { all: true });
  if (!resolved.length) {
    throw new Error('Could not resolve hostname.');
  }
  for (const entry of resolved) {
    if (isPrivateIp(entry.address)) {
      throw new Error('Target host resolves to a restricted network address.');
    }
  }
  return parsed;
}

function stripDataUrlPrefix(input: string): { mimeType: string; data: string } {
  const match = input.match(/^data:([^;]+);base64,(.+)$/);
  if (match) {
    return { mimeType: match[1], data: match[2] };
  }
  return { mimeType: 'image/jpeg', data: input };
}

function sendApiError(res: Response, error: unknown, fallback = 'Request failed') {
  let message = error instanceof Error ? error.message : fallback;
  try {
    const parsed = JSON.parse(message) as { error?: { message?: string; code?: number } };
    if (parsed?.error?.message) {
      message = parsed.error.message;
    }
  } catch {
    // plain string message
  }
  const lower = message.toLowerCase();
  const status =
    message.includes('GEMINI_API_KEY') || lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand')
      ? 503
      : lower.includes('429') || lower.includes('resource_exhausted')
        ? 429
        : lower.includes('permission_denied') || lower.includes('403')
          ? 403
          : 500;
  res.status(status).json({ error: message });
}

async function startServer() {
  const app = express();
  app.use((_req: Request, res: Response, next) => {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    next();
  });
  app.use(express.json({ limit: '40mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Serve static, crawler-friendly Privacy Policy, Terms & Conditions, Support, and Developer About HTML directly (200 OK)
  const serveStaticLegalHtml = (
    filename: 'privacy-policy.html' | 'terms-and-conditions.html' | 'support.html' | 'about.html',
  ) => (_req: Request, res: Response) => {
    const filePath =
      process.env.NODE_ENV === 'production'
        ? path.resolve(__dirname, 'dist', filename)
        : path.resolve(__dirname, 'public', filename);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(filePath);
  };
  app.get(
    ['/privacy-policy', '/privacy-policy/', '/privacy-policy.html', '/privacy', '/privacy/', '/privacy.html'],
    serveStaticLegalHtml('privacy-policy.html'),
  );
  app.get(
    ['/terms-and-conditions', '/terms-and-conditions/', '/terms-and-conditions.html', '/terms', '/terms/', '/terms.html'],
    serveStaticLegalHtml('terms-and-conditions.html'),
  );
  app.get(
    ['/support', '/support/', '/support.html', '/help', '/help/', '/help.html'],
    serveStaticLegalHtml('support.html'),
  );
  app.get(
    ['/about', '/about/', '/about.html', '/developer', '/developer/', '/developer.html'],
    serveStaticLegalHtml('about.html'),
  );

  // Serve /app-ads.txt and /ads.txt directly as plain UTF-8 text (200 OK) for Google AdMob & AdSense crawlers
  const serveStaticPlainTxt = (filename: 'app-ads.txt' | 'ads.txt') => (_req: Request, res: Response) => {
    const filePath =
      process.env.NODE_ENV === 'production'
        ? path.resolve(__dirname, 'dist', filename)
        : path.resolve(__dirname, 'public', filename);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(filePath);
  };
  app.get('/app-ads.txt', serveStaticPlainTxt('app-ads.txt'));
  app.get('/ads.txt', serveStaticPlainTxt('ads.txt'));
  app.get('/llms.txt', (_req: Request, res: Response) => {
    const filePath =
      process.env.NODE_ENV === 'production'
        ? path.resolve(__dirname, 'dist', 'llms.txt')
        : path.resolve(__dirname, 'public', 'llms.txt');
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(filePath);
  });
  app.use(
    '/demo',
    express.static(
      process.env.NODE_ENV === 'production'
        ? path.resolve(__dirname, 'dist', 'demo')
        : path.resolve(__dirname, 'public', 'demo'),
      { maxAge: '1d' },
    ),
  );

  // Serve standalone Asta Chamma Web Game directly at /astachamma and /astachamma/
  const astachammaDir =
    process.env.NODE_ENV === 'production'
      ? path.resolve(__dirname, 'dist', 'astachamma')
      : path.resolve(__dirname, 'public', 'astachamma');
  app.use('/astachamma/assets', express.static(path.join(astachammaDir, 'assets'), { maxAge: '30d', immutable: true }));
  app.get(['/astachamma', '/astachamma/', '/astachamma/index.html'], (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.sendFile(path.join(astachammaDir, 'index.html'));
  });
  app.get(['/astachamma/join', '/astachamma/join/', '/astachamma/join.html'], (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.sendFile(path.join(astachammaDir, 'join.html'));
  });
  app.get(
    ['/astachamma/privacy-policy', '/astachamma/privacy-policy/', '/astachamma/privacy-policy.html'],
    (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.sendFile(path.join(astachammaDir, 'privacy-policy.html'));
    },
  );

  // Server-side Admin Verification (Firebase ID Token or Google OAuth2 Access Token bound to this app)
  const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'sreenu8389@gmail.com').trim().toLowerCase();
  const firebaseWebConfig = (() => {
    try {
      const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
      if (!fs.existsSync(cfgPath)) return { apiKey: '', oAuthClientId: '' };
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as {
        apiKey?: string;
        oAuthClientId?: string;
      };
      return {
        apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '',
        oAuthClientId: typeof parsed.oAuthClientId === 'string' ? parsed.oAuthClientId.trim() : '',
      };
    } catch {
      return { apiKey: '', oAuthClientId: '' };
    }
  })();

  const verifiedAdminTokenCache = new Map<string, { email: string; expiresAtMs: number }>();

  async function verifyAdminBearerToken(
    token: string,
    authHint?: string,
  ): Promise<{ ok: boolean; status: number; error?: string; email?: string }> {
    const cleanToken = token.trim();
    if (!cleanToken || cleanToken.length > 4096) {
      return { ok: false, status: 401, error: 'Admin authentication token is missing or invalid.' };
    }

    const tokenHash = crypto.createHash('sha256').update(cleanToken).digest('hex');
    const cached = verifiedAdminTokenCache.get(tokenHash);
    if (cached && Date.now() < cached.expiresAtMs) {
      return { ok: true, status: 200, email: cached.email };
    }

    const tryFirebaseIdToken = async (): Promise<{
      verified: boolean;
      email?: string;
      emailVerified?: boolean;
    }> => {
      if (!firebaseWebConfig.apiKey) return { verified: false };
      try {
        const resp = await fetch(
          `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseWebConfig.apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken: cleanToken }),
          },
        );
        if (!resp.ok) return { verified: false };
        const data = (await resp.json()) as {
          users?: Array<{ email?: string; emailVerified?: boolean }>;
        };
        const u = data.users?.[0];
        if (!u?.email) return { verified: false };
        return {
          verified: true,
          email: u.email.trim().toLowerCase(),
          emailVerified: Boolean(u.emailVerified),
        };
      } catch {
        return { verified: false };
      }
    };

    const tryGoogleOAuthAccessToken = async (): Promise<{
      verified: boolean;
      email?: string;
      emailVerified?: boolean;
    }> => {
      try {
        const resp = await fetch(
          `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(cleanToken)}`,
        );
        if (!resp.ok) return { verified: false };
        const info = (await resp.json()) as {
          email?: string;
          email_verified?: string | boolean;
          aud?: string;
          azp?: string;
          exp?: string;
        };
        if (!info.email) return { verified: false };
        if (firebaseWebConfig.oAuthClientId) {
          const matchesClient =
            info.aud === firebaseWebConfig.oAuthClientId ||
            info.azp === firebaseWebConfig.oAuthClientId;
          if (!matchesClient) return { verified: false };
        }
        return {
          verified: true,
          email: info.email.trim().toLowerCase(),
          emailVerified: info.email_verified === true || info.email_verified === 'true',
        };
      } catch {
        return { verified: false };
      }
    };

    const checks =
      authHint === 'google-oauth'
        ? [tryGoogleOAuthAccessToken, tryFirebaseIdToken]
        : [tryFirebaseIdToken, tryGoogleOAuthAccessToken];

    for (const check of checks) {
      const result = await check();
      if (!result.verified) continue;
      if (!result.emailVerified || result.email !== ADMIN_EMAIL) {
        return {
          ok: false,
          status: 403,
          error: 'Admin access is restricted to the authorized publisher account.',
        };
      }
      if (verifiedAdminTokenCache.size > 64) {
        verifiedAdminTokenCache.clear();
      }
      verifiedAdminTokenCache.set(tokenHash, {
        email: result.email,
        expiresAtMs: Date.now() + 60_000,
      });
      return { ok: true, status: 200, email: result.email };
    }

    return {
      ok: false,
      status: 401,
      error: 'Admin session expired or invalid. Please verify your admin Google sign-in.',
    };
  }

  const requireAdminAuth = async (req: Request, res: Response, next: () => void) => {
    const authHeader = String(req.headers.authorization || '');
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      res.status(401).json({ error: 'Admin sign-in is required to access release assets.' });
      return;
    }
    const authHint = String(req.headers['x-auth-type'] || '').trim().toLowerCase();
    const verdict = await verifyAdminBearerToken(match[1], authHint);
    if (!verdict.ok) {
      res.status(verdict.status).json({ error: verdict.error || 'Unauthorized.' });
      return;
    }
    next();
  };

  // Download pre-built Admin Release Bundles (strictly admin-authenticated & path-confined)
  // Supports 8 MB chunked streaming so >32 MB bundles (with all Indian OCR + TTS models) never hit Cloud Run's 32 MB response cap.
  const HOSTING_ZIP_CHUNK_BYTES = 8 * 1024 * 1024;
  const HOSTING_BUNDLE_DIR = path.resolve(__dirname, 'hosting-bundle');
  const STORE_ASSETS_DIR = path.resolve(__dirname, 'store-assets');

  const resolveConfinedFile = (baseDir: string, filename: string): string | null => {
    const resolved = path.resolve(baseDir, filename);
    if (!resolved.startsWith(baseDir + path.sep)) return null;
    return resolved;
  };

  const getHostingZipPath = () =>
    resolveConfinedFile(HOSTING_BUNDLE_DIR, 'docflow-firebase-hosting.zip');
  const getChromeExtZipPath = () =>
    resolveConfinedFile(HOSTING_BUNDLE_DIR, '123pdfworld-chrome-extension.zip');
  const getStoreAssetsZipPath = () =>
    resolveConfinedFile(HOSTING_BUNDLE_DIR, '123pdfworld-store-assets.zip');

  // Runtime integrity guard: guarantees docflow-firebase-hosting.zip ALWAYS contains
  // firebase.json, .firebaserc, firestore.rules at the ZIP root and site files under dist/.
  let lastValidatedHostingSig: string | null = null;
  let hostingRepairInFlight: Promise<string | null> | null = null;

  const ensureValidHostingZip = async (): Promise<string | null> => {
    const zipPath = getHostingZipPath();
    if (!zipPath || !fs.existsSync(zipPath)) return null;
    const stat = fs.statSync(zipPath);
    const sig = `${stat.size}:${stat.mtimeMs}`;
    if (sig === lastValidatedHostingSig) return zipPath;
    if (hostingRepairInFlight) return hostingRepairInFlight;

    hostingRepairInFlight = (async () => {
      try {
        const raw = await fs.promises.readFile(zipPath);
        const existing = await JSZip.loadAsync(raw);
        const hasFirebaseJson = Boolean(existing.file('firebase.json'));
        const hasFirebaseRc = Boolean(existing.file('.firebaserc'));
        const hasRules = Boolean(existing.file('firestore.rules'));
        const hasDistIndex = Boolean(existing.file('dist/index.html'));

        if (hasFirebaseJson && hasFirebaseRc && hasRules && hasDistIndex) {
          lastValidatedHostingSig = sig;
          return zipPath;
        }

        // Auto-repair ZIP in place so firebase deploy never fails with "could not locate firebase.json"
        const repaired = new JSZip();
        const rootConfigs = ['firebase.json', '.firebaserc', 'firestore.rules'];
        for (const cfg of rootConfigs) {
          const cfgPath = path.resolve(__dirname, cfg);
          if (fs.existsSync(cfgPath)) {
            repaired.file(cfg, await fs.promises.readFile(cfgPath));
          }
        }

        const alreadyHasDistPrefix = Boolean(existing.file('dist/index.html'));
        const entries = Object.values(existing.files);
        for (const entry of entries) {
          if (entry.dir) continue;
          const cleanName = entry.name.replace(/^\/+/, '');
          if (rootConfigs.includes(cleanName)) continue;
          const targetName = alreadyHasDistPrefix
            ? cleanName
            : cleanName.startsWith('dist/')
              ? cleanName
              : `dist/${cleanName}`;
          if (
            targetName.startsWith('dist/src/assets/') ||
            (targetName.startsWith('dist/assets/aistudio/') && targetName.toLowerCase().endsWith('.pdf'))
          ) {
            continue;
          }
          const data = await entry.async('nodebuffer');
          repaired.file(targetName, data);
        }

        const outBuf = await repaired.generateAsync({
          type: 'nodebuffer',
          compression: 'DEFLATE',
          compressionOptions: { level: 9 },
        });
        const tmpPath = `${zipPath}.tmp`;
        await fs.promises.writeFile(tmpPath, outBuf);
        await fs.promises.rename(tmpPath, zipPath);
        const newStat = fs.statSync(zipPath);
        lastValidatedHostingSig = `${newStat.size}:${newStat.mtimeMs}`;
        console.log(
          `[HostingBundle] Auto-repaired docflow-firebase-hosting.zip with firebase.json, .firebaserc, firestore.rules (${(newStat.size / (1024 * 1024)).toFixed(2)} MB)`,
        );
        return zipPath;
      } catch (err) {
        console.error('[HostingBundle] Integrity check failed:', err);
        return zipPath;
      } finally {
        hostingRepairInFlight = null;
      }
    })();

    return hostingRepairInFlight;
  };

  // Direct download allowlist for individual store graphic PNGs & Partner Center listing CSV
  const ALLOWED_STORE_ASSETS = new Set([
    'workspace-icon-32x32.png',
    'workspace-icon-48x48.png',
    'workspace-icon-96x96.png',
    'store-icon-128x128.png',
    'ms-store-logo-300x300.png',
    'ms-store-logo-1080x1080.png',
    'workspace-card-banner-220x140.png',
    'small-promo-tile-440x280.png',
    'marquee-promo-tile-1400x560.png',
    'screenshot-1-workspace-1280x800.png',
    'screenshot-2-editor-esign-1280x800.png',
    'screenshot-3-organize-compress-1280x800.png',
    'Store_listing_123PDFWORLD-READER_filled.csv',
  ]);

  // Admin Downloads Catalog: lists real file sizes, modified dates, and availability for admin-only release packages
  app.get('/api/admin/downloads/catalog', requireAdminAuth, async (_req: Request, res: Response) => {
    const validatedHostingZipPath = await ensureValidHostingZip();
    const inspectBundle = (
      id: string,
      title: string,
      description: string,
      filename: string,
      filePath: string | null,
      endpoint: string,
      chunked: boolean,
      category: 'hosting' | 'extension' | 'store',
    ) => {
      const exists = Boolean(filePath && fs.existsSync(filePath));
      const stat = exists && filePath ? fs.statSync(filePath) : null;
      return {
        id,
        title,
        description,
        filename,
        category,
        endpoint,
        chunked,
        available: exists,
        size: stat?.size ?? 0,
        updatedAtMs: stat ? stat.mtimeMs : null,
      };
    };

    const bundles = [
      inspectBundle(
        'firebase-hosting',
        'Firebase Hosting Production Bundle',
        'Complete compiled web app (dist/), firebase.json, .firebaserc, and firestore.rules ready for Firebase Hosting deployment.',
        'docflow-firebase-hosting.zip',
        validatedHostingZipPath,
        '/api/download-hosting-zip',
        true,
        'hosting',
      ),
      inspectBundle(
        'chrome-extension',
        'Chrome Web Store Extension Package (MV3)',
        'Standalone Manifest V3 Chrome & Edge Offline PDF Reader extension bundle with offline OCR and TTS engines.',
        '123pdfworld-chrome-extension.zip',
        getChromeExtZipPath(),
        '/api/download-chrome-extension-zip',
        true,
        'extension',
      ),
      inspectBundle(
        'store-assets',
        'Store Listing Graphics & Metadata Pack',
        'All Chrome Web Store, Google Workspace Marketplace, and Microsoft Store icons, promo tiles, screenshots, and listing CSV.',
        '123pdfworld-store-assets.zip',
        getStoreAssetsZipPath(),
        '/api/download-store-assets-zip',
        false,
        'store',
      ),
    ];

    const storeAssets = Array.from(ALLOWED_STORE_ASSETS).map((filename) => {
      const assetPath = resolveConfinedFile(STORE_ASSETS_DIR, filename);
      const exists = Boolean(assetPath && fs.existsSync(assetPath));
      const stat = exists && assetPath ? fs.statSync(assetPath) : null;
      return {
        filename,
        endpoint: `/api/store-asset/${encodeURIComponent(filename)}`,
        kind: filename.endsWith('.csv') ? 'csv' : 'png',
        available: exists,
        size: stat?.size ?? 0,
        updatedAtMs: stat ? stat.mtimeMs : null,
      };
    });

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      adminEmail: ADMIN_EMAIL,
      bundles,
      storeAssets,
    });
  });

  app.get('/api/download-hosting-zip/meta', requireAdminAuth, async (_req: Request, res: Response) => {
    const zipPath = await ensureValidHostingZip();
    if (!zipPath || !fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Hosting bundle ZIP not found.' });
      return;
    }
    const stat = fs.statSync(zipPath);
    const chunks = Math.max(1, Math.ceil(stat.size / HOSTING_ZIP_CHUNK_BYTES));
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      filename: 'docflow-firebase-hosting.zip',
      size: stat.size,
      chunkSize: HOSTING_ZIP_CHUNK_BYTES,
      chunks,
    });
  });

  app.get('/api/download-hosting-zip/chunk/:index', requireAdminAuth, async (req: Request, res: Response) => {
    const zipPath = await ensureValidHostingZip();
    if (!zipPath || !fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Hosting bundle ZIP not found.' });
      return;
    }
    const stat = fs.statSync(zipPath);
    const totalChunks = Math.max(1, Math.ceil(stat.size / HOSTING_ZIP_CHUNK_BYTES));
    const idx = Number.parseInt(String(req.params.index ?? ''), 10);
    if (!Number.isFinite(idx) || idx < 0 || idx >= totalChunks) {
      res.status(400).json({ error: 'Invalid chunk index.' });
      return;
    }
    const start = idx * HOSTING_ZIP_CHUNK_BYTES;
    const end = Math.min(stat.size - 1, start + HOSTING_ZIP_CHUNK_BYTES - 1);
    const len = end - start + 1;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Length', String(len));
    const stream = fs.createReadStream(zipPath, { start, end });
    stream.on('error', () => {
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to read hosting bundle chunk.' });
      }
    });
    stream.pipe(res);
  });

  app.get('/api/download-hosting-zip', requireAdminAuth, async (_req: Request, res: Response) => {
    const zipPath = await ensureValidHostingZip();
    if (!zipPath || !fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Hosting bundle ZIP not found.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/zip');
    res.download(zipPath, 'docflow-firebase-hosting.zip', (err) => {
      if (err && !res.headersSent) {
        res.status(404).json({ error: 'Hosting bundle ZIP not found.' });
      }
    });
  });

  // Download pre-built Manifest V3 Chrome Web Store Standalone Offline Reader Extension ZIP
  // Supports 8 MB chunked streaming so full offline OCR + TTS bundles never hit Cloud Run's 32 MB response cap.
  app.get('/api/download-chrome-extension-zip/meta', requireAdminAuth, (_req: Request, res: Response) => {
    const zipPath = getChromeExtZipPath();
    if (!zipPath || !fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Chrome Extension ZIP not found.' });
      return;
    }
    const stat = fs.statSync(zipPath);
    const chunks = Math.max(1, Math.ceil(stat.size / HOSTING_ZIP_CHUNK_BYTES));
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      filename: '123pdfworld-chrome-extension.zip',
      size: stat.size,
      chunkSize: HOSTING_ZIP_CHUNK_BYTES,
      chunks,
    });
  });

  app.get('/api/download-chrome-extension-zip/chunk/:index', requireAdminAuth, (req: Request, res: Response) => {
    const zipPath = getChromeExtZipPath();
    if (!zipPath || !fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Chrome Extension ZIP not found.' });
      return;
    }
    const stat = fs.statSync(zipPath);
    const totalChunks = Math.max(1, Math.ceil(stat.size / HOSTING_ZIP_CHUNK_BYTES));
    const idx = Number.parseInt(String(req.params.index ?? ''), 10);
    if (!Number.isFinite(idx) || idx < 0 || idx >= totalChunks) {
      res.status(400).json({ error: 'Invalid chunk index.' });
      return;
    }
    const start = idx * HOSTING_ZIP_CHUNK_BYTES;
    const end = Math.min(stat.size - 1, start + HOSTING_ZIP_CHUNK_BYTES - 1);
    const len = end - start + 1;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Length', String(len));
    const stream = fs.createReadStream(zipPath, { start, end });
    stream.on('error', () => {
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to read Chrome Extension ZIP chunk.' });
      }
    });
    stream.pipe(res);
  });

  app.get('/api/download-chrome-extension-zip', requireAdminAuth, (_req: Request, res: Response) => {
    const zipPath = getChromeExtZipPath();
    if (!zipPath || !fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Chrome Extension ZIP not found.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/zip');
    res.download(zipPath, '123pdfworld-chrome-extension.zip', (err) => {
      if (err && !res.headersSent) {
        res.status(404).json({ error: 'Chrome Extension ZIP not found.' });
      }
    });
  });

  // Download Store Listing Graphics ZIP (Icon 128x128, 3x 1280x800 Screenshots, 440x280 & 1400x560 Promo Tiles)
  app.get('/api/download-store-assets-zip', requireAdminAuth, (_req: Request, res: Response) => {
    const zipPath = getStoreAssetsZipPath();
    if (!zipPath || !fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Store Graphics ZIP not found.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/zip');
    res.download(zipPath, '123pdfworld-store-assets.zip', (err) => {
      if (err && !res.headersSent) {
        res.status(404).json({ error: 'Store Graphics ZIP not found.' });
      }
    });
  });

  app.get('/api/store-asset/:filename', requireAdminAuth, (req: Request, res: Response) => {
    const filename = String(req.params.filename || '').trim();
    if (!ALLOWED_STORE_ASSETS.has(filename)) {
      res.status(404).json({ error: 'Store asset not found.' });
      return;
    }
    const assetPath = resolveConfinedFile(STORE_ASSETS_DIR, filename);
    if (!assetPath || !fs.existsSync(assetPath)) {
      res.status(404).json({ error: 'Store asset not found.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader(
      'Content-Type',
      filename.endsWith('.csv') ? 'text/csv; charset=utf-8' : 'image/png',
    );
    res.download(assetPath, filename, (err) => {
      if (err && !res.headersSent) {
        res.status(404).json({ error: 'Store asset not found.' });
      }
    });
  });

  // Public PDF URL proxy (Google Drive, Dropbox, direct PDF URLs) with SSRF safeguards
  app.post('/api/proxy-pdf', async (req: Request, res: Response) => {
    try {
      const { url } = req.body as { url?: string };
      if (!url || typeof url !== 'string' || url.length > 2048) {
        res.status(400).json({ error: 'Please provide a valid URL.' });
        return;
      }

      const normalized = normalizeCloudPdfUrl(url);
      await assertSafePublicUrl(normalized);

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 18000);

      let currentUrl = normalized;
      let upstream: globalThis.Response | null = null;
      for (let redirects = 0; redirects < 5; redirects++) {
        await assertSafePublicUrl(currentUrl);
        const resp = await fetch(currentUrl, {
          method: 'GET',
          redirect: 'manual',
          signal: controller.signal,
          headers: {
            'User-Agent': 'DocFlowWeb/1.0',
            Accept: 'application/pdf,application/octet-stream,*/*',
          },
        });
        if (resp.status >= 300 && resp.status < 400) {
          const loc = resp.headers.get('location');
          if (!loc) break;
          currentUrl = new URL(loc, currentUrl).toString();
          continue;
        }
        upstream = resp;
        break;
      }
      clearTimeout(timer);

      if (!upstream || !upstream.ok) {
        res.status(400).json({
          error: `Unable to fetch PDF from URL (status ${upstream?.status ?? 'unknown'}). Ensure the link is publicly shared.`,
        });
        return;
      }

      const contentLength = Number(upstream.headers.get('content-length') || '0');
      if (contentLength > 35 * 1024 * 1024) {
        res.status(413).json({ error: 'Remote PDF exceeds the 35 MB import limit.' });
        return;
      }

      const arrayBuffer = await upstream.arrayBuffer();
      if (arrayBuffer.byteLength > 35 * 1024 * 1024) {
        res.status(413).json({ error: 'Remote PDF exceeds the 35 MB import limit.' });
        return;
      }

      const buf = Buffer.from(arrayBuffer);
      const headerSlice = buf.subarray(0, 16).toString('utf8');
      const contentType = upstream.headers.get('content-type') || '';
      if (!headerSlice.includes('%PDF-') && !contentType.includes('pdf')) {
        res.status(400).json({
          error: 'The provided URL did not return a valid PDF document. Make sure sharing is set to "Anyone with the link".',
        });
        return;
      }

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Cache-Control', 'no-store');
      res.send(buf);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to import URL.';
      res.status(400).json({ error: msg });
    }
  });

  // Gemini AI: Full multi-language OCR extraction & executive summary (All Indian + All World languages)
  app.post('/api/ai/ocr', async (req: Request, res: Response) => {
    try {
      const { pages, title, language, languageLabel } = req.body as {
        pages?: Array<{ pageNumber: number; imageBase64: string }>;
        title?: string;
        language?: string;
        languageLabel?: string;
      };
      if (!Array.isArray(pages) || pages.length === 0) {
        res.status(400).json({ error: 'At least one rendered page image is required for OCR.' });
        return;
      }

      const limitedPages = pages.slice(0, 16);
      const ai = getGeminiClient();
      const langInstruction =
        languageLabel && language !== 'auto'
          ? `Expected primary language/script: ${languageLabel}. Preserve the original script(s) verbatim in clean Unicode NFC without transliterating or dropping diacritics/matras.`
          : 'Auto-detect any world or Indian language(s) present (including Devanagari, Telugu, Tamil, Kannada, Malayalam, Bengali, Gujarati, Gurmukhi, Odia, Assamese, Urdu, Arabic, Chinese, Japanese, Korean, Cyrillic, European, and mixed scripts). Preserve every script verbatim in clean Unicode NFC.';

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
        {
          text: `You are an expert multilingual OCR and print-press magazine layout analysis engine. ${langInstruction} Carefully read legacy print-press and DTP fonts (such as Anu Script, Shree-Lipi, Kruti Dev, PageMaker Telugu/Hindi/Tamil/Kannada/Malayalam) purely from the visual glyphs. ${INDIC_SUBSCRIPT_OCR_RULE} CRITICAL RULES: (1) Always read multi-column magazine/newspaper pages strictly column-by-column (full-width headline first, then entire left column top-to-bottom, then entire right column top-to-bottom, then callout boxes/captions) — NEVER interleave left and right column lines. (2) Preserve section headings, bordered callout boxes, and tables cleanly. (3) Never mix unrelated scripts (e.g. never insert Tamil or Devanagari characters into a Telugu article). Extract all readable text accurately from these ${limitedPages.length} pages of "${title || 'Document'}". Also write a concise, structured executive summary highlighting key facts, numbers, dates, and takeaways.`,
        },
      ];

      for (const p of limitedPages) {
        const { mimeType, data } = stripDataUrlPrefix(p.imageBase64);
        parts.push({ text: `--- Page ${p.pageNumber} ---` });
        parts.push({ inlineData: { mimeType, data } });
      }

      const useDeepIndicVision = !language || language !== 'eng';
      const response = await (useDeepIndicVision ? generateIndicVisionOcr : generateWithFallback)(ai, {
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              fullText: { type: Type.STRING, description: 'Complete OCR text across all supplied pages.' },
              summary: { type: Type.STRING, description: 'Structured executive summary with key takeaways.' },
              pageTexts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    pageNumber: { type: Type.INTEGER },
                    text: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = parseJsonSafe(response.text, { fullText: '', summary: '', pageTexts: [] });
      res.json(parsed);
    } catch (error) {
      sendApiError(res, error, 'OCR processing failed.');
    }
  });

  // Gemini AI: Multilingual Read Aloud, Audible-style Audiobook Narration & Sing Aloud TTS
  // (All 22 Indian + 45+ World languages via gemini-3.8-flash-lite-tts & gemini-3.8-flash-tts)
  app.post('/api/ai/tts', async (req: Request, res: Response) => {
    try {
      const { text, lang, langLabel, voiceName, mode, singStyle } = req.body as {
        text?: string;
        lang?: string;
        langLabel?: string;
        voiceName?: string;
        mode?: 'standard' | 'audiobook' | 'sing';
        singStyle?: 'folk' | 'classical' | 'rhythmic' | 'lullaby';
      };
      const cleanText = typeof text === 'string' ? text.trim().slice(0, 1200) : '';
      if (!cleanText) {
        res.status(400).json({ error: 'Text is required for speech generation.' });
        return;
      }

      const allowedVoices = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);
      const selectedVoice = voiceName && allowedVoices.has(voiceName) ? voiceName : 'Kore';
      const safeLangLabel =
        typeof langLabel === 'string' && langLabel.trim().length > 0
          ? langLabel.trim().slice(0, 80)
          : 'the text language';
      const safeBcp47 =
        typeof lang === 'string' && /^[a-z]{2,3}(-[A-Za-z]{2,4})?$/.test(lang.trim())
          ? lang.trim()
          : undefined;
      const readingMode = mode === 'audiobook' || mode === 'sing' ? mode : 'standard';

      let stylePrompt: string;
      if (readingMode === 'audiobook') {
        stylePrompt =
          `Warm, deeply expressive, Audible-style professional ${safeLangLabel} audiobook narrator. ` +
          `Speak with natural storytelling cadence, subtle emotional warmth, gentle breath pauses at punctuation, ` +
          `and crystal-clear native pronunciation of every consonant conjunct, geminate, and subscript consonant (ottu/vattu).`;
      } else if (readingMode === 'sing') {
        const singStyleDesc =
          singStyle === 'classical'
            ? 'soulful Indian classical devotional raga bhajan / kirtan melodic singing with graceful sustained notes and gentle gamaka ornamentation'
            : singStyle === 'rhythmic'
              ? 'catchy rhythmic musical poetry / lyrical song cadence with upbeat melodic phrasing and clear groove'
              : singStyle === 'lullaby'
                ? 'tender, soothing, slow melodic lullaby singing with warm sustained vowels and gentle rising-falling pitch'
                : 'warm, joyful acoustic folk ballad singing with natural melodic pitch contours, flowing rhythm, and expressive musical phrasing';
        stylePrompt =
          `Melodic ${safeLangLabel} vocalist performing ${singStyleDesc}. ` +
          `Sing the provided lines musically with clear pitch melody and lyrical rhythm while preserving authentic native pronunciation of every word and consonant conjunct.`;
      } else {
        stylePrompt =
          `Clear, articulate, natural native ${safeLangLabel} document narrator with crisp pronunciation of all consonant conjuncts, geminates, and subscript consonants (ottu/vattu).`;
      }

      const ttsAi = getGeminiTtsClient();
      const preferredModels =
        readingMode === 'standard'
          ? ['gemini-3.8-flash-lite-tts']
          : ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'];

      let base64Audio: string | undefined;
      let lastTtsError: unknown;

      for (const modelName of preferredModels) {
        try {
          const interaction = await ttsAi.interactions.create({
            model: modelName,
            input: [
              {
                type: 'text',
                text: cleanText,
                annotations: [
                  {
                    type: 'speech_metadata',
                    style: stylePrompt,
                  },
                ],
              },
            ],
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: [
                {
                  ...(safeBcp47 ? { language: safeBcp47 } : {}),
                  voice: selectedVoice,
                },
              ],
            },
            store: false,
          });

          const outAudio = (interaction as unknown as {
            output_audio?: { data?: string };
            outputs?: Array<{ type?: string; data?: string }>;
          });
          base64Audio =
            outAudio.output_audio?.data ||
            outAudio.outputs?.find((o) => o.type === 'audio' && typeof o.data === 'string')?.data;
          if (base64Audio) break;
        } catch (err) {
          lastTtsError = err;
          if (!isRetryableAiError(err) && modelName === preferredModels[preferredModels.length - 1]) {
            throw err;
          }
        }
      }

      if (!base64Audio) {
        if (lastTtsError) throw lastTtsError;
        res.status(502).json({ error: 'AI TTS did not return audio.' });
        return;
      }

      // Unary Gemini 3.8 TTS returns a complete 24kHz mono 16-bit WAV file directly
      const wavBuffer = Buffer.from(base64Audio, 'base64');
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'no-store');
      res.send(wavBuffer);
    } catch (error) {
      sendApiError(res, error, 'AI Read Aloud generation failed.');
    }
  });

  // Gemini AI: Document Q&A
  app.post('/api/ai/qa', async (req: Request, res: Response) => {
    try {
      const { question, contextText, pageImages, history } = req.body as {
        question?: string;
        contextText?: string;
        pageImages?: Array<{ pageNumber: number; imageBase64: string }>;
        history?: Array<{ role: 'user' | 'model'; text: string }>;
      };
      if (!question || typeof question !== 'string' || question.trim().length === 0) {
        res.status(400).json({ error: 'Question is required.' });
        return;
      }

      const ai = getGeminiClient();
      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

      if (contextText && contextText.trim().length > 0) {
        parts.push({
          text: `Document text context:\n${contextText.slice(0, 80000)}`,
        });
      }
      if (Array.isArray(pageImages)) {
        for (const img of pageImages.slice(0, 6)) {
          const { mimeType, data } = stripDataUrlPrefix(img.imageBase64);
          parts.push({ text: `Visual reference for Page ${img.pageNumber}:` });
          parts.push({ inlineData: { mimeType, data } });
        }
      }
      if (Array.isArray(history) && history.length > 0) {
        const transcript = history
          .slice(-8)
          .map((h) => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.text}`)
          .join('\n');
        parts.push({ text: `Previous conversation:\n${transcript}` });
      }
      parts.push({ text: `User question: ${question.trim()}` });

      const response = await generateWithFallback(ai, {
        contents: { parts },
        config: {
          systemInstruction:
            'You are a precise document assistant. Answer strictly based on the provided document text and page visuals. Cite page numbers when relevant. If something is not in the document, state that clearly.',
        },
      });

      res.json({ answer: response.text ?? 'No answer generated.' });
    } catch (error) {
      sendApiError(res, error, 'Q&A request failed.');
    }
  });

  // Gemini AI: Detect editable text blocks on a PDF page image (for Sejda-style click-to-edit)
  app.post('/api/ai/detect-text-regions', async (req: Request, res: Response) => {
    try {
      const { pageImageBase64, languageLabel } = req.body as {
        pageImageBase64?: string;
        languageLabel?: string;
      };
      if (!pageImageBase64 || typeof pageImageBase64 !== 'string') {
        res.status(400).json({ error: 'pageImageBase64 is required.' });
        return;
      }

      const ai = getGeminiClient();
      const { mimeType, data } = stripDataUrlPrefix(pageImageBase64);
      const langNote = languageLabel ? ` Expected language/script: ${languageLabel}. Preserve exact original Unicode script.` : '';
      const isEnglishOnly = typeof languageLabel === 'string' && /^english(\s*\(fastest\))?$/i.test(languageLabel.trim());

      const response = await (isEnglishOnly ? generateWithFallback : generateIndicVisionOcr)(ai, {
        contents: {
          parts: [
            { inlineData: { mimeType, data } },
            {
              text: `Detect all distinct readable text lines, headings, callout box lines, or table cells on this PDF page so a user can click, edit, read aloud, or export them with exact print-press layout preservation.${langNote} ${INDIC_SUBSCRIPT_OCR_RULE} IMPORTANT RULES: (1) Never merge two columns of a multi-column magazine, table, or side-by-side label/value pair into one region — output each column line and table cell as its own separate region with a tight bounding box strictly inside its column. (2) Read legacy print-press/DTP fonts (e.g. Telugu/Hindi/Tamil Anu Script, Shree-Lipi, PageMaker) accurately into clean Unicode NFC with zero cross-script hallucinations. (3) Report the TRUE interior background color bgHex immediately behind the text glyphs (e.g. #FFFFFF for white callout boxes with black borders — never #000000 for hollow black borders). Return normalized percentage coordinates (0 to 100) for xPct, yPct, widthPct, heightPct relative to page width and height, along with exact text, approximate fontSizePt, hex colorHex, hex bgHex, fontFamily (Helvetica, Times, or Courier), bold, italic, and underline.`,
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              regions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    text: { type: Type.STRING },
                    xPct: { type: Type.NUMBER },
                    yPct: { type: Type.NUMBER },
                    widthPct: { type: Type.NUMBER },
                    heightPct: { type: Type.NUMBER },
                    fontSizePt: { type: Type.NUMBER },
                    colorHex: { type: Type.STRING },
                    bgHex: { type: Type.STRING },
                    fontFamily: { type: Type.STRING },
                    bold: { type: Type.BOOLEAN },
                    italic: { type: Type.BOOLEAN },
                    underline: { type: Type.BOOLEAN },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = parseJsonSafe(response.text, { regions: [] });
      res.json(parsed);
    } catch (error) {
      sendApiError(res, error, 'Text region detection failed.');
    }
  });

  // Gemini AI: Layout-preserving Office extraction (Word, Excel, PowerPoint)
  app.post('/api/ai/layout-extract', async (req: Request, res: Response) => {
    try {
      const { pages } = req.body as {
        pages?: Array<{ pageNumber: number; widthPt: number; heightPt: number; imageBase64: string }>;
      };
      if (!Array.isArray(pages) || pages.length === 0) {
        res.status(400).json({ error: 'Pages array is required.' });
        return;
      }

      const limited = pages.slice(0, 12);
      const ai = getGeminiClient();
      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
        {
          text: 'Analyze each PDF page image and extract its exact visual layout so we can reconstruct faithful editable Word (.docx), Excel (.xlsx), and PowerPoint (.pptx) documents. For each page, identify backgroundColor (hex), columnCount (1, 2, or 3), and an ordered list of blocks: heading, paragraph, table (with 2D rows array and headerBgHex), image_region (for photos, charts, diagrams, or logos to crop from the page), or callout. Give accurate 0-100 percentage bounding boxes (xPct, yPct, widthPct, heightPct), columnIndex (0-based), fontSizePt, bold, italic, colorHex, bgColorHex, and align (left, center, right).',
        },
      ];

      for (const p of limited) {
        const { mimeType, data } = stripDataUrlPrefix(p.imageBase64);
        parts.push({ text: `Page ${p.pageNumber} (${Math.round(p.widthPt)}x${Math.round(p.heightPt)}pt):` });
        parts.push({ inlineData: { mimeType, data } });
      }

      const response = await generateWithFallback(ai, {
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              documentTitle: { type: Type.STRING },
              pages: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    pageNumber: { type: Type.INTEGER },
                    backgroundColor: { type: Type.STRING },
                    columnCount: { type: Type.INTEGER },
                    blocks: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          type: { type: Type.STRING },
                          xPct: { type: Type.NUMBER },
                          yPct: { type: Type.NUMBER },
                          widthPct: { type: Type.NUMBER },
                          heightPct: { type: Type.NUMBER },
                          columnIndex: { type: Type.INTEGER },
                          text: { type: Type.STRING },
                          fontSizePt: { type: Type.NUMBER },
                          bold: { type: Type.BOOLEAN },
                          italic: { type: Type.BOOLEAN },
                          colorHex: { type: Type.STRING },
                          bgColorHex: { type: Type.STRING },
                          align: { type: Type.STRING },
                          caption: { type: Type.STRING },
                          headerBgHex: { type: Type.STRING },
                          rows: {
                            type: Type.ARRAY,
                            items: {
                              type: Type.ARRAY,
                              items: { type: Type.STRING },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = parseJsonSafe(response.text, { pages: [] });
      res.json(parsed);
    } catch (error) {
      sendApiError(res, error, 'Layout extraction failed.');
    }
  });

  // Gemini AI: Auto-detect 4 document corners on a photo for perspective flattening
  app.post('/api/ai/scan-corners', async (req: Request, res: Response) => {
    try {
      const { imageBase64 } = req.body as { imageBase64?: string };
      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ error: 'imageBase64 is required.' });
        return;
      }

      const ai = getGeminiClient();
      const { mimeType, data } = stripDataUrlPrefix(imageBase64);

      const response = await generateWithFallback(ai, {
        contents: {
          parts: [
            { inlineData: { mimeType, data } },
            {
              text: 'Locate the 4 corners of the paper document / receipt / page inside this photograph. Return x and y coordinates in percentage (0 to 100) for topLeft, topRight, bottomRight, bottomLeft. If the document fills the entire photo, return (3,3), (97,3), (97,97), (3,97).',
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              topLeft: {
                type: Type.OBJECT,
                properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } },
              },
              topRight: {
                type: Type.OBJECT,
                properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } },
              },
              bottomRight: {
                type: Type.OBJECT,
                properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } },
              },
              bottomLeft: {
                type: Type.OBJECT,
                properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } },
              },
            },
          },
        },
      });

      const parsed = parseJsonSafe(response.text, {});
      res.json(parsed);
    } catch (error) {
      sendApiError(res, error, 'Corner detection failed.');
    }
  });

  // Gemini Vision Intelligence: Decompose a scanned page into structured tables, bordered boxes,
  // editable Unicode text blocks, floating logos/stamps/signatures, and divider rules
  app.post('/api/ai/smart-scan-reconstruct', async (req: Request, res: Response) => {
    try {
      const { imageBase64, languageHint, languageLabel } = req.body as {
        imageBase64?: string;
        languageHint?: string;
        languageLabel?: string;
      };
      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ error: 'imageBase64 is required.' });
        return;
      }

      const ai = getGeminiClient();
      const { mimeType, data } = stripDataUrlPrefix(imageBase64);

      const langNote =
        languageLabel && languageHint && languageHint !== 'auto'
          ? `Expected primary language/script: ${languageLabel}. Preserve EVERY genuinely printed script verbatim in clean Unicode NFC without transliterating. NEVER hallucinate characters from other scripts.`
          : 'Auto-detect ONLY the languages/scripts genuinely printed on this page (English, Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Urdu, Arabic, CJK, European, or mixed). STRICT SCRIPT PURITY: NEVER insert Telugu, Tamil, Hindi, or other non-Latin characters into English words, dates, or numbers!';

      const prompt =
        `You are an ISO-grade document intelligence & Office (Word/Excel/PowerPoint/PDF) reconstruction engine. Carefully inspect this scanned page and decompose it with 100% character and structural accuracy into:\n` +
        `  - structured TABLES (tables)\n` +
        `  - rectangular BORDERED BOXES (boxes)\n` +
        `  - freeform TEXT BLOCKS strictly outside tables & boxes (textBlocks)\n` +
        `  - visual IMAGE / LOGO / STAMP / SIGNATURE regions (imageRegions)\n` +
        `  - standalone divider RULES outside tables & boxes (rules)\n\n` +
        `${langNote}\n` +
        `${INDIC_SUBSCRIPT_OCR_RULE}\n\n` +
        `CRITICAL ISO RECONSTRUCTION RULES:\n` +
        `1. TABLES (tables): For EVERY multi-column table on the page (such as a bank statement ledger, invoice line items, marksheet, schedule, or bordered grid — even if the scan is slightly tilted or has faint gray lines):\n` +
        `   - Return its bounding box (xPct, yPct, widthPct, heightPct in 0-100), headerBgHex (e.g. "#D9D9D9" or "#BFE1FF"), borderColorHex (e.g. "#B8B8B8"), colWidthPcts (array of column width percentages summing to 100), and colAligns (array of "left"|"center"|"right" for each column; dates/refs usually "center", descriptions "left", currency amounts/balances "right").\n` +
        `   - Return EVERY row in exact top-to-bottom order in rows[]. Each row MUST have the EXACT same number of entries in cells[] as the header column count (use "" for empty cells — NEVER drop a column, NEVER merge two rows into one cell, and NEVER shift numbers into the wrong column!).\n` +
        `   - Preserve EVERY digit, comma, decimal, date (e.g. "08-04-2025"), cheque/reference number, IFSC/MICR/account code, and "CR"/"DR" suffix verbatim. Keep multi-line cell text inside that single cell string separated by "\\n".\n` +
        `   - If the table ends with a shaded empty closing bar row (e.g. light gray bar at bottom), include that row with empty cells and its bgHex.\n` +
        `2. BORDERED BOXES (boxes): For EVERY rectangular bordered panel/box that is NOT a multi-column grid (such as an Account Information box with CIF No / Account No / Product / IFSC Code / MICR Code / Currency / Email, or a "Statement From : ..." bordered bar, or a shaded callout box):\n` +
        `   - Return its exact bounding box (xPct, yPct, widthPct, heightPct), borderColorHex (e.g. "#333333"), optional bgHex ("" if white/paper), and lines[] in exact top-to-bottom order.\n` +
        `   - For each key-value line (e.g. "IFSC Code : SBIN0000691"), put the left label in label ("IFSC Code") and the colon+value in value (": SBIN0000691"). For plain non-key-value lines, put the full text in label and "" in value.\n` +
        `3. TEXT BLOCKS (textBlocks): Extract ONLY printed/typed text located OUTSIDE tables[] and boxes[] (headers, bank/company name & address, customer name & address, unboxed key-value metadata like "Date of Statement : ...", Statement Summary headers & values, disclaimers, page footers like "Page no. 1").\n` +
        `   - NEVER duplicate ANY text that is already inside tables[] or boxes[].\n` +
        `   - For unboxed aligned key-value pairs (like "Date of Statement" on the left and ": 23-12-2026" aligned to its right) OR aligned summary columns (like "Brought Forward", "Dr Count", "Cr Count", "Total Debits", "Total Credits", "Closing Balance" and their row of values underneath), emit EACH column item as its OWN textBlock with accurate xPct, yPct, widthPct, heightPct so Word/Excel align every column cleanly!\n` +
        `   - NEVER transcribe brand text inside a graphic logo emblem (e.g. do NOT emit "SBI" as a textBlock when the SBI emblem+wordmark is captured in imageRegions as a "logo") and NEVER transcribe curved/rotated text inside circular/rectangular rubber stamps or handwritten signatures!\n` +
        `   - Give accurate 0-100 coordinates, realistic fontSizePt on A4 (typically 8–16pt), bold, italic, underline, align ("left"|"center"|"right"), colorHex, optional bgColorHex ("" unless shaded), and role.\n` +
        `4. IMAGES, STAMPS, SIGNATURES & LOGOS (imageRegions): Detect EVERY visual non-text element — bank/company logos ("logo"), circular/rectangular rubber stamps & official seals ("stamp"), handwritten signatures ("signature"), photographs ("photo"), diagrams/charts ("diagram"), and QR/barcodes ("qr_barcode") — EVEN WHEN A STAMP OR SIGNATURE SITS DIRECTLY ON TOP OF A TABLE, CELL, OR FOOTER! Return a COMPLETE, TIGHT 0-100 bounding box enclosing the entire logo/stamp/signature without clipping any strokes. NEVER return plain body text as an imageRegion, and NEVER return the whole page (>88% width AND >88% height) as one imageRegion unless the page is truly a single photo with zero text.\n` +
        `5. RULES (rules): Standalone horizontal/vertical divider lines OUTSIDE tables[] and boxes[] (e.g. header underlines or decorative separators, up to 30 lines).\n` +
        `6. backgroundColor: Dominant paper hex (usually "#FFFFFF").\n` +
        `Double-check every single number, date, code (IFSC/MICR/CIF/Account/Cheque), and table column count before responding. Return strict JSON matching the schema.`;

      const schema = {
        type: 'object',
        properties: {
          backgroundColor: { type: 'string' },
          tables: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                xPct: { type: 'number' },
                yPct: { type: 'number' },
                widthPct: { type: 'number' },
                heightPct: { type: 'number' },
                headerBgHex: { type: 'string' },
                borderColorHex: { type: 'string' },
                colWidthPcts: {
                  type: 'array',
                  items: { type: 'number' },
                },
                colAligns: {
                  type: 'array',
                  items: { type: 'string' },
                },
                rows: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      isHeader: { type: 'boolean' },
                      bgHex: { type: 'string' },
                      cells: {
                        type: 'array',
                        items: { type: 'string' },
                      },
                    },
                    required: ['cells'],
                  },
                },
              },
              required: ['xPct', 'yPct', 'widthPct', 'heightPct', 'rows'],
            },
          },
          boxes: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                xPct: { type: 'number' },
                yPct: { type: 'number' },
                widthPct: { type: 'number' },
                heightPct: { type: 'number' },
                borderColorHex: { type: 'string' },
                bgHex: { type: 'string' },
                lines: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      label: { type: 'string' },
                      value: { type: 'string' },
                      bold: { type: 'boolean' },
                    },
                    required: ['label'],
                  },
                },
              },
              required: ['xPct', 'yPct', 'widthPct', 'heightPct', 'lines'],
            },
          },
          textBlocks: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                text: { type: 'string' },
                xPct: { type: 'number' },
                yPct: { type: 'number' },
                widthPct: { type: 'number' },
                heightPct: { type: 'number' },
                fontSizePt: { type: 'number' },
                bold: { type: 'boolean' },
                italic: { type: 'boolean' },
                underline: { type: 'boolean' },
                align: { type: 'string' },
                colorHex: { type: 'string' },
                bgColorHex: { type: 'string' },
                role: { type: 'string' },
              },
              required: ['text', 'xPct', 'yPct', 'widthPct', 'heightPct'],
            },
          },
          imageRegions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                kind: { type: 'string' },
                label: { type: 'string' },
                xPct: { type: 'number' },
                yPct: { type: 'number' },
                widthPct: { type: 'number' },
                heightPct: { type: 'number' },
              },
              required: ['kind', 'xPct', 'yPct', 'widthPct', 'heightPct'],
            },
          },
          rules: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                x1Pct: { type: 'number' },
                y1Pct: { type: 'number' },
                x2Pct: { type: 'number' },
                y2Pct: { type: 'number' },
                colorHex: { type: 'string' },
                thicknessPt: { type: 'number' },
              },
              required: ['x1Pct', 'y1Pct', 'x2Pct', 'y2Pct'],
            },
          },
        },
        required: ['backgroundColor', 'tables', 'boxes', 'textBlocks', 'imageRegions'],
      };

      const candidates: Array<{ model: string; thinking_level: 'medium' | 'low' | 'minimal' }> = [
        { model: 'gemini-4-hydrogen', thinking_level: 'medium' },
        { model: 'gemini-helium', thinking_level: 'low' },
        { model: 'gemini-3.5-flash-lite', thinking_level: 'minimal' },
      ];

      let rawText = '';
      let lastError: unknown = null;
      for (const cand of candidates) {
        try {
          const interaction = await ai.interactions.create({
            model: cand.model,
            input: [
              {
                type: 'image',
                mime_type: mimeType,
                data,
              },
              {
                type: 'text',
                text: prompt,
              },
            ],
            generation_config: {
              thinking_level: cand.thinking_level,
            },
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema,
            },
            store: false,
          });
          if (interaction.output_text && interaction.output_text.trim()) {
            rawText = interaction.output_text;
            break;
          }
        } catch (err) {
          lastError = err;
          if (!isRetryableAiError(err)) {
            break;
          }
          await delayMs(300);
        }
      }

      // Final fallback via generateIndicVisionOcr if Interactions endpoint had a transient issue
      if (!rawText) {
        try {
          const fallbackResp = await generateIndicVisionOcr(ai, {
            contents: {
              parts: [{ inlineData: { mimeType, data } }, { text: prompt }],
            },
            config: {
              responseMimeType: 'application/json',
            },
          });
          rawText = fallbackResp.text || '';
        } catch (fbErr) {
          throw lastError || fbErr;
        }
      }

      const parsed = parseJsonSafe(rawText, {
        backgroundColor: '#FFFFFF',
        tables: [],
        boxes: [],
        textBlocks: [],
        imageRegions: [],
        rules: [],
      });
      res.json(parsed);
    } catch (error) {
      sendApiError(res, error, 'Smart scan text & image recognition failed.');
    }
  });

  // Google Translate fast neural proxy (used as instant free translation fallback or primary when selected)
  app.post('/api/translate/google', async (req: Request, res: Response) => {
    try {
      const { texts, targetLang, sourceLang } = req.body as {
        texts?: string[];
        targetLang?: string;
        sourceLang?: string;
      };
      if (!Array.isArray(texts) || texts.length === 0) {
        res.status(400).json({ error: 'texts array is required.' });
        return;
      }
      const tl = String(targetLang || 'en').replace(/[^a-zA-Z0-9_-]/g, '') || 'en';
      const sl = String(sourceLang || 'auto').replace(/[^a-zA-Z0-9_-]/g, '') || 'auto';
      const safeTexts = texts.slice(0, 120).map((t) => String(t || '').trim());

      const translateOne = async (text: string): Promise<string> => {
        if (!text) return '';
        const endpoints = [
          `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(text)}`,
          `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(text)}`,
        ];
        let lastErr: Error | null = null;
        for (const url of endpoints) {
          try {
            const resp = await fetch(url, {
              headers: { 'User-Agent': 'Mozilla/5.0' },
            });
            if (!resp.ok) {
              lastErr = new Error(`Google Translate HTTP ${resp.status}`);
              continue;
            }
            const data = (await resp.json()) as unknown;
            if (Array.isArray(data)) {
              // Format 1: translate_a/single -> [[[translated, orig], ...]]
              if (Array.isArray(data[0]) && Array.isArray((data[0] as unknown[])[0])) {
                const segs = data[0] as unknown[][];
                const joined = segs
                  .map((s) => (Array.isArray(s) && typeof s[0] === 'string' ? s[0] : ''))
                  .join('')
                  .trim();
                if (joined) return joined;
              }
              // Format 2: clients5 dict-chrome-ex -> [["translated", "src"]] or ["translated"]
              if (typeof data[0] === 'string') return data[0].trim();
              if (Array.isArray(data[0]) && typeof (data[0] as unknown[])[0] === 'string') {
                return String((data[0] as unknown[])[0]).trim();
              }
            }
          } catch (e) {
            lastErr = e instanceof Error ? e : new Error(String(e));
          }
        }
        throw lastErr || new Error('Google Translate unavailable');
      };

      // Batch with unique numeric markers to preserve context and minimize HTTP calls
      const translations: string[] = new Array(safeTexts.length).fill('');
      try {
        const CHUNK_CHAR_LIMIT = 2400;
        let cursor = 0;
        while (cursor < safeTexts.length) {
          const chunkIndices: number[] = [];
          let accLen = 0;
          while (cursor < safeTexts.length) {
            const t = safeTexts[cursor];
            if (chunkIndices.length > 0 && accLen + t.length + 16 > CHUNK_CHAR_LIMIT) break;
            chunkIndices.push(cursor);
            accLen += t.length + 16;
            cursor++;
          }

          if (chunkIndices.length === 1) {
            const idx = chunkIndices[0];
            translations[idx] = await translateOne(safeTexts[idx]);
            continue;
          }

          const joined = chunkIndices
            .map((idx, pos) => `[[${pos}]] ${safeTexts[idx]}`)
            .join('\n');
          const translatedJoined = await translateOne(joined);
          // Parse back by [[pos]] markers; fall back to per-item if markers shifted
          const markerRe = /\[\[\s*(\d+)\s*\]\]/g;
          const hits: Array<{ pos: number; start: number; end: number }> = [];
          let m: RegExpExecArray | null;
          while ((m = markerRe.exec(translatedJoined)) !== null) {
            hits.push({ pos: Number(m[1]), start: m.index, end: m.index + m[0].length });
          }
          if (hits.length === chunkIndices.length) {
            for (let h = 0; h < hits.length; h++) {
              const cur = hits[h];
              const nextStart = h + 1 < hits.length ? hits[h + 1].start : translatedJoined.length;
              const segText = translatedJoined.slice(cur.end, nextStart).trim();
              if (cur.pos >= 0 && cur.pos < chunkIndices.length) {
                translations[chunkIndices[cur.pos]] = segText;
              }
            }
          } else {
            const singleResults = await Promise.all(
              chunkIndices.map((idx) => translateOne(safeTexts[idx])),
            );
            chunkIndices.forEach((idx, pos) => {
              translations[idx] = singleResults[pos];
            });
          }
        }
        res.json({ translations, targetLang: tl, engine: 'google-gtx' });
        return;
      } catch {
        // Shared cloud IP may hit HTTP 429 on public gtx endpoint — transparently fall back to Gemini AI
        const ai = getGeminiClient();
        const itemsPayload = safeTexts.map((text, idx) => ({ id: String(idx), text }));
        const aiResp = await generateWithFallback(ai, {
          contents:
            `Translate each item in the JSON array into natural language code "${tl}"` +
            (sl && sl !== 'auto' ? ` from "${sl}"` : '') +
            `. Return the exact same "id" for every item, preserving full context and keeping translations concise to fit original document text boxes.\n\n` +
            JSON.stringify(itemsPayload),
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                translations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      translatedText: { type: Type.STRING },
                    },
                  },
                },
              },
            },
          },
        });
        const parsed = JSON.parse(aiResp.text || '{}') as {
          translations?: Array<{ id?: string; translatedText?: string }>;
        };
        const map = new Map<number, string>();
        for (const item of parsed.translations || []) {
          const idx = Number(item.id);
          if (Number.isFinite(idx) && typeof item.translatedText === 'string') {
            map.set(idx, item.translatedText.trim());
          }
        }
        const aiTranslations = safeTexts.map((orig, idx) => map.get(idx) || orig);
        res.json({ translations: aiTranslations, targetLang: tl, engine: 'gemini-fallback' });
      }
    } catch (error) {
      sendApiError(res, error, 'Google Translate request failed.');
    }
  });

  // High-End Gemini 4 AI: Context-aware literary & document translation with meaningful-sentence read-back verification
  app.post('/api/ai/translate', async (req: Request, res: Response) => {
    try {
      const { items, targetLangName, targetLangCode, sourceLangHint } = req.body as {
        items?: Array<{
          id: string;
          text: string;
          lineCount?: number;
          sectionTitle?: string;
          sectionType?: string;
        }>;
        targetLangName?: string;
        targetLangCode?: string;
        sourceLangHint?: string;
      };
      if (!Array.isArray(items) || items.length === 0) {
        res.status(400).json({ error: 'items array is required.' });
        return;
      }

      const ai = getGeminiClient();
      const targetLabel = targetLangName || targetLangCode || 'English';
      const safeItems = items.slice(0, 90).map((it, idx) => ({
        id: String(it.id || idx),
        text: String(it.text || '').trim(),
        lineCount: Math.max(1, Math.min(24, Number(it.lineCount) || 1)),
        ...(it.sectionTitle ? { sectionTitle: String(it.sectionTitle).slice(0, 60) } : {}),
        ...(it.sectionType ? { sectionType: String(it.sectionType).slice(0, 30) } : {}),
      }));

      const response = await generateHighEndTranslation(ai, {
        contents:
          `You are a world-class literary, journalistic, and technical translator specializing in Indian regional languages (Telugu, Hindi, Tamil, Kannada, Malayalam, Marathi, Bengali, Sanskrit, Urdu) and all world languages.\n` +
          `Translate EVERY item in INPUT JSON into crystal-clear, natural, completely faithful ${targetLabel}` +
          (sourceLangHint && sourceLangHint !== 'auto' ? ` (source hint: ${sourceLangHint})` : '') +
          `.\n\n` +
          `MANDATORY 3-PASS TRANSLATION & MEANINGFUL-SENTENCE VERIFICATION:\n` +
          `PASS 1 — READ & UNDERSTAND THE ENTIRE PAGE FIRST:\n` +
          `Read ALL items across ALL sections together before translating a single word. Understand the full article topic, proper nouns, acronyms (e.g., APMAS, SERP-AP, SHGs, VOs, CLFs, FPOs), numbers, cultural idioms, and how sentences flow within each section/column.\n` +
          `PASS 2 — TRANSLATE COMPLETE MEANINGFUL SENTENCES (NEVER BROKEN FRAGMENTS):\n` +
          `- Inside each paragraph/item, understand the complete sentences formed by its wrapped lines and translate them into fluent, idiomatic, grammatically complete ${targetLabel} that conveys 100% of the original meaning.\n` +
          `- NEVER produce broken word-for-word literal machine jargon, dangling clauses, or half-sentences that lose sense. If a sentence continues naturally from the previous item in the SAME section, maintain grammatical continuity across the break so the reader reads smooth, coherent prose.\n` +
          `- NEVER merge or leak meaning between two DIFFERENT sections/columns.\n` +
          `PASS 3 — READ BACK & VERIFY THE TRANSLATED PAGE:\n` +
          `- Before emitting JSON, silently read your ENTIRE translated page back from top to bottom as a native ${targetLabel} editor.\n` +
          `- Verify EVERY translated sentence makes complete, unmistakable sense and accurately reflects the original meaning — fix any awkward phrasing, mistranslated proper nouns, or unnatural word order.\n` +
          `- Respect each item's exact printed "lineCount" (1-line heading/sentence stays concise for 1 line; 4-line paragraph fits naturally across 4 lines without dropping any facts).\n` +
          `- Return the EXACT same "id" for every item in the exact same order. NEVER output placeholder characters or raw Unicode PUA codepoints.\n\n` +
          `INPUT JSON:\n${JSON.stringify(safeItems)}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedSourceLanguage: { type: Type.STRING },
              translations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    translatedText: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = parseJsonSafe<{
        detectedSourceLanguage?: string;
        translations?: Array<{ id?: string; translatedText?: string }>;
      }>(response.text, { translations: [] });

      res.json({
        detectedSourceLanguage: parsed.detectedSourceLanguage || '',
        translations: Array.isArray(parsed.translations) ? parsed.translations : [],
      });
    } catch (error) {
      sendApiError(res, error, 'AI translation failed.');
    }
  });

  // High-End Gemini 4 Vision: Precision Google-Lens-style visual OCR + faithful contextual translation.
  // Mode 1 (anchorBlocks provided): Locks 100% onto exact native PDF line/paragraph anchors (zero box drift on legacy print-press PDFs like 2026-dec-ms!).
  // Mode 2 (no anchorBlocks): Detects exact non-overlapping blocks + exact printed lineCount for scanned/image PDFs (kupdf) or cropped selections.
  app.post('/api/ai/translate-page-image', async (req: Request, res: Response) => {
    try {
      const {
        imageBase64,
        annotatedGuideBase64,
        anchorBlocks,
        targetLangName,
        targetLangCode,
        sourceLangHint,
        isCroppedSelection,
      } = req.body as {
        imageBase64?: string;
        annotatedGuideBase64?: string;
        anchorBlocks?: Array<{
          id: string;
          label: string;
          xPct: number;
          yPct: number;
          widthPct: number;
          heightPct: number;
          lineCount: number;
        }>;
        targetLangName?: string;
        targetLangCode?: string;
        sourceLangHint?: string;
        isCroppedSelection?: boolean;
      };
      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ error: 'imageBase64 is required.' });
        return;
      }

      const ai = getGeminiClient();
      const { mimeType, data } = stripDataUrlPrefix(imageBase64);
      const targetLabel = targetLangName || targetLangCode || 'English';

      // MODE 1: EXACT ANCHOR-LOCKED VISUAL READING & TRANSLATION (for legacy print-press PDFs with exact PDF line boxes!)
      if (Array.isArray(anchorBlocks) && anchorBlocks.length > 0) {
        const safeAnchors = anchorBlocks.slice(0, 75).map((a) => ({
          id: String(a.id),
          label: String(a.label),
          xPct: Math.round(Number(a.xPct) * 10) / 10,
          yPct: Math.round(Number(a.yPct) * 10) / 10,
          widthPct: Math.round(Number(a.widthPct) * 10) / 10,
          heightPct: Math.round(Number(a.heightPct) * 10) / 10,
          lineCount: Math.max(1, Math.min(20, Math.round(Number(a.lineCount) || 1))),
        }));

        const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [
          { inlineData: { mimeType, data } },
        ];
        if (annotatedGuideBase64 && typeof annotatedGuideBase64 === 'string') {
          const guide = stripDataUrlPrefix(annotatedGuideBase64);
          parts.push({ inlineData: { mimeType: guide.mimeType, data: guide.data } });
        }

        const anchorPrompt =
          `You are a high-precision visual OCR and literary translation engine for print-press magazines and books (including legacy Indian print-press fonts such as Telugu Anu Script / PageMaker, Hindi Kruti Dev, Tamil, Kannada, Malayalam, and all world scripts).\n` +
          `Image 1 is the clean high-resolution document page.` +
          (annotatedGuideBase64
            ? ` Image 2 shows the EXACT numbered magenta anchor boxes [B1], [B2], [B3], ... matching the exact printed lines/paragraphs on the page.`
            : ``) +
          `\n\nTASK:\n` +
          `For EVERY anchor box listed in ANCHORS JSON below, visually read the EXACT printed text inside that specific box from Image 1, understand the ENTIRE page context holistically, and translate each box into crystal-clear, natural, 100% faithful ${targetLabel}` +
          (sourceLangHint && sourceLangHint !== 'auto' ? ` (source hint: ${sourceLangHint})` : '') +
          `.\n` +
          `CRITICAL RULES:\n` +
          `1. Return ONE entry for EVERY anchor "id" listed below — do NOT skip boxes, do NOT merge two anchor IDs together, and do NOT shift text from one box into another box!\n` +
          `2. Read the WHOLE page together first so every Telugu/regional idiom, sentence spanning a column, title, caption, proper noun, and technical term translates with 100% exact meaning.\n` +
          `3. MEANINGFUL-SENTENCE VERIFICATION: Inside every multi-line anchor block, check how the lines form complete meaningful sentences, translate them into fluent natural ${targetLabel}, and silently read the ENTIRE translated page back before returning JSON to confirm EVERY sentence is grammatically complete, crystal-clear, and delivers the exact original meaning (never broken literal machine fragments!).\n` +
          `4. Respect each anchor's "lineCount": if lineCount=1, keep translatedText concise and natural for that single line; if lineCount=4, translate the exact 4-line paragraph faithfully so it fits naturally in 4 lines.\n` +
          `5. originalText MUST be clean Unicode of what is printed inside that exact box (never PUA garbage). If an anchor box contains only decorative punctuation/empty border with no readable text, return empty strings for that id.\n\n` +
          `ANCHORS JSON:\n${JSON.stringify(safeAnchors)}`;

        parts.push({ text: anchorPrompt });

        const response = await generateHighEndTranslation(ai, {
          contents: { parts },
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                detectedSourceLanguage: { type: Type.STRING },
                anchors: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      originalText: { type: Type.STRING },
                      translatedText: { type: Type.STRING },
                      bold: { type: Type.BOOLEAN },
                      italic: { type: Type.BOOLEAN },
                      align: { type: Type.STRING },
                    },
                  },
                },
              },
            },
          },
        });

        const parsed = parseJsonSafe<{
          detectedSourceLanguage?: string;
          anchors?: Array<{
            id?: string;
            originalText?: string;
            translatedText?: string;
            bold?: boolean;
            italic?: boolean;
            align?: string;
          }>;
        }>(response.text, { anchors: [] });

        res.json({
          detectedSourceLanguage: parsed.detectedSourceLanguage || '',
          anchors: Array.isArray(parsed.anchors) ? parsed.anchors : [],
        });
        return;
      }

      // MODE 2: SCANNED / IMAGE PAGE OR CROPPED SELECTION (returns tight non-overlapping blocks with EXACT printed lineCount)
      const prompt = isCroppedSelection
        ? `You are a high-precision visual OCR & literary translator. Read the exact printed text in this cropped image region (including legacy Indian print-press fonts such as Telugu Anu Script, Hindi Kruti Dev, Tamil, Kannada, Malayalam, or any world language) and translate it into crystal-clear, 100% faithful ${targetLabel}` +
          (sourceLangHint && sourceLangHint !== 'auto' ? ` (source hint: ${sourceLangHint})` : '') +
          `.\n` +
          `Return tight non-overlapping text blocks with exact percentage coordinates (xPct, yPct, widthPct, heightPct in 0-100), exact integer "lineCount" (1 if printed as 1 line, 4 if printed as 4 lines), originalText in clean Unicode, faithful translatedText in ${targetLabel}, true interior bgHex, true ink colorHex, fontSizePt, bold, italic, and align ("left"|"center"|"right").`
        : `You are a high-precision visual OCR & literary translator for magazines, books, newspapers, and scanned PDFs. Visually read ALL text on this page (including Telugu Anu Script / PageMaker, Hindi Kruti Dev, Tamil, Kannada, Malayalam, scanned books, cover titles, captions, callouts, and multi-column articles) and translate every sentence/paragraph with 100% exact meaning into natural, crystal-clear ${targetLabel}` +
          (sourceLangHint && sourceLangHint !== 'auto' ? ` (source hint: ${sourceLangHint})` : '') +
          `.\n` +
          `CRITICAL EXACT-LINE & ZERO-OVERLAP RULES:\n` +
          `1. Read the ENTIRE page first so every idiom, sentence, heading, and cultural/technical phrase delivers the EXACT meaning of the original content.\n` +
          `2. Keep every 1-line heading, subheading, caption, or standalone 1-line sentence as its OWN block with lineCount=1. Group wrapped lines of the SAME paragraph in the SAME column into ONE block and report the EXACT integer "lineCount" of printed lines inside that paragraph (e.g., 4 if the paragraph has 4 lines).\n` +
          `3. NEVER merge left and right columns, NEVER let ANY two bounding boxes overlap each other, and NEVER cover photographs, illustrations, or artwork — keep (xPct, yPct, widthPct, heightPct in 0-100) tightly hugging ONLY the printed text.\n` +
          `4. Sample the true interior background color directly behind each text block (bgHex — NEVER dark outer borders) and true ink color (colorHex).\n` +
          `5. Return originalText in clean Unicode and faithful, natural translatedText in ${targetLabel} proportioned cleanly to fit its exact lineCount.`;

      const response = await generateHighEndTranslation(ai, {
        contents: {
          parts: [{ inlineData: { mimeType, data } }, { text: prompt }],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedSourceLanguage: { type: Type.STRING },
              blocks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    originalText: { type: Type.STRING },
                    translatedText: { type: Type.STRING },
                    xPct: { type: Type.NUMBER },
                    yPct: { type: Type.NUMBER },
                    widthPct: { type: Type.NUMBER },
                    heightPct: { type: Type.NUMBER },
                    lineCount: { type: Type.INTEGER },
                    fontSizePt: { type: Type.NUMBER },
                    colorHex: { type: Type.STRING },
                    bgHex: { type: Type.STRING },
                    fontFamily: { type: Type.STRING },
                    bold: { type: Type.BOOLEAN },
                    italic: { type: Type.BOOLEAN },
                    align: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = parseJsonSafe<{
        detectedSourceLanguage?: string;
        blocks?: unknown[];
      }>(response.text, { blocks: [] });

      res.json({
        detectedSourceLanguage: parsed.detectedSourceLanguage || '',
        blocks: Array.isArray(parsed.blocks) ? parsed.blocks : [],
      });
    } catch (error) {
      sendApiError(res, error, 'Visual page translation failed.');
    }
  });

  // High-End Gemini 4 HIGH Vision: Zero-Drift Anchored Semantic Page Section & Sentence Analyzer
  // Mode 1 (nativeLines + annotatedGuideBase64 provided): Locks 100% onto REAL PDF line IDs (L0, L1, L2...)
  //   so selection boxes NEVER drift onto different lines than the text they represent!
  //   Gemini reads the clean page image, matches each numbered box in Image 2, decides 1-line vs 2-section rows,
  //   and groups lines into meaningful sentences/paragraphs inside each section!
  // Mode 2 (pure scanned page, no nativeLines): Detects tight non-overlapping sections & lines visually.
  app.post('/api/ai/analyze-sections', async (req: Request, res: Response) => {
    try {
      const { imageBase64, annotatedGuideBase64, nativeLines, nativeLineHints, languageHint } =
        req.body as {
          imageBase64?: string;
          annotatedGuideBase64?: string;
          nativeLines?: Array<{
            id: string;
            xPct: number;
            yPct: number;
            widthPct: number;
            heightPct: number;
            fontSizePt?: number;
            text?: string;
          }>;
          nativeLineHints?: Array<{
            xPct: number;
            yPct: number;
            widthPct: number;
            heightPct: number;
            fontSizePt?: number;
            text?: string;
          }>;
          languageHint?: string;
        };
      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ error: 'imageBase64 is required.' });
        return;
      }

      const ai = getGeminiClient();
      const { mimeType, data } = stripDataUrlPrefix(imageBase64);

      // MODE 1: ZERO-DRIFT SET-OF-MARK ANCHORED SECTION ANALYSIS (Locks 100% to exact PDF line IDs!)
      if (Array.isArray(nativeLines) && nativeLines.length > 0) {
        const safeLines = nativeLines.slice(0, 140).map((h) => ({
          id: String(h.id),
          xPct: Math.round(Number(h.xPct) * 10) / 10,
          yPct: Math.round(Number(h.yPct) * 10) / 10,
          widthPct: Math.round(Number(h.widthPct) * 10) / 10,
          heightPct: Math.round(Number(h.heightPct) * 10) / 10,
          fontSizePt: h.fontSizePt ? Math.round(Number(h.fontSizePt) * 10) / 10 : undefined,
          ...(h.text ? { text: String(h.text).slice(0, 160) } : {}),
        }));

        const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> =
          [{ inlineData: { mimeType, data } }];
        if (annotatedGuideBase64 && typeof annotatedGuideBase64 === 'string') {
          const guide = stripDataUrlPrefix(annotatedGuideBase64);
          parts.push({ inlineData: { mimeType: guide.mimeType, data: guide.data } });
        }

        const anchoredPrompt =
          `You are a world-class document layout architect and multilingual semantic OCR engine (fluent in Telugu, Hindi, Tamil, Kannada, Malayalam, Marathi, Bengali, Urdu, English, and all world scripts, including legacy Indian print-press fonts like Anu Script, Shree-Lipi, PageMaker, and Kruti Dev).\n` +
          (languageHint && languageHint !== 'auto'
            ? `Expected document language/script hint: ${languageHint}.\n`
            : '') +
          `Image 1 is the CLEAN high-resolution page image (use this to read every letter accurately into clean Unicode NFC).\n` +
          (annotatedGuideBase64
            ? `Image 2 is the EXACT LINE-ID MAP showing every native PDF line box outlined and labeled with its exact ID (0 = L0, 1 = L1, 2 = L2, ...).\n`
            : ``) +
          `\nSTRICT ZERO-DRIFT ANCHORING & SEMANTIC SECTIONING RULES:\n` +
          `1. EXACT LINE-ID LOCKING: Every line item you emit MUST reference its EXACT "lineId" from NATIVE_LINES JSON below (matching the exact numbered box in Image 2). NEVER put text from one line into a different lineId's box!\n` +
          `2. READ & UNDERSTAND MEANING FIRST: Read EVERY numbered line in Image 1 into clean Unicode NFC (never PUA garbage). Omit purely decorative Wingdings/bullet specks that carry no words.\n` +
          `3. DECIDE SINGLE FULL-WIDTH LINE vs. TWO-COLUMN HALF-LINES:\n` +
          `   - Full-width headlines, sub-headlines, mastheads, full-width editorial credit lines, and full-width footers belong to their OWN full-width section (never merged into a 2-column body below them!).\n` +
          `   - Left-column lines belong strictly to the Left Column section(s); Right-column lines belong strictly to the Right Column section(s). NEVER mix left-column and right-column lines into the same section!\n` +
          `   - If a SINGLE native lineId STILL spans across two unrelated sections separated by a big horizontal whitespace gap, emit TWO items referencing that SAME lineId: one in the Left Section with splitHalf="left" (and splitRatio 0.2..0.8 where the whitespace gap is) containing ONLY the left text, and one in the Right Section with splitHalf="right" containing ONLY the right text. Otherwise ALWAYS set splitHalf="full".\n` +
          `4. SENTENCE & PARAGRAPH COHERENCE (groupIndex):\n` +
          `   - Inside each section, check which consecutive lines combine to form a COMPLETE MEANINGFUL SENTENCE or prose paragraph! Give all wrapped lines of the SAME paragraph the SAME integer groupIndex (e.g. 0,0,0,0 for a 4-line paragraph, then 1,1,1 for the next 3-line paragraph).\n` +
          `   - Give standalone 1-line headlines, subheadings, credits, TOC entries, and 1-line table rows DISTINCT groupIndex values (0, 1, 2, 3...) so 1-line items stay strictly 1-line!\n` +
          `5. Assign EVERY readable lineId to exactly one section (or split left/right across two sections if it straddles a column break). Do NOT skip readable lines!\n\n` +
          `NATIVE_LINES JSON:\n${JSON.stringify(safeLines)}`;

        parts.push({ text: anchoredPrompt });

        const response = await generateHighEndTranslation(ai, {
          contents: { parts },
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                detectedLanguage: { type: Type.STRING },
                pageSummary: { type: Type.STRING },
                sections: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      type: { type: Type.STRING },
                      items: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            lineId: { type: Type.STRING },
                            text: { type: Type.STRING },
                            groupIndex: { type: Type.INTEGER },
                            splitHalf: { type: Type.STRING },
                            splitRatio: { type: Type.NUMBER },
                            bold: { type: Type.BOOLEAN },
                            italic: { type: Type.BOOLEAN },
                            align: { type: Type.STRING },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        });

        const parsed = parseJsonSafe<{
          detectedLanguage?: string;
          pageSummary?: string;
          sections?: unknown[];
        }>(response.text, { sections: [] });

        res.json({
          mode: 'anchored',
          detectedLanguage: parsed.detectedLanguage || '',
          pageSummary: parsed.pageSummary || '',
          sections: Array.isArray(parsed.sections) ? parsed.sections : [],
        });
        return;
      }

      // MODE 2: SCANNED / IMAGE-ONLY PAGE (no native PDF lines exist)
      const safeHints = Array.isArray(nativeLineHints)
        ? nativeLineHints.slice(0, 110).map((h) => ({
            xPct: Math.round(Number(h.xPct) * 10) / 10,
            yPct: Math.round(Number(h.yPct) * 10) / 10,
            widthPct: Math.round(Number(h.widthPct) * 10) / 10,
            heightPct: Math.round(Number(h.heightPct) * 10) / 10,
            fontSizePt: h.fontSizePt ? Math.round(Number(h.fontSizePt) * 10) / 10 : undefined,
            ...(h.text ? { text: String(h.text).slice(0, 160) } : {}),
          }))
        : [];

      const prompt =
        `You are a world-class document layout architect and multilingual semantic OCR engine.\n` +
        (languageHint && languageHint !== 'auto'
          ? `Expected document language/script hint: ${languageHint}.\n`
          : '') +
        `Read EVERY printed line on this scanned page into clean Unicode NFC, decide per row whether it is ONE complete full-width line (like a headline/subheadline/footer) OR half-lines of 2 separate columns/sections separated by whitespace, group wrapped lines of the same meaningful sentence/paragraph with the same groupIndex (and standalone 1-line headings with distinct groupIndex), and return tight non-overlapping section outer boxes (xPct, yPct, widthPct, heightPct in 0..100) with ordered lines[] strictly inside each section.\n` +
        (safeHints.length > 0 ? `HINTS:\n${JSON.stringify(safeHints)}` : '');

      const response = await generateHighEndTranslation(ai, {
        contents: {
          parts: [{ inlineData: { mimeType, data } }, { text: prompt }],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedLanguage: { type: Type.STRING },
              pageSummary: { type: Type.STRING },
              sections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    type: { type: Type.STRING },
                    xPct: { type: Type.NUMBER },
                    yPct: { type: Type.NUMBER },
                    widthPct: { type: Type.NUMBER },
                    heightPct: { type: Type.NUMBER },
                    lines: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          text: { type: Type.STRING },
                          xPct: { type: Type.NUMBER },
                          yPct: { type: Type.NUMBER },
                          widthPct: { type: Type.NUMBER },
                          heightPct: { type: Type.NUMBER },
                          groupIndex: { type: Type.INTEGER },
                          wasSplitFromRow: { type: Type.BOOLEAN },
                          fontSizePt: { type: Type.NUMBER },
                          bold: { type: Type.BOOLEAN },
                          italic: { type: Type.BOOLEAN },
                          align: { type: Type.STRING },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = parseJsonSafe<{
        detectedLanguage?: string;
        pageSummary?: string;
        sections?: unknown[];
      }>(response.text, { sections: [] });

      res.json({
        mode: 'visual',
        detectedLanguage: parsed.detectedLanguage || '',
        pageSummary: parsed.pageSummary || '',
        sections: Array.isArray(parsed.sections) ? parsed.sections : [],
      });
    } catch (error) {
      sendApiError(res, error, 'Semantic section analysis failed.');
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    // Serve a clean zero-WebSocket /@vite/client shim (preserving CSS style injection & HMR exports)
    // so the browser never attempts a failing HMR WebSocket handshake in AI Studio's proxy environment.
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.type('application/javascript; charset=utf-8').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    app.use(express.static(path.resolve(__dirname, 'public')));

    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use((req: Request, res: Response, next) => {
      const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().toLowerCase();
      if (host === 'www.docflowpdf.online') {
        res.redirect(301, `https://docflowpdf.online${req.originalUrl}`);
        return;
      }
      next();
    });
    const distPath = path.resolve(__dirname, 'dist');
    const routeHtmlMap: Record<string, string> = {
      '/editor': 'editor.html',
      '/scanner': 'scanner.html',
      '/organize': 'organize.html',
      '/convert': 'convert.html',
    };
    app.get(['/editor', '/scanner', '/organize', '/convert'], (req: Request, res: Response) => {
      const target = routeHtmlMap[req.path];
      const targetPath = target ? path.join(distPath, target) : path.join(distPath, 'index.html');
      res.sendFile(fs.existsSync(targetPath) ? targetPath : path.join(distPath, 'index.html'));
    });
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DocFlow Web server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
