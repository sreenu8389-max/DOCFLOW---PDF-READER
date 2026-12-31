import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore/lite';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { auth, db } from './firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(
    error instanceof Error && !error.message.includes('Missing or insufficient permissions')
      ? error.message
      : JSON.stringify(errInfo),
  );
}

export type ProctoredResultMode = 'direct' | 'examiner';

/** Per-question option mark weights, e.g. { Q1: { A: 5, B: 4, C: 3, D: 2, E: 1 } } */
export type OptionMarksMap = Record<string, Record<string, number>>;

export interface ProctoredExamKeyBundle {
  answers: Record<string, string[]>;
  optionMarks?: OptionMarksMap;
}

export interface ProctoredExam {
  id: string;
  ownerId: string;
  ownerName: string;
  title: string;
  setCode: string;
  instructions: string;
  durationMinutes: number;
  questionCount: number;
  startQuestionNumber: number;
  options: string[];
  multiSelect: boolean;
  resultMode: ProctoredResultMode;
  marksPerCorrect: number;
  negativeMarks: number;
  weightedScoring?: boolean;
  requireCamera: boolean;
  lockScreenSwitch: boolean;
  maxViolations: number;
  isActive: boolean;
  questionPrompts?: Record<string, string>;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface ProctoredExamSubmission {
  id: string;
  examId: string;
  examOwnerId: string;
  candidateUid: string;
  candidateName: string;
  candidateEmail: string;
  rollNumber: string;
  answers: Record<string, string[]>;
  startedAtIso: string;
  submittedAtIso: string;
  durationSeconds: number;
  cameraEnabled: boolean;
  tabSwitchCount: number;
  fullscreenExitCount: number;
  violationLog: string[];
  status: 'submitted' | 'evaluated';
  resultPublished: boolean;
  correctCount: number;
  wrongCount: number;
  unattemptedCount: number;
  finalScore: number;
  maxScore: number;
  percentage: number;
  evaluatedAtIso?: string;
  autoSubmittedReason?: string;
}

export interface ProctoredGradeRow {
  questionKey: string;
  questionNumber: number;
  selected: string[];
  correctAnswers: string[];
  status: 'correct' | 'partial' | 'wrong' | 'unattempted' | 'unkeyed';
  delta: number;
  maxDelta?: number;
  optionMarks?: Record<string, number>;
}

export interface ProctoredGradeSummary {
  correctCount: number;
  partialCount: number;
  wrongCount: number;
  unattemptedCount: number;
  finalScore: number;
  maxScore: number;
  percentage: number;
  rows: ProctoredGradeRow[];
}

function generateExamId(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rand = new Uint8Array(10);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(rand);
  } else {
    for (let i = 0; i < rand.length; i++) rand[i] = Math.floor(Math.random() * 256);
  }
  let suffix = '';
  for (let i = 0; i < rand.length; i++) {
    suffix += alphabet[rand[i] % alphabet.length];
  }
  return `EXAM-${suffix.slice(0, 5)}-${suffix.slice(5)}`;
}

function toTimestampMs(val: unknown): number {
  if (!val) return Date.now();
  if (typeof val === 'number') return val;
  if (typeof val === 'object' && val !== null && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (typeof val === 'object' && val !== null && 'seconds' in val && typeof (val as { seconds: number }).seconds === 'number') {
    return (val as { seconds: number }).seconds * 1000;
  }
  return Date.now();
}

function sanitizeAnswersMap(
  raw: Record<string, string[]>,
  maxEntries = 200,
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw || {})) {
    if (count >= maxEntries) break;
    const cleanKey = String(k).trim().toUpperCase().slice(0, 24);
    if (!cleanKey) continue;
    const list = Array.isArray(v)
      ? Array.from(
          new Set(
            v
              .map((item) => String(item).trim().toUpperCase().slice(0, 16))
              .filter(Boolean),
          ),
        ).slice(0, 26)
      : [];
    if (list.length > 0) {
      out[cleanKey] = list;
      count++;
    }
  }
  return out;
}

function sanitizeQuestionPrompts(
  raw?: Record<string, string>,
): Record<string, string> | undefined {
  if (!raw) return undefined;
  const out: Record<string, string> = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw)) {
    if (count >= 200) break;
    const cleanKey = String(k).trim().toUpperCase().slice(0, 24);
    const cleanText = String(v || '').trim().slice(0, 600);
    if (cleanKey && cleanText) {
      out[cleanKey] = cleanText;
      count++;
    }
  }
  return count > 0 ? out : undefined;
}

export function sanitizeOptionMarksMap(
  raw?: OptionMarksMap,
  maxEntries = 200,
): OptionMarksMap | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: OptionMarksMap = {};
  let count = 0;
  for (const [qKeyRaw, optObj] of Object.entries(raw)) {
    if (count >= maxEntries) break;
    const cleanQKey = String(qKeyRaw).trim().toUpperCase().slice(0, 24);
    if (!cleanQKey || !optObj || typeof optObj !== 'object') continue;
    const cleanOpts: Record<string, number> = {};
    let optCount = 0;
    for (const [optRaw, scoreRaw] of Object.entries(optObj)) {
      if (optCount >= 26) break;
      const cleanOpt = String(optRaw).trim().toUpperCase().slice(0, 16);
      const num = Number(scoreRaw);
      if (!cleanOpt || !Number.isFinite(num)) continue;
      cleanOpts[cleanOpt] = Number(Math.max(-100, Math.min(100, num)).toFixed(2));
      optCount++;
    }
    if (optCount > 0) {
      out[cleanQKey] = cleanOpts;
      count++;
    }
  }
  return count > 0 ? out : undefined;
}

/**
 * Parses a reusable option mark scale string such as "A=5, B=4, C=3, D=2, E=1"
 * into { A: 5, B: 4, C: 3, D: 2, E: 1 }.
 */
export function parseOptionScaleString(raw: string): Record<string, number> {
  const out: Record<string, number> = {};
  const matches = [...String(raw || '').matchAll(/([A-Z0-9]{1,8})\s*[=:]\s*(-?\d+(?:\.\d+)?)/gi)];
  for (const m of matches) {
    const opt = m[1].trim().toUpperCase();
    const score = Number(m[2]);
    if (opt && Number.isFinite(score)) {
      out[opt] = Number(Math.max(-100, Math.min(100, score)).toFixed(2));
    }
  }
  return out;
}

/**
 * Derives the top-mark option(s) for a weighted question so `answers` map stays
 * populated and compatible with standard answer-key checks & display.
 */
export function deriveTopAnswersFromOptionMarks(weights: Record<string, number>): string[] {
  const entries = Object.entries(weights).filter(([, v]) => Number.isFinite(v));
  if (entries.length === 0) return [];
  const maxVal = Math.max(...entries.map(([, v]) => v));
  if (maxVal <= 0) return [];
  return entries
    .filter(([, v]) => v === maxVal)
    .map(([k]) => k.toUpperCase());
}

/**
 * Parses examiner-entered weighted marks text where each question specifies
 * per-option marks, e.g.:
 *   1: A=5, B=4, C=3, D=2, E=1
 *   2: A=1, B=5, C=3, D=2, E=0
 * Also supports semicolon-separated entries on one line or auto-numbered lines.
 */
export function parseWeightedOptionMarksText(
  raw: string,
  startQuestionNumber = 1,
): { answers: Record<string, string[]>; optionMarks: OptionMarksMap } {
  const answers: Record<string, string[]> = {};
  const optionMarks: OptionMarksMap = {};
  const chunks = String(raw || '')
    .split(/[\r\n;]+/)
    .map((line) => line.trim())
    .filter(Boolean);

  let autoNum = Math.max(1, startQuestionNumber);
  for (const chunk of chunks) {
    let qNum = autoNum;
    let body = chunk;
    const qPrefix = chunk.match(/^(?:Q\.?\s*)?(\d{1,3})\s*[:.)\-]\s*(.+)$/i);
    if (qPrefix) {
      qNum = parseInt(qPrefix[1], 10);
      body = qPrefix[2].trim();
      autoNum = qNum + 1;
    } else {
      autoNum++;
    }
    const qKey = `Q${qNum}`;
    const parsedWeights = parseOptionScaleString(body);
    if (Object.keys(parsedWeights).length > 0) {
      optionMarks[qKey] = parsedWeights;
      const top = deriveTopAnswersFromOptionMarks(parsedWeights);
      if (top.length > 0) {
        answers[qKey] = top;
      } else {
        // Fallback to first listed option so Firestore key doc always remains non-empty
        answers[qKey] = [Object.keys(parsedWeights)[0]];
      }
    } else {
      // Allow plain single/multi token fallback like "2: B" or "3: A+C"
      const tokens = body
        .toUpperCase()
        .split(/[+,/\s]+/)
        .map((s) => s.trim())
        .filter((s) => /^[A-Z0-9]{1,8}$/.test(s));
      if (tokens.length > 0) {
        answers[qKey] = Array.from(new Set(tokens));
      }
    }
  }

  return { answers, optionMarks };
}

export function formatOptionMarksToText(optionMarks?: OptionMarksMap): string {
  if (!optionMarks) return '';
  return Object.entries(optionMarks)
    .map(([qKey, weights]) => {
      const qNum = parseInt(qKey.replace(/[^\d]/g, ''), 10) || 0;
      const pairs = Object.entries(weights)
        .map(([opt, val]) => `${opt}=${val}`)
        .join(', ');
      return { qNum, line: `${qNum > 0 ? qNum : qKey}: ${pairs}` };
    })
    .filter((item) => item.line.includes('='))
    .sort((a, b) => a.qNum - b.qNum)
    .map((item) => item.line)
    .join('\n');
}

export function buildSharedProctoredExamUrl(examId: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://123pdfworld.com';
  return `${origin}/exam/${encodeURIComponent(examId)}`;
}

export function gradeProctoredAnswers(
  exam: Pick<
    ProctoredExam,
    'questionCount' | 'startQuestionNumber' | 'marksPerCorrect' | 'negativeMarks' | 'multiSelect'
  >,
  candidateAnswers: Record<string, string[]>,
  answerKeyMap: Record<string, string[]>,
  optionMarksMap?: OptionMarksMap,
): ProctoredGradeSummary {
  let correctCount = 0;
  let partialCount = 0;
  let wrongCount = 0;
  let unattemptedCount = 0;
  let finalScore = 0;
  let totalMaxScore = 0;
  const rows: ProctoredGradeRow[] = [];

  for (let i = 0; i < exam.questionCount; i++) {
    const qNum = exam.startQuestionNumber + i;
    const qKey = `Q${qNum}`;
    const selected = (candidateAnswers[qKey] || []).map((s) => s.trim().toUpperCase()).filter(Boolean);
    const selSorted = Array.from(new Set(selected)).sort();
    const weights = optionMarksMap?.[qKey];

    // Differentiated / Weighted per-option scoring (e.g. A=5, B=4, C=3, D=2, E=1)
    if (weights && Object.keys(weights).length > 0) {
      const weightValues = Object.values(weights).filter((v) => Number.isFinite(v));
      const qMax = exam.multiSelect
        ? weightValues.filter((v) => v > 0).reduce((acc, v) => acc + v, 0)
        : Math.max(0, ...weightValues);
      totalMaxScore += qMax;

      const positiveOpts = Object.entries(weights)
        .filter(([, v]) => v > 0)
        .sort((a, b) => b[1] - a[1])
        .map(([opt]) => opt.toUpperCase());

      if (selSorted.length === 0) {
        unattemptedCount++;
        rows.push({
          questionKey: qKey,
          questionNumber: qNum,
          selected: [],
          correctAnswers: positiveOpts,
          status: 'unattempted',
          delta: 0,
          maxDelta: qMax,
          optionMarks: weights,
        });
        continue;
      }

      let earned = 0;
      if (exam.multiSelect) {
        for (const opt of selSorted) {
          if (Object.prototype.hasOwnProperty.call(weights, opt)) {
            earned += weights[opt];
          } else {
            earned -= exam.negativeMarks;
          }
        }
        if (qMax > 0 && earned > qMax) earned = qMax;
      } else {
        const chosen = selSorted[0];
        if (Object.prototype.hasOwnProperty.call(weights, chosen)) {
          earned = weights[chosen];
        } else {
          earned = -exam.negativeMarks;
        }
      }

      earned = Number(earned.toFixed(2));
      finalScore += earned;

      if (qMax > 0 && earned >= qMax) {
        correctCount++;
        rows.push({
          questionKey: qKey,
          questionNumber: qNum,
          selected: selSorted,
          correctAnswers: positiveOpts,
          status: 'correct',
          delta: earned,
          maxDelta: qMax,
          optionMarks: weights,
        });
      } else if (earned > 0) {
        correctCount++;
        partialCount++;
        rows.push({
          questionKey: qKey,
          questionNumber: qNum,
          selected: selSorted,
          correctAnswers: positiveOpts,
          status: 'partial',
          delta: earned,
          maxDelta: qMax,
          optionMarks: weights,
        });
      } else {
        wrongCount++;
        rows.push({
          questionKey: qKey,
          questionNumber: qNum,
          selected: selSorted,
          correctAnswers: positiveOpts,
          status: 'wrong',
          delta: earned,
          maxDelta: qMax,
          optionMarks: weights,
        });
      }
      continue;
    }

    // Standard uniform +marksPerCorrect / -negativeMarks scoring
    const expected = (answerKeyMap[qKey] || []).map((s) => s.trim().toUpperCase()).filter(Boolean);

    if (expected.length === 0) {
      rows.push({
        questionKey: qKey,
        questionNumber: qNum,
        selected: selSorted,
        correctAnswers: [],
        status: 'unkeyed',
        delta: 0,
      });
      continue;
    }

    totalMaxScore += exam.marksPerCorrect;
    if (selSorted.length === 0) {
      unattemptedCount++;
      rows.push({
        questionKey: qKey,
        questionNumber: qNum,
        selected: [],
        correctAnswers: expected,
        status: 'unattempted',
        delta: 0,
        maxDelta: exam.marksPerCorrect,
      });
      continue;
    }

    const expSorted = Array.from(new Set(expected)).sort();
    const isExactMatch =
      selSorted.length === expSorted.length &&
      selSorted.every((val, idx) => val === expSorted[idx]);

    if (isExactMatch) {
      correctCount++;
      finalScore += exam.marksPerCorrect;
      rows.push({
        questionKey: qKey,
        questionNumber: qNum,
        selected: selSorted,
        correctAnswers: expSorted,
        status: 'correct',
        delta: exam.marksPerCorrect,
        maxDelta: exam.marksPerCorrect,
      });
    } else {
      wrongCount++;
      finalScore -= exam.negativeMarks;
      rows.push({
        questionKey: qKey,
        questionNumber: qNum,
        selected: selSorted,
        correctAnswers: expSorted,
        status: 'wrong',
        delta: -exam.negativeMarks,
        maxDelta: exam.marksPerCorrect,
      });
    }
  }

  const maxScore = Number(totalMaxScore.toFixed(2));
  const roundedFinal = Number(finalScore.toFixed(2));
  const percentage =
    maxScore > 0 ? Number(Math.max(-100, Math.min(100, (roundedFinal / maxScore) * 100)).toFixed(2)) : 0;

  return {
    correctCount,
    partialCount,
    wrongCount,
    unattemptedCount,
    finalScore: roundedFinal,
    maxScore,
    percentage,
    rows,
  };
}

export interface CreateProctoredExamInput {
  title: string;
  setCode: string;
  instructions: string;
  durationMinutes: number;
  questionCount: number;
  startQuestionNumber: number;
  options: string[];
  multiSelect: boolean;
  resultMode: ProctoredResultMode;
  marksPerCorrect: number;
  negativeMarks: number;
  weightedScoring?: boolean;
  requireCamera: boolean;
  lockScreenSwitch: boolean;
  maxViolations: number;
  answerKey: Record<string, string[]>;
  optionMarks?: OptionMarksMap;
  questionPrompts?: Record<string, string>;
}

export async function createProctoredExam(
  input: CreateProctoredExamInput,
): Promise<{ exam: ProctoredExam; shareUrl: string }> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Please sign in with a verified Google account to publish a proctored exam.');
  }

  const examId = generateExamId();
  const cleanTitle = (input.title || 'Proctored Online Examination').trim().slice(0, 180) || 'Proctored Online Examination';
  const cleanSet = (input.setCode || 'A').trim().toUpperCase().slice(0, 16) || 'A';
  const cleanInstructions = (input.instructions || '').trim().slice(0, 2000);
  const cleanDuration = Math.max(1, Math.min(600, Math.round(Number(input.durationMinutes) || 30)));
  const cleanCount = Math.max(1, Math.min(200, Math.round(Number(input.questionCount) || 20)));
  const cleanStart = Math.max(1, Math.min(1000, Math.round(Number(input.startQuestionNumber) || 1)));
  const cleanOptions = (input.options?.length ? input.options : ['A', 'B', 'C', 'D'])
    .map((o) => String(o).trim().toUpperCase().slice(0, 16))
    .filter(Boolean)
    .slice(0, 26);
  if (cleanOptions.length < 2) {
    throw new Error('Provide at least 2 answer options (e.g. A, B, C, D).');
  }
  const cleanMarks = Math.max(0, Math.min(100, Number(input.marksPerCorrect) || 1));
  const cleanNeg = Math.max(0, Math.min(100, Number(input.negativeMarks) || 0));
  const cleanMaxViolations = Math.max(0, Math.min(20, Math.round(Number(input.maxViolations) || 0)));
  const cleanOwnerName = (user.displayName || user.email || 'Examiner').trim().slice(0, 120);
  const cleanKey = sanitizeAnswersMap(input.answerKey, 200);
  const cleanOptionMarks = sanitizeOptionMarksMap(input.optionMarks, 200);
  const cleanPrompts = sanitizeQuestionPrompts(input.questionPrompts);
  const isWeighted = Boolean(input.weightedScoring || (cleanOptionMarks && Object.keys(cleanOptionMarks).length > 0));

  // If weighted marks were supplied without explicit answers map entries, populate top-mark answers
  if (cleanOptionMarks) {
    for (const [qKey, weights] of Object.entries(cleanOptionMarks)) {
      if (!cleanKey[qKey] || cleanKey[qKey].length === 0) {
        const top = deriveTopAnswersFromOptionMarks(weights);
        cleanKey[qKey] = top.length > 0 ? top : [Object.keys(weights)[0]];
      }
    }
  }

  if (Object.keys(cleanKey).length === 0) {
    throw new Error('Enter an Answer Key (e.g. "1:A, 2:B, 3:C" or weighted marks like "1: A=5, B=4, C=3, D=2, E=1") before publishing.');
  }

  const examPayload: Record<string, unknown> = {
    id: examId,
    ownerId: user.uid,
    ownerName: cleanOwnerName,
    title: cleanTitle,
    setCode: cleanSet,
    instructions: cleanInstructions,
    durationMinutes: cleanDuration,
    questionCount: cleanCount,
    startQuestionNumber: cleanStart,
    options: cleanOptions,
    multiSelect: Boolean(input.multiSelect),
    resultMode: input.resultMode === 'direct' ? 'direct' : 'examiner',
    marksPerCorrect: cleanMarks,
    negativeMarks: cleanNeg,
    weightedScoring: isWeighted,
    requireCamera: Boolean(input.requireCamera),
    lockScreenSwitch: Boolean(input.lockScreenSwitch),
    maxViolations: cleanMaxViolations,
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanPrompts) {
    examPayload.questionPrompts = cleanPrompts;
  }

  const examPath = `proctored_exams/${examId}`;
  try {
    await setDoc(doc(db, 'proctored_exams', examId), examPayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, examPath);
  }

  const keyPayload: Record<string, unknown> = {
    examId,
    ownerId: user.uid,
    answers: cleanKey,
    updatedAt: serverTimestamp(),
  };
  if (cleanOptionMarks) {
    keyPayload.optionMarks = cleanOptionMarks;
  }

  const keyPath = `proctored_exams/${examId}/private/answerKey`;
  try {
    await setDoc(doc(db, 'proctored_exams', examId, 'private', 'answerKey'), keyPayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, keyPath);
  }

  const exam: ProctoredExam = {
    id: examId,
    ownerId: user.uid,
    ownerName: cleanOwnerName,
    title: cleanTitle,
    setCode: cleanSet,
    instructions: cleanInstructions,
    durationMinutes: cleanDuration,
    questionCount: cleanCount,
    startQuestionNumber: cleanStart,
    options: cleanOptions,
    multiSelect: Boolean(input.multiSelect),
    resultMode: input.resultMode === 'direct' ? 'direct' : 'examiner',
    marksPerCorrect: cleanMarks,
    negativeMarks: cleanNeg,
    weightedScoring: isWeighted,
    requireCamera: Boolean(input.requireCamera),
    lockScreenSwitch: Boolean(input.lockScreenSwitch),
    maxViolations: cleanMaxViolations,
    isActive: true,
    questionPrompts: cleanPrompts,
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };

  return { exam, shareUrl: buildSharedProctoredExamUrl(examId) };
}

export async function listMyProctoredExams(): Promise<ProctoredExam[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  const path = 'proctored_exams';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    const items: ProctoredExam[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        ownerId: String(data.ownerId || uid),
        ownerName: String(data.ownerName || 'Examiner'),
        title: String(data.title || 'Proctored Exam'),
        setCode: String(data.setCode || 'A'),
        instructions: String(data.instructions || ''),
        durationMinutes: Number(data.durationMinutes || 30),
        questionCount: Number(data.questionCount || 20),
        startQuestionNumber: Number(data.startQuestionNumber || 1),
        options: Array.isArray(data.options) ? data.options.map(String) : ['A', 'B', 'C', 'D'],
        multiSelect: Boolean(data.multiSelect),
        resultMode: data.resultMode === 'direct' ? 'direct' : 'examiner',
        marksPerCorrect: Number(data.marksPerCorrect ?? 1),
        negativeMarks: Number(data.negativeMarks ?? 0),
        weightedScoring: Boolean(data.weightedScoring),
        requireCamera: Boolean(data.requireCamera),
        lockScreenSwitch: Boolean(data.lockScreenSwitch),
        maxViolations: Number(data.maxViolations ?? 3),
        isActive: data.isActive !== false,
        questionPrompts:
          data.questionPrompts && typeof data.questionPrompts === 'object'
            ? (data.questionPrompts as Record<string, string>)
            : undefined,
        createdAtMs: toTimestampMs(data.createdAt),
        updatedAtMs: toTimestampMs(data.updatedAt),
      };
    });
    return items.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function getProctoredExamById(examId: string): Promise<ProctoredExam | null> {
  const cleanId = examId.trim();
  if (!cleanId) return null;
  const path = `proctored_exams/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, 'proctored_exams', cleanId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: String(data.id || snap.id),
      ownerId: String(data.ownerId || ''),
      ownerName: String(data.ownerName || 'Examiner'),
      title: String(data.title || 'Proctored Exam'),
      setCode: String(data.setCode || 'A'),
      instructions: String(data.instructions || ''),
      durationMinutes: Number(data.durationMinutes || 30),
      questionCount: Number(data.questionCount || 20),
      startQuestionNumber: Number(data.startQuestionNumber || 1),
      options: Array.isArray(data.options) ? data.options.map(String) : ['A', 'B', 'C', 'D'],
      multiSelect: Boolean(data.multiSelect),
      resultMode: data.resultMode === 'direct' ? 'direct' : 'examiner',
      marksPerCorrect: Number(data.marksPerCorrect ?? 1),
      negativeMarks: Number(data.negativeMarks ?? 0),
      weightedScoring: Boolean(data.weightedScoring),
      requireCamera: Boolean(data.requireCamera),
      lockScreenSwitch: Boolean(data.lockScreenSwitch),
      maxViolations: Number(data.maxViolations ?? 3),
      isActive: data.isActive !== false,
      questionPrompts:
        data.questionPrompts && typeof data.questionPrompts === 'object'
          ? (data.questionPrompts as Record<string, string>)
          : undefined,
      createdAtMs: toTimestampMs(data.createdAt),
      updatedAtMs: toTimestampMs(data.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function getProctoredExamKeyBundle(
  examId: string,
): Promise<ProctoredExamKeyBundle | null> {
  const path = `proctored_exams/${examId}/private/answerKey`;
  try {
    const snap = await getDoc(doc(db, 'proctored_exams', examId, 'private', 'answerKey'));
    if (!snap.exists()) return null;
    const data = snap.data();
    const answers =
      data.answers && typeof data.answers === 'object'
        ? sanitizeAnswersMap(data.answers as Record<string, string[]>)
        : {};
    const optionMarks =
      data.optionMarks && typeof data.optionMarks === 'object'
        ? sanitizeOptionMarksMap(data.optionMarks as OptionMarksMap)
        : undefined;
    return { answers, optionMarks };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function getProctoredExamKey(examId: string): Promise<Record<string, string[]> | null> {
  const bundle = await getProctoredExamKeyBundle(examId);
  return bundle ? bundle.answers : null;
}

export async function toggleProctoredExamActive(
  examId: string,
  isActive: boolean,
): Promise<void> {
  const path = `proctored_exams/${examId}`;
  try {
    await updateDoc(doc(db, 'proctored_exams', examId), {
      isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteProctoredExam(examId: string): Promise<void> {
  const keyPath = `proctored_exams/${examId}/private/answerKey`;
  try {
    await deleteDoc(doc(db, 'proctored_exams', examId, 'private', 'answerKey'));
  } catch {
    // Key doc may already be removed
  }
  const examPath = `proctored_exams/${examId}`;
  try {
    await deleteDoc(doc(db, 'proctored_exams', examId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, examPath || keyPath);
  }
}

function mapSubmissionDoc(docId: string, data: Record<string, unknown>): ProctoredExamSubmission {
  return {
    id: String(data.id || docId),
    examId: String(data.examId || ''),
    examOwnerId: String(data.examOwnerId || ''),
    candidateUid: String(data.candidateUid || docId),
    candidateName: String(data.candidateName || 'Candidate'),
    candidateEmail: String(data.candidateEmail || ''),
    rollNumber: String(data.rollNumber || ''),
    answers:
      data.answers && typeof data.answers === 'object'
        ? sanitizeAnswersMap(data.answers as Record<string, string[]>)
        : {},
    startedAtIso: String(data.startedAtIso || ''),
    submittedAtIso: String(data.submittedAtIso || ''),
    durationSeconds: Number(data.durationSeconds || 0),
    cameraEnabled: Boolean(data.cameraEnabled),
    tabSwitchCount: Number(data.tabSwitchCount || 0),
    fullscreenExitCount: Number(data.fullscreenExitCount || 0),
    violationLog: Array.isArray(data.violationLog)
      ? data.violationLog.map((v) => String(v).slice(0, 160)).slice(0, 50)
      : [],
    status: data.status === 'evaluated' ? 'evaluated' : 'submitted',
    resultPublished: Boolean(data.resultPublished),
    correctCount: Number(data.correctCount || 0),
    wrongCount: Number(data.wrongCount || 0),
    unattemptedCount: Number(data.unattemptedCount || 0),
    finalScore: Number(data.finalScore || 0),
    maxScore: Number(data.maxScore || 0),
    percentage: Number(data.percentage || 0),
    evaluatedAtIso: typeof data.evaluatedAtIso === 'string' ? data.evaluatedAtIso : undefined,
    autoSubmittedReason:
      typeof data.autoSubmittedReason === 'string' ? data.autoSubmittedReason : undefined,
  };
}

export async function getCandidateOwnSubmission(
  examId: string,
  candidateUid: string,
): Promise<ProctoredExamSubmission | null> {
  const path = `proctored_exams/${examId}/submissions/${candidateUid}`;
  try {
    const snap = await getDoc(doc(db, 'proctored_exams', examId, 'submissions', candidateUid));
    if (!snap.exists()) return null;
    return mapSubmissionDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function listExamSubmissions(examId: string): Promise<ProctoredExamSubmission[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  const path = `proctored_exams/${examId}/submissions`;
  try {
    const q = query(
      collection(db, 'proctored_exams', examId, 'submissions'),
      where('examOwnerId', '==', uid),
      limit(200),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapSubmissionDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => (b.submittedAtIso || '').localeCompare(a.submittedAtIso || ''));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export interface SubmitProctoredExamInput {
  exam: ProctoredExam;
  candidateName: string;
  rollNumber: string;
  answers: Record<string, string[]>;
  startedAtIso: string;
  durationSeconds: number;
  cameraEnabled: boolean;
  tabSwitchCount: number;
  fullscreenExitCount: number;
  violationLog: string[];
  autoSubmittedReason?: string;
}

export async function submitProctoredExam(
  input: SubmitProctoredExamInput,
): Promise<{
  submission: ProctoredExamSubmission;
  answerKeyMap?: Record<string, string[]>;
  optionMarksMap?: OptionMarksMap;
}> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !user.email) {
    throw new Error('You must be signed in with a verified Google account to submit this exam.');
  }

  const cleanAnswers = sanitizeAnswersMap(input.answers, 200);
  const nowIso = new Date().toISOString();
  const cleanName = (input.candidateName || user.displayName || user.email).trim().slice(0, 120) || 'Candidate';
  const cleanRoll = (input.rollNumber || '').trim().slice(0, 64);
  const cleanViolations = (input.violationLog || [])
    .map((entry) => String(entry).trim().slice(0, 160))
    .filter(Boolean)
    .slice(0, 50);

  let status: 'submitted' | 'evaluated' = 'submitted';
  let resultPublished = false;
  let correctCount = 0;
  let wrongCount = 0;
  let unattemptedCount = 0;
  let finalScore = 0;
  let maxScore = 0;
  let percentage = 0;
  let evaluatedAtIso: string | undefined = undefined;
  let answerKeyMap: Record<string, string[]> | undefined = undefined;
  let optionMarksMap: OptionMarksMap | undefined = undefined;

  if (input.exam.resultMode === 'direct') {
    const bundle = await getProctoredExamKeyBundle(input.exam.id);
    answerKeyMap = bundle?.answers || {};
    optionMarksMap = bundle?.optionMarks;
    const graded = gradeProctoredAnswers(input.exam, cleanAnswers, answerKeyMap, optionMarksMap);
    status = 'evaluated';
    resultPublished = true;
    correctCount = graded.correctCount;
    wrongCount = graded.wrongCount;
    unattemptedCount = graded.unattemptedCount;
    finalScore = graded.finalScore;
    maxScore = graded.maxScore;
    percentage = graded.percentage;
    evaluatedAtIso = nowIso;
  }

  const submissionId = user.uid;
  const payload: Record<string, unknown> = {
    id: submissionId,
    examId: input.exam.id,
    examOwnerId: input.exam.ownerId,
    candidateUid: user.uid,
    candidateName: cleanName,
    candidateEmail: user.email.trim().slice(0, 256),
    rollNumber: cleanRoll,
    answers: cleanAnswers,
    startedAtIso: (input.startedAtIso || nowIso).slice(0, 40),
    submittedAtIso: nowIso.slice(0, 40),
    durationSeconds: Math.max(0, Math.min(86400, Math.round(input.durationSeconds || 0))),
    cameraEnabled: Boolean(input.cameraEnabled),
    tabSwitchCount: Math.max(0, Math.min(500, Math.round(input.tabSwitchCount || 0))),
    fullscreenExitCount: Math.max(0, Math.min(500, Math.round(input.fullscreenExitCount || 0))),
    violationLog: cleanViolations,
    status,
    resultPublished,
    correctCount,
    wrongCount,
    unattemptedCount,
    finalScore,
    maxScore,
    percentage,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (evaluatedAtIso) {
    payload.evaluatedAtIso = evaluatedAtIso.slice(0, 40);
  }
  if (input.autoSubmittedReason) {
    payload.autoSubmittedReason = input.autoSubmittedReason.trim().slice(0, 120);
  }

  const path = `proctored_exams/${input.exam.id}/submissions/${submissionId}`;
  try {
    await setDoc(doc(db, 'proctored_exams', input.exam.id, 'submissions', submissionId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  const submission: ProctoredExamSubmission = {
    id: submissionId,
    examId: input.exam.id,
    examOwnerId: input.exam.ownerId,
    candidateUid: user.uid,
    candidateName: cleanName,
    candidateEmail: user.email.trim().slice(0, 256),
    rollNumber: cleanRoll,
    answers: cleanAnswers,
    startedAtIso: (input.startedAtIso || nowIso).slice(0, 40),
    submittedAtIso: nowIso.slice(0, 40),
    durationSeconds: Math.max(0, Math.min(86400, Math.round(input.durationSeconds || 0))),
    cameraEnabled: Boolean(input.cameraEnabled),
    tabSwitchCount: Math.max(0, Math.min(500, Math.round(input.tabSwitchCount || 0))),
    fullscreenExitCount: Math.max(0, Math.min(500, Math.round(input.fullscreenExitCount || 0))),
    violationLog: cleanViolations,
    status,
    resultPublished,
    correctCount,
    wrongCount,
    unattemptedCount,
    finalScore,
    maxScore,
    percentage,
    evaluatedAtIso,
    autoSubmittedReason: input.autoSubmittedReason?.trim().slice(0, 120),
  };

  return { submission, answerKeyMap, optionMarksMap };
}

export async function evaluateSingleSubmission(
  exam: ProctoredExam,
  submission: ProctoredExamSubmission,
  answerKeyMap: Record<string, string[]>,
  optionMarksMap?: OptionMarksMap,
): Promise<ProctoredExamSubmission> {
  const graded = gradeProctoredAnswers(exam, submission.answers, answerKeyMap, optionMarksMap);
  const nowIso = new Date().toISOString();
  const path = `proctored_exams/${exam.id}/submissions/${submission.id}`;

  try {
    await updateDoc(doc(db, 'proctored_exams', exam.id, 'submissions', submission.id), {
      status: 'evaluated',
      resultPublished: true,
      correctCount: graded.correctCount,
      wrongCount: graded.wrongCount,
      unattemptedCount: graded.unattemptedCount,
      finalScore: graded.finalScore,
      maxScore: graded.maxScore,
      percentage: graded.percentage,
      evaluatedAtIso: nowIso.slice(0, 40),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }

  return {
    ...submission,
    status: 'evaluated',
    resultPublished: true,
    correctCount: graded.correctCount,
    wrongCount: graded.wrongCount,
    unattemptedCount: graded.unattemptedCount,
    finalScore: graded.finalScore,
    maxScore: graded.maxScore,
    percentage: graded.percentage,
    evaluatedAtIso: nowIso,
  };
}

export async function evaluateBulkSubmissions(
  exam: ProctoredExam,
  submissions: ProctoredExamSubmission[],
  answerKeyMap: Record<string, string[]>,
  optionMarksMap?: OptionMarksMap,
): Promise<ProctoredExamSubmission[]> {
  const updated: ProctoredExamSubmission[] = [];
  for (const sub of submissions) {
    const res = await evaluateSingleSubmission(exam, sub, answerKeyMap, optionMarksMap);
    updated.push(res);
  }
  return updated;
}

// ============================================================================
// PRINT-READY ANSWER SHEET PDF GENERATOR (HIGHLIGHTED ANSWERS + VISIBLE SCORE)
// ============================================================================

function asciiSafe(text: string): string {
  return String(text || '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatDurationReadable(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}m ${String(rem).padStart(2, '0')}s`;
}

async function appendCandidateSheetToPdf(
  pdfDoc: PDFDocument,
  exam: ProctoredExam,
  submission: ProctoredExamSubmission,
  answerKeyMap?: Record<string, string[]>,
  optionMarksMap?: OptionMarksMap,
): Promise<void> {
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageW = 595.28; // A4 pt
  const pageH = 841.89;
  const marginX = 32;
  const contentW = pageW - marginX * 2;

  const isEvaluated = submission.status === 'evaluated' && submission.resultPublished;
  const hasOptionMarks = Boolean(optionMarksMap && Object.keys(optionMarksMap).length > 0);
  const isWeighted = Boolean(exam.weightedScoring || hasOptionMarks);
  const graded =
    isEvaluated && ((answerKeyMap && Object.keys(answerKeyMap).length > 0) || hasOptionMarks)
      ? gradeProctoredAnswers(exam, submission.answers, answerKeyMap || {}, optionMarksMap)
      : null;

  const rowMap = new Map<number, ProctoredGradeRow>();
  if (graded) {
    for (const r of graded.rows) {
      rowMap.set(r.questionNumber, r);
    }
  }

  const options = exam.options.length > 0 ? exam.options : ['A', 'B', 'C', 'D'];
  const optionCount = options.length;
  const bubbleR = optionCount <= 5 ? 7.2 : optionCount <= 8 ? 6.2 : 5.4;
  const bubbleGap = optionCount <= 5 ? 19 : optionCount <= 8 ? 16 : 13.5;
  const qLabelW = 28;
  const markBadgeW = isWeighted && isEvaluated ? 28 : 12;
  const rowNeededW = qLabelW + optionCount * bubbleGap + markBadgeW;
  const cols = Math.max(1, Math.min(4, Math.floor(contentW / Math.max(115, rowNeededW))));
  const colW = contentW / cols;
  const rowH = 22;

  let page = pdfDoc.addPage([pageW, pageH]);
  let pageIdx = 1;

  const drawHeader = (isFirstPage: boolean) => {
    // Top Header Bar
    page.drawRectangle({
      x: marginX,
      y: pageH - 36 - (isFirstPage ? 74 : 34),
      width: contentW,
      height: isFirstPage ? 74 : 34,
      color: rgb(0.06, 0.11, 0.22),
    });

    page.drawText('123PDFWORLD  |  PROCTORED EXAM RESPONSE SHEET', {
      x: marginX + 12,
      y: pageH - 52,
      size: 8,
      font: fontBold,
      color: rgb(0.58, 0.77, 0.99),
    });

    page.drawText(asciiSafe(exam.title).slice(0, 62), {
      x: marginX + 12,
      y: pageH - 68,
      size: isFirstPage ? 13.5 : 11,
      font: fontBold,
      color: rgb(1, 1, 1),
    });

    if (isFirstPage) {
      const schemeLabel = isWeighted
        ? 'Weighted Option Marks'
        : `+${exam.marksPerCorrect} / -${exam.negativeMarks}`;
      page.drawText(
        `Exam ID: ${asciiSafe(exam.id)}   |   Set: ${asciiSafe(exam.setCode)}   |   Questions: ${exam.questionCount}   |   Scheme: ${schemeLabel}`,
        {
          x: marginX + 12,
          y: pageH - 86,
          size: 8.5,
          font: fontRegular,
          color: rgb(0.84, 0.89, 0.96),
        },
      );

      page.drawText(
        `Submitted: ${asciiSafe(submission.submittedAtIso.replace('T', ' ').slice(0, 19))} UTC   |   Duration: ${formatDurationReadable(submission.durationSeconds)}`,
        {
          x: marginX + 12,
          y: pageH - 100,
          size: 8,
          font: fontRegular,
          color: rgb(0.75, 0.82, 0.92),
        },
      );

      // Score Box (top-right inside header)
      const scoreBoxW = 158;
      const scoreBoxH = 58;
      const scoreBoxX = pageW - marginX - scoreBoxW - 8;
      const scoreBoxY = pageH - 102;

      if (isEvaluated) {
        page.drawRectangle({
          x: scoreBoxX,
          y: scoreBoxY,
          width: scoreBoxW,
          height: scoreBoxH,
          color: rgb(0.04, 0.48, 0.34),
          borderColor: rgb(0.55, 0.93, 0.78),
          borderWidth: 1,
        });
        page.drawText('SCORE ACHIEVED', {
          x: scoreBoxX + 10,
          y: scoreBoxY + 44,
          size: 7.5,
          font: fontBold,
          color: rgb(0.82, 0.98, 0.91),
        });
        page.drawText(`${submission.finalScore} / ${submission.maxScore}`, {
          x: scoreBoxX + 10,
          y: scoreBoxY + 25,
          size: 14,
          font: fontBold,
          color: rgb(1, 1, 1),
        });
        page.drawText(
          `${submission.percentage.toFixed(1)}%  |  C:${submission.correctCount}  W:${submission.wrongCount}  U:${submission.unattemptedCount}`,
          {
            x: scoreBoxX + 10,
            y: scoreBoxY + 9,
            size: 7.5,
            font: fontBold,
            color: rgb(0.89, 0.99, 0.94),
          },
        );
      } else {
        page.drawRectangle({
          x: scoreBoxX,
          y: scoreBoxY,
          width: scoreBoxW,
          height: scoreBoxH,
          color: rgb(0.58, 0.36, 0.04),
          borderColor: rgb(0.98, 0.81, 0.45),
          borderWidth: 1,
        });
        page.drawText('EVALUATION STATUS', {
          x: scoreBoxX + 10,
          y: scoreBoxY + 43,
          size: 7.5,
          font: fontBold,
          color: rgb(0.99, 0.93, 0.78),
        });
        page.drawText('PENDING', {
          x: scoreBoxX + 10,
          y: scoreBoxY + 25,
          size: 13,
          font: fontBold,
          color: rgb(1, 1, 1),
        });
        page.drawText('Awaiting Examiner Grading', {
          x: scoreBoxX + 10,
          y: scoreBoxY + 10,
          size: 7.5,
          font: fontRegular,
          color: rgb(0.99, 0.95, 0.84),
        });
      }

      // Candidate & Proctoring Info Card
      const infoY = pageH - 166;
      page.drawRectangle({
        x: marginX,
        y: infoY,
        width: contentW,
        height: 48,
        color: rgb(0.96, 0.97, 0.99),
        borderColor: rgb(0.82, 0.86, 0.92),
        borderWidth: 0.8,
      });

      page.drawText(`Candidate: ${asciiSafe(submission.candidateName).slice(0, 36)}`, {
        x: marginX + 10,
        y: infoY + 32,
        size: 9.5,
        font: fontBold,
        color: rgb(0.08, 0.12, 0.2),
      });
      page.drawText(`Roll / ID: ${asciiSafe(submission.rollNumber || 'N/A').slice(0, 26)}`, {
        x: marginX + 260,
        y: infoY + 32,
        size: 9.5,
        font: fontBold,
        color: rgb(0.08, 0.12, 0.2),
      });
      page.drawText(`Email: ${asciiSafe(submission.candidateEmail).slice(0, 40)}`, {
        x: marginX + 10,
        y: infoY + 16,
        size: 8.5,
        font: fontRegular,
        color: rgb(0.28, 0.34, 0.44),
      });

      const totalFlags = submission.tabSwitchCount + submission.fullscreenExitCount;
      const proctorText = `Camera: ${submission.cameraEnabled ? 'VERIFIED ON' : 'OFF'}   |   Screen Switches: ${submission.tabSwitchCount}   |   Fullscreen Exits: ${submission.fullscreenExitCount}`;
      page.drawText(proctorText, {
        x: marginX + 260,
        y: infoY + 16,
        size: 8.2,
        font: fontBold,
        color: totalFlags > 0 ? rgb(0.76, 0.15, 0.18) : rgb(0.06, 0.48, 0.34),
      });

      // Legend Row
      const legendY = infoY - 18;
      if (isEvaluated && graded) {
        page.drawText('Legend:', { x: marginX, y: legendY, size: 8, font: fontBold, color: rgb(0.2, 0.25, 0.33) });
        page.drawCircle({ x: marginX + 44, y: legendY + 3, size: 4.5, color: rgb(0.06, 0.56, 0.38) });
        page.drawText(isWeighted ? 'Top Marks' : 'Selected (Correct)', { x: marginX + 52, y: legendY, size: 7.8, font: fontRegular, color: rgb(0.15, 0.2, 0.28) });
        if (isWeighted) {
          page.drawCircle({ x: marginX + 115, y: legendY + 3, size: 4.5, color: rgb(0.84, 0.48, 0.04) });
          page.drawText('Differentiated Marks', { x: marginX + 123, y: legendY, size: 7.8, font: fontRegular, color: rgb(0.15, 0.2, 0.28) });
          page.drawCircle({ x: marginX + 216, y: legendY + 3, size: 4.5, color: rgb(0.8, 0.14, 0.22) });
          page.drawText('0 / Neg', { x: marginX + 224, y: legendY, size: 7.8, font: fontRegular, color: rgb(0.15, 0.2, 0.28) });
          page.drawCircle({ x: marginX + 270, y: legendY + 3, size: 4.5, borderColor: rgb(0.06, 0.56, 0.38), borderWidth: 1.5, color: rgb(1, 1, 1) });
          page.drawText('Top-Mark Option Ring', { x: marginX + 278, y: legendY, size: 7.8, font: fontRegular, color: rgb(0.15, 0.2, 0.28) });
        } else {
          page.drawCircle({ x: marginX + 144, y: legendY + 3, size: 4.5, color: rgb(0.8, 0.14, 0.22) });
          page.drawText('Selected (Wrong)', { x: marginX + 152, y: legendY, size: 7.8, font: fontRegular, color: rgb(0.15, 0.2, 0.28) });
          page.drawCircle({ x: marginX + 240, y: legendY + 3, size: 4.5, borderColor: rgb(0.06, 0.56, 0.38), borderWidth: 1.5, color: rgb(1, 1, 1) });
          page.drawText('Correct Key Ring', { x: marginX + 248, y: legendY, size: 7.8, font: fontRegular, color: rgb(0.15, 0.2, 0.28) });
        }
      } else {
        page.drawText('Legend:', { x: marginX, y: legendY, size: 8, font: fontBold, color: rgb(0.2, 0.25, 0.33) });
        page.drawCircle({ x: marginX + 44, y: legendY + 3, size: 4.5, color: rgb(0.11, 0.31, 0.85) });
        page.drawText('Examinee Highlighted Selection', { x: marginX + 52, y: legendY, size: 8, font: fontRegular, color: rgb(0.15, 0.2, 0.28) });
      }
    } else {
      page.drawText(`Candidate: ${asciiSafe(submission.candidateName).slice(0, 32)}  |  Page ${pageIdx}`, {
        x: pageW - marginX - 180,
        y: pageH - 58,
        size: 8.5,
        font: fontRegular,
        color: rgb(0.84, 0.89, 0.96),
      });
    }
  };

  drawHeader(true);

  let gridTopY = pageH - 196;
  const bottomLimitY = 64;
  let rowsPerCol = Math.max(1, Math.floor((gridTopY - bottomLimitY) / rowH));
  let capacityPerPage = rowsPerCol * cols;
  let idxOnPage = 0;

  for (let i = 0; i < exam.questionCount; i++) {
    if (idxOnPage >= capacityPerPage) {
      page.drawText(
        `123PDFWORLD Proctored Exam Report  |  ${asciiSafe(submission.candidateName)}  |  Page ${pageIdx}`,
        { x: marginX, y: 26, size: 7.5, font: fontRegular, color: rgb(0.45, 0.5, 0.58) },
      );
      page = pdfDoc.addPage([pageW, pageH]);
      pageIdx++;
      drawHeader(false);
      gridTopY = pageH - 86;
      rowsPerCol = Math.max(1, Math.floor((gridTopY - bottomLimitY) / rowH));
      capacityPerPage = rowsPerCol * cols;
      idxOnPage = 0;
    }

    const qNum = exam.startQuestionNumber + i;
    const qKey = `Q${qNum}`;
    const selectedSet = new Set((submission.answers[qKey] || []).map((s) => s.toUpperCase()));
    const gradeRow = rowMap.get(qNum);
    const rowWeights = gradeRow?.optionMarks;
    const topCorrectSet = new Set(
      rowWeights
        ? deriveTopAnswersFromOptionMarks(rowWeights)
        : (gradeRow?.correctAnswers || []).map((s) => s.toUpperCase()),
    );

    const colIdx = Math.floor(idxOnPage / rowsPerCol);
    const rowIdx = idxOnPage % rowsPerCol;
    const cellX = marginX + colIdx * colW;
    const centerY = gridTopY - rowIdx * rowH - rowH / 2;

    // Subtle highlighted row background whenever candidate answered
    if (selectedSet.size > 0) {
      const tintColor =
        isEvaluated && gradeRow
          ? gradeRow.status === 'correct'
            ? rgb(0.92, 0.99, 0.95)
            : gradeRow.status === 'partial'
              ? rgb(1, 0.96, 0.89)
              : gradeRow.status === 'wrong'
                ? rgb(0.99, 0.93, 0.94)
                : rgb(0.93, 0.96, 1)
          : rgb(0.93, 0.96, 1);
      page.drawRectangle({
        x: cellX + 1,
        y: centerY - rowH / 2 + 1.5,
        width: colW - 6,
        height: rowH - 3,
        color: tintColor,
      });
    }

    page.drawText(`${qNum}.`, {
      x: cellX + 5,
      y: centerY - 3.5,
      size: 8.5,
      font: fontBold,
      color: rgb(0.12, 0.16, 0.25),
    });

    for (let o = 0; o < options.length; o++) {
      const opt = options[o].toUpperCase();
      const cx = cellX + qLabelW + o * bubbleGap + bubbleR;
      const isSelected = selectedSet.has(opt);
      const isTopCorrectOpt = isEvaluated && topCorrectSet.has(opt);

      if (isSelected) {
        let fillColor = rgb(0.11, 0.31, 0.85);
        if (isEvaluated && gradeRow) {
          if (rowWeights) {
            const w = Object.prototype.hasOwnProperty.call(rowWeights, opt)
              ? rowWeights[opt]
              : -exam.negativeMarks;
            if (gradeRow.maxDelta && gradeRow.maxDelta > 0 && w >= gradeRow.maxDelta) {
              fillColor = rgb(0.06, 0.56, 0.38);
            } else if (w > 0) {
              fillColor = rgb(0.84, 0.48, 0.04);
            } else {
              fillColor = rgb(0.8, 0.14, 0.22);
            }
          } else {
            fillColor = isTopCorrectOpt ? rgb(0.06, 0.56, 0.38) : rgb(0.8, 0.14, 0.22);
          }
        }
        page.drawCircle({
          x: cx,
          y: centerY,
          size: bubbleR,
          color: fillColor,
          borderColor: fillColor,
          borderWidth: 1,
        });
        const label = asciiSafe(opt).slice(0, 2);
        const tw = fontBold.widthOfTextAtSize(label, 7.2);
        page.drawText(label, {
          x: cx - tw / 2,
          y: centerY - 2.6,
          size: 7.2,
          font: fontBold,
          color: rgb(1, 1, 1),
        });
      } else {
        page.drawCircle({
          x: cx,
          y: centerY,
          size: bubbleR,
          color: rgb(1, 1, 1),
          borderColor: isTopCorrectOpt ? rgb(0.06, 0.56, 0.38) : rgb(0.58, 0.64, 0.72),
          borderWidth: isTopCorrectOpt ? 1.8 : 0.8,
        });
        const label = asciiSafe(opt).slice(0, 2);
        const tw = fontRegular.widthOfTextAtSize(label, 7);
        page.drawText(label, {
          x: cx - tw / 2,
          y: centerY - 2.5,
          size: 7,
          font: isTopCorrectOpt ? fontBold : fontRegular,
          color: isTopCorrectOpt ? rgb(0.06, 0.56, 0.38) : rgb(0.32, 0.38, 0.48),
        });
      }
    }

    // In weighted scoring mode, display earned marks tag right next to the bubbles
    if (isWeighted && isEvaluated && gradeRow && gradeRow.status !== 'unkeyed') {
      const earnedStr =
        gradeRow.status === 'unattempted'
          ? '0'
          : gradeRow.delta > 0
            ? `+${gradeRow.delta}`
            : `${gradeRow.delta}`;
      const badgeX = cellX + qLabelW + options.length * bubbleGap + 3;
      page.drawText(earnedStr, {
        x: badgeX,
        y: centerY - 3,
        size: 7.2,
        font: fontBold,
        color:
          gradeRow.status === 'correct'
            ? rgb(0.06, 0.5, 0.34)
            : gradeRow.status === 'partial'
              ? rgb(0.75, 0.42, 0.03)
              : gradeRow.status === 'wrong'
                ? rgb(0.76, 0.14, 0.2)
                : rgb(0.45, 0.5, 0.58),
      });
    }

    idxOnPage++;
  }

  // Footer with proctoring note & signature lines
  page.drawLine({
    start: { x: marginX, y: 46 },
    end: { x: pageW - marginX, y: 46 },
    thickness: 0.6,
    color: rgb(0.8, 0.84, 0.9),
  });
  const violationSummary =
    submission.violationLog.length > 0
      ? `Proctoring Log (${submission.violationLog.length} event${submission.violationLog.length === 1 ? '' : 's'}): ${asciiSafe(submission.violationLog.slice(0, 2).join(' ; ')).slice(0, 95)}`
      : 'Proctoring Integrity: Zero screen-switch or fullscreen violations recorded.';
  page.drawText(violationSummary, {
    x: marginX,
    y: 34,
    size: 7.5,
    font: fontRegular,
    color: submission.violationLog.length > 0 ? rgb(0.74, 0.16, 0.2) : rgb(0.06, 0.48, 0.34),
  });
  page.drawText(
    `Generated by 123PDFWORLD Universal Exam Engine  |  Page ${pageIdx}`,
    {
      x: marginX,
      y: 22,
      size: 7.2,
      font: fontRegular,
      color: rgb(0.45, 0.5, 0.58),
    },
  );
}

export async function generateProctoredSubmissionPdf(
  exam: ProctoredExam,
  submission: ProctoredExamSubmission,
  answerKeyMap?: Record<string, string[]>,
  optionMarksMap?: OptionMarksMap,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`${exam.title} - ${submission.candidateName}`);
  pdfDoc.setCreator('123PDFWORLD Universal Proctored Exam Engine');
  await appendCandidateSheetToPdf(pdfDoc, exam, submission, answerKeyMap, optionMarksMap);
  return pdfDoc.save();
}

export async function generateBulkProctoredSubmissionsPdf(
  exam: ProctoredExam,
  submissions: ProctoredExamSubmission[],
  answerKeyMap?: Record<string, string[]>,
  optionMarksMap?: OptionMarksMap,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`${exam.title} - All Candidate Sheets (${submissions.length})`);
  pdfDoc.setCreator('123PDFWORLD Universal Proctored Exam Engine');
  for (const sub of submissions) {
    await appendCandidateSheetToPdf(pdfDoc, exam, sub, answerKeyMap, optionMarksMap);
  }
  return pdfDoc.save();
}

export function triggerPdfBytesDownload(bytes: Uint8Array, filename: string): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.toLowerCase().endsWith('.pdf') ? filename : `${filename}.pdf`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
