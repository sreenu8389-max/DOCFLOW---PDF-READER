import { PDFDocument, PDFCheckBox, PDFRadioGroup, PDFTextField } from 'pdf-lib';

export const DOCFLOW_OMR_ANSWER_KEY_FIELD = 'DocFlow_OMR_AnswerKey';
export const DOCFLOW_OMR_SUBMITTED_FIELD = 'DocFlow_OMR_Submitted';
const ENVELOPE_PREFIX = 'OMRKEY1:';

export type OmrEvaluationMode = 'immediate' | 'evaluator-password';

export interface OmrAnswerKeyConfig {
  enabled: boolean;
  /** Map of canonical question key (e.g. "Q1", "Q2", or exact AcroForm field name) -> sorted correct option codes (e.g. ["B"] or ["A", "C"]) */
  answers: Record<string, string[]>;
  marksPerCorrect: number;
  negativeMarks: number;
  evaluationMode: OmrEvaluationMode;
  evaluatorPassword?: string;
}

interface StoredOmrKeyEnvelope {
  v: 1;
  mode: OmrEvaluationMode;
  marksPerCorrect: number;
  negativeMarks: number;
  totalQuestions: number;
  encrypted: boolean;
  /** Present when mode === 'immediate' (hidden inside 0x0 PDF field, never rendered visually) */
  answers?: Record<string, string[]>;
  /** Present when mode === 'evaluator-password' (AES-256-GCM + PBKDF2-SHA256 encrypted) */
  saltB64?: string;
  ivB64?: string;
  cipherB64?: string;
}

export interface InspectedOmrKeyInfo {
  hasKey: boolean;
  isSubmitted: boolean;
  evaluationMode: OmrEvaluationMode;
  marksPerCorrect: number;
  negativeMarks: number;
  totalQuestions: number;
  rawEnvelope: string;
}

export interface OmrQuestionEvalRow {
  questionKey: string;
  expected: string[];
  selected: string[];
  status: 'correct' | 'wrong' | 'unattempted';
  marksAwarded: number;
}

export interface OmrEvaluationReport {
  candidateName?: string;
  rollNumber?: string;
  fileName?: string;
  totalQuestions: number;
  attempted: number;
  correct: number;
  wrong: number;
  unattempted: number;
  marksPerCorrect: number;
  negativeMarks: number;
  positiveMarks: number;
  negativeDeduction: number;
  finalScore: number;
  maxScore: number;
  percentage: number;
  rows: OmrQuestionEvalRow[];
}

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64.trim());
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function deriveAesGcmKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const rawPwd = new TextEncoder().encode(password);
  const baseKey = await crypto.subtle.importKey('raw', rawPwd, 'PBKDF2', false, ['deriveKey']);
  const saltCopy = new Uint8Array(salt.byteLength);
  saltCopy.set(salt);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: saltCopy.buffer, iterations: 100000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

function normalizeChoiceToken(token: string): string {
  return token.trim().replace(/^\/+/, '').toUpperCase();
}

/**
 * Parses convenient teacher answer-key inputs into a clean Record<questionKey, string[]>.
 * Accepts:
 *  - "1:A, 2:B, 3:C, 4:A+C"
 *  - "Q1=B, Q2=D"
 *  - Plain string sequence: "ABCDABDC" (each letter maps to Q1, Q2, ...)
 *  - Newline-separated answers: "A\nB\nC\nD"
 */
export function parseQuickAnswerKeyText(
  rawText: string,
  startQuestionNumber = 1,
): Record<string, string[]> {
  const text = (rawText || '').trim();
  if (!text) return {};
  const result: Record<string, string[]> = {};

  // Case 1: Explicit numbered format (e.g. "1:A, 2:B, Q3=C+D" or "1. A")
  if (/[=:]/.test(text)) {
    const entries = text.split(/[,;\n\r]+/).map((s) => s.trim()).filter(Boolean);
    for (const entry of entries) {
      const m = entry.match(/^(?:Q\s*)?(\d+|[A-Za-z0-9_.-]+)\s*[:=]\s*(.+)$/i);
      if (!m) continue;
      const rawKey = m[1].trim();
      const qKey = /^\d+$/.test(rawKey) ? `Q${rawKey}` : rawKey;
      const choices = m[2]
        .split(/[+|/\s]+/)
        .map(normalizeChoiceToken)
        .filter(Boolean);
      if (choices.length > 0) {
        result[qKey] = Array.from(new Set(choices)).sort();
      }
    }
    return result;
  }

  // Case 2: Delimited tokens (spaces, commas, newlines)
  const tokens = text.split(/[\s,;\n\r]+/).filter(Boolean);
  if (tokens.length === 1 && /^[A-Za-z]{2,}$/.test(tokens[0])) {
    // Compact sequence like "ABCDABDC"
    const chars = tokens[0].toUpperCase().split('');
    chars.forEach((ch, idx) => {
      result[`Q${startQuestionNumber + idx}`] = [ch];
    });
    return result;
  }

  tokens.forEach((tok, idx) => {
    const choices = tok
      .split(/[+|/]+/)
      .map(normalizeChoiceToken)
      .filter(Boolean);
    if (choices.length > 0) {
      result[`Q${startQuestionNumber + idx}`] = Array.from(new Set(choices)).sort();
    }
  });
  return result;
}

/**
 * Serializes (and AES-256-GCM encrypts when evaluator-password mode is chosen) the hidden OMR answer key.
 */
export async function encodeOmrAnswerKeyEnvelope(config: OmrAnswerKeyConfig): Promise<string> {
  const cleanAnswers: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(config.answers || {})) {
    const arr = Array.from(new Set((v || []).map(normalizeChoiceToken).filter(Boolean))).sort();
    if (arr.length > 0) cleanAnswers[k.trim()] = arr;
  }
  const totalQuestions = Object.keys(cleanAnswers).length;
  if (totalQuestions === 0) {
    throw new Error('Enter at least one correct answer before embedding a hidden OMR answer key.');
  }

  const marksPerCorrect = Number.isFinite(config.marksPerCorrect) ? config.marksPerCorrect : 1;
  const negativeMarks = Number.isFinite(config.negativeMarks) ? Math.max(0, config.negativeMarks) : 0;

  let envelope: StoredOmrKeyEnvelope;
  if (config.evaluationMode === 'evaluator-password') {
    const pwd = (config.evaluatorPassword || '').trim();
    if (!pwd) {
      throw new Error('Enter an Evaluator Password to protect the hidden OMR answer key.');
    }
    const salt = new Uint8Array(16);
    const iv = new Uint8Array(12);
    crypto.getRandomValues(salt);
    crypto.getRandomValues(iv);
    const key = await deriveAesGcmKey(pwd, salt);
    const plainBytes = new TextEncoder().encode(JSON.stringify(cleanAnswers));
    const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plainBytes);
    envelope = {
      v: 1,
      mode: 'evaluator-password',
      marksPerCorrect,
      negativeMarks,
      totalQuestions,
      encrypted: true,
      saltB64: toBase64(salt),
      ivB64: toBase64(iv),
      cipherB64: toBase64(new Uint8Array(cipherBuf)),
    };
  } else {
    envelope = {
      v: 1,
      mode: 'immediate',
      marksPerCorrect,
      negativeMarks,
      totalQuestions,
      encrypted: false,
      answers: cleanAnswers,
    };
  }

  const jsonBytes = new TextEncoder().encode(JSON.stringify(envelope));
  return `${ENVELOPE_PREFIX}${toBase64(jsonBytes)}`;
}

export function parseOmrEnvelopeHeader(rawEnvelope: string): StoredOmrKeyEnvelope | null {
  const trimmed = (rawEnvelope || '').trim();
  if (!trimmed.startsWith(ENVELOPE_PREFIX)) return null;
  try {
    const jsonBytes = fromBase64(trimmed.slice(ENVELOPE_PREFIX.length));
    const parsed = JSON.parse(new TextDecoder('utf-8').decode(jsonBytes)) as StoredOmrKeyEnvelope;
    if (!parsed || parsed.v !== 1 || !parsed.mode) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Embeds the hidden invisible OMR answer key field (`0x0` rect, hidden & read-only) into a PDFDocument.
 */
export function embedOmrAnswerKeyInPdfDoc(
  pdfDoc: PDFDocument,
  rawEnvelope: string,
  submitted = false,
): void {
  const pages = pdfDoc.getPages();
  if (pages.length === 0 || !rawEnvelope) return;
  const form = pdfDoc.getForm();
  const page0 = pages[0];

  const upsertHiddenField = (name: string, value: string) => {
    let tf: PDFTextField | null = null;
    try {
      tf = form.getTextField(name);
    } catch {
      tf = null;
    }
    if (!tf) {
      tf = form.createTextField(name);
      tf.addToPage(page0, { x: 0, y: 0, width: 0, height: 0, borderWidth: 0 });
    }
    tf.setText(value);
    tf.enableReadOnly();
  };

  upsertHiddenField(DOCFLOW_OMR_ANSWER_KEY_FIELD, rawEnvelope);
  if (submitted) {
    upsertHiddenField(DOCFLOW_OMR_SUBMITTED_FIELD, new Date().toISOString());
  }
}

/**
 * Marks a PDFDocument as submitted by the candidate so the password-protected Evaluate button
 * unlocks when opened later by an evaluator.
 */
export function markOmrPdfSubmittedInPdfDoc(pdfDoc: PDFDocument): void {
  const pages = pdfDoc.getPages();
  if (pages.length === 0) return;
  const form = pdfDoc.getForm();
  let tf: PDFTextField | null = null;
  try {
    tf = form.getTextField(DOCFLOW_OMR_SUBMITTED_FIELD);
  } catch {
    tf = null;
  }
  if (!tf) {
    tf = form.createTextField(DOCFLOW_OMR_SUBMITTED_FIELD);
    tf.addToPage(pages[0], { x: 0, y: 0, width: 0, height: 0, borderWidth: 0 });
  }
  tf.setText(new Date().toISOString());
  tf.enableReadOnly();
}

/**
 * Inspects a PDF's hidden AcroForm metadata to check whether it carries an embedded OMR Answer Key
 * and whether the candidate has already submitted/saved it.
 */
export async function inspectOmrAnswerKeyInPdf(pdfBytes: Uint8Array): Promise<InspectedOmrKeyInfo> {
  const empty: InspectedOmrKeyInfo = {
    hasKey: false,
    isSubmitted: false,
    evaluationMode: 'immediate',
    marksPerCorrect: 1,
    negativeMarks: 0,
    totalQuestions: 0,
    rawEnvelope: '',
  };
  if (!pdfBytes || pdfBytes.length < 32) return empty;
  try {
    const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true, updateMetadata: false });
    const form = doc.getForm();
    let rawEnvelope = '';
    let submittedVal = '';
    for (const f of form.getFields()) {
      const name = f.getName();
      if (name === DOCFLOW_OMR_ANSWER_KEY_FIELD && f instanceof PDFTextField) {
        rawEnvelope = f.getText() || '';
      } else if (name === DOCFLOW_OMR_SUBMITTED_FIELD && f instanceof PDFTextField) {
        submittedVal = f.getText() || '';
      }
    }
    const header = parseOmrEnvelopeHeader(rawEnvelope);
    if (!header) return empty;
    return {
      hasKey: true,
      isSubmitted: Boolean(submittedVal.trim()),
      evaluationMode: header.mode,
      marksPerCorrect: header.marksPerCorrect,
      negativeMarks: header.negativeMarks,
      totalQuestions: header.totalQuestions,
      rawEnvelope,
    };
  } catch {
    return empty;
  }
}

/**
 * Resolves a candidate's selected OMR choices for a canonical question key (e.g. "Q1" or exact field name)
 * across single-choice radio fields (`Q1`, `OMR_Q1`, `Q1_OMR`) AND multi-select checkbox fields (`Q1_A`, `Q1_B`, `OMR_Q1_A`).
 */
function extractCandidateSelectionForQuestion(
  questionKey: string,
  candidateValues: Record<string, string | boolean>,
): string[] {
  const qNorm = questionKey.trim();
  const qNumMatch = qNorm.match(/^Q?(\d+)$/i);
  const qNum = qNumMatch ? qNumMatch[1] : null;

  // 1. Direct exact match (radio group or text)
  if (qNorm in candidateValues) {
    const val = candidateValues[qNorm];
    if (typeof val === 'string' && val.trim() && val.toLowerCase() !== 'off') {
      return [normalizeChoiceToken(val)];
    }
  }

  // 2. Match common radio field naming variations (Q1, OMR_Q1, Q1_OMR, Question_1, etc.)
  const lowerKey = qNorm.toLowerCase();
  const multiSelected: string[] = [];

  for (const [fieldName, val] of Object.entries(candidateValues)) {
    const fnLower = fieldName.toLowerCase();

    // Multi-select checkbox match: e.g. Q1_A, OMR_Q1_B, Q1_OPT_C
    if (typeof val === 'boolean') {
      if (!val) continue;
      if (fnLower.startsWith(`${lowerKey}_`)) {
        const suffix = fieldName.slice(qNorm.length + 1).replace(/^opt_/i, '');
        if (suffix) multiSelected.push(normalizeChoiceToken(suffix));
        continue;
      }
      if (qNum) {
        const mCb = fieldName.match(new RegExp(`^(?:omr_)?q(?:uestion)?_?0*${qNum}_(?:opt_)?([A-Za-z0-9]+)$`, 'i'));
        if (mCb) {
          multiSelected.push(normalizeChoiceToken(mCb[1]));
          continue;
        }
      }
    }

    // Radio group match by question number
    if (typeof val === 'string' && val.trim() && val.toLowerCase() !== 'off') {
      if (
        fnLower === lowerKey ||
        fnLower === `omr_${lowerKey}` ||
        fnLower === `${lowerKey}_omr` ||
        (qNum &&
          new RegExp(`^(?:omr_)?q(?:uestion)?_?0*${qNum}(?:_omr|_ans)?$`, 'i').test(fieldName))
      ) {
        return [normalizeChoiceToken(val)];
      }
    }
  }

  return Array.from(new Set(multiSelected)).sort();
}

/**
 * Evaluates candidate OMR values against an encoded/encrypted hidden answer key envelope.
 */
export async function evaluateOmrCandidateValues(params: {
  candidateValues: Record<string, string | boolean>;
  rawEnvelope: string;
  evaluatorPassword?: string;
  candidateName?: string;
  rollNumber?: string;
  fileName?: string;
}): Promise<OmrEvaluationReport> {
  const header = parseOmrEnvelopeHeader(params.rawEnvelope);
  if (!header) {
    throw new Error('This PDF does not contain a valid hidden OMR Answer Key.');
  }

  let answerMap: Record<string, string[]>;
  if (header.encrypted) {
    const pwd = (params.evaluatorPassword || '').trim();
    if (!pwd) {
      throw new Error('Enter the Evaluator Password to unlock the hidden answer key.');
    }
    if (!header.saltB64 || !header.ivB64 || !header.cipherB64) {
      throw new Error('Encrypted OMR Answer Key metadata is incomplete.');
    }
    try {
      const salt = fromBase64(header.saltB64);
      const iv = fromBase64(header.ivB64);
      const cipher = fromBase64(header.cipherB64);
      const key = await deriveAesGcmKey(pwd, salt);
      const ivCopy = new Uint8Array(iv.byteLength);
      ivCopy.set(iv);
      const cipherCopy = new Uint8Array(cipher.byteLength);
      cipherCopy.set(cipher);
      const plainBuf = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: ivCopy.buffer },
        key,
        cipherCopy.buffer,
      );
      answerMap = JSON.parse(new TextDecoder('utf-8').decode(plainBuf)) as Record<string, string[]>;
    } catch {
      throw new Error('Incorrect Evaluator Password. Could not unlock hidden OMR answer key.');
    }
  } else {
    answerMap = header.answers || {};
  }

  const questionKeys = Object.keys(answerMap).sort((a, b) => {
    const na = parseInt(a.replace(/\D+/g, ''), 10);
    const nb = parseInt(b.replace(/\D+/g, ''), 10);
    if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return na - nb;
    return a.localeCompare(b);
  });

  const rows: OmrQuestionEvalRow[] = [];
  let correct = 0;
  let wrong = 0;
  let unattempted = 0;

  for (const qKey of questionKeys) {
    const expected = Array.from(new Set((answerMap[qKey] || []).map(normalizeChoiceToken))).sort();
    const selected = extractCandidateSelectionForQuestion(qKey, params.candidateValues);

    let status: OmrQuestionEvalRow['status'] = 'unattempted';
    let marksAwarded = 0;

    if (selected.length === 0) {
      unattempted++;
      status = 'unattempted';
      marksAwarded = 0;
    } else if (
      selected.length === expected.length &&
      selected.every((v, idx) => v === expected[idx])
    ) {
      correct++;
      status = 'correct';
      marksAwarded = header.marksPerCorrect;
    } else {
      wrong++;
      status = 'wrong';
      marksAwarded = -header.negativeMarks;
    }

    rows.push({ questionKey: qKey, expected, selected, status, marksAwarded });
  }

  const totalQuestions = questionKeys.length;
  const attempted = correct + wrong;
  const positiveMarks = Number((correct * header.marksPerCorrect).toFixed(2));
  const negativeDeduction = Number((wrong * header.negativeMarks).toFixed(2));
  const finalScore = Number((positiveMarks - negativeDeduction).toFixed(2));
  const maxScore = Number((totalQuestions * header.marksPerCorrect).toFixed(2));
  const percentage = maxScore > 0 ? Number(((finalScore / maxScore) * 100).toFixed(2)) : 0;

  return {
    candidateName: params.candidateName,
    rollNumber: params.rollNumber,
    fileName: params.fileName,
    totalQuestions,
    attempted,
    correct,
    wrong,
    unattempted,
    marksPerCorrect: header.marksPerCorrect,
    negativeMarks: header.negativeMarks,
    positiveMarks,
    negativeDeduction,
    finalScore,
    maxScore,
    percentage,
    rows,
  };
}

/**
 * Standalone 1-click Evaluator: extracts all filled OMR bubble selections AND the hidden embedded
 * answer key directly from a submitted PDF file and produces a full scorecard!
 */
export async function evaluateSubmittedOmrPdfBytes(
  pdfBytes: Uint8Array,
  evaluatorPassword?: string,
  fileName?: string,
): Promise<OmrEvaluationReport> {
  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true, updateMetadata: false });
  const form = doc.getForm();
  const candidateValues: Record<string, string | boolean> = {};
  let rawEnvelope = '';
  let candidateName = '';
  let rollNumber = '';

  for (const field of form.getFields()) {
    const name = field.getName();
    if (field instanceof PDFTextField) {
      const txt = (field.getText() || '').trim();
      if (name === DOCFLOW_OMR_ANSWER_KEY_FIELD) {
        rawEnvelope = txt;
      } else if (name === 'Candidate_Name' || /^name$/i.test(name)) {
        candidateName = txt;
      } else if (name === 'Roll_ID_Number' || /roll|reg|id/i.test(name)) {
        if (!rollNumber) rollNumber = txt;
      } else if (txt) {
        candidateValues[name] = txt;
      }
    } else if (field instanceof PDFRadioGroup) {
      const sel = field.getSelected();
      if (sel) candidateValues[name] = sel;
    } else if (field instanceof PDFCheckBox) {
      candidateValues[name] = field.isChecked();
    }
  }

  if (!rawEnvelope) {
    throw new Error(
      `No hidden OMR Answer Key found inside "${fileName || 'this PDF'}". Enable "Hidden Answer Key" when generating the OMR sheet.`,
    );
  }

  return evaluateOmrCandidateValues({
    candidateValues,
    rawEnvelope,
    evaluatorPassword,
    candidateName: candidateName || undefined,
    rollNumber: rollNumber || undefined,
    fileName,
  });
}

export function exportOmrReportsToCsv(reports: OmrEvaluationReport[]): string {
  const header = [
    'File Name',
    'Candidate Name',
    'Roll / ID',
    'Total Questions',
    'Attempted',
    'Correct',
    'Wrong',
    'Unattempted',
    'Positive Marks',
    'Negative Marks',
    'Final Score',
    'Max Score',
    'Percentage (%)',
  ];
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [header.map(esc).join(',')];
  for (const r of reports) {
    lines.push(
      [
        r.fileName || '',
        r.candidateName || '',
        r.rollNumber || '',
        r.totalQuestions,
        r.attempted,
        r.correct,
        r.wrong,
        r.unattempted,
        r.positiveMarks,
        r.negativeDeduction,
        r.finalScore,
        r.maxScore,
        r.percentage,
      ]
        .map(esc)
        .join(','),
    );
  }
  return lines.join('\n');
}
