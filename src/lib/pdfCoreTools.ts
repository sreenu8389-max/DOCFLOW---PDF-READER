import * as pdfjsLib from 'pdfjs-dist';
import {
  PDFArray,
  PDFBool,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFString,
  StandardFonts,
  degrees,
  rgb,
} from 'pdf-lib';
import {
  destroyPdfProxy,
  loadPdfJsDocument,
  loadReadablePdfDocument,
  saveAsPdf20,
} from './pdfEngine';
import { isPdfEncrypted, stripLeadingPdfJunk } from './pdfSecurity';
import { drawUnicodeSafeLine } from './pdfUnicodeDraw';
import { hasNonWinAnsiChars } from './ocrLanguages';

export interface ParsedRgb {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb01(hex: string, fallback: ParsedRgb = { r: 0.12, g: 0.16, b: 0.23 }): ParsedRgb {
  const clean = (hex || '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return {
      r: parseInt(clean.slice(0, 2), 16) / 255,
      g: parseInt(clean.slice(2, 4), 16) / 255,
      b: parseInt(clean.slice(4, 6), 16) / 255,
    };
  }
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return {
      r: parseInt(clean[0] + clean[0], 16) / 255,
      g: parseInt(clean[1] + clean[1], 16) / 255,
      b: parseInt(clean[2] + clean[2], 16) / 255,
    };
  }
  return fallback;
}

function sanitizeWinAnsi(text: string): string {
  return (text || '')
    .replace(/\r\n/g, '\n')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '?');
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
 * Parses a human page range specification into sorted 0-based page indices.
 * Supports: "all" / "", "odd", "even", "1-3, 5, 7-9".
 */
export function parsePageRange(spec: string | undefined, totalPages: number): number[] {
  if (totalPages <= 0) return [];
  const trimmed = (spec || '').trim().toLowerCase();
  if (!trimmed || trimmed === 'all') {
    return Array.from({ length: totalPages }, (_, i) => i);
  }
  if (trimmed === 'odd') {
    return Array.from({ length: totalPages }, (_, i) => i).filter((i) => (i + 1) % 2 === 1);
  }
  if (trimmed === 'even') {
    return Array.from({ length: totalPages }, (_, i) => i).filter((i) => (i + 1) % 2 === 0);
  }

  const out = new Set<number>();
  const tokens = trimmed.split(/[,;\s]+/).filter(Boolean);
  for (const token of tokens) {
    const rangeMatch = token.match(/^(\d+)-(\d+)$/);
    if (rangeMatch) {
      const a = Math.max(1, Math.min(totalPages, parseInt(rangeMatch[1], 10)));
      const b = Math.max(1, Math.min(totalPages, parseInt(rangeMatch[2], 10)));
      const start = Math.min(a, b);
      const end = Math.max(a, b);
      for (let p = start; p <= end; p++) out.add(p - 1);
      continue;
    }
    const single = parseInt(token, 10);
    if (Number.isFinite(single) && single >= 1 && single <= totalPages) {
      out.add(single - 1);
    }
  }
  return Array.from(out).sort((a, b) => a - b);
}

// ============================================================================
// 1. ADD PAGE NUMBERS
// ============================================================================
export type PageNumberPosition =
  | 'bottom-center'
  | 'bottom-right'
  | 'bottom-left'
  | 'top-center'
  | 'top-right'
  | 'top-left';

export type PageNumberFormat = 'number' | 'x-of-n' | 'page-x-of-n' | 'dash-x-dash';

export interface PageNumbersOptions {
  position: PageNumberPosition;
  format: PageNumberFormat;
  startPage?: number; // 1-based page where numbering begins (default 1)
  startNumber?: number; // starting displayed number (default 1)
  fontSize?: number; // 8..28 pt (default 11)
  marginPt?: number; // distance from page edge (default 28)
  colorHex?: string; // default #334155
  pageRange?: string; // default "all"
  password?: string;
}

export async function addPageNumbersToPdf(
  bytes: Uint8Array,
  options: PageNumbersOptions,
): Promise<Uint8Array> {
  const pdfDoc = await loadReadablePdfDocument(bytes, options.password || '');
  const pages = pdfDoc.getPages();
  const totalPages = pages.length;
  if (totalPages === 0) {
    throw new Error('The PDF has no pages to number.');
  }

  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontSize = Math.max(7, Math.min(32, options.fontSize ?? 11));
  const marginPt = Math.max(10, Math.min(120, options.marginPt ?? 28));
  const startPageIdx = Math.max(0, (options.startPage ?? 1) - 1);
  const startNumber = options.startNumber ?? 1;
  const color = hexToRgb01(options.colorHex || '#334155');
  const selectedIndices = new Set(parsePageRange(options.pageRange, totalPages));

  const numberedTotal = Math.max(1, totalPages - startPageIdx + (startNumber - 1));

  for (let i = 0; i < totalPages; i++) {
    if (i < startPageIdx || !selectedIndices.has(i)) continue;
    const page = pages[i];
    const displayNum = startNumber + (i - startPageIdx);
    let label = String(displayNum);
    if (options.format === 'x-of-n') {
      label = `${displayNum} / ${numberedTotal}`;
    } else if (options.format === 'page-x-of-n') {
      label = `Page ${displayNum} of ${numberedTotal}`;
    } else if (options.format === 'dash-x-dash') {
      label = `- ${displayNum} -`;
    }

    const crop = page.getCropBox();
    const textWidth = font.widthOfTextAtSize(label, fontSize);
    const isTop = options.position.startsWith('top-');
    const isLeft = options.position.endsWith('-left');
    const isRight = options.position.endsWith('-right');

    let x = crop.x + (crop.width - textWidth) / 2;
    if (isLeft) x = crop.x + marginPt;
    if (isRight) x = crop.x + crop.width - marginPt - textWidth;

    const y = isTop
      ? crop.y + crop.height - marginPt - fontSize * 0.8
      : crop.y + marginPt;

    page.drawText(label, {
      x: Math.max(crop.x + 6, Math.min(crop.x + crop.width - textWidth - 6, x)),
      y: Math.max(crop.y + 6, Math.min(crop.y + crop.height - fontSize - 6, y)),
      size: fontSize,
      font,
      color: rgb(color.r, color.g, color.b),
    });
  }

  return saveAsPdf20(pdfDoc);
}

// ============================================================================
// 2. ADD WATERMARK (Text or Image, Single or Tiled Grid, Full World Unicode)
// ============================================================================
export interface WatermarkOptions {
  mode: 'text' | 'image';
  text?: string;
  imageDataUrl?: string;
  opacity?: number; // 0.05..1 (default 0.22)
  angleDeg?: number; // -180..180 (default 45)
  fontSize?: number; // 12..140 (default 48)
  colorHex?: string; // default #64748B
  tiled?: boolean; // single center vs repeating grid
  scaleRatio?: number; // for image watermark (0.1..0.9, default 0.35)
  pageRange?: string;
  password?: string;
}

function dataUrlToUint8Array(dataUrl: string): { bytes: Uint8Array; isPng: boolean } {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    throw new Error('Invalid image format for watermark. Please choose a PNG or JPEG image.');
  }
  const mime = match[1].toLowerCase();
  const b64 = match[2];
  const binary =
    typeof atob === 'function'
      ? atob(b64)
      : Buffer.from(b64, 'base64').toString('binary');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return { bytes, isPng: mime.includes('png') };
}

export async function addWatermarkToPdf(
  bytes: Uint8Array,
  options: WatermarkOptions,
): Promise<Uint8Array> {
  const pdfDoc = await loadReadablePdfDocument(bytes, options.password || '');
  const pages = pdfDoc.getPages();
  const selected = new Set(parsePageRange(options.pageRange, pages.length));
  if (selected.size === 0) {
    throw new Error('No pages matched the specified page range.');
  }

  const opacity = Math.max(0.04, Math.min(1, options.opacity ?? 0.22));
  const angleDeg = Number.isFinite(options.angleDeg) ? Number(options.angleDeg) : 45;
  const rad = (angleDeg * Math.PI) / 180;

  if (options.mode === 'image') {
    if (!options.imageDataUrl) {
      throw new Error('Please upload a PNG or JPEG image for the watermark.');
    }
    const { bytes: imgBytes, isPng } = dataUrlToUint8Array(options.imageDataUrl);
    const embedded = isPng
      ? await pdfDoc.embedPng(imgBytes)
      : await pdfDoc.embedJpg(imgBytes);
    const scaleRatio = Math.max(0.08, Math.min(0.92, options.scaleRatio ?? 0.35));

    for (let i = 0; i < pages.length; i++) {
      if (!selected.has(i)) continue;
      const page = pages[i];
      const crop = page.getCropBox();
      const targetW = crop.width * (options.tiled ? Math.min(0.24, scaleRatio) : scaleRatio);
      const targetH = (embedded.height / Math.max(1, embedded.width)) * targetW;

      if (options.tiled) {
        const cols = 3;
        const rows = 4;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const cx = crop.x + ((c + 0.5) / cols) * crop.width;
            const cy = crop.y + ((r + 0.5) / rows) * crop.height;
            const dx = (-targetW / 2) * Math.cos(rad) - (-targetH / 2) * Math.sin(rad);
            const dy = (-targetW / 2) * Math.sin(rad) + (-targetH / 2) * Math.cos(rad);
            page.drawImage(embedded, {
              x: cx + dx,
              y: cy + dy,
              width: targetW,
              height: targetH,
              rotate: degrees(angleDeg),
              opacity,
            });
          }
        }
      } else {
        const cx = crop.x + crop.width / 2;
        const cy = crop.y + crop.height / 2;
        const dx = (-targetW / 2) * Math.cos(rad) - (-targetH / 2) * Math.sin(rad);
        const dy = (-targetW / 2) * Math.sin(rad) + (-targetH / 2) * Math.cos(rad);
        page.drawImage(embedded, {
          x: cx + dx,
          y: cy + dy,
          width: targetW,
          height: targetH,
          rotate: degrees(angleDeg),
          opacity,
        });
      }
    }
  } else {
    const rawLabel = (options.text || 'CONFIDENTIAL').trim() || 'CONFIDENTIAL';
    const isUnicode = hasNonWinAnsiChars(rawLabel);
    const label = isUnicode ? rawLabel : sanitizeWinAnsi(rawLabel);
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontSize = Math.max(10, Math.min(140, options.fontSize ?? 48));
    const color = hexToRgb01(options.colorHex || '#64748B');
    const textW = isUnicode ? label.length * fontSize * 0.65 : font.widthOfTextAtSize(label, fontSize);
    const textH = fontSize * 0.72;

    for (let i = 0; i < pages.length; i++) {
      if (!selected.has(i)) continue;
      const page = pages[i];
      const crop = page.getCropBox();

      if (options.tiled) {
        const tileSize = Math.max(12, Math.min(36, fontSize * 0.52));
        const tileW = isUnicode ? label.length * tileSize * 0.65 : font.widthOfTextAtSize(label, tileSize);
        const tileH = tileSize * 0.72;
        const stepX = Math.max(tileW + 52, crop.width / 3);
        const stepY = Math.max(tileSize * 3.8, crop.height / 4);
        for (let cy = crop.y + stepY * 0.45; cy < crop.y + crop.height; cy += stepY) {
          for (let cx = crop.x + stepX * 0.45; cx < crop.x + crop.width; cx += stepX) {
            if (isUnicode) {
              await drawUnicodeSafeLine(pdfDoc, page, label, {
                x: cx,
                y: cy,
                size: tileSize,
                font,
                color,
                bold: true,
                opacity,
                rotateDeg: angleDeg,
              });
            } else {
              const dx = (-tileW / 2) * Math.cos(rad) - (-tileH / 2) * Math.sin(rad);
              const dy = (-tileW / 2) * Math.sin(rad) + (-tileH / 2) * Math.cos(rad);
              page.drawText(label, {
                x: cx + dx,
                y: cy + dy,
                size: tileSize,
                font,
                color: rgb(color.r, color.g, color.b),
                rotate: degrees(angleDeg),
                opacity,
              });
            }
          }
        }
      } else {
        const cx = crop.x + crop.width / 2;
        const cy = crop.y + crop.height / 2;
        if (isUnicode) {
          await drawUnicodeSafeLine(pdfDoc, page, label, {
            x: cx,
            y: cy,
            size: fontSize,
            font,
            color,
            bold: true,
            opacity,
            rotateDeg: angleDeg,
          });
        } else {
          const dx = (-textW / 2) * Math.cos(rad) - (-textH / 2) * Math.sin(rad);
          const dy = (-textW / 2) * Math.sin(rad) + (-textH / 2) * Math.cos(rad);
          page.drawText(label, {
            x: cx + dx,
            y: cy + dy,
            size: fontSize,
            font,
            color: rgb(color.r, color.g, color.b),
            rotate: degrees(angleDeg),
            opacity,
          });
        }
      }
    }
  }

  return saveAsPdf20(pdfDoc);
}

// ============================================================================
// 3. CROP PDF
// ============================================================================
export interface CropPdfOptions {
  top: number;
  right: number;
  bottom: number;
  left: number;
  unit?: 'pt' | 'mm' | 'in';
  pageRange?: string;
  password?: string;
}

function toPoints(value: number, unit: 'pt' | 'mm' | 'in'): number {
  const v = Math.max(0, Number.isFinite(value) ? value : 0);
  if (unit === 'mm') return (v * 72) / 25.4;
  if (unit === 'in') return v * 72;
  return v;
}

export async function cropPdfPages(
  bytes: Uint8Array,
  options: CropPdfOptions,
): Promise<Uint8Array> {
  const pdfDoc = await loadReadablePdfDocument(bytes, options.password || '');
  const pages = pdfDoc.getPages();
  const selected = new Set(parsePageRange(options.pageRange, pages.length));
  if (selected.size === 0) {
    throw new Error('No pages matched the specified page range.');
  }

  const unit = options.unit || 'pt';
  const topPt = toPoints(options.top, unit);
  const rightPt = toPoints(options.right, unit);
  const bottomPt = toPoints(options.bottom, unit);
  const leftPt = toPoints(options.left, unit);

  for (let i = 0; i < pages.length; i++) {
    if (!selected.has(i)) continue;
    const page = pages[i];
    const box = page.getCropBox();
    const rot = ((page.getRotation().angle % 360) + 360) % 360;

    // Map visual top/right/bottom/left margins into unrotated PDF coordinate margins
    let mLeft = leftPt;
    let mRight = rightPt;
    let mTop = topPt;
    let mBottom = bottomPt;

    if (rot === 90) {
      mLeft = topPt;
      mRight = bottomPt;
      mTop = rightPt;
      mBottom = leftPt;
    } else if (rot === 180) {
      mLeft = rightPt;
      mRight = leftPt;
      mTop = bottomPt;
      mBottom = topPt;
    } else if (rot === 270) {
      mLeft = bottomPt;
      mRight = topPt;
      mTop = leftPt;
      mBottom = rightPt;
    }

    const newX = box.x + mLeft;
    const newY = box.y + mBottom;
    const newW = box.width - mLeft - mRight;
    const newH = box.height - mTop - mBottom;

    if (newW < 36 || newH < 36) {
      throw new Error(
        `Crop margins are too large for page ${i + 1} (${Math.round(box.width)}×${Math.round(box.height)} pt). Reduce margins so at least 36 pt remains.`,
      );
    }

    page.setCropBox(newX, newY, newW, newH);
    page.setMediaBox(newX, newY, newW, newH);
    page.setTrimBox(newX, newY, newW, newH);
  }

  return saveAsPdf20(pdfDoc);
}

// ============================================================================
// 4. UNLOCK PDF (Remove Password & Restrictions)
// ============================================================================
export interface UnlockPdfResult {
  bytes: Uint8Array;
  pageCount: number;
  wasEncrypted: boolean;
}

export async function unlockPdfOffline(
  bytes: Uint8Array,
  password = '',
): Promise<UnlockPdfResult> {
  const wasEncrypted = isPdfEncrypted(bytes);
  const pdfDoc = await loadReadablePdfDocument(bytes, password);
  const pageCount = pdfDoc.getPageCount();
  const cleanBytes = await saveAsPdf20(pdfDoc);
  return {
    bytes: cleanBytes,
    pageCount,
    wasEncrypted,
  };
}

// ============================================================================
// 5. REPAIR PDF (Clean Header, XRef Table & Rebuild ISO 32000-2 Container)
// ============================================================================
export interface RepairPdfResult {
  bytes: Uint8Array;
  pageCount: number;
  actions: string[];
}

export async function repairPdfOffline(
  bytes: Uint8Array,
  password = '',
): Promise<RepairPdfResult> {
  const actions: string[] = [];
  const trimmed = stripLeadingPdfJunk(bytes);
  if (trimmed.byteLength !== bytes.byteLength) {
    actions.push(`Removed ${bytes.byteLength - trimmed.byteLength} stray leading byte(s) before %PDF header`);
  }
  const encrypted = isPdfEncrypted(trimmed);
  if (encrypted) {
    actions.push('Decrypted protected streams cleanly for lossless recovery');
  }

  const srcDoc = await loadReadablePdfDocument(trimmed, password);
  const pageCount = srcDoc.getPageCount();
  if (pageCount === 0) {
    throw new Error('Could not recover any readable pages from this PDF.');
  }

  // Rebuild into a brand-new ISO 32000-2 container to guarantee fresh XRef stream & Object Streams
  const rebuilt = await PDFDocument.create();
  const indices = Array.from({ length: pageCount }, (_, i) => i);
  const copiedPages = await rebuilt.copyPages(srcDoc, indices);
  for (const p of copiedPages) {
    rebuilt.addPage(p);
  }

  const title = srcDoc.getTitle();
  const author = srcDoc.getAuthor();
  if (title) rebuilt.setTitle(title);
  if (author) rebuilt.setAuthor(author);

  actions.push(`Rebuilt cross-reference table and ${pageCount} page object(s) into ISO 32000-2 (PDF 2.0)`);
  actions.push('Normalized XMP metadata stream, ViewerPreferences, and object streams');

  const outBytes = await saveAsPdf20(rebuilt, { title: title || 'Repaired Document' });
  return {
    bytes: outBytes,
    pageCount,
    actions,
  };
}

// ============================================================================
// 6. PDF TO PDF/A-2b (ISO 19005-2 Archival Standard)
// ============================================================================
/**
 * Builds a valid, spec-compliant ICC v2.1.0 sRGB IEC61966-2.1 color profile
 * with the required 128-byte header, tag table, D50 illuminant, RGB matrix
 * primaries (rXYZ/gXYZ/bXYZ), white point (wtpt), and 2.2 gamma TRC curves.
 */
export function buildMinimalSrgbIccProfile(): Uint8Array {
  const writeU32BE = (buf: Uint8Array, offset: number, val: number) => {
    buf[offset] = (val >>> 24) & 0xff;
    buf[offset + 1] = (val >>> 16) & 0xff;
    buf[offset + 2] = (val >>> 8) & 0xff;
    buf[offset + 3] = val & 0xff;
  };
  const writeS15Fixed16 = (buf: Uint8Array, offset: number, val: number) => {
    const fixed = Math.round(val * 65536);
    writeU32BE(buf, offset, fixed >>> 0);
  };
  const writeAscii = (buf: Uint8Array, offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      buf[offset + i] = str.charCodeAt(i) & 0x7f;
    }
  };
  const pad4 = (n: number) => (n + 3) & ~3;

  const makeXyzTag = (x: number, y: number, z: number): Uint8Array => {
    const b = new Uint8Array(20);
    writeAscii(b, 0, 'XYZ ');
    writeS15Fixed16(b, 8, x);
    writeS15Fixed16(b, 12, y);
    writeS15Fixed16(b, 16, z);
    return b;
  };

  const makeGammaCurvTag = (gamma: number): Uint8Array => {
    const b = new Uint8Array(14);
    writeAscii(b, 0, 'curv');
    writeU32BE(b, 8, 1); // count = 1 => u8Fixed8 gamma value
    const u8f8 = Math.round(gamma * 256);
    b[12] = (u8f8 >>> 8) & 0xff;
    b[13] = u8f8 & 0xff;
    return b;
  };

  const makeTextTag = (text: string): Uint8Array => {
    const b = new Uint8Array(8 + text.length + 1);
    writeAscii(b, 0, 'text');
    writeAscii(b, 8, text);
    return b;
  };

  const makeDescTag = (desc: string): Uint8Array => {
    const asciiLen = desc.length + 1;
    // ICC v2 'desc' structure: 4 sig + 4 reserved + 4 asciiLen + ascii + 4 uniCode + 4 uniCount + 2 scriptCode + 1 macCount + 67 macName
    const b = new Uint8Array(12 + asciiLen + 4 + 4 + 2 + 1 + 67);
    writeAscii(b, 0, 'desc');
    writeU32BE(b, 8, asciiLen);
    writeAscii(b, 12, desc);
    return b;
  };

  // Standard sRGB D50-adapted Bradford primaries & TRC
  const descData = makeDescTag('sRGB IEC61966-2.1');
  const cprtData = makeTextTag('Public Domain sRGB IEC61966-2.1');
  const wtptData = makeXyzTag(0.95045, 1.0, 1.08905);
  const rXyzData = makeXyzTag(0.43607, 0.22249, 0.01392);
  const gXyzData = makeXyzTag(0.38515, 0.71687, 0.09708);
  const bXyzData = makeXyzTag(0.14307, 0.06061, 0.7141);
  const trcData = makeGammaCurvTag(2.2);

  interface TagDef {
    sig: string;
    data: Uint8Array;
    sharedWith?: string;
  }

  const tags: TagDef[] = [
    { sig: 'desc', data: descData },
    { sig: 'cprt', data: cprtData },
    { sig: 'wtpt', data: wtptData },
    { sig: 'rXYZ', data: rXyzData },
    { sig: 'gXYZ', data: gXyzData },
    { sig: 'bXYZ', data: bXyzData },
    { sig: 'rTRC', data: trcData },
    { sig: 'gTRC', data: trcData, sharedWith: 'rTRC' },
    { sig: 'bTRC', data: trcData, sharedWith: 'rTRC' },
  ];

  const headerSize = 128;
  const tagTableSize = 4 + tags.length * 12;
  let cursor = pad4(headerSize + tagTableSize);
  const offsets = new Map<string, { offset: number; size: number }>();

  for (const tag of tags) {
    if (tag.sharedWith && offsets.has(tag.sharedWith)) {
      offsets.set(tag.sig, offsets.get(tag.sharedWith)!);
    } else {
      offsets.set(tag.sig, { offset: cursor, size: tag.data.length });
      cursor += pad4(tag.data.length);
    }
  }

  const totalSize = cursor;
  const profile = new Uint8Array(totalSize);

  // ICC v2.1.0 Header (128 bytes)
  writeU32BE(profile, 0, totalSize); // Profile size
  writeAscii(profile, 4, 'none'); // Preferred CMM
  profile[8] = 2; // Major version 2
  profile[9] = 0x10; // Minor 1.0
  writeAscii(profile, 12, 'mntr'); // Display device profile
  writeAscii(profile, 16, 'RGB '); // Color space
  writeAscii(profile, 20, 'XYZ '); // PCS
  // Date/time: 2025-01-01 00:00:00
  profile[24] = 0x07;
  profile[25] = 0xe9; // 2025
  profile[27] = 1; // Jan
  profile[29] = 1; // Day 1
  writeAscii(profile, 36, 'acsp'); // Profile file signature
  writeAscii(profile, 40, 'APPL'); // Primary platform
  writeAscii(profile, 48, 'IEC '); // Device manufacturer
  writeAscii(profile, 52, 'sRGB'); // Device model
  // D50 PCS illuminant (0.9642, 1.0000, 0.8249)
  writeS15Fixed16(profile, 68, 0.9642);
  writeS15Fixed16(profile, 72, 1.0);
  writeS15Fixed16(profile, 76, 0.8249);
  writeAscii(profile, 80, '123P'); // Creator

  // Tag table
  writeU32BE(profile, 128, tags.length);
  tags.forEach((tag, idx) => {
    const entryOffset = 132 + idx * 12;
    const meta = offsets.get(tag.sig)!;
    writeAscii(profile, entryOffset, tag.sig);
    writeU32BE(profile, entryOffset + 4, meta.offset);
    writeU32BE(profile, entryOffset + 8, meta.size);
    if (!tag.sharedWith) {
      profile.set(tag.data, meta.offset);
    }
  });

  return profile;
}

export interface PdfAOptions {
  title?: string;
  author?: string;
  lang?: string;
  password?: string;
}

export interface PdfAConversionResult {
  bytes: Uint8Array;
  pageCount: number;
  standard: 'PDF/A-2b (ISO 19005-2)';
  checklist: string[];
}

export async function convertPdfToPdfA2b(
  bytes: Uint8Array,
  options: PdfAOptions = {},
): Promise<PdfAConversionResult> {
  const srcDoc = await loadReadablePdfDocument(bytes, options.password || '');
  const pageCount = srcDoc.getPageCount();
  if (pageCount === 0) {
    throw new Error('The PDF contains no pages to archive.');
  }

  // Copy into a clean unencrypted PDFDocument (PDF/A forbids encryption & JavaScript actions)
  const pdfDoc = await PDFDocument.create();
  const copied = await pdfDoc.copyPages(
    srcDoc,
    Array.from({ length: pageCount }, (_, i) => i),
  );
  for (const page of copied) {
    pdfDoc.addPage(page);
  }

  const now = new Date();
  const nowIso = now.toISOString();
  const title = (options.title || srcDoc.getTitle() || 'Archival Document').trim() || 'Archival Document';
  const author = (options.author || srcDoc.getAuthor() || '123PDFWORLD User').trim();
  const producer = '123PDFWORLD Archival Engine (ISO 19005-2 PDF/A-2b)';
  const creator = '123PDFWORLD PDF/A-2b Converter';

  pdfDoc.setTitle(title);
  pdfDoc.setAuthor(author);
  pdfDoc.setProducer(producer);
  pdfDoc.setCreator(creator);
  pdfDoc.setCreationDate(now);
  pdfDoc.setModificationDate(now);

  // ISO 19005-2 is based on ISO 32000-1 (PDF 1.7)
  pdfDoc.catalog.set(PDFName.of('Version'), PDFName.of('1.7'));
  pdfDoc.catalog.set(PDFName.of('Lang'), PDFString.of(options.lang || 'en-US'));
  pdfDoc.catalog.set(PDFName.of('MarkInfo'), pdfDoc.context.obj({ Marked: true }));
  pdfDoc.catalog.set(PDFName.of('ViewerPreferences'), pdfDoc.context.obj({ DisplayDocTitle: true }));

  // Strip any forbidden /JavaScript or /OpenAction entries if present
  pdfDoc.catalog.delete(PDFName.of('OpenAction'));
  pdfDoc.catalog.delete(PDFName.of('AA'));

  // 1. Embed genuine sRGB IEC61966-2.1 ICC OutputIntent (/GTS_PDFA1)
  const iccBytes = buildMinimalSrgbIccProfile();
  const iccStream = pdfDoc.context.flateStream(iccBytes, {
    N: PDFNumber.of(3),
    Alternate: PDFName.of('DeviceRGB'),
  });
  const iccRef = pdfDoc.context.register(iccStream);

  const outputIntentDict = pdfDoc.context.obj({
    Type: PDFName.of('OutputIntent'),
    S: PDFName.of('GTS_PDFA1'),
    OutputConditionIdentifier: PDFString.of('sRGB IEC61966-2.1'),
    RegistryName: PDFString.of('http://www.color.org'),
    Info: PDFString.of('sRGB IEC61966-2.1'),
    DestOutputProfile: iccRef,
  });
  const outputIntentRef = pdfDoc.context.register(outputIntentDict);
  const outputIntentsArray = PDFArray.withContext(pdfDoc.context);
  outputIntentsArray.push(outputIntentRef);
  pdfDoc.catalog.set(PDFName.of('OutputIntents'), outputIntentsArray);

  // 2. Embed strict PDF/A-2b XMP Metadata Stream (uncompressed UTF-8 XML with pdfaid schema)
  const xmpXml = [
    '<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>',
    '<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="123PDFWORLD ISO 19005-2 Archiver">',
    '  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">',
    '    <rdf:Description rdf:about=""',
    '      xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"',
    '      xmlns:dc="http://purl.org/dc/elements/1.1/"',
    '      xmlns:pdf="http://ns.adobe.com/pdf/1.3/"',
    '      xmlns:xmp="http://ns.adobe.com/xap/1.0/">',
    '      <pdfaid:part>2</pdfaid:part>',
    '      <pdfaid:conformance>B</pdfaid:conformance>',
    '      <dc:format>application/pdf</dc:format>',
    `      <dc:title><rdf:Alt><rdf:li xml:lang="x-default">${escapeXml(title)}</rdf:li></rdf:Alt></dc:title>`,
    `      <dc:creator><rdf:Seq><rdf:li>${escapeXml(author)}</rdf:li></rdf:Seq></dc:creator>`,
    `      <pdf:Producer>${escapeXml(producer)}</pdf:Producer>`,
    `      <xmp:CreatorTool>${escapeXml(creator)}</xmp:CreatorTool>`,
    `      <xmp:CreateDate>${escapeXml(nowIso)}</xmp:CreateDate>`,
    `      <xmp:ModifyDate>${escapeXml(nowIso)}</xmp:ModifyDate>`,
    `      <xmp:MetadataDate>${escapeXml(nowIso)}</xmp:MetadataDate>`,
    '    </rdf:Description>',
    '  </rdf:RDF>',
    '</x:xmpmeta>',
    '<?xpacket end="w"?>',
  ].join('\n');

  const metaStream = pdfDoc.context.stream(new TextEncoder().encode(xmpXml), {
    Type: 'Metadata',
    Subtype: 'XML',
  });
  const metaRef = pdfDoc.context.register(metaStream);
  pdfDoc.catalog.set(PDFName.of('Metadata'), metaRef);

  // 3. Ensure trailer /ID array (required by ISO 19005-2 Clause 6.1.3)
  const hexId = Array.from(
    { length: 32 },
    (_, idx) => ((Date.now() + idx * 37 + title.length * 13) & 0xf).toString(16),
  ).join('').toUpperCase();
  const idArray = PDFArray.withContext(pdfDoc.context);
  idArray.push(PDFHexString.of(hexId));
  idArray.push(PDFHexString.of(hexId));
  pdfDoc.context.trailerInfo.ID = idArray;

  const outBytes = await pdfDoc.save({ useObjectStreams: true });

  return {
    bytes: outBytes,
    pageCount,
    standard: 'PDF/A-2b (ISO 19005-2)',
    checklist: [
      'Unencrypted ISO 32000-1 (PDF 1.7) container with /ID trailer',
      'Embedded sRGB IEC61966-2.1 ICC v2.1 OutputIntent (/GTS_PDFA1)',
      'Synchronized UTF-8 XMP metadata with pdfaid:part=2 & pdfaid:conformance=B',
      'Stripped active JavaScript/OpenAction triggers & tagged /Lang + /MarkInfo',
    ],
  };
}

// ============================================================================
// 7. PDF TO MARKDOWN (.md)
// ============================================================================
export interface PdfToMarkdownOptions {
  includePageBreaks?: boolean;
  includePageNumbers?: boolean;
  password?: string;
}

export interface PdfToMarkdownResult {
  markdown: string;
  pageCount: number;
  wordCount: number;
}

interface TextRun {
  str: string;
  x: number;
  y: number;
  width: number;
  fontSize: number;
  isBold: boolean;
}

export async function convertPdfToMarkdown(
  bytes: Uint8Array,
  options: PdfToMarkdownOptions = {},
): Promise<PdfToMarkdownResult> {
  const proxy = await loadPdfJsDocument(bytes, options.password || '');
  try {
    const pageCount = proxy.numPages;
    const allFontSizes: number[] = [];
    const pageRuns: TextRun[][] = [];

    for (let p = 1; p <= pageCount; p++) {
      const page = await proxy.getPage(p);
      try {
        const vp = page.getViewport({ scale: 1 });
        const tc = await page.getTextContent();
        const styles = (tc.styles || {}) as Record<string, { fontFamily?: string }>;
        const runs: TextRun[] = [];
        for (const item of tc.items) {
          if (!('str' in item)) continue;
          const s = item.str;
          if (!s || !s.trim()) continue;
          const tx = pdfjsLib.Util.transform(vp.transform, item.transform);
          const fontSize = Math.max(
            6,
            Math.hypot(tx[2], tx[3]) || Math.hypot(tx[0], tx[1]) || Math.abs(item.height || 10) || 10,
          );
          const fontName = `${item.fontName || ''} ${styles[item.fontName]?.fontFamily || ''}`.toLowerCase();
          runs.push({
            str: s,
            x: tx[4],
            y: tx[5],
            width: Math.max(0, Math.abs(item.width || 0)),
            fontSize,
            isBold: /bold|black|heavy|semibold|demi/.test(fontName),
          });
          allFontSizes.push(Math.round(fontSize * 2) / 2);
        }
        pageRuns.push(runs);
      } finally {
        page.cleanup();
      }
    }

    // Compute median body font size across the whole document
    allFontSizes.sort((a, b) => a - b);
    const bodySize = allFontSizes.length > 0 ? allFontSizes[Math.floor(allFontSizes.length * 0.5)] : 11;

    const mdPages: string[] = [];

    for (let pIdx = 0; pIdx < pageRuns.length; pIdx++) {
      const runs = pageRuns[pIdx];
      if (runs.length === 0) {
        mdPages.push(options.includePageNumbers ? `<!-- Page ${pIdx + 1}: No selectable text -->` : '');
        continue;
      }

      // Group runs into horizontal visual lines
      runs.sort((a, b) => (Math.abs(a.y - b.y) > Math.max(a.fontSize, b.fontSize) * 0.45 ? a.y - b.y : a.x - b.x));

      interface LineInfo {
        y: number;
        maxFont: number;
        allBold: boolean;
        cells: string[];
        fullText: string;
      }

      const rawLines: TextRun[][] = [];
      for (const run of runs) {
        const last = rawLines[rawLines.length - 1];
        if (last && Math.abs(last[0].y - run.y) <= Math.max(last[0].fontSize, run.fontSize) * 0.48) {
          last.push(run);
        } else {
          rawLines.push([run]);
        }
      }

      const lines: LineInfo[] = rawLines.map((lineRuns) => {
        lineRuns.sort((a, b) => a.x - b.x);
        const maxFont = Math.max(...lineRuns.map((r) => r.fontSize));
        const allBold = lineRuns.every((r) => r.isBold);

        // Split into cells whenever horizontal gap > 2.2x fontSize (table detection)
        const cells: string[] = [];
        let curCell = '';
        let prevEnd = -Infinity;
        for (const r of lineRuns) {
          const gap = prevEnd === -Infinity ? 0 : r.x - prevEnd;
          if (prevEnd !== -Infinity && gap > maxFont * 2.1) {
            if (curCell.trim()) cells.push(curCell.trim());
            curCell = r.str;
          } else {
            if (prevEnd !== -Infinity && gap > maxFont * 0.18 && !curCell.endsWith(' ') && !r.str.startsWith(' ')) {
              curCell += ' ';
            }
            curCell += r.str;
          }
          prevEnd = r.x + Math.max(r.width, r.str.length * r.fontSize * 0.45);
        }
        if (curCell.trim()) cells.push(curCell.trim());

        return {
          y: lineRuns[0].y,
          maxFont,
          allBold,
          cells,
          fullText: cells.join(' ').replace(/\s+/g, ' ').trim(),
        };
      });

      const outBlocks: string[] = [];
      if (options.includePageNumbers) {
        outBlocks.push(`<!-- Page ${pIdx + 1} -->`);
      }

      let i = 0;
      while (i < lines.length) {
        const line = lines[i];

        // Detect consecutive multi-column rows (2+ rows with >=2 columns) as a GFM Markdown table
        if (line.cells.length >= 2 && i + 1 < lines.length && lines[i + 1].cells.length >= 2) {
          const tableRows: string[][] = [];
          while (i < lines.length && lines[i].cells.length >= 2) {
            tableRows.push(lines[i].cells);
            i++;
          }
          const colCount = Math.max(...tableRows.map((r) => r.length));
          const escCell = (c: string) => c.replace(/\|/g, '\\|');
          const header = Array.from({ length: colCount }, (_, idx) => escCell(tableRows[0][idx] || ''));
          const sep = Array.from({ length: colCount }, () => '---');
          const mdTable = [
            `| ${header.join(' | ')} |`,
            `| ${sep.join(' | ')} |`,
            ...tableRows.slice(1).map((row) => {
              const padded = Array.from({ length: colCount }, (_, idx) => escCell(row[idx] || ''));
              return `| ${padded.join(' | ')} |`;
            }),
          ].join('\n');
          outBlocks.push(mdTable);
          continue;
        }

        const text = line.fullText;
        if (!text) {
          i++;
          continue;
        }

        // Heading detection from font size ratio
        if (line.maxFont >= bodySize * 1.55 && text.length <= 160) {
          outBlocks.push(`# ${text}`);
          i++;
          continue;
        }
        if (line.maxFont >= bodySize * 1.28 && text.length <= 160) {
          outBlocks.push(`## ${text}`);
          i++;
          continue;
        }
        if ((line.maxFont >= bodySize * 1.12 || (line.allBold && text.length <= 90)) && text.length <= 140) {
          outBlocks.push(`### ${text}`);
          i++;
          continue;
        }

        // Bullet list item
        if (/^[•▪◦‣\-–—*]\s+/.test(text)) {
          outBlocks.push(`- ${text.replace(/^[•▪◦‣\-–—*]\s+/, '')}`);
          i++;
          continue;
        }

        // Numbered list item
        if (/^\d+[.)]\s+/.test(text)) {
          outBlocks.push(text.replace(/^(\d+)[.)]\s+/, '$1. '));
          i++;
          continue;
        }

        // Paragraph merging for adjacent body-sized lines with tight vertical spacing
        let para = text;
        let prevY = line.y;
        const baseFont = line.maxFont;
        i++;
        while (i < lines.length) {
          const next = lines[i];
          const dy = Math.abs(next.y - prevY);
          const isNextList = /^[•▪◦‣\-–—*]\s+/.test(next.fullText) || /^\d+[.)]\s+/.test(next.fullText);
          const isNextHeading = next.maxFont >= bodySize * 1.15;
          const isNextTable = next.cells.length >= 2 && i + 1 < lines.length && lines[i + 1].cells.length >= 2;
          if (dy > baseFont * 1.85 || isNextList || isNextHeading || isNextTable) {
            break;
          }
          if (para.endsWith('-') && !para.endsWith(' -')) {
            para = para.slice(0, -1) + next.fullText;
          } else {
            para += ' ' + next.fullText;
          }
          prevY = next.y;
          i++;
        }
        outBlocks.push(para);
      }

      mdPages.push(outBlocks.join('\n\n'));
    }

    const joiner = options.includePageBreaks !== false ? '\n\n---\n\n' : '\n\n';
    const markdown = mdPages.filter(Boolean).join(joiner).trim();
    const wordCount = markdown ? markdown.split(/\s+/).filter(Boolean).length : 0;
    return {
      markdown,
      pageCount,
      wordCount,
    };
  } finally {
    await destroyPdfProxy(proxy);
  }
}

// ============================================================================
// 8. TRUE IRREVERSIBLE REDACTION (ISO 32000 Security Standard)
// ============================================================================
export interface RedactionBox {
  pageNumber: number; // 1-based
  x: number; // normalized 0..1 from left
  y: number; // normalized 0..1 from top
  width: number; // normalized 0..1
  height: number; // normalized 0..1
}

export interface IrreversibleRedactionOptions {
  boxes?: RedactionBox[];
  keywords?: string[]; // case-insensitive search strings to permanently redact across all pages
  redactEmails?: boolean;
  redactPhones?: boolean;
  redactSsnOrCards?: boolean;
  labelText?: string; // optional "REDACTED" stamp inside black box
  password?: string;
}

export interface IrreversibleRedactionResult {
  bytes: Uint8Array;
  redactedRegionCount: number;
  redactedPages: number[];
  permanentlyRasterized: boolean;
}

/**
 * Permanently destroys sensitive text & graphics under redacted regions.
 * On any page containing redactions:
 *  - In the browser: renders the page at crisp 2.25× DPI onto a canvas, burns opaque #000000
 *    boxes directly into the raster pixels, and replaces the page so ZERO original text operators
 *    or hidden objects remain recoverable.
 *  - Pages without redactions remain 100% lossless vector pages.
 */
export async function applyIrreversibleRedactions(
  bytes: Uint8Array,
  options: IrreversibleRedactionOptions,
): Promise<IrreversibleRedactionResult> {
  const allBoxes: RedactionBox[] = [...(options.boxes || [])];

  // Auto-detect text boxes for keywords / PII patterns via PDF.js
  const patterns: RegExp[] = [];
  for (const kw of options.keywords || []) {
    const clean = kw.trim();
    if (!clean) continue;
    const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    patterns.push(new RegExp(escaped, 'gi'));
  }
  if (options.redactEmails) {
    patterns.push(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g);
  }
  if (options.redactPhones) {
    patterns.push(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)?\d{3}[\s.-]?\d{4}/g);
  }
  if (options.redactSsnOrCards) {
    patterns.push(/\b\d{3}-\d{2}-\d{4}\b/g);
    patterns.push(/\b(?:\d[ -]*?){13,16}\b/g);
  }

  let proxy: pdfjsLib.PDFDocumentProxy | null = null;
  const hasDom = typeof document !== 'undefined' && typeof HTMLCanvasElement !== 'undefined';

  if (patterns.length > 0 || hasDom) {
    proxy = await loadPdfJsDocument(bytes, options.password || '');
  }

  try {
    if (proxy && patterns.length > 0) {
      for (let p = 1; p <= proxy.numPages; p++) {
        const page = await proxy.getPage(p);
        try {
          const vp = page.getViewport({ scale: 1 });
          const pw = Math.max(1, vp.width);
          const ph = Math.max(1, vp.height);
          const tc = await page.getTextContent();

          for (const item of tc.items) {
            if (!('str' in item) || !item.str) continue;
            const str = item.str;
            const tx = pdfjsLib.Util.transform(vp.transform, item.transform);
            const fontH = Math.max(6, Math.hypot(tx[2], tx[3]) || Math.abs(item.height || 10) || 10);
            const totalW = Math.max(fontH * 0.5, Math.abs(item.width || str.length * fontH * 0.5));

            for (const regex of patterns) {
              regex.lastIndex = 0;
              let m: RegExpExecArray | null;
              while ((m = regex.exec(str)) !== null) {
                const startRatio = m.index / Math.max(1, str.length);
                const lenRatio = m[0].length / Math.max(1, str.length);
                const padX = 2 / pw;
                const padY = 2 / ph;
                const x = Math.max(0, (tx[4] + totalW * startRatio) / pw - padX);
                const y = Math.max(0, (tx[5] - fontH * 0.9) / ph - padY);
                const w = Math.min(1 - x, (totalW * lenRatio) / pw + padX * 2);
                const h = Math.min(1 - y, (fontH * 1.2) / ph + padY * 2);
                allBoxes.push({ pageNumber: p, x, y, width: Math.max(0.01, w), height: Math.max(0.008, h) });
                if (m[0].length === 0) break;
              }
            }
          }
        } finally {
          page.cleanup();
        }
      }
    }

    if (allBoxes.length === 0) {
      throw new Error('No matching text or redaction regions were found to redact.');
    }

    const boxesByPage = new Map<number, RedactionBox[]>();
    for (const box of allBoxes) {
      const list = boxesByPage.get(box.pageNumber) || [];
      list.push(box);
      boxesByPage.set(box.pageNumber, list);
    }

    const srcDoc = await loadReadablePdfDocument(bytes, options.password || '');
    const totalPages = srcDoc.getPageCount();
    const outDoc = await PDFDocument.create();
    const redactedPages = Array.from(boxesByPage.keys())
      .filter((p) => p >= 1 && p <= totalPages)
      .sort((a, b) => a - b);

    let permanentlyRasterized = false;

    for (let p = 1; p <= totalPages; p++) {
      const pageBoxes = boxesByPage.get(p);
      if (!pageBoxes || pageBoxes.length === 0) {
        const [copied] = await outDoc.copyPages(srcDoc, [p - 1]);
        outDoc.addPage(copied);
        continue;
      }

      if (hasDom && proxy) {
        // TRUE IRREVERSIBLE REDACTION: render page to pixels, paint solid #000000 over boxes, embed flat image
        const pdfJsPage = await proxy.getPage(p);
        try {
          const vp1 = pdfJsPage.getViewport({ scale: 1 });
          const maxPixels = 16_000_000;
          const desiredScale = 2.25;
          const safeScale = Math.min(
            desiredScale,
            Math.sqrt(maxPixels / Math.max(1, vp1.width * vp1.height)),
          );
          const vp = pdfJsPage.getViewport({ scale: Math.max(1, safeScale) });

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(vp.width));
          canvas.height = Math.max(1, Math.round(vp.height));
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas 2D context unavailable for redaction.');

          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await pdfJsPage.render({ canvasContext: ctx, viewport: vp, canvas }).promise;

          // Burn solid black redaction boxes directly onto pixels
          for (const b of pageBoxes) {
            const rx = Math.floor(b.x * canvas.width);
            const ry = Math.floor(b.y * canvas.height);
            const rw = Math.ceil(b.width * canvas.width);
            const rh = Math.ceil(b.height * canvas.height);
            ctx.fillStyle = '#000000';
            ctx.fillRect(rx, ry, rw, rh);
            if (options.labelText && rh >= 16 && rw >= 48) {
              ctx.fillStyle = '#FFFFFF';
              ctx.font = `bold ${Math.max(9, Math.min(18, Math.floor(rh * 0.55)))}px sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(options.labelText.slice(0, 18), rx + rw / 2, ry + rh / 2, rw - 6);
            }
          }

          const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.94);
          canvas.width = 0;
          canvas.height = 0;

          const { bytes: jpgBytes } = dataUrlToUint8Array(jpegDataUrl);
          const img = await outDoc.embedJpg(jpgBytes);
          const newPage = outDoc.addPage([vp1.width, vp1.height]);
          newPage.drawImage(img, {
            x: 0,
            y: 0,
            width: vp1.width,
            height: vp1.height,
          });
          permanentlyRasterized = true;
        } finally {
          pdfJsPage.cleanup();
        }
      } else {
        // Non-DOM fallback (e.g. headless Node unit tests)
        const [copied] = await outDoc.copyPages(srcDoc, [p - 1]);
        const added = outDoc.addPage(copied);
        const crop = added.getCropBox();
        const labelFont = options.labelText ? await outDoc.embedFont(StandardFonts.HelveticaBold) : null;
        for (const b of pageBoxes) {
          const rx = crop.x + b.x * crop.width;
          const ry = crop.y + (1 - (b.y + b.height)) * crop.height;
          const rw = b.width * crop.width;
          const rh = b.height * crop.height;
          added.drawRectangle({
            x: rx,
            y: ry,
            width: rw,
            height: rh,
            color: rgb(0, 0, 0),
          });
          if (labelFont && options.labelText && rh >= 10) {
            const sz = Math.max(6, Math.min(12, rh * 0.55));
            const label = sanitizeWinAnsi(options.labelText.slice(0, 18));
            const tw = labelFont.widthOfTextAtSize(label, sz);
            if (tw < rw - 4) {
              added.drawText(label, {
                x: rx + (rw - tw) / 2,
                y: ry + (rh - sz * 0.7) / 2,
                size: sz,
                font: labelFont,
                color: rgb(1, 1, 1),
              });
            }
          }
        }
      }
    }

    const outBytes = await saveAsPdf20(outDoc, {
      title: `${srcDoc.getTitle() || 'Document'} (Redacted)`,
    });

    return {
      bytes: outBytes,
      redactedRegionCount: allBoxes.length,
      redactedPages,
      permanentlyRasterized,
    };
  } finally {
    if (proxy) {
      await destroyPdfProxy(proxy);
    }
  }
}
