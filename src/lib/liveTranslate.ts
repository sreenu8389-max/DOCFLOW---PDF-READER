import type { DetectedTextRegion } from '../types/docflow';
import {
  buildWorldCssFontStack,
  classifyPdfFontFamily,
  hasNonLatinScript,
  isRtlScriptText,
} from './ocrLanguages';
import { normalizeIndicText, stripCorruptPuaChars } from './indicTextNormalize';
import { orderRegionsInReadingOrder } from './readingOrder';

export interface TranslateLanguageOption {
  code: string;
  label: string;
  nativeName: string;
  group: 'indian' | 'world';
  rtl?: boolean;
}

export const TRANSLATE_LANGUAGES: TranslateLanguageOption[] = [
  // Popular & Indian Languages
  { code: 'en', label: 'English', nativeName: 'English', group: 'world' },
  { code: 'te', label: 'Telugu', nativeName: 'తెలుగు', group: 'indian' },
  { code: 'hi', label: 'Hindi', nativeName: 'हिन्दी', group: 'indian' },
  { code: 'ta', label: 'Tamil', nativeName: 'தமிழ்', group: 'indian' },
  { code: 'kn', label: 'Kannada', nativeName: 'ಕನ್ನಡ', group: 'indian' },
  { code: 'ml', label: 'Malayalam', nativeName: 'മലയാളം', group: 'indian' },
  { code: 'mr', label: 'Marathi', nativeName: 'मराठी', group: 'indian' },
  { code: 'bn', label: 'Bengali', nativeName: 'বাংলা', group: 'indian' },
  { code: 'gu', label: 'Gujarati', nativeName: 'ગુજરાતી', group: 'indian' },
  { code: 'pa', label: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', group: 'indian' },
  { code: 'or', label: 'Odia', nativeName: 'ଓଡ଼ିଆ', group: 'indian' },
  { code: 'ur', label: 'Urdu', nativeName: 'اردو', group: 'indian', rtl: true },
  { code: 'as', label: 'Assamese', nativeName: 'অসমীয়া', group: 'indian' },
  { code: 'sa', label: 'Sanskrit', nativeName: 'संस्कृतम्', group: 'indian' },
  // Global Languages
  { code: 'es', label: 'Spanish', nativeName: 'Español', group: 'world' },
  { code: 'fr', label: 'French', nativeName: 'Français', group: 'world' },
  { code: 'de', label: 'German', nativeName: 'Deutsch', group: 'world' },
  { code: 'ar', label: 'Arabic', nativeName: 'العربية', group: 'world', rtl: true },
  { code: 'zh-CN', label: 'Chinese (Simplified)', nativeName: '简体中文', group: 'world' },
  { code: 'ja', label: 'Japanese', nativeName: '日本語', group: 'world' },
  { code: 'ko', label: 'Korean', nativeName: '한국어', group: 'world' },
  { code: 'ru', label: 'Russian', nativeName: 'Русский', group: 'world' },
  { code: 'pt', label: 'Portuguese', nativeName: 'Português', group: 'world' },
  { code: 'it', label: 'Italian', nativeName: 'Italiano', group: 'world' },
  { code: 'tr', label: 'Turkish', nativeName: 'Türkçe', group: 'world' },
  { code: 'vi', label: 'Vietnamese', nativeName: 'Tiếng Việt', group: 'world' },
  { code: 'th', label: 'Thai', nativeName: 'ไทย', group: 'world' },
  { code: 'id', label: 'Indonesian', nativeName: 'Bahasa Indonesia', group: 'world' },
  { code: 'nl', label: 'Dutch', nativeName: 'Nederlands', group: 'world' },
  { code: 'pl', label: 'Polish', nativeName: 'Polski', group: 'world' },
  { code: 'fa', label: 'Persian', nativeName: 'فارسی', group: 'world', rtl: true },
  { code: 'he', label: 'Hebrew', nativeName: 'עברית', group: 'world', rtl: true },
];

export function getTranslateLanguageOption(code: string): TranslateLanguageOption {
  return (
    TRANSLATE_LANGUAGES.find((l) => l.code === code) ||
    TRANSLATE_LANGUAGES[0]
  );
}

/**
 * Exact normalized (0..1) rectangle for a single printed line inside a sentence/paragraph block.
 */
export interface LineSlot {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TranslatedOverlayBlock {
  id: string;
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Exact printed line slots (length 1 for a 1-line sentence, length 4 for a 4-line paragraph). */
  lineCount: number;
  lineSlots: LineSlot[];
  originalText: string;
  translatedText: string;
  targetLang: string;
  fontSizePt: number;
  fontFamily: 'Helvetica' | 'Times' | 'Courier';
  cssFont?: string;
  bold: boolean;
  italic: boolean;
  align: 'left' | 'center' | 'right';
  colorHex: string;
  bgHex: string;
  bgGradientCss?: string;
  scope: 'word' | 'sentence' | 'page' | 'document';
  showOriginal?: boolean;
}

export interface ContextGroupedBlock {
  id: string;
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  lineCount: number;
  lineSlots: LineSlot[];
  text: string;
  fontSizePt: number;
  fontFamily: 'Helvetica' | 'Times' | 'Courier';
  bold: boolean;
  italic: boolean;
  colorHex: string;
  bgHex: string;
  align: 'left' | 'center' | 'right';
}

const translationMemoryCache = new Map<string, string>();
let serverTranslateAvailable: boolean | null = null;

function isOfflineOrFile(): boolean {
  if (typeof window === 'undefined') return true;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  if (window.location.protocol === 'file:') return true;
  return false;
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function parseHexRgb(hex?: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec((hex || '').trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminanceOf(rgb: [number, number, number]): number {
  return 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
}

function colorDist(a: [number, number, number], b: [number, number, number]): number {
  return Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
}

/**
 * Returns ONE clean, uniform ("unique") editorial font stack for the entire translated page
 * so all lines and paragraphs share a cohesive, crystal-clear typographic look instead of
 * mixing random fonts across blocks.
 */
export function getUnifiedTranslatedFontStack(
  targetLangCode: string,
  sampleText: string,
  preferredFamily: 'Helvetica' | 'Times' | 'Courier' = 'Helvetica',
): string {
  if (hasNonLatinScript(sampleText)) {
    return buildWorldCssFontStack(preferredFamily === 'Times' ? 'Times' : 'Helvetica', sampleText);
  }
  const code = (targetLangCode || 'en').toLowerCase();
  if (code === 'en' || code === 'es' || code === 'fr' || code === 'de' || code === 'pt' || code === 'it' || code === 'nl' || code === 'pl' || code === 'tr' || code === 'vi' || code === 'id') {
    return preferredFamily === 'Times'
      ? '"Noto Serif", Georgia, "Times New Roman", serif'
      : '"Inter", "Segoe UI", "Helvetica Neue", Arial, system-ui, sans-serif';
  }
  return '"Inter", "Noto Sans", system-ui, -apple-system, sans-serif';
}

/**
 * Samples rich background color (including subtle vertical gradients for magazine headers/covers)
 * and high-contrast ink color directly from the rendered PDF canvas around a bounding box.
 */
export function sampleRichOverlayBackground(
  canvas: HTMLCanvasElement,
  box: { x: number; y: number; width: number; height: number },
  preferredColorHex?: string,
  preferredBgHex?: string,
): { bgHex: string; bgGradientCss?: string; colorHex: string } {
  const fallbackBg = /^#[0-9a-fA-F]{6}$/.test(preferredBgHex || '') ? preferredBgHex! : '#FFFFFF';
  const fallbackFg = /^#[0-9a-fA-F]{6}$/.test(preferredColorHex || '')
    ? preferredColorHex!
    : '#111827';

  if (!canvas || canvas.width < 4 || canvas.height < 4) {
    return { bgHex: fallbackBg, colorHex: fallbackFg };
  }
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { bgHex: fallbackBg, colorHex: fallbackFg };

  let imgData: ImageData;
  try {
    imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  } catch {
    return { bgHex: fallbackBg, colorHex: fallbackFg };
  }

  const { data, width: cw, height: ch } = imgData;
  const getPx = (px: number, py: number): [number, number, number] => {
    const cx = Math.max(0, Math.min(cw - 1, Math.round(px)));
    const cy = Math.max(0, Math.min(ch - 1, Math.round(py)));
    const off = (cy * cw + cx) * 4;
    return [data[off], data[off + 1], data[off + 2]];
  };

  const x0 = Math.floor(box.x * cw);
  const y0 = Math.floor(box.y * ch);
  const x1 = Math.ceil((box.x + box.width) * cw);
  const y1 = Math.ceil((box.y + box.height) * ch);
  const rw = Math.max(2, x1 - x0);
  const rh = Math.max(2, y1 - y0);

  const topSamples: Array<[number, number, number]> = [];
  const botSamples: Array<[number, number, number]> = [];
  const sideSamples: Array<[number, number, number]> = [];

  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const sx = x0 + (rw * i) / steps;
    topSamples.push(getPx(sx, y0));
    topSamples.push(getPx(sx, Math.max(0, y0 - 1)));
    botSamples.push(getPx(sx, y1));
    botSamples.push(getPx(sx, Math.min(ch - 1, y1 + 1)));
  }
  for (let i = 1; i < 6; i++) {
    const sy = y0 + (rh * i) / 6;
    sideSamples.push(getPx(Math.max(0, x0 - 1), sy));
    sideSamples.push(getPx(Math.min(cw - 1, x1 + 1), sy));
  }

  const pickDominantBg = (samples: Array<[number, number, number]>): [number, number, number] => {
    if (!samples.length) return [255, 255, 255];
    const sorted = [...samples].sort((a, b) => luminanceOf(a) - luminanceOf(b));
    return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.74))];
  };

  const topBg = pickDominantBg(topSamples);
  const botBg = pickDominantBg(botSamples);
  const allBg = pickDominantBg([...topSamples, ...botSamples, ...sideSamples]);

  let bgRgb = allBg;
  let bgHex = rgbToHex(bgRgb[0], bgRgb[1], bgRgb[2]);
  let bgGradientCss: string | undefined;

  const topBotDiff = colorDist(topBg, botBg);
  if (topBotDiff >= 18 && topBotDiff <= 145) {
    const topHex = rgbToHex(topBg[0], topBg[1], topBg[2]);
    const botHex = rgbToHex(botBg[0], botBg[1], botBg[2]);
    bgGradientCss = `linear-gradient(180deg, ${topHex} 0%, ${botHex} 100%)`;
  }

  // Sample interior foreground ink color (highest contrast pixels against background)
  const fgCandidates: Array<{ rgb: [number, number, number]; dist: number }> = [];
  const interiorPixels: Array<[number, number, number]> = [];
  const stepX = Math.max(1, Math.floor(rw / 24));
  const stepY = Math.max(1, Math.floor(rh / 14));
  for (let py = y0 + 1; py < y1 - 1; py += stepY) {
    for (let px = x0 + 1; px < x1 - 1; px += stepX) {
      const p = getPx(px, py);
      interiorPixels.push(p);
      const d = colorDist(p, bgRgb);
      if (d > 40) {
        fgCandidates.push({ rgb: p, dist: d });
      }
    }
  }

  let colorHex = fallbackFg;
  if (fgCandidates.length >= 4) {
    fgCandidates.sort((a, b) => b.dist - a.dist);
    const slice = fgCandidates.slice(0, Math.max(3, Math.floor(fgCandidates.length * 0.25)));
    slice.sort((a, b) => luminanceOf(a.rgb) - luminanceOf(b.rgb));
    const mid = slice[Math.floor(slice.length / 2)].rgb;
    colorHex = rgbToHex(mid[0], mid[1], mid[2]);
  } else {
    colorHex = luminanceOf(bgRgb) < 128 ? '#FFFFFF' : '#111827';
  }

  // Guaranteed readability contrast guard
  const fgRgb = parseHexRgb(colorHex) || [17, 24, 39];
  const bgLum = luminanceOf(bgRgb);
  const fgLum = luminanceOf(fgRgb);
  if (Math.abs(bgLum - fgLum) < 78) {
    if (interiorPixels.length >= 6 && fgLum < 95 && bgLum < 95) {
      const sortedInt = [...interiorPixels].sort((a, b) => luminanceOf(a) - luminanceOf(b));
      const bright = sortedInt[Math.min(sortedInt.length - 1, Math.floor(sortedInt.length * 0.85))];
      if (luminanceOf(bright) - fgLum >= 78) {
        bgRgb = bright;
        bgHex = rgbToHex(bgRgb[0], bgRgb[1], bgRgb[2]);
        bgGradientCss = undefined;
      } else {
        colorHex = '#FFFFFF';
      }
    } else {
      colorHex = bgLum < 128 ? '#FFFFFF' : '#111827';
    }
  }

  return { bgHex, bgGradientCss, colorHex };
}

/**
 * Evenly subdivides a bounding box into `lineCount` clean non-overlapping line slots.
 */
export function buildEvenLineSlots(
  box: { x: number; y: number; width: number; height: number },
  lineCount: number,
): LineSlot[] {
  const n = Math.max(1, Math.min(20, Math.round(lineCount) || 1));
  if (n === 1) {
    return [{ x: box.x, y: box.y, width: box.width, height: box.height }];
  }
  const slotH = box.height / n;
  const slots: LineSlot[] = [];
  for (let i = 0; i < n; i++) {
    slots.push({
      x: box.x,
      y: box.y + i * slotH,
      width: box.width,
      height: slotH,
    });
  }
  return slots;
}

/**
 * Inspects rendered canvas pixels inside `box` using horizontal ink projection to snap
 * each of the `expectedLineCount` lines on scanned/image PDFs (`kupdf`) tightly onto the
 * exact printed ink rows, falling back smoothly to even subdivision if background is noisy.
 */
export function detectLineSlotsFromCanvas(
  canvas: HTMLCanvasElement,
  box: { x: number; y: number; width: number; height: number },
  expectedLineCount: number,
  bgHex: string,
): LineSlot[] {
  const n = Math.max(1, Math.min(20, Math.round(expectedLineCount) || 1));
  if (n === 1 || !canvas || canvas.width < 10 || canvas.height < 10) {
    return buildEvenLineSlots(box, n);
  }
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return buildEvenLineSlots(box, n);

  const cw = canvas.width;
  const ch = canvas.height;
  const x0 = Math.max(0, Math.floor(box.x * cw));
  const y0 = Math.max(0, Math.floor(box.y * ch));
  const x1 = Math.min(cw, Math.ceil((box.x + box.width) * cw));
  const y1 = Math.min(ch, Math.ceil((box.y + box.height) * ch));
  const rw = x1 - x0;
  const rh = y1 - y0;
  if (rw < 12 || rh < n * 6) return buildEvenLineSlots(box, n);

  let data: Uint8ClampedArray;
  try {
    data = ctx.getImageData(x0, y0, rw, rh).data;
  } catch {
    return buildEvenLineSlots(box, n);
  }

  const bgRgb = parseHexRgb(bgHex) || [255, 255, 255];
  const rowInk = new Float32Array(rh);
  const stepX = Math.max(1, Math.floor(rw / 80));
  for (let py = 0; py < rh; py++) {
    let count = 0;
    let total = 0;
    for (let px = 0; px < rw; px += stepX) {
      const off = (py * rw + px) * 4;
      const d = colorDist([data[off], data[off + 1], data[off + 2]], bgRgb);
      if (d > 48) count++;
      total++;
    }
    rowInk[py] = total > 0 ? count / total : 0;
  }

  // Find ink bands (rows with >= 2.5% ink pixels)
  const bands: Array<{ start: number; end: number }> = [];
  let inBand = false;
  let bandStart = 0;
  for (let py = 0; py < rh; py++) {
    const active = rowInk[py] >= 0.025;
    if (active && !inBand) {
      inBand = true;
      bandStart = py;
    } else if (!active && inBand) {
      if (py - bandStart >= 3) {
        bands.push({ start: bandStart, end: py });
      }
      inBand = false;
    }
  }
  if (inBand && rh - bandStart >= 3) {
    bands.push({ start: bandStart, end: rh });
  }

  // Merge tiny diacritic/matra gaps (<= 2px) that belong to the same Indic text line
  const merged: Array<{ start: number; end: number }> = [];
  for (const b of bands) {
    const prev = merged[merged.length - 1];
    if (prev && b.start - prev.end <= Math.max(2, Math.floor(rh / (n * 5)))) {
      prev.end = b.end;
    } else {
      merged.push({ ...b });
    }
  }

  // Only adopt detected ink bands if they match the expected printed lineCount cleanly
  if (merged.length === n) {
    return merged.map((b, i) => {
      const prevEnd = i > 0 ? merged[i - 1].end : 0;
      const nextStart = i + 1 < merged.length ? merged[i + 1].start : rh;
      const topPad = Math.min(2, Math.floor((b.start - prevEnd) * 0.4));
      const botPad = Math.min(2, Math.floor((nextStart - b.end) * 0.4));
      const sy = Math.max(0, b.start - topPad);
      const ey = Math.min(rh, b.end + botPad);
      return {
        x: box.x,
        y: (y0 + sy) / ch,
        width: box.width,
        height: Math.max(0.008, (ey - sy) / ch),
      };
    });
  }

  return buildEvenLineSlots(box, n);
}

/**
 * Strips both standard whitespace and legacy print-press PUA spaces (e.g. U+F020 in Anu Script / PageMaker).
 */
function stripLegacyWhitespace(text: string): string {
  return (text || '').replace(/[\s\u00A0\u200B-\u200D\uFEFF\uF020]+/g, ' ').trim();
}

/**
 * Resolves any residual pairwise bounding-box overlaps among grouped anchors BEFORE sending
 * them to Gemini Vision so guide boxes [B1..BN] are 100% mutually disjoint.
 */
function resolveAnchorBoxOverlaps(anchors: ContextGroupedBlock[]): ContextGroupedBlock[] {
  if (anchors.length <= 1) return anchors;
  const out = anchors.map((a) => ({
    ...a,
    lineSlots: a.lineSlots.map((s) => ({ ...s })),
  }));
  const V_GAP = 0.0012;
  const H_GAP = 0.0025;

  for (let i = 0; i < out.length; i++) {
    for (let j = i + 1; j < out.length; j++) {
      const a = out[i];
      const b = out[j];
      const xOverlap = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      const yOverlap = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      if (xOverlap <= 0 || yOverlap <= 0) continue;

      const minW = Math.max(0.001, Math.min(a.width, b.width));
      const minH = Math.max(0.001, Math.min(a.height, b.height));
      if (xOverlap / minW >= yOverlap / minH) {
        const upper = a.y <= b.y ? a : b;
        const lower = upper === a ? b : a;
        const midY = Math.max(
          upper.y + 0.007,
          Math.min(lower.y + lower.height - 0.007, (upper.y + upper.height + lower.y) * 0.5),
        );
        upper.height = Math.max(0.007, midY - V_GAP * 0.5 - upper.y);
        const newLowerY = Math.min(lower.y + lower.height - 0.007, midY + V_GAP * 0.5);
        lower.height = Math.max(0.007, lower.y + lower.height - newLowerY);
        lower.y = newLowerY;
      } else {
        const left = a.x <= b.x ? a : b;
        const right = left === a ? b : a;
        const midX = Math.max(
          left.x + 0.012,
          Math.min(right.x + right.width - 0.012, (left.x + left.width + right.x) * 0.5),
        );
        left.width = Math.max(0.012, midX - H_GAP * 0.5 - left.x);
        const newRightX = Math.min(right.x + right.width - 0.012, midX + H_GAP * 0.5);
        right.width = Math.max(0.012, right.x + right.width - newRightX);
        right.x = newRightX;
      }
    }
  }

  for (const b of out) {
    for (const s of b.lineSlots) {
      s.x = Math.max(b.x, Math.min(b.x + b.width - 0.008, s.x));
      s.width = Math.max(0.008, Math.min(b.x + b.width - s.x, s.width));
      s.y = Math.max(b.y, Math.min(b.y + b.height - 0.005, s.y));
      s.height = Math.max(0.005, Math.min(b.y + b.height - s.y, s.height));
    }
    for (let k = 0; k < b.lineSlots.length - 1; k++) {
      const cur = b.lineSlots[k];
      const nxt = b.lineSlots[k + 1];
      if (cur.y + cur.height > nxt.y) {
        const mid = (cur.y + cur.height + nxt.y) * 0.5;
        cur.height = Math.max(0.005, mid - cur.y);
        const shift = mid - nxt.y;
        nxt.y = mid;
        nxt.height = Math.max(0.005, nxt.height - shift);
      }
    }
  }

  return out;
}

/**
 * Groups individual lines in the SAME column with matching style & background into
 * logical sentence/paragraph blocks while PRESERVING EVERY SINGLE ORIGINAL LINE SLOT (`lineSlots`).
 * - A standalone 1-line sentence/heading/caption/TOC row stays `lineCount = 1` with its exact 1 line slot.
 * - A 4-line paragraph becomes `lineCount = 4` with its exact 4 line slots (`lineSlots[0..3]`).
 * - Supports `keepRawPua: true` so legacy print-press PDFs retain 100% of their exact native
 *   PDF line geometry for anchor-locked Vision reading!
 */
export function groupRegionsIntoContextBlocks(
  regions: DetectedTextRegion[],
  options?: { keepRawPua?: boolean },
): ContextGroupedBlock[] {
  if (regions.length === 0) return [];
  const keepRawPua = Boolean(options?.keepRawPua);

  const hexClose = (a: string, b: string) => {
    const ra = parseHexRgb(a);
    const rb = parseHexRgb(b);
    if (!ra || !rb) return true;
    return colorDist(ra, rb) <= 42;
  };

  // Step 1: Clean & normalize coordinates, dropping empty/PUA-whitespace-only regions
  const cleanedRegions: DetectedTextRegion[] = [];
  for (const r of regions) {
    const clean = keepRawPua
      ? stripLegacyWhitespace(r.text || '')
      : stripCorruptPuaChars(normalizeIndicText(r.text || '')).trim();
    if (!clean) continue;
    const rx = Math.max(0.002, Math.min(0.985, r.x));
    const ry = Math.max(0.002, Math.min(0.988, r.y));
    const rw = Math.max(0.008, Math.min(0.996 - rx, r.width));
    const rh = Math.max(0.008, Math.min(0.996 - ry, r.height));
    cleanedRegions.push({ ...r, x: rx, y: ry, width: rw, height: rh, text: clean });
  }
  if (cleanedRegions.length === 0) return [];

  // Step 2: Detect vertical decorative bullet-gutter columns (same single non-alphanumeric symbol
  // repeated >= 3 times at the same X coordinate, e.g. Wingdings/Symbol bullets in TOC or lists).
  // Leave decorative bullets untouched on the PDF and record their Y positions so each bulleted
  // line to their right stays an independent 1-line item!
  const bulletRegionIds = new Set<string>();
  const bulletMarkers: Array<{ pageNumber: number; x: number; x1: number; cy: number; height: number }> = [];
  const isCandidateBulletChar = (txt: string, w: number): boolean =>
    txt.length === 1 && w <= 0.026 && !/[0-9A-Za-z\u0900-\u0D7F\u4E00-\u9FFF]/.test(txt);

  for (let i = 0; i < cleanedRegions.length; i++) {
    const a = cleanedRegions[i];
    if (!isCandidateBulletChar(a.text, a.width)) continue;
    let sameColCount = 0;
    for (let j = 0; j < cleanedRegions.length; j++) {
      const b = cleanedRegions[j];
      if (b.pageNumber !== a.pageNumber) continue;
      if (b.text === a.text && b.width <= 0.026 && Math.abs(b.x - a.x) <= 0.012) {
        sameColCount++;
      }
    }
    if (sameColCount >= 3) {
      bulletRegionIds.add(a.id);
      bulletMarkers.push({
        pageNumber: a.pageNumber,
        x: a.x,
        x1: a.x + a.width,
        cy: a.y + a.height * 0.5,
        height: a.height,
      });
    }
  }

  const nonBulletRegions = cleanedRegions.filter((r) => !bulletRegionIds.has(r.id));
  if (nonBulletRegions.length === 0) return [];

  // Step 3: Merge immediately-touching same-line fragments (e.g., drop-cap initial letter or
  // inline styled word fragment with zero horizontal gap on the exact same baseline!)
  const byRow = [...nonBulletRegions].sort((a, b) => {
    if (a.pageNumber !== b.pageNumber) return a.pageNumber - b.pageNumber;
    const dy = a.y + a.height * 0.5 - (b.y + b.height * 0.5);
    if (Math.abs(dy) > Math.max(a.height, b.height) * 0.45) return dy;
    return a.x - b.x;
  });

  const mergedLineRegions: DetectedTextRegion[] = [];
  for (const reg of byRow) {
    const prev = mergedLineRegions[mergedLineRegions.length - 1];
    if (prev && prev.pageNumber === reg.pageNumber) {
      const cyPrev = prev.y + prev.height * 0.5;
      const cyCurr = reg.y + reg.height * 0.5;
      const sameLineY = Math.abs(cyPrev - cyCurr) <= Math.max(prev.height, reg.height) * 0.45;
      const horizGap = reg.x - (prev.x + prev.width);
      const touching = horizGap >= -0.008 && horizGap <= 0.009;
      const sameBg = hexClose(prev.bgHex || '#FFFFFF', reg.bgHex || '#FFFFFF');
      if (sameLineY && touching && sameBg) {
        const minX = Math.min(prev.x, reg.x);
        const maxX = Math.max(prev.x + prev.width, reg.x + reg.width);
        const minY = Math.min(prev.y, reg.y);
        const maxY = Math.max(prev.y + prev.height, reg.y + reg.height);
        const prevLonger = prev.width >= reg.width;
        prev.x = minX;
        prev.y = minY;
        prev.width = maxX - minX;
        prev.height = maxY - minY;
        prev.text = `${prev.text}${horizGap > 0.002 ? ' ' : ''}${reg.text}`.trim();
        prev.fontSizePt = prevLonger ? prev.fontSizePt : reg.fontSizePt;
        continue;
      }
    }
    mergedLineRegions.push({ ...reg });
  }

  // Compute page-relative median font size so legacy print-press 15pt-16pt body paragraphs
  // are recognized as normal body text instead of mistakenly treated as headings!
  const allFontSizes = mergedLineRegions
    .map((r) => r.fontSizePt || 11)
    .filter((fs) => fs >= 6 && fs <= 30)
    .sort((a, b) => a - b);
  const medianPageFs =
    allFontSizes.length > 0 ? allFontSizes[Math.floor(allFontSizes.length * 0.5)] : 12;
  const headingThresholdPt = Math.max(14.5, medianPageFs * 1.12);

  // Helper: detect if a line starts a bulleted item (bullet marker immediately to its left on same Y)
  const hasBulletToLeft = (r: DetectedTextRegion): boolean => {
    const cy = r.y + r.height * 0.5;
    return bulletMarkers.some(
      (b) =>
        b.pageNumber === r.pageNumber &&
        Math.abs(b.cy - cy) <= Math.max(r.height, b.height) * 0.65 &&
        b.x1 <= r.x + 0.01 &&
        r.x - b.x <= 0.065,
    );
  };

  // Helper: detect if a region shares its horizontal row with another distinct column/cell sibling
  // (e.g., TOC title + page number, or price table label + value)
  const hasHorizontalSibling = (r: DetectedTextRegion): boolean => {
    const cy = r.y + r.height * 0.5;
    return mergedLineRegions.some((other) => {
      if (other.id === r.id || other.pageNumber !== r.pageNumber) return false;
      const ocy = other.y + other.height * 0.5;
      if (Math.abs(ocy - cy) > Math.max(r.height, other.height) * 0.55) return false;
      const gap = Math.max(other.x - (r.x + r.width), r.x - (other.x + other.width));
      return gap > 0.008;
    });
  };

  // Helper: verify expanding a group's rectangle to include `candLine` will NOT overlap any unrelated region
  const wouldOverlapForeignRegion = (
    memberIds: Set<string>,
    pageNumber: number,
    nx0: number,
    ny0: number,
    nx1: number,
    ny1: number,
  ): boolean => {
    for (const other of mergedLineRegions) {
      if (other.pageNumber !== pageNumber || memberIds.has(other.id)) continue;
      const ox0 = other.x;
      const oy0 = other.y;
      const ox1 = other.x + other.width;
      const oy1 = other.y + other.height;
      const ix = Math.min(nx1, ox1) - Math.max(nx0, ox0);
      const iy = Math.min(ny1, oy1) - Math.max(ny0, oy0);
      if (ix > 0.003 && iy > 0.003) return true;
    }
    return false;
  };

  const ordered = orderRegionsInReadingOrder(mergedLineRegions);

  const groups: Array<{
    id: string;
    pageNumber: number;
    x: number;
    y: number;
    x1: number;
    y1: number;
    lines: DetectedTextRegion[];
    memberIds: Set<string>;
    fontSizePt: number;
    fontFamily: 'Helvetica' | 'Times' | 'Courier';
    bold: boolean;
    italic: boolean;
    colorHex: string;
    bgHex: string;
  }> = [];

  for (const normR of ordered) {
    const isBulletLine = hasBulletToLeft(normR);
    const currHasSibling = hasHorizontalSibling(normR);

    let matchedGroup: (typeof groups)[number] | null = null;
    let bestVertGap = Infinity;

    // Never merge a bulleted list item into the previous list item!
    if (!isBulletLine) {
      for (let gi = groups.length - 1; gi >= 0; gi--) {
        const cand = groups[gi];
        if (cand.pageNumber !== normR.pageNumber) continue;
        // Never merge into a group that started with a bullet marker (keep every bullet item crisp & 1-line)
        if (hasBulletToLeft(cand.lines[0])) continue;

        const lastLine = cand.lines[cand.lines.length - 1];
        const vertGap = normR.y - (lastLine.y + lastLine.height);
        const maxLineGap = Math.max(0.01, lastLine.height * 0.65);
        if (vertGap < -lastLine.height * 0.25 || vertGap > maxLineGap) continue;

        const candWidth = cand.x1 - cand.x;
        const horizOverlap =
          Math.min(cand.x1, normR.x + normR.width) - Math.max(cand.x, normR.x) >
          Math.min(candWidth, normR.width) * 0.55;
        if (!horizOverlap) continue;

        // If either row is part of a side-by-side table/TOC pair, never merge lines with mismatched widths
        // or narrow 2-column table cells (prevents full-width header/row swallowing narrow column cells!)
        const lastHasSibling = hasHorizontalSibling(lastLine);
        if (currHasSibling || lastHasSibling) {
          const widthRatio = Math.min(lastLine.width, normR.width) / Math.max(0.001, Math.max(lastLine.width, normR.width));
          if (widthRatio < 0.82 || Math.max(lastLine.width, normR.width) < 0.24) {
            continue;
          }
        }

        const sameColLeft = Math.abs(normR.x - cand.x) <= 0.032;
        const slightIndentFirstLine =
          cand.lines.length === 1 &&
          cand.lines[0].x > normR.x &&
          cand.lines[0].x - normR.x <= 0.055 &&
          Math.abs(cand.x1 - (normR.x + normR.width)) <= 0.045;
        const sameSize = Math.abs((normR.fontSizePt || 11) - cand.fontSizePt) <= 1.3;
        const sameWeight = Boolean(normR.bold) === cand.bold;
        const sameBg = hexClose(normR.bgHex || '#FFFFFF', cand.bgHex);
        const sameFg = hexClose(normR.colorHex || '#111827', cand.colorHex);
        const notHeadingBreak =
          (normR.fontSizePt || 11) <= headingThresholdPt && cand.fontSizePt <= headingThresholdPt;
        // Centered header/credit lines (e.g. Editor, Editorial Committee, Composing) have different left edges & widths -> stay separate 1-line blocks!
        const isCenteredCreditLine =
          Math.abs((normR.x + normR.width * 0.5) - 0.5) < 0.045 &&
          Math.abs((cand.x + candWidth * 0.5) - 0.5) < 0.045 &&
          Math.abs(normR.x - cand.x) > 0.015;
        const isNewParaIndent =
          cand.lines.length >= 2 && normR.x - cand.x >= 0.018 && normR.x - cand.x <= 0.08;
        const prevLineEndedShort =
          cand.lines.length >= 1 &&
          lastLine.width < candWidth * 0.78 &&
          (keepRawPua || /[.!?।॥]$/.test(lastLine.text.trim()));
        const notTooTall = cand.lines.length < 8;

        if (
          (sameColLeft || slightIndentFirstLine) &&
          !isCenteredCreditLine &&
          !isNewParaIndent &&
          !prevLineEndedShort &&
          sameSize &&
          sameWeight &&
          sameBg &&
          sameFg &&
          notHeadingBreak &&
          notTooTall &&
          vertGap < bestVertGap
        ) {
          // Final geometric safety guarantee: merged box MUST NOT intersect any unrelated region!
          const nextX0 = Math.min(cand.x, normR.x);
          const nextY0 = Math.min(cand.y, normR.y);
          const nextX1 = Math.max(cand.x1, normR.x + normR.width);
          const nextY1 = Math.max(cand.y1, normR.y + normR.height);
          const nextIds = new Set(cand.memberIds);
          nextIds.add(normR.id);
          if (!wouldOverlapForeignRegion(nextIds, normR.pageNumber, nextX0, nextY0, nextX1, nextY1)) {
            bestVertGap = vertGap;
            matchedGroup = cand;
          }
        }
      }
    }

    if (matchedGroup) {
      matchedGroup.x = Math.min(matchedGroup.x, normR.x);
      matchedGroup.x1 = Math.max(matchedGroup.x1, normR.x + normR.width);
      matchedGroup.y1 = Math.max(matchedGroup.y1, normR.y + normR.height);
      matchedGroup.lines.push(normR);
      matchedGroup.memberIds.add(normR.id);
      continue;
    }

    groups.push({
      id: normR.id,
      pageNumber: normR.pageNumber,
      x: normR.x,
      y: normR.y,
      x1: normR.x + normR.width,
      y1: normR.y + normR.height,
      lines: [normR],
      memberIds: new Set([normR.id]),
      fontSizePt: normR.fontSizePt || 11,
      fontFamily: normR.fontFamily || 'Helvetica',
      bold: Boolean(normR.bold),
      italic: Boolean(normR.italic),
      colorHex: normR.colorHex || '#111827',
      bgHex: normR.bgHex || '#FFFFFF',
    });
  }

  const built = groups.map((g, idx) => {
    const width = Math.max(0.012, g.x1 - g.x);
    const height = Math.max(0.01, g.y1 - g.y);
    const centerX = g.x + width * 0.5;
    const isCenteredShort = g.lines.length <= 2 && width < 0.78 && Math.abs(centerX - 0.5) < 0.032;

    // Sort internal lineSlots strictly top-to-bottom and preserve each line's exact horizontal bounds
    const sortedLines = [...g.lines].sort((a, b) => a.y - b.y);
    const lineSlots: LineSlot[] = sortedLines.map((l, li) => {
      // Preserve first-line indent & last-line short width cleanly; middle lines span the column width
      const isIndentedFirst = li === 0 && g.lines.length > 1 && l.x - g.x > 0.012;
      const isLastShort = li === sortedLines.length - 1 && g.lines.length > 1 && l.width < width * 0.85;
      return {
        x: isIndentedFirst ? l.x : g.x,
        y: l.y,
        width: isIndentedFirst ? Math.max(0.012, g.x1 - l.x) : isLastShort ? Math.max(l.width, width * 0.85) : width,
        height: l.height,
      };
    });
    for (let i = 0; i < lineSlots.length - 1; i++) {
      const a = lineSlots[i];
      const b = lineSlots[i + 1];
      const aBot = a.y + a.height;
      if (aBot > b.y) {
        const mid = (aBot + b.y) * 0.5;
        a.height = Math.max(0.006, mid - a.y);
        const shift = mid - b.y;
        b.y = mid;
        b.height = Math.max(0.006, b.height - shift);
      }
    }

    return {
      id: `${g.id}_tr${idx}`,
      pageNumber: g.pageNumber,
      x: g.x,
      y: g.y,
      width,
      height,
      lineCount: lineSlots.length,
      lineSlots,
      text: sortedLines
        .map((l) => l.text)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim(),
      fontSizePt: g.fontSizePt,
      fontFamily: g.fontFamily,
      bold: g.bold,
      italic: g.italic,
      colorHex: g.colorHex,
      bgHex: g.bgHex,
      align: isCenteredShort ? ('center' as const) : ('left' as const),
    };
  });

  return resolveAnchorBoxOverlaps(built);
}

/**
 * Strictly resolves ALL vertical and horizontal overlaps between translated overlay blocks
 * on the same page, deduplicating redundant boxes and clamping every block's `lineSlots`
 * strictly inside its non-overlapping rectangle. Guarantees ZERO text overlaps!
 */
export function resolveBlockOverlaps(blocks: TranslatedOverlayBlock[]): TranslatedOverlayBlock[] {
  if (blocks.length <= 1) return blocks;

  const boxArea = (b: { width: number; height: number }) => Math.max(1e-6, b.width * b.height);
  const intersectionArea = (
    a: { x: number; y: number; width: number; height: number },
    b: { x: number; y: number; width: number; height: number },
  ) => {
    const ix = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
    const iy = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
    return ix * iy;
  };

  // Clone safely
  const working: TranslatedOverlayBlock[] = blocks.map((b) => ({
    ...b,
    lineSlots:
      b.lineSlots && b.lineSlots.length > 0
        ? b.lineSlots.map((s) => ({ ...s }))
        : buildEvenLineSlots(b, b.lineCount || 1),
  }));

  // 1. Deduplicate near-identical overlapping boxes (IoU > 0.42 or > 70% containment of smaller box)
  const kept: TranslatedOverlayBlock[] = [];
  for (const cand of working) {
    let duplicateIdx = -1;
    for (let i = 0; i < kept.length; i++) {
      const ex = kept[i];
      const inter = intersectionArea(cand, ex);
      if (inter <= 0) continue;
      const minA = Math.min(boxArea(cand), boxArea(ex));
      const unionA = boxArea(cand) + boxArea(ex) - inter;
      if (inter / unionA > 0.42 || inter / minA > 0.72) {
        duplicateIdx = i;
        break;
      }
    }
    if (duplicateIdx >= 0) {
      // Keep the one with more detailed text
      if (cand.translatedText.length > kept[duplicateIdx].translatedText.length) {
        kept[duplicateIdx] = cand;
      }
    } else {
      kept.push(cand);
    }
  }

  // 2. Sort top-to-bottom, left-to-right and resolve every pairwise geometric overlap cleanly
  kept.sort((a, b) => (Math.abs(a.y - b.y) > 0.008 ? a.y - b.y : a.x - b.x));

  const V_GAP = 0.0014;
  const H_GAP = 0.003;

  for (let i = 0; i < kept.length; i++) {
    for (let j = i + 1; j < kept.length; j++) {
      const a = kept[i];
      const b = kept[j];
      const xOverlap = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      const yOverlap = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      if (xOverlap <= 0 || yOverlap <= 0) continue;

      const minW = Math.min(a.width, b.width);
      const minH = Math.min(a.height, b.height);
      const isMostlyStackedVertically = xOverlap / minW >= yOverlap / minH;

      if (isMostlyStackedVertically) {
        // Split vertically at midpoint between a's bottom and b's top
        const upper = a.y <= b.y ? a : b;
        const lower = upper === a ? b : a;
        const midY = Math.max(
          upper.y + 0.008,
          Math.min(lower.y + lower.height - 0.008, (upper.y + upper.height + lower.y) * 0.5),
        );
        upper.height = Math.max(0.008, midY - V_GAP * 0.5 - upper.y);
        const newLowerY = Math.min(lower.y + lower.height - 0.008, midY + V_GAP * 0.5);
        lower.height = Math.max(0.008, lower.y + lower.height - newLowerY);
        lower.y = newLowerY;
      } else {
        // Split horizontally at midpoint between left and right columns
        const left = a.x <= b.x ? a : b;
        const right = left === a ? b : a;
        const midX = Math.max(
          left.x + 0.015,
          Math.min(right.x + right.width - 0.015, (left.x + left.width + right.x) * 0.5),
        );
        left.width = Math.max(0.015, midX - H_GAP * 0.5 - left.x);
        const newRightX = Math.min(right.x + right.width - 0.015, midX + H_GAP * 0.5);
        right.width = Math.max(0.015, right.x + right.width - newRightX);
        right.x = newRightX;
      }
    }
  }

  // 3. Re-clamp every block's lineSlots strictly inside its resolved non-overlapping bounds
  for (const b of kept) {
    const n = Math.max(1, b.lineCount || b.lineSlots.length || 1);
    if (!b.lineSlots || b.lineSlots.length !== n) {
      b.lineSlots = buildEvenLineSlots(b, n);
    } else {
      const slotsOutOfBounds = b.lineSlots.some(
        (s) => s.y < b.y - 0.003 || s.y + s.height > b.y + b.height + 0.003,
      );
      if (slotsOutOfBounds) {
        b.lineSlots = buildEvenLineSlots(b, n);
      } else {
        for (let k = 0; k < b.lineSlots.length; k++) {
          const s = b.lineSlots[k];
          s.x = Math.max(b.x, Math.min(b.x + b.width - 0.01, s.x));
          s.width = Math.max(0.01, Math.min(b.x + b.width - s.x, s.width));
          s.y = Math.max(b.y, Math.min(b.y + b.height - 0.006, s.y));
          s.height = Math.max(0.006, Math.min(b.y + b.height - s.y, s.height));
        }
        // Guarantee zero vertical overlap between adjacent lineSlots inside the same block
        for (let k = 0; k < b.lineSlots.length - 1; k++) {
          const cur = b.lineSlots[k];
          const nxt = b.lineSlots[k + 1];
          if (cur.y + cur.height > nxt.y) {
            const mid = (cur.y + cur.height + nxt.y) * 0.5;
            cur.height = Math.max(0.005, mid - cur.y);
            const delta = mid - nxt.y;
            nxt.y = mid;
            nxt.height = Math.max(0.005, nxt.height - delta);
          }
        }
      }
    }
  }

  return kept;
}

/**
 * Applies ONE uniform ("unique") font format across the entire translated page so every
 * paragraph and sentence looks cohesive and publication-grade instead of mixing fonts.
 */
export function harmonizePageTypography(
  blocks: TranslatedOverlayBlock[],
  targetLangCode: string,
): TranslatedOverlayBlock[] {
  if (blocks.length === 0) return blocks;
  const sampleText = blocks.map((b) => b.translatedText).join(' ');

  // Use ONE crisp, uniform ("unique") sans-serif editorial font across the entire translated page
  // so legacy print-press PDFs (which report fake "Times" PUA font names) render cleanly and consistently
  // both in Live Translate overlays AND when applied/exported to PDF!
  const dominantFamily: 'Helvetica' = 'Helvetica';
  const unifiedStack = getUnifiedTranslatedFontStack(targetLangCode, sampleText, dominantFamily);

  // Normalize body paragraph base fontSizePt to the median body font size so sibling paragraphs
  // share a consistent typographic rhythm (individual fitters still shrink cleanly if needed)
  const bodySizes = blocks
    .filter((b) => !b.bold && b.fontSizePt >= 7 && b.fontSizePt <= 18)
    .map((b) => b.fontSizePt)
    .sort((a, b) => a - b);
  const medianBodyPt =
    bodySizes.length >= 2 ? bodySizes[Math.floor(bodySizes.length / 2)] : null;

  return blocks.map((b) => {
    const isBody = !b.bold && b.fontSizePt >= 7 && b.fontSizePt <= 18;
    const harmonizedPt =
      isBody && medianBodyPt !== null
        ? Math.min(b.fontSizePt, medianBodyPt * 1.04)
        : b.fontSizePt;
    return {
      ...b,
      fontFamily: dominantFamily,
      cssFont: unifiedStack,
      fontSizePt: Math.max(6.5, Math.round(harmonizedPt * 10) / 10),
    };
  });
}

/**
 * Draws crisp numbered anchor boxes [B1], [B2], ... on an offscreen copy of pageCanvas
 * using 4 alternating high-contrast thin outlines so tightly-spaced lines stay 100% legible
 * (Image 1 sent to Gemini 4 Vision is always the completely clean, unannotated original page).
 */
function renderAnnotatedAnchorGuide(
  pageCanvas: HTMLCanvasElement,
  anchors: Array<{ label: string; x: number; y: number; width: number; height: number }>,
): string {
  const guide = document.createElement('canvas');
  guide.width = pageCanvas.width;
  guide.height = pageCanvas.height;
  const ctx = guide.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(pageCanvas, 0, 0);

  const cw = guide.width;
  const ch = guide.height;
  const tagFontPx = Math.max(10, Math.round(cw * 0.0095));
  ctx.font = `700 ${tagFontPx}px Inter, Arial, sans-serif`;
  ctx.lineWidth = Math.max(1.2, cw * 0.0011);

  const palette = [
    'rgba(219, 39, 119, 0.92)', // magenta
    'rgba(37, 99, 235, 0.92)',  // blue
    'rgba(5, 150, 105, 0.92)',  // emerald
    'rgba(217, 119, 6, 0.92)',  // amber
  ];

  anchors.forEach((a, idx) => {
    const col = palette[idx % palette.length];
    const x = Math.round(a.x * cw);
    const y = Math.round(a.y * ch);
    const w = Math.max(6, Math.round(a.width * cw));
    const h = Math.max(6, Math.round(a.height * ch));
    ctx.strokeStyle = col;
    ctx.strokeRect(x, y, w, h);

    // Compact badge tucked cleanly just outside left edge when space allows, else top-left corner
    const tw = Math.ceil(ctx.measureText(a.label).width) + 4;
    const th = tagFontPx + 2;
    const tx = x >= tw + 2 ? x - tw - 1 : x;
    const ty = x >= tw + 2 ? Math.max(0, y) : Math.max(0, y - th);
    ctx.fillStyle = col;
    ctx.fillRect(tx, ty, tw, th);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(a.label, tx + 2, ty + tagFontPx - 1);
  });

  return guide.toDataURL('image/jpeg', 0.86);
}

/**
 * Calls Google Translate directly from the browser (works on both dev server & static Firebase Hosting!).
 */
async function translateOneGoogleDirect(
  text: string,
  targetLangCode: string,
  sourceLangCode = 'auto',
): Promise<string> {
  const clean = text.trim();
  if (!clean) return '';
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
    sourceLangCode,
  )}&tl=${encodeURIComponent(targetLangCode)}&dt=t&q=${encodeURIComponent(clean)}`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`Google Translate HTTP ${resp.status}`);
  const data = (await resp.json()) as unknown[];
  const segs = Array.isArray(data?.[0]) ? (data[0] as unknown[][]) : [];
  return segs
    .map((s) => (Array.isArray(s) && typeof s[0] === 'string' ? s[0] : ''))
    .join('')
    .trim();
}

export async function translateViaGoogleBatch(
  texts: string[],
  targetLangCode: string,
  sourceLangCode = 'auto',
): Promise<string[]> {
  if (!texts.length) return [];
  const results: string[] = new Array(texts.length).fill('');
  const uncachedIndices: number[] = [];

  for (let i = 0; i < texts.length; i++) {
    const clean = (texts[i] || '').trim();
    if (!clean) {
      results[i] = '';
      continue;
    }
    const cacheKey = `g::${targetLangCode}::${clean}`;
    const hit = translationMemoryCache.get(cacheKey);
    if (hit !== undefined) {
      results[i] = hit;
    } else {
      uncachedIndices.push(i);
    }
  }

  if (uncachedIndices.length === 0) return results;

  if (!isOfflineOrFile() && serverTranslateAvailable !== false) {
    try {
      const resp = await fetch('/api/translate/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          texts: uncachedIndices.map((i) => texts[i]),
          targetLang: targetLangCode,
          sourceLang: sourceLangCode,
        }),
      });
      const ct = resp.headers.get('content-type') || '';
      if (resp.status === 404 || !ct.includes('application/json')) {
        serverTranslateAvailable = false;
      } else if (resp.ok) {
        serverTranslateAvailable = true;
        const data = (await resp.json()) as { translations?: string[] };
        if (Array.isArray(data.translations) && data.translations.length === uncachedIndices.length) {
          uncachedIndices.forEach((origIdx, pos) => {
            const tr = String(data.translations![pos] || '').trim() || texts[origIdx];
            results[origIdx] = tr;
            translationMemoryCache.set(`g::${targetLangCode}::${texts[origIdx].trim()}`, tr);
          });
          return results;
        }
      }
    } catch {
      // Fall through to direct browser Google Translate
    }
  }

  const CHUNK_CHAR_LIMIT = 1800;
  let cursor = 0;
  while (cursor < uncachedIndices.length) {
    const batch: number[] = [];
    let accLen = 0;
    while (cursor < uncachedIndices.length) {
      const origIdx = uncachedIndices[cursor];
      const t = texts[origIdx].trim();
      if (batch.length > 0 && accLen + t.length + 14 > CHUNK_CHAR_LIMIT) break;
      batch.push(origIdx);
      accLen += t.length + 14;
      cursor++;
    }

    if (batch.length === 1) {
      const origIdx = batch[0];
      try {
        const tr = await translateOneGoogleDirect(texts[origIdx], targetLangCode, sourceLangCode);
        results[origIdx] = tr || texts[origIdx];
        translationMemoryCache.set(`g::${targetLangCode}::${texts[origIdx].trim()}`, results[origIdx]);
      } catch {
        results[origIdx] = texts[origIdx];
      }
      continue;
    }

    try {
      const joined = batch.map((origIdx, pos) => `[[${pos}]] ${texts[origIdx].trim()}`).join('\n');
      const translatedJoined = await translateOneGoogleDirect(joined, targetLangCode, sourceLangCode);
      const markerRe = /\[\[\s*(\d+)\s*\]\]/g;
      const hits: Array<{ pos: number; start: number; end: number }> = [];
      let m: RegExpExecArray | null;
      while ((m = markerRe.exec(translatedJoined)) !== null) {
        hits.push({ pos: Number(m[1]), start: m.index, end: m.index + m[0].length });
      }
      if (hits.length === batch.length) {
        for (let h = 0; h < hits.length; h++) {
          const cur = hits[h];
          const nextStart = h + 1 < hits.length ? hits[h + 1].start : translatedJoined.length;
          const segText = translatedJoined.slice(cur.end, nextStart).trim();
          if (cur.pos >= 0 && cur.pos < batch.length) {
            const origIdx = batch[cur.pos];
            const finalTr = segText || texts[origIdx];
            results[origIdx] = finalTr;
            translationMemoryCache.set(`g::${targetLangCode}::${texts[origIdx].trim()}`, finalTr);
          }
        }
      } else {
        const singles = await Promise.all(
          batch.map((origIdx) =>
            translateOneGoogleDirect(texts[origIdx], targetLangCode, sourceLangCode).catch(
              () => texts[origIdx],
            ),
          ),
        );
        batch.forEach((origIdx, pos) => {
          results[origIdx] = singles[pos] || texts[origIdx];
          translationMemoryCache.set(`g::${targetLangCode}::${texts[origIdx].trim()}`, results[origIdx]);
        });
      }
    } catch {
      batch.forEach((origIdx) => {
        results[origIdx] = texts[origIdx];
      });
    }
  }

  return results;
}

/**
 * High-end context-aware batch translation using Gemini 4 HIGH reasoning (/api/ai/translate),
 * preserving exact meaning & lineCount proportion across an entire page/document.
 */
export async function translateItemsWithContext(
  items: Array<{
    id: string;
    text: string;
    lineCount?: number;
    sectionTitle?: string;
    sectionType?: string;
  }>,
  targetLangCode: string,
  options?: {
    preferContextAi?: boolean;
    sourceLangHint?: string;
  },
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (!items.length) return out;

  const langOpt = getTranslateLanguageOption(targetLangCode);
  const preferContextAi = options?.preferContextAi !== false;

  const uncached: Array<{
    id: string;
    text: string;
    lineCount: number;
    sectionTitle?: string;
    sectionType?: string;
  }> = [];
  for (const it of items) {
    const clean = (it.text || '').trim();
    if (!clean) {
      out.set(it.id, '');
      continue;
    }
    const lc = Math.max(1, it.lineCount || 1);
    const cacheKey = `${preferContextAi ? 'ai4v2' : 'g'}::${targetLangCode}::${lc}::${clean}`;
    const hit = translationMemoryCache.get(cacheKey);
    if (hit !== undefined) {
      out.set(it.id, hit);
    } else {
      uncached.push({
        id: it.id,
        text: clean,
        lineCount: lc,
        ...(it.sectionTitle ? { sectionTitle: it.sectionTitle } : {}),
        ...(it.sectionType ? { sectionType: it.sectionType } : {}),
      });
    }
  }

  if (uncached.length === 0) return out;

  if (preferContextAi && !isOfflineOrFile() && serverTranslateAvailable !== false) {
    try {
      const resp = await fetch('/api/ai/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: uncached,
          targetLangName: langOpt.label,
          targetLangCode: langOpt.code,
          sourceLangHint: options?.sourceLangHint || 'auto',
        }),
      });
      const ct = resp.headers.get('content-type') || '';
      if (resp.status === 404 || !ct.includes('application/json')) {
        serverTranslateAvailable = false;
      } else if (resp.ok) {
        serverTranslateAvailable = true;
        const data = (await resp.json()) as {
          translations?: Array<{ id?: string; translatedText?: string }>;
        };
        if (Array.isArray(data.translations) && data.translations.length > 0) {
          const byId = new Map<string, string>();
          for (const t of data.translations) {
            if (t.id && typeof t.translatedText === 'string' && t.translatedText.trim()) {
              byId.set(String(t.id), t.translatedText.trim());
            }
          }
          const missing: Array<{ id: string; text: string; lineCount: number }> = [];
          for (const it of uncached) {
            const hit = byId.get(it.id);
            if (hit) {
              out.set(it.id, hit);
              translationMemoryCache.set(`ai4v2::${targetLangCode}::${it.lineCount}::${it.text}`, hit);
            } else {
              missing.push(it);
            }
          }
          if (missing.length === 0) return out;
          const fallbackTr = await translateViaGoogleBatch(
            missing.map((m) => m.text),
            targetLangCode,
            options?.sourceLangHint || 'auto',
          );
          missing.forEach((m, idx) => {
            out.set(m.id, fallbackTr[idx] || m.text);
          });
          return out;
        }
      }
    } catch {
      // Fall through to Google Translate
    }
  }

  const googleTr = await translateViaGoogleBatch(
    uncached.map((u) => u.text),
    targetLangCode,
    options?.sourceLangHint || 'auto',
  );
  uncached.forEach((u, idx) => {
    out.set(u.id, googleTr[idx] || u.text);
  });
  return out;
}

/**
 * HIGH-PRECISION ANCHOR-LOCKED VISUAL TRANSLATION for legacy print-press PDFs (like `2026-dec-ms`)!
 * Keeps 100% of the exact native PDF `lineSlots` immutable while Gemini 4 HIGH Vision reads
 * the exact printed Telugu/Indian characters inside each numbered anchor [B1..BN] and returns
 * faithful, context-accurate translations locked onto the EXACT original lines!
 */
export async function translateAnchoredBlocksWithLensVision(params: {
  pageCanvas: HTMLCanvasElement;
  pageNumber: number;
  anchors: ContextGroupedBlock[];
  targetLangCode: string;
  sourceLangHint?: string;
  scope: 'word' | 'sentence' | 'page' | 'document';
}): Promise<TranslatedOverlayBlock[] | null> {
  if (isOfflineOrFile() || serverTranslateAvailable === false) return null;
  const { pageCanvas, pageNumber, anchors, targetLangCode, sourceLangHint, scope } = params;
  if (!anchors.length) return null;

  const langOpt = getTranslateLanguageOption(targetLangCode);
  const imageBase64 = pageCanvas.toDataURL('image/jpeg', 0.92);

  // Process in clean batches of <= 48 anchors so dense pages never drop blocks or clutter guide tags
  const BATCH_SIZE = 48;
  const overlays: TranslatedOverlayBlock[] = [];

  try {
    for (let start = 0; start < anchors.length; start += BATCH_SIZE) {
      const slice = anchors.slice(start, start + BATCH_SIZE);
      const labeledAnchors = slice.map((a, i) => ({
        ...a,
        label: `B${i + 1}`,
      }));
      const annotatedGuideBase64 = renderAnnotatedAnchorGuide(pageCanvas, labeledAnchors);

      const resp = await fetch('/api/ai/translate-page-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          annotatedGuideBase64,
          anchorBlocks: labeledAnchors.map((a) => ({
            id: a.id,
            label: a.label,
            xPct: a.x * 100,
            yPct: a.y * 100,
            widthPct: a.width * 100,
            heightPct: a.height * 100,
            lineCount: a.lineCount,
          })),
          targetLangName: langOpt.label,
          targetLangCode: langOpt.code,
          sourceLangHint: sourceLangHint || 'auto',
        }),
      });
      const ct = resp.headers.get('content-type') || '';
      if (resp.status === 404 || !ct.includes('application/json')) {
        serverTranslateAvailable = false;
        return null;
      }
      if (!resp.ok) {
        if (overlays.length > 0) break;
        return null;
      }
      serverTranslateAvailable = true;

      const data = (await resp.json()) as {
        anchors?: Array<{
          id?: string;
          originalText?: string;
          translatedText?: string;
          bold?: boolean;
          italic?: boolean;
          align?: string;
        }>;
      };
      if (!Array.isArray(data.anchors) || data.anchors.length === 0) continue;

      const byId = new Map<string, (typeof data.anchors)[number]>();
      for (const item of data.anchors) {
        if (item.id) byId.set(String(item.id), item);
      }

      for (const anchor of labeledAnchors) {
        const hit = byId.get(anchor.id) || byId.get(anchor.label);
        const translatedText = stripCorruptPuaChars(
          normalizeIndicText(String(hit?.translatedText || '').trim()),
        );
        if (!translatedText) continue;
        const originalText =
          stripCorruptPuaChars(normalizeIndicText(String(hit?.originalText || '').trim())) ||
          translatedText;

        const sampled = sampleRichOverlayBackground(
          pageCanvas,
          { x: anchor.x, y: anchor.y, width: anchor.width, height: anchor.height },
          anchor.colorHex,
          anchor.bgHex,
        );
        const align: 'left' | 'center' | 'right' =
          hit?.align === 'center' || hit?.align === 'right' || hit?.align === 'left'
            ? hit.align
            : anchor.align;

        overlays.push({
          id: anchor.id,
          pageNumber,
          x: anchor.x,
          y: anchor.y,
          width: anchor.width,
          height: anchor.height,
          lineCount: anchor.lineCount,
          lineSlots: anchor.lineSlots,
          originalText,
          translatedText,
          targetLang: targetLangCode,
          fontSizePt: anchor.fontSizePt,
          fontFamily: anchor.fontFamily,
          bold: typeof hit?.bold === 'boolean' ? hit.bold : anchor.bold,
          italic: typeof hit?.italic === 'boolean' ? hit.italic : anchor.italic,
          align,
          colorHex: sampled.colorHex,
          bgHex: sampled.bgHex,
          bgGradientCss: sampled.bgGradientCss,
          scope,
        });
      }
    }

    if (overlays.length === 0) return null;
    return harmonizePageTypography(resolveBlockOverlaps(overlays), targetLangCode);
  } catch {
    return overlays.length > 0
      ? harmonizePageTypography(resolveBlockOverlaps(overlays), targetLangCode)
      : null;
  }
}

/**
 * High-End Gemini 4 Vision page/crop translation for scanned/image PDFs (`kupdf`) or
 * drag-box word/sentence selections. Snaps each block's lines to exact canvas ink bands,
 * resolves all overlaps strictly, and unifies page typography!
 */
export async function translateCanvasWithLensVision(params: {
  pageCanvas: HTMLCanvasElement;
  pageNumber: number;
  pageHeightPt: number;
  targetLangCode: string;
  sourceLangHint?: string;
  cropBox?: { x: number; y: number; width: number; height: number };
  scope: 'word' | 'sentence' | 'page' | 'document';
}): Promise<TranslatedOverlayBlock[] | null> {
  if (isOfflineOrFile() || serverTranslateAvailable === false) return null;

  const { pageCanvas, pageNumber, pageHeightPt, targetLangCode, sourceLangHint, cropBox, scope } =
    params;
  const langOpt = getTranslateLanguageOption(targetLangCode);

  let imageBase64: string;
  if (cropBox) {
    const sx = Math.max(0, Math.floor(cropBox.x * pageCanvas.width));
    const sy = Math.max(0, Math.floor(cropBox.y * pageCanvas.height));
    const sw = Math.max(8, Math.min(pageCanvas.width - sx, Math.ceil(cropBox.width * pageCanvas.width)));
    const sh = Math.max(8, Math.min(pageCanvas.height - sy, Math.ceil(cropBox.height * pageCanvas.height)));
    const cropCanvas = document.createElement('canvas');
    cropCanvas.width = sw;
    cropCanvas.height = sh;
    const cctx = cropCanvas.getContext('2d');
    if (!cctx) return null;
    cctx.drawImage(pageCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
    imageBase64 = cropCanvas.toDataURL('image/jpeg', 0.94);
  } else {
    imageBase64 = pageCanvas.toDataURL('image/jpeg', 0.92);
  }

  try {
    const resp = await fetch('/api/ai/translate-page-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageBase64,
        targetLangName: langOpt.label,
        targetLangCode: langOpt.code,
        sourceLangHint: sourceLangHint || 'auto',
        isCroppedSelection: Boolean(cropBox),
      }),
    });
    const ct = resp.headers.get('content-type') || '';
    if (resp.status === 404 || !ct.includes('application/json')) {
      serverTranslateAvailable = false;
      return null;
    }
    if (!resp.ok) return null;
    serverTranslateAvailable = true;

    const data = (await resp.json()) as {
      blocks?: Array<{
        originalText?: string;
        translatedText?: string;
        xPct?: number;
        yPct?: number;
        widthPct?: number;
        heightPct?: number;
        lineCount?: number;
        fontSizePt?: number;
        colorHex?: string;
        bgHex?: string;
        fontFamily?: string;
        bold?: boolean;
        italic?: boolean;
        align?: string;
      }>;
    };
    if (!Array.isArray(data.blocks) || data.blocks.length === 0) return null;

    const overlays: TranslatedOverlayBlock[] = [];
    data.blocks.forEach((b, idx) => {
      const translatedText = stripCorruptPuaChars(normalizeIndicText(String(b.translatedText || '').trim()));
      const originalText = stripCorruptPuaChars(normalizeIndicText(String(b.originalText || '').trim()));
      if (!translatedText) return;

      let x: number;
      let y: number;
      let width: number;
      let height: number;

      if (cropBox) {
        const rx = Math.max(0, Math.min(0.95, Number(b.xPct ?? 2) / 100));
        const ry = Math.max(0, Math.min(0.95, Number(b.yPct ?? 2) / 100));
        const rw = Math.max(0.1, Math.min(1 - rx, Number(b.widthPct ?? 96) / 100));
        const rh = Math.max(0.1, Math.min(1 - ry, Number(b.heightPct ?? 96) / 100));
        x = cropBox.x + rx * cropBox.width;
        y = cropBox.y + ry * cropBox.height;
        width = Math.max(0.02, Math.min(1 - x, rw * cropBox.width));
        height = Math.max(0.012, Math.min(1 - y, rh * cropBox.height));
      } else {
        x = Math.max(0.005, Math.min(0.95, Number(b.xPct ?? 4) / 100));
        y = Math.max(0.005, Math.min(0.96, Number(b.yPct ?? 4) / 100));
        width = Math.max(0.02, Math.min(0.99 - x, Number(b.widthPct ?? 40) / 100));
        height = Math.max(0.012, Math.min(0.96 - y, Number(b.heightPct ?? 4) / 100));
      }

      const sampled = sampleRichOverlayBackground(
        pageCanvas,
        { x, y, width, height },
        b.colorHex,
        b.bgHex,
      );

      const estLineCount = Math.max(
        1,
        Math.min(
          16,
          Math.round(Number(b.lineCount) || 0) ||
            Math.max(1, Math.round((height * pageHeightPt) / Math.max(10, Number(b.fontSizePt) || 12))),
        ),
      );
      const lineSlots = detectLineSlotsFromCanvas(
        pageCanvas,
        { x, y, width, height },
        estLineCount,
        sampled.bgHex,
      );

      const fontFamily = classifyPdfFontFamily(b.fontFamily || '');
      const align: 'left' | 'center' | 'right' =
        b.align === 'center' || b.align === 'right' ? b.align : 'left';
      const avgSlotPt = (height / estLineCount) * pageHeightPt;
      const fontSizePt = Math.max(
        7,
        Math.min(34, Number(b.fontSizePt) || Math.round(avgSlotPt * 0.72)),
      );

      overlays.push({
        id: `lens_p${pageNumber}_${Date.now().toString(36)}_${idx}`,
        pageNumber,
        x,
        y,
        width,
        height,
        lineCount: lineSlots.length,
        lineSlots,
        originalText: originalText || translatedText,
        translatedText,
        targetLang: targetLangCode,
        fontSizePt,
        fontFamily,
        bold: Boolean(b.bold),
        italic: Boolean(b.italic),
        align,
        colorHex: sampled.colorHex,
        bgHex: sampled.bgHex,
        bgGradientCss: sampled.bgGradientCss,
        scope,
      });
    });

    if (overlays.length === 0) return null;
    return harmonizePageTypography(resolveBlockOverlaps(overlays), targetLangCode);
  } catch {
    return null;
  }
}

let measureCanvasCtx: CanvasRenderingContext2D | null = null;

function getMeasureCtx(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!measureCanvasCtx) {
    const c = document.createElement('canvas');
    measureCanvasCtx = c.getContext('2d');
  }
  return measureCanvasCtx;
}

export interface ExactLineFitResult {
  fontSizePx: number;
  lines: string[];
  lineScalesX: number[];
  isRtl: boolean;
}

/**
 * Balanced Knuth-Plass-style exact-N-line partitioner.
 * Splits `words` into at most `slotWidths.length` lines such that every line fits inside
 * its corresponding `slotWidths[k]` AND lines are visually balanced (so a 4-line paragraph
 * distributes evenly across all 4 lines instead of cramming 2 lines and leaving awkward blanks).
 */
function partitionWordsBalanced(
  words: string[],
  slotWidths: number[],
  ctx: CanvasRenderingContext2D,
): string[] | null {
  const N = slotWidths.length;
  const W = words.length;
  if (W === 0) return new Array(N).fill('');
  if (N === 1) {
    const full = words.join(' ');
    return ctx.measureText(full).width <= slotWidths[0] * 1.005 ? [full] : null;
  }

  const spaceW = ctx.measureText(' ').width;
  const wordW = words.map((w) => ctx.measureText(w).width);

  // Prefix sums for O(1) range width lookup: width(i..j inclusive)
  const pref = new Float64Array(W + 1);
  for (let i = 0; i < W; i++) pref[i + 1] = pref[i] + wordW[i];
  const lineWidth = (i: number, j: number) =>
    pref[j + 1] - pref[i] + Math.max(0, j - i) * spaceW;

  // Quick greedy feasibility check first (fast reject during binary search)
  {
    let k = 0;
    let curW = 0;
    for (let i = 0; i < W; i++) {
      const w = wordW[i];
      if (w > slotWidths[k] * 1.01) return null;
      if (curW === 0) {
        curW = w;
      } else if (curW + spaceW + w <= slotWidths[k] * 1.005) {
        curW += spaceW + w;
      } else {
        k++;
        if (k >= N) return null;
        if (w > slotWidths[k] * 1.01) return null;
        curW = w;
      }
    }
  }

  // Decide target line count: use all N lines whenever W >= N and text is long enough to fill > ~55% of (N-1) lines
  const totalTextW = lineWidth(0, W - 1);
  const avgSlotW = slotWidths.reduce((s, v) => s + v, 0) / N;
  const targetLines = Math.min(
    N,
    W,
    Math.max(1, totalTextW > avgSlotW * (N - 1) * 0.62 ? N : Math.ceil(totalTextW / Math.max(1, avgSlotW * 0.85))),
  );

  // DP: dp[lineIdx][endWordCount] = minimum raggedness cost to place words[0..endWordCount-1] into lineIdx lines
  const INF = 1e18;
  const dp: Float64Array[] = Array.from({ length: targetLines + 1 }, () =>
    new Float64Array(W + 1).fill(INF),
  );
  const prevBreak: Int32Array[] = Array.from({ length: targetLines + 1 }, () =>
    new Int32Array(W + 1).fill(-1),
  );
  dp[0][0] = 0;

  const idealFill = Math.min(0.95, Math.max(0.55, totalTextW / Math.max(1, avgSlotW * targetLines)));

  for (let l = 1; l <= targetLines; l++) {
    const capW = slotWidths[l - 1] * 1.005;
    const isLast = l === targetLines;
    for (let end = l; end <= W; end++) {
      for (let start = l - 1; start < end; start++) {
        if (dp[l - 1][start] >= INF) continue;
        const lw = lineWidth(start, end - 1);
        if (lw > capW) continue;
        const ratio = lw / Math.max(1, slotWidths[l - 1]);
        // Penalize uneven raggedness; allow the final line of a paragraph to be slightly shorter naturally
        const targetRatio = isLast ? Math.min(idealFill, 0.78) : idealFill;
        const diff = ratio - targetRatio;
        const cost = dp[l - 1][start] + diff * diff + (isLast && ratio < 0.25 ? 0.15 : 0);
        if (cost < dp[l][end]) {
          dp[l][end] = cost;
          prevBreak[l][end] = start;
        }
      }
    }
  }

  // If balanced targetLines had a feasible solution, reconstruct it!
  let chosenL = targetLines;
  if (dp[chosenL][W] >= INF) {
    // Fall back to greedy packing across up to N lines (guaranteed feasible because pre-check passed!)
    const greedyLines: string[] = [];
    let curWords: string[] = [];
    let curW = 0;
    let k = 0;
    for (let i = 0; i < W; i++) {
      const w = wordW[i];
      if (curWords.length === 0) {
        curWords.push(words[i]);
        curW = w;
      } else if (curW + spaceW + w <= slotWidths[k] * 1.005) {
        curWords.push(words[i]);
        curW += spaceW + w;
      } else {
        greedyLines.push(curWords.join(' '));
        k = Math.min(N - 1, k + 1);
        curWords = [words[i]];
        curW = w;
      }
    }
    if (curWords.length) greedyLines.push(curWords.join(' '));
    return greedyLines;
  }

  const out: string[] = new Array(chosenL);
  let cursor = W;
  for (let l = chosenL; l >= 1; l--) {
    const start = prevBreak[l][cursor];
    out[l - 1] = words.slice(start, cursor).join(' ');
    cursor = start;
  }
  return out;
}

/**
 * PRECISION EXACT-N-LINE TYPOGRAPHY FITTER:
 * - If original sentence is 1 line (`lineSlotsPx.length === 1`), fits translation onto EXACTLY 1 LINE
 *   at the largest readable font size in the exact same slot (never wrapping to 2 lines or overlapping!).
 * - If original paragraph has 4 lines (`lineSlotsPx.length === 4`), fits translation into the EXACT
 *   same 4 line slots with ONE unified font size and balanced line lengths across all 4 lines!
 */
export function fitTranslatedToExactLines(
  text: string,
  lineSlotsPx: Array<{ width: number; height: number }>,
  baseFontPx: number,
  fontStack: string,
  bold: boolean,
  italic: boolean,
): ExactLineFitResult {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  const isRtl = isRtlScriptText(clean);
  const N = Math.max(1, lineSlotsPx.length);
  if (!clean) {
    return { fontSizePx: Math.max(6, baseFontPx), lines: [''], lineScalesX: [1], isRtl };
  }

  const slotWidths = lineSlotsPx.map((s) => Math.max(16, s.width - 2));
  const minSlotH = Math.min(...lineSlotsPx.map((s) => Math.max(8, s.height)));
  const isIndic = /[\u0900-\u0D7F\u0E00-\u0E7F]/.test(clean);

  // Cap font size strictly by slot height so lines NEVER touch or vertically overlap each other!
  const heightCap = minSlotH * (isIndic ? 0.74 : 0.84);
  const maxFont = Math.max(6, Math.min(baseFontPx * 1.02, heightCap));
  const minFont = Math.max(5.5, Math.min(maxFont, Math.max(6.2, baseFontPx * 0.56)));

  const ctx = getMeasureCtx();
  if (!ctx) {
    return {
      fontSizePx: maxFont,
      lines: [clean],
      lineScalesX: [1],
      isRtl,
    };
  }

  const setFont = (fs: number) => {
    ctx.font = `${italic ? 'italic ' : ''}${bold ? '700 ' : '400 '}${fs}px ${fontStack}`;
  };

  // CASE 1: EXACT 1-LINE SENTENCE -> MUST stay strictly on 1 single line!
  if (N === 1) {
    setFont(maxFont);
    const wMax = ctx.measureText(clean).width;
    if (wMax <= slotWidths[0]) {
      return { fontSizePx: Math.round(maxFont * 10) / 10, lines: [clean], lineScalesX: [1], isRtl };
    }

    // Binary search largest readable font size that fits on 1 line
    let lo = minFont;
    let hi = maxFont;
    let fitsAtMin = false;
    setFont(minFont);
    fitsAtMin = ctx.measureText(clean).width <= slotWidths[0];

    if (fitsAtMin) {
      for (let iter = 0; iter < 10; iter++) {
        const mid = (lo + hi) * 0.5;
        setFont(mid);
        if (ctx.measureText(clean).width <= slotWidths[0]) {
          lo = mid;
        } else {
          hi = mid;
        }
      }
      return { fontSizePx: Math.round(lo * 10) / 10, lines: [clean], lineScalesX: [1], isRtl };
    }

    // Even at minFont it's slightly wider -> scale gently down to 0.84 horizontal condensation
    // (or shrink slightly more if needed) so 1-line text NEVER overflows or wraps onto 2 lines!
    setFont(minFont);
    const wMin = ctx.measureText(clean).width;
    const neededRatio = slotWidths[0] / Math.max(1, wMin);
    if (neededRatio >= 0.84) {
      return {
        fontSizePx: Math.round(minFont * 10) / 10,
        lines: [clean],
        lineScalesX: [Math.round(neededRatio * 1000) / 1000],
        isRtl,
      };
    }
    const ultraMin = Math.max(5.2, minFont * (neededRatio / 0.84));
    setFont(ultraMin);
    const wUltra = ctx.measureText(clean).width;
    const finalScaleX = Math.min(1, slotWidths[0] / Math.max(1, wUltra));
    return {
      fontSizePx: Math.round(ultraMin * 10) / 10,
      lines: [clean],
      lineScalesX: [Math.round(finalScaleX * 1000) / 1000],
      isRtl,
    };
  }

  // CASE 2: EXACT N-LINE PARAGRAPH (e.g., 4 lines) -> Unified font size across all N lines!
  const words = clean.split(' ').filter(Boolean);

  setFont(maxFont);
  const directFit = partitionWordsBalanced(words, slotWidths, ctx);
  if (directFit) {
    return {
      fontSizePx: Math.round(maxFont * 10) / 10,
      lines: directFit,
      lineScalesX: directFit.map(() => 1),
      isRtl,
    };
  }

  setFont(minFont);
  const minFit = partitionWordsBalanced(words, slotWidths, ctx);
  if (minFit) {
    let lo = minFont;
    let hi = maxFont;
    let bestLines = minFit;
    for (let iter = 0; iter < 10; iter++) {
      const mid = (lo + hi) * 0.5;
      setFont(mid);
      const attempt = partitionWordsBalanced(words, slotWidths, ctx);
      if (attempt) {
        lo = mid;
        bestLines = attempt;
      } else {
        hi = mid;
      }
    }
    return {
      fontSizePx: Math.round(lo * 10) / 10,
      lines: bestLines,
      lineScalesX: bestLines.map(() => 1),
      isRtl,
    };
  }

  // Ultra-dense paragraph fallback: allow slight downsize + gentle horizontal condensation (down to 0.86)
  // so ALL words fit cleanly into EXACTLY N lines with zero clipping and zero overlap!
  const expandedWidths = slotWidths.map((w) => w / 0.86);
  let lo = Math.max(5.2, minFont * 0.72);
  let hi = minFont;
  let bestLines: string[] | null = null;
  for (let iter = 0; iter < 9; iter++) {
    const mid = (lo + hi) * 0.5;
    setFont(mid);
    const attempt = partitionWordsBalanced(words, expandedWidths, ctx);
    if (attempt) {
      lo = mid;
      bestLines = attempt;
    } else {
      hi = mid;
    }
  }

  if (!bestLines) {
    // Hard even word split across N lines so zero words are ever lost!
    const perLine = Math.ceil(words.length / N);
    bestLines = [];
    for (let i = 0; i < N; i++) {
      const chunk = words.slice(i * perLine, (i + 1) * perLine).join(' ');
      if (chunk) bestLines.push(chunk);
    }
  }

  setFont(lo);
  const lineScalesX = bestLines.map((ln, idx) => {
    const w = ctx.measureText(ln).width;
    const cap = slotWidths[Math.min(idx, slotWidths.length - 1)];
    return w > cap ? Math.max(0.75, Math.round((cap / w) * 1000) / 1000) : 1;
  });

  return {
    fontSizePx: Math.round(lo * 10) / 10,
    lines: bestLines,
    lineScalesX,
    isRtl,
  };
}

/**
 * Legacy single-box fitter kept for backward compatibility (wraps fitTranslatedToExactLines).
 */
export function fitTranslatedFontSizePx(
  text: string,
  boxWidthPx: number,
  boxHeightPx: number,
  baseFontPx: number,
  fontStack: string,
  bold: boolean,
  italic: boolean,
  lineCount?: number,
): { fontSizePx: number; lineHeight: number; isRtl: boolean } {
  const clean = (text || '').trim();
  const isRtl = isRtlScriptText(clean);
  const isIndic = /[\u0900-\u0D7F\u0E00-\u0E7F]/.test(clean);
  const lineHeight = isIndic ? 1.3 : 1.18;
  const n = Math.max(
    1,
    lineCount || Math.round(boxHeightPx / Math.max(8, baseFontPx * lineHeight)),
  );
  const slotH = boxHeightPx / n;
  const slots = Array.from({ length: n }, () => ({ width: boxWidthPx, height: slotH }));
  const fitted = fitTranslatedToExactLines(clean, slots, baseFontPx, fontStack, bold, italic);
  return { fontSizePx: fitted.fontSizePx, lineHeight, isRtl: fitted.isRtl };
}

/**
 * Wraps translated text with explicit '\n' breaks matching the exact lineCount and box dimensions
 * when applying a translated overlay into a permanent PDF editText annotation.
 */
export function wrapTranslatedTextToBox(
  text: string,
  boxWidthPt: number,
  boxHeightPt: number,
  baseFontPt: number,
  fontStack: string,
  bold: boolean,
  italic: boolean,
  lineCount = 1,
): { wrappedText: string; fontSizePt: number } {
  const clean = (text || '').trim();
  if (!clean) return { wrappedText: '', fontSizePt: Math.max(7, baseFontPt) };

  const n = Math.max(1, lineCount || 1);
  const slots = Array.from({ length: n }, () => ({
    width: Math.max(20, boxWidthPt),
    height: Math.max(8, boxHeightPt / n),
  }));
  const fitted = fitTranslatedToExactLines(clean, slots, baseFontPt, fontStack, bold, italic);
  return {
    wrappedText: fitted.lines.join('\n'),
    fontSizePt: Math.max(6, Math.min(28, fitted.fontSizePx)),
  };
}
