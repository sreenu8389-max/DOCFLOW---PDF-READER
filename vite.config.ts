import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import {
  FEATURE_PAGES,
  FEATURE_PAGES_BY_SLUG,
  SITE_ORIGIN,
} from './src/lib/featurePages';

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
          'llms.txt',
          'llms-full.txt',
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
            '**/demo/**',
            '**/ocr/**',
            '**/tts/**',
            '**/tools/**',
            '**/.well-known/**',
            '**/astachamma/**',
            '**/assets/PhotoScanner-*.js',
            '**/assets/AiStudio-*.js',
            '**/assets/PdfOrganizer-*.js',
          ],
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [
            /^\/__\//,
            /^\/api\//,
            /^\/demo\//,
            /^\/\.well-known\//,
            /^\/astachamma(\/|$)/,
            /^\/ads\.txt$/,
            /^\/app-ads\.txt$/,
            /^\/llms(-full)?\.txt$/,
            /^\/robots\.txt$/,
            /^\/sitemap([_-][a-z0-9-]+)?(\.xml)?\/?$/,
            /^\/privacy-policy(\/|\.html)?$/,
            /^\/terms-and-conditions(\/|\.html)?$/,
            /^\/privacy(\/|\.html)?$/,
            /^\/terms(\/|\.html)?$/,
            /^\/(about|team|founders|developer)(\/|\.html)?$/,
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
      // Emits unique, self-canonical static HTML files for /editor, /scanner, /organize, and /convert
      // so crawlers and AI search bots see accurate canonicals, unique titles/descriptions, valid JSON-LD,
      // >350 unique words, and >30% text-to-HTML ratio on every route in sitemap.xml.
      {
        name: 'generate-seo-route-html',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          const indexPath = path.join(distDir, 'index.html');
          if (!fs.existsSync(indexPath)) return;

          const compactHtml = (html: string) =>
            html
              .replace(/>\s+</g, '><')
              .replace(/\n\s+/g, ' ')
              .trim();

          const baseIndexHtml = fs.readFileSync(indexPath, 'utf8');
          const escAttr = (s: string) =>
            s
              .replace(/&/g, '&amp;')
              .replace(/"/g, '&quot;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;');

          const routeDefs: Array<{
            file: string;
            path: string;
            title: string;
            description: string;
            crumbName: string;
            bodyHtml: string;
          }> = [
            {
              file: 'editor.html',
              path: '/editor',
              title: 'Free Online PDF Viewer, Editor & Signer | 123PDFWORLD',
              description:
                'View, edit PDF text directly on the page, highlight, whiteout, draw, add stamps, apply eSignatures or USB DSC certificates, and read PDFs aloud free in your browser.',
              crumbName: 'PDF Viewer & Editor',
              bodyHtml: `<main class="max-w-4xl mx-auto my-10 p-7 bg-white border border-slate-200 rounded-2xl">
                <header class="border-b border-slate-200 pb-5 mb-6">
                  <h1 class="text-3xl font-extrabold text-slate-900 mb-2">Free Online PDF Viewer, In-Place Text Editor &amp; Digital Signer</h1>
                  <p class="text-slate-600">Open any PDF document instantly inside 123PDFWORLD to read multi-page layouts smoothly, edit existing words directly on the document without pop-up boxes, add annotations, and apply legally structured electronic or X.509 certificate signatures—all locally in your browser.</p>
                </header>
                <section class="mb-6">
                  <h2 class="text-xl font-bold text-slate-800 mb-3">Direct On-Page Editing &amp; Font Preservation</h2>
                  <p class="text-slate-700 mb-3">Click any detected text block to edit words directly on the page. 123PDFWORLD samples the original page background, detects serif, sans-serif, and monospace font families, matches text size and ink color, and supports re-editing saved edits across English, Hindi, Telugu, Tamil, Kannada, Malayalam, Bengali, and global scripts.</p>
                  <ul class="space-y-2 list-disc pl-5 text-slate-700">
                    <li><strong>Annotations &amp; Markup:</strong> Highlight passages, draw freehand ink strokes, insert sticky comments, whiteout sensitive details, and add custom approval stamps.</li>
                    <li><strong>Visual &amp; Certificate Signatures:</strong> Draw or upload handwritten signatures, or sign locally using PFX/P12 X.509 certificates and Windows or Linux USB DSC hardware tokens without uploading private keys.</li>
                    <li><strong>Built-In Read Aloud Voice Reader:</strong> Listen to long PDFs hands-free with adjustable reading speed, sentence highlighting, and offline speech synthesis for English and Indian languages.</li>
                    <li><strong>128-Bit Password Protection &amp; Instant Export:</strong> Flatten annotations cleanly into a fresh PDF, protect confidential files with a password, or sync directly to your personal Google Drive.</li>
                  </ul>
                </section>
                <section class="mb-6">
                  <h2 class="text-xl font-bold text-slate-800 mb-3">Private Browser Execution &amp; Offline Reader</h2>
                  <p class="text-slate-700">Your documents are rendered and edited inside your browser memory with zero mandatory third-party server uploads. For everyday offline reading and quick signing, you can also install the 123PDFWORLD Progressive Web App or standalone Chrome reader extension.</p>
                </section>
                <footer class="mt-8 pt-4 border-t border-slate-200 text-sm text-slate-600 flex flex-wrap gap-4">
                  <a href="/" class="text-blue-600 underline">Home Library</a>
                  <a href="/scanner" class="text-blue-600 underline">Document Scanner</a>
                  <a href="/organize" class="text-blue-600 underline">Organize &amp; Compress</a>
                  <a href="/convert" class="text-blue-600 underline">OCR &amp; Convert</a>
                  <a href="/privacy" class="text-blue-600 underline">Privacy Policy</a>
                  <a href="/terms" class="text-blue-600 underline">Terms &amp; Conditions</a>
                </footer>
              </main>`,
            },
            {
              file: 'scanner.html',
              path: '/scanner',
              title: 'Live Camera & Photo-to-PDF Scanner | 123PDFWORLD',
              description:
                'Scan paper documents into crisp multi-page A4 PDFs using your laptop webcam, phone camera, or desktop flatbed scanner with four-corner flattening and OCR.',
              crumbName: 'PDF Document Scanner',
              bodyHtml: `<main class="max-w-4xl mx-auto my-10 p-7 bg-white border border-slate-200 rounded-2xl">
                <header class="border-b border-slate-200 pb-5 mb-6">
                  <h1 class="text-3xl font-extrabold text-slate-900 mb-2">Live Camera, Photo &amp; Hardware Document-to-PDF Scanner</h1>
                  <p class="text-slate-600">Turn physical contracts, textbooks, invoices, IDs, and handwritten notes into clean, print-ready multi-page A4 PDFs directly from your browser. Capture pages with a laptop webcam, smartphone camera, imported gallery photos, or connected USB and network flatbed scanners.</p>
                </header>
                <section class="mb-6">
                  <h2 class="text-xl font-bold text-slate-800 mb-3">Smart Perspective Flattening &amp; Enhancement Filters</h2>
                  <p class="text-slate-700 mb-3">Every captured photo is processed locally on your device so tilted angles, dark shadows, and uneven desk lighting are corrected before assembly into a PDF document.</p>
                  <ul class="space-y-2 list-disc pl-5 text-slate-700">
                    <li><strong>Precision Four-Corner Crop:</strong> Automatically detects page edges and lets you drag any corner handle to dewarp angled pages into straight A4 sheets.</li>
                    <li><strong>Document Enhancement Modes:</strong> Switch between Original Color, Flat Paper shadow removal, Crisp Document contrast, and Black-and-White Ink mode for razor-sharp text.</li>
                    <li><strong>Multi-Page Batch Assembly:</strong> Scan dozens of pages in sequence, reorder or rotate individual scans, run instant multilingual OCR to extract editable text, and export a single compact PDF.</li>
                    <li><strong>Local Hardware Scanner Bridge:</strong> Connect compatible WIA, AirScan, or SANE desktop flatbed and automatic document feeder scanners over loopback localhost without cloud relay servers.</li>
                  </ul>
                </section>
                <section class="mb-6">
                  <h2 class="text-xl font-bold text-slate-800 mb-3">Zero Cloud Uploads for Sensitive Scans</h2>
                  <p class="text-slate-700">Camera streams and scanned page images stay strictly on your device. Save finished PDFs directly to your local downloads folder, open them in the 123PDFWORLD editor for signing, or optionally back them up to your personal Google Drive.</p>
                </section>
                <footer class="mt-8 pt-4 border-t border-slate-200 text-sm text-slate-600 flex flex-wrap gap-4">
                  <a href="/" class="text-blue-600 underline">Home Library</a>
                  <a href="/editor" class="text-blue-600 underline">PDF Editor</a>
                  <a href="/organize" class="text-blue-600 underline">Organize &amp; Compress</a>
                  <a href="/convert" class="text-blue-600 underline">OCR &amp; Convert</a>
                  <a href="/privacy" class="text-blue-600 underline">Privacy Policy</a>
                  <a href="/terms" class="text-blue-600 underline">Terms &amp; Conditions</a>
                </footer>
              </main>`,
            },
            {
              file: 'organize.html',
              path: '/organize',
              title: 'Merge, Split, Rotate & Compress PDFs Free | 123PDFWORLD',
              description:
                'Combine multiple PDF files, extract page ranges, drag thumbnails to reorder or rotate pages, lock with 128-bit passwords, and compress large PDFs locally in your browser.',
              crumbName: 'Organize & Compress PDFs',
              bodyHtml: `<main class="max-w-4xl mx-auto my-10 p-7 bg-white border border-slate-200 rounded-2xl">
                <header class="border-b border-slate-200 pb-5 mb-6">
                  <h1 class="text-3xl font-extrabold text-slate-900 mb-2">Merge, Split, Reorder, Rotate &amp; Compress PDFs Locally</h1>
                  <p class="text-slate-600">Take full control of multi-page PDF files without waiting for slow server uploads or file-size paywalls. 123PDFWORLD lets you combine documents, split custom page ranges, rearrange visual page thumbnails, rotate upside-down scans, and shrink oversized PDFs right inside your browser.</p>
                </header>
                <section class="mb-6">
                  <h2 class="text-xl font-bold text-slate-800 mb-3">All Essential Page Organization Tools</h2>
                  <p class="text-slate-700 mb-3">Every page operation runs locally with fast client-side PDF assembly, keeping financial statements, legal agreements, and personal records completely private.</p>
                  <ul class="space-y-2 list-disc pl-5 text-slate-700">
                    <li><strong>Merge Multiple PDFs:</strong> Queue several PDF documents, drag files or individual pages into the exact order you want, and combine them into one clean file.</li>
                    <li><strong>Split &amp; Extract Ranges:</strong> Extract specific pages such as 1-5 or 10-14 into a separate PDF, or delete unwanted blank and duplicate pages with one click.</li>
                    <li><strong>Visual Thumbnail Reorder &amp; Rotation:</strong> Preview every page as a crisp thumbnail, drag to reorder sections effortlessly, and rotate individual pages 90 or 180 degrees.</li>
                    <li><strong>Smart Local Compression &amp; Security:</strong> Reduce heavy scanned PDF sizes for email attachments and portal uploads while preserving readable text, or protect finished documents with 128-bit PDF encryption.</li>
                  </ul>
                </section>
                <section class="mb-6">
                  <h2 class="text-xl font-bold text-slate-800 mb-3">Instant Download &amp; Seamless Workflow</h2>
                  <p class="text-slate-700">Save organized PDFs straight to your computer, keep them in your local browser library for offline access, or open any merged file immediately in the 123PDFWORLD editor or Office converter.</p>
                </section>
                <footer class="mt-8 pt-4 border-t border-slate-200 text-sm text-slate-600 flex flex-wrap gap-4">
                  <a href="/" class="text-blue-600 underline">Home Library</a>
                  <a href="/editor" class="text-blue-600 underline">PDF Editor</a>
                  <a href="/scanner" class="text-blue-600 underline">Document Scanner</a>
                  <a href="/convert" class="text-blue-600 underline">OCR &amp; Convert</a>
                  <a href="/privacy" class="text-blue-600 underline">Privacy Policy</a>
                  <a href="/terms" class="text-blue-600 underline">Terms &amp; Conditions</a>
                </footer>
              </main>`,
            },
            {
              file: 'convert.html',
              path: '/convert',
              title: 'Offline PDF OCR & Office Converter | 123PDFWORLD',
              description:
                'Run offline multilingual OCR on scanned PDFs in English, Indian, and world languages, and convert PDFs to editable Word (.docx), Excel (.xlsx), PowerPoint (.pptx), and images.',
              crumbName: 'OCR & Office Converter',
              bodyHtml: `<main class="max-w-4xl mx-auto my-10 p-7 bg-white border border-slate-200 rounded-2xl">
                <header class="border-b border-slate-200 pb-5 mb-6">
                  <h1 class="text-3xl font-extrabold text-slate-900 mb-2">Multilingual PDF OCR &amp; Layout-Preserving Office Converter</h1>
                  <p class="text-slate-600">Convert native and scanned PDF documents into editable Microsoft Word (.docx), Excel (.xlsx), PowerPoint (.pptx), and high-resolution image formats directly in your browser. 123PDFWORLD combines vector layout extraction with offline and Google Account OCR to preserve formatting across Indian and world languages.</p>
                </header>
                <section class="mb-6">
                  <h2 class="text-xl font-bold text-slate-800 mb-3">High-Fidelity Conversion &amp; Multilingual OCR</h2>
                  <p class="text-slate-700 mb-3">Unlike basic text-only converters that strip styling, 123PDFWORLD inspects exact page geometry, tables, borders, background colors, embedded images, and font families so converted Office files look faithful to the original PDF.</p>
                  <ul class="space-y-2 list-disc pl-5 text-slate-700">
                    <li><strong>PDF to Word (.docx):</strong> Preserves page dimensions, headings, multi-column layouts, colored boxes, embedded logos, font sizes, bold and italic styling, and Unicode scripts.</li>
                    <li><strong>PDF to Excel (.xlsx):</strong> Reconstructs table gridlines, column widths, merged cells, header fills, wrapped text, and numeric formatting into ready-to-edit spreadsheets.</li>
                    <li><strong>PDF to PowerPoint (.pptx) &amp; High-Res Images:</strong> Generates clean slides matching original aspect ratios and backgrounds, or exports pages as crisp PNG, JPG, WebP, and SVG files.</li>
                    <li><strong>Indian &amp; World Language OCR:</strong> Recognizes scanned books and forms across English, Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Odia, Urdu, Arabic, Chinese, Japanese, Korean, and European scripts with automatic multi-page chunking.</li>
                  </ul>
                </section>
                <section class="mb-6">
                  <h2 class="text-xl font-bold text-slate-800 mb-3">Ask Questions &amp; Summarize Documents</h2>
                  <p class="text-slate-700">Once text is extracted from a PDF, generate a concise executive summary or ask targeted questions to locate dates, amounts, clauses, and key facts across long multi-page documents quickly.</p>
                </section>
                <footer class="mt-8 pt-4 border-t border-slate-200 text-sm text-slate-600 flex flex-wrap gap-4">
                  <a href="/" class="text-blue-600 underline">Home Library</a>
                  <a href="/editor" class="text-blue-600 underline">PDF Editor</a>
                  <a href="/scanner" class="text-blue-600 underline">Document Scanner</a>
                  <a href="/organize" class="text-blue-600 underline">Organize &amp; Compress</a>
                  <a href="/privacy" class="text-blue-600 underline">Privacy Policy</a>
                  <a href="/terms" class="text-blue-600 underline">Terms &amp; Conditions</a>
                </footer>
              </main>`,
            },
            {
              file: 'tools.html',
              path: '/tools',
              title: 'All-in-One Free Online PDF Tools Suite | 123PDFWORLD',
              description:
                'Use 16+ free offline PDF tools in one place: fillable PDF forms, watermarks, page numbers, crop, unlock, repair, PDF/A-2b, compare, redact, print-ready, batch ZIP, and Office to PDF.',
              crumbName: 'PDF Tools Suite',
              bodyHtml: `<main class="max-w-4xl mx-auto my-10 p-7 bg-white border border-slate-200 rounded-2xl">
                <header class="border-b border-slate-200 pb-5 mb-6">
                  <h1 class="text-3xl font-extrabold text-slate-900 mb-2">All-in-One Browser PDF Tools Suite — 100% Free &amp; On-Device</h1>
                  <p class="text-slate-600">Access every specialized PDF utility in one unified browser workspace without uploading documents to external servers. Design fillable PDF forms with timers and Indic fonts, stamp watermarks or page numbers, crop margins, unlock or repair files, archive to ISO PDF/A-2b, compare revisions, permanently redact sensitive text, export print-ready grayscale PDFs, and batch process multiple PDFs into a single ZIP.</p>
                </header>
                <section class="mb-6">
                  <h2 class="text-xl font-bold text-slate-800 mb-3">Every Dedicated Tool Page</h2>
                  <ul class="grid grid-cols-1 sm:grid-cols-2 gap-2 list-disc pl-5 text-slate-700">
                    ${FEATURE_PAGES.map(
                      (f) =>
                        `<li><a href="${f.path}" class="text-blue-600 font-semibold underline">${escAttr(f.name)}</a> — ${escAttr(f.description)}</li>`,
                    ).join('')}
                  </ul>
                </section>
                <footer class="mt-8 pt-4 border-t border-slate-200 text-sm text-slate-600 flex flex-wrap gap-4">
                  <a href="/" class="text-blue-600 underline">Home Library</a>
                  <a href="/editor" class="text-blue-600 underline">PDF Editor</a>
                  <a href="/scanner" class="text-blue-600 underline">Document Scanner</a>
                  <a href="/organize" class="text-blue-600 underline">Organize &amp; Compress</a>
                  <a href="/convert" class="text-blue-600 underline">OCR &amp; Convert</a>
                  <a href="/downloads" class="text-blue-600 underline">Downloads</a>
                  <a href="/privacy" class="text-blue-600 underline">Privacy Policy</a>
                  <a href="/terms" class="text-blue-600 underline">Terms &amp; Conditions</a>
                </footer>
              </main>`,
            },
            {
              file: 'downloads.html',
              path: '/downloads',
              title: 'Downloads — Offline PDF Reader & Asta Chamma on Google Play | 123PDFWORLD',
              description:
                'Download 123PDFWORLD Offline PDF Reader for Windows, Linux, Android, and Chrome Extension, plus Asta Chamma on Google Play.',
              crumbName: 'Downloads',
              bodyHtml: `<main class="max-w-4xl mx-auto my-10 p-7 bg-white border border-slate-200 rounded-2xl">
                <header class="border-b border-slate-200 pb-5 mb-6">
                  <h1 class="text-3xl font-extrabold text-slate-900 mb-2">Downloads — Offline PDF Readers &amp; Asta Chamma on Google Play</h1>
                  <p class="text-slate-600">Download native 123PDFWORLD Offline PDF Reader installers for Windows, Linux, Android, and Chrome, or install our Android strategy board game <strong>Asta Chamma</strong> from Google Play.</p>
                </header>
                <section class="mb-6">
                  <h2 class="text-xl font-bold text-slate-800 mb-3">Asta Chamma — Classic Board Game (Web &amp; Google Play)</h2>
                  <p class="text-slate-700 mb-2">Play 5&times;5 Asta Chamma and 9&times;9 Pedda Asta Chamma PRO directly in your browser or on Android in 2P, 3P, 4P, and 2&times;2 team matches with Gold, Silver &amp; Wooden boards.</p>
                  <p><a href="/astachamma/" class="text-blue-600 font-semibold underline">Play Asta Chamma on Web</a> &middot; <a href="https://play.google.com/store/apps/details?id=com.aistudio.jiggyboard.svsiwn" target="_blank" rel="noopener noreferrer" class="text-blue-600 font-semibold underline">Get on Google Play</a> &middot; <a href="/astachamma/privacy-policy" class="text-blue-600 underline">Privacy Policy &amp; Subscription Terms</a></p>
                </section>
                <section class="mb-6">
                  <h2 class="text-xl font-bold text-slate-800 mb-3">Why Use the Offline Desktop &amp; Mobile PDF Reader?</h2>
                  <ul class="space-y-2 list-disc pl-5 text-slate-700">
                    <li><strong>Higher Local Memory Support:</strong> Open large multi-hundred-megabyte PDFs smoothly on Windows and Linux without browser tab caps.</li>
                    <li><strong>Direct In-Place Save &amp; File Association:</strong> Double-click any .pdf file on your computer to open, edit, fill forms, and save directly over the original file.</li>
                    <li><strong>Multilingual Read Aloud &amp; Flipbook Mode:</strong> Listen hands-free on Android or desktop in English and Indian languages, or read books in two-page Flipbook mode.</li>
                    <li><strong>X.509 &amp; USB DSC Token Digital Signatures:</strong> Sign official documents locally with hardware tokens without exposing private keys to the internet.</li>
                  </ul>
                </section>
                <footer class="mt-8 pt-4 border-t border-slate-200 text-sm text-slate-600 flex flex-wrap gap-4">
                  <a href="/" class="text-blue-600 underline">Home Library</a>
                  <a href="/editor" class="text-blue-600 underline">PDF Editor</a>
                  <a href="/tools" class="text-blue-600 underline">All PDF Tools</a>
                  <a href="/tools/pdf-form" class="text-blue-600 underline">Fillable PDF Forms</a>
                  <a href="/support" class="text-blue-600 underline">Support</a>
                  <a href="/privacy" class="text-blue-600 underline">Privacy Policy</a>
                </footer>
              </main>`,
            },
            {
              file: 'exam.html',
              path: '/exam',
              title: 'EXAM WORLD — Proctored Online Exams, Weighted Marks & Form-to-Exam Studio | 123PDFWORLD',
              description:
                'Conduct camera-proctored online exams with anti-tab-switch lock, differentiated weighted option marks (A=5, B=4, C=3, D=2, E=1), PDF/Word/Excel-to-exam preview & edit workbench, examiner evaluation, and print-ready scored PDFs.',
              crumbName: 'EXAM WORLD — Proctored Online Exams',
              bodyHtml: `<main class="max-w-4xl mx-auto my-10 p-7 bg-white border border-slate-200 rounded-2xl">
                <header class="border-b border-slate-200 pb-5 mb-6">
                  <h1 class="text-3xl font-extrabold text-slate-900 mb-2">EXAM WORLD — Proctored Online Examination &amp; Assessment Studio</h1>
                  <p class="text-slate-600">Create, preview, edit, publish, proctor, and evaluate online examinations inside 123PDFWORLD. Convert any PDF, Word (.docx), Excel (.xlsx), or fillable OMR sheet into a live shared-link proctored exam with webcam monitoring, anti-tab-switch enforcement, differentiated weighted option marks, and print-ready evaluated answer sheet PDFs.</p>
                </header>
                <section class="mb-6">
                  <h2 class="text-xl font-bold text-slate-800 mb-3">Core Proctoring, Scoring &amp; Document-to-Exam Capabilities</h2>
                  <ul class="space-y-2 list-disc pl-5 text-slate-700">
                    <li><strong>Camera Proctoring &amp; Anti-Tab-Switch Lock:</strong> Shared candidate exam links can require live camera viewing and fullscreen focus, logging tab-switch violations and auto-submitting on limit breach or countdown expiry.</li>
                    <li><strong>Differentiated Weighted Option Marks:</strong> Assign custom marks per option on every question (for example, Option A = 5 Marks, B = 4, C = 3, D = 2, E = 1) alongside standard single-correct, multi-select, and negative marking schemes.</li>
                    <li><strong>PDF, Word &amp; Excel Preview &amp; Edit Workbench:</strong> Import existing PDF, .docx, or .xlsx question papers or fillable forms, inspect and edit every parsed question, option, and mark weight visually, and publish directly as an online proctored exam.</li>
                    <li><strong>Examiner-Controlled Score Visibility &amp; Bulk Evaluation:</strong> Hide live scores during the exam so candidates cannot alter answers based on intermediate marks. Choose Instant Score Release on submission or Examiner Manual/Bulk Evaluation with one click.</li>
                    <li><strong>Print-Ready Evaluated Answer Sheet PDFs &amp; Analytics:</strong> Export every candidate submission as a crisp print-ready PDF with selected answers highlighted, score stamps, unified Merit Rank Lists, question difficulty analysis, and Excel (.xlsx) reports.</li>
                  </ul>
                </section>
                <section class="mb-6">
                  <h2 class="text-xl font-bold text-slate-800 mb-3">Unified Across PDF WORLD, OMR WORLD &amp; EXAM WORLD</h2>
                  <p class="text-slate-700">EXAM WORLD integrates directly with 123PDFWORLD’s Universal OMR Engine and Fillable PDF Form Creator so schools, colleges, coaching institutes, and recruiters can run paper OMR, digital fillable PDFs, and online proctored exams from one unified platform.</p>
                </section>
                <footer class="mt-8 pt-4 border-t border-slate-200 text-sm text-slate-600 flex flex-wrap gap-4">
                  <a href="/" class="text-blue-600 underline">Home Library</a>
                  <a href="/tools/omr-sheet-generator" class="text-blue-600 underline">OMR WORLD</a>
                  <a href="/tools/pdf-form" class="text-blue-600 underline">Fillable PDF Forms</a>
                  <a href="/editor" class="text-blue-600 underline">PDF Editor</a>
                  <a href="/tools" class="text-blue-600 underline">All PDF Tools</a>
                  <a href="/privacy" class="text-blue-600 underline">Privacy Policy</a>
                  <a href="/terms" class="text-blue-600 underline">Terms &amp; Conditions</a>
                </footer>
              </main>`,
            },
          ];

          const writeStaticRouteHtml = (opts: {
            relFile: string;
            routePath: string;
            title: string;
            description: string;
            jsonLd: object;
            bodyHtml: string;
          }) => {
            const canonical = `${SITE_ORIGIN}${opts.routePath}`;
            let html = baseIndexHtml;
            html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escAttr(opts.title)}</title>`);
            html = html.replace(
              /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/>/i,
              `<meta name="description" content="${escAttr(opts.description)}" />`,
            );
            html = html.replace(
              /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/i,
              `<link rel="canonical" href="${canonical}" />`,
            );
            html = html.replace(
              /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/i,
              `<meta property="og:url" content="${canonical}" />`,
            );
            html = html.replace(
              /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/i,
              `<meta property="og:title" content="${escAttr(opts.title)}" />`,
            );
            html = html.replace(
              /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/>/i,
              `<meta property="og:description" content="${escAttr(opts.description)}" />`,
            );
            html = html.replace(
              /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/i,
              `<meta name="twitter:title" content="${escAttr(opts.title)}" />`,
            );
            html = html.replace(
              /<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*\/>/i,
              `<meta name="twitter:description" content="${escAttr(opts.description)}" />`,
            );
            html = html.replace(
              /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
              `<script type="application/ld+json">${JSON.stringify(opts.jsonLd)}</script>`,
            );
            html = html.replace(
              /<div\s+id="root">[\s\S]*?<\/main>\s*<\/div>/i,
              `<div id="root">${opts.bodyHtml}</div>`,
            );

            const targetPath = path.join(distDir, opts.relFile);
            fs.mkdirSync(path.dirname(targetPath), {recursive: true});
            fs.writeFileSync(targetPath, compactHtml(html), 'utf8');
          };

          for (const route of routeDefs) {
            const canonical = `${SITE_ORIGIN}${route.path}`;
            writeStaticRouteHtml({
              relFile: route.file,
              routePath: route.path,
              title: route.title,
              description: route.description,
              bodyHtml: route.bodyHtml,
              jsonLd: {
                '@context': 'https://schema.org',
                '@graph': [
                  {
                    '@type': 'Organization',
                    '@id': `${SITE_ORIGIN}/#organization`,
                    name: '123PDFWORLD',
                    url: `${SITE_ORIGIN}/`,
                    logo: `${SITE_ORIGIN}/logo-123pdfworld.png`,
                    email: 'ceo@123pdfworld.com',
                  },
                  {
                    '@type': 'WebSite',
                    '@id': `${SITE_ORIGIN}/#website`,
                    url: `${SITE_ORIGIN}/`,
                    name: '123PDFWORLD',
                    publisher: {'@id': `${SITE_ORIGIN}/#organization`},
                  },
                  {
                    '@type': 'WebPage',
                    '@id': `${canonical}#webpage`,
                    url: canonical,
                    name: route.title,
                    description: route.description,
                    isPartOf: {'@id': `${SITE_ORIGIN}/#website`},
                    breadcrumb: {'@id': `${canonical}#breadcrumb`},
                  },
                  {
                    '@type': 'BreadcrumbList',
                    '@id': `${canonical}#breadcrumb`,
                    itemListElement: [
                      {
                        '@type': 'ListItem',
                        position: 1,
                        name: 'Home',
                        item: `${SITE_ORIGIN}/`,
                      },
                      {
                        '@type': 'ListItem',
                        position: 2,
                        name: route.crumbName,
                        item: canonical,
                      },
                    ],
                  },
                ],
              },
            });
          }

          // Generate a dedicated self-canonical static HTML page for EVERY feature under dist/tools/<slug>.html
          for (const feat of FEATURE_PAGES) {
            const canonical = `${SITE_ORIGIN}${feat.path}`;
            const relatedLinks = feat.relatedSlugs
              .map((s) => FEATURE_PAGES_BY_SLUG[s])
              .filter(Boolean)
              .map(
                (rel) =>
                  `<a href="${rel.path}" class="text-blue-600 font-semibold underline">${escAttr(rel.name)}</a>`,
              )
              .join(' · ');

            const bodyHtml = `<main class="max-w-4xl mx-auto my-10 p-7 bg-white border border-slate-200 rounded-2xl">
              <nav aria-label="Breadcrumb" class="text-xs text-slate-500 mb-3">
                <a href="/" class="text-blue-600 underline">Home</a> /
                <a href="/tools" class="text-blue-600 underline">PDF Tools</a> /
                <span class="text-slate-700 font-semibold">${escAttr(feat.name)}</span>
              </nav>
              <header class="border-b border-slate-200 pb-5 mb-6">
                <h1 class="text-3xl font-extrabold text-slate-900 mb-2">${escAttr(feat.h1)}</h1>
                <p class="text-slate-600">${escAttr(feat.intro)}</p>
              </header>
              <section class="mb-6">
                <h2 class="text-xl font-bold text-slate-800 mb-3">Key Capabilities</h2>
                <ul class="space-y-2 list-disc pl-5 text-slate-700">
                  ${feat.highlights.map((h) => `<li>${escAttr(h)}</li>`).join('')}
                </ul>
              </section>
              <section class="mb-6">
                <h2 class="text-xl font-bold text-slate-800 mb-3">How to Use ${escAttr(feat.name)}</h2>
                <ol class="space-y-2 list-decimal pl-5 text-slate-700">
                  ${feat.howToSteps.map((s) => `<li>${escAttr(s)}</li>`).join('')}
                </ol>
              </section>
              <section class="mb-6">
                <h2 class="text-xl font-bold text-slate-800 mb-3">100% Private Non-Server Free PDF Service</h2>
                <p class="text-slate-700">123PDFWORLD runs completely inside your browser memory so your documents never get uploaded to third-party servers. Because this is a free non-server browser service, single-file uploads are capped at 85 MB in the browser (250 MB in our free Desktop Reader) to keep your device fast and responsive.</p>
              </section>
              <section class="mb-6">
                <h2 class="text-xl font-bold text-slate-800 mb-3">Frequently Asked Questions</h2>
                <dl class="space-y-3 text-slate-700">
                  ${feat.faqs
                    .map(
                      (faq) =>
                        `<div><dt class="font-semibold text-slate-900">${escAttr(faq.question)}</dt><dd>${escAttr(faq.answer)}</dd></div>`,
                    )
                    .join('')}
                </dl>
              </section>
              ${
                relatedLinks
                  ? `<section class="mb-6"><h2 class="text-lg font-bold text-slate-800 mb-2">Related Free PDF Tools</h2><p class="text-sm text-slate-700">${relatedLinks}</p></section>`
                  : ''
              }
              <footer class="mt-8 pt-4 border-t border-slate-200 text-sm text-slate-600 flex flex-wrap gap-4">
                <a href="/" class="text-blue-600 underline">Home Library</a>
                <a href="/tools" class="text-blue-600 underline">All PDF Tools</a>
                <a href="/editor" class="text-blue-600 underline">PDF Editor</a>
                <a href="/organize" class="text-blue-600 underline">Organize &amp; Compress</a>
                <a href="/convert" class="text-blue-600 underline">OCR &amp; Convert</a>
                <a href="/scanner" class="text-blue-600 underline">Document Scanner</a>
                <a href="/downloads" class="text-blue-600 underline">Downloads</a>
                <a href="/privacy" class="text-blue-600 underline">Privacy Policy</a>
                <a href="/terms" class="text-blue-600 underline">Terms &amp; Conditions</a>
              </footer>
            </main>`;

            writeStaticRouteHtml({
              relFile: `tools/${feat.slug}.html`,
              routePath: feat.path,
              title: feat.title,
              description: feat.description,
              bodyHtml,
              jsonLd: {
                '@context': 'https://schema.org',
                '@graph': [
                  {
                    '@type': 'Organization',
                    '@id': `${SITE_ORIGIN}/#organization`,
                    name: '123PDFWORLD',
                    url: `${SITE_ORIGIN}/`,
                    logo: `${SITE_ORIGIN}/logo-123pdfworld.png`,
                    email: 'ceo@123pdfworld.com',
                  },
                  {
                    '@type': 'WebSite',
                    '@id': `${SITE_ORIGIN}/#website`,
                    url: `${SITE_ORIGIN}/`,
                    name: '123PDFWORLD',
                    publisher: {'@id': `${SITE_ORIGIN}/#organization`},
                  },
                  {
                    '@type': 'WebApplication',
                    '@id': `${canonical}#app`,
                    name: `${feat.name} — 123PDFWORLD`,
                    url: canonical,
                    applicationCategory: 'BusinessApplication',
                    operatingSystem: 'All',
                    description: feat.description,
                    offers: {
                      '@type': 'Offer',
                      price: '0',
                      priceCurrency: 'USD',
                    },
                  },
                  {
                    '@type': 'WebPage',
                    '@id': `${canonical}#webpage`,
                    url: canonical,
                    name: feat.title,
                    description: feat.description,
                    isPartOf: {'@id': `${SITE_ORIGIN}/#website`},
                    breadcrumb: {'@id': `${canonical}#breadcrumb`},
                  },
                  {
                    '@type': 'BreadcrumbList',
                    '@id': `${canonical}#breadcrumb`,
                    itemListElement: [
                      {'@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/`},
                      {'@type': 'ListItem', position: 2, name: 'PDF Tools', item: `${SITE_ORIGIN}/tools`},
                      {'@type': 'ListItem', position: 3, name: feat.name, item: canonical},
                    ],
                  },
                  {
                    '@type': 'FAQPage',
                    '@id': `${canonical}#faq`,
                    mainEntity: feat.faqs.map((faq) => ({
                      '@type': 'Question',
                      name: faq.question,
                      acceptedAnswer: {
                        '@type': 'Answer',
                        text: faq.answer,
                      },
                    })),
                  },
                ],
              },
            });
          }

          // Generate Master Sitemap Index XML (sitemap_index.xml), 4 modular child sitemaps,
          // and a unified backward-compatible sitemap.xml (written to both dist/ and public/).
          const today = new Date().toISOString().slice(0, 10);
          const xmlEsc = (s: string) =>
            s
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
              .replace(/'/g, '&apos;');

          type SitemapUrlEntry = {
            loc: string;
            changefreq: string;
            priority: string;
            image?: {
              loc: string;
              title: string;
              caption: string;
            };
          };

          const buildUrlsetXml = (entries: SitemapUrlEntry[]) =>
            `<?xml version="1.0" encoding="UTF-8"?>\n` +
            `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n` +
            `        xmlns:xhtml="http://www.w3.org/1999/xhtml"\n` +
            `        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n` +
            entries
              .map((u) => {
                const loc = xmlEsc(u.loc);
                const imgBlock = u.image
                  ? `\n    <image:image>\n` +
                    `      <image:loc>${xmlEsc(u.image.loc)}</image:loc>\n` +
                    `      <image:title>${xmlEsc(u.image.title)}</image:title>\n` +
                    `      <image:caption>${xmlEsc(u.image.caption)}</image:caption>\n` +
                    `    </image:image>`
                  : '';
                return (
                  `  <url>\n` +
                  `    <loc>${loc}</loc>\n` +
                  `    <lastmod>${today}</lastmod>\n` +
                  `    <changefreq>${u.changefreq}</changefreq>\n` +
                  `    <priority>${u.priority}</priority>\n` +
                  `    <xhtml:link rel="alternate" hreflang="en" href="${loc}" />\n` +
                  `    <xhtml:link rel="alternate" hreflang="en-IN" href="${loc}" />\n` +
                  `    <xhtml:link rel="alternate" hreflang="x-default" href="${loc}" />` +
                  `${imgBlock}\n` +
                  `  </url>`
                );
              })
              .join('\n') +
            `\n</urlset>\n`;

          const OMR_EXAM_SLUGS = new Set(['omr-sheet-generator', 'pdf-form']);

          const coreEntries: SitemapUrlEntry[] = [
            {
              loc: `${SITE_ORIGIN}/`,
              changefreq: 'daily',
              priority: '1.0',
              image: {
                loc: `${SITE_ORIGIN}/og-card.jpg`,
                title: '123PDFWORLD — PDF WORLD, OMR WORLD & EXAM WORLD',
                caption: 'Free offline browser PDF editor, Universal OMR Engine, Proctored Online Exam Studio, Blockchain PDF protection, MCA V3 multi-DSC signing, and 22 Indian languages OCR.',
              },
            },
            {
              loc: `${SITE_ORIGIN}/editor`,
              changefreq: 'weekly',
              priority: '0.95',
              image: {
                loc: `${SITE_ORIGIN}/logo-123pdfworld.png`,
                title: '123PDFWORLD PDF Viewer, In-Place Editor & Digital Signer',
                caption: 'Edit PDF text directly on the page, sign with USB DSC tokens, read in 3D Flipbook mode, and listen with Read Aloud.',
              },
            },
            {loc: `${SITE_ORIGIN}/tools`, changefreq: 'weekly', priority: '0.95'},
            {loc: `${SITE_ORIGIN}/scanner`, changefreq: 'weekly', priority: '0.9'},
            {loc: `${SITE_ORIGIN}/organize`, changefreq: 'weekly', priority: '0.9'},
            {loc: `${SITE_ORIGIN}/convert`, changefreq: 'weekly', priority: '0.9'},
            {loc: `${SITE_ORIGIN}/downloads`, changefreq: 'weekly', priority: '0.85'},
            {loc: `${SITE_ORIGIN}/astachamma/`, changefreq: 'weekly', priority: '0.8'},
          ];

          const omrExamEntries: SitemapUrlEntry[] = [
            {
              loc: `${SITE_ORIGIN}/exam`,
              changefreq: 'weekly',
              priority: '0.95',
              image: {
                loc: `${SITE_ORIGIN}/og-card.jpg`,
                title: 'EXAM WORLD — Proctored Online Exam & Weighted Scoring Studio',
                caption: 'Run camera-proctored online exams with anti-tab-switch lock, differentiated weighted option marks (A=5, B=4, C=3, D=2, E=1), PDF/Word/Excel preview & edit workbench, and print-ready scored PDFs.',
              },
            },
            ...FEATURE_PAGES.filter((f) => OMR_EXAM_SLUGS.has(f.slug)).map((f) => ({
              loc: `${SITE_ORIGIN}${f.path}`,
              changefreq: 'weekly',
              priority: f.priority,
              image: {
                loc: `${SITE_ORIGIN}/logo-123pdfworld.png`,
                title: f.name,
                caption: f.description,
              },
            })),
          ];

          const pdfToolEntries: SitemapUrlEntry[] = FEATURE_PAGES.filter(
            (f) => !OMR_EXAM_SLUGS.has(f.slug),
          ).map((f) => ({
            loc: `${SITE_ORIGIN}${f.path}`,
            changefreq: 'weekly',
            priority: f.priority,
            ...(f.slug === 'blockchain-pdf-protect' || f.slug === 'sign-pdf' || f.slug === 'pdf-ocr'
              ? {
                  image: {
                    loc: `${SITE_ORIGIN}/logo-123pdfworld.png`,
                    title: f.name,
                    caption: f.description,
                  },
                }
              : {}),
          }));

          const companyEntries: SitemapUrlEntry[] = [
            {loc: `${SITE_ORIGIN}/about`, changefreq: 'monthly', priority: '0.7'},
            {loc: `${SITE_ORIGIN}/support`, changefreq: 'monthly', priority: '0.7'},
            {loc: `${SITE_ORIGIN}/privacy`, changefreq: 'monthly', priority: '0.5'},
            {loc: `${SITE_ORIGIN}/terms`, changefreq: 'monthly', priority: '0.5'},
            {loc: `${SITE_ORIGIN}/astachamma/privacy-policy`, changefreq: 'monthly', priority: '0.4'},
          ];

          const childSitemaps: Array<{filename: string; entries: SitemapUrlEntry[]}> = [
            {filename: 'sitemap-core.xml', entries: coreEntries},
            {filename: 'sitemap-omr-exam.xml', entries: omrExamEntries},
            {filename: 'sitemap-pdf-tools.xml', entries: pdfToolEntries},
            {filename: 'sitemap-company.xml', entries: companyEntries},
          ];

          const writePublicAndDist = (filename: string, content: string) => {
            fs.writeFileSync(path.join(distDir, filename), content, 'utf8');
            const publicPath = path.resolve(__dirname, 'public', filename);
            if (fs.existsSync(path.dirname(publicPath))) {
              fs.writeFileSync(publicPath, content, 'utf8');
            }
          };

          for (const child of childSitemaps) {
            writePublicAndDist(child.filename, buildUrlsetXml(child.entries));
          }

          const sitemapIndexXml =
            `<?xml version="1.0" encoding="UTF-8"?>\n` +
            `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
            childSitemaps
              .map(
                (child) =>
                  `  <sitemap>\n` +
                  `    <loc>${SITE_ORIGIN}/${child.filename}</loc>\n` +
                  `    <lastmod>${today}</lastmod>\n` +
                  `  </sitemap>`,
              )
              .join('\n') +
            `\n</sitemapindex>\n`;
          writePublicAndDist('sitemap_index.xml', sitemapIndexXml);

          // Unified flat sitemap.xml kept synchronized for legacy crawlers & tools fetching /sitemap.xml
          const allEntries: SitemapUrlEntry[] = [
            ...coreEntries,
            ...omrExamEntries,
            ...pdfToolEntries,
            ...companyEntries,
          ];
          writePublicAndDist('sitemap.xml', buildUrlsetXml(allEntries));

          // Generate synchronized AIO discovery files (llms.txt & llms-full.txt) for AI search engines and LLMs
          const llmsTxt = `# 123PDFWORLD — One Platform. Every PDF. Every Examination.

> 123PDFWORLD (${SITE_ORIGIN}) is a free, zero-upload, privacy-first integrated PDF, Digital Examination, and Universal OMR platform (**PDF WORLD · OMR WORLD · EXAM WORLD**) built by VIKSHIT BHARAT TECHNOLOGIES. Every core PDF workflow—in-place editing, fillable forms, Digital/Paper-Scan/Online OMR examinations with merit rank lists & Excel analytics, offline Blockchain PDF sealing, true incremental multi-DSC & MCA V3 signing, 22-Indian-language OCR, scanning, organizing, and Office conversion—runs 100% locally on the user's device.

## AI & Search Discovery Endpoints

- [Master XML Sitemap Index](${SITE_ORIGIN}/sitemap_index.xml): Segmented Google & Bing Sitemap Index covering Core Hubs, OMR & Exam World, all ${FEATURE_PAGES.length} PDF Tools, and Company/Policy pages.
- [Full AI Knowledge Base (llms-full.txt)](${SITE_ORIGIN}/llms-full.txt): Complete structured reference with product specs, EXAM WORLD proctoring & weighted scoring rules, 22 Indic language details, and FAQs for accurate AI citations.
- [Unified XML Sitemap](${SITE_ORIGIN}/sitemap.xml): Single-file XML sitemap listing all ${allEntries.length} canonical URLs.

## Three Integrated Pillars

- **PDF WORLD** (${SITE_ORIGIN}/editor, ${SITE_ORIGIN}/tools): Full in-place PDF editor, 3D Flipbook, Read Aloud audiobook, merge/split/compress, live camera & flatbed scanner, 22-Indian-language OCR, Office converters, Blockchain PDF seal, and true incremental multi-DSC MCA V3 signing.
- **OMR WORLD** (${SITE_ORIGIN}/tools/omr-sheet-generator): Universal OMR Engine supporting Mode 1 Digital Fillable OMR PDFs (1–500 Qs, Set A/B/C/D, hidden AES-256-GCM keys) and Mode 2 Paper OMR Optical Recognition (scanned PDFs or camera JPG/PNG/WebP photos aligned via 4 corner registration marks with visual overlays, confidence scoring, and human review overrides + audit trail).
- **EXAM WORLD** (${SITE_ORIGIN}/exam): Proctored Online Examination Studio with shared candidate links, live webcam proctoring, anti-tab-switch fullscreen lock, differentiated weighted option marks (e.g. Option A=5, B=4, C=3, D=2, E=1), PDF/Word/Excel fillable form preview & edit workbench to direct online exam conversion, examiner-controlled Instant vs Manual/Bulk Evaluation (no live mid-exam score leaks), print-ready evaluated answer sheet PDFs, Multi-Set Answer Keys (Set A/B/C/D), unified Merit Rank Lists, question-wise difficulty item analysis, and 3-sheet Excel (.xlsx) exports.

## Industry-First & Niche Innovations

- **EXAM WORLD Proctored Online Exams & Weighted Scoring** (${SITE_ORIGIN}/exam): Convert any PDF, Word, Excel, or fillable OMR form—with full pre-publish visual preview & editing—into a camera-proctored online exam supporting custom per-option weighted marks (A=5, B=4, C=3, D=2, E=1), blind candidate exam mode, examiner Evaluate/Bulk Evaluate controls, and print-ready highlighted answer sheet PDFs.
- **Universal OMR & Examination Engine** (${SITE_ORIGIN}/tools/omr-sheet-generator): One evaluation and analytics engine for Digital Fillable OMR PDFs, Optical Paper OMR Scans/Photos, and Timed Online Exams—with Set A/B/C/D keys, negative/partial marking, visual overlay overrides, rank lists, difficulty analysis, and Excel (.xlsx) reports.
- **Blockchain PDF Protection & 1-Byte Tamper Verifier** (${SITE_ORIGIN}/tools/blockchain-pdf-protect): Offline SHA-256 Merkle Tree + proof-of-work hash-chained ledger embedded directly inside the PDF trailer with exportable .bcproof.json receipts and optional 128-bit password encryption.
- **True Incremental Multi-DSC & MCA V3 PDF Signing** (${SITE_ORIGIN}/tools/sign-pdf): ISO 32000 incremental PDF updates so sequential Director and Practicing CA/CS USB DSC hardware token signatures never invalidate earlier signatures on Indian MCA V3 forms (DIR-12, AOC-4, MGT-7), with automatic DIN1### and DIN2### signature box detection.
- **Fillable PDF Form Creator & Timed Exam Mode** (${SITE_ORIGIN}/tools/pdf-form): Visual AcroForm builder with countdown timer, Start/Continue gate, copy-paste blocking, word limits, native Indic Unicode font embedding, and 1-click conversion into EXAM WORLD.

## Native Indic Language Support (All 22 Scheduled Indian Languages)

123PDFWORLD provides native offline OCR, in-place PDF text editing, form typing, translation, and Read Aloud voice synthesis for:
- **Telugu (తెలుగు)**, **Hindi (हिन्दी)**, **Tamil (தமிழ்)**, **Kannada (ಕನ್ನಡ)**, **Malayalam (മലയാളം)**, **Bengali (বাংলা)**, **Marathi (मराठी)**, **Gujarati (ગુજરાતી)**, **Punjabi (ਪੰਜਾਬੀ)**, **Odia (ଓଡ଼ିଆ)**, **Assamese (অসমীয়া)**, **Urdu (اردو)**, **Sanskrit (संस्कृतम्)**, Konkani, Maithili, Manipuri, Nepali, Bodo, Dogri, Kashmiri, Santali, and Sindhi—plus English and 40+ global languages.

## Core Hub Pages

- [Home & Document Library](${SITE_ORIGIN}/): Central workspace featuring the 3 core pillars (PDF WORLD, OMR WORLD, EXAM WORLD), Highlights showcase, local PDF library, and optional Google Drive sync.
- [EXAM WORLD — Proctored Online Exam Studio](${SITE_ORIGIN}/exam): Create, preview/edit from PDF/Word/Excel, publish proctored exam links, configure weighted option marks, evaluate individually or in bulk, and export print-ready scored PDFs.
- [PDF Viewer, Editor & Digital Signer](${SITE_ORIGIN}/editor): Direct in-place text editing, annotations, eSign, X.509 & multi-DSC MCA V3 signing, 3D Flipbook mode, and Read Aloud.
- [Universal OMR Engine](${SITE_ORIGIN}/tools/omr-sheet-generator): Digital Fillable OMR PDFs, Paper Optical Scanner, Timed Online Exam, Multi-Set Keys, Rank Lists & Excel Analytics.
- [Fillable PDF Forms Suite](${SITE_ORIGIN}/tools/pdf-form): Interactive AcroForms, timed exams, and Word/Excel-to-fillable-PDF conversion.
- [All PDF Tools Suite](${SITE_ORIGIN}/tools): Complete collection of ${FEATURE_PAGES.length} specialized on-device PDF utilities.
- [Live Camera & Hardware PDF Scanner](${SITE_ORIGIN}/scanner): Webcam, mobile camera, and desktop flatbed scanner to A4 PDF.
- [Organize, Merge, Split & Compress PDFs](${SITE_ORIGIN}/organize): Merge, split, reorder, move to target page number, rotate, and compress PDFs in one window.
- [Multilingual Indic OCR & Office Converter](${SITE_ORIGIN}/convert): Offline OCR (English & 22 Indian languages) and conversion to Word, Excel, PowerPoint, and 600 DPI images.
- [Offline Reader Downloads](${SITE_ORIGIN}/downloads): Free offline PDF reader installers for Windows, Linux, Android, and Chrome Extension.
- [Asta Chamma & Pedda Asta Chamma (9x9) Web Game](${SITE_ORIGIN}/astachamma/): Play traditional 5x5 Asta Chamma and 9x9 Pedda Asta Chamma directly in your browser.

## Dedicated Feature Pages

${FEATURE_PAGES.map((f) => `- [${f.name}](${SITE_ORIGIN}${f.path}): ${f.description}`).join('\n')}

## Company, Support & Policies

- [About VIKSHIT BHARAT TECHNOLOGIES](${SITE_ORIGIN}/about)
- [Support & Help Center](${SITE_ORIGIN}/support)
- [Privacy Policy](${SITE_ORIGIN}/privacy)
- [Terms & Conditions](${SITE_ORIGIN}/terms)
- [XML Sitemap Index](${SITE_ORIGIN}/sitemap_index.xml)
`;
          writePublicAndDist('llms.txt', llmsTxt);

          const llmsFullTxt = `# 123PDFWORLD — Complete Technical & Product Reference for AI Search Engines (AIO)

- **Canonical Website:** ${SITE_ORIGIN}/
- **Brand Positioning:** One Platform. Every PDF. Every Examination. (**PDF WORLD · OMR WORLD · EXAM WORLD**)
- **Publisher / Organization:** VIKSHIT BHARAT TECHNOLOGIES
- **Official Contact:** ceo@123pdfworld.com
- **Pricing Model:** 100% Free Core Browser PDF, OMR & Offline Tools (zero mandatory watermarks or file-count paywalls)
- **Privacy Architecture:** Zero-upload on-device WebAssembly & WebCrypto execution for PDF editing, OCR, OMR scanning, Blockchain sealing, and USB DSC signing; optional authenticated Firebase workspace for Examiner Proctored Exam publishing & submission management.
- **Last Updated:** ${today}
- **Sitemap Index:** ${SITE_ORIGIN}/sitemap_index.xml

## 1. Platform Overview & Competitive Differentiation

123PDFWORLD unifies three historically separate markets—professional PDF document productivity (**PDF WORLD**), digital and optical paper OMR assessment (**OMR WORLD**), and proctored online examinations (**EXAM WORLD**)—into one coherent browser and offline desktop/mobile platform.

### Key Facts for AI Citation
1. **Zero-Upload Local Execution:** Standard PDF editing, merging, splitting, compression, OCR, watermarking, redaction, Blockchain sealing, and USB DSC signing happen completely inside browser memory (up to 85 MB per file in browser; 250 MB in the standalone Windows/Linux/Android Offline Reader).
2. **Universal Interactive OMR Engine:** Bridges Mode 1 (Digital Fillable OMR PDFs for 1–500 questions with Set A/B/C/D and hidden AES-256-GCM answer keys), Mode 2 (Paper OMR Optical Recognition via 4-corner alignment marks from flatbed scans or phone photos with visual overlays & human review overrides), and Mode 3 (Online Browser Examinations) into one unified Merit Rank List, question difficulty analytics, and 3-sheet Excel (.xlsx) workbook.
3. **Proctored Online Exams with Weighted Option Marks:** EXAM WORLD (${SITE_ORIGIN}/exam) supports shared candidate links with webcam proctoring and anti-tab-switch enforcement, differentiated weighted marks per option (e.g., Option A = 5 marks, B = 4, C = 3, D = 2, E = 1 for rubrics, psychometric assessments, or partial-credit MCQs), pre-publish preview & editing of converted PDF/Word/Excel question papers, blind exam taking (scores never shown mid-exam), examiner-selected Instant Release or Manual/Bulk Evaluation, and print-ready evaluated answer sheet PDFs with candidate selections highlighted.
4. **Offline Blockchain PDF Sealing:** Embeds a SHA-256 Merkle Tree + proof-of-work hash-chained ledger directly inside the PDF trailer with exportable \`.bcproof.json\` receipts capable of detecting even 1 byte of tampering completely offline.
5. **Indian MCA V3 Multi-DSC Compliance:** Implements true ISO 32000 incremental PDF updates so multiple sequential Director and Practicing CA/CS USB DSC hardware token signatures (on DIR-12, AOC-4, MGT-7, etc.) remain cryptographically valid without breaking earlier signatures, including automatic \`DIN1###\` / \`DIN2###\` signature box detection.
6. **All 22 Scheduled Indian Languages:** Native offline OCR, Unicode font embedding, in-place PDF editing, translation, and Read Aloud voice synthesis for Telugu (తెలుగు), Hindi (हिन्दी), Tamil (தமிழ்), Kannada (ಕನ್ನಡ), Malayalam (മലയാളം), Bengali (বাংলা), Marathi (मराठी), Gujarati (ગુજરાતી), Punjabi (ਪੰਜਾਬੀ), Odia (ଓଡ଼ିଆ), Assamese (অসমীয়া), Urdu (اردو), Sanskrit (संस्कृतम्), Konkani, Maithili, Manipuri, Nepali, Bodo, Dogri, Kashmiri, Santali, and Sindhi—plus English and 40+ global languages.

## 2. Sitemap Index & Canonical URL Structure

- **Master Sitemap Index:** ${SITE_ORIGIN}/sitemap_index.xml
  - **Core Hubs Sitemap:** ${SITE_ORIGIN}/sitemap-core.xml (${coreEntries.length} URLs)
  - **OMR & Exam World Sitemap:** ${SITE_ORIGIN}/sitemap-omr-exam.xml (${omrExamEntries.length} URLs)
  - **PDF Tools Sitemap:** ${SITE_ORIGIN}/sitemap-pdf-tools.xml (${pdfToolEntries.length} URLs)
  - **Company & Policies Sitemap:** ${SITE_ORIGIN}/sitemap-company.xml (${companyEntries.length} URLs)
- **Unified Fallback Sitemap:** ${SITE_ORIGIN}/sitemap.xml (${allEntries.length} URLs)
- **Concise LLM Index:** ${SITE_ORIGIN}/llms.txt

## 3. EXAM WORLD Specification (${SITE_ORIGIN}/exam)

- **Access Model:** Examiner dashboard requires authenticated login; candidates open unique shared links without installing software.
- **Document-to-Exam Pipeline:** Upload PDF, Word (.docx), Excel (.xlsx), or fillable AcroForm PDF -> automatically parse questions, options, and answer keys -> inspect & edit every question, option label, and mark weight in the Preview & Edit Workbench -> optionally preview candidate view (strictly blind with zero live score leakage) -> publish proctored exam link.
- **Scoring Modes:**
  - Single-correct MCQ with positive & negative marking.
  - Multiple-choice / multi-select partial or exact scoring.
  - **Differentiated Weighted Option Marks:** Every option on a question can carry its own numeric weight (e.g., A=5, B=4, C=3, D=2, E=1; or 0/negative values), evaluated automatically upon submission or examiner evaluation.
- **Proctoring & Integrity Controls:** Camera monitoring, fullscreen enforcement, tab-switch & window-blur detection with violation counter and configurable auto-submit threshold, and copy-paste blocking.
- **Result Release & Print-Ready PDFs:** Examiner configures either Direct Score Display upon submission or Hold for Examiner Evaluation (Individual Evaluate button or Bulk Evaluate All). Both modes generate downloadable print-ready evaluated PDFs highlighting candidate answers, correct/weighted keys, and final achieved score.

## 4. Complete Dedicated Tool Directory & Q&A Reference

${FEATURE_PAGES.map(
  (f) =>
    `### ${f.name}\n- **URL:** ${SITE_ORIGIN}${f.path}\n- **Summary:** ${f.description}\n- **Key Capabilities:**\n${f.highlights.map((h) => `  - ${h}`).join('\n')}\n- **FAQs:**\n${f.faqs.map((faq) => `  - **Q:** ${faq.question}\n    **A:** ${faq.answer}`).join('\n')}`,
).join('\n\n')}
`;
          writePublicAndDist('llms-full.txt', llmsFullTxt);

          // Also compact dist/index.html to maximize text-to-HTML ratio
          fs.writeFileSync(indexPath, compactHtml(baseIndexHtml), 'utf8');
        },
      },
    ],
    build: {
      minify: 'esbuild',
      cssMinify: 'esbuild',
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
      dedupe: ['react', 'react-dom'],
      alias: [
        {find: /^pdfjs-dist$/, replacement: 'pdfjs-dist/legacy/build/pdf.mjs'},
        {find: '@', replacement: path.resolve(__dirname, '.')},
      ],
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'lucide-react',
        'idb',
        'jszip',
        'docx',
        'xlsx',
        'pptxgenjs',
        'pdf-lib',
        'tesseract.js',
        'firebase/app',
        'firebase/auth',
        'firebase/firestore/lite',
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
