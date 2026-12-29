import type { DetectedTextRegion } from '../types/docflow';
import {
  buildWorldCssFontStack,
  getOcrLanguageOption,
  getSelectedOcrLang,
  hasNonLatinScript,
  isOcrLangBundledOffline,
  isWorldOcrLang,
  resolveTesseractLangCode,
  type OcrLanguageId,
} from './ocrLanguages';
import { callOnlineGeminiDetectRegions, callOnlineGeminiOcr } from './onlineAiClient';
import {
  destroyPdfProxy,
  extractPageTextRegions,
  loadPdfJsDocument,
  makeRegionEditId,
  sampleRegionColorsFromCanvas,
} from './pdfEngine';
import {
  analyzeLegacyPrintPressText,
  hasCorruptedPdfUnicode,
  hasUnrepairableIndicConjunctLoss,
  normalizeIndicText,
  stripCorruptPuaChars,
} from './indicTextNormalize';
import { regionsToReadingOrderOutput } from './readingOrder';
import {
  enrichOcrRegionStylesFromCanvas,
  extractRasterPrimitivesFromCanvas,
} from './rasterLayoutDetector';

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'being', 'but', 'by', 'can', 'could',
  'did', 'do', 'does', 'for', 'from', 'had', 'has', 'have', 'he', 'her', 'here', 'him',
  'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it', 'its', 'me', 'more', 'most', 'my',
  'no', 'not', 'of', 'on', 'or', 'our', 'out', 'she', 'should', 'so', 'some', 'such',
  'than', 'that', 'the', 'their', 'them', 'then', 'there', 'these', 'they', 'this', 'to',
  'up', 'us', 'was', 'we', 'were', 'what', 'when', 'where', 'which', 'who', 'why', 'will',
  'with', 'would', 'you', 'your', 'about', 'tell', 'give', 'show', 'find', 'please', 'document',
  'pdf', 'page', 'pages', 'file',
]);

interface TesseractWordLike {
  text?: string;
  bbox?: { x0: number; y0: number; x1: number; y1: number };
}

interface TesseractLineLike {
  text?: string;
  bbox?: { x0: number; y0: number; x1: number; y1: number };
  words?: TesseractWordLike[];
}

interface TesseractRecognizeResult {
  data?: {
    text?: string;
    lines?: TesseractLineLike[];
    blocks?: Array<{
      paragraphs?: Array<{
        lines?: TesseractLineLike[];
      }>;
    }>;
  };
}

interface ReusableTesseractWorker {
  setParameters?: (params: Record<string, string>) => Promise<unknown>;
  recognize: (
    image: HTMLCanvasElement,
    options?: Record<string, unknown>,
    output?: Record<string, boolean>,
  ) => Promise<TesseractRecognizeResult>;
  terminate?: () => Promise<void>;
}

const workerCache = new Map<string, Promise<ReusableTesseractWorker>>();

/**
 * Detects WebAssembly SIMD support (supported in Chrome 91+, Edge 91+, Firefox 89+,
 * Safari 16.4+, and modern Electron) to activate the 2.5x–3.5x faster Google Tesseract SIMD LSTM core.
 */
let cachedSimdSupport: boolean | null = null;
function supportsWasmSimd(): boolean {
  if (cachedSimdSupport !== null) return cachedSimdSupport;
  try {
    cachedSimdSupport =
      typeof WebAssembly !== 'undefined' &&
      WebAssembly.validate(
        new Uint8Array([
          0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0,
          253, 15, 253, 98, 11,
        ]),
      );
  } catch {
    cachedSimdSupport = false;
  }
  return cachedSimdSupport;
}

const GITHUB_TESSDATA_FAST_BASE =
  'https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/main';

const localModelAvailabilityCache = new Map<string, boolean>();

function isAndroidWebViewRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  const nativeBridge = (window as unknown as {
    docflowNative?: { isNativeDesktop?: boolean; platform?: string };
  }).docflowNative;
  return (
    nativeBridge?.platform === 'android' ||
    window.location.hostname === 'appassets.androidplatform.net'
  );
}

/**
 * Checks whether all requested Tesseract `.traineddata.gz` files are locally hosted in `/ocr/`.
 * Desktop Electron (`file:` protocol) bundles all 16 Indian models locally;
 * Android WebView (`https://appassets.androidplatform.net/`) and Web verify actual `.traineddata.gz`
 * availability so missing/unbundled packs seamlessly fall back to GitHub `tesseract-ocr/tessdata_fast` when online.
 */
async function areTrainedDataFilesLocal(ocrBase: string, tessCode: string): Promise<boolean> {
  if (typeof window === 'undefined') return true;
  const nativeBridge = (window as unknown as {
    docflowNative?: { isNativeDesktop?: boolean; platform?: string };
  }).docflowNative;
  const isChromeExt =
    window.location.protocol === 'chrome-extension:' ||
    nativeBridge?.platform === 'chrome-extension';
  const isAndroid = isAndroidWebViewRuntime();
  if (!isChromeExt && !isAndroid && window.location.protocol === 'file:') {
    return true;
  }
  const codes = tessCode
    .split('+')
    .map((c) => c.trim())
    .filter(Boolean);
  if (codes.length === 0) return false;

  for (const code of codes) {
    const cacheKey = `${ocrBase}/${code}`;
    if (localModelAvailabilityCache.has(cacheKey)) {
      if (!localModelAvailabilityCache.get(cacheKey)) return false;
      continue;
    }
    try {
      const url = `${ocrBase}/${code}.traineddata.gz`;
      // Android WebViewAssetLoader handles GET cleanly; use AbortController after reading headers
      // so we verify real asset existence without downloading the full multi-MB file twice.
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const res = await fetch(url, {
        method: isAndroid ? 'GET' : 'HEAD',
        cache: 'force-cache',
        signal: ctrl?.signal,
      });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      // Firebase Hosting SPA fallback rewrites missing files to index.html (200 text/html)
      const ok = res.ok && !ct.includes('text/html');
      try {
        ctrl?.abort();
      } catch {
        // ignore abort cleanup
      }
      localModelAvailabilityCache.set(cacheKey, ok);
      if (!ok) return false;
    } catch {
      localModelAvailabilityCache.set(cacheKey, false);
      return false;
    }
  }
  return true;
}

/**
 * Loads a fast, offline-capable Google Tesseract LSTM worker backed by bundled WASM.
 * Uses locally bundled `/ocr/*.traineddata.gz` in the Desktop, Android & Chrome Extension offline Reader apps,
 * automatically falls back from SIMD -> non-SIMD WASM on devices without stable SIMD support,
 * and falls back to GitHub `tesseract-ocr/tessdata_fast` when online if a local model is missing.
 */
async function getOfflineOcrWorker(lang: OcrLanguageId = getSelectedOcrLang()): Promise<ReusableTesseractWorker> {
  const isBundled = isOcrLangBundledOffline(lang);
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const isAndroid = isAndroidWebViewRuntime();
  const effectiveLang: OcrLanguageId = !isBundled && isOffline ? 'eng+hin' : lang;
  const tessCode = resolveTesseractLangCode(effectiveLang);
  const baseUrl = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL || '/';
  const rawOcrPath = `${baseUrl}ocr`;
  const ocrBase =
    typeof window !== 'undefined' && window.location?.href
      ? new URL(rawOcrPath, window.location.href).href.replace(/\/+$/, '')
      : './ocr';
  const useLocalLangPath =
    isOcrLangBundledOffline(effectiveLang) && (await areTrainedDataFilesLocal(ocrBase, tessCode));
  const cacheKey = `${useLocalLangPath ? 'local' : 'github'}:${tessCode}`;

  const existing = workerCache.get(cacheKey);
  if (existing) return existing;

  // On Android WebView keep only 1 active Tesseract WASM worker in RAM to avoid OOM crashes;
  // on desktop allow up to 2 cached workers for snappy language switching.
  const maxCachedWorkers = isAndroid ? 1 : 2;
  while (workerCache.size >= maxCachedWorkers) {
    const oldestKey = workerCache.keys().next().value;
    if (!oldestKey) break;
    const oldPromise = workerCache.get(oldestKey);
    workerCache.delete(oldestKey);
    oldPromise?.then((w) => w.terminate?.().catch(() => {})).catch(() => {});
  }

  const promise = (async () => {
    const tesseract = await import('tesseract.js');
    const simdOk = supportsWasmSimd();
    const coreCandidates = simdOk
      ? ['tesseract-core-simd-lstm.wasm.js', 'tesseract-core-lstm.wasm.js']
      : ['tesseract-core-lstm.wasm.js'];

    const sourceCandidates: Array<{ langPath: string; gzip: boolean }> = [];
    if (useLocalLangPath) {
      sourceCandidates.push({ langPath: ocrBase, gzip: true });
      if (!isOffline) {
        sourceCandidates.push({ langPath: GITHUB_TESSDATA_FAST_BASE, gzip: false });
      }
    } else if (!isOffline) {
      sourceCandidates.push({ langPath: GITHUB_TESSDATA_FAST_BASE, gzip: false });
    } else {
      throw new Error(
        `Offline OCR language pack (${tessCode}) is not installed locally. Connect to the internet once or update the app.`,
      );
    }

    let lastErr: unknown = null;
    for (const src of sourceCandidates) {
      for (const coreFile of coreCandidates) {
        try {
          const worker = await tesseract.createWorker(tessCode, 1, {
            workerPath: `${ocrBase}/worker.min.js`,
            corePath: `${ocrBase}/${coreFile}`,
            langPath: src.langPath,
            workerBlobURL: false,
            gzip: src.gzip,
            // Avoid redundant IndexedDB copies when reading straight from local APK/app assets
            cacheMethod: src.langPath === ocrBase ? 'none' : 'write',
          });
          const typedWorker = worker as unknown as ReusableTesseractWorker;
          try {
            await typedWorker.setParameters?.({
              // PSM 3 (AUTO): Automatic multi-column & multi-section page layout segmentation
              tessedit_pageseg_mode: '3',
              preserve_interword_spaces: '1',
              // Explicit 300 DPI stops Tesseract's 70-DPI noise filter from discarding small
              // below-baseline Indic subscript consonants (Telugu ottulu / Kannada vattu / Odia phala)
              user_defined_dpi: '300',
            });
          } catch {
            // ignore optional parameter failures
          }
          return typedWorker;
        } catch (err) {
          lastErr = err;
        }
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error('Unable to initialize OCR engine.');
  })().catch((err) => {
    workerCache.delete(cacheKey);
    throw err;
  });

  workerCache.set(cacheKey, promise);
  return promise;
}

/**
 * Pre-warms the fast SIMD Google Tesseract worker in the background so OCR Read starts instantly.
 * Skipped for heavy 4-language combos on Android WebView to preserve phone RAM until needed.
 */
export function prewarmOcrWorker(lang: OcrLanguageId = getSelectedOcrLang()): void {
  if (typeof window === 'undefined') return;
  if (!isOcrLangBundledOffline(lang)) return;
  if (isAndroidWebViewRuntime() && lang.split('+').length > 2) return;
  void getOfflineOcrWorker(lang).catch(() => {});
}

/**
 * Prepares an OCR-optimized canvas:
 * - For Indic/complex scripts, preserves high resolution so small below-baseline
 *   subscript consonants (Telugu ottulu, Kannada vattu, Devanagari half-forms) stay sharp,
 *   while capping safely at 1850px on Android WebView to prevent worker OOM crashes.
 * - For Vision AI (`forVisionAi: true`), preserves clean full-color RGB pixels without
 *   aggressive binarization/thresholding.
 * - For offline Tesseract, applies a gentle subscript-preserving contrast curve.
 */
function prepareFastOcrCanvas(
  source: HTMLCanvasElement,
  opts?: { highResIndic?: boolean; forVisionAi?: boolean },
): {
  canvas: HTMLCanvasElement;
  scaleX: number;
  scaleY: number;
} {
  const isAndroid = isAndroidWebViewRuntime();
  const maxDim = opts?.highResIndic ? (isAndroid ? 1850 : 2600) : isAndroid ? 1400 : 1800;
  const sw = Math.max(1, source.width);
  const sh = Math.max(1, source.height);
  const ratio = Math.min(1, maxDim / Math.max(sw, sh));
  const dw = Math.max(1, Math.round(sw * ratio));
  const dh = Math.max(1, Math.round(sh * ratio));

  if (typeof document === 'undefined') {
    return { canvas: source, scaleX: 1, scaleY: 1 };
  }

  // Vision AI models read tiny anti-aliased Indic subscripts best on crisp full-color RGB
  if (opts?.forVisionAi && ratio === 1) {
    return { canvas: source, scaleX: 1, scaleY: 1 };
  }

  const out = document.createElement('canvas');
  out.width = dw;
  out.height = dh;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { canvas: source, scaleX: 1, scaleY: 1 };
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, dw, dh);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, dw, dh);

  if (opts?.forVisionAi) {
    return {
      canvas: out,
      scaleX: sw / dw,
      scaleY: sh / dh,
    };
  }

  // Grayscale + mild contrast stretch for cleaner Tesseract LSTM recognition.
  // Use a softer white-clip threshold (246) for Indic scripts so delicate thin subscript strokes aren't erased.
  try {
    const img = ctx.getImageData(0, 0, dw, dh);
    const d = img.data;
    const isIndic = Boolean(opts?.highResIndic);
    for (let i = 0; i < d.length; i += 4) {
      const lum = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
      const stretched = isIndic
        ? lum > 246
          ? 255
          : lum < 30
            ? 0
            : Math.max(0, Math.min(255, Math.round((lum - 18) * 1.12)))
        : lum > 228
          ? 255
          : lum < 40
            ? 0
            : Math.max(0, Math.min(255, Math.round((lum - 24) * 1.18)));
      d[i] = stretched;
      d[i + 1] = stretched;
      d[i + 2] = stretched;
    }
    ctx.putImageData(img, 0, 0);
  } catch {
    // ignore if canvas is tainted
  }

  return {
    canvas: out,
    scaleX: sw / dw,
    scaleY: sh / dh,
  };
}

/**
 * Detects page-level vertical column gutters by projecting inter-word gaps across all OCR lines.
 * Even when two sections have a narrow gap (0.8%–1.5% of page width), aligned word gaps across
 * multiple stacked lines reveal the exact vertical seam so zero lines bleed across sections.
 */
function detectPageColumnGutters(lines: TesseractLineLike[], canvasWidth: number): number[] {
  if (lines.length < 3 || canvasWidth < 100) return [];
  const BINS = 200; // 0.5% page width resolution
  const gapHits = new Int32Array(BINS);
  const wordCoverage = new Int32Array(BINS);
  let multiWordLines = 0;

  for (const ln of lines) {
    const words = (ln.words || [])
      .filter((w) => w.text && w.text.trim() && w.bbox)
      .sort((a, b) => a.bbox!.x0 - b.bbox!.x0);
    if (words.length < 2) continue;
    multiWordLines++;

    const lineH = ln.bbox ? Math.max(8, ln.bbox.y1 - ln.bbox.y0) : 16;
    const minGutterPx = Math.max(canvasWidth * 0.006, lineH * 0.45);

    const lineGapBins = new Set<number>();
    const lineWordBins = new Set<number>();

    for (let i = 0; i < words.length; i++) {
      const wb = words[i].bbox!;
      const wb0 = Math.max(0, Math.min(BINS - 1, Math.floor((wb.x0 / canvasWidth) * BINS)));
      const wb1 = Math.max(0, Math.min(BINS - 1, Math.floor((wb.x1 / canvasWidth) * BINS)));
      for (let b = wb0; b <= wb1; b++) lineWordBins.add(b);

      if (i > 0) {
        const prevB = words[i - 1].bbox!;
        const gapPx = wb.x0 - prevB.x1;
        if (gapPx >= minGutterPx) {
          const g0 = Math.max(0, Math.min(BINS - 1, Math.floor((prevB.x1 / canvasWidth) * BINS)));
          const g1 = Math.max(0, Math.min(BINS - 1, Math.floor((wb.x0 / canvasWidth) * BINS)));
          for (let b = g0; b <= g1; b++) lineGapBins.add(b);
        }
      }
    }

    for (const b of lineGapBins) gapHits[b]++;
    for (const b of lineWordBins) wordCoverage[b]++;
  }

  if (multiWordLines < 3) return [];

  // A true column gutter has repeated gaps AND very few words crossing that X bin
  const minRequiredHits = Math.max(3, Math.ceil(multiWordLines * 0.3));
  const gutters: number[] = [];
  const startBin = Math.floor(BINS * 0.16);
  const endBin = Math.floor(BINS * 0.84);

  let b = startBin;
  while (b <= endBin) {
    if (gapHits[b] >= minRequiredHits && wordCoverage[b] <= Math.max(2, Math.floor(gapHits[b] * 0.35))) {
      let peakBin = b;
      let peakHits = gapHits[b];
      let endRun = b;
      while (
        endRun + 1 <= endBin &&
        gapHits[endRun + 1] >= minRequiredHits &&
        wordCoverage[endRun + 1] <= Math.max(2, Math.floor(gapHits[endRun + 1] * 0.35))
      ) {
        endRun++;
        if (gapHits[endRun] > peakHits) {
          peakHits = gapHits[endRun];
          peakBin = endRun;
        }
      }
      gutters.push((peakBin + 0.5) / BINS);
      b = endRun + 8; // skip at least 4% width before searching next gutter
    } else {
      b++;
    }
  }

  return gutters;
}

/**
 * Splits a single OCR line into column-separated segments whenever a wide horizontal gap
 * or a detected page-level vertical column gutter exists between words.
 */
function splitOcrLineIntoCellSegments(
  ln: TesseractLineLike,
  canvasWidth = 1000,
  detectedGutters: number[] = [],
): Array<{ text: string; bbox: { x0: number; y0: number; x1: number; y1: number } }> {
  const words = (ln.words || [])
    .filter((w) => w.text && w.text.trim() && w.bbox)
    .sort((a, b) => a.bbox!.x0 - b.bbox!.x0);
  if (words.length <= 1) {
    const clean = (ln.text || '').replace(/\s+/g, ' ').trim();
    if (!clean || !ln.bbox) return [];
    return [{ text: clean, bbox: ln.bbox }];
  }

  const lineH = ln.bbox ? Math.max(8, ln.bbox.y1 - ln.bbox.y0) : 16;
  const totalChars = words.reduce((acc, w) => acc + (w.text?.trim().length || 1), 0);
  const totalWordW = words.reduce((acc, w) => acc + Math.max(2, w.bbox!.x1 - w.bbox!.x0), 0);
  const avgCharW = Math.max(4, totalWordW / Math.max(1, totalChars));
  // Split whenever words are separated by a column/section gutter (wider than normal word spacing)
  const columnGapThreshold = Math.max(avgCharW * 2.0, lineH * 0.95);
  const narrowGutterMinPx = Math.max(avgCharW * 0.85, lineH * 0.4);

  const segments: Array<{
    words: string[];
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  }> = [];

  for (const w of words) {
    const txt = (w.text || '').trim();
    const b = w.bbox!;
    const prev = segments[segments.length - 1];
    let crossesDetectedGutter = false;
    if (prev && detectedGutters.length > 0 && canvasWidth > 0) {
      const gapPx = b.x0 - prev.x1;
      if (gapPx >= narrowGutterMinPx) {
        const gStart = prev.x1 / canvasWidth - 0.004;
        const gEnd = b.x0 / canvasWidth + 0.004;
        crossesDetectedGutter = detectedGutters.some((gx) => gx >= gStart && gx <= gEnd);
      }
    }
    if (prev && !crossesDetectedGutter && b.x0 - prev.x1 <= columnGapThreshold) {
      prev.words.push(txt);
      prev.x1 = Math.max(prev.x1, b.x1);
      prev.y0 = Math.min(prev.y0, b.y0);
      prev.y1 = Math.max(prev.y1, b.y1);
    } else {
      segments.push({
        words: [txt],
        x0: b.x0,
        y0: b.y0,
        x1: b.x1,
        y1: b.y1,
      });
    }
  }

  return segments.map((s) => ({
    text: s.words.join(' '),
    bbox: { x0: s.x0, y0: s.y0, x1: s.x1, y1: s.y1 },
  }));
}

/**
 * Fast, 100% free, offline-capable Google Tesseract LSTM OCR (SIMD-accelerated) with
 * automatic multi-section / multi-column reading order (Section 1 top-to-bottom, then Section 2).
 */
export async function ocrCanvasToRegions(
  canvas: HTMLCanvasElement,
  pageNumber: number,
  pageHeightPt = 841.89,
  lang: OcrLanguageId = getSelectedOcrLang(),
  options?: { preferOnlineAi?: boolean; title?: string; extraGutters?: number[]; forReadAloud?: boolean },
): Promise<{ text: string; regions: DetectedTextRegion[]; usedOnlineAi?: boolean; error?: string }> {
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
  const isIndicOrComplex = lang !== 'eng';
  const shouldTryGeminiFirst =
    isOnline && (Boolean(options?.preferOnlineAi) || lang === 'world+auto' || isWorldOcrLang(lang));

  let geminiText = '';
  if (shouldTryGeminiFirst) {
    try {
      // Send crisp full-color high-res RGB JPEG to Gemini Vision so small below-baseline
      // Indic subscript consonants (Telugu ottulu / Kannada vattu) are read with full fidelity
      const { canvas: visionCanvas } = prepareFastOcrCanvas(canvas, {
        highResIndic: isIndicOrComplex,
        forVisionAi: true,
      });
      const imageBase64 = visionCanvas.toDataURL('image/jpeg', isIndicOrComplex ? 0.94 : 0.88);
      // First request structured cell-level bounding boxes so tables, multi-column headers,
      // and world+auto languages retain exact positions, backgrounds, colors, and styles!
      const aiDetected = await callOnlineGeminiDetectRegions({
        pageImageBase64: imageBase64,
        pageNumber,
        pageHeightPt,
        lang,
      });
      if (aiDetected && aiDetected.length > 0) {
        const pixelEnriched = enrichOcrRegionStylesFromCanvas(
          canvas,
          sampleRegionColorsFromCanvas(canvas, aiDetected),
        );
        const orderedText = regionsToReadingOrderOutput(pixelEnriched).text;
        const finalRegionText = orderedText || pixelEnriched.map((r) => r.text).join('\n');
        // For Read Aloud, if region-detection dropped Indic conjuncts/subscripts, fall through to
        // dedicated full-page Gemini OCR which focuses 100% of its reasoning on exact text transcription.
        if (!(options?.forReadAloud && hasUnrepairableIndicConjunctLoss(finalRegionText))) {
          return {
            text: finalRegionText,
            regions: pixelEnriched,
            usedOnlineAi: true,
          };
        }
      }

      const aiRes = await callOnlineGeminiOcr({
        pages: [{ pageNumber, imageBase64 }],
        title: options?.title || `Page ${pageNumber}`,
        lang,
      });
      if (aiRes?.fullText?.trim()) {
        geminiText = normalizeIndicText(aiRes.fullText.trim());
      }
    } catch {
      // fall through to local/CDN Tesseract
    }
  }

  // If Gemini full-page OCR succeeded (for world+auto OR Read Aloud on Indic/any script),
  // synthesize line regions directly so clean Gemini conjuncts are never discarded!
  if (geminiText && (lang === 'world+auto' || options?.forReadAloud)) {
    const lines = geminiText
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean);
    const step = Math.min(0.045, 0.86 / Math.max(1, lines.length));
    const regions: DetectedTextRegion[] = lines.map((line, idx) => {
      const y = Math.min(0.92, 0.06 + idx * step);
      const height = Math.max(0.02, step * 0.78);
      const baselineY = Math.min(0.99, y + height * 0.8);
      return {
        id: `${makeRegionEditId(pageNumber, 0.06, baselineY)}_ai${idx}`,
        pageNumber,
        text: line,
        x: 0.06,
        y,
        width: 0.88,
        height,
        baselineY,
        maxWidth: 0.88,
        fontSizePt: Math.max(9, Math.min(18, Number((height * pageHeightPt * 0.78).toFixed(1)))),
        colorHex: '#111827',
        bgHex: '#FFFFFF',
        fontFamily: 'Helvetica',
        cssFont: hasNonLatinScript(line) ? buildWorldCssFontStack('Helvetica', line) : undefined,
        bold: idx === 0 && line.length < 70,
        italic: false,
        underline: false,
      };
    });
    const enrichedFallback = enrichOcrRegionStylesFromCanvas(
      canvas,
      sampleRegionColorsFromCanvas(canvas, regions),
    );
    return { text: geminiText, regions: enrichedFallback, usedOnlineAi: true };
  }

  try {
    let activeLang: OcrLanguageId = lang;
    let worker: ReusableTesseractWorker;
    try {
      worker = await getOfflineOcrWorker(activeLang);
    } catch (firstErr) {
      // On memory-constrained Android devices, a 4-model pack (eng+hin+tel+tam) can exceed WebView RAM.
      // Retry gracefully with a lighter 2-model pack before failing.
      if (activeLang.split('+').length > 2) {
        activeLang = 'eng+hin';
        worker = await getOfflineOcrWorker(activeLang);
      } else {
        throw firstErr;
      }
    }
    const { canvas: ocrCanvas } = prepareFastOcrCanvas(canvas, {
      highResIndic: isIndicOrComplex,
      forVisionAi: false,
    });
    let result = await worker.recognize(
      ocrCanvas,
      {},
      { text: true, blocks: true, hocr: false, tsv: false },
    );
    let rawText = normalizeIndicText((result?.data?.text || '').trim());

    // Script-purity guard: when offline multi-script pack (e.g. eng+hin+tel+tam) runs on a pure
    // English financial/office scan, Tesseract occasionally hallucinates stray Indic chars inside
    // English words/numbers (e.g. "drగ", "828౧06", "வழ௑"). Re-run cleanly with pure 'eng'!
    if (lang !== 'eng' && lang.includes('eng') && rawText.length >= 20) {
      const latinDigits = (rawText.match(/[A-Za-z0-9]/g) || []).length;
      const indicChars = (rawText.match(/[\u0900-\u0D7F]/g) || []).length;
      const totalScriptChars = latinDigits + indicChars;
      if (
        totalScriptChars >= 20 &&
        indicChars > 0 &&
        latinDigits / totalScriptChars >= 0.85 &&
        indicChars / totalScriptChars <= 0.1
      ) {
        try {
          const engWorker = await getOfflineOcrWorker('eng');
          const engRes = await engWorker.recognize(
            ocrCanvas,
            {},
            { text: true, blocks: true, hocr: false, tsv: false },
          );
          if (engRes?.data?.text && engRes.data.text.trim().length >= rawText.length * 0.65) {
            result = engRes;
            rawText = normalizeIndicText(engRes.data.text.trim());
          }
        } catch {
          // keep original recognition if eng worker unavailable
        }
      }
    }

    const collectedLines: TesseractLineLike[] = [];
    if (Array.isArray(result?.data?.blocks) && result.data.blocks.length > 0) {
      for (const blk of result.data.blocks) {
        for (const para of blk.paragraphs || []) {
          for (const ln of para.lines || []) {
            collectedLines.push(ln);
          }
        }
      }
    } else if (Array.isArray(result?.data?.lines) && result.data.lines.length > 0) {
      collectedLines.push(...result.data.lines);
    }

    const cw = Math.max(1, ocrCanvas.width);
    const ch = Math.max(1, ocrCanvas.height);
    const wordGutters = detectPageColumnGutters(collectedLines, cw);
    // Combine word-projection gutters with scanned vertical table/box border lines so OCR
    // never merges text from two adjacent cells across a drawn vertical border.
    const extraGutters =
      options?.extraGutters ??
      extractRasterPrimitivesFromCanvas(canvas, 595, pageHeightPt).verticalGutterPcts;
    const detectedGutters = Array.from(new Set([...wordGutters, ...extraGutters])).sort(
      (a, b) => a - b,
    );
    const rawRegions: DetectedTextRegion[] = [];
    let segIdx = 0;

    for (const ln of collectedLines) {
      const segs = splitOcrLineIntoCellSegments(ln, cw, detectedGutters);
      for (const seg of segs) {
        const text = stripCorruptPuaChars(
          normalizeIndicText(seg.text.replace(/\s+/g, ' ').trim()),
        );
        if (!text) continue;
        const x = Math.max(0, Math.min(0.95, seg.bbox.x0 / cw));
        const y = Math.max(0, Math.min(0.96, seg.bbox.y0 / ch));
        const width = Math.max(0.015, Math.min(0.98 - x, (seg.bbox.x1 - seg.bbox.x0) / cw));
        const height = Math.max(0.011, Math.min(0.25, (seg.bbox.y1 - seg.bbox.y0) / ch));
        const baselineY = Math.min(0.99, y + height * 0.8);
        const estPt = Math.max(8, Math.min(36, Number((height * pageHeightPt * 0.78).toFixed(1))));

        rawRegions.push({
          id: `${makeRegionEditId(pageNumber, x, baselineY)}_ocr${segIdx++}`,
          pageNumber,
          text,
          x,
          y,
          width,
          height,
          baselineY,
          maxWidth: Math.max(width, 0.96 - x),
          fontSizePt: estPt,
          colorHex: '#111827',
          bgHex: '#FFFFFF',
          fontFamily: 'Helvetica',
          cssFont: hasNonLatinScript(text)
            ? buildWorldCssFontStack('Helvetica', text)
            : undefined,
          bold: estPt >= 14,
          italic: false,
          underline: false,
        });
      }
    }

    const sampled =
      rawRegions.length > 0
        ? enrichOcrRegionStylesFromCanvas(canvas, sampleRegionColorsFromCanvas(canvas, rawRegions))
        : [];
    if (sampled.length > 0) {
      const ordered = regionsToReadingOrderOutput(sampled);
      return {
        text: geminiText || ordered.text || rawText,
        regions: ordered.orderedRegions,
        usedOnlineAi: Boolean(geminiText),
      };
    }
    return {
      text: geminiText || rawText,
      regions: [],
      usedOnlineAi: Boolean(geminiText),
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'OCR engine failed on this page.';
    return { text: geminiText, regions: [], usedOnlineAi: Boolean(geminiText), error: errMsg };
  }
}

/**
 * Recognizes text directly from a scanned image Data URL (used in Scanner preview).
 */
export async function ocrImageDataUrl(
  dataUrl: string,
  lang: OcrLanguageId = getSelectedOcrLang(),
  options?: { preferOnlineAi?: boolean; title?: string },
): Promise<string> {
  if (!dataUrl || typeof document === 'undefined') return '';
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
  if (isOnline && (options?.preferOnlineAi || isWorldOcrLang(lang))) {
    const aiRes = await callOnlineGeminiOcr({
      pages: [{ pageNumber: 1, imageBase64: dataUrl }],
      title: options?.title || 'Scanned Image',
      lang,
    });
    if (aiRes?.fullText?.trim()) {
      return normalizeIndicText(aiRes.fullText.trim());
    }
  }

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = dataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, img.naturalWidth);
  canvas.height = Math.max(1, img.naturalHeight);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return '';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);

  const res = await ocrCanvasToRegions(canvas, 1, 841.89, lang);
  return res.text.trim();
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}$%.,/-]+/gu, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^[.,/-]+|[.,/-]+$/g, ''))
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function splitSentences(text: string): string[] {
  return text
    .replace(/\r/g, '')
    .split(/(?<=[.!?।॥。！？])\s+|\n{2,}/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s.length >= 12 && !/^---\s*Page\s+\d+\s*---$/i.test(s));
}

/**
 * Pure open-source extractive summarizer (supports English, all Indian & World Unicode scripts offline).
 */
export function buildLocalExecutiveSummary(fullText: string, pageCount: number): string {
  const clean = fullText.replace(/---\s*Page\s+\d+\s*---/g, '\n').trim();
  if (!clean) {
    return 'No readable text was detected in this document.';
  }

  const words = clean.split(/\s+/).filter(Boolean);
  const sentences = splitSentences(fullText);

  const freq = new Map<string, number>();
  for (const tok of tokenize(clean)) {
    freq.set(tok, (freq.get(tok) || 0) + 1);
  }

  const scored = sentences.map((sentence, idx) => {
    const toks = tokenize(sentence);
    if (toks.length === 0) return { sentence, idx, score: 0 };
    let score = 0;
    for (const t of toks) {
      score += Math.min(8, freq.get(t) || 0);
    }
    score /= Math.sqrt(toks.length + 2);
    if (idx < 3) score *= 1.35;
    if (/\$?\d[\d,.]*(%|k|m|b|\b)/i.test(sentence)) score *= 1.18;
    if (sentence.length > 260) score *= 0.8;
    return { sentence, idx, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const top = scored
    .slice(0, Math.min(5, Math.max(2, Math.ceil(sentences.length * 0.15))))
    .sort((a, b) => a.idx - b.idx);

  const dates = Array.from(
    new Set(
      clean.match(
        /\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4})\b/gi,
      ) || [],
    ),
  ).slice(0, 4);

  const amounts = Array.from(
    new Set(clean.match(/(?:[$€£₹]|USD|INR|EUR|Rs\.?|रु\.?|రూ\.?|ரூ\.?)\s?\d[\d,.]*(?:\s?(?:million|billion|lakh|crore|k|M|B))?/gi) || []),
  ).slice(0, 4);

  const lines: string[] = [
    `Overview (${pageCount} page${pageCount === 1 ? '' : 's'}, ~${words.length.toLocaleString()} words):`,
  ];

  if (top.length > 0) {
    for (const item of top) {
      lines.push(`• ${item.sentence}`);
    }
  } else {
    lines.push(`• ${clean.slice(0, 420)}${clean.length > 420 ? '…' : ''}`);
  }

  if (dates.length > 0 || amounts.length > 0) {
    const facts: string[] = [];
    if (dates.length > 0) facts.push(`Dates: ${dates.join(', ')}`);
    if (amounts.length > 0) facts.push(`Key figures: ${amounts.join(', ')}`);
    lines.push('', facts.join('  |  '));
  }

  return lines.join('\n');
}

/**
 * Extracts complete searchable text + executive summary across all Indian languages offline
 * and all World languages (including Indian) with Gemini AI support when connected online.
 */
export async function runFreeLocalOcr(
  pdfBytes: Uint8Array,
  onProgress?: (msg: string) => void,
  maxPages = 40,
  lang: OcrLanguageId = getSelectedOcrLang(),
  options?: { preferOnlineAi?: boolean; title?: string },
): Promise<{ fullText: string; summary: string; scannedPagesOcrd: number; usedOnlineAi?: boolean }> {
  const pdfDoc = await loadPdfJsDocument(pdfBytes);
  const totalPages = pdfDoc.numPages;
  const count = Math.min(totalPages, maxPages);
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
  const wantGeminiAi =
    isOnline && (Boolean(options?.preferOnlineAi) || isWorldOcrLang(lang));
  const langLabel = getOcrLanguageOption(lang).shortLabel;

  // Online AI multi-page path (all Indian & World languages with AI summary)
  if (wantGeminiAi) {
    try {
      const aiPageLimit = Math.min(count, 16);
      const renderedPages: Array<{ pageNumber: number; imageBase64: string }> = [];
      for (let p = 1; p <= aiPageLimit; p++) {
        onProgress?.(`Preparing page ${p} of ${aiPageLimit} for AI OCR (${langLabel})...`);
        const page = await pdfDoc.getPage(p);
        const vp = page.getViewport({ scale: 1.65 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
          renderedPages.push({
            pageNumber: p,
            imageBase64: canvas.toDataURL('image/jpeg', 0.86),
          });
        }
      }
      if (renderedPages.length > 0) {
        onProgress?.(`Running Gemini AI OCR (${langLabel}) on ${renderedPages.length} page${renderedPages.length === 1 ? '' : 's'}...`);
        const aiRes = await callOnlineGeminiOcr({
          pages: renderedPages,
          title: options?.title || 'Document',
          lang,
        });
        if (aiRes && aiRes.fullText.trim()) {
          const fullText = normalizeIndicText(aiRes.fullText.trim());
          const summary = aiRes.summary.trim() || buildLocalExecutiveSummary(fullText, totalPages);
          await destroyPdfProxy(pdfDoc);
          return {
            fullText,
            summary,
            scannedPagesOcrd: renderedPages.length,
            usedOnlineAi: true,
          };
        }
      }
    } catch {
      // Fall through cleanly to local/CDN Tesseract OCR below
    }
  }

  const pageChunks: string[] = [];
  let scannedPagesOcrd = 0;

  try {
    for (let p = 1; p <= count; p++) {
      onProgress?.(`Extracting page ${p} of ${count}...`);
      const page = await pdfDoc.getPage(p);
      const { lines, indicSubscriptSuspect } = await extractPageTextRegions(page, p);
      let pageText = lines.join('\n').trim();
      const legacyCheck = analyzeLegacyPrintPressText(pageText);
      const needsVisualOcr =
        pageText.replace(/\s+/g, '').length < 18 ||
        legacyCheck.isLegacyPrintPress ||
        Boolean(indicSubscriptSuspect) ||
        hasCorruptedPdfUnicode(pageText) ||
        hasUnrepairableIndicConjunctLoss(pageText);

      // If page is a scanned image, uses legacy print-press PUA fonts, or has unmapped Indic subscripts,
      // render at crisp resolution and run OCR so complete Unicode conjuncts are extracted.
      if (needsVisualOcr) {
        onProgress?.(
          legacyCheck.isLegacyPrintPress
            ? `Converting legacy print-press font via OCR (${langLabel}) on page ${p} of ${count}...`
            : `Running OCR (${langLabel}) on scanned page ${p} of ${count}...`,
        );
        const vp1 = page.getViewport({ scale: 1.0 });
        const vp = page.getViewport({
          scale: legacyCheck.isLegacyPrintPress || indicSubscriptSuspect ? 2.2 : 1.85,
        });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
          const ocrRes = await ocrCanvasToRegions(canvas, p, vp1.height, lang, {
            preferOnlineAi: false,
          });
          if (ocrRes.text.trim()) {
            pageText = stripCorruptPuaChars(ocrRes.text.trim());
            scannedPagesOcrd++;
          } else if (legacyCheck.isLegacyPrintPress) {
            pageText = stripCorruptPuaChars(pageText);
          }
        }
      }

      if (pageText) {
        pageChunks.push(`--- Page ${p} ---\n${pageText}`);
      }
    }
  } finally {
    await destroyPdfProxy(pdfDoc);
  }

  const fullText = pageChunks.join('\n\n').trim();
  const summary = buildLocalExecutiveSummary(fullText, totalPages);
  return { fullText, summary, scannedPagesOcrd, usedOnlineAi: false };
}

/**
 * 100% free, offline, open-source Q&A engine with page citations.
 * Works across English, Telugu, Tamil, and Hindi Unicode text.
 */
export function answerDocumentQuestionLocally(
  question: string,
  fullText: string,
  pageCount = 1,
): string {
  const q = question.trim();
  if (!fullText.trim()) {
    return 'No searchable text has been extracted from this PDF yet. Click "Run Free Offline OCR" first so I can search and cite the document contents.';
  }

  if (/\b(summary|summarize|overview|main points|key takeaways|what is this (doc|document|pdf|file) about)\b/i.test(q)) {
    return buildLocalExecutiveSummary(fullText, pageCount);
  }

  const pageRegex = /---\s*Page\s+(\d+)\s*---/gi;
  const pageSections: Array<{ page: number; text: string }> = [];
  let lastIndex = 0;
  let currentPage = 1;
  let m: RegExpExecArray | null;

  while ((m = pageRegex.exec(fullText)) !== null) {
    if (m.index > lastIndex) {
      const slice = fullText.slice(lastIndex, m.index).trim();
      if (slice) pageSections.push({ page: currentPage, text: slice });
    }
    currentPage = Number(m[1]) || currentPage;
    lastIndex = m.index + m[0].length;
  }
  const tail = fullText.slice(lastIndex).trim();
  if (tail) pageSections.push({ page: currentPage, text: tail });
  if (pageSections.length === 0) {
    pageSections.push({ page: 1, text: fullText });
  }

  const qTokens = tokenize(q);
  const qLower = q.toLowerCase();
  const wantsAmount = /\b(total|amount|price|cost|fee|balance|salary|revenue|pay|payment|due|sum|how much)\b/i.test(qLower);
  const wantsDate = /\b(date|when|deadline|due date|expire|expiry|period|year|month|day)\b/i.test(qLower);
  const wantsContact = /\b(email|phone|contact|address|who|author|sender|recipient|name|company)\b/i.test(qLower);

  const candidates: Array<{ page: number; text: string; score: number }> = [];

  for (const sec of pageSections) {
    const rawLines = sec.text
      .split(/\n+/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    const passages: string[] = [];
    for (let i = 0; i < rawLines.length; i++) {
      const line = rawLines[i];
      if (line.length >= 12) passages.push(line);
      if (i + 1 < rawLines.length) {
        const pair = `${line} ${rawLines[i + 1]}`.trim();
        if (pair.length <= 420) passages.push(pair);
      }
    }

    for (const p of passages) {
      const pLower = p.toLowerCase();
      const pTokens = new Set(tokenize(p));
      let score = 0;

      for (const qt of qTokens) {
        if (pTokens.has(qt)) {
          score += 3.0;
        } else if (qt.length >= 3 && pLower.includes(qt.slice(0, qt.length - 1))) {
          score += 1.6;
        }
      }

      if (qTokens.length >= 2) {
        for (let i = 0; i < qTokens.length - 1; i++) {
          if (pLower.includes(`${qTokens[i]} ${qTokens[i + 1]}`)) {
            score += 3.5;
          }
        }
      }

      if (wantsAmount && /(?:[$€£₹]|USD|INR|EUR|Rs\.?|रु\.?|రూ\.?|ரூ\.?|\btotal\b|\bamount\b)\s*:?\s*\d/i.test(p)) {
        score += 3.2;
      }
      if (
        wantsDate &&
        /\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2}|20\d{2})\b/i.test(
          p,
        )
      ) {
        score += 3.0;
      }
      if (wantsContact && (/@/.test(p) || /\+?\d[\d\s\-()]{7,}/.test(p))) {
        score += 3.0;
      }

      if (score > 0) {
        candidates.push({ page: sec.page, text: p, score });
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);

  const chosen: Array<{ page: number; text: string }> = [];
  for (const c of candidates) {
    const duplicate = chosen.some(
      (ex) => ex.text.includes(c.text) || c.text.includes(ex.text),
    );
    if (!duplicate) {
      chosen.push({ page: c.page, text: c.text });
    }
    if (chosen.length >= 4) break;
  }

  if (chosen.length === 0) {
    return `I couldn't find a direct match for "${q}" in the extracted text. Try using keywords that appear in the document, or ask for a "summary" to review the main points.`;
  }

  const formatted = chosen.map((c) => `• [Page ${c.page}] ${c.text}`).join('\n');
  return `Relevant excerpts from this document:\n\n${formatted}`;
}
