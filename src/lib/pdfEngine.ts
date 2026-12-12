import * as pdfjsLib from 'pdfjs-dist';
import {
  PDFBool,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFString,
  rgb,
  StandardFonts,
  degrees,
  LineCapStyle,
} from 'pdf-lib';
import type {
  CompressionPreset,
  DetectedTextRegion,
  PdfAnnotation,
} from '../types/docflow';
import {
  hasNonWinAnsiChars,
  INDIC_FONT_FALLBACK,
} from './ocrLanguages';
import {
  endsWithNonTamilVirama,
  hasIndicOrCombiningChars,
  normalizeIndicText,
  startsWithIndicDependentMark,
} from './indicTextNormalize';
import { regionsToReadingOrderOutput } from './readingOrder';
import { getDocFlowNative } from '../types/docflowNative';

// Served as a static asset from public/ so Vite never injects /@vite/client (which references HTMLElement) into the Web Worker.
const rawWorkerPath = `${import.meta.env.BASE_URL}pdf.worker.min.mjs`;
pdfjsLib.GlobalWorkerOptions.workerSrc =
  typeof window !== 'undefined' && window.location?.href
    ? new URL(rawWorkerPath, window.location.href).href
    : rawWorkerPath;

export interface PdfInspectionResult {
  pageCount: number;
  thumbnailDataUrl: string;
  extractedText: string;
  nativeTextRegions: DetectedTextRegion[];
}

export interface SelectableTextSpan {
  id: string;
  str: string;
  leftNorm: number;
  topNorm: number;
  widthNorm: number;
  heightNorm: number;
  fontSizePt: number;
  angleDeg: number;
  fontFamily: 'Helvetica' | 'Times' | 'Courier';
  hasEOL: boolean;
}

export interface PdfPageLink {
  id: string;
  leftNorm: number;
  topNorm: number;
  widthNorm: number;
  heightNorm: number;
  url?: string;
  destPage?: number;
  title?: string;
}

function sanitizeSafeExternalUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const proto = parsed.protocol.toLowerCase();
    if (proto === 'https:' || proto === 'http:' || proto === 'mailto:' || proto === 'tel:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Extracts normalized selectable text spans and clickable PDF hyperlinks
 * (both external URLs and internal page destinations) for a page in viewing mode.
 * Works identically on native non-OCR PDFs across Desktop, Web, and Android WebView.
 */
export async function extractPageSelectableTextAndLinks(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  page: pdfjsLib.PDFPageProxy,
  effectiveRotation: number,
): Promise<{ spans: SelectableTextSpan[]; links: PdfPageLink[] }> {
  const vp1 = page.getViewport({ scale: 1.0, rotation: effectiveRotation });
  const pageW = Math.max(1, vp1.width);
  const pageH = Math.max(1, vp1.height);

  const spans: SelectableTextSpan[] = [];
  const links: PdfPageLink[] = [];

  try {
    const tc = await page.getTextContent();
    const styles = (tc.styles || {}) as Record<string, { fontFamily?: string }>;
    const rawSpans: SelectableTextSpan[] = [];

    for (let i = 0; i < tc.items.length; i++) {
      const item = tc.items[i];
      if (!('str' in item)) continue;
      const str = item.str;
      if (!str) continue;

      const tx = pdfjsLib.Util.transform(vp1.transform, item.transform);
      const fontHeightPt = Math.max(
        4,
        Math.hypot(tx[2], tx[3]) || Math.hypot(tx[0], tx[1]) || Math.abs(item.height || 10) || 10,
      );
      const angleRad = Math.atan2(tx[1], tx[0]);
      const angleDeg = (angleRad * 180) / Math.PI;
      const widthPt = Math.max(0, Math.abs(item.width || 0));

      const leftNorm = tx[4] / pageW;
      const topNorm = (tx[5] - fontHeightPt * 0.88) / pageH;
      const widthNorm = widthPt > 0 ? widthPt / pageW : Math.min(1, (str.length * fontHeightPt * 0.5) / pageW);
      const heightNorm = (fontHeightPt * 1.15) / pageH;

      if (leftNorm > 1.05 || topNorm > 1.05 || leftNorm + widthNorm < -0.05 || topNorm + heightNorm < -0.05) {
        continue;
      }

      const styleFont = styles[item.fontName]?.fontFamily || item.fontName || '';
      rawSpans.push({
        id: `sp_${i}`,
        str,
        leftNorm: Math.max(0, Math.min(0.995, leftNorm)),
        topNorm: Math.max(0, Math.min(0.995, topNorm)),
        widthNorm: Math.max(0.002, Math.min(1, widthNorm)),
        heightNorm: Math.max(0.005, Math.min(0.4, heightNorm)),
        fontSizePt: fontHeightPt,
        angleDeg: Math.abs(angleDeg) < 1.5 ? 0 : angleDeg,
        fontFamily: mapFontName(styleFont),
        hasEOL: Boolean(item.hasEOL),
      });
    }

    // Sort spans in natural visual reading order (top-to-bottom, left-to-right per line)
    // so dragging across text on Web/Android copies coherent sentences.
    rawSpans.sort((a, b) => {
      const tol = Math.max(a.heightNorm, b.heightNorm) * 0.45;
      if (Math.abs(a.topNorm - b.topNorm) > tol) {
        return a.topNorm - b.topNorm;
      }
      return a.leftNorm - b.leftNorm;
    });

    for (let i = 0; i < rawSpans.length; i++) {
      const cur = rawSpans[i];
      const next = rawSpans[i + 1];
      let text = cur.str;
      if (next && !/\s$/.test(text) && !/^\s/.test(next.str)) {
        const sameLine = Math.abs(next.topNorm - cur.topNorm) <= Math.max(cur.heightNorm, next.heightNorm) * 0.45;
        if (sameLine) {
          const gapNorm = next.leftNorm - (cur.leftNorm + cur.widthNorm);
          const spaceThreshold = (cur.fontSizePt * 0.18) / pageW;
          if (gapNorm > spaceThreshold) {
            text += ' ';
          }
        } else {
          text += '\n';
        }
      } else if (cur.hasEOL && !/\n$/.test(text)) {
        text += '\n';
      }
      spans.push({ ...cur, str: text });
    }
  } catch {
    // Ignore malformed text streams cleanly
  }

  try {
    const anns = await page.getAnnotations({ intent: 'display' });
    for (let i = 0; i < anns.length; i++) {
      const ann = anns[i] as {
        subtype?: string;
        rect?: number[];
        url?: string;
        unsafeUrl?: string;
        dest?: unknown;
        title?: string;
      };
      if (ann.subtype !== 'Link' || !Array.isArray(ann.rect) || ann.rect.length < 4) continue;

      const [vx1, vy1] = vp1.convertToViewportPoint(ann.rect[0], ann.rect[1]);
      const [vx2, vy2] = vp1.convertToViewportPoint(ann.rect[2], ann.rect[3]);
      const minX = Math.min(vx1, vx2);
      const maxX = Math.max(vx1, vx2);
      const minY = Math.min(vy1, vy2);
      const maxY = Math.max(vy1, vy2);
      const leftNorm = Math.max(0, Math.min(1, minX / pageW));
      const topNorm = Math.max(0, Math.min(1, minY / pageH));
      const widthNorm = Math.max(0.004, Math.min(1 - leftNorm, (maxX - minX) / pageW));
      const heightNorm = Math.max(0.004, Math.min(1 - topNorm, (maxY - minY) / pageH));

      const safeUrl = sanitizeSafeExternalUrl(ann.url || ann.unsafeUrl);
      if (safeUrl) {
        links.push({
          id: `lnk_${i}`,
          leftNorm,
          topNorm,
          widthNorm,
          heightNorm,
          url: safeUrl,
          title: ann.title || safeUrl,
        });
        continue;
      }

      if (ann.dest) {
        try {
          const explicit =
            typeof ann.dest === 'string'
              ? await pdfDoc.getDestination(ann.dest)
              : Array.isArray(ann.dest)
                ? ann.dest
                : null;
          if (Array.isArray(explicit) && explicit.length > 0 && explicit[0] != null) {
            let destPage = 0;
            if (typeof explicit[0] === 'number') {
              destPage = explicit[0] + 1;
            } else if (typeof explicit[0] === 'object') {
              const idx = await pdfDoc.getPageIndex(explicit[0] as Parameters<typeof pdfDoc.getPageIndex>[0]);
              destPage = idx + 1;
            }
            if (destPage >= 1 && destPage <= pdfDoc.numPages) {
              links.push({
                id: `lnk_${i}`,
                leftNorm,
                topNorm,
                widthNorm,
                heightNorm,
                destPage,
                title: `Go to page ${destPage}`,
              });
            }
          }
        } catch {
          // Ignore unresolvable internal destination
        }
      }
    }
  } catch {
    // Ignore annotation parse failures
  }

  // Also auto-detect plain-text https:// / http:// URLs when no explicit PDF /Link annotation covers them
  const urlRegex = /\bhttps?:\/\/[^\s<>"')\]}]+/i;
  for (let i = 0; i < spans.length; i++) {
    const sp = spans[i];
    const m = sp.str.match(urlRegex);
    if (!m) continue;
    const cleaned = m[0].replace(/[.,;:!?]+$/, '');
    const safeUrl = sanitizeSafeExternalUrl(cleaned);
    if (!safeUrl) continue;
    const overlapsExisting = links.some((lnk) => {
      const ix = Math.max(0, Math.min(sp.leftNorm + sp.widthNorm, lnk.leftNorm + lnk.widthNorm) - Math.max(sp.leftNorm, lnk.leftNorm));
      const iy = Math.max(0, Math.min(sp.topNorm + sp.heightNorm, lnk.topNorm + lnk.heightNorm) - Math.max(sp.topNorm, lnk.topNorm));
      return ix * iy > 0;
    });
    if (overlapsExisting) continue;
    links.push({
      id: `autolnk_${i}`,
      leftNorm: sp.leftNorm,
      topNorm: sp.topNorm,
      widthNorm: sp.widthNorm,
      heightNorm: sp.heightNorm,
      url: safeUrl,
      title: safeUrl,
    });
  }

  return { spans, links };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Saves any PDFDocument in strict compliance with ISO 32000-2 (PDF 2.0):
 * - Header `%PDF-2.0` (exact 8-byte replacement preserving compressed /XRef byte offsets)
 * - Document Catalog `/Version /2.0` (Clause 7.7.2)
 * - Compressed Object Streams `/ObjStm` & Cross-Reference Streams `/XRef` (Clause 7.5.7 / 7.5.8)
 * - Uncompressed UTF-8 XMP Metadata Stream (`/Type /Metadata`, `/Subtype /XML`) (Clause 14.3.2)
 * - `/ViewerPreferences << /DisplayDocTitle true >>` & `/Lang` accessibility tag (Clauses 12.2 & 14.9.2)
 */
export async function saveAsPdf20(
  pdfDoc: PDFDocument,
  opts?: {
    title?: string;
    lang?: string;
    addDefaultPage?: boolean;
  },
): Promise<Uint8Array> {
  const nowIso = new Date().toISOString();
  const producer = '123PDFWORLD (ISO 32000-2 / PDF 2.0)';
  const creator = '123PDFWORLD PDF 2.0 Engine';

  if (opts?.title !== undefined) {
    pdfDoc.setTitle(opts.title);
  }
  const existingTitle = (pdfDoc.getTitle() || opts?.title || 'Document').trim() || 'Document';
  pdfDoc.setProducer(producer);
  pdfDoc.setCreator(creator);
  pdfDoc.setModificationDate(new Date());

  // Clause 7.7.2: Catalog /Version /2.0
  pdfDoc.catalog.set(PDFName.of('Version'), PDFName.of('2.0'));

  // Clause 14.9.2: Document natural language identifier
  if (!pdfDoc.catalog.has(PDFName.of('Lang'))) {
    pdfDoc.catalog.set(PDFName.of('Lang'), PDFString.of(opts?.lang || 'en-US'));
  }

  // Clause 12.2: ViewerPreferences DisplayDocTitle
  try {
    const existingVp = pdfDoc.catalog.lookup(PDFName.of('ViewerPreferences'));
    if (existingVp instanceof PDFDict) {
      existingVp.set(PDFName.of('DisplayDocTitle'), PDFBool.True);
    } else {
      const vpDict = pdfDoc.context.obj({ DisplayDocTitle: true });
      pdfDoc.catalog.set(PDFName.of('ViewerPreferences'), vpDict);
    }
  } catch {
    // Non-fatal if existing dictionary is unusual
  }

  // Clause 14.3.2: Embed uncompressed UTF-8 XMP Metadata Stream in Document Catalog
  try {
    const xmpXml = [
      '<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>',
      '<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="123PDFWORLD ISO 32000-2 Engine">',
      '  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">',
      '    <rdf:Description rdf:about=""',
      '      xmlns:dc="http://purl.org/dc/elements/1.1/"',
      '      xmlns:pdf="http://ns.adobe.com/pdf/1.3/"',
      '      xmlns:xmp="http://ns.adobe.com/xap/1.0/">',
      '      <dc:format>application/pdf</dc:format>',
      `      <dc:title><rdf:Alt><rdf:li xml:lang="x-default">${escapeXml(existingTitle)}</rdf:li></rdf:Alt></dc:title>`,
      `      <pdf:Producer>${escapeXml(producer)}</pdf:Producer>`,
      '      <pdf:PDFVersion>2.0</pdf:PDFVersion>',
      `      <xmp:CreatorTool>${escapeXml(creator)}</xmp:CreatorTool>`,
      `      <xmp:ModifyDate>${escapeXml(nowIso)}</xmp:ModifyDate>`,
      `      <xmp:MetadataDate>${escapeXml(nowIso)}</xmp:MetadataDate>`,
      '    </rdf:Description>',
      '  </rdf:RDF>',
      '</x:xmpmeta>',
      '<?xpacket end="w"?>',
    ].join('\n');
    const xmpBytes = new TextEncoder().encode(xmpXml);
    const metaStream = pdfDoc.context.stream(xmpBytes, {
      Type: 'Metadata',
      Subtype: 'XML',
    });
    const metaRef = pdfDoc.context.register(metaStream);
    pdfDoc.catalog.set(PDFName.of('Metadata'), metaRef);
  } catch {
    // Continue even if XMP attachment encounters an edge case
  }

  const saved = await pdfDoc.save({
    useObjectStreams: true,
    ...(opts?.addDefaultPage !== undefined ? { addDefaultPage: opts.addDefaultPage } : {}),
  });

  // Upgrade 8-byte header `%PDF-1.x` -> `%PDF-2.0` in-place (exact same byte length keeps /XRef offsets intact)
  if (
    saved.length >= 8 &&
    saved[0] === 0x25 && // %
    saved[1] === 0x50 && // P
    saved[2] === 0x44 && // D
    saved[3] === 0x46 && // F
    saved[4] === 0x2d && // -
    saved[6] === 0x2e // .
  ) {
    saved[5] = 0x32; // '2'
    saved[7] = 0x30; // '0'
  }

  return saved;
}

function hexToRgb01(hex?: string): { r: number; g: number; b: number } {
  if (!hex || !/^#?[0-9a-fA-F]{6}$/.test(hex)) {
    return { r: 0.08, g: 0.1, b: 0.14 };
  }
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return { r, g, b };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function mapFontName(rawFont: string): 'Helvetica' | 'Times' | 'Courier' {
  const lower = rawFont.toLowerCase();
  if (
    lower.includes('times') ||
    lower.includes('serif') ||
    lower.includes('georgia') ||
    lower.includes('garamond') ||
    lower.includes('cambria') ||
    lower.includes('palatino') ||
    lower.includes('minion') ||
    lower.includes('century')
  ) {
    return 'Times';
  }
  if (
    lower.includes('courier') ||
    lower.includes('mono') ||
    lower.includes('consolas') ||
    lower.includes('menlo') ||
    lower.includes('monaco') ||
    lower.includes('typewriter')
  ) {
    return 'Courier';
  }
  return 'Helvetica';
}

function sanitizeWinAnsiText(text: string): string {
  return text
    .replace(/\u00A0/g, ' ')
    .replace(/[\u2018\u2019\u201A]/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/\u2013/g, '-')
    .replace(/\u2014/g, '--')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '*')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, ' ');
}

function getCanvasFontStack(fontFamily?: 'Helvetica' | 'Times' | 'Courier'): string {
  if (fontFamily === 'Times') {
    return `${INDIC_FONT_FALLBACK}, "Times New Roman", Georgia, serif`;
  }
  if (fontFamily === 'Courier') {
    return `${INDIC_FONT_FALLBACK}, "Courier New", Courier, monospace`;
  }
  return `${INDIC_FONT_FALLBACK}, Helvetica, Arial, sans-serif`;
}

async function renderUnicodeLinesToPng(
  lines: string[],
  fontSizePt: number,
  fontFamily: 'Helvetica' | 'Times' | 'Courier' | undefined,
  bold: boolean,
  italic: boolean,
  colorHex: string,
  maxWidthPt?: number,
): Promise<{
  bytes: Uint8Array;
  widthPt: number;
  heightPt: number;
  padXPt: number;
  baselineFromTopPt: number;
  effectiveFontSizePt: number;
} | null> {
  if (typeof document === 'undefined' || lines.length === 0) return null;
  if ('fonts' in document && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font wait errors
    }
  }

  const stack = getCanvasFontStack(fontFamily);
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) return null;

  let effectiveFontSizePt = fontSizePt;
  const setMeasureFont = (sz: number) => {
    mCtx.font = `${italic ? 'italic ' : ''}${bold ? '700 ' : '400 '}${sz}px ${stack}`;
  };
  setMeasureFont(effectiveFontSizePt);

  const longestLineW = Math.max(...lines.map((l) => mCtx.measureText(l).width), 8);
  if (maxWidthPt && lines.length === 1 && longestLineW > maxWidthPt && longestLineW > 0) {
    effectiveFontSizePt = Math.max(6, fontSizePt * (maxWidthPt / longestLineW));
    setMeasureFont(effectiveFontSizePt);
  }

  const finalMaxLineW = Math.max(...lines.map((l) => mCtx.measureText(l).width), 8);
  const padXPt = Math.max(2, effectiveFontSizePt * 0.15);
  const padTopPt = Math.max(2, effectiveFontSizePt * 0.35);
  const padBottomPt = Math.max(3, effectiveFontSizePt * 0.45);
  const ascentPt = effectiveFontSizePt * 0.85;
  const lineHeightPt = effectiveFontSizePt * 1.24;

  const widthPt = Math.max(8, finalMaxLineW + padXPt * 2);
  const heightPt = Math.max(
    effectiveFontSizePt * 1.4,
    padTopPt + ascentPt + (lines.length - 1) * lineHeightPt + padBottomPt,
  );

  const scale = 4; // 288 DPI crisp vector-like Indic glyphs
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(widthPt * scale));
  canvas.height = Math.max(1, Math.ceil(heightPt * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.scale(scale, scale);
  ctx.font = `${italic ? 'italic ' : ''}${bold ? '700 ' : '400 '}${effectiveFontSizePt}px ${stack}`;
  ctx.fillStyle = colorHex || '#111827';
  ctx.textBaseline = 'alphabetic';

  const baselineFromTopPt = padTopPt + ascentPt;
  lines.forEach((line, idx) => {
    if (!line) return;
    ctx.fillText(line, padXPt, baselineFromTopPt + idx * lineHeightPt);
  });

  const dataUrl = canvas.toDataURL('image/png');
  const { bytes } = dataUrlToUint8(dataUrl);
  return {
    bytes,
    widthPt,
    heightPt,
    padXPt,
    baselineFromTopPt,
    effectiveFontSizePt,
  };
}

export function makeRegionEditId(pageNumber: number, x: number, baselineY: number): string {
  const rx = Math.round(Math.max(0, Math.min(1, x)) * 10000);
  const ry = Math.round(Math.max(0, Math.min(1, baselineY)) * 10000);
  return `sejda_p${pageNumber}_${rx}_${ry}`;
}

export async function loadPdfJsDocument(
  bytes: Uint8Array,
  password?: string,
): Promise<pdfjsLib.PDFDocumentProxy> {
  const loadingTask = pdfjsLib.getDocument({
    data: bytes.slice(),
    useSystemFonts: true,
    ...(password !== undefined ? { password } : {}),
  });
  return loadingTask.promise;
}

export async function destroyPdfProxy(proxy: pdfjsLib.PDFDocumentProxy | null | undefined): Promise<void> {
  if (!proxy) return;
  const candidate = proxy as unknown as {
    destroyed?: boolean;
    destroy?: () => Promise<void>;
    cleanup?: (keepLoadedFonts?: boolean) => Promise<void>;
  };

  const retryDelays = [50, 120, 250, 400];
  for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
    if (candidate.destroyed) return;
    try {
      if (typeof candidate.destroy === 'function') {
        await candidate.destroy();
      } else if (typeof candidate.cleanup === 'function') {
        await candidate.cleanup();
      }
      return;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err ?? '');
      const isRenderingRace = /currently rendering|startCleanup/i.test(msg);
      if (isRenderingRace && attempt < retryDelays.length) {
        await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
        continue;
      }
      // Best-effort teardown: never surface unhandled rejection during unmount/document switch
      return;
    }
  }
}

interface ExtractedItem {
  str: string;
  xPt: number;
  endXPt: number;
  baselineYPt: number;
  topPt: number;
  bottomPt: number;
  fontSizePt: number;
  fontFamily: 'Helvetica' | 'Times' | 'Courier';
  cssFont: string;
  colorHex: string;
  hasExactColor: boolean;
  bold: boolean;
  italic: boolean;
  order: number;
  explicitSpaceBefore?: boolean;
}

function buildCssFontStack(
  fontFamily: 'Helvetica' | 'Times' | 'Courier',
  loadedName?: string,
  fallbackName?: string,
): string {
  const generic =
    fontFamily === 'Times'
      ? `${INDIC_FONT_FALLBACK}, "Times New Roman", Georgia, serif`
      : fontFamily === 'Courier'
        ? `${INDIC_FONT_FALLBACK}, "Courier New", Courier, monospace`
        : `${INDIC_FONT_FALLBACK}, Helvetica, Arial, sans-serif`;
  const parts: string[] = [];
  if (loadedName && /^[a-zA-Z0-9 _-]+$/.test(loadedName)) {
    parts.push(`"${loadedName}"`);
  }
  if (fallbackName && fallbackName !== 'sans-serif' && fallbackName !== 'serif' && fallbackName !== 'monospace') {
    parts.push(fallbackName);
  }
  parts.push(generic);
  return parts.join(', ');
}

function normalizeColorHexFromOp(fn: number, args: unknown[], OPS: typeof pdfjsLib.OPS): string | null {
  if (fn === OPS.setFillRGBColor && args.length >= 1) {
    if (typeof args[0] === 'string' && /^#[0-9a-fA-F]{6}$/.test(args[0])) {
      return args[0].toUpperCase();
    }
    if (args.length >= 3 && typeof args[0] === 'number' && typeof args[1] === 'number' && typeof args[2] === 'number') {
      const scale = args[0] <= 1 && args[1] <= 1 && args[2] <= 1 ? 255 : 1;
      return rgbToHex(args[0] * scale, args[1] * scale, args[2] * scale);
    }
  }
  if (fn === OPS.setFillGray && args.length >= 1 && typeof args[0] === 'number') {
    const v = args[0] <= 1 ? args[0] * 255 : args[0];
    return rgbToHex(v, v, v);
  }
  if (fn === OPS.setFillCMYKColor && args.length >= 4) {
    const [c, m, y, k] = args.map((v) => Number(v) || 0);
    const r = 255 * (1 - c) * (1 - k);
    const g = 255 * (1 - m) * (1 - k);
    const b = 255 * (1 - y) * (1 - k);
    return rgbToHex(r, g, b);
  }
  return null;
}

export async function extractPageTextRegions(
  page: pdfjsLib.PDFPageProxy,
  pageNumber: number,
): Promise<{ regions: DetectedTextRegion[]; lines: string[] }> {
  const vp = page.getViewport({ scale: 1.0 });

  // Populate page.commonObjs font descriptors & exact fill colors from operator list
  const fontColorMap = new Map<string, string>();
  const fontRunColors: string[] = [];
  try {
    const opList = await page.getOperatorList();
    const OPS = pdfjsLib.OPS;
    const colorStack: string[] = ['#111827'];
    let currentColor = '#111827';
    let currentFont = '';
    for (let i = 0; i < opList.fnArray.length; i++) {
      const fn = opList.fnArray[i];
      const args = (opList.argsArray[i] || []) as unknown[];
      if (fn === OPS.save) {
        colorStack.push(currentColor);
      } else if (fn === OPS.restore) {
        if (colorStack.length > 1) {
          currentColor = colorStack.pop() || '#111827';
        }
      } else if (fn === OPS.setFont && typeof args[0] === 'string') {
        currentFont = args[0];
      } else if (
        fn === OPS.setFillRGBColor ||
        fn === OPS.setFillGray ||
        fn === OPS.setFillCMYKColor
      ) {
        const hex = normalizeColorHexFromOp(fn, args, OPS);
        if (hex) currentColor = hex;
      } else if (
        fn === OPS.showText ||
        fn === OPS.showSpacedText ||
        fn === OPS.nextLineShowText ||
        fn === OPS.nextLineSetSpacingShowText
      ) {
        fontRunColors.push(currentColor);
        if (currentFont && !fontColorMap.has(currentFont)) {
          fontColorMap.set(currentFont, currentColor);
        }
      }
    }
  } catch {
    // Operator list is optional; fall back gracefully to textContent + canvas sampling
  }

  const textContent = await page.getTextContent();
  const styles = textContent.styles || {};

  const rawItems: ExtractedItem[] = [];
  let order = 0;
  let pendingExplicitSpace = false;
  let lastRawBaselineY = Number.NaN;

  for (const rawItem of textContent.items) {
    if (!('str' in rawItem)) continue;
    if (!rawItem.str || rawItem.str.trim().length === 0) {
      if (rawItem.str && /[ \t\u00A0]/.test(rawItem.str)) {
        pendingExplicitSpace = true;
      }
      if ('hasEOL' in rawItem && rawItem.hasEOL) {
        pendingExplicitSpace = false;
      }
      continue;
    }
    const item = rawItem;
    const tx = pdfjsLib.Util.transform(vp.transform, item.transform);
    // tx = [a, b, c, d, e, f] in top-down viewport points at scale=1.0
    const fontHeight = Math.hypot(tx[2], tx[3]) || Math.hypot(tx[0], tx[1]) || item.height || 11;
    const fontSizePt = Math.max(6, Math.min(72, Math.round(fontHeight * 10) / 10));

    const xPt = tx[4];
    const baselineYPt = tx[5];
    const explicitSpaceBefore =
      pendingExplicitSpace &&
      Number.isFinite(lastRawBaselineY) &&
      Math.abs(baselineYPt - lastRawBaselineY) <= Math.max(4, fontSizePt * 0.65);
    pendingExplicitSpace = Boolean('hasEOL' in item && item.hasEOL) ? false : false;
    lastRawBaselineY = baselineYPt;
    const itemW =
      typeof item.width === 'number' && item.width > 0
        ? item.width
        : Math.max(fontSizePt * 0.4, fontSizePt * item.str.length * 0.52);

    const ascent = fontSizePt * 0.85;
    const descent = fontSizePt * 0.24;
    const topPt = Math.max(0, baselineYPt - ascent);
    const bottomPt = Math.min(vp.height, baselineYPt + descent);

    if (xPt > vp.width || xPt + itemW < 0 || bottomPt < 0 || topPt > vp.height) {
      continue;
    }

    const styleInfo = styles[item.fontName] || { fontFamily: 'sans-serif' };
    // Inspect populated FontFaceObject on page.commonObjs for real bold/italic/family info
    type PdfFontFaceMeta = {
      name?: string;
      loadedName?: string;
      fallbackName?: string;
      bold?: boolean;
      black?: boolean;
      italic?: boolean;
      cssFontInfo?: { fontFamily?: string };
      systemFontInfo?: { css?: string };
    };
    let fontObj: PdfFontFaceMeta | null = null;
    try {
      if (page.commonObjs && typeof page.commonObjs.has === 'function' && page.commonObjs.has(item.fontName)) {
        fontObj = page.commonObjs.get(item.fontName) as PdfFontFaceMeta | null;
      }
    } catch {
      fontObj = null;
    }

    const fontDescriptorStr = [
      item.fontName || '',
      styleInfo.fontFamily || '',
      fontObj?.name || '',
      fontObj?.fallbackName || '',
      fontObj?.cssFontInfo?.fontFamily || '',
      fontObj?.systemFontInfo?.css || '',
    ].join(' ');

    // Detect synthetic oblique/italic skew in text transform matrix
    const obliqueSkew = Math.abs(tx[3]) > 0.1 ? Math.abs(tx[2]) / Math.abs(tx[3]) > 0.08 : false;

    const bold =
      Boolean(fontObj?.bold) ||
      Boolean(fontObj?.black) ||
      /bold|black|heavy|semibold|demi|700|800|900|[-_]bd\b|[-_]b\b/i.test(fontDescriptorStr);
    const italic =
      Boolean(fontObj?.italic) ||
      obliqueSkew ||
      /italic|oblique|slant|[-_]it\b|[-_]i\b/i.test(fontDescriptorStr);

    const mappedFamily = mapFontName(fontDescriptorStr);
    const cssFont = buildCssFontStack(mappedFamily, fontObj?.loadedName, fontObj?.fallbackName);
    const opColor = fontRunColors[order] || fontColorMap.get(item.fontName) || '';

    rawItems.push({
      str: item.str,
      xPt: Math.max(0, xPt),
      endXPt: Math.min(vp.width, xPt + itemW),
      baselineYPt: Math.max(0, Math.min(vp.height, baselineYPt)),
      topPt,
      bottomPt,
      fontSizePt,
      fontFamily: mappedFamily,
      cssFont,
      colorHex: opColor || '#111827',
      hasExactColor: Boolean(opColor),
      bold,
      italic,
      order: order++,
      explicitSpaceBefore,
    });
  }

  // Deduplicate occluded text painted earlier underneath a newer replacement at the exact same spot
  // (Critical for re-editing already-flattened PDFs without merging old + new text!)
  // Skip Indic/combining glyphs so overlapping vowel signs (matras) & anusvaras are never dropped.
  const visibleItems: ExtractedItem[] = [];
  for (let i = 0; i < rawItems.length; i++) {
    const curr = rawItems[i];
    const currHasIndic = hasIndicOrCombiningChars(curr.str);
    let occludedByLater = false;
    for (let j = i + 1; j < rawItems.length; j++) {
      const later = rawItems[j];
      if (currHasIndic || hasIndicOrCombiningChars(later.str)) {
        // Only deduplicate exact identical multi-character Indic runs at the same position
        if (curr.str.trim() !== later.str.trim() || curr.str.trim().length < 2) {
          continue;
        }
      }
      const yDist = Math.abs(later.baselineYPt - curr.baselineYPt);
      const yTol = Math.max(2.5, Math.min(curr.fontSizePt, later.fontSizePt) * 0.48);
      if (yDist > yTol) continue;
      const overlap = Math.min(curr.endXPt, later.endXPt) - Math.max(curr.xPt, later.xPt);
      const minW = Math.max(1, Math.min(curr.endXPt - curr.xPt, later.endXPt - later.xPt));
      if (overlap / minW > 0.45) {
        occludedByLater = true;
        break;
      }
    }
    if (!occludedByLater) {
      visibleItems.push(curr);
    }
  }

  // Group into same-baseline rows
  interface LineBucket {
    baselineYPt: number;
    avgFontSizePt: number;
    items: ExtractedItem[];
  }
  const buckets: LineBucket[] = [];

  for (const entry of visibleItems) {
    const existingBucket = buckets.find((b) => {
      const tol = Math.max(2.0, Math.min(b.avgFontSizePt, entry.fontSizePt) * 0.3);
      return Math.abs(b.baselineYPt - entry.baselineYPt) <= tol;
    });
    if (existingBucket) {
      existingBucket.items.push(entry);
      const n = existingBucket.items.length;
      existingBucket.baselineYPt =
        (existingBucket.baselineYPt * (n - 1) + entry.baselineYPt) / n;
      existingBucket.avgFontSizePt =
        (existingBucket.avgFontSizePt * (n - 1) + entry.fontSizePt) / n;
    } else {
      buckets.push({
        baselineYPt: entry.baselineYPt,
        avgFontSizePt: entry.fontSizePt,
        items: [entry],
      });
    }
  }

  buckets.sort((a, b) => a.baselineYPt - b.baselineYPt);

  const lines: string[] = [];
  const regions: DetectedTextRegion[] = [];
  const usedIds = new Set<string>();

  for (const bucket of buckets) {
    const bucketHasIndic = bucket.items.some((it) => hasIndicOrCombiningChars(it.str));
    if (!bucketHasIndic) {
      bucket.items.sort((a, b) => a.xPt - b.xPt);
    } else {
      // Preserve logical PDF stream order inside overlapping/adjacent Indic glyph clusters
      // so pre-base matras (ि, ெ, ே, ை) and above/below marks stay attached to their consonant
      bucket.items.sort((a, b) => {
        const tol = Math.max(a.fontSizePt, b.fontSizePt) * 0.55;
        if (Math.abs(a.xPt - b.xPt) <= tol) {
          return a.order - b.order;
        }
        return a.xPt - b.xPt;
      });
    }

    // Split horizontal row into cohesive editable segments (prevent merging across columns)
    const segments: ExtractedItem[][] = [];
    const segmentMaxEndX: number[] = [];
    for (const it of bucket.items) {
      const lastSeg = segments[segments.length - 1];
      if (!lastSeg) {
        segments.push([it]);
        segmentMaxEndX.push(it.endXPt);
        continue;
      }
      const prev = lastSeg[lastSeg.length - 1];
      const prevMaxEndX = segmentMaxEndX[segmentMaxEndX.length - 1];
      const gap = it.xPt - prevMaxEndX;
      const avgFont = (prev.fontSizePt + it.fontSizePt) / 2;
      const fontDiff = Math.abs(prev.fontSizePt - it.fontSizePt) / Math.max(1, avgFont);
      const mustStayAttached =
        startsWithIndicDependentMark(it.str) || endsWithNonTamilVirama(prev.str);

      const shouldSplit =
        !mustStayAttached &&
        (gap > avgFont * 1.05 ||
          fontDiff > 0.18 ||
          prev.bold !== it.bold ||
          prev.italic !== it.italic ||
          prev.fontFamily !== it.fontFamily ||
          (prev.hasExactColor && it.hasExactColor && prev.colorHex !== it.colorHex));

      if (shouldSplit) {
        segments.push([it]);
        segmentMaxEndX.push(it.endXPt);
      } else {
        lastSeg.push(it);
        segmentMaxEndX[segmentMaxEndX.length - 1] = Math.max(prevMaxEndX, it.endXPt);
      }
    }

    // Build segment geometry & exact per-character X boundaries (charEnds)
    const builtSegments = segments
      .map((seg) => {
        const chars: Array<{ ch: string; x0: number; x1: number }> = [];
        let runningMaxEndX = seg[0]?.endXPt ?? 0;
        for (let k = 0; k < seg.length; k++) {
          const curr = seg[k];
          if (k > 0) {
            const prev = seg[k - 1];
            const gap = curr.xPt - runningMaxEndX;
            const avgFont = (prev.fontSizePt + curr.fontSizePt) / 2;
            const prevEndsSpace = chars.length > 0 && /\s/.test(chars[chars.length - 1].ch);
            const currStartsSpace = /^\s/.test(curr.str);
            const isCombinerJoin =
              startsWithIndicDependentMark(curr.str) || endsWithNonTamilVirama(prev.str);
            const indicPair =
              hasIndicOrCombiningChars(prev.str) || hasIndicOrCombiningChars(curr.str);
            const gapThreshold = indicPair ? avgFont * 0.24 : avgFont * 0.16;
            if (
              !isCombinerJoin &&
              !prevEndsSpace &&
              !currStartsSpace &&
              (curr.explicitSpaceBefore || gap > gapThreshold)
            ) {
              chars.push({ ch: ' ', x0: runningMaxEndX, x1: Math.max(runningMaxEndX, curr.xPt) });
            }
          }
          runningMaxEndX = Math.max(runningMaxEndX, curr.endXPt);
          const strLen = Math.max(1, curr.str.length);
          const spanW = Math.max(0, curr.endXPt - curr.xPt);
          const charW = spanW / strLen;
          for (let cIdx = 0; cIdx < curr.str.length; cIdx++) {
            chars.push({
              ch: curr.str[cIdx],
              x0: curr.xPt + charW * cIdx,
              x1: curr.xPt + charW * (cIdx + 1),
            });
          }
        }

        // Collapse duplicate spaces & trim leading/trailing whitespace while preserving exact glyph edges
        const collapsed: Array<{ ch: string; x0: number; x1: number }> = [];
        for (const entry of chars) {
          const isSpace = entry.ch === ' ' || entry.ch === '\t';
          if (isSpace) {
            if (collapsed.length === 0 || collapsed[collapsed.length - 1].ch === ' ') continue;
            collapsed.push({ ch: ' ', x0: entry.x0, x1: entry.x1 });
          } else {
            collapsed.push(entry);
          }
        }
        while (collapsed.length > 0 && collapsed[collapsed.length - 1].ch === ' ') {
          collapsed.pop();
        }

        const rawCleanedText = collapsed.map((c) => c.ch).join('');
        const cleanedText = normalizeIndicText(rawCleanedText);
        if (!cleanedText) return null;

        const minXPt = Math.min(...seg.map((s) => s.xPt));
        const maxXPt = Math.max(...seg.map((s) => s.endXPt));
        const charEndsPt: number[] =
          cleanedText.length === collapsed.length
            ? [collapsed[0].x0, ...collapsed.map((c) => c.x1)]
            : Array.from(
                { length: cleanedText.length + 1 },
                (_, idx) => minXPt + ((maxXPt - minXPt) * idx) / Math.max(1, cleanedText.length),
              );

        const minTopPt = Math.min(...seg.map((s) => s.topPt));
        const maxBottomPt = Math.max(...seg.map((s) => s.bottomPt));
        const avgBaselinePt =
          seg.reduce((acc, s) => acc + s.baselineYPt, 0) / seg.length;

        let dominant = seg[0];
        let maxChars = 0;
        for (const s of seg) {
          const len = s.str.trim().length;
          if (len > maxChars) {
            maxChars = len;
            dominant = s;
          }
        }

        return {
          text: cleanedText,
          minXPt,
          maxXPt,
          charEndsPt,
          minTopPt,
          maxBottomPt,
          avgBaselinePt,
          dominant,
        };
      })
      .filter((s): s is NonNullable<typeof s> => s !== null);

    builtSegments.forEach((seg, segIdx) => {
      lines.push(seg.text);
      const nextSeg = builtSegments[segIdx + 1];
      const xNorm = Math.max(0, Math.min(0.99, seg.minXPt / vp.width));
      const yNorm = Math.max(0, Math.min(0.99, seg.minTopPt / vp.height));
      const wNorm = Math.max(0.008, Math.min(1 - xNorm, (seg.maxXPt - seg.minXPt) / vp.width));
      const hNorm = Math.max(0.01, Math.min(1 - yNorm, (seg.maxBottomPt - seg.minTopPt) / vp.height));
      const baselineYNorm = Math.max(0, Math.min(0.995, seg.avgBaselinePt / vp.height));
      const charEnds = seg.charEndsPt.map((x) => Math.max(0, Math.min(1, x / vp.width)));

      const availableRightPt = nextSeg ? Math.max(seg.maxXPt, nextSeg.minXPt - 6) : vp.width * 0.96;
      const maxWidthNorm = Math.max(wNorm, Math.min(1 - xNorm, (availableRightPt - seg.minXPt) / vp.width));

      let regionId = makeRegionEditId(pageNumber, xNorm, baselineYNorm);
      if (usedIds.has(regionId)) {
        regionId = `${regionId}_${segIdx}`;
      }
      usedIds.add(regionId);

      regions.push({
        id: regionId,
        pageNumber,
        text: seg.text,
        x: xNorm,
        y: yNorm,
        width: wNorm,
        height: hNorm,
        baselineY: baselineYNorm,
        maxWidth: maxWidthNorm,
        charEnds,
        cssFont: seg.dominant.cssFont,
        hasExactColor: seg.dominant.hasExactColor,
        fontSizePt: seg.dominant.fontSizePt,
        colorHex: seg.dominant.colorHex,
        bgHex: '#FFFFFF',
        fontFamily: seg.dominant.fontFamily,
        bold: seg.dominant.bold,
        italic: seg.dominant.italic,
      });
    });
  }

  if (regions.length > 0) {
    const ordered = regionsToReadingOrderOutput(regions);
    return {
      regions: ordered.orderedRegions,
      lines: ordered.lines.length > 0 ? ordered.lines : lines,
    };
  }

  return { regions, lines };
}

/**
 * Samples actual background color (around the perimeter) and foreground text ink color
 * (highest-contrast pixels inside the text bounding box) from a rendered PDF page canvas.
 */
export function sampleRegionColorsFromCanvas(
  canvas: HTMLCanvasElement,
  regions: DetectedTextRegion[],
): DetectedTextRegion[] {
  if (!regions.length || canvas.width < 2 || canvas.height < 2) return regions;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return regions;

  let imgData: ImageData;
  try {
    imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  } catch {
    return regions;
  }

  const { data, width: cw, height: ch } = imgData;

  const getPixel = (px: number, py: number): [number, number, number] => {
    const cx = Math.max(0, Math.min(cw - 1, Math.round(px)));
    const cy = Math.max(0, Math.min(ch - 1, Math.round(py)));
    const off = (cy * cw + cx) * 4;
    return [data[off], data[off + 1], data[off + 2]];
  };

  const colorDistSq = (a: [number, number, number], b: [number, number, number]) =>
    (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

  return regions.map((reg) => {
    const x0 = Math.floor(reg.x * cw);
    const y0 = Math.floor(reg.y * ch);
    const x1 = Math.ceil((reg.x + reg.width) * cw);
    const y1 = Math.ceil((reg.y + reg.height) * ch);
    const rw = Math.max(2, x1 - x0);
    const rh = Math.max(2, y1 - y0);

    // 1. Sample perimeter pixels just outside the text box to find true paper/cell background
    const bgSamples: Array<[number, number, number]> = [];
    const steps = 10;
    for (let i = 0; i <= steps; i++) {
      const sx = x0 + (rw * i) / steps;
      bgSamples.push(getPixel(sx, y0 - 2));
      bgSamples.push(getPixel(sx, y1 + 2));
    }
    bgSamples.push(getPixel(x0 - 2, y0 + rh * 0.5));
    bgSamples.push(getPixel(x1 + 2, y0 + rh * 0.5));
    bgSamples.push(getPixel(x0 - 2, y0 - 2));
    bgSamples.push(getPixel(x1 + 2, y1 + 2));

    // Median RGB (robust against table gridlines or stray neighbor pixels)
    const rs = bgSamples.map((p) => p[0]).sort((a, b) => a - b);
    const gs = bgSamples.map((p) => p[1]).sort((a, b) => a - b);
    const bs = bgSamples.map((p) => p[2]).sort((a, b) => a - b);
    const mid = Math.floor(bgSamples.length / 2);
    const bgRgb: [number, number, number] = [rs[mid], gs[mid], bs[mid]];
    const bgHex = rgbToHex(bgRgb[0], bgRgb[1], bgRgb[2]);

    // 2. Sample interior pixels and take median of highest-contrast ink pixels
    const fgCandidates: Array<{ rgb: [number, number, number]; dist: number }> = [];
    const stepX = Math.max(1, Math.floor(rw / 24));
    const stepY = Math.max(1, Math.floor(rh / 12));
    for (let py = y0 + 1; py < y1 - 1; py += stepY) {
      for (let px = x0 + 1; px < x1 - 1; px += stepX) {
        const pxRgb = getPixel(px, py);
        const dist = colorDistSq(pxRgb, bgRgb);
        if (dist > 900) {
          fgCandidates.push({ rgb: pxRgb, dist });
        }
      }
    }

    let colorHex = reg.colorHex;
    if (!reg.hasExactColor) {
      if (fgCandidates.length >= 3) {
        fgCandidates.sort((a, b) => b.dist - a.dist);
        const topSlice = fgCandidates.slice(0, Math.max(3, Math.floor(fgCandidates.length * 0.25)));
        const fr = topSlice.map((p) => p.rgb[0]).sort((a, b) => a - b);
        const fg = topSlice.map((p) => p.rgb[1]).sort((a, b) => a - b);
        const fb = topSlice.map((p) => p.rgb[2]).sort((a, b) => a - b);
        const fMid = Math.floor(topSlice.length / 2);
        colorHex = rgbToHex(fr[fMid], fg[fMid], fb[fMid]);
      } else {
        const lum = 0.299 * bgRgb[0] + 0.587 * bgRgb[1] + 0.114 * bgRgb[2];
        colorHex = lum < 128 ? '#FFFFFF' : '#111827';
      }
    }

    return {
      ...reg,
      bgHex,
      colorHex,
    };
  });
}

export interface DifferentialEditPlan {
  isDifferential: boolean;
  preservePrefixLen: number;
  needsMask: boolean;
  maskX: number;
  maskY: number;
  maskW: number;
  maskH: number;
  drawX: number;
  drawText: string;
  availableDrawWidth: number;
}

/**
 * Computes a Sejda-style differential edit plan:
 * - "View Statement" -> "View Statements": leaves "View Statement" untouched (needsMask=false) and draws ONLY "s" right beside it.
 * - "View Statement" -> "View Report": leaves "View " untouched, masks ONLY "Statement", and draws ONLY "Report" at the exact boundary.
 * - Style changes (font/size/bold/italic/color) replace the full span cleanly.
 */
export function computeDifferentialEdit(ann: PdfAnnotation): DifferentialEditPlan {
  const origText = ann.origText ?? '';
  const newText = ann.text ?? '';
  const origX = ann.origX ?? ann.x;
  const origY = ann.origY ?? ann.y;
  const origW = ann.origWidth ?? ann.width;
  const origH = ann.origHeight ?? ann.height;
  const maxRight = Math.min(0.98, origX + Math.max(origW, ann.maxWidth ?? origW));

  const styleChanged =
    (ann.origFontFamily !== undefined && ann.fontFamily !== ann.origFontFamily) ||
    (ann.origFontSize !== undefined &&
      Math.abs((ann.fontSize ?? ann.origFontSize) - ann.origFontSize) >= 0.2) ||
    (ann.origBold !== undefined && Boolean(ann.bold) !== Boolean(ann.origBold)) ||
    (ann.origItalic !== undefined && Boolean(ann.italic) !== Boolean(ann.origItalic)) ||
    (ann.origColor !== undefined &&
      (ann.color || ann.origColor).toUpperCase() !== ann.origColor.toUpperCase());

  const hasMoved =
    (ann.origX !== undefined && Math.abs(ann.x - ann.origX) > 0.0015) ||
    (ann.origY !== undefined && Math.abs(ann.y - ann.origY) > 0.0015);

  if (hasMoved) {
    return {
      isDifferential: false,
      preservePrefixLen: 0,
      needsMask: Boolean(origText),
      maskX: origX,
      maskY: origY,
      maskW: origW,
      maskH: origH,
      drawX: ann.x,
      drawText: newText,
      availableDrawWidth: Math.max(origW, Math.max(0.08, 0.98 - ann.x)),
    };
  }

  if (!origText || styleChanged || newText.includes('\n') || /[^\x00-\x7F]/.test(origText) || /[^\x00-\x7F]/.test(newText)) {
    return {
      isDifferential: false,
      preservePrefixLen: 0,
      needsMask: true,
      maskX: origX,
      maskY: origY,
      maskW: origW,
      maskH: origH,
      drawX: origX,
      drawText: newText,
      availableDrawWidth: Math.max(origW, maxRight - origX),
    };
  }

  // Exact longest common prefix between original PDF text and edited text
  let prefixLen = 0;
  const maxPrefix = Math.min(origText.length, newText.length);
  while (prefixLen < maxPrefix && origText[prefixLen] === newText[prefixLen]) {
    prefixLen++;
  }

  const getCharEdgeX = (charIndex: number): number => {
    if (ann.charEnds && ann.charEnds.length === origText.length + 1) {
      return ann.charEnds[Math.max(0, Math.min(origText.length, charIndex))];
    }
    const frac = origText.length > 0 ? charIndex / origText.length : 0;
    return origX + origW * frac;
  };

  if (prefixLen === 0) {
    return {
      isDifferential: false,
      preservePrefixLen: 0,
      needsMask: true,
      maskX: origX,
      maskY: origY,
      maskW: origW,
      maskH: origH,
      drawX: origX,
      drawText: newText,
      availableDrawWidth: Math.max(origW, maxRight - origX),
    };
  }

  const splitX = getCharEdgeX(prefixLen);
  const endX = getCharEdgeX(origText.length);
  const needsMask = prefixLen < origText.length;
  const maskW = needsMask ? Math.max(0, endX - splitX) : 0;
  const drawText = newText.slice(prefixLen);

  return {
    isDifferential: true,
    preservePrefixLen: prefixLen,
    needsMask,
    maskX: splitX,
    maskY: origY,
    maskW,
    maskH: origH,
    drawX: splitX,
    drawText,
    availableDrawWidth: Math.max(0.04, maxRight - splitX),
  };
}

export async function inspectPdfQuick(
  bytes: Uint8Array,
  password?: string,
): Promise<{
  pageCount: number;
  thumbnailDataUrl: string;
  extractedText: string;
  isPasswordProtected?: boolean;
}> {
  let pdfDoc: pdfjsLib.PDFDocumentProxy;
  try {
    pdfDoc = await loadPdfJsDocument(bytes, password);
  } catch (err) {
    const name = (err as { name?: string })?.name || '';
    const msg = err instanceof Error ? err.message : String(err ?? '');
    if (name === 'PasswordException' || /password/i.test(msg)) {
      return {
        pageCount: 1,
        thumbnailDataUrl: '',
        extractedText: '',
        isPasswordProtected: true,
      };
    }
    throw err;
  }
  const pageCount = pdfDoc.numPages;

  // Render lightweight page 1 thumbnail
  const firstPage = await pdfDoc.getPage(1);
  const vp1 = firstPage.getViewport({ scale: 0.36 });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(vp1.width));
  canvas.height = Math.max(1, Math.floor(vp1.height));
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await firstPage.render({ canvasContext: ctx, viewport: vp1, canvas }).promise;
  }
  const thumbnailDataUrl = canvas.toDataURL('image/jpeg', 0.72);

  // Fast text-only indexing (no operator list overhead) for library search
  const pageTexts: string[] = [];
  const pagesToIndex = Math.min(pageCount, 12);
  for (let p = 1; p <= pagesToIndex; p++) {
    const page = p === 1 ? firstPage : await pdfDoc.getPage(p);
    const tc = await page.getTextContent();
    const text = tc.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (text) pageTexts.push(`[Page ${p}]\n${text}`);
  }

  await destroyPdfProxy(pdfDoc);
  return {
    pageCount,
    thumbnailDataUrl,
    extractedText: pageTexts.join('\n\n'),
  };
}

export async function inspectPdfBytes(bytes: Uint8Array): Promise<PdfInspectionResult> {
  const pdfDoc = await loadPdfJsDocument(bytes);
  const pageCount = pdfDoc.numPages;

  // Render page 1 thumbnail
  const firstPage = await pdfDoc.getPage(1);
  const vp1 = firstPage.getViewport({ scale: 0.45 });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(vp1.width));
  canvas.height = Math.max(1, Math.floor(vp1.height));
  const ctx = canvas.getContext('2d');
  if (ctx) {
    await firstPage.render({ canvasContext: ctx, viewport: vp1, canvas }).promise;
  }
  const thumbnailDataUrl = canvas.toDataURL('image/jpeg', 0.8);

  const pageTexts: string[] = [];
  const nativeTextRegions: DetectedTextRegion[] = [];
  const pagesToInspect = Math.min(pageCount, 30);

  for (let p = 1; p <= pagesToInspect; p++) {
    const page = await pdfDoc.getPage(p);
    const { regions, lines } = await extractPageTextRegions(page, p);
    nativeTextRegions.push(...regions);
    if (lines.length > 0) {
      pageTexts.push(`[Page ${p}]\n${lines.join('\n')}`);
    }
  }

  await destroyPdfProxy(pdfDoc);
  return {
    pageCount,
    thumbnailDataUrl,
    extractedText: pageTexts.join('\n\n'),
    nativeTextRegions,
  };
}

export async function renderPdfPageToDataUrl(
  bytes: Uint8Array,
  pageNumber: number,
  scale = 1.6,
  mimeType: 'image/png' | 'image/jpeg' = 'image/jpeg',
): Promise<{ dataUrl: string; widthPt: number; heightPt: number }> {
  const pdfDoc = await loadPdfJsDocument(bytes);
  const safePage = Math.max(1, Math.min(pdfDoc.numPages, pageNumber));
  const page = await pdfDoc.getPage(safePage);
  const vp1 = page.getViewport({ scale: 1.0 });
  const vp = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(vp.width));
  canvas.height = Math.max(1, Math.floor(vp.height));
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
  }
  const dataUrl = canvas.toDataURL(mimeType, 0.88);
  await destroyPdfProxy(pdfDoc);
  return {
    dataUrl,
    widthPt: vp1.width,
    heightPt: vp1.height,
  };
}

function dataUrlToUint8(dataUrl: string): { bytes: Uint8Array; isPng: boolean } {
  const isPng = dataUrl.startsWith('data:image/png');
  const b64 = dataUrl.split(',')[1] || '';
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return { bytes: out, isPng };
}

export async function flattenAnnotationsToPdf(
  bytes: Uint8Array,
  annotations: PdfAnnotation[],
  pageRotations?: Record<number, number>,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();

  const fontCache = {
    Helvetica: {
      normal: await pdfDoc.embedFont(StandardFonts.Helvetica),
      bold: await pdfDoc.embedFont(StandardFonts.HelveticaBold),
      italic: await pdfDoc.embedFont(StandardFonts.HelveticaOblique),
      boldItalic: await pdfDoc.embedFont(StandardFonts.HelveticaBoldOblique),
    },
    Times: {
      normal: await pdfDoc.embedFont(StandardFonts.TimesRoman),
      bold: await pdfDoc.embedFont(StandardFonts.TimesRomanBold),
      italic: await pdfDoc.embedFont(StandardFonts.TimesRomanItalic),
      boldItalic: await pdfDoc.embedFont(StandardFonts.TimesRomanBoldItalic),
    },
    Courier: {
      normal: await pdfDoc.embedFont(StandardFonts.Courier),
      bold: await pdfDoc.embedFont(StandardFonts.CourierBold),
      italic: await pdfDoc.embedFont(StandardFonts.CourierOblique),
      boldItalic: await pdfDoc.embedFont(StandardFonts.CourierBoldOblique),
    },
  };

  // Convert normalized top-down viewport coordinates (0..1) into PDF CropBox space
  const mapPoint = (
    nx: number,
    ny: number,
    crop: { x: number; y: number; width: number; height: number },
    rot: number,
  ) => {
    if (rot === 90) {
      return {
        x: crop.x + ny * crop.width,
        y: crop.y + nx * crop.height,
      };
    }
    if (rot === 180) {
      return {
        x: crop.x + (1 - nx) * crop.width,
        y: crop.y + ny * crop.height,
      };
    }
    if (rot === 270) {
      return {
        x: crop.x + (1 - ny) * crop.width,
        y: crop.y + (1 - nx) * crop.height,
      };
    }
    return {
      x: crop.x + nx * crop.width,
      y: crop.y + (1 - ny) * crop.height,
    };
  };

  for (const ann of annotations) {
    const pageIdx = ann.pageNumber - 1;
    if (pageIdx < 0 || pageIdx >= pages.length) continue;
    const page = pages[pageIdx];
    const crop = page.getCropBox();
    const rot = ((page.getRotation().angle % 360) + 360) % 360;
    const pw = rot === 90 || rot === 270 ? crop.height : crop.width;
    const ph = rot === 90 || rot === 270 ? crop.width : crop.height;

    const x = crop.x + ann.x * crop.width;
    const w = ann.width * pw;
    const h = ann.height * ph;
    const yBottom = crop.y + (1 - (ann.y + ann.height)) * crop.height;

    if (ann.kind === 'whiteout') {
      const bg = hexToRgb01(ann.bgColor || '#FFFFFF');
      const p1 = mapPoint(ann.x, ann.y, crop, rot);
      const p2 = mapPoint(ann.x + ann.width, ann.y + ann.height, crop, rot);
      page.drawRectangle({
        x: Math.min(p1.x, p2.x),
        y: Math.min(p1.y, p2.y),
        width: Math.abs(p2.x - p1.x),
        height: Math.abs(p2.y - p1.y),
        color: rgb(bg.r, bg.g, bg.b),
      });
    } else if (ann.kind === 'highlight') {
      const c = hexToRgb01(ann.color || '#FACC15');
      const p1 = mapPoint(ann.x, ann.y, crop, rot);
      const p2 = mapPoint(ann.x + ann.width, ann.y + ann.height, crop, rot);
      page.drawRectangle({
        x: Math.min(p1.x, p2.x),
        y: Math.min(p1.y, p2.y),
        width: Math.abs(p2.x - p1.x),
        height: Math.abs(p2.y - p1.y),
        color: rgb(c.r, c.g, c.b),
        opacity: 0.34,
      });
    } else if (ann.kind === 'editText' || ann.kind === 'text') {
      const family = fontCache[ann.fontFamily || 'Helvetica'] || fontCache.Helvetica;
      const font =
        ann.bold && ann.italic
          ? family.boldItalic
          : ann.bold
            ? family.bold
            : ann.italic
              ? family.italic
              : family.normal;
      const baseFontSize = Math.max(6, Math.min(72, ann.fontSize || 12));
      const c = hexToRgb01(ann.color || '#111827');

      if (ann.kind === 'editText') {
        const diff = computeDifferentialEdit(ann);
        const rawDiffText = diff.drawText || '';
        const useUnicodeCanvas = hasNonWinAnsiChars(rawDiffText);
        const renderText = useUnicodeCanvas ? rawDiffText : sanitizeWinAnsiText(rawDiffText);
        const diffLines = renderText.split('\n');
        const isSingleLine = diffLines.length === 1;

        // 1. Differential mask: ONLY covers removed/replaced characters (zero mask for pure appends like "s"!)
        if (diff.needsMask && diff.maskW > 0) {
          const bg = hexToRgb01(ann.bgColor || '#FFFFFF');
          const padLeftNorm = diff.preservePrefixLen > 0 ? Math.min(0.001, 0.4 / Math.max(1, pw)) : Math.min(0.004, 1.4 / Math.max(1, pw));
          const padRightNorm = Math.min(0.004, 1.4 / Math.max(1, pw));
          const padYNorm = Math.min(0.0025, 1.0 / Math.max(1, ph));
          const p1 = mapPoint(
            Math.max(0, diff.maskX - padLeftNorm),
            Math.max(0, diff.maskY - padYNorm),
            crop,
            rot,
          );
          const p2 = mapPoint(
            Math.min(1, diff.maskX + diff.maskW + padRightNorm),
            Math.min(1, diff.maskY + diff.maskH + padYNorm),
            crop,
            rot,
          );
          page.drawRectangle({
            x: Math.min(p1.x, p2.x),
            y: Math.min(p1.y, p2.y),
            width: Math.max(1.5, Math.abs(p2.x - p1.x)),
            height: Math.max(2, Math.abs(p2.y - p1.y)),
            color: rgb(bg.r, bg.g, bg.b),
          });
        }

        // 2. Draw added/changed text cleanly (Vector Helvetica/Times/Courier for WinAnsi, 4x-DPI HarfBuzz PNG for Telugu/Tamil/Hindi Unicode)
        if (renderText.length > 0) {
          const maxAvailPt = Math.max(12, diff.availableDrawWidth * pw);
          const deltaY = ann.origY !== undefined ? ann.y - ann.origY : 0;
          const baselineYNorm =
            ann.baselineY !== undefined
              ? ann.baselineY + deltaY
              : ann.y + (baseFontSize * 0.85) / Math.max(1, ph);

          if (useUnicodeCanvas) {
            const rendered = await renderUnicodeLinesToPng(
              diffLines,
              baseFontSize,
              ann.fontFamily,
              Boolean(ann.bold),
              Boolean(ann.italic),
              ann.color || '#111827',
              isSingleLine ? maxAvailPt : undefined,
            );
            if (rendered) {
              const embedded = await pdfDoc.embedPng(rendered.bytes);
              const anchor = mapPoint(diff.drawX, baselineYNorm, crop, rot);
              const rad = (rot * Math.PI) / 180;
              const dx = -rendered.padXPt;
              const dy = -(rendered.heightPt - rendered.baselineFromTopPt);
              const rx = dx * Math.cos(rad) - dy * Math.sin(rad);
              const ry = dx * Math.sin(rad) + dy * Math.cos(rad);
              page.drawImage(embedded, {
                x: anchor.x + rx,
                y: anchor.y + ry,
                width: rendered.widthPt,
                height: rendered.heightPt,
                rotate: rot ? degrees(rot) : undefined,
              });
            }
          } else {
            let drawFontSize = baseFontSize;
            if (isSingleLine) {
              const measured = font.widthOfTextAtSize(diffLines[0], drawFontSize);
              if (measured > maxAvailPt && measured > 0) {
                drawFontSize = Math.max(6, drawFontSize * (maxAvailPt / measured));
              }
            }
            const lineHeight = drawFontSize * 1.18;

            diffLines.forEach((line, idx) => {
              if (!line) return;
              const lineBaselineNorm = baselineYNorm + (idx * lineHeight) / Math.max(1, ph);
              const anchor = mapPoint(diff.drawX, lineBaselineNorm, crop, rot);
              page.drawText(line, {
                x: anchor.x,
                y: anchor.y,
                size: drawFontSize,
                font,
                color: rgb(c.r, c.g, c.b),
                rotate: rot ? degrees(rot) : undefined,
              });
            });
          }
        }
      } else {
        const rawText = ann.text || '';
        const useUnicodeCanvas = hasNonWinAnsiChars(rawText);
        const renderText = useUnicodeCanvas ? rawText : sanitizeWinAnsiText(rawText);
        const lines = renderText.split('\n');
        const isSingleLine = lines.length === 1;
        if (renderText.trim().length > 0) {
          const baselineYNorm = ann.y + (baseFontSize * 0.85) / Math.max(1, ph);
          if (useUnicodeCanvas) {
            const rendered = await renderUnicodeLinesToPng(
              lines,
              baseFontSize,
              ann.fontFamily,
              Boolean(ann.bold),
              Boolean(ann.italic),
              ann.color || '#111827',
            );
            if (rendered) {
              const embedded = await pdfDoc.embedPng(rendered.bytes);
              const anchor = mapPoint(ann.x, baselineYNorm, crop, rot);
              const rad = (rot * Math.PI) / 180;
              const dx = -rendered.padXPt;
              const dy = -(rendered.heightPt - rendered.baselineFromTopPt);
              const rx = dx * Math.cos(rad) - dy * Math.sin(rad);
              const ry = dx * Math.sin(rad) + dy * Math.cos(rad);
              page.drawImage(embedded, {
                x: anchor.x + rx,
                y: anchor.y + ry,
                width: rendered.widthPt,
                height: rendered.heightPt,
                rotate: rot ? degrees(rot) : undefined,
              });
            }
          } else {
            const lineHeight = baseFontSize * 1.18;
            lines.forEach((line, idx) => {
              if (!line) return;
              const lineBaselineNorm = baselineYNorm + (idx * lineHeight) / Math.max(1, ph);
              const anchor = mapPoint(ann.x, lineBaselineNorm, crop, rot);
              page.drawText(line, {
                x: anchor.x,
                y: anchor.y,
                size: baseFontSize,
                font,
                color: rgb(c.r, c.g, c.b),
                rotate: rot ? degrees(rot) : undefined,
                ...(!isSingleLine ? { maxWidth: Math.max(w, 40) } : {}),
              });
            });
          }
        }
      }
    } else if (ann.kind === 'draw' && ann.points && ann.points.length > 1) {
      const c = hexToRgb01(ann.color || '#1D4ED8');
      for (let i = 1; i < ann.points.length; i++) {
        const p1 = mapPoint(ann.points[i - 1].x, ann.points[i - 1].y, crop, rot);
        const p2 = mapPoint(ann.points[i].x, ann.points[i].y, crop, rot);
        page.drawLine({
          start: p1,
          end: p2,
          thickness: 2.2,
          color: rgb(c.r, c.g, c.b),
          lineCap: LineCapStyle.Round,
        });
      }
    } else if (ann.kind === 'shape') {
      const c = hexToRgb01(ann.color || '#DC2626');
      const stroke = rgb(c.r, c.g, c.b);
      if (ann.shapeType === 'box') {
        page.drawRectangle({
          x,
          y: yBottom,
          width: w,
          height: h,
          borderColor: stroke,
          borderWidth: 2,
        });
      } else if (ann.shapeType === 'line') {
        page.drawLine({
          start: { x, y: yBottom + h / 2 },
          end: { x: x + w, y: yBottom + h / 2 },
          thickness: 2.2,
          color: stroke,
        });
      } else if (ann.shapeType === 'check') {
        page.drawLine({
          start: { x: x + w * 0.15, y: yBottom + h * 0.45 },
          end: { x: x + w * 0.42, y: yBottom + h * 0.18 },
          thickness: 2.5,
          color: stroke,
        });
        page.drawLine({
          start: { x: x + w * 0.42, y: yBottom + h * 0.18 },
          end: { x: x + w * 0.88, y: yBottom + h * 0.85 },
          thickness: 2.5,
          color: stroke,
        });
      } else if (ann.shapeType === 'cross') {
        page.drawLine({
          start: { x: x + w * 0.15, y: yBottom + h * 0.15 },
          end: { x: x + w * 0.85, y: yBottom + h * 0.85 },
          thickness: 2.5,
          color: stroke,
        });
        page.drawLine({
          start: { x: x + w * 0.15, y: yBottom + h * 0.85 },
          end: { x: x + w * 0.85, y: yBottom + h * 0.15 },
          thickness: 2.5,
          color: stroke,
        });
      }
    } else if (ann.kind === 'stamp') {
      const label = ann.stampLabel || 'APPROVED';
      const stampColorMap: Record<string, string> = {
        APPROVED: '#15803D',
        CONFIDENTIAL: '#B91C1C',
        DRAFT: '#B45309',
        SIGNED: '#1D4ED8',
      };
      const c = hexToRgb01(ann.color || stampColorMap[label] || '#15803D');
      const col = rgb(c.r, c.g, c.b);
      page.drawRectangle({
        x,
        y: yBottom,
        width: w,
        height: h,
        borderColor: col,
        borderWidth: 2.2,
      });
      const fontSize = Math.max(9, Math.min(24, h * 0.48));
      const safeLabel = sanitizeWinAnsiText(label).trim() || 'APPROVED';
      page.drawText(safeLabel, {
        x: x + Math.max(6, (w - safeLabel.length * fontSize * 0.56) / 2),
        y: yBottom + (h - fontSize * 0.72) / 2,
        size: fontSize,
        font: fontCache.Helvetica.bold,
        color: col,
      });
    } else if (ann.kind === 'note') {
      const bg = hexToRgb01(ann.bgColor || '#FEF3C7');
      const border = hexToRgb01(ann.color || '#D97706');
      const p1 = mapPoint(ann.x, ann.y, crop, rot);
      const p2 = mapPoint(ann.x + ann.width, ann.y + ann.height, crop, rot);
      const rx = Math.min(p1.x, p2.x);
      const ry = Math.min(p1.y, p2.y);
      const rw = Math.max(24, Math.abs(p2.x - p1.x));
      const rh = Math.max(20, Math.abs(p2.y - p1.y));
      page.drawRectangle({
        x: rx,
        y: ry,
        width: rw,
        height: rh,
        color: rgb(bg.r, bg.g, bg.b),
        borderColor: rgb(border.r, border.g, border.b),
        borderWidth: 1.4,
      });
      const rawNoteText = (ann.text || '').trim() || 'Note';
      const fontSize = Math.max(7.5, Math.min(11, ann.fontSize || 9.5));
      if (hasNonWinAnsiChars(rawNoteText)) {
        const noteLines = rawNoteText.split('\n').slice(0, 8);
        const rendered = await renderUnicodeLinesToPng(
          noteLines,
          fontSize,
          'Helvetica',
          false,
          false,
          '#2E240D',
          Math.max(20, rw - 12),
        );
        if (rendered) {
          const embedded = await pdfDoc.embedPng(rendered.bytes);
          const drawW = Math.min(rw - 8, rendered.widthPt);
          const drawH = Math.min(rh - 8, rendered.heightPt);
          page.drawImage(embedded, {
            x: rx + 4,
            y: ry + rh - drawH - 4,
            width: drawW,
            height: drawH,
          });
        }
      } else {
        const noteText = sanitizeWinAnsiText(rawNoteText);
        const noteLines = noteText.split('\n').slice(0, 8);
        noteLines.forEach((line, idx) => {
          if (!line) return;
          const ty = ry + rh - 12 - idx * (fontSize * 1.25);
          if (ty < ry + 4) return;
          page.drawText(line, {
            x: rx + 6,
            y: ty,
            size: fontSize,
            font: fontCache.Helvetica.normal,
            color: rgb(0.18, 0.14, 0.05),
            maxWidth: Math.max(20, rw - 12),
          });
        });
      }
    } else if ((ann.kind === 'image' || ann.kind === 'signature') && ann.imageDataUrl) {
      const { bytes: imgBytes, isPng } = dataUrlToUint8(ann.imageDataUrl);
      const embedded = isPng
        ? await pdfDoc.embedPng(imgBytes)
        : await pdfDoc.embedJpg(imgBytes);
      page.drawImage(embedded, {
        x,
        y: yBottom,
        width: w,
        height: h,
      });
    }
  }

  if (pageRotations) {
    for (const [pageKey, delta] of Object.entries(pageRotations)) {
      const pageIdx = Number(pageKey) - 1;
      const normDelta = ((Number(delta) % 360) + 360) % 360;
      if (normDelta === 0 || pageIdx < 0 || pageIdx >= pages.length) continue;
      const page = pages[pageIdx];
      const existingRot = ((page.getRotation().angle % 360) + 360) % 360;
      page.setRotation(degrees((existingRot + normDelta) % 360));
    }
  }

  return saveAsPdf20(pdfDoc);
}

export interface OrganizePageSpec {
  originalPageIndex: number; // 0-indexed
  rotationDeg: number; // 0, 90, 180, 270
}

export async function organizePdf(
  bytes: Uint8Array,
  specs: OrganizePageSpec[],
): Promise<Uint8Array> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const out = await PDFDocument.create();
  const indices = specs.map((s) => s.originalPageIndex);
  const copied = await out.copyPages(src, indices);
  copied.forEach((page, i) => {
    const existingRot = page.getRotation().angle;
    const totalRot = (existingRot + specs[i].rotationDeg) % 360;
    page.setRotation(degrees(totalRot));
    out.addPage(page);
  });
  return saveAsPdf20(out);
}

export async function splitPdf(
  bytes: Uint8Array,
  pageNumbersOneBased: number[],
): Promise<Uint8Array> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const out = await PDFDocument.create();
  const indices = pageNumbersOneBased
    .map((n) => n - 1)
    .filter((idx) => idx >= 0 && idx < src.getPageCount());
  const copied = await out.copyPages(src, indices);
  copied.forEach((p) => out.addPage(p));
  return saveAsPdf20(out);
}

export async function mergePdfs(bytesList: Uint8Array[]): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  for (const bytes of bytesList) {
    const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const copied = await out.copyPages(src, src.getPageIndices());
    copied.forEach((p) => out.addPage(p));
  }
  return saveAsPdf20(out);
}

export async function compressPdf(
  bytes: Uint8Array,
  preset: CompressionPreset,
): Promise<Uint8Array> {
  if (preset === 'high') {
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
    return saveAsPdf20(doc, { title: '', addDefaultPage: false });
  }

  const scale = preset === 'extreme' ? 1.15 : 1.65;
  const quality = preset === 'extreme' ? 0.45 : 0.72;
  const pdfJsDoc = await loadPdfJsDocument(bytes);
  const outDoc = await PDFDocument.create();

  for (let p = 1; p <= pdfJsDoc.numPages; p++) {
    const page = await pdfJsDoc.getPage(p);
    const vp1 = page.getViewport({ scale: 1.0 });
    const vp = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(vp.width));
    canvas.height = Math.max(1, Math.floor(vp.height));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
    }
    const jpgDataUrl = canvas.toDataURL('image/jpeg', quality);
    const { bytes: jpgBytes } = dataUrlToUint8(jpgDataUrl);
    const embedded = await outDoc.embedJpg(jpgBytes);
    const outPage = outDoc.addPage([vp1.width, vp1.height]);
    outPage.drawImage(embedded, {
      x: 0,
      y: 0,
      width: vp1.width,
      height: vp1.height,
    });
  }

  await destroyPdfProxy(pdfJsDoc);
  return saveAsPdf20(outDoc);
}

export async function createPdfFromScannedCanvases(dataUrls: string[]): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  const A4_W = 595.28;
  const A4_H = 841.89;

  for (const dataUrl of dataUrls) {
    const { bytes, isPng } = dataUrlToUint8(dataUrl);
    const img = isPng ? await out.embedPng(bytes) : await out.embedJpg(bytes);
    const page = out.addPage([A4_W, A4_H]);
    const scale = Math.min(A4_W / img.width, A4_H / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    page.drawImage(img, {
      x: (A4_W - drawW) / 2,
      y: (A4_H - drawH) / 2,
      width: drawW,
      height: drawH,
    });
  }

  return saveAsPdf20(out);
}

export function triggerDownload(bytes: Uint8Array | Blob, filename: string, mimeType = 'application/pdf') {
  const safeFilename = (filename || 'document.pdf')
    .replace(/[<>:"/\\|?*\x00-\x1F]+/g, '_')
    .trim() || 'document.pdf';
  const native = getDocFlowNative();
  if (native && mimeType === 'application/pdf') {
    void (async () => {
      const u8 = bytes instanceof Blob ? new Uint8Array(await bytes.arrayBuffer()) : bytes;
      await native.savePdfAs(safeFilename, u8);
    })();
    return;
  }
  const blob =
    bytes instanceof Blob
      ? bytes
      : new Blob(
          [bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer],
          { type: mimeType },
        );
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeFilename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    try {
      a.remove();
    } catch {
      // ignore
    }
  }, 250);
  setTimeout(() => {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // ignore
    }
  }, 30_000);
}
