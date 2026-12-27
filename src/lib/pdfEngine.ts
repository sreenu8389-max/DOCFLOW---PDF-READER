import * as pdfjsLib from 'pdfjs-dist';
import {
  PDFBool,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFString,
  rgb,
  StandardFonts,
  degrees,
  LineCapStyle,
} from 'pdf-lib';
import type {
  CompressionPreset,
  DetectedImageRegion,
  DetectedTextRegion,
  PdfAnnotation,
} from '../types/docflow';
import {
  buildWorldCssFontStack,
  classifyPdfFontFamily,
  hasNonLatinScript,
  hasNonWinAnsiChars,
  isRtlScriptText,
} from './ocrLanguages';
import {
  endsWithNonTamilVirama,
  hasIndicOrCombiningChars,
  isIndicSubscriptOrMarkOnly,
  normalizeIndicText,
  startsWithIndicDependentMark,
} from './indicTextNormalize';
import { regionsToReadingOrderOutput } from './readingOrder';
import { getDocFlowNative } from '../types/docflowNative';
import { decryptPdfDocumentLosslessly, isPdfEncrypted } from './pdfSecurity';
import { releaseCanvasMemory, yieldToMainThread } from './pdfBrowserCapabilities';

declare const __DOCFLOW_PDF_WORKER_FILE__: string | undefined;

// Served as a static asset from public/ so Vite never injects /@vite/client (which references HTMLElement) into the Web Worker.
const baseUrl = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL || '/';
const workerFilename =
  typeof __DOCFLOW_PDF_WORKER_FILE__ !== 'undefined' && __DOCFLOW_PDF_WORKER_FILE__
    ? __DOCFLOW_PDF_WORKER_FILE__
    : 'pdf.worker.min.mjs';
const rawWorkerPath = `${baseUrl}${workerFilename}`;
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
  // Strip XML 1.0 illegal control characters (ISO 16684-1 / ISO 32000-2 XMP strict compliance)
  const sanitized = value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F\uFFFE\uFFFF]/g, '');
  return sanitized
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Computes a browser-safe canvas render scale so oversized CAD/blueprint/poster PDF pages
 * never exceed mobile/Safari 2D canvas pixel limits (which silently produce blank white renders).
 */
function computeSafeCanvasScale(
  widthPt: number,
  heightPt: number,
  desiredScale: number,
  maxDim = 4096,
  maxArea = 12_000_000,
): number {
  const safeW = Math.max(1, widthPt);
  const safeH = Math.max(1, heightPt);
  let scale = Math.max(0.1, desiredScale);
  const dimLimit = Math.min(maxDim / safeW, maxDim / safeH);
  if (scale > dimLimit) scale = dimLimit;
  const area = safeW * scale * (safeH * scale);
  if (area > maxArea) {
    scale *= Math.sqrt(maxArea / area);
  }
  return Math.max(0.1, scale);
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
  const now = new Date();
  const nowIso = now.toISOString();
  const producer = '123PDFWORLD (ISO 32000-2 / PDF 2.0)';
  const creator = '123PDFWORLD PDF 2.0 Engine';

  if (opts?.title !== undefined) {
    pdfDoc.setTitle(opts.title);
  }
  const existingTitle = (pdfDoc.getTitle() || opts?.title || 'Document').trim() || 'Document';
  pdfDoc.setProducer(producer);
  pdfDoc.setCreator(creator);
  try {
    if (!pdfDoc.getCreationDate()) {
      pdfDoc.setCreationDate(now);
    }
  } catch {
    pdfDoc.setCreationDate(now);
  }
  pdfDoc.setModificationDate(now);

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
    updateFieldAppearances: false,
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
  return classifyPdfFontFamily(rawFont);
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

function getCanvasFontStack(
  fontFamily?: 'Helvetica' | 'Times' | 'Courier',
  textSample?: string,
): string {
  return buildWorldCssFontStack(fontFamily || 'Helvetica', textSample);
}

async function renderUnicodeLinesToPng(
  lines: string[],
  fontSizePt: number,
  fontFamily: 'Helvetica' | 'Times' | 'Courier' | undefined,
  bold: boolean,
  italic: boolean,
  colorHex: string,
  maxWidthPt?: number,
  underline = false,
  customCssFont?: string,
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

  const joinedSample = lines.join(' ');
  const isRtl = isRtlScriptText(joinedSample);
  const baseStack = getCanvasFontStack(fontFamily, joinedSample);
  const stack = customCssFont ? `"${customCssFont.replace(/"/g, '')}", ${baseStack}` : baseStack;
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) {
    releaseCanvasMemory(measureCanvas);
    return null;
  }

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
  releaseCanvasMemory(measureCanvas);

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

  const scale = 4; // 288 DPI crisp vector-like multilingual glyphs
  const canvas = document.createElement('canvas');
  try {
    canvas.width = Math.max(1, Math.ceil(widthPt * scale));
    canvas.height = Math.max(1, Math.ceil(heightPt * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.scale(scale, scale);
    ctx.font = `${italic ? 'italic ' : ''}${bold ? '700 ' : '400 '}${effectiveFontSizePt}px ${stack}`;
    ctx.fillStyle = colorHex || '#111827';
    ctx.textBaseline = 'alphabetic';
    if ('direction' in ctx) {
      ctx.direction = isRtl ? 'rtl' : 'ltr';
    }
    ctx.textAlign = isRtl ? 'right' : 'left';

    const baselineFromTopPt = padTopPt + ascentPt;
    const ulThick = Math.max(0.75, effectiveFontSizePt * 0.068);
    const ulOffset = Math.max(1.2, effectiveFontSizePt * 0.14);
    lines.forEach((line, idx) => {
      if (!line) return;
      const baseY = baselineFromTopPt + idx * lineHeightPt;
      const drawX = isRtl ? widthPt - padXPt : padXPt;
      ctx.fillText(line, drawX, baseY);
      if (underline) {
        const lw = ctx.measureText(line).width;
        if (lw > 1) {
          const ulStartX = isRtl ? Math.max(padXPt, widthPt - padXPt - lw) : padXPt;
          ctx.fillRect(ulStartX, baseY + ulOffset, lw, ulThick);
        }
      }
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
  } finally {
    releaseCanvasMemory(canvas);
  }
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
  underline: boolean;
  order: number;
  explicitSpaceBefore?: boolean;
}

function buildCssFontStack(
  fontFamily: 'Helvetica' | 'Times' | 'Courier',
  loadedName?: string,
  fallbackName?: string,
  textSample?: string,
): string {
  return buildWorldCssFontStack(fontFamily, textSample, loadedName, fallbackName);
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
): Promise<{ regions: DetectedTextRegion[]; lines: string[]; indicSubscriptSuspect?: boolean }> {
  const vp = page.getViewport({ scale: 1.0 });

  // Populate page.commonObjs font descriptors, exact fill colors, vector underline rules,
  // and detect unmapped /ToUnicode subscript glyph IDs from the raw PDF operator list
  const fontColorMap = new Map<string, string>();
  const fontRunColors: string[] = [];
  const underlineRules: Array<{ x0: number; x1: number; y: number }> = [];
  let opListUnmappedGlyphs = 0;
  let opListHasIndicGlyphs = false;
  try {
    const opList = await page.getOperatorList();
    const OPS = pdfjsLib.OPS;
    const colorStack: string[] = ['#111827'];
    const ctmStack: number[][] = [];
    let currentColor = '#111827';
    let currentFont = '';
    let ctm: number[] = [1, 0, 0, 1, 0, 0];

    const recordCandidateRule = (xA: number, yA: number, xB: number, yB: number, thick = 1) => {
      const m = pdfjsLib.Util.transform(vp.transform, ctm);
      const px0 = m[0] * xA + m[2] * yA + m[4];
      const py0 = m[1] * xA + m[3] * yA + m[5];
      const px1 = m[0] * xB + m[2] * yB + m[4];
      const py1 = m[1] * xB + m[3] * yB + m[5];
      const w = Math.abs(px1 - px0);
      const dy = Math.abs(py1 - py0);
      const scaleY = Math.hypot(m[2], m[3]) || 1;
      const effThick = Math.max(dy, thick * scaleY);
      if (w >= 5 && effThick <= 3.2 && w > effThick * 2.2) {
        underlineRules.push({
          x0: Math.min(px0, px1),
          x1: Math.max(px0, px1),
          y: (py0 + py1) / 2,
        });
      }
    };

    for (let i = 0; i < opList.fnArray.length; i++) {
      const fn = opList.fnArray[i];
      const args = (opList.argsArray[i] || []) as unknown[];
      if (fn === OPS.save) {
        colorStack.push(currentColor);
        ctmStack.push([...ctm]);
      } else if (fn === OPS.restore) {
        if (colorStack.length > 1) {
          currentColor = colorStack.pop() || '#111827';
        }
        ctm = ctmStack.pop() || [1, 0, 0, 1, 0, 0];
      } else if (fn === OPS.transform && args.length >= 6) {
        ctm = pdfjsLib.Util.transform(ctm, args as number[]);
      } else if (fn === OPS.constructPath && Array.isArray(args[0]) && Array.isArray(args[1])) {
        const subOps = args[0] as number[];
        const coords = args[1] as number[];
        let ci = 0;
        let curX = 0;
        let curY = 0;
        for (const sop of subOps) {
          if (sop === OPS.moveTo) {
            curX = coords[ci++] || 0;
            curY = coords[ci++] || 0;
          } else if (sop === OPS.lineTo) {
            const nx = coords[ci++] || 0;
            const ny = coords[ci++] || 0;
            recordCandidateRule(curX, curY, nx, ny, 0.8);
            curX = nx;
            curY = ny;
          } else if (sop === OPS.curveTo) {
            curX = coords[ci + 4] || 0;
            curY = coords[ci + 5] || 0;
            ci += 6;
          } else if (sop === OPS.curveTo2 || sop === OPS.curveTo3) {
            curX = coords[ci + 2] || 0;
            curY = coords[ci + 3] || 0;
            ci += 4;
          } else if (sop === OPS.rectangle) {
            const rx = coords[ci++] || 0;
            const ry = coords[ci++] || 0;
            const rw = coords[ci++] || 0;
            const rh = coords[ci++] || 0;
            if (Math.abs(rh) <= 3.2 && Math.abs(rw) >= 5) {
              recordCandidateRule(rx, ry + rh / 2, rx + rw, ry + rh / 2, Math.abs(rh));
            }
          }
        }
      } else if (fn === OPS.rectangle && args.length >= 4) {
        const [rx, ry, rw, rh] = args.map((v) => Number(v) || 0);
        if (Math.abs(rh) <= 3.2 && Math.abs(rw) >= 5) {
          recordCandidateRule(rx, ry + rh / 2, rx + rw, ry + rh / 2, Math.abs(rh));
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
        const glyphs = args[0];
        if (Array.isArray(glyphs)) {
          for (const g of glyphs) {
            if (!g || typeof g !== 'object') continue;
            const glyph = g as { unicode?: string; isSpace?: boolean };
            if (glyph.isSpace) continue;
            const u = typeof glyph.unicode === 'string' ? glyph.unicode : '';
            if (!u || /[\u0000\uFFFD\uE000-\uF8FF\u0001-\u0008\u000E-\u001F]/.test(u)) {
              opListUnmappedGlyphs++;
            } else if (/[\u0900-\u0D7F]/.test(u)) {
              opListHasIndicGlyphs = true;
            }
          }
        }
      }
    }
  } catch {
    // Operator list is optional; fall back gracefully to textContent + canvas sampling
  }

  const textContent = await page.getTextContent();
  const styles = textContent.styles || {};

  const rawItems: ExtractedItem[] = [];
  let rawCorruptIndicChars = 0;
  let pageHasRawIndic = opListHasIndicGlyphs;
  let order = 0;
  let pendingExplicitSpace = false;
  let lastRawBaselineY = Number.NaN;

  for (const rawItem of textContent.items) {
    if (!('str' in rawItem)) continue;
    if (rawItem.str) {
      if (/[\u0900-\u0D7F]/.test(rawItem.str)) {
        pageHasRawIndic = true;
      }
      const badMatches = rawItem.str.match(/[\u0000\uFFFD\uE000-\uF8FF\u0001-\u0008\u000E-\u001F]/g);
      if (badMatches) {
        rawCorruptIndicChars += badMatches.length;
      }
    }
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
    const cssFont = buildCssFontStack(mappedFamily, fontObj?.loadedName, fontObj?.fallbackName, item.str);
    const opColor = fontRunColors[order] || fontColorMap.get(item.fontName) || '';

    const itemX0 = Math.max(0, xPt);
    const itemX1 = Math.min(vp.width, xPt + itemW);
    const itemBaseY = Math.max(0, Math.min(vp.height, baselineYPt));
    const spanW = Math.max(1, itemX1 - itemX0);
    const underline = underlineRules.some((r) => {
      const dy = r.y - itemBaseY;
      if (dy < 0.25 || dy > Math.max(4.5, fontSizePt * 0.36)) return false;
      const overlap = Math.min(itemX1, r.x1) - Math.max(itemX0, r.x0);
      if (overlap / spanW < 0.6) return false;
      // Ignore full-page horizontal dividers / wide table cell rules extending far beyond this word
      const ruleW = r.x1 - r.x0;
      if (ruleW > vp.width * 0.85 && spanW < vp.width * 0.45) return false;
      return true;
    });

    rawItems.push({
      str: item.str,
      xPt: itemX0,
      endXPt: itemX1,
      baselineYPt: itemBaseY,
      topPt,
      bottomPt,
      fontSizePt,
      fontFamily: mappedFamily,
      cssFont,
      colorHex: opColor || '#111827',
      hasExactColor: Boolean(opColor),
      bold,
      italic,
      underline,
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

  // Group into same-baseline rows (2-pass so Indic subscripts painted BEFORE or AFTER their base
  // consonant in the PDF stream ALWAYS attach to the parent Indic line bucket!)
  interface LineBucket {
    baselineYPt: number;
    avgFontSizePt: number;
    items: ExtractedItem[];
  }
  const buckets: LineBucket[] = [];
  const deferredSubscripts: ExtractedItem[] = [];
  let droppedBaselineSubscriptCount = 0;

  for (const entry of visibleItems) {
    const entryIsSubscriptOrMark =
      isIndicSubscriptOrMarkOnly(entry.str) || startsWithIndicDependentMark(entry.str);
    if (entryIsSubscriptOrMark) {
      deferredSubscripts.push(entry);
      continue;
    }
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

  // Pass 2: Attach all deferred Indic subscripts & dependent marks to their overlapping parent baseline bucket
  for (const entry of deferredSubscripts) {
    let bestBucket = buckets.find((b) => {
      const tol = Math.max(2.0, Math.min(b.avgFontSizePt, entry.fontSizePt) * 0.32);
      return Math.abs(b.baselineYPt - entry.baselineYPt) <= tol;
    });
    if (!bestBucket) {
      let bestDist = Infinity;
      for (const b of buckets) {
        const dy = Math.abs(entry.baselineYPt - b.baselineYPt);
        const maxSubDy = Math.max(5.5, b.avgFontSizePt * 0.88);
        if (dy > maxSubDy) continue;
        const overlapsHoriz = b.items.some(
          (bi) =>
            hasIndicOrCombiningChars(bi.str) &&
            entry.xPt <= bi.endXPt + b.avgFontSizePt * 0.7 &&
            entry.endXPt >= bi.xPt - b.avgFontSizePt * 0.7,
        );
        if (overlapsHoriz && dy < bestDist) {
          bestDist = dy;
          bestBucket = b;
        }
      }
      if (bestBucket) {
        droppedBaselineSubscriptCount += 1;
      }
    }
    if (bestBucket) {
      bestBucket.items.push(entry);
    } else {
      buckets.push({
        baselineYPt: entry.baselineYPt,
        avgFontSizePt: entry.fontSizePt,
        items: [entry],
      });
    }
  }

  // Detect orphan below-baseline single-consonant Indic runs (PDFs that paint subscript ottulu/vattu
  // as a separate smaller consonant below the main baseline WITHOUT emitting a virama!)
  if (pageHasRawIndic && buckets.length > 1) {
    for (const subB of buckets) {
      const onlyTinyIndicConsonants = subB.items.every((it) => {
        const t = it.str.trim();
        return t.length <= 2 && /^[\u0915-\u0D39]+$/.test(t);
      });
      if (!onlyTinyIndicConsonants) continue;
      const sitsBelowParentIndic = buckets.some((parentB) => {
        if (parentB === subB) return false;
        const dy = subB.baselineYPt - parentB.baselineYPt;
        if (dy <= parentB.avgFontSizePt * 0.25 || dy > parentB.avgFontSizePt * 0.9) return false;
        return parentB.items.some(
          (pi) =>
            hasIndicOrCombiningChars(pi.str) &&
            subB.items.some(
              (si) => si.xPt <= pi.endXPt + parentB.avgFontSizePt * 0.5 && si.endXPt >= pi.xPt - parentB.avgFontSizePt * 0.5,
            ),
        );
      });
      if (sitsBelowParentIndic) {
        droppedBaselineSubscriptCount += subB.items.length;
      }
    }
  }

  buckets.sort((a, b) => a.baselineYPt - b.baselineYPt);

  // Page-Wide Vertical Column Gutter River Detector (XY-Cut whitespace river analysis):
  // Finds consistent vertical gutters shared across 3+ rows (e.g., 1.5%-3% magazine/newspaper
  // column gaps) so two side-by-side columns are NEVER glued into one full-width line,
  // while genuine full-width single lines (headlines, subheadings, footers) remain 100% intact!
  interface GutterCorridor {
    x0: number;
    x1: number;
    minY: number;
    maxY: number;
    rows: number;
    x0s: number[];
    x1s: number[];
  }
  const candidateCorridors: GutterCorridor[] = [];
  const minRiverGapPt = Math.max(5.5, vp.width * 0.0115);
  const minOverlapPt = Math.max(2.0, vp.width * 0.004);

  for (const bucket of buckets) {
    if (bucket.items.length < 2) continue;
    const sorted = [...bucket.items].sort((a, b) => a.xPt - b.xPt);
    const rowStartX = sorted[0].xPt;
    const rowEndX = Math.max(...sorted.map((s) => s.endXPt));
    let runMaxEndX = sorted[0].endXPt;

    for (let i = 1; i < sorted.length; i++) {
      const it = sorted[i];
      const gap = it.xPt - runMaxEndX;
      if (
        gap >= minRiverGapPt &&
        runMaxEndX > vp.width * 0.14 &&
        it.xPt < vp.width * 0.86 &&
        runMaxEndX - rowStartX >= vp.width * 0.04 &&
        rowEndX - it.xPt >= vp.width * 0.04
      ) {
        const gx0 = runMaxEndX;
        const gx1 = it.xPt;
        const match = candidateCorridors.find((c) => {
          const overlap = Math.min(c.x1, gx1) - Math.max(c.x0, gx0);
          return overlap >= minOverlapPt;
        });
        if (match) {
          match.x0s.push(gx0);
          match.x1s.push(gx1);
          match.x0 = Math.max(match.x0, Math.min(gx0, match.x1 - minOverlapPt));
          match.x1 = Math.min(match.x1, Math.max(gx1, match.x0 + minOverlapPt));
          match.minY = Math.min(match.minY, bucket.baselineYPt);
          match.maxY = Math.max(match.maxY, bucket.baselineYPt);
          match.rows += 1;
        } else {
          candidateCorridors.push({
            x0: gx0,
            x1: gx1,
            minY: bucket.baselineYPt,
            maxY: bucket.baselineYPt,
            rows: 1,
            x0s: [gx0],
            x1s: [gx1],
          });
        }
      }
      runMaxEndX = Math.max(runMaxEndX, it.endXPt);
    }
  }

  const verticalGutters = candidateCorridors
    .filter((c) => {
      const sorted0 = [...c.x0s].sort((a, b) => a - b);
      const sorted1 = [...c.x1s].sort((a, b) => a - b);
      const medX0 = sorted0[Math.floor(sorted0.length / 2)] ?? c.x0;
      const medX1 = sorted1[Math.floor(sorted1.length / 2)] ?? c.x1;
      const medW = medX1 - medX0;
      return c.rows >= 3 || (c.rows >= 2 && medW >= vp.width * 0.028);
    })
    .map((c) => {
      const sorted0 = [...c.x0s].sort((a, b) => a - b);
      const sorted1 = [...c.x1s].sort((a, b) => a - b);
      const medX0 = sorted0[Math.floor(sorted0.length / 2)] ?? c.x0;
      const medX1 = sorted1[Math.floor(sorted1.length / 2)] ?? c.x1;
      return {
        x0: medX0,
        x1: medX1,
        minY: c.minY,
        maxY: c.maxY,
      };
    });

  const lines: string[] = [];
  const regions: DetectedTextRegion[] = [];
  const usedIds = new Set<string>();

  for (const bucket of buckets) {
    const bucketHasIndic = bucket.items.some((it) => hasIndicOrCombiningChars(it.str));
    if (!bucketHasIndic) {
      bucket.items.sort((a, b) => a.xPt - b.xPt || a.order - b.order);
    } else {
      // Strictly transitive sort first (required by V8 TimSort), then resolve overlapping Indic
      // base + subscript/mark clusters cleanly so subscripts always follow their base consonant!
      bucket.items.sort((a, b) => {
        if (a.xPt !== b.xPt) return a.xPt - b.xPt;
        const aMark = isIndicSubscriptOrMarkOnly(a.str) || startsWithIndicDependentMark(a.str) ? 1 : 0;
        const bMark = isIndicSubscriptOrMarkOnly(b.str) || startsWithIndicDependentMark(b.str) ? 1 : 0;
        if (aMark !== bMark) return aMark - bMark;
        return a.order - b.order;
      });
      // Reorder immediately overlapping glyph pairs if a subscript/mark landed slightly left of its base
      for (let idx = 0; idx < bucket.items.length - 1; idx++) {
        const cur = bucket.items[idx];
        const nxt = bucket.items[idx + 1];
        const curIsSub = isIndicSubscriptOrMarkOnly(cur.str);
        const nxtIsBase = !isIndicSubscriptOrMarkOnly(nxt.str) && !startsWithIndicDependentMark(nxt.str);
        const tol = Math.max(cur.fontSizePt, nxt.fontSizePt) * 0.45;
        if (curIsSub && nxtIsBase && Math.abs(nxt.xPt - cur.xPt) <= tol) {
          bucket.items[idx] = nxt;
          bucket.items[idx + 1] = cur;
        }
      }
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
        startsWithIndicDependentMark(it.str) ||
        isIndicSubscriptOrMarkOnly(it.str) ||
        endsWithNonTamilVirama(prev.str);

      const crossesColumnGutter = verticalGutters.some(
        (g) =>
          bucket.baselineYPt >= g.minY - 8 &&
          bucket.baselineYPt <= g.maxY + 8 &&
          prevMaxEndX <= g.x1 + 3 &&
          it.xPt >= g.x0 - 3 &&
          gap >= Math.max(4.5, vp.width * 0.0095),
      );

      const shouldSplit =
        !mustStayAttached &&
        (crossesColumnGutter ||
          gap > avgFont * 1.05 ||
          fontDiff > 0.18 ||
          prev.bold !== it.bold ||
          prev.italic !== it.italic ||
          prev.underline !== it.underline ||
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
        underline: seg.dominant.underline,
      });
    });
  }

  // Deterministic flag: PDF page has Indic text AND raw PDF glyphs show unmapped/dropped subscripts or conjuncts
  const indicSubscriptSuspect =
    pageHasRawIndic &&
    (opListUnmappedGlyphs >= 2 ||
      rawCorruptIndicChars >= 1 ||
      droppedBaselineSubscriptCount >= 2);

  if (regions.length > 0) {
    const ordered = regionsToReadingOrderOutput(regions);
    return {
      regions: ordered.orderedRegions,
      lines: ordered.lines.length > 0 ? ordered.lines : lines,
      indicSubscriptSuspect,
    };
  }

  return { regions, lines, indicSubscriptSuspect };
}

/**
 * Extracts embedded raster images from a PDF page via the PDF operator list
 * (tracking CTM save/restore/transform stacks accurately across all rotations).
 * Enables Adobe/Sejda-class Click-to-Replace, Move/Resize, and Delete on embedded PDF images.
 */
/**
 * Merges tiled/striped or closely abutting embedded PDF image regions into complete full-image boxes
 * (common when Word/PowerPoint/scanners split one photo into multiple horizontal strips).
 */
function mergeAdjacentImageBoxes(
  boxes: DetectedImageRegion[],
  gapTol = 0.009,
): DetectedImageRegion[] {
  if (boxes.length <= 1) return boxes;
  const list = boxes.map((b) => ({ ...b }));
  let changed = true;
  let guard = 0;
  while (changed && guard < 24) {
    changed = false;
    guard++;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        if ((a.kind || 'image') !== (b.kind || 'image')) continue;
        const ax2 = a.x + a.width;
        const ay2 = a.y + a.height;
        const bx2 = b.x + b.width;
        const by2 = b.y + b.height;

        const overlapX = Math.max(0, Math.min(ax2, bx2) - Math.max(a.x, b.x));
        const overlapY = Math.max(0, Math.min(ay2, by2) - Math.max(a.y, b.y));
        const minW = Math.max(0.0001, Math.min(a.width, b.width));
        const minH = Math.max(0.0001, Math.min(a.height, b.height));
        const gapX = Math.max(0, Math.max(a.x, b.x) - Math.min(ax2, bx2));
        const gapY = Math.max(0, Math.max(a.y, b.y) - Math.min(ay2, by2));

        const interArea = overlapX * overlapY;
        const minArea = Math.max(0.00001, Math.min(a.width * a.height, b.width * b.height));
        const stronglyOverlapping = interArea / minArea >= 0.18;
        const verticallyStackedStrip = gapY <= gapTol && overlapX / minW >= 0.48;
        const horizontallyTiledStrip = gapX <= gapTol && overlapY / minH >= 0.48;

        if (stronglyOverlapping || verticallyStackedStrip || horizontallyTiledStrip) {
          const nx = Math.min(a.x, b.x);
          const ny = Math.min(a.y, b.y);
          const nw = Math.max(ax2, bx2) - nx;
          const nh = Math.max(ay2, by2) - ny;
          // Never accidentally merge separate elements into a full-page background
          if (nw > 0.94 && nh > 0.94) continue;
          list[i] = {
            ...a,
            x: nx,
            y: ny,
            width: nw,
            height: nh,
          };
          list.splice(j, 1);
          changed = true;
          break;
        }
      }
      if (changed) break;
    }
  }
  return list;
}

export async function extractPageImageRegions(
  page: pdfjsLib.PDFPageProxy,
  pageNumber: number,
  effectiveRotation?: number,
): Promise<DetectedImageRegion[]> {
  const rot = effectiveRotation !== undefined ? effectiveRotation : ((page.rotate || 0) % 360 + 360) % 360;
  const vp1 = page.getViewport({ scale: 1.0, rotation: rot });
  const pageW = Math.max(1, vp1.width);
  const pageH = Math.max(1, vp1.height);

  try {
    const [opList, pdfAnnots] = await Promise.all([
      page.getOperatorList(),
      page.getAnnotations({ intent: 'display' }).catch(() => [] as Array<Record<string, unknown>>),
    ]);
    const { OPS } = pdfjsLib;
    const opsAny = OPS as Record<string, number>;
    const stack: number[][] = [];
    let ctm: number[] = [1, 0, 0, 1, 0, 0];
    const mcStack: string[] = [];
    const found: DetectedImageRegion[] = [];

    for (let i = 0; i < opList.fnArray.length; i++) {
      const fn = opList.fnArray[i];
      const args = opList.argsArray[i];

      if (fn === opsAny.beginMarkedContent || fn === opsAny.beginMarkedContentProps) {
        const tag = Array.isArray(args) && typeof args[0] === 'string' ? args[0] : '';
        mcStack.push(tag);
      } else if (fn === opsAny.endMarkedContent) {
        mcStack.pop();
      } else if (fn === OPS.save) {
        stack.push([...ctm]);
      } else if (fn === OPS.restore) {
        ctm = stack.pop() || [1, 0, 0, 1, 0, 0];
      } else if (fn === opsAny.paintFormXObjectBegin) {
        stack.push([...ctm]);
        if (Array.isArray(args) && Array.isArray(args[0]) && args[0].length >= 6) {
          ctm = pdfjsLib.Util.transform(ctm, args[0] as number[]);
        }
      } else if (fn === opsAny.paintFormXObjectEnd) {
        ctm = stack.pop() || [1, 0, 0, 1, 0, 0];
      } else if (fn === OPS.transform && Array.isArray(args) && args.length >= 6) {
        ctm = pdfjsLib.Util.transform(ctm, args as number[]);
      } else if (
        fn === OPS.paintImageXObject ||
        fn === OPS.paintInlineImageXObject ||
        fn === OPS.paintImageXObjectRepeat ||
        fn === opsAny.paintImageMaskXObject ||
        fn === opsAny.paintInlineImageXObjectGroup ||
        fn === opsAny.paintJpegXObject
      ) {
        // Never treat Smart-Scan Unicode glyph renders as editable photos
        if (mcStack.includes('DocFlowTextGlyph')) continue;
        const isTaggedSignature = mcStack.includes('DocFlowSignature');

        // Project the unit image square (0,0)-(1,1) into viewport pixel space
        const fullM = pdfjsLib.Util.transform(vp1.transform, ctm);
        const corners: Array<[number, number]> = [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ].map(([ux, uy]) => [
          fullM[0] * ux + fullM[2] * uy + fullM[4],
          fullM[1] * ux + fullM[3] * uy + fullM[5],
        ]);
        const xs = corners.map((c) => c[0]);
        const ys = corners.map((c) => c[1]);
        const minX = Math.max(0, Math.min(...xs));
        const maxX = Math.min(pageW, Math.max(...xs));
        const minY = Math.max(0, Math.min(...ys));
        const maxY = Math.min(pageH, Math.max(...ys));

        const x = minX / pageW;
        const y = minY / pageH;
        const width = (maxX - minX) / pageW;
        const height = (maxY - minY) / pageH;

        // Ignore tiny 1px spacer/mask tiles and full-page background scans (>94% both axes)
        if (width < 0.015 || height < 0.012) continue;
        if (width > 0.94 && height > 0.94) continue;

        // Deduplicate nearly identical overlapping image ops (e.g. SMask + image)
        const dup = found.some(
          (prev) =>
            Math.abs(prev.x - x) < 0.01 &&
            Math.abs(prev.y - y) < 0.01 &&
            Math.abs(prev.width - width) < 0.012 &&
            Math.abs(prev.height - height) < 0.012,
        );
        if (dup) continue;

        found.push({
          id: `p${pageNumber}_img_${found.length}`,
          pageNumber,
          x,
          y,
          width,
          height,
          bgHex: '#FFFFFF',
          kind: isTaggedSignature ? 'signature' : 'image',
        });
      }
    }

    // Also detect PDF digital signature widgets & ink/stamp annotations so signatures are editable as images
    const sigRegions: DetectedImageRegion[] = [];
    for (const a of pdfAnnots) {
      const subtype = String(a.subtype || '');
      const fieldType = String(a.fieldType || '');
      const rect = a.rect as number[] | undefined;
      if (!Array.isArray(rect) || rect.length < 4) continue;
      const isSigOrStamp =
        fieldType === 'Sig' ||
        subtype === 'Stamp' ||
        subtype === 'Ink';
      if (!isSigOrStamp) continue;

      const [vx1, vy1] = vp1.convertToViewportPoint(rect[0], rect[1]);
      const [vx2, vy2] = vp1.convertToViewportPoint(rect[2], rect[3]);
      const minX = Math.max(0, Math.min(vx1, vx2));
      const maxX = Math.min(pageW, Math.max(vx1, vx2));
      const minY = Math.max(0, Math.min(vy1, vy2));
      const maxY = Math.min(pageH, Math.max(vy1, vy2));
      const x = minX / pageW;
      const y = minY / pageH;
      const width = (maxX - minX) / pageW;
      const height = (maxY - minY) / pageH;
      if (width < 0.025 || height < 0.015 || (width > 0.9 && height > 0.9)) continue;
      sigRegions.push({
        id: `p${pageNumber}_sigannot_${sigRegions.length}`,
        pageNumber,
        x,
        y,
        width,
        height,
        bgHex: '#FFFFFF',
        kind: 'signature',
      });
    }

    const mergedEmbedded = mergeAdjacentImageBoxes(found, 0.012).map((r, idx) => ({
      ...r,
      id: `p${pageNumber}_img_${idx}`,
    }));

    return [...mergedEmbedded, ...sigRegions];
  } catch {
    return [];
  }
}

/**
 * Combines native embedded PDF images with canvas-detected photos, logos, and handwritten/vector signatures,
 * preferring fuller enclosing boxes when both detectors find overlapping regions.
 */
export function mergeDetectedImageRegions(
  nativeRegions: DetectedImageRegion[],
  visualRegions: DetectedImageRegion[],
): DetectedImageRegion[] {
  const combined: DetectedImageRegion[] = [...nativeRegions];
  for (const vis of visualRegions) {
    let matchedIdx = -1;
    let bestOverlap = 0;
    for (let i = 0; i < combined.length; i++) {
      const cur = combined[i];
      const ix = Math.max(0, Math.min(cur.x + cur.width, vis.x + vis.width) - Math.max(cur.x, vis.x));
      const iy = Math.max(0, Math.min(cur.y + cur.height, vis.y + vis.height) - Math.max(cur.y, vis.y));
      const inter = ix * iy;
      if (inter <= 0) continue;
      const minArea = Math.max(0.00001, Math.min(cur.width * cur.height, vis.width * vis.height));
      const ratio = inter / minArea;
      if (ratio > bestOverlap) {
        bestOverlap = ratio;
        matchedIdx = i;
      }
    }
    if (matchedIdx >= 0 && bestOverlap >= 0.35) {
      // If visual region encloses a fragmented native strip without blowing up to full page, expand to the union
      const cur = combined[matchedIdx];
      const ux = Math.min(cur.x, vis.x);
      const uy = Math.min(cur.y, vis.y);
      const uw = Math.max(cur.x + cur.width, vis.x + vis.width) - ux;
      const uh = Math.max(cur.y + cur.height, vis.y + vis.height) - uy;
      const curArea = cur.width * cur.height;
      const unionArea = uw * uh;
      if (unionArea <= curArea * 2.8 && !(uw > 0.92 && uh > 0.92)) {
        combined[matchedIdx] = {
          ...cur,
          x: ux,
          y: uy,
          width: uw,
          height: uh,
          kind: cur.kind === 'signature' || vis.kind === 'signature' ? 'signature' : 'image',
        };
      }
    } else {
      combined.push(vis);
    }
  }
  return mergeAdjacentImageBoxes(combined, 0.01);
}

/**
 * Automatically identifies FULL photographic images, logos, diagrams, stamps, AND handwritten/vector
 * signatures from the rendered page canvas.
 * - Uses morphological closing + fragment merging + pixel-level ink boundary expansion so full
 *   photos (including white shirts, light skies, dark hair, or borders) are captured completely.
 * - Runs a dedicated pen-ink / cursive stroke pass outside text lines to detect signatures.
 */
export function detectVisualPhotoRegionsFromCanvas(
  canvas: HTMLCanvasElement,
  pageNumber: number,
  textRegions: Array<{ x: number; y: number; width: number; height: number }> = [],
): DetectedImageRegion[] {
  if (!canvas || canvas.width < 60 || canvas.height < 60) return [];
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];

  const gridCols = 80;
  const gridRows = 104;
  const cw = canvas.width;
  const ch = canvas.height;
  let imgData: ImageData;
  try {
    imgData = ctx.getImageData(0, 0, cw, ch);
  } catch {
    return [];
  }
  const { data } = imgData;

  // Estimate dominant paper background color from page margins
  let paperR = 250;
  let paperG = 250;
  let paperB = 250;
  {
    const rs: number[] = [];
    const gs: number[] = [];
    const bs: number[] = [];
    for (let i = 0; i < 40; i++) {
      const rx = Math.floor((cw * i) / 40);
      const ry = Math.floor((ch * i) / 40);
      for (const [px, py] of [
        [rx, 4],
        [rx, ch - 5],
        [4, ry],
        [cw - 5, ry],
      ]) {
        const off = (Math.max(0, Math.min(ch - 1, py)) * cw + Math.max(0, Math.min(cw - 1, px))) * 4;
        rs.push(data[off]);
        gs.push(data[off + 1]);
        bs.push(data[off + 2]);
      }
    }
    rs.sort((a, b) => a - b);
    gs.sort((a, b) => a - b);
    bs.sort((a, b) => a - b);
    const mid = Math.floor(rs.length * 0.65);
    paperR = rs[mid] ?? 250;
    paperG = gs[mid] ?? 250;
    paperB = bs[mid] ?? 250;
  }

  // Pre-mark cells covered by known text lines so text paragraphs never merge into photos or signatures
  const textCellMask = new Uint8Array(gridCols * gridRows);
  for (const tr of textRegions) {
    if (tr.width <= 0 || tr.height <= 0) continue;
    const c0 = Math.max(0, Math.floor((tr.x - 0.002) * gridCols));
    const c1 = Math.min(gridCols - 1, Math.ceil((tr.x + tr.width + 0.002) * gridCols));
    const r0 = Math.max(0, Math.floor((tr.y - 0.002) * gridRows));
    const r1 = Math.min(gridRows - 1, Math.ceil((tr.y + tr.height + 0.002) * gridRows));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        textCellMask[r * gridCols + c] = 1;
      }
    }
  }

  const photoMask = new Uint8Array(gridCols * gridRows);
  const sigInkMask = new Uint8Array(gridCols * gridRows);
  const cellNonPaper = new Float32Array(gridCols * gridRows);
  const cellW = cw / gridCols;
  const cellH = ch / gridRows;

  for (let gr = 0; gr < gridRows; gr++) {
    const y0 = Math.floor(gr * cellH);
    const y1 = Math.min(ch, Math.ceil((gr + 1) * cellH));
    for (let gc = 0; gc < gridCols; gc++) {
      const x0 = Math.floor(gc * cellW);
      const x1 = Math.min(cw, Math.ceil((gc + 1) * cellW));
      const stepX = Math.max(1, Math.floor((x1 - x0) / 7));
      const stepY = Math.max(1, Math.floor((y1 - y0) / 7));

      let total = 0;
      let nonPaper = 0;
      let colorful = 0;
      let penColor = 0;
      let midTone = 0;
      let darkInk = 0;
      let lumSum = 0;
      let lumSqSum = 0;

      for (let py = y0; py < y1; py += stepY) {
        const rowOff = py * cw;
        for (let px = x0; px < x1; px += stepX) {
          const off = (rowOff + px) * 4;
          const r = data[off];
          const g = data[off + 1];
          const b = data[off + 2];
          total++;
          const dist = Math.abs(r - paperR) + Math.abs(g - paperG) + Math.abs(b - paperB);
          if (dist > 40) nonPaper++;
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const sat = maxC - minC;
          if (sat > 22 && dist > 32) colorful++;
          // Blue / indigo / purple / teal / dark-green pen ink typical of wet signatures & stamps
          if (sat > 16 && dist > 35 && (b > r + 10 || g > r + 14 || r > g + 22)) penColor++;
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum > 38 && lum < 222 && dist > 34) midTone++;
          if (lum < 160 && dist > 48) darkInk++;
          lumSum += lum;
          lumSqSum += lum * lum;
        }
      }

      if (total === 0) continue;
      const idx = gr * gridCols + gc;
      const nonPaperRatio = nonPaper / total;
      const colorRatio = colorful / total;
      const penColorRatio = penColor / total;
      const midToneRatio = midTone / total;
      const darkInkRatio = darkInk / total;
      const mean = lumSum / total;
      const variance = Math.max(0, lumSqSum / total - mean * mean);
      cellNonPaper[idx] = nonPaperRatio;

      // 1. Photo / Logo / Graphic / Illustration cell
      const isTextCell = textCellMask[idx] === 1;
      if (
        colorRatio >= 0.16 ||
        (nonPaperRatio >= 0.34 && midToneRatio >= 0.25) ||
        (nonPaperRatio >= 0.52 && variance < 5500) ||
        (!isTextCell && nonPaperRatio >= 0.28 && darkInkRatio >= 0.22)
      ) {
        photoMask[idx] = 1;
      }

      // 2. Signature / Wet Ink / Stamp stroke cell (strictly outside extracted text lines)
      if (
        !isTextCell &&
        (penColorRatio >= 0.045 ||
          (darkInkRatio >= 0.045 && darkInkRatio <= 0.65 && nonPaperRatio <= 0.72))
      ) {
        sigInkMask[idx] = 1;
      }
    }
  }

  // Helper: morphological closing (dilate radius r -> erode radius rErode) to keep full photos whole
  const morphClose = (src: Uint8Array, rx: number, ry: number, erX: number, erY: number): Uint8Array => {
    const dil = new Uint8Array(gridCols * gridRows);
    for (let r = 0; r < gridRows; r++) {
      for (let c = 0; c < gridCols; c++) {
        if (!src[r * gridCols + c]) continue;
        const r0 = Math.max(0, r - ry);
        const r1 = Math.min(gridRows - 1, r + ry);
        const c0 = Math.max(0, c - rx);
        const c1 = Math.min(gridCols - 1, c + rx);
        for (let nr = r0; nr <= r1; nr++) {
          for (let nc = c0; nc <= c1; nc++) {
            dil[nr * gridCols + nc] = 1;
          }
        }
      }
    }
    if (erX <= 0 && erY <= 0) return dil;
    const ero = new Uint8Array(gridCols * gridRows);
    for (let r = 0; r < gridRows; r++) {
      for (let c = 0; c < gridCols; c++) {
        let allSet = 1;
        const r0 = Math.max(0, r - erY);
        const r1 = Math.min(gridRows - 1, r + erY);
        const c0 = Math.max(0, c - erX);
        const c1 = Math.min(gridCols - 1, c + erX);
        for (let nr = r0; nr <= r1 && allSet; nr++) {
          for (let nc = c0; nc <= c1; nc++) {
            if (!dil[nr * gridCols + nc]) {
              allSet = 0;
              break;
            }
          }
        }
        ero[r * gridCols + c] = allSet;
      }
    }
    return ero;
  };

  // Helper: pixel-level outward edge expansion so light borders/shirts/hair/frames inside a photo are never cut off
  const expandBoxToPixelEdges = (
    box: { x: number; y: number; width: number; height: number },
    isSignature: boolean,
  ): { x: number; y: number; width: number; height: number } => {
    let px0 = Math.max(0, Math.floor(box.x * cw));
    let py0 = Math.max(0, Math.floor(box.y * ch));
    let px1 = Math.min(cw - 1, Math.ceil((box.x + box.width) * cw));
    let py1 = Math.min(ch - 1, Math.ceil((box.y + box.height) * ch));

    const maxExpandX = Math.round(cw * (isSignature ? 0.03 : 0.06));
    const maxExpandY = Math.round(ch * (isSignature ? 0.025 : 0.06));
    const rowInkFrac = (y: number, xStart: number, xEnd: number): number => {
      if (y < 0 || y >= ch || xEnd <= xStart) return 0;
      const step = Math.max(1, Math.floor((xEnd - xStart) / 60));
      let n = 0;
      let ink = 0;
      const rowOff = y * cw;
      for (let x = xStart; x <= xEnd; x += step) {
        const off = (rowOff + x) * 4;
        const dist =
          Math.abs(data[off] - paperR) +
          Math.abs(data[off + 1] - paperG) +
          Math.abs(data[off + 2] - paperB);
        if (dist > 36) ink++;
        n++;
      }
      return n > 0 ? ink / n : 0;
    };
    const colInkFrac = (x: number, yStart: number, yEnd: number): number => {
      if (x < 0 || x >= cw || yEnd <= yStart) return 0;
      const step = Math.max(1, Math.floor((yEnd - yStart) / 60));
      let n = 0;
      let ink = 0;
      for (let y = yStart; y <= yEnd; y += step) {
        const off = (y * cw + x) * 4;
        const dist =
          Math.abs(data[off] - paperR) +
          Math.abs(data[off + 1] - paperG) +
          Math.abs(data[off + 2] - paperB);
        if (dist > 36) ink++;
        n++;
      }
      return n > 0 ? ink / n : 0;
    };

    const hitsText = (nx0: number, ny0: number, nx1: number, ny1: number): boolean => {
      const fx = nx0 / cw;
      const fy = ny0 / ch;
      const fw = (nx1 - nx0) / cw;
      const fh = (ny1 - ny0) / ch;
      for (const tr of textRegions) {
        const ix = Math.max(0, Math.min(fx + fw, tr.x + tr.width) - Math.max(fx, tr.x));
        const iy = Math.max(0, Math.min(fy + fh, tr.y + tr.height) - Math.max(fy, tr.y));
        if (ix * iy > tr.width * tr.height * 0.4) return true;
      }
      return false;
    };

    const minFrac = isSignature ? 0.025 : 0.06;
    const maxBlankRun = isSignature ? 3 : 5;

    // Expand Up
    let blanks = 0;
    let bestY0 = py0;
    for (let dy = 1; dy <= maxExpandY && py0 - dy >= 0; dy++) {
      const y = py0 - dy;
      if (rowInkFrac(y, px0, px1) >= minFrac) {
        if (!hitsText(px0, y, px1, py0)) {
          bestY0 = y;
          blanks = 0;
        } else {
          break;
        }
      } else if (++blanks > maxBlankRun) {
        break;
      }
    }
    py0 = bestY0;

    // Expand Down
    blanks = 0;
    let bestY1 = py1;
    for (let dy = 1; dy <= maxExpandY && py1 + dy < ch; dy++) {
      const y = py1 + dy;
      if (rowInkFrac(y, px0, px1) >= minFrac) {
        if (!hitsText(px0, py1, px1, y)) {
          bestY1 = y;
          blanks = 0;
        } else {
          break;
        }
      } else if (++blanks > maxBlankRun) {
        break;
      }
    }
    py1 = bestY1;

    // Expand Left
    blanks = 0;
    let bestX0 = px0;
    for (let dx = 1; dx <= maxExpandX && px0 - dx >= 0; dx++) {
      const x = px0 - dx;
      if (colInkFrac(x, py0, py1) >= minFrac) {
        if (!hitsText(x, py0, px0, py1)) {
          bestX0 = x;
          blanks = 0;
        } else {
          break;
        }
      } else if (++blanks > maxBlankRun) {
        break;
      }
    }
    px0 = bestX0;

    // Expand Right
    blanks = 0;
    let bestX1 = px1;
    for (let dx = 1; dx <= maxExpandX && px1 + dx < cw; dx++) {
      const x = px1 + dx;
      if (colInkFrac(x, py0, py1) >= minFrac) {
        if (!hitsText(px1, py0, x, py1)) {
          bestX1 = x;
          blanks = 0;
        } else {
          break;
        }
      } else if (++blanks > maxBlankRun) {
        break;
      }
    }
    px1 = bestX1;

    const padX = Math.max(2, Math.round(cw * 0.004));
    const padY = Math.max(2, Math.round(ch * 0.004));
    const fx0 = Math.max(0, px0 - padX) / cw;
    const fy0 = Math.max(0, py0 - padY) / ch;
    const fx1 = Math.min(cw, px1 + padX) / cw;
    const fy1 = Math.min(ch, py1 + padY) / ch;
    return { x: fx0, y: fy0, width: Math.max(0.02, fx1 - fx0), height: Math.max(0.015, fy1 - fy0) };
  };

  // --- PASS 1: Full Photos, Logos, Charts & Diagrams ---
  const closedPhoto = morphClose(photoMask, 2, 2, 1, 1);
  const visitedPhoto = new Uint8Array(gridCols * gridRows);
  const photoBoxes: DetectedImageRegion[] = [];

  for (let gr = 0; gr < gridRows; gr++) {
    for (let gc = 0; gc < gridCols; gc++) {
      const start = gr * gridCols + gc;
      if (!closedPhoto[start] || visitedPhoto[start]) continue;
      const queue: number[] = [start];
      visitedPhoto[start] = 1;
      let minC = gc;
      let maxC = gc;
      let minR = gr;
      let maxR = gr;
      let count = 0;
      let rawInkCount = 0;

      while (queue.length > 0) {
        const cur = queue.pop()!;
        count++;
        if (photoMask[cur]) rawInkCount++;
        const r = Math.floor(cur / gridCols);
        const c = cur % gridCols;
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
        const dirs = [
          [r - 1, c],
          [r + 1, c],
          [r, c - 1],
          [r, c + 1],
        ];
        for (const [nr, nc] of dirs) {
          if (nr < 0 || nr >= gridRows || nc < 0 || nc >= gridCols) continue;
          const nIdx = nr * gridCols + nc;
          if (closedPhoto[nIdx] && !visitedPhoto[nIdx]) {
            visitedPhoto[nIdx] = 1;
            queue.push(nIdx);
          }
        }
      }

      const x = minC / gridCols;
      const y = minR / gridRows;
      const width = (maxC - minC + 1) / gridCols;
      const height = (maxR - minR + 1) / gridRows;
      const areaCells = (maxC - minC + 1) * (maxR - minR + 1);
      const fillDensity = count / Math.max(1, areaCells);

      if (rawInkCount < 4) continue;
      if (width < 0.045 || height < 0.035) continue;
      if (width > 0.92 && height > 0.92) continue;
      if (width / Math.max(0.001, height) > 10 || height / Math.max(0.001, width) > 10) continue;
      if (fillDensity < 0.22) continue;

      let textCoverArea = 0;
      for (const tr of textRegions) {
        const ix = Math.max(0, Math.min(x + width, tr.x + tr.width) - Math.max(x, tr.x));
        const iy = Math.max(0, Math.min(y + height, tr.y + tr.height) - Math.max(y, tr.y));
        textCoverArea += ix * iy;
      }
      if (textCoverArea / Math.max(0.0001, width * height) > 0.42) continue;

      photoBoxes.push({
        id: `p${pageNumber}_vimg_${photoBoxes.length}`,
        pageNumber,
        x,
        y,
        width,
        height,
        bgHex: '#FFFFFF',
        kind: 'image',
      });
    }
  }

  // Merge fragments belonging to the same photo (up to 2.6% gap) and snap cleanly to outer pixel edges
  const mergedPhotos = mergeAdjacentImageBoxes(photoBoxes, 0.026)
    .map((b) => ({
      ...b,
      ...expandBoxToPixelEdges(b, false),
    }))
    .sort((a, b) => b.width * b.height - a.width * a.height)
    .slice(0, 12);

  // --- PASS 2: Handwritten / Scanned Signatures & Ink Stamps ---
  // Exclude cells already inside detected photos
  for (const pb of mergedPhotos) {
    const c0 = Math.max(0, Math.floor(pb.x * gridCols));
    const c1 = Math.min(gridCols - 1, Math.ceil((pb.x + pb.width) * gridCols));
    const r0 = Math.max(0, Math.floor(pb.y * gridRows));
    const r1 = Math.min(gridRows - 1, Math.ceil((pb.y + pb.height) * gridRows));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        sigInkMask[r * gridCols + c] = 0;
      }
    }
  }

  // Join cursive signature strokes horizontally (rx=2) and vertically (ry=1)
  const closedSig = morphClose(sigInkMask, 2, 1, 0, 0);
  const visitedSig = new Uint8Array(gridCols * gridRows);
  const sigBoxes: DetectedImageRegion[] = [];

  for (let gr = 0; gr < gridRows; gr++) {
    for (let gc = 0; gc < gridCols; gc++) {
      const start = gr * gridCols + gc;
      if (!closedSig[start] || visitedSig[start]) continue;
      const queue: number[] = [start];
      visitedSig[start] = 1;
      let minC = gc;
      let maxC = gc;
      let minR = gr;
      let maxR = gr;
      let rawSigCells = 0;
      let maxCellInk = 0;

      while (queue.length > 0) {
        const cur = queue.pop()!;
        const r = Math.floor(cur / gridCols);
        const c = cur % gridCols;
        if (sigInkMask[cur]) {
          rawSigCells++;
          if (cellNonPaper[cur] > maxCellInk) maxCellInk = cellNonPaper[cur];
          if (c < minC) minC = c;
          if (c > maxC) maxC = c;
          if (r < minR) minR = r;
          if (r > maxR) maxR = r;
        }
        const dirs = [
          [r - 1, c],
          [r + 1, c],
          [r, c - 1],
          [r, c + 1],
        ];
        for (const [nr, nc] of dirs) {
          if (nr < 0 || nr >= gridRows || nc < 0 || nc >= gridCols) continue;
          const nIdx = nr * gridCols + nc;
          if (closedSig[nIdx] && !visitedSig[nIdx]) {
            visitedSig[nIdx] = 1;
            queue.push(nIdx);
          }
        }
      }

      if (rawSigCells < 3 || maxCellInk < 0.06) continue;
      const x = minC / gridCols;
      const y = minR / gridRows;
      const width = (maxC - minC + 1) / gridCols;
      const height = (maxR - minR + 1) / gridRows;
      const aspect = width / Math.max(0.001, height);

      // Signatures have realistic size (not tiny specks, not thin 1-cell table borders, not full paragraphs)
      if (width < 0.045 || width > 0.52) continue;
      if (height < 0.02 || height > 0.22) continue;
      if (aspect < 0.45 || aspect > 9.5) continue;

      // Reject pure thin horizontal/vertical table rules by verifying ink spans multiple vertical bands
      const rowSpan = maxR - minR + 1;
      const colSpan = maxC - minC + 1;
      if (rowSpan < 2 || colSpan < 3) continue;

      // Verify this cluster is not heavily overlapping extracted text lines
      let textCoverArea = 0;
      for (const tr of textRegions) {
        const ix = Math.max(0, Math.min(x + width, tr.x + tr.width) - Math.max(x, tr.x));
        const iy = Math.max(0, Math.min(y + height, tr.y + tr.height) - Math.max(y, tr.y));
        textCoverArea += ix * iy;
      }
      if (textCoverArea / Math.max(0.0001, width * height) > 0.25) continue;

      const expanded = expandBoxToPixelEdges({ x, y, width, height }, true);
      sigBoxes.push({
        id: `p${pageNumber}_vsig_${sigBoxes.length}`,
        pageNumber,
        ...expanded,
        bgHex: '#FFFFFF',
        kind: 'signature',
      });
    }
  }

  const mergedSigs = mergeAdjacentImageBoxes(sigBoxes, 0.02)
    .sort((a, b) => b.width * b.height - a.width * a.height)
    .slice(0, 8);

  const rawRegions: DetectedImageRegion[] = [...mergedPhotos, ...mergedSigs].map((r, idx) => ({
    ...r,
    id: r.kind === 'signature' ? `p${pageNumber}_vsig_${idx}` : `p${pageNumber}_vimg_${idx}`,
  }));

  return sampleImageRegionsBgFromCanvas(canvas, rawRegions);
}

/**
 * Samples the surrounding paper/cell background color around each detected embedded PDF image
 * so Delete Image and Replace Image blend seamlessly without leaving white rectangles on tinted pages.
 */
export function sampleImageRegionsBgFromCanvas(
  canvas: HTMLCanvasElement,
  images: DetectedImageRegion[],
): DetectedImageRegion[] {
  if (!images.length || canvas.width < 4 || canvas.height < 4) return images;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return images;

  let imgData: ImageData;
  try {
    imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  } catch {
    return images;
  }

  const { data, width: cw, height: ch } = imgData;
  const getPixel = (px: number, py: number): [number, number, number] => {
    const cx = Math.max(0, Math.min(cw - 1, Math.round(px)));
    const cy = Math.max(0, Math.min(ch - 1, Math.round(py)));
    const off = (cy * cw + cx) * 4;
    return [data[off], data[off + 1], data[off + 2]];
  };

  return images.map((img) => {
    const x0 = Math.floor(img.x * cw);
    const y0 = Math.floor(img.y * ch);
    const x1 = Math.ceil((img.x + img.width) * cw);
    const y1 = Math.ceil((img.y + img.height) * ch);
    const margin = Math.max(2, Math.min(6, Math.round(Math.min(cw, ch) * 0.004)));
    const samples: Array<[number, number, number]> = [];
    const steps = 8;
    for (let i = 0; i <= steps; i++) {
      const sx = x0 + ((x1 - x0) * i) / steps;
      const sy = y0 + ((y1 - y0) * i) / steps;
      samples.push(getPixel(sx, y0 - margin));
      samples.push(getPixel(sx, y1 + margin));
      samples.push(getPixel(x0 - margin, sy));
      samples.push(getPixel(x1 + margin, sy));
    }
    const rs = samples.map((p) => p[0]).sort((a, b) => a - b);
    const gs = samples.map((p) => p[1]).sort((a, b) => a - b);
    const bs = samples.map((p) => p[2]).sort((a, b) => a - b);
    // 65th percentile avoids thin dark borders right beside embedded images
    const idx = Math.min(samples.length - 1, Math.floor(samples.length * 0.65));
    return {
      ...img,
      bgHex: rgbToHex(rs[idx], gs[idx], bs[idx]),
    };
  });
}

/**
 * Crops an embedded PDF image region directly from the rendered HiDPI page canvas
 * so users can move or resize existing PDF images cleanly in place.
 */
export function cropRegionFromCanvas(
  canvas: HTMLCanvasElement,
  region: { x: number; y: number; width: number; height: number },
): string | null {
  if (!canvas || canvas.width < 4 || canvas.height < 4) return null;
  const sx = Math.max(0, Math.floor(region.x * canvas.width));
  const sy = Math.max(0, Math.floor(region.y * canvas.height));
  const sw = Math.max(2, Math.min(canvas.width - sx, Math.ceil(region.width * canvas.width)));
  const sh = Math.max(2, Math.min(canvas.height - sy, Math.ceil(region.height * canvas.height)));
  const out = document.createElement('canvas');
  out.width = sw;
  out.height = sh;
  const ctx = out.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
  try {
    return out.toDataURL('image/png');
  } catch {
    return null;
  }
}

/**
 * Applies lossless pixel transformations (90deg clockwise rotation, horizontal flip, or vertical flip)
 * to an image data URL so edits persist identically both on-screen and in flattened PDF exports.
 */
export function transformImageDataUrl(
  dataUrl: string,
  op: 'rotate90' | 'flipH' | 'flipV',
): Promise<{ dataUrl: string; aspectSwapped: boolean }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const sw = Math.max(1, img.naturalWidth || img.width);
      const sh = Math.max(1, img.naturalHeight || img.height);
      const out = document.createElement('canvas');
      if (op === 'rotate90') {
        out.width = sh;
        out.height = sw;
      } else {
        out.width = sw;
        out.height = sh;
      }
      const ctx = out.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.save();
      if (op === 'rotate90') {
        ctx.translate(out.width / 2, out.height / 2);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(img, -sw / 2, -sh / 2, sw, sh);
      } else if (op === 'flipH') {
        ctx.translate(out.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, sw, sh);
      } else {
        ctx.translate(0, out.height);
        ctx.scale(1, -1);
        ctx.drawImage(img, 0, 0, sw, sh);
      }
      ctx.restore();
      resolve({
        dataUrl: out.toDataURL('image/png'),
        aspectSwapped: op === 'rotate90',
      });
    };
    img.onerror = () => reject(new Error('Unable to transform image'));
    img.src = dataUrl;
  });
}

/**
 * Losslessly crops an image or signature data URL using normalized coordinates (0..1) relative to the image.
 */
export function cropImageDataUrl(
  dataUrl: string,
  cropRect: { x: number; y: number; width: number; height: number },
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const natW = Math.max(1, img.naturalWidth || img.width);
      const natH = Math.max(1, img.naturalHeight || img.height);
      const sx = Math.max(0, Math.min(natW - 2, Math.floor(cropRect.x * natW)));
      const sy = Math.max(0, Math.min(natH - 2, Math.floor(cropRect.y * natH)));
      const sw = Math.max(2, Math.min(natW - sx, Math.ceil(cropRect.width * natW)));
      const sh = Math.max(2, Math.min(natH - sy, Math.ceil(cropRect.height * natH)));
      const out = document.createElement('canvas');
      out.width = sw;
      out.height = sh;
      const ctx = out.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      resolve(out.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('Unable to crop image'));
    img.src = dataUrl;
  });
}

/**
 * Samples actual background color (table-border-aware) and foreground text ink color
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

    // 1. Sample interior-edge & tight-perimeter pixels to capture cell/paper background
    // while ignoring thin 1-2px dark table borders or underlines immediately outside the text
    const bgSamples: Array<[number, number, number]> = [];
    const steps = 10;
    for (let i = 0; i <= steps; i++) {
      const sx = x0 + (rw * i) / steps;
      bgSamples.push(getPixel(sx, y0));
      bgSamples.push(getPixel(sx, y1));
      bgSamples.push(getPixel(sx, Math.max(0, y0 - 1)));
      bgSamples.push(getPixel(sx, Math.min(ch - 1, y1 + 1)));
    }
    bgSamples.push(getPixel(Math.max(0, x0 - 1), y0 + rh * 0.5));
    bgSamples.push(getPixel(Math.min(cw - 1, x1 + 1), y0 + rh * 0.5));

    // Sort complete RGB pixel tuples by luminance (never mixing channels from different pixels!)
    // and pick the 72nd-percentile sample to ignore dark 1-2px callout/table gridlines & strokes
    const lumOf = (rgb: [number, number, number]) =>
      0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
    const sortedBg = [...bgSamples].sort((a, b) => lumOf(a) - lumOf(b));
    const bgIdx = Math.min(sortedBg.length - 1, Math.floor(sortedBg.length * 0.72));
    let bgRgb: [number, number, number] = sortedBg[bgIdx] || [255, 255, 255];
    let bgHex = rgbToHex(bgRgb[0], bgRgb[1], bgRgb[2]);

    // 2. Sample interior pixels and take median of highest-contrast ink pixels
    const fgCandidates: Array<{ rgb: [number, number, number]; dist: number }> = [];
    const interiorPixels: Array<[number, number, number]> = [];
    const stepX = Math.max(1, Math.floor(rw / 24));
    const stepY = Math.max(1, Math.floor(rh / 12));
    for (let py = y0 + 1; py < y1 - 1; py += stepY) {
      for (let px = x0 + 1; px < x1 - 1; px += stepX) {
        const pxRgb = getPixel(px, py);
        interiorPixels.push(pxRgb);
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
        topSlice.sort((a, b) => lumOf(a.rgb) - lumOf(b.rgb));
        const fMid = Math.floor(topSlice.length / 2);
        const midRgb = topSlice[fMid].rgb;
        colorHex = rgbToHex(midRgb[0], midRgb[1], midRgb[2]);
      } else {
        const lum = lumOf(bgRgb);
        colorHex = lum < 128 ? '#FFFFFF' : '#111827';
      }
    }

    // 2b. Guaranteed readability contrast guard:
    // Prevent dark-on-dark (e.g. callout border pixel mistakenly sampled as bgHex for black text)
    // or light-on-light combinations during inline editing.
    const parseHexRgb = (hex: string): [number, number, number] | null => {
      const m = /^#?([0-9a-f]{6})$/i.exec((hex || '').trim());
      if (!m) return null;
      const n = parseInt(m[1], 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    };
    const fgRgbParsed = parseHexRgb(colorHex);
    if (fgRgbParsed) {
      const bgLum = lumOf(bgRgb);
      const fgLum = lumOf(fgRgbParsed);
      if (Math.abs(bgLum - fgLum) < 72) {
        if (reg.hasExactColor && interiorPixels.length >= 4) {
          // Trust exact PDF ink color and pick the highest-contrast interior paper/fill pixel
          const sortedInt = [...interiorPixels].sort((a, b) => lumOf(a) - lumOf(b));
          const candidate =
            fgLum < 128
              ? sortedInt[Math.min(sortedInt.length - 1, Math.floor(sortedInt.length * 0.85))]
              : sortedInt[Math.floor(sortedInt.length * 0.15)];
          if (candidate && Math.abs(lumOf(candidate) - fgLum) >= 72) {
            bgRgb = candidate;
            bgHex = rgbToHex(bgRgb[0], bgRgb[1], bgRgb[2]);
          } else {
            bgHex = fgLum < 128 ? '#FFFFFF' : '#111827';
          }
        } else {
          colorHex = bgLum < 128 ? '#FFFFFF' : '#111827';
        }
      }
    }

    // 3. Canvas-based underline fallback (detects solid underline bar right under baseline
    // while ignoring full-width table borders extending far outside left & right of the text)
    let underline = Boolean(reg.underline);
    if (!underline && rw >= 12 && rh >= 8) {
      const basePx = Math.round((reg.baselineY || reg.y + reg.height * 0.82) * ch);
      const ulStart = Math.max(0, basePx + 1);
      const ulEnd = Math.min(ch - 1, basePx + Math.max(3, Math.round(rh * 0.25)));
      for (let py = ulStart; py <= ulEnd; py++) {
        let inkHits = 0;
        let totalChecks = 0;
        const sampleStep = Math.max(1, Math.floor(rw / 32));
        for (let px = x0 + 1; px < x1 - 1; px += sampleStep) {
          totalChecks++;
          if (colorDistSq(getPixel(px, py), bgRgb) > 1200) {
            inkHits++;
          }
        }
        if (totalChecks >= 6 && inkHits / totalChecks >= 0.78) {
          const farLeftInk = colorDistSq(getPixel(x0 - Math.max(8, Math.round(rh)), py), bgRgb) > 1200;
          const farRightInk = colorDistSq(getPixel(x1 + Math.max(8, Math.round(rh)), py), bgRgb) > 1200;
          if (!(farLeftInk && farRightInk)) {
            underline = true;
            break;
          }
        }
      }
    }

    return {
      ...reg,
      bgHex,
      colorHex,
      underline,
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
    (ann.origUnderline !== undefined && Boolean(ann.underline) !== Boolean(ann.origUnderline)) ||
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

  try {
    const pageCount = pdfDoc.numPages;
    if (pageCount <= 0) {
      return { pageCount: 0, thumbnailDataUrl: '', extractedText: '' };
    }

    // Render lightweight page 1 thumbnail with safe canvas limits
    const firstPage = await pdfDoc.getPage(1);
    const vpBase = firstPage.getViewport({ scale: 1.0 });
    const thumbScale = computeSafeCanvasScale(vpBase.width, vpBase.height, 0.36, 1024, 1_048_576);
    const vp1 = firstPage.getViewport({ scale: thumbScale });
    const canvas = document.createElement('canvas');
    let thumbnailDataUrl = '';
    try {
      canvas.width = Math.max(1, Math.floor(vp1.width));
      canvas.height = Math.max(1, Math.floor(vp1.height));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await firstPage.render({ canvasContext: ctx, viewport: vp1, canvas }).promise;
      }
      thumbnailDataUrl = canvas.toDataURL('image/jpeg', 0.72);
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }

    // Fast text-only indexing (no operator list overhead) for library search
    const pageTexts: string[] = [];
    const pagesToIndex = Math.min(pageCount, 12);
    for (let p = 1; p <= pagesToIndex; p++) {
      const page = p === 1 ? firstPage : await pdfDoc.getPage(p);
      try {
        const tc = await page.getTextContent();
        const text = tc.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (text) pageTexts.push(`[Page ${p}]\n${text}`);
      } finally {
        try {
          page.cleanup();
        } catch {
          // ignore
        }
      }
    }

    return {
      pageCount,
      thumbnailDataUrl,
      extractedText: pageTexts.join('\n\n'),
    };
  } finally {
    await destroyPdfProxy(pdfDoc);
  }
}

export async function inspectPdfBytes(
  bytes: Uint8Array,
  password?: string,
): Promise<PdfInspectionResult> {
  const pdfDoc = await loadPdfJsDocument(bytes, password);
  try {
    const pageCount = pdfDoc.numPages;
    if (pageCount <= 0) {
      return {
        pageCount: 0,
        thumbnailDataUrl: '',
        extractedText: '',
        nativeTextRegions: [],
      };
    }

    // Render page 1 thumbnail with white backdrop and memory cleanup
    const firstPage = await pdfDoc.getPage(1);
    const vpBase = firstPage.getViewport({ scale: 1.0 });
    const thumbScale = computeSafeCanvasScale(vpBase.width, vpBase.height, 0.45, 1280, 1_638_400);
    const vp1 = firstPage.getViewport({ scale: thumbScale });
    const canvas = document.createElement('canvas');
    let thumbnailDataUrl = '';
    try {
      canvas.width = Math.max(1, Math.floor(vp1.width));
      canvas.height = Math.max(1, Math.floor(vp1.height));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await firstPage.render({ canvasContext: ctx, viewport: vp1, canvas }).promise;
      }
      thumbnailDataUrl = canvas.toDataURL('image/jpeg', 0.8);
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }

    const pageTexts: string[] = [];
    const nativeTextRegions: DetectedTextRegion[] = [];
    const pagesToInspect = Math.min(pageCount, 30);

    for (let p = 1; p <= pagesToInspect; p++) {
      const page = p === 1 ? firstPage : await pdfDoc.getPage(p);
      try {
        const { regions, lines } = await extractPageTextRegions(page, p);
        nativeTextRegions.push(...regions);
        if (lines.length > 0) {
          pageTexts.push(`[Page ${p}]\n${lines.join('\n')}`);
        }
      } finally {
        try {
          page.cleanup();
        } catch {
          // ignore
        }
      }
    }

    return {
      pageCount,
      thumbnailDataUrl,
      extractedText: pageTexts.join('\n\n'),
      nativeTextRegions,
    };
  } finally {
    await destroyPdfProxy(pdfDoc);
  }
}

export async function renderPdfPageToDataUrl(
  bytes: Uint8Array,
  pageNumber: number,
  scale = 1.6,
  mimeType: 'image/png' | 'image/jpeg' = 'image/jpeg',
  password?: string,
): Promise<{ dataUrl: string; widthPt: number; heightPt: number }> {
  const pdfDoc = await loadPdfJsDocument(bytes, password);
  try {
    const safePage = Math.max(1, Math.min(pdfDoc.numPages, pageNumber));
    const page = await pdfDoc.getPage(safePage);
    const vp1 = page.getViewport({ scale: 1.0 });
    const safeScale = computeSafeCanvasScale(vp1.width, vp1.height, scale);
    const vp = page.getViewport({ scale: safeScale });

    const canvas = document.createElement('canvas');
    try {
      canvas.width = Math.max(1, Math.floor(vp.width));
      canvas.height = Math.max(1, Math.floor(vp.height));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
      }
      const dataUrl = canvas.toDataURL(mimeType, 0.88);
      return {
        dataUrl,
        widthPt: vp1.width,
        heightPt: vp1.height,
      };
    } finally {
      canvas.width = 0;
      canvas.height = 0;
      try {
        page.cleanup();
      } catch {
        // ignore
      }
    }
  } finally {
    await destroyPdfProxy(pdfDoc);
  }
}

function dataUrlToUint8(dataUrl: string): { bytes: Uint8Array; isPng: boolean; isJpeg: boolean } {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.includes(',')) {
    throw new Error('Invalid image data URL.');
  }
  const commaIdx = dataUrl.indexOf(',');
  const header = dataUrl.slice(0, commaIdx).toLowerCase();
  const isPng = header.includes('image/png');
  const isJpeg = header.includes('image/jpeg') || header.includes('image/jpg');
  const b64 = dataUrl.slice(commaIdx + 1).replace(/\s+/g, '');
  if (!b64) {
    throw new Error('Empty image data URL.');
  }
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return { bytes: out, isPng, isJpeg };
}

/**
 * Ensures any browser-supported image data URL (including WebP, GIF, BMP, AVIF, SVG)
 * is cleanly converted into PNG or JPEG bytes that pdf-lib can embed without crashing.
 */
async function ensurePdfEmbeddableImage(
  dataUrl: string,
  preferPng = true,
): Promise<{ bytes: Uint8Array; isPng: boolean }> {
  const decoded = dataUrlToUint8(dataUrl);
  if (decoded.isPng || decoded.isJpeg) {
    return { bytes: decoded.bytes, isPng: decoded.isPng };
  }
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    throw new Error('Only PNG and JPEG images can be embedded in this environment.');
  }
  const convertedUrl = await new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      try {
        const maxDim = 3200;
        const scale = Math.min(1, maxDim / Math.max(1, img.naturalWidth, img.naturalHeight));
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not initialize image conversion canvas.'));
          return;
        }
        if (!preferPng) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(preferPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.9));
      } finally {
        canvas.width = 0;
        canvas.height = 0;
      }
    };
    img.onerror = () => reject(new Error('Could not decode image file for PDF embedding.'));
    img.src = dataUrl;
  });
  const finalDecoded = dataUrlToUint8(convertedUrl);
  return { bytes: finalDecoded.bytes, isPng: finalDecoded.isPng };
}

export async function flattenAnnotationsToPdf(
  bytes: Uint8Array,
  annotations: PdfAnnotation[],
  pageRotations?: Record<number, number>,
  password?: string,
): Promise<Uint8Array> {
  const pdfDoc = await loadReadablePdfDocument(bytes, password || '');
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

  // Always render erasure/whiteout patches BEFORE foreground images, signatures, and text
  // so moved/replaced/deleted original images never show through or cover floating edits.
  const orderedAnnotations = [...annotations].sort((a, b) => {
    const rank = (k: PdfAnnotation['kind']) => (k === 'whiteout' ? 0 : k === 'highlight' ? 1 : 2);
    return rank(a.kind) - rank(b.kind);
  });

  for (const ann of orderedAnnotations) {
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
        const customLocalFont = ann.cssFont && ann.cssFont.startsWith('local:') ? ann.cssFont.slice(6) : undefined;
        const useUnicodeCanvas = Boolean(customLocalFont) || hasNonWinAnsiChars(rawDiffText);
        const renderText = useUnicodeCanvas ? rawDiffText : sanitizeWinAnsiText(rawDiffText);
        const diffLines = renderText.split('\n');
        const isSingleLine = diffLines.length === 1;

        // 1. Tight border-safe differential mask: covers ONLY replaced glyphs without touching adjacent lines or borders
        // (When masking an originally underlined word, extend slightly downward so the old underline disappears cleanly)
        if (diff.needsMask && diff.maskW > 0) {
          const bg = hexToRgb01(ann.bgColor || '#FFFFFF');
          const padLeftNorm =
            diff.preservePrefixLen > 0
              ? Math.min(0.0006, 0.25 / Math.max(1, pw))
              : Math.min(0.0012, 0.45 / Math.max(1, pw));
          const padRightNorm = Math.min(0.0012, 0.45 / Math.max(1, pw));
          const padTopNorm = Math.min(0.0008, 0.3 / Math.max(1, ph));
          const padBottomNorm = ann.origUnderline
            ? Math.min(0.0055, Math.max(2.0, baseFontSize * 0.22) / Math.max(1, ph))
            : padTopNorm;
          const p1 = mapPoint(
            Math.max(0, diff.maskX - padLeftNorm),
            Math.max(0, diff.maskY - padTopNorm),
            crop,
            rot,
          );
          const p2 = mapPoint(
            Math.min(1, diff.maskX + diff.maskW + padRightNorm),
            Math.min(1, diff.maskY + diff.maskH + padBottomNorm),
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

        // 2. Draw added/changed text cleanly (Vector Helvetica/Times/Courier for WinAnsi, 4x-DPI HarfBuzz PNG for Unicode)
        if (renderText.length > 0) {
          const maxAvailPt = Math.max(10, diff.availableDrawWidth * pw - 1.0);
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
              maxAvailPt,
              Boolean(ann.underline),
              customLocalFont,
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
                width: Math.min(rendered.widthPt, maxAvailPt + rendered.padXPt * 2),
                height: rendered.heightPt,
                rotate: rot ? degrees(rot) : undefined,
              });
            }
          } else {
            // Strictly clamp drawFontSize across ALL lines (single-line AND multi-line!) so exported PDF
            // text NEVER overflows horizontally into adjacent columns or vertically onto neighboring lines!
            let drawFontSize = baseFontSize;
            const slotHeightPt = Math.max(7, h);
            if (isSingleLine && !diff.isDifferential) {
              drawFontSize = Math.min(drawFontSize, Math.max(5.0, slotHeightPt * 0.84));
            }
            let maxLineWidthPt = 0;
            for (const ln of diffLines) {
              if (!ln) continue;
              const lw = font.widthOfTextAtSize(ln, drawFontSize);
              if (lw > maxLineWidthPt) maxLineWidthPt = lw;
            }
            if (maxLineWidthPt > maxAvailPt && maxLineWidthPt > 0) {
              drawFontSize = Math.max(4.5, drawFontSize * (maxAvailPt / maxLineWidthPt));
            }

            const lineHeight = isSingleLine
              ? drawFontSize * 1.15
              : Math.min(drawFontSize * 1.16, Math.max(5.5, slotHeightPt / Math.max(1, diffLines.length)));

            const effectiveFirstBaselineNorm =
              isSingleLine && !diff.isDifferential
                ? Math.min(
                    0.992,
                    ann.y + Math.min(ann.height * 0.86, (slotHeightPt * 0.5 + drawFontSize * 0.32) / Math.max(1, ph)),
                  )
                : baselineYNorm;

            diffLines.forEach((line, idx) => {
              if (!line) return;
              const lineBaselineNorm =
                effectiveFirstBaselineNorm + (idx * lineHeight) / Math.max(1, ph);
              const anchor = mapPoint(diff.drawX, lineBaselineNorm, crop, rot);
              page.drawText(line, {
                x: anchor.x,
                y: anchor.y,
                size: drawFontSize,
                font,
                color: rgb(c.r, c.g, c.b),
                rotate: rot ? degrees(rot) : undefined,
              });
              if (ann.underline) {
                const lineW = font.widthOfTextAtSize(line, drawFontSize);
                if (lineW > 0.5) {
                  const ulYNorm = lineBaselineNorm + Math.max(1.1, drawFontSize * 0.14) / Math.max(1, ph);
                  const uStart = mapPoint(diff.drawX, ulYNorm, crop, rot);
                  const uEnd = mapPoint(Math.min(1, diff.drawX + lineW / Math.max(1, pw)), ulYNorm, crop, rot);
                  page.drawLine({
                    start: uStart,
                    end: uEnd,
                    thickness: Math.max(0.6, drawFontSize * 0.065),
                    color: rgb(c.r, c.g, c.b),
                  });
                }
              }
            });
          }
        }
      } else {
        const rawText = ann.text || '';
        const customLocalFont = ann.cssFont && ann.cssFont.startsWith('local:') ? ann.cssFont.slice(6) : undefined;
        const useUnicodeCanvas = Boolean(customLocalFont) || hasNonWinAnsiChars(rawText);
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
              undefined,
              Boolean(ann.underline),
              customLocalFont,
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
              if (ann.underline) {
                const lineW = font.widthOfTextAtSize(line, baseFontSize);
                if (lineW > 0.5) {
                  const ulYNorm = lineBaselineNorm + Math.max(1.1, baseFontSize * 0.14) / Math.max(1, ph);
                  const uStart = mapPoint(ann.x, ulYNorm, crop, rot);
                  const uEnd = mapPoint(Math.min(1, ann.x + lineW / Math.max(1, pw)), ulYNorm, crop, rot);
                  page.drawLine({
                    start: uStart,
                    end: uEnd,
                    thickness: Math.max(0.6, baseFontSize * 0.065),
                    color: rgb(c.r, c.g, c.b),
                  });
                }
              }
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
      try {
        const { bytes: imgBytes, isPng } = await ensurePdfEmbeddableImage(ann.imageDataUrl, true);
        const embedded = isPng
          ? await pdfDoc.embedPng(imgBytes)
          : await pdfDoc.embedJpg(imgBytes);
        page.drawImage(embedded, {
          x,
          y: yBottom,
          width: w,
          height: h,
        });
      } catch {
        // Skip malformed/corrupted image stamp without breaking the rest of the PDF save
      }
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

  // Persist compact re-editable text snapshots in a private PDF Info entry so saved edits
  // (including Unicode/Indic edits & erased words) remain cleanly re-editable on reload without old covered text ghosting back.
  try {
    const textLikeAnns = annotations.filter(
      (a) => a.kind === 'editText' || (a.kind === 'text' && (a.text || '').trim().length > 0),
    );
    if (textLikeAnns.length > 0) {
      pdfDoc.setModificationDate(new Date());
      const infoDict = pdfDoc.context.lookupMaybe(pdfDoc.context.trailerInfo.Info, PDFDict);
      if (infoDict) {
        let existingEdits: EmbeddedDocFlowEdit[] = [];
        const rawExisting = infoDict.get(PDFName.of('DocFlowEdits'));
        if (rawExisting instanceof PDFHexString || rawExisting instanceof PDFString) {
          try {
            const parsed = JSON.parse(rawExisting.decodeText());
            if (Array.isArray(parsed)) existingEdits = parsed as EmbeddedDocFlowEdit[];
          } catch {
            existingEdits = [];
          }
        }

        const merged = [...existingEdits];
        for (const ann of textLikeAnns) {
          const origX = ann.origX ?? ann.x;
          const origY = ann.origY ?? ann.y;
          const origW = ann.origWidth ?? ann.width;
          const origH = ann.origHeight ?? ann.height;
          const textVal = ann.text ?? '';
          const deltaY = ann.origY !== undefined ? ann.y - ann.origY : 0;
          const entry: EmbeddedDocFlowEdit = {
            id: ann.id,
            pageNumber: ann.pageNumber,
            x: Number(ann.x.toFixed(5)),
            y: Number(ann.y.toFixed(5)),
            width: Number(Math.max(0.015, ann.width).toFixed(5)),
            height: Number(Math.max(0.01, ann.height).toFixed(5)),
            origX: Number(origX.toFixed(5)),
            origY: Number(origY.toFixed(5)),
            origWidth: Number(Math.max(0.015, origW).toFixed(5)),
            origHeight: Number(Math.max(0.01, origH).toFixed(5)),
            baselineY:
              ann.baselineY !== undefined ? Number((ann.baselineY + deltaY).toFixed(5)) : undefined,
            maxWidth: ann.maxWidth !== undefined ? Number(ann.maxWidth.toFixed(5)) : undefined,
            text: textVal,
            fontFamily: ann.fontFamily || 'Helvetica',
            fontSizePt: ann.fontSize || 12,
            bold: Boolean(ann.bold),
            italic: Boolean(ann.italic),
            underline: Boolean(ann.underline),
            colorHex: ann.color || '#111827',
            bgHex: ann.bgColor || '#FFFFFF',
            deleted: textVal.trim().length === 0,
          };

          // Replace any prior saved edit covering the same region on the same page
          const matchIdx = merged.findIndex((prev) => {
            if (prev.pageNumber !== entry.pageNumber) return false;
            if (prev.id === entry.id) return true;
            const ix = Math.max(0, Math.min(prev.x + prev.width, entry.origX + entry.origWidth) - Math.max(prev.x, entry.origX));
            const iy = Math.max(0, Math.min(prev.y + prev.height, entry.origY + entry.origHeight) - Math.max(prev.y, entry.origY));
            const inter = ix * iy;
            const minArea = Math.min(prev.width * prev.height, entry.origWidth * entry.origHeight);
            return minArea > 0 && inter / minArea >= 0.45;
          });
          if (matchIdx >= 0) {
            merged[matchIdx] = entry;
          } else {
            merged.push(entry);
          }
        }

        const serialized = JSON.stringify(merged.slice(-400));
        infoDict.set(PDFName.of('DocFlowEdits'), PDFHexString.fromText(serialized));
      }
    }
  } catch {
    // Never block PDF saving if custom metadata serialization fails
  }

  const savedBytes = await saveAsPdf20(pdfDoc);

  // ISO 32000 True Irreversible Redaction: whenever blackout redactions exist in the browser,
  // permanently rasterize ONLY the redacted pages so zero underlying text operators survive.
  const blackoutPages = Array.from(
    new Set(
      annotations
        .filter((a) => a.kind === 'whiteout' && (a.bgColor || '').trim().toUpperCase() === '#000000')
        .map((a) => a.pageNumber),
    ),
  ).sort((a, b) => a - b);

  if (
    blackoutPages.length > 0 &&
    typeof document !== 'undefined' &&
    typeof HTMLCanvasElement !== 'undefined'
  ) {
    let proxy: pdfjsLib.PDFDocumentProxy | null = null;
    try {
      proxy = await loadPdfJsDocument(savedBytes);
      const srcClean = await PDFDocument.load(savedBytes, { ignoreEncryption: true });
      const finalDoc = await PDFDocument.create();
      const redactedSet = new Set(blackoutPages);
      const total = srcClean.getPageCount();

      for (let p = 1; p <= total; p++) {
        if (!redactedSet.has(p)) {
          const [copied] = await finalDoc.copyPages(srcClean, [p - 1]);
          finalDoc.addPage(copied);
          continue;
        }
        const jsPage = await proxy.getPage(p);
        try {
          const vp1 = jsPage.getViewport({ scale: 1 });
          const safeScale = Math.max(
            1,
            Math.min(2.25, Math.sqrt(16_000_000 / Math.max(1, vp1.width * vp1.height))),
          );
          const vp = jsPage.getViewport({ scale: safeScale });
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(vp.width));
          canvas.height = Math.max(1, Math.round(vp.height));
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('2D context unavailable');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await jsPage.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
          const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
          canvas.width = 0;
          canvas.height = 0;

          const b64 = dataUrl.split(',')[1] || '';
          const bin = atob(b64);
          const jpgBytes = new Uint8Array(bin.length);
          for (let k = 0; k < bin.length; k++) jpgBytes[k] = bin.charCodeAt(k);

          const embedded = await finalDoc.embedJpg(jpgBytes);
          const newPage = finalDoc.addPage([vp1.width, vp1.height]);
          newPage.drawImage(embedded, { x: 0, y: 0, width: vp1.width, height: vp1.height });
        } finally {
          jsPage.cleanup();
        }
      }
      return saveAsPdf20(finalDoc, { title: srcClean.getTitle() || undefined });
    } catch {
      return savedBytes;
    } finally {
      if (proxy) await destroyPdfProxy(proxy);
    }
  }

  return savedBytes;
}

export interface EmbeddedDocFlowEdit {
  id: string;
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  origX: number;
  origY: number;
  origWidth: number;
  origHeight: number;
  baselineY?: number;
  maxWidth?: number;
  text: string;
  fontFamily: 'Helvetica' | 'Times' | 'Courier';
  fontSizePt: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  colorHex: string;
  bgHex: string;
  deleted?: boolean;
}

/**
 * Reads previously saved DocFlow text edits embedded inside a PDF's Info dictionary so
 * edited words remain cleanly clickable and re-editable across saves, downloads, and reloads.
 */
export async function extractEmbeddedDocFlowEdits(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
): Promise<EmbeddedDocFlowEdit[]> {
  try {
    const meta = await pdfDoc.getMetadata().catch(() => null);
    const info = (meta?.info || {}) as Record<string, unknown>;
    const raw =
      info.Custom instanceof Map
        ? info.Custom.get('DocFlowEdits')
        : info.Custom && typeof info.Custom === 'object'
          ? (info.Custom as Record<string, unknown>).DocFlowEdits ?? info.DocFlowEdits
          : info.DocFlowEdits;
    if (typeof raw !== 'string' || !raw.trim()) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (e): e is EmbeddedDocFlowEdit =>
        Boolean(e && typeof e === 'object' && typeof e.pageNumber === 'number' && typeof e.x === 'number'),
    );
  } catch {
    return [];
  }
}

/**
 * Merges saved DocFlow edits into a page's extracted text regions: removes underlying masked
 * original text so old words never ghost back, and surfaces every saved edit (including
 * Unicode/Indic words) as a crisp, directly re-editable region.
 */
export function mergeEmbeddedEditsIntoRegions(
  pageNumber: number,
  nativeRegions: DetectedTextRegion[],
  embeddedEdits: EmbeddedDocFlowEdit[],
): DetectedTextRegion[] {
  const pageEdits = embeddedEdits.filter((e) => e.pageNumber === pageNumber);
  if (pageEdits.length === 0) return nativeRegions;

  const overlapsBox = (
    a: { x: number; y: number; width: number; height: number },
    b: { x: number; y: number; width: number; height: number },
  ): boolean => {
    const ix = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
    const iy = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
    if (ix <= 0 || iy <= 0) return false;
    const inter = ix * iy;
    const minArea = Math.min(a.width * a.height, b.width * b.height);
    if (minArea <= 0) return false;
    const yOverlap = iy / Math.max(0.001, Math.min(a.height, b.height));
    return inter / minArea >= 0.35 || (yOverlap >= 0.55 && ix >= Math.min(a.width, b.width) * 0.45);
  };

  // Drop native regions covered by either the original masked area or the newly painted edited text
  const filteredNative = nativeRegions.filter((reg) => {
    return !pageEdits.some(
      (ed) =>
        overlapsBox(reg, { x: ed.origX, y: ed.origY, width: ed.origWidth, height: ed.origHeight }) ||
        overlapsBox(reg, { x: ed.x, y: ed.y, width: ed.width, height: ed.height }),
    );
  });

  const restoredRegions: DetectedTextRegion[] = pageEdits
    .filter((ed) => !ed.deleted && ed.text.trim().length > 0)
    .map((ed, idx) => {
      const cleanText = normalizeIndicText(ed.text);
      const baselineY = ed.baselineY ?? Math.min(0.99, ed.y + ed.height * 0.82);
      return {
        id: `saved_edit_${makeRegionEditId(pageNumber, ed.x, baselineY)}_${idx}`,
        pageNumber,
        text: cleanText,
        x: ed.x,
        y: ed.y,
        width: Math.max(0.02, ed.width),
        height: Math.max(0.011, ed.height),
        baselineY,
        maxWidth: ed.maxWidth ?? Math.max(ed.width, 0.96 - ed.x),
        fontSizePt: ed.fontSizePt || 12,
        colorHex: ed.colorHex || '#111827',
        bgHex: ed.bgHex || '#FFFFFF',
        fontFamily: ed.fontFamily || 'Helvetica',
        cssFont:
          hasNonLatinScript(cleanText) || hasIndicOrCombiningChars(cleanText)
            ? buildWorldCssFontStack(ed.fontFamily || 'Helvetica', cleanText)
            : undefined,
        bold: Boolean(ed.bold),
        italic: Boolean(ed.italic),
        underline: Boolean(ed.underline),
      };
    });

  return [...filteredNative, ...restoredRegions].sort((a, b) => {
    const dy = a.y - b.y;
    if (Math.abs(dy) > 0.008) return dy;
    return a.x - b.x;
  });
}

export interface OrganizePageSpec {
  originalPageIndex: number; // 0-indexed
  rotationDeg: number; // 0, 90, 180, 270
}

async function rebuildPdfViaPdfJs(
  bytes: Uint8Array,
  password = '',
  pageIndicesZeroBased?: number[],
  desiredScale = 2.25,
  jpegQuality = 0.92,
  extraOpts?: {
    colorMode?: 'color' | 'grayscale' | 'bw';
    signal?: AbortSignal;
    onProgress?: (done: number, total: number) => void;
    autoLowMemory?: boolean;
  },
): Promise<PDFDocument> {
  if (typeof document === 'undefined') {
    throw new Error(
      'This PDF uses encryption or structure that requires a browser renderer to rebuild.',
    );
  }
  let pdfJsDoc: pdfjsLib.PDFDocumentProxy | null = null;
  try {
    pdfJsDoc = await loadPdfJsDocument(bytes, password || undefined);
    const totalPages = pdfJsDoc.numPages;
    const targets =
      pageIndicesZeroBased && pageIndicesZeroBased.length > 0
        ? pageIndicesZeroBased.filter((i) => i >= 0 && i < totalPages)
        : Array.from({ length: totalPages }, (_, i) => i);
    if (targets.length === 0) {
      throw new Error('No valid pages found in this PDF.');
    }

    // Automatically throttle raster scale on large multi-page PDFs to avoid browser tab OOM
    const isHeavy =
      extraOpts?.autoLowMemory !== false &&
      (targets.length >= 45 || bytes.byteLength >= 25 * 1024 * 1024);
    const effectiveScale = isHeavy ? Math.min(desiredScale, 1.45) : desiredScale;
    const colorMode = extraOpts?.colorMode || 'color';

    const rebuilt = await PDFDocument.create();
    for (let step = 0; step < targets.length; step++) {
      if (extraOpts?.signal?.aborted) {
        throw new Error('Operation cancelled by user.');
      }
      const idx = targets[step];
      const page = await pdfJsDoc.getPage(idx + 1);
      const canvas = document.createElement('canvas');
      try {
        const vp1 = page.getViewport({ scale: 1.0 });
        const safeScale = computeSafeCanvasScale(vp1.width, vp1.height, effectiveScale);
        const vp = page.getViewport({ scale: safeScale });
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        const ctx = canvas.getContext('2d', { willReadFrequently: colorMode !== 'color' });
        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;

          if (colorMode === 'grayscale' || colorMode === 'bw') {
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const d = imgData.data;
            for (let p = 0; p < d.length; p += 4) {
              const lum = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
              const v = colorMode === 'bw' ? (lum < 178 ? 0 : 255) : Math.round(lum);
              d[p] = v;
              d[p + 1] = v;
              d[p + 2] = v;
            }
            ctx.putImageData(imgData, 0, 0);
          }
        }
        const jpgDataUrl = canvas.toDataURL('image/jpeg', jpegQuality);
        const { bytes: jpgBytes } = dataUrlToUint8(jpgDataUrl);
        const embedded = await rebuilt.embedJpg(jpgBytes);
        const outPage = rebuilt.addPage([vp1.width, vp1.height]);
        outPage.drawImage(embedded, {
          x: 0,
          y: 0,
          width: vp1.width,
          height: vp1.height,
        });
      } finally {
        releaseCanvasMemory(canvas);
        try {
          page.cleanup();
        } catch {
          // ignore
        }
      }
      extraOpts?.onProgress?.(step + 1, targets.length);
      await yieldToMainThread();
    }
    return rebuilt;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err ?? '');
    if (/cancelled by user/i.test(msg)) {
      throw err;
    }
    if (/password/i.test(msg)) {
      throw new Error(
        'This PDF is locked with an open password. Unlock it first before merging or modifying.',
      );
    }
    throw new Error(
      'This PDF uses encryption or an unsupported structure that could not be processed automatically. Please unlock or re-export it first.',
    );
  } finally {
    await destroyPdfProxy(pdfJsDoc);
  }
}

/**
 * Copies pages from `src` into `out`, automatically falling back to high-DPI PDF.js
 * reconstruction if a malformed AcroForm / circular object reference makes `pdf-lib`'s
 * `copyPages` throw.
 */
async function copyPagesWithFallback(
  out: PDFDocument,
  src: PDFDocument,
  indices: number[],
  rawBytes: Uint8Array,
  password = '',
) {
  try {
    return await out.copyPages(src, indices);
  } catch {
    const rebuilt = await rebuildPdfViaPdfJs(rawBytes, password, indices);
    return out.copyPages(rebuilt, rebuilt.getPageIndices());
  }
}

/**
 * Loads a PDF safely into pdf-lib without ever copying encrypted ciphertext streams into
 * unencrypted output (which causes blank white pages in merged/split/edited PDFs):
 * 1. For unencrypted PDFs or ISO 32000-1 V=1/2/4 encrypted PDFs (including owner/permissions-locked
 *    bank statements), decrypts all streams & strings losslessly in-place preserving crisp vectors & text.
 * 2. For AES-256 (V=5/R=5-6), encrypted Object Streams (/ObjStm), or damaged xrefs that pdf-lib
 *    cannot load directly, renders every page through PDF.js at high DPI into a clean unencrypted PDFDocument.
 */
export async function loadReadablePdfDocument(
  bytes: Uint8Array,
  password = '',
): Promise<PDFDocument> {
  if (!bytes || bytes.byteLength < 8) {
    throw new Error('The PDF file is empty or corrupted.');
  }
  const lossless = await decryptPdfDocumentLosslessly(bytes, password);
  if (lossless) {
    return lossless;
  }

  return rebuildPdfViaPdfJs(bytes, password);
}

export async function organizePdf(
  bytes: Uint8Array,
  specs: OrganizePageSpec[],
  password = '',
): Promise<Uint8Array> {
  if (!specs || specs.length === 0) {
    throw new Error('Select at least one page to keep in the PDF.');
  }
  const src = await loadReadablePdfDocument(bytes, password);
  const pageCount = src.getPageCount();
  const validSpecs = specs.filter(
    (s) => s.originalPageIndex >= 0 && s.originalPageIndex < pageCount,
  );
  if (validSpecs.length === 0) {
    throw new Error('No valid pages found to organize.');
  }

  const out = await PDFDocument.create();
  const indices = validSpecs.map((s) => s.originalPageIndex);
  const copied = await copyPagesWithFallback(out, src, indices, bytes, password);
  copied.forEach((page, i) => {
    const existingRot = page.getRotation().angle;
    const totalRot = (((existingRot + validSpecs[i].rotationDeg) % 360) + 360) % 360;
    page.setRotation(degrees(totalRot));
    out.addPage(page);
  });
  return saveAsPdf20(out);
}

export async function splitPdf(
  bytes: Uint8Array,
  pageNumbersOneBased: number[],
  password = '',
): Promise<Uint8Array> {
  if (!pageNumbersOneBased || pageNumbersOneBased.length === 0) {
    throw new Error('Select at least one page to split.');
  }
  const src = await loadReadablePdfDocument(bytes, password);
  const pageCount = src.getPageCount();
  const indices = pageNumbersOneBased
    .map((n) => n - 1)
    .filter((idx) => idx >= 0 && idx < pageCount);
  if (indices.length === 0) {
    throw new Error('None of the selected pages exist in this PDF.');
  }
  const out = await PDFDocument.create();
  const copied = await copyPagesWithFallback(out, src, indices, bytes, password);
  copied.forEach((p) => out.addPage(p));
  return saveAsPdf20(out);
}

export async function mergePdfs(bytesList: Uint8Array[]): Promise<Uint8Array> {
  const validInputs = (bytesList || []).filter((b) => b && b.byteLength >= 8);
  if (validInputs.length === 0) {
    throw new Error('Select at least one valid PDF document to merge.');
  }
  const out = await PDFDocument.create();
  for (const bytes of validInputs) {
    const src = await loadReadablePdfDocument(bytes);
    const pageIndices = src.getPageIndices();
    if (pageIndices.length === 0) continue;
    const copied = await copyPagesWithFallback(out, src, pageIndices, bytes);
    copied.forEach((p) => out.addPage(p));
  }
  if (out.getPageCount() === 0) {
    throw new Error('No pages could be extracted from the selected PDFs.');
  }
  return saveAsPdf20(out);
}

export async function compressPdf(
  bytes: Uint8Array,
  preset: CompressionPreset,
  password = '',
  opts?: { signal?: AbortSignal; onProgress?: (done: number, total: number) => void },
): Promise<Uint8Array> {
  if (!bytes || bytes.byteLength < 8) {
    throw new Error('The PDF file is empty or corrupted.');
  }

  // Always compute a clean lossless PDF 2.0 optimization baseline (with /ObjStm compression)
  let losslessBytes: Uint8Array | null = null;
  try {
    const doc = await loadReadablePdfDocument(bytes, password);
    losslessBytes = await saveAsPdf20(doc, { title: '', addDefaultPage: false });
  } catch {
    losslessBytes = null;
  }

  const canKeepOriginal = !isPdfEncrypted(bytes);

  if (preset === 'high') {
    if (losslessBytes) {
      return canKeepOriginal && bytes.byteLength < losslessBytes.byteLength
        ? new Uint8Array(bytes)
        : losslessBytes;
    }
    throw new Error('Could not optimize this PDF losslessly. Unlock it first if password-protected.');
  }

  const desiredScale = preset === 'extreme' ? 1.15 : 1.65;
  const quality = preset === 'extreme' ? 0.45 : 0.72;
  const outDoc = await rebuildPdfViaPdfJs(bytes, password, undefined, desiredScale, quality, {
    signal: opts?.signal,
    onProgress: opts?.onProgress,
    autoLowMemory: true,
  });
  const rasterBytes = await saveAsPdf20(outDoc);

  // Never embarrassingly inflate a compact vector PDF by returning a larger rasterized copy
  let best: Uint8Array = rasterBytes;
  if (losslessBytes && losslessBytes.byteLength < best.byteLength) {
    best = losslessBytes;
  }
  if (canKeepOriginal && bytes.byteLength < best.byteLength) {
    best = new Uint8Array(bytes);
  }
  return best;
}

/**
 * Print-Ready PDF Generator: converts a PDF into crisp 150 or 300 DPI print-safe pages
 * in Full Color, True Luminance Grayscale, or High-Contrast Black & White (Ink-Saver).
 */
export async function convertPdfToPrintReady(
  bytes: Uint8Array,
  options: {
    colorMode: 'color' | 'grayscale' | 'bw';
    dpi: 150 | 300;
    password?: string;
    signal?: AbortSignal;
    onProgress?: (done: number, total: number) => void;
  },
): Promise<Uint8Array> {
  const desiredScale = options.dpi === 300 ? 300 / 72 : 150 / 72;
  const jpegQuality = options.colorMode === 'bw' ? 0.82 : options.dpi === 300 ? 0.92 : 0.86;
  const outDoc = await rebuildPdfViaPdfJs(
    bytes,
    options.password || '',
    undefined,
    desiredScale,
    jpegQuality,
    {
      colorMode: options.colorMode,
      signal: options.signal,
      onProgress: options.onProgress,
      autoLowMemory: options.dpi !== 300,
    },
  );
  return saveAsPdf20(outDoc, { title: 'Print-Ready PDF' });
}

export async function createPdfFromScannedCanvases(dataUrls: string[]): Promise<Uint8Array> {
  if (!dataUrls || dataUrls.length === 0) {
    throw new Error('Add at least one scanned page or image to create a PDF.');
  }
  const out = await PDFDocument.create();
  const A4_PORTRAIT_W = 595.28;
  const A4_PORTRAIT_H = 841.89;

  for (const dataUrl of dataUrls) {
    const { bytes, isPng } = await ensurePdfEmbeddableImage(dataUrl, false);
    const img = isPng ? await out.embedPng(bytes) : await out.embedJpg(bytes);
    // Automatically match landscape vs portrait A4 orientation so wide certificates/scans fill the page
    const isLandscape = img.width > img.height * 1.05;
    const pageW = isLandscape ? A4_PORTRAIT_H : A4_PORTRAIT_W;
    const pageH = isLandscape ? A4_PORTRAIT_W : A4_PORTRAIT_H;
    const page = out.addPage([pageW, pageH]);
    const scale = Math.min(pageW / img.width, pageH / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    page.drawImage(img, {
      x: (pageW - drawW) / 2,
      y: (pageH - drawH) / 2,
      width: drawW,
      height: drawH,
    });
  }

  return saveAsPdf20(out);
}

function sanitizeDownloadFilename(rawName: string, fallbackExt = '.pdf'): string {
  let clean = (rawName || `document${fallbackExt}`)
    .replace(/[<>:"/\\|?*\x00-\x1F]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/, '');
  if (!clean) clean = `document${fallbackExt}`;

  // Preserve file extension while capping total length safely below OS 255-byte limits
  const dotIdx = clean.lastIndexOf('.');
  const hasExt = dotIdx > 0 && clean.length - dotIdx <= 10;
  let stem = hasExt ? clean.slice(0, dotIdx) : clean;
  const ext = hasExt ? clean.slice(dotIdx) : '';

  // Avoid Windows reserved device names (CON, PRN, AUX, NUL, COM1-9, LPT1-9)
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(stem)) {
    stem = `${stem}_file`;
  }
  const maxStemLen = Math.max(16, 140 - ext.length);
  if (stem.length > maxStemLen) {
    stem = stem.slice(0, maxStemLen).replace(/[. _-]+$/, '') || 'document';
  }
  return `${stem}${ext}`;
}

export function triggerDownload(bytes: Uint8Array | Blob, filename: string, mimeType = 'application/pdf') {
  const fallbackExt = mimeType === 'application/pdf' ? '.pdf' : '';
  const safeFilename = sanitizeDownloadFilename(filename, fallbackExt);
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

  void import('./donations')
    .then(({ notifyDonationTaskCompleted }) => {
      notifyDonationTaskCompleted('File download');
    })
    .catch(() => {});
}
