import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

/**
 * Lightweight standalone Reader renderer build for the native Electron desktop app
 * (.exe on Windows, .AppImage and .deb on Linux).
 *
 * Excludes heavy online-only OCR language packs (/ocr/*.traineddata.gz) and
 * studio-only bundles (PhotoScanner, AiStudio, PdfOrganizer, docx, xlsx) so the
 * compiled native desktop PDF Reader stays lean, fast, and 100% offline.
 */
export default defineConfig(() => {
  const rootDir = import.meta.dirname;
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'stub-pwa-register-for-native-desktop',
        resolveId(id) {
          if (id === 'virtual:pwa-register') return '\0virtual:pwa-register';
          return null;
        },
        load(id) {
          if (id === '\0virtual:pwa-register') {
            return 'export function registerSW() { return () => Promise.resolve(); }\n';
          }
          return null;
        },
      },
      {
        name: 'prune-online-only-studio-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const outDir = path.resolve(rootDir, 'desktop-reader/renderer-dist');
          if (!fs.existsSync(outDir)) return;

          // Remove heavy OCR traineddata packs and web-only social/ad files from native reader bundle
          for (const rel of [
            'ocr',
            'og-card.jpg',
            'ads.txt',
            'robots.txt',
            'sitemap.xml',
            'assets/aistudio',
          ]) {
            const target = path.join(outDir, rel);
            if (fs.existsSync(target)) {
              fs.rmSync(target, { recursive: true, force: true });
            }
          }

          // Remove online-only studio JS chunks (they are only lazy-loaded in online Studio mode)
          const assetsDir = path.join(outDir, 'assets');
          if (fs.existsSync(assetsDir)) {
            for (const entry of fs.readdirSync(assetsDir)) {
              if (
                entry.startsWith('studio-online-') ||
                entry.startsWith('PhotoScanner-') ||
                entry.startsWith('AiStudio-') ||
                entry.startsWith('PdfOrganizer-')
              ) {
                fs.rmSync(path.join(assetsDir, entry), { force: true });
              }
            }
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
            if (
              id.includes('/src/components/PhotoScanner') ||
              id.includes('/src/components/AiStudio') ||
              id.includes('/src/components/PdfOrganizer') ||
              id.includes('/src/lib/officeExport') ||
              id.includes('/node_modules/docx/') ||
              id.includes('/node_modules/xlsx/')
            ) {
              return 'studio-online';
            }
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
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
  };
});
