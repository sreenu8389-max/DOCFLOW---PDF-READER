import PptxGenJS from 'pptxgenjs';
import { destroyPdfProxy, loadPdfJsDocument, triggerDownload } from './pdfEngine';
import {
  getSelectedOcrLang,
  getWorldOfficeFontName,
  isRtlScriptText,
  type OcrLanguageId,
} from './ocrLanguages';
import {
  cropCanvasBoxToPngBytes,
  detectVectorTablesOnPage,
  extractPagePrimitives,
  extractStandaloneDividerLines,
  groupFreeformVisualRows,
  type DetectedVectorTable,
  type ExcelBorderEdge,
  type ExcelCellBorders,
  type ExtractedPagePrimitives,
  type PdfTextAtom,
} from './pdfToExcelEngine';

function normHex6(hex?: string, fallback = '000000'): string {
  if (!hex) return fallback;
  const cleaned = hex.replace('#', '').trim();
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) return cleaned.toUpperCase();
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return (
      cleaned[0] + cleaned[0] + cleaned[1] + cleaned[1] + cleaned[2] + cleaned[2]
    ).toUpperCase();
  }
  return fallback;
}

function isNearWhiteHex(hex?: string): boolean {
  const clean = normHex6(hex, 'FFFFFF');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return r > 246 && g > 246 && b > 246;
}

function borderEdgeToPptx(edge?: ExcelBorderEdge): PptxGenJS.BorderProps {
  if (!edge) return { type: 'none', pt: 0, color: 'FFFFFF' };
  const pt = edge.style === 'thick' ? 2.0 : edge.style === 'medium' ? 1.25 : 0.75;
  return {
    type: 'solid',
    pt,
    color: normHex6(edge.color, 'B8B8B8'),
  };
}

function bordersToPptxTuple(
  borders?: ExcelCellBorders,
): [PptxGenJS.BorderProps, PptxGenJS.BorderProps, PptxGenJS.BorderProps, PptxGenJS.BorderProps] {
  return [
    borderEdgeToPptx(borders?.top),
    borderEdgeToPptx(borders?.right),
    borderEdgeToPptx(borders?.bottom),
    borderEdgeToPptx(borders?.left),
  ];
}

function uint8ToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    const slice = bytes.subarray(i, i + chunk);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function computeSlideDimensions(widthPt: number, heightPt: number): {
  slideW: number;
  slideH: number;
} {
  const w = Math.max(100, widthPt || 595);
  const h = Math.max(100, heightPt || 842);
  const aspect = w / h;
  if (w > h) {
    // Landscape slide: fixed 13.333" width, proportional height clamped sensibly
    const slideW = 13.333;
    const slideH = Math.max(5.5, Math.min(10.5, Number((slideW / aspect).toFixed(3))));
    return { slideW, slideH };
  }
  // Portrait slide: fixed 10.0" height, proportional width (e.g. A4 -> 7.07 x 10.0, Letter -> 7.73 x 10.0)
  const slideH = 10.0;
  const slideW = Math.max(5.5, Math.min(9.5, Number((slideH * aspect).toFixed(3))));
  return { slideW, slideH };
}

function pickPrimaryBoxBorder(borders?: ExcelCellBorders): ExcelBorderEdge | undefined {
  if (!borders) return undefined;
  const candidates = [borders.top, borders.right, borders.bottom, borders.left].filter(
    (e): e is ExcelBorderEdge => Boolean(e),
  );
  if (candidates.length === 0) return undefined;
  const weightRank = (s: ExcelBorderEdge['style']) => (s === 'thick' ? 3 : s === 'medium' ? 2 : 1);
  candidates.sort((a, b) => weightRank(b.style) - weightRank(a.style));
  return candidates[0];
}

function rectInsideAnyTable(
  r: { x0: number; y0: number; x1: number; y1: number },
  tables: DetectedVectorTable[],
): boolean {
  const cx = (r.x0 + r.x1) / 2;
  const cy = (r.y0 + r.y1) / 2;
  return tables.some(
    (t) => cx >= t.x0 - 3 && cx <= t.x1 + 3 && cy >= t.y0 - 3 && cy <= t.y1 + 3,
  );
}

/**
 * Renders one extracted PDF page onto a PowerPoint slide with exact background color,
 * standalone colored shapes, cropped logos/images, colored bordered boxes, multi-column
 * styled tables (fills, borders, merges, fonts, sizes, colors, underline, RTL), and
 * freeform editable text across all Indian and World languages.
 */
function renderPageToSlide(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  prim: ExtractedPagePrimitives,
  slideW: number,
  slideH: number,
  canvas?: HTMLCanvasElement,
): { tableCount: number } {
  const pw = Math.max(1, prim.widthPt);
  const ph = Math.max(1, prim.heightPt);
  const sx = slideW / pw;
  const sy = slideH / ph;
  // Convert PDF points into proportional slide points
  const fontScale = Math.min(sx, sy) * 72;

  const toX = (pt: number) => Math.max(0, Math.min(slideW - 0.05, pt * sx));
  const toY = (pt: number) => Math.max(0, Math.min(slideH - 0.05, pt * sy));
  const toW = (pt: number) => Math.max(0.08, pt * sx);
  const toH = (pt: number) => Math.max(0.06, pt * sy);

  // 1. Page / Slide background color
  const pageBgHex = prim.pageBgHex ? normHex6(prim.pageBgHex, 'FFFFFF') : 'FFFFFF';
  slide.background = { color: pageBgHex };

  const { tables, consumedAtomSet } = detectVectorTablesOnPage(prim);
  const multiColTables = tables.filter((t) => !t.isSingleBox);
  const singleBoxes = tables.filter((t) => t.isSingleBox);

  // Assign atoms inside singleBoxes so they render cleanly inside their container shape
  const boxInnerAtoms = new Map<DetectedVectorTable, PdfTextAtom[]>();
  const singleBoxAtomSet = new Set<PdfTextAtom>();
  for (const box of singleBoxes) {
    const inner = prim.texts.filter((a) => {
      if (consumedAtomSet.has(a) || singleBoxAtomSet.has(a)) return false;
      const cx = (a.x0 + a.x1) / 2;
      const cy = (a.y0 + a.y1) / 2;
      return cx >= box.x0 - 2.5 && cx <= box.x1 + 2.5 && cy >= box.y0 - 2.5 && cy <= box.y1 + 2.5;
    });
    inner.forEach((a) => singleBoxAtomSet.add(a));
    boxInnerAtoms.set(box, inner);
  }

  // 2. Standalone colored fill rectangles (banners, highlight bars, sidebars outside tables/boxes)
  for (const fr of prim.fillRects) {
    const rw = fr.x1 - fr.x0;
    const rh = fr.y1 - fr.y0;
    if (rw < 6 || rh < 4) continue;
    // Skip full-page backdrops already represented by slide.background
    if (rw >= pw * 0.85 && rh >= ph * 0.85) continue;
    if (isNearWhiteHex(fr.color) || normHex6(fr.color, '') === pageBgHex) continue;
    if (rectInsideAnyTable(fr, tables)) continue;

    const fillHex = normHex6(fr.color, '');
    if (!fillHex) continue;
    slide.addShape(pptx.ShapeType.rect, {
      x: toX(fr.x0),
      y: toY(fr.y0),
      w: Math.min(slideW - toX(fr.x0), toW(rw)),
      h: Math.min(slideH - toY(fr.y0), toH(rh)),
      fill: { color: fillHex },
      line: { color: fillHex, pt: 0 },
    });
  }

  // 2b. Standalone decorative horizontal divider rules (single & double lines)
  const standaloneRules = extractStandaloneDividerLines(prim, tables);
  for (const rule of standaloneRules) {
    for (const ln of rule.lines) {
      const lx = toX(ln.x0);
      const ly = toY(ln.y);
      const lw = Math.min(slideW - lx, toW(ln.x1 - ln.x0));
      const strokePt = Math.max(0.5, Math.min(4.0, Math.round(ln.lineWidth * fontScale * 10) / 10));
      slide.addShape(pptx.ShapeType.line, {
        x: lx,
        y: ly,
        w: lw,
        h: 0,
        line: { color: normHex6(ln.color, '64748B'), pt: strokePt },
      });
    }
  }

  // Separate regular background/non-overlapping images from floating overlays
  // (stamps, signatures, logos, or any image overlapping a table/box must render ON TOP of tables!).
  const isPptxOverlayImage = (imgBox: (typeof prim.images)[number]): boolean => {
    if (
      imgBox.isOverlay ||
      imgBox.kind === 'stamp' ||
      imgBox.kind === 'signature' ||
      imgBox.kind === 'logo'
    ) {
      return true;
    }
    return tables.some((t) => {
      const ox = Math.max(0, Math.min(imgBox.x1, t.x1) - Math.max(imgBox.x0, t.x0));
      const oy = Math.max(0, Math.min(imgBox.y1, t.y1) - Math.max(imgBox.y0, t.y0));
      return ox > 4 && oy > 4;
    });
  };
  const overlayImages = prim.images.filter((im) => isPptxOverlayImage(im));
  const underlayImages = prim.images.filter((im) => !overlayImages.includes(im));

  // 3. Regular embedded photos/figures that do not overlap tables or boxes
  if (canvas) {
    for (const imgBox of underlayImages) {
      const iw = imgBox.x1 - imgBox.x0;
      const ih = imgBox.y1 - imgBox.y0;
      if (iw < 14 || ih < 10) continue;
      if (iw >= pw * 0.92 && ih >= ph * 0.92) continue;
      const pngBytes = cropCanvasBoxToPngBytes(canvas, pw, ph, imgBox, {
        transparentOverlay: false,
      });
      if (!pngBytes) continue;
      const x = toX(imgBox.x0);
      const y = toY(imgBox.y0);
      slide.addImage({
        data: `data:image/png;base64,${uint8ToBase64(pngBytes)}`,
        x,
        y,
        w: Math.min(slideW - x, toW(iw)),
        h: Math.min(slideH - y, toH(ih)),
      });
    }
  }

  // 4. Single bordered/shaded boxes (e.g., colored Account Info box, Statement From box, shaded banner)
  for (const box of singleBoxes) {
    const boxCell = box.cells[0];
    const bx = toX(box.x0);
    const by = toY(box.y0);
    const bw = Math.min(slideW - bx, toW(box.x1 - box.x0));
    const bh = Math.min(slideH - by, toH(box.y1 - box.y0));
    const rawBgHex = boxCell?.bgColor ? normHex6(boxCell.bgColor, '') : '';
    const innerAtoms = boxInnerAtoms.get(box) || [];
    const sampleFgHex = normHex6(innerAtoms[0]?.colorHex || boxCell?.fontColor, '000000');
    const bgLum = rawBgHex
      ? 0.299 * parseInt(rawBgHex.slice(0, 2), 16) +
        0.587 * parseInt(rawBgHex.slice(2, 4), 16) +
        0.114 * parseInt(rawBgHex.slice(4, 6), 16)
      : 255;
    const fgLum =
      0.299 * parseInt(sampleFgHex.slice(0, 2), 16) +
      0.587 * parseInt(sampleFgHex.slice(2, 4), 16) +
      0.114 * parseInt(sampleFgHex.slice(4, 6), 16);
    const bgHex = bgLum < 75 && fgLum < 115 ? '' : rawBgHex;
    const primaryEdge = pickPrimaryBoxBorder(boxCell?.borders);
    const borderPt =
      primaryEdge?.style === 'thick' ? 2.0 : primaryEdge?.style === 'medium' ? 1.25 : 0.75;

    slide.addShape(pptx.ShapeType.rect, {
      x: bx,
      y: by,
      w: bw,
      h: bh,
      fill: bgHex && !isNearWhiteHex(bgHex) ? { color: bgHex } : { type: 'none' },
      line: primaryEdge
        ? { color: normHex6(primaryEdge.color, '334155'), pt: borderPt }
        : { color: 'B8B8B8', pt: 0.75 },
    });

    const innerRows = groupFreeformVisualRows(innerAtoms);
    for (const row of innerRows) {
      const segs = [...row.segments].sort((a, b) => a.x0 - b.x0);
      for (let i = 0; i < segs.length; i++) {
        const seg = segs[i];
        const nextSeg = segs[i + 1];
        const isRtl = isRtlScriptText(seg.text);
        const segX = toX(seg.x0);
        const segY = toY(Math.max(box.y0, seg.y0 - 1));
        const maxRightPt = nextSeg ? Math.max(seg.x1 + 4, nextSeg.x0 - 2) : box.x1 - 3;
        const segW = Math.max(0.25, Math.min(slideW - segX - 0.04, toW(Math.max(seg.x1 - seg.x0 + 8, maxRightPt - seg.x0))));
        const segH = Math.max(0.16, toH(Math.max(seg.y1 - seg.y0 + 3, seg.fontSizePt * 1.3)));
        const fontSize = Math.max(6.5, Math.min(32, Math.round(seg.fontSizePt * fontScale * 0.94 * 10) / 10));

        slide.addText(seg.text, {
          x: segX,
          y: segY,
          w: segW,
          h: segH,
          fontFace: getWorldOfficeFontName(seg.text, seg.fontFamily),
          fontSize,
          bold: seg.bold,
          italic: seg.italic,
          underline: seg.underline ? { style: 'sng' } : undefined,
          color: normHex6(seg.fontColor, '000000'),
          align: isRtl ? 'right' : 'left',
          valign: 'middle',
          margin: [0, 1, 0, 1],
          rtlMode: isRtl,
        });
      }
    }
  }

  // 5. Multi-column styled tables with exact colW, rowH, cell fills, borders, merges, fonts & RTL
  for (const tbl of multiColTables) {
    const numCols = Math.max(1, tbl.colXs.length - 1);
    const numRows = Math.max(1, tbl.rowYs.length - 1);
    const colW = Array.from({ length: numCols }, (_, c) =>
      Math.max(0.22, Number(((tbl.colXs[c + 1] - tbl.colXs[c]) * sx).toFixed(3))),
    );
    const rowH = Array.from({ length: numRows }, (_, r) =>
      Math.max(0.16, Number(((tbl.rowYs[r + 1] - tbl.rowYs[r]) * sy).toFixed(3))),
    );

    const cellAt = new Map<string, (typeof tbl.cells)[number]>();
    const covered = new Set<string>();
    for (const gc of tbl.cells) {
      cellAt.set(`${gc.r0}:${gc.c0}`, gc);
      for (let r = gc.r0; r <= gc.r1; r++) {
        for (let c = gc.c0; c <= gc.c1; c++) {
          if (r !== gc.r0 || c !== gc.c0) covered.add(`${r}:${c}`);
        }
      }
    }

    const tableRows: PptxGenJS.TableRow[] = [];
    for (let r = 0; r < numRows; r++) {
      const rowCells: PptxGenJS.TableCell[] = [];
      for (let c = 0; c < numCols; c++) {
        const key = `${r}:${c}`;
        if (covered.has(key)) continue;
        const gc = cellAt.get(key);
        if (!gc) {
          rowCells.push({
            text: '',
            options: {
              border: bordersToPptxTuple({
                top: { style: 'thin', color: 'B8B8B8' },
                bottom: { style: 'thin', color: 'B8B8B8' },
                left: { style: 'thin', color: 'B8B8B8' },
                right: { style: 'thin', color: 'B8B8B8' },
              }),
              margin: [1, 2, 1, 2],
            },
          });
          continue;
        }

        const bgHex = gc.bgColor ? normHex6(gc.bgColor, '') : '';
        const isRtl = isRtlScriptText(gc.text);
        const colSpan = Math.max(1, gc.c1 - gc.c0 + 1);
        const rowSpan = Math.max(1, gc.r1 - gc.r0 + 1);
        const fontSize = Math.max(
          6,
          Math.min(24, Math.round((gc.fontSizePt || 8.5) * fontScale * 0.9 * 10) / 10),
        );

        rowCells.push({
          text: gc.text || '',
          options: {
            colspan: colSpan > 1 ? colSpan : undefined,
            rowspan: rowSpan > 1 ? rowSpan : undefined,
            fontFace: getWorldOfficeFontName(gc.text, gc.fontFamily),
            fontSize,
            bold: gc.bold || (r === 0 && Boolean(bgHex && !isNearWhiteHex(bgHex))),
            italic: gc.italic,
            underline: gc.underline ? { style: 'sng' } : undefined,
            color: normHex6(gc.fontColor, '000000'),
            fill: bgHex && !isNearWhiteHex(bgHex) ? { color: bgHex } : undefined,
            border: bordersToPptxTuple(gc.borders),
            align: isRtl && gc.hAlign === 'left' ? 'right' : gc.hAlign,
            valign: 'middle',
            margin: [1.5, 2.5, 1.5, 2.5],
          },
        });
      }
      if (rowCells.length > 0) tableRows.push(rowCells);
    }

    if (tableRows.length > 0) {
      const tx = toX(tbl.x0);
      const ty = toY(tbl.y0);
      const totalColW = colW.reduce((a, b) => a + b, 0);
      slide.addTable(tableRows, {
        x: tx,
        y: ty,
        w: Math.min(slideW - tx, totalColW),
        colW,
        rowH,
        autoPage: false,
      });
    }
  }

  // 6. Freeform text segments outside tables and single boxes
  const freeAtoms = prim.texts.filter(
    (a) => !consumedAtomSet.has(a) && !singleBoxAtomSet.has(a),
  );
  const freeRows = groupFreeformVisualRows(freeAtoms);
  for (const row of freeRows) {
    const segs = [...row.segments].sort((a, b) => a.x0 - b.x0);
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      const nextSeg = segs[i + 1];
      const isRtl = isRtlScriptText(seg.text);
      const segCenter = (seg.x0 + seg.x1) / 2;
      const isCenteredOnPage =
        segs.length === 1 && Math.abs(segCenter - pw / 2) < pw * 0.08;

      const x = isCenteredOnPage ? Math.max(0.2, toX(seg.x0) - 0.15) : toX(seg.x0);
      const y = toY(Math.max(0, seg.y0 - 1));
      const nextBoundPt = nextSeg ? Math.max(seg.x1 + 6, nextSeg.x0 - 3) : pw - 12;
      const rawW = isCenteredOnPage
        ? toW(seg.x1 - seg.x0) + 0.3
        : toW(Math.min(nextBoundPt - seg.x0, Math.max(seg.x1 - seg.x0 + 12, seg.fontSizePt * 2)));
      const w = Math.max(0.28, Math.min(slideW - x - 0.04, rawW));
      const h = Math.max(0.18, toH(Math.max(seg.y1 - seg.y0 + 3, seg.fontSizePt * 1.32)));
      const fontSize = Math.max(
        6.5,
        Math.min(40, Math.round(seg.fontSizePt * fontScale * 0.94 * 10) / 10),
      );

      const segBg = seg.bgColor ? normHex6(seg.bgColor, '') : '';
      const hasStandaloneBgFill =
        Boolean(segBg && !isNearWhiteHex(segBg) && segBg !== pageBgHex) &&
        !prim.fillRects.some(
          (fr) =>
            !isNearWhiteHex(fr.color) &&
            fr.x1 - fr.x0 < pw * 0.85 &&
            (seg.x0 + seg.x1) / 2 >= fr.x0 - 2 &&
            (seg.x0 + seg.x1) / 2 <= fr.x1 + 2 &&
            (seg.y0 + seg.y1) / 2 >= fr.y0 - 2 &&
            (seg.y0 + seg.y1) / 2 <= fr.y1 + 2,
        );

      const boxOpts: PptxGenJS.TextPropsOptions = {
        x,
        y,
        w,
        h,
        fill: hasStandaloneBgFill ? { color: segBg } : undefined,
        align: isCenteredOnPage ? 'center' : isRtl ? 'right' : 'left',
        valign: 'middle',
        margin: [0, 1, 0, 1],
        rtlMode: isRtl,
      };

      if (seg.runs && seg.runs.length > 1) {
        const textItems: PptxGenJS.TextProps[] = seg.runs.map((run) => ({
          text: run.text,
          options: {
            fontFace: getWorldOfficeFontName(run.text, run.fontFamily),
            fontSize: Math.max(
              6.5,
              Math.min(44, Math.round(run.fontSizePt * fontScale * 0.96 * 10) / 10),
            ),
            bold: run.bold,
            italic: run.italic,
            underline: run.underline ? { style: 'sng' } : undefined,
            color: normHex6(run.fontColor, '000000'),
          },
        }));
        slide.addText(textItems, boxOpts);
      } else {
        slide.addText(seg.text, {
          ...boxOpts,
          fontFace: getWorldOfficeFontName(seg.text, seg.fontFamily),
          fontSize,
          bold: seg.bold,
          italic: seg.italic,
          underline: seg.underline ? { style: 'sng' } : undefined,
          color: normHex6(seg.fontColor, '000000'),
        });
      }
    }
  }

  // 7. Floating Overlay Stamps, Signatures, Logos & Table-Overlapping Images (drawn LAST so they sit ON TOP of tables!)
  if (canvas && overlayImages.length > 0) {
    for (const imgBox of overlayImages) {
      const iw = imgBox.x1 - imgBox.x0;
      const ih = imgBox.y1 - imgBox.y0;
      if (iw < 12 || ih < 10) continue;
      if (iw >= pw * 0.92 && ih >= ph * 0.92) continue;
      const pngBytes = cropCanvasBoxToPngBytes(canvas, pw, ph, imgBox, {
        transparentOverlay:
          imgBox.isOverlay ||
          imgBox.kind === 'stamp' ||
          imgBox.kind === 'signature' ||
          imgBox.kind === 'logo',
      });
      if (!pngBytes) continue;
      const x = toX(imgBox.x0);
      const y = toY(imgBox.y0);
      slide.addImage({
        data: `data:image/png;base64,${uint8ToBase64(pngBytes)}`,
        x,
        y,
        w: Math.min(slideW - x, toW(iw)),
        h: Math.min(slideH - y, toH(ih)),
        altText: imgBox.label || imgBox.kind || 'Overlay Image',
      });
    }
  }

  return { tableCount: multiColTables.length + singleBoxes.length };
}

/**
 * Full high-fidelity PDF -> PowerPoint (.pptx) conversion engine.
 * Preserves exact page aspect ratio, slide background tint, standalone colored shapes,
 * cropped logos/figures, colored bordered boxes, multi-column tables (fills, borders,
 * merges, alignment), font family, size, color, bold/italic/underline, and RTL text
 * across all Indian and World languages (both native PDFs and scanned OCR documents).
 */
export async function convertPdfBytesToStyledPptx(
  pdfBytes: Uint8Array,
  options?: {
    maxPages?: number;
    ocrLang?: OcrLanguageId;
    preferOnlineAi?: boolean;
    googleAccessToken?: string;
    title?: string;
    onProgress?: (msg: string) => void;
    skipCanvas?: boolean;
  },
): Promise<{
  pptxBytes: Uint8Array;
  pageCount: number;
  tableCount: number;
}> {
  const maxPages = options?.maxPages ?? 100;
  const ocrLang = options?.ocrLang ?? getSelectedOcrLang();
  const onProgress = options?.onProgress;

  const pdfDoc = await loadPdfJsDocument(pdfBytes);
  const count = Math.min(pdfDoc.numPages, maxPages);

  const pptx = new PptxGenJS();
  pptx.title = options?.title || '123PDFWORLD Presentation';

  let slideW = 7.5;
  let slideH = 10.0;
  let layoutDefined = false;
  let totalTables = 0;

  try {
    for (let p = 1; p <= count; p++) {
      onProgress?.(`Building PowerPoint slide ${p} of ${count} (tables, boxes, colors & fonts)...`);
      const page = await pdfDoc.getPage(p);
      let canvas: HTMLCanvasElement | undefined;

      if (!options?.skipCanvas && typeof document !== 'undefined') {
        const vp = page.getViewport({ scale: 1.5 });
        canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
        }
      }

      const prim = await extractPagePrimitives(page, p, canvas, ocrLang, {
        preferOnlineAi: options?.preferOnlineAi,
        googleAccessToken: options?.googleAccessToken,
        title: options?.title,
      });

      if (!layoutDefined) {
        const dims = computeSlideDimensions(prim.widthPt, prim.heightPt);
        slideW = dims.slideW;
        slideH = dims.slideH;
        pptx.defineLayout({ name: 'DOCFLOW_PDF', width: slideW, height: slideH });
        pptx.layout = 'DOCFLOW_PDF';
        const samplePageText = prim.texts.map((t) => t.text).join(' ');
        if (isRtlScriptText(samplePageText)) {
          pptx.rtlMode = true;
        }
        layoutDefined = true;
      }

      const slide = pptx.addSlide();
      const res = renderPageToSlide(pptx, slide, prim, slideW, slideH, canvas);
      totalTables += res.tableCount;
    }
  } finally {
    await destroyPdfProxy(pdfDoc);
  }

  onProgress?.('Packaging editable PowerPoint (.pptx) presentation...');
  const raw = await pptx.write({ outputType: 'uint8array' });
  const pptxBytes =
    raw instanceof Uint8Array
      ? raw
      : raw instanceof ArrayBuffer
        ? new Uint8Array(raw)
        : new Uint8Array(await (raw as Blob).arrayBuffer());

  return {
    pptxBytes,
    pageCount: count,
    tableCount: totalTables,
  };
}

/**
 * High-level browser download entrypoint for PDF -> PowerPoint (.pptx).
 */
export async function exportPdfBytesToStyledPptx(
  pdfBytes: Uint8Array,
  title: string,
  options?: {
    maxPages?: number;
    ocrLang?: OcrLanguageId;
    preferOnlineAi?: boolean;
    googleAccessToken?: string;
    onProgress?: (msg: string) => void;
  },
): Promise<{ pageCount: number; tableCount: number }> {
  const res = await convertPdfBytesToStyledPptx(pdfBytes, { ...options, title });
  const blob = new Blob([res.pptxBytes as BlobPart], {
    type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  });
  const safeName = title.replace(/\.pdf$/i, '') || 'DocFlow_Export';
  triggerDownload(
    blob,
    `${safeName}.pptx`,
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  );
  return {
    pageCount: res.pageCount,
    tableCount: res.tableCount,
  };
}
