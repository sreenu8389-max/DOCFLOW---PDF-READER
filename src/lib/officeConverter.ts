import * as pdfjsLib from 'pdfjs-dist';
import type { PDFPageProxy } from 'pdfjs-dist';
import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import PptxGenJS from 'pptxgenjs';
import {
  buildStyledXlsxBytes,
  type ExcelCellData,
  type ExcelSheetModel,
} from './pdfToExcelEngine';
import type { DetectedTextRegion, LayoutBlock, LayoutPage } from '../types/docflow';
import {
  destroyPdfProxy,
  extractPageTextRegions,
  loadPdfJsDocument,
  sampleRegionColorsFromCanvas,
  triggerDownload,
} from './pdfEngine';
import { ocrCanvasToRegions } from './localOcrQa';
import {
  getDocxRunFontSpec,
  getSelectedOcrLang,
  getWorldOfficeFontName,
  isRtlScriptText,
  type OcrLanguageId,
} from './ocrLanguages';
import {
  analyzeLegacyPrintPressText,
  joinIndicFragments,
  normalizeIndicText,
  stripCorruptPuaChars,
} from './indicTextNormalize';
import { samplePageBackgroundHex } from './rasterLayoutDetector';

type Mat6 = [number, number, number, number, number, number];

function mulMat(m1: Mat6, m2: Mat6): Mat6 {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

function applyMat(m: Mat6, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

interface ImageBoxPct {
  xPct: number;
  yPct: number;
  widthPct: number;
  heightPct: number;
}

/**
 * Extracts exact bounding boxes of every embedded image, photo, logo, chart, or figure
 * directly from the PDF page operator list — 100% locally and offline.
 */
async function extractEmbeddedImageBoxes(
  page: PDFPageProxy,
  hasText: boolean,
): Promise<ImageBoxPct[]> {
  try {
    const vp = page.getViewport({ scale: 1.0 });
    const vpMat = vp.transform as unknown as Mat6;
    const ops = await page.getOperatorList();
    const OPS = pdfjsLib.OPS as Record<string, number>;

    const imageOps = new Set<number>(
      [
        OPS.paintImageXObject,
        OPS.paintInlineImageXObject,
        OPS.paintImageMaskXObject,
        OPS.paintJpegXObject,
        OPS.paintImageXObjectRepeat,
      ].filter((v): v is number => typeof v === 'number'),
    );

    const stack: Mat6[] = [];
    let ctm: Mat6 = [1, 0, 0, 1, 0, 0];
    const boxes: ImageBoxPct[] = [];

    for (let i = 0; i < ops.fnArray.length; i++) {
      const fn = ops.fnArray[i];
      const args = ops.argsArray[i];

      if (fn === OPS.save) {
        stack.push([...ctm] as Mat6);
      } else if (fn === OPS.restore) {
        ctm = stack.pop() || [1, 0, 0, 1, 0, 0];
      } else if (fn === OPS.transform && Array.isArray(args) && args.length === 6) {
        ctm = mulMat(ctm, args as Mat6);
      } else if (imageOps.has(fn)) {
        const total = mulMat(vpMat, ctm);
        const corners = [
          applyMat(total, 0, 0),
          applyMat(total, 1, 0),
          applyMat(total, 0, 1),
          applyMat(total, 1, 1),
        ];
        const xs = corners.map((c) => c[0]);
        const ys = corners.map((c) => c[1]);
        const minX = Math.max(0, Math.min(...xs));
        const maxX = Math.min(vp.width, Math.max(...xs));
        const minY = Math.max(0, Math.min(...ys));
        const maxY = Math.min(vp.height, Math.max(...ys));

        const xPct = (minX / Math.max(1, vp.width)) * 100;
        const yPct = (minY / Math.max(1, vp.height)) * 100;
        const widthPct = ((maxX - minX) / Math.max(1, vp.width)) * 100;
        const heightPct = ((maxY - minY) / Math.max(1, vp.height)) * 100;

        // Skip tiny spacer/mask artifacts; if page already has text, skip full-page background scan images
        if (widthPct < 4 || heightPct < 2.5) continue;
        if (hasText && widthPct > 92 && heightPct > 92) continue;

        boxes.push({ xPct, yPct, widthPct, heightPct });
      }
    }

    // Deduplicate overlapping image boxes (PDFs often paint an image + soft-mask at the same coords)
    const deduped: ImageBoxPct[] = [];
    for (const box of boxes) {
      const duplicate = deduped.some((ex) => {
        const ix0 = Math.max(ex.xPct, box.xPct);
        const iy0 = Math.max(ex.yPct, box.yPct);
        const ix1 = Math.min(ex.xPct + ex.widthPct, box.xPct + box.widthPct);
        const iy1 = Math.min(ex.yPct + ex.heightPct, box.yPct + box.heightPct);
        if (ix1 <= ix0 || iy1 <= iy0) return false;
        const inter = (ix1 - ix0) * (iy1 - iy0);
        const minArea = Math.min(ex.widthPct * ex.heightPct, box.widthPct * box.heightPct);
        return inter / Math.max(1, minArea) > 0.65;
      });
      if (!duplicate) deduped.push(box);
    }

    return deduped;
  } catch {
    return [];
  }
}

/**
 * For scanned/OCR pages where figures/logos/signatures are baked into the page bitmap,
 * detects non-text visual clusters (logos, stamps, charts, photos) outside OCR text boxes
 * so they remain preserved as cropped images in Word and PowerPoint even in free offline mode.
 */
function detectScannedNonTextVisualBoxes(
  canvas: HTMLCanvasElement,
  textRegions: DetectedTextRegion[],
): ImageBoxPct[] {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || canvas.width < 40 || canvas.height < 40) return [];

  const cols = 48;
  const rows = 64;
  const cellW = canvas.width / cols;
  const cellH = canvas.height / rows;
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;

  // Mark grid cells occupied by text regions (with small padding)
  const isTextCell = new Uint8Array(cols * rows);
  for (const r of textRegions) {
    const c0 = Math.max(0, Math.floor((r.x - 0.01) * cols));
    const c1 = Math.min(cols - 1, Math.ceil((r.x + r.width + 0.01) * cols));
    const r0 = Math.max(0, Math.floor((r.y - 0.01) * rows));
    const r1 = Math.min(rows - 1, Math.ceil((r.y + r.height + 0.01) * rows));
    for (let gy = r0; gy <= r1; gy++) {
      for (let gx = c0; gx <= c1; gx++) {
        isTextCell[gy * cols + gx] = 1;
      }
    }
  }

  // Detect non-white visual/graphic cells outside text
  const isGraphic = new Uint8Array(cols * rows);
  for (let gy = 1; gy < rows - 1; gy++) {
    for (let gx = 1; gx < cols - 1; gx++) {
      if (isTextCell[gy * cols + gx]) continue;
      let darkOrColored = 0;
      let samples = 0;
      const sx0 = Math.floor(gx * cellW);
      const sy0 = Math.floor(gy * cellH);
      const stepX = Math.max(1, Math.floor(cellW / 4));
      const stepY = Math.max(1, Math.floor(cellH / 4));
      for (let py = sy0; py < Math.min(canvas.height, sy0 + cellH); py += stepY) {
        for (let px = sx0; px < Math.min(canvas.width, sx0 + cellW); px += stepX) {
          const idx = (py * canvas.width + px) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          if (lum < 215 || sat > 28) darkOrColored++;
          samples++;
        }
      }
      if (samples > 0 && darkOrColored / samples > 0.28) {
        isGraphic[gy * cols + gx] = 1;
      }
    }
  }

  // Connected-component flood fill on graphic cells
  const visited = new Uint8Array(cols * rows);
  const boxes: ImageBoxPct[] = [];

  for (let gy = 1; gy < rows - 1; gy++) {
    for (let gx = 1; gx < cols - 1; gx++) {
      const start = gy * cols + gx;
      if (!isGraphic[start] || visited[start]) continue;
      let minX = gx;
      let maxX = gx;
      let minY = gy;
      let maxY = gy;
      let count = 0;
      const queue: number[] = [start];
      visited[start] = 1;

      while (queue.length > 0) {
        const cur = queue.pop()!;
        const cx = cur % cols;
        const cy = Math.floor(cur / cols);
        count++;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;

        const neighbors = [
          [cx - 1, cy],
          [cx + 1, cy],
          [cx, cy - 1],
          [cx, cy + 1],
        ];
        for (const [nx, ny] of neighbors) {
          if (nx < 1 || nx >= cols - 1 || ny < 1 || ny >= rows - 1) continue;
          const nIdx = ny * cols + nx;
          if (isGraphic[nIdx] && !visited[nIdx]) {
            visited[nIdx] = 1;
            queue.push(nIdx);
          }
        }
      }

      const xPct = (minX / cols) * 100;
      const yPct = (minY / rows) * 100;
      const widthPct = ((maxX - minX + 1) / cols) * 100;
      const heightPct = ((maxY - minY + 1) / rows) * 100;

      // Require a meaningful figure/logo (skip thin borders/lines and full-page artifacts)
      if (count >= 9 && widthPct >= 8 && heightPct >= 5 && !(widthPct > 90 && heightPct > 85)) {
        boxes.push({ xPct, yPct, widthPct, heightPct });
      }
    }
  }

  return boxes.slice(0, 6);
}

/**
 * Groups multi-column row items onto consistent horizontal column tracks
 * so sparse table rows keep their values in the exact right column.
 */
function alignTableRowsToColumns(
  tableRows: Array<{
    y: number;
    h: number;
    xMin: number;
    xMax: number;
    items: DetectedTextRegion[];
  }>,
): string[][] {
  const anchors: number[] = [];
  const allXs = tableRows.flatMap((r) => r.items.map((it) => it.x)).sort((a, b) => a - b);
  for (const x of allXs) {
    const hit = anchors.find((ax) => Math.abs(ax - x) < 0.055);
    if (hit === undefined) {
      anchors.push(x);
    }
  }
  anchors.sort((a, b) => a - b);

  if (anchors.length <= 1) {
    return tableRows.map((r) => r.items.map((it) => it.text));
  }

  return tableRows.map((r) => {
    const cells = Array.from({ length: anchors.length }, () => '');
    for (const it of r.items) {
      let bestCol = 0;
      let bestDist = Infinity;
      for (let c = 0; c < anchors.length; c++) {
        const d = Math.abs(anchors[c] - it.x);
        if (d < bestDist) {
          bestDist = d;
          bestCol = c;
        }
      }
      cells[bestCol] = cells[bestCol]
        ? normalizeIndicText(joinIndicFragments(cells[bestCol], it.text, true))
        : normalizeIndicText(it.text);
    }
    return cells;
  });
}

function buildNativeLayoutBlocks(
  regions: DetectedTextRegion[],
  imageBoxes: ImageBoxPct[],
): {
  columnCount: number;
  blocks: LayoutBlock[];
} {
  const blocks: LayoutBlock[] = [];

  // Filter out text regions that sit entirely inside an embedded graphic/chart logo (keep pure text outside graphics)
  const filteredRegions = regions.filter((r) => {
    const cx = (r.x + r.width / 2) * 100;
    const cy = (r.y + r.height / 2) * 100;
    // Allow text on top of large light backgrounds; only skip tiny labels inside small non-text figure thumbnails
    return !imageBoxes.some(
      (img) =>
        img.widthPct < 60 &&
        img.heightPct < 45 &&
        cx >= img.xPct &&
        cx <= img.xPct + img.widthPct &&
        cy >= img.yPct &&
        cy <= img.yPct + img.heightPct,
    );
  });

  // Group regions into same-Y visual rows so multi-column tables and aligned paragraphs stay faithful
  const rows: Array<{ y: number; items: DetectedTextRegion[] }> = [];
  const sorted = [...filteredRegions].sort((a, b) =>
    Math.abs(a.y - b.y) < 0.012 ? a.x - b.x : a.y - b.y,
  );
  for (const r of sorted) {
    const match = rows.find((row) => Math.abs(row.y - r.y) < Math.max(0.012, r.height * 0.65));
    if (match) {
      match.items.push(r);
      match.items.sort((a, b) => a.x - b.x);
    } else {
      rows.push({ y: r.y, items: [r] });
    }
  }

  let pendingTableRows: Array<{
    y: number;
    h: number;
    xMin: number;
    xMax: number;
    items: DetectedTextRegion[];
    color: string;
    headerBg: string;
    fontFamily: 'Helvetica' | 'Times' | 'Courier';
  }> = [];

  const flushTable = () => {
    if (pendingTableRows.length >= 2) {
      const first = pendingTableRows[0];
      const last = pendingTableRows[pendingTableRows.length - 1];
      const alignedRows = alignTableRowsToColumns(pendingTableRows);
      const headerBg =
        first.headerBg && first.headerBg.toUpperCase() !== '#FFFFFF'
          ? first.headerBg
          : '#EFF6FF';
      blocks.push({
        type: 'table',
        xPct: Math.max(0, first.xMin * 100),
        yPct: Math.max(0, first.y * 100),
        widthPct: Math.min(
          100,
          Math.max(25, (Math.max(...pendingTableRows.map((r) => r.xMax)) - first.xMin) * 100),
        ),
        heightPct: Math.min(95, Math.max(8, (last.y + last.h - first.y) * 100)),
        headerBgHex: headerBg,
        colorHex: first.color || '#0F172A',
        fontFamily: first.fontFamily,
        rows: alignedRows,
      });
    } else if (pendingTableRows.length === 1) {
      const only = pendingTableRows[0];
      blocks.push({
        type: 'paragraph',
        xPct: Math.max(0, only.xMin * 100),
        yPct: Math.max(0, only.y * 100),
        widthPct: Math.min(100, Math.max(20, (only.xMax - only.xMin) * 100)),
        heightPct: Math.max(3, only.h * 100),
        text: normalizeIndicText(only.items.map((it) => it.text).join('   ')),
        fontFamily: only.fontFamily,
        fontSizePt: only.items[0]?.fontSizePt || 11,
        bold: only.items[0]?.bold,
        italic: only.items[0]?.italic,
        colorHex: only.color || '#1E293B',
        align: 'left',
      });
    }
    pendingTableRows = [];
  };

  let rightColHits = 0;
  let leftColHits = 0;

  for (const row of rows) {
    if (row.items.length >= 2) {
      const xMin = Math.min(...row.items.map((i) => i.x));
      const xMax = Math.max(...row.items.map((i) => i.x + i.width));
      const maxH = Math.max(...row.items.map((i) => i.height));
      pendingTableRows.push({
        y: row.y,
        h: maxH,
        xMin,
        xMax,
        items: row.items,
        color: row.items[0].colorHex,
        headerBg: row.items[0].bgHex,
        fontFamily: row.items[0].fontFamily,
      });
    } else {
      flushTable();
      const item = row.items[0];
      const isHeading = item.fontSizePt >= 13.5 || (item.bold && item.text.length < 85);
      const centerX = item.x + item.width / 2;
      const align: 'left' | 'center' | 'right' =
        Math.abs(centerX - 0.5) < 0.08 && item.width < 0.72
          ? 'center'
          : item.x > 0.58
            ? 'right'
            : 'left';
      const colIdx = item.x > 0.48 ? 1 : 0;
      if (item.width < 0.48) {
        if (item.x < 0.45) leftColHits++;
        else rightColHits++;
      }

      const prev = blocks[blocks.length - 1];
      const itemYPct = item.y * 100;
      const itemXPct = item.x * 100;
      const itemWPct = Math.min(96, Math.max(12, item.width * 100));
      const itemHPct = Math.max(2.2, item.height * 100);
      const hasTintedBg =
        Boolean(item.bgHex) &&
        item.bgHex.toUpperCase() !== '#FFFFFF' &&
        item.bgHex.toUpperCase() !== '#FEFEFE';

      // Merge wrapped continuation lines into a natural editable paragraph
      const canMergeIntoPrev =
        !isHeading &&
        !hasTintedBg &&
        prev &&
        prev.type === 'paragraph' &&
        prev.align === align &&
        (prev.columnIndex ?? 0) === colIdx &&
        prev.fontFamily === item.fontFamily &&
        Math.abs((prev.fontSizePt || 11) - item.fontSizePt) <= 1.2 &&
        Boolean(prev.bold) === Boolean(item.bold) &&
        Boolean(prev.italic) === Boolean(item.italic) &&
        Math.abs(prev.xPct - itemXPct) < 4.5 &&
        itemYPct - (prev.yPct + prev.heightPct) < Math.max(2.0, itemHPct * 0.95) &&
        itemYPct >= prev.yPct;

      if (canMergeIntoPrev && prev) {
        prev.text = normalizeIndicText(
          joinIndicFragments(prev.text || '', item.text, !(prev.text?.endsWith('-'))),
        );
        prev.widthPct = Math.max(prev.widthPct, itemXPct + itemWPct - prev.xPct);
        prev.heightPct = Math.max(prev.heightPct, itemYPct + itemHPct - prev.yPct);
      } else {
        blocks.push({
          type: isHeading ? 'heading' : hasTintedBg ? 'callout' : 'paragraph',
          xPct: itemXPct,
          yPct: itemYPct,
          widthPct: itemWPct,
          heightPct: itemHPct,
          columnIndex: colIdx,
          text: normalizeIndicText(item.text),
          fontFamily: item.fontFamily,
          fontSizePt: item.fontSizePt,
          bold: item.bold,
          italic: item.italic,
          colorHex: item.colorHex,
          bgColorHex: hasTintedBg ? item.bgHex : undefined,
          align,
        });
      }
    }
  }
  flushTable();

  // Merge embedded images/figures into the page's exact visual reading order
  for (const img of imageBoxes) {
    const centerX = img.xPct + img.widthPct / 2;
    const align: 'left' | 'center' | 'right' =
      Math.abs(centerX - 50) < 10 ? 'center' : img.xPct > 55 ? 'right' : 'left';
    blocks.push({
      type: 'image_region',
      xPct: img.xPct,
      yPct: img.yPct,
      widthPct: img.widthPct,
      heightPct: img.heightPct,
      columnIndex: img.xPct > 48 ? 1 : 0,
      align,
    });
  }

  // Sort all blocks (headings, paragraphs, tables, and cropped images) in exact top-to-bottom visual order
  blocks.sort((a, b) => (Math.abs(a.yPct - b.yPct) < 1.5 ? a.xPct - b.xPct : a.yPct - b.yPct));

  const columnCount = leftColHits >= 3 && rightColHits >= 3 ? 2 : 1;
  return { columnCount, blocks };
}

function cleanHex(hex?: string, fallback = '1E293B'): string {
  if (!hex) return fallback;
  const cleaned = hex.replace('#', '').trim();
  return /^[0-9a-fA-F]{6}$/.test(cleaned) ? cleaned.toUpperCase() : fallback;
}

function mapOfficeFont(family?: 'Helvetica' | 'Times' | 'Courier', textSample = ''): string {
  return getWorldOfficeFontName(textSample, family || 'Helvetica');
}

function mapDocxAlignment(align?: string) {
  if (align === 'center') return AlignmentType.CENTER;
  if (align === 'right') return AlignmentType.RIGHT;
  return AlignmentType.LEFT;
}

async function cropImageRegion(
  pageDataUrl: string,
  xPct: number,
  yPct: number,
  wPct: number,
  hPct: number,
): Promise<{ dataUrl: string; bytes: Uint8Array; widthPx: number; heightPx: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const sx = Math.max(0, Math.floor((xPct / 100) * img.naturalWidth));
      const sy = Math.max(0, Math.floor((yPct / 100) * img.naturalHeight));
      const sw = Math.max(
        8,
        Math.min(img.naturalWidth - sx, Math.floor((wPct / 100) * img.naturalWidth)),
      );
      const sh = Math.max(
        8,
        Math.min(img.naturalHeight - sy, Math.floor((hPct / 100) * img.naturalHeight)),
      );

      const canvas = document.createElement('canvas');
      canvas.width = sw;
      canvas.height = sh;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      const dataUrl = canvas.toDataURL('image/png');
      const b64 = dataUrl.split(',')[1] || '';
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      resolve({ dataUrl, bytes, widthPx: sw, heightPx: sh });
    };
    img.onerror = () => resolve(null);
    img.src = pageDataUrl;
  });
}

/**
 * 100% Free, Open-Source, Offline Layout Extraction Engine.
 * Preserves headings, paragraphs, fonts, colors, tables, AND embedded images/figures
 * locally in the browser — using bundled offline Tesseract.js OCR automatically on scanned pages.
 * Zero API keys, zero billing credits, works 100% offline.
 */
export async function extractLayoutPagesFromPdf(
  pdfBytes: Uint8Array,
  maxPages = 50,
  onProgress?: (msg: string) => void,
  ocrLang: OcrLanguageId = getSelectedOcrLang(),
): Promise<LayoutPage[]> {
  const pdfDoc = await loadPdfJsDocument(pdfBytes);
  const count = Math.min(pdfDoc.numPages, maxPages);
  const pagesOut: LayoutPage[] = [];

  try {
    for (let p = 1; p <= count; p++) {
      onProgress?.(`Analyzing page ${p} of ${count} (layout, tables & images)...`);
      const page = await pdfDoc.getPage(p);
      const vp1 = page.getViewport({ scale: 1.0 });
      const vp = page.getViewport({ scale: 1.5 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(vp.width));
      canvas.height = Math.max(1, Math.floor(vp.height));
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
      }

      const { regions: rawRegions } = await extractPageTextRegions(page, p);
      const rawJoinedText = rawRegions.map((r) => r.text).join(' ');
      const legacyCheck = analyzeLegacyPrintPressText(rawJoinedText);
      let regions =
        rawRegions.length > 0 && !legacyCheck.isLegacyPrintPress
          ? sampleRegionColorsFromCanvas(canvas, rawRegions)
          : [];
      let usedOfflineOcr = false;

      // If page is a scanned image OR uses legacy print-press PUA fonts, run bundled free offline OCR
      if (regions.length === 0) {
        onProgress?.(
          legacyCheck.isLegacyPrintPress
            ? `Converting legacy print-press font via OCR (${ocrLang}) on page ${p} of ${count}...`
            : `Running offline OCR (${ocrLang}) on scanned page ${p} of ${count}...`,
        );
        const ocrRes = await ocrCanvasToRegions(canvas, p, vp1.height, ocrLang);
        if (ocrRes.regions.length > 0) {
          regions = ocrRes.regions.map((r) => ({
            ...r,
            text: stripCorruptPuaChars(r.text),
          })).filter((r) => r.text.length > 0);
          usedOfflineOcr = true;
        }
      }

      // Extract embedded photos, charts, logos, and signatures so images remain intact!
      let imageBoxes = await extractEmbeddedImageBoxes(page, regions.length > 0);
      if (usedOfflineOcr && imageBoxes.length === 0) {
        imageBoxes = detectScannedNonTextVisualBoxes(canvas, regions);
      }

      const pageCanvasDataUrl = canvas.toDataURL('image/jpeg', 0.88);
      const native = buildNativeLayoutBlocks(regions, imageBoxes);
      const blocks: LayoutBlock[] =
        native.blocks.length > 0
          ? native.blocks
          : [
              {
                type: 'image_region',
                xPct: 2,
                yPct: 2,
                widthPct: 96,
                heightPct: 96,
              },
            ];

      pagesOut.push({
        pageNumber: p,
        backgroundColor: samplePageBackgroundHex(canvas),
        columnCount: native.columnCount,
        widthPt: vp1.width,
        heightPt: vp1.height,
        pageCanvasDataUrl,
        blocks,
      });
    }
  } finally {
    await destroyPdfProxy(pdfDoc);
  }

  return pagesOut;
}

async function buildDocxBlock(
  block: LayoutBlock,
  pageCanvasDataUrl: string,
): Promise<Paragraph | Table | null> {
  if (block.type === 'image_region') {
    const cropped = await cropImageRegion(
      pageCanvasDataUrl,
      block.xPct,
      block.yPct,
      block.widthPct,
      block.heightPct,
    );
    if (!cropped) return null;
    const targetW = Math.min(540, Math.max(100, Math.round((block.widthPct / 100) * 560)));
    const targetH = Math.max(
      40,
      Math.round(targetW * (cropped.heightPx / Math.max(1, cropped.widthPx))),
    );
    return new Paragraph({
      alignment: mapDocxAlignment(block.align),
      spacing: { before: 120, after: 120 },
      children: [
        new ImageRun({
          data: cropped.bytes,
          transformation: { width: targetW, height: targetH },
          type: 'png',
        }),
      ],
    });
  }

  if (block.type === 'table' && block.rows && block.rows.length > 0) {
    const headerBg = cleanHex(block.headerBgHex, 'EFF6FF');
    const colCount = Math.max(...block.rows.map((r) => r.length), 1);
    const cellBorder = { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' };

    const tableRows = block.rows.map((row, rIdx) => {
      const padded = [...row];
      while (padded.length < colCount) padded.push('');
      return new TableRow({
        children: padded.map((cellText) => {
          const isRtl = isRtlScriptText(cellText);
          return new TableCell({
            borders: {
              top: cellBorder,
              bottom: cellBorder,
              left: cellBorder,
              right: cellBorder,
            },
            shading:
              rIdx === 0
                ? { type: ShadingType.CLEAR, color: 'auto', fill: headerBg }
                : undefined,
            children: [
              new Paragraph({
                alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
                bidirectional: isRtl ? true : undefined,
                spacing: { before: 40, after: 40 },
                children: [
                  new TextRun({
                    text: cellText,
                    font: getDocxRunFontSpec(cellText, block.fontFamily || 'Helvetica'),
                    bold: rIdx === 0,
                    size: 20,
                    color: cleanHex(block.colorHex, '0F172A'),
                    rightToLeft: isRtl ? true : undefined,
                  }),
                ],
              }),
            ],
          });
        }),
      });
    });

    return new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: tableRows,
    });
  }

  const sizeHalfPt = Math.max(
    16,
    Math.min(64, Math.round((block.fontSizePt || (block.type === 'heading' ? 16 : 11)) * 2)),
  );
  let color = cleanHex(block.colorHex, '1E293B');
  const rawBg = block.bgColorHex ? cleanHex(block.bgColorHex, '') : '';
  let bgFill = rawBg && rawBg !== 'FFFFFF' ? rawBg : undefined;
  if (bgFill) {
    const bgLum =
      0.299 * parseInt(bgFill.slice(0, 2), 16) +
      0.587 * parseInt(bgFill.slice(2, 4), 16) +
      0.114 * parseInt(bgFill.slice(4, 6), 16);
    const fgLum =
      0.299 * parseInt(color.slice(0, 2), 16) +
      0.587 * parseInt(color.slice(2, 4), 16) +
      0.114 * parseInt(color.slice(4, 6), 16);
    if (bgLum < 75 && fgLum < 110) {
      bgFill = undefined;
    } else if (bgLum > 220 && fgLum > 220) {
      color = '1E293B';
    }
  }
  const textVal = stripCorruptPuaChars(block.text || '');
  const isRtl = isRtlScriptText(textVal);

  return new Paragraph({
    alignment: isRtl && (!block.align || block.align === 'left') ? AlignmentType.RIGHT : mapDocxAlignment(block.align),
    bidirectional: isRtl ? true : undefined,
    shading: bgFill ? { type: ShadingType.CLEAR, color: 'auto', fill: bgFill } : undefined,
    spacing: {
      before: block.type === 'heading' ? 200 : 80,
      after: block.type === 'heading' ? 100 : 100,
    },
    children: [
      new TextRun({
        text: textVal,
        font: getDocxRunFontSpec(textVal, block.fontFamily || 'Helvetica'),
        bold: block.bold ?? block.type === 'heading',
        italics: block.italic ?? false,
        size: sizeHalfPt,
        color,
        rightToLeft: isRtl ? true : undefined,
      }),
    ],
  });
}

export async function exportLayoutToDocx(pages: LayoutPage[], title: string): Promise<void> {
  const sections = [];

  for (const page of pages) {
    const children: Array<Paragraph | Table> = [];
    const colCount = page.columnCount && page.columnCount > 1 ? Math.min(3, page.columnCount) : 1;

    if (colCount > 1) {
      const fullWidthBlocks: LayoutBlock[] = [];
      const colBuckets: LayoutBlock[][] = Array.from({ length: colCount }, () => []);

      for (const blk of page.blocks) {
        if (blk.widthPct >= 70 || blk.type === 'table' || (blk.type === 'heading' && blk.yPct < 18)) {
          fullWidthBlocks.push(blk);
        } else {
          const idx = Math.max(
            0,
            Math.min(colCount - 1, blk.columnIndex ?? (blk.xPct > 50 ? 1 : 0)),
          );
          colBuckets[idx].push(blk);
        }
      }

      for (const blk of fullWidthBlocks) {
        const built = await buildDocxBlock(blk, page.pageCanvasDataUrl);
        if (built) children.push(built);
      }

      const hasCols = colBuckets.some((b) => b.length > 0);
      if (hasCols) {
        const cells: TableCell[] = [];
        for (const bucket of colBuckets) {
          const cellChildren: Array<Paragraph | Table> = [];
          for (const blk of bucket) {
            const built = await buildDocxBlock(blk, page.pageCanvasDataUrl);
            if (built) cellChildren.push(built);
          }
          if (cellChildren.length === 0) {
            cellChildren.push(new Paragraph({ text: '' }));
          }
          cells.push(
            new TableCell({
              borders: {
                top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
                right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
              },
              children: cellChildren,
            }),
          );
        }
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [new TableRow({ children: cells })],
          }),
        );
      }
    } else {
      for (const blk of page.blocks) {
        const built = await buildDocxBlock(blk, page.pageCanvasDataUrl);
        if (built) children.push(built);
      }
    }

    if (children.length === 0) {
      children.push(new Paragraph({ text: `Page ${page.pageNumber}` }));
    }

    sections.push({ children });
  }

  // Only set a document-wide background when a clear majority (>= 60%) of pages share the
  // same non-white page background (prevents a colored Cover Page 1 from bleeding onto white pages).
  const bgCounts = new Map<string, number>();
  for (const p of pages) {
    const bg = p.backgroundColor ? cleanHex(p.backgroundColor, 'FFFFFF') : 'FFFFFF';
    bgCounts.set(bg, (bgCounts.get(bg) || 0) + 1);
  }
  let sharedDocBg: string | undefined;
  for (const [hex, cnt] of bgCounts.entries()) {
    if (hex !== 'FFFFFF' && cnt / Math.max(1, pages.length) >= 0.6) {
      sharedDocBg = hex;
      break;
    }
  }
  const doc = new Document({
    background: sharedDocBg ? { color: sharedDocBg } : undefined,
    sections,
  });
  const blob = await Packer.toBlob(doc);
  const safeName = title.replace(/\.pdf$/i, '') || 'DocFlow_Export';
  triggerDownload(
    blob,
    `${safeName}.docx`,
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  );
}

function parseExcelCellValue(raw: string): string | number {
  const trimmed = raw.trim();
  if (/^-?\d[\d,]*(\.\d+)?$/.test(trimmed) && !/^0\d+/.test(trimmed)) {
    const num = Number(trimmed.replace(/,/g, ''));
    if (Number.isFinite(num)) return num;
  }
  return trimmed;
}

export async function exportLayoutToXlsx(pages: LayoutPage[], title: string): Promise<void> {
  const sheets: ExcelSheetModel[] = [];

  pages.forEach((page) => {
    const tables = page.blocks.filter((b) => b.type === 'table' && b.rows && b.rows.length > 0);
    if (tables.length > 0) {
      tables.forEach((tbl, tIdx) => {
        const rawRows = tbl.rows || [];
        const maxCols = Math.max(...rawRows.map((r) => r.length), 1);
        const headerBg = cleanHex(tbl.headerBgHex, 'BFE1FF');
        const rows: ExcelSheetModel['rows'] = rawRows.map((r, rIdx) => {
          const cells = new Map<number, ExcelCellData>();
          for (let c = 0; c < maxCols; c++) {
            const raw = r[c] ?? '';
            const val = rIdx === 0 ? raw : parseExcelCellValue(raw);
            const isNum = typeof val === 'number';
            const isRtl = isRtlScriptText(raw);
            cells.set(c, {
              value: val,
              isNumber: isNum,
              style: {
                fontName: mapOfficeFont(tbl.fontFamily, raw),
                fontSize: 10,
                bold: rIdx === 0,
                fontColor: cleanHex(tbl.colorHex, '0F172A'),
                bgColor: rIdx === 0 ? headerBg : undefined,
                borders: {
                  top: { style: 'thin', color: 'B8B8B8' },
                  bottom: { style: 'thin', color: 'B8B8B8' },
                  left: { style: 'thin', color: 'B8B8B8' },
                  right: { style: 'thin', color: 'B8B8B8' },
                },
                hAlign: isNum ? 'right' : rIdx === 0 ? 'center' : isRtl ? 'right' : 'left',
                vAlign: 'center',
                wrapText: true,
                numFmt: isNum ? '#,##0.00' : undefined,
                rtl: isRtl,
              },
            });
          }
          return { cells };
        });

        const colWidths = Array.from({ length: maxCols }, (_, colIdx) => {
          const maxLen = Math.max(
            12,
            ...rawRows.map((r) => (r[colIdx] !== undefined ? String(r[colIdx]).length : 0)),
          );
          return Math.min(44, maxLen + 4);
        });

        sheets.push({
          name: `P${page.pageNumber}_Table${tIdx + 1}`.slice(0, 31),
          colWidths,
          rows,
          merges: [],
          freezeRows: 1,
          showGridLines: true,
        });
      });
    } else {
      const rows: ExcelSheetModel['rows'] = [];
      page.blocks.forEach((b) => {
        if (!b.text) return;
        const isRtl = isRtlScriptText(b.text);
        const cells = new Map<number, ExcelCellData>();
        cells.set(0, {
          value: b.text,
          style: {
            fontName: mapOfficeFont(b.fontFamily, b.text),
            fontSize: b.fontSizePt || (b.type === 'heading' ? 14 : 10),
            bold: b.bold ?? b.type === 'heading',
            italic: b.italic,
            fontColor: cleanHex(b.colorHex, '0F172A'),
            bgColor: b.bgColorHex ? cleanHex(b.bgColorHex, '') : undefined,
            hAlign: b.align || (isRtl ? 'right' : 'left'),
            vAlign: 'center',
            wrapText: true,
            rtl: isRtl,
          },
        });
        rows.push({ cells });
      });
      if (rows.length > 0) {
        sheets.push({
          name: `Page_${page.pageNumber}`.slice(0, 31),
          colWidths: [88],
          rows,
          merges: [],
          showGridLines: true,
        });
      }
    }
  });

  if (sheets.length === 0) {
    sheets.push({
      name: 'Summary',
      colWidths: [20, 48],
      rows: [
        {
          cells: new Map([
            [0, { value: 'Document', style: { bold: true } }],
            [1, { value: title }],
          ]),
        },
      ],
      merges: [],
    });
  }

  const xlsxBytes = await buildStyledXlsxBytes(sheets);
  const blob = new Blob([xlsxBytes as BlobPart], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const safeName = title.replace(/\.pdf$/i, '') || 'DocFlow_Export';
  triggerDownload(
    blob,
    `${safeName}.xlsx`,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
}

export async function exportLayoutToPptx(pages: LayoutPage[], title: string): Promise<void> {
  const pptx = new PptxGenJS();
  pptx.title = title;
  const first = pages[0];
  const isPortrait = first ? first.heightPt > first.widthPt : false;

  const slideW = isPortrait ? 7.5 : 13.333;
  const slideH = isPortrait ? 10.0 : 7.5;
  pptx.defineLayout({ name: 'DOCFLOW_CUSTOM', width: slideW, height: slideH });
  pptx.layout = 'DOCFLOW_CUSTOM';

  for (const page of pages) {
    const slide = pptx.addSlide();
    slide.background = { color: cleanHex(page.backgroundColor, 'FFFFFF') };

    for (const blk of page.blocks) {
      const x = Math.max(0.15, (blk.xPct / 100) * slideW);
      const y = Math.max(0.15, (blk.yPct / 100) * slideH);
      const w = Math.max(0.8, Math.min(slideW - x - 0.1, (blk.widthPct / 100) * slideW));
      const h = Math.max(0.35, Math.min(slideH - y - 0.1, (blk.heightPct / 100) * slideH));
      const rowSample = blk.text || (blk.rows ? blk.rows.flat().join(' ') : '');
      const fontFace = mapOfficeFont(blk.fontFamily, rowSample);

      if (blk.type === 'image_region') {
        const cropped = await cropImageRegion(
          page.pageCanvasDataUrl,
          blk.xPct,
          blk.yPct,
          blk.widthPct,
          blk.heightPct,
        );
        if (cropped) {
          slide.addImage({
            data: cropped.dataUrl,
            x,
            y,
            w,
            h,
          });
        }
      } else if (blk.type === 'table' && blk.rows && blk.rows.length > 0) {
        const headerBg = cleanHex(blk.headerBgHex, 'EFF6FF');
        const tableData = blk.rows.map((row, rIdx) =>
          row.map((cell) => {
            const isRtl = isRtlScriptText(cell);
            return {
              text: cell,
              options: {
                fontFace: mapOfficeFont(blk.fontFamily, cell),
                bold: rIdx === 0,
                fill: rIdx === 0 ? { color: headerBg } : undefined,
                color: cleanHex(blk.colorHex, '0F172A'),
                fontSize: 10,
                align: (isRtl ? 'right' : 'left') as 'left' | 'right',
                rtlMode: isRtl,
              },
            };
          }),
        );
        slide.addTable(tableData, {
          x,
          y,
          w,
          border: { pt: 0.75, color: 'CBD5E1' },
        });
      } else if (blk.text) {
        const isRtl = isRtlScriptText(blk.text);
        const bgHex = blk.bgColorHex ? cleanHex(blk.bgColorHex, '') : '';
        slide.addText(blk.text, {
          x,
          y,
          w,
          h,
          fontFace,
          fontSize: Math.max(
            8,
            Math.min(36, blk.fontSizePt || (blk.type === 'heading' ? 18 : 11)),
          ),
          bold: blk.bold ?? blk.type === 'heading',
          italic: blk.italic ?? false,
          color: cleanHex(blk.colorHex, '0F172A'),
          fill: bgHex && bgHex !== 'FFFFFF' ? { color: bgHex } : undefined,
          align: blk.align || (isRtl ? 'right' : 'left'),
          valign: 'top',
          margin: 4,
          rtlMode: isRtl,
        });
      }
    }
  }

  const blob = (await pptx.write({ outputType: 'blob' })) as Blob;
  const safeName = title.replace(/\.pdf$/i, '') || 'DocFlow_Export';
  triggerDownload(
    blob,
    `${safeName}.pptx`,
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  );
}
