import type { DetectedTextRegion } from '../types/docflow';
import { joinIndicFragments, normalizeIndicText } from './indicTextNormalize';

interface LayoutBox {
  region: DetectedTextRegion;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  h: number;
  w: number;
  midY: number;
}

const MIN_SECTION_SPAN_W = 0.11;
const MIN_GUTTER_MULTILINE_WIDE = 0.016;
const MIN_GUTTER_MULTILINE_NARROW = 0.0065;
const MIN_GUTTER_SINGLELINE = 0.028;

function toBoxes(regions: DetectedTextRegion[]): LayoutBox[] {
  return regions.map((r) => {
    const x0 = Math.max(0, Math.min(1, r.x));
    const w = Math.max(0.002, Math.min(1 - x0, r.width));
    const y0 = Math.max(0, Math.min(1, r.y));
    const h = Math.max(0.004, Math.min(1 - y0, r.height));
    return {
      region: r,
      x0,
      x1: x0 + w,
      y0,
      y1: y0 + h,
      h,
      w,
      midY: y0 + h / 2,
    };
  });
}

function medianHeight(boxes: LayoutBox[]): number {
  if (boxes.length === 0) return 0.018;
  const hs = boxes.map((b) => b.h).sort((a, b) => a - b);
  return hs[Math.floor(hs.length / 2)] || 0.018;
}

/**
 * Counts how many distinct visual text rows exist in a list of boxes.
 */
function countVisualRows(boxes: LayoutBox[]): number {
  if (boxes.length <= 1) return boxes.length;
  const sorted = [...boxes].sort((a, b) => a.midY - b.midY);
  let rows = 1;
  let lastY = sorted[0].midY;
  let lastH = sorted[0].h;
  for (let i = 1; i < sorted.length; i++) {
    const b = sorted[i];
    const tol = Math.max(0.006, Math.min(lastH, b.h) * 0.55);
    if (Math.abs(b.midY - lastY) > tol) {
      rows++;
      lastY = b.midY;
      lastH = b.h;
    }
  }
  return rows;
}

/**
 * Checks whether a left or right group looks like a tiny bullet / line-number marker column
 * (e.g. "1.", "2.", "•", "(a)") rather than an independent document section/column.
 */
function isMarkerOnlyColumn(boxes: LayoutBox[]): boolean {
  if (boxes.length === 0) return true;
  const minX = Math.min(...boxes.map((b) => b.x0));
  const maxX = Math.max(...boxes.map((b) => b.x1));
  const spanW = maxX - minX;
  if (spanW >= MIN_SECTION_SPAN_W) return false;

  const avgTextLen =
    boxes.reduce((acc, b) => acc + b.region.text.trim().length, 0) / boxes.length;
  const mostlyShortMarkers = boxes.every((b) => {
    const t = b.region.text.trim();
    return t.length <= 6 || /^[\dA-Za-z]{1,3}[.):-]?$|^[-•▪◦*]+$/.test(t);
  });
  return mostlyShortMarkers || (spanW < 0.085 && avgTextLen <= 8);
}

/**
 * Checks whether a region is likely a thin vertical separator artifact (e.g. OCR reading a column rule "|").
 */
function isVerticalRuleNoise(box: LayoutBox): boolean {
  const t = box.region.text.trim();
  return box.w < 0.015 && /^[|¦│┃!Il1]+$/.test(t);
}

interface VerticalCutCandidate {
  cutX: number;
  gapWidth: number;
  left: LayoutBox[];
  right: LayoutBox[];
  crossing: LayoutBox[];
}

/**
 * Checks whether a group of boxes shares a consistent left or right margin (strong signal
 * of an intentional text column/section even when the vertical gutter between sections is narrow).
 */
function hasAlignedColumnMargin(boxes: LayoutBox[]): boolean {
  if (boxes.length < 2) return false;
  // Deduplicate to earliest box per visual row
  const sorted = [...boxes].sort((a, b) => a.midY - b.midY);
  const rowLefts: number[] = [];
  let lastY = -Infinity;
  let lastH = 0.02;
  for (const b of sorted) {
    const tol = Math.max(0.005, Math.min(lastH, b.h) * 0.55);
    if (Math.abs(b.midY - lastY) > tol) {
      rowLefts.push(b.x0);
      lastY = b.midY;
      lastH = b.h;
    } else if (rowLefts.length > 0) {
      rowLefts[rowLefts.length - 1] = Math.min(rowLefts[rowLefts.length - 1], b.x0);
    }
  }
  if (rowLefts.length < 2) return false;
  const sortedLefts = [...rowLefts].sort((a, b) => a - b);
  const medianLeft = sortedLefts[Math.floor(sortedLefts.length / 2)];
  const alignedCount = rowLefts.filter((x) => Math.abs(x - medianLeft) <= 0.028).length;
  return alignedCount / rowLefts.length >= 0.6;
}

/**
 * Finds the cleanest vertical gutter separating two multi-line sections/columns,
 * including sections with narrow empty space in between when columns share aligned margins.
 */
function findBestVerticalCut(
  boxes: LayoutBox[],
  allowCrossingSpan: boolean,
): VerticalCutCandidate | null {
  if (boxes.length < 3) return null;

  const usable = boxes.filter((b) => !isVerticalRuleNoise(b));
  if (usable.length < 3) return null;

  const minX = Math.min(...usable.map((b) => b.x0));
  const maxX = Math.max(...usable.map((b) => b.x1));
  const totalW = maxX - minX;
  if (totalW < 0.26) return null;

  // Build candidate X split coordinates from right edges of boxes
  const edgeSet = new Set<number>();
  for (const b of usable) {
    if (b.x1 > minX + 0.07 && b.x1 < maxX - 0.07) {
      edgeSet.add(Number(b.x1.toFixed(4)));
    }
  }
  const candidateEdges = Array.from(edgeSet).sort((a, b) => a - b);
  if (candidateEdges.length === 0) return null;

  let best: (VerticalCutCandidate & { score: number }) | null = null;

  for (const edgeX of candidateEdges) {
    const left: LayoutBox[] = [];
    const right: LayoutBox[] = [];
    const crossing: LayoutBox[] = [];

    for (const b of boxes) {
      if (isVerticalRuleNoise(b)) {
        continue;
      }
      if (b.x1 <= edgeX + 0.004) {
        left.push(b);
      } else if (b.x0 >= edgeX - 0.004) {
        right.push(b);
      } else {
        crossing.push(b);
      }
    }

    if (left.length === 0 || right.length === 0) continue;
    if (!allowCrossingSpan && crossing.length > 0) continue;

    if (allowCrossingSpan) {
      if (crossing.length === 0) continue;
      // Crossing items must be a clear minority (headers/footers/titles), not the bulk of the page
      const nonCrossing = left.length + right.length;
      if (nonCrossing < 4 || crossing.length > Math.max(4, Math.floor(nonCrossing * 0.45))) {
        continue;
      }
    }

    const leftMaxX = Math.max(...left.map((b) => b.x1));
    const rightMinX = Math.min(...right.map((b) => b.x0));
    const gapWidth = rightMinX - leftMaxX;

    const leftRows = countVisualRows(left);
    const rightRows = countVisualRows(right);

    // Must have multi-row section structure
    const isMultiLineBoth = leftRows >= 2 && rightRows >= 2;
    const isMultiLineOne = (leftRows >= 2 && rightRows >= 1) || (rightRows >= 2 && leftRows >= 1);
    if (!isMultiLineOne) continue;

    // Require vertical overlap between left and right sections (they sit side-by-side on the page)
    const leftMinY = Math.min(...left.map((b) => b.y0));
    const leftMaxY = Math.max(...left.map((b) => b.y1));
    const rightMinY = Math.min(...right.map((b) => b.y0));
    const rightMaxY = Math.max(...right.map((b) => b.y1));
    const yOverlap = Math.min(leftMaxY, rightMaxY) - Math.max(leftMinY, rightMinY);
    if (yOverlap <= 0) continue;

    const rightAligned = hasAlignedColumnMargin(right);
    const leftAligned = hasAlignedColumnMargin(left);
    const minGap = isMultiLineBoth
      ? rightAligned || leftAligned
        ? MIN_GUTTER_MULTILINE_NARROW
        : MIN_GUTTER_MULTILINE_WIDE
      : MIN_GUTTER_SINGLELINE;
    if (gapWidth < minGap) continue;

    // Guard against splitting numbered lists / bullet columns ("1.", "2.", "3.") from their text
    if (isMarkerOnlyColumn(left) || isMarkerOnlyColumn(right)) continue;

    const cutX = (leftMaxX + rightMinX) / 2;
    const balance = Math.min(leftRows, rightRows) / Math.max(leftRows, rightRows);
    const coverage = (left.length + right.length) / boxes.length;
    const alignBonus = (rightAligned ? 1.2 : 0) + (leftAligned ? 0.8 : 0);
    const score =
      gapWidth * 10 +
      balance * 1.5 +
      coverage * 2.0 +
      alignBonus +
      (isMultiLineBoth ? 2.5 : 0) -
      crossing.length * 0.35;

    if (!best || score > best.score) {
      best = { cutX, gapWidth, left, right, crossing, score };
    }
  }

  return best;
}

/**
 * Splits a set of boxes into top-to-bottom horizontal bands separated by large vertical empty gaps
 * (e.g. a 2-column top section followed by a 3-column bottom section).
 */
function splitByLargeHorizontalGaps(boxes: LayoutBox[]): LayoutBox[][] | null {
  if (boxes.length < 4) return null;
  const sorted = [...boxes].sort((a, b) => a.y0 - b.y0);
  const medH = medianHeight(sorted);
  const gapThreshold = Math.max(0.032, medH * 1.9);

  const bands: LayoutBox[][] = [];
  let current: LayoutBox[] = [sorted[0]];
  let currentMaxY = sorted[0].y1;

  for (let i = 1; i < sorted.length; i++) {
    const b = sorted[i];
    if (b.y0 - currentMaxY >= gapThreshold) {
      bands.push(current);
      current = [b];
      currentMaxY = b.y1;
    } else {
      current.push(b);
      currentMaxY = Math.max(currentMaxY, b.y1);
    }
  }
  bands.push(current);
  return bands.length > 1 ? bands : null;
}

/**
 * Partitions boxes into horizontal slices separated by spanning items (headers/titles/footers)
 * that cross an otherwise clean vertical column gutter.
 */
function partitionAroundSpanningItems(
  boxes: LayoutBox[],
  crossing: LayoutBox[],
): LayoutBox[][] | null {
  // Merge crossing items that share roughly the same Y range into unified horizontal barriers
  const sortedCross = [...crossing].sort((a, b) => a.y0 - b.y0);
  const barriers: Array<{ y0: number; y1: number; items: LayoutBox[] }> = [];
  for (const c of sortedCross) {
    const prev = barriers[barriers.length - 1];
    if (prev && c.y0 <= prev.y1 + Math.max(0.008, c.h * 0.45)) {
      prev.y1 = Math.max(prev.y1, c.y1);
      prev.items.push(c);
    } else {
      barriers.push({ y0: c.y0, y1: c.y1, items: [c] });
    }
  }

  const crossingSet = new Set(crossing);
  const nonCrossing = boxes.filter((b) => !crossingSet.has(b));

  const slices: LayoutBox[][] = [];
  let prevCutY = -Infinity;

  for (const barrier of barriers) {
    const above = nonCrossing.filter((b) => b.midY > prevCutY && b.midY < barrier.y0);
    if (above.length > 0) slices.push(above);

    // Include any non-crossing fragments sitting on the exact same baseline as the barrier
    const inlineWithBarrier = nonCrossing.filter(
      (b) => b.midY >= barrier.y0 && b.midY <= barrier.y1,
    );
    slices.push([...barrier.items, ...inlineWithBarrier]);
    prevCutY = barrier.y1;
  }

  const below = nonCrossing.filter((b) => b.midY > prevCutY);
  if (below.length > 0) slices.push(below);

  // Only accept if partitioning actually made strict progress
  if (slices.length <= 1 || slices.some((s) => s.length === boxes.length)) {
    return null;
  }
  return slices;
}

/**
 * Orders a single-column / leaf block top-to-bottom by visual row, and left-to-right within each row.
 */
function orderLeafTopToBottom(boxes: LayoutBox[]): LayoutBox[] {
  if (boxes.length <= 1) return boxes;
  const sorted = [...boxes].sort((a, b) => a.midY - b.midY);
  const rows: Array<{ avgY: number; avgH: number; items: LayoutBox[] }> = [];

  for (const b of sorted) {
    const match = rows.find((row) => {
      const tol = Math.max(0.005, Math.min(row.avgH, b.h) * 0.55);
      return Math.abs(b.midY - row.avgY) <= tol;
    });
    if (match) {
      match.items.push(b);
      const n = match.items.length;
      match.avgY = (match.avgY * (n - 1) + b.midY) / n;
      match.avgH = (match.avgH * (n - 1) + b.h) / n;
    } else {
      rows.push({ avgY: b.midY, avgH: b.h, items: [b] });
    }
  }

  rows.sort((a, b) => a.avgY - b.avgY);
  const out: LayoutBox[] = [];
  for (const row of rows) {
    row.items.sort((a, b) => a.x0 - b.x0);
    out.push(...row.items);
  }
  return out;
}

function orderRecursive(boxes: LayoutBox[], depth = 0): LayoutBox[][] {
  if (boxes.length === 0) return [];
  if (boxes.length <= 2 || depth > 10) {
    return [orderLeafTopToBottom(boxes)];
  }

  // Priority 1: Clean vertical column gutter (zero crossing items) -> Left section top-to-bottom, then Right section
  const pureVertical = findBestVerticalCut(boxes, false);
  if (pureVertical) {
    return [
      ...orderRecursive(pureVertical.left, depth + 1),
      ...orderRecursive(pureVertical.right, depth + 1),
    ];
  }

  // Priority 2: Multi-column body framed by full-width headers/banners/footers -> Isolate barriers, then X-cut body
  const spannedVertical = findBestVerticalCut(boxes, true);
  if (spannedVertical) {
    const slices = partitionAroundSpanningItems(boxes, spannedVertical.crossing);
    if (slices) {
      return slices.flatMap((slice) => orderRecursive(slice, depth + 1));
    }
  }

  // Priority 3: Large vertical whitespace section break (e.g. 2-col top + 3-col bottom with no heading)
  const horizontalBands = splitByLargeHorizontalGaps(boxes);
  if (horizontalBands) {
    return horizontalBands.flatMap((band) => orderRecursive(band, depth + 1));
  }

  // Leaf single-column section -> standard top-to-bottom, left-to-right
  return [orderLeafTopToBottom(boxes)];
}

/**
 * Groups page regions into ordered reading sections (e.g. Top Header -> Section 1 top-to-bottom ->
 * Section 2 top-to-bottom -> Footer) using recursive XY-Cut column & section detection.
 */
export function groupRegionsIntoReadingSections(
  regions: DetectedTextRegion[],
): DetectedTextRegion[][] {
  if (regions.length <= 1) return regions.length ? [regions] : [];
  const boxes = toBoxes(regions);
  const sections = orderRecursive(boxes, 0);
  return sections
    .map((sec) => sec.map((b) => b.region))
    .filter((sec) => sec.length > 0);
}

/**
 * Returns regions sorted in natural multi-section / multi-column reading order:
 * reads Section 1 top-to-bottom first, then Section 2 top-to-bottom, etc.
 */
export function orderRegionsInReadingOrder(
  regions: DetectedTextRegion[],
): DetectedTextRegion[] {
  return groupRegionsIntoReadingSections(regions).flat();
}

export interface PositionedWord {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PositionedReadingLine {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  sectionIndex: number;
  words: PositionedWord[];
}

/**
 * Converts a single ordered section's regions into clean visual lines with normalized bounding boxes
 * and per-word boxes (merging fragments that share the exact same baseline inside that section).
 */
function sectionRegionsToPositionedLines(
  section: DetectedTextRegion[],
  sectionIndex: number,
): PositionedReadingLine[] {
  if (section.length === 0) return [];
  const rows: Array<{ baselineY: number; height: number; items: DetectedTextRegion[] }> = [];

  for (const r of section) {
    const prev = rows[rows.length - 1];
    const tol = prev ? Math.max(0.005, Math.min(prev.height, r.height) * 0.55) : 0;
    if (prev && Math.abs(r.baselineY - prev.baselineY) <= tol) {
      prev.items.push(r);
      const n = prev.items.length;
      prev.baselineY = (prev.baselineY * (n - 1) + r.baselineY) / n;
      prev.height = (prev.height * (n - 1) + r.height) / n;
    } else {
      rows.push({ baselineY: r.baselineY, height: r.height, items: [r] });
    }
  }

  const out: PositionedReadingLine[] = [];
  for (const row of rows) {
    row.items.sort((a, b) => a.x - b.x);
    let line = '';
    let minX = 1;
    let minY = 1;
    let maxX = 0;
    let maxY = 0;
    let hasBounds = false;
    const words: PositionedWord[] = [];

    for (const item of row.items) {
      const piece = item.text.trim();
      if (!piece) continue;
      line = line ? joinIndicFragments(line, piece, true) : piece;
      const ix = Math.max(0, Math.min(1, item.x));
      const iy = Math.max(0, Math.min(1, item.y));
      const iw = Math.max(0.004, Math.min(1 - ix, item.width));
      const ih = Math.max(0.006, Math.min(1 - iy, item.height));
      minX = Math.min(minX, ix);
      minY = Math.min(minY, iy);
      maxX = Math.max(maxX, ix + iw);
      maxY = Math.max(maxY, iy + ih);
      hasBounds = true;

      // Extract per-word bounding boxes proportionally within this region
      const totalChars = Math.max(1, piece.length);
      const tokenRe = /\S+/g;
      let match: RegExpExecArray | null;
      while ((match = tokenRe.exec(piece)) !== null) {
        const rawWord = normalizeIndicText(match[0]);
        if (!rawWord) continue;
        const startFrac = match.index / totalChars;
        const widthFrac = Math.max(0.04, match[0].length / totalChars);
        const wx = Math.max(0, Math.min(0.99, ix + iw * startFrac));
        const ww = Math.max(0.008, Math.min(1 - wx, iw * widthFrac));
        words.push({
          text: rawWord,
          x: wx,
          y: iy,
          width: ww,
          height: ih,
        });
      }
    }

    const normalized = normalizeIndicText(line.trim());
    if (!normalized || !hasBounds) continue;
    out.push({
      text: normalized,
      x: minX,
      y: minY,
      width: Math.max(0.01, maxX - minX),
      height: Math.max(0.008, maxY - minY),
      sectionIndex,
      words,
    });
  }

  return out;
}

/**
 * Produces section-ordered lines, positioned line boxes, and full text from page regions.
 * Distinct sections/columns are separated by blank lines ("\n\n") in `text` so Read Aloud
 * naturally finishes Section 1 completely before beginning Section 2.
 */
export function regionsToReadingOrderOutput(regions: DetectedTextRegion[]): {
  orderedRegions: DetectedTextRegion[];
  lines: string[];
  positionedLines: PositionedReadingLine[];
  text: string;
} {
  const sections = groupRegionsIntoReadingSections(regions);
  const orderedRegions = sections.flat();
  const sectionBlocks: string[] = [];
  const allLines: string[] = [];
  const positionedLines: PositionedReadingLine[] = [];

  for (let secIdx = 0; secIdx < sections.length; secIdx += 1) {
    const secPositioned = sectionRegionsToPositionedLines(sections[secIdx], secIdx);
    if (secPositioned.length === 0) continue;
    positionedLines.push(...secPositioned);
    const secLines = secPositioned.map((l) => l.text);
    allLines.push(...secLines);
    sectionBlocks.push(secLines.join('\n'));
  }

  return {
    orderedRegions,
    lines: allLines,
    positionedLines,
    text: sectionBlocks.join('\n\n'),
  };
}
