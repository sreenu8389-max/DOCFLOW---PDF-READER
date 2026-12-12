import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
  app.use(express.json({ limit: '40mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Serve static, crawler-friendly Privacy Policy and Terms & Conditions HTML directly (200 OK)
  const serveStaticLegalHtml = (filename: 'privacy-policy.html' | 'terms-and-conditions.html') => (_req: Request, res: Response) => {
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

  // Download pre-built Firebase Hosting ZIP (contains dist/, firebase.json, .firebaserc)
  // Supports 8 MB chunked streaming so >32 MB bundles (with all Indian OCR + TTS models) never hit Cloud Run's 32 MB response cap.
  const HOSTING_ZIP_CHUNK_BYTES = 8 * 1024 * 1024;
  const getHostingZipPath = () => path.resolve(__dirname, 'hosting-bundle', 'docflow-firebase-hosting.zip');

  app.get('/api/download-hosting-zip/meta', (_req: Request, res: Response) => {
    const zipPath = getHostingZipPath();
    if (!fs.existsSync(zipPath)) {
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

  app.get('/api/download-hosting-zip/chunk/:index', (req: Request, res: Response) => {
    const zipPath = getHostingZipPath();
    if (!fs.existsSync(zipPath)) {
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

  app.get('/api/download-hosting-zip', (_req: Request, res: Response) => {
    const zipPath = getHostingZipPath();
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/zip');
    res.download(zipPath, 'docflow-firebase-hosting.zip', (err) => {
      if (err && !res.headersSent) {
        res.status(404).json({ error: 'Hosting bundle ZIP not found.' });
      }
    });
  });

  // Download pre-built Manifest V3 Chrome Web Store Extension ZIP
  app.get('/api/download-chrome-extension-zip', (_req: Request, res: Response) => {
    const zipPath = path.resolve(__dirname, 'hosting-bundle', '123pdfworld-chrome-extension.zip');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/zip');
    res.download(zipPath, '123pdfworld-chrome-extension.zip', (err) => {
      if (err && !res.headersSent) {
        res.status(404).json({ error: 'Chrome Extension ZIP not found.' });
      }
    });
  });

  // Download Store Listing Graphics ZIP (Icon 128x128, 3x 1280x800 Screenshots, 440x280 & 1400x560 Promo Tiles)
  app.get('/api/download-store-assets-zip', (_req: Request, res: Response) => {
    const zipPath = path.resolve(__dirname, 'hosting-bundle', '123pdfworld-store-assets.zip');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/zip');
    res.download(zipPath, '123pdfworld-store-assets.zip', (err) => {
      if (err && !res.headersSent) {
        res.status(404).json({ error: 'Store Graphics ZIP not found.' });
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
          text: `You are an expert multilingual OCR and document analysis engine. ${langInstruction} Extract all readable text accurately from these ${limitedPages.length} pages of "${title || 'Document'}" in natural multi-column reading order, preserving tables as clean aligned text. Also write a concise, structured executive summary highlighting key facts, numbers, dates, and takeaways.`,
        },
      ];

      for (const p of limitedPages) {
        const { mimeType, data } = stripDataUrlPrefix(p.imageBase64);
        parts.push({ text: `--- Page ${p.pageNumber} ---` });
        parts.push({ inlineData: { mimeType, data } });
      }

      const response = await generateWithFallback(ai, {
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

  // Gemini AI: Multilingual Read Aloud TTS (All Indian + All World languages via gemini-3.8-flash-lite-tts)
  app.post('/api/ai/tts', async (req: Request, res: Response) => {
    try {
      const { text, langLabel, voiceName } = req.body as {
        text?: string;
        lang?: string;
        langLabel?: string;
        voiceName?: string;
      };
      const cleanText = typeof text === 'string' ? text.trim().slice(0, 1000) : '';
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

      const ttsAi = getGeminiTtsClient();
      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style: `Clear, articulate, natural native ${safeLangLabel} document narrator`,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: selectedVoice },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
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

      const response = await generateWithFallback(ai, {
        contents: {
          parts: [
            { inlineData: { mimeType, data } },
            {
              text: `Detect all distinct readable text lines or cohesive text blocks on this PDF page so a user can click and edit them in-place.${langNote} Return normalized percentage coordinates (0 to 100) for xPct, yPct, widthPct, heightPct relative to page width and height, along with the exact text, approximate fontSizePt, hex text colorHex, hex background color bgHex behind the text, fontFamily (Helvetica, Times, or Courier), bold, and italic.`,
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
