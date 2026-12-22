import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from 'pdf-lib';
import { saveAsPdf20 } from './pdfEngine';
import { drawUnicodeSafeLine, wrapUnicodeTextLines } from './pdfUnicodeDraw';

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
