import type { ScanFilter } from '../types/docflow';

export interface QuadCorners {
  topLeft: { x: number; y: number }; // 0..100 percentages
  topRight: { x: number; y: number };
  bottomRight: { x: number; y: number };
  bottomLeft: { x: number; y: number };
}

export function defaultCorners(): QuadCorners {
  return {
    topLeft: { x: 6, y: 6 },
    topRight: { x: 94, y: 6 },
    bottomRight: { x: 94, y: 94 },
    bottomLeft: { x: 6, y: 94 },
  };
}

/**
 * Deterministic Sobel edge-energy 4-corner quad detector — runs 100% free & offline in ~15ms.
 * Finds actual tilted paper corners using extreme diagonal projections (x+y, x-y).
 */
export function autoDetectEdgesLocal(img: HTMLImageElement): QuadCorners {
  const w = 180;
  const h = Math.max(90, Math.round((img.naturalHeight / Math.max(1, img.naturalWidth)) * w));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return defaultCorners();
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;

  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const idx = i * 4;
    gray[i] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
  }

  let tl = { x: w * 0.06, y: h * 0.06, score: Infinity };
  let tr = { x: w * 0.94, y: h * 0.06, score: -Infinity };
  let br = { x: w * 0.94, y: h * 0.94, score: -Infinity };
  let bl = { x: w * 0.06, y: h * 0.94, score: Infinity };
  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;
  let hits = 0;

  for (let y = 3; y < h - 3; y++) {
    for (let x = 3; x < w - 3; x++) {
      const gx = Math.abs(gray[y * w + (x + 1)] - gray[y * w + (x - 1)]);
      const gy = Math.abs(gray[(y + 1) * w + x] - gray[(y - 1) * w + x]);
      if (gx + gy > 46) {
        hits++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;

        const sum = x + y;
        const diff = x - y;
        if (sum < tl.score) tl = { x, y, score: sum };
        if (diff > tr.score) tr = { x, y, score: diff };
        if (sum > br.score) br = { x, y, score: sum };
        if (diff < bl.score) bl = { x, y, score: diff };
      }
    }
  }

  if (hits < 30 || maxX - minX < w * 0.25 || maxY - minY < h * 0.25) {
    return defaultCorners();
  }

  const clampPct = (val: number, min: number, max: number) =>
    Math.max(min, Math.min(max, val));

  return {
    topLeft: {
      x: clampPct((tl.x / w) * 100, 1, 45),
      y: clampPct((tl.y / h) * 100, 1, 45),
    },
    topRight: {
      x: clampPct((tr.x / w) * 100, 55, 99),
      y: clampPct((tr.y / h) * 100, 1, 45),
    },
    bottomRight: {
      x: clampPct((br.x / w) * 100, 55, 99),
      y: clampPct((br.y / h) * 100, 55, 99),
    },
    bottomLeft: {
      x: clampPct((bl.x / w) * 100, 1, 45),
      y: clampPct((bl.y / h) * 100, 55, 99),
    },
  };
}

export async function detectCornersWithAi(_imageDataUrl: string, img: HTMLImageElement): Promise<QuadCorners> {
  return autoDetectEdgesLocal(img);
}

/**
 * Solves an 8x8 linear system to compute the 3x3 homography mapping
 * destination (0..dstW, 0..dstH) -> source pixel coordinates.
 */
function solveHomography(
  dstPts: Array<[number, number]>,
  srcPts: Array<[number, number]>,
): number[] {
  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const [x, y] = dstPts[i];
    const [u, v] = srcPts[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }

  // Gaussian elimination with partial pivoting
  const n = 8;
  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(A[r][col]) > Math.abs(A[pivotRow][col])) {
        pivotRow = r;
      }
    }
    [A[col], A[pivotRow]] = [A[pivotRow], A[col]];
    [b[col], b[pivotRow]] = [b[pivotRow], b[col]];

    const div = A[col][col] || 1e-9;
    for (let j = col; j < n; j++) A[col][j] /= div;
    b[col] /= div;

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = A[r][col];
      for (let j = col; j < n; j++) A[r][j] -= factor * A[col][j];
      b[r] -= factor * b[col];
    }
  }

  return [...b, 1];
}

export function perspectiveWarpToA4(
  img: HTMLImageElement,
  corners: QuadCorners,
  filter: ScanFilter,
  orientation: 'auto' | 'portrait' | 'landscape' = 'auto',
): string {
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = img.naturalWidth;
  srcCanvas.height = img.naturalHeight;
  const srcCtx = srcCanvas.getContext('2d');
  if (!srcCtx) return '';
  srcCtx.drawImage(img, 0, 0);
  const srcData = srcCtx.getImageData(0, 0, srcCanvas.width, srcCanvas.height);
  const sp = srcData.data;
  const sw = srcCanvas.width;
  const sh = srcCanvas.height;

  const srcPts: Array<[number, number]> = [
    [(corners.topLeft.x / 100) * sw, (corners.topLeft.y / 100) * sh],
    [(corners.topRight.x / 100) * sw, (corners.topRight.y / 100) * sh],
    [(corners.bottomRight.x / 100) * sw, (corners.bottomRight.y / 100) * sh],
    [(corners.bottomLeft.x / 100) * sw, (corners.bottomLeft.y / 100) * sh],
  ];

  // Determine whether the cropped document quad is wider than tall (landscape A4 vs portrait A4)
  const topW = Math.hypot(srcPts[1][0] - srcPts[0][0], srcPts[1][1] - srcPts[0][1]);
  const botW = Math.hypot(srcPts[2][0] - srcPts[3][0], srcPts[2][1] - srcPts[3][1]);
  const leftH = Math.hypot(srcPts[3][0] - srcPts[0][0], srcPts[3][1] - srcPts[0][1]);
  const rightH = Math.hypot(srcPts[2][0] - srcPts[1][0], srcPts[2][1] - srcPts[1][1]);
  const avgW = (topW + botW) / 2;
  const avgH = (leftH + rightH) / 2;

  const isLandscape =
    orientation === 'landscape'
      ? true
      : orientation === 'portrait'
        ? false
        : avgW > avgH * 1.05;

  // Crisp A4 output resolution (150 DPI equivalent: 1240x1754 portrait or 1754x1240 landscape)
  const dstW = isLandscape ? 1754 : 1240;
  const dstH = isLandscape ? 1240 : 1754;
  const dstPts: Array<[number, number]> = [
    [0, 0],
    [dstW - 1, 0],
    [dstW - 1, dstH - 1],
    [0, dstH - 1],
  ];

  const H = solveHomography(dstPts, srcPts);

  const dstCanvas = document.createElement('canvas');
  dstCanvas.width = dstW;
  dstCanvas.height = dstH;
  const dstCtx = dstCanvas.getContext('2d');
  if (!dstCtx) return '';
  const outImg = dstCtx.createImageData(dstW, dstH);
  const dp = outImg.data;

  for (let y = 0; y < dstH; y++) {
    for (let x = 0; x < dstW; x++) {
      const denom = H[6] * x + H[7] * y + H[8];
      const u = (H[0] * x + H[1] * y + H[2]) / denom;
      const v = (H[3] * x + H[4] * y + H[5]) / denom;

      const x0 = Math.max(0, Math.min(sw - 2, Math.floor(u)));
      const y0 = Math.max(0, Math.min(sh - 2, Math.floor(v)));
      const dx = Math.max(0, Math.min(1, u - x0));
      const dy = Math.max(0, Math.min(1, v - y0));

      const i00 = (y0 * sw + x0) * 4;
      const i10 = (y0 * sw + (x0 + 1)) * 4;
      const i01 = ((y0 + 1) * sw + x0) * 4;
      const i11 = ((y0 + 1) * sw + (x0 + 1)) * 4;

      const w00 = (1 - dx) * (1 - dy);
      const w10 = dx * (1 - dy);
      const w01 = (1 - dx) * dy;
      const w11 = dx * dy;

      let r = sp[i00] * w00 + sp[i10] * w10 + sp[i01] * w01 + sp[i11] * w11;
      let g = sp[i00 + 1] * w00 + sp[i10 + 1] * w10 + sp[i01 + 1] * w01 + sp[i11 + 1] * w11;
      let b = sp[i00 + 2] * w00 + sp[i10 + 2] * w10 + sp[i01 + 2] * w01 + sp[i11 + 2] * w11;

      if (filter === 'flat') {
        // Paper illumination flattening & crisp contrast
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const boost = lum > 155 ? 255 / Math.max(lum, 1) : 1.08;
        r = Math.min(255, Math.max(0, (r - 18) * 1.16 * Math.min(1.45, boost)));
        g = Math.min(255, Math.max(0, (g - 18) * 1.16 * Math.min(1.45, boost)));
        b = Math.min(255, Math.max(0, (b - 18) * 1.16 * Math.min(1.45, boost)));
      } else if (filter === 'color') {
        const avg = (r + g + b) / 3;
        r = Math.min(255, Math.max(0, avg + (r - avg) * 1.32) * 1.06);
        g = Math.min(255, Math.max(0, avg + (g - avg) * 1.32) * 1.06);
        b = Math.min(255, Math.max(0, avg + (b - avg) * 1.32) * 1.06);
      } else if (filter === 'bw') {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const ink = lum > 142 ? 255 : lum < 95 ? 15 : (lum - 95) * (240 / 47);
        r = g = b = ink;
      }

      const outIdx = (y * dstW + x) * 4;
      dp[outIdx] = r;
      dp[outIdx + 1] = g;
      dp[outIdx + 2] = b;
      dp[outIdx + 3] = 255;
    }
  }

  dstCtx.putImageData(outImg, 0, 0);
  return dstCanvas.toDataURL('image/jpeg', 0.9);
}
