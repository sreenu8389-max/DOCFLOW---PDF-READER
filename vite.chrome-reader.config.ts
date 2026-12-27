import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

/**
 * Standalone Offline PDF Reader renderer build for the Chrome Web Store Manifest V3 Extension.
 *
 * Outputs directly into `chrome-extension/reader/` with:
 * - ZERO remotely hosted code: Firebase SDK, Google Identity Services (gsi/client), AdSense,
 *   Google Tag Manager, and Tesseract.js CDN fallback URLs are completely eliminated at build time.
 * - Strict MV3 CSP: zero inline scripts, zero inline event handlers, zero external script/font tags.
 * - Bundled PDF.js worker, local Tesseract SIMD WASM + worker, and local eSpeak-NG offline TTS WASM.
 * - Synchronous `chrome-bridge.js` shim activating 100% standalone offline Reader mode.
 */
export default defineConfig(() => {
  const rootDir = import.meta.dirname;
  const outDir = path.resolve(rootDir, 'chrome-extension/reader');

  const STUBBED_MODULES: Record<string, string> = {
    'virtual:pwa-register': 'export function registerSW() { return () => Promise.resolve(); }\n',
    'src/components/PhotoScanner.tsx': 'export function PhotoScanner() { return null; }\n',
    'src/components/AiStudio.tsx': 'export function AiStudio() { return null; }\n',
    'src/components/PdfOrganizer.tsx': 'export function PdfOrganizer() { return null; }\n',
    'src/components/PdfToolsSuite.tsx':
      'export function PdfToolsSuite() { return null; }\nexport default PdfToolsSuite;\n',
    'src/components/DownloadsPage.tsx': 'export function DownloadsPage() { return null; }\n',
    'src/components/DeviceSyncModal.tsx': 'export function DeviceSyncModal() { return null; }\n',
    'src/components/DriveConnectModal.tsx': 'export function DriveConnectModal() { return null; }\n',
    'src/components/DownloadReaderButton.tsx': `
export const GITHUB_REPO = '';
export const DIRECT_ANDROID_APK_FALLBACK_URL = '';
export function detectClientOs() { return 'other'; }
export function formatMb(bytes) { return bytes ? (bytes / (1024 * 1024)).toFixed(1) + ' MB' : '0 MB'; }
export async function fetchLatestRelease() { return null; }
export async function downloadLatestReaderAsset() { return false; }
export function DownloadReaderButton() { return null; }
`,
    'src/components/GoogleAdSlot.tsx': 'export function GoogleAdSlot() { return null; }\n',
    'src/lib/adsense.ts': 'export function ensureAdSenseScriptLoaded() {}\n',
    'src/lib/analytics.ts':
      'export function getGaMeasurementId() { return null; }\nexport function initGoogleAnalytics() { return false; }\nexport function trackAnalyticsPageView() {}\nexport function trackAnalyticsEvent() {}\n',
    'src/lib/siteTraffic.ts':
      'export const SITE_ADMIN_EMAIL = "";\nexport const OperationType = { CREATE: "create", UPDATE: "update", DELETE: "delete", LIST: "list", GET: "get", WRITE: "write" };\nexport function handleFirestoreError(err) { throw err; }\nexport function recordSiteTrafficHit() {}\nexport function isVerifiedFirebaseAdmin() { return false; }\nexport async function fetchAdminSiteTraffic() { throw new Error("OFFLINE"); }\n',
    'src/components/AdminTrafficModal.tsx': 'export function AdminTrafficModal() { return null; }\n',
    'src/components/SupportDonateModal.tsx': 'export function SupportDonateModal() { return null; }\n',
    'src/components/DemoVideoModal.tsx': 'export const DEMO_VIDEO_URL = "";\nexport const DEMO_CHAPTERS_URL = "";\nexport const DEMO_VIDEO_FILENAME = "";\nexport function DemoVideoModal() { return null; }\n',
    'src/components/SiteRatingWidget.tsx': 'export function SiteRatingCompactBadge() { return null; }\nexport function SiteRatingWidget() { return null; }\n',
    'src/lib/ratings.ts': `
export const RATING_FEATURES = ['Overall'];
export function getCachedRatingSummary() { return { totalRatings: 0, totalStars: 0, average: 0, star1: 0, star2: 0, star3: 0, star4: 0, star5: 0 }; }
export function getUserLocalRating() { return null; }
export async function fetchSiteRatingSummary() { return getCachedRatingSummary(); }
export async function fetchRecentSiteRatings() { return []; }
export async function submitSiteRating() { throw new Error('Offline mode'); }
`,
    'src/lib/donations.ts': `
export const BUY_ME_A_COFFEE_URL = 'https://buymeacoffee.com/123pdfworld';
export const DONATION_UPI_ID = 'sreenu8389-9@okaxis';
export const DONATION_UPI_PAYEE_NAME = 'Gunturu Srinivasa Reddy';
export const DONATION_QR_IMAGE_PATH = '';
export const DONATION_EMAIL_REGEX = /^[^\\s@\\r\\n]+@[^\\s@\\r\\n]+\\.[^\\s@\\r\\n]+$/;
export const DONATION_EMAIL_MAX = 254;
export const DONATION_NAME_MAX = 120;
export const DONATION_MOBILE_MAX = 24;
export const DONATION_REF_MAX = 80;
export function notifyDonationTaskCompleted() {}
export function subscribeDonationTaskCompleted() { return () => {}; }
export function hasUserDonated() { return false; }
export function markUserDonated() {}
export function isDonationAutoPromptMuted() { return true; }
export function muteDonationAutoPromptsForToday() {}
export function hasDonationPromptShownInSession() { return true; }
export function markDonationPromptShownInSession() {}
export function detectDefaultDonorRegion() { return 'international'; }
export function buildDonationUpiDeepLink() { return ''; }
export async function submitDonationConfirmation() { return { ok: false, error: 'Offline' }; }
export async function fetchAdminDonations() { return []; }
`,
    // Completely exclude Firebase Auth/Firestore and Google Identity Services (gsi/client) from MV3
    'src/lib/firebase.ts': `
export const DRIVE_SCOPES = [];
export const FIREBASE_PROJECT_ID = '';
export const GOOGLE_OAUTH_CLIENT_ID = '';
export const auth = { currentUser: null };
export const db = null;
export function getKeepLoggedInPreference() { return false; }
export function getSavedLoginHint() { return null; }
export async function setKeepLoggedInPreference() {}
export class UnauthorizedDomainError extends Error {
  constructor(hostname = '') {
    super('Offline Chrome Extension Reader');
    this.name = 'UnauthorizedDomainError';
    this.hostname = hostname;
  }
}
export function preloadGoogleIdentityScript() { return Promise.resolve(); }
export async function trySilentDriveTokenRestore() { return null; }
export async function ensureFreshDriveTokenIfKeptLoggedIn() { return { user: null, token: null }; }
export function initAuth(listeners) {
  if (listeners && typeof listeners.onSignedOut === 'function') {
    Promise.resolve().then(() => listeners.onSignedOut());
  }
  return () => {};
}
export async function signInWithGoogleDriveDirect() {
  throw new Error('Google Drive sync is disabled in the standalone offline Chrome Reader.');
}
export async function signInWithGoogleDrive() {
  throw new Error('Google Drive sync is disabled in the standalone offline Chrome Reader.');
}
export function getDriveAccessToken() { return null; }
export function clearDriveAccessToken() {}
export async function signOutGoogle() {}
export async function ensureFirebaseAuthFromDriveSession() { return null; }
export async function signInAdminFirebaseAuth() {
  throw new Error('Admin auth is disabled in the standalone offline Chrome Reader.');
}
`,
    'src/lib/googleDrive.ts': `
export const DOCFLOW_DRIVE_FOLDER_NAME = 'DocFlow';
export const DOCFLOW_WORKSPACE_INDEX_FILE = 'docflow-workspace.json';
export class DriveAuthError extends Error {
  constructor(message = 'Offline mode') {
    super(message);
    this.name = 'DriveAuthError';
  }
}
export function resetDriveSessionCache() {}
export function getCachedWorkspaceFileId() { return null; }
export function getCachedDocFlowFolderId() { return null; }
export function getDriveFolderUrl() { return null; }
export async function ensureDocFlowFolder() { throw new DriveAuthError('OFFLINE'); }
export async function listDocFlowDriveFiles() { return []; }
export async function uploadNewPdfToGoogleDrive() { throw new DriveAuthError('OFFLINE'); }
export async function overwritePdfInGoogleDrive() { throw new DriveAuthError('OFFLINE'); }
export async function downloadPdfFromGoogleDrive() { throw new DriveAuthError('OFFLINE'); }
export async function getDriveFileMeta() { throw new DriveAuthError('OFFLINE'); }
export async function deleteFileFromGoogleDrive() { throw new DriveAuthError('OFFLINE'); }
export async function readWorkspaceIndexFromDrive() { return null; }
export async function createWorkspaceIndexInDrive() { throw new DriveAuthError('OFFLINE'); }
export async function updateWorkspaceIndexInDrive() { throw new DriveAuthError('OFFLINE'); }
`,
    'src/lib/cloudSync.ts': `
export const MAX_CLOUD_PDF_BYTES = 100 * 1024 * 1024;
export function getWebDeviceId() { return 'chrome-extension-offline'; }
export function buildCurrentWebDevice() {
  return { id: 'chrome-extension-offline', name: 'Chrome Offline Reader', platform: 'chrome-extension', lastSeenAt: Date.now() };
}
export async function pullDriveWorkspace() {
  return { documents: [], folders: [], devices: [], annotationsByDoc: {} };
}
export async function uploadNewDocumentToDrive() { return null; }
export async function overwriteDocumentInDrive() { return null; }
export async function downloadDocumentBlobFromDrive() { return null; }
export async function deleteDocumentFromDrive() {}
export async function backfillLocalPdfsToDrive() { return 0; }
export async function saveWorkspaceIndexToDrive() {}
`,
    'src/lib/userAiScanner.ts': `
import { useState } from 'react';
export function resetGoogleAiScannerCache() {}
export function getSelectedAiEngine() { return 'offline'; }
export function setSelectedAiEngine() {}
export function useAiScannerEngine() {
  const [engine] = useState('offline');
  return [engine, () => {}];
}
export function mapOcrLangToGoogleHint() { return undefined; }
export async function isBrowserOnDeviceAiAvailable() { return false; }
export async function tryBrowserOnDeviceAiText() { return null; }
export async function exportGoogleScanDocToDocx() { throw new Error('Offline mode'); }
export async function runGoogleAccountImageOcr() { throw new Error('Offline mode'); }
export async function runGoogleAccountPdfOcr() { throw new Error('Offline mode'); }
export async function exportPdfToWordWithGoogleAccount() { throw new Error('Offline mode'); }
export function parseGoogleHtmlToLayoutPages() { return []; }
export async function detectEditableRegionsWithGoogleAccount() { return []; }
`,
  };

  /**
   * Strips unused hardcoded remote CDN fallback URLs inside third-party packages (e.g. tesseract.js
   * and its worker.min.js) so Chrome Web Store's MV3 static scanner never sees remotely hosted code URLs.
   * All workers and WASM cores are loaded strictly from bundled local `./ocr/` files.
   */
  function stripRemoteCodeUrls(code: string): string {
    return code
      .replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/tesseract\.js@v["']?\s*\+\s*[a-zA-Z0-9_$.]+\s*\+\s*["']\/dist\/worker\.min\.js/g, '"./ocr/worker.min.js"')
      .replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/tesseract\.js-core@v/g, './ocr/core-local-')
      .replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/tesseract\.js@v/g, './ocr/local-')
      .replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/@tesseract\.js-data\//g, './ocr/data/')
      .replace(/https:\/\/cdn\.jsdelivr\.net\/[^"'`\s)]+/g, './ocr/local')
      .replace(/https:\/\/unpkg\.com\/[^"'`\s)]+/g, './ocr/local')
      .replace(/https:\/\/tessdata\.projectnaptha\.com[^"'`\s)]*/g, './ocr')
      .replace(/"function"\s*!=\s*typeof\s+([a-zA-Z0-9_$]+)\s*&&\s*\(\1\s*=\s*new Function\(""\s*\+\s*\1\)\)/g, '"function" != typeof $1 && ($1 = function() {})');
  }

  return {
    base: './',
    define: {
      __DOCFLOW_PDF_WORKER_FILE__: JSON.stringify('pdf.worker.mjs'),
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'chrome-reader-module-stubs',
        enforce: 'pre',
        resolveId(source, importer) {
          if (source === 'virtual:pwa-register') {
            return '\0stub:virtual:pwa-register';
          }
          // Block any accidental direct firebase or @google/genai import in MV3 bundle
          if (
            source === 'firebase/app' ||
            source === 'firebase/auth' ||
            source === 'firebase/firestore' ||
            source === 'firebase/firestore/lite' ||
            source.startsWith('@firebase/') ||
            source === '@google/genai'
          ) {
            return '\0stub:empty-online-sdk';
          }
          if (importer && source.startsWith('.')) {
            const resolved = path.resolve(path.dirname(importer), source);
            for (const ext of ['', '.tsx', '.ts']) {
              const rel = path.relative(rootDir, resolved + ext).replace(/\\/g, '/');
              if (rel in STUBBED_MODULES) {
                return `\0stub:${rel}`;
              }
            }
          }
          return null;
        },
        load(id) {
          if (id === '\0stub:empty-online-sdk') {
            return 'export default {};\n';
          }
          if (id.startsWith('\0stub:')) {
            const key = id.slice('\0stub:'.length);
            return STUBBED_MODULES[key] ?? null;
          }
          return null;
        },
      },
      {
        name: 'strip-remote-code-urls-mv3',
        generateBundle(_options, bundle) {
          for (const item of Object.values(bundle)) {
            if (item.type === 'chunk' && typeof item.code === 'string') {
              item.code = stripRemoteCodeUrls(item.code);
            }
          }
        },
      },
      {
        name: 'sanitize-mv3-chrome-reader-html',
        transformIndexHtml: {
          order: 'post',
          handler(html) {
            return html
              .replace(/<title>[\s\S]*?<\/title>/i, '<title>123PDFWORLD – Offline PDF Reader</title>')
              // Strip JSON-LD inline script block
              .replace(/<script\s+type="application\/ld\+json"[\s\S]*?<\/script>/gi, '')
              // Strip Google Tag / Google Analytics scripts (strict MV3 CSP & offline-only reader)
              .replace(
                /<script[^>]*googletagmanager\.com\/(?:gtm\.js|gtag\/js)[\s\S]*?<\/script>/gi,
                '',
              )
              .replace(/<script>\s*window\.dataLayer\s*=[\s\S]*?<\/script>/gi, '')
              // Strip all remaining inline <script> blocks (without src=) for strict MV3 CSP compliance
              .replace(/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/gi, '')
              // Strip Google AdSense script and account meta
              .replace(
                /<script[^>]*googlesyndication\.com\/pagead\/js\/adsbygoogle\.js[\s\S]*?<\/script>/gi,
                '',
              )
              .replace(/<meta[^>]*name="google-adsense-account"[^>]*>/gi, '')
              // Strip external preconnect/font links & inline onload handlers (strict MV3 CSP compliance)
              .replace(/<link[^>]*fonts\.googleapis\.com[^>]*>/gi, '')
              .replace(/<link[^>]*fonts\.gstatic\.com[^>]*>/gi, '')
              .replace(/<link[^>]*pagead2\.googlesyndication\.com[^>]*>/gi, '')
              .replace(/<noscript>[\s\S]*?<\/noscript>/gi, '')
              // Normalize icon paths to bundled extension icons (zero 404s)
              .replace(/href="\.?\/pwa-192x192\.png"/gi, 'href="../icons/icon-128.png"')
              .replace(/href="\.?\/apple-touch-icon\.png"/gi, 'href="../icons/icon-128.png"')
              .replace(/<link[^>]*rel="alternate icon"[^>]*>/gi, '')
              // Inject synchronous Chrome Extension bridge shim BEFORE Vite module scripts
              .replace(
                /<script\s+type="module"/i,
                '<script src="./chrome-bridge.js"></script>\n    <script type="module"',
              )
              // Strip entire static web SEO fallback inside #root (including nested FAQ divs & footer)
              .replace(
                /<div id="root">[\s\S]*<\/div>(?=\s*(?:<script|<\/body>))/i,
                '<div id="root"></div>',
              );
          },
        },
      },
      {
        name: 'finalize-chrome-reader-bundle',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error || !fs.existsSync(outDir)) return;

          // Sync exact modern, human-readable (non-minified, non-legacy) PDF.js worker for Chrome 102+ MV3.
          // Avoids legacy core-js IE8 polyfills (ActiveXObject / "java" + "script:") flagged by Chrome Web Store Red Titanium.
          const modernWorkerSrc = path.resolve(
            rootDir,
            'node_modules/pdfjs-dist/build/pdf.worker.mjs',
          );
          if (fs.existsSync(modernWorkerSrc)) {
            fs.copyFileSync(modernWorkerSrc, path.join(outDir, 'pdf.worker.mjs'));
          }

          // Copy synchronous Chrome extension native bridge into reader/
          const bridgeSrc = path.resolve(rootDir, 'chrome-extension/chrome-bridge.js');
          if (fs.existsSync(bridgeSrc)) {
            fs.copyFileSync(bridgeSrc, path.join(outDir, 'chrome-bridge.js'));
          }

          // Sanitize copied ocr/worker.min.js to remove unused jsDelivr CDN fallback strings
          // and dead webpack IE `new Function("return this")()` fallback (Chrome 102+ has native globalThis).
          const ocrWorkerPath = path.join(outDir, 'ocr/worker.min.js');
          if (fs.existsSync(ocrWorkerPath)) {
            const rawWorker = fs.readFileSync(ocrWorkerPath, 'utf8');
            const sanitizedWorker = stripRemoteCodeUrls(rawWorker).replace(
              /try\{return this\|\|new Function\("return this"\)\(\)\}catch\(([a-zA-Z0-9_$]+)\)\{/g,
              'try{return self}catch($1){',
            );
            fs.writeFileSync(ocrWorkerPath, sanitizedWorker, 'utf8');
          }

          // Prune web-only / desktop-only static files and legacy minified PDF worker
          for (const rel of [
            'pdf.worker.min.mjs',
            'astachamma',
            '.well-known',
            'og-card.jpg',
            'og-banner.png',
            'ads.txt',
            'app-ads.txt',
            'llms.txt',
            'robots.txt',
            'sitemap.xml',
            'assets/aistudio',
            'demo',
            'appx',
            'docflow-app.ico',
            'favicon.ico',
            'apple-touch-icon.png',
            'pwa-192x192.png',
            'pwa-512x512.png',
            'pwa-maskable-512x512.png',
            'pdf-file-icon.ico',
            'pdf-file-icon.svg',
            'pdf-file-icon-48.png',
            'pdf-file-icon-96.png',
            'pdf-file-icon-192.png',
            'pdf-file-icon-256.png',
            'pdf-file-icon-512.png',
            'privacy-policy.html',
            'terms-and-conditions.html',
            'about.html',
            'support.html',
            // Chrome 102+ supports WebAssembly SIMD natively; omit redundant non-SIMD fallback core
            'ocr/tesseract-core-lstm.wasm',
            'ocr/tesseract-core-lstm.wasm.js',
          ]) {
            const target = path.join(outDir, rel);
            if (fs.existsSync(target)) {
              fs.rmSync(target, { recursive: true, force: true });
            }
          }
        },
      },
    ],
    build: {
      outDir,
      emptyOutDir: true,
      // Emit human-readable, non-obfuscated JS/CSS bundles for Chrome Web Store Code Readability compliance
      minify: false,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('/node_modules/')) return undefined;
            if (
              id.includes('/node_modules/react/') ||
              id.includes('/node_modules/react-dom/') ||
              id.includes('/node_modules/scheduler/')
            ) {
              return 'vendor-react';
            }
            return undefined;
          },
        },
      },
    },
    resolve: {
      alias: [
        { find: /^pdfjs-dist$/, replacement: 'pdfjs-dist/build/pdf.mjs' },
        { find: '@', replacement: path.resolve(rootDir, '.') },
      ],
    },
  };
});
