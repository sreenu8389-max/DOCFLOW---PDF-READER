import { PDFDocument, PDFFont, PDFPage, degrees, rgb } from 'pdf-lib';
import {
  buildWorldCssFontStack,
  hasNonWinAnsiChars,
  isRtlScriptText,
} from './ocrLanguages';

export interface Rgb01 {
  r: number;
  g: number;
  b: number;
}

export function sanitizeWinAnsiSafe(text: string): string {
  return (text || '')
    .replace(/\r\n/g, '\n')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '*')
    .replace(/\u00A0/g, ' ')
    .replace(/\t/g, '    ')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '?');
}

function rgb01ToCss(c: Rgb01): string {
  const r = Math.max(0, Math.min(255, Math.round(c.r * 255)));
  const g = Math.max(0, Math.min(255, Math.round(c.g * 255)));
  const b = Math.max(0, Math.min(255, Math.round(c.b * 255)));
  return `rgb(${r},${g},${b})`;
}

function hasBrowserCanvas(): boolean {
  return typeof document !== 'undefined' && typeof HTMLCanvasElement !== 'undefined';
}

let sharedMeasureCanvas: HTMLCanvasElement | null = null;

function measureCanvasTextPt(
  text: string,
  fontSizePt: number,
  bold: boolean,
  italic: boolean,
  fontFamily: 'Helvetica' | 'Times' | 'Courier',
): number {
  if (!hasBrowserCanvas()) {
    // Accurate estimation for Node tests (CJK ~1.0em, Indic/Arabic ~0.68em, Latin ~0.55em)
    let width = 0;
    for (const ch of text) {
      const cp = ch.codePointAt(0) || 32;
      if (cp >= 0x3000 && cp <= 0x9fff) width += fontSizePt * 1.0;
      else if (cp >= 0xac00 && cp <= 0xd7af) width += fontSizePt * 0.98;
      else if (cp > 0xff) width += fontSizePt * 0.68;
      else width += fontSizePt * 0.54;
    }
    return width;
  }
  if (!sharedMeasureCanvas) {
    sharedMeasureCanvas = document.createElement('canvas');
  }
  const ctx = sharedMeasureCanvas.getContext('2d');
  if (!ctx) return text.length * fontSizePt * 0.6;
  const cssStack = buildWorldCssFontStack(fontFamily, text);
  ctx.font = `${italic ? 'italic ' : ''}${bold ? '700 ' : '400 '}${fontSizePt}px ${cssStack}`;
  return ctx.measureText(text).width;
}

/**
 * Wraps text cleanly across ALL world scripts — handles spaces for Latin/Indic/Arabic/Cyrillic
 * AND character-level breaking for space-less CJK/Thai/Lao/Khmer/long tokens.
 */
export function wrapUnicodeTextLines(
  text: string,
  font: PDFFont,
  fontSizePt: number,
  maxWidthPt: number,
  opts?: {
    bold?: boolean;
    italic?: boolean;
    fontFamily?: 'Helvetica' | 'Times' | 'Courier';
  },
): string[] {
  const normalized = (text || '').replace(/\r\n/g, '\n');
  const needsUnicode = hasNonWinAnsiChars(normalized);
  const bold = Boolean(opts?.bold);
  const italic = Boolean(opts?.italic);
  const family = opts?.fontFamily || 'Helvetica';

  const measure = (s: string): number => {
    if (!needsUnicode) {
      return font.widthOfTextAtSize(sanitizeWinAnsiSafe(s), fontSizePt);
    }
    return measureCanvasTextPt(s, fontSizePt, bold, italic, family);
  };

  const paragraphs = normalized.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    // Split preserving words, while still handling space-less CJK/Thai runs via fallback char split
    const words = para.split(/\s+/).filter(Boolean);
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (measure(candidate) <= maxWidthPt) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        if (measure(word) > maxWidthPt) {
          let chunk = '';
          for (const ch of Array.from(word)) {
            if (measure(chunk + ch) > maxWidthPt && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }

  return lines;
}

function pngDataUrlToBytes(dataUrl: string): Uint8Array {
  const b64 = dataUrl.split(',')[1] || '';
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Renders a single line of ANY world script (Indic conjuncts, Arabic/Urdu/Hebrew RTL ligatures,
 * CJK, Thai, Cyrillic, Greek, Emoji) at 4x crisp DPI via the browser's native HarfBuzz shaper
 * and embeds it transparently onto the PDF page.
 * For pure WinAnsi Latin text, draws crisp native PDF vector text directly.
 */
export async function drawUnicodeSafeLine(
  pdfDoc: PDFDocument,
  page: PDFPage,
  text: string,
  opts: {
    x: number;
    y: number; // baseline Y in PDF points
    maxWidth?: number;
    size: number;
    font: PDFFont;
    color: Rgb01;
    bold?: boolean;
    italic?: boolean;
    fontFamily?: 'Helvetica' | 'Times' | 'Courier';
    align?: 'left' | 'center' | 'right' | 'auto';
    opacity?: number;
    rotateDeg?: number;
  },
): Promise<void> {
  if (!text) return;

  const rtl = isRtlScriptText(text);
  const effectiveAlign =
    opts.align && opts.align !== 'auto'
      ? opts.align
      : rtl && opts.maxWidth
        ? 'right'
        : 'left';

  if (!hasNonWinAnsiChars(text) || !hasBrowserCanvas()) {
    const safe = sanitizeWinAnsiSafe(text);
    const tw = opts.font.widthOfTextAtSize(safe, opts.size);
    let drawX = opts.x;
    if (opts.maxWidth) {
      if (effectiveAlign === 'right') drawX = opts.x + Math.max(0, opts.maxWidth - tw);
      else if (effectiveAlign === 'center') drawX = opts.x + Math.max(0, (opts.maxWidth - tw) / 2);
    }
    page.drawText(safe, {
      x: drawX,
      y: opts.y,
      size: opts.size,
      font: opts.font,
      color: rgb(opts.color.r, opts.color.g, opts.color.b),
      ...(opts.opacity !== undefined ? { opacity: opts.opacity } : {}),
      ...(opts.rotateDeg ? { rotate: degrees(opts.rotateDeg) } : {}),
    });
    return;
  }

  // Browser 4x-DPI HarfBuzz Unicode Canvas2D rendering
  const dpiScale = 4;
  const family = opts.fontFamily || 'Helvetica';
  const cssStack = buildWorldCssFontStack(family, text);
  const fontSpec = `${opts.italic ? 'italic ' : ''}${opts.bold ? '700 ' : '400 '}${opts.size * dpiScale}px ${cssStack}`;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  try {
    ctx.font = fontSpec;
    const metrics = ctx.measureText(text);
    const padPx = Math.ceil(opts.size * dpiScale * 0.22);
    const ascentPx = Math.ceil(
      Math.max(metrics.actualBoundingBoxAscent || 0, opts.size * dpiScale * 0.92),
    );
    const descentPx = Math.ceil(
      Math.max(metrics.actualBoundingBoxDescent || 0, opts.size * dpiScale * 0.36),
    );
    const measuredW = Math.ceil(Math.max(metrics.width, 4));
    const maxCanvasW = opts.maxWidth
      ? Math.max(measuredW, Math.ceil(opts.maxWidth * dpiScale))
      : measuredW;

    const drawWpx = opts.maxWidth ? Math.min(measuredW + padPx * 2, maxCanvasW + padPx * 2) : measuredW + padPx * 2;
    const drawHpx = ascentPx + descentPx + padPx;

    canvas.width = Math.max(4, Math.min(4096, drawWpx));
    canvas.height = Math.max(4, Math.min(2048, drawHpx));

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = fontSpec;
    ctx.fillStyle = rgb01ToCss(opts.color);
    ctx.textBaseline = 'alphabetic';
    ctx.direction = rtl ? 'rtl' : 'ltr';
    ctx.textAlign = rtl ? 'right' : 'left';

    const baselinePx = ascentPx + Math.floor(padPx * 0.4);
    const textAnchorX = rtl ? canvas.width - padPx : padPx;
    const maxDrawW = canvas.width - padPx * 2;
    ctx.fillText(text, textAnchorX, baselinePx, maxDrawW);

    const pngBytes = pngDataUrlToBytes(canvas.toDataURL('image/png'));
    const embedded = await pdfDoc.embedPng(pngBytes);

    const ptW = canvas.width / dpiScale;
    const ptH = canvas.height / dpiScale;
    const baselineOffsetPt = (canvas.height - baselinePx) / dpiScale;

    let drawX = opts.x - padPx / dpiScale;
    if (opts.maxWidth) {
      if (effectiveAlign === 'right') {
        drawX = opts.x + Math.max(0, opts.maxWidth - ptW) + padPx / dpiScale;
      } else if (effectiveAlign === 'center') {
        drawX = opts.x + (opts.maxWidth - ptW) / 2;
      }
    }

    const drawY = opts.y - baselineOffsetPt;

    if (opts.rotateDeg) {
      const rad = (opts.rotateDeg * Math.PI) / 180;
      const cx = opts.x;
      const cy = opts.y;
      const dx = (-ptW / 2) * Math.cos(rad) - (-ptH / 2) * Math.sin(rad);
      const dy = (-ptW / 2) * Math.sin(rad) + (-ptH / 2) * Math.cos(rad);
      page.drawImage(embedded, {
        x: cx + dx,
        y: cy + dy,
        width: ptW,
        height: ptH,
        rotate: degrees(opts.rotateDeg),
        ...(opts.opacity !== undefined ? { opacity: opts.opacity } : {}),
      });
    } else {
      page.drawImage(embedded, {
        x: drawX,
        y: drawY,
        width: ptW,
        height: ptH,
        ...(opts.opacity !== undefined ? { opacity: opts.opacity } : {}),
      });
    }
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}
