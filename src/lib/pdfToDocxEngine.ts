import {
  AlignmentType,
  BorderStyle,
  Document,
  HeightRule,
  HorizontalPositionRelativeFrom,
  ImageRun,
  LineRuleType,
  Packer,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  TextWrappingType,
  UnderlineType,
  VerticalAlign,
  VerticalPositionRelativeFrom,
  WidthType,
  type ITableCellBorders,
} from 'docx';
import { destroyPdfProxy, loadPdfJsDocument, triggerDownload } from './pdfEngine';
import {
  getDocxRunFontSpec,
  getSelectedOcrLang,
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
  type FreeformSegment,
  type PdfTextAtom,
  type StandaloneRule,
  type VectorImageRect,
} from './pdfToExcelEngine';

const PT_TO_TWIPS = 20;
const PT_TO_PX = 96 / 72; // 1.3333 px per pt for ImageRun

function normHex6(hex?: string, fallback = '000000'): string {
  if (!hex) return fallback;
  const cleaned = hex.replace('#', '').trim();
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) return cleaned.toUpperCase();
  return fallback;
}

function hexLuminance(hex: string): number {
  if (!hex || hex.length !== 6) return 255;
  return (
    0.299 * parseInt(hex.slice(0, 2), 16) +
    0.587 * parseInt(hex.slice(2, 4), 16) +
    0.114 * parseInt(hex.slice(4, 6), 16)
  );
}

/**
 * Prevents dark-on-dark (e.g. black text on bogus #000000 callout fill) or white-on-white
 * unreadable combinations in Word cells, boxes, and paragraphs.
 */
function ensureReadableColors(
  bgHex: string | undefined,
  fgHex: string,
): { bgHex: string | undefined; fgHex: string } {
  const fg = normHex6(fgHex, '000000');
  const bg = bgHex ? normHex6(bgHex, '') : '';
  if (!bg || bg === 'FFFFFF') return { bgHex: undefined, fgHex: fg };
  const bgLum = hexLuminance(bg);
  const fgLum = hexLuminance(fg);
  // Bogus pitch-black/very-dark shading behind dark text -> clear the shading
  if (bgLum < 75 && fgLum < 115) {
    return { bgHex: undefined, fgHex: fg };
  }
  if (bgLum > 225 && fgLum > 225) {
    return { bgHex: bg, fgHex: '1E293B' };
  }
  return { bgHex: bg, fgHex: fg };
}

function mapDocxFont(family: 'Helvetica' | 'Times' | 'Courier', textSample: string) {
  return getDocxRunFontSpec(textSample, family);
}

function mapAlignment(align?: 'left' | 'center' | 'right') {
  if (align === 'center') return AlignmentType.CENTER;
  if (align === 'right') return AlignmentType.RIGHT;
  return AlignmentType.LEFT;
}

function borderWeightToEighths(edge?: ExcelBorderEdge): number {
  if (!edge) return 0;
  if (edge.style === 'thick') return 18; // 2.25 pt
  if (edge.style === 'medium') return 12; // 1.5 pt
  return 4; // 0.5 pt
}

function mapCellBorders(borders?: ExcelCellBorders): ITableCellBorders {
  const mk = (edge?: ExcelBorderEdge) =>
    edge
      ? {
          style: BorderStyle.SINGLE,
          size: borderWeightToEighths(edge),
          color: normHex6(edge.color, 'B8B8B8'),
        }
      : { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  return {
    top: mk(borders?.top),
    bottom: mk(borders?.bottom),
    left: mk(borders?.left),
    right: mk(borders?.right),
  };
}

const NO_BORDERS: ITableCellBorders = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

function makeTextRunsForMultiline(
  text: string,
  opts: {
    font: ReturnType<typeof getDocxRunFontSpec> | string;
    sizeHalfPt: number;
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    color: string;
    rtl?: boolean;
    bgColor?: string;
  },
): TextRun[] {
  const lines = text.split('\n');
  const runs: TextRun[] = [];
  const bg = opts.bgColor ? normHex6(opts.bgColor, '') : '';
  lines.forEach((ln, idx) => {
    runs.push(
      new TextRun({
        text: ln,
        font: opts.font,
        size: opts.sizeHalfPt,
        bold: Boolean(opts.bold),
        italics: Boolean(opts.italic),
        underline: opts.underline ? { type: UnderlineType.SINGLE } : undefined,
        color: opts.color,
        shading: bg && bg !== 'FFFFFF' ? { type: ShadingType.CLEAR, color: 'auto', fill: bg } : undefined,
        rightToLeft: opts.rtl ? true : undefined,
        break: idx > 0 ? 1 : undefined,
      }),
    );
  });
  return runs;
}

function buildStyledParagraphFromSegment(
  seg: FreeformSegment,
  align: 'left' | 'center' | 'right' = 'left',
  opts?: {
    spaceBefore?: number;
    spaceAfter?: number;
    leftIndentTwips?: number;
    bgColor?: string;
    pageBgHex?: string;
    sizeScale?: number;
  },
): Paragraph {
  const isRtl = isRtlScriptText(seg.text);
  const rawBg = opts?.bgColor ?? seg.bgColor;
  const rawFg = normHex6(seg.fontColor, '000000');
  const safePair = ensureReadableColors(rawBg, rawFg);
  const bg = safePair.bgHex || '';
  const pageBg = opts?.pageBgHex ? normHex6(opts.pageBgHex, '') : '';
  const applyShading = Boolean(bg && bg !== 'FFFFFF' && bg !== pageBg);
  const effectiveAlign = isRtl && align === 'left' ? 'right' : align;
  const sizeScale = opts?.sizeScale ?? 1.0;

  let children: TextRun[];
  if (seg.runs && seg.runs.length > 1) {
    children = [];
    for (const run of seg.runs) {
      const runIsRtl = isRtlScriptText(run.text) || isRtl;
      const runFont = mapDocxFont(run.fontFamily, run.text);
      const runHalfPt = Math.max(12, Math.min(96, Math.round(run.fontSizePt * 2 * sizeScale)));
      const runPair = ensureReadableColors(run.bgColor || bg, run.fontColor);
      const runColor = runPair.fgHex;
      const runBg = runPair.bgHex || '';
      const applyRunBg = Boolean(runBg && runBg !== 'FFFFFF' && runBg !== pageBg && runBg !== bg);
      children.push(
        ...makeTextRunsForMultiline(run.text, {
          font: runFont,
          sizeHalfPt: runHalfPt,
          bold: run.bold,
          italic: run.italic,
          underline: run.underline,
          color: runColor,
          rtl: runIsRtl,
          bgColor: applyRunBg ? runBg : undefined,
        }),
      );
    }
  } else {
    const font = mapDocxFont(seg.fontFamily, seg.text);
    const sizeHalfPt = Math.max(12, Math.min(96, Math.round(seg.fontSizePt * 2 * sizeScale)));
    const color = safePair.fgHex;
    children = makeTextRunsForMultiline(seg.text, {
      font,
      sizeHalfPt,
      bold: seg.bold,
      italic: seg.italic,
      underline: seg.underline,
      color,
      rtl: isRtl,
    });
  }

  const leftIndent = effectiveAlign === 'left' && opts?.leftIndentTwips && opts.leftIndentTwips > 120
    ? opts.leftIndentTwips
    : undefined;

  return new Paragraph({
    alignment: mapAlignment(effectiveAlign),
    bidirectional: isRtl ? true : undefined,
    indent: leftIndent ? { left: leftIndent } : undefined,
    shading: applyShading ? { type: ShadingType.CLEAR, color: 'auto', fill: bg } : undefined,
    spacing: {
      before: Math.max(0, opts?.spaceBefore ?? 0),
      after: Math.max(0, opts?.spaceAfter ?? 0),
      line: 240,
    },
    children,
  });
}

/**
 * Renders a standalone horizontal decorative rule (single or double line, e.g.
 * temple-brown header/footer borders or section dividers) at its exact Y position,
 * horizontal span, stroke color, and weight!
 */
function buildDividerRuleParagraph(
  rule: StandaloneRule,
  leftMarginPt: number,
  printableWidthPt: number,
  spaceBeforeTwips: number,
): Paragraph {
  const color = normHex6(rule.color, '64748B');
  const sizeEighths = rule.isDouble
    ? Math.max(6, Math.min(18, Math.round(rule.lineWidth * 5)))
    : Math.max(4, Math.min(24, Math.round(rule.lineWidth * 8)));

  const leftIndentPt = Math.max(0, rule.x0 - leftMarginPt);
  const rightMarginEdgePt = leftMarginPt + printableWidthPt;
  const rightIndentPt = Math.max(0, rightMarginEdgePt - rule.x1);
  const indentObj =
    leftIndentPt > 6 || rightIndentPt > 6
      ? {
          left: Math.round(leftIndentPt * PT_TO_TWIPS),
          right: Math.round(rightIndentPt * PT_TO_TWIPS),
        }
      : undefined;

  return new Paragraph({
    indent: indentObj,
    border: {
      bottom: {
        style: rule.isDouble ? BorderStyle.DOUBLE : BorderStyle.SINGLE,
        size: sizeEighths,
        color,
        space: 1,
      },
    },
    spacing: {
      before: Math.max(0, spaceBeforeTwips),
      after: 20,
      line: 40,
    },
    children: [new TextRun({ text: '', size: 2 })],
  });
}

/**
 * Renders a cropped image with exact PDF aspect ratio, proportional scaling to column width,
 * and exact horizontal placement (centered, right-aligned, or left-indented).
 */
function buildImageParagraph(
  pngBytes: Uint8Array,
  box: VectorImageRect,
  colX0: number,
  colWidthPt: number,
  maxHeightPt: number,
  spaceBeforeTwips: number,
): Paragraph {
  const rawWPx = Math.max(16, (box.x1 - box.x0) * PT_TO_PX);
  const rawHPx = Math.max(12, (box.y1 - box.y0) * PT_TO_PX);
  const maxWPx = Math.max(48, colWidthPt * PT_TO_PX);
  const maxHPx = Math.max(48, maxHeightPt * PT_TO_PX);

  let scale = 1.0;
  if (rawWPx > maxWPx) scale = Math.min(scale, maxWPx / rawWPx);
  if (rawHPx * scale > maxHPx) scale = Math.min(scale, maxHPx / rawHPx);

  const wPx = Math.max(16, Math.round(rawWPx * scale));
  const hPx = Math.max(12, Math.round(rawHPx * scale));

  const imgCenter = (box.x0 + box.x1) / 2;
  const colCenter = colX0 + colWidthPt / 2;
  const leftOffset = box.x0 - colX0;
  const rightOffset = colX0 + colWidthPt - box.x1;

  let alignment: (typeof AlignmentType)[keyof typeof AlignmentType] = AlignmentType.LEFT;
  let leftIndentTwips = 0;

  if (Math.abs(imgCenter - colCenter) <= Math.max(14, colWidthPt * 0.08)) {
    alignment = AlignmentType.CENTER;
  } else if (rightOffset <= 14 && leftOffset > rightOffset * 2.5) {
    alignment = AlignmentType.RIGHT;
  } else if (leftOffset > 8) {
    leftIndentTwips = Math.round(leftOffset * PT_TO_TWIPS);
  }

  return new Paragraph({
    alignment,
    indent: leftIndentTwips > 0 ? { left: leftIndentTwips } : undefined,
    spacing: { before: Math.max(0, spaceBeforeTwips), after: 20 },
    children: [
      new ImageRun({
        data: pngBytes,
        transformation: { width: wPx, height: hPx },
        type: 'png',
      }),
    ],
  });
}

const PT_TO_EMU = 12700;

function isWordFloatingOverlayImage(
  img: VectorImageRect,
  tables: DetectedVectorTable[],
): boolean {
  if (
    img.isOverlay ||
    img.kind === 'stamp' ||
    img.kind === 'signature' ||
    img.kind === 'logo'
  ) {
    return true;
  }
  // Any image overlapping a table or bordered box should float ON TOP of it rather than breaking cells!
  return tables.some((t) => {
    const ox = Math.max(0, Math.min(img.x1, t.x1) - Math.max(img.x0, t.x0));
    const oy = Math.max(0, Math.min(img.y1, t.y1) - Math.max(img.y0, t.y0));
    return ox > 4 && oy > 4;
  });
}

function buildFloatingOverlayImageRun(
  pngBytes: Uint8Array,
  box: VectorImageRect,
  pageWidthPt: number,
  pageHeightPt: number,
  zOrderIdx: number,
): ImageRun {
  const clampedX0 = Math.max(0, Math.min(pageWidthPt - 12, box.x0));
  const clampedY0 = Math.max(0, Math.min(pageHeightPt - 12, box.y0));
  const wPt = Math.max(12, Math.min(pageWidthPt - clampedX0, box.x1 - box.x0));
  const hPt = Math.max(10, Math.min(pageHeightPt - clampedY0, box.y1 - box.y0));
  const wPx = Math.max(16, Math.round(wPt * PT_TO_PX));
  const hPx = Math.max(12, Math.round(hPt * PT_TO_PX));
  const label =
    box.label ||
    (box.kind === 'stamp'
      ? 'Stamp / Seal'
      : box.kind === 'signature'
        ? 'Signature'
        : box.kind === 'logo'
          ? 'Logo'
          : `Overlay Image ${zOrderIdx + 1}`);

  return new ImageRun({
    data: pngBytes,
    type: 'png',
    transformation: { width: wPx, height: hPx },
    altText: {
      name: label,
      title: label,
      description: `${label} — floating overlay positioned on top of document content (click to move, resize, or delete)`,
    },
    floating: {
      horizontalPosition: {
        relative: HorizontalPositionRelativeFrom.PAGE,
        offset: Math.round(clampedX0 * PT_TO_EMU),
      },
      verticalPosition: {
        relative: VerticalPositionRelativeFrom.PAGE,
        offset: Math.round(clampedY0 * PT_TO_EMU),
      },
      wrap: {
        type: TextWrappingType.NONE,
      },
      behindDocument: false,
      allowOverlap: true,
      zIndex: 251658240 + zOrderIdx,
    },
  });
}

function detectSegmentAlignment(
  seg: FreeformSegment,
  regionX0: number,
  regionWidthPt: number,
  pageWidthPt: number,
): { align: 'left' | 'center' | 'right'; leftIndentTwips: number } {
  const segW = seg.x1 - seg.x0;
  const segCenter = (seg.x0 + seg.x1) / 2;
  const regionCenter = regionX0 + regionWidthPt / 2;
  const leftGap = seg.x0 - regionX0;
  const rightGap = regionX0 + regionWidthPt - seg.x1;

  // Center-aligned on full page or wide region (when clearly offset from left margin)
  if (
    regionWidthPt > pageWidthPt * 0.6 &&
    segW < regionWidthPt * 0.9 &&
    leftGap > 12 &&
    rightGap > 12 &&
    (Math.abs(segCenter - pageWidthPt / 2) < pageWidthPt * 0.065 ||
      Math.abs(segCenter - regionCenter) < regionWidthPt * 0.065)
  ) {
    return { align: 'center', leftIndentTwips: 0 };
  }

  // Right-aligned (flush to right margin with significant space on left)
  if (segW < regionWidthPt * 0.65 && rightGap <= 12 && leftGap > Math.max(48, regionWidthPt * 0.25)) {
    return { align: 'right', leftIndentTwips: 0 };
  }

  // Left-aligned with exact horizontal indentation if offset from region left edge
  const indentTwips = leftGap > 8 ? Math.round(leftGap * PT_TO_TWIPS) : 0;
  return { align: 'left', leftIndentTwips: indentTwips };
}

/**
 * Renders a group of freeform visual rows inside a horizontal region [regionX0..regionX1].
 * Preserves exact vertical spacing between lines/paragraphs, exact horizontal indents,
 * exact centered/right alignment, and detects aligned key-value pairs / borderless multi-column rows.
 */
function buildFreeformFlowChildren(
  rows: Array<{ y0: number; y1: number; segments: FreeformSegment[] }>,
  regionX0: number,
  regionWidthPt: number,
  pageWidthPt: number,
  opts?: {
    prevBottomY?: number;
    gapScale?: number;
    pageBgHex?: string;
    inCompactBox?: boolean;
  },
): { nodes: Array<Paragraph | Table>; lastBottomY: number } {
  const out: Array<Paragraph | Table> = [];
  if (rows.length === 0) {
    return { nodes: out, lastBottomY: opts?.prevBottomY ?? 0 };
  }

  const gapScale = opts?.gapScale ?? 0.78;
  const regionWidthTwips = Math.max(1200, Math.round(regionWidthPt * PT_TO_TWIPS));
  let cursorBottomY = opts?.prevBottomY;

  const computeBeforeTwips = (rowY0: number, isFirstInBlock: boolean): number => {
    if (cursorBottomY === undefined) {
      return isFirstInBlock ? 0 : 20;
    }
    const rawGapPt = Math.max(0, rowY0 - cursorBottomY);
    if (opts?.inCompactBox) {
      return Math.min(180, Math.round(rawGapPt * PT_TO_TWIPS * 0.55));
    }
    return Math.min(2800, Math.round(rawGapPt * PT_TO_TWIPS * gapScale));
  };

  let pendingMulti: Array<{ y0: number; y1: number; segments: FreeformSegment[] }> = [];

  const flushMulti = () => {
    if (pendingMulti.length === 0) return;

    const maxSegs = Math.min(8, Math.max(...pendingMulti.map((r) => r.segments.length)));

    if (maxSegs <= 1) {
      for (let idx = 0; idx < pendingMulti.length; idx++) {
        const r = pendingMulti[idx];
        const seg = r.segments[0];
        if (!seg) continue;
        const { align, leftIndentTwips } = detectSegmentAlignment(
          seg,
          regionX0,
          regionWidthPt,
          pageWidthPt,
        );
        const spaceBefore = computeBeforeTwips(r.y0, out.length === 0 && idx === 0);
        out.push(
          buildStyledParagraphFromSegment(seg, align, {
            spaceBefore,
            spaceAfter: 0,
            leftIndentTwips,
            pageBgHex: opts?.pageBgHex,
            sizeScale: opts?.inCompactBox ? 0.94 : 1.0,
          }),
        );
        cursorBottomY = r.y1;
      }
      pendingMulti = [];
      return;
    }

    // Add vertical gap before multi-column borderless table if needed
    const tableSpaceBefore = computeBeforeTwips(pendingMulti[0].y0, out.length === 0);
    if (tableSpaceBefore >= 80 && out.length > 0) {
      out.push(
        new Paragraph({
          spacing: { before: Math.max(0, tableSpaceBefore - 40), after: 0, line: 40 },
          children: [new TextRun({ text: '', size: 2 })],
        }),
      );
    }

    // Compute exact column start X anchors across the pending block
    const colStartXs: number[] = [];
    const allSegs = pendingMulti.flatMap((r) => r.segments).sort((a, b) => a.x0 - b.x0);
    for (const s of allSegs) {
      const hit = colStartXs.find((ax) => Math.abs(ax - s.x0) <= Math.max(18, regionWidthPt * 0.065));
      if (hit === undefined) colStartXs.push(s.x0);
    }
    colStartXs.sort((a, b) => a - b);

    const colXs: number[] = [regionX0];
    for (let i = 1; i < colStartXs.length; i++) {
      const boundary = Math.max(colXs[colXs.length - 1] + 24, colStartXs[i] - 4);
      if (boundary < regionX0 + regionWidthPt - 20) {
        colXs.push(boundary);
      }
    }
    colXs.push(regionX0 + regionWidthPt);
    const numCols = colXs.length - 1;
    const colWidthsTwips = Array.from({ length: numCols }, (_, c) =>
      Math.max(360, Math.round((colXs[c + 1] - colXs[c]) * PT_TO_TWIPS)),
    );
    const sumW = colWidthsTwips.reduce((a, b) => a + b, 0);
    if (sumW > 0) {
      const scale = regionWidthTwips / sumW;
      for (let i = 0; i < colWidthsTwips.length; i++) {
        colWidthsTwips[i] = Math.max(320, Math.round(colWidthsTwips[i] * scale));
      }
    }

    const tableRows = pendingMulti.map((row) => {
      const bucket: FreeformSegment[][] = Array.from({ length: numCols }, () => []);
      for (const seg of row.segments) {
        let bestCol = 0;
        let bestDist = Infinity;
        for (let c = 0; c < numCols; c++) {
          const d = Math.abs(colXs[c] - seg.x0);
          if (d < bestDist) {
            bestDist = d;
            bestCol = c;
          }
        }
        bucket[bestCol].push(seg);
      }

      return new TableRow({
        cantSplit: true,
        children: bucket.map((segs, cIdx) => {
          const paras =
            segs.length > 0
              ? segs.map((s) =>
                  buildStyledParagraphFromSegment(s, 'left', {
                    spaceBefore: 10,
                    spaceAfter: 12,
                    pageBgHex: opts?.pageBgHex,
                    sizeScale: 0.96,
                  }),
                )
              : [new Paragraph({ spacing: { before: 0, after: 0 }, children: [] })];

          return new TableCell({
            width: { size: colWidthsTwips[cIdx], type: WidthType.DXA },
            borders: NO_BORDERS,
            margins: { top: 8, bottom: 8, left: 18, right: 18 },
            verticalAlign: VerticalAlign.CENTER,
            children: paras,
          });
        }),
      });
    });

    out.push(
      new Table({
        width: { size: regionWidthTwips, type: WidthType.DXA },
        layout: TableLayoutType.FIXED,
        columnWidths: colWidthsTwips,
        rows: tableRows,
      }),
    );

    cursorBottomY = pendingMulti[pendingMulti.length - 1].y1;
    pendingMulti = [];
  };

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const prev = pendingMulti[pendingMulti.length - 1];
    const hasLargeGap = prev && r.y0 - prev.y1 > 18;

    if (r.segments.length >= 2) {
      if (hasLargeGap) flushMulti();
      pendingMulti.push(r);
    } else {
      if (
        pendingMulti.length > 0 &&
        !hasLargeGap &&
        r.segments.length === 1 &&
        r.segments[0].text.includes(':') &&
        pendingMulti[0].segments.length === 2
      ) {
        pendingMulti.push(r);
      } else {
        flushMulti();
        const seg = r.segments[0];
        if (seg) {
          // Merge consecutive wrapped body-text lines within the same column & style into a real
          // flowing Word paragraph so 2-column magazine articles wrap naturally instead of
          // exploding 1 PDF page across 2-3 Word pages!
          let mergedText = seg.text;
          let mergedY1 = r.y1;
          const baseAlign = detectSegmentAlignment(seg, regionX0, regionWidthPt, pageWidthPt);
          const isMergeableBody =
            baseAlign.align === 'left' &&
            seg.fontSizePt <= 14.5 &&
            (!seg.runs || seg.runs.length <= 1) &&
            seg.x1 - seg.x0 >= regionWidthPt * 0.56 &&
            !/^(\d{1,3}[.)]|[•●▪▪\-*])\s/.test(seg.text.trim());

          if (isMergeableBody) {
            let prevLineY1 = r.y1;
            let prevLineW = seg.x1 - seg.x0;
            while (i + 1 < rows.length) {
              const nextR = rows[i + 1];
              if (nextR.segments.length !== 1) break;
              const nextSeg = nextR.segments[0];
              if (nextSeg.runs && nextSeg.runs.length > 1) break;
              const gapY = nextR.y0 - prevLineY1;
              const sameStyle =
                Math.abs(nextSeg.fontSizePt - seg.fontSizePt) <= 1.6 &&
                nextSeg.bold === seg.bold &&
                nextSeg.italic === seg.italic &&
                normHex6(nextSeg.fontColor, '000000') === normHex6(seg.fontColor, '000000') &&
                normHex6(nextSeg.bgColor, '') === normHex6(seg.bgColor, '');
              const alignedLeft = Math.abs(nextSeg.x0 - seg.x0) <= 16;
              const startsNewListOrIndent =
                /^(\d{1,3}[.)]|[•●▪\-*])\s/.test(nextSeg.text.trim()) ||
                nextSeg.x0 - seg.x0 > 14;
              const prevEndedShort = prevLineW < regionWidthPt * 0.54;
              if (
                !sameStyle ||
                !alignedLeft ||
                startsNewListOrIndent ||
                prevEndedShort ||
                gapY < -2 ||
                gapY > Math.max(8, seg.fontSizePt * 0.72)
              ) {
                break;
              }
              mergedText = `${mergedText.replace(/\s+$/, '')} ${nextSeg.text.replace(/^\s+/, '')}`;
              mergedY1 = nextR.y1;
              prevLineY1 = nextR.y1;
              prevLineW = nextSeg.x1 - nextSeg.x0;
              i++;
            }
          }

          const mergedSeg: FreeformSegment =
            mergedText === seg.text ? seg : { ...seg, text: mergedText, y1: mergedY1 };
          const spaceBefore = computeBeforeTwips(r.y0, out.length === 0 && i === 0);
          out.push(
            buildStyledParagraphFromSegment(mergedSeg, baseAlign.align, {
              spaceBefore,
              spaceAfter: 0,
              leftIndentTwips: baseAlign.leftIndentTwips,
              pageBgHex: opts?.pageBgHex,
              sizeScale: opts?.inCompactBox ? 0.94 : 1.0,
            }),
          );
          cursorBottomY = mergedY1;
        }
      }
    }
  }
  flushMulti();

  return { nodes: out, lastBottomY: cursorBottomY ?? (opts?.prevBottomY ?? 0) };
}

/**
 * Converts a vector-bordered single box (like SBI's cyan #05A8FF Account Info box,
 * black #000000 Statement From box, or light-blue #BFE1FF shaded banner) into a crisp
 * 1x1 bordered & shaded Word Table preserving exact border color, thickness, background fill,
 * and aligned inner key-value pairs!
 */
function buildSingleBoxTable(
  box: DetectedVectorTable,
  innerAtoms: PdfTextAtom[],
  targetWidthTwips: number,
  pageWidthPt: number,
  pageBgHex?: string,
): Table {
  const boxCell = box.cells[0];
  const borders = mapCellBorders(boxCell?.borders);
  const rawBoxBg = boxCell?.bgColor ? normHex6(boxCell.bgColor, '') : '';
  const sampleInnerFg =
    innerAtoms[0]?.colorHex || boxCell?.fontColor || '000000';
  const safeBoxColors = ensureReadableColors(rawBoxBg, sampleInnerFg);
  const bgColor = safeBoxColors.bgHex || '';
  const boxWidthPt = Math.max(60, box.x1 - box.x0);
  const innerWidthTwips = Math.max(800, targetWidthTwips - 180);

  const innerRows = groupFreeformVisualRows(innerAtoms);
  const innerBuilt =
    innerRows.length > 0
      ? buildFreeformFlowChildren(innerRows, box.x0 + 4, boxWidthPt - 8, pageWidthPt, {
          inCompactBox: true,
          pageBgHex: bgColor || pageBgHex,
        }).nodes
      : [
          new Paragraph({
            alignment: boxCell?.text && isRtlScriptText(boxCell.text) ? AlignmentType.RIGHT : AlignmentType.LEFT,
            bidirectional: boxCell?.text && isRtlScriptText(boxCell.text) ? true : undefined,
            spacing: { before: 12, after: 12 },
            children: boxCell?.text
              ? makeTextRunsForMultiline(boxCell.text, {
                  font: mapDocxFont(boxCell.fontFamily, boxCell.text),
                  sizeHalfPt: Math.max(14, Math.round((boxCell.fontSizePt || 10) * 1.92)),
                  bold: boxCell.bold,
                  italic: boxCell.italic,
                  underline: boxCell.underline,
                  color: safeBoxColors.fgHex,
                  rtl: isRtlScriptText(boxCell.text),
                })
              : [],
          }),
        ];

  return new Table({
    width: { size: targetWidthTwips, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    columnWidths: [targetWidthTwips],
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: targetWidthTwips, type: WidthType.DXA },
            borders,
            shading:
              bgColor && bgColor !== 'FFFFFF'
                ? { type: ShadingType.CLEAR, color: 'auto', fill: bgColor }
                : undefined,
            margins: { top: 45, bottom: 45, left: 90, right: 90 },
            verticalAlign: VerticalAlign.CENTER,
            children:
              innerBuilt.length > 0
                ? innerBuilt
                : [
                    new Paragraph({
                      spacing: { before: 0, after: 0 },
                      children: [new TextRun({ text: '', size: innerWidthTwips > 0 ? 16 : 16 })],
                    }),
                  ],
          }),
        ],
      }),
    ],
  });
}

/**
 * Converts a multi-column vector table (e.g. SBI's 7-column bordered statement table)
 * into a fixed-width Word Table with exact column proportions, cell fills (#BFE1FF),
 * border colors (#B8B8B8), border weights, merged cells, multi-line text, and font styles.
 */
function buildVectorWordTable(
  tbl: DetectedVectorTable,
  printableWidthTwips: number,
  tableFitScale = 1.0,
): Table {
  const numCols = Math.max(1, tbl.colXs.length - 1);
  const numRows = Math.max(1, tbl.rowYs.length - 1);
  const totalPt = Math.max(100, tbl.x1 - tbl.x0);
  const tableWidthTwips = Math.min(printableWidthTwips, Math.round(totalPt * PT_TO_TWIPS));
  const isDenseFinancial = numRows >= 7 && numCols >= 4;
  const fit = Math.max(0.76, Math.min(1.0, tableFitScale));

  const colWidthsTwips = Array.from({ length: numCols }, (_, c) => {
    const ptW = Math.max(18, tbl.colXs[c + 1] - tbl.colXs[c]);
    return Math.max(360, Math.round((ptW / totalPt) * tableWidthTwips));
  });
  const sumW = colWidthsTwips.reduce((a, b) => a + b, 0);
  if (sumW !== tableWidthTwips && colWidthsTwips.length > 0) {
    colWidthsTwips[colWidthsTwips.length - 1] = Math.max(
      360,
      colWidthsTwips[colWidthsTwips.length - 1] + (tableWidthTwips - sumW),
    );
  }

  const cellAt = new Map<string, (typeof tbl.cells)[number]>();
  const covered = new Set<string>();
  for (const gc of tbl.cells) {
    cellAt.set(`${gc.r0}:${gc.c0}`, gc);
    for (let r = gc.r0; r <= gc.r1; r++) {
      for (let c = gc.c0; c <= gc.c1; c++) {
        if (r !== gc.r0 || c !== gc.c0) {
          covered.add(`${r}:${c}`);
        }
      }
    }
  }

  const cellPadV = isDenseFinancial ? Math.round(18 * fit) : Math.round(28 * fit);
  const cellPadH = isDenseFinancial ? 42 : 52;
  const paraLineTwips = isDenseFinancial ? Math.round(192 * fit + 10) : 212;
  const paraSpaceV = isDenseFinancial ? 4 : 10;

  const wordRows: TableRow[] = [];
  for (let r = 0; r < numRows; r++) {
    const rowCells: TableCell[] = [];
    const rowHeightPt = Math.max(11, tbl.rowYs[r + 1] - tbl.rowYs[r]);
    const isEmptyBar = tbl.cells
      .filter((c) => c.r0 === r)
      .every((c) => c.text.trim().length === 0);

    for (let c = 0; c < numCols; c++) {
      const key = `${r}:${c}`;
      if (covered.has(key)) continue;
      const gc = cellAt.get(key);
      if (!gc) {
        rowCells.push(
          new TableCell({
            width: { size: colWidthsTwips[c], type: WidthType.DXA },
            borders: mapCellBorders({
              top: { style: 'thin', color: 'B8B8B8' },
              bottom: { style: 'thin', color: 'B8B8B8' },
              left: { style: 'thin', color: 'B8B8B8' },
              right: { style: 'thin', color: 'B8B8B8' },
            }),
            children: [new Paragraph({ spacing: { before: 0, after: 0 }, children: [] })],
          }),
        );
        continue;
      }

      const colSpan = Math.max(1, gc.c1 - gc.c0 + 1);
      let spanWidth = 0;
      for (let cc = gc.c0; cc <= gc.c1 && cc < colWidthsTwips.length; cc++) {
        spanWidth += colWidthsTwips[cc];
      }

      const safeCellColors = ensureReadableColors(gc.bgColor, gc.fontColor);
      const bgColor = safeCellColors.bgHex || '';
      const isRtl = isRtlScriptText(gc.text);
      const font = mapDocxFont(gc.fontFamily, gc.text);
      const basePt = gc.fontSizePt || (isDenseFinancial ? 8.0 : 8.5);
      const sizeHalfPt = Math.max(
        12,
        Math.min(34, Math.round(basePt * (isDenseFinancial ? 1.82 : 1.88) * fit)),
      );

      const para = new Paragraph({
        alignment: mapAlignment(isRtl && gc.hAlign === 'left' ? 'right' : gc.hAlign),
        bidirectional: isRtl ? true : undefined,
        spacing: { before: paraSpaceV, after: paraSpaceV, line: paraLineTwips },
        children: gc.text
          ? makeTextRunsForMultiline(gc.text, {
              font,
              sizeHalfPt,
              bold: gc.bold || (r === 0 && Boolean(bgColor)),
              italic: gc.italic,
              underline: gc.underline,
              color: safeCellColors.fgHex,
              rtl: isRtl,
            })
          : [],
      });

      rowCells.push(
        new TableCell({
          columnSpan: colSpan > 1 ? colSpan : undefined,
          width: { size: Math.max(360, spanWidth), type: WidthType.DXA },
          borders: mapCellBorders(gc.borders),
          shading:
            bgColor && bgColor !== 'FFFFFF'
              ? { type: ShadingType.CLEAR, color: 'auto', fill: bgColor }
              : undefined,
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: cellPadV, bottom: cellPadV, left: cellPadH, right: cellPadH },
          children: [para],
        }),
      );
    }

    wordRows.push(
      new TableRow({
        tableHeader: r === 0,
        cantSplit: true,
        height: isEmptyBar
          ? { value: Math.max(180, Math.round(rowHeightPt * 12 * fit)), rule: HeightRule.EXACT }
          : {
              value: Math.max(
                isDenseFinancial ? 160 : 200,
                Math.round(rowHeightPt * (isDenseFinancial ? 13.5 : 15.0) * fit),
              ),
              rule: HeightRule.ATLEAST,
            },
        children: rowCells,
      }),
    );
  }

  return new Table({
    width: { size: tableWidthTwips, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    columnWidths: colWidthsTwips,
    rows: wordRows,
  });
}

/**
 * Estimates a safe vertical gap scale factor [0.22..0.85] for a single page so that
 * proportional paragraph/pair/heading/footer vertical spacing matches the original PDF
 * WITHOUT accidentally overflowing a 1-page PDF onto 2 pages in Word!
 */
function computePageGapScale(
  prim: ExtractedPagePrimitives,
  freeRows: Array<{ y0: number; y1: number; segments: FreeformSegment[] }>,
  tables: DetectedVectorTable[],
  images: VectorImageRect[],
  rules: StandaloneRule[],
  topMarginPt: number,
  bottomMarginPt: number,
): number {
  const usableH = Math.max(200, prim.heightPt - topMarginPt - bottomMarginPt);
  const bands: Array<{ y0: number; y1: number; renderedH: number }> = [];

  for (const r of freeRows) {
    const maxFont = Math.max(...r.segments.map((s) => s.fontSizePt), 10);
    // Word Indic/Unicode line height is slightly taller (~1.34x) than PDF tight metrics
    bands.push({ y0: r.y0, y1: r.y1, renderedH: Math.max(r.y1 - r.y0, maxFont * 1.34) });
  }
  for (const t of tables) {
    bands.push({ y0: t.y0, y1: t.y1, renderedH: Math.max(16, (t.y1 - t.y0) * 1.06) });
  }
  for (const im of images) {
    bands.push({ y0: im.y0, y1: im.y1, renderedH: Math.max(16, im.y1 - im.y0) });
  }
  for (const rl of rules) {
    bands.push({ y0: rl.y0, y1: rl.y1, renderedH: Math.max(6, rl.y1 - rl.y0 + 4) });
  }

  if (bands.length <= 1) return 0.82;
  bands.sort((a, b) => a.y0 - b.y0);

  let contentH = 0;
  let totalGapPt = 0;
  let prevY1 = bands[0].y0;

  for (const b of bands) {
    if (b.y0 >= prevY1) {
      totalGapPt += b.y0 - prevY1;
      contentH += b.renderedH;
      prevY1 = b.y1;
    } else if (b.y1 > prevY1) {
      contentH += b.y1 - prevY1;
      prevY1 = b.y1;
    }
  }

  if (totalGapPt <= 10) return 0.78;
  const availableForGaps = Math.max(0, usableH * 0.94 - contentH);
  const ratio = availableForGaps / totalGapPt;
  return Math.max(0.22, Math.min(0.84, ratio));
}

/**
 * Builds the exact top-to-bottom Word document children for a single PDF page,
 * preserving exact margins, standalone single/double horizontal rules, full-width images
 * at exact aspect ratios, true side-by-side two-column zones (with zero false splits),
 * colored bordered boxes, multi-column tables, inline multi-run styles, and exact
 * vertical line/paragraph/footer placement across all Indian & World languages.
 */
function buildWordPageChildren(
  prim: ExtractedPagePrimitives,
  canvas?: HTMLCanvasElement,
): {
  children: Array<Paragraph | Table>;
  marginPt: { left: number; right: number; top: number; bottom: number };
} {
  // Full-bleed magazine covers & colorful graphic posters: embed the crisp full-page artwork
  // cleanly fitted inside page margins instead of shredding it into wireframe tables!
  if (prim.isFullPageGraphic && canvas) {
    const padPt = 14;
    const usableW = Math.max(200, prim.widthPt - padPt * 2);
    const usableH = Math.max(200, prim.heightPt - padPt * 2);
    const fullBox: VectorImageRect = { x0: 0, y0: 0, x1: prim.widthPt, y1: prim.heightPt };
    const png = cropCanvasBoxToPngBytes(canvas, prim.widthPt, prim.heightPt, fullBox);
    if (png) {
      return {
        children: [buildImageParagraph(png, fullBox, padPt, usableW, usableH, 0)],
        marginPt: { left: padPt, right: padPt, top: padPt, bottom: padPt },
      };
    }
  }

  const { tables: rawTables, consumedAtomSet } = detectVectorTablesOnPage(prim);
  // Drop empty wireframe skeleton tables (0 text across all cells and no colored fills —
  // e.g., decorative page borders or poster frames).
  const tables = rawTables.filter((t) => {
    const hasText = t.cells.some((c) => c.text.trim().length > 0);
    if (hasText) return true;
    const hasNonWhiteFill = t.cells.some((c) => c.bgColor && c.bgColor !== 'FFFFFF');
    return !t.isSingleBox && hasNonWhiteFill;
  });
  const multiColTables = tables.filter((t) => !t.isSingleBox);
  const singleBoxes = tables.filter((t) => t.isSingleBox);
  const standaloneRules = extractStandaloneDividerLines(prim, tables);

  // Determine exact page margins from actual content bounding box (supporting up to 60pt margins)
  const allX0s: number[] = [
    ...prim.texts.map((t) => t.x0),
    ...tables.map((t) => t.x0),
    ...prim.images.map((im) => im.x0),
    ...standaloneRules.map((r) => r.x0),
  ];
  const allX1s: number[] = [
    ...prim.texts.map((t) => t.x1),
    ...tables.map((t) => t.x1),
    ...prim.images.map((im) => im.x1),
    ...standaloneRules.map((r) => r.x1),
  ];
  const allY0s: number[] = [
    ...prim.texts.map((t) => t.y0),
    ...tables.map((t) => t.y0),
    ...prim.images.map((im) => im.y0),
    ...standaloneRules.map((r) => r.y0),
  ];

  const leftMarginPt =
    allX0s.length > 0 ? Math.max(14, Math.min(60, Math.floor(Math.min(...allX0s) - 2))) : 28;
  const rightMarginPt =
    allX1s.length > 0
      ? Math.max(14, Math.min(60, Math.floor(prim.widthPt - Math.max(...allX1s) - 2)))
      : 28;
  const topMarginPt =
    allY0s.length > 0 ? Math.max(14, Math.min(42, Math.floor(Math.min(...allY0s) - 4))) : 20;
  const bottomMarginPt = 16;

  const printableWidthPt = Math.max(200, prim.widthPt - leftMarginPt - rightMarginPt);
  const printableWidthTwips = Math.round(printableWidthPt * PT_TO_TWIPS);

  // Assign free atoms inside singleBoxes to their respective box so they aren't rendered twice
  const boxInnerAtoms = new Map<DetectedVectorTable, PdfTextAtom[]>();
  const boxClaimedAtoms = new Set<PdfTextAtom>();
  for (const box of singleBoxes) {
    const inside = prim.texts.filter((t) => {
      if (consumedAtomSet.has(t) || boxClaimedAtoms.has(t)) return false;
      const cx = (t.x0 + t.x1) / 2;
      const cy = (t.y0 + t.y1) / 2;
      return cx >= box.x0 - 3 && cx <= box.x1 + 3 && cy >= box.y0 - 3 && cy <= box.y1 + 3;
    });
    inside.forEach((a) => boxClaimedAtoms.add(a));
    boxInnerAtoms.set(box, inside);
  }

  // Classify full-width horizontal band dividers:
  // multi-column tables, wide single boxes (>= 65%), wide images (>= 48%), and wide divider rules (>= 45%)!
  type FullWidthItem =
    | { kind: 'multiTable'; y0: number; y1: number; table: DetectedVectorTable }
    | { kind: 'fullBox'; y0: number; y1: number; box: DetectedVectorTable }
    | { kind: 'wideImg'; y0: number; y1: number; img: VectorImageRect }
    | { kind: 'wideRule'; y0: number; y1: number; rule: StandaloneRule };

  const wideBoxes = singleBoxes.filter((b) => b.x1 - b.x0 >= printableWidthPt * 0.65);
  const narrowBoxes = singleBoxes.filter((b) => b.x1 - b.x0 < printableWidthPt * 0.65);

  // Separate stamps, signatures, logos & table-overlapping images into floating overlays
  // so they sit ON TOP of tables/boxes at exact page coordinates (never inside separate table cells!)
  const floatingOverlayImages = prim.images.filter((im) =>
    isWordFloatingOverlayImage(im, tables),
  );
  const flowImages = prim.images.filter((im) => !floatingOverlayImages.includes(im));

  const wideImages = flowImages.filter((im) => im.x1 - im.x0 >= printableWidthPt * 0.48);
  const narrowImages = flowImages.filter((im) => im.x1 - im.x0 < printableWidthPt * 0.48);
  const wideRules = standaloneRules.filter((r) => r.x1 - r.x0 >= printableWidthPt * 0.45);
  const narrowRules = standaloneRules.filter((r) => r.x1 - r.x0 < printableWidthPt * 0.45);

  const fullWidthItems: FullWidthItem[] = [
    ...multiColTables.map((t) => ({ kind: 'multiTable' as const, y0: t.y0, y1: t.y1, table: t })),
    ...wideBoxes.map((b) => ({ kind: 'fullBox' as const, y0: b.y0, y1: b.y1, box: b })),
    ...wideImages.map((im) => ({ kind: 'wideImg' as const, y0: im.y0, y1: im.y1, img: im })),
    ...wideRules.map((r) => ({ kind: 'wideRule' as const, y0: r.y0, y1: r.y1, rule: r })),
  ].sort((a, b) => a.y0 - b.y0);

  const freeAtoms = prim.texts.filter((t) => !consumedAtomSet.has(t) && !boxClaimedAtoms.has(t));
  const allFreeRowsForEstimate = groupFreeformVisualRows(freeAtoms);
  const pageGapScale = computePageGapScale(
    prim,
    allFreeRowsForEstimate,
    tables,
    flowImages,
    standaloneRules,
    topMarginPt,
    bottomMarginPt,
  );

  // Estimate per-page table fit scale so dense 12-20 row financial tables stay 1:1 on ONE Word page
  const usablePageHeightPt = Math.max(240, prim.heightPt - topMarginPt - bottomMarginPt);
  const estTotalTableRows = multiColTables.reduce(
    (sum, t) => sum + Math.max(0, t.rowYs.length - 1),
    0,
  );
  const estMultiTablePt = multiColTables.reduce((sum, t) => sum + Math.max(24, t.y1 - t.y0), 0);
  const estFreeNonTablePt = Math.max(
    0,
    Math.min(usablePageHeightPt * 0.6, allFreeRowsForEstimate.length * 10.5),
  );
  const estTotalDemandPt = estMultiTablePt * 1.12 + estFreeNonTablePt;
  const tableFitScale =
    estTotalTableRows >= 14
      ? Math.max(0.78, Math.min(0.92, (usablePageHeightPt * 0.92) / Math.max(1, estTotalDemandPt)))
      : estTotalDemandPt > usablePageHeightPt * 0.9
        ? Math.max(0.8, Math.min(0.96, (usablePageHeightPt * 0.9) / estTotalDemandPt))
        : 1.0;

  // Helper to render a vertical zone [zoneY0..zoneY1] (free atoms, narrow boxes, narrow images, narrow rules)
  const renderZone = (
    zoneY0: number,
    zoneY1: number,
    initialPrevBottomY?: number,
  ): { nodes: Array<Paragraph | Table>; lastBottomY: number } => {
    const zAtoms = freeAtoms.filter((t) => {
      const cy = (t.y0 + t.y1) / 2;
      return cy >= zoneY0 && cy < zoneY1;
    });
    const zBoxes = narrowBoxes
      .filter((b) => {
        const cy = (b.y0 + b.y1) / 2;
        return cy >= zoneY0 && cy < zoneY1;
      })
      .sort((a, b) => a.y0 - b.y0);
    const zImages = narrowImages.filter((im) => {
      const cy = (im.y0 + im.y1) / 2;
      return cy >= zoneY0 && cy < zoneY1;
    });
    const zRules = narrowRules.filter((r) => {
      const cy = (r.y0 + r.y1) / 2;
      return cy >= zoneY0 && cy < zoneY1;
    });

    if (zAtoms.length === 0 && zBoxes.length === 0 && zImages.length === 0 && zRules.length === 0) {
      return { nodes: [], lastBottomY: initialPrevBottomY ?? zoneY0 };
    }

    const buildColumnContent = (
      colAtoms: PdfTextAtom[],
      colBoxes: DetectedVectorTable[],
      colImages: VectorImageRect[],
      colRules: StandaloneRule[],
      colX0: number,
      colWidthPt: number,
      startPrevBottomY?: number,
    ): { nodes: Array<Paragraph | Table>; lastBottomY: number } => {
      const colWidthTwips = Math.max(1200, Math.round(colWidthPt * PT_TO_TWIPS));
      type ColEl =
        | { kind: 'img'; y0: number; y1: number; box: VectorImageRect }
        | { kind: 'box'; y0: number; y1: number; box: DetectedVectorTable }
        | { kind: 'rule'; y0: number; y1: number; rule: StandaloneRule }
        | {
            kind: 'rows';
            y0: number;
            y1: number;
            rows: Array<{ y0: number; y1: number; segments: FreeformSegment[] }>;
          };

      const colRows = groupFreeformVisualRows(colAtoms);
      const dividers = [
        ...colImages.map((im) => ({ kind: 'img' as const, y0: im.y0, y1: im.y1, im })),
        ...colBoxes.map((b) => ({ kind: 'box' as const, y0: b.y0, y1: b.y1, b })),
        ...colRules.map((r) => ({ kind: 'rule' as const, y0: r.y0, y1: r.y1, r })),
      ].sort((a, b) => a.y0 - b.y0);

      const els: ColEl[] = [];
      let cursorY = -Infinity;
      for (const div of dividers) {
        const beforeRows = colRows.filter((r) => r.y0 >= cursorY && r.y0 < div.y0);
        if (beforeRows.length > 0) {
          els.push({
            kind: 'rows',
            y0: beforeRows[0].y0,
            y1: beforeRows[beforeRows.length - 1].y1,
            rows: beforeRows,
          });
        }
        if (div.kind === 'img') {
          els.push({ kind: 'img', y0: div.y0, y1: div.y1, box: div.im });
        } else if (div.kind === 'box') {
          els.push({ kind: 'box', y0: div.y0, y1: div.y1, box: div.b });
        } else {
          els.push({ kind: 'rule', y0: div.y0, y1: div.y1, rule: div.r });
        }
        cursorY = div.y1;
      }
      const tailRows = colRows.filter((r) => r.y0 >= cursorY);
      if (tailRows.length > 0) {
        els.push({
          kind: 'rows',
          y0: tailRows[0].y0,
          y1: tailRows[tailRows.length - 1].y1,
          rows: tailRows,
        });
      }

      const nodes: Array<Paragraph | Table> = [];
      let prevBottomY = startPrevBottomY;

      for (const el of els) {
        const gapBeforeTwips =
          prevBottomY !== undefined
            ? Math.min(2400, Math.round(Math.max(0, el.y0 - prevBottomY) * PT_TO_TWIPS * pageGapScale))
            : 0;

        if (el.kind === 'img' && canvas) {
          const png = cropCanvasBoxToPngBytes(canvas, prim.widthPt, prim.heightPt, el.box);
          if (png) {
            nodes.push(
              buildImageParagraph(
                png,
                el.box,
                colX0,
                colWidthPt,
                prim.heightPt * 0.65,
                gapBeforeTwips,
              ),
            );
            prevBottomY = el.y1;
          }
        } else if (el.kind === 'rule') {
          nodes.push(buildDividerRuleParagraph(el.rule, colX0, colWidthPt, gapBeforeTwips));
          prevBottomY = el.y1;
        } else if (el.kind === 'box') {
          if (nodes.length > 0 && gapBeforeTwips >= 30) {
            nodes.push(
              new Paragraph({
                spacing: {
                  before: Math.max(0, gapBeforeTwips - 20),
                  after: 0,
                  line: 20,
                  lineRule: LineRuleType.EXACT,
                },
                children: [new TextRun({ text: '', size: 2 })],
              }),
            );
          }
          nodes.push(
            buildSingleBoxTable(
              el.box,
              boxInnerAtoms.get(el.box) || [],
              colWidthTwips - 40,
              prim.widthPt,
              prim.pageBgHex,
            ),
          );
          prevBottomY = el.y1;
        } else if (el.kind === 'rows') {
          const built = buildFreeformFlowChildren(el.rows, colX0, colWidthPt, prim.widthPt, {
            prevBottomY,
            gapScale: pageGapScale,
            pageBgHex: prim.pageBgHex,
          });
          nodes.push(...built.nodes);
          prevBottomY = built.lastBottomY;
        }
      }
      return { nodes, lastBottomY: prevBottomY ?? zoneY1 };
    };

    // Dynamic 2-column gutter detection + vertical band partitioning around full-width headlines!
    // Allows magazine pages with a full-width title/footer AND 2-column article body to render
    // as clean full-width headers + side-by-side 2-column sections (without page-count explosion!).
    const rightHalfBoxes = zBoxes.filter((b) => b.x0 >= leftMarginPt + printableWidthPt * 0.36);

    const findBestCenterGutterX = (): number => {
      if (rightHalfBoxes.length > 0) {
        return Math.min(...rightHalfBoxes.map((b) => b.x0)) - 6;
      }
      const nonSpanning = zAtoms.filter((a) => a.x1 - a.x0 <= printableWidthPt * 0.56);
      if (nonSpanning.length < 10) return leftMarginPt + printableWidthPt * 0.5;
      const steps = 28;
      let bestX = leftMarginPt + printableWidthPt * 0.5;
      let minHits = Infinity;
      for (let s = 0; s <= steps; s++) {
        const candX = leftMarginPt + printableWidthPt * (0.38 + (s / steps) * 0.24);
        let hits = 0;
        for (const a of nonSpanning) {
          if (a.x0 < candX + 4 && a.x1 > candX - 4) hits++;
        }
        if (hits < minHits) {
          minHits = hits;
          bestX = candX;
        }
      }
      return bestX;
    };

    const splitX = findBestCenterGutterX();
    const zoneRows = groupFreeformVisualRows(zAtoms);
    const crossingRows = zoneRows.filter((row) =>
      row.segments.some(
        (seg) =>
          (seg.x0 < splitX - 8 && seg.x1 > splitX + 8) ||
          seg.x1 - seg.x0 > printableWidthPt * 0.56,
      ),
    );

    // If this zone has full-width crossing headlines/footers AND non-crossing rows (classic
    // magazine/article layout), partition vertically around the crossing rows so each
    // between-headline band can cleanly activate 2-column side-by-side layout!
    if (
      zBoxes.length === 0 &&
      crossingRows.length > 0 &&
      crossingRows.length <= Math.max(4, Math.floor(zoneRows.length * 0.45)) &&
      zoneRows.length - crossingRows.length >= 6
    ) {
      const sortedCross = [...crossingRows].sort((a, b) => a.y0 - b.y0);
      const outNodes: Array<Paragraph | Table> = [];
      let bandCursorY = zoneY0;
      let prevY = initialPrevBottomY;

      for (const cr of sortedCross) {
        if (cr.y0 - bandCursorY > 8) {
          const sub = renderZone(bandCursorY, cr.y0 - 0.5, prevY);
          if (sub.nodes.length > 0) {
            outNodes.push(...sub.nodes);
            prevY = sub.lastBottomY;
          }
        }
        const builtCross = buildFreeformFlowChildren([cr], leftMarginPt, printableWidthPt, prim.widthPt, {
          prevBottomY: prevY,
          gapScale: pageGapScale,
          pageBgHex: prim.pageBgHex,
        });
        outNodes.push(...builtCross.nodes);
        prevY = builtCross.lastBottomY;
        bandCursorY = cr.y1 + 0.5;
      }
      if (zoneY1 - bandCursorY > 8) {
        const tail = renderZone(bandCursorY, zoneY1, prevY);
        if (tail.nodes.length > 0) {
          outNodes.push(...tail.nodes);
          prevY = tail.lastBottomY;
        }
      }
      if (outNodes.length > 0) {
        return { nodes: outNodes, lastBottomY: prevY ?? zoneY1 };
      }
    }

    const leftAtoms = zAtoms.filter((a) => (a.x0 + a.x1) / 2 < splitX);
    const rightAtoms = zAtoms.filter((a) => (a.x0 + a.x1) / 2 >= splitX);
    const leftBoxes = zBoxes.filter((b) => (b.x0 + b.x1) / 2 < splitX);
    const rightBoxes = zBoxes.filter((b) => (b.x0 + b.x1) / 2 >= splitX);
    const leftImages = zImages.filter((im) => (im.x0 + im.x1) / 2 < splitX);
    const rightImages = zImages.filter((im) => (im.x0 + im.x1) / 2 >= splitX);

    const hasLeftSide = leftAtoms.length > 0 || leftBoxes.length > 0 || leftImages.length > 0;
    const hasRightSide = rightAtoms.length > 0 || rightBoxes.length > 0 || rightImages.length > 0;

    let useTwoColumnLayout = false;
    if (hasLeftSide && hasRightSide) {
      const leftYMin = Math.min(
        ...leftAtoms.map((a) => a.y0),
        ...leftBoxes.map((b) => b.y0),
        ...leftImages.map((im) => im.y0),
      );
      const leftYMax = Math.max(
        ...leftAtoms.map((a) => a.y1),
        ...leftBoxes.map((b) => b.y1),
        ...leftImages.map((im) => im.y1),
      );
      const rightYMin = Math.min(
        ...rightAtoms.map((a) => a.y0),
        ...rightBoxes.map((b) => b.y0),
        ...rightImages.map((im) => im.y0),
      );
      const rightYMax = Math.max(
        ...rightAtoms.map((a) => a.y1),
        ...rightBoxes.map((b) => b.y1),
        ...rightImages.map((im) => im.y1),
      );
      const verticalOverlapPt = Math.min(leftYMax, rightYMax) - Math.max(leftYMin, rightYMin);

      if (rightBoxes.length > 0 || leftBoxes.length > 0) {
        const boxYMin = Math.min(...zBoxes.map((b) => b.y0));
        const boxYMax = Math.max(...zBoxes.map((b) => b.y1));
        const crossingInsideBoxBand = crossingRows.some((r) => r.y1 > boxYMin && r.y0 < boxYMax);
        useTwoColumnLayout = verticalOverlapPt >= 28 && !crossingInsideBoxBand;
      } else if (crossingRows.length === 0) {
        const leftRowsCount = groupFreeformVisualRows(leftAtoms).length;
        const rightRowsCount = groupFreeformVisualRows(rightAtoms).length;
        const maxLeftX1 = Math.max(
          ...leftAtoms.map((a) => a.x1),
          ...leftImages.map((im) => im.x1),
          0,
        );
        const minRightX0 = Math.min(
          ...rightAtoms.map((a) => a.x0),
          ...rightImages.map((im) => im.x0),
          prim.widthPt,
        );
        const gutterWidthPt = minRightX0 - maxLeftX1;
        useTwoColumnLayout =
          verticalOverlapPt >= 32 &&
          gutterWidthPt >= 10 &&
          (leftRowsCount >= 3 || leftImages.length > 0) &&
          (rightRowsCount >= 3 || rightImages.length > 0);
      }
    }

    if (useTwoColumnLayout) {
      // If there are full-width crossing rows strictly ABOVE or BELOW the 2-column box band,
      // emit them full-width outside the 2-column table so nothing ever gets sliced!
      const nodes: Array<Paragraph | Table> = [];
      let prevY = initialPrevBottomY;

      const sideYMin = Math.min(
        ...zBoxes.map((b) => b.y0),
        ...(zBoxes.length === 0 ? [zoneY0] : []),
      );
      const sideYMax = Math.max(
        ...zBoxes.map((b) => b.y1),
        ...(zBoxes.length === 0 ? [zoneY1] : []),
      );

      const aboveCross = crossingRows.filter((r) => r.y1 <= sideYMin + 2);
      const belowCross = crossingRows.filter((r) => r.y0 >= sideYMax - 2);

      if (aboveCross.length > 0) {
        const builtAbove = buildFreeformFlowChildren(aboveCross, leftMarginPt, printableWidthPt, prim.widthPt, {
          prevBottomY: prevY,
          gapScale: pageGapScale,
          pageBgHex: prim.pageBgHex,
        });
        nodes.push(...builtAbove.nodes);
        prevY = builtAbove.lastBottomY;
      }

      const aboveCutY = aboveCross.length > 0 ? aboveCross[aboveCross.length - 1].y1 + 1 : zoneY0;
      const belowCutY = belowCross.length > 0 ? belowCross[0].y0 - 1 : zoneY1;

      const bandLeftAtoms = leftAtoms.filter((a) => {
        const cy = (a.y0 + a.y1) / 2;
        return cy >= aboveCutY && cy <= belowCutY;
      });
      const bandRightAtoms = rightAtoms.filter((a) => {
        const cy = (a.y0 + a.y1) / 2;
        return cy >= aboveCutY && cy <= belowCutY;
      });
      const leftRules = zRules.filter((r) => (r.x0 + r.x1) / 2 < splitX);
      const rightRules = zRules.filter((r) => (r.x0 + r.x1) / 2 >= splitX);

      const leftWidthPt = Math.max(120, splitX - leftMarginPt);
      const rightWidthPt = Math.max(120, printableWidthPt - leftWidthPt);
      const leftTwips = Math.round((leftWidthPt / printableWidthPt) * printableWidthTwips);
      const rightTwips = Math.max(1200, printableWidthTwips - leftTwips);

      const bandTopY = Math.min(
        ...bandLeftAtoms.map((a) => a.y0),
        ...bandRightAtoms.map((a) => a.y0),
        ...zBoxes.map((b) => b.y0),
        ...zImages.map((im) => im.y0),
      );
      const colStartAnchorY = Number.isFinite(bandTopY) ? bandTopY : undefined;

      const leftBuilt = buildColumnContent(
        bandLeftAtoms,
        leftBoxes,
        leftImages,
        leftRules,
        leftMarginPt,
        leftWidthPt,
        colStartAnchorY,
      );
      const rightBuilt = buildColumnContent(
        bandRightAtoms,
        rightBoxes,
        rightImages,
        rightRules,
        splitX,
        rightWidthPt,
        colStartAnchorY,
      );

      if (prevY !== undefined && Number.isFinite(bandTopY) && bandTopY > prevY + 4 && nodes.length > 0) {
        const sp = Math.min(800, Math.round((bandTopY - prevY) * PT_TO_TWIPS * pageGapScale));
        if (sp >= 40) {
          nodes.push(
            new Paragraph({
              spacing: { before: sp, after: 0, line: 20, lineRule: LineRuleType.EXACT },
              children: [new TextRun({ text: '', size: 2 })],
            }),
          );
        }
      }

      nodes.push(
        new Table({
          width: { size: printableWidthTwips, type: WidthType.DXA },
          layout: TableLayoutType.FIXED,
          columnWidths: [leftTwips, rightTwips],
          rows: [
            new TableRow({
              children: [
                new TableCell({
                  width: { size: leftTwips, type: WidthType.DXA },
                  borders: NO_BORDERS,
                  margins: { top: 0, bottom: 0, left: 0, right: 80 },
                  verticalAlign: VerticalAlign.TOP,
                  children:
                    leftBuilt.nodes.length > 0
                      ? leftBuilt.nodes
                      : [new Paragraph({ spacing: { before: 0, after: 0 }, children: [] })],
                }),
                new TableCell({
                  width: { size: rightTwips, type: WidthType.DXA },
                  borders: NO_BORDERS,
                  margins: { top: 0, bottom: 0, left: 60, right: 0 },
                  verticalAlign: VerticalAlign.TOP,
                  children:
                    rightBuilt.nodes.length > 0
                      ? rightBuilt.nodes
                      : [new Paragraph({ spacing: { before: 0, after: 0 }, children: [] })],
                }),
              ],
            }),
          ],
        }),
      );

      prevY = Math.max(leftBuilt.lastBottomY, rightBuilt.lastBottomY);

      if (belowCross.length > 0) {
        const builtBelow = buildFreeformFlowChildren(belowCross, leftMarginPt, printableWidthPt, prim.widthPt, {
          prevBottomY: prevY,
          gapScale: pageGapScale,
          pageBgHex: prim.pageBgHex,
        });
        nodes.push(...builtBelow.nodes);
        prevY = builtBelow.lastBottomY;
      }

      return { nodes, lastBottomY: prevY ?? zoneY1 };
    }

    // Single-column full-width zone
    return buildColumnContent(
      zAtoms,
      zBoxes,
      zImages,
      zRules,
      leftMarginPt,
      printableWidthPt,
      initialPrevBottomY,
    );
  };

  // Assemble the page sequentially: zone -> fullWidthItem -> zone -> ... -> tail zone
  const pageChildren: Array<Paragraph | Table> = [];
  let cursorY = 0;
  let lastBottomY: number | undefined = undefined;

  for (const fw of fullWidthItems) {
    const above = renderZone(cursorY, fw.y0, lastBottomY);
    if (above.nodes.length > 0) {
      pageChildren.push(...above.nodes);
      lastBottomY = above.lastBottomY;
    }

    const gapBeforeTwips =
      lastBottomY !== undefined
        ? Math.min(2600, Math.round(Math.max(0, fw.y0 - lastBottomY) * PT_TO_TWIPS * pageGapScale))
        : 0;

    if (fw.kind === 'wideRule') {
      pageChildren.push(
        buildDividerRuleParagraph(fw.rule, leftMarginPt, printableWidthPt, gapBeforeTwips),
      );
      lastBottomY = fw.y1;
    } else if (fw.kind === 'wideImg') {
      if (canvas) {
        const png = cropCanvasBoxToPngBytes(canvas, prim.widthPt, prim.heightPt, fw.img);
        if (png) {
          pageChildren.push(
            buildImageParagraph(
              png,
              fw.img,
              leftMarginPt,
              printableWidthPt,
              prim.heightPt * 0.72,
              gapBeforeTwips,
            ),
          );
          lastBottomY = fw.y1;
        }
      }
    } else if (fw.kind === 'fullBox') {
      if (pageChildren.length > 0) {
        pageChildren.push(
          new Paragraph({
            spacing: {
              before: Math.max(20, gapBeforeTwips),
              after: 10,
              line: 20,
              lineRule: LineRuleType.EXACT,
            },
            children: [new TextRun({ text: '', size: 2 })],
          }),
        );
      }
      pageChildren.push(
        buildSingleBoxTable(
          fw.box,
          boxInnerAtoms.get(fw.box) || [],
          printableWidthTwips,
          prim.widthPt,
          prim.pageBgHex,
        ),
      );
      lastBottomY = fw.y1;
    } else {
      if (pageChildren.length > 0) {
        pageChildren.push(
          new Paragraph({
            spacing: {
              before: Math.max(20, Math.min(180, gapBeforeTwips)),
              after: 10,
              line: 20,
              lineRule: LineRuleType.EXACT,
            },
            children: [new TextRun({ text: '', size: 2 })],
          }),
        );
      }
      pageChildren.push(buildVectorWordTable(fw.table, printableWidthTwips, tableFitScale));
      lastBottomY = fw.y1;
    }

    cursorY = fw.y1;
  }

  const below = renderZone(cursorY, prim.heightPt + 20, lastBottomY);
  if (below.nodes.length > 0) {
    pageChildren.push(...below.nodes);
  }

  // Anchor all floating overlay stamps, signatures, logos & table-overlapping graphics onto this page
  // at their exact (x, y) coordinates IN FRONT OF tables & boxes (transparent paper knockout, zero layout shift!)
  if (canvas && floatingOverlayImages.length > 0) {
    const floatingRuns: ImageRun[] = [];
    floatingOverlayImages.forEach((im, idx) => {
      const iw = im.x1 - im.x0;
      const ih = im.y1 - im.y0;
      if (iw < 12 || ih < 10) return;
      if (iw >= prim.widthPt * 0.92 && ih >= prim.heightPt * 0.92) return;
      const png = cropCanvasBoxToPngBytes(canvas, prim.widthPt, prim.heightPt, im, {
        transparentOverlay:
          im.isOverlay || im.kind === 'stamp' || im.kind === 'signature' || im.kind === 'logo',
      });
      if (!png) return;
      floatingRuns.push(
        buildFloatingOverlayImageRun(png, im, prim.widthPt, prim.heightPt, idx),
      );
    });
    if (floatingRuns.length > 0) {
      pageChildren.unshift(
        new Paragraph({
          spacing: { before: 0, after: 0, line: 20, lineRule: LineRuleType.EXACT },
          children: floatingRuns,
        }),
      );
    }
  }

  if (pageChildren.length === 0) {
    pageChildren.push(new Paragraph({ text: '' }));
  }

  return {
    children: pageChildren,
    marginPt: {
      left: leftMarginPt,
      right: rightMarginPt,
      top: topMarginPt,
      bottom: bottomMarginPt,
    },
  };
}

/**
 * Full high-fidelity PDF -> Word (.docx) conversion engine.
 * Preserves exact page dimensions, margins, single & double horizontal rules,
 * clipped images at true aspect ratios & placement, side-by-side headers,
 * colored bordered boxes, shaded banners, multi-column table gridlines & fills,
 * exact inline styles, font sizes, vertical spacing, colors, and all Indian & World languages.
 */
export async function convertPdfBytesToStyledDocx(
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
  docxBytes: Uint8Array;
  pageCount: number;
  tableCount: number;
}> {
  const maxPages = options?.maxPages ?? 100;
  const ocrLang = options?.ocrLang ?? getSelectedOcrLang();
  const onProgress = options?.onProgress;

  const pdfDoc = await loadPdfJsDocument(pdfBytes);
  const count = Math.min(pdfDoc.numPages, maxPages);

  const sections: Array<{
    properties: {
      page: {
        size: { width: number; height: number; orientation: (typeof PageOrientation)[keyof typeof PageOrientation] };
        margin: { top: number; right: number; bottom: number; left: number };
      };
    };
    children: Array<Paragraph | Table>;
  }> = [];

  let totalTables = 0;
  const pageBgCounts = new Map<string, number>();
  let nonGraphicPageCount = 0;

  try {
    for (let p = 1; p <= count; p++) {
      onProgress?.(`Building Word page ${p} of ${count} (rules, tables, colors, fonts & images)...`);
      const page = await pdfDoc.getPage(p);
      let canvas: HTMLCanvasElement | undefined;

      if (!options?.skipCanvas && typeof document !== 'undefined') {
        // 2.0x render ensures print-press Indian scripts (Telugu/Hindi/Tamil) are crisp for OCR & image crops
        const vp = page.getViewport({ scale: 2.0 });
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
      if (!prim.isFullPageGraphic) {
        nonGraphicPageCount++;
        const pBg = prim.pageBgHex ? normHex6(prim.pageBgHex, 'FFFFFF') : 'FFFFFF';
        pageBgCounts.set(pBg, (pageBgCounts.get(pBg) || 0) + 1);
      }
      const built = buildWordPageChildren(prim, canvas);
      totalTables += built.children.filter((c) => c instanceof Table).length;

      const isLandscape = prim.widthPt > prim.heightPt;
      sections.push({
        properties: {
          page: {
            size: {
              width: Math.round(prim.widthPt * PT_TO_TWIPS),
              height: Math.round(prim.heightPt * PT_TO_TWIPS),
              orientation: isLandscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
            },
            margin: {
              top: Math.round(built.marginPt.top * PT_TO_TWIPS),
              right: Math.round(built.marginPt.right * PT_TO_TWIPS),
              bottom: Math.round(built.marginPt.bottom * PT_TO_TWIPS),
              left: Math.round(built.marginPt.left * PT_TO_TWIPS),
            },
          },
        },
        children: built.children,
      });
    }
  } finally {
    await destroyPdfProxy(pdfDoc);
  }

  // Only set Word's document-wide <w:background> when >= 60% of content pages share the same
  // non-white background (prevents a colored Cover Page 1 from turning white interior pages yellow!).
  let docBgHex: string | undefined;
  if (nonGraphicPageCount > 0) {
    for (const [hex, cnt] of pageBgCounts.entries()) {
      if (hex !== 'FFFFFF' && cnt / nonGraphicPageCount >= 0.6) {
        docBgHex = hex;
        break;
      }
    }
  }

  onProgress?.('Packaging editable Word (.docx) document...');
  const doc = new Document({
    background: docBgHex ? { color: docBgHex } : undefined,
    sections,
  });
  const blob = await Packer.toBlob(doc);
  const docxBytes = new Uint8Array(await blob.arrayBuffer());

  return {
    docxBytes,
    pageCount: count,
    tableCount: totalTables,
  };
}

/**
 * High-level browser download entrypoint for PDF -> Word (.docx).
 */
export async function exportPdfBytesToStyledDocx(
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
  const res = await convertPdfBytesToStyledDocx(pdfBytes, { ...options, title });
  const blob = new Blob([res.docxBytes as BlobPart], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
  const safeName = title.replace(/\.pdf$/i, '') || 'DocFlow_Export';
  triggerDownload(
    blob,
    `${safeName}.docx`,
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  );
  return {
    pageCount: res.pageCount,
    tableCount: res.tableCount,
  };
}
