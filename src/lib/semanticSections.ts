import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import {
  buildStyledXlsxBytes,
  type ExcelCellData,
  type ExcelSheetModel,
} from './pdfToExcelEngine';
import type { DetectedTextRegion } from '../types/docflow';
import { normalizeIndicText, stripCorruptPuaChars } from './indicTextNormalize';
import {
  buildWorldCssFontStack,
  getDocxRunFontSpec,
  hasNonLatinScript,
} from './ocrLanguages';
import {
  harmonizePageTypography,
  resolveBlockOverlaps,
  sampleRichOverlayBackground,
  translateItemsWithContext,
  type LineSlot,
  type TranslatedOverlayBlock,
} from './liveTranslate';
import { makeRegionEditId, triggerDownload } from './pdfEngine';

export type SemanticSectionType =
  | 'header'
  | 'credits'
  | 'toc'
  | 'article_column'
  | 'paragraph'
  | 'callout_box'
  | 'table'
  | 'caption'
  | 'footer'
  | 'other';

export interface SemanticSectionLine {
  id: string;
  sectionId: string;
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  groupIndex: number;
  wasSplitFromRow?: boolean;
  fontSizePt: number;
  fontFamily: 'Helvetica' | 'Times' | 'Courier';
  bold: boolean;
  italic: boolean;
  align: 'left' | 'center' | 'right';
  colorHex: string;
  bgHex: string;
}

export interface SemanticParagraphGroup {
  id: string;
  sectionId: string;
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
  align: 'left' | 'center' | 'right';
  colorHex: string;
  bgHex: string;
}

export interface SemanticWordBox {
  key: string; // `${lineId}::${wordIndex}`
  lineId: string;
  sectionId: string;
  wordIndex: number;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SemanticPageSection {
  id: string;
  pageNumber: number;
  order: number;
  title: string;
  type: SemanticSectionType;
  /** Crisp non-overlapping OUTER BOX (normalized 0..1) surrounding all lines of this section */
  x: number;
  y: number;
  width: number;
  height: number;
  bgHex: string;
  lines: SemanticSectionLine[];
  paragraphGroups: SemanticParagraphGroup[];
}

export interface PageSectionAnalysisResult {
  pageNumber: number;
  detectedLanguage: string;
  pageSummary: string;
  sections: SemanticPageSection[];
}

/**
 * Splits a SemanticSectionLine into exact word-level interactive hit boxes so users can
 * select word-by-word (1/2 line, partial phrase, or full line) directly on the PDF!
 */
export function getLineWordBoxes(line: SemanticSectionLine): SemanticWordBox[] {
  const words = (line.text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  if (words.length === 1) {
    return [
      {
        key: `${line.id}::0`,
        lineId: line.id,
        sectionId: line.sectionId,
        wordIndex: 0,
        text: words[0],
        x: line.x,
        y: line.y,
        width: line.width,
        height: line.height,
      },
    ];
  }

  // Weight word widths by visible grapheme length + inter-word spacing so hit boxes line up cleanly
  const weights = words.map((w) => Math.max(1.2, Array.from(w).length));
  const spaceWeight = 0.65;
  const totalWeight =
    weights.reduce((s, w) => s + w, 0) + spaceWeight * Math.max(0, words.length - 1);

  const out: SemanticWordBox[] = [];
  let cursor = line.x;
  for (let i = 0; i < words.length; i++) {
    const wFrac = weights[i] / Math.max(0.01, totalWeight);
    const spFrac = spaceWeight / Math.max(0.01, totalWeight);
    const wordW = Math.max(0.006, line.width * wFrac);
    out.push({
      key: `${line.id}::${i}`,
      lineId: line.id,
      sectionId: line.sectionId,
      wordIndex: i,
      text: words[i],
      x: Math.min(line.x + line.width - 0.006, cursor),
      y: line.y,
      width: Math.min(line.x + line.width - cursor, wordW),
      height: line.height,
    });
    cursor += line.width * (wFrac + spFrac);
  }
  return out;
}

const VALID_SECTION_TYPES = new Set<SemanticSectionType>([
  'header',
  'credits',
  'toc',
  'article_column',
  'paragraph',
  'callout_box',
  'table',
  'caption',
  'footer',
  'other',
]);

let sectionApiReachable: boolean | null = null;

function isOfflineOrFile(): boolean {
  if (typeof window === 'undefined') return true;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  if (window.location.protocol === 'file:') return true;
  return false;
}

function clamp01(n: number, min = 0.002, max = 0.996): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

/**
 * Rebuilds paragraphGroups from a section's ordered lines using each line's `groupIndex`,
 * guaranteeing exact 1-line -> 1-slot and N-line paragraph -> N-slots with zero overlap.
 */
export function rebuildSectionParagraphGroups(
  section: Omit<SemanticPageSection, 'paragraphGroups'>,
): SemanticParagraphGroup[] {
  if (!section.lines.length) return [];
  const byGroup = new Map<number, SemanticSectionLine[]>();
  const orderKeys: number[] = [];

  for (const ln of section.lines) {
    const gk = Number.isFinite(ln.groupIndex) ? ln.groupIndex : 0;
    if (!byGroup.has(gk)) {
      byGroup.set(gk, []);
      orderKeys.push(gk);
    }
    byGroup.get(gk)!.push(ln);
  }

  const groups: SemanticParagraphGroup[] = [];
  orderKeys.forEach((gk, idx) => {
    const rawLines = [...(byGroup.get(gk) || [])].sort((a, b) =>
      Math.abs(a.y - b.y) > 0.004 ? a.y - b.y : a.x - b.x,
    );
    if (!rawLines.length) return;

    // Ensure zero vertical overlap between adjacent line slots inside the same paragraph group
    const slots: LineSlot[] = rawLines.map((l) => ({
      x: l.x,
      y: l.y,
      width: l.width,
      height: l.height,
    }));
    for (let i = 0; i < slots.length - 1; i++) {
      const a = slots[i];
      const b = slots[i + 1];
      if (a.y + a.height > b.y) {
        const mid = (a.y + a.height + b.y) * 0.5;
        a.height = Math.max(0.006, mid - a.y);
        const shift = mid - b.y;
        b.y = mid;
        b.height = Math.max(0.006, b.height - shift);
      }
    }

    const minX = Math.min(...slots.map((s) => s.x));
    const minY = Math.min(...slots.map((s) => s.y));
    const maxX = Math.max(...slots.map((s) => s.x + s.width));
    const maxY = Math.max(...slots.map((s) => s.y + s.height));
    const first = rawLines[0];
    const joinedText = rawLines
      .map((l) => l.text.trim())
      .filter(Boolean)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!joinedText) return;

    groups.push({
      id: `${section.id}_g${idx}`,
      sectionId: section.id,
      pageNumber: section.pageNumber,
      x: minX,
      y: minY,
      width: Math.max(0.012, maxX - minX),
      height: Math.max(0.008, maxY - minY),
      lineCount: slots.length,
      lineSlots: slots,
      text: joinedText,
      fontSizePt: first.fontSizePt,
      fontFamily: first.fontFamily,
      bold: rawLines.every((l) => l.bold),
      italic: rawLines.every((l) => l.italic),
      align: first.align,
      colorHex: first.colorHex,
      bgHex: first.bgHex,
    });
  });

  return groups;
}

/**
 * Strictly enforces ZERO overlap between ALL Section Outer Boxes on a page, clips every
 * child line strictly inside its parent Section Outer Box, and enforces ZERO overlap
 * among sibling lines inside every section!
 */
export function resolveSectionOuterBoxOverlaps(
  sections: SemanticPageSection[],
): SemanticPageSection[] {
  if (sections.length === 0) return [];
  const working = sections.map((s) => ({
    ...s,
    lines: s.lines.map((l) => ({ ...l })),
    paragraphGroups: s.paragraphGroups.map((g) => ({
      ...g,
      lineSlots: g.lineSlots.map((sl) => ({ ...sl })),
    })),
  }));

  const V_GAP = 0.0025;
  const H_GAP = 0.004;

  // 1. Resolve every pairwise overlap between section outer boxes
  for (let i = 0; i < working.length; i++) {
    for (let j = i + 1; j < working.length; j++) {
      const a = working[i];
      const b = working[j];
      const xOv = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      const yOv = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      if (xOv <= 0 || yOv <= 0) continue;

      const minW = Math.max(0.001, Math.min(a.width, b.width));
      const minH = Math.max(0.001, Math.min(a.height, b.height));
      if (xOv / minW >= yOv / minH) {
        const upper = a.y <= b.y ? a : b;
        const lower = upper === a ? b : a;
        const midY = Math.max(
          upper.y + 0.014,
          Math.min(lower.y + lower.height - 0.014, (upper.y + upper.height + lower.y) * 0.5),
        );
        upper.height = Math.max(0.014, midY - V_GAP * 0.5 - upper.y);
        const newLowerY = Math.min(lower.y + lower.height - 0.014, midY + V_GAP * 0.5);
        lower.height = Math.max(0.014, lower.y + lower.height - newLowerY);
        lower.y = newLowerY;
      } else {
        const left = a.x <= b.x ? a : b;
        const right = left === a ? b : a;
        const midX = Math.max(
          left.x + 0.025,
          Math.min(right.x + right.width - 0.025, (left.x + left.width + right.x) * 0.5),
        );
        left.width = Math.max(0.025, midX - H_GAP * 0.5 - left.x);
        const newRightX = Math.min(right.x + right.width - 0.025, midX + H_GAP * 0.5);
        right.width = Math.max(0.025, right.x + right.width - newRightX);
        right.x = newRightX;
      }
    }
  }

  // 2. Strictly clip every child line inside its parent section outer box & resolve sibling line overlaps
  for (const sec of working) {
    const secRight = sec.x + sec.width;
    const secBottom = sec.y + sec.height;
    for (const ln of sec.lines) {
      ln.x = Math.max(sec.x, Math.min(secRight - 0.01, ln.x));
      ln.width = Math.max(0.01, Math.min(secRight - ln.x, ln.width));
      ln.y = Math.max(sec.y, Math.min(secBottom - 0.008, ln.y));
      ln.height = Math.max(0.008, Math.min(secBottom - ln.y, ln.height));
    }

    // Sort lines top-to-bottom, left-to-right and resolve pairwise line overlaps inside the section
    sec.lines.sort((a, b) => (Math.abs(a.y - b.y) > 0.005 ? a.y - b.y : a.x - b.x));
    for (let i = 0; i < sec.lines.length; i++) {
      for (let j = i + 1; j < sec.lines.length; j++) {
        const a = sec.lines[i];
        const b = sec.lines[j];
        const xOv = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
        const yOv = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
        if (xOv <= 0 || yOv <= 0) continue;
        const minW = Math.max(0.001, Math.min(a.width, b.width));
        const minH = Math.max(0.001, Math.min(a.height, b.height));
        if (xOv / minW >= yOv / minH) {
          const upper = a.y <= b.y ? a : b;
          const lower = upper === a ? b : a;
          const midY = (upper.y + upper.height + lower.y) * 0.5;
          upper.height = Math.max(0.006, midY - 0.0006 - upper.y);
          const nextY = Math.min(lower.y + lower.height - 0.006, midY + 0.0006);
          lower.height = Math.max(0.006, lower.y + lower.height - nextY);
          lower.y = nextY;
        } else {
          const left = a.x <= b.x ? a : b;
          const right = left === a ? b : a;
          const midX = (left.x + left.width + right.x) * 0.5;
          left.width = Math.max(0.01, midX - 0.0015 - left.x);
          const nextX = Math.min(right.x + right.width - 0.01, midX + 0.0015);
          right.width = Math.max(0.01, right.x + right.width - nextX);
          right.x = nextX;
        }
      }
    }

    sec.paragraphGroups = rebuildSectionParagraphGroups(sec);
  }

  return working.map((sec, idx) => ({ ...sec, order: idx + 1 }));
}

/**
 * Renders a crisp Set-of-Mark annotated guide copy of the page with thin numbered boxes
 * (0, 1, 2, ...) matching every real PDF native line, so Gemini Vision locks 100.0% onto
 * the EXACT real PDF line coordinates with ZERO vertical or horizontal drift!
 */
function buildAnnotatedLineGuideDataUrl(
  pageCanvas: HTMLCanvasElement,
  indexedLines: Array<{ id: string; num: number; r: DetectedTextRegion }>,
): string | undefined {
  try {
    const maxW = 1400;
    const scale = pageCanvas.width > maxW ? maxW / pageCanvas.width : 1;
    const w = Math.max(1, Math.round(pageCanvas.width * scale));
    const h = Math.max(1, Math.round(pageCanvas.height * scale));
    const guide = document.createElement('canvas');
    guide.width = w;
    guide.height = h;
    const ctx = guide.getContext('2d');
    if (!ctx) return undefined;
    ctx.drawImage(pageCanvas, 0, 0, w, h);

    const colors = ['#D946EF', '#2563EB', '#059669', '#EA580C'];
    ctx.lineWidth = Math.max(1.2, w * 0.0014);
    const fontPx = Math.max(10, Math.min(14, Math.round(w * 0.0095)));
    ctx.font = `bold ${fontPx}px sans-serif`;
    ctx.textBaseline = 'middle';

    for (let i = 0; i < indexedLines.length; i++) {
      const { num, r } = indexedLines[i];
      const col = colors[i % colors.length];
      const bx = r.x * w;
      const by = r.y * h;
      const bw = Math.max(6, r.width * w);
      const bh = Math.max(6, r.height * h);

      ctx.strokeStyle = col;
      ctx.strokeRect(bx, by, bw, bh);

      const tag = String(num);
      const tw = ctx.measureText(tag).width + 6;
      const th = fontPx + 2;
      const tagX = Math.max(1, bx - tw - 1);
      const tagY = Math.max(1, Math.min(h - th - 1, by + bh * 0.5 - th * 0.5));
      ctx.fillStyle = col;
      ctx.fillRect(tagX, tagY, tw, th);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(tag, tagX + 3, tagY + th * 0.5 + 0.5);
    }

    return guide.toDataURL('image/jpeg', 0.84);
  } catch {
    return undefined;
  }
}

/**
 * Calls our high-end Gemini 4 HIGH semantic analyzer (/api/ai/analyze-sections):
 * - When native PDF lines exist (both normal Unicode AND legacy print-press PDFs), uses
 *   Set-of-Mark exact lineId locking so selection boxes NEVER drift onto different lines!
 * - Decides full-width single lines vs 2-column half-lines, groups wrapped lines into
 *   meaningful sentences/paragraphs, and applies clean non-overlapping outer boxes!
 */
export async function analyzePageSectionsWithAi(params: {
  pageCanvas: HTMLCanvasElement;
  pageNumber: number;
  pageHeightPt: number;
  nativeRegions?: DetectedTextRegion[];
  isLegacyPrintPress?: boolean;
  languageHint?: string;
}): Promise<PageSectionAnalysisResult | null> {
  if (isOfflineOrFile() || sectionApiReachable === false) return null;
  const { pageCanvas, pageNumber, pageHeightPt, nativeRegions, isLegacyPrintPress, languageHint } =
    params;

  const imageBase64 = pageCanvas.toDataURL('image/jpeg', 0.92);

  // Filter out empty or tiny decorative bullet specks (< 0.8% wide) and sort cleanly top-to-bottom
  const validNative = (nativeRegions || [])
    .filter((r) => {
      const stripped = (r.text || '').replace(/[\s\u00A0\uF020]+/g, '');
      if (stripped.length === 0) return false;
      if (r.width < 0.008 && stripped.length <= 2) return false;
      return true;
    })
    .sort((a, b) => (Math.abs(a.y - b.y) > 0.008 ? a.y - b.y : a.x - b.x))
    .slice(0, 140);

  const indexedLines = validNative.map((r, idx) => ({
    id: `L${idx}`,
    num: idx,
    r,
  }));
  const nativeMap = new Map(indexedLines.map((entry) => [entry.id, entry.r]));

  const useAnchoredMode = indexedLines.length > 0;
  const annotatedGuideBase64 = useAnchoredMode
    ? buildAnnotatedLineGuideDataUrl(pageCanvas, indexedLines)
    : undefined;

  const nativeLinesPayload = indexedLines.map(({ id, r }) => ({
    id,
    xPct: r.x * 100,
    yPct: r.y * 100,
    widthPct: r.width * 100,
    heightPct: r.height * 100,
    fontSizePt: r.fontSizePt,
    ...(!isLegacyPrintPress ? { text: stripCorruptPuaChars(normalizeIndicText(r.text)) } : {}),
  }));

  try {
    const resp = await fetch('/api/ai/analyze-sections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageBase64,
        ...(annotatedGuideBase64 ? { annotatedGuideBase64 } : {}),
        ...(useAnchoredMode ? { nativeLines: nativeLinesPayload } : {}),
        languageHint: languageHint || 'auto',
      }),
    });
    const ct = resp.headers.get('content-type') || '';
    if (resp.status === 404 || !ct.includes('application/json')) {
      sectionApiReachable = false;
      return null;
    }
    if (!resp.ok) return null;
    sectionApiReachable = true;

    const data = (await resp.json()) as {
      mode?: 'anchored' | 'visual';
      detectedLanguage?: string;
      pageSummary?: string;
      sections?: Array<{
        title?: string;
        type?: string;
        xPct?: number;
        yPct?: number;
        widthPct?: number;
        heightPct?: number;
        items?: Array<{
          lineId?: string;
          text?: string;
          groupIndex?: number;
          splitHalf?: string;
          splitRatio?: number;
          bold?: boolean;
          italic?: boolean;
          align?: string;
        }>;
        lines?: Array<{
          text?: string;
          xPct?: number;
          yPct?: number;
          widthPct?: number;
          heightPct?: number;
          groupIndex?: number;
          wasSplitFromRow?: boolean;
          fontSizePt?: number;
          bold?: boolean;
          italic?: boolean;
          align?: string;
        }>;
      }>;
    };

    if (!Array.isArray(data.sections) || data.sections.length === 0) return null;

    const builtSections: SemanticPageSection[] = [];

    if (useAnchoredMode && data.mode === 'anchored') {
      // ZERO-DRIFT ANCHORED RECONSTRUCTION: Every line inherits 100% PIXEL-EXACT PDF coordinates!
      data.sections.forEach((rawSec, sIdx) => {
        const rawItems = Array.isArray(rawSec.items) ? rawSec.items : [];
        const secId = `sec_p${pageNumber}_${sIdx + 1}`;
        const secType: SemanticSectionType = VALID_SECTION_TYPES.has(
          rawSec.type as SemanticSectionType,
        )
          ? (rawSec.type as SemanticSectionType)
          : 'other';

        const parsedLines: SemanticSectionLine[] = [];
        rawItems.forEach((it, lIdx) => {
          const lid = String(it.lineId || '').trim();
          const ref = nativeMap.get(lid);
          if (!ref) return;
          const cleanText = stripCorruptPuaChars(normalizeIndicText(String(it.text || '').trim()));
          if (!cleanText) return;

          let lx = clamp01(ref.x, 0.003, 0.96);
          const ly = clamp01(ref.y, 0.003, 0.97);
          let lw = clamp01(ref.width, 0.01, 0.994 - lx);
          const lh = clamp01(ref.height, 0.008, 0.25);

          let wasSplit = false;
          const half = String(it.splitHalf || 'full').toLowerCase();
          if (half === 'left' || half === 'right') {
            const ratio = Math.max(0.22, Math.min(0.78, Number(it.splitRatio) || 0.5));
            const gutter = 0.006;
            if (half === 'left') {
              lw = Math.max(0.015, lw * ratio - gutter * 0.5);
            } else {
              const shift = lw * ratio + gutter * 0.5;
              lx = Math.min(0.96, lx + shift);
              lw = Math.max(0.015, ref.x + ref.width - lx);
            }
            wasSplit = true;
          }

          const sampled = sampleRichOverlayBackground(
            pageCanvas,
            { x: lx, y: ly, width: lw, height: lh },
            ref.colorHex,
            ref.bgHex,
          );
          const align: 'left' | 'center' | 'right' =
            it.align === 'center' || it.align === 'right' || it.align === 'left'
              ? it.align
              : 'left';

          parsedLines.push({
            id: `${secId}_${lid}_${lIdx}`,
            sectionId: secId,
            pageNumber,
            x: lx,
            y: ly,
            width: lw,
            height: lh,
            text: cleanText,
            groupIndex: Number.isFinite(Number(it.groupIndex)) ? Number(it.groupIndex) : lIdx,
            wasSplitFromRow: wasSplit,
            fontSizePt: Math.max(7.5, Math.min(42, ref.fontSizePt || Math.round(lh * pageHeightPt * 0.72))),
            fontFamily: ref.fontFamily || 'Helvetica',
            bold: typeof it.bold === 'boolean' ? it.bold : Boolean(ref.bold),
            italic: typeof it.italic === 'boolean' ? it.italic : Boolean(ref.italic),
            align,
            colorHex: sampled.colorHex,
            bgHex: sampled.bgHex,
          });
        });

        if (parsedLines.length === 0) return;

        // Sort lines top-to-bottom strictly inside this section
        parsedLines.sort((a, b) => (Math.abs(a.y - b.y) > 0.006 ? a.y - b.y : a.x - b.x));

        // Outer box is the EXACT tight bounding union of the real PDF lines (zero drift!)
        const padX = 0.003;
        const padY = 0.0025;
        const sx = clamp01(Math.min(...parsedLines.map((l) => l.x)) - padX, 0.002, 0.96);
        const sy = clamp01(Math.min(...parsedLines.map((l) => l.y)) - padY, 0.002, 0.97);
        const sr = clamp01(
          Math.max(...parsedLines.map((l) => l.x + l.width)) + padX,
          sx + 0.015,
          0.998,
        );
        const sb = clamp01(
          Math.max(...parsedLines.map((l) => l.y + l.height)) + padY,
          sy + 0.01,
          0.998,
        );

        const secSample = sampleRichOverlayBackground(pageCanvas, {
          x: sx,
          y: sy,
          width: sr - sx,
          height: sb - sy,
        });

        const baseSection: Omit<SemanticPageSection, 'paragraphGroups'> = {
          id: secId,
          pageNumber,
          order: builtSections.length + 1,
          title: String(rawSec.title || `Section ${builtSections.length + 1}`).trim(),
          type: secType,
          x: sx,
          y: sy,
          width: sr - sx,
          height: sb - sy,
          bgHex: secSample.bgHex,
          lines: parsedLines,
        };

        builtSections.push({
          ...baseSection,
          paragraphGroups: rebuildSectionParagraphGroups(baseSection),
        });
      });
    } else {
      // MODE 2: Visual scanned page reconstruction
      data.sections.forEach((rawSec, sIdx) => {
        const rawLines = Array.isArray(rawSec.lines) ? rawSec.lines : [];
        const secId = `sec_p${pageNumber}_${sIdx + 1}`;
        const secType: SemanticSectionType = VALID_SECTION_TYPES.has(
          rawSec.type as SemanticSectionType,
        )
          ? (rawSec.type as SemanticSectionType)
          : 'other';

        const parsedLines: SemanticSectionLine[] = [];
        rawLines.forEach((rl, lIdx) => {
          const cleanText = stripCorruptPuaChars(normalizeIndicText(String(rl.text || '').trim()));
          if (!cleanText) return;
          const lx = clamp01(Number(rl.xPct ?? rawSec.xPct ?? 5) / 100, 0.004, 0.96);
          const ly = clamp01(Number(rl.yPct ?? rawSec.yPct ?? 5) / 100, 0.004, 0.97);
          const lw = clamp01(Number(rl.widthPct ?? rawSec.widthPct ?? 20) / 100, 0.012, 0.992 - lx);
          const lh = clamp01(Number(rl.heightPct ?? 2.2) / 100, 0.009, 0.25);

          const sampled = sampleRichOverlayBackground(pageCanvas, {
            x: lx,
            y: ly,
            width: lw,
            height: lh,
          });
          const estFs = Math.max(
            7.5,
            Math.min(34, Number(rl.fontSizePt) || Math.round(lh * pageHeightPt * 0.72)),
          );
          const align: 'left' | 'center' | 'right' =
            rl.align === 'center' || rl.align === 'right' || rl.align === 'left'
              ? rl.align
              : 'left';

          parsedLines.push({
            id: `${secId}_L${lIdx + 1}`,
            sectionId: secId,
            pageNumber,
            x: lx,
            y: ly,
            width: lw,
            height: lh,
            text: cleanText,
            groupIndex: Number.isFinite(Number(rl.groupIndex)) ? Number(rl.groupIndex) : lIdx,
            wasSplitFromRow: Boolean(rl.wasSplitFromRow),
            fontSizePt: estFs,
            fontFamily: 'Helvetica',
            bold: Boolean(rl.bold),
            italic: Boolean(rl.italic),
            align,
            colorHex: sampled.colorHex,
            bgHex: sampled.bgHex,
          });
        });

        if (parsedLines.length === 0) return;

        const minLineX = Math.min(...parsedLines.map((l) => l.x));
        const minLineY = Math.min(...parsedLines.map((l) => l.y));
        const maxLineX = Math.max(...parsedLines.map((l) => l.x + l.width));
        const maxLineY = Math.max(...parsedLines.map((l) => l.y + l.height));

        const sx = clamp01(minLineX - 0.003, 0.003, 0.96);
        const sy = clamp01(minLineY - 0.0025, 0.003, 0.97);
        const sr = clamp01(maxLineX + 0.003, sx + 0.015, 0.996);
        const sb = clamp01(maxLineY + 0.0025, sy + 0.012, 0.996);

        const secSample = sampleRichOverlayBackground(pageCanvas, {
          x: sx,
          y: sy,
          width: sr - sx,
          height: sb - sy,
        });

        const baseSection: Omit<SemanticPageSection, 'paragraphGroups'> = {
          id: secId,
          pageNumber,
          order: builtSections.length + 1,
          title: String(rawSec.title || `Section ${builtSections.length + 1}`).trim(),
          type: secType,
          x: sx,
          y: sy,
          width: sr - sx,
          height: sb - sy,
          bgHex: secSample.bgHex,
          lines: parsedLines,
        };

        builtSections.push({
          ...baseSection,
          paragraphGroups: rebuildSectionParagraphGroups(baseSection),
        });
      });
    }

    if (builtSections.length === 0) return null;

    const cleanSections = resolveSectionOuterBoxOverlaps(builtSections);
    return {
      pageNumber,
      detectedLanguage: String(data.detectedLanguage || '').trim(),
      pageSummary: String(data.pageSummary || '').trim(),
      sections: cleanSections,
    };
  } catch {
    return null;
  }
}

/**
 * Helper: Recomputes a section's tight bounding outer box from its current lines + rebuilds paragraphGroups.
 */
function finalizeSectionBounds(
  sec: Omit<SemanticPageSection, 'paragraphGroups'>,
  fallbackBox?: { x: number; y: number; width: number; height: number },
): SemanticPageSection {
  const lines = [...sec.lines].sort((a, b) =>
    Math.abs(a.y - b.y) > 0.006 ? a.y - b.y : a.x - b.x,
  );
  if (lines.length === 0) {
    const fb = fallbackBox || { x: sec.x, y: sec.y, width: sec.width, height: sec.height };
    const base = { ...sec, ...fb, lines: [] };
    return { ...base, paragraphGroups: [] };
  }
  const padX = 0.003;
  const padY = 0.0025;
  const sx = clamp01(Math.min(...lines.map((l) => l.x)) - padX, 0.002, 0.96);
  const sy = clamp01(Math.min(...lines.map((l) => l.y)) - padY, 0.002, 0.97);
  const sr = clamp01(Math.max(...lines.map((l) => l.x + l.width)) + padX, sx + 0.015, 0.998);
  const sb = clamp01(Math.max(...lines.map((l) => l.y + l.height)) + padY, sy + 0.01, 0.998);
  const base = {
    ...sec,
    x: sx,
    y: sy,
    width: sr - sx,
    height: sb - sy,
    lines,
  };
  return { ...base, paragraphGroups: rebuildSectionParagraphGroups(base) };
}

/**
 * Interactive Drag-Resize of any Section Outer Box (8 handles: edges & corners):
 * - Automatically adopts words/lines inside `newBox` (splitting a line cleanly at the exact
 *   word boundary if the user crops 1/2 of a line horizontally!).
 * - Releases lines outside `newBox` into a clean separate section so no text is ever lost.
 */
export function resizeSectionOuterBox(
  sections: SemanticPageSection[],
  sectionId: string,
  newBox: { x: number; y: number; width: number; height: number },
): SemanticPageSection[] {
  const idx = sections.findIndex((s) => s.id === sectionId);
  if (idx < 0) return sections;
  const target = sections[idx];

  const bx0 = clamp01(newBox.x, 0.002, 0.97);
  const by0 = clamp01(newBox.y, 0.002, 0.98);
  const bx1 = clamp01(bx0 + Math.max(0.02, newBox.width), bx0 + 0.02, 0.998);
  const by1 = clamp01(by0 + Math.max(0.012, newBox.height), by0 + 0.012, 0.998);

  const insideLines: SemanticSectionLine[] = [];
  const releasedLines: SemanticSectionLine[] = [];
  const updatedOthers: SemanticPageSection[] = [];

  for (const sec of sections) {
    const isTarget = sec.id === sectionId;
    const keptForOther: SemanticSectionLine[] = [];

    for (const ln of sec.lines) {
      const cy = ln.y + ln.height * 0.5;
      const yOverlap = cy >= by0 - 0.003 && cy <= by1 + 0.003;

      if (!yOverlap) {
        if (isTarget) releasedLines.push(ln);
        else keptForOther.push(ln);
        continue;
      }

      // Check word-by-word horizontally so dragging Left/Right edges cleanly splits 1/2 line!
      const wordBoxes = getLineWordBoxes(ln);
      const inWords = wordBoxes.filter((wb) => {
        const wcx = wb.x + wb.width * 0.5;
        return wcx >= bx0 - 0.002 && wcx <= bx1 + 0.002;
      });
      const outWords = wordBoxes.filter((wb) => !inWords.includes(wb));

      if (inWords.length === 0) {
        if (isTarget) releasedLines.push(ln);
        else keptForOther.push(ln);
      } else if (outWords.length === 0) {
        insideLines.push({ ...ln, sectionId: target.id });
      } else {
        // Partial horizontal overlap -> split line cleanly at the exact word boundary!
        const inX0 = Math.min(...inWords.map((w) => w.x));
        const inX1 = Math.max(...inWords.map((w) => w.x + w.width));
        insideLines.push({
          ...ln,
          id: `${ln.id}_in`,
          sectionId: target.id,
          x: inX0,
          width: Math.max(0.01, inX1 - inX0),
          text: inWords.map((w) => w.text).join(' '),
          wasSplitFromRow: true,
        });

        const outX0 = Math.min(...outWords.map((w) => w.x));
        const outX1 = Math.max(...outWords.map((w) => w.x + w.width));
        const remLine: SemanticSectionLine = {
          ...ln,
          id: `${ln.id}_out`,
          sectionId: isTarget ? `${target.id}_rem` : sec.id,
          x: outX0,
          width: Math.max(0.01, outX1 - outX0),
          text: outWords.map((w) => w.text).join(' '),
          wasSplitFromRow: true,
        };
        if (isTarget) releasedLines.push(remLine);
        else keptForOther.push(remLine);
      }
    }

    if (!isTarget && keptForOther.length > 0) {
      updatedOthers.push(finalizeSectionBounds({ ...sec, lines: keptForOther }));
    }
  }

  const next: SemanticPageSection[] = [...updatedOthers];
  if (insideLines.length > 0) {
    next.push(
      finalizeSectionBounds(
        { ...target, lines: insideLines },
        { x: bx0, y: by0, width: bx1 - bx0, height: by1 - by0 },
      ),
    );
  } else {
    // Allow keeping an explicit empty user-resized box at exact coordinates if no lines inside
    next.push({
      ...target,
      x: bx0,
      y: by0,
      width: bx1 - bx0,
      height: by1 - by0,
      lines: [],
      paragraphGroups: [],
    });
  }

  if (releasedLines.length > 0) {
    const remId = `${target.id}_split_${Date.now().toString(36).slice(-4)}`;
    next.push(
      finalizeSectionBounds({
        id: remId,
        pageNumber: target.pageNumber,
        order: next.length + 1,
        title: `${target.title} (Remaining)`,
        type: target.type,
        x: 0,
        y: 0,
        width: 0.1,
        height: 0.05,
        bgHex: target.bgHex,
        lines: releasedLines.map((l) => ({ ...l, sectionId: remId })),
      }),
    );
  }

  return resolveSectionOuterBoxOverlaps(next);
}

/**
 * Word-by-Word Selection -> Extract Selected Words (1/2 line, partial phrase, or full line)
 * into their OWN crisp Section Outer Box (and cleanly keep unselected words in their original box!).
 */
export function extractSelectedWordsIntoNewSection(
  sections: SemanticPageSection[],
  selectedWordKeys: Set<string>,
  customTitle?: string,
): { sections: SemanticPageSection[]; createdSection: SemanticPageSection | null } {
  if (selectedWordKeys.size === 0) return { sections, createdSection: null };

  const newSecId = `sec_words_${Date.now().toString(36).slice(-5)}`;
  const extractedLines: SemanticSectionLine[] = [];
  const nextSections: SemanticPageSection[] = [];
  let pageNumber = sections[0]?.pageNumber || 1;
  let inheritedBg = '#FFFFFF';
  let inheritedType: SemanticSectionType = 'paragraph';

  for (const sec of sections) {
    const remainingLines: SemanticSectionLine[] = [];
    for (const ln of sec.lines) {
      const words = getLineWordBoxes(ln);
      const picked = words.filter((w) => selectedWordKeys.has(w.key));
      if (picked.length === 0) {
        remainingLines.push(ln);
        continue;
      }
      pageNumber = sec.pageNumber;
      inheritedBg = sec.bgHex || '#FFFFFF';
      inheritedType = sec.type;

      const unpicked = words.filter((w) => !selectedWordKeys.has(w.key));
      const pX0 = Math.min(...picked.map((w) => w.x));
      const pX1 = Math.max(...picked.map((w) => w.x + w.width));
      extractedLines.push({
        ...ln,
        id: `${newSecId}_${ln.id}`,
        sectionId: newSecId,
        x: pX0,
        width: Math.max(0.01, pX1 - pX0),
        text: picked.map((w) => w.text).join(' '),
        wasSplitFromRow: unpicked.length > 0,
      });

      if (unpicked.length > 0) {
        // Keep contiguous left/right unselected runs cleanly!
        const uX0 = Math.min(...unpicked.map((w) => w.x));
        const uX1 = Math.max(...unpicked.map((w) => w.x + w.width));
        remainingLines.push({
          ...ln,
          id: `${ln.id}_keep`,
          x: uX0,
          width: Math.max(0.01, uX1 - uX0),
          text: unpicked.map((w) => w.text).join(' '),
          wasSplitFromRow: true,
        });
      }
    }

    if (remainingLines.length > 0) {
      nextSections.push(finalizeSectionBounds({ ...sec, lines: remainingLines }));
    }
  }

  if (extractedLines.length === 0) return { sections, createdSection: null };

  const previewWords = extractedLines[0].text.split(/\s+/).slice(0, 3).join(' ');
  const created = finalizeSectionBounds({
    id: newSecId,
    pageNumber,
    order: nextSections.length + 1,
    title: customTitle || (previewWords ? `Selected: ${previewWords}` : 'Custom Selection'),
    type: extractedLines.length === 1 ? 'other' : inheritedType,
    x: 0,
    y: 0,
    width: 0.1,
    height: 0.05,
    bgHex: inheritedBg,
    lines: extractedLines,
  });

  nextSections.push(created);
  const resolved = resolveSectionOuterBoxOverlaps(nextSections);
  const finalCreated = resolved.find((s) => s.id === newSecId) || created;
  return { sections: resolved, createdSection: finalCreated };
}

/**
 * Draw Custom Box ("+ Draw Box"):
 * Captures all words/lines inside the drawn rectangle (cleanly splitting 1/2 lines at exact
 * word boundaries!) into a brand-new Section Outer Box.
 */
export function createCustomSectionFromRect(
  sections: SemanticPageSection[],
  pageNumber: number,
  rect: { x: number; y: number; width: number; height: number },
): { sections: SemanticPageSection[]; createdSection: SemanticPageSection | null } {
  const rx0 = clamp01(rect.x, 0.002, 0.97);
  const ry0 = clamp01(rect.y, 0.002, 0.98);
  const rx1 = clamp01(rx0 + Math.max(0.02, rect.width), rx0 + 0.02, 0.998);
  const ry1 = clamp01(ry0 + Math.max(0.012, rect.height), ry0 + 0.012, 0.998);

  const selectedKeys = new Set<string>();
  for (const sec of sections) {
    for (const ln of sec.lines) {
      const cy = ln.y + ln.height * 0.5;
      if (cy < ry0 - 0.002 || cy > ry1 + 0.002) continue;
      for (const wb of getLineWordBoxes(ln)) {
        const cx = wb.x + wb.width * 0.5;
        if (cx >= rx0 - 0.002 && cx <= rx1 + 0.002) {
          selectedKeys.add(wb.key);
        }
      }
    }
  }

  if (selectedKeys.size > 0) {
    return extractSelectedWordsIntoNewSection(sections, selectedKeys);
  }

  // No existing analyzed words inside rect -> keep a clean empty user-drawn box for reference
  const newSecId = `sec_draw_${Date.now().toString(36).slice(-5)}`;
  const emptySec: SemanticPageSection = {
    id: newSecId,
    pageNumber,
    order: sections.length + 1,
    title: `Custom Box ${sections.length + 1}`,
    type: 'other',
    x: rx0,
    y: ry0,
    width: rx1 - rx0,
    height: ry1 - ry0,
    bgHex: '#FFFFFF',
    lines: [],
    paragraphGroups: [],
  };
  return {
    sections: resolveSectionOuterBoxOverlaps([...sections, emptySec]),
    createdSection: emptySec,
  };
}

/**
 * Merges a section with its nearest adjacent section (e.g., if two adjacent boxes belong together).
 */
export function mergeSectionWithAdjacent(
  sections: SemanticPageSection[],
  sectionId: string,
): SemanticPageSection[] {
  if (sections.length < 2) return sections;
  const idx = sections.findIndex((s) => s.id === sectionId);
  if (idx < 0) return sections;
  const target = sections[idx];
  const tcx = target.x + target.width * 0.5;
  const tcy = target.y + target.height * 0.5;

  let bestIdx = -1;
  let bestDist = Infinity;
  sections.forEach((s, i) => {
    if (i === idx) return;
    const scx = s.x + s.width * 0.5;
    const scy = s.y + s.height * 0.5;
    const d = Math.hypot(scx - tcx, scy - tcy);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  });
  if (bestIdx < 0) return sections;

  const partner = sections[bestIdx];
  const mergedLines = [
    ...target.lines.map((l) => ({ ...l, sectionId: target.id })),
    ...partner.lines.map((l) => ({ ...l, sectionId: target.id })),
  ];
  const merged = finalizeSectionBounds({
    ...target,
    lines: mergedLines,
  });

  const next = sections.filter((_, i) => i !== idx && i !== bestIdx);
  next.push(merged);
  return resolveSectionOuterBoxOverlaps(next);
}

/**
 * Lets the user manually refine any section outer box by splitting it Left/Right ('horizontal')
 * or Top/Bottom ('vertical'), cleanly partitioning its child lines & updating paragraph groups!
 */
export function splitSectionManually(
  sections: SemanticPageSection[],
  sectionId: string,
  direction: 'horizontal' | 'vertical',
): SemanticPageSection[] {
  const idx = sections.findIndex((s) => s.id === sectionId);
  if (idx < 0) return sections;
  const target = sections[idx];
  const GAP = direction === 'horizontal' ? 0.004 : 0.003;

  let firstBox: { x: number; y: number; width: number; height: number };
  let secondBox: { x: number; y: number; width: number; height: number };
  const firstLines: SemanticSectionLine[] = [];
  const secondLines: SemanticSectionLine[] = [];

  if (direction === 'horizontal') {
    const midX = target.x + target.width * 0.5;
    firstBox = {
      x: target.x,
      y: target.y,
      width: Math.max(0.02, target.width * 0.5 - GAP * 0.5),
      height: target.height,
    };
    secondBox = {
      x: midX + GAP * 0.5,
      y: target.y,
      width: Math.max(0.02, target.width * 0.5 - GAP * 0.5),
      height: target.height,
    };
    for (const ln of target.lines) {
      const cx = ln.x + ln.width * 0.5;
      // If a single line spans across the split line, split its text cleanly at the midpoint word boundary!
      if (ln.x < midX - 0.01 && ln.x + ln.width > midX + 0.01) {
        const words = ln.text.split(/\s+/).filter(Boolean);
        const splitIdx = Math.max(1, Math.floor(words.length / 2));
        const leftTxt = words.slice(0, splitIdx).join(' ');
        const rightTxt = words.slice(splitIdx).join(' ');
        if (leftTxt) {
          firstLines.push({
            ...ln,
            id: `${ln.id}_a`,
            sectionId: `${target.id}_a`,
            x: Math.max(firstBox.x, ln.x),
            width: Math.max(0.012, firstBox.x + firstBox.width - Math.max(firstBox.x, ln.x)),
            text: leftTxt,
            wasSplitFromRow: true,
          });
        }
        if (rightTxt) {
          secondLines.push({
            ...ln,
            id: `${ln.id}_b`,
            sectionId: `${target.id}_b`,
            x: secondBox.x,
            width: Math.max(0.012, Math.min(ln.x + ln.width, secondBox.x + secondBox.width) - secondBox.x),
            text: rightTxt,
            wasSplitFromRow: true,
          });
        }
      } else if (cx <= midX) {
        firstLines.push({ ...ln, sectionId: `${target.id}_a` });
      } else {
        secondLines.push({ ...ln, sectionId: `${target.id}_b` });
      }
    }
  } else {
    const midY = target.y + target.height * 0.5;
    firstBox = {
      x: target.x,
      y: target.y,
      width: target.width,
      height: Math.max(0.015, target.height * 0.5 - GAP * 0.5),
    };
    secondBox = {
      x: target.x,
      y: midY + GAP * 0.5,
      width: target.width,
      height: Math.max(0.015, target.height * 0.5 - GAP * 0.5),
    };
    for (const ln of target.lines) {
      const cy = ln.y + ln.height * 0.5;
      if (cy <= midY) {
        firstLines.push({ ...ln, sectionId: `${target.id}_a` });
      } else {
        secondLines.push({ ...ln, sectionId: `${target.id}_b` });
      }
    }
  }

  const makeSec = (
    suffix: string,
    labelSuffix: string,
    box: { x: number; y: number; width: number; height: number },
    lines: SemanticSectionLine[],
  ): SemanticPageSection => {
    const base: Omit<SemanticPageSection, 'paragraphGroups'> = {
      id: `${target.id}_${suffix}`,
      pageNumber: target.pageNumber,
      order: target.order,
      title: `${target.title} (${labelSuffix})`,
      type: target.type,
      ...box,
      bgHex: target.bgHex,
      lines,
    };
    return { ...base, paragraphGroups: rebuildSectionParagraphGroups(base) };
  };

  const next = [...sections];
  const created: SemanticPageSection[] = [];
  if (firstLines.length > 0) {
    created.push(makeSec('a', direction === 'horizontal' ? 'Left' : 'Top', firstBox, firstLines));
  }
  if (secondLines.length > 0) {
    created.push(makeSec('b', direction === 'horizontal' ? 'Right' : 'Bottom', secondBox, secondLines));
  }
  if (created.length === 0) return sections;

  next.splice(idx, 1, ...created);
  return resolveSectionOuterBoxOverlaps(next);
}

/**
 * 1. READY FOR EDIT:
 * Converts AI-analyzed semantic sections into crisp, non-overlapping, clean-Unicode
 * `DetectedTextRegion[]` where EVERY line's `maxWidth` is strictly bounded inside its
 * parent Section Outer Box (so editing Section A NEVER spills over into Section B!).
 */
export function sectionsToEditableRegions(
  sections: SemanticPageSection[],
): DetectedTextRegion[] {
  const out: DetectedTextRegion[] = [];
  for (const sec of sections) {
    const secRight = sec.x + sec.width;
    for (const ln of sec.lines) {
      const baselineY = Math.min(0.992, ln.y + ln.height * 0.8);
      out.push({
        id: `${makeRegionEditId(ln.pageNumber, ln.x, baselineY)}_${ln.id}`,
        pageNumber: ln.pageNumber,
        text: ln.text,
        x: ln.x,
        y: ln.y,
        width: ln.width,
        height: ln.height,
        baselineY,
        // Strictly clamp editable line width inside its Section Outer Box!
        maxWidth: Math.max(ln.width, secRight - ln.x),
        fontSizePt: ln.fontSizePt,
        colorHex: ln.colorHex,
        bgHex: ln.bgHex,
        fontFamily: ln.fontFamily,
        cssFont: hasNonLatinScript(ln.text)
          ? buildWorldCssFontStack(ln.fontFamily, ln.text)
          : undefined,
        bold: ln.bold,
        italic: ln.italic,
        underline: false,
      });
    }
  }
  return out;
}

/**
 * 2. READY FOR TRANSLATE:
 * Translates all (or a single selected) AI-analyzed semantic section(s) in place with
 * Gemini 4 HIGH context awareness, keeping EVERY translated line strictly inside its
 * section's outer box and exact original lineSlots (1 line -> 1 line, 4-line para -> 4 lines)
 * with ONE unified font format and ZERO overlaps!
 */
export async function translateAnalyzedSectionsInPlace(params: {
  sections: SemanticPageSection[];
  pageCanvas: HTMLCanvasElement;
  targetLangCode: string;
  preferContextAi?: boolean;
  sourceLangHint?: string;
  scope: 'word' | 'sentence' | 'page' | 'document';
}): Promise<TranslatedOverlayBlock[]> {
  const { sections, pageCanvas, targetLangCode, preferContextAi = true, sourceLangHint, scope } =
    params;

  const sectionMeta = new Map(sections.map((s) => [s.id, { title: s.title, type: s.type }]));
  const allGroups: SemanticParagraphGroup[] = sections.flatMap((s) => s.paragraphGroups);
  if (allGroups.length === 0) return [];

  const translatedMap = await translateItemsWithContext(
    allGroups.map((g) => {
      const meta = sectionMeta.get(g.sectionId);
      return {
        id: g.id,
        text: g.text,
        lineCount: g.lineCount,
        sectionTitle: meta?.title,
        sectionType: meta?.type,
      };
    }),
    targetLangCode,
    { preferContextAi, sourceLangHint },
  );

  const built: TranslatedOverlayBlock[] = [];
  for (const g of allGroups) {
    const translatedText = stripCorruptPuaChars(
      normalizeIndicText((translatedMap.get(g.id) || '').trim()),
    );
    if (!translatedText) continue;
    const sampled = sampleRichOverlayBackground(
      pageCanvas,
      { x: g.x, y: g.y, width: g.width, height: g.height },
      g.colorHex,
      g.bgHex,
    );
    built.push({
      id: g.id,
      pageNumber: g.pageNumber,
      x: g.x,
      y: g.y,
      width: g.width,
      height: g.height,
      lineCount: g.lineCount,
      lineSlots: g.lineSlots,
      originalText: g.text,
      translatedText,
      targetLang: targetLangCode,
      fontSizePt: g.fontSizePt,
      fontFamily: g.fontFamily,
      bold: g.bold,
      italic: g.italic,
      align: g.align,
      colorHex: sampled.colorHex,
      bgHex: sampled.bgHex,
      bgGradientCss: sampled.bgGradientCss,
      scope,
    });
  }

  return harmonizePageTypography(resolveBlockOverlaps(built), targetLangCode);
}

/**
 * Groups sections on a page into vertical bands so two side-by-side sections (e.g., Left Column TOC
 * + Right Column About APMAS, or Left Subscription Box + Right Ad Tariffs Box) export side-by-side
 * in Word (.docx) instead of collapsing into a single flat stream!
 */
function groupSectionsIntoHorizontalBands(
  sections: SemanticPageSection[],
): SemanticPageSection[][] {
  const sorted = [...sections].sort((a, b) =>
    Math.abs(a.y - b.y) > 0.02 ? a.y - b.y : a.x - b.x,
  );
  const bands: Array<{ minY: number; maxY: number; items: SemanticPageSection[] }> = [];

  for (const sec of sorted) {
    const sy0 = sec.y;
    const sy1 = sec.y + sec.height;
    const match = bands.find((b) => {
      const overlap = Math.min(b.maxY, sy1) - Math.max(b.minY, sy0);
      const minH = Math.min(b.maxY - b.minY, sec.height);
      return overlap > Math.max(0.015, minH * 0.25);
    });
    if (match) {
      match.items.push(sec);
      match.minY = Math.min(match.minY, sy0);
      match.maxY = Math.max(match.maxY, sy1);
    } else {
      bands.push({ minY: sy0, maxY: sy1, items: [sec] });
    }
  }

  return bands.map((b) => b.items.sort((a, c) => a.x - c.x));
}

function cleanHex6(hex?: string, fallback = '111827'): string {
  const cleaned = (hex || '').replace('#', '').trim();
  return /^[0-9a-fA-F]{6}$/.test(cleaned) ? cleaned.toUpperCase() : fallback;
}

/**
 * 3A. READY FOR CONVERSION — Export AI-Analyzed Sections to Structured Word (.docx):
 * Preserves every section's outer box, side-by-side multi-column bands, callout shading,
 * and clean Unicode (or translated!) text!
 */
export async function exportAnalyzedSectionsToDocx(params: {
  sectionsByPage: Record<number, SemanticPageSection[]>;
  translatedByPage?: Record<number, TranslatedOverlayBlock[]>;
  docTitle: string;
}): Promise<void> {
  const { sectionsByPage, translatedByPage, docTitle } = params;
  const pageNums = Object.keys(sectionsByPage)
    .map(Number)
    .filter((n) => (sectionsByPage[n] || []).length > 0)
    .sort((a, b) => a - b);
  if (pageNums.length === 0) return;

  const docSections = pageNums.map((pg) => {
    const secs = sectionsByPage[pg] || [];
    const trBlocks = translatedByPage?.[pg] || [];
    const trById = new Map<string, string>();
    for (const tb of trBlocks) {
      if (!tb.showOriginal && tb.translatedText.trim()) {
        trById.set(tb.id, tb.translatedText.trim());
      }
    }

    const bands = groupSectionsIntoHorizontalBands(secs);
    const children: Array<Paragraph | Table> = [];

    const renderSectionParagraphs = (sec: SemanticPageSection): Paragraph[] => {
      const paras: Paragraph[] = [];
      for (const grp of sec.paragraphGroups) {
        const displayText = trById.get(grp.id) || grp.text;
        if (!displayText.trim()) continue;
        const align =
          grp.align === 'center'
            ? AlignmentType.CENTER
            : grp.align === 'right'
              ? AlignmentType.RIGHT
              : AlignmentType.LEFT;
        const fontSpec = getDocxRunFontSpec(displayText, grp.fontFamily || 'Helvetica');
        paras.push(
          new Paragraph({
            alignment: align,
            spacing: { before: 40, after: 70 },
            children: [
              new TextRun({
                text: displayText,
                font: fontSpec,
                size: Math.round(Math.max(8, Math.min(24, grp.fontSizePt || 11)) * 2),
                bold: grp.bold,
                italics: grp.italic,
                color: cleanHex6(grp.colorHex, '111827'),
              }),
            ],
          }),
        );
      }
      return paras;
    };

    for (const band of bands) {
      if (band.length === 1) {
        const sec = band[0];
        const isBoxed = sec.type === 'callout_box' || sec.type === 'table';
        const bgHex = cleanHex6(sec.bgHex, 'FFFFFF');
        if (isBoxed || bgHex !== 'FFFFFF') {
          children.push(
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              layout: TableLayoutType.FIXED,
              rows: [
                new TableRow({
                  children: [
                    new TableCell({
                      width: { size: 100, type: WidthType.PERCENTAGE },
                      shading:
                        bgHex !== 'FFFFFF'
                          ? { type: ShadingType.CLEAR, color: 'auto', fill: bgHex }
                          : undefined,
                      borders: {
                        top: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
                        bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
                        left: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
                        right: { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' },
                      },
                      margins: { top: 100, bottom: 100, left: 140, right: 140 },
                      children: renderSectionParagraphs(sec),
                    }),
                  ],
                }),
              ],
            }),
          );
          children.push(new Paragraph({ spacing: { before: 40, after: 40 }, children: [] }));
        } else {
          children.push(...renderSectionParagraphs(sec));
        }
      } else {
        // Side-by-side multi-column / multi-box band -> structured multi-column Word table!
        const totalW = band.reduce((sum, s) => sum + Math.max(0.08, s.width), 0);
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            layout: TableLayoutType.FIXED,
            rows: [
              new TableRow({
                children: band.map((sec) => {
                  const pct = Math.max(12, Math.round((Math.max(0.08, sec.width) / totalW) * 100));
                  const bgHex = cleanHex6(sec.bgHex, 'FFFFFF');
                  const isBoxed = sec.type === 'callout_box' || sec.type === 'table';
                  const borderSpec = isBoxed
                    ? { style: BorderStyle.SINGLE, size: 6, color: 'CBD5E1' }
                    : { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
                  return new TableCell({
                    width: { size: pct, type: WidthType.PERCENTAGE },
                    shading:
                      bgHex !== 'FFFFFF'
                        ? { type: ShadingType.CLEAR, color: 'auto', fill: bgHex }
                        : undefined,
                    borders: {
                      top: borderSpec,
                      bottom: borderSpec,
                      left: borderSpec,
                      right: borderSpec,
                    },
                    margins: { top: 80, bottom: 80, left: 120, right: 120 },
                    children: renderSectionParagraphs(sec),
                  });
                }),
              }),
            ],
          }),
        );
        children.push(new Paragraph({ spacing: { before: 60, after: 60 }, children: [] }));
      }
    }

    return {
      properties: {
        page: {
          margin: { top: 720, bottom: 720, left: 720, right: 720 },
        },
      },
      children,
    };
  });

  const doc = new Document({ sections: docSections });
  const blob = await Packer.toBlob(doc);
  const safeBase = (docTitle || 'document').replace(/\.pdf$/i, '').trim() || 'document';
  triggerDownload(
    blob,
    `${safeBase}_sections.docx`,
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  );
}

/**
 * 3B. READY FOR CONVERSION — Export AI-Analyzed Sections to Structured Excel (.xlsx):
 * Organizes every detected section cleanly by Page, Section Box, Type, and Content (Original & Translated).
 */
export async function exportAnalyzedSectionsToXlsx(params: {
  sectionsByPage: Record<number, SemanticPageSection[]>;
  translatedByPage?: Record<number, TranslatedOverlayBlock[]>;
  docTitle: string;
}): Promise<void> {
  const { sectionsByPage, translatedByPage, docTitle } = params;
  const pageNums = Object.keys(sectionsByPage)
    .map(Number)
    .filter((n) => (sectionsByPage[n] || []).length > 0)
    .sort((a, b) => a - b);
  if (pageNums.length === 0) return;

  const sheets: ExcelSheetModel[] = [];

  for (const pg of pageNums) {
    const trBlocks = translatedByPage?.[pg] || [];
    const trById = new Map<string, string>();
    for (const tb of trBlocks) {
      if (!tb.showOriginal && tb.translatedText.trim()) {
        trById.set(tb.id, tb.translatedText.trim());
      }
    }
    const hasTranslations = trById.size > 0;
    const headers = hasTranslations
      ? ['Section #', 'Section Name', 'Type', 'Original Text', 'Translated Text']
      : ['Section #', 'Section Name', 'Type', 'Content'];
    const colWidths = hasTranslations ? [12, 24, 16, 52, 52] : [12, 24, 16, 68];

    const rows: ExcelSheetModel['rows'] = [];
    const headerCells = new Map<number, ExcelCellData>();
    headers.forEach((h, cIdx) => {
      headerCells.set(cIdx, {
        value: h,
        style: {
          bold: true,
          fontColor: 'FFFFFF',
          bgColor: '1E293B',
          hAlign: 'left',
          vAlign: 'center',
          wrapText: true,
        },
      });
    });
    rows.push({ heightPt: 22, cells: headerCells });

    const thinBorder = { style: 'thin' as const, color: 'CBD5E1' };
    const cellBorders = {
      top: thinBorder,
      bottom: thinBorder,
      left: thinBorder,
      right: thinBorder,
    };

    for (const sec of sectionsByPage[pg] || []) {
      const bgHex = cleanHex6(sec.bgHex, 'FFFFFF');
      for (const grp of sec.paragraphGroups) {
        const cells = new Map<number, ExcelCellData>();
        const baseStyle = {
          bgColor: bgHex !== 'FFFFFF' ? bgHex : undefined,
          borders: cellBorders,
          vAlign: 'top' as const,
          wrapText: true,
        };
        cells.set(0, { value: `S${sec.order}`, style: { ...baseStyle, bold: true } });
        cells.set(1, { value: sec.title, style: { ...baseStyle, bold: true } });
        cells.set(2, { value: sec.type, style: baseStyle });
        cells.set(3, {
          value: grp.text,
          style: {
            ...baseStyle,
            bold: grp.bold,
            italic: grp.italic,
            fontColor: cleanHex6(grp.colorHex, '111827'),
          },
        });
        if (hasTranslations) {
          cells.set(4, {
            value: trById.get(grp.id) || '',
            style: {
              ...baseStyle,
              bold: grp.bold,
              italic: grp.italic,
              fontColor: cleanHex6(grp.colorHex, '111827'),
            },
          });
        }
        const approxLines = Math.max(
          grp.lineCount || 1,
          Math.ceil(grp.text.length / 50),
        );
        rows.push({
          heightPt: Math.max(20, Math.min(180, approxLines * 16 + 8)),
          cells,
        });
      }
    }

    sheets.push({
      name: `Page ${pg}`,
      colWidths,
      rows,
      merges: [],
      freezeRows: 1,
      showGridLines: true,
    });
  }

  const xlsxBytes = await buildStyledXlsxBytes(sheets);
  const safeBase = (docTitle || 'document').replace(/\.pdf$/i, '').trim() || 'document';
  triggerDownload(
    xlsxBytes,
    `${safeBase}_sections.xlsx`,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
}
