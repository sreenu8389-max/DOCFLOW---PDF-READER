import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from 'pdf-lib';
import { saveAsPdf20 } from './pdfEngine';
import { drawUnicodeSafeLine, wrapUnicodeTextLines } from './pdfUnicodeDraw';
import {
  computeOmrBoundingBox,
  getOmrBubbleCode,
  type NewAcroFormFieldSpec,
} from './pdfFormsAndCompare';

const A4_W = 595.28;
const A4_H = 841.89;
const LETTER_W = 612;
const LETTER_H = 792;

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(parseInt(code, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function parseHexColor(hex: string | undefined, fallback = { r: 0.1, g: 0.13, b: 0.19 }) {
  const clean = (hex || '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return {
      r: parseInt(clean.slice(0, 2), 16) / 255,
      g: parseInt(clean.slice(2, 4), 16) / 255,
      b: parseInt(clean.slice(4, 6), 16) / 255,
    };
  }
  return fallback;
}

interface RichBlock {
  kind: 'heading' | 'paragraph' | 'list' | 'quote' | 'code' | 'table' | 'image' | 'hr';
  level?: number;
  text?: string;
  bold?: boolean;
  italic?: boolean;
  colorHex?: string;
  bulletPrefix?: string;
  rows?: string[][];
  imageBytes?: Uint8Array;
  imageMime?: 'png' | 'jpg';
}

interface PdfWriterState {
  pdfDoc: PDFDocument;
  page: PDFPage;
  pageW: number;
  pageH: number;
  margin: number;
  cursorY: number;
  fontRegular: PDFFont;
  fontBold: PDFFont;
  fontItalic: PDFFont;
  fontMono: PDFFont;
}

async function createPaginatedPdfFromBlocks(
  blocks: RichBlock[],
  options: {
    title?: string;
    lang?: string;
    pageSize?: 'a4' | 'letter';
    landscape?: boolean;
    marginPt?: number;
  } = {},
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const pdfDoc = await PDFDocument.create();
  const baseW = options.pageSize === 'letter' ? LETTER_W : A4_W;
  const baseH = options.pageSize === 'letter' ? LETTER_H : A4_H;
  const pageW = options.landscape ? baseH : baseW;
  const pageH = options.landscape ? baseW : baseH;
  const margin = options.marginPt ?? 48;

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

  const state: PdfWriterState = {
    pdfDoc,
    page: pdfDoc.addPage([pageW, pageH]),
    pageW,
    pageH,
    margin,
    cursorY: pageH - margin,
    fontRegular,
    fontBold,
    fontItalic,
    fontMono,
  };

  const ensureSpace = (neededPt: number) => {
    if (state.cursorY - neededPt < state.margin) {
      state.page = state.pdfDoc.addPage([state.pageW, state.pageH]);
      state.cursorY = state.pageH - state.margin;
    }
  };

  const contentW = pageW - margin * 2;

  for (const block of blocks) {
    if (block.kind === 'hr') {
      ensureSpace(18);
      state.cursorY -= 8;
      state.page.drawLine({
        start: { x: margin, y: state.cursorY },
        end: { x: pageW - margin, y: state.cursorY },
        thickness: 0.75,
        color: rgb(0.8, 0.84, 0.88),
      });
      state.cursorY -= 10;
      continue;
    }

    if (block.kind === 'image' && block.imageBytes) {
      try {
        const img =
          block.imageMime === 'png'
            ? await pdfDoc.embedPng(block.imageBytes)
            : await pdfDoc.embedJpg(block.imageBytes);
        const maxH = pageH - margin * 2 - 20;
        const scale = Math.min(contentW / Math.max(1, img.width), maxH / Math.max(1, img.height), 1);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        ensureSpace(drawH + 14);
        state.cursorY -= drawH;
        state.page.drawImage(img, {
          x: margin + (contentW - drawW) / 2,
          y: state.cursorY,
          width: drawW,
          height: drawH,
        });
        state.cursorY -= 12;
      } catch {
        // Skip unsupported embedded image formats cleanly
      }
      continue;
    }

    if (block.kind === 'table' && block.rows && block.rows.length > 0) {
      const colCount = Math.max(1, ...block.rows.map((r) => r.length));
      const colW = contentW / colCount;
      const fontSize = Math.max(7.5, Math.min(9.5, colW / 9));
      const lineH = fontSize * 1.38;
      const cellPad = 5;

      for (let rIdx = 0; rIdx < block.rows.length; rIdx++) {
        const row = block.rows[rIdx];
        const isHeader = rIdx === 0;
        const cellFont = isHeader ? fontBold : fontRegular;
        const wrappedCells = Array.from({ length: colCount }, (_, cIdx) =>
          wrapUnicodeTextLines(row[cIdx] || '', cellFont, fontSize, Math.max(16, colW - cellPad * 2), {
            bold: isHeader,
          }),
        );
        const maxLines = Math.max(1, ...wrappedCells.map((l) => l.length));
        const rowH = maxLines * lineH + cellPad * 2;

        ensureSpace(rowH + 4);
        const topY = state.cursorY;
        const bottomY = topY - rowH;

        if (isHeader) {
          state.page.drawRectangle({
            x: margin,
            y: bottomY,
            width: contentW,
            height: rowH,
            color: rgb(0.93, 0.95, 0.98),
          });
        } else if (rIdx % 2 === 0) {
          state.page.drawRectangle({
            x: margin,
            y: bottomY,
            width: contentW,
            height: rowH,
            color: rgb(0.985, 0.99, 0.995),
          });
        }

        for (let cIdx = 0; cIdx < colCount; cIdx++) {
          const x = margin + cIdx * colW;
          state.page.drawRectangle({
            x,
            y: bottomY,
            width: colW,
            height: rowH,
            borderColor: rgb(0.78, 0.82, 0.87),
            borderWidth: 0.5,
          });
          const cellLines = wrappedCells[cIdx];
          for (let li = 0; li < cellLines.length; li++) {
            const ln = cellLines[li];
            if (!ln) continue;
            await drawUnicodeSafeLine(pdfDoc, state.page, ln, {
              x: x + cellPad,
              y: topY - cellPad - fontSize - li * lineH,
              maxWidth: Math.max(12, colW - cellPad * 2),
              size: fontSize,
              font: cellFont,
              color: { r: 0.1, g: 0.14, b: 0.22 },
              bold: isHeader,
              align: 'auto',
            });
          }
        }
        state.cursorY = bottomY;
      }
      state.cursorY -= 10;
      continue;
    }

    const rawText = (block.text || '').trim();
    if (!rawText) continue;

    if (block.kind === 'heading') {
      const level = block.level || 1;
      const fontSize = level === 1 ? 18 : level === 2 ? 14.5 : level === 3 ? 12.5 : 11.5;
      const lineH = fontSize * 1.4;
      const lines = wrapUnicodeTextLines(rawText, fontBold, fontSize, contentW, { bold: true });
      ensureSpace(lines.length * lineH + 14);
      state.cursorY -= level === 1 ? 8 : 6;
      const col = parseHexColor(block.colorHex, { r: 0.07, g: 0.11, b: 0.2 });
      for (const ln of lines) {
        state.cursorY -= lineH;
        await drawUnicodeSafeLine(pdfDoc, state.page, ln, {
          x: margin,
          y: state.cursorY + fontSize * 0.2,
          maxWidth: contentW,
          size: fontSize,
          font: fontBold,
          color: col,
          bold: true,
          align: 'auto',
        });
      }
      if (level === 1) {
        state.page.drawLine({
          start: { x: margin, y: state.cursorY - 2 },
          end: { x: pageW - margin, y: state.cursorY - 2 },
          thickness: 0.7,
          color: rgb(0.84, 0.87, 0.91),
        });
        state.cursorY -= 8;
      } else {
        state.cursorY -= 4;
      }
      continue;
    }

    if (block.kind === 'code') {
      const fontSize = 9;
      const lineH = 13;
      const lines = wrapUnicodeTextLines(rawText, fontMono, fontSize, contentW - 18, {
        fontFamily: 'Courier',
      });
      const boxH = lines.length * lineH + 12;
      ensureSpace(boxH + 8);
      state.page.drawRectangle({
        x: margin,
        y: state.cursorY - boxH,
        width: contentW,
        height: boxH,
        color: rgb(0.95, 0.96, 0.98),
        borderColor: rgb(0.84, 0.87, 0.91),
        borderWidth: 0.6,
      });
      state.cursorY -= 6;
      for (const ln of lines) {
        state.cursorY -= lineH;
        await drawUnicodeSafeLine(pdfDoc, state.page, ln, {
          x: margin + 9,
          y: state.cursorY + 3,
          maxWidth: contentW - 18,
          size: fontSize,
          font: fontMono,
          color: { r: 0.12, g: 0.16, b: 0.24 },
          fontFamily: 'Courier',
        });
      }
      state.cursorY -= 12;
      continue;
    }

    if (block.kind === 'quote') {
      const fontSize = 10.5;
      const lineH = 15.5;
      const lines = wrapUnicodeTextLines(rawText, fontItalic, fontSize, contentW - 18, {
        italic: true,
      });
      const boxH = lines.length * lineH + 6;
      ensureSpace(boxH + 8);
      state.page.drawLine({
        start: { x: margin + 4, y: state.cursorY },
        end: { x: margin + 4, y: state.cursorY - boxH },
        thickness: 2,
        color: rgb(0.35, 0.48, 0.72),
      });
      for (const ln of lines) {
        state.cursorY -= lineH;
        await drawUnicodeSafeLine(pdfDoc, state.page, ln, {
          x: margin + 14,
          y: state.cursorY + 2,
          maxWidth: contentW - 18,
          size: fontSize,
          font: fontItalic,
          color: { r: 0.28, g: 0.34, b: 0.44 },
          italic: true,
          align: 'auto',
        });
      }
      state.cursorY -= 8;
      continue;
    }

    if (block.kind === 'list') {
      const fontSize = 10.5;
      const lineH = 15.5;
      const indent = 16;
      const prefix = block.bulletPrefix || '-';
      const lines = wrapUnicodeTextLines(rawText, fontRegular, fontSize, contentW - indent, {
        bold: block.bold,
      });
      ensureSpace(lineH + 4);
      for (let idx = 0; idx < lines.length; idx++) {
        const ln = lines[idx];
        ensureSpace(lineH);
        state.cursorY -= lineH;
        if (idx === 0) {
          await drawUnicodeSafeLine(pdfDoc, state.page, prefix, {
            x: margin + 4,
            y: state.cursorY + 2,
            size: fontSize,
            font: fontBold,
            color: { r: 0.15, g: 0.2, b: 0.3 },
            bold: true,
          });
        }
        await drawUnicodeSafeLine(pdfDoc, state.page, ln, {
          x: margin + indent,
          y: state.cursorY + 2,
          maxWidth: contentW - indent,
          size: fontSize,
          font: block.bold ? fontBold : fontRegular,
          color: { r: 0.12, g: 0.16, b: 0.24 },
          bold: block.bold,
          align: 'auto',
        });
      }
      state.cursorY -= 3;
      continue;
    }

    // Standard paragraph (supports ALL world languages + auto-RTL alignment)
    const fontSize = 10.5;
    const lineH = 15.6;
    const font = block.bold ? fontBold : block.italic ? fontItalic : fontRegular;
    const col = parseHexColor(block.colorHex, { r: 0.12, g: 0.16, b: 0.24 });
    const lines = wrapUnicodeTextLines(rawText, font, fontSize, contentW, {
      bold: block.bold,
      italic: block.italic,
    });
    for (const ln of lines) {
      ensureSpace(lineH);
      state.cursorY -= lineH;
      if (ln) {
        await drawUnicodeSafeLine(pdfDoc, state.page, ln, {
          x: margin,
          y: state.cursorY + 2,
          maxWidth: contentW,
          size: fontSize,
          font,
          color: col,
          bold: block.bold,
          italic: block.italic,
          align: 'auto',
        });
      }
    }
    state.cursorY -= 6;
  }

  const outBytes = await saveAsPdf20(pdfDoc, {
    title: options.title || 'Converted Document',
    lang: options.lang,
  });
  return { bytes: outBytes, pageCount: pdfDoc.getPageCount() };
}

// ============================================================================
// 1. WORD (.docx) TO PDF (Full World-Language Unicode/RTL/Indic OOXML Parser)
// ============================================================================
export async function convertWordDocxToPdf(
  docxBytes: Uint8Array,
  title = 'Word Document',
  lang?: string,
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const zip = await JSZip.loadAsync(docxBytes);
  const docXmlFile = zip.file('word/document.xml');
  if (!docXmlFile) {
    throw new Error('Invalid Word (.docx) file — word/document.xml not found.');
  }
  const xml = await docXmlFile.async('string');

  const relMap = new Map<string, string>();
  const relsFile = zip.file('word/_rels/document.xml.rels');
  if (relsFile) {
    const relsXml = await relsFile.async('string');
    const relRe = /<Relationship\b[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g;
    let m: RegExpExecArray | null;
    while ((m = relRe.exec(relsXml)) !== null) {
      relMap.set(m[1], m[2]);
    }
  }

  const bodyMatch = xml.match(/<w:body[^>]*>([\s\S]*?)<\/w:body>/);
  const bodyXml = bodyMatch ? bodyMatch[1] : xml;

  const blocks: RichBlock[] = [];
  const topRe = /<(w:p|w:tbl)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g;
  let match: RegExpExecArray | null;

  const extractParagraphText = (pXml: string): string => {
    const parts: string[] = [];
    const tokenRe = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\s*\/>|<w:br\s*\/?>/g;
    let tm: RegExpExecArray | null;
    while ((tm = tokenRe.exec(pXml)) !== null) {
      if (tm[0].startsWith('<w:tab')) parts.push('    ');
      else if (tm[0].startsWith('<w:br')) parts.push('\n');
      else parts.push(decodeXmlEntities(tm[1] || ''));
    }
    return parts.join('');
  };

  while ((match = topRe.exec(bodyXml)) !== null) {
    const tag = match[1];
    const inner = match[2];

    if (tag === 'w:tbl') {
      const rows: string[][] = [];
      const rowRe = /<w:tr(?:\s[^>]*)?>([\s\S]*?)<\/w:tr>/g;
      let rm: RegExpExecArray | null;
      while ((rm = rowRe.exec(inner)) !== null) {
        const rowCells: string[] = [];
        const cellRe = /<w:tc(?:\s[^>]*)?>([\s\S]*?)<\/w:tc>/g;
        let cm: RegExpExecArray | null;
        while ((cm = cellRe.exec(rm[1])) !== null) {
          const cellParas: string[] = [];
          const pRe = /<w:p(?:\s[^>]*)?>([\s\S]*?)<\/w:p>/g;
          let pm: RegExpExecArray | null;
          while ((pm = pRe.exec(cm[1])) !== null) {
            const t = extractParagraphText(pm[1]).trim();
            if (t) cellParas.push(t);
          }
          rowCells.push(cellParas.join('\n'));
        }
        if (rowCells.length > 0) rows.push(rowCells);
      }
      if (rows.length > 0) {
        blocks.push({ kind: 'table', rows });
      }
      continue;
    }

    const blipRe = /r:embed="([^"]+)"/g;
    let bm: RegExpExecArray | null;
    while ((bm = blipRe.exec(inner)) !== null) {
      const target = relMap.get(bm[1]);
      if (target) {
        const mediaPath = target.startsWith('word/') ? target : `word/${target.replace(/^\/+/, '')}`;
        const mediaFile = zip.file(mediaPath);
        if (mediaFile) {
          const lower = mediaPath.toLowerCase();
          if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg')) {
            const imgBytes = await mediaFile.async('uint8array');
            blocks.push({
              kind: 'image',
              imageBytes: imgBytes,
              imageMime: lower.endsWith('.png') ? 'png' : 'jpg',
            });
          }
        }
      }
    }

    const text = extractParagraphText(inner).trim();
    if (!text) continue;

    const styleMatch = inner.match(/<w:pStyle\s+w:val="([^"]+)"/);
    const styleVal = (styleMatch?.[1] || '').toLowerCase();
    const isList = /<w:numPr\b/.test(inner);
    const hasBold = /<w:b(?:\s|\/|>)/.test(inner) && !/<w:b\s+w:val="0"/.test(inner);
    const hasItalic = /<w:i(?:\s|\/|>)/.test(inner) && !/<w:i\s+w:val="0"/.test(inner);
    const colorMatch = inner.match(/<w:color\s+w:val="([0-9a-fA-F]{6})"/);

    if (/heading1|^title$/.test(styleVal)) {
      blocks.push({ kind: 'heading', level: 1, text, colorHex: colorMatch?.[1] });
    } else if (/heading2|subtitle/.test(styleVal)) {
      blocks.push({ kind: 'heading', level: 2, text, colorHex: colorMatch?.[1] });
    } else if (/heading[3-6]/.test(styleVal)) {
      blocks.push({ kind: 'heading', level: 3, text, colorHex: colorMatch?.[1] });
    } else if (isList) {
      blocks.push({ kind: 'list', text, bulletPrefix: '-', bold: hasBold });
    } else {
      blocks.push({
        kind: 'paragraph',
        text,
        bold: hasBold,
        italic: hasItalic,
        colorHex: colorMatch?.[1],
      });
    }
  }

  if (blocks.length === 0) {
    blocks.push({ kind: 'paragraph', text: '(Empty Word document)' });
  }

  return createPaginatedPdfFromBlocks(blocks, { title, lang });
}

// ============================================================================
// 2. EXCEL (.xlsx / .xls / .csv) TO PDF (Full World-Language Unicode/RTL/Indic)
// ============================================================================
export interface ExcelToPdfOptions {
  orientation?: 'auto' | 'portrait' | 'landscape';
  sheetNames?: string[];
  title?: string;
  lang?: string;
}

export async function convertExcelToPdf(
  fileBytes: Uint8Array,
  filename = 'Spreadsheet.xlsx',
  options: ExcelToPdfOptions = {},
): Promise<{ bytes: Uint8Array; pageCount: number; sheetCount: number }> {
  const wb = XLSX.read(fileBytes, { type: 'array' });
  const availableSheets = wb.SheetNames || [];
  if (availableSheets.length === 0) {
    throw new Error('No worksheets found in this spreadsheet.');
  }

  const targetSheets =
    options.sheetNames && options.sheetNames.length > 0
      ? availableSheets.filter((s) => options.sheetNames!.includes(s))
      : availableSheets;

  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  for (const sheetName of targetSheets) {
    const ws = wb.Sheets[sheetName];
    if (!ws) continue;
    const rawRows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });
    const rows = rawRows
      .map((r) => (Array.isArray(r) ? r.map((cell) => String(cell ?? '')) : []))
      .filter((r) => r.some((c) => c.trim().length > 0));

    if (rows.length === 0) continue;

    const colCount = Math.max(1, ...rows.map((r) => r.length));
    const useLandscape =
      options.orientation === 'landscape' ||
      (options.orientation !== 'portrait' && colCount >= 6);

    const pageW = useLandscape ? A4_H : A4_W;
    const pageH = useLandscape ? A4_W : A4_H;
    const margin = 34;
    const usableW = pageW - margin * 2;

    const maxLens = Array.from({ length: colCount }, (_, c) => {
      let best = 6;
      for (let r = 0; r < Math.min(rows.length, 80); r++) {
        best = Math.max(best, Math.min(36, (rows[r][c] || '').length + 2));
      }
      return best;
    });
    const totalLen = maxLens.reduce((a, b) => a + b, 0) || colCount;
    const colWidths = maxLens.map((l) => Math.max(36, (l / totalLen) * usableW));
    const widthSum = colWidths.reduce((a, b) => a + b, 0);
    const scaledWidths = colWidths.map((w) => (w / widthSum) * usableW);

    const fontSize = colCount > 10 ? 7 : colCount > 6 ? 8 : 9;
    const lineH = fontSize * 1.38;
    const padX = 4;
    const padY = 4;

    const headerRow = rows[0];
    let page = pdfDoc.addPage([pageW, pageH]);
    let cursorY = pageH - margin;

    const drawSheetBanner = async (cont: boolean) => {
      await drawUnicodeSafeLine(pdfDoc, page, `${sheetName}${cont ? ' (continued)' : ''}`, {
        x: margin,
        y: cursorY - 12,
        maxWidth: usableW,
        size: 11.5,
        font: fontBold,
        color: { r: 0.08, g: 0.14, b: 0.25 },
        bold: true,
        align: 'auto',
      });
      cursorY -= 22;
    };

    const drawRow = async (cells: string[], isHeader: boolean, zebra: boolean) => {
      const f = isHeader ? fontBold : fontRegular;
      const wrapped = scaledWidths.map((w, idx) =>
        wrapUnicodeTextLines(cells[idx] || '', f, fontSize, Math.max(12, w - padX * 2), {
          bold: isHeader,
        }).slice(0, 4),
      );
      const maxLines = Math.max(1, ...wrapped.map((l) => l.length));
      const rowH = maxLines * lineH + padY * 2;

      if (cursorY - rowH < margin) {
        page = pdfDoc.addPage([pageW, pageH]);
        cursorY = pageH - margin;
        await drawSheetBanner(true);
        if (!isHeader) {
          await drawRow(headerRow, true, false);
        }
      }

      const topY = cursorY;
      const bottomY = topY - rowH;

      if (isHeader) {
        page.drawRectangle({
          x: margin,
          y: bottomY,
          width: usableW,
          height: rowH,
          color: rgb(0.14, 0.24, 0.42),
        });
      } else if (zebra) {
        page.drawRectangle({
          x: margin,
          y: bottomY,
          width: usableW,
          height: rowH,
          color: rgb(0.965, 0.975, 0.99),
        });
      }

      let x = margin;
      for (let c = 0; c < colCount; c++) {
        const cw = scaledWidths[c];
        page.drawRectangle({
          x,
          y: bottomY,
          width: cw,
          height: rowH,
          borderColor: isHeader ? rgb(0.24, 0.34, 0.52) : rgb(0.82, 0.85, 0.9),
          borderWidth: 0.45,
        });
        const cellLines = wrapped[c];
        for (let li = 0; li < cellLines.length; li++) {
          const ln = cellLines[li];
          if (!ln) continue;
          await drawUnicodeSafeLine(pdfDoc, page, ln, {
            x: x + padX,
            y: topY - padY - fontSize - li * lineH,
            maxWidth: Math.max(10, cw - padX * 2),
            size: fontSize,
            font: f,
            color: isHeader ? { r: 1, g: 1, b: 1 } : { r: 0.1, g: 0.14, b: 0.22 },
            bold: isHeader,
            align: 'auto',
          });
        }
        x += cw;
      }

      cursorY = bottomY;
    };

    await drawSheetBanner(false);
    await drawRow(headerRow, true, false);
    for (let r = 1; r < rows.length; r++) {
      await drawRow(rows[r], false, r % 2 === 0);
    }
  }

  if (pdfDoc.getPageCount() === 0) {
    const p = pdfDoc.addPage([A4_W, A4_H]);
    p.drawText('No non-empty cells found in spreadsheet.', {
      x: 48,
      y: A4_H - 64,
      size: 11,
      font: fontRegular,
      color: rgb(0.3, 0.35, 0.45),
    });
  }

  const outBytes = await saveAsPdf20(pdfDoc, {
    title: options.title || filename.replace(/\.[^.]+$/, ''),
    lang: options.lang,
  });
  return { bytes: outBytes, pageCount: pdfDoc.getPageCount(), sheetCount: targetSheets.length };
}

// ============================================================================
// 3. POWERPOINT (.pptx) TO PDF (Full World-Language Unicode/RTL/Indic)
// ============================================================================
export async function convertPowerPointToPdf(
  pptxBytes: Uint8Array,
  title = 'Presentation',
  lang?: string,
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const zip = await JSZip.loadAsync(pptxBytes);

  let slideW = 960;
  let slideH = 540;
  const presFile = zip.file('ppt/presentation.xml');
  if (presFile) {
    const presXml = await presFile.async('string');
    const szMatch = presXml.match(/<p:sldSz\b[^>]*cx="(\d+)"[^>]*cy="(\d+)"/);
    if (szMatch) {
      slideW = Math.max(200, Math.round(parseInt(szMatch[1], 10) / 12700));
      slideH = Math.max(150, Math.round(parseInt(szMatch[2], 10) / 12700));
    }
  }

  const slideFiles = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const na = parseInt(a.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
      const nb = parseInt(b.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
      return na - nb;
    });

  if (slideFiles.length === 0) {
    throw new Error('Invalid PowerPoint (.pptx) file — no slides found.');
  }

  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  for (const slidePath of slideFiles) {
    const slideXml = await zip.file(slidePath)!.async('string');
    const page = pdfDoc.addPage([slideW, slideH]);

    const bgMatch = slideXml.match(/<p:bg>[\s\S]*?<a:srgbClr\s+val="([0-9a-fA-F]{6})"/);
    if (bgMatch) {
      const c = parseHexColor(bgMatch[1], { r: 1, g: 1, b: 1 });
      page.drawRectangle({ x: 0, y: 0, width: slideW, height: slideH, color: rgb(c.r, c.g, c.b) });
    } else {
      page.drawRectangle({ x: 0, y: 0, width: slideW, height: slideH, color: rgb(1, 1, 1) });
    }

    const slideNum = slidePath.match(/slide(\d+)\.xml/i)?.[1] || '1';
    const relMap = new Map<string, string>();
    const relsFile = zip.file(`ppt/slides/_rels/slide${slideNum}.xml.rels`);
    if (relsFile) {
      const relsXml = await relsFile.async('string');
      const relRe = /<Relationship\b[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g;
      let rm: RegExpExecArray | null;
      while ((rm = relRe.exec(relsXml)) !== null) {
        relMap.set(rm[1], rm[2]);
      }
    }

    const picRe = /<p:pic\b[^>]*>([\s\S]*?)<\/p:pic>/g;
    let pm: RegExpExecArray | null;
    while ((pm = picRe.exec(slideXml)) !== null) {
      const picXml = pm[1];
      const embedMatch = picXml.match(/r:embed="([^"]+)"/);
      const offMatch = picXml.match(/<a:off\s+x="(-?\d+)"\s+y="(-?\d+)"/);
      const extMatch = picXml.match(/<a:ext\s+cx="(\d+)"\s+cy="(\d+)"/);
      if (!embedMatch || !offMatch || !extMatch) continue;

      const target = relMap.get(embedMatch[1]);
      if (!target) continue;
      const cleanPath = target.replace(/^\.\.\//, 'ppt/');
      const mediaFile = zip.file(cleanPath);
      if (!mediaFile) continue;

      const lower = cleanPath.toLowerCase();
      if (!lower.endsWith('.png') && !lower.endsWith('.jpg') && !lower.endsWith('.jpeg')) continue;
      try {
        const imgBytes = await mediaFile.async('uint8array');
        const img = lower.endsWith('.png')
          ? await pdfDoc.embedPng(imgBytes)
          : await pdfDoc.embedJpg(imgBytes);
        const x = parseInt(offMatch[1], 10) / 12700;
        const yTop = parseInt(offMatch[2], 10) / 12700;
        const w = parseInt(extMatch[1], 10) / 12700;
        const h = parseInt(extMatch[2], 10) / 12700;
        page.drawImage(img, { x, y: slideH - yTop - h, width: w, height: h });
      } catch {
        // Ignore non-standard image encodings
      }
    }

    const spRe = /<p:sp\b[^>]*>([\s\S]*?)<\/p:sp>/g;
    let sm: RegExpExecArray | null;
    let fallbackCursorY = slideH - 54;

    while ((sm = spRe.exec(slideXml)) !== null) {
      const spXml = sm[1];
      const offMatch = spXml.match(/<a:off\s+x="(-?\d+)"\s+y="(-?\d+)"/);
      const extMatch = spXml.match(/<a:ext\s+cx="(\d+)"\s+cy="(\d+)"/);
      const shapeFill = spXml.match(/<p:spPr>[\s\S]*?<a:solidFill>[\s\S]*?<a:srgbClr\s+val="([0-9a-fA-F]{6})"/);

      const hasCoords = Boolean(offMatch && extMatch);
      const boxX = hasCoords ? parseInt(offMatch![1], 10) / 12700 : 48;
      const boxYTop = hasCoords ? parseInt(offMatch![2], 10) / 12700 : slideH - fallbackCursorY;
      const boxW = hasCoords ? Math.max(40, parseInt(extMatch![1], 10) / 12700) : slideW - 96;
      const boxH = hasCoords ? Math.max(20, parseInt(extMatch![2], 10) / 12700) : 100;

      if (shapeFill && hasCoords) {
        const fc = parseHexColor(shapeFill[1]);
        page.drawRectangle({
          x: boxX,
          y: slideH - boxYTop - boxH,
          width: boxW,
          height: boxH,
          color: rgb(fc.r, fc.g, fc.b),
        });
      }

      const txBodyMatch = spXml.match(/<p:txBody>([\s\S]*?)<\/p:txBody>/);
      if (!txBodyMatch) continue;
      const isTitle = /type="title"|type="ctrTitle"/.test(spXml);

      let localY = slideH - boxYTop - 6;
      const pRe = /<a:p(?:\s[^>]*)?>([\s\S]*?)<\/a:p>/g;
      let pMatch: RegExpExecArray | null;
      while ((pMatch = pRe.exec(txBodyMatch[1])) !== null) {
        const pInner = pMatch[1];
        const tRe = /<a:t>([\s\S]*?)<\/a:t>/g;
        const pieces: string[] = [];
        let tm: RegExpExecArray | null;
        while ((tm = tRe.exec(pInner)) !== null) {
          pieces.push(decodeXmlEntities(tm[1]));
        }
        const text = pieces.join('').trim();
        if (!text) continue;

        const szMatch = pInner.match(/\bsz="(\d+)"/);
        const fontSize = szMatch
          ? Math.max(8, Math.min(54, parseInt(szMatch[1], 10) / 100))
          : isTitle
            ? 24
            : 14;
        const bold = isTitle || /\bb="1"/.test(pInner);
        const colMatch = pInner.match(/<a:solidFill>[\s\S]*?<a:srgbClr\s+val="([0-9a-fA-F]{6})"/);
        const textCol = parseHexColor(colMatch?.[1], { r: 0.08, g: 0.12, b: 0.2 });
        const f = bold ? fontBold : fontRegular;
        const lines = wrapUnicodeTextLines(text, f, fontSize, Math.max(30, boxW - 8), { bold });
        const lineH = fontSize * 1.32;

        for (const ln of lines) {
          localY -= lineH;
          if (localY < 10) break;
          await drawUnicodeSafeLine(pdfDoc, page, ln, {
            x: Math.max(12, boxX + 4),
            y: localY,
            maxWidth: Math.max(30, boxW - 8),
            size: fontSize,
            font: f,
            color: textCol,
            bold,
            align: 'auto',
          });
        }
        localY -= 4;
        if (!hasCoords) fallbackCursorY = localY - 8;
      }
    }
  }

  const outBytes = await saveAsPdf20(pdfDoc, { title, lang });
  return { bytes: outBytes, pageCount: pdfDoc.getPageCount() };
}

// ============================================================================
// 4. HTML TO PDF (Safe Sanitized Structured HTML → Full World-Language PDF)
// ============================================================================
export interface HtmlToPdfOptions {
  title?: string;
  lang?: string;
  pageSize?: 'a4' | 'letter';
  landscape?: boolean;
}

function parseHtmlWithRegexFallback(html: string): RichBlock[] {
  const cleaned = html
    .replace(/<(script|style|noscript|iframe|object|embed)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');

  const blocks: RichBlock[] = [];
  const blockRe = /<(h[1-4]|p|li|blockquote|pre|table|hr)\b[^>]*>([\s\S]*?)<\/\1>|<hr\s*\/?>/gi;
  let m: RegExpExecArray | null;

  const stripTags = (s: string) =>
    decodeXmlEntities(s.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' '))
      .replace(/[ \t]+/g, ' ')
      .trim();

  while ((m = blockRe.exec(cleaned)) !== null) {
    if (!m[1]) {
      blocks.push({ kind: 'hr' });
      continue;
    }
    const tag = m[1].toLowerCase();
    const inner = m[2] || '';

    if (tag === 'table') {
      const rows: string[][] = [];
      const trRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
      let trm: RegExpExecArray | null;
      while ((trm = trRe.exec(inner)) !== null) {
        const cells: string[] = [];
        const tdRe = /<(?:th|td)\b[^>]*>([\s\S]*?)<\/(?:th|td)>/gi;
        let tdm: RegExpExecArray | null;
        while ((tdm = tdRe.exec(trm[1])) !== null) {
          cells.push(stripTags(tdm[1]));
        }
        if (cells.length > 0) rows.push(cells);
      }
      if (rows.length > 0) blocks.push({ kind: 'table', rows });
      continue;
    }

    const txt = stripTags(inner);
    if (!txt) continue;

    if (tag.startsWith('h')) {
      blocks.push({ kind: 'heading', level: parseInt(tag[1], 10), text: txt });
    } else if (tag === 'li') {
      blocks.push({ kind: 'list', text: txt, bulletPrefix: '-' });
    } else if (tag === 'blockquote') {
      blocks.push({ kind: 'quote', text: txt });
    } else if (tag === 'pre') {
      blocks.push({ kind: 'code', text: txt });
    } else {
      blocks.push({ kind: 'paragraph', text: txt });
    }
  }

  if (blocks.length === 0) {
    const plain = stripTags(cleaned);
    if (plain) blocks.push({ kind: 'paragraph', text: plain });
  }
  return blocks;
}

export async function convertHtmlToPdf(
  htmlContent: string,
  options: HtmlToPdfOptions = {},
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const trimmed = (htmlContent || '').trim();
  if (!trimmed) {
    throw new Error('Please paste HTML markup or upload an .html file.');
  }

  let blocks: RichBlock[] = [];
  let inferredTitle = options.title;

  if (typeof DOMParser !== 'undefined') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(trimmed, 'text/html');
    if (!inferredTitle && doc.title?.trim()) {
      inferredTitle = doc.title.trim();
    }

    doc.querySelectorAll('script, style, noscript, iframe, object, embed').forEach((el) => el.remove());

    const walk = (node: Node) => {
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const el = node as Element;
      const tag = el.tagName.toLowerCase();

      if (tag === 'hr') {
        blocks.push({ kind: 'hr' });
        return;
      }
      if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') {
        const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (text) blocks.push({ kind: 'heading', level: parseInt(tag[1], 10), text });
        return;
      }
      if (tag === 'pre') {
        const text = (el.textContent || '').trim();
        if (text) blocks.push({ kind: 'code', text });
        return;
      }
      if (tag === 'blockquote') {
        const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (text) blocks.push({ kind: 'quote', text });
        return;
      }
      if (tag === 'ul' || tag === 'ol') {
        const items = Array.from(el.children).filter((c) => c.tagName.toLowerCase() === 'li');
        items.forEach((li, idx) => {
          const text = (li.textContent || '').replace(/\s+/g, ' ').trim();
          if (text) {
            blocks.push({
              kind: 'list',
              text,
              bulletPrefix: tag === 'ol' ? `${idx + 1}.` : '-',
            });
          }
        });
        return;
      }
      if (tag === 'table') {
        const rows: string[][] = [];
        el.querySelectorAll('tr').forEach((tr) => {
          const cells = Array.from(tr.querySelectorAll('th, td')).map((c) =>
            (c.textContent || '').replace(/\s+/g, ' ').trim(),
          );
          if (cells.length > 0) rows.push(cells);
        });
        if (rows.length > 0) blocks.push({ kind: 'table', rows });
        return;
      }
      if (tag === 'p') {
        const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (text) {
          const hasOnlyStrong = el.children.length === 1 && /^(strong|b)$/i.test(el.children[0].tagName);
          const hasOnlyEm = el.children.length === 1 && /^(em|i)$/i.test(el.children[0].tagName);
          blocks.push({ kind: 'paragraph', text, bold: hasOnlyStrong, italic: hasOnlyEm });
        }
        return;
      }
      if (tag === 'img') {
        const src = el.getAttribute('src') || '';
        const dataMatch = src.match(/^data:image\/(png|jpe?g);base64,(.+)$/i);
        if (dataMatch) {
          try {
            const binary = atob(dataMatch[2]);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
            blocks.push({
              kind: 'image',
              imageBytes: bytes,
              imageMime: dataMatch[1].toLowerCase() === 'png' ? 'png' : 'jpg',
            });
          } catch {
            // Skip invalid data URI
          }
        }
        return;
      }

      let directText = '';
      el.childNodes.forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          directText += child.textContent || '';
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          if (directText.trim()) {
            blocks.push({ kind: 'paragraph', text: directText.replace(/\s+/g, ' ').trim() });
            directText = '';
          }
          walk(child);
        }
      });
      if (directText.trim()) {
        blocks.push({ kind: 'paragraph', text: directText.replace(/\s+/g, ' ').trim() });
      }
    };

    if (doc.body) {
      walk(doc.body);
    }
  } else {
    blocks = parseHtmlWithRegexFallback(trimmed);
  }

  if (blocks.length === 0) {
    blocks = parseHtmlWithRegexFallback(trimmed);
  }
  if (blocks.length === 0) {
    blocks.push({ kind: 'paragraph', text: '(Empty HTML document)' });
  }

  return createPaginatedPdfFromBlocks(blocks, {
    title: inferredTitle || 'HTML Document',
    lang: options.lang,
    pageSize: options.pageSize || 'a4',
    landscape: options.landscape,
  });
}

// ============================================================================
// 5. EDITABLE DOCS & SHEETS PRE-PDF FORM STUDIO ENGINE
//    Allows adjusting spaces, realigning MCQs so options never split across pages,
//    inserting page breaks, and reserving fillable Text/Descriptive/OMR boxes
//    BEFORE converting Word (.docx) or Excel (.xlsx/.xls/.csv) into Fillable PDF.
// ============================================================================
export interface EditableAnswerSlot {
  kind: 'text' | 'textarea' | 'omr' | 'dropdown';
  heightPt: number;
  maxWords?: number;
  label?: string;
  options?: string[];
  omrLayout?: 'horizontal' | 'vertical';
}

export interface EditableDocBlock {
  id: string;
  kind: 'heading' | 'paragraph' | 'list' | 'quote' | 'code' | 'table' | 'image' | 'hr' | 'spacer';
  level?: number;
  text?: string;
  bold?: boolean;
  italic?: boolean;
  colorHex?: string;
  bulletPrefix?: string;
  rows?: string[][];
  imageBytes?: Uint8Array;
  imageMime?: 'png' | 'jpg';
  spacerHeightPt?: number;
  spaceAfterPt?: number;
  pageBreakBefore?: boolean;
  keepWithNext?: boolean;
  answerSlot?: EditableAnswerSlot;
  /** Optional Line OMR group linking selected MCQ option lines into aligned circular OMR bubbles */
  omrGroupId?: string;
  omrBubbleCode?: string;
  omrGroupName?: string;
}

export interface EditableDocRenderOptions {
  title?: string;
  lang?: string;
  pageSize?: 'a4' | 'letter';
  landscape?: boolean;
  marginPt?: number;
  baseFontSize?: number; // default 10.5
  lineSpacing?: number; // multiplier: 1.32 compact, 1.48 normal, 1.65 relaxed
  paragraphGapPt?: number; // default 6
}

export interface DocPageEstimate {
  pageCount: number;
  blockPageMap: Record<string, number>;
  autoBreakBeforeIds: string[];
}

function isLikelyOptionLine(block: EditableDocBlock): boolean {
  const txt = (block.text || '').trim();
  if (!txt) return false;
  if (/^\(?[a-eA-E][.):\]]\s+/.test(txt)) return true;
  if (/^[a-eA-E]\)\s+/.test(txt)) return true;
  return false;
}

function isLikelyMcqStem(block: EditableDocBlock): boolean {
  if (block.kind === 'heading' || block.kind === 'table' || block.kind === 'hr' || block.kind === 'spacer') {
    return false;
  }
  const txt = (block.text || '').trim();
  if (!txt || isLikelyOptionLine(block)) return false;
  if (/^(?:Q\.?\s*)?\d{1,3}[.)]\s+/i.test(txt)) return true;
  if (block.bold && (txt.endsWith(':') || txt.endsWith('?') || txt.length > 12)) return true;
  return false;
}

/**
 * Automatically groups MCQ question stems with their following option lines
 * (whether `(a)/(b)/(c)/(d)` or bulleted list options) using `keepWithNext`
 * so no MCQ option ever splits onto the next page.
 */
export function applyAutoGroupMcqs(blocks: EditableDocBlock[]): EditableDocBlock[] {
  const next = blocks.map((b) => ({ ...b }));
  for (let i = 0; i < next.length; i++) {
    const b = next[i];
    if (b.kind === 'heading') {
      // Keep headings glued to at least the first item below them
      if (i + 1 < next.length && !next[i + 1].pageBreakBefore) {
        b.keepWithNext = true;
      }
      continue;
    }
    if (!isLikelyMcqStem(b)) continue;

    // Look ahead for 2..6 contiguous option lines (lettered or list bullets)
    let j = i + 1;
    let optCount = 0;
    while (j < next.length && optCount < 6) {
      const cand = next[j];
      if (cand.pageBreakBefore || cand.kind === 'heading' || cand.kind === 'table' || cand.kind === 'spacer') {
        break;
      }
      const isOpt =
        isLikelyOptionLine(cand) ||
        (cand.kind === 'list' && !isLikelyMcqStem(cand) && (cand.text || '').trim().length < 180);
      if (!isOpt) break;
      optCount++;
      j++;
    }

    if (optCount >= 2) {
      // Mark stem + options[0..optCount-2] as keepWithNext so the whole MCQ moves together
      b.keepWithNext = true;
      for (let k = i + 1; k < i + optCount; k++) {
        next[k].keepWithNext = true;
      }
      next[i + optCount].keepWithNext = false;
      i = i + optCount;
    }
  }
  return next;
}

/**
 * Automatically detects all MCQ questions with 2–6 option lines and attaches aligned
 * Line OMR bubble groups (A, B, C, D...) directly beside each option line while also
 * keeping each MCQ together on the same page.
 */
export function applyAutoAttachLineOmr(blocks: EditableDocBlock[]): {
  blocks: EditableDocBlock[];
  groupCount: number;
} {
  const next = applyAutoGroupMcqs(blocks);
  let groupCount = 0;
  const stamp = Date.now();

  for (let i = 0; i < next.length; i++) {
    const b = next[i];
    if (!isLikelyMcqStem(b)) continue;

    let j = i + 1;
    const optionIndices: number[] = [];
    while (j < next.length && optionIndices.length < 6) {
      const cand = next[j];
      if (cand.pageBreakBefore || cand.kind === 'heading' || cand.kind === 'table' || cand.kind === 'spacer') {
        break;
      }
      const isOpt =
        isLikelyOptionLine(cand) ||
        (cand.kind === 'list' && !isLikelyMcqStem(cand) && (cand.text || '').trim().length < 180);
      if (!isOpt) break;
      optionIndices.push(j);
      j++;
    }

    if (optionIndices.length >= 2) {
      groupCount++;
      const groupId = `doc_omr_grp_${stamp}_${groupCount}`;
      const groupName = `MCQ_Q${groupCount}`;
      optionIndices.forEach((blkIdx, optIdx) => {
        const blk = next[blkIdx];
        blk.omrGroupId = groupId;
        blk.omrGroupName = groupName;
        blk.omrBubbleCode = getOmrBubbleCode(blk.text || '', optIdx);
      });
      i = optionIndices[optionIndices.length - 1];
    }
  }

  return { blocks: next, groupCount };
}

/**
 * Parse a Word (.docx) file directly into editable document blocks without
 * immediately locking it into a PDF. Automatically groups MCQs so options
 * stay together on the same page.
 */
export async function parseWordDocxToBlocks(docxBytes: Uint8Array): Promise<EditableDocBlock[]> {
  const zip = await JSZip.loadAsync(docxBytes);
  const docXmlFile = zip.file('word/document.xml');
  if (!docXmlFile) {
    throw new Error('Invalid Word (.docx) file — word/document.xml not found.');
  }
  const xml = await docXmlFile.async('string');

  const relMap = new Map<string, string>();
  const relsFile = zip.file('word/_rels/document.xml.rels');
  if (relsFile) {
    const relsXml = await relsFile.async('string');
    const relRe = /<Relationship\b[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g;
    let m: RegExpExecArray | null;
    while ((m = relRe.exec(relsXml)) !== null) {
      relMap.set(m[1], m[2]);
    }
  }

  const bodyMatch = xml.match(/<w:body[^>]*>([\s\S]*?)<\/w:body>/);
  const bodyXml = bodyMatch ? bodyMatch[1] : xml;

  const blocks: EditableDocBlock[] = [];
  let seq = 1;
  const nextId = () => `docblk_${seq++}`;
  const topRe = /<(w:p|w:tbl)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g;
  let match: RegExpExecArray | null;

  const extractParagraphText = (pXml: string): string => {
    const parts: string[] = [];
    const tokenRe = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\s*\/>|<w:br(?:\s[^>]*)?\/?>/g;
    let tm: RegExpExecArray | null;
    while ((tm = tokenRe.exec(pXml)) !== null) {
      if (tm[0].startsWith('<w:tab')) parts.push('    ');
      else if (tm[0].startsWith('<w:br')) parts.push('\n');
      else parts.push(decodeXmlEntities(tm[1] || ''));
    }
    return parts.join('');
  };

  let pendingPageBreak = false;

  while ((match = topRe.exec(bodyXml)) !== null) {
    const tag = match[1];
    const inner = match[2];

    if (tag === 'w:tbl') {
      const rows: string[][] = [];
      const rowRe = /<w:tr(?:\s[^>]*)?>([\s\S]*?)<\/w:tr>/g;
      let rm: RegExpExecArray | null;
      while ((rm = rowRe.exec(inner)) !== null) {
        const rowCells: string[] = [];
        const cellRe = /<w:tc(?:\s[^>]*)?>([\s\S]*?)<\/w:tc>/g;
        let cm: RegExpExecArray | null;
        while ((cm = cellRe.exec(rm[1])) !== null) {
          const cellParas: string[] = [];
          const pRe = /<w:p(?:\s[^>]*)?>([\s\S]*?)<\/w:p>/g;
          let pm: RegExpExecArray | null;
          while ((pm = pRe.exec(cm[1])) !== null) {
            const t = extractParagraphText(pm[1]).trim();
            if (t) cellParas.push(t);
          }
          rowCells.push(cellParas.join('\n'));
        }
        if (rowCells.length > 0) rows.push(rowCells);
      }
      if (rows.length > 0) {
        blocks.push({ id: nextId(), kind: 'table', rows, pageBreakBefore: pendingPageBreak || undefined });
        pendingPageBreak = false;
      }
      continue;
    }

    if (/<w:br\b[^>]*w:type="page"|<w:pageBreakBefore\b/.test(inner)) {
      pendingPageBreak = true;
    }

    const blipRe = /r:embed="([^"]+)"/g;
    let bm: RegExpExecArray | null;
    while ((bm = blipRe.exec(inner)) !== null) {
      const target = relMap.get(bm[1]);
      if (target) {
        const mediaPath = target.startsWith('word/') ? target : `word/${target.replace(/^\/+/, '')}`;
        const mediaFile = zip.file(mediaPath);
        if (mediaFile) {
          const lower = mediaPath.toLowerCase();
          if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg')) {
            const imgBytes = await mediaFile.async('uint8array');
            blocks.push({
              id: nextId(),
              kind: 'image',
              imageBytes: imgBytes,
              imageMime: lower.endsWith('.png') ? 'png' : 'jpg',
              pageBreakBefore: pendingPageBreak || undefined,
            });
            pendingPageBreak = false;
          }
        }
      }
    }

    const text = extractParagraphText(inner).trim();
    if (!text) continue;

    const styleMatch = inner.match(/<w:pStyle\s+w:val="([^"]+)"/);
    const styleVal = (styleMatch?.[1] || '').toLowerCase();
    const isList = /<w:numPr\b/.test(inner);
    const hasBold = /<w:b(?:\s|\/|>)/.test(inner) && !/<w:b\s+w:val="0"/.test(inner);
    const hasItalic = /<w:i(?:\s|\/|>)/.test(inner) && !/<w:i\s+w:val="0"/.test(inner);
    const colorMatch = inner.match(/<w:color\s+w:val="([0-9a-fA-F]{6})"/);

    if (/heading1|^title$/.test(styleVal)) {
      blocks.push({
        id: nextId(),
        kind: 'heading',
        level: 1,
        text,
        colorHex: colorMatch?.[1],
        pageBreakBefore: pendingPageBreak || undefined,
      });
    } else if (/heading2|subtitle/.test(styleVal)) {
      blocks.push({
        id: nextId(),
        kind: 'heading',
        level: 2,
        text,
        colorHex: colorMatch?.[1],
        pageBreakBefore: pendingPageBreak || undefined,
      });
    } else if (/heading[3-6]/.test(styleVal)) {
      blocks.push({
        id: nextId(),
        kind: 'heading',
        level: 3,
        text,
        colorHex: colorMatch?.[1],
        pageBreakBefore: pendingPageBreak || undefined,
      });
    } else if (isList) {
      blocks.push({
        id: nextId(),
        kind: 'list',
        text,
        bulletPrefix: '-',
        bold: hasBold,
        pageBreakBefore: pendingPageBreak || undefined,
      });
    } else {
      blocks.push({
        id: nextId(),
        kind: 'paragraph',
        text,
        bold: hasBold,
        italic: hasItalic,
        colorHex: colorMatch?.[1],
        pageBreakBefore: pendingPageBreak || undefined,
      });
    }
    pendingPageBreak = false;
  }

  if (blocks.length === 0) {
    blocks.push({ id: nextId(), kind: 'paragraph', text: '(Empty Word document)' });
  }

  return applyAutoGroupMcqs(blocks);
}

function estimateWrappedLineCount(text: string, fontSize: number, maxWidthPt: number): number {
  const safeWidth = Math.max(40, maxWidthPt);
  const avgCharPt = fontSize * 0.53;
  const charsPerLine = Math.max(8, Math.floor(safeWidth / avgCharPt));
  const rawLines = (text || '').split('\n');
  let total = 0;
  for (const rl of rawLines) {
    const trimmed = rl.trim();
    if (!trimmed) {
      total += 1;
    } else {
      total += Math.max(1, Math.ceil(trimmed.length / charsPerLine));
    }
  }
  return Math.max(1, total);
}

function estimateSingleBlockHeightPt(
  block: EditableDocBlock,
  contentW: number,
  baseFontSize: number,
  lineSpacing: number,
  paragraphGapPt: number,
): number {
  let h = 0;
  if (block.kind === 'spacer') {
    h = Math.max(8, block.spacerHeightPt ?? 40);
  } else if (block.kind === 'hr') {
    h = 18;
  } else if (block.kind === 'image') {
    h = 160;
  } else if (block.kind === 'table' && block.rows && block.rows.length > 0) {
    const colCount = Math.max(1, ...block.rows.map((r) => r.length));
    const colW = contentW / colCount;
    const fsz = Math.max(7.5, Math.min(baseFontSize - 1, colW / 9));
    const lh = fsz * 1.38;
    for (const row of block.rows) {
      const maxL = Math.max(
        1,
        ...Array.from({ length: colCount }, (_, c) => estimateWrappedLineCount(row[c] || '', fsz, colW - 10)),
      );
      h += maxL * lh + 10;
    }
    h += 10;
  } else {
    const txt = (block.text || '').trim();
    if (txt) {
      if (block.kind === 'heading') {
        const level = block.level || 1;
        const fsz = level === 1 ? baseFontSize + 7 : level === 2 ? baseFontSize + 4 : baseFontSize + 2;
        const lh = fsz * 1.4;
        const lines = estimateWrappedLineCount(txt, fsz, contentW);
        h = lines * lh + (level === 1 ? 16 : 10);
      } else if (block.kind === 'code') {
        const lines = estimateWrappedLineCount(txt, Math.max(8, baseFontSize - 1.5), contentW - 18);
        h = lines * 13 + 24;
      } else if (block.kind === 'quote') {
        const lines = estimateWrappedLineCount(txt, baseFontSize, contentW - 18);
        h = lines * (baseFontSize * lineSpacing) + 14;
      } else if (block.kind === 'list') {
        const lines = estimateWrappedLineCount(txt, baseFontSize, contentW - 16);
        h = lines * (baseFontSize * lineSpacing) + Math.max(2, paragraphGapPt * 0.5);
      } else {
        const lines = estimateWrappedLineCount(txt, baseFontSize, contentW);
        h = lines * (baseFontSize * lineSpacing) + paragraphGapPt;
      }
    }
  }
  if (block.answerSlot) {
    h += Math.max(20, block.answerSlot.heightPt) + 10;
  }
  if (block.spaceAfterPt && block.spaceAfterPt > 0) {
    h += block.spaceAfterPt;
  }
  return h;
}

/**
 * Live synchronous page-break estimator for the Docs Layout Editor so users can
 * immediately see where Page 1 / Page 2 / Page 3 breaks fall while adjusting spaces.
 */
export function estimateDocBlockPages(
  blocks: EditableDocBlock[],
  options: EditableDocRenderOptions = {},
): DocPageEstimate {
  const baseW = options.pageSize === 'letter' ? LETTER_W : A4_W;
  const baseH = options.pageSize === 'letter' ? LETTER_H : A4_H;
  const pageW = options.landscape ? baseH : baseW;
  const pageH = options.landscape ? baseW : baseH;
  const margin = options.marginPt ?? 44;
  const contentW = pageW - margin * 2;
  const usableH = pageH - margin * 2;
  const baseFontSize = options.baseFontSize ?? 10.5;
  const lineSpacing = options.lineSpacing ?? 1.46;
  const paragraphGapPt = options.paragraphGapPt ?? 6;

  let pageNum = 1;
  let cursor = usableH;
  const blockPageMap: Record<string, number> = {};
  const autoBreakBeforeIds: string[] = [];

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];

    if (b.pageBreakBefore && cursor < usableH - 1) {
      pageNum++;
      cursor = usableH;
    }

    // Calculate keepWithNext chain height (capped to 85% of a single page)
    let groupH = estimateSingleBlockHeightPt(b, contentW, baseFontSize, lineSpacing, paragraphGapPt);
    if (b.keepWithNext) {
      let j = i;
      while (j < blocks.length - 1 && blocks[j].keepWithNext && !blocks[j + 1].pageBreakBefore) {
        const nextH = estimateSingleBlockHeightPt(
          blocks[j + 1],
          contentW,
          baseFontSize,
          lineSpacing,
          paragraphGapPt,
        );
        if (groupH + nextH > usableH * 0.88) break;
        groupH += nextH;
        j++;
      }
    }

    const needed = Math.min(groupH, usableH * 0.92);
    if (cursor < usableH - 1 && cursor - needed < 0) {
      pageNum++;
      cursor = usableH;
      autoBreakBeforeIds.push(b.id);
    }

    blockPageMap[b.id] = pageNum;
    const ownH = estimateSingleBlockHeightPt(b, contentW, baseFontSize, lineSpacing, paragraphGapPt);
    cursor -= ownH;
    while (cursor < 0) {
      pageNum++;
      cursor += usableH;
    }
  }

  return {
    pageCount: Math.max(1, pageNum),
    blockPageMap,
    autoBreakBeforeIds,
  };
}

/**
 * Renders edited Word document blocks (with custom spacers, page breaks, MCQ keep-together
 * grouping, and reserved answer slots) into a PDF AND returns auto-placed Fillable PDF
 * form fields positioned inside every reserved answer space.
 */
export async function renderEditableDocBlocksToPdf(
  blocks: EditableDocBlock[],
  options: EditableDocRenderOptions = {},
): Promise<{
  bytes: Uint8Array;
  pageCount: number;
  generatedFields: NewAcroFormFieldSpec[];
}> {
  const pdfDoc = await PDFDocument.create();
  const baseW = options.pageSize === 'letter' ? LETTER_W : A4_W;
  const baseH = options.pageSize === 'letter' ? LETTER_H : A4_H;
  const pageW = options.landscape ? baseH : baseW;
  const pageH = options.landscape ? baseW : baseH;
  const margin = options.marginPt ?? 44;
  const baseFontSize = options.baseFontSize ?? 10.5;
  const lineSpacing = options.lineSpacing ?? 1.46;
  const paragraphGapPt = options.paragraphGapPt ?? 6;
  const contentW = pageW - margin * 2;
  const usableH = pageH - margin * 2;

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

  let page = pdfDoc.addPage([pageW, pageH]);
  let pageNumber = 1;
  let cursorY = pageH - margin;

  const startNewPage = () => {
    page = pdfDoc.addPage([pageW, pageH]);
    pageNumber = pdfDoc.getPageCount();
    cursorY = pageH - margin;
  };

  const ensureSpace = (neededPt: number) => {
    if (cursorY < pageH - margin - 1 && cursorY - neededPt < margin) {
      startNewPage();
    }
  };

  const generatedFields: NewAcroFormFieldSpec[] = [];
  let fieldSeq = 1;
  const now = Date.now();

  const measureBlockAccuratePt = (block: EditableDocBlock): number => {
    let h = 0;
    if (block.kind === 'spacer') {
      h = Math.max(8, block.spacerHeightPt ?? 40);
    } else if (block.kind === 'hr') {
      h = 18;
    } else if (block.kind === 'image') {
      h = 160;
    } else if (block.kind === 'table' && block.rows && block.rows.length > 0) {
      const colCount = Math.max(1, ...block.rows.map((r) => r.length));
      const colW = contentW / colCount;
      const fsz = Math.max(7.5, Math.min(baseFontSize - 1, colW / 9));
      const lh = fsz * 1.38;
      for (let rIdx = 0; rIdx < block.rows.length; rIdx++) {
        const row = block.rows[rIdx];
        const isHeader = rIdx === 0;
        const cf = isHeader ? fontBold : fontRegular;
        const maxL = Math.max(
          1,
          ...Array.from(
            { length: colCount },
            (_, c) =>
              wrapUnicodeTextLines(row[c] || '', cf, fsz, Math.max(16, colW - 10), { bold: isHeader }).length,
          ),
        );
        h += maxL * lh + 10;
      }
      h += 10;
    } else {
      const rawText = (block.text || '').trim();
      if (rawText) {
        if (block.kind === 'heading') {
          const level = block.level || 1;
          const fsz = level === 1 ? baseFontSize + 7 : level === 2 ? baseFontSize + 4 : baseFontSize + 2;
          const lines = wrapUnicodeTextLines(rawText, fontBold, fsz, contentW, { bold: true });
          h = lines.length * (fsz * 1.4) + (level === 1 ? 16 : 10);
        } else if (block.kind === 'code') {
          const fsz = Math.max(8, baseFontSize - 1.5);
          const lines = wrapUnicodeTextLines(rawText, fontMono, fsz, contentW - 18, { fontFamily: 'Courier' });
          h = lines.length * 13 + 24;
        } else if (block.kind === 'quote') {
          const lines = wrapUnicodeTextLines(rawText, fontItalic, baseFontSize, contentW - 18, { italic: true });
          h = lines.length * (baseFontSize * lineSpacing) + 14;
        } else if (block.kind === 'list') {
          const lines = wrapUnicodeTextLines(rawText, block.bold ? fontBold : fontRegular, baseFontSize, contentW - 16, {
            bold: block.bold,
          });
          h = lines.length * (baseFontSize * lineSpacing) + Math.max(2, paragraphGapPt * 0.5);
        } else {
          const f = block.bold ? fontBold : block.italic ? fontItalic : fontRegular;
          const lines = wrapUnicodeTextLines(rawText, f, baseFontSize, contentW, {
            bold: block.bold,
            italic: block.italic,
          });
          h = lines.length * (baseFontSize * lineSpacing) + paragraphGapPt;
        }
      }
    }
    if (block.answerSlot) {
      h += Math.max(20, block.answerSlot.heightPt) + 10;
    }
    if (block.spaceAfterPt && block.spaceAfterPt > 0) {
      h += block.spaceAfterPt;
    }
    return h;
  };

  // Track rendered coordinates of Line-OMR MCQ option lines grouped by `${omrGroupId}__p${pageNumber}`
  const lineOmrBuckets = new Map<
    string,
    {
      groupName: string;
      pageNumber: number;
      items: Array<{ label: string; bx: number; by: number }>;
    }
  >();
  const lineOmrBubbleSize = 15;
  const lineOmrIndent = 24;

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];

    // Manual page break before this block
    if (block.pageBreakBefore && cursorY < pageH - margin - 1) {
      startNewPage();
    }

    // Keep-with-next lookahead: keep MCQ stems + options together on one page!
    if (block.keepWithNext && cursorY < pageH - margin - 1) {
      let groupH = measureBlockAccuratePt(block);
      let j = i;
      while (j < blocks.length - 1 && blocks[j].keepWithNext && !blocks[j + 1].pageBreakBefore) {
        const nextH = measureBlockAccuratePt(blocks[j + 1]);
        if (groupH + nextH > usableH * 0.9) break;
        groupH += nextH;
        j++;
      }
      if (cursorY - groupH < margin) {
        startNewPage();
      }
    }

    if (block.kind === 'spacer') {
      const sp = Math.max(8, block.spacerHeightPt ?? 40);
      if (cursorY - sp < margin) {
        startNewPage();
      } else {
        cursorY -= sp;
      }
    } else if (block.kind === 'hr') {
      ensureSpace(18);
      cursorY -= 8;
      page.drawLine({
        start: { x: margin, y: cursorY },
        end: { x: pageW - margin, y: cursorY },
        thickness: 0.75,
        color: rgb(0.8, 0.84, 0.88),
      });
      cursorY -= 10;
    } else if (block.kind === 'image' && block.imageBytes) {
      try {
        const img =
          block.imageMime === 'png'
            ? await pdfDoc.embedPng(block.imageBytes)
            : await pdfDoc.embedJpg(block.imageBytes);
        const maxH = pageH - margin * 2 - 20;
        const scale = Math.min(contentW / Math.max(1, img.width), maxH / Math.max(1, img.height), 1);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        ensureSpace(drawH + 14);
        cursorY -= drawH;
        page.drawImage(img, {
          x: margin + (contentW - drawW) / 2,
          y: cursorY,
          width: drawW,
          height: drawH,
        });
        cursorY -= 12;
      } catch {
        // Skip unsupported image formats
      }
    } else if (block.kind === 'table' && block.rows && block.rows.length > 0) {
      const colCount = Math.max(1, ...block.rows.map((r) => r.length));
      const colW = contentW / colCount;
      const fontSize = Math.max(7.5, Math.min(baseFontSize - 1, colW / 9));
      const lineH = fontSize * 1.38;
      const cellPad = 5;

      for (let rIdx = 0; rIdx < block.rows.length; rIdx++) {
        const row = block.rows[rIdx];
        const isHeader = rIdx === 0;
        const cellFont = isHeader ? fontBold : fontRegular;
        const wrappedCells = Array.from({ length: colCount }, (_, cIdx) =>
          wrapUnicodeTextLines(row[cIdx] || '', cellFont, fontSize, Math.max(16, colW - cellPad * 2), {
            bold: isHeader,
          }),
        );
        const maxLines = Math.max(1, ...wrappedCells.map((l) => l.length));
        const rowH = maxLines * lineH + cellPad * 2;

        ensureSpace(rowH + 4);
        const topY = cursorY;
        const bottomY = topY - rowH;

        if (isHeader) {
          page.drawRectangle({
            x: margin,
            y: bottomY,
            width: contentW,
            height: rowH,
            color: rgb(0.93, 0.95, 0.98),
          });
        } else if (rIdx % 2 === 0) {
          page.drawRectangle({
            x: margin,
            y: bottomY,
            width: contentW,
            height: rowH,
            color: rgb(0.985, 0.99, 0.995),
          });
        }

        for (let cIdx = 0; cIdx < colCount; cIdx++) {
          const x = margin + cIdx * colW;
          page.drawRectangle({
            x,
            y: bottomY,
            width: colW,
            height: rowH,
            borderColor: rgb(0.78, 0.82, 0.87),
            borderWidth: 0.5,
          });
          const cellLines = wrappedCells[cIdx];
          for (let li = 0; li < cellLines.length; li++) {
            const ln = cellLines[li];
            if (!ln) continue;
            await drawUnicodeSafeLine(pdfDoc, page, ln, {
              x: x + cellPad,
              y: topY - cellPad - fontSize - li * lineH,
              maxWidth: Math.max(12, colW - cellPad * 2),
              size: fontSize,
              font: cellFont,
              color: { r: 0.1, g: 0.14, b: 0.22 },
              bold: isHeader,
              align: 'auto',
            });
          }
        }
        cursorY = bottomY;
      }
      cursorY -= 10;
    } else {
      const rawText = (block.text || '').trim();
      if (rawText) {
        if (block.kind === 'heading') {
          const level = block.level || 1;
          const fontSize = level === 1 ? baseFontSize + 7 : level === 2 ? baseFontSize + 4 : baseFontSize + 2;
          const lineH = fontSize * 1.4;
          const lines = wrapUnicodeTextLines(rawText, fontBold, fontSize, contentW, { bold: true });
          ensureSpace(lines.length * lineH + 14);
          cursorY -= level === 1 ? 8 : 6;
          const col = parseHexColor(block.colorHex, { r: 0.07, g: 0.11, b: 0.2 });
          for (const ln of lines) {
            cursorY -= lineH;
            await drawUnicodeSafeLine(pdfDoc, page, ln, {
              x: margin,
              y: cursorY + fontSize * 0.2,
              maxWidth: contentW,
              size: fontSize,
              font: fontBold,
              color: col,
              bold: true,
              align: 'auto',
            });
          }
          if (level === 1) {
            page.drawLine({
              start: { x: margin, y: cursorY - 2 },
              end: { x: pageW - margin, y: cursorY - 2 },
              thickness: 0.7,
              color: rgb(0.84, 0.87, 0.91),
            });
            cursorY -= 8;
          } else {
            cursorY -= 4;
          }
        } else if (block.kind === 'code') {
          const fontSize = Math.max(8, baseFontSize - 1.5);
          const lineH = 13;
          const lines = wrapUnicodeTextLines(rawText, fontMono, fontSize, contentW - 18, {
            fontFamily: 'Courier',
          });
          const boxH = lines.length * lineH + 12;
          ensureSpace(boxH + 8);
          page.drawRectangle({
            x: margin,
            y: cursorY - boxH,
            width: contentW,
            height: boxH,
            color: rgb(0.95, 0.96, 0.98),
            borderColor: rgb(0.84, 0.87, 0.91),
            borderWidth: 0.6,
          });
          cursorY -= 6;
          for (const ln of lines) {
            cursorY -= lineH;
            await drawUnicodeSafeLine(pdfDoc, page, ln, {
              x: margin + 9,
              y: cursorY + 3,
              maxWidth: contentW - 18,
              size: fontSize,
              font: fontMono,
              color: { r: 0.12, g: 0.16, b: 0.24 },
              fontFamily: 'Courier',
            });
          }
          cursorY -= 12;
        } else if (block.kind === 'quote') {
          const fontSize = baseFontSize;
          const lineH = fontSize * lineSpacing;
          const lines = wrapUnicodeTextLines(rawText, fontItalic, fontSize, contentW - 18, {
            italic: true,
          });
          const boxH = lines.length * lineH + 6;
          ensureSpace(boxH + 8);
          page.drawLine({
            start: { x: margin + 4, y: cursorY },
            end: { x: margin + 4, y: cursorY - boxH },
            thickness: 2,
            color: rgb(0.35, 0.48, 0.72),
          });
          for (const ln of lines) {
            cursorY -= lineH;
            await drawUnicodeSafeLine(pdfDoc, page, ln, {
              x: margin + 14,
              y: cursorY + 2,
              maxWidth: contentW - 18,
              size: fontSize,
              font: fontItalic,
              color: { r: 0.28, g: 0.34, b: 0.44 },
              italic: true,
              align: 'auto',
            });
          }
          cursorY -= 8;
        } else if (block.kind === 'list') {
          const fontSize = baseFontSize;
          const lineH = fontSize * lineSpacing;
          const extraOmrX = block.omrGroupId ? lineOmrIndent : 0;
          const indent = 16 + extraOmrX;
          const prefix = block.bulletPrefix || '-';
          const lines = wrapUnicodeTextLines(rawText, block.bold ? fontBold : fontRegular, fontSize, contentW - indent, {
            bold: block.bold,
          });
          ensureSpace(lineH + 4);
          for (let idx = 0; idx < lines.length; idx++) {
            const ln = lines[idx];
            ensureSpace(lineH);
            cursorY -= lineH;
            if (idx === 0 && block.omrGroupId) {
              const bucketKey = `${block.omrGroupId}__p${pageNumber}`;
              const bucket = lineOmrBuckets.get(bucketKey) || {
                groupName: block.omrGroupName || `MCQ_${lineOmrBuckets.size + 1}`,
                pageNumber,
                items: [],
              };
              const topDownY = Math.max(
                6,
                Math.round(pageH - (cursorY + lineH) + Math.max(0, (lineH - lineOmrBubbleSize) / 2)),
              );
              bucket.items.push({
                label: block.omrBubbleCode || getOmrBubbleCode(rawText, bucket.items.length),
                bx: Math.round(margin + 2),
                by: topDownY,
              });
              lineOmrBuckets.set(bucketKey, bucket);
            }
            if (idx === 0) {
              await drawUnicodeSafeLine(pdfDoc, page, prefix, {
                x: margin + 4 + extraOmrX,
                y: cursorY + 2,
                size: fontSize,
                font: fontBold,
                color: { r: 0.15, g: 0.2, b: 0.3 },
                bold: true,
              });
            }
            await drawUnicodeSafeLine(pdfDoc, page, ln, {
              x: margin + indent,
              y: cursorY + 2,
              maxWidth: contentW - indent,
              size: fontSize,
              font: block.bold ? fontBold : fontRegular,
              color: { r: 0.12, g: 0.16, b: 0.24 },
              bold: block.bold,
              align: 'auto',
            });
          }
          cursorY -= Math.max(2, paragraphGapPt * 0.5);
        } else {
          const fontSize = baseFontSize;
          const lineH = fontSize * lineSpacing;
          const extraOmrX = block.omrGroupId ? lineOmrIndent : 0;
          const font = block.bold ? fontBold : block.italic ? fontItalic : fontRegular;
          const col = parseHexColor(block.colorHex, { r: 0.12, g: 0.16, b: 0.24 });
          const lines = wrapUnicodeTextLines(rawText, font, fontSize, contentW - extraOmrX, {
            bold: block.bold,
            italic: block.italic,
          });
          for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
            const ln = lines[lineIdx];
            ensureSpace(lineH);
            cursorY -= lineH;
            if (lineIdx === 0 && block.omrGroupId) {
              const bucketKey = `${block.omrGroupId}__p${pageNumber}`;
              const bucket = lineOmrBuckets.get(bucketKey) || {
                groupName: block.omrGroupName || `MCQ_${lineOmrBuckets.size + 1}`,
                pageNumber,
                items: [],
              };
              const topDownY = Math.max(
                6,
                Math.round(pageH - (cursorY + lineH) + Math.max(0, (lineH - lineOmrBubbleSize) / 2)),
              );
              bucket.items.push({
                label: block.omrBubbleCode || getOmrBubbleCode(rawText, bucket.items.length),
                bx: Math.round(margin + 2),
                by: topDownY,
              });
              lineOmrBuckets.set(bucketKey, bucket);
            }
            if (ln) {
              await drawUnicodeSafeLine(pdfDoc, page, ln, {
                x: margin + extraOmrX,
                y: cursorY + 2,
                maxWidth: contentW - extraOmrX,
                size: fontSize,
                font,
                color: col,
                bold: block.bold,
                italic: block.italic,
                align: 'auto',
              });
            }
          }
          cursorY -= paragraphGapPt;
        }
      }
    }

    // Reserve answer box space & record an auto-placed fillable PDF form field!
    if (block.answerSlot) {
      const slot = block.answerSlot;
      const boxH = Math.max(22, Math.min(usableH - 20, slot.heightPt));
      ensureSpace(boxH + 10);
      cursorY -= 3;
      const topDownY = Math.round(pageH - cursorY);
      const seqNum = fieldSeq++;
      const cleanBaseName = (slot.label || `Answer_${seqNum}`)
        .replace(/[^a-zA-Z0-9_ ]/g, '')
        .trim()
        .replace(/\s+/g, '_')
        .slice(0, 32) || `Answer_${seqNum}`;

      if (slot.kind === 'omr') {
        const opts = slot.options && slot.options.length >= 2 ? slot.options : ['A', 'B', 'C', 'D'];
        const qLabel = slot.label || `Q${seqNum}.`;
        const dims = computeOmrBoundingBox({
          options: opts,
          omrLayout: slot.omrLayout || 'horizontal',
          omrBubbleSize: 16,
          omrBubbleGap: 14,
          omrShowQuestionLabel: true,
          omrQuestionLabel: qLabel,
        });
        generatedFields.push({
          id: `nf_doc_omr_${now}_${seqNum}`,
          name: `OMR_${cleanBaseName}_${seqNum}`,
          kind: 'omr',
          pageNumber,
          x: Math.round(margin),
          y: topDownY,
          width: dims.width,
          height: dims.height,
          options: [...opts],
          defaultValue: '',
          omrLayout: slot.omrLayout || 'horizontal',
          omrMultiSelect: false,
          omrBubbleSize: 16,
          omrBubbleGap: 14,
          omrShowQuestionLabel: true,
          omrQuestionLabel: qLabel,
          omrColorHex: '#0f172a',
          omrSelectedOptions: [],
        });
      } else if (slot.kind === 'textarea') {
        generatedFields.push({
          id: `nf_doc_desc_${now}_${seqNum}`,
          name: `${cleanBaseName}_${seqNum}`,
          kind: 'textarea',
          pageNumber,
          x: Math.round(margin),
          y: topDownY,
          width: Math.round(contentW),
          height: Math.round(boxH),
          fontSize: 10.5,
          maxWords: slot.maxWords || 100,
          defaultValue: '',
        });
      } else if (slot.kind === 'dropdown') {
        generatedFields.push({
          id: `nf_doc_dd_${now}_${seqNum}`,
          name: `${cleanBaseName}_${seqNum}`,
          kind: 'dropdown',
          pageNumber,
          x: Math.round(margin),
          y: topDownY,
          width: Math.round(Math.min(contentW, 240)),
          height: Math.round(Math.min(30, boxH)),
          fontSize: 10.5,
          options: slot.options && slot.options.length > 0 ? slot.options : ['Option A', 'Option B', 'Option C', 'Option D'],
          defaultValue: '',
        });
      } else {
        generatedFields.push({
          id: `nf_doc_txt_${now}_${seqNum}`,
          name: `${cleanBaseName}_${seqNum}`,
          kind: 'text',
          pageNumber,
          x: Math.round(margin),
          y: topDownY,
          width: Math.round(contentW),
          height: Math.round(Math.min(34, boxH)),
          fontSize: 10.5,
          defaultValue: '',
        });
      }

      cursorY -= boxH + 7;
    }

    // Extra custom vertical space below block
    if (block.spaceAfterPt && block.spaceAfterPt > 0) {
      if (cursorY - block.spaceAfterPt < margin) {
        startNewPage();
      } else {
        cursorY -= block.spaceAfterPt;
      }
    }
  }

  // Emit aligned Line OMR bubble fields for every grouped MCQ sequence
  let omrGrpSeq = 1;
  for (const bucket of lineOmrBuckets.values()) {
    if (bucket.items.length === 0) continue;
    const minX = Math.min(...bucket.items.map((it) => it.bx));
    const minY = Math.min(...bucket.items.map((it) => it.by));
    const relPositions = bucket.items.map((it) => ({
      label: it.label,
      dx: Math.round((it.bx - minX) * 10) / 10,
      dy: Math.round((it.by - minY) * 10) / 10,
    }));
    const opts = bucket.items.map((it) => it.label);
    const dims = computeOmrBoundingBox({
      options: opts,
      omrBubbleSize: lineOmrBubbleSize,
      omrItemPositions: relPositions,
      omrShowQuestionLabel: false,
    });
    const seqNum = fieldSeq++;
    generatedFields.push({
      id: `nf_doc_lineomr_${now}_${seqNum}`,
      name: `${bucket.groupName.replace(/[^a-zA-Z0-9_]/g, '_')}_${omrGrpSeq}`,
      kind: 'omr',
      pageNumber: bucket.pageNumber,
      x: Math.round(minX),
      y: Math.round(minY),
      width: dims.width,
      height: dims.height,
      options: opts,
      defaultValue: '',
      omrLayout: 'vertical',
      omrMultiSelect: false,
      omrBubbleSize: lineOmrBubbleSize,
      omrBubbleGap: 12,
      omrShowQuestionLabel: false,
      omrQuestionLabel: `Q${omrGrpSeq}.`,
      omrColorHex: '#0f172a',
      omrSelectedOptions: [],
      omrItemPositions: relPositions,
    });
    omrGrpSeq++;
  }

  const outBytes = await saveAsPdf20(pdfDoc, {
    title: options.title || 'Editable Form Document',
    lang: options.lang,
  });
  return {
    bytes: outBytes,
    pageCount: pdfDoc.getPageCount(),
    generatedFields,
  };
}

// ============================================================================
// 6. EDITABLE SHEETS (EXCEL / CSV) PRE-PDF FORM STUDIO ENGINE
// ============================================================================
export interface EditableSheetRow {
  id: string;
  cells: string[];
  extraSpaceAfterPt?: number;
  pageBreakBefore?: boolean;
  answerSlot?: EditableAnswerSlot;
}

export interface EditableSheetTab {
  name: string;
  rows: EditableSheetRow[];
}

export interface EditableSheetsRenderOptions {
  orientation?: 'auto' | 'portrait' | 'landscape';
  title?: string;
  lang?: string;
  fontSize?: number;
}

export function parseExcelToEditableSheets(fileBytes: Uint8Array): EditableSheetTab[] {
  const wb = XLSX.read(fileBytes, { type: 'array' });
  const sheetNames = wb.SheetNames || [];
  if (sheetNames.length === 0) {
    throw new Error('No worksheets found in this spreadsheet.');
  }

  let rowSeq = 1;
  const tabs: EditableSheetTab[] = [];
  for (const name of sheetNames) {
    const ws = wb.Sheets[name];
    if (!ws) continue;
    const rawRows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });
    const cleaned = rawRows
      .map((r) => (Array.isArray(r) ? r.map((cell) => String(cell ?? '')) : []))
      .filter((r) => r.some((c) => c.trim().length > 0));
    const colCount = Math.max(1, ...cleaned.map((r) => r.length));
    const normalized: EditableSheetRow[] = cleaned.map((r) => ({
      id: `shrow_${rowSeq++}`,
      cells: Array.from({ length: colCount }, (_, idx) => r[idx] || ''),
    }));
    tabs.push({
      name,
      rows: normalized.length > 0 ? normalized : [{ id: `shrow_${rowSeq++}`, cells: ['Column 1', 'Column 2'] }],
    });
  }

  return tabs;
}

export async function renderEditableSheetsToPdf(
  sheets: EditableSheetTab[],
  options: EditableSheetsRenderOptions = {},
): Promise<{
  bytes: Uint8Array;
  pageCount: number;
  sheetCount: number;
  generatedFields: NewAcroFormFieldSpec[];
}> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const generatedFields: NewAcroFormFieldSpec[] = [];
  let fieldSeq = 1;
  const now = Date.now();

  for (const sheet of sheets) {
    const rows = sheet.rows;
    if (rows.length === 0) continue;

    const colCount = Math.max(1, ...rows.map((r) => r.cells.length));
    const useLandscape =
      options.orientation === 'landscape' ||
      (options.orientation !== 'portrait' && colCount >= 6);

    const pageW = useLandscape ? A4_H : A4_W;
    const pageH = useLandscape ? A4_W : A4_H;
    const margin = 34;
    const usableW = pageW - margin * 2;
    const usableH = pageH - margin * 2;

    const maxLens = Array.from({ length: colCount }, (_, c) => {
      let best = 6;
      for (let r = 0; r < Math.min(rows.length, 80); r++) {
        best = Math.max(best, Math.min(36, (rows[r].cells[c] || '').length + 2));
      }
      return best;
    });
    const totalLen = maxLens.reduce((a, b) => a + b, 0) || colCount;
    const colWidths = maxLens.map((l) => Math.max(36, (l / totalLen) * usableW));
    const widthSum = colWidths.reduce((a, b) => a + b, 0);
    const scaledWidths = colWidths.map((w) => (w / widthSum) * usableW);

    const fontSize = options.fontSize ?? (colCount > 10 ? 7.5 : colCount > 6 ? 8.5 : 9.5);
    const lineH = fontSize * 1.38;
    const padX = 4;
    const padY = 4;

    const headerCells = rows[0].cells;
    let page = pdfDoc.addPage([pageW, pageH]);
    let pageNumber = pdfDoc.getPageCount();
    let cursorY = pageH - margin;

    const drawSheetBanner = async (cont: boolean) => {
      await drawUnicodeSafeLine(pdfDoc, page, `${sheet.name}${cont ? ' (continued)' : ''}`, {
        x: margin,
        y: cursorY - 12,
        maxWidth: usableW,
        size: 11.5,
        font: fontBold,
        color: { r: 0.08, g: 0.14, b: 0.25 },
        bold: true,
        align: 'auto',
      });
      cursorY -= 22;
    };

    const startNextSheetPage = async (repeatHeader: boolean) => {
      page = pdfDoc.addPage([pageW, pageH]);
      pageNumber = pdfDoc.getPageCount();
      cursorY = pageH - margin;
      await drawSheetBanner(true);
      if (repeatHeader) {
        await drawRowCells(headerCells, true, false);
      }
    };

    const drawRowCells = async (cells: string[], isHeader: boolean, zebra: boolean) => {
      const f = isHeader ? fontBold : fontRegular;
      const wrapped = scaledWidths.map((w, idx) =>
        wrapUnicodeTextLines(cells[idx] || '', f, fontSize, Math.max(12, w - padX * 2), {
          bold: isHeader,
        }).slice(0, 5),
      );
      const maxLines = Math.max(1, ...wrapped.map((l) => l.length));
      const rowH = maxLines * lineH + padY * 2;

      if (cursorY - rowH < margin) {
        await startNextSheetPage(!isHeader);
      }

      const topY = cursorY;
      const bottomY = topY - rowH;

      if (isHeader) {
        page.drawRectangle({
          x: margin,
          y: bottomY,
          width: usableW,
          height: rowH,
          color: rgb(0.14, 0.24, 0.42),
        });
      } else if (zebra) {
        page.drawRectangle({
          x: margin,
          y: bottomY,
          width: usableW,
          height: rowH,
          color: rgb(0.965, 0.975, 0.99),
        });
      }

      let x = margin;
      for (let c = 0; c < colCount; c++) {
        const cw = scaledWidths[c];
        page.drawRectangle({
          x,
          y: bottomY,
          width: cw,
          height: rowH,
          borderColor: isHeader ? rgb(0.24, 0.34, 0.52) : rgb(0.82, 0.85, 0.9),
          borderWidth: 0.45,
        });
        const cellLines = wrapped[c];
        for (let li = 0; li < cellLines.length; li++) {
          const ln = cellLines[li];
          if (!ln) continue;
          await drawUnicodeSafeLine(pdfDoc, page, ln, {
            x: x + padX,
            y: topY - padY - fontSize - li * lineH,
            maxWidth: Math.max(10, cw - padX * 2),
            size: fontSize,
            font: f,
            color: isHeader ? { r: 1, g: 1, b: 1 } : { r: 0.1, g: 0.14, b: 0.22 },
            bold: isHeader,
            align: 'auto',
          });
        }
        x += cw;
      }

      cursorY = bottomY;
    };

    await drawSheetBanner(false);
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      if (r > 0 && row.pageBreakBefore && cursorY < pageH - margin - 26) {
        await startNextSheetPage(true);
      }
      await drawRowCells(row.cells, r === 0, r > 0 && r % 2 === 0);

      if (row.answerSlot) {
        const slot = row.answerSlot;
        const boxH = Math.max(24, Math.min(usableH - 40, slot.heightPt));
        if (cursorY - boxH - 10 < margin) {
          await startNextSheetPage(false);
        }
        cursorY -= 4;
        const topDownY = Math.round(pageH - cursorY);
        const seqNum = fieldSeq++;
        if (slot.kind === 'omr') {
          const opts = slot.options && slot.options.length >= 2 ? slot.options : ['A', 'B', 'C', 'D'];
          const qLabel = slot.label || `Q${seqNum}.`;
          const dims = computeOmrBoundingBox({
            options: opts,
            omrLayout: slot.omrLayout || 'horizontal',
            omrBubbleSize: 16,
            omrBubbleGap: 14,
            omrShowQuestionLabel: true,
            omrQuestionLabel: qLabel,
          });
          generatedFields.push({
            id: `nf_sh_omr_${now}_${seqNum}`,
            name: `${slot.label || `Sheet_OMR_${seqNum}`}`.replace(/[^a-zA-Z0-9_]/g, '_'),
            kind: 'omr',
            pageNumber,
            x: Math.round(margin),
            y: topDownY,
            width: dims.width,
            height: dims.height,
            options: [...opts],
            defaultValue: '',
            omrLayout: slot.omrLayout || 'horizontal',
            omrMultiSelect: false,
            omrBubbleSize: 16,
            omrBubbleGap: 14,
            omrShowQuestionLabel: true,
            omrQuestionLabel: qLabel,
            omrColorHex: '#0f172a',
            omrSelectedOptions: [],
          });
        } else {
          generatedFields.push({
            id: `nf_sh_${now}_${seqNum}`,
            name: `${slot.label || `Sheet_Answer_${seqNum}`}`.replace(/[^a-zA-Z0-9_]/g, '_'),
            kind: slot.kind === 'textarea' ? 'textarea' : 'text',
            pageNumber,
            x: Math.round(margin),
            y: topDownY,
            width: Math.round(usableW),
            height: Math.round(boxH),
            fontSize: 10,
            maxWords: slot.kind === 'textarea' ? slot.maxWords || 100 : undefined,
            defaultValue: '',
          });
        }
        cursorY -= boxH + 6;
      }

      if (row.extraSpaceAfterPt && row.extraSpaceAfterPt > 0) {
        if (cursorY - row.extraSpaceAfterPt < margin) {
          await startNextSheetPage(false);
        } else {
          cursorY -= row.extraSpaceAfterPt;
        }
      }
    }
  }

  if (pdfDoc.getPageCount() === 0) {
    const p = pdfDoc.addPage([A4_W, A4_H]);
    p.drawText('No non-empty cells found in spreadsheet.', {
      x: 48,
      y: A4_H - 64,
      size: 11,
      font: fontRegular,
      color: rgb(0.3, 0.35, 0.45),
    });
  }

  const outBytes = await saveAsPdf20(pdfDoc, {
    title: options.title || 'Spreadsheet Form',
    lang: options.lang,
  });
  return {
    bytes: outBytes,
    pageCount: pdfDoc.getPageCount(),
    sheetCount: sheets.length,
    generatedFields,
  };
}
