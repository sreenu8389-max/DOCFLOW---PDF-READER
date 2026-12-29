import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

/**
 * Lightweight standalone Reader renderer build for the native Electron desktop app
 * (.exe on Windows, .AppImage and .deb on Linux).
 *
 * Uses build-time module stubbing (never post-build JS deletion) so heavy online-only
 * studio features (PhotoScanner, AiStudio, PdfOrganizer, docx, xlsx, pptxgenjs, AdSense)
 * are cleanly excluded from the module graph while guaranteeing every emitted JS/CSS
 * import resolves 100% offline inside the packaged Electron app.
 */
export default defineConfig(() => {
  const rootDir = import.meta.dirname;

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
      'export const SITE_ADMIN_EMAIL = "";\nexport const OperationType = { CREATE: "create", UPDATE: "update", DELETE: "delete", LIST: "list", GET: "get", WRITE: "write" };\nexport function handleFirestoreError(err) { throw err; }\nexport function recordSiteTrafficHit() {}\nexport function isVerifiedFirebaseAdmin() { return false; }\nexport async function fetchAdminSiteTraffic() { throw new Error("OFFLINE"); }\n',
    'src/components/AdminTrafficModal.tsx': 'export function AdminTrafficModal() { return null; }\n',
    'src/components/DemoVideoModal.tsx': 'export const DEMO_VIDEO_URL = "";\nexport const DEMO_VIDEO_FILENAME = "";\nexport function DemoVideoModal() { return null; }\n',
  };

  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'native-reader-module-stubs',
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
        name: 'clean-native-reader-html',
        transformIndexHtml(html) {
          return html
            // Update window title for native desktop/mobile app
            .replace(/<title>[\s\S]*?<\/title>/i, '<title>123PDFWORLD Reader</title>')
            // Inject synchronous Android WebView native bridge shim (no-op on Desktop/Electron)
            .replace(
              /<\/head>/i,
              '  <script src="./android-bridge.js"></script>\n</head>',
            )
            // Remove Google Tag / Google Analytics scripts from native offline reader
            .replace(
              /<script[^>]*googletagmanager\.com\/(?:gtm\.js|gtag\/js)[\s\S]*?<\/script>/gi,
              '',
            )
            .replace(/<script>\s*window\.dataLayer\s*=[\s\S]*?<\/script>/gi, '')
            // Remove online Google AdSense script from native offline reader
            .replace(
              /<script[^>]*googlesyndication\.com\/pagead\/js\/adsbygoogle\.js[\s\S]*?<\/script>/gi,
              '',
            )
            // Remove entire static web SEO fallback inside #root (including nested FAQ divs & footer)
            .replace(
              /<div id="root">[\s\S]*<\/div>(?=\s*(?:<script|<\/body>))/i,
              '<div id="root"></div>',
            );
        },
      },
      {
        name: 'prune-non-reader-static-public-files',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const outDir = path.resolve(rootDir, 'desktop-reader/renderer-dist');
          if (!fs.existsSync(outDir)) return;

          // Always sync the polyfilled legacy PDF.js worker matching the installed pdfjs-dist version
          const legacyWorkerSrc = path.resolve(
            rootDir,
            'node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs',
          );
          if (fs.existsSync(legacyWorkerSrc)) {
            fs.copyFileSync(legacyWorkerSrc, path.join(outDir, 'pdf.worker.min.mjs'));
          }

          // Always ensure desktop-reader/build/, build/icons/, and build/appx/ contain required Windows/Store/Linux installer icons
          const desktopBuildDir = path.resolve(rootDir, 'desktop-reader/build');
          const desktopIconsDir = path.join(desktopBuildDir, 'icons');
          const desktopAppxDir = path.join(desktopBuildDir, 'appx');
          fs.mkdirSync(desktopIconsDir, { recursive: true });
          fs.mkdirSync(desktopAppxDir, { recursive: true });
          const iconCopies: Array<[string, string]> = [
            ['public/docflow-app.ico', 'icon.ico'],
            ['public/pdf-file-icon.ico', 'pdf-file-icon.ico'],
            ['public/pwa-512x512.png', 'icon.png'],
            ['public/pwa-512x512.png', 'icons/512x512.png'],
            ['public/pwa-192x192.png', 'icons/192x192.png'],
            ['public/appx/StoreLogo.png', 'appx/StoreLogo.png'],
            ['public/appx/Square44x44Logo.png', 'appx/Square44x44Logo.png'],
            ['public/appx/Square150x150Logo.png', 'appx/Square150x150Logo.png'],
            ['public/appx/Wide310x150Logo.png', 'appx/Wide310x150Logo.png'],
          ];
          for (const [srcRel, destName] of iconCopies) {
            const srcAbs = path.resolve(rootDir, srcRel);
            if (fs.existsSync(srcAbs)) {
              fs.copyFileSync(srcAbs, path.join(desktopBuildDir, destName));
            }
          }
          const nshPath = path.join(desktopBuildDir, 'installer.nsh');
          fs.writeFileSync(
            nshPath,
            '!macro customInstall\n  WriteRegStr SHCTX "${UNINSTALL_REGISTRY_KEY}" "Publisher" "VIKSHIT BHARAT TECHNOLOGIES"\n  WriteRegStr SHCTX "${UNINSTALL_REGISTRY_KEY}" "URLInfoAbout" "https://123pdfworld.com"\n!macroend\n',
          );

          // Keep all 16 offline Indian OCR traineddata models (ocr/) and offline Indic TTS WASM (tts/)
          // so standalone desktop & Android readers support English + all 22 Indian languages 100% offline.
          // Only prune web-only SEO/ads and build-only Store tile assets.
          for (const rel of [
            'og-card.jpg',
            'ads.txt',
            'app-ads.txt',
            'llms.txt',
            'robots.txt',
            'sitemap.xml',
            'assets/aistudio',
            'astachamma',
            'demo',
            'appx',
          ]) {
            const target = path.join(outDir, rel);
            if (fs.existsSync(target)) {
              fs.rmSync(target, { recursive: true, force: true });
            }
          }

          // Copy Android WebView native bridge shim into renderer output and sync into Android assets
          const bridgeSrc = path.resolve(rootDir, 'android-reader/android-bridge.js');
          if (fs.existsSync(bridgeSrc)) {
            fs.copyFileSync(bridgeSrc, path.join(outDir, 'android-bridge.js'));
          }
          const androidReaderDir = path.resolve(rootDir, 'android-reader/app/src/main/assets/reader');
          if (fs.existsSync(path.resolve(rootDir, 'android-reader/app/src/main'))) {
            fs.rmSync(androidReaderDir, { recursive: true, force: true });
            fs.mkdirSync(androidReaderDir, { recursive: true });
            fs.cpSync(outDir, androidReaderDir, { recursive: true, force: true });
          }
        },
      },
    ],
    build: {
      outDir: path.resolve(rootDir, 'desktop-reader/renderer-dist'),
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
