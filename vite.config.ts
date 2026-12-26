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
          'llms.txt',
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
            '**/assets/PhotoScanner-*.js',
            '**/assets/AiStudio-*.js',
            '**/assets/PdfOrganizer-*.js',
          ],
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [
            /^\/__\//,
            /^\/api\//,
            /^\/demo\//,
            /^\/ads\.txt$/,
            /^\/app-ads\.txt$/,
            /^\/llms\.txt$/,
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
          ];

          for (const route of routeDefs) {
            const canonical = `https://123pdfworld.com${route.path}`;
            const routeJsonLd = JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'Organization',
                  '@id': 'https://123pdfworld.com/#organization',
                  name: '123PDFWORLD',
                  url: 'https://123pdfworld.com/',
                  logo: 'https://123pdfworld.com/logo-123pdfworld.png',
                  email: 'ceo@123pdfworld.com',
                },
                {
                  '@type': 'WebSite',
                  '@id': 'https://123pdfworld.com/#website',
                  url: 'https://123pdfworld.com/',
                  name: '123PDFWORLD',
                  publisher: { '@id': 'https://123pdfworld.com/#organization' },
                },
                {
                  '@type': 'WebPage',
                  '@id': `${canonical}#webpage`,
                  url: canonical,
                  name: route.title,
                  description: route.description,
                  isPartOf: { '@id': 'https://123pdfworld.com/#website' },
                  breadcrumb: { '@id': `${canonical}#breadcrumb` },
                },
                {
                  '@type': 'BreadcrumbList',
                  '@id': `${canonical}#breadcrumb`,
                  itemListElement: [
                    {
                      '@type': 'ListItem',
                      position: 1,
                      name: 'Home',
                      item: 'https://123pdfworld.com/',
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
            });

            let html = baseIndexHtml;
            html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escAttr(route.title)}</title>`);
            html = html.replace(
              /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/>/i,
              `<meta name="description" content="${escAttr(route.description)}" />`,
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
              `<meta property="og:title" content="${escAttr(route.title)}" />`,
            );
            html = html.replace(
              /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/>/i,
              `<meta property="og:description" content="${escAttr(route.description)}" />`,
            );
            html = html.replace(
              /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/i,
              `<meta name="twitter:title" content="${escAttr(route.title)}" />`,
            );
            html = html.replace(
              /<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*\/>/i,
              `<meta name="twitter:description" content="${escAttr(route.description)}" />`,
            );
            html = html.replace(
              /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
              `<script type="application/ld+json">${routeJsonLd}</script>`,
            );
            html = html.replace(
              /<div\s+id="root">[\s\S]*?<\/main>\s*<\/div>/i,
              `<div id="root">${route.bodyHtml}</div>`,
            );

            fs.writeFileSync(path.join(distDir, route.file), compactHtml(html), 'utf8');
          }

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
