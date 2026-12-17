import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

/**
 * Standalone Offline PDF Reader renderer build for the Chrome Web Store Manifest V3 Extension.
 *
 * Outputs directly into `chrome-extension/reader/` with:
 * - Zero remote scripts, zero inline scripts, zero inline event handlers (strict MV3 CSP)
 * - Build-time module stubbing for online-only studio modules (PhotoScanner, AiStudio, PdfOrganizer, AdSense)
 * - Bundled PDF.js worker, Tesseract SIMD WASM + all 16 English/Indian offline OCR models, and eSpeak-NG offline TTS WASM
 * - Synchronous `chrome-bridge.js` shim activating 100% standalone offline Reader mode
 */
export default defineConfig(() => {
  const rootDir = import.meta.dirname;
  const outDir = path.resolve(rootDir, 'chrome-extension/reader');

  const STUBBED_MODULES: Record<string, string> = {
    'virtual:pwa-register': 'export function registerSW() { return () => Promise.resolve(); }\n',
    'src/components/PhotoScanner.tsx': 'export function PhotoScanner() { return null; }\n',
    'src/components/AiStudio.tsx': 'export function AiStudio() { return null; }\n',
    'src/components/PdfOrganizer.tsx': 'export function PdfOrganizer() { return null; }\n',
    'src/components/GoogleAdSlot.tsx': 'export function GoogleAdSlot() { return null; }\n',
    'src/lib/adsense.ts': 'export function ensureAdSenseScriptLoaded() {}\n',
    'src/lib/analytics.ts':
      'export function getGaMeasurementId() { return null; }\nexport function initGoogleAnalytics() { return false; }\nexport function trackAnalyticsPageView() {}\nexport function trackAnalyticsEvent() {}\n',
    'src/lib/siteTraffic.ts':
      'export const SITE_ADMIN_EMAIL = "";\nexport function recordSiteTrafficHit() {}\nexport function isVerifiedFirebaseAdmin() { return false; }\nexport async function fetchAdminSiteTraffic() { throw new Error("OFFLINE"); }\n',
    'src/components/AdminTrafficModal.tsx': 'export function AdminTrafficModal() { return null; }\n',
  };

  return {
    base: './',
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
          if (id.startsWith('\0stub:')) {
            const key = id.slice('\0stub:'.length);
            return STUBBED_MODULES[key] ?? null;
          }
          return null;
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

          // Sync exact PDF.js worker matching installed pdfjs-dist version
          const legacyWorkerSrc = path.resolve(
            rootDir,
            'node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs',
          );
          if (fs.existsSync(legacyWorkerSrc)) {
            fs.copyFileSync(legacyWorkerSrc, path.join(outDir, 'pdf.worker.min.mjs'));
          }

          // Copy synchronous Chrome extension native bridge into reader/
          const bridgeSrc = path.resolve(rootDir, 'chrome-extension/chrome-bridge.js');
          if (fs.existsSync(bridgeSrc)) {
            fs.copyFileSync(bridgeSrc, path.join(outDir, 'chrome-bridge.js'));
          }

          // Prune web-only / desktop-only static files to keep Chrome Web Store package lean
          for (const rel of [
            'og-card.jpg',
            'og-banner.png',
            'ads.txt',
            'app-ads.txt',
            'llms.txt',
            'robots.txt',
            'sitemap.xml',
            'assets/aistudio',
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
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('/node_modules/')) return undefined;
            if (
              id.includes('/node_modules/firebase/') ||
              id.includes('/node_modules/@firebase/')
            ) {
              return 'vendor-firebase';
            }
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
        { find: /^pdfjs-dist$/, replacement: 'pdfjs-dist/legacy/build/pdf.mjs' },
        { find: '@', replacement: path.resolve(rootDir, '.') },
      ],
    },
  };
});
