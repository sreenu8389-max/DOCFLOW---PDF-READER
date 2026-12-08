import type { DetectedTextRegion } from '../types/docflow';
import {
  getSelectedOcrLang,
  hasIndicChars,
  INDIC_FONT_FALLBACK,
  type OcrLanguageId,
} from './ocrLanguages';
import {
  destroyPdfProxy,
  extractPageTextRegions,
  loadPdfJsDocument,
  makeRegionEditId,
  sampleRegionColorsFromCanvas,
} from './pdfEngine';
import { normalizeIndicText } from './indicTextNormalize';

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
  recognize: (
    image: HTMLCanvasElement,
    options?: Record<string, unknown>,
    output?: Record<string, boolean>,
  ) => Promise<TesseractRecognizeResult>;
  terminate?: () => Promise<void>;
}

const workerCache = new Map<string, Promise<ReusableTesseractWorker>>();

/**
 * Loads a 100% local, offline-capable, open-source (Apache-2.0) Tesseract.js worker
 * backed by bundled `/ocr/worker.min.js`, `/ocr/tesseract-core-lstm.wasm.js`, and
 * `/ocr/{eng,tel,tam,hin}.traineddata.gz`. Never requires internet, API keys, or billing credits.
 */
async function getOfflineOcrWorker(lang: OcrLanguageId = getSelectedOcrLang()): Promise<ReusableTesseractWorker> {
  const existing = workerCache.get(lang);
  if (existing) return existing;

  // Keep memory bounded if switching between many different language packs
  if (workerCache.size >= 2) {
    const oldestKey = workerCache.keys().next().value;
    if (oldestKey) {
      const oldPromise = workerCache.get(oldestKey);
      workerCache.delete(oldestKey);
      oldPromise?.then((w) => w.terminate?.().catch(() => {})).catch(() => {});
    }
  }

  const promise = (async () => {
    const tesseract = await import('tesseract.js');
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const worker = await tesseract.createWorker(lang, 1, {
      workerPath: `${origin}/ocr/worker.min.js`,
      corePath: `${origin}/ocr/tesseract-core-lstm.wasm.js`,
      langPath: `${origin}/ocr`,
      workerBlobURL: false,
      gzip: true,
    });
    return worker as unknown as ReusableTesseractWorker;
  })().catch((err) => {
    workerCache.delete(lang);
    throw err;
  });

  workerCache.set(lang, promise);
  return promise;
}

/**
 * Splits a single OCR line into column-separated segments whenever a wide horizontal gap
 * exists between words, so tables on scanned documents remain genuine multi-column tables!
 */
function splitOcrLineIntoCellSegments(
  ln: TesseractLineLike,
): Array<{ text: string; bbox: { x0: number; y0: number; x1: number; y1: number } }> {
  const words = (ln.words || []).filter((w) => w.text && w.text.trim() && w.bbox);
  if (words.length <= 1) {
    const clean = (ln.text || '').replace(/\s+/g, ' ').trim();
    if (!clean || !ln.bbox) return [];
    return [{ text: clean, bbox: ln.bbox }];
  }

  const lineH = ln.bbox ? Math.max(8, ln.bbox.y1 - ln.bbox.y0) : 16;
  const totalChars = words.reduce((acc, w) => acc + (w.text?.trim().length || 1), 0);
  const totalWordW = words.reduce((acc, w) => acc + Math.max(2, w.bbox!.x1 - w.bbox!.x0), 0);
  const avgCharW = Math.max(4, totalWordW / Math.max(1, totalChars));
  const columnGapThreshold = Math.max(avgCharW * 2.7, lineH * 1.35);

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
    if (prev && b.x0 - prev.x1 <= columnGapThreshold) {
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
 * 100% free, offline-capable open-source (Apache-2.0) OCR via bundled local Tesseract.js.
 * Supports English, Telugu, Tamil, Hindi, and multi-script combinations.
 */
export async function ocrCanvasToRegions(
  canvas: HTMLCanvasElement,
  pageNumber: number,
  pageHeightPt = 841.89,
  lang: OcrLanguageId = getSelectedOcrLang(),
): Promise<{ text: string; regions: DetectedTextRegion[] }> {
  try {
    const worker = await getOfflineOcrWorker(lang);
    const result = await worker.recognize(canvas, {}, { text: true, blocks: true });
    const rawText = normalizeIndicText((result?.data?.text || '').trim());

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

    const cw = Math.max(1, canvas.width);
    const ch = Math.max(1, canvas.height);
    const rawRegions: DetectedTextRegion[] = [];
    let segIdx = 0;

    for (const ln of collectedLines) {
      const segs = splitOcrLineIntoCellSegments(ln);
      for (const seg of segs) {
        const text = normalizeIndicText(seg.text.replace(/\s+/g, ' ').trim());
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
          cssFont: hasIndicChars(text)
            ? `${INDIC_FONT_FALLBACK}, Helvetica, Arial, sans-serif`
            : undefined,
          bold: estPt >= 14,
          italic: false,
        });
      }
    }

    const sampled = rawRegions.length > 0 ? sampleRegionColorsFromCanvas(canvas, rawRegions) : [];
    return {
      text: rawText || sampled.map((r) => r.text).join('\n'),
      regions: sampled,
    };
  } catch {
    return { text: '', regions: [] };
  }
}

/**
 * Recognizes text directly from a scanned image Data URL (used in Scanner preview).
 */
export async function ocrImageDataUrl(
  dataUrl: string,
  lang: OcrLanguageId = getSelectedOcrLang(),
): Promise<string> {
  if (!dataUrl || typeof document === 'undefined') return '';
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
    .split(/(?<=[.!?।॥])\s+|\n{2,}/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s.length >= 16 && !/^---\s*Page\s+\d+\s*---$/i.test(s));
}

/**
 * Pure open-source extractive summarizer (supports English, Telugu, Tamil & Hindi text offline).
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
 * Extracts complete searchable text + executive summary 100% locally, offline, and for free.
 * Uses native PDF.js text extraction first (instant) and bundled offline Tesseract.js OCR
 * automatically on any scanned/image-only pages in the selected language pack(s).
 */
export async function runFreeLocalOcr(
  pdfBytes: Uint8Array,
  onProgress?: (msg: string) => void,
  maxPages = 40,
  lang: OcrLanguageId = getSelectedOcrLang(),
): Promise<{ fullText: string; summary: string; scannedPagesOcrd: number }> {
  const pdfDoc = await loadPdfJsDocument(pdfBytes);
  const totalPages = pdfDoc.numPages;
  const count = Math.min(totalPages, maxPages);
  const pageChunks: string[] = [];
  let scannedPagesOcrd = 0;

  try {
    for (let p = 1; p <= count; p++) {
      onProgress?.(`Extracting page ${p} of ${count}...`);
      const page = await pdfDoc.getPage(p);
      const { lines } = await extractPageTextRegions(page, p);
      let pageText = lines.join('\n').trim();

      // If page appears to be a scanned image (very little native text), run free offline Tesseract OCR
      if (pageText.replace(/\s+/g, '').length < 18) {
        onProgress?.(`Running offline OCR (${lang}) on scanned page ${p} of ${count}...`);
        const vp1 = page.getViewport({ scale: 1.0 });
        const vp = page.getViewport({ scale: 1.75 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
          const ocrRes = await ocrCanvasToRegions(canvas, p, vp1.height, lang);
          if (ocrRes.text.trim()) {
            pageText = ocrRes.text.trim();
            scannedPagesOcrd++;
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
  return { fullText, summary, scannedPagesOcrd };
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
