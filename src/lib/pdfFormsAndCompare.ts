import {
  PDFCheckBox,
  PDFDict,
  PDFDocument,
  PDFDropdown,
  PDFFont,
  PDFName,
  PDFNumber,
  PDFOptionList,
  PDFRadioGroup,
  PDFString,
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
import { hexToRgb01 } from './pdfCoreTools';

// ============================================================================
// 1. PDF FORMS (Inspect, Fill, Direct Edit, Visual Builder & Flatten AcroForm)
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

export interface DetectedPdfTextLine {
  id: string;
  pageNumber: number;
  x: number; // PDF pt from left
  y: number; // PDF pt from top
  width: number; // PDF pt
  height: number; // PDF pt
  fontSize: number;
  text: string;
}

export interface DirectTextEditSpec {
  id: string;
  pageNumber: number; // 1-based
  x: number; // PDF pt from left
  y: number; // PDF pt from top
  width: number;
  height: number;
  originalText?: string;
  newText: string;
  fontSize: number;
  colorHex: string;
  bold?: boolean;
  coverBackground: boolean;
}

export interface OmrItemRelativePosition {
  label: string;
  dx: number; // PDF pt offset from field.x
  dy: number; // PDF pt offset from field.y
}

export type AcroFormFontFamily =
  | 'Helvetica'
  | 'Helvetica-Bold'
  | 'Times-Roman'
  | 'Times-Bold'
  | 'Courier'
  | 'Courier-Bold';

export type AcroFormTextAlign = 'left' | 'center' | 'right';

export interface AcroFormTextFormatOptions {
  fontFamily?: AcroFormFontFamily;
  fontSize?: number; // Explicit pt size (6–36, default 10; never 0 auto-giant)
  textColorHex?: string; // Hex color e.g. '#0f172a'
  textAlign?: AcroFormTextAlign;
}

export interface NewAcroFormFieldSpec {
  id: string;
  name: string;
  kind: 'text' | 'textarea' | 'checkbox' | 'dropdown' | 'signature' | 'date' | 'omr';
  pageNumber: number; // 1-based
  x: number; // PDF points from left
  y: number; // PDF points from top (converted cleanly to PDF bottom-left)
  width: number; // PDF points
  height: number; // PDF points
  defaultValue?: string;
  placeholder?: string;
  checked?: boolean;
  required?: boolean;
  fontFamily?: AcroFormFontFamily;
  fontSize?: number;
  textColorHex?: string;
  textAlign?: AcroFormTextAlign;
  maxWords?: number; // For descriptive multiline text boxes
  disablePaste?: boolean; // Optional: block paste/drop so field must be typed manually
  options?: string[]; // For dropdown or OMR bubbles (e.g. ['A', 'B', 'C', 'D'])
  coverRects?: Array<{ x: number; y: number; width: number; height: number }>; // Masks converted source lines
  // OMR Sheet MCQ Bubble options
  omrLayout?: 'horizontal' | 'vertical';
  omrMultiSelect?: boolean; // false = single answer (PDFRadioGroup), true = multi-select (PDFCheckBox bubbles)
  omrBubbleSize?: number; // Bubble diameter in PDF pt (default 16)
  omrBubbleGap?: number; // Spacing between bubbles in PDF pt (default 14)
  omrShowQuestionLabel?: boolean;
  omrQuestionLabel?: string; // e.g. "Q1."
  omrColorHex?: string; // e.g. "#0f172a" or "#be123c"
  omrSelectedOptions?: string[]; // Multi-select pre-checked options
  omrItemPositions?: OmrItemRelativePosition[]; // Exact offsets when aligned to detected PDF MCQ lines
}

export interface ComputedOmrBubble {
  index: number;
  option: string;
  bubbleCode: string; // Short 1-3 char label drawn inside the circle (e.g. A, B, C, D, 1, T)
  x: number; // Absolute PDF pt from left
  y: number; // Absolute PDF pt from top
  size: number; // Diameter in PDF pt
}

export function getOmrBubbleCode(option: string, index: number): string {
  const trimmed = (option || '').trim();
  if (trimmed.length >= 1 && trimmed.length <= 3) return trimmed;
  // Detect leading "A)" / "(B)" / "1."
  const lead = trimmed.match(/^\(?([A-Za-z0-9]{1,2})[.):\]]/);
  if (lead) return lead[1].toUpperCase();
  if (/^true$/i.test(trimmed)) return 'T';
  if (/^false$/i.test(trimmed)) return 'F';
  if (/^yes$/i.test(trimmed)) return 'Y';
  if (/^no$/i.test(trimmed)) return 'N';
  return String.fromCharCode(65 + (index % 26));
}

export function computeOmrPrefixWidth(spec: Pick<NewAcroFormFieldSpec, 'omrShowQuestionLabel' | 'omrQuestionLabel'>): number {
  if (!spec.omrShowQuestionLabel) return 0;
  const label = (spec.omrQuestionLabel || '').trim();
  if (!label) return 0;
  return Math.max(22, Math.round(label.length * 6.2 + 8));
}

export function computeOmrBoundingBox(
  spec: Pick<
    NewAcroFormFieldSpec,
    'options' | 'omrLayout' | 'omrBubbleSize' | 'omrBubbleGap' | 'omrShowQuestionLabel' | 'omrQuestionLabel' | 'omrItemPositions'
  >,
): { width: number; height: number } {
  const size = Math.max(11, Math.min(30, spec.omrBubbleSize ?? 16));
  const gap = Math.max(4, Math.min(80, spec.omrBubbleGap ?? 14));
  const opts = spec.options && spec.options.length > 0 ? spec.options : ['A', 'B', 'C', 'D'];
  const prefixW = computeOmrPrefixWidth(spec);

  if (spec.omrItemPositions && spec.omrItemPositions.length > 0) {
    const maxX = Math.max(...spec.omrItemPositions.map((p) => p.dx + size));
    const maxY = Math.max(...spec.omrItemPositions.map((p) => p.dy + size));
    return {
      width: Math.max(size + 6, Math.round(maxX + 4)),
      height: Math.max(size + 6, Math.round(maxY + 4)),
    };
  }

  if (spec.omrLayout === 'vertical') {
    return {
      width: Math.max(size + 8, Math.round(prefixW + size + 8)),
      height: Math.max(size + 6, Math.round(opts.length * size + Math.max(0, opts.length - 1) * gap + 6)),
    };
  }

  return {
    width: Math.max(
      size + 8,
      Math.round(prefixW + opts.length * size + Math.max(0, opts.length - 1) * gap + 8),
    ),
    height: Math.max(22, Math.round(size + 6)),
  };
}

export function computeOmrBubbleLayout(spec: NewAcroFormFieldSpec): {
  bubbles: ComputedOmrBubble[];
  prefixWidth: number;
  size: number;
} {
  const size = Math.max(11, Math.min(30, spec.omrBubbleSize ?? 16));
  const gap = Math.max(4, Math.min(80, spec.omrBubbleGap ?? 14));
  const opts = (spec.options && spec.options.length > 0 ? spec.options : ['A', 'B', 'C', 'D'])
    .map((o) => o.trim())
    .filter(Boolean);
  const safeOpts = opts.length > 0 ? opts : ['A', 'B', 'C', 'D'];
  const prefixWidth = computeOmrPrefixWidth(spec);

  if (spec.omrItemPositions && spec.omrItemPositions.length > 0) {
    const bubbles: ComputedOmrBubble[] = safeOpts.map((option, idx) => {
      const pos = spec.omrItemPositions![idx] || {
        label: option,
        dx: 0,
        dy: idx * (size + gap),
      };
      return {
        index: idx,
        option,
        bubbleCode: getOmrBubbleCode(option, idx),
        x: spec.x + pos.dx,
        y: spec.y + pos.dy,
        size,
      };
    });
    return { bubbles, prefixWidth: 0, size };
  }

  const isVertical = spec.omrLayout === 'vertical';
  const startY = isVertical ? spec.y + 3 : spec.y + Math.max(0, (spec.height - size) / 2);
  const startX = spec.x + prefixWidth + 2;

  const bubbles: ComputedOmrBubble[] = safeOpts.map((option, idx) => ({
    index: idx,
    option,
    bubbleCode: getOmrBubbleCode(option, idx),
    x: isVertical ? startX : startX + idx * (size + gap),
    y: isVertical ? startY + idx * (size + gap) : startY,
    size,
  }));

  return { bubbles, prefixWidth, size };
}

function createOmrBubbleAppearanceStream(
  pdfDoc: PDFDocument,
  size: number,
  label: string,
  fontBold: PDFFont,
  color: { r: number; g: number; b: number },
  filled: boolean,
) {
  const cx = size / 2;
  const cy = size / 2;
  const radius = Math.max(3, size / 2 - 1.15);
  const k = radius * 0.55228475;
  const fmt = (n: number) => n.toFixed(3);

  const circlePath = [
    `${fmt(cx + radius)} ${fmt(cy)} m`,
    `${fmt(cx + radius)} ${fmt(cy + k)} ${fmt(cx + k)} ${fmt(cy + radius)} ${fmt(cx)} ${fmt(cy + radius)} c`,
    `${fmt(cx - k)} ${fmt(cy + radius)} ${fmt(cx - radius)} ${fmt(cy + k)} ${fmt(cx - radius)} ${fmt(cy)} c`,
    `${fmt(cx - radius)} ${fmt(cy - k)} ${fmt(cx - k)} ${fmt(cy - radius)} ${fmt(cx)} ${fmt(cy - radius)} c`,
    `${fmt(cx + k)} ${fmt(cy - radius)} ${fmt(cx + radius)} ${fmt(cy - k)} ${fmt(cx + radius)} ${fmt(cy)} c`,
    'h',
  ].join('\n');

  const safeLabel = (label || '')
    .replace(/[^\x20-\x7E]/g, '')
    .slice(0, 3)
    .replace(/([()\\])/g, '\\$1');
  const fs = Math.max(
    5.5,
    Math.min(size * 0.54, safeLabel.length >= 2 ? size * 0.4 : size * 0.54),
  );
  let textW = safeLabel.length * fs * 0.6;
  try {
    textW = fontBold.widthOfTextAtSize(safeLabel, fs);
  } catch {
    // fallback estimated width
  }
  const tx = (size - textW) / 2;
  const ty = (size - fs * 0.72) / 2;

  const r = fmt(color.r);
  const g = fmt(color.g);
  const b = fmt(color.b);

  const ops: string[] = ['q'];
  if (filled) {
    ops.push(`${r} ${g} ${b} rg`);
    ops.push(`${r} ${g} ${b} RG`);
    ops.push('1.1 w');
    ops.push(circlePath);
    ops.push('B');
    if (safeLabel) {
      ops.push('BT');
      ops.push('1 1 1 rg');
      ops.push(`/F1 ${fmt(fs)} Tf`);
      ops.push(`${fmt(tx)} ${fmt(ty)} Td`);
      ops.push(`(${safeLabel}) Tj`);
      ops.push('ET');
    }
  } else {
    ops.push('1 1 1 rg');
    ops.push(`${r} ${g} ${b} RG`);
    ops.push('1.15 w');
    ops.push(circlePath);
    ops.push('B');
    if (safeLabel) {
      ops.push('BT');
      ops.push(`${r} ${g} ${b} rg`);
      ops.push(`/F1 ${fmt(fs)} Tf`);
      ops.push(`${fmt(tx)} ${fmt(ty)} Td`);
      ops.push(`(${safeLabel}) Tj`);
      ops.push('ET');
    }
  }
  ops.push('Q');

  const stream = pdfDoc.context.stream(ops.join('\n'), {
    Type: 'XObject',
    Subtype: 'Form',
    FormType: 1,
    BBox: [0, 0, size, size],
    Resources: {
      Font: {
        F1: fontBold.ref,
      },
    },
  });
  return pdfDoc.context.register(stream);
}

/**
 * Extracts clickable text lines with PDF-point bounding boxes (top-left origin)
 * for direct text editing and "Select Lines -> Convert to Dropdown".
 */
export async function extractPageTextLinesForFormDesigner(
  bytes: Uint8Array,
  pageNumber: number,
  password = '',
): Promise<{ pageWidthPt: number; pageHeightPt: number; lines: DetectedPdfTextLine[] }> {
  const proxy = await loadPdfJsDocument(bytes, password);
  try {
    const safePage = Math.max(1, Math.min(proxy.numPages, pageNumber));
    const page = await proxy.getPage(safePage);
    try {
      const vp = page.getViewport({ scale: 1 });
      const tc = await page.getTextContent();

      interface RawRun {
        x: number;
        yTop: number;
        width: number;
        height: number;
        fontSize: number;
        str: string;
      }

      const runs: RawRun[] = [];
      for (const item of tc.items) {
        if (!('str' in item) || !item.str.trim()) continue;
        const tx = item.transform;
        const fontSize = Math.max(7, Math.min(48, Math.hypot(tx[0], tx[1]) || Math.abs(tx[3]) || 11));
        const x = tx[4];
        const baselineFromBottom = tx[5];
        const height = Math.max(fontSize * 1.15, (item.height || fontSize) * 1.05);
        const yTop = vp.height - baselineFromBottom - fontSize * 0.88;
        const width = Math.max(8, item.width || item.str.length * fontSize * 0.55);
        runs.push({ x, yTop, width, height, fontSize, str: item.str });
      }

      // Sort top-to-bottom then left-to-right
      runs.sort((a, b) => (Math.abs(a.yTop - b.yTop) > 4 ? a.yTop - b.yTop : a.x - b.x));

      const grouped: RawRun[][] = [];
      for (const run of runs) {
        let placed = false;
        for (let i = grouped.length - 1; i >= Math.max(0, grouped.length - 8); i--) {
          const line = grouped[i];
          const last = line[line.length - 1];
          const sameRow = Math.abs(run.yTop - last.yTop) <= Math.max(4.5, Math.min(run.fontSize, last.fontSize) * 0.55);
          const horizGap = run.x - (last.x + last.width);
          // Keep separate columns as independent clickable segments when gap > 2.2x font size
          if (sameRow && horizGap >= -8 && horizGap <= Math.max(24, last.fontSize * 2.4)) {
            line.push(run);
            placed = true;
            break;
          }
        }
        if (!placed) grouped.push([run]);
      }

      const lines: DetectedPdfTextLine[] = grouped
        .map((lineRuns, idx) => {
          lineRuns.sort((a, b) => a.x - b.x);
          let text = '';
          let minX = Infinity;
          let minY = Infinity;
          let maxX = -Infinity;
          let maxY = -Infinity;
          let maxFs = 10;
          for (let i = 0; i < lineRuns.length; i++) {
            const r = lineRuns[i];
            if (i > 0) {
              const prev = lineRuns[i - 1];
              const gap = r.x - (prev.x + prev.width);
              if (gap > r.fontSize * 0.18 && !text.endsWith(' ') && !r.str.startsWith(' ')) {
                text += ' ';
              }
            }
            text += r.str;
            minX = Math.min(minX, r.x);
            minY = Math.min(minY, r.yTop);
            maxX = Math.max(maxX, r.x + r.width);
            maxY = Math.max(maxY, r.yTop + r.height);
            maxFs = Math.max(maxFs, r.fontSize);
          }
          const clean = text.replace(/\s+/g, ' ').trim();
          return {
            id: `p${safePage}_l${idx}`,
            pageNumber: safePage,
            x: Math.max(0, Math.round(minX * 10) / 10),
            y: Math.max(0, Math.round(minY * 10) / 10),
            width: Math.max(12, Math.round((maxX - minX) * 10) / 10),
            height: Math.max(11, Math.round((maxY - minY) * 10) / 10),
            fontSize: Math.round(maxFs * 10) / 10,
            text: clean,
          };
        })
        .filter((l) => l.text.length > 0);

      return { pageWidthPt: vp.width, pageHeightPt: vp.height, lines };
    } finally {
      page.cleanup();
    }
  } finally {
    await destroyPdfProxy(proxy);
  }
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

const ACRO_FONT_META: Record<
  AcroFormFontFamily,
  { alias: string; stdFont: StandardFonts }
> = {
  Helvetica: { alias: 'Helv', stdFont: StandardFonts.Helvetica },
  'Helvetica-Bold': { alias: 'HelvB', stdFont: StandardFonts.HelveticaBold },
  'Times-Roman': { alias: 'TiRo', stdFont: StandardFonts.TimesRoman },
  'Times-Bold': { alias: 'TiBo', stdFont: StandardFonts.TimesRomanBold },
  Courier: { alias: 'Cour', stdFont: StandardFonts.Courier },
  'Courier-Bold': { alias: 'CourB', stdFont: StandardFonts.CourierBold },
};

function clampAcroFontSize(size?: number): number {
  if (typeof size !== 'number' || !Number.isFinite(size) || size <= 0) return 10;
  return Math.max(6, Math.min(36, Math.round(size * 10) / 10));
}

function buildAcroDefaultAppearanceString(
  fontFamily: AcroFormFontFamily,
  fontSize: number,
  colorHex: string,
): string {
  const alias = ACRO_FONT_META[fontFamily]?.alias || 'Helv';
  const fs = clampAcroFontSize(fontSize);
  const { r, g, b } = hexToRgb01(colorHex || '#0f172a');
  return `/${alias} ${fs} Tf ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg`;
}

function ensureAcroFormFontResources(
  pdfDoc: PDFDocument,
  form: ReturnType<PDFDocument['getForm']>,
  embeddedFonts: Record<AcroFormFontFamily, PDFFont>,
) {
  try {
    const acroDict = form.acroForm.dict;
    let drDict = acroDict.lookupMaybe(PDFName.of('DR'), PDFDict);
    if (!drDict) {
      drDict = pdfDoc.context.obj({});
      acroDict.set(PDFName.of('DR'), drDict);
    }
    let fontDict = drDict.lookupMaybe(PDFName.of('Font'), PDFDict);
    if (!fontDict) {
      fontDict = pdfDoc.context.obj({});
      drDict.set(PDFName.of('Font'), fontDict);
    }
    (Object.keys(ACRO_FONT_META) as AcroFormFontFamily[]).forEach((family) => {
      const alias = ACRO_FONT_META[family].alias;
      const f = embeddedFonts[family];
      if (f && f.ref) {
        fontDict!.set(PDFName.of(alias), f.ref);
      }
    });
    // Ensure AcroForm-level /DA also never falls back to 0 Tf (auto-giant)
    if (!acroDict.has(PDFName.of('DA'))) {
      acroDict.set(PDFName.of('DA'), PDFString.of('/Helv 10 Tf 0.059 0.090 0.165 rg'));
    }
  } catch {
    // Non-fatal fallback
  }
}

function applyAcroFieldTextFormat(
  field: PDFTextField | PDFDropdown | PDFOptionList,
  fmt: AcroFormTextFormatOptions,
  embeddedFonts: Record<AcroFormFontFamily, PDFFont>,
) {
  const family: AcroFormFontFamily =
    fmt.fontFamily && ACRO_FONT_META[fmt.fontFamily] ? fmt.fontFamily : 'Helvetica';
  const fs = clampAcroFontSize(fmt.fontSize);
  const colorHex = fmt.textColorHex || '#0f172a';
  const daStr = buildAcroDefaultAppearanceString(family, fs, colorHex);
  const matchedFont = embeddedFonts[family] || embeddedFonts.Helvetica;

  try {
    if (field instanceof PDFTextField || field instanceof PDFDropdown) {
      field.setFontSize(fs);
    }
  } catch {
    // Ignore if widget is not yet attached
  }

  try {
    field.acroField.dict.set(PDFName.of('DA'), PDFString.of(daStr));
    if (fmt.textAlign) {
      const q = fmt.textAlign === 'center' ? 1 : fmt.textAlign === 'right' ? 2 : 0;
      field.acroField.dict.set(PDFName.of('Q'), PDFNumber.of(q));
    }
    for (const widget of field.acroField.getWidgets()) {
      widget.dict.set(PDFName.of('DA'), PDFString.of(daStr));
      if (fmt.textAlign) {
        const q = fmt.textAlign === 'center' ? 1 : fmt.textAlign === 'right' ? 2 : 0;
        widget.dict.set(PDFName.of('Q'), PDFNumber.of(q));
      }
    }
  } catch {
    // Keep going
  }

  try {
    if (field instanceof PDFTextField || field instanceof PDFDropdown || field instanceof PDFOptionList) {
      field.defaultUpdateAppearances(matchedFont);
    }
  } catch {
    // Fallback if field has no widgets yet or non-WinAnsi characters
  }

  // Re-assert exact custom /DA (with color & alias) after defaultUpdateAppearances
  // because pdf-lib's defaultUpdateAppearances may rewrite /DA with its internal font name
  try {
    const postDa = buildAcroDefaultAppearanceString(family, fs, colorHex);
    field.acroField.dict.set(PDFName.of('DA'), PDFString.of(postDa));
    for (const widget of field.acroField.getWidgets()) {
      widget.dict.set(PDFName.of('DA'), PDFString.of(postDa));
    }
  } catch {
    // Ignore
  }
}

function applyTextFieldKeystrokeGuards(
  pdfDoc: PDFDocument,
  tf: PDFTextField,
  opts: {
    fieldName: string;
    kind?: NewAcroFormFieldSpec['kind'];
    placeholder?: string;
    maxWords?: number;
    disablePaste?: boolean;
  },
) {
  const { fieldName, kind, placeholder, maxWords, disablePaste } = opts;

  // Build informative /TU tooltip (also read reliably by DocFlow Standalone Readers & Web Viewer)
  const existingTuObj = tf.acroField.dict.lookupMaybe(PDFName.of('TU'), PDFString);
  const existingTu = existingTuObj ? existingTuObj.decodeText() : '';
  const tuParts: string[] = [];
  if (existingTu && !/paste disabled|manual typing only/i.test(existingTu)) {
    tuParts.push(existingTu);
  } else if (maxWords) {
    tuParts.push(`${fieldName} (Maximum ${maxWords} words)`);
  } else if (kind === 'date') {
    tuParts.push(`${fieldName} (YYYY-MM-DD)`);
  } else if (placeholder) {
    tuParts.push(placeholder);
  } else if (disablePaste) {
    tuParts.push(fieldName);
  }
  if (disablePaste) {
    tuParts.push('(Manual typing only — paste disabled)');
  }
  if (tuParts.length > 0) {
    tf.acroField.dict.set(PDFName.of('TU'), PDFString.of(tuParts.join(' ')));
  }

  // Build standards-compliant Acrobat JS Keystroke script (/AA -> /K)
  const jsParts: string[] = [];
  if (disablePaste) {
    // Manual typing enters 0 or 1 character per keystroke; pasting enters >1 chars
    jsParts.push(
      'if (event.change && event.change.length > 1) { app.beep(0); event.rc = false; }',
    );
  }
  if (maxWords && maxWords > 0) {
    jsParts.push(
      `if (event.rc !== false) { var v = AFMergeChange(event).trim(); var wc = v ? v.split(/\\s+/).length : 0; if (wc > ${maxWords}) { app.beep(0); event.rc = false; } }`,
    );
  }
  if (jsParts.length > 0) {
    try {
      const kAction = pdfDoc.context.obj({
        S: PDFName.of('JavaScript'),
        JS: PDFString.of(jsParts.join(' ')),
      });
      const aaDict = pdfDoc.context.obj({
        K: kAction,
      });
      tf.acroField.dict.set(PDFName.of('AA'), aaDict);
    } catch {
      // Safe fallback if viewer ignores AA dictionary
    }
  }
}

export async function fillAndCreatePdfForm(
  bytes: Uint8Array,
  options: {
    updates: Record<string, string | boolean>;
    newFields?: NewAcroFormFieldSpec[];
    textEdits?: DirectTextEditSpec[];
    flatten?: boolean;
    password?: string;
    formTextFormat?: AcroFormTextFormatOptions;
    disablePaste?: boolean;
  },
): Promise<{ bytes: Uint8Array; fieldCount: number; textEditCount: number }> {
  const pdfDoc = await loadReadablePdfDocument(bytes, options.password || '');
  const form = pdfDoc.getForm();
  const pages = pdfDoc.getPages();
  const [font, fontBold, timesRoman, timesBold, courier, courierBold] = await Promise.all([
    pdfDoc.embedFont(StandardFonts.Helvetica),
    pdfDoc.embedFont(StandardFonts.HelveticaBold),
    pdfDoc.embedFont(StandardFonts.TimesRoman),
    pdfDoc.embedFont(StandardFonts.TimesRomanBold),
    pdfDoc.embedFont(StandardFonts.Courier),
    pdfDoc.embedFont(StandardFonts.CourierBold),
  ]);
  const embeddedFonts: Record<AcroFormFontFamily, PDFFont> = {
    Helvetica: font,
    'Helvetica-Bold': fontBold,
    'Times-Roman': timesRoman,
    'Times-Bold': timesBold,
    Courier: courier,
    'Courier-Bold': courierBold,
  };
  ensureAcroFormFontResources(pdfDoc, form, embeddedFonts);

  // 0. Apply direct PDF text edits (in-place replacements & new static labels) first
  let textEditCount = 0;
  for (const edit of options.textEdits || []) {
    const safePageNum = Number.isFinite(edit.pageNumber) ? edit.pageNumber : 1;
    const pageIdx = Math.max(0, Math.min(pages.length - 1, safePageNum - 1));
    const page = pages[pageIdx];
    const crop = page.getCropBox();
    const w = Math.max(16, Math.min(crop.width - 8, edit.width || 160));
    const h = Math.max(12, Math.min(crop.height - 8, edit.height || 18));
    const pdfX = Math.max(crop.x + 2, Math.min(crop.x + crop.width - w - 2, crop.x + edit.x));
    const pdfY = Math.max(
      crop.y + 2,
      Math.min(crop.y + crop.height - h - 2, crop.y + crop.height - edit.y - h),
    );

    if (edit.coverBackground) {
      page.drawRectangle({
        x: Math.max(crop.x, pdfX - 2),
        y: Math.max(crop.y, pdfY - 2),
        width: Math.min(crop.width, w + 4),
        height: Math.min(crop.height, h + 4),
        color: rgb(1, 1, 1),
      });
    }

    const cleanText = (edit.newText || '').trim();
    if (cleanText) {
      const fs = Math.max(7, Math.min(40, edit.fontSize || 11));
      const color = hexToRgb01(edit.colorHex || '#0f172a');
      const lines = cleanText.split(/\r?\n/);
      let cursorY = pdfY + h - fs * 0.92;
      for (const line of lines) {
        if (line.trim()) {
          await drawUnicodeSafeLine(pdfDoc, page, line, {
            x: pdfX,
            y: Math.max(crop.y + 2, cursorY),
            maxWidth: Math.max(w, crop.x + crop.width - pdfX - 8),
            size: fs,
            font: edit.bold ? fontBold : font,
            color,
            bold: Boolean(edit.bold),
            align: 'auto',
          });
        }
        cursorY -= fs * 1.28;
      }
    }
    textEditCount++;
  }

  // Track any non-WinAnsi Unicode text fields so we draw crisp 4x-DPI HarfBuzz overlays
  // and never fail pdf-lib's WinAnsi Helvetica appearance generation.
  const unicodeOverlays: Array<{
    page: (typeof pages)[number];
    x: number;
    y: number;
    width: number;
    height: number;
    text: string;
    fontSize?: number;
    colorHex?: string;
  }> = [];

  // Track formatted text/dropdown fields so we preserve exact custom font/size/color
  const formattedFieldsQueue: Array<{
    field: PDFTextField | PDFDropdown | PDFOptionList;
    fmt: AcroFormTextFormatOptions;
  }> = [];

  // Track newly created checkbox/radio widgets without custom OMR streams
  const newlyCreatedBasicFields: Array<PDFCheckBox | PDFRadioGroup> = [];

  // 1. Apply updates to existing AcroForm fields
  const globalFmt = options.formTextFormat;
  const updatedFieldNames = new Set<string>();
  for (const [name, val] of Object.entries(options.updates || {})) {
    try {
      const field = form.getField(name);
      updatedFieldNames.add(name);
      if (field instanceof PDFTextField) {
        const textVal = String(val ?? '');
        const effectiveFmt: AcroFormTextFormatOptions = {
          fontFamily: globalFmt?.fontFamily || 'Helvetica',
          fontSize: clampAcroFontSize(globalFmt?.fontSize),
          textColorHex: globalFmt?.textColorHex || '#0f172a',
          textAlign: globalFmt?.textAlign,
        };
        if (hasNonWinAnsiChars(textVal)) {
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
                fontSize: effectiveFmt.fontSize,
                colorHex: effectiveFmt.textColorHex,
              });
            }
          }
          field.setText('');
        } else {
          field.setText(textVal);
        }
        formattedFieldsQueue.push({ field, fmt: effectiveFmt });
      } else if (field instanceof PDFCheckBox) {
        if (Boolean(val)) field.check();
        else field.uncheck();
      } else if (field instanceof PDFDropdown) {
        const s = String(val ?? '');
        if (!s) {
          field.clear();
        } else if (!hasNonWinAnsiChars(s)) {
          const existingOpts = field.getOptions();
          if (!existingOpts.includes(s)) {
            try {
              field.addOptions([s]);
            } catch {
              // ignore
            }
          }
          field.select(s);
        }
        if (globalFmt) {
          formattedFieldsQueue.push({ field, fmt: globalFmt });
        }
      } else if (field instanceof PDFRadioGroup) {
        const s = String(val ?? '');
        if (!s) {
          field.clear();
        } else if (!hasNonWinAnsiChars(s)) {
          const opts = field.getOptions();
          if (opts.includes(s)) {
            field.select(s);
          } else {
            // Try case-insensitive or trimmed match
            const match = opts.find((o) => o.trim().toLowerCase() === s.trim().toLowerCase());
            if (match) field.select(match);
          }
        }
      } else if (field instanceof PDFOptionList) {
        const s = String(val ?? '');
        if (!s) {
          field.clear();
        } else if (!hasNonWinAnsiChars(s)) {
          field.select(s);
        }
        if (globalFmt) {
          formattedFieldsQueue.push({ field, fmt: globalFmt });
        }
      }
    } catch {
      // Skip field if removed or invalid
    }
  }

  // If caller provided global formTextFormat (e.g. user changed font size/color while filling),
  // apply it to any remaining text fields that had 0 Tf (auto-giant) or weren't edited yet
  if (globalFmt) {
    for (const f of form.getFields()) {
      if (updatedFieldNames.has(f.getName())) continue;
      if (f instanceof PDFTextField || f instanceof PDFDropdown) {
        formattedFieldsQueue.push({ field: f, fmt: globalFmt });
      }
    }
  }

  // If form-wide "Disable text pasting" is enabled, enforce it on all existing PDF text fields too
  if (options.disablePaste) {
    for (const f of form.getFields()) {
      if (f instanceof PDFTextField) {
        applyTextFieldKeystrokeGuards(pdfDoc, f, {
          fieldName: f.getName(),
          disablePaste: true,
        });
      }
    }
  }

  // 2. Create brand-new interactive AcroForm fields
  const existingNames = new Set(form.getFields().map((f) => f.getName()));
  // Track OMR bubble widgets so we apply authentic circular Bezier /AP streams AFTER updateFieldAppearances
  const pendingOmrAppearances: Array<{
    widget: ReturnType<PDFCheckBox['acroField']['getWidgets']>[number];
    fallbackOnName: string;
    size: number;
    label: string;
    color: { r: number; g: number; b: number };
  }> = [];

  for (const spec of options.newFields || []) {
    const safePageNum = Number.isFinite(spec.pageNumber) ? spec.pageNumber : 1;
    const pageIdx = Math.max(0, Math.min(pages.length - 1, safePageNum - 1));
    const page = pages[pageIdx];
    const crop = page.getCropBox();

    // Mask original lines when user converted selected PDF text lines into a Dropdown
    if (Array.isArray(spec.coverRects) && spec.coverRects.length > 0) {
      for (const r of spec.coverRects) {
        const rx = Math.max(crop.x, crop.x + r.x - 2);
        const ry = Math.max(crop.y, crop.y + crop.height - r.y - r.height - 2);
        page.drawRectangle({
          x: rx,
          y: ry,
          width: Math.min(crop.width, r.width + 4),
          height: Math.min(crop.height, r.height + 4),
          color: rgb(1, 1, 1),
        });
      }
    }

    let uniqueName = (spec.name || 'Field').trim() || 'Field';
    let counter = 2;
    while (existingNames.has(uniqueName)) {
      uniqueName = `${spec.name.trim() || 'Field'}_${counter++}`;
    }
    existingNames.add(uniqueName);

    const w = Math.max(14, Math.min(crop.width - 12, spec.width || 160));
    const h = Math.max(14, Math.min(crop.height - 12, spec.height || (spec.kind === 'textarea' ? 84 : 24)));
    const pdfX = Math.max(crop.x + 4, Math.min(crop.x + crop.width - w - 4, crop.x + spec.x));
    const pdfY = Math.max(
      crop.y + 4,
      Math.min(crop.y + crop.height - h - 4, crop.y + crop.height - spec.y - h),
    );

    if (spec.kind === 'omr') {
      const omrColor = hexToRgb01(spec.omrColorHex || '#0f172a');
      const { bubbles, prefixWidth, size } = computeOmrBubbleLayout(spec);

      // Draw optional question prefix label (e.g. "Q1.") neatly aligned to the bubble row
      if (prefixWidth > 0 && spec.omrQuestionLabel?.trim()) {
        const qLabel = spec.omrQuestionLabel.trim();
        const labelFs = Math.max(8, Math.min(12, size * 0.62));
        const firstBubble = bubbles[0];
        const labelPdfY = firstBubble
          ? crop.y + crop.height - firstBubble.y - size + (size - labelFs * 0.78) / 2
          : pdfY + (h - labelFs * 0.78) / 2;
        await drawUnicodeSafeLine(pdfDoc, page, qLabel, {
          x: Math.max(crop.x + 2, crop.x + spec.x),
          y: Math.max(crop.y + 2, labelPdfY),
          maxWidth: Math.max(20, prefixWidth),
          size: labelFs,
          font: fontBold,
          color: omrColor,
          bold: true,
        });
      }

      if (spec.omrMultiSelect) {
        // Multi-select MCQ: each OMR bubble is an independent circular PDFCheckBox
        const selectedSet = new Set(spec.omrSelectedOptions || []);
        for (const b of bubbles) {
          let cbName = `${uniqueName}_${b.bubbleCode}`;
          let cbCounter = 2;
          while (existingNames.has(cbName)) {
            cbName = `${uniqueName}_${b.bubbleCode}_${cbCounter++}`;
          }
          existingNames.add(cbName);

          const cb = form.createCheckBox(cbName);
          if (spec.required) cb.enableRequired();
          const bx = Math.max(crop.x + 2, Math.min(crop.x + crop.width - size - 2, crop.x + b.x));
          const by = Math.max(crop.y + 2, Math.min(crop.y + crop.height - size - 2, crop.y + crop.height - b.y - size));
          cb.addToPage(page, {
            x: bx,
            y: by,
            width: size,
            height: size,
            borderWidth: 0,
          });
          cb.acroField.dict.set(
            PDFName.of('TU'),
            PDFString.of(`${uniqueName} — Option ${b.option}`),
          );
          if (selectedSet.has(b.option) || selectedSet.has(b.bubbleCode)) {
            cb.check();
          }
          const widgets = cb.acroField.getWidgets();
          const wgt = widgets[widgets.length - 1];
          if (wgt) {
            pendingOmrAppearances.push({
              widget: wgt,
              fallbackOnName: 'Yes',
              size,
              label: b.bubbleCode,
              color: omrColor,
            });
          }
        }
      } else {
        // Standard Single-Choice MCQ: true AcroForm PDFRadioGroup (mutually exclusive OMR bubbles!)
        const rg = form.createRadioGroup(uniqueName);
        if (spec.required) rg.enableRequired();
        const usedOptKeys = new Set<string>();
        let selectedKeyToApply: string | null = null;

        for (const b of bubbles) {
          // Ensure clean unique PDF name for each radio option
          let optKey = b.option.replace(/[^\x21-\x7E]/g, '').replace(/[\s/()[\]<>%#]/g, '_') || b.bubbleCode;
          if (!optKey) optKey = `Opt_${b.index + 1}`;
          let kCounter = 2;
          const baseKey = optKey;
          while (usedOptKeys.has(optKey)) {
            optKey = `${baseKey}_${kCounter++}`;
          }
          usedOptKeys.add(optKey);

          const bx = Math.max(crop.x + 2, Math.min(crop.x + crop.width - size - 2, crop.x + b.x));
          const by = Math.max(crop.y + 2, Math.min(crop.y + crop.height - size - 2, crop.y + crop.height - b.y - size));
          rg.addOptionToPage(optKey, page, {
            x: bx,
            y: by,
            width: size,
            height: size,
            borderWidth: 0,
          });

          if (
            spec.defaultValue &&
            (spec.defaultValue === b.option || spec.defaultValue === b.bubbleCode || spec.defaultValue === optKey)
          ) {
            selectedKeyToApply = optKey;
          }

          const widgets = rg.acroField.getWidgets();
          const wgt = widgets[widgets.length - 1];
          if (wgt) {
            pendingOmrAppearances.push({
              widget: wgt,
              fallbackOnName: optKey,
              size,
              label: b.bubbleCode,
              color: omrColor,
            });
          }
        }

        rg.acroField.dict.set(
          PDFName.of('TU'),
          PDFString.of(`${uniqueName} — Select one OMR answer bubble`),
        );
        if (selectedKeyToApply) {
          try {
            rg.select(selectedKeyToApply);
          } catch {
            // ignore if selection fails
          }
        }
      }
    } else if (spec.kind === 'checkbox') {
      const cb = form.createCheckBox(uniqueName);
      if (spec.required) cb.enableRequired();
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
      newlyCreatedBasicFields.push(cb);
    } else if (spec.kind === 'dropdown') {
      const dd = form.createDropdown(uniqueName);
      if (spec.required) dd.enableRequired();
      const opts = (spec.options || ['Option 1', 'Option 2']).map((o) => o.trim()).filter(Boolean);
      const safeOpts = opts.length > 0 ? opts : ['Option 1', 'Option 2'];
      dd.addOptions(safeOpts);
      if (spec.defaultValue && safeOpts.includes(spec.defaultValue) && !hasNonWinAnsiChars(spec.defaultValue)) {
        dd.select(spec.defaultValue);
      }
      const ddFmt: AcroFormTextFormatOptions = {
        fontFamily: spec.fontFamily || 'Helvetica',
        fontSize: clampAcroFontSize(spec.fontSize ?? 10),
        textColorHex: spec.textColorHex || '#0f172a',
        textAlign: spec.textAlign || 'left',
      };
      dd.addToPage(page, {
        x: pdfX,
        y: pdfY,
        width: w,
        height: h,
        borderWidth: 1,
        borderColor: rgb(0.22, 0.36, 0.68),
        backgroundColor: rgb(0.96, 0.98, 1),
      });
      dd.acroField.dict.set(
        PDFName.of('TU'),
        PDFString.of(`${uniqueName} — Select an option`),
      );
      formattedFieldsQueue.push({ field: dd, fmt: ddFmt });
    } else {
      const tf = form.createTextField(uniqueName);
      if (spec.required) tf.enableRequired();

      const isDescriptive = spec.kind === 'textarea';
      if (isDescriptive) {
        tf.enableMultiline();
        tf.enableScrolling();
      }

      const maxWords =
        isDescriptive && typeof spec.maxWords === 'number' && spec.maxWords > 0
          ? Math.max(1, Math.min(5000, Math.round(spec.maxWords)))
          : undefined;
      const shouldDisablePaste = Boolean(options.disablePaste || spec.disablePaste);

      if (maxWords) {
        // Generous character cap as fallback in simple browser viewers (~9 chars per word)
        tf.setMaxLength(Math.min(45000, Math.max(30, maxWords * 9)));
      }

      applyTextFieldKeystrokeGuards(pdfDoc, tf, {
        fieldName: uniqueName,
        kind: spec.kind,
        placeholder: spec.placeholder,
        maxWords,
        disablePaste: shouldDisablePaste,
      });

      const tfFmt: AcroFormTextFormatOptions = {
        fontFamily: spec.fontFamily || 'Helvetica',
        // Always set an explicit font size (default 10pt) — never 0 (auto-giant)!
        fontSize: clampAcroFontSize(spec.fontSize ?? 10),
        textColorHex: spec.textColorHex || '#0f172a',
        textAlign: spec.textAlign || 'left',
      };

      const defVal = spec.defaultValue || (spec.kind === 'date' && spec.placeholder ? spec.placeholder : '');
      if (defVal && hasNonWinAnsiChars(defVal)) {
        unicodeOverlays.push({
          page,
          x: pdfX,
          y: pdfY,
          width: w,
          height: h,
          text: defVal,
          fontSize: tfFmt.fontSize,
          colorHex: tfFmt.textColorHex,
        });
      } else if (defVal) {
        tf.setText(defVal);
      }

      try {
        tf.setFontSize(tfFmt.fontSize!);
      } catch {
        // Applied again after addToPage via applyAcroFieldTextFormat
      }

      tf.addToPage(page, {
        x: pdfX,
        y: pdfY,
        width: w,
        height: h,
        borderWidth: 1,
        borderColor:
          spec.kind === 'signature'
            ? rgb(0.15, 0.35, 0.72)
            : isDescriptive
              ? rgb(0.32, 0.28, 0.68)
              : rgb(0.25, 0.35, 0.5),
        backgroundColor:
          spec.kind === 'signature'
            ? rgb(0.94, 0.97, 1)
            : isDescriptive
              ? rgb(0.98, 0.98, 1)
              : rgb(0.98, 0.99, 1),
      });

      formattedFieldsQueue.push({ field: tf, fmt: tfFmt });

      if (spec.kind === 'signature') {
        page.drawText('Sign here:', {
          x: pdfX,
          y: Math.min(crop.y + crop.height - 9, pdfY + h + 3),
          size: 8,
          font,
          color: rgb(0.25, 0.35, 0.55),
        });
      } else if (maxWords) {
        const limitLabel = `Max ${maxWords} ${maxWords === 1 ? 'word' : 'words'}`;
        const labelW = font.widthOfTextAtSize(limitLabel, 7.5);
        page.drawText(limitLabel, {
          x: Math.max(pdfX, pdfX + w - labelW),
          y: Math.max(crop.y + 2, pdfY - 9.5),
          size: 7.5,
          font,
          color: rgb(0.35, 0.38, 0.52),
        });
      }
    }
  }

  // Update appearances cleanly:
  // - Only run global updateFieldAppearances when brand-new fields were created, OR update individual widgets
  //   that lack custom /AP streams (so existing circular OMR bubble /AP streams are 100% preserved when filling!)
  if ((options.newFields && options.newFields.length > 0) || newlyCreatedBasicFields.length > 0) {
    try {
      form.updateFieldAppearances(font);
    } catch {
      // Continue even if a legacy font lacks an appearance glyph
    }
  } else {
    // Preserve custom /AP streams (e.g., OMR circles) on existing checkboxes/radios; only generate missing ones
    for (const f of form.getFields()) {
      if (f instanceof PDFCheckBox || f instanceof PDFRadioGroup) {
        const hasAllAp = f.acroField.getWidgets().every((w) => w.dict.has(PDFName.of('AP')));
        if (!hasAllAp) {
          try {
            f.defaultUpdateAppearances();
          } catch {
            // ignore
          }
        }
      }
    }
  }

  // Apply explicit custom font family, explicit font size (never giant 0 Tf!), text color, and alignment
  // AFTER updateFieldAppearances so nothing overwrites the user's chosen text format
  for (const item of formattedFieldsQueue) {
    applyAcroFieldTextFormat(item.field, item.fmt, embeddedFonts);
  }

  // Apply crisp circular Bezier OMR appearance streams AFTER updateFieldAppearances
  // so every PDF viewer renders true round OMR bubbles (and flatten() bakes them cleanly!)
  for (const item of pendingOmrAppearances) {
    try {
      const onName = item.widget.getOnValue() || PDFName.of(item.fallbackOnName);
      const offRef = createOmrBubbleAppearanceStream(
        pdfDoc,
        item.size,
        item.label,
        fontBold,
        item.color,
        false,
      );
      const onRef = createOmrBubbleAppearanceStream(
        pdfDoc,
        item.size,
        item.label,
        fontBold,
        item.color,
        true,
      );
      const nDict = pdfDoc.context.obj({});
      nDict.set(PDFName.of('Off'), offRef);
      nDict.set(onName, onRef);
      const apDict = pdfDoc.context.obj({ N: nDict });
      item.widget.dict.set(PDFName.of('AP'), apDict);
      item.widget.dict.set(PDFName.of('BS'), pdfDoc.context.obj({ W: 0 }));
      item.widget.dict.delete(PDFName.of('MK'));
    } catch {
      // Keep default widget appearance if custom stream fails
    }
  }

  const fieldCount = form.getFields().length;
  if (options.flatten) {
    form.flatten();
  }

  // Render crisp 4x-DPI Unicode text into any fields containing non-Latin scripts
  for (const ov of unicodeOverlays) {
    const fontSize = ov.fontSize ? clampAcroFontSize(ov.fontSize) : Math.max(8, Math.min(12, ov.height * 0.52));
    const color = hexToRgb01(ov.colorHex || '#0f172a');
    await drawUnicodeSafeLine(pdfDoc, ov.page, ov.text, {
      x: ov.x + 4,
      y: ov.y + Math.max(2, ov.height - fontSize * 1.15),
      maxWidth: Math.max(10, ov.width - 8),
      size: fontSize,
      font,
      color,
      align: 'auto',
    });
  }

  const outBytes = options.flatten
    ? await saveAsPdf20(pdfDoc)
    : await pdfDoc.save({ useObjectStreams: true });

  return { bytes: outBytes, fieldCount, textEditCount };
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
