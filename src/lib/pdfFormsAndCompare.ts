import {
  PDFArray,
  PDFBool,
  PDFCheckBox,
  PDFDict,
  PDFDocument,
  PDFDropdown,
  PDFFont,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFOptionList,
  PDFRadioGroup,
  PDFRef,
  PDFSignature,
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
import {
  detectIndicScriptInText,
  embedIndicAcroFont,
  type IndicAcroFontChoice,
} from './indicPdfFonts';
import {
  DOCFLOW_OMR_ANSWER_KEY_FIELD,
  DOCFLOW_OMR_SUBMITTED_FIELD,
  embedOmrAnswerKeyInPdfDoc,
  encodeOmrAnswerKeyEnvelope,
  markOmrPdfSubmittedInPdfDoc,
  type OmrAnswerKeyConfig,
} from './omrAnswerKey';

// ============================================================================
// 1. PDF FORMS (Inspect, Fill, Direct Edit, Visual Builder & Flatten AcroForm)
// ============================================================================
export type AcroFormFieldKind =
  | 'text'
  | 'checkbox'
  | 'dropdown'
  | 'radio'
  | 'optionList'
  | 'signature'
  | 'other';

export interface InspectedFormField {
  name: string;
  kind: AcroFormFieldKind;
  value: string | boolean;
  options?: string[];
  readOnly: boolean;
  required: boolean;
  pageNumber?: number;
}

export interface SignatureStampSpec {
  fieldName: string;
  pageNumber: number; // 1-based
  x: number; // normalized 0..1 from left
  y: number; // normalized 0..1 from top
  width: number; // normalized 0..1
  height: number; // normalized 0..1
  dataUrl: string; // PNG/JPG data URL
  signerLabel?: string;
  /** When true (e.g. Digital Certificate signing), keep the /FT /Sig widget intact so PKCS#7 /V binds to it */
  preserveField?: boolean;
}

export const DOCFLOW_START_BUTTON_FIELD = 'DocFlow_Start_Button';
export const DOCFLOW_TIMER_DISPLAY_FIELD = 'DocFlow_Timer_Display';
export const DOCFLOW_TIMER_STATE_FIELD = 'DocFlow_Timer_State';
export const DOCFLOW_FOOTER_TOOLS_URL = 'https://123pdfworld.com/tools';
export const DOCFLOW_FOOTER_READER_URL = 'https://123pdfworld.com/downloads?target=windows';

export interface TimedFormSessionConfig {
  /** Stable unique ID for this generated timed form (tracks elapsed time across reopens) */
  sessionId?: string;
  /** Block core fillable fields until user clicks the Start button */
  requireStartButton: boolean;
  /** Optional timer that starts when the Start button is clicked */
  enableTimer: boolean;
  /** Optional fixed completion duration in minutes (0 = open stopwatch with no auto-lock) */
  durationMinutes: number;
  /** Auto-save & lock core fields if user does not finish within fixed time */
  autoSaveAndLockOnExpiry: boolean;
  /** Non-core field names (e.g. Candidate Name, Date, Signature) that stay editable before Start & after lock */
  nonCoreFieldNames: string[];
  /** Custom Start button text (default: "Start Test / Form") */
  startButtonLabel?: string;
  /** True once fixed time expired OR user clicked Save & Finish and locked core fields */
  lockedAfterExpiry?: boolean;
  /** True when locked by the user confirming "Save & Finish" rather than timer expiry */
  completedByUser?: boolean;
  /** Remaining seconds saved in a Draft so reopening resumes the countdown accurately */
  remainingSeconds?: number;
  /** Elapsed seconds recorded when saving a Draft or finishing */
  elapsedSeconds?: number;
  /** ISO timestamp when locked */
  lockedAtIso?: string;
}

export function isLikelyNonCoreFieldName(name: string, kind?: string): boolean {
  if (kind === 'signature' || kind === 'date') return true;
  const clean = (name || '').trim();
  if (!clean) return false;
  return /(?:^|[\s_-])(?:name|candidate|student|applicant|employee|examinee|roll|reg(?:istration)?|hall[_\s-]?ticket|id|date|sign|signature|email|phone|mobile|contact|place|location|designation|department|center|centre)(?:$|[\s_-\d])/i.test(
    clean,
  );
}

const DOCFLOW_SESSION_PREFIX = 'DOCFLOW_SESSION_V1:';

function utf8ToBase64(str: string): string {
  if (typeof TextEncoder !== 'undefined') {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  return Buffer.from(str, 'utf8').toString('base64');
}

function base64ToUtf8(b64: string): string {
  if (typeof TextDecoder !== 'undefined') {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(b64, 'base64').toString('utf8');
}

export function parseTimedFormSessionFromKeywords(
  keywords?: string | null,
): TimedFormSessionConfig | null {
  if (!keywords || typeof keywords !== 'string') return null;
  const idx = keywords.indexOf(DOCFLOW_SESSION_PREFIX);
  if (idx < 0) return null;
  const rest = keywords.slice(idx + DOCFLOW_SESSION_PREFIX.length);
  const token = rest.split(/[\s,;]+/)[0]?.trim();
  if (!token) return null;
  try {
    const json = base64ToUtf8(token);
    const parsed = JSON.parse(json) as Partial<TimedFormSessionConfig>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      sessionId:
        typeof parsed.sessionId === 'string' && parsed.sessionId.trim()
          ? parsed.sessionId.trim()
          : undefined,
      requireStartButton: Boolean(parsed.requireStartButton),
      enableTimer: Boolean(parsed.enableTimer),
      durationMinutes:
        typeof parsed.durationMinutes === 'number' && Number.isFinite(parsed.durationMinutes)
          ? Math.max(0, Math.min(1440, parsed.durationMinutes))
          : 0,
      autoSaveAndLockOnExpiry: parsed.autoSaveAndLockOnExpiry !== false,
      nonCoreFieldNames: Array.isArray(parsed.nonCoreFieldNames)
        ? parsed.nonCoreFieldNames.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        : [],
      startButtonLabel:
        typeof parsed.startButtonLabel === 'string' && parsed.startButtonLabel.trim()
          ? parsed.startButtonLabel.trim()
          : 'Start Filling',
      lockedAfterExpiry: Boolean(parsed.lockedAfterExpiry),
      completedByUser: Boolean(parsed.completedByUser),
      remainingSeconds:
        typeof parsed.remainingSeconds === 'number' && Number.isFinite(parsed.remainingSeconds)
          ? Math.max(0, Math.round(parsed.remainingSeconds))
          : undefined,
      elapsedSeconds:
        typeof parsed.elapsedSeconds === 'number' && Number.isFinite(parsed.elapsedSeconds)
          ? Math.max(0, Math.round(parsed.elapsedSeconds))
          : undefined,
      lockedAtIso: typeof parsed.lockedAtIso === 'string' ? parsed.lockedAtIso : undefined,
    };
  } catch {
    return null;
  }
}

function mergeAcrobatTimerStateIntoSession(
  pdfDoc: PDFDocument,
  base: TimedFormSessionConfig | null,
): TimedFormSessionConfig | null {
  if (!base) return null;
  try {
    const form = pdfDoc.getForm();
    const stateField = form.getFields().find((f) => f.getName() === DOCFLOW_TIMER_STATE_FIELD);
    const displayField = form.getFields().find((f) => f.getName() === DOCFLOW_TIMER_DISPLAY_FIELD);
    let stateRem: number | undefined;
    let stateElap: number | undefined;
    let stateLocked = false;
    if (stateField instanceof PDFTextField) {
      const raw = (stateField.getText() || '').trim();
      if (raw.startsWith('{')) {
        try {
          const parsed = JSON.parse(raw) as { rem?: number; elap?: number; locked?: number | boolean };
          if (typeof parsed.rem === 'number' && Number.isFinite(parsed.rem)) {
            stateRem = Math.max(0, Math.round(parsed.rem));
          }
          if (typeof parsed.elap === 'number' && Number.isFinite(parsed.elap)) {
            stateElap = Math.max(0, Math.round(parsed.elap));
          }
          if (parsed.locked === 1 || parsed.locked === true) {
            stateLocked = true;
          }
        } catch {
          // Ignore malformed state JSON
        }
      }
    }
    if (displayField instanceof PDFTextField) {
      const disp = (displayField.getText() || '').trim();
      if (/TIME\s*UP|LOCKED/i.test(disp)) {
        stateLocked = true;
      }
    }
    const totalBudgetSec = base.enableTimer && base.durationMinutes > 0 ? Math.round(base.durationMinutes * 60) : 0;
    let mergedRem = base.remainingSeconds;
    if (typeof stateRem === 'number') {
      mergedRem = typeof mergedRem === 'number' ? Math.min(mergedRem, stateRem) : stateRem;
    }
    let mergedElap = base.elapsedSeconds;
    if (typeof stateElap === 'number') {
      mergedElap = typeof mergedElap === 'number' ? Math.max(mergedElap, stateElap) : stateElap;
    }
    const expiredByRemaining =
      totalBudgetSec > 0 && typeof mergedRem === 'number' && mergedRem <= 0 && base.autoSaveAndLockOnExpiry !== false;
    const lockedAfterExpiry = Boolean(base.lockedAfterExpiry || stateLocked || expiredByRemaining);
    return {
      ...base,
      lockedAfterExpiry,
      requireStartButton: lockedAfterExpiry ? false : base.requireStartButton,
      remainingSeconds: lockedAfterExpiry && !base.completedByUser ? 0 : mergedRem,
      elapsedSeconds: mergedElap,
    };
  } catch {
    return base;
  }
}

export async function readTimedFormSessionFromPdfBytes(
  bytes: Uint8Array,
  password = '',
): Promise<TimedFormSessionConfig | null> {
  try {
    const pdfDoc = await loadReadablePdfDocument(bytes, password);
    const parsed = parseTimedFormSessionFromKeywords(pdfDoc.getKeywords());
    return mergeAcrobatTimerStateIntoSession(pdfDoc, parsed);
  } catch {
    return null;
  }
}

function writeTimedFormSessionToPdf(
  pdfDoc: PDFDocument,
  config: TimedFormSessionConfig | null,
): void {
  try {
    const existingRaw = pdfDoc.getKeywords() || '';
    const cleanedTokens = existingRaw
      .split(/[\s,;]+/)
      .map((t) => t.trim())
      .filter((t) => t.length > 0 && !t.startsWith(DOCFLOW_SESSION_PREFIX));
    if (config && (config.requireStartButton || config.lockedAfterExpiry)) {
      const payload = utf8ToBase64(JSON.stringify(config));
      cleanedTokens.push(`${DOCFLOW_SESSION_PREFIX}${payload}`);
    }
    pdfDoc.setKeywords(cleanedTokens);
  } catch {
    // Non-fatal if metadata dictionary cannot be updated
  }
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
  readOnly?: boolean;
  fontFamily?: AcroFormFontFamily;
  fontSize?: number;
  textColorHex?: string;
  textAlign?: AcroFormTextAlign;
  maxWords?: number; // For descriptive multiline text boxes
  disablePaste?: boolean; // Optional: block paste/drop so field must be typed manually
  /** For signature fields: 'native-sig' creates genuine /FT /Sig (Acrobat/Foxit/Preview + DocFlow E-Sign); 'text-box' creates typed text fallback */
  signatureMode?: 'native-sig' | 'text-box';
  options?: string[]; // For dropdown or OMR bubbles (e.g. ['A', 'B', 'C', 'D'])
  coverRects?: Array<{ x: number; y: number; width: number; height: number }>; // Masks converted source lines
  // Existing uploaded PDF field tracking (so uploaded fillable PDFs can be visually edited without breaking untouched fields!)
  isExisting?: boolean;
  originalFieldName?: string;
  isModified?: boolean;
  /** Non-core field (e.g. Candidate Name, Date, Signature) that stays editable before Start and after timer expiry */
  isNonCore?: boolean;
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

function decodePdfStringValue(obj: unknown): string {
  if (obj instanceof PDFString || obj instanceof PDFHexString) {
    try {
      return obj.decodeText();
    } catch {
      return '';
    }
  }
  return '';
}

function rgb01ToHex(r: number, g: number, b: number): string {
  const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  return (
    '#' +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  );
}

function parseDaString(da: string): Partial<AcroFormTextFormatOptions> {
  if (!da) return {};
  const result: Partial<AcroFormTextFormatOptions> = {};
  const fontMatch = da.match(/\/([^\s]+)\s+([\d.]+)\s+Tf/);
  if (fontMatch) {
    const alias = fontMatch[1].toLowerCase();
    if (alias.includes('helvb') || alias.includes('helvetica-bold')) result.fontFamily = 'Helvetica-Bold';
    else if (alias.includes('tiro') || alias.includes('times-roman')) result.fontFamily = 'Times-Roman';
    else if (alias.includes('tibo') || alias.includes('times-bold')) result.fontFamily = 'Times-Bold';
    else if (alias.includes('courb') || alias.includes('courier-bold')) result.fontFamily = 'Courier-Bold';
    else if (alias.includes('cour')) result.fontFamily = 'Courier';
    else result.fontFamily = 'Helvetica';

    const fs = parseFloat(fontMatch[2]);
    if (Number.isFinite(fs) && fs >= 6 && fs <= 36) {
      result.fontSize = Math.round(fs * 10) / 10;
    }
  }
  const rgbMatch = da.match(/([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+rg/);
  if (rgbMatch) {
    const r = parseFloat(rgbMatch[1]);
    const g = parseFloat(rgbMatch[2]);
    const b = parseFloat(rgbMatch[3]);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      result.textColorHex = rgb01ToHex(r, g, b);
    }
  }
  return result;
}

function resolveWidgetPageIndex(
  pdfDoc: PDFDocument,
  widgetRef: PDFRef | undefined,
  widgetDict: PDFDict,
): number {
  const pages = pdfDoc.getPages();
  const pRef = widgetDict.get(PDFName.of('P'));
  if (pRef) {
    const idx = pages.findIndex((p) => p.ref === pRef || p.ref.toString() === pRef.toString());
    if (idx >= 0) return idx;
  }
  if (widgetRef) {
    const refStr = widgetRef.toString();
    for (let i = 0; i < pages.length; i++) {
      const annots = pages[i].node.lookupMaybe(PDFName.of('Annots'), PDFArray);
      if (!annots) continue;
      for (let j = 0; j < annots.size(); j++) {
        const entry = annots.get(j);
        if (entry === widgetRef || entry?.toString() === refStr) {
          return i;
        }
      }
    }
  }
  return 0;
}

function readDictRect(dict: PDFDict): { x: number; y: number; width: number; height: number } | null {
  const rectArr = dict.lookupMaybe(PDFName.of('Rect'), PDFArray);
  if (!rectArr || rectArr.size() < 4) return null;
  const nums: number[] = [];
  for (let i = 0; i < 4; i++) {
    const n = rectArr.lookup(i);
    if (n instanceof PDFNumber) nums.push(n.asNumber());
    else return null;
  }
  const x1 = Math.min(nums[0], nums[2]);
  const x2 = Math.max(nums[0], nums[2]);
  const y1 = Math.min(nums[1], nums[3]);
  const y2 = Math.max(nums[1], nums[3]);
  return { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
}

function detectWasFlattenedPdf(pdfDoc: PDFDocument): boolean {
  for (const page of pdfDoc.getPages()) {
    const res = page.node.Resources();
    const xobj = res?.lookupMaybe(PDFName.of('XObject'), PDFDict);
    if (xobj) {
      for (const k of xobj.keys()) {
        if (k.decodeText().startsWith('FlatWidget-')) {
          return true;
        }
      }
    }
  }
  return false;
}

export async function inspectPdfFormFields(
  bytes: Uint8Array,
  password = '',
): Promise<{
  pageCount: number;
  fields: InspectedFormField[];
  editableSpecs: NewAcroFormFieldSpec[];
  wasFlattenedHint: boolean;
  sessionConfig: TimedFormSessionConfig | null;
}> {
  const pdfDoc = await loadReadablePdfDocument(bytes, password);
  const pages = pdfDoc.getPages();
  const pageCount = pages.length;
  const fields: InspectedFormField[] = [];
  const editableSpecs: NewAcroFormFieldSpec[] = [];
  const sessionConfig = mergeAcrobatTimerStateIntoSession(
    pdfDoc,
    parseTimedFormSessionFromKeywords(pdfDoc.getKeywords()),
  );
  const nonCoreSet = new Set(sessionConfig?.nonCoreFieldNames || []);

  try {
    const form = pdfDoc.getForm();
    const allFields = form.getFields();
    let specIdx = 0;

    for (const f of allFields) {
      const name = f.getName();
      if (
        name === DOCFLOW_START_BUTTON_FIELD ||
        name === DOCFLOW_TIMER_DISPLAY_FIELD ||
        name === DOCFLOW_TIMER_STATE_FIELD ||
        name === DOCFLOW_OMR_ANSWER_KEY_FIELD ||
        name === DOCFLOW_OMR_SUBMITTED_FIELD
      ) {
        continue;
      }
      const rawReadOnly = f.isReadOnly();
      const readOnly =
        sessionConfig?.requireStartButton && !sessionConfig.lockedAfterExpiry && !nonCoreSet.has(name)
          ? false
          : rawReadOnly;
      const required = f.isRequired();
      const fieldDict = f.acroField.dict;
      const widgets = f.acroField.getWidgets();
      const firstWidget = widgets[0];
      const firstWidgetDict = firstWidget?.dict || fieldDict;
      const firstWidgetRef = firstWidget ? pdfDoc.context.getObjectRef(firstWidget.dict) : pdfDoc.context.getObjectRef(fieldDict);
      const pageIdx = resolveWidgetPageIndex(pdfDoc, firstWidgetRef, firstWidgetDict);
      const page = pages[pageIdx] || pages[0];
      const crop = page ? page.getCropBox() : { x: 0, y: 0, width: 595.28, height: 841.89 };

      const tuStr = decodePdfStringValue(fieldDict.get(PDFName.of('TU'))) ||
        decodePdfStringValue(firstWidgetDict.get(PDFName.of('TU')));
      const daStr = decodePdfStringValue(fieldDict.get(PDFName.of('DA'))) ||
        decodePdfStringValue(firstWidgetDict.get(PDFName.of('DA')));
      const parsedFmt = parseDaString(daStr);
      const qObj = fieldDict.get(PDFName.of('Q')) || firstWidgetDict.get(PDFName.of('Q'));
      const qNum = qObj instanceof PDFNumber ? qObj.asNumber() : 0;
      const textAlign: AcroFormTextAlign = qNum === 1 ? 'center' : qNum === 2 ? 'right' : 'left';

      let keystrokeJs = '';
      const aaDict = fieldDict.lookupMaybe(PDFName.of('AA'), PDFDict);
      if (aaDict) {
        const kDict = aaDict.lookupMaybe(PDFName.of('K'), PDFDict);
        if (kDict) {
          keystrokeJs = decodePdfStringValue(kDict.get(PDFName.of('JS')));
        }
      }
      const maxWordsMatch = tuStr.match(/(?:Maximum|Max)\s+(\d+)\s+words?/i);
      const maxWords = maxWordsMatch ? Math.max(1, parseInt(maxWordsMatch[1], 10)) : undefined;
      const disablePaste =
        /paste\s*disabled|no[- ]?paste|manual\s+typing\s+only/i.test(tuStr) ||
        /event\.change\.length\s*>\s*(?:1|24)/i.test(keystrokeJs);

      const toTopLeftRect = (r: { x: number; y: number; width: number; height: number }) => ({
        x: Math.max(0, Math.round((r.x - crop.x) * 10) / 10),
        y: Math.max(0, Math.round((crop.height - (r.y - crop.y) - r.height) * 10) / 10),
        width: Math.max(12, Math.round(r.width * 10) / 10),
        height: Math.max(12, Math.round(r.height * 10) / 10),
      });

      const rawRect = firstWidget ? firstWidget.getRectangle() : readDictRect(fieldDict);
      const hasGeometry = Boolean(rawRect && rawRect.width >= 4 && rawRect.height >= 4);
      const topRect = hasGeometry && rawRect ? toTopLeftRect(rawRect) : null;

      const isSignatureByType =
        f instanceof PDFSignature || fieldDict.get(PDFName.of('FT'))?.toString() === '/Sig';

      if (isSignatureByType) {
        fields.push({
          name,
          kind: 'signature',
          value: '',
          readOnly,
          required,
          pageNumber: pageIdx + 1,
        });
        if (topRect) {
          editableSpecs.push({
            id: `existing_sig_${++specIdx}_${name}`,
            name,
            kind: 'signature',
            signatureMode: 'native-sig',
            pageNumber: pageIdx + 1,
            ...topRect,
            required,
            readOnly,
            isExisting: true,
            originalFieldName: name,
            isModified: false,
          });
        }
      } else if (f instanceof PDFTextField) {
        const val = f.getText() || '';
        const isMultiline = f.isMultiline();
        const isSigText =
          !isMultiline &&
          (/(?:^|[\s_-])(?:sign|signature)(?:$|[\s_-\d])/i.test(name) ||
            /sign\s*here|e-?sign|digital\s+signature/i.test(tuStr));
        const isDateText =
          !isMultiline &&
          !isSigText &&
          (/(?:^|[\s_-])date(?:$|[\s_-\d])/i.test(name) || /YYYY-MM-DD/i.test(tuStr));

        fields.push({
          name,
          kind: isSigText ? 'signature' : 'text',
          value: val,
          readOnly,
          required,
          pageNumber: pageIdx + 1,
        });

        if (topRect) {
          editableSpecs.push({
            id: `existing_tx_${++specIdx}_${name}`,
            name,
            kind: isSigText ? 'signature' : isMultiline ? 'textarea' : isDateText ? 'date' : 'text',
            signatureMode: isSigText ? 'text-box' : undefined,
            pageNumber: pageIdx + 1,
            ...topRect,
            defaultValue: val,
            required,
            readOnly,
            fontFamily: parsedFmt.fontFamily || 'Helvetica',
            fontSize: parsedFmt.fontSize ?? 10,
            textColorHex: parsedFmt.textColorHex || '#0f172a',
            textAlign,
            maxWords,
            disablePaste: disablePaste || undefined,
            isExisting: true,
            originalFieldName: name,
            isModified: false,
          });
        }
      } else if (f instanceof PDFCheckBox) {
        const checked = f.isChecked();
        fields.push({
          name,
          kind: 'checkbox',
          value: checked,
          readOnly,
          required,
          pageNumber: pageIdx + 1,
        });
        if (topRect) {
          editableSpecs.push({
            id: `existing_cb_${++specIdx}_${name}`,
            name,
            kind: 'checkbox',
            pageNumber: pageIdx + 1,
            ...topRect,
            checked,
            required,
            readOnly,
            isExisting: true,
            originalFieldName: name,
            isModified: false,
          });
        }
      } else if (f instanceof PDFDropdown) {
        const selected = f.getSelected()[0] || '';
        const options = f.getOptions();
        fields.push({
          name,
          kind: 'dropdown',
          value: selected,
          options,
          readOnly,
          required,
          pageNumber: pageIdx + 1,
        });
        if (topRect) {
          editableSpecs.push({
            id: `existing_dd_${++specIdx}_${name}`,
            name,
            kind: 'dropdown',
            pageNumber: pageIdx + 1,
            ...topRect,
            defaultValue: selected,
            options,
            required,
            readOnly,
            fontFamily: parsedFmt.fontFamily || 'Helvetica',
            fontSize: parsedFmt.fontSize ?? 10,
            textColorHex: parsedFmt.textColorHex || '#0f172a',
            textAlign,
            isExisting: true,
            originalFieldName: name,
            isModified: false,
          });
        }
      } else if (f instanceof PDFRadioGroup) {
        const selected = f.getSelected() || '';
        const options = f.getOptions();
        fields.push({
          name,
          kind: 'radio',
          value: selected,
          options,
          readOnly,
          required,
          pageNumber: pageIdx + 1,
        });

        // Compute exact OMR bounding box & per-bubble relative positions across all radio widgets!
        const widgetRects = widgets
          .map((wgt, wIdx) => {
            const r = wgt.getRectangle();
            if (!r || r.width < 4 || r.height < 4) return null;
            const tl = toTopLeftRect(r);
            const rawOn = wgt.getOnValue()?.decodeText()?.replace(/^\//, '') || '';
            const onVal = options[wIdx] || rawOn || String.fromCharCode(65 + (wIdx % 26));
            return { ...tl, opt: onVal };
          })
          .filter((item): item is { x: number; y: number; width: number; height: number; opt: string } => Boolean(item));

        if (widgetRects.length > 0) {
          const minX = Math.min(...widgetRects.map((r) => r.x));
          const minY = Math.min(...widgetRects.map((r) => r.y));
          const maxX = Math.max(...widgetRects.map((r) => r.x + r.width));
          const maxY = Math.max(...widgetRects.map((r) => r.y + r.height));
          const avgSize = Math.round(
            widgetRects.reduce((acc, r) => acc + Math.min(r.width, r.height), 0) / widgetRects.length,
          );
          const isVertical = maxY - minY > maxX - minX;
          const omrOptions = widgetRects.map((r, i) => r.opt || options[i] || String.fromCharCode(65 + (i % 26)));

          editableSpecs.push({
            id: `existing_omr_${++specIdx}_${name}`,
            name,
            kind: 'omr',
            pageNumber: pageIdx + 1,
            x: Math.round(minX * 10) / 10,
            y: Math.round(minY * 10) / 10,
            width: Math.max(avgSize + 4, Math.round((maxX - minX) * 10) / 10),
            height: Math.max(avgSize + 4, Math.round((maxY - minY) * 10) / 10),
            defaultValue: selected,
            options: omrOptions,
            omrLayout: isVertical ? 'vertical' : 'horizontal',
            omrMultiSelect: false,
            omrBubbleSize: Math.max(11, Math.min(30, avgSize || 16)),
            omrBubbleGap: 14,
            omrColorHex: '#0f172a',
            omrItemPositions: widgetRects.map((r, i) => ({
              label: omrOptions[i],
              dx: Math.round((r.x - minX) * 10) / 10,
              dy: Math.round((r.y - minY) * 10) / 10,
            })),
            required,
            readOnly,
            isExisting: true,
            originalFieldName: name,
            isModified: false,
          });
        }
      } else if (f instanceof PDFOptionList) {
        const selected = f.getSelected()[0] || '';
        const options = f.getOptions();
        fields.push({
          name,
          kind: 'optionList',
          value: selected,
          options,
          readOnly,
          required,
          pageNumber: pageIdx + 1,
        });
        if (topRect) {
          editableSpecs.push({
            id: `existing_ol_${++specIdx}_${name}`,
            name,
            kind: 'dropdown',
            pageNumber: pageIdx + 1,
            ...topRect,
            defaultValue: selected,
            options,
            required,
            readOnly,
            fontFamily: parsedFmt.fontFamily || 'Helvetica',
            fontSize: parsedFmt.fontSize ?? 10,
            textColorHex: parsedFmt.textColorHex || '#0f172a',
            textAlign,
            isExisting: true,
            originalFieldName: name,
            isModified: false,
          });
        }
      } else {
        fields.push({
          name,
          kind: 'other',
          value: '',
          readOnly,
          required,
          pageNumber: pageIdx + 1,
        });
      }
    }
  } catch {
    // PDF has no AcroForm dictionary yet
  }

  // Annotate editable specs with isNonCore from embedded session config
  for (const spec of editableSpecs) {
    if (nonCoreSet.has(spec.name)) {
      spec.isNonCore = true;
    }
  }

  const wasFlattenedHint = fields.length === 0 && detectWasFlattenedPdf(pdfDoc);
  return { pageCount, fields, editableSpecs, wasFlattenedHint, sessionConfig };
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
  overrideFontName?: string,
): string {
  const alias = overrideFontName || ACRO_FONT_META[fontFamily]?.alias || 'Helv';
  const fs = clampAcroFontSize(fontSize);
  const { r, g, b } = hexToRgb01(colorHex || '#0f172a');
  return `/${alias} ${fs} Tf ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg`;
}

function ensureAcroFormFontResources(
  pdfDoc: PDFDocument,
  form: ReturnType<PDFDocument['getForm']>,
  embeddedFonts: Record<AcroFormFontFamily, PDFFont>,
  indicFont?: PDFFont | null,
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
    if (indicFont && indicFont.ref && indicFont.name) {
      fontDict.set(PDFName.of(indicFont.name), indicFont.ref);
      acroDict.set(
        PDFName.of('DA'),
        PDFString.of(`/${indicFont.name} 10.5 Tf 0.059 0.090 0.165 rg`),
      );
    } else if (!acroDict.has(PDFName.of('DA'))) {
      // Ensure AcroForm-level /DA also never falls back to 0 Tf (auto-giant)
      acroDict.set(PDFName.of('DA'), PDFString.of('/Helv 10 Tf 0.059 0.090 0.165 rg'));
    }
    // CRITICAL FOR INDIC & UNICODE TEXT (Telugu, Hindi, Tamil, Kannada, Malayalam, etc.):
    // Setting /NeedAppearances true together with the embedded full Latin+Indic TrueType CIDFont
    // in /DR /Font lets Adobe Acrobat, Foxit, Chrome, Edge, and Preview render live typed Indic glyphs cleanly!
    acroDict.set(PDFName.of('NeedAppearances'), PDFBool.True);
  } catch {
    // Non-fatal fallback
  }
}

function applyAcroFieldTextFormat(
  field: PDFTextField | PDFDropdown | PDFOptionList,
  fmt: AcroFormTextFormatOptions,
  embeddedFonts: Record<AcroFormFontFamily, PDFFont>,
  indicFont?: PDFFont | null,
) {
  const family: AcroFormFontFamily =
    fmt.fontFamily && ACRO_FONT_META[fmt.fontFamily] ? fmt.fontFamily : 'Helvetica';
  const fs = clampAcroFontSize(fmt.fontSize);
  const colorHex = fmt.textColorHex || '#0f172a';
  const fname = field.getName();
  const isInternalControl =
    fname === DOCFLOW_TIMER_DISPLAY_FIELD ||
    fname === DOCFLOW_TIMER_STATE_FIELD ||
    fname === DOCFLOW_START_BUTTON_FIELD ||
    fname === DOCFLOW_OMR_ANSWER_KEY_FIELD ||
    fname === DOCFLOW_OMR_SUBMITTED_FIELD;
  const activeIndicFont = !isInternalControl && indicFont ? indicFont : null;
  const daStr = buildAcroDefaultAppearanceString(
    family,
    fs,
    colorHex,
    activeIndicFont?.name,
  );
  const matchedFont = activeIndicFont || embeddedFonts[family] || embeddedFonts.Helvetica;

  // Check if field currently holds non-WinAnsi Unicode / Indic text
  const rawV = decodePdfStringValue(field.acroField.dict.get(PDFName.of('V')));
  const hasUnicodeText = hasNonWinAnsiChars(rawV);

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
      if (hasUnicodeText && !activeIndicFont) {
        // Without an embedded Unicode TrueType font, drop WinAnsi /AP so viewers synthesize glyphs from UTF-16BE /V
        widget.dict.delete(PDFName.of('AP'));
      }
    }
  } catch {
    // Keep going
  }

  let updatedWithIndicFont = false;
  if (activeIndicFont) {
    try {
      if (field instanceof PDFTextField || field instanceof PDFDropdown || field instanceof PDFOptionList) {
        field.updateAppearances(activeIndicFont);
        updatedWithIndicFont = true;
      }
    } catch {
      // If text contains a script outside activeIndicFont, drop stale /AP so viewer uses /NeedAppearances
      for (const widget of field.acroField.getWidgets()) {
        widget.dict.delete(PDFName.of('AP'));
      }
    }
  } else if (!hasUnicodeText) {
    try {
      if (field instanceof PDFTextField || field instanceof PDFDropdown || field instanceof PDFOptionList) {
        field.defaultUpdateAppearances(matchedFont);
      }
    } catch {
      // Fallback if field has no widgets yet or non-WinAnsi characters
    }
  }

  // Re-assert exact custom /DA (with color & font resource name) after updateAppearances
  // because pdf-lib's updateAppearances may rewrite /DA without custom ink color
  try {
    const postDa = buildAcroDefaultAppearanceString(
      family,
      fs,
      colorHex,
      activeIndicFont?.name,
    );
    field.acroField.dict.set(PDFName.of('DA'), PDFString.of(postDa));
    for (const widget of field.acroField.getWidgets()) {
      widget.dict.set(PDFName.of('DA'), PDFString.of(postDa));
      if (hasUnicodeText && !updatedWithIndicFont) {
        widget.dict.delete(PDFName.of('AP'));
      }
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
    // Allow single keystrokes AND Indic / Unicode phonetic IME syllable/word commits (e.g. Telugu/Hindi IME),
    // while blocking multi-word, multi-line, or bulk clipboard pastes!
    jsParts.push(
      'if (event.change && (event.change.length > 24 || /[\\r\\n]/.test(event.change) || (event.change.length > 1 && /\\s+\\S/.test(event.change.trim())))) { app.beep(0); event.rc = false; }',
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

function createSignatureFieldAppearanceStream(
  pdfDoc: PDFDocument,
  width: number,
  height: number,
  font: PDFFont,
  label = 'Click to Sign',
) {
  const w = Math.max(20, width);
  const h = Math.max(16, height);
  const fmt = (n: number) => n.toFixed(2);
  const safeLabel = (label || 'Click to Sign')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .slice(0, 42);
  const fs = Math.max(7.5, Math.min(10, h * 0.28));
  const baselineY = Math.max(4, Math.min(10, h * 0.22));
  const textY = Math.min(h - fs - 3, baselineY + 4);

  const ops = [
    'q',
    // Soft blue tint fill + crisp slate-blue border
    '0.941 0.969 1.000 rg',
    `0 0 ${fmt(w)} ${fmt(h)} re f`,
    '0.145 0.388 0.922 RG',
    '1 w',
    `0.5 0.5 ${fmt(w - 1)} ${fmt(h - 1)} re S`,
    // Subtle signature baseline
    '0.580 0.639 0.722 RG',
    '0.6 w',
    `6 ${fmt(baselineY)} m ${fmt(w - 6)} ${fmt(baselineY)} l S`,
    // Hint text
    'BT',
    `/Helv ${fmt(fs)} Tf`,
    '0.278 0.333 0.412 rg',
    `8 ${fmt(textY)} Td`,
    `(${safeLabel}) Tj`,
    'ET',
    'Q',
  ].join('\n');

  const stream = pdfDoc.context.flateStream(ops, {
    Type: 'XObject',
    Subtype: 'Form',
    FormType: 1,
    BBox: [0, 0, w, h],
    Resources: {
      Font: {
        Helv: font.ref,
      },
    },
  });
  return pdfDoc.context.register(stream);
}

function createNativeSignatureField(
  pdfDoc: PDFDocument,
  form: ReturnType<PDFDocument['getForm']>,
  page: ReturnType<PDFDocument['getPages']>[number],
  opts: {
    fieldName: string;
    x: number;
    y: number;
    width: number;
    height: number;
    required?: boolean;
    readOnly?: boolean;
    font: PDFFont;
  },
) {
  const context = pdfDoc.context;
  const apRef = createSignatureFieldAppearanceStream(
    pdfDoc,
    opts.width,
    opts.height,
    opts.font,
    'Click to Sign',
  );
  let ff = 0;
  if (opts.readOnly) ff |= 1;
  if (opts.required) ff |= 2;

  const widgetDict = context.obj({
    Type: PDFName.of('Annot'),
    Subtype: PDFName.of('Widget'),
    FT: PDFName.of('Sig'),
    T: PDFString.of(opts.fieldName),
    TU: PDFString.of(`${opts.fieldName} — Click to Sign (Draw, Type, Upload, or Digital Certificate)`),
    Rect: [opts.x, opts.y, opts.x + opts.width, opts.y + opts.height],
    P: page.ref,
    F: PDFNumber.of(4), // Print flag
    ...(ff > 0 ? { Ff: PDFNumber.of(ff) } : {}),
    BS: context.obj({ W: 1, S: PDFName.of('S') }),
    MK: context.obj({
      BC: [0.15, 0.35, 0.72],
      BG: [0.94, 0.97, 1],
    }),
    AP: context.obj({ N: apRef }),
  });
  const widgetRef = context.register(widgetDict);

  const existingAnnots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
  if (existingAnnots) {
    existingAnnots.push(widgetRef);
  } else {
    const arr = PDFArray.withContext(context);
    arr.push(widgetRef);
    page.node.set(PDFName.of('Annots'), arr);
  }

  const acroDict = form.acroForm.dict;
  const fieldsArr = acroDict.lookupMaybe(PDFName.of('Fields'), PDFArray);
  if (fieldsArr) {
    fieldsArr.push(widgetRef);
  } else {
    const fresh = PDFArray.withContext(context);
    fresh.push(widgetRef);
    acroDict.set(PDFName.of('Fields'), fresh);
  }
}

function removeAcroFieldCompletely(
  pdfDoc: PDFDocument,
  form: ReturnType<PDFDocument['getForm']>,
  targetName: string,
): boolean {
  const context = pdfDoc.context;
  const pages = pdfDoc.getPages();
  const refsToPurge = new Set<string>();

  try {
    const field = form.getField(targetName);
    const fieldRef = context.getObjectRef(field.acroField.dict);
    if (fieldRef) refsToPurge.add(fieldRef.toString());
    for (const wgt of field.acroField.getWidgets()) {
      const wRef = context.getObjectRef(wgt.dict);
      if (wRef) refsToPurge.add(wRef.toString());
    }
    try {
      form.removeField(field);
    } catch {
      // Fall through to manual dictionary removal below
    }
  } catch {
    // Field might be a raw /FT /Sig dictionary not exposed cleanly by getField
  }

  // Also scan AcroForm /Fields for any matching /T entry (including /FT /Sig)
  const acroDict = form.acroForm.dict;
  const fieldsArr = acroDict.lookupMaybe(PDFName.of('Fields'), PDFArray);
  if (fieldsArr) {
    for (let i = fieldsArr.size() - 1; i >= 0; i--) {
      const ref = fieldsArr.get(i);
      const dict = context.lookup(ref);
      const refKey = ref?.toString() || '';
      let matches = refsToPurge.has(refKey);
      if (!matches && dict instanceof PDFDict) {
        const tStr = decodePdfStringValue(dict.get(PDFName.of('T')));
        if (tStr === targetName) {
          matches = true;
          if (refKey) refsToPurge.add(refKey);
          const kids = dict.lookupMaybe(PDFName.of('Kids'), PDFArray);
          if (kids) {
            for (let k = 0; k < kids.size(); k++) {
              const kRef = kids.get(k);
              if (kRef) refsToPurge.add(kRef.toString());
            }
          }
        }
      }
      if (matches) {
        fieldsArr.remove(i);
      }
    }
  }

  if (refsToPurge.size === 0) return false;

  // Remove matching widget refs from every page's /Annots array (zero dangling refs!)
  for (const page of pages) {
    const annots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
    if (!annots) continue;
    for (let i = annots.size() - 1; i >= 0; i--) {
      const aRef = annots.get(i);
      if (aRef && refsToPurge.has(aRef.toString())) {
        annots.remove(i);
      }
    }
  }
  return true;
}

function cleanDanglingPageAnnots(pdfDoc: PDFDocument): void {
  const context = pdfDoc.context;
  for (const page of pdfDoc.getPages()) {
    const annots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
    if (!annots) continue;
    for (let i = annots.size() - 1; i >= 0; i--) {
      const raw = annots.get(i);
      if (raw instanceof PDFRef) {
        const resolved = context.lookup(raw);
        if (!resolved) {
          annots.remove(i);
        }
      }
    }
  }
}

function decodeBase64DataUrl(dataUrl: string): { bytes: Uint8Array; isPng: boolean } | null {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  const mime = match[1].toLowerCase();
  const binStr = atob(match[2]);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return { bytes, isPng: mime.includes('png') };
}

export async function fillAndCreatePdfForm(
  bytes: Uint8Array,
  options: {
    updates: Record<string, string | boolean>;
    newFields?: NewAcroFormFieldSpec[];
    /** Existing uploaded fields that the user visually moved, resized, or modified */
    modifiedFields?: NewAcroFormFieldSpec[];
    /** Existing uploaded field names that the user deleted in the designer */
    deletedFieldNames?: string[];
    /** Visual e-signatures (Draw / Type / Upload) placed into signature fields while filling */
    signatureStamps?: SignatureStampSpec[];
    /** Optional Start-gate & timed auto-lock session configuration (or null to explicitly remove) */
    sessionConfig?: TimedFormSessionConfig | null;
    textEdits?: DirectTextEditSpec[];
    flatten?: boolean;
    password?: string;
    formTextFormat?: AcroFormTextFormatOptions;
    disablePaste?: boolean;
    /** Stamp non-removable 123PDFWorld generator & Reader app footer with active clickable links on every page */
    addGeneratorFooter?: boolean;
    /** Embed a full Latin + Indic TrueType CIDFont so Adobe Acrobat displays Telugu/Hindi/Tamil/etc. visibly instead of dots */
    indicFontChoice?: IndicAcroFontChoice;
    /** Optional hidden prefilled OMR Answer Key for immediate or password-protected auto-evaluation */
    answerKey?: OmrAnswerKeyConfig;
    /** Mark the PDF as submitted by the candidate so password-protected evaluation unlocks */
    markOmrSubmitted?: boolean;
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

  // Resolve optional full Latin + Indic Unicode TrueType CIDFont (prevents Acrobat from showing dots ••• for Telugu/Hindi/etc.)
  const fontChoice: IndicAcroFontChoice = options.indicFontChoice || 'auto';
  let resolvedIndicScript: Exclude<IndicAcroFontChoice, 'auto' | 'none'> | null = null;
  if (fontChoice !== 'auto' && fontChoice !== 'none') {
    resolvedIndicScript = fontChoice;
  } else if (fontChoice === 'auto' && !options.flatten) {
    // 1. Fast check across form values, new fields, text edits, and document metadata
    const quickTextParts: string[] = [
      pdfDoc.getTitle() || '',
      pdfDoc.getSubject() || '',
    ];
    for (const v of Object.values(options.updates || {})) {
      if (typeof v === 'string' && v) quickTextParts.push(v);
    }
    for (const nf of [...(options.newFields || []), ...(options.modifiedFields || [])]) {
      if (nf.defaultValue) quickTextParts.push(nf.defaultValue);
      if (nf.placeholder) quickTextParts.push(nf.placeholder);
      if (nf.name) quickTextParts.push(nf.name);
    }
    for (const te of options.textEdits || []) {
      if (te.newText) quickTextParts.push(te.newText);
    }
    for (const f of form.getFields()) {
      const rawVal = decodePdfStringValue(f.acroField.dict.get(PDFName.of('V')));
      if (rawVal) quickTextParts.push(rawVal);
    }
    resolvedIndicScript = detectIndicScriptInText(quickTextParts.join(' '));

    // 2. Scan PDF page text (up to first 16 pages) to catch Indic questions or instructions like "Write in Telugu"
    if (!resolvedIndicScript) {
      let scanProxy: Awaited<ReturnType<typeof loadPdfJsDocument>> | null = null;
      try {
        scanProxy = await loadPdfJsDocument(bytes, options.password || undefined);
        const maxScan = Math.min(scanProxy.numPages, 16);
        let acc = '';
        for (let p = 1; p <= maxScan; p++) {
          const pg = await scanProxy.getPage(p);
          const tc = await pg.getTextContent();
          const pageTxt = tc.items
            .map((it) => ('str' in it && typeof it.str === 'string' ? it.str : ''))
            .join(' ');
          acc += ' ' + pageTxt;
          const hit = detectIndicScriptInText(pageTxt);
          if (hit) {
            resolvedIndicScript = hit;
            break;
          }
        }
        if (!resolvedIndicScript && acc) {
          resolvedIndicScript = detectIndicScriptInText(acc);
        }
      } catch {
        // Non-fatal if PDF.js text scan is unavailable
      } finally {
        if (scanProxy) {
          await destroyPdfProxy(scanProxy).catch(() => {});
        }
      }
    }
  }

  let indicEmbeddedFont: PDFFont | null = null;
  if (resolvedIndicScript && !options.flatten) {
    indicEmbeddedFont = await embedIndicAcroFont(pdfDoc, resolvedIndicScript);
  }

  ensureAcroFormFontResources(pdfDoc, form, embeddedFonts, indicEmbeddedFont);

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

  // 0.5 Remove deleted existing fields and remove old widgets for modified existing fields
  // (Untouched existing fields are NEVER touched, keeping their original OMR bubbles & formatting 100% intact!)
  const namesToRemove = new Set<string>(options.deletedFieldNames || []);
  const modifiedSpecs = (options.modifiedFields || []).filter((s) => Boolean(s.originalFieldName));
  for (const mod of modifiedSpecs) {
    if (mod.originalFieldName) {
      namesToRemove.add(mod.originalFieldName);
    }
  }
  for (const targetName of namesToRemove) {
    removeAcroFieldCompletely(pdfDoc, form, targetName);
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

  // 1. Apply value updates to remaining existing AcroForm fields
  const globalFmt = options.formTextFormat;
  const updatedFieldNames = new Set<string>();
  const stampedSigFieldNames = new Set<string>(
    (options.signatureStamps || []).map((s) => s.fieldName),
  );

  for (const [name, val] of Object.entries(options.updates || {})) {
    if (namesToRemove.has(name) || stampedSigFieldNames.has(name)) continue;
    try {
      const field = form.getField(name);
      if (field instanceof PDFSignature) continue;
      updatedFieldNames.add(name);
      if (field instanceof PDFTextField) {
        const textVal = String(val ?? '');
        const existingVal = field.getText() || '';
        // Only rewrite text appearance if value actually changed or caller explicitly requested custom format
        if (textVal === existingVal && !globalFmt) continue;
        const existingDa = decodePdfStringValue(field.acroField.dict.get(PDFName.of('DA')));
        const parsedExisting = parseDaString(existingDa);
        const effectiveFmt: AcroFormTextFormatOptions = {
          fontFamily: globalFmt?.fontFamily || parsedExisting.fontFamily || 'Helvetica',
          fontSize: clampAcroFontSize(globalFmt?.fontSize ?? parsedExisting.fontSize ?? 10),
          textColorHex: globalFmt?.textColorHex || parsedExisting.textColorHex || '#0f172a',
          textAlign: globalFmt?.textAlign,
        };
        if (hasNonWinAnsiChars(textVal)) {
          // Store genuine UTF-16BE Unicode / Indic text in /V so Adobe Acrobat, Chrome, Edge, Firefox & 123PDFReader
          // display and allow editing Indic scripts natively (with /NeedAppearances true)!
          field.acroField.dict.set(PDFName.of('V'), PDFHexString.fromText(textVal));
          for (const widget of field.acroField.getWidgets()) {
            widget.dict.delete(PDFName.of('AP'));
            if (options.flatten) {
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
          }
        } else {
          field.setText(textVal);
        }
        formattedFieldsQueue.push({ field, fmt: effectiveFmt });
      } else if (field instanceof PDFCheckBox) {
        const nextChecked = Boolean(val);
        if (nextChecked !== field.isChecked()) {
          if (nextChecked) field.check();
          else field.uncheck();
        }
      } else if (field instanceof PDFDropdown) {
        const s = String(val ?? '');
        const prev = field.getSelected()[0] || '';
        if (s !== prev) {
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
          const existingDa = decodePdfStringValue(field.acroField.dict.get(PDFName.of('DA')));
          const parsedExisting = parseDaString(existingDa);
          formattedFieldsQueue.push({
            field,
            fmt: {
              fontFamily: globalFmt?.fontFamily || parsedExisting.fontFamily || 'Helvetica',
              fontSize: clampAcroFontSize(globalFmt?.fontSize ?? parsedExisting.fontSize ?? 10),
              textColorHex: globalFmt?.textColorHex || parsedExisting.textColorHex || '#0f172a',
              textAlign: globalFmt?.textAlign,
            },
          });
        } else if (globalFmt) {
          formattedFieldsQueue.push({ field, fmt: globalFmt });
        }
      } else if (field instanceof PDFRadioGroup) {
        const s = String(val ?? '').replace(/^\//, '');
        const prev = field.getSelected() || '';
        if (s !== prev) {
          if (!s) {
            field.clear();
          } else if (!hasNonWinAnsiChars(s)) {
            const opts = field.getOptions();
            if (opts.includes(s)) {
              field.select(s);
            } else {
              const match = opts.find((o) => o.trim().toLowerCase() === s.trim().toLowerCase());
              if (match) {
                field.select(match);
              } else {
                // PDF.js often reports internal widget AP key ('0', '1', '2', '3') while pdf-lib /Opt stores ('A', 'B', 'C', 'D')
                const widgets = field.acroField.getWidgets();
                const matchedIdx = widgets.findIndex((wgt) => {
                  const onKey = wgt.getOnValue()?.decodeText()?.replace(/^\//, '') || '';
                  return onKey === s;
                });
                if (matchedIdx >= 0 && opts[matchedIdx] !== undefined) {
                  field.select(opts[matchedIdx]);
                } else {
                  const numericIdx = /^\d+$/.test(s) ? parseInt(s, 10) : -1;
                  if (numericIdx >= 0 && opts[numericIdx] !== undefined) {
                    field.select(opts[numericIdx]);
                  }
                }
              }
            }
          }
        }
      } else if (field instanceof PDFOptionList) {
        const s = String(val ?? '');
        const prev = field.getSelected()[0] || '';
        if (s !== prev) {
          if (!s) {
            field.clear();
          } else if (!hasNonWinAnsiChars(s)) {
            field.select(s);
          }
        }
        if (globalFmt) {
          formattedFieldsQueue.push({ field, fmt: globalFmt });
        }
      }
    } catch {
      // Skip field if removed or invalid
    }
  }

  // If caller provided global formTextFormat OR an embedded Indic Unicode TrueType font is active,
  // upgrade remaining user text/dropdown fields so Acrobat renders Indic scripts visibly (never dots •••)!
  if (globalFmt || indicEmbeddedFont) {
    for (const f of form.getFields()) {
      const fn = f.getName();
      if (
        updatedFieldNames.has(fn) ||
        fn === DOCFLOW_START_BUTTON_FIELD ||
        fn === DOCFLOW_TIMER_DISPLAY_FIELD ||
        fn === DOCFLOW_TIMER_STATE_FIELD ||
        fn === DOCFLOW_OMR_ANSWER_KEY_FIELD ||
        fn === DOCFLOW_OMR_SUBMITTED_FIELD
      ) {
        continue;
      }
      if (f instanceof PDFTextField || f instanceof PDFDropdown) {
        if (globalFmt) {
          formattedFieldsQueue.push({ field: f, fmt: globalFmt });
        } else {
          const existingDa = decodePdfStringValue(f.acroField.dict.get(PDFName.of('DA')));
          const parsedExisting = parseDaString(existingDa);
          formattedFieldsQueue.push({
            field: f,
            fmt: {
              fontFamily: parsedExisting.fontFamily || 'Helvetica',
              fontSize: clampAcroFontSize(parsedExisting.fontSize ?? 10.5),
              textColorHex: parsedExisting.textColorHex || '#0f172a',
            },
          });
        }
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

  // 2. Create brand-new AND modified-existing interactive AcroForm fields
  const fieldsToCreate: NewAcroFormFieldSpec[] = [
    ...modifiedSpecs,
    ...(options.newFields || []).filter((s) => !s.isExisting),
  ];

  const existingNames = new Set(form.getFields().map((f) => f.getName()));
  // Track OMR bubble widgets so we apply authentic circular Bezier /AP streams cleanly
  const pendingOmrAppearances: Array<{
    widget: ReturnType<PDFCheckBox['acroField']['getWidgets']>[number];
    fallbackOnName: string;
    size: number;
    label: string;
    color: { r: number; g: number; b: number };
  }> = [];

  for (const spec of fieldsToCreate) {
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
          if (spec.readOnly) cb.enableReadOnly();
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
        const rg = form.createRadioGroup(uniqueName);
        if (spec.required) rg.enableRequired();
        if (spec.readOnly) rg.enableReadOnly();
        const usedOptKeys = new Set<string>();
        let selectedKeyToApply: string | null = null;

        for (const b of bubbles) {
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
            // ignore
          }
        }
      }
    } else if (spec.kind === 'checkbox') {
      const cb = form.createCheckBox(uniqueName);
      if (spec.required) cb.enableRequired();
      if (spec.readOnly) cb.enableReadOnly();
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
      if (spec.readOnly) dd.enableReadOnly();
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
    } else if (spec.kind === 'signature' && spec.signatureMode !== 'text-box') {
      // Genuine ISO 32000 Digital Signature Field (/FT /Sig):
      // Opens native Signature / Certificate wizard in Adobe Acrobat, Foxit, Preview, etc.
      // AND opens our full 4-tab E-Sign modal (Draw, Type, Upload, Certificate) in DocFlow Readers!
      createNativeSignatureField(pdfDoc, form, page, {
        fieldName: uniqueName,
        x: pdfX,
        y: pdfY,
        width: w,
        height: h,
        required: spec.required,
        readOnly: spec.readOnly,
        font,
      });
      if (!spec.isExisting) {
        page.drawText('Sign here:', {
          x: pdfX,
          y: Math.min(crop.y + crop.height - 9, pdfY + h + 3),
          size: 8,
          font,
          color: rgb(0.25, 0.35, 0.55),
        });
      }
    } else {
      const tf = form.createTextField(uniqueName);
      if (spec.required) tf.enableRequired();
      if (spec.readOnly) tf.enableReadOnly();

      const isDescriptive = spec.kind === 'textarea';
      if (isDescriptive) {
        tf.enableMultiline();
        tf.enableScrolling();
      }

      const maxWords =
        isDescriptive && typeof spec.maxWords === 'number' && spec.maxWords > 0
          ? Math.max(1, Math.min(5000, Math.round(spec.maxWords)))
          : undefined;
      const shouldDisablePaste =
        spec.kind !== 'signature' && Boolean(options.disablePaste || spec.disablePaste);

      if (maxWords) {
        tf.setMaxLength(Math.min(45000, Math.max(30, maxWords * 9)));
      }

      applyTextFieldKeystrokeGuards(pdfDoc, tf, {
        fieldName: uniqueName,
        kind: spec.kind,
        placeholder:
          spec.kind === 'signature'
            ? `${uniqueName} — Sign here (e-Sign)`
            : spec.placeholder,
        maxWords,
        disablePaste: shouldDisablePaste,
      });

      const tfFmt: AcroFormTextFormatOptions = {
        fontFamily: spec.fontFamily || 'Helvetica',
        fontSize: clampAcroFontSize(spec.fontSize ?? 10),
        textColorHex: spec.textColorHex || '#0f172a',
        textAlign: spec.textAlign || 'left',
      };

      const defVal = spec.defaultValue || (spec.kind === 'date' && spec.placeholder ? spec.placeholder : '');
      if (defVal && hasNonWinAnsiChars(defVal)) {
        tf.acroField.dict.set(PDFName.of('V'), PDFHexString.fromText(defVal));
        if (options.flatten) {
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
        }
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

      if (spec.kind === 'signature' && !spec.isExisting) {
        page.drawText('Sign here:', {
          x: pdfX,
          y: Math.min(crop.y + crop.height - 9, pdfY + h + 3),
          size: 8,
          font,
          color: rgb(0.25, 0.35, 0.55),
        });
      } else if (maxWords && !spec.isExisting) {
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

  // CRITICAL: NEVER call global `form.updateFieldAppearances(font)`!
  // Calling it globally destroys custom circular OMR bubble /AP streams and reformats untouched existing fields.
  // Instead, update appearances ONLY for newly created basic checkboxes/radios and explicitly queued formatted fields.
  for (const basicField of newlyCreatedBasicFields) {
    try {
      basicField.defaultUpdateAppearances();
    } catch {
      // ignore
    }
  }

  // Ensure any existing checkbox/radio lacking an /AP stream gets a default appearance without touching OMR streams
  for (const f of form.getFields()) {
    if (f instanceof PDFCheckBox || f instanceof PDFRadioGroup) {
      const hasAllAp = f.acroField.getWidgets().every((wgt) => wgt.dict.has(PDFName.of('AP')));
      if (!hasAllAp) {
        try {
          f.defaultUpdateAppearances();
        } catch {
          // ignore
        }
      }
    }
  }

  // Apply explicit custom font family (or embedded Indic Unicode font), explicit font size (never giant 0 Tf!), text color, and alignment
  for (const item of formattedFieldsQueue) {
    applyAcroFieldTextFormat(item.field, item.fmt, embeddedFonts, indicEmbeddedFont);
  }

  // Apply crisp circular Bezier OMR appearance streams ONLY on newly created/modified OMR widgets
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

  // 3. Apply visual e-signature stamps (Draw / Type Full Name / Upload Image) cleanly into signature boxes
  for (const stamp of options.signatureStamps || []) {
    const decoded = decodeBase64DataUrl(stamp.dataUrl);
    if (!decoded) continue;
    const pageIdx = Math.max(0, Math.min(pages.length - 1, (stamp.pageNumber || 1) - 1));
    const page = pages[pageIdx];
    const crop = page.getCropBox();
    const boxW = Math.max(16, stamp.width * crop.width);
    const boxH = Math.max(12, stamp.height * crop.height);
    const boxX = crop.x + stamp.x * crop.width;
    const boxY = crop.y + crop.height - (stamp.y + stamp.height) * crop.height;

    try {
      const embeddedImg = decoded.isPng
        ? await pdfDoc.embedPng(decoded.bytes)
        : await pdfDoc.embedJpg(decoded.bytes);

      // Remove unsigned placeholder widget for visual Draw/Type/Upload signatures so no "Click to Sign"
      // box covers the signature, OR keep /FT /Sig intact when binding a PKCS#7 Digital Certificate!
      if (!stamp.preserveField) {
        removeAcroFieldCompletely(pdfDoc, form, stamp.fieldName);
      } else {
        // Clear placeholder /AP stream on the /FT /Sig widget so the crisp drawn certificate seal shows underneath
        try {
          const acroDict = form.acroForm.dict;
          const fieldsArr = acroDict.lookupMaybe(PDFName.of('Fields'), PDFArray);
          if (fieldsArr) {
            for (let i = 0; i < fieldsArr.size(); i++) {
              const fDict = pdfDoc.context.lookup(fieldsArr.get(i));
              if (fDict instanceof PDFDict && decodePdfStringValue(fDict.get(PDFName.of('T'))) === stamp.fieldName) {
                fDict.delete(PDFName.of('AP'));
              }
            }
          }
        } catch {
          // non-fatal
        }
      }

      // Draw crisp signature box background + border + aspect-preserving signature image
      page.drawRectangle({
        x: boxX,
        y: boxY,
        width: boxW,
        height: boxH,
        color: rgb(1, 1, 1),
        borderColor: rgb(0.15, 0.35, 0.72),
        borderWidth: 0.75,
      });

      const pad = Math.min(4, boxH * 0.1);
      const availW = Math.max(8, boxW - pad * 2);
      const availH = Math.max(8, boxH - pad * 2);
      const imgAspect = embeddedImg.width / Math.max(1, embeddedImg.height);
      let drawW = availW;
      let drawH = drawW / imgAspect;
      if (drawH > availH) {
        drawH = availH;
        drawW = drawH * imgAspect;
      }
      page.drawImage(embeddedImg, {
        x: boxX + (boxW - drawW) / 2,
        y: boxY + (boxH - drawH) / 2,
        width: drawW,
        height: drawH,
      });
    } catch {
      // Non-fatal if image fails to embed
    }
  }

  // 4. Apply optional Start-button gate, Countdown Timer, Auto-Lock & Acrobat/Foxit Document-Level JavaScript
  const setDocumentLevelJavaScript = (scriptName: string, jsCode: string | null) => {
    try {
      const catalog = pdfDoc.catalog;
      let namesDict = catalog.lookupMaybe(PDFName.of('Names'), PDFDict);
      if (!namesDict) {
        if (!jsCode) return;
        namesDict = pdfDoc.context.obj({});
        catalog.set(PDFName.of('Names'), namesDict);
      }
      let jsTree = namesDict.lookupMaybe(PDFName.of('JavaScript'), PDFDict);
      if (!jsTree) {
        if (!jsCode) return;
        jsTree = pdfDoc.context.obj({ Names: pdfDoc.context.obj([]) });
        namesDict.set(PDFName.of('JavaScript'), jsTree);
      }
      let jsArr = jsTree.lookupMaybe(PDFName.of('Names'), PDFArray);
      if (!jsArr) {
        jsArr = pdfDoc.context.obj([]);
        jsTree.set(PDFName.of('Names'), jsArr);
      }
      // Remove any existing entry with matching scriptName (stored as [name, actionRef, ...])
      for (let i = jsArr.size() - 2; i >= 0; i -= 2) {
        const keyStr = decodePdfStringValue(jsArr.get(i));
        if (keyStr === scriptName) {
          jsArr.remove(i + 1);
          jsArr.remove(i);
        }
      }
      if (jsCode) {
        const jsActionRef = pdfDoc.context.register(
          pdfDoc.context.obj({
            Type: PDFName.of('Action'),
            S: PDFName.of('JavaScript'),
            JS: PDFHexString.fromText(jsCode),
          }),
        );
        jsArr.push(PDFString.of(scriptName));
        jsArr.push(jsActionRef);
      }
    } catch {
      // Non-fatal if catalog /Names cannot be updated
    }
  };

  if (options.sessionConfig !== undefined && !options.flatten) {
    // Always remove old internal Acrobat Start/Timer controls & doc-level timer JS first to prevent duplicates
    removeAcroFieldCompletely(pdfDoc, form, DOCFLOW_START_BUTTON_FIELD);
    removeAcroFieldCompletely(pdfDoc, form, DOCFLOW_TIMER_DISPLAY_FIELD);
    removeAcroFieldCompletely(pdfDoc, form, DOCFLOW_TIMER_STATE_FIELD);
    setDocumentLevelJavaScript('DocFlowTimerEngine', null);

    const cfg = options.sessionConfig;
    writeTimedFormSessionToPdf(pdfDoc, cfg);

    if (cfg && (cfg.requireStartButton || cfg.lockedAfterExpiry)) {
      const nonCoreSet = new Set(cfg.nonCoreFieldNames || []);

      // Lock all core fields (ReadOnly bit 1) while keeping non-core fields (Name, Date, Signature, etc.) editable
      for (const f of form.getFields()) {
        const fname = f.getName();
        if (
          fname === DOCFLOW_START_BUTTON_FIELD ||
          fname === DOCFLOW_TIMER_DISPLAY_FIELD ||
          fname === DOCFLOW_TIMER_STATE_FIELD ||
          fname === DOCFLOW_OMR_ANSWER_KEY_FIELD ||
          fname === DOCFLOW_OMR_SUBMITTED_FIELD
        ) {
          continue;
        }
        const isNonCore = nonCoreSet.has(fname);
        if (isNonCore) {
          try {
            f.disableReadOnly();
          } catch {
            // Clear bit 1 manually for PDFSignature
            const ffObj = f.acroField.dict.lookupMaybe(PDFName.of('Ff'), PDFNumber);
            const curFf = ffObj ? ffObj.asNumber() : 0;
            f.acroField.dict.set(PDFName.of('Ff'), PDFNumber.of(curFf & ~1));
          }
        } else {
          try {
            f.enableReadOnly();
          } catch {
            const ffObj = f.acroField.dict.lookupMaybe(PDFName.of('Ff'), PDFNumber);
            const curFf = ffObj ? ffObj.asNumber() : 0;
            f.acroField.dict.set(PDFName.of('Ff'), PDFNumber.of(curFf | 1));
          }
        }
      }

      // If active (not yet finalized/expired), embed a real clickable Start / Continue Button + Timer Display + hidden persistent State + Document-Level JS
      if (cfg.requireStartButton && !cfg.lockedAfterExpiry && pages[0]) {
        const p1 = pages[0];
        const crop1 = p1.getCropBox();
        const initialBudgetSecs =
          cfg.enableTimer && cfg.durationMinutes > 0 ? Math.round(cfg.durationMinutes * 60) : 0;
        const effectiveTotalSecs =
          initialBudgetSecs > 0
            ? typeof cfg.remainingSeconds === 'number' && cfg.remainingSeconds >= 0
              ? Math.min(initialBudgetSecs, Math.round(cfg.remainingSeconds))
              : initialBudgetSecs
            : 0;
        const initialElapsedSecs =
          cfg.enableTimer && typeof cfg.elapsedSeconds === 'number'
            ? Math.max(0, Math.round(cfg.elapsedSeconds))
            : initialBudgetSecs > 0 && effectiveTotalSecs < initialBudgetSecs
              ? Math.max(0, initialBudgetSecs - effectiveTotalSecs)
              : 0;
        const isResumingSavedDraft =
          initialElapsedSecs > 0 || (initialBudgetSecs > 0 && effectiveTotalSecs < initialBudgetSecs);

        const freshStartLabel = (cfg.startButtonLabel || 'Start Filling').slice(0, 28);
        const startLabel = isResumingSavedDraft ? 'Continue' : freshStartLabel;
        const btnW = Math.min(144, Math.max(96, Math.max(startLabel.length, freshStartLabel.length) * 6.5 + 24));
        const btnH = 22;
        const btnX = Math.max(crop1.x + 8, crop1.x + crop1.width - btnW - 14);
        const btnY = Math.max(crop1.y + 8, crop1.y + crop1.height - btnH - 10);

        const startBtn = form.createButton(DOCFLOW_START_BUTTON_FIELD);
        startBtn.addToPage(startLabel, p1, {
          x: btnX,
          y: btnY,
          width: btnW,
          height: btnH,
          font: fontBold,
          textColor: rgb(1, 1, 1),
          backgroundColor: isResumingSavedDraft ? rgb(0.11, 0.31, 0.72) : rgb(0.06, 0.46, 0.34),
          borderColor: isResumingSavedDraft ? rgb(0.08, 0.22, 0.56) : rgb(0.04, 0.35, 0.25),
          borderWidth: 1,
        });
        startBtn.acroField.dict.set(
          PDFName.of('TU'),
          PDFString.of(
            isResumingSavedDraft
              ? 'Click Continue to unlock fillable fields and resume the timer from remaining time'
              : 'Click Start to unlock fillable fields and begin the timer',
          ),
        );

        if (cfg.enableTimer) {
          const timerW = 124;
          const timerX = Math.max(crop1.x + 8, btnX - timerW - 6);
          const timerTf = form.createTextField(DOCFLOW_TIMER_DISPLAY_FIELD);
          timerTf.enableReadOnly();
          const fmtInit = (secs: number) => {
            const h = Math.floor(secs / 3600);
            const m = Math.floor((secs % 3600) / 60);
            const s = secs % 60;
            const mm = String(m).padStart(2, '0');
            const ss = String(s).padStart(2, '0');
            return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
          };
          const initStr =
            effectiveTotalSecs > 0
              ? `${isResumingSavedDraft ? 'Paused' : 'Time'}: ${fmtInit(effectiveTotalSecs)}`
              : initialElapsedSecs > 0
                ? `Paused: ${fmtInit(initialElapsedSecs)}`
                : 'Timer: Ready';
          timerTf.setText(initStr);
          timerTf.addToPage(p1, {
            x: timerX,
            y: btnY,
            width: timerW,
            height: btnH,
            borderWidth: 1,
            borderColor: rgb(0.2, 0.32, 0.56),
            backgroundColor: rgb(0.94, 0.96, 1),
          });
          applyAcroFieldTextFormat(
            timerTf,
            {
              fontFamily: 'Helvetica-Bold',
              fontSize: 9,
              textColorHex: '#1e3a8a',
              textAlign: 'center',
            },
            embeddedFonts,
          );

          // Hidden persistent timer state field saved automatically by Acrobat/Foxit/123PDFReader on Save
          // so reopening the PDF locks fields until clicking "Continue" and resumes strictly from remaining time!
          const stateTf = form.createTextField(DOCFLOW_TIMER_STATE_FIELD);
          stateTf.enableReadOnly();
          stateTf.setText(
            JSON.stringify({
              rem: effectiveTotalSecs,
              elap: initialElapsedSecs,
              locked: 0,
            }),
          );
          stateTf.addToPage(p1, {
            x: crop1.x + 1,
            y: crop1.y + 1,
            width: 2,
            height: 2,
            borderWidth: 0,
          });
          for (const sw of stateTf.acroField.getWidgets()) {
            // Bit 2 (value 2) = Hidden annotation flag (invisible in print & screen, value preserved on Save)
            sw.dict.set(PDFName.of('F'), PDFNumber.of(2));
          }
        }

        // Embed Document-Level JavaScript engine for Adobe Acrobat Reader (9/X/XI/DC), Foxit (9+), PDF-XChange (8+)
        // On reopen: re-locks core fields, unhides button with "Continue" caption, displays paused remaining time,
        // and only unlocks fields & resumes countdown from previous lapsed time once the user clicks "Continue"!
        const nonCoreJson = JSON.stringify(Array.from(nonCoreSet));
        const autoLockFlag = cfg.autoSaveAndLockOnExpiry !== false ? 'true' : 'false';
        const docLevelEngineJs = [
          `var _dfDoc = this;`,
          `var _dfTimer = null;`,
          `var _dfStarted = false;`,
          `var _dfLocked = false;`,
          `var _dfNonCore = ${nonCoreJson};`,
          `var _dfInitialBudget = ${initialBudgetSecs};`,
          `var _dfTotalSecs = ${effectiveTotalSecs};`,
          `var _dfPriorElapsed = ${initialElapsedSecs};`,
          `var _dfSessionElapsed = 0;`,
          `var _dfAutoLock = ${autoLockFlag};`,
          `function dfIsNonCore(n) {`,
          `  for (var i = 0; i < _dfNonCore.length; i++) { if (_dfNonCore[i] === n) return true; }`,
          `  return false;`,
          `}`,
          `function dfFmtTime(s) {`,
          `  var h = Math.floor(s / 3600);`,
          `  var m = Math.floor((s % 3600) / 60);`,
          `  var sec = s % 60;`,
          `  var mm = (m < 10 ? "0" : "") + m;`,
          `  var ss = (sec < 10 ? "0" : "") + sec;`,
          `  return h > 0 ? h + ":" + mm + ":" + ss : mm + ":" + ss;`,
          `}`,
          `function dfWriteState(doc, rem, elap, lockedFlag) {`,
          `  try {`,
          `    var sf = doc ? doc.getField("${DOCFLOW_TIMER_STATE_FIELD}") : null;`,
          `    if (sf) sf.value = '{"rem":' + Math.max(0, rem) + ',"elap":' + Math.max(0, elap) + ',"locked":' + (lockedFlag ? 1 : 0) + '}';`,
          `  } catch (e) {}`,
          `}`,
          `function dfSetCoreReadOnly(doc, roFlag) {`,
          `  if (!doc) return;`,
          `  for (var k = 0; k < doc.numFields; k++) {`,
          `    var nm = doc.getNthFieldName(k);`,
          `    if (nm === "${DOCFLOW_START_BUTTON_FIELD}" || nm === "${DOCFLOW_TIMER_DISPLAY_FIELD}" || nm === "${DOCFLOW_TIMER_STATE_FIELD}" || nm === "${DOCFLOW_OMR_ANSWER_KEY_FIELD}" || nm === "${DOCFLOW_OMR_SUBMITTED_FIELD}") continue;`,
          `    var ff = doc.getField(nm);`,
          `    if (!ff) continue;`,
          `    if (roFlag) {`,
          `      ff.readonly = !dfIsNonCore(nm);`,
          `    } else {`,
          `      ff.readonly = false;`,
          `    }`,
          `  }`,
          `}`,
          `function dfLockCoreFields(doc, labelText, alertMsg, triggerSave) {`,
          `  if (!doc) return;`,
          `  _dfLocked = true;`,
          `  dfSetCoreReadOnly(doc, true);`,
          `  var td = doc.getField("${DOCFLOW_TIMER_DISPLAY_FIELD}");`,
          `  if (td) td.value = labelText;`,
          `  var sb = doc.getField("${DOCFLOW_START_BUTTON_FIELD}");`,
          `  if (sb) sb.display = display.hidden;`,
          `  dfWriteState(doc, 0, _dfPriorElapsed + _dfSessionElapsed, true);`,
          `  if (alertMsg) { app.alert(alertMsg, 1); }`,
          `  if (triggerSave) {`,
          `    try { app.execMenuItem("Save"); } catch (e1) { try { app.execMenuItem("SaveAs"); } catch (e2) {} }`,
          `  }`,
          `}`,
          `function dfInitOnOpen(doc) {`,
          `  if (!doc) return;`,
          `  try {`,
          `    var sf = doc.getField("${DOCFLOW_TIMER_STATE_FIELD}");`,
          `    if (sf && sf.value && String(sf.value).charAt(0) === "{") {`,
          `      var raw = String(sf.value);`,
          `      var rmM = raw.match(/"rem"\\s*:\\s*(\\d+)/);`,
          `      var elM = raw.match(/"elap"\\s*:\\s*(\\d+)/);`,
          `      var lkM = raw.match(/"locked"\\s*:\\s*(1|true)/);`,
          `      if (rmM) { var rVal = parseInt(rmM[1], 10); if (!isNaN(rVal)) _dfTotalSecs = _dfInitialBudget > 0 ? Math.min(_dfInitialBudget, rVal) : rVal; }`,
          `      if (elM) { var eVal = parseInt(elM[1], 10); if (!isNaN(eVal)) _dfPriorElapsed = Math.max(_dfPriorElapsed, eVal); }`,
          `      if (lkM || (_dfInitialBudget > 0 && _dfTotalSecs <= 0)) {`,
          `        dfLockCoreFields(doc, "TIME UP - LOCKED", null, false);`,
          `        return;`,
          `      }`,
          `    }`,
          `    // ALWAYS lock core fields on open/reopen until user explicitly clicks Start or Continue!`,
          `    dfSetCoreReadOnly(doc, true);`,
          `    var isResume = (_dfPriorElapsed > 0) || (_dfInitialBudget > 0 && _dfTotalSecs > 0 && _dfTotalSecs < _dfInitialBudget);`,
          `    var sb = doc.getField("${DOCFLOW_START_BUTTON_FIELD}");`,
          `    if (sb) {`,
          `      sb.readonly = false;`,
          `      sb.display = display.visible;`,
          `      if (isResume) {`,
          `        try { sb.buttonSetCaption("Continue"); } catch (e1) {}`,
          `        try { sb.fillColor = ["RGB", 0.11, 0.31, 0.72]; } catch (e2) {}`,
          `        try { sb.userName = "Click Continue to unlock fields and resume the timer from remaining time"; } catch (e3) {}`,
          `      }`,
          `    }`,
          `    var td = doc.getField("${DOCFLOW_TIMER_DISPLAY_FIELD}");`,
          `    if (td) {`,
          `      if (_dfTotalSecs > 0) {`,
          `        td.value = (isResume ? "Paused: " : "Time: ") + dfFmtTime(_dfTotalSecs);`,
          `      } else if (isResume) {`,
          `        td.value = "Paused: " + dfFmtTime(_dfPriorElapsed);`,
          `      }`,
          `    }`,
          `  } catch (e) {}`,
          `}`,
          `dfInitOnOpen(this);`,
          `function dfTickSession() {`,
          `  if (!_dfDoc || _dfLocked) return;`,
          `  _dfSessionElapsed++;`,
          `  var totalElap = _dfPriorElapsed + _dfSessionElapsed;`,
          `  var td = _dfDoc.getField("${DOCFLOW_TIMER_DISPLAY_FIELD}");`,
          `  if (_dfTotalSecs > 0) {`,
          `    var rem = Math.max(0, _dfTotalSecs - _dfSessionElapsed);`,
          `    if (td) td.value = "Left: " + dfFmtTime(rem);`,
          `    dfWriteState(_dfDoc, rem, totalElap, rem <= 0);`,
          `    try { _dfDoc.dirty = true; } catch (e) {}`,
          `    if (rem <= 0) {`,
          `      if (_dfTimer) { try { app.clearInterval(_dfTimer); } catch (e) {} _dfTimer = null; }`,
          `      if (_dfAutoLock) {`,
          `        dfLockCoreFields(_dfDoc, "TIME UP - LOCKED", "Time is up! Core answers are now locked. Non-core fields (e.g. Name, Date, Signature) remain editable. Please save your PDF now.", true);`,
          `      }`,
          `    }`,
          `  } else {`,
          `    if (td) td.value = "Time: " + dfFmtTime(totalElap);`,
          `    dfWriteState(_dfDoc, 0, totalElap, false);`,
          `    try { _dfDoc.dirty = true; } catch (e) {}`,
          `  }`,
          `}`,
          `function dfStartSession(doc) {`,
          `  _dfDoc = doc || this;`,
          `  if (_dfLocked) {`,
          `    app.alert("The allowed time for this form has expired and core fields are permanently locked.", 1);`,
          `    return;`,
          `  }`,
          `  if (_dfStarted) return;`,
          `  _dfStarted = true;`,
          `  dfSetCoreReadOnly(_dfDoc, false);`,
          `  var sb = _dfDoc.getField("${DOCFLOW_START_BUTTON_FIELD}");`,
          `  if (sb) sb.display = display.hidden;`,
          cfg.enableTimer
            ? [
                `  var td = _dfDoc.getField("${DOCFLOW_TIMER_DISPLAY_FIELD}");`,
                `  if (td) td.value = _dfTotalSecs > 0 ? ("Left: " + dfFmtTime(_dfTotalSecs)) : ("Time: " + dfFmtTime(_dfPriorElapsed));`,
                `  if (_dfTimer) { try { app.clearInterval(_dfTimer); } catch (e) {} }`,
                `  _dfTimer = app.setInterval("dfTickSession()", 1000);`,
              ].join('\n')
            : '',
          `}`,
        ]
          .filter(Boolean)
          .join('\n');

        setDocumentLevelJavaScript('DocFlowTimerEngine', docLevelEngineJs);

        // Attach BOTH primary /A click action AND /AA /U MouseUp action so every JS-enabled PDF reader triggers Start!
        const buttonClickJs = `if (typeof dfStartSession === "function") { dfStartSession(this); }`;
        const jsAction = pdfDoc.context.register(
          pdfDoc.context.obj({
            Type: PDFName.of('Action'),
            S: PDFName.of('JavaScript'),
            JS: PDFHexString.fromText(buttonClickJs),
          }),
        );
        const aaDict = pdfDoc.context.obj({ U: jsAction });
        startBtn.acroField.dict.set(PDFName.of('A'), jsAction);
        startBtn.acroField.dict.set(PDFName.of('AA'), aaDict);
        for (const wgt of startBtn.acroField.getWidgets()) {
          wgt.dict.set(PDFName.of('A'), jsAction);
          wgt.dict.set(PDFName.of('AA'), aaDict);
        }
      }
    } else if (cfg === null) {
      // User explicitly disabled the Start gate — ensure previously gated fields aren't stuck ReadOnly
      for (const f of form.getFields()) {
        try {
          f.disableReadOnly();
        } catch {
          // ignore
        }
      }
    }
  }

  // Stamp non-removable branded generator footer with active clickable links on every page (idempotent)
  if (options.addGeneratorFooter) {
    stampGeneratorFooterOnPages(pdfDoc, pages, font, fontBold);
  }

  // Embed hidden prefilled OMR Answer Key envelope if configured by creator
  if (options.answerKey?.enabled && Object.keys(options.answerKey.answers || {}).length > 0) {
    const envelope = await encodeOmrAnswerKeyEnvelope(options.answerKey);
    embedOmrAnswerKeyInPdfDoc(pdfDoc, envelope);
  }
  if (options.markOmrSubmitted) {
    markOmrPdfSubmittedInPdfDoc(pdfDoc);
  }

  const fieldCount = form.getFields().filter(
    (f) =>
      f.getName() !== DOCFLOW_START_BUTTON_FIELD &&
      f.getName() !== DOCFLOW_TIMER_DISPLAY_FIELD &&
      f.getName() !== DOCFLOW_TIMER_STATE_FIELD &&
      f.getName() !== DOCFLOW_OMR_ANSWER_KEY_FIELD &&
      f.getName() !== DOCFLOW_OMR_SUBMITTED_FIELD,
  ).length;
  if (options.flatten) {
    form.flatten();
    cleanDanglingPageAnnots(pdfDoc);
  } else {
    cleanDanglingPageAnnots(pdfDoc);
  }

  // Render crisp 4x-DPI Unicode text into flattened fields containing non-Latin scripts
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

  // Save editable forms with useObjectStreams: false and updateFieldAppearances: false so
  // pdf-lib never overwrites custom OMR/button appearances or crashes WinAnsi-encoding Indic UTF-16BE text!
  const outBytes = options.flatten
    ? await saveAsPdf20(pdfDoc)
    : await pdfDoc.save({ useObjectStreams: false, updateFieldAppearances: false });

  return { bytes: outBytes, fieldCount, textEditCount };
}

/**
 * Stamps a non-removable footer directly into every page's immutable content stream,
 * with active clickable PDF /Link /URI annotations for 123pdfworld.com/tools and
 * a highlighted "123PDFWorld - Reader" link to the Microsoft Store reader app.
 * Idempotent: skips any page that already contains the 123pdfworld.com/tools link.
 */
function stampGeneratorFooterOnPages(
  pdfDoc: PDFDocument,
  pages: ReturnType<PDFDocument['getPages']>,
  fontRegular: PDFFont,
  fontBold: PDFFont,
): void {
  const seg1 = 'This form is generated using ';
  const segTools = DOCFLOW_FOOTER_TOOLS_URL;
  const seg2 = ' and better works with ';
  const segReader = '123PDFWorld - Reader';

  const appendUriLinkAnnot = (
    page: (typeof pages)[number],
    rect: [number, number, number, number],
    uri: string,
  ) => {
    const actionRef = pdfDoc.context.register(
      pdfDoc.context.obj({
        Type: PDFName.of('Action'),
        S: PDFName.of('URI'),
        URI: PDFString.of(uri),
      }),
    );
    const linkRef = pdfDoc.context.register(
      pdfDoc.context.obj({
        Type: PDFName.of('Annot'),
        Subtype: PDFName.of('Link'),
        Rect: rect,
        Border: [0, 0, 0],
        F: PDFNumber.of(4), // Print flag; immutable link
        A: actionRef,
      }),
    );
    const existingAnnots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
    if (existingAnnots) {
      existingAnnots.push(linkRef);
    } else {
      page.node.set(PDFName.of('Annots'), pdfDoc.context.obj([linkRef]));
    }
  };

  for (const page of pages) {
    try {
      // Idempotency guard: check if footer link is already present on this page,
      // and automatically migrate any legacy Microsoft Store link in-place to the website Windows Reader download URL!
      let alreadyStamped = false;
      const annots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
      if (annots) {
        for (let i = 0; i < annots.size(); i++) {
          const dict = pdfDoc.context.lookupMaybe(annots.get(i), PDFDict);
          const aDict = dict?.lookupMaybe(PDFName.of('A'), PDFDict);
          const uriStr = aDict ? decodePdfStringValue(aDict.get(PDFName.of('URI'))) : '';
          if (uriStr.includes('123pdfworld.com/tools')) {
            alreadyStamped = true;
          }
          if (aDict && uriStr.includes('apps.microsoft.com/detail/9N0RB2RW6W5T')) {
            aDict.set(PDFName.of('URI'), PDFString.of(DOCFLOW_FOOTER_READER_URL));
          }
        }
      }
      if (alreadyStamped) continue;

      const crop = page.getCropBox();
      const maxFooterW = Math.max(180, crop.width - 28);
      const baseFs = 7.2;
      const pillPadX = 4.5;
      const measureTotal = (fs: number) =>
        fontRegular.widthOfTextAtSize(seg1, fs) +
        fontBold.widthOfTextAtSize(segTools, fs) +
        fontRegular.widthOfTextAtSize(seg2, fs) +
        fontBold.widthOfTextAtSize(segReader, fs) +
        pillPadX * 2;

      let fs = baseFs;
      const rawTotal = measureTotal(baseFs);
      if (rawTotal > maxFooterW) {
        fs = Math.max(5.2, baseFs * (maxFooterW / rawTotal));
      }

      const w1 = fontRegular.widthOfTextAtSize(seg1, fs);
      const wTools = fontBold.widthOfTextAtSize(segTools, fs);
      const w2 = fontRegular.widthOfTextAtSize(seg2, fs);
      const wReader = fontBold.widthOfTextAtSize(segReader, fs);
      const badgeW = wReader + pillPadX * 2;
      const totalW = w1 + wTools + w2 + badgeW;

      const startX = crop.x + Math.max(10, (crop.width - totalW) / 2);
      const textY = crop.y + 8.5;
      const lineY = textY + fs + 4.5;

      // Subtle top divider hairline
      page.drawLine({
        start: { x: crop.x + 18, y: lineY },
        end: { x: crop.x + crop.width - 18, y: lineY },
        thickness: 0.45,
        color: rgb(0.84, 0.87, 0.92),
      });

      let cursorX = startX;

      // Segment 1: "This form is generated using "
      page.drawText(seg1, {
        x: cursorX,
        y: textY,
        size: fs,
        font: fontRegular,
        color: rgb(0.28, 0.34, 0.43),
      });
      cursorX += w1;

      // Segment 2: Active underlined blue link "https://123pdfworld.com/tools"
      const toolsX = cursorX;
      page.drawText(segTools, {
        x: toolsX,
        y: textY,
        size: fs,
        font: fontBold,
        color: rgb(0.11, 0.31, 0.85),
      });
      page.drawLine({
        start: { x: toolsX, y: textY - 1.1 },
        end: { x: toolsX + wTools, y: textY - 1.1 },
        thickness: 0.55,
        color: rgb(0.11, 0.31, 0.85),
      });
      appendUriLinkAnnot(
        page,
        [toolsX - 1, textY - 2.5, toolsX + wTools + 1, textY + fs + 2],
        DOCFLOW_FOOTER_TOOLS_URL,
      );
      cursorX += wTools;

      // Segment 3: " and better works with "
      page.drawText(seg2, {
        x: cursorX,
        y: textY,
        size: fs,
        font: fontRegular,
        color: rgb(0.28, 0.34, 0.43),
      });
      cursorX += w2;

      // Segment 4: Highlighted badge & active Store link for "123PDFWorld - Reader"
      const badgeX = cursorX;
      const badgeY = textY - 2.4;
      const badgeH = fs + 4.8;
      page.drawRectangle({
        x: badgeX,
        y: badgeY,
        width: badgeW,
        height: badgeH,
        color: rgb(0.996, 0.953, 0.78), // Warm highlight (#FEF3C7)
        borderColor: rgb(0.851, 0.467, 0.024), // Crisp amber accent (#D97706)
        borderWidth: 0.65,
      });
      page.drawText(segReader, {
        x: badgeX + pillPadX,
        y: textY,
        size: fs,
        font: fontBold,
        color: rgb(0.573, 0.251, 0.055), // Rich contrast amber-brown (#92400E)
      });
      appendUriLinkAnnot(
        page,
        [badgeX, badgeY, badgeX + badgeW, badgeY + badgeH],
        DOCFLOW_FOOTER_READER_URL,
      );
    } catch {
      // Non-fatal fallback per page
    }
  }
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

export type OmrOptionMode = 'letters' | 'numbers' | 'numbers-zero' | 'tf' | 'custom';

export interface StandaloneOmrSheetConfig {
  title: string;
  subtitle?: string;
  questionCount: number; // 1..500
  startQuestionNumber?: number; // default 1
  optionMode: OmrOptionMode;
  optionCount: number; // 2..26 for letters, 2..99 for numbers, 2..100 for numbers-zero
  customOptions?: string; // comma/newline/space separated when optionMode === 'custom'
  multiSelect?: boolean; // false = single choice (Radio), true = multiple choice (Checkboxes)
  columns?: number; // 0 = Auto, or 1 | 2 | 3 | 4
  bubbleSize?: number; // 12..22 pt (default 15)
  inkColorHex?: string; // e.g. '#0f172a', '#be123c', '#1d4ed8'
  pageSize?: 'A4' | 'Letter';
  includeStudentHeader?: boolean;
  showRegistrationMarks?: boolean;
  /** Optional Exam Paper Set Code (e.g. "A", "B", "C", "D") printed on header & prefilled in Set box */
  setCode?: string;
  /** Optional hidden prefilled answer key for immediate or evaluator-password auto-evaluation */
  answerKey?: OmrAnswerKeyConfig;
}

export interface StandaloneOmrSheetResult {
  bytes: Uint8Array;
  pageCount: number;
  questionCount: number;
  optionCount: number;
  options: string[];
  columnsUsed: number;
}

export function buildOmrOptionLabels(
  optionMode: OmrOptionMode,
  optionCount: number,
  customOptions?: string,
): string[] {
  if (optionMode === 'tf') {
    return ['T', 'F'];
  }
  if (optionMode === 'letters') {
    const count = Math.max(2, Math.min(26, Math.round(optionCount || 4)));
    return Array.from({ length: count }, (_, i) => String.fromCharCode(65 + i));
  }
  if (optionMode === 'numbers') {
    const count = Math.max(2, Math.min(99, Math.round(optionCount || 4)));
    return Array.from({ length: count }, (_, i) => String(i + 1));
  }
  if (optionMode === 'numbers-zero') {
    const count = Math.max(2, Math.min(100, Math.round(optionCount || 10)));
    return Array.from({ length: count }, (_, i) => String(i));
  }
  // Custom comma/semicolon/newline separated labels (fallback to whitespace if no commas)
  const raw = (customOptions || '').trim();
  const split = raw.includes(',') || raw.includes('\n') || raw.includes(';')
    ? raw.split(/[,;\n]+/)
    : raw.split(/\s+/);
  const cleaned = split
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 99);
  if (cleaned.length >= 2) return cleaned;
  return ['A', 'B', 'C', 'D'];
}

export async function generateStandaloneOmrSheetPdf(
  config: StandaloneOmrSheetConfig,
): Promise<StandaloneOmrSheetResult> {
  const questionCount = Math.max(1, Math.min(500, Math.round(config.questionCount || 20)));
  const startNum = Math.max(1, Math.min(9999, Math.round(config.startQuestionNumber || 1)));
  const options = buildOmrOptionLabels(config.optionMode, config.optionCount, config.customOptions);
  const optionCount = options.length;
  const multiSelect = Boolean(config.multiSelect);
  const includeStudentHeader = config.includeStudentHeader !== false;
  const showRegistrationMarks = config.showRegistrationMarks !== false;

  const pageW = config.pageSize === 'Letter' ? 612 : 595.28;
  const pageH = config.pageSize === 'Letter' ? 792 : 841.89;
  const marginX = 36;
  const marginTop = 34;
  const marginBottom = 40;
  const usableW = pageW - marginX * 2;

  const requestedBubble = Math.max(12, Math.min(22, Math.round(config.bubbleSize || 15)));
  const bubbleSize =
    optionCount >= 20 && requestedBubble > 15 ? 14 : requestedBubble;
  const bubbleGap = optionCount > 14 ? 4.5 : optionCount > 6 ? 6 : 8;
  const subRowGap = 4.5;

  const maxQuestionNumber = startNum + questionCount - 1;
  const labelW = maxQuestionNumber >= 1000 ? 38 : maxQuestionNumber >= 100 ? 33 : 27;

  // Estimate single-row width needed for one question
  const singleRowContentW =
    labelW + optionCount * bubbleSize + Math.max(0, optionCount - 1) * bubbleGap + 12;

  const colGap = 14;
  let columns = Math.max(0, Math.min(4, Math.round(config.columns ?? 0)));
  if (columns === 0) {
    // Auto-select columns: fit up to 4 columns cleanly without wrapping
    let best = 1;
    for (let c = 4; c >= 1; c--) {
      const cw = (usableW - colGap * (c - 1)) / c;
      if (singleRowContentW <= cw) {
        best = c;
        break;
      }
    }
    // Keep very short sheets (<= 15 questions) neat without excessive empty columns
    if (questionCount <= 10) best = Math.min(best, 1);
    else if (questionCount <= 25) best = Math.min(best, 2);
    columns = best;
  } else {
    // Ensure chosen column count doesn't squeeze bubbles to < 2 per row
    while (columns > 1) {
      const cw = (usableW - colGap * (columns - 1)) / columns;
      if (cw - labelW - 10 >= bubbleSize * 2 + bubbleGap) break;
      columns--;
    }
  }

  const colW = (usableW - colGap * (columns - 1)) / columns;
  const bubbleAreaW = Math.max(bubbleSize, colW - labelW - 10);
  const bubblesPerSubRow = Math.max(
    1,
    Math.floor((bubbleAreaW + bubbleGap) / (bubbleSize + bubbleGap)),
  );
  const subRowsPerQuestion = Math.max(1, Math.ceil(optionCount / bubblesPerSubRow));
  const questionBlockH =
    subRowsPerQuestion === 1
      ? Math.max(21, bubbleSize + 7)
      : subRowsPerQuestion * bubbleSize + (subRowsPerQuestion - 1) * subRowGap + 10;

  const inkHex = config.inkColorHex || '#0f172a';
  const inkRgb01 = hexToRgb01(inkHex);
  const inkColor = rgb(inkRgb01.r, inkRgb01.g, inkRgb01.b);
  const mutedColor = rgb(0.35, 0.42, 0.52);
  const borderColor = rgb(0.78, 0.83, 0.9);
  const zebraColor = rgb(0.965, 0.975, 0.99);

  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const sheetTitle = (config.title || 'OMR Answer Sheet').trim() || 'OMR Answer Sheet';
  const sheetSubtitle =
    (config.subtitle || '').trim() ||
    (multiSelect
      ? `Fillable OMR Sheet (${questionCount} Questions · ${optionCount} Options · Multi-Select Allowed)`
      : `Fillable OMR Sheet (${questionCount} Questions · ${optionCount} Options · Select One Bubble Per Question)`);

  // Compute vertical geometry for Page 1 vs Continuation Pages
  const titleBlockH = 44;
  const studentHeaderH = includeStudentHeader ? 68 : 0;
  const page1TopY = marginTop + titleBlockH + studentHeaderH + 10;
  const contTopY = marginTop + 34;

  const rowsOnPage1 = Math.max(1, Math.floor((pageH - marginBottom - page1TopY) / questionBlockH));
  const rowsOnContPage = Math.max(1, Math.floor((pageH - marginBottom - contTopY) / questionBlockH));
  const capacityPage1 = rowsOnPage1 * columns;
  const capacityContPage = rowsOnContPage * columns;

  const totalPages =
    questionCount <= capacityPage1
      ? 1
      : 1 + Math.ceil((questionCount - capacityPage1) / capacityContPage);

  const newFields: NewAcroFormFieldSpec[] = [];

  // Create all pages & draw crisp static structure (headers, registration marks, borders, question labels)
  const createdPages = Array.from({ length: totalPages }, () => pdfDoc.addPage([pageW, pageH]));

  for (let pIdx = 0; pIdx < totalPages; pIdx++) {
    const page = createdPages[pIdx];
    const pageNumber = pIdx + 1;

    // Corner OMR registration timing marks
    if (showRegistrationMarks) {
      const mSize = 10;
      const mInset = 14;
      const markColor = rgb(0.1, 0.14, 0.22);
      page.drawRectangle({ x: mInset, y: pageH - mInset - mSize, width: mSize, height: mSize, color: markColor });
      page.drawRectangle({ x: pageW - mInset - mSize, y: pageH - mInset - mSize, width: mSize, height: mSize, color: markColor });
      page.drawRectangle({ x: mInset, y: mInset, width: mSize, height: mSize, color: markColor });
      page.drawRectangle({ x: pageW - mInset - mSize, y: mInset, width: mSize, height: mSize, color: markColor });
    }

    if (pIdx === 0) {
      // Main header on Page 1
      await drawUnicodeSafeLine(pdfDoc, page, sheetTitle, {
        x: marginX,
        y: pageH - marginTop - 16,
        maxWidth: usableW,
        size: 16,
        font: fontBold,
        color: inkRgb01,
        bold: true,
      });
      await drawUnicodeSafeLine(pdfDoc, page, sheetSubtitle, {
        x: marginX,
        y: pageH - marginTop - 32,
        maxWidth: usableW,
        size: 9,
        font: fontRegular,
        color: { r: 0.32, g: 0.39, b: 0.5 },
      });
      page.drawLine({
        start: { x: marginX, y: pageH - marginTop - 40 },
        end: { x: pageW - marginX, y: pageH - marginTop - 40 },
        thickness: 1.2,
        color: inkColor,
      });

      if (includeStudentHeader) {
        const boxTop = marginTop + titleBlockH + 4;
        const boxY = pageH - boxTop - 60;
        page.drawRectangle({
          x: marginX,
          y: boxY,
          width: usableW,
          height: 60,
          borderColor,
          borderWidth: 0.9,
          color: rgb(0.985, 0.99, 1),
        });

        const halfW = (usableW - 24) / 2;
        const row1Top = boxTop + 8;
        const row2Top = boxTop + 34;

        // Labels (top-down coordinates converted to PDF bottom-left)
        const headerFields: Array<{
          id: string;
          name: string;
          label: string;
          lx: number;
          topY: number;
          fx: number;
          fw: number;
          kind: 'text' | 'date';
        }> = [
          {
            id: 'omr_hdr_name',
            name: 'Candidate_Name',
            label: 'Name:',
            lx: marginX + 8,
            topY: row1Top,
            fx: marginX + 48,
            fw: halfW - 44,
            kind: 'text',
          },
          {
            id: 'omr_hdr_roll',
            name: 'Roll_ID_Number',
            label: 'Roll / ID:',
            lx: marginX + halfW + 16,
            topY: row1Top,
            fx: marginX + halfW + 66,
            fw: halfW - 58,
            kind: 'text',
          },
          {
            id: 'omr_hdr_date',
            name: 'Exam_Date',
            label: 'Date:',
            lx: marginX + 8,
            topY: row2Top,
            fx: marginX + 48,
            fw: halfW - 44,
            kind: 'date',
          },
          {
            id: 'omr_hdr_set',
            name: 'Paper_Set_Code',
            label: 'Set / Code:',
            lx: marginX + halfW + 16,
            topY: row2Top,
            fx: marginX + halfW + 72,
            fw: halfW - 64,
            kind: 'text',
          },
        ];

        for (const hf of headerFields) {
          page.drawText(hf.label, {
            x: hf.lx,
            y: pageH - hf.topY - 14,
            size: 8.5,
            font: fontBold,
            color: mutedColor,
          });
          newFields.push({
            id: hf.id,
            name: hf.name,
            kind: hf.kind,
            pageNumber: 1,
            x: hf.fx,
            y: hf.topY,
            width: Math.max(60, hf.fw),
            height: 19,
            fontFamily: 'Helvetica',
            fontSize: 9.5,
            textColorHex: '#0f172a',
            defaultValue:
              hf.name === 'Paper_Set_Code' && config.setCode?.trim()
                ? config.setCode.trim()
                : undefined,
            isNonCore: true,
          });
        }
      }
    } else {
      // Continuation page compact header
      await drawUnicodeSafeLine(pdfDoc, page, `${sheetTitle} (Continued)`, {
        x: marginX,
        y: pageH - marginTop - 13,
        maxWidth: usableW - 80,
        size: 11,
        font: fontBold,
        color: inkRgb01,
        bold: true,
      });
      page.drawLine({
        start: { x: marginX, y: pageH - marginTop - 22 },
        end: { x: pageW - marginX, y: pageH - marginTop - 22 },
        thickness: 0.8,
        color: borderColor,
      });
    }

    // Page indicator (+ optional Exam Set badge) top-right on every page
    const setPrefix = config.setCode?.trim() ? `SET ${config.setCode.trim().toUpperCase()}  |  ` : '';
    const pageTag = `${setPrefix}Page ${pageNumber} / ${totalPages}`;
    const tagW = fontRegular.widthOfTextAtSize(pageTag, 8);
    page.drawText(pageTag, {
      x: pageW - marginX - tagW,
      y: pageH - marginTop - 12,
      size: 8,
      font: fontRegular,
      color: mutedColor,
    });
  }

  // Place questions page-by-page, filling columns top-to-bottom like real standardized OMR sheets
  let placed = 0;
  for (let pIdx = 0; pIdx < totalPages && placed < questionCount; pIdx++) {
    const page = createdPages[pIdx];
    const pageNumber = pIdx + 1;
    const gridTopY = pIdx === 0 ? page1TopY : contTopY;
    const maxRowsThisPage = pIdx === 0 ? rowsOnPage1 : rowsOnContPage;
    const remaining = questionCount - placed;
    const countThisPage = Math.min(remaining, maxRowsThisPage * columns);
    const colsUsedThisPage = Math.min(columns, Math.ceil(countThisPage / maxRowsThisPage));
    const rowsPerCol =
      countThisPage <= maxRowsThisPage
        ? countThisPage
        : Math.min(maxRowsThisPage, Math.ceil(countThisPage / colsUsedThisPage));

    // Draw subtle vertical divider lines between active columns
    if (colsUsedThisPage > 1) {
      const dividerBottomPdfY = pageH - (gridTopY + rowsPerCol * questionBlockH);
      const dividerTopPdfY = pageH - gridTopY + 2;
      for (let c = 1; c < colsUsedThisPage; c++) {
        const divX = marginX + c * colW + (c - 1) * colGap + colGap / 2;
        page.drawLine({
          start: { x: divX, y: Math.max(marginBottom, dividerBottomPdfY) },
          end: { x: divX, y: dividerTopPdfY },
          thickness: 0.6,
          color: borderColor,
        });
      }
    }

    for (let localIdx = 0; localIdx < countThisPage; localIdx++) {
      const qNum = startNum + placed;
      placed++;

      const colIdx = Math.floor(localIdx / rowsPerCol);
      const rowIdx = localIdx % rowsPerCol;
      const cellX = marginX + colIdx * (colW + colGap);
      const cellTopY = gridTopY + rowIdx * questionBlockH;

      // Subtle zebra shading on alternate rows for effortless visual tracking
      if (rowIdx % 2 === 1) {
        page.drawRectangle({
          x: cellX,
          y: pageH - cellTopY - questionBlockH + 1,
          width: colW,
          height: questionBlockH - 2,
          color: zebraColor,
        });
      }

      // Thin horizontal separator when a question wraps into multiple bubble rows (e.g. A–Z or 1–99)
      if (subRowsPerQuestion > 1) {
        page.drawLine({
          start: { x: cellX, y: pageH - cellTopY - questionBlockH + 1 },
          end: { x: cellX + colW, y: pageH - cellTopY - questionBlockH + 1 },
          thickness: 0.45,
          color: borderColor,
        });
      }

      // Draw crisp question label (right-aligned inside label column)
      const qLabel = `${qNum}.`;
      const qLabelFs = Math.max(8, Math.min(10.5, bubbleSize * 0.6));
      const qLabelW = fontBold.widthOfTextAtSize(qLabel, qLabelFs);
      const firstRowOffsetY =
        subRowsPerQuestion === 1
          ? (questionBlockH - bubbleSize) / 2
          : 5;
      const labelPdfY =
        pageH - (cellTopY + firstRowOffsetY + bubbleSize) + (bubbleSize - qLabelFs * 0.72) / 2;

      page.drawText(qLabel, {
        x: Math.max(cellX + 2, cellX + labelW - qLabelW - 4),
        y: labelPdfY,
        size: qLabelFs,
        font: fontBold,
        color: inkColor,
      });

      // Compute exact relative positions for every option bubble (handles 2..99 cleanly!)
      const startBubblesX = cellX + labelW + 3;
      const startBubblesTopY = cellTopY + firstRowOffsetY;
      const itemPositions: OmrItemRelativePosition[] = options.map((opt, optIdx) => {
        const subRow = Math.floor(optIdx / bubblesPerSubRow);
        const subCol = optIdx % bubblesPerSubRow;
        return {
          label: opt,
          dx: subCol * (bubbleSize + bubbleGap),
          dy: subRow * (bubbleSize + subRowGap),
        };
      });

      const usedSubRows = Math.ceil(optionCount / bubblesPerSubRow);
      const usedSubCols = Math.min(optionCount, bubblesPerSubRow);
      const fieldW = usedSubCols * bubbleSize + Math.max(0, usedSubCols - 1) * bubbleGap + 4;
      const fieldH = usedSubRows * bubbleSize + Math.max(0, usedSubRows - 1) * subRowGap + 4;

      newFields.push({
        id: `omr_q_${qNum}`,
        name: `Q${qNum}`,
        kind: 'omr',
        pageNumber,
        x: startBubblesX,
        y: startBubblesTopY,
        width: fieldW,
        height: fieldH,
        options,
        omrMultiSelect: multiSelect,
        omrBubbleSize: bubbleSize,
        omrBubbleGap: bubbleGap,
        omrShowQuestionLabel: false,
        omrQuestionLabel: `Q${qNum}.`,
        omrColorHex: inkHex,
        omrItemPositions: itemPositions,
      });
    }
  }

  const baseBytes = await pdfDoc.save();
  const filledResult = await fillAndCreatePdfForm(baseBytes, {
    updates: {},
    newFields,
    flatten: false,
    addGeneratorFooter: true,
    indicFontChoice: 'none',
    answerKey: config.answerKey,
  });

  return {
    bytes: filledResult.bytes,
    pageCount: totalPages,
    questionCount,
    optionCount,
    options,
    columnsUsed: columns,
  };
}

