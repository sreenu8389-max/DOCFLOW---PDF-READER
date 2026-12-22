import {
  PDFCheckBox,
  PDFDocument,
  PDFDropdown,
  PDFOptionList,
  PDFRadioGroup,
  PDFTextField,
  StandardFonts,
  rgb,
} from 'pdf-lib';
import {
  destroyPdfProxy,
  loadPdfJsDocument,
  loadReadablePdfDocument,
  saveAsPdf20,
} from './pdfEngine';
import { drawUnicodeSafeLine } from './pdfUnicodeDraw';
import { hasNonWinAnsiChars } from './ocrLanguages';

// ============================================================================
// 1. PDF FORMS (Inspect, Fill, Create & Flatten ISO 32000 AcroForm Fields)
// ============================================================================
export type AcroFormFieldKind = 'text' | 'checkbox' | 'dropdown' | 'radio' | 'optionList' | 'other';

export interface InspectedFormField {
  name: string;
  kind: AcroFormFieldKind;
  value: string | boolean;
  options?: string[];
  readOnly: boolean;
  required: boolean;
}

export interface NewAcroFormFieldSpec {
  id: string;
  name: string;
  kind: 'text' | 'checkbox' | 'dropdown' | 'signature';
  pageNumber: number; // 1-based
  x: number; // PDF points from left
  y: number; // PDF points from top (converted cleanly to PDF bottom-left)
  width: number; // PDF points
  height: number; // PDF points
  defaultValue?: string;
  checked?: boolean;
  options?: string[]; // for dropdown
}

export async function inspectPdfFormFields(
  bytes: Uint8Array,
  password = '',
): Promise<{ pageCount: number; fields: InspectedFormField[] }> {
  const pdfDoc = await loadReadablePdfDocument(bytes, password);
  const pageCount = pdfDoc.getPageCount();
  const fields: InspectedFormField[] = [];

  try {
    const form = pdfDoc.getForm();
    for (const f of form.getFields()) {
      const name = f.getName();
      const readOnly = f.isReadOnly();
      const required = f.isRequired();

      if (f instanceof PDFTextField) {
        fields.push({
          name,
          kind: 'text',
          value: f.getText() || '',
          readOnly,
          required,
        });
      } else if (f instanceof PDFCheckBox) {
        fields.push({
          name,
          kind: 'checkbox',
          value: f.isChecked(),
          readOnly,
          required,
        });
      } else if (f instanceof PDFDropdown) {
        fields.push({
          name,
          kind: 'dropdown',
          value: f.getSelected()[0] || '',
          options: f.getOptions(),
          readOnly,
          required,
        });
      } else if (f instanceof PDFRadioGroup) {
        fields.push({
          name,
          kind: 'radio',
          value: f.getSelected() || '',
          options: f.getOptions(),
          readOnly,
          required,
        });
      } else if (f instanceof PDFOptionList) {
        fields.push({
          name,
          kind: 'optionList',
          value: f.getSelected()[0] || '',
          options: f.getOptions(),
          readOnly,
          required,
        });
      } else {
        fields.push({
          name,
          kind: 'other',
          value: '',
          readOnly,
          required,
        });
      }
    }
  } catch {
    // PDF has no AcroForm dictionary yet
  }

  return { pageCount, fields };
}

export async function fillAndCreatePdfForm(
  bytes: Uint8Array,
  options: {
    updates: Record<string, string | boolean>;
    newFields?: NewAcroFormFieldSpec[];
    flatten?: boolean;
    password?: string;
  },
): Promise<{ bytes: Uint8Array; fieldCount: number }> {
  const pdfDoc = await loadReadablePdfDocument(bytes, options.password || '');
  const form = pdfDoc.getForm();
  const pages = pdfDoc.getPages();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // Track any non-WinAnsi Unicode text fields so we draw crisp 4x-DPI HarfBuzz overlays
  // and never fail pdf-lib's WinAnsi Helvetica appearance generation.
  const unicodeOverlays: Array<{
    page: (typeof pages)[number];
    x: number;
    y: number;
    width: number;
    height: number;
    text: string;
  }> = [];

  // 1. Apply updates to existing AcroForm fields
  for (const [name, val] of Object.entries(options.updates || {})) {
    try {
      const field = form.getField(name);
      if (field instanceof PDFTextField) {
        const textVal = String(val ?? '');
        if (hasNonWinAnsiChars(textVal)) {
          // Record widget geometry to draw crisp Unicode text & keep AcroForm valid
          for (const widget of field.acroField.getWidgets()) {
            const rect = widget.getRectangle();
            const pageRef = widget.P();
            const targetPage =
              pages.find((p) => p.ref === pageRef) || pages[0];
            if (targetPage && rect.width > 0 && rect.height > 0) {
              unicodeOverlays.push({
                page: targetPage,
                x: rect.x,
                y: rect.y,
                width: rect.width,
                height: rect.height,
                text: textVal,
              });
            }
          }
          field.setText('');
        } else {
          field.setText(textVal);
        }
      } else if (field instanceof PDFCheckBox) {
        if (Boolean(val)) field.check();
        else field.uncheck();
      } else if (field instanceof PDFDropdown) {
        const s = String(val ?? '');
        if (s && !hasNonWinAnsiChars(s)) field.select(s);
      } else if (field instanceof PDFRadioGroup) {
        const s = String(val ?? '');
        if (s && !hasNonWinAnsiChars(s)) field.select(s);
      } else if (field instanceof PDFOptionList) {
        const s = String(val ?? '');
        if (s && !hasNonWinAnsiChars(s)) field.select(s);
      }
    } catch {
      // Skip field if removed or invalid
    }
  }

  // 2. Create brand-new interactive AcroForm fields
  const existingNames = new Set(form.getFields().map((f) => f.getName()));
  for (const spec of options.newFields || []) {
    const safePageNum = Number.isFinite(spec.pageNumber) ? spec.pageNumber : 1;
    const pageIdx = Math.max(0, Math.min(pages.length - 1, safePageNum - 1));
    const page = pages[pageIdx];
    const crop = page.getCropBox();

    let uniqueName = (spec.name || 'Field').trim() || 'Field';
    let counter = 2;
    while (existingNames.has(uniqueName)) {
      uniqueName = `${spec.name.trim() || 'Field'}_${counter++}`;
    }
    existingNames.add(uniqueName);

    const w = Math.max(14, Math.min(crop.width - 20, spec.width || 160));
    const h = Math.max(14, Math.min(crop.height - 20, spec.height || 24));
    const pdfX = Math.max(crop.x + 4, Math.min(crop.x + crop.width - w - 4, crop.x + spec.x));
    const pdfY = Math.max(
      crop.y + 4,
      Math.min(crop.y + crop.height - h - 4, crop.y + crop.height - spec.y - h),
    );

    if (spec.kind === 'checkbox') {
      const cb = form.createCheckBox(uniqueName);
      cb.addToPage(page, {
        x: pdfX,
        y: pdfY,
        width: Math.min(w, h),
        height: Math.min(w, h),
        borderWidth: 1,
        borderColor: rgb(0.25, 0.35, 0.5),
        backgroundColor: rgb(0.97, 0.98, 1),
      });
      if (spec.checked) cb.check();
    } else if (spec.kind === 'dropdown') {
      const dd = form.createDropdown(uniqueName);
      const opts = (spec.options || ['Option 1', 'Option 2']).map((o) => o.trim()).filter(Boolean);
      dd.addOptions(opts.length > 0 ? opts : ['Option 1', 'Option 2']);
      if (spec.defaultValue && opts.includes(spec.defaultValue) && !hasNonWinAnsiChars(spec.defaultValue)) {
        dd.select(spec.defaultValue);
      }
      dd.addToPage(page, {
        x: pdfX,
        y: pdfY,
        width: w,
        height: h,
        borderWidth: 1,
        borderColor: rgb(0.25, 0.35, 0.5),
        backgroundColor: rgb(0.97, 0.98, 1),
      });
    } else {
      const tf = form.createTextField(uniqueName);
      const defVal = spec.defaultValue || '';
      if (defVal && hasNonWinAnsiChars(defVal)) {
        unicodeOverlays.push({
          page,
          x: pdfX,
          y: pdfY,
          width: w,
          height: h,
          text: defVal,
        });
      } else if (defVal) {
        tf.setText(defVal);
      } else if (spec.kind === 'signature') {
        tf.setText('');
      }
      tf.addToPage(page, {
        x: pdfX,
        y: pdfY,
        width: w,
        height: h,
        borderWidth: 1,
        borderColor: spec.kind === 'signature' ? rgb(0.15, 0.35, 0.72) : rgb(0.25, 0.35, 0.5),
        backgroundColor: spec.kind === 'signature' ? rgb(0.94, 0.97, 1) : rgb(0.98, 0.99, 1),
      });
      if (spec.kind === 'signature') {
        page.drawText('Sign here:', {
          x: pdfX,
          y: pdfY + h + 3,
          size: 8,
          font,
          color: rgb(0.25, 0.35, 0.55),
        });
      }
    }
  }

  try {
    form.updateFieldAppearances(font);
  } catch {
    // Continue even if a legacy font lacks an appearance glyph
  }

  const fieldCount = form.getFields().length;
  if (options.flatten) {
    form.flatten();
  }

  // Render crisp 4x-DPI Unicode text into any fields containing non-Latin scripts
  for (const ov of unicodeOverlays) {
    const fontSize = Math.max(8, Math.min(13, ov.height * 0.58));
    await drawUnicodeSafeLine(pdfDoc, ov.page, ov.text, {
      x: ov.x + 4,
      y: ov.y + (ov.height - fontSize * 0.75) / 2,
      maxWidth: Math.max(10, ov.width - 8),
      size: fontSize,
      font,
      color: { r: 0.08, g: 0.12, b: 0.2 },
      align: 'auto',
    });
  }

  const outBytes = options.flatten
    ? await saveAsPdf20(pdfDoc)
    : await pdfDoc.save({ useObjectStreams: true });

  return { bytes: outBytes, fieldCount };
}

// ============================================================================
// 2. COMPARE PDF (Side-by-Side Visual Pixel Diff + LCS Structured Text Diff)
// ============================================================================
export interface DiffLine {
  kind: 'same' | 'added' | 'removed';
  text: string;
}

export interface PageComparisonResult {
  pageNumber: number;
  status: 'identical' | 'modified' | 'only-in-a' | 'only-in-b';
  addedLines: number;
  removedLines: number;
  diffLines: DiffLine[];
  pixelDiffPercent?: number;
  previewADataUrl?: string;
  previewBDataUrl?: string;
  diffOverlayDataUrl?: string;
}

export interface PdfComparisonReport {
  totalPagesCompared: number;
  pagesA: number;
  pagesB: number;
  identicalPages: number;
  modifiedPages: number;
  totalAddedLines: number;
  totalRemovedLines: number;
  pages: PageComparisonResult[];
}

function computeLineDiff(linesA: string[], linesB: string[]): DiffLine[] {
  // Guard LCS memory for huge pages by capping exact DP at 400 lines, falling back to set diff above
  if (linesA.length * linesB.length > 160_000) {
    const setA = new Set(linesA);
    const setB = new Set(linesB);
    const result: DiffLine[] = [];
    for (const l of linesA) {
      result.push({ kind: setB.has(l) ? 'same' : 'removed', text: l });
    }
    for (const l of linesB) {
      if (!setA.has(l)) result.push({ kind: 'added', text: l });
    }
    return result;
  }

  const m = linesA.length;
  const n = linesB.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (linesA[i] === linesB[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (linesA[i] === linesB[j]) {
      out.push({ kind: 'same', text: linesA[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ kind: 'removed', text: linesA[i] });
      i++;
    } else {
      out.push({ kind: 'added', text: linesB[j] });
      j++;
    }
  }
  while (i < m) out.push({ kind: 'removed', text: linesA[i++] });
  while (j < n) out.push({ kind: 'added', text: linesB[j++] });
  return out;
}

async function extractNormalizedPageLines(
  proxy: Awaited<ReturnType<typeof loadPdfJsDocument>>,
  pageNumber: number,
): Promise<string[]> {
  const page = await proxy.getPage(pageNumber);
  try {
    const tc = await page.getTextContent();
    const rows: Array<{ y: number; x: number; str: string }> = [];
    for (const item of tc.items) {
      if (!('str' in item) || !item.str.trim()) continue;
      rows.push({
        y: Math.round(item.transform[5] / 4) * 4,
        x: item.transform[4],
        str: item.str.trim(),
      });
    }
    rows.sort((a, b) => (a.y !== b.y ? b.y - a.y : a.x - b.x));
    const lines: string[] = [];
    let currentY: number | null = null;
    let buf: string[] = [];
    for (const r of rows) {
      if (currentY !== null && Math.abs(r.y - currentY) > 6) {
        if (buf.length) lines.push(buf.join(' ').replace(/\s+/g, ' ').trim());
        buf = [r.str];
        currentY = r.y;
      } else {
        buf.push(r.str);
        currentY = currentY ?? r.y;
      }
    }
    if (buf.length) lines.push(buf.join(' ').replace(/\s+/g, ' ').trim());
    return lines;
  } finally {
    page.cleanup();
  }
}

async function renderVisualPageDiff(
  proxyA: Awaited<ReturnType<typeof loadPdfJsDocument>>,
  proxyB: Awaited<ReturnType<typeof loadPdfJsDocument>>,
  pageNumber: number,
): Promise<{
  pixelDiffPercent: number;
  previewADataUrl: string;
  previewBDataUrl: string;
  diffOverlayDataUrl: string;
} | null> {
  if (typeof document === 'undefined' || typeof HTMLCanvasElement === 'undefined') {
    return null;
  }

  const pageA = await proxyA.getPage(pageNumber);
  const pageB = await proxyB.getPage(pageNumber);
  const canvasA = document.createElement('canvas');
  const canvasB = document.createElement('canvas');
  const canvasDiff = document.createElement('canvas');

  try {
    const vpA1 = pageA.getViewport({ scale: 1 });
    const vpB1 = pageB.getViewport({ scale: 1 });
    const targetW = 680;
    const scaleA = Math.min(1.35, targetW / Math.max(1, vpA1.width));
    const scaleB = Math.min(1.35, targetW / Math.max(1, vpB1.width));

    const vpA = pageA.getViewport({ scale: scaleA });
    const vpB = pageB.getViewport({ scale: scaleB });
    const w = Math.max(1, Math.round(Math.max(vpA.width, vpB.width)));
    const h = Math.max(1, Math.round(Math.max(vpA.height, vpB.height)));

    canvasA.width = w;
    canvasA.height = h;
    canvasB.width = w;
    canvasB.height = h;
    canvasDiff.width = w;
    canvasDiff.height = h;

    const ctxA = canvasA.getContext('2d', { willReadFrequently: true });
    const ctxB = canvasB.getContext('2d', { willReadFrequently: true });
    const ctxD = canvasDiff.getContext('2d');
    if (!ctxA || !ctxB || !ctxD) return null;

    ctxA.fillStyle = '#FFFFFF';
    ctxA.fillRect(0, 0, w, h);
    await pageA.render({ canvasContext: ctxA, viewport: vpA, canvas: canvasA }).promise;

    ctxB.fillStyle = '#FFFFFF';
    ctxB.fillRect(0, 0, w, h);
    await pageB.render({ canvasContext: ctxB, viewport: vpB, canvas: canvasB }).promise;

    const imgA = ctxA.getImageData(0, 0, w, h).data;
    const imgB = ctxB.getImageData(0, 0, w, h).data;
    const diffImg = ctxD.createImageData(w, h);
    const out = diffImg.data;

    let diffPixels = 0;
    const totalPixels = w * h;

    for (let idx = 0; idx < imgA.length; idx += 4) {
      const dr = Math.abs(imgA[idx] - imgB[idx]);
      const dg = Math.abs(imgA[idx + 1] - imgB[idx + 1]);
      const db = Math.abs(imgA[idx + 2] - imgB[idx + 2]);
      if (dr + dg + db > 38) {
        diffPixels++;
        // Highlight visual differences in vivid crimson/magenta
        out[idx] = 225;
        out[idx + 1] = 29;
        out[idx + 2] = 72;
        out[idx + 3] = 255;
      } else {
        // Muted grayscale background of Document B for spatial context
        const lum = Math.round(imgB[idx] * 0.299 + imgB[idx + 1] * 0.587 + imgB[idx + 2] * 0.114);
        const soft = Math.min(255, Math.round(lum * 0.6 + 102));
        out[idx] = soft;
        out[idx + 1] = soft;
        out[idx + 2] = soft;
        out[idx + 3] = 255;
      }
    }

    ctxD.putImageData(diffImg, 0, 0);

    return {
      pixelDiffPercent: Number(((diffPixels / Math.max(1, totalPixels)) * 100).toFixed(2)),
      previewADataUrl: canvasA.toDataURL('image/jpeg', 0.82),
      previewBDataUrl: canvasB.toDataURL('image/jpeg', 0.82),
      diffOverlayDataUrl: canvasDiff.toDataURL('image/jpeg', 0.85),
    };
  } finally {
    canvasA.width = 0;
    canvasA.height = 0;
    canvasB.width = 0;
    canvasB.height = 0;
    canvasDiff.width = 0;
    canvasDiff.height = 0;
    pageA.cleanup();
    pageB.cleanup();
  }
}

export async function comparePdfDocuments(
  bytesA: Uint8Array,
  bytesB: Uint8Array,
  options: {
    includeVisualDiff?: boolean;
    maxPages?: number;
    passwordA?: string;
    passwordB?: string;
    onProgress?: (page: number, total: number) => void;
  } = {},
): Promise<PdfComparisonReport> {
  const proxyA = await loadPdfJsDocument(bytesA, options.passwordA || '');
  const proxyB = await loadPdfJsDocument(bytesB, options.passwordB || '');

  try {
    const pagesA = proxyA.numPages;
    const pagesB = proxyB.numPages;
    const maxTotal = Math.min(options.maxPages ?? 40, Math.max(pagesA, pagesB));
    const pages: PageComparisonResult[] = [];

    let identicalPages = 0;
    let modifiedPages = 0;
    let totalAddedLines = 0;
    let totalRemovedLines = 0;

    for (let p = 1; p <= maxTotal; p++) {
      options.onProgress?.(p, maxTotal);
      const hasA = p <= pagesA;
      const hasB = p <= pagesB;

      if (hasA && !hasB) {
        const linesA = await extractNormalizedPageLines(proxyA, p);
        totalRemovedLines += linesA.length;
        modifiedPages++;
        pages.push({
          pageNumber: p,
          status: 'only-in-a',
          addedLines: 0,
          removedLines: linesA.length,
          diffLines: linesA.map((text) => ({ kind: 'removed', text })),
        });
        continue;
      }

      if (!hasA && hasB) {
        const linesB = await extractNormalizedPageLines(proxyB, p);
        totalAddedLines += linesB.length;
        modifiedPages++;
        pages.push({
          pageNumber: p,
          status: 'only-in-b',
          addedLines: linesB.length,
          removedLines: 0,
          diffLines: linesB.map((text) => ({ kind: 'added', text })),
        });
        continue;
      }

      const [linesA, linesB] = await Promise.all([
        extractNormalizedPageLines(proxyA, p),
        extractNormalizedPageLines(proxyB, p),
      ]);
      const diffLines = computeLineDiff(linesA, linesB);
      const addedLines = diffLines.filter((d) => d.kind === 'added').length;
      const removedLines = diffLines.filter((d) => d.kind === 'removed').length;

      const visual = options.includeVisualDiff !== false
        ? await renderVisualPageDiff(proxyA, proxyB, p)
        : null;

      const isIdentical =
        addedLines === 0 &&
        removedLines === 0 &&
        (visual === null || visual.pixelDiffPercent < 0.08);

      if (isIdentical) identicalPages++;
      else modifiedPages++;

      totalAddedLines += addedLines;
      totalRemovedLines += removedLines;

      pages.push({
        pageNumber: p,
        status: isIdentical ? 'identical' : 'modified',
        addedLines,
        removedLines,
        diffLines,
        pixelDiffPercent: visual?.pixelDiffPercent,
        previewADataUrl: visual?.previewADataUrl,
        previewBDataUrl: visual?.previewBDataUrl,
        diffOverlayDataUrl: visual?.diffOverlayDataUrl,
      });
    }

    return {
      totalPagesCompared: maxTotal,
      pagesA,
      pagesB,
      identicalPages,
      modifiedPages,
      totalAddedLines,
      totalRemovedLines,
      pages,
    };
  } finally {
    await Promise.all([destroyPdfProxy(proxyA), destroyPdfProxy(proxyB)]);
  }
}

export async function buildComparisonReportPdf(
  report: PdfComparisonReport,
  titleA: string,
  titleB: string,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageW = 595.28;
  const pageH = 841.89;
  const margin = 44;
  const contentW = pageW - margin * 2;
  let page = pdfDoc.addPage([pageW, pageH]);
  let y = pageH - margin;

  const ensure = (h: number) => {
    if (y - h < margin) {
      page = pdfDoc.addPage([pageW, pageH]);
      y = pageH - margin;
    }
  };

  await drawUnicodeSafeLine(pdfDoc, page, 'PDF Comparison Report', {
    x: margin,
    y: y - 18,
    maxWidth: contentW,
    size: 18,
    font: fontBold,
    color: { r: 0.08, g: 0.14, b: 0.25 },
    bold: true,
  });
  y -= 32;

  const metaLines = [
    `Original (A): ${titleA} (${report.pagesA} pages)`,
    `Revised  (B): ${titleB} (${report.pagesB} pages)`,
    `Summary: ${report.identicalPages} identical page(s), ${report.modifiedPages} changed page(s), +${report.totalAddedLines} added line(s), -${report.totalRemovedLines} removed line(s)`,
  ];
  for (const ml of metaLines) {
    await drawUnicodeSafeLine(pdfDoc, page, ml, {
      x: margin,
      y,
      maxWidth: contentW,
      size: 10,
      font: fontRegular,
      color: { r: 0.22, g: 0.28, b: 0.38 },
    });
    y -= 15;
  }
  y -= 10;

  for (const p of report.pages) {
    ensure(40);
    const statusLabel =
      p.status === 'identical'
        ? 'IDENTICAL'
        : p.status === 'only-in-a'
          ? 'REMOVED PAGE'
          : p.status === 'only-in-b'
            ? 'ADDED PAGE'
            : `MODIFIED (+${p.addedLines} / -${p.removedLines}${p.pixelDiffPercent !== undefined ? ` / ${p.pixelDiffPercent}% visual delta` : ''})`;

    await drawUnicodeSafeLine(pdfDoc, page, `Page ${p.pageNumber} — ${statusLabel}`, {
      x: margin,
      y,
      maxWidth: contentW,
      size: 11.5,
      font: fontBold,
      color: p.status === 'identical' ? { r: 0.09, g: 0.52, b: 0.25 } : { r: 0.75, g: 0.14, b: 0.24 },
      bold: true,
    });
    y -= 16;

    const changedOnly = p.diffLines.filter((d) => d.kind !== 'same').slice(0, 40);
    for (const d of changedOnly) {
      ensure(14);
      const prefix = d.kind === 'added' ? '+ ' : '- ';
      const lineText = `${prefix}${d.text}`.slice(0, 120);
      await drawUnicodeSafeLine(pdfDoc, page, lineText, {
        x: margin + 10,
        y,
        maxWidth: contentW - 10,
        size: 9,
        font: fontRegular,
        color: d.kind === 'added' ? { r: 0.09, g: 0.48, b: 0.22 } : { r: 0.75, g: 0.14, b: 0.24 },
        align: 'auto',
      });
      y -= 13.5;
    }
    y -= 8;
  }

  return saveAsPdf20(pdfDoc, { title: `Comparison Report — ${titleA} vs ${titleB}` });
}
