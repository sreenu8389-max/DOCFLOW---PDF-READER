import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.ico',
          'apple-touch-icon.png',
          'logo-123pdfworld.png',
          'icon.svg',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'docflow-app.ico',
          'pdf-file-icon.ico',
          'pdf-file-icon.svg',
          'pdf-file-icon-48.png',
          'pdf-file-icon-96.png',
          'pdf-file-icon-192.png',
          'pdf-file-icon-256.png',
          'pdf-file-icon-512.png',
          'privacy-policy.html',
          'terms-and-conditions.html',
          'ads.txt',
          'app-ads.txt',
        ],
        manifest: {
          id: '/',
          name: '123PDFWORLD Reader',
          short_name: '123PDFWORLD',
          description:
            'Standalone offline PDF reader with view, highlight, 128-bit password lock, eSign, X.509 & USB DSC token digital signatures, and Google Drive handoff to 123pdfworld.com.',
          theme_color: '#2563EB',
          background_color: '#F8FAFC',
          display: 'standalone',
          display_override: ['window-controls-overlay', 'standalone'],
          start_url: '/?mode=reader',
          scope: '/',
          categories: ['productivity', 'utilities'],
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
          file_handlers: [
            {
              name: '123PDFWORLD Offline PDF Reader',
              action: '/?mode=reader',
              accept: {
                'application/pdf': ['.pdf'],
              },
              launch_type: 'single-client',
              icons: [
                {
                  src: '/pdf-file-icon-48.png',
                  sizes: '48x48',
                  type: 'image/png',
                },
                {
                  src: '/pdf-file-icon-96.png',
                  sizes: '96x96',
                  type: 'image/png',
                },
                {
                  src: '/pdf-file-icon-192.png',
                  sizes: '192x192',
                  type: 'image/png',
                },
                {
                  src: '/pdf-file-icon-256.png',
                  sizes: '256x256',
                  type: 'image/png',
                },
                {
                  src: '/pdf-file-icon-512.png',
                  sizes: '512x512',
                  type: 'image/png',
                },
              ],
            },
          ] as unknown as Array<{action: string; accept: Record<string, string[]>}>,
          shortcuts: [
            {
              name: '123PDFWORLD Offline Reader',
              short_name: 'Offline Reader',
              description: 'View, highlight, lock, eSign & USB DSC certificate-sign local PDFs offline',
              url: '/?mode=reader',
              icons: [{src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png'}],
            },
            {
              name: 'Open 123pdfworld.com (Online)',
              short_name: 'Online Studio',
              description: 'Online-only OCR, photo scanner, organizer & Office converter',
              url: '/',
              icons: [{src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png'}],
            },
          ],
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
          globPatterns: ['**/*.{js,mjs,css,html,ico,png,svg,woff,woff2,wasm}'],
          globIgnores: [
            '**/og-card.jpg',
            '**/og-banner.png',
            '**/assets/aistudio/**',
            '**/ocr/**',
            '**/tts/**',
            '**/assets/PhotoScanner-*.js',
            '**/assets/AiStudio-*.js',
            '**/assets/PdfOrganizer-*.js',
          ],
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [
            /^\/api\//,
            /^\/ads\.txt$/,
            /^\/app-ads\.txt$/,
            /^\/robots\.txt$/,
            /^\/sitemap(\.xml)?\/?$/,
            /^\/privacy-policy(\/|\.html)?$/,
            /^\/terms-and-conditions(\/|\.html)?$/,
            /^\/privacy(\/|\.html)?$/,
            /^\/terms(\/|\.html)?$/,
          ],
          runtimeCaching: [
            {
              urlPattern: /\/ocr\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'docflow-fast-ocr-cache',
                expiration: {
                  maxEntries: 40,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/raw\.githubusercontent\.com\/tesseract-ocr\/tessdata_fast\/main\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'docflow-github-tessdata-cache',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\/tts\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'docflow-offline-tts-cache',
                expiration: {
                  maxEntries: 6,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          const legacyWorkerSrc = path.resolve(
            __dirname,
            'node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs',
          );
          if (fs.existsSync(distDir) && fs.existsSync(legacyWorkerSrc)) {
            fs.copyFileSync(legacyWorkerSrc, path.join(distDir, 'pdf.worker.min.mjs'));
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('/node_modules/')) return undefined;
            if (id.includes('/node_modules/firebase/') || id.includes('/node_modules/@firebase/')) {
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
        {find: /^pdfjs-dist$/, replacement: 'pdfjs-dist/legacy/build/pdf.mjs'},
        {find: '@', replacement: path.resolve(__dirname, '.')},
      ],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
