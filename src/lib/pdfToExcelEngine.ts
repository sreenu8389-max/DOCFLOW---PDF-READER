import JSZip from 'jszip';
import * as pdfjsLib from 'pdfjs-dist';
import type { PDFPageProxy } from 'pdfjs-dist';
import type { DetectedTextRegion } from '../types/docflow';
import {
  destroyPdfProxy,
  loadPdfJsDocument,
  triggerDownload,
} from './pdfEngine';
import { ocrCanvasToRegions } from './localOcrQa';
import {
  classifyPdfFontFamily,
  detectDocumentLanguages,
  getSelectedOcrLang,
  getWorldOfficeFontName,
  isRtlScriptText,
  type OcrLanguageId,
} from './ocrLanguages';
import {
  analyzeLegacyPrintPressText,
  hasCorruptedPdfUnicode,
  joinIndicFragments,
  normalizeIndicText,
  stripCorruptPuaChars,
} from './indicTextNormalize';
import {
  extractRasterPrimitivesFromCanvas,
  samplePageBackgroundHex,
} from './rasterLayoutDetector';
import { detectEditableRegionsWithGoogleAccount } from './userAiScanner';
import { analyzeScannedPageWithAi } from './smartScanPdf';

// ============================================================================
// 1. STYLED OOXML (.XLSX) WORKBOOK GENERATOR (PURE JSZIP, FULL FORMATTING)
// ============================================================================

export type ExcelHAlign = 'left' | 'center' | 'right';
export type ExcelVAlign = 'top' | 'center' | 'bottom';
export type ExcelBorderWeight = 'thin' | 'medium' | 'thick';

export interface ExcelBorderEdge {
  style: ExcelBorderWeight;
  color: string; // 6-char RGB hex without #
}

export interface ExcelCellBorders {
  top?: ExcelBorderEdge;
  bottom?: ExcelBorderEdge;
  left?: ExcelBorderEdge;
  right?: ExcelBorderEdge;
}

export interface ExcelCellStyle {
  fontName?: string;
  fontSize?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  fontColor?: string; // 6-char RGB hex
  bgColor?: string; // 6-char RGB hex
  borders?: ExcelCellBorders;
  hAlign?: ExcelHAlign;
  vAlign?: ExcelVAlign;
  wrapText?: boolean;
  numFmt?: string; // e.g. '#,##0.00', '#,##0', '@'
  rtl?: boolean;
}

export interface ExcelCellData {
  value: string | number;
  isNumber?: boolean;
  style?: ExcelCellStyle;
}

export interface ExcelMergeRange {
  r0: number; // 0-indexed inclusive
  c0: number;
  r1: number; // 0-indexed inclusive
  c1: number;
}

export interface ExcelEmbeddedImage {
  bytes: Uint8Array;
  ext: 'png' | 'jpeg';
  fromCol: number;
  fromRow: number;
  toCol: number;
  toRow: number;
  anchorMode?: 'twoCell' | 'oneCell';
  colOffEmu?: number;
  rowOffEmu?: number;
  widthEmu?: number;
  heightEmu?: number;
  name?: string;
}

export interface ExcelSheetModel {
  name: string;
  colWidths: number[]; // Excel character widths (wch)
  rows: Array<{
    heightPt?: number;
    cells: Map<number, ExcelCellData>; // colIndex -> cell
  }>;
  merges: ExcelMergeRange[];
  freezeRows?: number;
  autoFilterRef?: string; // e.g. "A1:G72"
  showGridLines?: boolean;
  landscape?: boolean;
  images?: ExcelEmbeddedImage[];
}

function escapeXml(raw: string): string {
  return raw
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normHex6(hex?: string, fallback = ''): string {
  if (!hex) return fallback;
  const cleaned = hex.replace('#', '').trim();
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) return cleaned.toUpperCase();
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return (
      cleaned[0] + cleaned[0] + cleaned[1] + cleaned[1] + cleaned[2] + cleaned[2]
    ).toUpperCase();
  }
  return fallback;
}

function colIndexToLetter(colIdx: number): string {
  let n = colIdx + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function cellRef(r: number, c: number): string {
  return `${colIndexToLetter(c)}${r + 1}`;
}

function sanitizeSheetName(raw: string, existing: Set<string>): string {
  const cleaned = raw.replace(/[\\/*?:[\]]/g, ' ').replace(/\s+/g, ' ').trim() || 'Sheet';
  let candidate = cleaned.slice(0, 31);
  let idx = 2;
  while (existing.has(candidate.toLowerCase())) {
    const suffix = ` ${idx++}`;
    candidate = `${cleaned.slice(0, 31 - suffix.length)}${suffix}`;
  }
  existing.add(candidate.toLowerCase());
  return candidate;
}

class OoxmlStyleRegistry {
  private fonts: string[] = [];
  private fontMap = new Map<string, number>();

  private fills: string[] = [];
  private fillMap = new Map<string, number>();

  private borders: string[] = [];
  private borderMap = new Map<string, number>();

  private customNumFmts: Array<{ id: number; code: string }> = [];
  private numFmtMap = new Map<string, number>();
  private nextNumFmtId = 164;

  private xfs: string[] = [];
  private xfMap = new Map<string, number>();

  constructor() {
    // Mandatory Excel defaults
    this.getFontId({ fontName: 'Arial', fontSize: 10, fontColor: '000000' });
    this.fills.push('<fill><patternFill patternType="none"/></fill>');
    this.fillMap.set('__none__', 0);
    this.fills.push('<fill><patternFill patternType="gray125"/></fill>');
    this.fillMap.set('__gray125__', 1);
    this.borders.push('<border><left/><right/><top/><bottom/><diagonal/></border>');
    this.borderMap.set('__none__', 0);
    this.xfs.push('<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>');
    this.xfMap.set('__default__', 0);
  }

  private getNumFmtId(fmt?: string): number {
    if (!fmt || fmt === 'General') return 0;
    if (fmt === '@') return 49;
    if (fmt === '0') return 1;
    if (fmt === '0.00') return 2;
    if (fmt === '#,##0') return 3;
    if (fmt === '#,##0.00') return 4;
    const hit = this.numFmtMap.get(fmt);
    if (hit !== undefined) return hit;
    const id = this.nextNumFmtId++;
    this.numFmtMap.set(fmt, id);
    this.customNumFmts.push({ id, code: fmt });
    return id;
  }

  private getFontId(style: ExcelCellStyle): number {
    const name = style.fontName || 'Arial';
    const sz = Math.max(7, Math.min(28, Math.round((style.fontSize || 10) * 2) / 2));
    const b = Boolean(style.bold);
    const i = Boolean(style.italic);
    const u = Boolean(style.underline);
    const color = normHex6(style.fontColor, '000000');
    const key = `${name}|${sz}|${b ? 1 : 0}|${i ? 1 : 0}|${u ? 1 : 0}|${color}`;
    const hit = this.fontMap.get(key);
    if (hit !== undefined) return hit;
    const xml =
      `<font>` +
      (b ? '<b/>' : '') +
      (i ? '<i/>' : '') +
      (u ? '<u/>' : '') +
      `<sz val="${sz}"/>` +
      `<color rgb="FF${color}"/>` +
      `<name val="${escapeXml(name)}"/>` +
      `</font>`;
    const id = this.fonts.length;
    this.fonts.push(xml);
    this.fontMap.set(key, id);
    return id;
  }

  private getFillId(bgColor?: string): number {
    const hex = normHex6(bgColor, '');
    if (!hex || hex === 'FFFFFF') return 0;
    const hit = this.fillMap.get(hex);
    if (hit !== undefined) return hit;
    const xml =
      `<fill><patternFill patternType="solid">` +
      `<fgColor rgb="FF${hex}"/><bgColor indexed="64"/>` +
      `</patternFill></fill>`;
    const id = this.fills.length;
    this.fills.push(xml);
    this.fillMap.set(hex, id);
    return id;
  }

  private getBorderId(borders?: ExcelCellBorders): number {
    if (!borders || (!borders.left && !borders.right && !borders.top && !borders.bottom)) {
      return 0;
    }
    const edgeXml = (tag: string, edge?: ExcelBorderEdge) => {
      if (!edge) return `<${tag}/>`;
      const color = normHex6(edge.color, 'B8B8B8');
      return `<${tag} style="${edge.style}"><color rgb="FF${color}"/></${tag}>`;
    };
    const key = [
      borders.left ? `${borders.left.style}:${normHex6(borders.left.color, 'B8B8B8')}` : '',
      borders.right ? `${borders.right.style}:${normHex6(borders.right.color, 'B8B8B8')}` : '',
      borders.top ? `${borders.top.style}:${normHex6(borders.top.color, 'B8B8B8')}` : '',
      borders.bottom ? `${borders.bottom.style}:${normHex6(borders.bottom.color, 'B8B8B8')}` : '',
    ].join('|');
    const hit = this.borderMap.get(key);
    if (hit !== undefined) return hit;
    const xml =
      `<border>` +
      edgeXml('left', borders.left) +
      edgeXml('right', borders.right) +
      edgeXml('top', borders.top) +
      edgeXml('bottom', borders.bottom) +
      `<diagonal/></border>`;
    const id = this.borders.length;
    this.borders.push(xml);
    this.borderMap.set(key, id);
    return id;
  }

  getStyleId(style?: ExcelCellStyle): number {
    if (!style) return 0;
    const fontId = this.getFontId(style);
    const fillId = this.getFillId(style.bgColor);
    const borderId = this.getBorderId(style.borders);
    const numFmtId = this.getNumFmtId(style.numFmt);
    const hAlign = style.hAlign || 'left';
    const vAlign = style.vAlign || 'center';
    const wrap = style.wrapText !== false;
    const rtl = Boolean(style.rtl);
    const key = `${numFmtId}|${fontId}|${fillId}|${borderId}|${hAlign}|${vAlign}|${wrap ? 1 : 0}|${rtl ? 1 : 0}`;
    const hit = this.xfMap.get(key);
    if (hit !== undefined) return hit;
    const xml =
      `<xf numFmtId="${numFmtId}" fontId="${fontId}" fillId="${fillId}" borderId="${borderId}" xfId="0"` +
      `${numFmtId ? ' applyNumberFormat="1"' : ''}` +
      ` applyFont="1"` +
      `${fillId ? ' applyFill="1"' : ''}` +
      `${borderId ? ' applyBorder="1"' : ''}` +
      ` applyAlignment="1">` +
      `<alignment horizontal="${hAlign}" vertical="${vAlign}"${wrap ? ' wrapText="1"' : ''}${rtl ? ' readingOrder="2"' : ''}/>` +
      `</xf>`;
    const id = this.xfs.length;
    this.xfs.push(xml);
    this.xfMap.set(key, id);
    return id;
  }

  toXml(): string {
    const numFmtsXml =
      this.customNumFmts.length > 0
        ? `<numFmts count="${this.customNumFmts.length}">${this.customNumFmts
            .map((nf) => `<numFmt numFmtId="${nf.id}" formatCode="${escapeXml(nf.code)}"/>`)
            .join('')}</numFmts>`
        : '';
    return (
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
      numFmtsXml +
      `<fonts count="${this.fonts.length}">${this.fonts.join('')}</fonts>` +
      `<fills count="${this.fills.length}">${this.fills.join('')}</fills>` +
      `<borders count="${this.borders.length}">${this.borders.join('')}</borders>` +
      `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
      `<cellXfs count="${this.xfs.length}">${this.xfs.join('')}</cellXfs>` +
      `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>` +
      `</styleSheet>`
    );
  }
}

function estimateRowHeightPt(
  rowCells: Map<number, ExcelCellData>,
  colWidths: number[],
  mergesStartingAtRow: ExcelMergeRange[],
): number {
  let maxHeight = 16;
  rowCells.forEach((cell, cIdx) => {
    const str = String(cell.value ?? '');
    if (!str) return;
    const fontSize = cell.style?.fontSize || 10;
    const merge = mergesStartingAtRow.find((m) => m.c0 === cIdx);
    let spanWidthChars = colWidths[cIdx] || 14;
    if (merge && merge.c1 > merge.c0) {
      spanWidthChars = 0;
      for (let c = merge.c0; c <= merge.c1; c++) {
        spanWidthChars += colWidths[c] || 14;
      }
    }
    const effectiveCharsPerLine = Math.max(
      6,
      Math.floor((spanWidthChars - 1.5) * (10 / Math.max(7.5, fontSize))),
    );
    const hardLines = str.split('\n');
    let totalVisualLines = 0;
    for (const ln of hardLines) {
      totalVisualLines += Math.max(1, Math.ceil(ln.length / effectiveCharsPerLine));
    }
    // If merged vertically across multiple rows, distribute height
    const rowSpan = merge ? Math.max(1, merge.r1 - merge.r0 + 1) : 1;
    const lineH = Math.max(13.5, fontSize * 1.38);
    const needed = (totalVisualLines * lineH + 6) / rowSpan;
    if (needed > maxHeight) maxHeight = needed;
  });
  return Math.min(260, Math.round(maxHeight * 10) / 10);
}

/**
 * Generates a fully styled, standards-compliant OOXML .xlsx file using JSZip.
 */
export async function buildStyledXlsxBytes(sheets: ExcelSheetModel[]): Promise<Uint8Array> {
  const zip = new JSZip();
  const styles = new OoxmlStyleRegistry();
  const usedNames = new Set<string>();
  const normalizedSheets = sheets.map((s) => ({
    ...s,
    name: sanitizeSheetName(s.name, usedNames),
  }));

  const contentTypeOverrides: string[] = [
    `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>`,
    `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.styles+xml"/>`,
  ];

  const wbSheetEntries: string[] = [];
  const wbRels: string[] = [
    `<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`,
  ];

  let mediaCounter = 0;
  let drawingCounter = 0;
  let hasPng = false;
  let hasJpeg = false;

  for (let sIdx = 0; sIdx < normalizedSheets.length; sIdx++) {
    const sheet = normalizedSheets[sIdx];
    const sheetNum = sIdx + 1;
    const sheetRelId = `rIdSheet${sheetNum}`;

    wbSheetEntries.push(
      `<sheet name="${escapeXml(sheet.name)}" sheetId="${sheetNum}" r:id="${sheetRelId}"/>`,
    );
    wbRels.push(
      `<Relationship Id="${sheetRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${sheetNum}.xml"/>`,
    );
    contentTypeOverrides.push(
      `<Override PartName="/xl/worksheets/sheet${sheetNum}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    );

    // Ensure merged cells propagate border/bg styling onto every member cell so Excel draws complete boxes
    const validMerges: ExcelMergeRange[] = [];
    const occupiedMergeCells = new Set<string>();
    for (const m of sheet.merges) {
      if (m.r1 < m.r0 || m.c1 < m.c0 || (m.r0 === m.r1 && m.c0 === m.c1)) continue;
      let overlaps = false;
      for (let r = m.r0; r <= m.r1 && !overlaps; r++) {
        for (let c = m.c0; c <= m.c1; c++) {
          if (occupiedMergeCells.has(`${r}:${c}`)) {
            overlaps = true;
            break;
          }
        }
      }
      if (overlaps) continue;
      for (let r = m.r0; r <= m.r1; r++) {
        for (let c = m.c0; c <= m.c1; c++) {
          occupiedMergeCells.add(`${r}:${c}`);
        }
      }
      validMerges.push(m);

      // Propagate outer borders & fill from top-left anchor to all cells in merged range
      const anchorRow = sheet.rows[m.r0];
      const anchor = anchorRow?.cells.get(m.c0);
      const anchorStyle = anchor?.style;
      if (anchorStyle && (anchorStyle.bgColor || anchorStyle.borders)) {
        for (let r = m.r0; r <= m.r1; r++) {
          while (sheet.rows.length <= r) {
            sheet.rows.push({ cells: new Map() });
          }
          for (let c = m.c0; c <= m.c1; c++) {
            if (r === m.r0 && c === m.c0) {
              // Anchor keeps top/left (and right if c0===c1, bottom if r0===r1)
              if (anchor && anchorStyle.borders) {
                anchor.style = {
                  ...anchorStyle,
                  borders: {
                    top: anchorStyle.borders.top,
                    left: anchorStyle.borders.left,
                    right: m.c0 === m.c1 ? anchorStyle.borders.right : undefined,
                    bottom: m.r0 === m.r1 ? anchorStyle.borders.bottom : undefined,
                  },
                };
              }
              continue;
            }
            const subBorders: ExcelCellBorders = {};
            if (r === m.r0 && anchorStyle.borders?.top) subBorders.top = anchorStyle.borders.top;
            if (r === m.r1 && anchorStyle.borders?.bottom)
              subBorders.bottom = anchorStyle.borders.bottom;
            if (c === m.c0 && anchorStyle.borders?.left)
              subBorders.left = anchorStyle.borders.left;
            if (c === m.c1 && anchorStyle.borders?.right)
              subBorders.right = anchorStyle.borders.right;

            const existing = sheet.rows[r].cells.get(c);
            sheet.rows[r].cells.set(c, {
              value: existing?.value ?? '',
              style: {
                ...(existing?.style || {}),
                bgColor: anchorStyle.bgColor || existing?.style?.bgColor,
                borders:
                  Object.keys(subBorders).length > 0 ? subBorders : existing?.style?.borders,
              },
            });
          }
        }
      }
    }

    const totalCols = Math.max(1, sheet.colWidths.length);
    const totalRows = Math.max(1, sheet.rows.length);
    const dimRef = `A1:${cellRef(totalRows - 1, totalCols - 1)}`;

    const colsXml =
      `<cols>` +
      sheet.colWidths
        .map((w, idx) => {
          const width = Math.max(5, Math.min(68, Math.round(w * 100) / 100));
          return `<col min="${idx + 1}" max="${idx + 1}" width="${width}" customWidth="1"/>`;
        })
        .join('') +
      `</cols>`;

    const mergesByStartRow = new Map<number, ExcelMergeRange[]>();
    for (const m of validMerges) {
      const list = mergesByStartRow.get(m.r0) || [];
      list.push(m);
      mergesByStartRow.set(m.r0, list);
    }

    const rowsXmlParts: string[] = [];
    for (let rIdx = 0; rIdx < sheet.rows.length; rIdx++) {
      const row = sheet.rows[rIdx];
      const sortedColIndices = Array.from(row.cells.keys()).sort((a, b) => a - b);
      if (sortedColIndices.length === 0 && !row.heightPt) continue;

      const computedH =
        row.heightPt ||
        estimateRowHeightPt(row.cells, sheet.colWidths, mergesByStartRow.get(rIdx) || []);

      const cellXmlParts: string[] = [];
      for (const cIdx of sortedColIndices) {
        const cell = row.cells.get(cIdx)!;
        const ref = cellRef(rIdx, cIdx);
        const sId = styles.getStyleId(cell.style);
        const sAttr = sId > 0 ? ` s="${sId}"` : '';

        if (cell.isNumber && typeof cell.value === 'number' && Number.isFinite(cell.value)) {
          cellXmlParts.push(`<c r="${ref}"${sAttr}><v>${cell.value}</v></c>`);
        } else {
          const strVal = String(cell.value ?? '');
          if (strVal.length === 0) {
            cellXmlParts.push(`<c r="${ref}"${sAttr}/>`);
          } else {
            const needsPreserve =
              strVal.startsWith(' ') || strVal.endsWith(' ') || strVal.includes('\n');
            cellXmlParts.push(
              `<c r="${ref}"${sAttr} t="inlineStr"><is><t${needsPreserve ? ' xml:space="preserve"' : ''}>${escapeXml(strVal)}</t></is></c>`,
            );
          }
        }
      }

      rowsXmlParts.push(
        `<row r="${rIdx + 1}" ht="${computedH}" customHeight="1">${cellXmlParts.join('')}</row>`,
      );
    }

    const mergeXml =
      validMerges.length > 0
        ? `<mergeCells count="${validMerges.length}">${validMerges
            .map((m) => `<mergeCell ref="${cellRef(m.r0, m.c0)}:${cellRef(m.r1, m.c1)}"/>`)
            .join('')}</mergeCells>`
        : '';

    const sheetViewInner =
      sheet.freezeRows && sheet.freezeRows > 0
        ? `<pane ySplit="${sheet.freezeRows}" topLeftCell="A${sheet.freezeRows + 1}" activePane="bottomLeft" state="frozen"/>`
        : '';

    const showGridLinesAttr = sheet.showGridLines === false ? ' showGridLines="0"' : '';
    const autoFilterXml = sheet.autoFilterRef ? `<autoFilter ref="${sheet.autoFilterRef}"/>` : '';

    // Optional embedded images (e.g. header logos)
    let drawingXmlTag = '';
    if (sheet.images && sheet.images.length > 0) {
      drawingCounter++;
      const drawingName = `drawing${drawingCounter}.xml`;
      const drawingRelId = `rIdDrawing${drawingCounter}`;
      drawingXmlTag = `<drawing r:id="${drawingRelId}"/>`;

      contentTypeOverrides.push(
        `<Override PartName="/xl/drawings/${drawingName}" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`,
      );

      zip.file(
        `xl/worksheets/_rels/sheet${sheetNum}.xml.rels`,
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
          `<Relationship Id="${drawingRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/${drawingName}"/>` +
          `</Relationships>`,
      );

      const drawingRels: string[] = [];
      const anchors: string[] = [];

      sheet.images.forEach((img, idx) => {
        mediaCounter++;
        const ext = img.ext === 'jpeg' ? 'jpeg' : 'png';
        if (ext === 'png') hasPng = true;
        else hasJpeg = true;
        const mediaFile = `image${mediaCounter}.${ext}`;
        const imgRelId = `rIdImg${idx + 1}`;
        zip.file(`xl/media/${mediaFile}`, img.bytes);
        drawingRels.push(
          `<Relationship Id="${imgRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/${mediaFile}"/>`,
        );
        const picName = escapeXml(img.name || `Picture ${idx + 1}`);
        const picXml =
          `<xdr:pic>` +
          `<xdr:nvPicPr><xdr:cNvPr id="${idx + 2}" name="${picName}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>` +
          `<xdr:blipFill><a:blip r:embed="${imgRelId}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>` +
          `<xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr>` +
          `</xdr:pic>`;
        if (img.anchorMode === 'oneCell' && img.widthEmu && img.heightEmu) {
          const colOff = Math.max(0, Math.round(img.colOffEmu ?? 0));
          const rowOff = Math.max(0, Math.round(img.rowOffEmu ?? 0));
          const cx = Math.max(95250, Math.round(img.widthEmu));
          const cy = Math.max(95250, Math.round(img.heightEmu));
          anchors.push(
            `<xdr:oneCellAnchor>` +
              `<xdr:from><xdr:col>${Math.max(0, img.fromCol)}</xdr:col><xdr:colOff>${colOff}</xdr:colOff><xdr:row>${Math.max(0, img.fromRow)}</xdr:row><xdr:rowOff>${rowOff}</xdr:rowOff></xdr:from>` +
              `<xdr:ext cx="${cx}" cy="${cy}"/>` +
              picXml +
              `<xdr:clientData/>` +
              `</xdr:oneCellAnchor>`,
          );
        } else {
          anchors.push(
            `<xdr:twoCellAnchor editAs="oneCell">` +
              `<xdr:from><xdr:col>${Math.max(0, img.fromCol)}</xdr:col><xdr:colOff>38100</xdr:colOff><xdr:row>${Math.max(0, img.fromRow)}</xdr:row><xdr:rowOff>38100</xdr:rowOff></xdr:from>` +
              `<xdr:to><xdr:col>${Math.max(img.fromCol + 1, img.toCol)}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${Math.max(img.fromRow + 1, img.toRow)}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>` +
              picXml +
              `<xdr:clientData/></xdr:twoCellAnchor>`,
          );
        }
      });

      zip.file(
        `xl/drawings/${drawingName}`,
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
          anchors.join('') +
          `</xdr:wsDr>`,
      );
      zip.file(
        `xl/drawings/_rels/${drawingName}.rels`,
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
          `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
          drawingRels.join('') +
          `</Relationships>`,
      );
    }

    const sheetXml =
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
      `<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>` +
      `<dimension ref="${dimRef}"/>` +
      `<sheetViews><sheetView tabSelected="${sIdx === 0 ? 1 : 0}"${showGridLinesAttr} workbookViewId="0">${sheetViewInner}</sheetView></sheetViews>` +
      `<sheetFormatPr defaultRowHeight="16"/>` +
      colsXml +
      `<sheetData>${rowsXmlParts.join('')}</sheetData>` +
      autoFilterXml +
      mergeXml +
      `<pageMargins left="0.35" right="0.35" top="0.45" bottom="0.45" header="0.25" footer="0.25"/>` +
      `<pageSetup orientation="${sheet.landscape ? 'landscape' : 'portrait'}" fitToWidth="1" fitToHeight="0"/>` +
      drawingXmlTag +
      `</worksheet>`;

    zip.file(`xl/worksheets/sheet${sheetNum}.xml`, sheetXml);
  }

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
      `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
      `<Default Extension="xml" ContentType="application/xml"/>` +
      (hasPng ? `<Default Extension="png" ContentType="image/png"/>` : '') +
      (hasJpeg ? `<Default Extension="jpeg" ContentType="image/jpeg"/>` : '') +
      contentTypeOverrides.join('') +
      `</Types>`,
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
      `</Relationships>`,
  );

  zip.file(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
      `<sheets>${wbSheetEntries.join('')}</sheets>` +
      `</workbook>`,
  );

  zip.file(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      wbRels.join('') +
      `</Relationships>`,
  );

  zip.file('xl/styles.xml', styles.toXml());

  return zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

// ============================================================================
// 2. VECTOR-AWARE PDF GRAPHICS, TABLE & LAYOUT EXTRACTOR
// ============================================================================

type Mat6 = [number, number, number, number, number, number];

function mulMat(m1: Mat6, m2: Mat6): Mat6 {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

function applyMat(m: Mat6, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

function rgbToHex(r: number, g: number, b: number): string {
  const norm = (v: number) => {
    const scaled = v <= 1 ? Math.round(v * 255) : Math.round(v);
    return Math.max(0, Math.min(255, scaled)).toString(16).padStart(2, '0');
  };
  return `${norm(r)}${norm(g)}${norm(b)}`.toUpperCase();
}

function parsePdfColorArg(args: unknown[], opType: 'rgb' | 'gray' | 'cmyk'): string | null {
  if (!Array.isArray(args) || args.length === 0) return null;
  if (typeof args[0] === 'string') {
    const hex = normHex6(args[0], '');
    return hex || null;
  }
  if (opType === 'gray' && typeof args[0] === 'number') {
    const v = args[0] <= 1 ? args[0] : args[0] / 255;
    return rgbToHex(v, v, v);
  }
  if (opType === 'rgb' && args.length >= 3 && typeof args[0] === 'number') {
    return rgbToHex(Number(args[0]), Number(args[1]), Number(args[2]));
  }
  if (opType === 'cmyk' && args.length >= 4 && typeof args[0] === 'number') {
    const c = Number(args[0]);
    const m = Number(args[1]);
    const y = Number(args[2]);
    const k = Number(args[3]);
    return rgbToHex((1 - c) * (1 - k), (1 - m) * (1 - k), (1 - y) * (1 - k));
  }
  return null;
}

export interface HSegment {
  x0: number;
  x1: number;
  y: number;
  color: string;
  lineWidth: number;
}

export interface VSegment {
  x: number;
  y0: number;
  y1: number;
  color: string;
  lineWidth: number;
}

export interface FillRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  color: string;
}

export type OfficeImageKind =
  | 'photo'
  | 'logo'
  | 'diagram'
  | 'signature'
  | 'stamp'
  | 'qr_barcode';

export interface VectorImageRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  kind?: OfficeImageKind;
  label?: string;
  isOverlay?: boolean;
}

export interface PdfTextAtom {
  text: string;
  x0: number; // viewport pt
  y0: number; // viewport pt (top)
  x1: number;
  y1: number;
  fontSizePt: number;
  fontFamily: 'Helvetica' | 'Times' | 'Courier';
  bold: boolean;
  italic: boolean;
  underline: boolean;
  colorHex: string; // 6-char hex
  bgColor?: string; // 6-char hex (non-white text/cell background)
  corruptUnicode?: boolean; // true if raw PDF /ToUnicode emitted NULL/PUA/replacement glyphs
}

export interface StandaloneRule {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  color: string;
  lineWidth: number;
  isDouble: boolean;
  lines: HSegment[];
}

export interface ExtractedPagePrimitives {
  pageNumber: number;
  widthPt: number;
  heightPt: number;
  pageBgHex?: string; // 6-char hex if page has a tinted/colored background
  isFullPageGraphic?: boolean; // true for full-bleed covers / graphic posters with artwork background
  isLegacyPrintPress?: boolean; // true if page used legacy PUA print-press fonts (Anu/Shree-Lipi/PageMaker)
  hLines: HSegment[];
  vLines: VSegment[];
  fillRects: FillRect[];
  images: VectorImageRect[];
  texts: PdfTextAtom[];
}

function lineWeightFromPt(lw: number): ExcelBorderWeight {
  if (lw >= 2.0) return 'thick';
  if (lw >= 1.2) return 'medium';
  return 'thin';
}

function isNearWhite(hex: string): boolean {
  if (!hex || hex.length !== 6) return true;
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return r > 246 && g > 246 && b > 246;
}

function classifyFontMeta(
  fontName: string,
  styleFamily?: string,
  commonObj?: {
    name?: string;
    loadedName?: string;
    fallbackName?: string;
    bold?: boolean;
    black?: boolean;
    italic?: boolean;
  } | null,
  isObliqueTransform = false,
): {
  family: 'Helvetica' | 'Times' | 'Courier';
  bold: boolean;
  italic: boolean;
  hasExplicitWeight: boolean;
} {
  const realName = [fontName, commonObj?.name || '', commonObj?.loadedName || ''].join(' ');
  const combined = `${realName} ${styleFamily || ''} ${commonObj?.fallbackName || ''}`.toLowerCase();
  const regexBold = /bold|black|heavy|semibold|demi|700|800|900|\bbd\b|[-_,]b\b/.test(combined);
  const regexItalic = /italic|oblique|slant|\bit\b|[-_,]i\b/.test(combined);
  const hasExplicitWeight =
    typeof commonObj?.bold === 'boolean' || typeof commonObj?.black === 'boolean' || regexBold;
  const bold = Boolean(commonObj?.bold) || Boolean(commonObj?.black) || regexBold;
  const italic = Boolean(commonObj?.italic) || regexItalic || isObliqueTransform;
  const family = classifyPdfFontFamily(realName, styleFamily || commonObj?.fallbackName);
  return { family, bold, italic, hasExplicitWeight };
}

function resolveAutoScriptOcrLang(sampleText: string, fallbackLang: OcrLanguageId): OcrLanguageId {
  const detected = detectDocumentLanguages(sampleText);
  const nonEng = detected.filter((d) => d.code !== 'eng' && d.count >= 4);
  if (nonEng.length === 0) return fallbackLang;
  // Bilingual pages with multiple bundled Indian scripts (e.g. Telugu running header + Devanagari body)
  const coreQuad = new Set(['hin', 'tel', 'tam']);
  if (nonEng.length >= 2 && nonEng.slice(0, 2).every((d) => coreQuad.has(d.code))) {
    return 'eng+hin+tel+tam';
  }
  const primary = nonEng[0];
  const map: Record<string, OcrLanguageId> = {
    hin: 'eng+hin',
    tel: 'eng+tel',
    tam: 'eng+tam',
    kan: 'eng+kan',
    mal: 'eng+mal',
    ben: 'eng+ben',
    guj: 'eng+guj',
    pan: 'eng+pan',
    ori: 'eng+ori',
    urd: 'eng+urd',
    sin: 'sin',
    jpn: 'jpn',
    kor: 'kor',
    chi: 'chi_sim',
    rus: 'rus',
    ell: 'ell',
    heb: 'heb',
    tha: 'tha',
    lao: 'lao',
    mya: 'mya',
    khm: 'khm',
    amh: 'amh',
  };
  return map[primary.code] || fallbackLang;
}

function intersectRect(
  a: { x0: number; y0: number; x1: number; y1: number } | null,
  b: { x0: number; y0: number; x1: number; y1: number },
): { x0: number; y0: number; x1: number; y1: number } {
  if (!a) return { ...b };
  return {
    x0: Math.max(a.x0, b.x0),
    y0: Math.max(a.y0, b.y0),
    x1: Math.min(a.x1, b.x1),
    y1: Math.min(a.y1, b.y1),
  };
}

function extractMat6FromArgs(args: unknown[]): Mat6 | null {
  if (!Array.isArray(args) || args.length === 0) return null;
  if (args.length >= 6 && typeof args[0] === 'number') {
    return [
      Number(args[0]),
      Number(args[1]),
      Number(args[2]),
      Number(args[3]),
      Number(args[4]),
      Number(args[5]),
    ];
  }
  const first = args[0] as ArrayLike<number> | undefined;
  if (first && typeof first.length === 'number' && first.length >= 6 && typeof first[0] === 'number') {
    return [
      Number(first[0]),
      Number(first[1]),
      Number(first[2]),
      Number(first[3]),
      Number(first[4]),
      Number(first[5]),
    ];
  }
  return null;
}

function extractGlyphTextFromShowTextArgs(args: unknown[]): string {
  if (!Array.isArray(args) || !Array.isArray(args[0])) return '';
  let out = '';
  for (const item of args[0]) {
    if (item && typeof item === 'object' && 'unicode' in item) {
      const u = (item as { unicode?: string }).unicode;
      if (typeof u === 'string') out += u;
    }
  }
  return out;
}

/**
 * Merges sliced horizontal/vertical image strips (common in PageMaker / Corel / Quark print-press
 * PDFs where a single photo is emitted as 20-100 stacked thin strips) into cohesive photo boxes.
 */
function coalesceImageStrips(
  rawStrips: VectorImageRect[],
  pageW: number,
  pageH: number,
): VectorImageRect[] {
  if (rawStrips.length === 0) return [];
  const boxes = rawStrips.map((r) => ({ ...r }));

  let changed = true;
  let guard = 0;
  while (changed && guard < 12) {
    changed = false;
    guard++;
    for (let i = 0; i < boxes.length; i++) {
      const a = boxes[i];
      if (!a) continue;
      const wA = a.x1 - a.x0;
      const hA = a.y1 - a.y0;
      for (let j = i + 1; j < boxes.length; j++) {
        const b = boxes[j];
        if (!b) continue;
        const wB = b.x1 - b.x0;
        const hB = b.y1 - b.y0;

        const gapX = Math.max(0, Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1));
        const gapY = Math.max(0, Math.max(a.y0, b.y0) - Math.min(a.y1, b.y1));
        const overlapX = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0));
        const overlapY = Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

        const vertStackMatch =
          gapY <= 4.5 &&
          overlapX >= Math.min(wA, wB) * 0.72 &&
          Math.abs(a.x0 - b.x0) <= 10 &&
          Math.abs(a.x1 - b.x1) <= 10;

        const horizStackMatch =
          gapX <= 4.5 &&
          overlapY >= Math.min(hA, hB) * 0.72 &&
          Math.abs(a.y0 - b.y0) <= 10 &&
          Math.abs(a.y1 - b.y1) <= 10;

        const interArea = overlapX * overlapY;
        const minArea = Math.max(1, Math.min(wA * hA, wB * hB));
        const strongOverlap = interArea >= minArea * 0.45;

        if (vertStackMatch || horizStackMatch || strongOverlap) {
          a.x0 = Math.min(a.x0, b.x0);
          a.y0 = Math.min(a.y0, b.y0);
          a.x1 = Math.max(a.x1, b.x1);
          a.y1 = Math.max(a.y1, b.y1);
          boxes.splice(j, 1);
          j--;
          changed = true;
        }
      }
    }
  }

  return boxes.filter((b) => {
    const w = b.x1 - b.x0;
    const h = b.y1 - b.y0;
    return w >= 20 && h >= 16 && !(w > pageW * 0.92 && h > pageH * 0.92);
  });
}

function hexLuminance(hex: string): number {
  if (!hex || hex.length !== 6) return 255;
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/**
 * Verifies vector fillRects against actual rendered canvas pixels so hollow cutout frames,
 * white-overpainted callout boxes, or PDF masking paths NEVER become solid #000000 rectangles
 * that hide black text in Word/Excel/PowerPoint.
 */
function verifyFillRectsAgainstCanvas(
  rects: FillRect[],
  canvas: HTMLCanvasElement,
  pageW: number,
  pageH: number,
): FillRect[] {
  if (rects.length === 0) return rects;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return rects;
  const cw = canvas.width;
  const ch = canvas.height;
  if (cw < 4 || ch < 4) return rects;

  const verified: FillRect[] = [];
  for (const fr of rects) {
    const w = fr.x1 - fr.x0;
    const h = fr.y1 - fr.y0;
    if (w < 8 || h < 8) {
      verified.push(fr);
      continue;
    }

    // Sample interior background pixels inset by 15% (ignoring thin text ink by selecting
    // the 75th-percentile brightest samples — i.e., true interior paper/box fill color).
    const px0 = Math.max(0, Math.min(cw - 1, Math.round(((fr.x0 + w * 0.15) / pageW) * cw)));
    const py0 = Math.max(0, Math.min(ch - 1, Math.round(((fr.y0 + h * 0.15) / pageH) * ch)));
    const px1 = Math.max(px0 + 1, Math.min(cw, Math.round(((fr.x1 - w * 0.15) / pageW) * cw)));
    const py1 = Math.max(py0 + 1, Math.min(ch, Math.round(((fr.y1 - h * 0.15) / pageH) * ch)));
    const sw = Math.max(1, px1 - px0);
    const sh = Math.max(1, py1 - py0);

    try {
      const data = ctx.getImageData(px0, py0, sw, sh).data;
      const samples: Array<{ lum: number; r: number; g: number; b: number }> = [];
      const stepX = Math.max(1, Math.floor(sw / 7));
      const stepY = Math.max(1, Math.floor(sh / 7));
      for (let sy = 0; sy < sh; sy += stepY) {
        for (let sx = 0; sx < sw; sx += stepX) {
          const idx = (sy * sw + sx) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          samples.push({ lum: 0.299 * r + 0.587 * g + 0.114 * b, r, g, b });
        }
      }
      if (samples.length === 0) {
        verified.push(fr);
        continue;
      }
      samples.sort((a, b) => a.lum - b.lum);
      const bgSample = samples[Math.min(samples.length - 1, Math.floor(samples.length * 0.78))];
      const claimedLum = hexLuminance(fr.color);

      // If vector path claimed a dark fill (e.g. #000000 hollow frame) but actual rendered
      // interior is white/light paper (> 185), discard this bogus solid fill!
      if (claimedLum < 110 && bgSample.lum > 185) {
        continue;
      }
      // If vector path claimed any saturated/dark color but rendered interior is pure white
      // (overpainted by a white box or clipping mask), skip the occluded fill!
      if (!isNearWhite(fr.color) && bgSample.r > 244 && bgSample.g > 244 && bgSample.b > 244) {
        continue;
      }
      verified.push(fr);
    } catch {
      verified.push(fr);
    }
  }
  return verified;
}

/**
 * Distinguishes colorful full-bleed covers / graphic posters (low white-paper ratio or high
 * chromatic saturation across the page) from regular white-paper scanned text pages.
 */
function isColorfulFullPageArtwork(canvas: HTMLCanvasElement): boolean {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return false;
  const cw = canvas.width;
  const ch = canvas.height;
  if (cw < 16 || ch < 16) return false;
  try {
    const data = ctx.getImageData(0, 0, cw, ch).data;
    const grid = 24;
    let total = 0;
    let nearWhite = 0;
    let colorfulOrTinted = 0;
    for (let gy = 1; gy < grid; gy++) {
      const py = Math.floor((gy / grid) * ch);
      for (let gx = 1; gx < grid; gx++) {
        const px = Math.floor((gx / grid) * cw);
        const idx = (py * cw + px) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        total++;
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        if (r > 232 && g > 232 && b > 232) {
          nearWhite++;
        } else if (maxC - minC > 32 || (r < 215 && g < 215 && b < 215 && maxC - minC > 14)) {
          colorfulOrTinted++;
        }
      }
    }
    if (total === 0) return false;
    const whiteRatio = nearWhite / total;
    const colorRatio = colorfulOrTinted / total;
    return whiteRatio < 0.45 || colorRatio > 0.38;
  } catch {
    return false;
  }
}

/**
 * Detects a clear vertical multi-column gutter (normalized 0..1) from native PDF text atoms,
 * even when the text uses legacy print-press PUA encoding, so OCR splits columns cleanly.
 */
function detectNativeColumnGutterPcts(atoms: PdfTextAtom[], pageW: number): number[] {
  if (atoms.length < 16 || pageW < 100) return [];
  const buckets = 100;
  const density = new Int32Array(buckets);
  let bodyCount = 0;
  for (const a of atoms) {
    const w = a.x1 - a.x0;
    if (w <= 0 || w > pageW * 0.56) continue;
    bodyCount++;
    const b0 = Math.max(0, Math.min(buckets - 1, Math.floor((a.x0 / pageW) * buckets)));
    const b1 = Math.max(b0, Math.min(buckets - 1, Math.floor((a.x1 / pageW) * buckets)));
    for (let b = b0; b <= b1; b++) density[b]++;
  }
  if (bodyCount < 14) return [];

  // Search for a near-empty center gutter between 38% and 62% of page width
  const gutters: number[] = [];
  let bestB = -1;
  let bestVal = Infinity;
  for (let b = 38; b <= 62; b++) {
    const windowSum = density[b - 1] + density[b] + density[b + 1];
    if (windowSum < bestVal) {
      bestVal = windowSum;
      bestB = b;
    }
  }
  if (bestB > 0 && bestVal <= Math.max(2, Math.floor(bodyCount * 0.03))) {
    // Confirm substantial atoms exist on both sides of the gutter
    const splitX = (bestB / buckets) * pageW;
    let leftCount = 0;
    let rightCount = 0;
    for (const a of atoms) {
      if (a.x1 <= splitX + 6) leftCount++;
      else if (a.x0 >= splitX - 6) rightCount++;
    }
    if (leftCount >= 6 && rightCount >= 6) {
      gutters.push(bestB / buckets);
    }
  }
  return gutters;
}

/**
 * Maps native PDF visual typography (exact fontSizePt, bold, italic, colorHex, bgColor)
 * from legacy PUA atoms onto spatially overlapping OCR regions so print-press headings,
 * colored subheads, and callout styles survive intact!
 */
function findBestNativeStyleMatch(
  rx0: number,
  ry0: number,
  rx1: number,
  ry1: number,
  hints: PdfTextAtom[],
): PdfTextAtom | null {
  if (hints.length === 0) return null;
  let best: PdfTextAtom | null = null;
  let bestOverlap = 0;
  for (const h of hints) {
    const ox = Math.min(rx1 + 4, h.x1) - Math.max(rx0 - 4, h.x0);
    const oy = Math.min(ry1 + 3, h.y1) - Math.max(ry0 - 3, h.y0);
    if (ox > 0 && oy > 0) {
      const area = ox * oy;
      if (area > bestOverlap) {
        bestOverlap = area;
        best = h;
      }
    }
  }
  return best;
}

/**
 * Extracts exact vector lines, filled cell rectangles, box borders, image bounds,
 * and positioned/styled text atoms from a PDF.js page (supports PDF.js v5/v6 packed paths).
 */
export async function extractPagePrimitives(
  page: PDFPageProxy,
  pageNumber: number,
  fallbackCanvas?: HTMLCanvasElement,
  ocrLang: OcrLanguageId = getSelectedOcrLang(),
  ocrOptions?: {
    preferOnlineAi?: boolean;
    googleAccessToken?: string;
    title?: string;
  },
): Promise<ExtractedPagePrimitives> {
  const vp = page.getViewport({ scale: 1.0 });
  const vpMat = vp.transform as unknown as Mat6;
  const OPS = pdfjsLib.OPS as Record<string, number>;

  const hLines: HSegment[] = [];
  const vLines: VSegment[] = [];
  let fillRects: FillRect[] = [];
  const rawImageStrips: VectorImageRect[] = [];
  let hasFullPageRasterImage = false;
  const textPaintSpans: Array<{ x: number; y: number; color: string; text: string }> = [];

  const fillOps = new Set<number>(
    [OPS.fill, OPS.eoFill, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke].filter(
      (v): v is number => typeof v === 'number',
    ),
  );
  const strokeOps = new Set<number>(
    [OPS.stroke, OPS.closeStroke, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke].filter(
      (v): v is number => typeof v === 'number',
    ),
  );
  const imageOps = new Set<number>(
    [
      OPS.paintImageXObject,
      OPS.paintInlineImageXObject,
      OPS.paintImageMaskXObject,
      OPS.paintJpegXObject,
    ].filter((v): v is number => typeof v === 'number'),
  );

  try {
    const ops = await page.getOperatorList();
    interface GState {
      ctm: Mat6;
      fillColor: string;
      strokeColor: string;
      lineWidth: number;
      clipBox: { x0: number; y0: number; x1: number; y1: number } | null;
      textLeading: number;
    }
    let state: GState = {
      ctm: [1, 0, 0, 1, 0, 0],
      fillColor: '000000',
      strokeColor: '000000',
      lineWidth: 1,
      clipBox: null,
      textLeading: 0,
    };
    const stack: GState[] = [];
    const markedStack: string[] = [];
    let tm: Mat6 = [1, 0, 0, 1, 0, 0];
    let tlm: Mat6 = [1, 0, 0, 1, 0, 0];
    let pendingClip = false;
    let lastPathViewportBBox: { x0: number; y0: number; x1: number; y1: number } | null = null;

    const recordSegment = (
      xA: number,
      yA: number,
      xB: number,
      yB: number,
      color: string,
      lw: number,
    ) => {
      const dx = Math.abs(xB - xA);
      const dy = Math.abs(yB - yA);
      if (dy <= 1.5 && dx >= 6) {
        hLines.push({
          x0: Math.min(xA, xB),
          x1: Math.max(xA, xB),
          y: (yA + yB) / 2,
          color,
          lineWidth: lw,
        });
      } else if (dx <= 1.5 && dy >= 6) {
        vLines.push({
          x: (xA + xB) / 2,
          y0: Math.min(yA, yB),
          y1: Math.max(yA, yB),
          color,
          lineWidth: lw,
        });
      }
    };

    const recordRect = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      isFill: boolean,
      isStroke: boolean,
      fillColor: string,
      strokeColor: string,
      lw: number,
    ) => {
      const w = x1 - x0;
      const h = y1 - y0;
      if (w < 0.2 && h < 0.2) return;

      if (isFill) {
        if (h <= 2.8 && w >= 6) {
          hLines.push({ x0, x1, y: (y0 + y1) / 2, color: fillColor, lineWidth: Math.max(0.5, h) });
        } else if (w <= 2.8 && h >= 6) {
          vLines.push({ x: (x0 + x1) / 2, y0, y1, color: fillColor, lineWidth: Math.max(0.5, w) });
        } else if (w >= 6 && h >= 6 && !(w > vp.width * 0.94 && h > vp.height * 0.94)) {
          fillRects.push({ x0, y0, x1, y1, color: fillColor });
        }
      }
      if (isStroke && w >= 4 && h >= 4) {
        hLines.push({ x0, x1, y: y0, color: strokeColor, lineWidth: lw });
        hLines.push({ x0, x1, y: y1, color: strokeColor, lineWidth: lw });
        vLines.push({ x: x0, y0, y1, color: strokeColor, lineWidth: lw });
        vLines.push({ x: x1, y0, y1, color: strokeColor, lineWidth: lw });
      }
    };

    for (let i = 0; i < ops.fnArray.length; i++) {
      const fn = ops.fnArray[i];
      const args = ops.argsArray[i];

      if (fn === OPS.save) {
        stack.push({
          ...state,
          ctm: [...state.ctm] as Mat6,
          clipBox: state.clipBox ? { ...state.clipBox } : null,
        });
      } else if (fn === OPS.restore) {
        state = stack.pop() || {
          ctm: [1, 0, 0, 1, 0, 0],
          fillColor: '000000',
          strokeColor: '000000',
          lineWidth: 1,
          clipBox: null,
          textLeading: 0,
        };
        pendingClip = false;
        lastPathViewportBBox = null;
      } else if (fn === OPS.transform) {
        const m = extractMat6FromArgs(args);
        if (m) state.ctm = mulMat(state.ctm, m);
      } else if (fn === OPS.setLineWidth && Array.isArray(args) && typeof args[0] === 'number') {
        state.lineWidth = Math.max(0.25, args[0]);
      } else if (fn === OPS.setFillRGBColor) {
        const c = parsePdfColorArg(args, 'rgb');
        if (c) state.fillColor = c;
      } else if (fn === OPS.setStrokeRGBColor) {
        const c = parsePdfColorArg(args, 'rgb');
        if (c) state.strokeColor = c;
      } else if (fn === OPS.setFillGray) {
        const c = parsePdfColorArg(args, 'gray');
        if (c) state.fillColor = c;
      } else if (fn === OPS.setStrokeGray) {
        const c = parsePdfColorArg(args, 'gray');
        if (c) state.strokeColor = c;
      } else if (fn === OPS.setFillCMYKColor) {
        const c = parsePdfColorArg(args, 'cmyk');
        if (c) state.fillColor = c;
      } else if (fn === OPS.setStrokeCMYKColor) {
        const c = parsePdfColorArg(args, 'cmyk');
        if (c) state.strokeColor = c;
      } else if (fn === OPS.clip || fn === OPS.eoClip) {
        // Legacy PDF.js emits constructPath BEFORE clip/eoClip; PDF.js v5/v6 emits clip/eoClip
        // IMMEDIATELY BEFORE constructPath(endPath, ...). Handle both orders cleanly!
        if (lastPathViewportBBox) {
          state.clipBox = intersectRect(state.clipBox, lastPathViewportBBox);
          lastPathViewportBBox = null;
          pendingClip = false;
        } else {
          pendingClip = true;
        }
      } else if (fn === OPS.beginText) {
        tm = [1, 0, 0, 1, 0, 0];
        tlm = [1, 0, 0, 1, 0, 0];
      } else if (fn === OPS.setLeading && Array.isArray(args) && typeof args[0] === 'number') {
        state.textLeading = Number(args[0]);
      } else if (fn === OPS.setTextMatrix) {
        const m = extractMat6FromArgs(args);
        if (m) {
          tm = [...m] as Mat6;
          tlm = [...m] as Mat6;
        }
      } else if (fn === OPS.moveText && Array.isArray(args) && args.length >= 2) {
        const tx = Number(args[0]) || 0;
        const ty = Number(args[1]) || 0;
        tlm = mulMat(tlm, [1, 0, 0, 1, tx, ty]);
        tm = [...tlm] as Mat6;
      } else if (fn === OPS.moveTextSetLeading && Array.isArray(args) && args.length >= 2) {
        const tx = Number(args[0]) || 0;
        const ty = Number(args[1]) || 0;
        state.textLeading = -ty;
        tlm = mulMat(tlm, [1, 0, 0, 1, tx, ty]);
        tm = [...tlm] as Mat6;
      } else if (fn === OPS.nextLine) {
        tlm = mulMat(tlm, [1, 0, 0, 1, 0, -state.textLeading]);
        tm = [...tlm] as Mat6;
      } else if (fn === OPS.showText || fn === OPS.showSpacedText) {
        const total = mulMat(vpMat, state.ctm);
        const [vx, vy] = applyMat(total, tm[4], tm[5]);
        textPaintSpans.push({
          x: vx,
          y: vy,
          color: state.fillColor,
          text: extractGlyphTextFromShowTextArgs(args),
        });
      } else if (fn === OPS.beginMarkedContent || fn === OPS.beginMarkedContentProps) {
        const rawTag = Array.isArray(args) ? String(args[0] || '') : '';
        markedStack.push(rawTag.replace(/^\//, ''));
      } else if (fn === OPS.endMarkedContent) {
        markedStack.pop();
      } else if (imageOps.has(fn)) {
        // Skip synthetic HarfBuzz text glyph renders embedded by Smart Scan PDF (their text is already extracted!)
        if (markedStack.includes('DocFlowTextGlyph')) {
          continue;
        }
        const isTaggedSignature = markedStack.includes('DocFlowSignature');
        const total = mulMat(vpMat, state.ctm);
        const corners = [
          applyMat(total, 0, 0),
          applyMat(total, 1, 0),
          applyMat(total, 0, 1),
          applyMat(total, 1, 1),
        ];
        let x0 = Math.max(0, Math.min(...corners.map((c) => c[0])));
        let x1 = Math.min(vp.width, Math.max(...corners.map((c) => c[0])));
        let y0 = Math.max(0, Math.min(...corners.map((c) => c[1])));
        let y1 = Math.min(vp.height, Math.max(...corners.map((c) => c[1])));

        // Intersect with active PDF clipping path (critical for cropped photos/banners!)
        if (state.clipBox) {
          x0 = Math.max(x0, state.clipBox.x0);
          y0 = Math.max(y0, state.clipBox.y0);
          x1 = Math.min(x1, state.clipBox.x1);
          y1 = Math.min(y1, state.clipBox.y1);
        }

        const w = x1 - x0;
        const h = y1 - y0;
        if (w > vp.width * 0.84 && h > vp.height * 0.84) {
          hasFullPageRasterImage = true;
        } else if (w >= 4 && h >= 1) {
          // Record even thin horizontal/vertical image strips (PageMaker/press PDFs slice
          // single photos into 20-100 stacked thin strips); coalesceImageStrips merges them below!
          const dup = rawImageStrips.find(
            (ex) =>
              Math.abs(ex.x0 - x0) <= 2 &&
              Math.abs(ex.y0 - y0) <= 2 &&
              Math.abs(ex.x1 - x1) <= 2 &&
              Math.abs(ex.y1 - y1) <= 2,
          );
          if (!dup) {
            rawImageStrips.push({
              x0,
              y0,
              x1,
              y1,
              kind: isTaggedSignature ? 'signature' : undefined,
              label: isTaggedSignature ? 'Signature / Stamp' : undefined,
              isOverlay: isTaggedSignature ? true : undefined,
            });
          }
        }
      } else if (fn === OPS.constructPath && Array.isArray(args) && args.length >= 2) {
        const total = mulMat(vpMat, state.ctm);
        const scaleApprox = Math.hypot(total[0], total[1]) || 1;
        const scaledLw = Math.max(0.25, state.lineWidth * scaleApprox);

        // PDF.js v5/v6 packed format: [paintOpNumber, [Float32Array], minMaxBBox]
        if (typeof args[0] === 'number' && Array.isArray(args[1])) {
          const paintOp = args[0];
          const isFill = fillOps.has(paintOp);
          const isStroke = strokeOps.has(paintOp);
          const buf = args[1][0] as Float32Array | number[] | undefined;
          const bbox = args[2] as Float32Array | number[] | undefined;

          // Compute viewport bbox of this path for clipping support
          let pathVpBox: { x0: number; y0: number; x1: number; y1: number } | null = null;
          if (bbox && bbox.length === 4) {
            const c1 = applyMat(total, bbox[0], bbox[1]);
            const c2 = applyMat(total, bbox[2], bbox[1]);
            const c3 = applyMat(total, bbox[0], bbox[3]);
            const c4 = applyMat(total, bbox[2], bbox[3]);
            pathVpBox = {
              x0: Math.max(0, Math.min(c1[0], c2[0], c3[0], c4[0])),
              y0: Math.max(0, Math.min(c1[1], c2[1], c3[1], c4[1])),
              x1: Math.min(vp.width, Math.max(c1[0], c2[0], c3[0], c4[0])),
              y1: Math.min(vp.height, Math.max(c1[1], c2[1], c3[1], c4[1])),
            };
          }

          if (pendingClip && pathVpBox) {
            state.clipBox = intersectRect(state.clipBox, pathVpBox);
            pendingClip = false;
            lastPathViewportBBox = null;
          } else if (!isFill && !isStroke && pathVpBox) {
            lastPathViewportBBox = pathVpBox;
          } else {
            lastPathViewportBBox = null;
          }

          if (!isFill && !isStroke) continue;

          // Parse DrawOPS buffer (0=moveTo, 1=lineTo, 2=curveTo, 3=quadCurveTo, 4=closePath)
          if (buf && buf.length >= 6) {
            let curX = 0;
            let curY = 0;
            let startX = 0;
            let startY = 0;
            const segs: Array<[number, number, number, number]> = [];
            let hasCurves = false;
            let moveToCount = 0;
            let k = 0;
            while (k < buf.length) {
              const op = buf[k++];
              if (op === 0 && k + 1 < buf.length) {
                moveToCount++;
                const [px, py] = applyMat(total, buf[k++], buf[k++]);
                curX = px;
                curY = py;
                startX = px;
                startY = py;
              } else if (op === 1 && k + 1 < buf.length) {
                const [px, py] = applyMat(total, buf[k++], buf[k++]);
                segs.push([curX, curY, px, py]);
                curX = px;
                curY = py;
              } else if (op === 2 && k + 5 < buf.length) {
                hasCurves = true;
                k += 4;
                const [px, py] = applyMat(total, buf[k++], buf[k++]);
                curX = px;
                curY = py;
              } else if (op === 3 && k + 3 < buf.length) {
                hasCurves = true;
                k += 2;
                const [px, py] = applyMat(total, buf[k++], buf[k++]);
                curX = px;
                curY = py;
              } else if (op === 4) {
                if (Math.hypot(curX - startX, curY - startY) > 0.5) {
                  segs.push([curX, curY, startX, startY]);
                }
                curX = startX;
                curY = startY;
              } else {
                break;
              }
            }

            // Compound multi-subpath fill (moveToCount >= 2, e.g. PageMaker/Corel hollow bordered
            // frame drawn with outer rect + inner cutout hole via eoFill/fill) MUST be recorded as
            // stroked border segments — NEVER as a solid #000000 fillRect covering the box interior!
            const isCompoundHollowFrame = isFill && moveToCount >= 2;
            if (isCompoundHollowFrame) {
              for (const [xA, yA, xB, yB] of segs) {
                recordSegment(xA, yA, xB, yB, state.fillColor, Math.max(0.75, scaledLw));
              }
            } else if (isFill && !hasCurves && bbox && bbox.length === 4) {
              const p1 = applyMat(total, bbox[0], bbox[1]);
              const p2 = applyMat(total, bbox[2], bbox[3]);
              recordRect(
                Math.min(p1[0], p2[0]),
                Math.min(p1[1], p2[1]),
                Math.max(p1[0], p2[0]),
                Math.max(p1[1], p2[1]),
                true,
                false,
                state.fillColor,
                state.strokeColor,
                scaledLw,
              );
            }
            if (isStroke) {
              for (const [xA, yA, xB, yB] of segs) {
                recordSegment(xA, yA, xB, yB, state.strokeColor, scaledLw);
              }
            }
          } else if (bbox && bbox.length === 4) {
            const p1 = applyMat(total, bbox[0], bbox[1]);
            const p2 = applyMat(total, bbox[2], bbox[3]);
            recordRect(
              Math.min(p1[0], p2[0]),
              Math.min(p1[1], p2[1]),
              Math.max(p1[0], p2[0]),
              Math.max(p1[1], p2[1]),
              isFill,
              isStroke,
              state.fillColor,
              state.strokeColor,
              scaledLw,
            );
          }
        } else if (Array.isArray(args[0]) && Array.isArray(args[1])) {
          // Legacy PDF.js constructPath([subOps], [subArgs]) followed by next paint/clip op
          const nextOp = ops.fnArray[i + 1];
          const isFill = fillOps.has(nextOp);
          const isStroke = strokeOps.has(nextOp);
          const isNextClip = nextOp === OPS.clip || nextOp === OPS.eoClip;
          const subOps = args[0] as number[];
          const subArgs = args[1] as number[];
          let idx = 0;
          let curX = 0;
          let curY = 0;
          let minX = Infinity;
          let minY = Infinity;
          let maxX = -Infinity;
          let maxY = -Infinity;
          const trackPt = (px: number, py: number) => {
            if (px < minX) minX = px;
            if (px > maxX) maxX = px;
            if (py < minY) minY = py;
            if (py > maxY) maxY = py;
          };
          const legacyRectCount = subOps.filter((sop) => sop === OPS.rectangle).length;
          const legacyMoveCount = subOps.filter((sop) => sop === OPS.moveTo).length;
          const legacyHollowCompound = isFill && (legacyRectCount >= 2 || legacyMoveCount >= 2);
          for (const sop of subOps) {
            if (sop === OPS.moveTo) {
              const [px, py] = applyMat(total, subArgs[idx++], subArgs[idx++]);
              trackPt(px, py);
              curX = px;
              curY = py;
            } else if (sop === OPS.lineTo) {
              const [px, py] = applyMat(total, subArgs[idx++], subArgs[idx++]);
              trackPt(px, py);
              if (isStroke || legacyHollowCompound) {
                recordSegment(
                  curX,
                  curY,
                  px,
                  py,
                  isStroke ? state.strokeColor : state.fillColor,
                  scaledLw,
                );
              }
              curX = px;
              curY = py;
            } else if (sop === OPS.rectangle) {
              const rx = subArgs[idx++];
              const ry = subArgs[idx++];
              const rw = subArgs[idx++];
              const rh = subArgs[idx++];
              const p1 = applyMat(total, rx, ry);
              const p2 = applyMat(total, rx + rw, ry + rh);
              trackPt(p1[0], p1[1]);
              trackPt(p2[0], p2[1]);
              if (isFill || isStroke) {
                recordRect(
                  Math.min(p1[0], p2[0]),
                  Math.min(p1[1], p2[1]),
                  Math.max(p1[0], p2[0]),
                  Math.max(p1[1], p2[1]),
                  legacyHollowCompound ? false : isFill,
                  isStroke || legacyHollowCompound,
                  state.fillColor,
                  isStroke ? state.strokeColor : state.fillColor,
                  scaledLw,
                );
              }
            } else if (sop === OPS.curveTo) {
              idx += 6;
            } else if (sop === OPS.curveTo2 || sop === OPS.curveTo3) {
              idx += 4;
            }
          }
          if ((isNextClip || pendingClip) && minX < maxX && minY < maxY) {
            const box = {
              x0: Math.max(0, minX),
              y0: Math.max(0, minY),
              x1: Math.min(vp.width, maxX),
              y1: Math.min(vp.height, maxY),
            };
            if (pendingClip) {
              state.clipBox = intersectRect(state.clipBox, box);
              pendingClip = false;
            } else {
              lastPathViewportBBox = box;
            }
          }
        }
      }
    }
  } catch {
    // Non-fatal: continue with text extraction even if operator list fails
  }

  // Coalesce sliced image strips (e.g. PageMaker 20-100 horizontal strips per photo) into real photos
  const images: VectorImageRect[] = coalesceImageStrips(rawImageStrips, vp.width, vp.height);

  // Verify every vector fillRect against actual rendered canvas pixels so hollow borders or
  // white-overpainted frames NEVER produce solid #000000 black rectangles over text
  if (fallbackCanvas && fillRects.length > 0) {
    fillRects = verifyFillRectsAgainstCanvas(fillRects, fallbackCanvas, vp.width, vp.height);
  }

  // Extract positioned text atoms with exact spatial color matching & commonObjs font metadata
  const texts: PdfTextAtom[] = [];
  const seenFontNames = new Set<string>();
  const tc = await page.getTextContent();
  const stylesMap = (tc.styles || {}) as Record<string, { fontFamily?: string; ascent?: number; descent?: number }>;

  const matchTextSpanColor = (x0: number, baselineY: number, fontH: number, rawStr: string): string => {
    if (textPaintSpans.length === 0) return '000000';
    const trimmedFirst = rawStr.trim()[0] || '';
    const yTol = Math.max(7, fontH * 0.65);
    let bestColor = '000000';
    let bestScore = Infinity;

    for (const sp of textPaintSpans) {
      const dy = Math.abs(sp.y - baselineY);
      if (dy > yTol) continue;
      const dx = Math.abs(sp.x - x0);
      if (dx > Math.max(48, fontH * 3.5)) continue;
      const charMatchBonus = trimmedFirst && sp.text.includes(trimmedFirst) ? -12 : 0;
      const score = dy * 5 + dx + charMatchBonus;
      if (score < bestScore) {
        bestScore = score;
        bestColor = sp.color;
      }
    }
    if (bestScore < Infinity) return bestColor;

    // Wider Y-line fallback (same visual line)
    let fallbackColor = '000000';
    let bestLineDist = Infinity;
    for (const sp of textPaintSpans) {
      const dy = Math.abs(sp.y - baselineY);
      if (dy <= yTol * 1.4) {
        const d = dy * 4 + Math.abs(sp.x - x0) * 0.25;
        if (d < bestLineDist) {
          bestLineDist = d;
          fallbackColor = sp.color;
        }
      }
    }
    return fallbackColor;
  };

  for (const raw of tc.items) {
    if (!('str' in raw)) continue;
    const rawStr = raw.str;
    if (!rawStr || !rawStr.replace(/\u0000/g, '').trim()) continue;
    const isCorrupt = hasCorruptedPdfUnicode(rawStr);
    const cleanedStr = normalizeIndicText(rawStr);
    if (!cleanedStr || !cleanedStr.trim()) continue;

    const tx = pdfjsLib.Util.transform(vpMat, raw.transform);
    const fontH = Math.max(5.5, Math.hypot(tx[2], tx[3]) || Math.hypot(tx[0], tx[1]) || 10);
    const widthPt = Math.max(2, Math.abs(raw.width || cleanedStr.length * fontH * 0.52));
    const x0 = tx[4];
    const baselineY = tx[5];
    const y0 = Math.max(0, baselineY - fontH * 0.86);
    const y1 = Math.min(vp.height, baselineY + fontH * 0.22);

    const styleObj = stylesMap[raw.fontName];
    type CommonFontInfo = {
      name?: string;
      loadedName?: string;
      fallbackName?: string;
      bold?: boolean;
      black?: boolean;
      italic?: boolean;
    };
    let commonFontObj: CommonFontInfo | null = null;
    try {
      if (raw.fontName && page.commonObjs?.has?.(raw.fontName)) {
        commonFontObj = page.commonObjs.get(raw.fontName) as CommonFontInfo | null;
      }
    } catch {
      commonFontObj = null;
    }

    if (raw.fontName) seenFontNames.add(raw.fontName);
    if (commonFontObj?.name) seenFontNames.add(commonFontObj.name);
    const isOblique = Math.abs(tx[2]) / Math.max(0.1, Math.abs(tx[3])) > 0.08;
    const meta = classifyFontMeta(raw.fontName || '', styleObj?.fontFamily, commonFontObj, isOblique);
    const colorHex = matchTextSpanColor(x0, baselineY, fontH, rawStr);

    // Detect underline from horizontal lines strictly under this text baseline (e.g. "STATEMENT OF ACCOUNT")
    const isUnderlined = hLines.some((hl) => {
      const dy = hl.y - baselineY;
      if (dy < 0.3 || dy > Math.max(5, fontH * 0.45)) return false;
      const overlap = Math.min(x0 + widthPt, hl.x1) - Math.max(x0, hl.x0);
      const lineLen = hl.x1 - hl.x0;
      return overlap >= widthPt * 0.72 && lineLen <= Math.max(widthPt * 2.2, vp.width * 0.65);
    });

    const atomBg = findCellBg(fillRects, x0, y0, x0 + widthPt, y1);
    const inferredDisplayBold = !meta.hasExplicitWeight && fontH >= 22;

    texts.push({
      text: cleanedStr,
      x0,
      y0,
      x1: x0 + widthPt,
      y1,
      fontSizePt: Math.round(fontH * 10) / 10,
      fontFamily: meta.family,
      bold: meta.bold || inferredDisplayBold,
      italic: meta.italic,
      underline: isUnderlined,
      colorHex,
      bgColor: atomBg,
      corruptUnicode: isCorrupt,
    });
  }

  // Fallback to OCR + raster table/border/fill/logo extraction on scanned pages,
  // OR full print-press PUA recovery (Anu Script / Shree-Lipi / PageMaker),
  // OR surgical hybrid OCR line recovery for partial CMap corruption!
  let ocrRegionsForRaster: DetectedTextRegion[] = [];
  let precomputedRaster: ReturnType<typeof extractRasterPrimitivesFromCanvas> | null = null;
  let isFullPageGraphic = false;

  const nativeRawSample = texts.map((t) => t.text).join(' ');
  const legacyAnalysis = analyzeLegacyPrintPressText(nativeRawSample, Array.from(seenFontNames));
  const corruptAtomCount = texts.filter((t) => t.corruptUnicode).length;
  const corruptAtomRatio = texts.length > 0 ? corruptAtomCount / texts.length : 0;
  const isLegacyPrintPress =
    legacyAnalysis.isLegacyPrintPress || (texts.length >= 6 && corruptAtomRatio >= 0.25);

  if (texts.length === 0 && fallbackCanvas) {
    // Check if this is a full-bleed colorful magazine cover or graphic infographic poster
    // (0 native text + full-page raster image + artwork/colorful background).
    // Preserve covers/posters cleanly WITHOUT generating bogus wireframe table grids over art!
    if (hasFullPageRasterImage && isColorfulFullPageArtwork(fallbackCanvas)) {
      isFullPageGraphic = true;
      hLines.length = 0;
      vLines.length = 0;
      fillRects = [];
    } else {
      // Scanned text/table page: detect pixel-exact visual borders, boxes & fills first
      precomputedRaster = extractRasterPrimitivesFromCanvas(fallbackCanvas, vp.width, vp.height);

      // High-end Gemini Vision intelligence when online: cleanly separates structured tables,
      // bordered boxes, headers, AND floating overlay stamps/signatures/logos (even when stamped
      // ON TOP of tables!). Run BEFORE Google Drive OCR / Tesseract even for signed-in Google users!
      let usedGeminiSmartScan = false;
      let synthesizedStructuredGeometry = false;
      if (ocrOptions?.preferOnlineAi) {
        try {
          const scanDataUrl = fallbackCanvas.toDataURL('image/jpeg', 0.92);
          const aiRes = await analyzeScannedPageWithAi(scanDataUrl, {
            ocrLang,
            isOnline: true,
            title: ocrOptions?.title || `Page ${pageNumber}`,
          });
          const hasAiContent =
            aiRes.engine === 'gemini-vision' &&
            (aiRes.tables.length > 0 ||
              aiRes.boxes.length > 0 ||
              aiRes.textBlocks.length > 0 ||
              aiRes.imageRegions.length > 0);
          if (hasAiContent) {
            usedGeminiSmartScan = true;

            const structuredRects: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];
            const overlayGraphicRects: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];

            // 1. Record every AI-detected logo, stamp, signature, photo & diagram with overlay metadata
            for (const im of aiRes.imageRegions) {
              if (im.enabled === false) continue;
              const ix0 = (im.xPct / 100) * vp.width;
              const iy0 = (im.yPct / 100) * vp.height;
              const ix1 = ((im.xPct + im.widthPct) / 100) * vp.width;
              const iy1 = ((im.yPct + im.heightPct) / 100) * vp.height;
              if (ix1 - ix0 < 12 || iy1 - iy0 < 10) continue;
              const isOverlay =
                im.kind === 'stamp' || im.kind === 'signature' || im.kind === 'logo';
              images.push({
                x0: ix0,
                y0: iy0,
                x1: ix1,
                y1: iy1,
                kind: im.kind,
                label: im.label,
                isOverlay,
              });
              if (isOverlay) {
                overlayGraphicRects.push({ x0: ix0, y0: iy0, x1: ix1, y1: iy1 });
              }
            }

            // 2. Synthesize pixel-straight vector grid tables from Gemini Vision structured tables[]
            for (const tbl of aiRes.tables) {
              if (!tbl.rows || tbl.rows.length === 0) continue;
              const numCols = Math.max(2, tbl.colWidthPcts.length);
              const numRows = tbl.rows.length;
              const tx0 = (tbl.xPct / 100) * vp.width;
              const ty0 = (tbl.yPct / 100) * vp.height;
              const tw = Math.max(120, (tbl.widthPct / 100) * vp.width);
              const th = Math.max(28, (tbl.heightPct / 100) * vp.height);
              const tx1 = Math.min(vp.width - 4, tx0 + tw);
              const ty1 = Math.min(vp.height - 4, ty0 + th);
              structuredRects.push({ x0: tx0, y0: ty0, x1: tx1, y1: ty1 });

              const colXs: number[] = [tx0];
              let accW = 0;
              for (let c = 0; c < numCols; c++) {
                accW += tbl.colWidthPcts[c];
                colXs.push(tx0 + (accW / 100) * (tx1 - tx0));
              }
              colXs[colXs.length - 1] = tx1;

              // Compute proportional row heights based on explicit & wrapped line counts
              const rowWeights = tbl.rows.map((row) => {
                let maxLines = 1;
                for (let c = 0; c < numCols; c++) {
                  const colW = Math.max(20, colXs[c + 1] - colXs[c] - 6);
                  const raw = (row.cells[c] || '').trim();
                  if (!raw) continue;
                  const explicitLines = raw.split(/\r?\n/);
                  let lineCount = 0;
                  const avgCharPt = row.isHeader ? 4.8 : 4.4;
                  const charsPerLine = Math.max(6, Math.floor(colW / avgCharPt));
                  for (const el of explicitLines) {
                    lineCount += Math.max(1, Math.ceil(el.trim().length / charsPerLine));
                  }
                  if (lineCount > maxLines) maxLines = lineCount;
                }
                const isAllEmpty = row.cells.every((s) => !s.trim());
                if (isAllEmpty) return 1.1;
                return row.isHeader ? Math.max(1.5, maxLines * 1.15) : Math.max(1.15, maxLines);
              });
              const totalWeight = rowWeights.reduce((a, b) => a + b, 0) || 1;
              const rowYs: number[] = [ty0];
              let accH = 0;
              for (let r = 0; r < numRows; r++) {
                accH += (rowWeights[r] / totalWeight) * (ty1 - ty0);
                rowYs.push(ty0 + accH);
              }
              rowYs[rowYs.length - 1] = ty1;

              const borderCol = normHex6(tbl.borderColorHex, 'B8B8B8');
              const headerBg = normHex6(tbl.headerBgHex, 'D9D9D9');

              for (let r = 0; r <= numRows; r++) {
                hLines.push({
                  x0: colXs[0],
                  x1: colXs[numCols],
                  y: rowYs[r],
                  color: borderCol,
                  lineWidth: 0.65,
                });
              }
              for (let c = 0; c <= numCols; c++) {
                vLines.push({
                  x: colXs[c],
                  y0: rowYs[0],
                  y1: rowYs[numRows],
                  color: borderCol,
                  lineWidth: 0.65,
                });
              }

              for (let r = 0; r < numRows; r++) {
                const row = tbl.rows[r];
                const ry0 = rowYs[r];
                const ry1 = rowYs[r + 1];
                const rh = Math.max(10, ry1 - ry0);
                const rowBg = row.bgHex
                  ? normHex6(row.bgHex, '')
                  : row.isHeader
                    ? headerBg
                    : '';
                if (rowBg && !isNearWhite(rowBg)) {
                  fillRects.push({
                    x0: colXs[0],
                    y0: ry0,
                    x1: colXs[numCols],
                    y1: ry1,
                    color: rowBg,
                  });
                }

                const cellFontPt = row.isHeader ? 8.5 : 8.0;
                for (let c = 0; c < numCols; c++) {
                  const rawCell = stripCorruptPuaChars(normalizeIndicText(row.cells[c] || '')).trim();
                  if (!rawCell) continue;
                  const cx0 = colXs[c];
                  const cx1 = colXs[c + 1];
                  const cw = Math.max(14, cx1 - cx0);
                  const align = row.isHeader ? 'center' : tbl.colAligns[c] || 'left';
                  const lines = rawCell
                    .split(/\r?\n/)
                    .map((s) => s.trim())
                    .filter(Boolean);
                  const nLines = Math.max(1, lines.length);
                  const padY = Math.min(2.5, rh * 0.12);
                  const lineStep = Math.max(6, (rh - padY * 2) / nLines);

                  lines.forEach((ln, li) => {
                    const ly0 = ry0 + padY + li * lineStep;
                    const ly1 = Math.min(ry1 - 1, ly0 + Math.min(lineStep, cellFontPt * 1.15));
                    // Position horizontally inside [cx0, cx1] so assembleLinesFromAtoms preserves align!
                    const maxVisualW = cw * 0.72;
                    const estW = Math.max(4, Math.min(maxVisualW, ln.length * cellFontPt * 0.48));
                    let ax0 = cx0 + 2.5;
                    let ax1 = Math.min(cx1 - 2, ax0 + estW);
                    if (align === 'right') {
                      ax1 = cx1 - 2.5;
                      ax0 = Math.max(cx0 + 2.5, ax1 - estW);
                    } else if (align === 'center') {
                      const mid = (cx0 + cx1) / 2;
                      ax0 = Math.max(cx0 + 2, mid - estW / 2);
                      ax1 = Math.min(cx1 - 2, mid + estW / 2);
                    }
                    texts.push({
                      text: ln,
                      x0: ax0,
                      y0: ly0,
                      x1: ax1,
                      y1: ly1,
                      fontSizePt: cellFontPt,
                      fontFamily: 'Helvetica',
                      bold: Boolean(row.isHeader),
                      italic: false,
                      underline: false,
                      colorHex: '111827',
                      bgColor: rowBg && !isNearWhite(rowBg) ? rowBg : undefined,
                    });
                  });
                }
              }
              synthesizedStructuredGeometry = true;
            }

            // 3. Synthesize crisp 4-sided bordered single boxes (e.g. Account Info / Statement From boxes)
            for (const bx of aiRes.boxes) {
              if (!bx.lines || bx.lines.length === 0) continue;
              const bx0 = (bx.xPct / 100) * vp.width;
              let by0 = (bx.yPct / 100) * vp.height;
              const bw = Math.max(48, (bx.widthPct / 100) * vp.width);
              const bh = Math.max(14, (bx.heightPct / 100) * vp.height);
              const bx1 = Math.min(vp.width - 4, bx0 + bw);
              let by1 = Math.min(vp.height - 4, by0 + bh);

              // Maintain >= 6.5pt separation from any already-synthesized table/box so
              // detectVectorTablesOnPage (tol=4pt) never accidentally fuses adjacent boxes into a table!
              for (const sr of structuredRects) {
                const horizOverlap = Math.min(bx1, sr.x1) - Math.max(bx0, sr.x0) > -6;
                if (!horizOverlap) continue;
                if (by1 <= sr.y0 + 5 && sr.y0 - by1 < 6.5) {
                  by1 = Math.max(by0 + 14, sr.y0 - 6.5);
                  if (sr.y0 - by1 < 6.5) {
                    const shift = 6.5 - (sr.y0 - by1);
                    by0 = Math.max(4, by0 - shift);
                    by1 = Math.max(by0 + 14, by1 - shift);
                  }
                } else if (by0 >= sr.y1 - 5 && by0 - sr.y1 < 6.5) {
                  by0 = Math.min(by1 - 14, sr.y1 + 6.5);
                }
              }
              structuredRects.push({ x0: bx0, y0: by0, x1: bx1, y1: by1 });

              const borderCol = normHex6(bx.borderColorHex, '333333');
              hLines.push(
                { x0: bx0, x1: bx1, y: by0, color: borderCol, lineWidth: 0.85 },
                { x0: bx0, x1: bx1, y: by1, color: borderCol, lineWidth: 0.85 },
              );
              vLines.push(
                { x: bx0, y0: by0, y1: by1, color: borderCol, lineWidth: 0.85 },
                { x: bx1, y0: by0, y1: by1, color: borderCol, lineWidth: 0.85 },
              );

              const boxBg = bx.bgHex ? normHex6(bx.bgHex, '') : '';
              if (boxBg && !isNearWhite(boxBg)) {
                fillRects.push({ x0: bx0, y0: by0, x1: bx1, y1: by1, color: boxBg });
              }

              const effBh = Math.max(14, by1 - by0);
              const nLines = bx.lines.length;
              const padY = Math.min(3.5, effBh * 0.08);
              const rowH = Math.max(8, (effBh - padY * 2) / Math.max(1, nLines));
              const hasValues = bx.lines.some((l) => Boolean(l.value && l.value.trim()));
              const maxLabelLen = Math.max(...bx.lines.map((l) => l.label.trim().length), 6);
              const splitX = hasValues
                ? bx0 + Math.min((bx1 - bx0) * 0.44, Math.max(56, maxLabelLen * 5.0 + 10))
                : bx1 - 4;
              const boxFontPt = nLines >= 6 ? 8.5 : 9.0;

              bx.lines.forEach((ln, li) => {
                const ly0 = by0 + padY + li * rowH;
                const ly1 = Math.min(by1 - 1.5, ly0 + Math.min(rowH, boxFontPt * 1.18));
                const cleanLabel = stripCorruptPuaChars(normalizeIndicText(ln.label || '')).trim();
                const cleanVal = stripCorruptPuaChars(normalizeIndicText(ln.value || '')).trim();
                if (cleanLabel) {
                  const lblW = Math.min(splitX - bx0 - 8, Math.max(10, cleanLabel.length * boxFontPt * 0.5));
                  texts.push({
                    text: cleanLabel,
                    x0: bx0 + 5,
                    y0: ly0,
                    x1: bx0 + 5 + lblW,
                    y1: ly1,
                    fontSizePt: boxFontPt,
                    fontFamily: 'Helvetica',
                    bold: Boolean(ln.bold),
                    italic: false,
                    underline: false,
                    colorHex: '111827',
                    bgColor: boxBg && !isNearWhite(boxBg) ? boxBg : undefined,
                  });
                }
                if (cleanVal) {
                  const valW = Math.min(bx1 - splitX - 6, Math.max(10, cleanVal.length * boxFontPt * 0.5));
                  texts.push({
                    text: cleanVal,
                    x0: splitX,
                    y0: ly0,
                    x1: Math.min(bx1 - 4, splitX + valW),
                    y1: ly1,
                    fontSizePt: boxFontPt,
                    fontFamily: 'Helvetica',
                    bold: Boolean(ln.bold),
                    italic: false,
                    underline: false,
                    colorHex: '111827',
                    bgColor: boxBg && !isNearWhite(boxBg) ? boxBg : undefined,
                  });
                }
              });
              synthesizedStructuredGeometry = true;
            }

            // 4. Emit freeform textBlocks strictly OUTSIDE synthesized tables, boxes, logos & stamps
            for (const tb of aiRes.textBlocks) {
              const rawClean = stripCorruptPuaChars(normalizeIndicText(tb.text)).trim();
              if (!rawClean) continue;
              const bx0 = (tb.xPct / 100) * vp.width;
              const by0 = (tb.yPct / 100) * vp.height;
              const bx1 = ((tb.xPct + tb.widthPct) / 100) * vp.width;
              const by1 = ((tb.yPct + tb.heightPct) / 100) * vp.height;
              const cx = (bx0 + bx1) / 2;
              const cy = (by0 + by1) / 2;

              // Skip duplicate text already placed inside synthesized tables or bordered boxes
              const insideStructured = structuredRects.some(
                (sr) => cx >= sr.x0 - 2 && cx <= sr.x1 + 2 && cy >= sr.y0 - 2 && cy <= sr.y1 + 2,
              );
              if (insideStructured) continue;

              // Skip text sitting directly inside a logo/stamp/signature graphic (e.g. "SBI" logo wordmark)
              const insideOverlayGraphic = overlayGraphicRects.some(
                (gr) =>
                  cx >= gr.x0 - 2 &&
                  cx <= gr.x1 + 2 &&
                  cy >= gr.y0 - 2 &&
                  cy <= gr.y1 + 2 &&
                  rawClean.length <= 28,
              );
              if (insideOverlayGraphic) continue;

              const regionBg = normHex6(tb.bgColorHex, '');
              const lines = rawClean
                .split(/\r?\n/)
                .map((s) => s.trim())
                .filter(Boolean);
              const nLines = Math.max(1, lines.length);
              const totalH = Math.max(tb.fontSizePt || 9, by1 - by0);
              const stepH = totalH / nLines;

              lines.forEach((ln, li) => {
                const ly0 = by0 + li * stepH;
                const ly1 = Math.min(by1, ly0 + Math.min(stepH, (tb.fontSizePt || 10) * 1.25));
                texts.push({
                  text: ln,
                  x0: bx0,
                  y0: ly0,
                  x1: bx1,
                  y1: Math.max(ly0 + 6, ly1),
                  fontSizePt: tb.fontSizePt || 9.5,
                  fontFamily: 'Helvetica',
                  bold: Boolean(tb.bold),
                  italic: Boolean(tb.italic),
                  underline: Boolean(tb.underline),
                  colorHex: normHex6(tb.colorHex, '000000'),
                  bgColor: regionBg && !isNearWhite(regionBg) ? regionBg : undefined,
                });
              });

              ocrRegionsForRaster.push({
                id: tb.id,
                pageNumber,
                text: rawClean,
                x: tb.xPct / 100,
                y: tb.yPct / 100,
                width: tb.widthPct / 100,
                height: tb.heightPct / 100,
                baselineY: (tb.yPct + tb.heightPct) / 100,
                maxWidth: 0.96,
                fontSizePt: tb.fontSizePt || 9.5,
                colorHex: tb.colorHex || '#111827',
                bgHex: tb.bgColorHex || '#FFFFFF',
                fontFamily: 'Helvetica',
                bold: Boolean(tb.bold),
                italic: Boolean(tb.italic),
                underline: Boolean(tb.underline),
              });
            }

            // 5. Add standalone AI divider rules that don't overlap synthesized tables/boxes
            for (const rl of aiRes.rules) {
              const rx1 = (rl.x1Pct / 100) * vp.width;
              const ry1 = (rl.y1Pct / 100) * vp.height;
              const rx2 = (rl.x2Pct / 100) * vp.width;
              const ry2 = (rl.y2Pct / 100) * vp.height;
              const rmx = (rx1 + rx2) / 2;
              const rmy = (ry1 + ry2) / 2;
              const inStruct = structuredRects.some(
                (sr) => rmx >= sr.x0 - 3 && rmx <= sr.x1 + 3 && rmy >= sr.y0 - 3 && rmy <= sr.y1 + 3,
              );
              if (inStruct) continue;
              const col = normHex6(rl.colorHex, '333333');
              const lw = Math.max(0.5, rl.thicknessPt || 0.75);
              if (Math.abs(ry2 - ry1) <= 4 && Math.abs(rx2 - rx1) >= 16) {
                hLines.push({
                  x0: Math.min(rx1, rx2),
                  x1: Math.max(rx1, rx2),
                  y: (ry1 + ry2) / 2,
                  color: col,
                  lineWidth: lw,
                });
              } else if (Math.abs(rx2 - rx1) <= 4 && Math.abs(ry2 - ry1) >= 16) {
                vLines.push({
                  x: (rx1 + rx2) / 2,
                  y0: Math.min(ry1, ry2),
                  y1: Math.max(ry1, ry2),
                  color: col,
                  lineWidth: lw,
                });
              }
            }

            // If Gemini did NOT synthesize tables/boxes (e.g. a plain letter/poster), re-run raster
            // pass with text masks so any faint boxes/stamps are still picked up.
            if (!synthesizedStructuredGeometry) {
              precomputedRaster = extractRasterPrimitivesFromCanvas(
                fallbackCanvas,
                vp.width,
                vp.height,
                ocrRegionsForRaster,
              );
            } else {
              // Keep ONLY chromatic overlay stamps/signatures from precomputedRaster (discard noisy/crooked scan grid lines!)
              precomputedRaster = {
                hLines: [],
                vLines: [],
                fillRects: [],
                verticalGutterPcts: [],
                images: precomputedRaster.images.filter(
                  (im) => im.isOverlay && (im.kind === 'stamp' || im.kind === 'signature'),
                ),
              };
            }
          }
        } catch {
          usedGeminiSmartScan = false;
        }
      }

      if (!usedGeminiSmartScan) {
        if (ocrOptions?.googleAccessToken) {
          try {
            const googleRes = await detectEditableRegionsWithGoogleAccount(
              ocrOptions.googleAccessToken,
              fallbackCanvas,
              pageNumber,
              vp.height,
              ocrLang,
              ocrOptions.title || 'Document',
              precomputedRaster.verticalGutterPcts,
            );
            ocrRegionsForRaster = googleRes.regions;
          } catch {
            ocrRegionsForRaster = [];
          }
        }
        if (ocrRegionsForRaster.length === 0) {
          const ocrRes = await ocrCanvasToRegions(fallbackCanvas, pageNumber, vp.height, ocrLang, {
            preferOnlineAi: Boolean(ocrOptions?.preferOnlineAi),
            title: ocrOptions?.title,
            extraGutters: precomputedRaster.verticalGutterPcts,
          });
          ocrRegionsForRaster = ocrRes.regions;
        }
        if (ocrRegionsForRaster.length > 0) {
          for (const r of ocrRegionsForRaster) {
            const cleanText = stripCorruptPuaChars(normalizeIndicText(r.text));
            if (!cleanText) continue;
            const regionBg = normHex6(r.bgHex, '');
            texts.push({
              text: cleanText,
              x0: r.x * vp.width,
              y0: r.y * vp.height,
              x1: (r.x + r.width) * vp.width,
              y1: (r.y + r.height) * vp.height,
              fontSizePt: r.fontSizePt,
              fontFamily: r.fontFamily,
              bold: Boolean(r.bold),
              italic: Boolean(r.italic),
              underline: Boolean(r.underline),
              colorHex: normHex6(r.colorHex, '000000'),
              bgColor: regionBg && !isNearWhite(regionBg) ? regionBg : undefined,
            });
          }
          // Re-run raster pass with OCR text masks so non-text scanned logos/stamps/figures & tinted boxes are captured
          precomputedRaster = extractRasterPrimitivesFromCanvas(
            fallbackCanvas,
            vp.width,
            vp.height,
            ocrRegionsForRaster,
          );
        }
      }
    }
  } else if (isLegacyPrintPress) {
    // Full Legacy Print-Press PUA Page (e.g. Anu Script / Shree-Lipi / PageMaker WinSymbol):
    // The embedded PDF text characters are non-Unicode visual symbols (U+F020-U+F0FF),
    // so we MUST discard all corrupt PUA atoms (never emitting tofu boxes!) while preserving
    // the exact native PDF column geometry, font sizes, bold/italic, colors, and box styling!
    const nativeStyleHints = [...texts];
    const nativeGutters = detectNativeColumnGutterPcts(nativeStyleHints, vp.width);
    // Keep only non-PUA valid atoms (e.g. page numbers or English headings) if canvas is unavailable
    texts.length = 0;

    if (fallbackCanvas) {
      let recoveredRegions: DetectedTextRegion[] = [];
      if (ocrOptions?.googleAccessToken) {
        try {
          const gRes = await detectEditableRegionsWithGoogleAccount(
            ocrOptions.googleAccessToken,
            fallbackCanvas,
            pageNumber,
            vp.height,
            ocrLang,
            ocrOptions.title || 'Document',
            nativeGutters,
          );
          recoveredRegions = gRes.regions;
        } catch {
          recoveredRegions = [];
        }
      }
      if (recoveredRegions.length === 0) {
        try {
          const oRes = await ocrCanvasToRegions(fallbackCanvas, pageNumber, vp.height, ocrLang, {
            preferOnlineAi: Boolean(ocrOptions?.preferOnlineAi),
            title: ocrOptions?.title,
            extraGutters: nativeGutters,
          });
          recoveredRegions = oRes.regions;
        } catch {
          recoveredRegions = [];
        }
      }

      for (const r of recoveredRegions) {
        const cleanText = stripCorruptPuaChars(normalizeIndicText(r.text));
        if (!cleanText) continue;
        const rx0 = r.x * vp.width;
        const ry0 = r.y * vp.height;
        const rx1 = (r.x + r.width) * vp.width;
        const ry1 = (r.y + r.height) * vp.height;
        const hint = findBestNativeStyleMatch(rx0, ry0, rx1, ry1, nativeStyleHints);
        const regionBg = normHex6(r.bgHex, '');
        const verifiedBg =
          hint?.bgColor && !isNearWhite(hint.bgColor)
            ? hint.bgColor
            : regionBg && !isNearWhite(regionBg)
              ? regionBg
              : undefined;
        texts.push({
          text: cleanText,
          x0: rx0,
          y0: ry0,
          x1: rx1,
          y1: ry1,
          fontSizePt: hint ? hint.fontSizePt : r.fontSizePt,
          fontFamily: hint ? hint.fontFamily : r.fontFamily,
          bold: hint ? hint.bold : Boolean(r.bold),
          italic: hint ? hint.italic : Boolean(r.italic),
          underline: hint ? hint.underline : Boolean(r.underline),
          colorHex: hint ? hint.colorHex : normHex6(r.colorHex, '000000'),
          bgColor: verifiedBg,
          corruptUnicode: false,
        });
      }
    } else {
      // Headless/no-canvas mode: keep only clean non-PUA text (never leak raw PUA tofu boxes)
      for (const h of nativeStyleHints) {
        const clean = stripCorruptPuaChars(h.text);
        if (clean) {
          texts.push({ ...h, text: clean, corruptUnicode: false });
        }
      }
    }
  } else if (corruptAtomCount > 0 && fallbackCanvas) {
    // Partial Surgical Hybrid CMap Recovery: native PDF has mostly valid Unicode text,
    // with occasional dropped Indic/World conjuncts. Split by column gaps before matching OCR
    // so 2-column lines NEVER interleave across the center gutter!
    const pageSampleText = texts.map((t) => t.text).join(' ');
    const autoLang = resolveAutoScriptOcrLang(pageSampleText, ocrLang);
    const nativeGutters = detectNativeColumnGutterPcts(texts, vp.width);
    let recoveredRegions: DetectedTextRegion[] = [];
    if (ocrOptions?.googleAccessToken) {
      try {
        const gRes = await detectEditableRegionsWithGoogleAccount(
          ocrOptions.googleAccessToken,
          fallbackCanvas,
          pageNumber,
          vp.height,
          autoLang,
          ocrOptions.title || 'Document',
          nativeGutters,
        );
        recoveredRegions = gRes.regions;
      } catch {
        recoveredRegions = [];
      }
    }
    if (recoveredRegions.length === 0) {
      try {
        const oRes = await ocrCanvasToRegions(fallbackCanvas, pageNumber, vp.height, autoLang, {
          preferOnlineAi: Boolean(ocrOptions?.preferOnlineAi),
          title: ocrOptions?.title,
          extraGutters: nativeGutters,
        });
        recoveredRegions = oRes.regions;
      } catch {
        recoveredRegions = [];
      }
    }

    if (recoveredRegions.length > 0) {
      // Group native texts into visual lines, then split each line across large column gaps!
      const sortedNative = [...texts].sort((a, b) =>
        Math.abs(a.y0 - b.y0) <= 3.5 ? a.x0 - b.x0 : a.y0 - b.y0,
      );
      const rawNativeLines: PdfTextAtom[][] = [];
      for (const atom of sortedNative) {
        const tol = Math.max(3.5, atom.fontSizePt * 0.48);
        const hit = rawNativeLines.find((ln) => Math.abs(ln[0].y0 - atom.y0) <= tol);
        if (hit) hit.push(atom);
        else rawNativeLines.push([atom]);
      }

      const nativeLines: PdfTextAtom[][] = [];
      for (const ln of rawNativeLines) {
        ln.sort((a, b) => a.x0 - b.x0);
        let seg: PdfTextAtom[] = [ln[0]];
        for (let idx = 1; idx < ln.length; idx++) {
          const prev = seg[seg.length - 1];
          const cur = ln[idx];
          const gap = cur.x0 - prev.x1;
          const colSplitGap = Math.max(20, Math.max(prev.fontSizePt, cur.fontSizePt) * 2.2);
          const crossesGutter = nativeGutters.some((g) => {
            const gx = g * vp.width;
            return prev.x1 <= gx + 4 && cur.x0 >= gx - 4;
          });
          if (gap > colSplitGap || crossesGutter) {
            nativeLines.push(seg);
            seg = [cur];
          } else {
            seg.push(cur);
          }
        }
        nativeLines.push(seg);
      }

      const repairedAtoms: PdfTextAtom[] = [];
      for (const ln of nativeLines) {
        const hasCorrupt = ln.some((a) => a.corruptUnicode);
        if (!hasCorrupt) {
          repairedAtoms.push(...ln);
          continue;
        }
        ln.sort((a, b) => a.x0 - b.x0);
        const lnY0 = Math.min(...ln.map((a) => a.y0));
        const lnY1 = Math.max(...ln.map((a) => a.y1));
        const lnX0 = ln[0].x0;
        const lnX1 = ln[ln.length - 1].x1;
        const lnH = Math.max(8, lnY1 - lnY0);

        // Find OCR regions vertically & horizontally overlapping THIS column segment only
        const matchingOcr = recoveredRegions
          .filter((r) => {
            const ry0 = r.y * vp.height;
            const ry1 = (r.y + r.height) * vp.height;
            const rx0 = r.x * vp.width;
            const rx1 = (r.x + r.width) * vp.width;
            const overlapY = Math.min(lnY1 + 2, ry1) - Math.max(lnY0 - 2, ry0);
            const overlapX = Math.min(lnX1 + 14, rx1) - Math.max(lnX0 - 14, rx0);
            return overlapY >= Math.min(lnH, ry1 - ry0) * 0.35 && overlapX > 0;
          })
          .sort((a, b) => a.x - b.x);

        if (matchingOcr.length > 0) {
          const ocrJoined = stripCorruptPuaChars(
            normalizeIndicText(
              matchingOcr.map((r) => r.text.trim()).filter(Boolean).join(' '),
            ),
          );
          const assembled = assembleLinesFromAtoms(ln);
          const nativeNumPrefix = assembled.text.match(/^(\d{1,4}[.)]\s+)/)?.[1];
          let finalText = ocrJoined;
          if (nativeNumPrefix && !/^\d{1,4}[.)]\s+/.test(finalText)) {
            finalText = `${nativeNumPrefix}${finalText.replace(/^[^\p{L}\d]+/u, '')}`;
          }
          const nativeNonEng = detectDocumentLanguages(assembled.text).find((d) => d.code !== 'eng');
          const ocrNonEng = detectDocumentLanguages(finalText).find((d) => d.code !== 'eng');
          const scriptMatches = !nativeNonEng || !ocrNonEng || nativeNonEng.code === ocrNonEng.code;
          if (scriptMatches && finalText.length >= Math.max(2, Math.floor(assembled.text.length * 0.45))) {
            const dominantBg = ln.find((a) => a.bgColor && !isNearWhite(a.bgColor))?.bgColor;
            repairedAtoms.push({
              text: finalText,
              x0: lnX0,
              y0: lnY0,
              x1: lnX1,
              y1: lnY1,
              fontSizePt: assembled.fontSizePt,
              fontFamily: assembled.fontFamily,
              bold: assembled.bold,
              italic: assembled.italic,
              underline: assembled.underline,
              colorHex: assembled.fontColor,
              bgColor: dominantBg,
              corruptUnicode: false,
            });
            continue;
          }
        }
        // Fallback: strip any raw PUA glyphs so tofu boxes never leak
        for (const a of ln) {
          const clean = stripCorruptPuaChars(a.text);
          if (clean) repairedAtoms.push({ ...a, text: clean, corruptUnicode: false });
        }
      }
      texts.length = 0;
      texts.push(...repairedAtoms);
    }
  } else if (fallbackCanvas && hLines.length < 2 && vLines.length < 2 && !isFullPageGraphic) {
    // Hybrid scanned PDF (invisible OCR text layer over scanned image): extract visual table lines, fills & logos!
    const textMasks: DetectedTextRegion[] = texts.map((t, idx) => ({
      id: `hybrid_${idx}`,
      pageNumber,
      text: t.text,
      x: t.x0 / Math.max(1, vp.width),
      y: t.y0 / Math.max(1, vp.height),
      width: Math.max(0.005, (t.x1 - t.x0) / Math.max(1, vp.width)),
      height: Math.max(0.005, (t.y1 - t.y0) / Math.max(1, vp.height)),
      baselineY: t.y1 / Math.max(1, vp.height),
      maxWidth: 0.96,
      fontSizePt: t.fontSizePt,
      colorHex: `#${t.colorHex}`,
      bgHex: t.bgColor ? `#${t.bgColor}` : '#FFFFFF',
      fontFamily: t.fontFamily,
      bold: t.bold,
      italic: t.italic,
      underline: t.underline,
    }));
    precomputedRaster = extractRasterPrimitivesFromCanvas(
      fallbackCanvas,
      vp.width,
      vp.height,
      textMasks,
    );
  }

  if (precomputedRaster && !isFullPageGraphic) {
    if (hLines.length < 2) hLines.push(...precomputedRaster.hLines);
    if (vLines.length < 2) vLines.push(...precomputedRaster.vLines);
    if (fillRects.length === 0) fillRects.push(...precomputedRaster.fillRects);
    // Merge any non-overlapping raster-detected stamps/logos/images (e.g. Chromatic Stamp Detector)
    for (const rImg of precomputedRaster.images) {
      const rArea = Math.max(1, (rImg.x1 - rImg.x0) * (rImg.y1 - rImg.y0));
      const overlapsExisting = images.some((ex) => {
        const ox = Math.max(0, Math.min(ex.x1, rImg.x1) - Math.max(ex.x0, rImg.x0));
        const oy = Math.max(0, Math.min(ex.y1, rImg.y1) - Math.max(ex.y0, rImg.y0));
        const inter = ox * oy;
        const exArea = Math.max(1, (ex.x1 - ex.x0) * (ex.y1 - ex.y0));
        return inter / Math.min(rArea, exArea) > 0.25;
      });
      if (!overlapsExisting) {
        images.push(rImg);
      }
    }

    // Also update text underline detection against raster horizontal rules if not yet underlined
    for (const t of texts) {
      if (t.underline) continue;
      const baselineY = t.y1 - t.fontSizePt * 0.14;
      const wPt = Math.max(2, t.x1 - t.x0);
      const hit = hLines.some((hl) => {
        const dy = hl.y - baselineY;
        if (dy < 0.3 || dy > Math.max(5.5, t.fontSizePt * 0.48)) return false;
        const overlap = Math.min(t.x1, hl.x1) - Math.max(t.x0, hl.x0);
        const lineLen = hl.x1 - hl.x0;
        return overlap >= wPt * 0.7 && lineLen <= Math.max(wPt * 2.2, vp.width * 0.65);
      });
      if (hit) t.underline = true;
    }
  }

  // Detect page-level tinted background color (e.g., cream, pastel blue, dark slide)
  let pageBgHex: string | undefined;
  for (const fr of fillRects) {
    if (
      fr.x1 - fr.x0 >= vp.width * 0.85 &&
      fr.y1 - fr.y0 >= vp.height * 0.85 &&
      !isNearWhite(fr.color)
    ) {
      pageBgHex = fr.color;
    }
  }
  if (!pageBgHex && fallbackCanvas && !isFullPageGraphic) {
    const sampledPageBg = normHex6(samplePageBackgroundHex(fallbackCanvas), '');
    if (sampledPageBg && !isNearWhite(sampledPageBg)) {
      pageBgHex = sampledPageBg;
    }
  }

  return {
    pageNumber,
    widthPt: vp.width,
    heightPt: vp.height,
    pageBgHex,
    isFullPageGraphic,
    isLegacyPrintPress,
    hLines,
    vLines,
    fillRects,
    images,
    texts,
  };
}

// ============================================================================
// 3. VECTOR GRID TABLE & BORDERED BOX DETECTION
// ============================================================================

export interface DetectedGridCell {
  r0: number;
  c0: number;
  r1: number;
  c1: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  text: string;
  fontSizePt: number;
  fontFamily: 'Helvetica' | 'Times' | 'Courier';
  bold: boolean;
  italic: boolean;
  underline: boolean;
  fontColor: string;
  bgColor?: string;
  borders: ExcelCellBorders;
  hAlign: ExcelHAlign;
}

export interface DetectedVectorTable {
  pageNumber: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  colXs: number[]; // length = numCols + 1
  rowYs: number[]; // length = numRows + 1
  cells: DetectedGridCell[];
  isSingleBox: boolean;
}

function clusterValues(vals: number[], tol = 3.0): number[] {
  if (vals.length === 0) return [];
  const sorted = [...vals].sort((a, b) => a - b);
  const clusters: number[][] = [[sorted[0]]];
  for (let i = 1; i < sorted.length; i++) {
    const cur = clusters[clusters.length - 1];
    if (sorted[i] - cur[cur.length - 1] <= tol) {
      cur.push(sorted[i]);
    } else {
      clusters.push([sorted[i]]);
    }
  }
  return clusters.map((c) => c.reduce((s, v) => s + v, 0) / c.length);
}

function mergeCollinearHLines(raw: HSegment[]): HSegment[] {
  const sorted = [...raw].sort((a, b) => (Math.abs(a.y - b.y) <= 2.5 ? a.x0 - b.x0 : a.y - b.y));
  const merged: HSegment[] = [];
  for (const seg of sorted) {
    const prev = merged.find(
      (m) => Math.abs(m.y - seg.y) <= 2.5 && seg.x0 <= m.x1 + 3.5 && seg.x1 >= m.x0 - 3.5,
    );
    if (prev) {
      prev.x0 = Math.min(prev.x0, seg.x0);
      prev.x1 = Math.max(prev.x1, seg.x1);
      if (seg.lineWidth > prev.lineWidth) {
        prev.lineWidth = seg.lineWidth;
        prev.color = seg.color;
      }
    } else {
      merged.push({ ...seg });
    }
  }
  return merged;
}

function mergeCollinearVLines(raw: VSegment[]): VSegment[] {
  const sorted = [...raw].sort((a, b) => (Math.abs(a.x - b.x) <= 2.5 ? a.y0 - b.y0 : a.x - b.x));
  const merged: VSegment[] = [];
  for (const seg of sorted) {
    const prev = merged.find(
      (m) => Math.abs(m.x - seg.x) <= 2.5 && seg.y0 <= m.y1 + 3.5 && seg.y1 >= m.y0 - 3.5,
    );
    if (prev) {
      prev.y0 = Math.min(prev.y0, seg.y0);
      prev.y1 = Math.max(prev.y1, seg.y1);
      if (seg.lineWidth > prev.lineWidth) {
        prev.lineWidth = seg.lineWidth;
        prev.color = seg.color;
      }
    } else {
      merged.push({ ...seg });
    }
  }
  return merged;
}

function findEdgeH(
  hLines: HSegment[],
  x0: number,
  x1: number,
  y: number,
): ExcelBorderEdge | undefined {
  const span = Math.max(1, x1 - x0);
  let best: HSegment | null = null;
  for (const hl of hLines) {
    if (Math.abs(hl.y - y) > 3.5) continue;
    const overlap = Math.min(x1, hl.x1) - Math.max(x0, hl.x0);
    if (overlap >= span * 0.55) {
      if (!best || hl.lineWidth > best.lineWidth) best = hl;
    }
  }
  if (!best) return undefined;
  return { style: lineWeightFromPt(best.lineWidth), color: best.color };
}

function findEdgeV(
  vLines: VSegment[],
  x: number,
  y0: number,
  y1: number,
): ExcelBorderEdge | undefined {
  const span = Math.max(1, y1 - y0);
  let best: VSegment | null = null;
  for (const vl of vLines) {
    if (Math.abs(vl.x - x) > 3.5) continue;
    const overlap = Math.min(y1, vl.y1) - Math.max(y0, vl.y0);
    if (overlap >= span * 0.55) {
      if (!best || vl.lineWidth > best.lineWidth) best = vl;
    }
  }
  if (!best) return undefined;
  return { style: lineWeightFromPt(best.lineWidth), color: best.color };
}

function findCellBg(fillRects: FillRect[], x0: number, y0: number, x1: number, y1: number): string | undefined {
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  // Last painted fill covering the cell center wins (painter's algorithm!)
  let color: string | undefined;
  for (const fr of fillRects) {
    if (cx >= fr.x0 - 1 && cx <= fr.x1 + 1 && cy >= fr.y0 - 1 && cy <= fr.y1 + 1) {
      if (!isNearWhite(fr.color)) {
        color = fr.color;
      } else {
        color = undefined;
      }
    }
  }
  return color;
}

function assembleLinesFromAtoms(
  atoms: PdfTextAtom[],
  cellX0?: number,
  cellX1?: number,
): {
  text: string;
  fontSizePt: number;
  fontFamily: 'Helvetica' | 'Times' | 'Courier';
  bold: boolean;
  italic: boolean;
  underline: boolean;
  fontColor: string;
  hAlign: ExcelHAlign;
} {
  if (atoms.length === 0) {
    return {
      text: '',
      fontSizePt: 9,
      fontFamily: 'Helvetica',
      bold: false,
      italic: false,
      underline: false,
      fontColor: '000000',
      hAlign: 'left',
    };
  }

  const sorted = [...atoms].sort((a, b) => (Math.abs(a.y0 - b.y0) <= 3.5 ? a.x0 - b.x0 : a.y0 - b.y0));
  const lines: PdfTextAtom[][] = [];
  for (const atom of sorted) {
    const tol = Math.max(3.2, atom.fontSizePt * 0.48);
    const hit = lines.find((ln) => Math.abs(ln[0].y0 - atom.y0) <= tol);
    if (hit) {
      hit.push(atom);
    } else {
      lines.push([atom]);
    }
  }

  const lineTexts: string[] = [];
  let leftVotes = 0;
  let centerVotes = 0;
  let rightVotes = 0;

  for (const ln of lines) {
    ln.sort((a, b) => a.x0 - b.x0);
    let txt = ln[0].text;
    for (let i = 1; i < ln.length; i++) {
      const gap = ln[i].x0 - ln[i - 1].x1;
      const spaceThresh = Math.max(1.2, ln[i].fontSizePt * 0.16);
      txt = joinIndicFragments(txt, ln[i].text, gap > spaceThresh);
    }
    lineTexts.push(normalizeIndicText(txt).trim());

    if (cellX0 !== undefined && cellX1 !== undefined && cellX1 - cellX0 > 12) {
      const lnX0 = ln[0].x0;
      const lnX1 = ln[ln.length - 1].x1;
      const leftMargin = Math.max(0, lnX0 - cellX0);
      const rightMargin = Math.max(0, cellX1 - lnX1);
      const cellW = cellX1 - cellX0;
      const lnW = lnX1 - lnX0;
      if (lnW < cellW * 0.84) {
        if (Math.abs(leftMargin - rightMargin) <= Math.max(5, cellW * 0.12)) {
          centerVotes++;
        } else if (rightMargin < leftMargin * 0.45 && rightMargin <= 12) {
          rightVotes++;
        } else {
          leftVotes++;
        }
      } else {
        leftVotes++;
      }
    }
  }

  // Dominant styling weighted by character count
  let boldChars = 0;
  let italicChars = 0;
  let underlineChars = 0;
  let totalChars = 0;
  let weightedSize = 0;
  const colorCounts = new Map<string, number>();
  const familyCounts = new Map<'Helvetica' | 'Times' | 'Courier', number>();

  for (const a of atoms) {
    const len = Math.max(1, a.text.trim().length);
    totalChars += len;
    if (a.bold) boldChars += len;
    if (a.italic) italicChars += len;
    if (a.underline) underlineChars += len;
    weightedSize += a.fontSizePt * len;
    colorCounts.set(a.colorHex, (colorCounts.get(a.colorHex) || 0) + len);
    familyCounts.set(a.fontFamily, (familyCounts.get(a.fontFamily) || 0) + len);
  }

  let fontColor = '000000';
  let maxColorCount = -1;
  colorCounts.forEach((cnt, hex) => {
    if (cnt > maxColorCount) {
      maxColorCount = cnt;
      fontColor = hex;
    }
  });

  let fontFamily: 'Helvetica' | 'Times' | 'Courier' = 'Helvetica';
  let maxFamCount = -1;
  familyCounts.forEach((cnt, fam) => {
    if (cnt > maxFamCount) {
      maxFamCount = cnt;
      fontFamily = fam;
    }
  });

  const hAlign: ExcelHAlign =
    centerVotes > leftVotes && centerVotes >= rightVotes
      ? 'center'
      : rightVotes > leftVotes
        ? 'right'
        : 'left';

  return {
    text: lineTexts.filter((l) => l.length > 0).join('\n'),
    fontSizePt: Math.round((weightedSize / Math.max(1, totalChars)) * 2) / 2,
    fontFamily,
    bold: boldChars > totalChars * 0.55,
    italic: italicChars > totalChars * 0.55,
    underline: underlineChars > totalChars * 0.55,
    fontColor,
    hAlign,
  };
}

/**
 * Finds all vector-bordered tables AND closed bordered boxes (like SBI's Account Info box,
 * Statement From box, Details Of Other Account Holders banner, and main 7-column table).
 */
export function detectVectorTablesOnPage(prim: ExtractedPagePrimitives): {
  tables: DetectedVectorTable[];
  consumedAtomSet: Set<PdfTextAtom>;
} {
  const hLines = mergeCollinearHLines(prim.hLines);
  const vLines = mergeCollinearVLines(prim.vLines);

  // Build bipartite graph between intersecting H and V segments
  const hAdj: number[][] = hLines.map(() => []);
  const vAdj: number[][] = vLines.map(() => []);
  const tol = 4.0;

  for (let hi = 0; hi < hLines.length; hi++) {
    const h = hLines[hi];
    for (let vi = 0; vi < vLines.length; vi++) {
      const v = vLines[vi];
      if (v.x >= h.x0 - tol && v.x <= h.x1 + tol && h.y >= v.y0 - tol && h.y <= v.y1 + tol) {
        hAdj[hi].push(vi);
        vAdj[vi].push(hi);
      }
    }
  }

  const visitedH = new Uint8Array(hLines.length);
  const visitedV = new Uint8Array(vLines.length);
  const tables: DetectedVectorTable[] = [];
  const consumedAtomSet = new Set<PdfTextAtom>();

  for (let startH = 0; startH < hLines.length; startH++) {
    if (visitedH[startH] || hAdj[startH].length === 0) continue;
    const compH: HSegment[] = [];
    const compV: VSegment[] = [];
    const qH = [startH];
    visitedH[startH] = 1;

    while (qH.length > 0) {
      const hi = qH.pop()!;
      compH.push(hLines[hi]);
      for (const vi of hAdj[hi]) {
        if (!visitedV[vi]) {
          visitedV[vi] = 1;
          compV.push(vLines[vi]);
          for (const nhi of vAdj[vi]) {
            if (!visitedH[nhi]) {
              visitedH[nhi] = 1;
              qH.push(nhi);
            }
          }
        }
      }
    }

    if (compH.length < 2 || compV.length < 2) continue;

    const colXs = clusterValues(compV.map((v) => v.x), 3.5);
    const rowYs = clusterValues(compH.map((h) => h.y), 3.5);
    if (colXs.length < 2 || rowYs.length < 2) continue;

    const x0 = colXs[0];
    const x1 = colXs[colXs.length - 1];
    const y0 = rowYs[0];
    const y1 = rowYs[rowYs.length - 1];
    if (x1 - x0 < 30 || y1 - y0 < 10) continue;

    const numCols = colXs.length - 1;
    const numRows = rowYs.length - 1;
    const isSingleBox = numCols === 1 && numRows === 1;

    // Build grid cells with horizontal/vertical merge detection (when internal borders are absent)
    const visitedCell = Array.from({ length: numRows }, () => new Uint8Array(numCols));
    const cells: DetectedGridCell[] = [];

    for (let r = 0; r < numRows; r++) {
      for (let c = 0; c < numCols; c++) {
        if (visitedCell[r][c]) continue;
        let cEnd = c;
        while (
          cEnd + 1 < numCols &&
          !visitedCell[r][cEnd + 1] &&
          !findEdgeV(compV, colXs[cEnd + 1], rowYs[r], rowYs[r + 1])
        ) {
          cEnd++;
        }
        let rEnd = r;
        while (rEnd + 1 < numRows) {
          let canMergeDown = true;
          for (let cc = c; cc <= cEnd; cc++) {
            if (visitedCell[rEnd + 1][cc]) {
              canMergeDown = false;
              break;
            }
          }
          if (
            canMergeDown &&
            !findEdgeH(compH, colXs[c], colXs[cEnd + 1], rowYs[rEnd + 1])
          ) {
            rEnd++;
          } else {
            break;
          }
        }

        for (let rr = r; rr <= rEnd; rr++) {
          for (let cc = c; cc <= cEnd; cc++) {
            visitedCell[rr][cc] = 1;
          }
        }

        const cx0 = colXs[c];
        const cx1 = colXs[cEnd + 1];
        const cy0 = rowYs[r];
        const cy1 = rowYs[rEnd + 1];

        const cellAtoms = prim.texts.filter((t) => {
          if (consumedAtomSet.has(t)) return false;
          const tcx = (t.x0 + t.x1) / 2;
          const tcy = (t.y0 + t.y1) / 2;
          return tcx >= cx0 - 2.5 && tcx <= cx1 + 2.5 && tcy >= cy0 - 2.5 && tcy <= cy1 + 2.5;
        });

        // For multi-line single boxes (like SBI's CIF Account Info box with 10 stacked key-value lines),
        // don't collapse all lines into a single cell here — keep it as a special bordered box handled in layout!
        const borders: ExcelCellBorders = {
          top: findEdgeH(compH, cx0, cx1, cy0),
          bottom: findEdgeH(compH, cx0, cx1, cy1),
          left: findEdgeV(compV, cx0, cy0, cy1),
          right: findEdgeV(compV, cx1, cy0, cy1),
        };
        const atomFallbackBg = cellAtoms.find((a) => a.bgColor && !isNearWhite(a.bgColor))?.bgColor;
        const bgColor = findCellBg(prim.fillRects, cx0, cy0, cx1, cy1) || atomFallbackBg;
        const assembled = assembleLinesFromAtoms(cellAtoms, cx0, cx1);

        if (!isSingleBox) {
          cellAtoms.forEach((a) => consumedAtomSet.add(a));
        }

        cells.push({
          r0: r,
          c0: c,
          r1: rEnd,
          c1: cEnd,
          x0: cx0,
          y0: cy0,
          x1: cx1,
          y1: cy1,
          text: assembled.text,
          fontSizePt: assembled.fontSizePt,
          fontFamily: assembled.fontFamily,
          bold: assembled.bold,
          italic: assembled.italic,
          underline: assembled.underline,
          fontColor: assembled.fontColor,
          bgColor,
          borders,
          hAlign: assembled.hAlign,
        });
      }
    }

    tables.push({
      pageNumber: prim.pageNumber,
      x0,
      y0,
      x1,
      y1,
      colXs,
      rowYs,
      cells,
      isSingleBox,
    });
  }

  tables.sort((a, b) => a.y0 - b.y0);
  return { tables, consumedAtomSet };
}

/**
 * Extracts standalone horizontal divider rules (e.g., decorative single or double
 * header/footer rules, section dividers) that are NOT part of any closed table/box
 * and NOT acting as a text underline.
 */
export function extractStandaloneDividerLines(
  prim: ExtractedPagePrimitives,
  tables: DetectedVectorTable[],
): StandaloneRule[] {
  const merged = mergeCollinearHLines(prim.hLines);
  const candidates = merged.filter((hl) => {
    const len = hl.x1 - hl.x0;
    if (len < Math.max(36, prim.widthPt * 0.12)) return false;
    if (isNearWhite(hl.color)) return false;

    // Exclude lines belonging to any detected table or single box
    const inTable = tables.some(
      (t) =>
        hl.y >= t.y0 - 4 &&
        hl.y <= t.y1 + 4 &&
        hl.x0 >= t.x0 - 6 &&
        hl.x1 <= t.x1 + 6,
    );
    if (inTable) return false;

    // Exclude short lines that sit directly under a text atom as an underline
    const isTextUnderline = prim.texts.some((t) => {
      const baselineY = t.y1 - t.fontSizePt * 0.18;
      const dy = hl.y - baselineY;
      if (dy < 0.2 || dy > Math.max(5.5, t.fontSizePt * 0.48)) return false;
      const textW = Math.max(2, t.x1 - t.x0);
      const overlap = Math.min(t.x1, hl.x1) - Math.max(t.x0, hl.x0);
      return overlap >= textW * 0.7 && len <= Math.max(textW * 1.9, prim.widthPt * 0.52);
    });
    if (isTextUnderline) return false;

    return true;
  });

  if (candidates.length === 0) return [];
  candidates.sort((a, b) => a.y - b.y);

  // Cluster closely spaced parallel lines (e.g. double header/footer rules within 9pt Y)
  const rules: StandaloneRule[] = [];
  for (const seg of candidates) {
    const prev = rules[rules.length - 1];
    if (prev) {
      const dy = seg.y - prev.y1;
      const overlapX = Math.min(prev.x1, seg.x1) - Math.max(prev.x0, seg.x0);
      const maxSpan = Math.max(prev.x1 - prev.x0, seg.x1 - seg.x0, 1);
      if (dy <= 9.5 && overlapX / maxSpan >= 0.7 && prev.color === seg.color) {
        prev.x0 = Math.min(prev.x0, seg.x0);
        prev.x1 = Math.max(prev.x1, seg.x1);
        prev.y1 = Math.max(prev.y1, seg.y);
        prev.lineWidth = Math.max(prev.lineWidth, seg.lineWidth);
        prev.isDouble = true;
        prev.lines.push(seg);
        continue;
      }
    }
    rules.push({
      x0: seg.x0,
      x1: seg.x1,
      y0: seg.y,
      y1: seg.y,
      color: seg.color,
      lineWidth: seg.lineWidth,
      isDouble: false,
      lines: [seg],
    });
  }

  return rules;
}

// ============================================================================
// 4. VALUE PARSING & FORMATTING (NUMBERS VS IDS VS DATES VS TEXT)
// ============================================================================

function parseSmartExcelCell(
  rawText: string,
  isHeaderRow = false,
): { value: string | number; isNumber: boolean; numFmt?: string } {
  const trimmed = rawText.trim();
  if (!trimmed || isHeaderRow) {
    return { value: trimmed, isNumber: false };
  }

  // Keep multi-line strings as text
  if (trimmed.includes('\n')) {
    return { value: trimmed, isNumber: false };
  }

  // Never turn dates (01-09-2026), times (13:24:57), leading-zero IDs (00316345),
  // or long 8+ digit integer IDs (CIF, Account No, Phone, MICR, Cheque No) into floats
  if (
    /^0\d+$/.test(trimmed) ||
    /^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/.test(trimmed) ||
    /^\d{1,2}:\d{2}(:\d{2})?$/.test(trimmed)
  ) {
    return { value: trimmed, isNumber: false };
  }

  // Decimal number with optional Indian/Western comma grouping: e.g. 3,81,608.92 or 766.36 or -1,234.50
  if (/^-?\d{1,3}(?:,\d{2,3})*\.\d{1,4}$/.test(trimmed) || /^-?\d+\.\d{1,4}$/.test(trimmed)) {
    const num = Number(trimmed.replace(/,/g, ''));
    if (Number.isFinite(num)) {
      const hasCommas = trimmed.includes(',');
      const decPlaces = (trimmed.split('.')[1] || '').length;
      const decMask = '0'.repeat(Math.min(4, Math.max(2, decPlaces)));
      return {
        value: num,
        isNumber: true,
        numFmt: hasCommas ? `#,##0.${decMask}` : `0.${decMask}`,
      };
    }
  }

  // Short clean integer counts (1..5 digits, e.g. Dr Count = 68, Cr Count = 4)
  if (/^-?\d{1,5}$/.test(trimmed)) {
    const num = Number(trimmed);
    if (Number.isFinite(num)) {
      return { value: num, isNumber: true, numFmt: '0' };
    }
  }

  // Integer with commas (e.g. 1,25,000)
  if (/^-?\d{1,3}(?:,\d{2,3})+$/.test(trimmed)) {
    const num = Number(trimmed.replace(/,/g, ''));
    if (Number.isFinite(num) && Math.abs(num) < 1e14) {
      return { value: num, isNumber: true, numFmt: '#,##0' };
    }
  }

  return { value: trimmed, isNumber: false };
}

function isPageFooterNoise(text: string): boolean {
  const t = text.trim();
  return /^(page\s*(no\.?|number)?\s*\d+(\s*(of|\/)\s*\d+)?|\d+\s*\/\s*\d+)$/i.test(t);
}

// ============================================================================
// 5. MULTI-PAGE TABLE STITCHING + FULL DOCUMENT LAYOUT SHEET BUILDER
// ============================================================================

interface StitchedTable {
  id: number;
  startPage: number;
  colXs: number[];
  headerSig: string;
  headerRowCount: number;
  rows: Array<{
    heightPt: number;
    cells: DetectedGridCell[];
    isHeader: boolean;
    sourcePageIdx: number;
    sourceY0: number;
    sourceY1: number;
  }>;
}

function normalizeHeaderSig(cells: DetectedGridCell[]): string {
  return cells
    .map((c) => c.text.replace(/\s+/g, ' ').trim().toLowerCase())
    .join('|');
}

function areColGridsCompatible(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (Math.abs(a[i] - b[i]) > 10) return false;
  }
  return true;
}

function isEmptyRowCells(cells: DetectedGridCell[]): boolean {
  return cells.every((c) => c.text.trim().length === 0);
}

function isDecorativeFooterBar(cells: DetectedGridCell[]): boolean {
  return isEmptyRowCells(cells) && cells.some((c) => Boolean(c.bgColor));
}

function tableToRows(tbl: DetectedVectorTable): Array<{
  rIdx: number;
  heightPt: number;
  y0: number;
  y1: number;
  cells: DetectedGridCell[];
}> {
  const numRows = tbl.rowYs.length - 1;
  const out: Array<{ rIdx: number; heightPt: number; y0: number; y1: number; cells: DetectedGridCell[] }> = [];
  for (let r = 0; r < numRows; r++) {
    const rowCells = tbl.cells
      .filter((c) => c.r0 === r)
      .sort((a, b) => a.c0 - b.c0);
    out.push({
      rIdx: r,
      heightPt: Math.max(14, tbl.rowYs[r + 1] - tbl.rowYs[r]),
      y0: tbl.rowYs[r],
      y1: tbl.rowYs[r + 1],
      cells: rowCells,
    });
  }
  return out;
}

/**
 * Splits a multi-column freeform line into clean column slots based on the master X boundaries.
 */
function findColSpanForRange(
  colXs: number[],
  x0: number,
  x1: number,
): { c0: number; c1: number } {
  const numCols = colXs.length - 1;
  let c0 = 0;
  for (let c = 0; c < numCols; c++) {
    if (x0 >= colXs[c] - 6) c0 = c;
  }
  let c1 = c0;
  for (let c = c0; c < numCols; c++) {
    if (x1 > colXs[c] + 8) c1 = c;
  }
  return { c0: Math.max(0, Math.min(numCols - 1, c0)), c1: Math.max(c0, Math.min(numCols - 1, c1)) };
}

function findNearestColForX(colXs: number[], x: number): number {
  const numCols = colXs.length - 1;
  for (let c = 0; c < numCols; c++) {
    if (x >= colXs[c] - 4 && x < colXs[c + 1] - 4) return c;
  }
  if (x < colXs[0]) return 0;
  return numCols - 1;
}

/**
 * Groups freeform (non-table) text atoms on a page into horizontal visual rows,
 * splitting items that belong to separate columns (e.g. left address vs right branch info,
 * or label vs `: value`, or borderless Statement Summary columns).
 */
export interface FreeformRun {
  text: string;
  fontSizePt: number;
  fontFamily: 'Helvetica' | 'Times' | 'Courier';
  bold: boolean;
  italic: boolean;
  underline: boolean;
  fontColor: string;
  bgColor?: string;
}

export interface FreeformSegment {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  text: string;
  fontSizePt: number;
  fontFamily: 'Helvetica' | 'Times' | 'Courier';
  bold: boolean;
  italic: boolean;
  underline: boolean;
  fontColor: string;
  bgColor?: string;
  runs?: FreeformRun[];
}

function buildInlineRunsFromAtoms(grp: PdfTextAtom[]): FreeformRun[] {
  if (grp.length === 0) return [];
  const sorted = [...grp].sort((a, b) => a.x0 - b.x0);
  const runs: FreeformRun[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const cur = sorted[i];
    const prevAtom = i > 0 ? sorted[i - 1] : null;
    const gap = prevAtom ? cur.x0 - prevAtom.x1 : 0;
    const spaceThresh = Math.max(1.2, cur.fontSizePt * 0.16);
    const needsSpace = Boolean(prevAtom && gap > spaceThresh);

    const lastRun = runs[runs.length - 1];
    const sameStyle =
      lastRun &&
      lastRun.bold === cur.bold &&
      lastRun.italic === cur.italic &&
      lastRun.underline === cur.underline &&
      lastRun.fontColor === cur.colorHex &&
      lastRun.fontFamily === cur.fontFamily &&
      Math.abs(lastRun.fontSizePt - cur.fontSizePt) <= 0.6 &&
      (lastRun.bgColor || '') === (cur.bgColor || '');

    if (sameStyle && lastRun) {
      lastRun.text = joinIndicFragments(lastRun.text, cur.text, needsSpace);
    } else {
      if (needsSpace && lastRun && !/\s$/.test(lastRun.text) && !/^\s/.test(cur.text)) {
        lastRun.text += ' ';
      }
      runs.push({
        text: cur.text,
        fontSizePt: cur.fontSizePt,
        fontFamily: cur.fontFamily,
        bold: cur.bold,
        italic: cur.italic,
        underline: cur.underline,
        fontColor: cur.colorHex,
        bgColor: cur.bgColor,
      });
    }
  }

  for (const r of runs) {
    // Preserve leading/trailing single space between styled runs while normalizing Indic marks
    const leadSpace = r.text.startsWith(' ') ? ' ' : '';
    const trailSpace = r.text.endsWith(' ') ? ' ' : '';
    r.text = `${leadSpace}${normalizeIndicText(r.text).trim()}${trailSpace}`;
  }
  return runs.filter((r) => r.text.length > 0);
}

export function groupFreeformVisualRows(atoms: PdfTextAtom[]): Array<{
  y0: number;
  y1: number;
  segments: FreeformSegment[];
}> {
  if (atoms.length === 0) return [];
  const sorted = [...atoms].sort((a, b) => (Math.abs(a.y0 - b.y0) <= 3.5 ? a.x0 - b.x0 : a.y0 - b.y0));
  const rawRows: PdfTextAtom[][] = [];

  for (const atom of sorted) {
    const tol = Math.max(3.2, atom.fontSizePt * 0.45);
    const hit = rawRows.find((r) => Math.abs(r[0].y0 - atom.y0) <= tol);
    if (hit) hit.push(atom);
    else rawRows.push([atom]);
  }

  const grouped = rawRows
    .map((rowAtoms) => {
      rowAtoms.sort((a, b) => a.x0 - b.x0);
      const segs: PdfTextAtom[][] = [[rowAtoms[0]]];

      for (let i = 1; i < rowAtoms.length; i++) {
        const prev = segs[segs.length - 1];
        const prevLast = prev[prev.length - 1];
        const cur = rowAtoms[i];
        const gap = cur.x0 - prevLast.x1;
        // Split into a new horizontal segment when there is a real column gap (> ~1.8 * fontSize)
        const colGapThresh = Math.max(14, cur.fontSizePt * 1.8);
        if (gap > colGapThresh) {
          segs.push([cur]);
        } else {
          prev.push(cur);
        }
      }

      const builtSegs: FreeformSegment[] = segs.map((grp) => {
        const assembled = assembleLinesFromAtoms(grp);
        const runs = buildInlineRunsFromAtoms(grp);
        const bgCounts = new Map<string, number>();
        for (const g of grp) {
          if (g.bgColor && !isNearWhite(g.bgColor)) {
            bgCounts.set(g.bgColor, (bgCounts.get(g.bgColor) || 0) + g.text.length);
          }
        }
        let dominantBg: string | undefined;
        let maxBgWeight = 0;
        for (const [hex, weight] of bgCounts.entries()) {
          if (weight > maxBgWeight) {
            maxBgWeight = weight;
            dominantBg = hex;
          }
        }
        return {
          x0: grp[0].x0,
          x1: grp[grp.length - 1].x1,
          y0: Math.min(...grp.map((g) => g.y0)),
          y1: Math.max(...grp.map((g) => g.y1)),
          text: assembled.text,
          fontSizePt: assembled.fontSizePt,
          fontFamily: assembled.fontFamily,
          bold: assembled.bold,
          italic: assembled.italic,
          underline: assembled.underline,
          fontColor: assembled.fontColor,
          bgColor: dominantBg,
          runs: runs.length > 0 ? runs : undefined,
        };
      });

      return {
        y0: Math.min(...builtSegs.map((s) => s.y0)),
        y1: Math.max(...builtSegs.map((s) => s.y1)),
        segments: builtSegs,
      };
    })
    .sort((a, b) => a.y0 - b.y0);

  // Pair staggered two-column rows (e.g. left metadata + right bordered box offset by 4-9pt)
  // whenever their horizontal X ranges are completely disjoint with a clear gutter (>= 20pt).
  const compacted: typeof grouped = [];
  for (const row of grouped) {
    const prev = compacted[compacted.length - 1];
    if (prev && Math.abs(row.y0 - prev.y0) <= 9.5) {
      const prevMinX = Math.min(...prev.segments.map((s) => s.x0));
      const prevMaxX = Math.max(...prev.segments.map((s) => s.x1));
      const curMinX = Math.min(...row.segments.map((s) => s.x0));
      const curMaxX = Math.max(...row.segments.map((s) => s.x1));
      const disjoint = curMinX >= prevMaxX + 20 || prevMinX >= curMaxX + 20;
      if (disjoint) {
        prev.segments = [...prev.segments, ...row.segments].sort((a, b) => a.x0 - b.x0);
        prev.y1 = Math.max(prev.y1, row.y1);
        continue;
      }
    }
    compacted.push(row);
  }

  return compacted;
}

/**
 * Crops an image box from a rendered page canvas as PNG bytes for Word, Excel & PowerPoint embedding.
 * When `transparentOverlay` is enabled (automatic for stamps, signatures & logos), removes neutral
 * paper & table-grid background pixels with smooth anti-aliased alpha so stamps & signatures float
 * transparently right on top of tables without blocking underlying gridlines or text!
 */
export function cropCanvasBoxToPngBytes(
  canvas: HTMLCanvasElement,
  pageWidthPt: number,
  pageHeightPt: number,
  box: VectorImageRect,
  options?: { transparentOverlay?: boolean },
): Uint8Array | null {
  try {
    const scaleX = canvas.width / Math.max(1, pageWidthPt);
    const scaleY = canvas.height / Math.max(1, pageHeightPt);
    const sx = Math.max(0, Math.floor(box.x0 * scaleX));
    const sy = Math.max(0, Math.floor(box.y0 * scaleY));
    const sw = Math.max(8, Math.min(canvas.width - sx, Math.ceil((box.x1 - box.x0) * scaleX)));
    const sh = Math.max(8, Math.min(canvas.height - sy, Math.ceil((box.y1 - box.y0) * scaleY)));
    const out = document.createElement('canvas');
    out.width = sw;
    out.height = sh;
    const ctx = out.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);

    const shouldKnockOutPaper =
      options?.transparentOverlay ??
      (box.kind === 'stamp' || box.kind === 'signature' || box.kind === 'logo');

    if (shouldKnockOutPaper && sw >= 8 && sh >= 8) {
      const imgData = ctx.getImageData(0, 0, sw, sh);
      const px = imgData.data;
      const totalPx = sw * sh;
      const isStampOrSig = box.kind === 'stamp' || box.kind === 'signature';

      // Check whether this stamp/signature uses colored ink (purple/blue/red/green) vs pure black ink
      let chromaticCount = 0;
      for (let i = 0; i < px.length; i += 16) {
        const r = px[i];
        const g = px[i + 1];
        const b = px[i + 2];
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (sat >= 26 && lum < 215) chromaticCount++;
      }
      const hasChromaticInk = chromaticCount / Math.max(1, totalPx / 4) >= 0.015;

      for (let i = 0; i < px.length; i += 4) {
        const r = px[i];
        const g = px[i + 1];
        const b = px[i + 2];
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = maxC - minC;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;

        if (isStampOrSig && hasChromaticInk) {
          // Chromatic rubber stamp / blue pen signature over gray/white table:
          // Knock out neutral gray/white paper AND gray table border lines cleanly, keeping all purple/blue/red ink crisp!
          if (sat < 14 && lum > 118) {
            px[i + 3] = 0;
          } else if (sat < 22 && lum > 175) {
            px[i + 3] = 0;
          } else if (sat < 26 && lum > 130) {
            // Soft anti-aliased edge feathering along stamp strokes
            const satFactor = Math.max(0, Math.min(1, (sat - 12) / 14));
            const darkFactor = Math.max(0, Math.min(1, (205 - lum) / 75));
            px[i + 3] = Math.round(255 * Math.max(satFactor, darkFactor * 0.7));
          }
        } else if (isStampOrSig) {
          // Monochrome black stamp / black ink signature
          if (lum >= 202) {
            px[i + 3] = 0;
          } else if (lum > 148) {
            px[i + 3] = Math.round(255 * ((202 - lum) / 54));
          }
        } else {
          // Logo on white/off-white paper: knock out bright neutral paper surround cleanly
          if (lum >= 232 && sat < 18) {
            px[i + 3] = 0;
          } else if (lum > 214 && sat < 18) {
            px[i + 3] = Math.round(255 * ((232 - lum) / 18));
          }
        }
      }
      ctx.putImageData(imgData, 0, 0);
    }

    const dataUrl = out.toDataURL('image/png');
    const b64 = dataUrl.split(',')[1] || '';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

function buildMasterColumnGrid(
  primaryTableColXs: number[] | null,
  allPages: ExtractedPagePrimitives[],
): number[] {
  const pageW = allPages[0]?.widthPt || 595;
  if (primaryTableColXs && primaryTableColXs.length >= 3) {
    return primaryTableColXs;
  }
  // No vector multi-column table found: infer column boundaries from text X positions across pages
  const xs: number[] = [];
  for (const p of allPages) {
    for (const t of p.texts) {
      if (!isPageFooterNoise(t.text)) xs.push(t.x0);
    }
  }
  const clustered = clusterValues(xs, 18);
  const leftMargin = clustered.length > 0 ? Math.max(10, clustered[0] - 4) : 20;
  const rightMargin = pageW - 20;
  if (clustered.length >= 2 && clustered.length <= 10) {
    const cols = [...clustered];
    if (cols[cols.length - 1] < rightMargin - 30) cols.push(rightMargin);
    else cols[cols.length - 1] = Math.max(cols[cols.length - 1] + 40, rightMargin);
    return cols;
  }
  // Clean 6-column balanced fallback grid
  const step = (rightMargin - leftMargin) / 6;
  return Array.from({ length: 7 }, (_, i) => leftMargin + i * step);
}

function computeExcelColWidthsFromPt(colXs: number[], rows: ExcelSheetModel['rows']): number[] {
  const numCols = Math.max(1, colXs.length - 1);
  const totalPt = Math.max(100, colXs[colXs.length - 1] - colXs[0]);
  // Target total width ~ 115-135 Excel char units so it fits comfortably on 1 landscape/portrait page
  const targetTotalChars = numCols >= 6 ? 124 : 105;

  return Array.from({ length: numCols }, (_, c) => {
    const ptW = Math.max(25, colXs[c + 1] - colXs[c]);
    let w = (ptW / totalPt) * targetTotalChars;

    // Also ensure short single-line cells (dates, numbers) never show ### in Excel
    let maxUnwrappedLine = 0;
    for (const row of rows) {
      const cell = row.cells.get(c);
      if (!cell) continue;
      const str = String(cell.value ?? '');
      if (cell.isNumber) {
        maxUnwrappedLine = Math.max(maxUnwrappedLine, str.length + 5);
      } else if (str.length <= 24 && !str.includes('\n')) {
        maxUnwrappedLine = Math.max(maxUnwrappedLine, str.length + 2);
      }
    }

    if (maxUnwrappedLine > w && maxUnwrappedLine <= 26) {
      w = Math.max(w, maxUnwrappedLine);
    }
    return Math.max(9, Math.min(46, Math.round(w * 10) / 10));
  });
}

/**
 * Full high-fidelity PDF -> Excel (.xlsx) conversion engine.
 * Preserves tables, borders, fill colors, fonts, font sizes, bold/italic/underline,
 * text colors, multi-line wrapped cells, merged boxes, embedded logos, number formats,
 * multi-page table stitching, and fit-to-page print layout.
 */
export async function convertPdfBytesToStyledXlsx(
  pdfBytes: Uint8Array,
  options?: {
    maxPages?: number;
    ocrLang?: OcrLanguageId;
    preferOnlineAi?: boolean;
    googleAccessToken?: string;
    title?: string;
    onProgress?: (msg: string) => void;
    /** Skip HTML canvas rendering (useful in headless Node verification tests) */
    skipCanvas?: boolean;
  },
): Promise<{
  xlsxBytes: Uint8Array;
  pageCount: number;
  tableCount: number;
  sheetNames: string[];
}> {
  const maxPages = options?.maxPages ?? 100;
  const ocrLang = options?.ocrLang ?? getSelectedOcrLang();
  const onProgress = options?.onProgress;

  const pdfDoc = await loadPdfJsDocument(pdfBytes);
  const count = Math.min(pdfDoc.numPages, maxPages);

  const pagePrimitives: ExtractedPagePrimitives[] = [];
  const pageCanvases: Array<HTMLCanvasElement | undefined> = [];

  try {
    for (let p = 1; p <= count; p++) {
      onProgress?.(`Analyzing page ${p} of ${count} (tables, borders, fills & formatting)...`);
      const page = await pdfDoc.getPage(p);
      let canvas: HTMLCanvasElement | undefined;

      if (!options?.skipCanvas && typeof document !== 'undefined') {
        const vp = page.getViewport({ scale: 1.5 });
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
      pagePrimitives.push(prim);
      pageCanvases.push(canvas);
    }
  } finally {
    await destroyPdfProxy(pdfDoc);
  }

  onProgress?.('Reconstructing tables, borders, colors, and Excel layout...');

  // Detect vector tables & bordered boxes on every page
  const pageDetections = pagePrimitives.map((prim) => detectVectorTablesOnPage(prim));

  // Stitch multi-page tables that share identical column geometry & repeated header row
  const stitchedTables: StitchedTable[] = [];
  const tableToStitchedId = new Map<DetectedVectorTable, { stitchedId: number; isContinuation: boolean }>();

  for (let pIdx = 0; pIdx < pageDetections.length; pIdx++) {
    const { tables } = pageDetections[pIdx];
    for (const tbl of tables) {
      if (tbl.isSingleBox) continue;
      const rawRows = tableToRows(tbl);
      if (rawRows.length === 0) continue;

      const firstSig = normalizeHeaderSig(rawRows[0].cells);
      const prevStitched = stitchedTables[stitchedTables.length - 1];

      const isContinuation =
        Boolean(prevStitched) &&
        areColGridsCompatible(prevStitched.colXs, tbl.colXs) &&
        (prevStitched.headerSig === firstSig || firstSig.length > 0 && prevStitched.headerSig.includes(firstSig.slice(0, 18)));

      if (isContinuation && prevStitched) {
        // Remove trailing decorative empty blue footer bar from previous page before appending continuation rows
        while (
          prevStitched.rows.length > 1 &&
          isDecorativeFooterBar(prevStitched.rows[prevStitched.rows.length - 1].cells)
        ) {
          prevStitched.rows.pop();
        }
        // Skip repeated header row on continuation pages
        const startIdx = prevStitched.headerSig === firstSig ? 1 : 0;
        for (let r = startIdx; r < rawRows.length; r++) {
          prevStitched.rows.push({
            heightPt: rawRows[r].heightPt,
            cells: rawRows[r].cells,
            isHeader: false,
            sourcePageIdx: pIdx,
            sourceY0: rawRows[r].y0,
            sourceY1: rawRows[r].y1,
          });
        }
        tableToStitchedId.set(tbl, { stitchedId: prevStitched.id, isContinuation: true });
      } else {
        const id = stitchedTables.length + 1;
        const firstRowHasBg = rawRows[0].cells.some((c) => Boolean(c.bgColor));
        stitchedTables.push({
          id,
          startPage: tbl.pageNumber,
          colXs: tbl.colXs,
          headerSig: firstSig,
          headerRowCount: firstRowHasBg || rawRows.length >= 2 ? 1 : 0,
          rows: rawRows.map((rr, idx) => ({
            heightPt: rr.heightPt,
            cells: rr.cells,
            isHeader: idx === 0 && (firstRowHasBg || rawRows.length >= 2),
            sourcePageIdx: pIdx,
            sourceY0: rr.y0,
            sourceY1: rr.y1,
          })),
        });
        tableToStitchedId.set(tbl, { stitchedId: id, isContinuation: false });
      }
    }
  }

  // Pick master column grid from the widest multi-column table (e.g. SBI's 7-column transaction grid)
  let primaryTable: StitchedTable | null = null;
  for (const st of stitchedTables) {
    if (!primaryTable || st.colXs.length > primaryTable.colXs.length || st.rows.length > primaryTable.rows.length) {
      primaryTable = st;
    }
  }
  const masterColXs = buildMasterColumnGrid(primaryTable?.colXs || null, pagePrimitives);
  const numMasterCols = masterColXs.length - 1;

  // ============================================================================
  // BUILD SHEET 1: "Formatted Document" (Exact Visual Replica + Stitched Tables)
  // ============================================================================
  const docRows: ExcelSheetModel['rows'] = [];
  const docMerges: ExcelMergeRange[] = [];
  const docImages: ExcelEmbeddedImage[] = [];
  const emittedStitchedIds = new Set<number>();
  // Maps each emitted Excel row back to its exact PDF (pageIdx, y0, y1) so floating logos,
  // stamps & signatures from EVERY page anchor precisely ON TOP OF the right table rows!
  const pageRowAnchors: Array<{ pageIdx: number; pdfY0: number; pdfY1: number; excelRow: number }> = [];

  // Helper to apply a single-box container border around a range of already-appended rows
  const applyBoxBorderToRows = (
    rStart: number,
    rEnd: number,
    cStart: number,
    cEnd: number,
    borders: ExcelCellBorders,
    bgColor?: string,
  ) => {
    for (let r = rStart; r <= rEnd; r++) {
      while (docRows.length <= r) docRows.push({ cells: new Map() });
      for (let c = cStart; c <= cEnd; c++) {
        const existing = docRows[r].cells.get(c);
        const mergedBorders: ExcelCellBorders = { ...(existing?.style?.borders || {}) };
        if (r === rStart && borders.top) mergedBorders.top = borders.top;
        if (r === rEnd && borders.bottom) mergedBorders.bottom = borders.bottom;
        if (c === cStart && borders.left) mergedBorders.left = borders.left;
        if (c === cEnd && borders.right) mergedBorders.right = borders.right;
        docRows[r].cells.set(c, {
          value: existing?.value ?? '',
          isNumber: existing?.isNumber,
          style: {
            ...(existing?.style || { fontName: 'Arial', fontSize: 9.5 }),
            bgColor: existing?.style?.bgColor || bgColor,
            borders: mergedBorders,
          },
        });
      }
    }
  };

  for (let pIdx = 0; pIdx < pagePrimitives.length; pIdx++) {
    const prim = pagePrimitives[pIdx];
    const { tables, consumedAtomSet } = pageDetections[pIdx];

    const multiColTables = tables.filter((t) => !t.isSingleBox);
    const singleBoxes = tables.filter((t) => t.isSingleBox);
    const standaloneRules = extractStandaloneDividerLines(prim, tables);

    // Collect non-table freeform text atoms (excluding page number footers)
    const freeAtoms = prim.texts.filter(
      (t) => !consumedAtomSet.has(t) && !isPageFooterNoise(t.text),
    );
    const freeRows = groupFreeformVisualRows(freeAtoms);

    // Build ordered vertical flow items on this page: freeform rows + multi-column tables + standalone rules
    type FlowItem =
      | { kind: 'freeRow'; y0: number; y1: number; segments: FreeformSegment[] }
      | { kind: 'table'; y0: number; y1: number; table: DetectedVectorTable }
      | { kind: 'rule'; y0: number; y1: number; rule: StandaloneRule };

    const flow: FlowItem[] = [
      ...freeRows.map((fr) => ({ kind: 'freeRow' as const, y0: fr.y0, y1: fr.y1, segments: fr.segments })),
      ...multiColTables.map((t) => ({ kind: 'table' as const, y0: t.y0, y1: t.y1, table: t })),
      ...standaloneRules.map((r) => ({ kind: 'rule' as const, y0: r.y0, y1: r.y1, rule: r })),
    ].sort((a, b) => a.y0 - b.y0);

    // Track row index range for each singleBox on this page so we can paint its exact colored border!
    const boxRowTracker = singleBoxes.map((box) => ({
      box,
      minR: Infinity,
      maxR: -1,
      cSpan: findColSpanForRange(masterColXs, box.x0, box.x1),
    }));

    for (let fIdx = 0; fIdx < flow.length; fIdx++) {
      const item = flow[fIdx];

      if (item.kind === 'rule') {
        const span = findColSpanForRange(masterColXs, item.rule.x0, item.rule.x1);
        const edge: ExcelBorderEdge = {
          style: item.rule.isDouble ? 'medium' : lineWeightFromPt(item.rule.lineWidth),
          color: item.rule.color,
        };
        const ruleCells = new Map<number, ExcelCellData>();
        for (let c = span.c0; c <= span.c1; c++) {
          ruleCells.set(c, {
            value: '',
            style: { borders: { bottom: edge } },
          });
        }
        docRows.push({ heightPt: item.rule.isDouble ? 8 : 6, cells: ruleCells });
        continue;
      }

      if (item.kind === 'table') {
        const meta = tableToStitchedId.get(item.table);
        if (!meta) continue;
        // Skip continuation tables here because their rows were already stitched into the first occurrence!
        if (meta.isContinuation || emittedStitchedIds.has(meta.stitchedId)) {
          continue;
        }
        emittedStitchedIds.add(meta.stitchedId);
        const st = stitchedTables.find((s) => s.id === meta.stitchedId);
        if (!st) continue;

        // Add subtle blank spacer row before table if preceded by non-table content
        if (docRows.length > 0 && docRows[docRows.length - 1].cells.size > 0) {
          docRows.push({ heightPt: 8, cells: new Map() });
        }

        const sameGridAsMaster = areColGridsCompatible(st.colXs, masterColXs);
        const tableStartRow = docRows.length;

        for (let rIdx = 0; rIdx < st.rows.length; rIdx++) {
          const tRow = st.rows[rIdx];
          const excelRowIdx = docRows.length;
          const cellMap = new Map<number, ExcelCellData>();

          for (const gc of tRow.cells) {
            const c0 = sameGridAsMaster
              ? gc.c0
              : findColSpanForRange(masterColXs, gc.x0, gc.x1).c0;
            const c1 = sameGridAsMaster
              ? gc.c1
              : findColSpanForRange(masterColXs, gc.x0, gc.x1).c1;

            const parsed = parseSmartExcelCell(gc.text, tRow.isHeader);
            const isRtl = isRtlScriptText(gc.text);
            const fontName = getWorldOfficeFontName(gc.text, gc.fontFamily);

            cellMap.set(c0, {
              value: parsed.value,
              isNumber: parsed.isNumber,
              style: {
                fontName,
                fontSize: Math.max(8, Math.min(18, gc.fontSizePt || 9)),
                bold: gc.bold || tRow.isHeader,
                italic: gc.italic,
                underline: gc.underline,
                fontColor: gc.fontColor,
                bgColor: gc.bgColor || prim.pageBgHex,
                borders: gc.borders,
                hAlign: parsed.isNumber
                  ? 'right'
                  : isRtl && gc.hAlign === 'left'
                    ? 'right'
                    : gc.hAlign,
                vAlign: 'center',
                wrapText: true,
                numFmt: parsed.numFmt,
                rtl: isRtl,
              },
            });

            if (c1 > c0 || gc.r1 > gc.r0) {
              const rSpan = Math.max(0, gc.r1 - gc.r0);
              docMerges.push({
                r0: excelRowIdx,
                c0,
                r1: excelRowIdx + rSpan,
                c1,
              });
            }
          }

          docRows.push({
            heightPt: isEmptyRowCells(tRow.cells) ? Math.max(18, tRow.heightPt * 0.85) : undefined,
            cells: cellMap,
          });
          pageRowAnchors.push({
            pageIdx: tRow.sourcePageIdx,
            pdfY0: tRow.sourceY0,
            pdfY1: tRow.sourceY1,
            excelRow: excelRowIdx,
          });
        }

        // Add subtle spacer row after table
        if (docRows.length > tableStartRow) {
          docRows.push({ heightPt: 8, cells: new Map() });
        }
      } else {
        // Freeform row (header, address, key-value pairs, cyan CIF box lines, Statement Summary, notes)
        const excelRowIdx = docRows.length;
        const cellMap = new Map<number, ExcelCellData>();
        const usedCols = new Set<number>();

        // Sort segments left-to-right and place into master columns without overwriting
        const segs = [...item.segments].sort((a, b) => a.x0 - b.x0);
        for (let sIdx = 0; sIdx < segs.length; sIdx++) {
          const seg = segs[sIdx];
          const nextSeg = segs[sIdx + 1];

          // Check if this segment sits inside any singleBox
          const enclosingBoxEntry = boxRowTracker.find(
            (bt) =>
              (seg.x0 + seg.x1) / 2 >= bt.box.x0 - 3 &&
              (seg.x0 + seg.x1) / 2 <= bt.box.x1 + 3 &&
              (seg.y0 + seg.y1) / 2 >= bt.box.y0 - 3 &&
              (seg.y0 + seg.y1) / 2 <= bt.box.y1 + 3,
          );

          let c0 = findNearestColForX(masterColXs, seg.x0);
          while (usedCols.has(c0) && c0 < numMasterCols - 1) c0++;

          // Calculate how far right this segment can merge without colliding with the next segment or box edge
          let c1 = findColSpanForRange(masterColXs, seg.x0, seg.x1).c1;
          if (enclosingBoxEntry) {
            c0 = Math.max(c0, enclosingBoxEntry.cSpan.c0);
            c1 = Math.min(enclosingBoxEntry.cSpan.c1, Math.max(c0, c1));
            // If this is the ONLY segment inside a full-width shaded banner (like "Details Of Other Account Holders"),
            // span the entire box width!
            if (segs.length === 1) {
              c0 = enclosingBoxEntry.cSpan.c0;
              c1 = enclosingBoxEntry.cSpan.c1;
            }
          }
          if (nextSeg) {
            const nextC0 = findNearestColForX(masterColXs, nextSeg.x0);
            if (nextC0 > c0) {
              c1 = Math.min(c1, nextC0 - 1);
            } else {
              c1 = c0;
            }
          }
          // If it's a centered single-line footer/title spanning wide, merge across the page cleanly
          const segCenter = (seg.x0 + seg.x1) / 2;
          const isCenteredOnPage =
            segs.length === 1 &&
            !enclosingBoxEntry &&
            Math.abs(segCenter - prim.widthPt / 2) < prim.widthPt * 0.08;
          if (isCenteredOnPage) {
            c0 = 0;
            c1 = numMasterCols - 1;
          }

          // Clamp c1 so it doesn't collide with already used columns
          for (let c = c0; c <= c1; c++) {
            if (usedCols.has(c)) {
              c1 = c - 1;
              break;
            }
          }
          if (c1 < c0) continue;
          for (let c = c0; c <= c1; c++) usedCols.add(c);

          const parsed = parseSmartExcelCell(seg.text, false);
          const isRtl = isRtlScriptText(seg.text);
          const fontName = getWorldOfficeFontName(seg.text, seg.fontFamily);

          const boxBg = enclosingBoxEntry?.box.cells[0]?.bgColor;
          const bgColor =
            boxBg ||
            seg.bgColor ||
            findCellBg(prim.fillRects, seg.x0, seg.y0, seg.x1, seg.y1) ||
            prim.pageBgHex;

          cellMap.set(c0, {
            value: parsed.value,
            isNumber: parsed.isNumber,
            style: {
              fontName,
              fontSize: Math.max(8, Math.min(22, seg.fontSizePt || 10)),
              bold: seg.bold || seg.fontSizePt >= 13.5,
              italic: seg.italic,
              underline: seg.underline,
              fontColor: seg.fontColor,
              bgColor,
              hAlign: isCenteredOnPage
                ? 'center'
                : parsed.isNumber || isRtl
                  ? 'right'
                  : 'left',
              vAlign: 'center',
              wrapText: true,
              numFmt: parsed.numFmt,
              rtl: isRtl,
            },
          });

          if (c1 > c0) {
            docMerges.push({ r0: excelRowIdx, c0, r1: excelRowIdx, c1 });
          }

          if (enclosingBoxEntry) {
            enclosingBoxEntry.minR = Math.min(enclosingBoxEntry.minR, excelRowIdx);
            enclosingBoxEntry.maxR = Math.max(enclosingBoxEntry.maxR, excelRowIdx);
          }
        }

        if (cellMap.size > 0) {
          docRows.push({ cells: cellMap });
          pageRowAnchors.push({
            pageIdx: pIdx,
            pdfY0: item.y0,
            pdfY1: item.y1,
            excelRow: excelRowIdx,
          });
        }
      }
    }

    // Paint single-box container borders (e.g. cyan #05A8FF CIF Account Info box, black Statement From box, shaded banner)
    for (const bt of boxRowTracker) {
      if (bt.minR <= bt.maxR && bt.minR < Infinity) {
        const boxCell = bt.box.cells[0];
        if (boxCell) {
          applyBoxBorderToRows(
            bt.minR,
            bt.maxR,
            bt.cSpan.c0,
            bt.cSpan.c1,
            boxCell.borders,
            boxCell.bgColor,
          );
        }
      }
    }
  }

  // Float EVERY page's logos, rubber stamps, signatures, and embedded images ON TOP OF the exact
  // Excel table rows/columns where they belong using <xdr:oneCellAnchor> — NEVER inserting blank cells
  // or distorting aspect ratios — so users can click to move, resize, or delete them freely!
  const computedColWidths = computeExcelColWidthsFromPt(masterColXs, docRows);
  for (let pIdx = 0; pIdx < pagePrimitives.length; pIdx++) {
    const prim = pagePrimitives[pIdx];
    const canvas = pageCanvases[pIdx];
    if (!canvas || prim.images.length === 0) continue;

    const anchorsForPage = pageRowAnchors
      .filter((a) => a.pageIdx === pIdx)
      .sort((a, b) => a.pdfY0 - b.pdfY0);

    for (let iIdx = 0; iIdx < prim.images.length; iIdx++) {
      const imgBox = prim.images[iIdx];
      const imgW = imgBox.x1 - imgBox.x0;
      const imgH = imgBox.y1 - imgBox.y0;
      if (imgW < 12 || imgH < 10) continue;
      if (imgW >= prim.widthPt * 0.92 && imgH >= prim.heightPt * 0.92) continue;

      const isOverlayVisual =
        imgBox.isOverlay ||
        imgBox.kind === 'stamp' ||
        imgBox.kind === 'signature' ||
        imgBox.kind === 'logo';
      const pngBytes = cropCanvasBoxToPngBytes(canvas, prim.widthPt, prim.heightPt, imgBox, {
        transparentOverlay: isOverlayVisual,
      });
      if (!pngBytes) continue;

      // Map X position cleanly into (fromCol, colOffEmu)
      const span = findColSpanForRange(masterColXs, imgBox.x0, imgBox.x1);
      const colStartPt = masterColXs[span.c0] ?? 0;
      const colEndPt = masterColXs[span.c0 + 1] ?? prim.widthPt;
      const colFrac = Math.max(0, Math.min(0.92, (imgBox.x0 - colStartPt) / Math.max(12, colEndPt - colStartPt)));
      const colPxApprox = (computedColWidths[span.c0] || 14) * 7.2;
      const colOffEmu = Math.round(colFrac * colPxApprox * 9525);

      // Map Y position cleanly onto the EXACT Excel row on this page!
      let fromRow = 0;
      let rowOffEmu = 0;
      if (anchorsForPage.length > 0) {
        const directHit = anchorsForPage.find(
          (a) => imgBox.y0 >= a.pdfY0 - 6 && imgBox.y0 <= a.pdfY1 + 6,
        );
        if (directHit) {
          fromRow = directHit.excelRow;
          const rowFrac = Math.max(
            0,
            Math.min(0.85, (imgBox.y0 - directHit.pdfY0) / Math.max(10, directHit.pdfY1 - directHit.pdfY0)),
          );
          const rowPt = docRows[fromRow]?.heightPt || 20;
          rowOffEmu = Math.round(rowFrac * rowPt * 12700);
        } else {
          // Find nearest preceding anchor on this page
          let beforeAnchor: (typeof anchorsForPage)[number] | null = null;
          for (const a of anchorsForPage) {
            if (a.pdfY0 <= imgBox.y0) beforeAnchor = a;
            else break;
          }
          if (beforeAnchor) {
            fromRow = beforeAnchor.excelRow;
            const deltaPt = Math.max(0, Math.min(48, imgBox.y0 - beforeAnchor.pdfY0));
            rowOffEmu = Math.round(deltaPt * 12700 * 0.65);
          } else {
            // Image sits above the first text row on this page (e.g. Page 1 SBI Logo)
            fromRow = Math.max(0, anchorsForPage[0].excelRow);
            rowOffEmu = 19050;
          }
        }
      }

      const widthEmu = Math.round(Math.max(18, imgW) * 12700);
      const heightEmu = Math.round(Math.max(14, imgH) * 12700);
      const overlayName =
        imgBox.label ||
        (imgBox.kind === 'stamp'
          ? `Bank Stamp (Page ${pIdx + 1})`
          : imgBox.kind === 'signature'
            ? `Signature (Page ${pIdx + 1})`
            : imgBox.kind === 'logo'
              ? `Logo (Page ${pIdx + 1})`
              : `Image ${iIdx + 1} (Page ${pIdx + 1})`);

      docImages.push({
        bytes: pngBytes,
        ext: 'png',
        fromCol: span.c0,
        fromRow,
        toCol: Math.max(span.c0 + 1, span.c1 + 1),
        toRow: fromRow + Math.max(1, Math.round(imgH / 18)),
        anchorMode: 'oneCell',
        colOffEmu,
        rowOffEmu,
        widthEmu,
        heightEmu,
        name: overlayName,
      });
    }
  }

  // Fallback if document had literally zero extracted rows
  if (docRows.length === 0) {
    docRows.push({
      cells: new Map([[0, { value: 'No extractable text or tables found in PDF.' }]]),
    });
  }

  const sheets: ExcelSheetModel[] = [
    {
      name: 'Formatted Document',
      colWidths: computedColWidths,
      rows: docRows,
      merges: docMerges,
      showGridLines: true,
      landscape: numMasterCols >= 8,
      images: docImages.length > 0 ? docImages : undefined,
    },
  ];

  // ============================================================================
  // BUILD CLEAN DATA SHEETS (Sheet 2+): Stitched Filter-Ready Tables
  // ============================================================================
  for (const st of stitchedTables) {
    const numCols = Math.max(1, st.colXs.length - 1);
    const tRows: ExcelSheetModel['rows'] = [];
    const tMerges: ExcelMergeRange[] = [];

    // Trim trailing decorative blank footer bars on clean data sheets
    const cleanRows = [...st.rows];
    while (cleanRows.length > 1 && isDecorativeFooterBar(cleanRows[cleanRows.length - 1].cells)) {
      cleanRows.pop();
    }

    for (let rIdx = 0; rIdx < cleanRows.length; rIdx++) {
      const tr = cleanRows[rIdx];
      const cellMap = new Map<number, ExcelCellData>();

      for (const gc of tr.cells) {
        const parsed = parseSmartExcelCell(gc.text, tr.isHeader);
        const isRtl = isRtlScriptText(gc.text);
        const fontName = getWorldOfficeFontName(gc.text, gc.fontFamily);
        cellMap.set(gc.c0, {
          value: parsed.value,
          isNumber: parsed.isNumber,
          style: {
            fontName,
            fontSize: Math.max(8.5, Math.min(16, gc.fontSizePt || 9.5)),
            bold: gc.bold || tr.isHeader,
            italic: gc.italic,
            underline: gc.underline,
            fontColor: gc.fontColor,
            bgColor: gc.bgColor,
            borders: {
              top: gc.borders.top || { style: 'thin', color: 'B8B8B8' },
              bottom: gc.borders.bottom || { style: 'thin', color: 'B8B8B8' },
              left: gc.borders.left || { style: 'thin', color: 'B8B8B8' },
              right: gc.borders.right || { style: 'thin', color: 'B8B8B8' },
            },
            hAlign: parsed.isNumber
              ? 'right'
              : isRtl && gc.hAlign === 'left'
                ? 'right'
                : gc.hAlign,
            vAlign: 'center',
            wrapText: true,
            numFmt: parsed.numFmt,
            rtl: isRtl,
          },
        });
        if (gc.c1 > gc.c0) {
          tMerges.push({ r0: rIdx, c0: gc.c0, r1: rIdx, c1: gc.c1 });
        }
      }

      tRows.push({ cells: cellMap });
    }

    if (tRows.length > 0) {
      const colWidths = computeExcelColWidthsFromPt(st.colXs, tRows);
      const sheetTitle = stitchedTables.length === 1 ? 'Table Data' : `Table ${st.id}`;
      sheets.push({
        name: sheetTitle,
        colWidths,
        rows: tRows,
        merges: tMerges,
        freezeRows: st.headerRowCount > 0 ? st.headerRowCount : undefined,
        autoFilterRef:
          tRows.length >= 2 ? `A1:${cellRef(tRows.length - 1, numCols - 1)}` : undefined,
        showGridLines: true,
        landscape: numCols >= 7,
      });
    }
  }

  onProgress?.('Packaging styled Excel (.xlsx) workbook...');
  const xlsxBytes = await buildStyledXlsxBytes(sheets);

  return {
    xlsxBytes,
    pageCount: count,
    tableCount: stitchedTables.length,
    sheetNames: sheets.map((s) => s.name),
  };
}

/**
 * High-level browser download entrypoint for PDF -> Excel (.xlsx).
 */
export async function exportPdfBytesToStyledXlsx(
  pdfBytes: Uint8Array,
  title: string,
  options?: {
    maxPages?: number;
    ocrLang?: OcrLanguageId;
    preferOnlineAi?: boolean;
    googleAccessToken?: string;
    onProgress?: (msg: string) => void;
  },
): Promise<{ pageCount: number; tableCount: number; sheetNames: string[] }> {
  const res = await convertPdfBytesToStyledXlsx(pdfBytes, { ...options, title });
  const blob = new Blob([res.xlsxBytes as BlobPart], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const safeName = title.replace(/\.pdf$/i, '') || 'DocFlow_Export';
  triggerDownload(
    blob,
    `${safeName}.xlsx`,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
  return {
    pageCount: res.pageCount,
    tableCount: res.tableCount,
    sheetNames: res.sheetNames,
  };
}
