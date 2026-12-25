import type { DetectedTextRegion } from '../types/docflow';
import { buildWorldCssFontStack, hasNonLatinScript } from './ocrLanguages';

export interface RasterHSegment {
  x0: number;
  x1: number;
  y: number;
  color: string;
  lineWidth: number;
}

export interface RasterVSegment {
  x: number;
  y0: number;
  y1: number;
  color: string;
  lineWidth: number;
}

export interface RasterFillRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  color: string;
}

export interface RasterImageRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  kind?: 'photo' | 'logo' | 'diagram' | 'signature' | 'stamp' | 'qr_barcode';
  label?: string;
  isOverlay?: boolean;
}

function toHex2(v: number): string {
  return Math.max(0, Math.min(255, Math.round(v)))
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
}

function rgbHex(r: number, g: number, b: number): string {
  return `${toHex2(r)}${toHex2(g)}${toHex2(b)}`;
}

function isLinePixel(r: number, g: number, b: number): boolean {
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  const sat = Math.max(r, g, b) - Math.min(r, g, b);
  return lum < 224 || (sat > 24 && lum < 244);
}

function colorDist(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  return Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2);
}

function isNearWhiteRgb(r: number, g: number, b: number): boolean {
  return r > 242 && g > 242 && b > 242;
}

function clusterSortedNums(vals: number[], tol: number): number[] {
  if (vals.length === 0) return [];
  const sorted = [...vals].sort((a, b) => a - b);
  const clusters: number[][] = [[sorted[0]]];
  for (let i = 1; i < sorted.length; i++) {
    const cur = clusters[clusters.length - 1];
    if (sorted[i] - cur[cur.length - 1] <= tol) cur.push(sorted[i]);
    else clusters.push([sorted[i]]);
  }
  return clusters.map((c) => c.reduce((s, v) => s + v, 0) / c.length);
}

/**
 * Detects horizontal & vertical table gridlines, colored box borders (e.g. cyan/black frames),
 * cell background fill shading (e.g. light-blue table headers/banners), and non-text logos/figures
 * directly from a scanned/rasterized page canvas — 100% offline in pure JS!
 */
export function extractRasterPrimitivesFromCanvas(
  canvas: HTMLCanvasElement,
  pageWidthPt: number,
  pageHeightPt: number,
  ocrRegions: DetectedTextRegion[] = [],
): {
  hLines: RasterHSegment[];
  vLines: RasterVSegment[];
  fillRects: RasterFillRect[];
  images: RasterImageRect[];
  verticalGutterPcts: number[];
} {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || canvas.width < 40 || canvas.height < 40) {
    return { hLines: [], vLines: [], fillRects: [], images: [], verticalGutterPcts: [] };
  }

  const w = canvas.width;
  const h = canvas.height;
  const data = ctx.getImageData(0, 0, w, h).data;
  const pxToPtX = pageWidthPt / w;
  const pxToPtY = pageHeightPt / h;

  const minHRunPx = Math.max(36, Math.round(w * 0.06));
  const minVRunPx = Math.max(24, Math.round(h * 0.022));
  const maxStrokeThickPx = Math.max(6, Math.round(Math.max(w, h) * 0.006));

  // 1. Detect Horizontal Line Runs (row by row)
  interface RawRun {
    a0: number;
    a1: number;
    pos: number;
    r: number;
    g: number;
    b: number;
  }

  const rawHRuns: RawRun[] = [];
  for (let y = 1; y < h - 1; y++) {
    let x = 0;
    while (x < w) {
      const idx = (y * w + x) * 4;
      const r0 = data[idx];
      const g0 = data[idx + 1];
      const b0 = data[idx + 2];
      if (!isLinePixel(r0, g0, b0)) {
        x++;
        continue;
      }

      const startX = x;
      let endX = x;
      let sumR = r0;
      let sumG = g0;
      let sumB = b0;
      let cnt = 1;
      let gap = 0;
      x++;

      while (x < w) {
        const i2 = (y * w + x) * 4;
        const r = data[i2];
        const g = data[i2 + 1];
        const b = data[i2 + 2];
        const avgR = sumR / cnt;
        const avgG = sumG / cnt;
        const avgB = sumB / cnt;
        // Stay on same stroke if non-white AND consistent color (prevents merging shaded fills into borders)
        if (isLinePixel(r, g, b) && colorDist(r, g, b, avgR, avgG, avgB) <= 78) {
          endX = x;
          sumR += r;
          sumG += g;
          sumB += b;
          cnt++;
          gap = 0;
        } else {
          gap++;
          if (gap > 2) break;
        }
        x++;
      }

      const runLen = endX - startX + 1;
      if (runLen >= minHRunPx && cnt >= runLen * 0.85) {
        const avgR = sumR / cnt;
        const avgG = sumG / cnt;
        const avgB = sumB / cnt;
        // Reject broad filled bands: a true horizontal line has contrasting pixels either directly above or below!
        const checkStep = Math.max(4, Math.floor(runLen / 18));
        let edgeMatches = 0;
        let checks = 0;
        for (let cx = startX + 3; cx <= endX - 3; cx += checkStep) {
          checks++;
          const yAbove = Math.max(0, y - maxStrokeThickPx);
          const yBelow = Math.min(h - 1, y + maxStrokeThickPx);
          const iA = (yAbove * w + cx) * 4;
          const iB = (yBelow * w + cx) * 4;
          const diffA = colorDist(data[iA], data[iA + 1], data[iA + 2], avgR, avgG, avgB);
          const diffB = colorDist(data[iB], data[iB + 1], data[iB + 2], avgR, avgG, avgB);
          if (diffA > 28 && diffB > 28) edgeMatches++;
        }
        if (checks > 0 && edgeMatches / checks >= 0.55) {
          rawHRuns.push({ a0: startX, a1: endX, pos: y, r: avgR, g: avgG, b: avgB });
        }
      }
    }
  }

  // Merge vertically adjacent H-runs into thick/thin horizontal line segments
  interface MergedSeg {
    a0: number;
    a1: number;
    posMin: number;
    posMax: number;
    rSum: number;
    gSum: number;
    bSum: number;
    count: number;
  }

  const mergedH: MergedSeg[] = [];
  for (const run of rawHRuns) {
    const hit = mergedH.find(
      (m) =>
        run.pos <= m.posMax + 2 &&
        run.pos >= m.posMin - 1 &&
        run.a0 <= m.a1 + 4 &&
        run.a1 >= m.a0 - 4 &&
        colorDist(run.r, run.g, run.b, m.rSum / m.count, m.gSum / m.count, m.bSum / m.count) <= 70,
    );
    if (hit) {
      hit.a0 = Math.min(hit.a0, run.a0);
      hit.a1 = Math.max(hit.a1, run.a1);
      hit.posMax = Math.max(hit.posMax, run.pos);
      hit.rSum += run.r;
      hit.gSum += run.g;
      hit.bSum += run.b;
      hit.count++;
    } else {
      mergedH.push({
        a0: run.a0,
        a1: run.a1,
        posMin: run.pos,
        posMax: run.pos,
        rSum: run.r,
        gSum: run.g,
        bSum: run.b,
        count: 1,
      });
    }
  }

  const hLines: RasterHSegment[] = mergedH
    .filter((m) => m.posMax - m.posMin + 1 <= maxStrokeThickPx + 1)
    .map((m) => ({
      x0: m.a0 * pxToPtX,
      x1: m.a1 * pxToPtX,
      y: ((m.posMin + m.posMax) / 2) * pxToPtY,
      color: rgbHex(m.rSum / m.count, m.gSum / m.count, m.bSum / m.count),
      lineWidth: Math.max(0.5, (m.posMax - m.posMin + 1) * pxToPtY),
    }));

  // 2. Detect Vertical Line Runs (column by column)
  const rawVRuns: RawRun[] = [];
  for (let x = 1; x < w - 1; x++) {
    let y = 0;
    while (y < h) {
      const idx = (y * w + x) * 4;
      const r0 = data[idx];
      const g0 = data[idx + 1];
      const b0 = data[idx + 2];
      if (!isLinePixel(r0, g0, b0)) {
        y++;
        continue;
      }

      const startY = y;
      let endY = y;
      let sumR = r0;
      let sumG = g0;
      let sumB = b0;
      let cnt = 1;
      let gap = 0;
      y++;

      while (y < h) {
        const i2 = (y * w + x) * 4;
        const r = data[i2];
        const g = data[i2 + 1];
        const b = data[i2 + 2];
        const avgR = sumR / cnt;
        const avgG = sumG / cnt;
        const avgB = sumB / cnt;
        if (isLinePixel(r, g, b) && colorDist(r, g, b, avgR, avgG, avgB) <= 78) {
          endY = y;
          sumR += r;
          sumG += g;
          sumB += b;
          cnt++;
          gap = 0;
        } else {
          gap++;
          if (gap > 2) break;
        }
        y++;
      }

      const runLen = endY - startY + 1;
      if (runLen >= minVRunPx && cnt >= runLen * 0.85) {
        const avgR = sumR / cnt;
        const avgG = sumG / cnt;
        const avgB = sumB / cnt;
        const checkStep = Math.max(3, Math.floor(runLen / 16));
        let edgeMatches = 0;
        let checks = 0;
        for (let cy = startY + 2; cy <= endY - 2; cy += checkStep) {
          checks++;
          const xLeft = Math.max(0, x - maxStrokeThickPx);
          const xRight = Math.min(w - 1, x + maxStrokeThickPx);
          const iL = (cy * w + xLeft) * 4;
          const iR = (cy * w + xRight) * 4;
          const diffL = colorDist(data[iL], data[iL + 1], data[iL + 2], avgR, avgG, avgB);
          const diffR = colorDist(data[iR], data[iR + 1], data[iR + 2], avgR, avgG, avgB);
          if (diffL > 28 && diffR > 28) edgeMatches++;
        }
        if (checks > 0 && edgeMatches / checks >= 0.55) {
          rawVRuns.push({ a0: startY, a1: endY, pos: x, r: avgR, g: avgG, b: avgB });
        }
      }
    }
  }

  const mergedV: MergedSeg[] = [];
  for (const run of rawVRuns) {
    const hit = mergedV.find(
      (m) =>
        run.pos <= m.posMax + 2 &&
        run.pos >= m.posMin - 1 &&
        run.a0 <= m.a1 + 4 &&
        run.a1 >= m.a0 - 4 &&
        colorDist(run.r, run.g, run.b, m.rSum / m.count, m.gSum / m.count, m.bSum / m.count) <= 70,
    );
    if (hit) {
      hit.a0 = Math.min(hit.a0, run.a0);
      hit.a1 = Math.max(hit.a1, run.a1);
      hit.posMax = Math.max(hit.posMax, run.pos);
      hit.rSum += run.r;
      hit.gSum += run.g;
      hit.bSum += run.b;
      hit.count++;
    } else {
      mergedV.push({
        a0: run.a0,
        a1: run.a1,
        posMin: run.pos,
        posMax: run.pos,
        rSum: run.r,
        gSum: run.g,
        bSum: run.b,
        count: 1,
      });
    }
  }

  const vLines: RasterVSegment[] = mergedV
    .filter((m) => m.posMax - m.posMin + 1 <= maxStrokeThickPx + 1)
    .map((m) => ({
      x: ((m.posMin + m.posMax) / 2) * pxToPtX,
      y0: m.a0 * pxToPtY,
      y1: m.a1 * pxToPtY,
      color: rgbHex(m.rSum / m.count, m.gSum / m.count, m.bSum / m.count),
      lineWidth: Math.max(0.5, (m.posMax - m.posMin + 1) * pxToPtX),
    }))
    .filter((v) => {
      // Keep any tall vertical column rule unconditionally; require short vertical rules
      // (like single-row boxes) to connect to at least one horizontal rule so giant heading stems are ignored.
      if (v.y1 - v.y0 >= pageHeightPt * 0.06) return true;
      return hLines.some(
        (hl) =>
          v.x >= hl.x0 - 6 &&
          v.x <= hl.x1 + 6 &&
          (Math.abs(hl.y - v.y0) <= 6 || Math.abs(hl.y - v.y1) <= 6),
      );
    });

  // 3. Detect Shaded Cell & Banner Background Fills inside detected grid intervals
  const fillRects: RasterFillRect[] = [];
  const sampleBoxFillHex = (x0Pt: number, y0Pt: number, x1Pt: number, y1Pt: number): string | null => {
    const px0 = Math.max(0, Math.floor(x0Pt / pxToPtX) + 4);
    const py0 = Math.max(0, Math.floor(y0Pt / pxToPtY) + 4);
    const px1 = Math.min(w - 1, Math.ceil(x1Pt / pxToPtX) - 4);
    const py1 = Math.min(h - 1, Math.ceil(y1Pt / pxToPtY) - 4);
    if (px1 - px0 < 6 || py1 - py0 < 6) return null;

    const stepX = Math.max(2, Math.floor((px1 - px0) / 14));
    const stepY = Math.max(2, Math.floor((py1 - py0) / 8));
    // Quantize to 8-step RGB buckets to find dominant background (robust against dark text ink!)
    const buckets = new Map<string, { cnt: number; rSum: number; gSum: number; bSum: number }>();
    let total = 0;

    for (let py = py0; py <= py1; py += stepY) {
      for (let px = px0; px <= px1; px += stepX) {
        const idx = (py * w + px) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        // Skip very dark text ink unless the entire banner is dark
        total++;
        if (lum < 85) continue;
        const key = `${r >> 3},${g >> 3},${b >> 3}`;
        const cur = buckets.get(key);
        if (cur) {
          cur.cnt++;
          cur.rSum += r;
          cur.gSum += g;
          cur.bSum += b;
        } else {
          buckets.set(key, { cnt: 1, rSum: r, gSum: g, bSum: b });
        }
      }
    }

    if (total < 6) return null;
    let best: { cnt: number; rSum: number; gSum: number; bSum: number } | null = null;
    buckets.forEach((b) => {
      if (!best || b.cnt > best.cnt) best = b;
    });
    if (!best) return null;
    const found = best as { cnt: number; rSum: number; gSum: number; bSum: number };
    if (found.cnt < total * 0.42) return null;
    const avgR = found.rSum / found.cnt;
    const avgG = found.gSum / found.cnt;
    const avgB = found.bSum / found.cnt;
    if (isNearWhiteRgb(avgR, avgG, avgB)) return null;
    return rgbHex(avgR, avgG, avgB);
  };

  if (hLines.length >= 2 && vLines.length >= 2) {
    const xs = clusterSortedNums(vLines.map((v) => v.x), 4.0);
    const ys = clusterSortedNums(hLines.map((hl) => hl.y), 4.0);
    for (let r = 0; r < ys.length - 1; r++) {
      const y0 = ys[r];
      const y1 = ys[r + 1];
      if (y1 - y0 < 8) continue;
      for (let c = 0; c < xs.length - 1; c++) {
        const x0 = xs[c];
        const x1 = xs[c + 1];
        if (x1 - x0 < 14) continue;
        // Only sample cells bounded by at least 2 grid lines around this interval
        const hasTopOrBot = hLines.some(
          (hl) => (Math.abs(hl.y - y0) < 4 || Math.abs(hl.y - y1) < 4) && hl.x0 <= x0 + 6 && hl.x1 >= x1 - 6,
        );
        const hasLeftOrRight = vLines.some(
          (vl) => (Math.abs(vl.x - x0) < 4 || Math.abs(vl.x - x1) < 4) && vl.y0 <= y0 + 6 && vl.y1 >= y1 - 6,
        );
        if (!hasTopOrBot || !hasLeftOrRight) continue;
        const hex = sampleBoxFillHex(x0, y0, x1, y1);
        if (hex) {
          fillRects.push({ x0, y0, x1, y1, color: hex });
        }
      }
    }
  }

  // Also preserve tinted backgrounds on borderless OCR regions (e.g. callouts/highlights)
  for (const r of ocrRegions) {
    if (r.bgHex && r.bgHex.toUpperCase() !== '#FFFFFF' && r.bgHex.toUpperCase() !== '#FEFEFE') {
      const clean = r.bgHex.replace('#', '').toUpperCase();
      if (/^[0-9A-F]{6}$/.test(clean)) {
        fillRects.push({
          x0: r.x * pageWidthPt,
          y0: r.y * pageHeightPt,
          x1: (r.x + r.width) * pageWidthPt,
          y1: (r.y + r.height) * pageHeightPt,
          color: clean,
        });
      }
    }
  }

  // 4. Detect non-text scanned logos/photos/stamps outside OCR text boxes & table grids
  const images: RasterImageRect[] = [];
  if (ocrRegions.length > 0) {
    const gCols = 48;
    const gRows = 64;
    const cellW = w / gCols;
    const cellH = h / gRows;
    const blocked = new Uint8Array(gCols * gRows);

    // Mask OCR text regions
    for (const r of ocrRegions) {
      const c0 = Math.max(0, Math.floor((r.x - 0.012) * gCols));
      const c1 = Math.min(gCols - 1, Math.ceil((r.x + r.width + 0.012) * gCols));
      const r0 = Math.max(0, Math.floor((r.y - 0.012) * gRows));
      const r1 = Math.min(gRows - 1, Math.ceil((r.y + r.height + 0.012) * gRows));
      for (let gy = r0; gy <= r1; gy++) {
        for (let gx = c0; gx <= c1; gx++) blocked[gy * gCols + gx] = 1;
      }
    }

    // Mask detected table/box borders so gridlines aren't mistaken for logos
    for (const hl of hLines) {
      const c0 = Math.max(0, Math.floor((hl.x0 / pageWidthPt) * gCols));
      const c1 = Math.min(gCols - 1, Math.ceil((hl.x1 / pageWidthPt) * gCols));
      const gy = Math.max(0, Math.min(gRows - 1, Math.floor((hl.y / pageHeightPt) * gRows)));
      for (let gx = c0; gx <= c1; gx++) blocked[gy * gCols + gx] = 1;
    }
    for (const vl of vLines) {
      const r0 = Math.max(0, Math.floor((vl.y0 / pageHeightPt) * gRows));
      const r1 = Math.min(gRows - 1, Math.ceil((vl.y1 / pageHeightPt) * gRows));
      const gx = Math.max(0, Math.min(gCols - 1, Math.floor((vl.x / pageWidthPt) * gCols)));
      for (let gy = r0; gy <= r1; gy++) blocked[gy * gCols + gx] = 1;
    }

    const isGraphic = new Uint8Array(gCols * gRows);
    for (let gy = 1; gy < gRows - 1; gy++) {
      for (let gx = 1; gx < gCols - 1; gx++) {
        if (blocked[gy * gCols + gx]) continue;
        let rich = 0;
        let samples = 0;
        const sx0 = Math.floor(gx * cellW);
        const sy0 = Math.floor(gy * cellH);
        const stepX = Math.max(1, Math.floor(cellW / 4));
        const stepY = Math.max(1, Math.floor(cellH / 4));
        for (let py = sy0; py < Math.min(h, sy0 + cellH); py += stepY) {
          for (let px = sx0; px < Math.min(w, sx0 + cellW); px += stepX) {
            const idx = (py * w + px) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            const sat = Math.max(r, g, b) - Math.min(r, g, b);
            if (lum < 190 || sat > 34) rich++;
            samples++;
          }
        }
        if (samples > 0 && rich / samples > 0.26) {
          isGraphic[gy * gCols + gx] = 1;
        }
      }
    }

    const visited = new Uint8Array(gCols * gRows);
    for (let gy = 1; gy < gRows - 1; gy++) {
      for (let gx = 1; gx < gCols - 1; gx++) {
        const start = gy * gCols + gx;
        if (!isGraphic[start] || visited[start]) continue;
        let minX = gx;
        let maxX = gx;
        let minY = gy;
        let maxY = gy;
        let count = 0;
        const q = [start];
        visited[start] = 1;
        while (q.length > 0) {
          const cur = q.pop()!;
          const cx = cur % gCols;
          const cy = Math.floor(cur / gCols);
          count++;
          if (cx < minX) minX = cx;
          if (cx > maxX) maxX = cx;
          if (cy < minY) minY = cy;
          if (cy > maxY) maxY = cy;
          for (const [nx, ny] of [
            [cx - 1, cy],
            [cx + 1, cy],
            [cx, cy - 1],
            [cx, cy + 1],
          ]) {
            if (nx < 1 || nx >= gCols - 1 || ny < 1 || ny >= gRows - 1) continue;
            const ni = ny * gCols + nx;
            if (isGraphic[ni] && !visited[ni]) {
              visited[ni] = 1;
              q.push(ni);
            }
          }
        }
        const x0 = (minX / gCols) * pageWidthPt;
        const y0 = (minY / gRows) * pageHeightPt;
        const x1 = ((maxX + 1) / gCols) * pageWidthPt;
        const y1 = ((maxY + 1) / gRows) * pageHeightPt;
        const boxW = x1 - x0;
        const boxH = y1 - y0;
        if (
          count >= 6 &&
          boxW >= 28 &&
          boxH >= 18 &&
          !(boxW > pageWidthPt * 0.85 && boxH > pageHeightPt * 0.8)
        ) {
          const isTopLogo = y0 < pageHeightPt * 0.22 && boxW < pageWidthPt * 0.45 && boxH < pageHeightPt * 0.16;
          images.push({
            x0,
            y0,
            x1,
            y1,
            kind: isTopLogo ? 'logo' : 'photo',
            label: isTopLogo ? 'Logo' : 'Image',
            isOverlay: isTopLogo,
          });
        }
      }
    }
  }

  // 4B. Offline Chromatic Stamp & Handwritten Ink Signature Detector:
  // Detects colored rubber stamps (purple/blue/violet/red/green seals) & colored pen signatures
  // EVEN WHEN STAMPED DIRECTLY ON TOP OF TABLE GRIDLINES OR BORDERED BOXES!
  {
    const sCols = 48;
    const sRows = 64;
    const sCellW = w / sCols;
    const sCellH = h / sRows;
    const inkGrid = new Uint8Array(sCols * sRows);

    for (let gy = 1; gy < sRows - 1; gy++) {
      for (let gx = 1; gx < sCols - 1; gx++) {
        let chromaticInk = 0;
        let samples = 0;
        const sx0 = Math.floor(gx * sCellW);
        const sy0 = Math.floor(gy * sCellH);
        const stepX = Math.max(1, Math.floor(sCellW / 5));
        const stepY = Math.max(1, Math.floor(sCellH / 5));
        for (let py = sy0; py < Math.min(h, sy0 + sCellH); py += stepY) {
          for (let px = sx0; px < Math.min(w, sx0 + sCellW); px += stepX) {
            const idx = (py * w + px) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const maxC = Math.max(r, g, b);
            const minC = Math.min(r, g, b);
            const sat = maxC - minC;
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            // Saturated stamp/signature ink (purple, blue, violet, red, green) — excludes neutral gray/black printed text & gray table shading
            if (sat >= 26 && lum < 218 && lum > 15) {
              chromaticInk++;
            }
            samples++;
          }
        }
        const ratio = samples > 0 ? chromaticInk / samples : 0;
        // Require non-uniform ink density (stamps & signatures have paper gaps; ignore flat solid tinted fills >= 0.88)
        if (ratio >= 0.08 && ratio <= 0.86) {
          inkGrid[gy * sCols + gx] = 1;
        }
      }
    }

    const sVisited = new Uint8Array(sCols * sRows);
    for (let gy = 1; gy < sRows - 1; gy++) {
      for (let gx = 1; gx < sCols - 1; gx++) {
        const start = gy * sCols + gx;
        if (!inkGrid[start] || sVisited[start]) continue;
        let minX = gx;
        let maxX = gx;
        let minY = gy;
        let maxY = gy;
        let count = 0;
        const q = [start];
        sVisited[start] = 1;
        while (q.length > 0) {
          const cur = q.pop()!;
          const cx = cur % sCols;
          const cy = Math.floor(cur / sCols);
          count++;
          if (cx < minX) minX = cx;
          if (cx > maxX) maxX = cx;
          if (cy < minY) minY = cy;
          if (cy > maxY) maxY = cy;
          // 8-connected (plus 1-cell bridge) so circular rings & pen strokes stay unified
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (dx === 0 && dy === 0) continue;
              const nx = cx + dx;
              const ny = cy + dy;
              if (nx < 1 || nx >= sCols - 1 || ny < 1 || ny >= sRows - 1) continue;
              const ni = ny * sCols + nx;
              if (inkGrid[ni] && !sVisited[ni]) {
                sVisited[ni] = 1;
                q.push(ni);
              }
            }
          }
        }
        const padX = pageWidthPt * 0.008;
        const padY = pageHeightPt * 0.006;
        const x0 = Math.max(0, (minX / sCols) * pageWidthPt - padX);
        const y0 = Math.max(0, (minY / sRows) * pageHeightPt - padY);
        const x1 = Math.min(pageWidthPt, ((maxX + 1) / sCols) * pageWidthPt + padX);
        const y1 = Math.min(pageHeightPt, ((maxY + 1) / sRows) * pageHeightPt + padY);
        const boxW = x1 - x0;
        const boxH = y1 - y0;
        if (
          count >= 5 &&
          boxW >= 26 &&
          boxH >= 18 &&
          boxW <= pageWidthPt * 0.48 &&
          boxH <= pageHeightPt * 0.35
        ) {
          const aspect = boxW / Math.max(1, boxH);
          const isStamp = aspect >= 0.55 && aspect <= 1.85 && boxW >= 36 && boxH >= 32;
          const dup = images.some((ex) => {
            const ox = Math.max(0, Math.min(ex.x1, x1) - Math.max(ex.x0, x0));
            const oy = Math.max(0, Math.min(ex.y1, y1) - Math.max(ex.y0, y0));
            const inter = ox * oy;
            const minArea = Math.min((ex.x1 - ex.x0) * (ex.y1 - ex.y0), boxW * boxH);
            return minArea > 0 && inter / minArea > 0.35;
          });
          if (!dup) {
            images.push({
              x0,
              y0,
              x1,
              y1,
              kind: isStamp ? 'stamp' : 'signature',
              label: isStamp ? 'Stamp / Seal' : 'Signature',
              isOverlay: true,
            });
          }
        }
      }
    }
  }

  // 5. Export vertical column line positions (0..1) so offline OCR never merges text across scanned borders
  const verticalGutterPcts = clusterSortedNums(
    vLines.filter((v) => v.y1 - v.y0 >= pageHeightPt * 0.08).map((v) => v.x / pageWidthPt),
    0.008,
  );

  return {
    hLines,
    vLines,
    fillRects,
    images: images.slice(0, 10),
    verticalGutterPcts,
  };
}

/**
 * Samples the 4 outer margins & corners of a rendered PDF/scanned page canvas to detect
 * whether the document has a tinted page background (e.g., cream, parchment, pastel blue,
 * certificate tint, dark slide background) versus standard white paper (`#FFFFFF`).
 */
export function samplePageBackgroundHex(canvas: HTMLCanvasElement): string {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || canvas.width < 24 || canvas.height < 24) return '#FFFFFF';

  const w = canvas.width;
  const h = canvas.height;
  const data = ctx.getImageData(0, 0, w, h).data;
  const buckets = new Map<string, { count: number; rSum: number; gSum: number; bSum: number }>();

  const addSample = (px: number, py: number) => {
    const x = Math.max(0, Math.min(w - 1, Math.round(px)));
    const y = Math.max(0, Math.min(h - 1, Math.round(py)));
    const idx = (y * w + x) * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const a = data[idx + 3];
    if (a < 180) return;
    const key = `${r >> 3}_${g >> 3}_${b >> 3}`;
    const prev = buckets.get(key);
    if (prev) {
      prev.count++;
      prev.rSum += r;
      prev.gSum += g;
      prev.bSum += b;
    } else {
      buckets.set(key, { count: 1, rSum: r, gSum: g, bSum: b });
    }
  };

  // Sample perimeter bands (2% and 4.5% inset from all 4 edges) + corners
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    addSample(w * t, h * 0.018);
    addSample(w * t, h * 0.982);
    addSample(w * 0.018, h * t);
    addSample(w * 0.982, h * t);
  }
  for (const [fx, fy] of [
    [0.01, 0.01],
    [0.99, 0.01],
    [0.01, 0.99],
    [0.99, 0.99],
    [0.04, 0.04],
    [0.96, 0.04],
    [0.04, 0.96],
    [0.96, 0.96],
  ]) {
    addSample(w * fx, h * fy);
  }

  let best: { count: number; rSum: number; gSum: number; bSum: number } | null = null;
  let total = 0;
  for (const b of buckets.values()) {
    total += b.count;
    if (!best || b.count > best.count) best = b;
  }
  if (!best || total === 0 || best.count / total < 0.35) return '#FFFFFF';

  const r = Math.round(best.rSum / best.count);
  const g = Math.round(best.gSum / best.count);
  const b = Math.round(best.bSum / best.count);
  if (r >= 244 && g >= 244 && b >= 244) return '#FFFFFF';
  return `#${rgbHex(r, g, b)}`;
}

/**
 * Analyzes actual glyph pixels on a scanned/OCR canvas to auto-detect Bold (stroke thickness
 * & ink coverage), Italic (consistent top-to-bottom horizontal slant), and Font Family
 * (Monospace 'Courier', Serif 'Times', or Sans-Serif 'Helvetica') per OCR text region across
 * Indian and World scripts. Complements `sampleRegionColorsFromCanvas` (text color,
 * table-safe background color, and underline).
 */
export function enrichOcrRegionStylesFromCanvas(
  canvas: HTMLCanvasElement,
  regions: DetectedTextRegion[],
): DetectedTextRegion[] {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || canvas.width < 20 || canvas.height < 20 || regions.length === 0) {
    return regions;
  }

  const cw = canvas.width;
  const ch = canvas.height;
  const imgData = ctx.getImageData(0, 0, cw, ch).data;

  const parseHexLum = (hex?: string): number => {
    const clean = (hex || '#FFFFFF').replace('#', '');
    if (clean.length !== 6) return 255;
    const r = parseInt(clean.slice(0, 2), 16) || 255;
    const g = parseInt(clean.slice(2, 4), 16) || 255;
    const b = parseInt(clean.slice(4, 6), 16) || 255;
    return 0.299 * r + 0.587 * g + 0.114 * b;
  };

  // Scripts with a natural horizontal headline bar (shirorekha) where top-band width is not Latin serif flare
  const SHIROREKHA_RE = /[\u0900-\u097F\u0980-\u09FF\u0A00-\u0A7F]/;

  return regions.map((region) => {
    const x0 = Math.max(0, Math.floor(region.x * cw));
    const y0 = Math.max(0, Math.floor(region.y * ch));
    const x1 = Math.min(cw - 1, Math.ceil((region.x + region.width) * cw));
    const y1 = Math.min(ch - 1, Math.ceil((region.y + region.height) * ch));
    const bw = x1 - x0;
    const bh = y1 - y0;

    if (bw < 6 || bh < 6) {
      const fam = region.fontFamily || 'Helvetica';
      return {
        ...region,
        fontFamily: fam,
        cssFont:
          region.cssFont ||
          (hasNonLatinScript(region.text) ? buildWorldCssFontStack(fam, region.text) : undefined),
      };
    }

    const bgLum = parseHexLum(region.bgHex);
    const isDarkBg = bgLum < 120;
    const inkThresh = isDarkBg ? Math.min(210, bgLum + 42) : Math.max(45, bgLum - 42);
    const isInk = (lum: number) => (isDarkBg ? lum > inkThresh : lum < inkThresh);

    // Core glyph vertical band (exclude possible underline or top border)
    const gy0 = Math.max(y0, y0 + Math.floor(bh * 0.12));
    const gy1 = Math.min(y1, y0 + Math.floor(bh * 0.82));
    const coreH = Math.max(1, gy1 - gy0);

    // Measure horizontal ink stroke run-lengths & ink density for Bold detection
    let inkPixels = 0;
    let totalPixels = 0;
    let strokeRunSum = 0;
    let strokeRunCount = 0;

    for (let py = gy0; py <= gy1; py++) {
      let run = 0;
      for (let px = x0; px <= x1; px++) {
        const idx = (py * cw + px) * 4;
        const lum = 0.299 * imgData[idx] + 0.587 * imgData[idx + 1] + 0.114 * imgData[idx + 2];
        totalPixels++;
        if (isInk(lum)) {
          inkPixels++;
          run++;
        } else if (run > 0) {
          // Ignore long horizontal strokes (like dashes or top bars of Indic shirorekha)
          if (run <= bh * 0.55) {
            strokeRunSum += run;
            strokeRunCount++;
          }
          run = 0;
        }
      }
      if (run > 0 && run <= bh * 0.55) {
        strokeRunSum += run;
        strokeRunCount++;
      }
    }

    const inkDensity = inkPixels / Math.max(1, totalPixels);
    const avgStrokePx = strokeRunCount > 0 ? strokeRunSum / strokeRunCount : 0;
    const strokeRatio = avgStrokePx / Math.max(6, bh);
    // Bold glyphs have both thicker stroke width relative to height AND higher ink density
    const detectedBold =
      region.fontSizePt >= 14.5 ||
      (strokeRunCount >= 8 && strokeRatio >= 0.145 && inkDensity >= 0.24) ||
      (strokeRunCount >= 10 && inkDensity >= 0.31);

    // Detect Italic (glyph slant) AND Font Family (Courier monospace / Times serif / Helvetica sans)
    let detectedItalic = Boolean(region.italic);
    let detectedFamily: 'Helvetica' | 'Times' | 'Courier' = region.fontFamily || 'Helvetica';
    const cleanLen = region.text.replace(/\s+/g, '').length;
    const hasShirorekha = SHIROREKHA_RE.test(region.text);

    if (cleanLen >= 4 && bw >= 20 && coreH >= 10) {
      const colHasInk = new Uint8Array(bw + 1);
      for (let px = x0; px <= x1; px++) {
        for (let py = gy0; py <= gy1; py++) {
          const idx = (py * cw + px) * 4;
          const lum = 0.299 * imgData[idx] + 0.587 * imgData[idx + 1] + 0.114 * imgData[idx + 2];
          if (isInk(lum)) {
            colHasInk[px - x0] = 1;
            break;
          }
        }
      }

      const topBandEnd = gy0 + Math.floor(coreH * 0.4);
      const botBandStart = gy0 + Math.floor(coreH * 0.6);
      const serifTopEnd = gy0 + Math.max(2, Math.floor(coreH * 0.22));
      const serifBotStart = gy1 - Math.max(2, Math.floor(coreH * 0.22));
      const midStart = gy0 + Math.floor(coreH * 0.34);
      const midEnd = gy0 + Math.floor(coreH * 0.66);

      let slantSum = 0;
      let glyphCount = 0;
      const glyphCenters: number[] = [];
      const glyphWidths: number[] = [];
      let serifFlareSum = 0;
      let serifSampleCount = 0;

      let c = 0;
      while (c <= bw) {
        if (!colHasInk[c]) {
          c++;
          continue;
        }
        const gs = c;
        while (c <= bw && colHasInk[c]) c++;
        const ge = c - 1;
        const gw = ge - gs + 1;
        if (gw < 3 || gw > bh * 1.4) continue;

        glyphCenters.push((gs + ge) / 2);
        glyphWidths.push(gw);

        let topXSum = 0;
        let topCnt = 0;
        let botXSum = 0;
        let botCnt = 0;
        let endBandInk = 0;
        let endBandRows = 0;
        let midBandInk = 0;
        let midBandRows = 0;

        for (let py = gy0; py <= gy1; py++) {
          let rowInk = 0;
          for (let px = x0 + gs; px <= x0 + ge; px++) {
            const idx = (py * cw + px) * 4;
            const lum = 0.299 * imgData[idx] + 0.587 * imgData[idx + 1] + 0.114 * imgData[idx + 2];
            if (isInk(lum)) {
              rowInk++;
              if (py <= topBandEnd) {
                topXSum += px;
                topCnt++;
              } else if (py >= botBandStart) {
                botXSum += px;
                botCnt++;
              }
            }
          }
          if (py <= serifTopEnd || py >= serifBotStart) {
            if (!hasShirorekha || py >= serifBotStart) {
              endBandInk += rowInk;
              endBandRows++;
            }
          } else if (py >= midStart && py <= midEnd) {
            midBandInk += rowInk;
            midBandRows++;
          }
        }

        if (topCnt >= 3 && botCnt >= 3) {
          const lean = (topXSum / topCnt - botXSum / botCnt) / Math.max(6, coreH);
          slantSum += lean;
          glyphCount++;
        }

        if (gw >= 5 && endBandRows >= 2 && midBandRows >= 3 && midBandInk >= 4) {
          const avgEnd = endBandInk / endBandRows;
          const avgMid = midBandInk / midBandRows;
          if (avgMid > 0.8) {
            serifFlareSum += avgEnd / avgMid;
            serifSampleCount++;
          }
        }
      }

      if (glyphCount >= 4) {
        const avgLean = slantSum / glyphCount;
        detectedItalic = avgLean >= 0.11 && avgLean <= 0.45;
      }

      // Only infer font family from pixels if not already explicitly identified as Times/Courier
      if (detectedFamily === 'Helvetica') {
        // 1. Check Monospace ('Courier'): consistent center-to-center glyph pitch across >= 7 glyphs
        if (glyphCenters.length >= 7 && !hasNonLatinScript(region.text)) {
          const pitches: number[] = [];
          for (let i = 1; i < glyphCenters.length; i++) {
            const p = glyphCenters[i] - glyphCenters[i - 1];
            if (p >= coreH * 0.35 && p <= coreH * 1.15) pitches.push(p);
          }
          if (pitches.length >= 6) {
            const meanP = pitches.reduce((a, b) => a + b, 0) / pitches.length;
            const variance =
              pitches.reduce((acc, p) => acc + (p - meanP) * (p - meanP), 0) / pitches.length;
            const cv = Math.sqrt(variance) / Math.max(1, meanP);
            const meanW = glyphWidths.reduce((a, b) => a + b, 0) / glyphWidths.length;
            const wCv =
              Math.sqrt(
                glyphWidths.reduce((acc, w) => acc + (w - meanW) * (w - meanW), 0) /
                  glyphWidths.length,
              ) / Math.max(1, meanW);
            if (cv < 0.11 && wCv < 0.22 && meanP >= coreH * 0.48) {
              detectedFamily = 'Courier';
            }
          }
        }

        // 2. Check Serif ('Times'): clear terminal flare at top/bottom feet vs stem body
        if (detectedFamily === 'Helvetica' && serifSampleCount >= 5 && coreH >= 13) {
          const avgFlare = serifFlareSum / serifSampleCount;
          if (avgFlare >= 1.28 && avgFlare <= 2.4) {
            detectedFamily = 'Times';
          }
        }
      }
    }

    const cssFont =
      hasNonLatinScript(region.text) || detectedFamily !== 'Helvetica'
        ? buildWorldCssFontStack(detectedFamily, region.text)
        : region.cssFont;

    return {
      ...region,
      fontFamily: detectedFamily,
      cssFont,
      bold: Boolean(region.bold) || detectedBold,
      italic: detectedItalic,
    };
  });
}
