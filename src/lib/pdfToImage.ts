import JSZip from 'jszip';
import type * as pdfjsLib from 'pdfjs-dist';
import { destroyPdfProxy, loadPdfJsDocument, triggerDownload } from './pdfEngine';

export type ImageExportFormat = 'png' | 'jpg' | 'webp' | 'svg';
export type ImageDpiPreset = 150 | 300 | 450 | 600;

export interface ImageFormatMeta {
  id: ImageExportFormat;
  label: string;
  extension: string;
  mimeType: string;
  hint: string;
  supportsQuality: boolean;
  supportsTransparentBg: boolean;
}

export const IMAGE_FORMAT_OPTIONS: ImageFormatMeta[] = [
  {
    id: 'png',
    label: 'PNG',
    extension: 'png',
    mimeType: 'image/png',
    hint: 'Lossless · Sharp text & diagrams',
    supportsQuality: false,
    supportsTransparentBg: true,
  },
  {
    id: 'jpg',
    label: 'JPG',
    extension: 'jpg',
    mimeType: 'image/jpeg',
    hint: 'Compact · Photos & sharing',
    supportsQuality: true,
    supportsTransparentBg: false,
  },
  {
    id: 'webp',
    label: 'WebP',
    extension: 'webp',
    mimeType: 'image/webp',
    hint: 'High-efficiency · Small & crisp',
    supportsQuality: true,
    supportsTransparentBg: true,
  },
  {
    id: 'svg',
    label: 'SVG',
    extension: 'svg',
    mimeType: 'image/svg+xml',
    hint: 'Scalable · Exact print dimensions',
    supportsQuality: false,
    supportsTransparentBg: true,
  },
];

export const IMAGE_DPI_OPTIONS: Array<{
  dpi: ImageDpiPreset;
  label: string;
  hint: string;
}> = [
  { dpi: 150, label: '150 DPI', hint: 'Web & Email' },
  { dpi: 300, label: '300 DPI', hint: 'Print Quality' },
  { dpi: 450, label: '450 DPI', hint: 'Ultra HD' },
  { dpi: 600, label: '600 DPI', hint: 'Archival / Poster' },
];

export interface PdfPageThumb {
  pageNumber: number;
  dataUrl: string;
  widthPt: number;
  heightPt: number;
}

export interface PdfToImageOptions {
  format: ImageExportFormat;
  dpi: ImageDpiPreset;
  /** 0.70 to 1.00 — used for JPG and WebP */
  quality: number;
  /** Keep page background transparent for PNG / WebP / SVG */
  transparentBg: boolean;
}

export interface RenderedImagePage {
  pageNumber: number;
  blob: Blob;
  mimeType: string;
  extension: string;
  widthPx: number;
  heightPx: number;
  widthPt: number;
  heightPt: number;
  effectiveDpi: number;
  fileName: string;
}

export interface BatchExportSummary {
  exportedCount: number;
  widthPx: number;
  heightPx: number;
  effectiveDpi: number;
  totalBytes: number;
  downloadName: string;
  isZip: boolean;
}

// Guard against browser canvas memory limits while allowing full 600 DPI on A4 (~4961 x 7016 = 34.8 MP)
const MAX_CANVAS_SIDE = 8192;
const MAX_CANVAS_PIXELS = 48_000_000;

export function sanitizeBaseName(title: string): string {
  const cleaned = title
    .replace(/\.pdf$/i, '')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
  return cleaned || 'document';
}

export function getFormatMeta(format: ImageExportFormat): ImageFormatMeta {
  return IMAGE_FORMAT_OPTIONS.find((f) => f.id === format) || IMAGE_FORMAT_OPTIONS[0];
}

export function parsePageRange(input: string, totalPages: number): number[] {
  if (!input.trim() || totalPages <= 0) return [];
  const selected = new Set<number>();
  const tokens = input.split(/[,\s;]+/).filter(Boolean);
  for (const token of tokens) {
    const rangeMatch = token.match(/^(\d+)\s*[-–]\s*(\d+)$/);
    if (rangeMatch) {
      let start = parseInt(rangeMatch[1], 10);
      let end = parseInt(rangeMatch[2], 10);
      if (start > end) [start, end] = [end, start];
      start = Math.max(1, Math.min(totalPages, start));
      end = Math.max(1, Math.min(totalPages, end));
      for (let p = start; p <= end; p++) selected.add(p);
    } else if (/^\d+$/.test(token)) {
      const p = parseInt(token, 10);
      if (p >= 1 && p <= totalPages) selected.add(p);
    }
  }
  return Array.from(selected).sort((a, b) => a - b);
}

export function estimatePixelDimensions(
  widthPt: number,
  heightPt: number,
  dpi: ImageDpiPreset,
): { widthPx: number; heightPx: number; effectiveDpi: number } {
  const rawScale = dpi / 72;
  let scale = rawScale;
  const maxDim = Math.max(widthPt, heightPt, 1);
  if (maxDim * scale > MAX_CANVAS_SIDE) {
    scale = MAX_CANVAS_SIDE / maxDim;
  }
  const area = Math.max(1, widthPt * heightPt);
  if (area * scale * scale > MAX_CANVAS_PIXELS) {
    scale = Math.sqrt(MAX_CANVAS_PIXELS / area);
  }
  return {
    widthPx: Math.max(1, Math.round(widthPt * scale)),
    heightPx: Math.max(1, Math.round(heightPt * scale)),
    effectiveDpi: Math.round(scale * 72),
  };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number,
): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        try {
          const dataUrl = canvas.toDataURL(mimeType, quality);
          const [header, b64] = dataUrl.split(',');
          const detectedMime = header.match(/data:([^;]+)/)?.[1] || mimeType;
          const bin = atob(b64 || '');
          const arr = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          resolve(new Blob([arr], { type: detectedMime }));
        } catch (err) {
          reject(err instanceof Error ? err : new Error('Failed to encode image from canvas.'));
        }
      },
      mimeType,
      quality,
    );
  });
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to encode SVG image payload.'));
    reader.readAsDataURL(blob);
  });
}

export async function renderPdfPageThumbnails(
  bytes: Uint8Array,
  onThumb: (thumb: PdfPageThumb, totalPages: number) => void,
  signal?: AbortSignal,
): Promise<number> {
  const pdfDoc = await loadPdfJsDocument(bytes);
  const totalPages = pdfDoc.numPages;
  try {
    for (let p = 1; p <= totalPages; p++) {
      if (signal?.aborted) break;
      const page = await pdfDoc.getPage(p);
      const vp1 = page.getViewport({ scale: 1.0 });
      const thumbScale = Math.min(0.42, 260 / Math.max(vp1.width, vp1.height, 1));
      const vp = page.getViewport({ scale: Math.max(0.15, thumbScale) });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(vp.width));
      canvas.height = Math.max(1, Math.floor(vp.height));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
      }
      const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
      canvas.width = 0;
      canvas.height = 0;

      if (!signal?.aborted) {
        onThumb(
          {
            pageNumber: p,
            dataUrl,
            widthPt: vp1.width,
            heightPt: vp1.height,
          },
          totalPages,
        );
      }
    }
    return totalPages;
  } finally {
    await destroyPdfProxy(pdfDoc);
  }
}

async function renderPageFromProxy(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  options: PdfToImageOptions,
  baseName: string,
  padDigits: number,
): Promise<RenderedImagePage> {
  const safePage = Math.max(1, Math.min(pdfDoc.numPages, pageNumber));
  const page = await pdfDoc.getPage(safePage);
  const vp1 = page.getViewport({ scale: 1.0 });
  const { widthPx, heightPx, effectiveDpi } = estimatePixelDimensions(
    vp1.width,
    vp1.height,
    options.dpi,
  );
  const effectiveScale = effectiveDpi / 72;
  const vp = page.getViewport({ scale: effectiveScale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(vp.width));
  canvas.height = Math.max(1, Math.round(vp.height));
  const ctx = canvas.getContext('2d', { alpha: options.transparentBg && options.format !== 'jpg' });
  if (!ctx) {
    throw new Error('Browser canvas context is unavailable. Try a lower DPI preset.');
  }

  const meta = getFormatMeta(options.format);
  const useTransparent = options.transparentBg && meta.supportsTransparentBg;

  if (!useTransparent) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  } else {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  await page.render({
    canvasContext: ctx,
    viewport: vp,
    canvas,
    intent: 'print',
    ...(useTransparent ? { background: 'rgba(0,0,0,0)' } : {}),
  }).promise;

  const padded = String(safePage).padStart(padDigits, '0');
  const fileName = `${baseName}-page-${padded}.${meta.extension}`;

  let blob: Blob;
  let finalMime = meta.mimeType;

  if (options.format === 'svg') {
    const pngBlob = await canvasToBlob(canvas, 'image/png');
    const pngBase64 = await blobToBase64(pngBlob);
    const wPt = Number(vp1.width.toFixed(2));
    const hPt = Number(vp1.height.toFixed(2));
    const bgRect = useTransparent
      ? ''
      : `<rect width="${wPt}" height="${hPt}" fill="#FFFFFF"/>`;
    const svgXml = [
      `<?xml version="1.0" encoding="UTF-8"?>`,
      `<svg xmlns="http://www.w3.org/2000/svg" width="${wPt}pt" height="${hPt}pt" viewBox="0 0 ${wPt} ${hPt}" shape-rendering="geometricPrecision">`,
      `  <title>${baseName} - Page ${safePage} (${effectiveDpi} DPI)</title>`,
      bgRect ? `  ${bgRect}` : '',
      `  <image x="0" y="0" width="${wPt}" height="${hPt}" preserveAspectRatio="none" href="data:image/png;base64,${pngBase64}" />`,
      `</svg>`,
    ]
      .filter(Boolean)
      .join('\n');
    blob = new Blob([svgXml], { type: 'image/svg+xml;charset=utf-8' });
    finalMime = 'image/svg+xml';
  } else {
    const q = meta.supportsQuality ? Math.max(0.5, Math.min(1, options.quality)) : undefined;
    blob = await canvasToBlob(canvas, meta.mimeType, q);
    finalMime = blob.type || meta.mimeType;
  }

  // Free backing store immediately so high-DPI multi-page exports stay lean on RAM
  canvas.width = 0;
  canvas.height = 0;

  return {
    pageNumber: safePage,
    blob,
    mimeType: finalMime,
    extension: meta.extension,
    widthPx,
    heightPx,
    widthPt: vp1.width,
    heightPt: vp1.height,
    effectiveDpi,
    fileName,
  };
}

export async function renderSinglePageHighRes(
  bytes: Uint8Array,
  pageNumber: number,
  options: PdfToImageOptions,
  docTitle: string,
): Promise<RenderedImagePage> {
  const pdfDoc = await loadPdfJsDocument(bytes);
  try {
    const baseName = sanitizeBaseName(docTitle);
    const padDigits = String(pdfDoc.numPages).length;
    return await renderPageFromProxy(pdfDoc, pageNumber, options, baseName, Math.max(2, padDigits));
  } finally {
    await destroyPdfProxy(pdfDoc);
  }
}

export async function exportPdfPagesToImages(
  bytes: Uint8Array,
  pageNumbers: number[],
  options: PdfToImageOptions,
  docTitle: string,
  onProgress?: (current: number, total: number, message: string) => void,
  signal?: AbortSignal,
): Promise<BatchExportSummary> {
  const uniquePages = Array.from(new Set(pageNumbers)).sort((a, b) => a - b);
  if (uniquePages.length === 0) {
    throw new Error('Select at least one page to convert.');
  }

  const pdfDoc = await loadPdfJsDocument(bytes);
  try {
    const validPages = uniquePages.filter((p) => p >= 1 && p <= pdfDoc.numPages);
    if (validPages.length === 0) {
      throw new Error('Selected page numbers are out of range for this PDF.');
    }

    const baseName = sanitizeBaseName(docTitle);
    const padDigits = Math.max(2, String(pdfDoc.numPages).length);
    const meta = getFormatMeta(options.format);

    if (validPages.length === 1) {
      onProgress?.(1, 1, `Rendering page ${validPages[0]} at ${options.dpi} DPI (${meta.label})...`);
      const rendered = await renderPageFromProxy(pdfDoc, validPages[0], options, baseName, padDigits);
      if (signal?.aborted) {
        throw new Error('Export cancelled.');
      }
      triggerDownload(rendered.blob, rendered.fileName, rendered.mimeType);
      return {
        exportedCount: 1,
        widthPx: rendered.widthPx,
        heightPx: rendered.heightPx,
        effectiveDpi: rendered.effectiveDpi,
        totalBytes: rendered.blob.size,
        downloadName: rendered.fileName,
        isZip: false,
      };
    }

    const zip = new JSZip();
    const compression = options.format === 'svg' ? 'DEFLATE' : 'STORE';
    let lastWidthPx = 0;
    let lastHeightPx = 0;
    let lastDpi: number = options.dpi;

    for (let i = 0; i < validPages.length; i++) {
      if (signal?.aborted) {
        throw new Error('Export cancelled.');
      }
      const p = validPages[i];
      onProgress?.(
        i + 1,
        validPages.length,
        `Rendering page ${p} (${i + 1}/${validPages.length}) at ${options.dpi} DPI ${meta.label}...`,
      );
      const rendered = await renderPageFromProxy(pdfDoc, p, options, baseName, padDigits);
      lastWidthPx = rendered.widthPx;
      lastHeightPx = rendered.heightPx;
      lastDpi = rendered.effectiveDpi;
      zip.file(rendered.fileName, rendered.blob, { compression });
    }

    if (signal?.aborted) {
      throw new Error('Export cancelled.');
    }

    onProgress?.(validPages.length, validPages.length, `Packaging ${validPages.length} images into ZIP...`);
    const zipBlob = await zip.generateAsync({
      type: 'blob',
      compression,
      compressionOptions: compression === 'DEFLATE' ? { level: 6 } : undefined,
    });
    const zipName = `${baseName}-${options.dpi}dpi-${meta.extension}.zip`;
    triggerDownload(zipBlob, zipName, 'application/zip');

    return {
      exportedCount: validPages.length,
      widthPx: lastWidthPx,
      heightPx: lastHeightPx,
      effectiveDpi: lastDpi,
      totalBytes: zipBlob.size,
      downloadName: zipName,
      isZip: true,
    };
  } finally {
    await destroyPdfProxy(pdfDoc);
  }
}
