import {
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFOperator,
  PDFOperatorNames,
  PDFString,
  StandardFonts,
  TextRenderingMode,
  beginText,
  endMarkedContent,
  endText,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  setFontAndSize,
  setTextMatrix,
  setTextRenderingMode,
  showText,
  type PDFFont,
  type PDFPage,
  type PDFRef,
} from 'pdf-lib';
import { createPdfFromScannedCanvases } from './pdfEngine';
import {
  buildWorldCssFontStack,
  getOcrLanguageOption,
  isRtlScriptText,
  type OcrLanguageId,
} from './ocrLanguages';
import { ocrImageDataUrl } from './localOcrQa';

export type SmartScanBuildMode = 'smart-editable' | 'searchable-hybrid' | 'image-only';

export type SmartScanImageKind =
  | 'photo'
  | 'logo'
  | 'diagram'
  | 'signature'
  | 'stamp'
  | 'qr_barcode';

export interface SmartScanTextBlock {
  id: string;
  text: string;
  xPct: number;
  yPct: number;
  widthPct: number;
  heightPct: number;
  fontSizePt: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  align?: 'left' | 'center' | 'right';
  colorHex?: string;
  bgColorHex?: string;
  role?: 'heading' | 'paragraph' | 'list' | 'table_cell' | 'header_footer' | 'caption';
}

export interface SmartScanImageRegion {
  id: string;
  kind: SmartScanImageKind;
  label: string;
  xPct: number;
  yPct: number;
  widthPct: number;
  heightPct: number;
  enabled: boolean;
}

export interface SmartScanRuleLine {
  x1Pct: number;
  y1Pct: number;
  x2Pct: number;
  y2Pct: number;
  colorHex?: string;
  thicknessPt?: number;
}

export interface SmartScanTableRow {
  isHeader?: boolean;
  bgHex?: string;
  cells: string[];
}

export interface SmartScanTable {
  xPct: number;
  yPct: number;
  widthPct: number;
  heightPct: number;
  headerBgHex?: string;
  borderColorHex?: string;
  colWidthPcts: number[];
  colAligns: Array<'left' | 'center' | 'right'>;
  rows: SmartScanTableRow[];
}

export interface SmartScanBoxLine {
  label: string;
  value?: string;
  bold?: boolean;
}

export interface SmartScanBox {
  xPct: number;
  yPct: number;
  widthPct: number;
  heightPct: number;
  borderColorHex?: string;
  bgHex?: string;
  lines: SmartScanBoxLine[];
}

export interface SmartScanPageAnalysis {
  backgroundColor: string;
  tables: SmartScanTable[];
  boxes: SmartScanBox[];
  textBlocks: SmartScanTextBlock[];
  imageRegions: SmartScanImageRegion[];
  rules: SmartScanRuleLine[];
  fullText: string;
  engine: 'gemini-vision' | 'offline-ocr';
}

let smartScanApiAvailable: boolean | null = null;

function clampPct(v: unknown, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, n));
}

function normalizeHex(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const clean = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(clean)) return clean;
  if (/^#[0-9a-fA-F]{3}$/.test(clean)) {
    return `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`;
  }
  return fallback;
}

function hexToRgb01(hex: string): { r: number; g: number; b: number } {
  const clean = normalizeHex(hex, '#111827').slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16) / 255,
    g: parseInt(clean.slice(2, 4), 16) / 255,
    b: parseInt(clean.slice(4, 6), 16) / 255,
  };
}

function hasNonWinAnsiChars(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code === 10 || code === 13 || code === 9) continue;
    if (code < 32 || code > 126) {
      // Allow standard WinAnsi Latin-1 accented letters & common punctuation
      if (
        (code >= 0x00a0 && code <= 0x00ff) ||
        code === 0x2013 ||
        code === 0x2014 ||
        code === 0x2018 ||
        code === 0x2019 ||
        code === 0x201c ||
        code === 0x201d ||
        code === 0x2022 ||
        code === 0x2026 ||
        code === 0x20ac
      ) {
        continue;
      }
      return true;
    }
  }
  return false;
}

function sanitizeWinAnsiText(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2013/g, '-')
    .replace(/\u2014/g, '--')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, ' ');
}

function normalizeImageKind(raw: unknown): SmartScanImageKind {
  const v = String(raw || '').toLowerCase().trim();
  if (v.includes('sig')) return 'signature';
  if (v.includes('stamp') || v.includes('seal')) return 'stamp';
  if (v.includes('logo') || v.includes('emblem') || v.includes('icon')) return 'logo';
  if (v.includes('qr') || v.includes('bar')) return 'qr_barcode';
  if (v.includes('chart') || v.includes('diag') || v.includes('graph') || v.includes('illus')) {
    return 'diagram';
  }
  return 'photo';
}

function buildFullTextFromAnalysis(
  blocks: SmartScanTextBlock[],
  tables: SmartScanTable[] = [],
  boxes: SmartScanBox[] = [],
): string {
  const parts: string[] = [];
  blocks.forEach((b) => {
    const t = b.text.trim();
    if (t) parts.push(t);
  });
  boxes.forEach((bx) => {
    const boxLines = bx.lines
      .map((l) => [l.label.trim(), (l.value || '').trim()].filter(Boolean).join(' '))
      .filter(Boolean);
    if (boxLines.length > 0) parts.push(boxLines.join('\n'));
  });
  tables.forEach((tbl) => {
    const rowLines = tbl.rows
      .map((r) => r.cells.map((c) => c.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | '))
      .filter(Boolean);
    if (rowLines.length > 0) parts.push(rowLines.join('\n'));
  });
  return parts.join('\n\n');
}

/**
 * Expands structured Gemini Vision tables & bordered boxes into crisp editable textBlocks and
 * pixel-straight border rules for Smart Editable PDF export.
 */
function expandStructuredTablesAndBoxesForPdf(
  tables: SmartScanTable[],
  boxes: SmartScanBox[],
): { extraBlocks: SmartScanTextBlock[]; extraRules: SmartScanRuleLine[] } {
  const extraBlocks: SmartScanTextBlock[] = [];
  const extraRules: SmartScanRuleLine[] = [];

  boxes.forEach((bx, bi) => {
    const borderCol = bx.borderColorHex || '#333333';
    const x0 = bx.xPct;
    const y0 = bx.yPct;
    const x1 = bx.xPct + bx.widthPct;
    const y1 = bx.yPct + bx.heightPct;
    extraRules.push(
      { x1Pct: x0, y1Pct: y0, x2Pct: x1, y2Pct: y0, colorHex: borderCol, thicknessPt: 0.85 },
      { x1Pct: x0, y1Pct: y1, x2Pct: x1, y2Pct: y1, colorHex: borderCol, thicknessPt: 0.85 },
      { x1Pct: x0, y1Pct: y0, x2Pct: x0, y2Pct: y1, colorHex: borderCol, thicknessPt: 0.85 },
      { x1Pct: x1, y1Pct: y0, x2Pct: x1, y2Pct: y1, colorHex: borderCol, thicknessPt: 0.85 },
    );
    const n = Math.max(1, bx.lines.length);
    const padY = Math.min(0.8, bx.heightPct * 0.08);
    const innerH = Math.max(1.2, bx.heightPct - padY * 2);
    const rowH = innerH / n;
    const hasValues = bx.lines.some((l) => Boolean(l.value && l.value.trim()));
    const splitPct = hasValues ? bx.widthPct * 0.38 : bx.widthPct;
    bx.lines.forEach((ln, li) => {
      const ly = y0 + padY + li * rowH;
      if (ln.label.trim()) {
        extraBlocks.push({
          id: `bx_${bi}_l_${li}`,
          text: ln.label.trim(),
          xPct: x0 + 0.8,
          yPct: ly,
          widthPct: Math.max(2, splitPct - 1.2),
          heightPct: Math.max(1.0, rowH),
          fontSizePt: 9,
          bold: Boolean(ln.bold),
          align: 'left',
          colorHex: '#111827',
          bgColorHex: li === 0 ? bx.bgHex : undefined,
          role: 'table_cell',
        });
      }
      if (ln.value && ln.value.trim()) {
        extraBlocks.push({
          id: `bx_${bi}_v_${li}`,
          text: ln.value.trim(),
          xPct: x0 + splitPct,
          yPct: ly,
          widthPct: Math.max(2, bx.widthPct - splitPct - 0.8),
          heightPct: Math.max(1.0, rowH),
          fontSizePt: 9,
          bold: Boolean(ln.bold),
          align: 'left',
          colorHex: '#111827',
          role: 'table_cell',
        });
      }
    });
  });

  tables.forEach((tbl, ti) => {
    if (tbl.rows.length === 0) return;
    const numCols = Math.max(1, tbl.colWidthPcts.length);
    const borderCol = tbl.borderColorHex || '#B8B8B8';
    const colXs: number[] = [tbl.xPct];
    let accW = 0;
    for (let c = 0; c < numCols; c++) {
      accW += tbl.colWidthPcts[c];
      colXs.push(tbl.xPct + (accW / 100) * tbl.widthPct);
    }
    colXs[colXs.length - 1] = tbl.xPct + tbl.widthPct;

    const weights = tbl.rows.map((r) => {
      const maxLines = Math.max(
        1,
        ...r.cells.map((cell) => Math.max(1, cell.split(/\r?\n/).filter((s) => s.trim()).length)),
      );
      return r.isHeader ? Math.max(1.35, maxLines) : Math.max(1.05, maxLines * 0.95);
    });
    const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;
    const rowYs: number[] = [tbl.yPct];
    let accH = 0;
    for (let r = 0; r < tbl.rows.length; r++) {
      accH += (weights[r] / totalWeight) * tbl.heightPct;
      rowYs.push(tbl.yPct + accH);
    }
    rowYs[rowYs.length - 1] = tbl.yPct + tbl.heightPct;

    for (const ry of rowYs) {
      extraRules.push({
        x1Pct: colXs[0],
        y1Pct: ry,
        x2Pct: colXs[colXs.length - 1],
        y2Pct: ry,
        colorHex: borderCol,
        thicknessPt: 0.65,
      });
    }
    for (const cx of colXs) {
      extraRules.push({
        x1Pct: cx,
        y1Pct: rowYs[0],
        x2Pct: cx,
        y2Pct: rowYs[rowYs.length - 1],
        colorHex: borderCol,
        thicknessPt: 0.65,
      });
    }

    tbl.rows.forEach((row, ri) => {
      const ry0 = rowYs[ri];
      const rh = Math.max(1.0, rowYs[ri + 1] - ry0);
      const cellBg = row.bgHex || (row.isHeader ? tbl.headerBgHex : undefined);
      for (let ci = 0; ci < numCols; ci++) {
        const txt = (row.cells[ci] || '').trim();
        if (!txt && !cellBg) continue;
        extraBlocks.push({
          id: `tbl_${ti}_${ri}_${ci}`,
          text: txt || ' ',
          xPct: colXs[ci] + 0.35,
          yPct: ry0 + 0.25,
          widthPct: Math.max(1.2, colXs[ci + 1] - colXs[ci] - 0.7),
          heightPct: Math.max(0.9, rh - 0.4),
          fontSizePt: row.isHeader ? 8.5 : 8,
          bold: Boolean(row.isHeader),
          align: row.isHeader ? 'center' : tbl.colAligns[ci] || 'left',
          colorHex: '#111827',
          bgColorHex: cellBg,
          role: 'table_cell',
        });
      }
    });
  });

  return { extraBlocks, extraRules };
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * Downscales a scan image slightly for fast Vision AI analysis while keeping crisp readability
 * for tiny Indic subscripts & signatures (max 1800px long side).
 */
async function prepareImageForVisionAi(imageDataUrl: string): Promise<string> {
  if (typeof document === 'undefined') return imageDataUrl;
  try {
    const img = await loadImageElement(imageDataUrl);
    const maxDim = 1800;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    if (scale >= 0.98 && imageDataUrl.startsWith('data:image/jpeg')) {
      return imageDataUrl;
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round((img.naturalWidth || 1200) * scale));
    canvas.height = Math.max(1, Math.round((img.naturalHeight || 1600) * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return imageDataUrl;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.88);
  } catch {
    return imageDataUrl;
  }
}

/**
 * High-end intelligence analyzer: decomposes a scanned page into cleanly separated
 * editable Unicode text blocks, independent image/signature/logo regions, and divider rules.
 * Automatically falls back to offline OCR layout blocks when offline or on static hosting.
 */
export async function analyzeScannedPageWithAi(
  imageDataUrl: string,
  options?: {
    ocrLang?: OcrLanguageId;
    isOnline?: boolean;
    title?: string;
    existingText?: string;
  },
): Promise<SmartScanPageAnalysis> {
  const isOnline = options?.isOnline !== false && (typeof navigator === 'undefined' || navigator.onLine !== false);
  const ocrLang: OcrLanguageId = options?.ocrLang || 'eng+hin+tel+tam';
  const langOpt = getOcrLanguageOption(ocrLang);

  // 1. Primary path: High-end server-side Gemini Vision document intelligence
  if (isOnline && smartScanApiAvailable !== false) {
    try {
      const prepared = await prepareImageForVisionAi(imageDataUrl);
      const resp = await fetch('/api/ai/smart-scan-reconstruct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: prepared,
          languageHint: langOpt?.googleHint || 'auto',
          languageLabel:
            ocrLang === 'world+auto' || ocrLang === 'eng+hin+tel+tam' ? undefined : langOpt?.label,
        }),
      });
      const ct = resp.headers.get('content-type') || '';
      if (resp.status === 404 || !ct.includes('application/json')) {
        smartScanApiAvailable = false;
      } else if (resp.ok) {
        smartScanApiAvailable = true;
        const data = (await resp.json()) as {
          backgroundColor?: string;
          tables?: Array<Record<string, unknown>>;
          boxes?: Array<Record<string, unknown>>;
          textBlocks?: Array<Record<string, unknown>>;
          imageRegions?: Array<Record<string, unknown>>;
          rules?: Array<Record<string, unknown>>;
        };

        const rawTables = Array.isArray(data.tables) ? data.tables : [];
        const tables: SmartScanTable[] = [];
        for (const t of rawTables) {
          const rawRows = Array.isArray(t.rows) ? (t.rows as Array<Record<string, unknown>>) : [];
          if (rawRows.length === 0) continue;
          const parsedRows: SmartScanTableRow[] = rawRows
            .map((r, rIdx) => {
              const cells = Array.isArray(r.cells)
                ? r.cells.map((c) => String(c ?? '').normalize('NFC').trim())
                : [];
              const bgRaw = typeof r.bgHex === 'string' ? r.bgHex.trim() : '';
              return {
                isHeader: Boolean(r.isHeader) || rIdx === 0,
                bgHex: /^#[0-9a-fA-F]{3,6}$/.test(bgRaw) ? normalizeHex(bgRaw, '') : undefined,
                cells,
              };
            })
            .filter((r) => r.cells.length > 0);
          if (parsedRows.length === 0) continue;

          // Determine consistent column count (prefer header row length, else max)
          const numCols = Math.max(
            2,
            parsedRows[0]?.cells.length || 0,
            ...parsedRows.map((r) => r.cells.length),
          );
          for (const r of parsedRows) {
            while (r.cells.length < numCols) r.cells.push('');
            if (r.cells.length > numCols) r.cells.length = numCols;
          }

          const xPct = clampPct(t.xPct, 4);
          const yPct = clampPct(t.yPct, 10);
          const widthPct = Math.max(20, Math.min(100 - xPct, clampPct(t.widthPct, 90)));
          const heightPct = Math.max(5, Math.min(100 - yPct, clampPct(t.heightPct, 45)));

          let colWidthPcts = Array.isArray(t.colWidthPcts)
            ? t.colWidthPcts.slice(0, numCols).map((w) => Math.max(4, Number(w) || 0))
            : [];
          if (colWidthPcts.length !== numCols || colWidthPcts.some((w) => !Number.isFinite(w) || w <= 0)) {
            colWidthPcts = Array.from({ length: numCols }, () => 100 / numCols);
          } else {
            const sum = colWidthPcts.reduce((a, b) => a + b, 0) || 100;
            colWidthPcts = colWidthPcts.map((w) => (w / sum) * 100);
          }

          const rawAligns = Array.isArray(t.colAligns) ? t.colAligns : [];
          const colAligns: Array<'left' | 'center' | 'right'> = Array.from({ length: numCols }, (_, ci) => {
            const a = String(rawAligns[ci] || '').toLowerCase().trim();
            if (a === 'center' || a === 'right' || a === 'left') return a;
            return 'left';
          });

          const headerBgRaw = typeof t.headerBgHex === 'string' ? t.headerBgHex.trim() : '';
          const borderRaw = typeof t.borderColorHex === 'string' ? t.borderColorHex.trim() : '';
          tables.push({
            xPct,
            yPct,
            widthPct,
            heightPct,
            headerBgHex: /^#[0-9a-fA-F]{3,6}$/.test(headerBgRaw)
              ? normalizeHex(headerBgRaw, '#D9D9D9')
              : '#D9D9D9',
            borderColorHex: /^#[0-9a-fA-F]{3,6}$/.test(borderRaw)
              ? normalizeHex(borderRaw, '#B8B8B8')
              : '#B8B8B8',
            colWidthPcts,
            colAligns,
            rows: parsedRows,
          });
        }

        const rawBoxes = Array.isArray(data.boxes) ? data.boxes : [];
        const boxes: SmartScanBox[] = [];
        for (const bx of rawBoxes) {
          const rawLines = Array.isArray(bx.lines) ? (bx.lines as Array<Record<string, unknown>>) : [];
          const lines: SmartScanBoxLine[] = rawLines
            .map((l) => ({
              label: String(l.label ?? '').normalize('NFC').trim(),
              value: l.value !== undefined ? String(l.value ?? '').normalize('NFC').trim() : '',
              bold: Boolean(l.bold),
            }))
            .filter((l) => l.label.length > 0 || (l.value && l.value.length > 0));
          if (lines.length === 0) continue;

          const xPct = clampPct(bx.xPct, 50);
          const yPct = clampPct(bx.yPct, 15);
          const widthPct = Math.max(12, Math.min(100 - xPct, clampPct(bx.widthPct, 42)));
          const heightPct = Math.max(2, Math.min(100 - yPct, clampPct(bx.heightPct, 15)));
          const bgRaw = typeof bx.bgHex === 'string' ? bx.bgHex.trim() : '';
          const borderRaw = typeof bx.borderColorHex === 'string' ? bx.borderColorHex.trim() : '';
          boxes.push({
            xPct,
            yPct,
            widthPct,
            heightPct,
            borderColorHex: /^#[0-9a-fA-F]{3,6}$/.test(borderRaw)
              ? normalizeHex(borderRaw, '#333333')
              : '#333333',
            bgHex: /^#[0-9a-fA-F]{3,6}$/.test(bgRaw) ? normalizeHex(bgRaw, '') : undefined,
            lines,
          });
        }

        const rawBlocks = Array.isArray(data.textBlocks) ? data.textBlocks : [];
        const textBlocks: SmartScanTextBlock[] = [];
        rawBlocks.forEach((b, idx) => {
          const text = String(b.text || '').normalize('NFC').trim();
          if (!text) return;
          const xPct = clampPct(b.xPct, 6);
          const yPct = clampPct(b.yPct, Math.min(92, 6 + idx * 4));
          const widthPct = Math.max(2, Math.min(100 - xPct, clampPct(b.widthPct, 88)));
          const heightPct = Math.max(1.0, Math.min(100 - yPct, clampPct(b.heightPct, 4)));
          const rawFont = Number(b.fontSizePt);
          const fontSizePt = Number.isFinite(rawFont) ? Math.max(6.5, Math.min(42, rawFont)) : 10;
          const alignRaw = String(b.align || 'left').toLowerCase();
          const align: 'left' | 'center' | 'right' =
            alignRaw === 'center' ? 'center' : alignRaw === 'right' ? 'right' : 'left';
          const bgRaw = typeof b.bgColorHex === 'string' ? b.bgColorHex.trim() : '';

          textBlocks.push({
            id: `tb_${idx}_${Date.now().toString(36)}`,
            text,
            xPct,
            yPct,
            widthPct,
            heightPct,
            fontSizePt,
            bold: Boolean(b.bold),
            italic: Boolean(b.italic),
            underline: Boolean(b.underline),
            align,
            colorHex: normalizeHex(b.colorHex, '#111827'),
            bgColorHex: /^#[0-9a-fA-F]{3,6}$/.test(bgRaw) ? normalizeHex(bgRaw, '') : undefined,
            role: (['heading', 'paragraph', 'list', 'table_cell', 'header_footer', 'caption'].includes(
              String(b.role || ''),
            )
              ? String(b.role)
              : 'paragraph') as SmartScanTextBlock['role'],
          });
        });

        const rawImages = Array.isArray(data.imageRegions) ? data.imageRegions : [];
        const imageRegions: SmartScanImageRegion[] = [];
        rawImages.forEach((im, idx) => {
          const xPct = clampPct(im.xPct, 10);
          const yPct = clampPct(im.yPct, 10);
          const widthPct = Math.max(2, Math.min(100 - xPct, clampPct(im.widthPct, 20)));
          const heightPct = Math.max(1.5, Math.min(100 - yPct, clampPct(im.heightPct, 15)));
          // Ignore bogus full-page catch-all box when structured content was extracted
          const hasStructuredContent = textBlocks.length > 0 || tables.length > 0 || boxes.length > 0;
          if (hasStructuredContent && widthPct > 88 && heightPct > 88) return;
          const kind = normalizeImageKind(im.kind);
          const defaultLabel =
            kind === 'signature'
              ? 'Signature'
              : kind === 'stamp'
                ? 'Stamp / Seal'
                : kind === 'logo'
                  ? 'Logo'
                  : kind === 'qr_barcode'
                    ? 'QR / Barcode'
                    : kind === 'diagram'
                      ? 'Diagram / Chart'
                      : 'Image';
          imageRegions.push({
            id: `im_${idx}_${Date.now().toString(36)}`,
            kind,
            label: String(im.label || defaultLabel).trim() || defaultLabel,
            xPct,
            yPct,
            widthPct,
            heightPct,
            enabled: true,
          });
        });

        // Merge heavily overlapping visual regions (e.g. a handwritten signature inside a circular stamp)
        // into one clean union overlay so the stamp is never drawn twice on top of itself.
        const mergedImageRegions: SmartScanImageRegion[] = [];
        for (const im of imageRegions) {
          const areaA = Math.max(0.01, im.widthPct * im.heightPct);
          const hitIdx = mergedImageRegions.findIndex((ex) => {
            const ox = Math.max(
              0,
              Math.min(ex.xPct + ex.widthPct, im.xPct + im.widthPct) - Math.max(ex.xPct, im.xPct),
            );
            const oy = Math.max(
              0,
              Math.min(ex.yPct + ex.heightPct, im.yPct + im.heightPct) - Math.max(ex.yPct, im.yPct),
            );
            const inter = ox * oy;
            const areaB = Math.max(0.01, ex.widthPct * ex.heightPct);
            return inter / Math.min(areaA, areaB) >= 0.55;
          });
          if (hitIdx >= 0) {
            const ex = mergedImageRegions[hitIdx];
            const ux0 = Math.min(ex.xPct, im.xPct);
            const uy0 = Math.min(ex.yPct, im.yPct);
            const ux1 = Math.max(ex.xPct + ex.widthPct, im.xPct + im.widthPct);
            const uy1 = Math.max(ex.yPct + ex.heightPct, im.yPct + im.heightPct);
            mergedImageRegions[hitIdx] = {
              ...ex,
              kind: ex.kind === 'stamp' || im.kind === 'stamp' ? 'stamp' : ex.kind,
              xPct: ux0,
              yPct: uy0,
              widthPct: ux1 - ux0,
              heightPct: uy1 - uy0,
            };
          } else {
            mergedImageRegions.push(im);
          }
        }

        const rawRules = Array.isArray(data.rules) ? data.rules : [];
        const rules: SmartScanRuleLine[] = rawRules.slice(0, 80).map((r) => ({
          x1Pct: clampPct(r.x1Pct, 5),
          y1Pct: clampPct(r.y1Pct, 10),
          x2Pct: clampPct(r.x2Pct, 95),
          y2Pct: clampPct(r.y2Pct, 10),
          colorHex: normalizeHex(r.colorHex, '#CBD5E1'),
          thicknessPt: Math.max(0.4, Math.min(4, Number(r.thicknessPt) || 0.75)),
        }));

        if (tables.length > 0 || boxes.length > 0 || textBlocks.length > 0 || mergedImageRegions.length > 0) {
          return {
            backgroundColor: normalizeHex(data.backgroundColor, '#FFFFFF'),
            tables,
            boxes,
            textBlocks,
            imageRegions: mergedImageRegions,
            rules,
            fullText: buildFullTextFromAnalysis(textBlocks, tables, boxes),
            engine: 'gemini-vision',
          };
        }
      }
    } catch {
      // Fall through cleanly to offline OCR fallback
    }
  }

  // 2. Offline / Static fallback: run local OCR and build structured paragraph blocks
  const text = (
    options?.existingText?.trim() ||
    (await ocrImageDataUrl(imageDataUrl, ocrLang, {
      preferOnlineAi: isOnline,
      title: options?.title || 'Scanned Page',
    }))
  )
    .normalize('NFC')
    .trim();

  const paragraphs = text
    ? text
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [];

  const textBlocks: SmartScanTextBlock[] = [];
  if (paragraphs.length > 0) {
    const usableHeight = 86;
    const totalLines = paragraphs.reduce((sum, p) => sum + Math.max(1, Math.ceil(p.length / 72)), 0);
    let cursorY = 7;
    paragraphs.forEach((p, idx) => {
      const estLines = Math.max(1, Math.ceil(p.length / 72));
      const hPct = Math.max(3, Math.min(28, (estLines / Math.max(1, totalLines)) * usableHeight));
      textBlocks.push({
        id: `ocr_tb_${idx}`,
        text: p,
        xPct: 7,
        yPct: Math.min(92, cursorY),
        widthPct: 86,
        heightPct: Math.min(96 - cursorY, hPct),
        fontSizePt: idx === 0 && p.length < 75 ? 15 : 11,
        bold: idx === 0 && p.length < 75,
        align: 'left',
        colorHex: '#111827',
        role: idx === 0 && p.length < 75 ? 'heading' : 'paragraph',
      });
      cursorY = Math.min(93, cursorY + hPct + 1.4);
    });
  }

  return {
    backgroundColor: '#FFFFFF',
    tables: [],
    boxes: [],
    textBlocks,
    imageRegions: [],
    rules: [],
    fullText: text,
    engine: 'offline-ocr',
  };
}

/**
 * Registers a compact, standards-compliant invisible Type0 Identity-H Unicode font with a
 * full BMP ToUnicode CMap (~450 bytes total, zero external font files!).
 * Allows PDF.js, Read Aloud, Search, Edit Text, and Word/Excel/PPTX conversion to extract
 * 100% exact Unicode strings (Telugu, Hindi, Tamil, Kannada, Malayalam, Arabic, CJK, etc.)
 * natively at exact page coordinates.
 */
function createInvisibleUnicodeFontRef(pdfDoc: PDFDocument): PDFRef {
  const toUnicodeCMap = `/CIDInit /ProcSet findresource begin
12 dict begin
begincmap
/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def
/CMapName /Adobe-Identity-UCS def
/CMapType 2 def
1 begincodespacerange
<0000> <FFFF>
endcodespacerange
2 beginbfrange
<0001> <D7FF> <0001>
<E000> <FFFF> <E000>
endbfrange
endcmap
CMapName currentdict /CMap defineresource pop
end
end`;

  const toUnicodeRef = pdfDoc.context.register(pdfDoc.context.flateStream(toUnicodeCMap));
  const cidSystemInfo = pdfDoc.context.obj({
    Registry: PDFString.of('Adobe'),
    Ordering: PDFString.of('Identity'),
    Supplement: 0,
  });
  const fontDescriptorRef = pdfDoc.context.register(
    pdfDoc.context.obj({
      Type: 'FontDescriptor',
      FontName: PDFName.of('DocFlowUnicodeHidden'),
      Flags: 4,
      FontBBox: [0, -250, 1000, 1000],
      ItalicAngle: 0,
      Ascent: 800,
      Descent: -200,
      CapHeight: 700,
      StemV: 80,
    }),
  );
  const cidFontRef = pdfDoc.context.register(
    pdfDoc.context.obj({
      Type: 'Font',
      Subtype: 'CIDFontType2',
      BaseFont: PDFName.of('DocFlowUnicodeHidden'),
      CIDSystemInfo: cidSystemInfo,
      FontDescriptor: fontDescriptorRef,
      DW: 520,
    }),
  );
  return pdfDoc.context.register(
    pdfDoc.context.obj({
      Type: 'Font',
      Subtype: 'Type0',
      BaseFont: PDFName.of('DocFlowUnicodeHidden'),
      Encoding: PDFName.of('Identity-H'),
      DescendantFonts: [cidFontRef],
      ToUnicode: toUnicodeRef,
    }),
  );
}

function encodeUtf16BeNoBom(str: string): PDFHexString {
  let hex = '';
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code === 0) continue;
    hex += code.toString(16).toUpperCase().padStart(4, '0');
  }
  return PDFHexString.of(hex || '0020');
}

function drawInvisibleUnicodeLine(
  page: PDFPage,
  unicodeFontKey: PDFName,
  text: string,
  xPt: number,
  baselineYPt: number,
  fontSizePt: number,
  targetWidthPt: number,
): void {
  const clean = text.normalize('NFC').replace(/[\r\n]+/g, ' ').trim();
  if (!clean) return;
  const estWidth = Math.max(1, clean.length * 0.52 * fontSizePt);
  const scaleX = Math.max(0.25, Math.min(3.0, targetWidthPt / estWidth));

  page.pushOperators(
    pushGraphicsState(),
    beginText(),
    setTextRenderingMode(TextRenderingMode.Invisible),
    setFontAndSize(unicodeFontKey, fontSizePt),
    setTextMatrix(scaleX, 0, 0, 1, xPt, baselineYPt),
    showText(encodeUtf16BeNoBom(clean)),
    endText(),
    popGraphicsState(),
  );
}

function drawInvisibleWinAnsiLine(
  page: PDFPage,
  font: PDFFont,
  fontKey: PDFName,
  text: string,
  xPt: number,
  baselineYPt: number,
  fontSizePt: number,
  targetWidthPt: number,
): void {
  const clean = sanitizeWinAnsiText(text).replace(/[\r\n]+/g, ' ').trim();
  if (!clean) return;
  const rawW = Math.max(1, font.widthOfTextAtSize(clean, fontSizePt));
  const scaleX = Math.max(0.3, Math.min(2.5, targetWidthPt / rawW));

  page.pushOperators(
    pushGraphicsState(),
    beginText(),
    setTextRenderingMode(TextRenderingMode.Invisible),
    setFontAndSize(fontKey, fontSizePt),
    setTextMatrix(scaleX, 0, 0, 1, xPt, baselineYPt),
    showText(font.encodeText(clean)),
    endText(),
    popGraphicsState(),
  );
}

function wrapWinAnsiText(text: string, font: PDFFont, fontSizePt: number, maxWidthPt: number): string[] {
  const out: string[] = [];
  const rawParagraphs = sanitizeWinAnsiText(text).split(/\r?\n/);
  for (const para of rawParagraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      out.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSizePt) <= maxWidthPt || !current) {
        current = candidate;
      } else {
        out.push(current);
        current = word;
      }
    }
    if (current) out.push(current);
  }
  return out.length > 0 ? out : [''];
}

function wrapUnicodeText(
  text: string,
  fontSizePt: number,
  bold: boolean,
  italic: boolean,
  maxWidthPt: number,
): string[] {
  if (typeof document === 'undefined') {
    return text.split(/\r?\n/).filter(Boolean);
  }
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  if (!ctx) return text.split(/\r?\n/).filter(Boolean);
  const stack = buildWorldCssFontStack('Helvetica', text);
  ctx.font = `${italic ? 'italic ' : ''}${bold ? '700 ' : '400 '}${fontSizePt}px ${stack}`;

  const out: string[] = [];
  const rawParagraphs = text.normalize('NFC').split(/\r?\n/);
  for (const para of rawParagraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      out.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidthPt || !current) {
        current = candidate;
      } else {
        out.push(current);
        current = word;
      }
    }
    if (current) out.push(current);
  }
  return out.length > 0 ? out : [''];
}

async function renderUnicodeBlockVisualPng(
  lines: string[],
  fontSizePt: number,
  bold: boolean,
  italic: boolean,
  underline: boolean,
  colorHex: string,
  align: 'left' | 'center' | 'right',
  boxWidthPt: number,
): Promise<{ bytes: Uint8Array; widthPt: number; heightPt: number; lineHeightPt: number; firstBaselineFromTopPt: number } | null> {
  if (typeof document === 'undefined' || lines.length === 0) return null;
  if ('fonts' in document && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }

  const sample = lines.join(' ');
  const isRtl = isRtlScriptText(sample);
  const stack = buildWorldCssFontStack('Helvetica', sample);
  const lineHeightPt = fontSizePt * 1.28;
  const padTopPt = Math.max(2, fontSizePt * 0.32);
  const padBottomPt = Math.max(3, fontSizePt * 0.42);
  const ascentPt = fontSizePt * 0.85;
  const widthPt = Math.max(16, boxWidthPt);
  const heightPt = Math.max(
    fontSizePt * 1.4,
    padTopPt + ascentPt + (lines.length - 1) * lineHeightPt + padBottomPt,
  );

  const scale = 3.5; // ~252 DPI crisp multilingual HarfBuzz rendering
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(widthPt * scale));
  canvas.height = Math.max(1, Math.ceil(heightPt * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.scale(scale, scale);
  ctx.font = `${italic ? 'italic ' : ''}${bold ? '700 ' : '400 '}${fontSizePt}px ${stack}`;
  ctx.fillStyle = colorHex || '#111827';
  ctx.textBaseline = 'alphabetic';
  if ('direction' in ctx) {
    ctx.direction = isRtl ? 'rtl' : 'ltr';
  }
  const effectiveAlign = align === 'center' ? 'center' : align === 'right' || isRtl ? 'right' : 'left';
  ctx.textAlign = effectiveAlign;

  const firstBaselineFromTopPt = padTopPt + ascentPt;
  const ulThick = Math.max(0.75, fontSizePt * 0.068);
  const ulOffset = Math.max(1.2, fontSizePt * 0.14);

  lines.forEach((line, idx) => {
    if (!line) return;
    const baseY = firstBaselineFromTopPt + idx * lineHeightPt;
    const drawX = effectiveAlign === 'center' ? widthPt / 2 : effectiveAlign === 'right' ? widthPt - 1 : 1;
    ctx.fillText(line, drawX, baseY);
    if (underline) {
      const lw = ctx.measureText(line).width;
      const ulX =
        effectiveAlign === 'center'
          ? (widthPt - lw) / 2
          : effectiveAlign === 'right'
            ? Math.max(1, widthPt - 1 - lw)
            : 1;
      ctx.fillRect(ulX, baseY + ulOffset, lw, ulThick);
    }
  });

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return null;
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return { bytes, widthPt, heightPt, lineHeightPt, firstBaselineFromTopPt };
}

/**
 * Crops an individual photo, logo, diagram, stamp, or handwritten signature from the flattened scan
 * at full source resolution so it becomes an independent editable PDF image object.
 */
async function cropRegionFromImage(
  sourceImg: HTMLImageElement,
  region: SmartScanImageRegion,
): Promise<{ bytes: Uint8Array; isPng: boolean } | null> {
  if (typeof document === 'undefined') return null;
  const natW = sourceImg.naturalWidth || sourceImg.width;
  const natH = sourceImg.naturalHeight || sourceImg.height;
  if (!natW || !natH) return null;

  const sx = Math.max(0, Math.floor((region.xPct / 100) * natW));
  const sy = Math.max(0, Math.floor((region.yPct / 100) * natH));
  const sw = Math.max(4, Math.min(natW - sx, Math.ceil((region.widthPct / 100) * natW)));
  const sh = Math.max(4, Math.min(natH - sy, Math.ceil((region.heightPct / 100) * natH)));

  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(sourceImg, sx, sy, sw, sh, 0, 0, sw, sh);

  // Use crisp PNG for signatures, stamps, logos, and QR codes; high-quality JPEG for photos
  const isSigOrStamp = region.kind === 'signature' || region.kind === 'stamp';
  const isLogo = region.kind === 'logo';
  if ((isSigOrStamp || isLogo) && sw >= 8 && sh >= 8) {
    const imgData = ctx.getImageData(0, 0, sw, sh);
    const px = imgData.data;
    const totalPx = sw * sh;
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
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (isSigOrStamp && hasChromaticInk) {
        if ((sat < 14 && lum > 118) || (sat < 22 && lum > 175)) {
          px[i + 3] = 0;
        } else if (sat < 26 && lum > 130) {
          const satFactor = Math.max(0, Math.min(1, (sat - 12) / 14));
          const darkFactor = Math.max(0, Math.min(1, (205 - lum) / 75));
          px[i + 3] = Math.round(255 * Math.max(satFactor, darkFactor * 0.7));
        }
      } else if (isSigOrStamp) {
        if (lum >= 202) px[i + 3] = 0;
        else if (lum > 148) px[i + 3] = Math.round(255 * ((202 - lum) / 54));
      } else if (isLogo) {
        if (lum >= 232 && sat < 18) px[i + 3] = 0;
        else if (lum > 214 && sat < 18) px[i + 3] = Math.round(255 * ((232 - lum) / 18));
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  const usePng =
    isSigOrStamp ||
    isLogo ||
    region.kind === 'qr_barcode';
  const mime = usePng ? 'image/png' : 'image/jpeg';
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, mime, usePng ? undefined : 0.92),
  );
  if (!blob) return null;
  return {
    bytes: new Uint8Array(await blob.arrayBuffer()),
    isPng: usePng,
  };
}

async function dataUrlToEmbeddableBytes(dataUrl: string): Promise<{ bytes: Uint8Array; isPng: boolean }> {
  const resp = await fetch(dataUrl);
  const buf = await resp.arrayBuffer();
  const isPng = dataUrl.startsWith('data:image/png');
  return { bytes: new Uint8Array(buf), isPng };
}

export interface SmartScanPdfPageInput {
  imageDataUrl: string;
  analysis?: SmartScanPageAnalysis | null;
  extractedTextOverride?: string;
}

/**
 * Builds a Smart AI Scanned PDF:
 * - 'smart-editable': Clean page background + real native vector/Unicode text blocks + independently
 *   cropped photos/logos/diagrams/stamps/signatures as separate PDF image objects (so Read Aloud,
 *   Text Edit, Image/Signature Edit, and Word/Excel/PPTX conversion all work with zero hurdles!).
 * - 'searchable-hybrid': Keeps pixel-exact flattened scan image visually + embeds exact-coordinate
 *   invisible native/Unicode text layer on top so Read Aloud, Search, Edit, and Convert work instantly.
 * - 'image-only': Classic flat image-only PDF.
 */
export async function createSmartScannedPdf(
  pages: SmartScanPdfPageInput[],
  mode: SmartScanBuildMode = 'smart-editable',
): Promise<Uint8Array> {
  if (!pages || pages.length === 0) {
    throw new Error('Add at least one scanned page to create a PDF.');
  }
  if (mode === 'image-only') {
    return createPdfFromScannedCanvases(pages.map((p) => p.imageDataUrl));
  }

  const out = await PDFDocument.create();
  const fontRegular = await out.embedFont(StandardFonts.Helvetica);
  const fontBold = await out.embedFont(StandardFonts.HelveticaBold);
  const fontItalic = await out.embedFont(StandardFonts.HelveticaOblique);
  const fontBoldItalic = await out.embedFont(StandardFonts.HelveticaBoldOblique);
  const unicodeFontRef = createInvisibleUnicodeFontRef(out);

  const A4_PORTRAIT_W = 595.28;
  const A4_PORTRAIT_H = 841.89;

  for (const item of pages) {
    const imgEl = await loadImageElement(item.imageDataUrl);
    const isLandscape = (imgEl.naturalWidth || 1) > (imgEl.naturalHeight || 1) * 1.05;
    const pageW = isLandscape ? A4_PORTRAIT_H : A4_PORTRAIT_W;
    const pageH = isLandscape ? A4_PORTRAIT_W : A4_PORTRAIT_H;
    const page = out.addPage([pageW, pageH]);

    const regFontKey = page.node.newFontDictionary(fontRegular.name, fontRegular.ref);
    const unicodeFontKey = page.node.newFontDictionary('FDocFlowUni', unicodeFontRef);

    const analysis = item.analysis || null;
    const expandedStructured = expandStructuredTablesAndBoxesForPdf(
      analysis?.tables || [],
      analysis?.boxes || [],
    );
    const textBlocks = [...(analysis?.textBlocks || []), ...expandedStructured.extraBlocks];
    const enabledImages = (analysis?.imageRegions || []).filter((r) => r.enabled !== false);
    const rules = [...(analysis?.rules || []), ...expandedStructured.extraRules];

    // Fallback to hybrid full-image mode if 'searchable-hybrid' OR if 'smart-editable' found zero structured items
    const useHybridImageBackdrop =
      mode === 'searchable-hybrid' || (textBlocks.length === 0 && enabledImages.length === 0);

    if (useHybridImageBackdrop) {
      const { bytes, isPng } = await dataUrlToEmbeddableBytes(item.imageDataUrl);
      const embedded = isPng ? await out.embedPng(bytes) : await out.embedJpg(bytes);
      const scale = Math.min(pageW / embedded.width, pageH / embedded.height);
      const drawW = embedded.width * scale;
      const drawH = embedded.height * scale;
      const offsetX = (pageW - drawW) / 2;
      const offsetY = (pageH - drawH) / 2;

      page.drawImage(embedded, {
        x: offsetX,
        y: offsetY,
        width: drawW,
        height: drawH,
      });

      // Overlay invisible native/Unicode text layer at exact coordinates for instant Read Aloud, Search & Convert
      const blocksToEmbed: SmartScanTextBlock[] =
        textBlocks.length > 0
          ? textBlocks
          : item.extractedTextOverride?.trim()
            ? [
                {
                  id: 'override_full',
                  text: item.extractedTextOverride.trim(),
                  xPct: 6,
                  yPct: 6,
                  widthPct: 88,
                  heightPct: 88,
                  fontSizePt: 11,
                },
              ]
            : [];

      for (const blk of blocksToEmbed) {
        const bx = offsetX + (blk.xPct / 100) * drawW;
        const bw = Math.max(18, (blk.widthPct / 100) * drawW);
        const topFromTopPt = (blk.yPct / 100) * drawH;
        const bh = Math.max(10, (blk.heightPct / 100) * drawH);
        const fz = Math.max(6.5, Math.min(34, blk.fontSizePt || 11));
        const isUnicode = hasNonWinAnsiChars(blk.text);
        const lines = isUnicode
          ? wrapUnicodeText(blk.text, fz, Boolean(blk.bold), Boolean(blk.italic), bw)
          : wrapWinAnsiText(blk.text, fontRegular, fz, bw);
        const lineStep = Math.min(fz * 1.25, Math.max(fz * 0.95, bh / Math.max(1, lines.length)));

        lines.forEach((ln, idx) => {
          if (!ln.trim()) return;
          const baselineY = offsetY + drawH - topFromTopPt - fz * 0.85 - idx * lineStep;
          if (baselineY < 4 || baselineY > pageH - 2) return;
          if (isUnicode) {
            drawInvisibleUnicodeLine(page, unicodeFontKey, ln, bx, baselineY, fz, bw);
          } else {
            drawInvisibleWinAnsiLine(page, fontRegular, regFontKey, ln, bx, baselineY, fz, bw);
          }
        });
      }
      continue;
    }

    // === SMART EDITABLE PDF RECONSTRUCTION ===
    // 1. Clean page background
    const bg = hexToRgb01(analysis?.backgroundColor || '#FFFFFF');
    page.drawRectangle({
      x: 0,
      y: 0,
      width: pageW,
      height: pageH,
      color: rgb(bg.r, bg.g, bg.b),
    });

    // 2. Shaded text container fills (table headers / callouts)
    for (const blk of textBlocks) {
      if (!blk.bgColorHex) continue;
      const boxRgb = hexToRgb01(blk.bgColorHex);
      // Skip near-white backgrounds matching paper
      if (Math.abs(boxRgb.r - bg.r) + Math.abs(boxRgb.g - bg.g) + Math.abs(boxRgb.b - bg.b) < 0.08) {
        continue;
      }
      const x = (blk.xPct / 100) * pageW;
      const w = (blk.widthPct / 100) * pageW;
      const h = (blk.heightPct / 100) * pageH;
      const y = pageH - (blk.yPct / 100) * pageH - h;
      page.drawRectangle({
        x: Math.max(0, x - 2),
        y: Math.max(0, y - 1),
        width: Math.min(pageW - x, w + 4),
        height: h + 2,
        color: rgb(boxRgb.r, boxRgb.g, boxRgb.b),
      });
    }

    // 3. Structural divider rules & table lines
    for (const rule of rules) {
      const rc = hexToRgb01(rule.colorHex || '#CBD5E1');
      page.drawLine({
        start: {
          x: (rule.x1Pct / 100) * pageW,
          y: pageH - (rule.y1Pct / 100) * pageH,
        },
        end: {
          x: (rule.x2Pct / 100) * pageW,
          y: pageH - (rule.y2Pct / 100) * pageH,
        },
        thickness: rule.thicknessPt || 0.75,
        color: rgb(rc.r, rc.g, rc.b),
      });
    }

    // 4. Independently cropped base Images, Photos, Diagrams & Logos (non-stamp/signature drawn beneath text)
    const overlaySigStamps = enabledImages.filter(
      (r) => r.kind === 'signature' || r.kind === 'stamp',
    );
    const baseImages = enabledImages.filter(
      (r) => r.kind !== 'signature' && r.kind !== 'stamp',
    );
    for (const region of baseImages) {
      const cropped = await cropRegionFromImage(imgEl, region);
      if (!cropped) continue;
      const embedded = cropped.isPng
        ? await out.embedPng(cropped.bytes)
        : await out.embedJpg(cropped.bytes);

      const rx = (region.xPct / 100) * pageW;
      const rw = Math.max(10, (region.widthPct / 100) * pageW);
      const rh = Math.max(10, (region.heightPct / 100) * pageH);
      const ry = Math.max(0, pageH - (region.yPct / 100) * pageH - rh);

      page.drawImage(embedded, {
        x: rx,
        y: ry,
        width: rw,
        height: rh,
      });
    }

    // 5. Real Native Vector Text (Latin) + Crisp 4x HarfBuzz Visual Glyphs paired with Invisible Type0 Unicode Text (Indic/World)
    for (const blk of textBlocks) {
      const x = (blk.xPct / 100) * pageW;
      const w = Math.max(20, (blk.widthPct / 100) * pageW);
      const h = Math.max(10, (blk.heightPct / 100) * pageH);
      const topFromTopPt = (blk.yPct / 100) * pageH;
      const align = blk.align || 'left';
      const ink = hexToRgb01(blk.colorHex || '#111827');
      const isUnicode = hasNonWinAnsiChars(blk.text);

      let fz = Math.max(7, Math.min(36, blk.fontSizePt || 11));

      if (!isUnicode) {
        const font =
          blk.bold && blk.italic
            ? fontBoldItalic
            : blk.bold
              ? fontBold
              : blk.italic
                ? fontItalic
                : fontRegular;

        // Auto-fit fontSizePt cleanly so wrapped text fits inside the block height
        let lines = wrapWinAnsiText(blk.text, font, fz, w);
        if (lines.length * fz * 1.2 > h * 1.35 && fz > 7.5) {
          const shrink = Math.max(0.62, (h * 1.2) / Math.max(1, lines.length * fz * 1.2));
          fz = Math.max(7, Number((fz * shrink).toFixed(1)));
          lines = wrapWinAnsiText(blk.text, font, fz, w);
        }

        const lineHeight = fz * 1.22;
        lines.forEach((ln, idx) => {
          if (!ln) return;
          const lineW = font.widthOfTextAtSize(ln, fz);
          let drawX = x;
          if (align === 'center') {
            drawX = x + Math.max(0, (w - lineW) / 2);
          } else if (align === 'right') {
            drawX = x + Math.max(0, w - lineW);
          }
          const baselineY = pageH - topFromTopPt - fz * 0.88 - idx * lineHeight;
          if (baselineY < 4) return;

          page.drawText(ln, {
            x: drawX,
            y: baselineY,
            size: fz,
            font,
            color: rgb(ink.r, ink.g, ink.b),
          });

          if (blk.underline && lineW > 1) {
            page.drawLine({
              start: { x: drawX, y: baselineY - Math.max(1.2, fz * 0.14) },
              end: { x: drawX + lineW, y: baselineY - Math.max(1.2, fz * 0.14) },
              thickness: Math.max(0.6, fz * 0.06),
              color: rgb(ink.r, ink.g, ink.b),
            });
          }
        });
      } else {
        // Indic / Multilingual Unicode block:
        // (a) Crisp HarfBuzz visual rendering tagged /DocFlowTextGlyph so image-detector ignores it
        // (b) Exact-coordinate invisible Type0 Unicode ToUnicode text layer for Read Aloud, Search, Edit & Convert
        let lines = wrapUnicodeText(blk.text, fz, Boolean(blk.bold), Boolean(blk.italic), w);
        if (lines.length * fz * 1.28 > h * 1.35 && fz > 7.5) {
          const shrink = Math.max(0.62, (h * 1.22) / Math.max(1, lines.length * fz * 1.28));
          fz = Math.max(7, Number((fz * shrink).toFixed(1)));
          lines = wrapUnicodeText(blk.text, fz, Boolean(blk.bold), Boolean(blk.italic), w);
        }

        const rendered = await renderUnicodeBlockVisualPng(
          lines,
          fz,
          Boolean(blk.bold),
          Boolean(blk.italic),
          Boolean(blk.underline),
          blk.colorHex || '#111827',
          align,
          w,
        );

        if (rendered) {
          const embeddedGlyphPng = await out.embedPng(rendered.bytes);
          const drawY = Math.max(2, pageH - topFromTopPt - rendered.heightPt);
          page.pushOperators(
            PDFOperator.of(PDFOperatorNames.BeginMarkedContent, [PDFName.of('DocFlowTextGlyph')]),
          );
          page.drawImage(embeddedGlyphPng, {
            x,
            y: drawY,
            width: Math.min(pageW - x, rendered.widthPt),
            height: rendered.heightPt,
          });
          page.pushOperators(endMarkedContent());

          // Invisible Unicode text layer aligned line-by-line right on top of the visual glyphs!
          lines.forEach((ln, idx) => {
            if (!ln.trim()) return;
            const baselineY =
              drawY + rendered.heightPt - rendered.firstBaselineFromTopPt - idx * rendered.lineHeightPt;
            if (baselineY < 4 || baselineY > pageH - 2) return;
            drawInvisibleUnicodeLine(page, unicodeFontKey, ln, x, baselineY, fz, w);
          });
        } else {
          // Headless fallback: still embed the invisible Unicode text layer
          lines.forEach((ln, idx) => {
            if (!ln.trim()) return;
            const baselineY = pageH - topFromTopPt - fz * 0.88 - idx * fz * 1.25;
            if (baselineY < 4) return;
            drawInvisibleUnicodeLine(page, unicodeFontKey, ln, x, baselineY, fz, w);
          });
        }
      }
    }

    // 6. Floating Stamps & Handwritten Signatures drawn LAST ON TOP OF tables, rules & text (tagged /DocFlowSignature)
    for (const region of overlaySigStamps) {
      const cropped = await cropRegionFromImage(imgEl, region);
      if (!cropped) continue;
      const embedded = cropped.isPng
        ? await out.embedPng(cropped.bytes)
        : await out.embedJpg(cropped.bytes);

      const rx = (region.xPct / 100) * pageW;
      const rw = Math.max(10, (region.widthPct / 100) * pageW);
      const rh = Math.max(10, (region.heightPct / 100) * pageH);
      const ry = Math.max(0, pageH - (region.yPct / 100) * pageH - rh);

      page.pushOperators(
        PDFOperator.of(PDFOperatorNames.BeginMarkedContent, [PDFName.of('DocFlowSignature')]),
      );
      page.drawImage(embedded, {
        x: rx,
        y: ry,
        width: rw,
        height: rh,
      });
      page.pushOperators(endMarkedContent());
    }
  }

  // Save with PDF 2.0 compatibility
  const rawBytes = await out.save({ useObjectStreams: true });
  return rawBytes;
}
