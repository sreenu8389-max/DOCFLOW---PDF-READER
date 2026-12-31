import {
  PDFCheckBox,
  PDFDocument,
  PDFDropdown,
  PDFRadioGroup,
  PDFTextField,
} from 'pdf-lib';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { destroyPdfProxy, loadPdfJsDocument } from './pdfEngine';
import {
  DOCFLOW_OMR_ANSWER_KEY_FIELD,
  parseOmrEnvelopeHeader,
} from './omrAnswerKey';
import { formatAnswerMapToQuickText } from './omrUniversalEngine';
import {
  DOCFLOW_START_BUTTON_FIELD,
  DOCFLOW_TIMER_DISPLAY_FIELD,
  DOCFLOW_TIMER_STATE_FIELD,
  isLikelyNonCoreFieldName,
} from './pdfFormsAndCompare';
import {
  deriveTopAnswersFromOptionMarks,
  parseOptionScaleString,
  type OptionMarksMap,
} from './proctoredExamService';

export interface ImportedExamQuestion {
  qNum: number;
  prompt: string;
  options: Array<{ label: string; text: string }>;
  correctAnswers: string[];
  optionMarks?: Record<string, number>;
}

export interface ImportedExamBlueprint {
  title: string;
  setCode?: string;
  durationMinutes?: number;
  questionCount: number;
  startQuestionNumber: number;
  options: string[];
  multiSelect: boolean;
  keyText: string;
  marksPerCorrect?: number;
  negativeMarks?: number;
  weightedScoring?: boolean;
  optionMarks?: OptionMarksMap;
  questionPromptsText: string;
  questions: ImportedExamQuestion[];
  sourceSummary: string;
  sourceType: 'fillable-pdf' | 'pdf' | 'word' | 'excel';
  detectedAnswerCount: number;
  detectedPromptCount: number;
}

interface ParsedQuestionEntry {
  qNum: number;
  prompt: string;
  options: Array<{ label: string; text: string }>;
  answerTokens: string[];
  optionMarks?: Record<string, number>;
}

const SYSTEM_FIELD_NAMES = new Set([
  DOCFLOW_START_BUTTON_FIELD,
  DOCFLOW_TIMER_DISPLAY_FIELD,
  DOCFLOW_TIMER_STATE_FIELD,
  DOCFLOW_OMR_ANSWER_KEY_FIELD,
  'DocFlow_OMR_Submitted',
  'DocFlow_OMR_Evaluate_Btn',
  'DocFlow_OMR_Score_Box',
]);

function cleanDocumentTitle(fileName: string, fallback = 'Proctored Online Examination'): string {
  const base = fileName
    .replace(/\.(pdf|docx|doc|xlsx|xls|csv)$/i, '')
    .replace(/_fillable_form$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (base || fallback).slice(0, 140);
}

function normalizeOptionLabel(raw: string, fallbackIdx: number): string {
  const cleaned = raw
    .trim()
    .replace(/^[(\[]+|[)\].:]+$/g, '')
    .toUpperCase();
  if (cleaned && cleaned.length <= 6) return cleaned;
  return String.fromCharCode(65 + (fallbackIdx % 26));
}

export function formatImportedQuestionPrompt(entry: {
  prompt: string;
  options: Array<{ label: string; text: string }>;
}): string {
  const stem = entry.prompt.replace(/\s+/g, ' ').trim();
  const optText = entry.options
    .filter((o) => o.text.trim().length > 0)
    .map((o) => `[${o.label}] ${o.text.replace(/\s+/g, ' ').trim()}`)
    .join('  ');
  if (stem && optText) {
    return `${stem} — ${optText}`.slice(0, 520);
  }
  return (stem || optText).slice(0, 520);
}

function formatPromptWithOptions(entry: ParsedQuestionEntry): string {
  return formatImportedQuestionPrompt(entry);
}

/**
 * Parses numbered questions, inline or multiline options (A/B/C/D or 1/2/3/4),
 * and optional answer keys ("Answer: B", "Ans: C", "Key: A") from plain text lines.
 */
function parseStructuredQuestionsFromLines(lines: string[]): ParsedQuestionEntry[] {
  const cleanedLines = lines
    .map((l) => l.replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((l) => l.length > 0);

  const entries: ParsedQuestionEntry[] = [];
  let current: ParsedQuestionEntry | null = null;
  let globalAnswerMap: Record<number, string[]> = {};

  const pushCurrent = () => {
    if (!current) return;
    if (current.prompt.trim() || current.options.length > 0) {
      entries.push(current);
    }
    current = null;
  };

  for (const line of cleanedLines) {
    // Detect standalone Answer Key summary line (e.g. "1:A, 2:B, 3:C" or "Answer Key: 1-A 2-B")
    const answerBlockMatch = line.match(/^(?:answer\s*key|correct\s*answers?|key)\s*[:=-]\s*(.+)$/i);
    if (answerBlockMatch) {
      const pairs = [...answerBlockMatch[1].matchAll(/(?:Q)?(\d{1,3})\s*[:.\-=)]\s*([A-Z0-9+/,]+)/gi)];
      if (pairs.length >= 2) {
        for (const p of pairs) {
          const qn = parseInt(p[1], 10);
          const ans = p[2]
            .toUpperCase()
            .split(/[+,/]/)
            .map((s) => s.trim())
            .filter(Boolean);
          if (qn > 0 && ans.length > 0) globalAnswerMap[qn] = ans;
        }
        continue;
      }
    }

    // Detect per-question weighted option marks line: "Marks: A=5, B=4, C=3, D=2, E=1"
    const weightedAnsMatch = line.match(
      /^(?:marks?|weights?|points?|ans(?:wer)?|key)\s*[:=\-]\s*(.+[=:]-?\d+.*)$/i,
    );
    if (weightedAnsMatch && current) {
      const weights = parseOptionScaleString(weightedAnsMatch[1]);
      if (Object.keys(weights).length >= 2) {
        current.optionMarks = weights;
        const top = deriveTopAnswersFromOptionMarks(weights);
        if (top.length > 0) current.answerTokens = top;
        continue;
      }
    }

    // Detect per-question answer line ("Answer: B", "Ans: (C)", "Correct Option: D")
    const singleAnsMatch = line.match(
      /^(?:ans(?:wer)?|correct(?:\s*ans(?:wer)?|\s*option)?|key)\s*[:=\-]\s*\(?([A-Z0-9]+(?:\s*[+,/]\s*[A-Z0-9]+)*)\)?/i,
    );
    if (singleAnsMatch && current) {
      current.answerTokens = singleAnsMatch[1]
        .toUpperCase()
        .split(/[+,/]/)
        .map((s) => s.trim())
        .filter(Boolean);
      continue;
    }

    // Detect numbered question start: "Q1.", "Q1)", "1.", "1)", "Question 1:"
    const qMatch = line.match(/^(?:Question\s+|Q\.?\s*)?(\d{1,3})\s*[.):\-]\s+(.+)$/i);
    if (qMatch) {
      const qNum = parseInt(qMatch[1], 10);
      const rest = qMatch[2].trim();
      // Guard against option lines like "1) ..." when already inside a question with alpha options
      const looksLikeNewQuestion =
        !current ||
        qNum === current.qNum + 1 ||
        (entries.length === 0 && qNum >= 1 && qNum <= 200) ||
        /^Q/i.test(line) ||
        /^Question/i.test(line) ||
        rest.includes('?') ||
        rest.length > 18;

      if (looksLikeNewQuestion && qNum >= 1 && qNum <= 1000) {
        pushCurrent();
        // Check if inline options exist on the same line: "What is 2+2? (A) 3 (B) 4 (C) 5 (D) 6"
        const inlineOptIdx = rest.search(/\s+\(?([A-F])\)\s+|\s+([A-F])\.\s+/);
        let stem = rest;
        const inlineOpts: Array<{ label: string; text: string }> = [];
        if (inlineOptIdx > 4) {
          stem = rest.slice(0, inlineOptIdx).trim();
          const optSegment = rest.slice(inlineOptIdx).trim();
          const optMatches = [...optSegment.matchAll(/(?:\(([A-F])\)|([A-F])[.)])\s*([^()]+?)(?=(?:\s+\([A-F]\)|\s+[A-F][.)]|$))/g)];
          for (const om of optMatches) {
            const lbl = (om[1] || om[2] || '').toUpperCase();
            const txt = (om[3] || '').trim();
            if (lbl) inlineOpts.push({ label: lbl, text: txt });
          }
        }
        current = {
          qNum,
          prompt: stem,
          options: inlineOpts,
          answerTokens: [],
        };
        continue;
      }
    }

    // Detect option line(s): "(A) New Delhi", "A) New Delhi", "A. New Delhi", or multi-options on one line
    const optLineMatches = [
      ...line.matchAll(/(?:^|\s+)(?:\(([A-H])\)|([A-H])[.)])\s+(.+?)(?=(?:\s+\([A-H]\)\s+|\s+[A-H][.)]\s+|$))/g),
    ];
    if (optLineMatches.length > 0 && current) {
      for (const om of optLineMatches) {
        const lbl = (om[1] || om[2] || '').toUpperCase();
        const txt = (om[3] || '').trim();
        if (lbl && !current.options.some((o) => o.label === lbl)) {
          current.options.push({ label: lbl, text: txt });
        }
      }
      continue;
    }

    // Continuation text for current question stem (only before options start)
    if (current && current.options.length === 0 && current.prompt.length < 220) {
      current.prompt = `${current.prompt} ${line}`.trim();
    }
  }
  pushCurrent();

  // Merge any global answer key pairs found at the bottom of the document
  if (Object.keys(globalAnswerMap).length > 0) {
    for (const entry of entries) {
      if (entry.answerTokens.length === 0 && globalAnswerMap[entry.qNum]) {
        entry.answerTokens = globalAnswerMap[entry.qNum];
      }
    }
  }

  return entries.slice(0, 200);
}

function buildBlueprintFromEntries(
  entries: ParsedQuestionEntry[],
  meta: {
    title: string;
    sourceType: ImportedExamBlueprint['sourceType'];
    sourceSummary: string;
    fallbackOptions?: string[];
    durationMinutes?: number;
    marksPerCorrect?: number;
    negativeMarks?: number;
    setCode?: string;
  },
): ImportedExamBlueprint {
  const sorted = [...entries].sort((a, b) => a.qNum - b.qNum).slice(0, 200);
  const startQuestionNumber = sorted.length > 0 ? sorted[0].qNum : 1;
  const questionCount = Math.max(1, Math.min(200, sorted.length));

  // Collect union of option labels in natural order
  const optionSet: string[] = [];
  for (const e of sorted) {
    for (const o of e.options) {
      if (!optionSet.includes(o.label)) optionSet.push(o.label);
    }
  }
  const options =
    optionSet.length >= 2
      ? optionSet.slice(0, 26)
      : meta.fallbackOptions && meta.fallbackOptions.length >= 2
        ? meta.fallbackOptions.slice(0, 26)
        : ['A', 'B', 'C', 'D'];

  const promptLines: string[] = [];
  const answerMap: Record<string, string[]> = {};
  const optionMarksMap: OptionMarksMap = {};
  const structuredQuestions: ImportedExamQuestion[] = [];
  let multiSelect = false;

  for (const e of sorted) {
    const qKey = `Q${e.qNum}`;
    const formatted = formatPromptWithOptions(e);
    if (formatted) {
      promptLines.push(`${qKey}: ${formatted}`);
    }
    const existingOptMap = new Map(e.options.map((o) => [o.label.toUpperCase(), o.text]));
    const normalizedOpts = options.map((lbl) => ({
      label: lbl,
      text: existingOptMap.get(lbl.toUpperCase()) || '',
    }));

    let correctAnswers = [...e.answerTokens];
    if (e.optionMarks && Object.keys(e.optionMarks).length > 0) {
      optionMarksMap[qKey] = { ...e.optionMarks };
      if (correctAnswers.length === 0) {
        correctAnswers = deriveTopAnswersFromOptionMarks(e.optionMarks);
      }
    }

    if (correctAnswers.length > 0) {
      answerMap[qKey] = correctAnswers;
      if (correctAnswers.length > 1 && !e.optionMarks) multiSelect = true;
    }

    structuredQuestions.push({
      qNum: e.qNum,
      prompt: e.prompt.trim(),
      options: normalizedOpts,
      correctAnswers,
      optionMarks: e.optionMarks ? { ...e.optionMarks } : undefined,
    });
  }

  const hasWeighted = Object.keys(optionMarksMap).length > 0;

  return {
    title: meta.title,
    setCode: meta.setCode || 'A',
    durationMinutes: meta.durationMinutes,
    questionCount,
    startQuestionNumber,
    options,
    multiSelect,
    keyText: formatAnswerMapToQuickText(answerMap),
    marksPerCorrect: meta.marksPerCorrect,
    negativeMarks: meta.negativeMarks,
    weightedScoring: hasWeighted || undefined,
    optionMarks: hasWeighted ? optionMarksMap : undefined,
    questionPromptsText: promptLines.join('\n'),
    questions: structuredQuestions,
    sourceSummary: meta.sourceSummary,
    sourceType: meta.sourceType,
    detectedAnswerCount: Math.max(Object.keys(answerMap).length, Object.keys(optionMarksMap).length),
    detectedPromptCount: promptLines.length,
  };
}

/**
 * Extracts text lines across PDF pages using pdfjs-dist so question stems & options
 * can be paired with AcroForm fields or imported directly from question-paper PDFs.
 */
async function extractTextLinesFromPdf(pdfBytes: Uint8Array, maxPages = 35): Promise<string[]> {
  let pdfDoc: Awaited<ReturnType<typeof loadPdfJsDocument>> | null = null;
  try {
    pdfDoc = await loadPdfJsDocument(pdfBytes);
    const total = Math.min(pdfDoc.numPages, maxPages);
    const allLines: string[] = [];

    for (let p = 1; p <= total; p++) {
      const page = await pdfDoc.getPage(p);
      const tc = await page.getTextContent();
      const rowBuckets = new Map<number, Array<{ x: number; text: string }>>();

      for (const item of tc.items) {
        if (!('str' in item) || typeof item.str !== 'string') continue;
        const text = item.str.trim();
        if (!text) continue;
        const tr = item.transform;
        const x = Array.isArray(tr) ? Number(tr[4]) || 0 : 0;
        const y = Array.isArray(tr) ? Number(tr[5]) || 0 : 0;
        const yBucket = Math.round(y / 4) * 4;
        const bucket = rowBuckets.get(yBucket) || [];
        bucket.push({ x, text });
        rowBuckets.set(yBucket, bucket);
      }

      const sortedYs = [...rowBuckets.keys()].sort((a, b) => b - a);
      for (const y of sortedYs) {
        const parts = (rowBuckets.get(y) || []).sort((a, b) => a.x - b.x);
        const line = parts.map((pt) => pt.text).join(' ').replace(/\s+/g, ' ').trim();
        if (line) allLines.push(line);
      }
    }

    return allLines;
  } catch {
    return [];
  } finally {
    if (pdfDoc) {
      await destroyPdfProxy(pdfDoc).catch(() => {});
    }
  }
}

/**
 * Extracts a Proctored Exam blueprint from a generated Fillable PDF (AcroForm / OMR PDF)
 * or regular Question Paper PDF.
 */
export async function importExamFromPdfBytes(
  pdfBytes: Uint8Array,
  fileName: string,
  extraHints?: {
    keyText?: string;
    marksPerCorrect?: number;
    negativeMarks?: number;
    durationMinutes?: number;
    setCode?: string;
    titleOverride?: string;
  },
): Promise<ImportedExamBlueprint> {
  const title = extraHints?.titleOverride?.trim() || cleanDocumentTitle(fileName);

  // 1. Inspect AcroForm fields via pdf-lib (OMR bubbles, radio groups, checkboxes, dropdowns, text fields, hidden key)
  const radioQuestions = new Map<number, { options: string[]; fieldName: string }>();
  const checkboxQuestions = new Map<number, Set<string>>();
  const dropdownQuestions = new Map<number, { options: string[]; fieldName: string }>();
  const genericCoreFields: Array<{ name: string; options: string[] }> = [];
  let embeddedKeyText = '';
  let embeddedMarksCorrect: number | undefined;
  let embeddedNegativeMarks: number | undefined;
  let embeddedDurationMinutes: number | undefined;
  let totalAcroFields = 0;

  try {
    const pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    const form = pdfDoc.getForm();
    const fields = form.getFields();
    totalAcroFields = fields.length;

    for (const field of fields) {
      const name = field.getName();

      // Check for embedded immediate OMR Answer Key envelope
      if (name === DOCFLOW_OMR_ANSWER_KEY_FIELD && field instanceof PDFTextField) {
        const raw = field.getText() || '';
        const envelope = parseOmrEnvelopeHeader(raw);
        if (envelope) {
          embeddedMarksCorrect = envelope.marksPerCorrect;
          embeddedNegativeMarks = envelope.negativeMarks;
          if (!envelope.encrypted && envelope.answers && Object.keys(envelope.answers).length > 0) {
            embeddedKeyText = formatAnswerMapToQuickText(envelope.answers);
          }
        }
        continue;
      }

      // Check for embedded timed session config
      if (name === DOCFLOW_TIMER_STATE_FIELD && field instanceof PDFTextField) {
        try {
          const parsed = JSON.parse(field.getText() || '{}') as { durationMinutes?: number };
          if (typeof parsed.durationMinutes === 'number' && parsed.durationMinutes > 0) {
            embeddedDurationMinutes = Math.min(600, Math.round(parsed.durationMinutes));
          }
        } catch {
          // ignore malformed timer JSON
        }
        continue;
      }

      if (SYSTEM_FIELD_NAMES.has(name) || isLikelyNonCoreFieldName(name)) {
        continue;
      }

      // Match OMR / Quiz radio groups: "OMR_Q1", "Q1", "Question_1", "q_12"
      const qNumMatch = name.match(/(?:^|[_\s-])(?:OMR[_\s-]*)?(?:Q|Question)[_\s-]*(\d{1,3})(?:$|[_\s-])/i);
      const qOptMatch = name.match(/(?:^|[_\s-])(?:OMR[_\s-]*)?(?:Q|Question)?[_\s-]*(\d{1,3})[_\s-]+([A-Z0-9]{1,4})$/i);

      if (field instanceof PDFRadioGroup) {
        const opts = field
          .getOptions()
          .map((o, i) => normalizeOptionLabel(o, i))
          .filter(Boolean);
        if (qNumMatch) {
          const qNum = parseInt(qNumMatch[1], 10);
          if (qNum >= 1 && qNum <= 1000) {
            radioQuestions.set(qNum, { options: opts.length >= 2 ? opts : ['A', 'B', 'C', 'D'], fieldName: name });
          }
        } else if (opts.length >= 2) {
          genericCoreFields.push({ name, options: opts });
        }
      } else if (field instanceof PDFCheckBox) {
        if (qOptMatch) {
          const qNum = parseInt(qOptMatch[1], 10);
          const optLbl = normalizeOptionLabel(qOptMatch[2], 0);
          if (qNum >= 1 && qNum <= 1000) {
            const set = checkboxQuestions.get(qNum) || new Set<string>();
            set.add(optLbl);
            checkboxQuestions.set(qNum, set);
          }
        }
      } else if (field instanceof PDFDropdown) {
        const opts = field.getOptions().map((o) => o.trim()).filter(Boolean);
        if (qNumMatch && opts.length >= 2) {
          const qNum = parseInt(qNumMatch[1], 10);
          dropdownQuestions.set(qNum, {
            options: opts.slice(0, 12).map((_, idx) => String.fromCharCode(65 + idx)),
            fieldName: `${name} (${opts.slice(0, 6).join(' / ')})`,
          });
        } else if (opts.length >= 2) {
          genericCoreFields.push({
            name: `${name}: ${opts.slice(0, 6).map((o, i) => `[${String.fromCharCode(65 + i)}] ${o}`).join('  ')}`,
            options: opts.slice(0, 12).map((_, idx) => String.fromCharCode(65 + idx)),
          });
        }
      }
    }
  } catch {
    // Continue to text extraction fallback
  }

  // 2. Also extract text lines from PDF pages to capture question stems & option descriptions
  const textLines = await extractTextLinesFromPdf(pdfBytes);
  const textEntries = parseStructuredQuestionsFromLines(textLines);
  const textEntryByNum = new Map<number, ParsedQuestionEntry>(textEntries.map((e) => [e.qNum, e]));

  // 3. Merge AcroForm question structure + extracted text stems
  const mergedEntries: ParsedQuestionEntry[] = [];
  const allFormQNums = new Set<number>([
    ...radioQuestions.keys(),
    ...checkboxQuestions.keys(),
    ...dropdownQuestions.keys(),
  ]);

  let detectedMultiSelect = false;
  let globalOptions: string[] = [];

  if (allFormQNums.size > 0) {
    const sortedNums = [...allFormQNums].sort((a, b) => a - b).slice(0, 200);
    for (const qNum of sortedNums) {
      const radio = radioQuestions.get(qNum);
      const checks = checkboxQuestions.get(qNum);
      const drop = dropdownQuestions.get(qNum);
      const textMatch = textEntryByNum.get(qNum);

      let optLabels: string[] = [];
      if (radio) {
        optLabels = radio.options;
      } else if (checks && checks.size >= 2) {
        optLabels = [...checks].sort();
        detectedMultiSelect = true;
      } else if (drop) {
        optLabels = drop.options;
      } else {
        optLabels = ['A', 'B', 'C', 'D'];
      }

      for (const lbl of optLabels) {
        if (!globalOptions.includes(lbl)) globalOptions.push(lbl);
      }

      mergedEntries.push({
        qNum,
        prompt: textMatch?.prompt || (drop ? drop.fieldName : ''),
        options:
          textMatch && textMatch.options.length > 0
            ? textMatch.options
            : optLabels.map((lbl) => ({ label: lbl, text: '' })),
        answerTokens: textMatch?.answerTokens || [],
        optionMarks: textMatch?.optionMarks,
      });
    }
  } else if (textEntries.length > 0) {
    mergedEntries.push(...textEntries);
  } else if (genericCoreFields.length > 0) {
    genericCoreFields.slice(0, 200).forEach((gf, idx) => {
      for (const lbl of gf.options) {
        if (!globalOptions.includes(lbl)) globalOptions.push(lbl);
      }
      mergedEntries.push({
        qNum: idx + 1,
        prompt: gf.name.replace(/[_-]+/g, ' ').trim(),
        options: gf.options.map((lbl) => ({ label: lbl, text: '' })),
        answerTokens: [],
      });
    });
  }

  if (mergedEntries.length === 0) {
    // Fallback clean 20-question exam template tied to the uploaded PDF title
    const fallbackCount = Math.max(10, Math.min(50, totalAcroFields > 0 ? totalAcroFields : 20));
    const fallbackOptions = ['A', 'B', 'C', 'D'];
    const fallbackQuestions: ImportedExamQuestion[] = Array.from({ length: fallbackCount }, (_, idx) => ({
      qNum: idx + 1,
      prompt: '',
      options: fallbackOptions.map((label) => ({ label, text: '' })),
      correctAnswers: [],
    }));
    return {
      title,
      setCode: extraHints?.setCode || 'A',
      durationMinutes: extraHints?.durationMinutes || embeddedDurationMinutes || 30,
      questionCount: fallbackCount,
      startQuestionNumber: 1,
      options: fallbackOptions,
      multiSelect: false,
      keyText: extraHints?.keyText || embeddedKeyText || '',
      marksPerCorrect: extraHints?.marksPerCorrect ?? embeddedMarksCorrect ?? 1,
      negativeMarks: extraHints?.negativeMarks ?? embeddedNegativeMarks ?? 0,
      questionPromptsText: '',
      questions: fallbackQuestions,
      sourceSummary: `Prepared ${fallbackCount}-question proctored exam template from "${fileName}" (${totalAcroFields} PDF form field(s) detected). Review & add your answer key before publishing.`,
      sourceType: totalAcroFields > 0 ? 'fillable-pdf' : 'pdf',
      detectedAnswerCount: 0,
      detectedPromptCount: 0,
    };
  }

  const bp = buildBlueprintFromEntries(mergedEntries, {
    title,
    sourceType: totalAcroFields > 0 ? 'fillable-pdf' : 'pdf',
    sourceSummary: `Imported ${mergedEntries.length} question(s) from ${totalAcroFields > 0 ? 'Fillable PDF' : 'PDF'} "${fileName}"${
      allFormQNums.size > 0 ? ` (${allFormQNums.size} AcroForm OMR/Quiz groups detected)` : ''
    }.`,
    fallbackOptions: globalOptions.length >= 2 ? globalOptions : ['A', 'B', 'C', 'D'],
    durationMinutes: extraHints?.durationMinutes || embeddedDurationMinutes,
    marksPerCorrect: extraHints?.marksPerCorrect ?? embeddedMarksCorrect,
    negativeMarks: extraHints?.negativeMarks ?? embeddedNegativeMarks,
    setCode: extraHints?.setCode,
  });

  if (detectedMultiSelect) bp.multiSelect = true;
  if (!bp.keyText && (extraHints?.keyText || embeddedKeyText)) {
    bp.keyText = (extraHints?.keyText || embeddedKeyText).trim();
    bp.detectedAnswerCount = bp.keyText.split(/[,\n]/).filter((s) => s.trim()).length;
  }
  return bp;
}

/**
 * Extracts questions, options & optional answers directly from a Word (.docx) file
 * by reading word/document.xml via JSZip (100% offline, zero upload).
 */
export async function importExamFromWordDocx(
  docxBytes: Uint8Array,
  fileName: string,
): Promise<ImportedExamBlueprint> {
  const zip = await JSZip.loadAsync(docxBytes);
  const docXmlFile = zip.file('word/document.xml');
  if (!docXmlFile) {
    throw new Error('This file is not a valid Word (.docx) document.');
  }

  const xmlText = await docXmlFile.async('string');
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlText, 'application/xml');
  const paragraphs = Array.from(xmlDoc.getElementsByTagNameNS('*', 'p'));

  const lines: string[] = [];
  for (const p of paragraphs) {
    const tNodes = Array.from(p.getElementsByTagNameNS('*', 't'));
    const joined = tNodes.map((n) => n.textContent || '').join('').trim();
    if (joined) lines.push(joined);
  }

  // Also check tables (common Word exam format: Q# | Question | A | B | C | D | Answer)
  const entries = parseStructuredQuestionsFromLines(lines);
  const title = cleanDocumentTitle(fileName, 'Word Proctored Exam');

  if (entries.length === 0) {
    // Try reading rows from Word tables if paragraph numbering wasn't used
    const rows = Array.from(xmlDoc.getElementsByTagNameNS('*', 'tr'));
    const tableEntries: ParsedQuestionEntry[] = [];
    for (let rIdx = 0; rIdx < rows.length && tableEntries.length < 200; rIdx++) {
      const cells = Array.from(rows[rIdx].getElementsByTagNameNS('*', 'tc')).map((c) =>
        Array.from(c.getElementsByTagNameNS('*', 't'))
          .map((t) => t.textContent || '')
          .join('')
          .trim(),
      );
      if (cells.length >= 2 && cells.some((c) => c.length > 0)) {
        // Skip header row
        if (rIdx === 0 && /question|option|answer|q\.?no/i.test(cells.join(' '))) continue;
        const firstIsNum = /^\d{1,3}$/.test(cells[0]);
        const qNum = firstIsNum ? parseInt(cells[0], 10) : tableEntries.length + 1;
        const prompt = firstIsNum ? cells[1] || '' : cells[0] || '';
        const optCells = firstIsNum ? cells.slice(2) : cells.slice(1);
        const options: Array<{ label: string; text: string }> = [];
        let answerTokens: string[] = [];
        optCells.forEach((cellText, ci) => {
          if (!cellText) return;
          if (ci === optCells.length - 1 && /^[A-H](?:\s*[+,/]\s*[A-H])*$/i.test(cellText)) {
            answerTokens = cellText.toUpperCase().split(/[+,/]/).map((s) => s.trim()).filter(Boolean);
          } else {
            options.push({ label: String.fromCharCode(65 + options.length), text: cellText });
          }
        });
        if (prompt) {
          tableEntries.push({ qNum, prompt, options, answerTokens });
        }
      }
    }

    if (tableEntries.length > 0) {
      return buildBlueprintFromEntries(tableEntries, {
        title,
        sourceType: 'word',
        sourceSummary: `Imported ${tableEntries.length} question(s) from Word table in "${fileName}".`,
      });
    }

    throw new Error(
      `No numbered questions (e.g. "1. Question text" with "A) ... B) ... C) ... D) ...") or question table found in "${fileName}".`,
    );
  }

  return buildBlueprintFromEntries(entries, {
    title,
    sourceType: 'word',
    sourceSummary: `Imported ${entries.length} question(s) from Word document "${fileName}".`,
  });
}

/**
 * Extracts questions, options, and answer keys directly from Excel (.xlsx/.xls) or CSV spreadsheets.
 * Automatically detects header columns like Question, Option A..F, Answer/Key, Marks.
 */
export async function importExamFromExcelOrCsv(
  bytes: Uint8Array,
  fileName: string,
): Promise<ImportedExamBlueprint> {
  const workbook = XLSX.read(bytes, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('The uploaded spreadsheet has no readable worksheets.');
  }
  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' }) as string[][];
  const nonEmptyRows = rows
    .map((r) => r.map((cell) => String(cell ?? '').trim()))
    .filter((r) => r.some((cell) => cell.length > 0));

  if (nonEmptyRows.length === 0) {
    throw new Error('The uploaded spreadsheet is empty.');
  }

  const title = cleanDocumentTitle(fileName, 'Excel Proctored Exam');
  const header = nonEmptyRows[0].map((h) => h.toLowerCase());
  const hasHeader = header.some((h) =>
    /^(?:q\.?\s*no|q#|#|question|prompt|option\s*a|opt\s*a|a|answer|key|correct)$/i.test(h),
  );

  let qNoIdx = -1;
  let promptIdx = -1;
  let answerIdx = -1;
  const optionCols: Array<{ idx: number; label: string }> = [];
  const optionMarkCols: Array<{ idx: number; label: string }> = [];

  if (hasHeader) {
    header.forEach((h, idx) => {
      if (qNoIdx === -1 && /^(?:q\.?\s*no|q#|#|no\.?|sr\.?\s*no|s\.?\s*no|id)$/i.test(h)) {
        qNoIdx = idx;
      } else if (promptIdx === -1 && /(?:question|prompt|statement|item)/i.test(h)) {
        promptIdx = idx;
      } else if (answerIdx === -1 && /^(?:answer|correct|key|solution|marks|weights?)$/i.test(h)) {
        answerIdx = idx;
      } else {
        const markColMatch = h.match(/^(?:marks?|weight|score|points?)\s*(?:for\s*)?(?:option|opt)?\s*([a-h1-8])$/i);
        if (markColMatch) {
          optionMarkCols.push({ idx, label: markColMatch[1].toUpperCase() });
        } else {
          const optMatch = h.match(/^(?:option|opt|choice)?\s*([a-h1-8])$/i);
          if (optMatch) {
            optionCols.push({ idx, label: optMatch[1].toUpperCase() });
          } else if (answerIdx === -1 && /(?:answer|correct|key|solution)/i.test(h)) {
            answerIdx = idx;
          }
        }
      }
    });
  }

  const dataRows = hasHeader ? nonEmptyRows.slice(1) : nonEmptyRows;
  const entries: ParsedQuestionEntry[] = [];

  for (let i = 0; i < dataRows.length && entries.length < 200; i++) {
    const row = dataRows[i];
    if (!row.some((c) => c.length > 0)) continue;

    let qNum = entries.length + 1;
    let prompt = '';
    const options: Array<{ label: string; text: string }> = [];
    let answerTokens: string[] = [];
    let optionMarks: Record<string, number> | undefined;

    if (hasHeader && (promptIdx >= 0 || optionCols.length > 0 || answerIdx >= 0 || optionMarkCols.length > 0)) {
      if (qNoIdx >= 0) {
        const parsedNum = parseInt(row[qNoIdx].replace(/[^\d]/g, ''), 10);
        if (parsedNum > 0 && parsedNum <= 1000) qNum = parsedNum;
      }
      prompt = promptIdx >= 0 ? row[promptIdx] || '' : '';
      for (const oc of optionCols) {
        const val = row[oc.idx] || '';
        if (val) options.push({ label: oc.label, text: val });
      }
      if (optionMarkCols.length > 0) {
        const parsedWeights: Record<string, number> = {};
        for (const mc of optionMarkCols) {
          const rawVal = row[mc.idx];
          if (rawVal !== '' && Number.isFinite(Number(rawVal))) {
            parsedWeights[mc.label] = Number(rawVal);
          }
        }
        if (Object.keys(parsedWeights).length > 0) {
          optionMarks = parsedWeights;
        }
      }
      if (answerIdx >= 0 && row[answerIdx]) {
        const rawAns = row[answerIdx];
        if (/[=:]-?\d/.test(rawAns)) {
          const parsedWeights = parseOptionScaleString(rawAns);
          if (Object.keys(parsedWeights).length > 0) {
            optionMarks = { ...(optionMarks || {}), ...parsedWeights };
          }
        } else {
          answerTokens = rawAns
            .toUpperCase()
            .replace(/OPTION\s*/g, '')
            .split(/[+,/;]/)
            .map((s) => s.trim())
            .filter(Boolean);
        }
      }
    } else {
      // Heuristic column mapping: [Q#?, Question, OptA, OptB, OptC, OptD, Answer?]
      const firstIsNum = /^(?:Q)?\d{1,3}$/i.test(row[0]);
      let cursor = 0;
      if (firstIsNum) {
        qNum = parseInt(row[0].replace(/[^\d]/g, ''), 10) || qNum;
        cursor = 1;
      }
      if (row.length === cursor + 1) {
        // Single column: treat as raw text line
        prompt = row[cursor];
      } else if (row.length === cursor + 2 && /^[A-H](?:\s*[+,/]\s*[A-H])*$/i.test(row[cursor + 1])) {
        // 2-column Question + Answer key sheet
        prompt = row[cursor];
        answerTokens = row[cursor + 1].toUpperCase().split(/[+,/]/).map((s) => s.trim()).filter(Boolean);
      } else {
        prompt = row[cursor] || '';
        const tail = row.slice(cursor + 1).filter((c) => c.length > 0);
        if (tail.length >= 2 && /[A-H]\s*[=:]\s*-?\d/i.test(tail[tail.length - 1])) {
          const parsedWeights = parseOptionScaleString(tail.pop()!);
          if (Object.keys(parsedWeights).length > 0) {
            optionMarks = parsedWeights;
          }
        } else if (tail.length >= 2 && /^[A-H](?:\s*[+,/]\s*[A-H])*$/i.test(tail[tail.length - 1])) {
          answerTokens = tail
            .pop()!
            .toUpperCase()
            .split(/[+,/]/)
            .map((s) => s.trim())
            .filter(Boolean);
        }
        tail.forEach((txt, ti) => {
          options.push({ label: String.fromCharCode(65 + ti), text: txt });
        });
      }
    }

    if (prompt || options.length > 0 || answerTokens.length > 0 || optionMarks) {
      entries.push({ qNum, prompt, options, answerTokens, optionMarks });
    }
  }

  if (entries.length === 0) {
    throw new Error(
      `Could not detect question rows in "${fileName}". Use columns like: Question | Option A | Option B | Option C | Option D | Answer.`,
    );
  }

  return buildBlueprintFromEntries(entries, {
    title,
    sourceType: 'excel',
    sourceSummary: `Imported ${entries.length} question(s) from spreadsheet "${fileName}" (${firstSheetName}).`,
  });
}

/**
 * Universal dispatcher: converts any uploaded PDF, Fillable PDF, Word (.docx), or Excel/CSV file
 * directly into a structured Proctored Exam blueprint ready for EXAM WORLD.
 */
export async function importExamFromUploadedFile(file: File): Promise<ImportedExamBlueprint> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.docx')) {
    return importExamFromWordDocx(bytes, file.name);
  }
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.csv')) {
    return importExamFromExcelOrCsv(bytes, file.name);
  }
  if (lower.endsWith('.pdf')) {
    return importExamFromPdfBytes(bytes, file.name);
  }
  throw new Error('Unsupported file format. Please upload a Fillable PDF (.pdf), Word (.docx), or Excel/CSV (.xlsx, .xls, .csv) file.');
}
