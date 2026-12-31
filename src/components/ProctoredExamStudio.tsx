import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertTriangle,
  Award,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Link2,
  Loader2,
  Lock,
  LogIn,
  MonitorOff,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { auth, signInWithGoogleAccount } from '../lib/firebase';
import { parseQuickAnswerKeyText } from '../lib/omrAnswerKey';
import {
  importExamFromUploadedFile,
  type ImportedExamQuestion,
} from '../lib/examDocumentImporter';
import {
  buildSharedProctoredExamUrl,
  createProctoredExam,
  deleteProctoredExam,
  evaluateBulkSubmissions,
  evaluateSingleSubmission,
  formatOptionMarksToText,
  generateBulkProctoredSubmissionsPdf,
  generateProctoredSubmissionPdf,
  getProctoredExamKeyBundle,
  listExamSubmissions,
  listMyProctoredExams,
  parseOptionScaleString,
  parseWeightedOptionMarksText,
  toggleProctoredExamActive,
  triggerPdfBytesDownload,
  type OptionMarksMap,
  type ProctoredExam,
  type ProctoredExamSubmission,
  type ProctoredResultMode,
} from '../lib/proctoredExamService';
import {
  ExamImportPreviewEditor,
  type ExamPreviewEditorDraft,
  type ExamPreviewEditorResult,
} from './ExamImportPreviewEditor';

export interface ProctoredExamStudioPrefill {
  title?: string;
  setCode?: string;
  durationMinutes?: number;
  questionCount?: number;
  startQuestionNumber?: number;
  options?: string[];
  multiSelect?: boolean;
  keyText?: string;
  marksPerCorrect?: number;
  negativeMarks?: number;
  weightedScoring?: boolean;
  optionMarks?: OptionMarksMap;
  questionPromptsText?: string;
  importedQuestions?: ImportedExamQuestion[];
  openPreviewOnImport?: boolean;
  sourceLabel?: string;
  sourceSummary?: string;
  importNonce?: number;
}

interface ProctoredExamStudioProps {
  prefill?: ProctoredExamStudioPrefill;
  onOpenExamRoute?: (examId: string) => void;
}

function parseQuestionPromptsText(raw: string, startNum: number): Record<string, string> | undefined {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return undefined;
  const out: Record<string, string> = {};
  let autoIdx = startNum;
  for (const line of lines) {
    const match = line.match(/^Q?\s*(\d+)\s*[:.)\-]\s*(.+)$/i);
    if (match) {
      const qNum = parseInt(match[1], 10);
      out[`Q${qNum}`] = match[2].trim().slice(0, 600);
      autoIdx = qNum + 1;
    } else {
      out[`Q${autoIdx}`] = line.slice(0, 600);
      autoIdx++;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export const ProctoredExamStudio: React.FC<ProctoredExamStudioProps> = ({
  prefill,
  onOpenExamRoute,
}) => {
  const [authUser, setAuthUser] = useState<User | null>(() => auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [subView, setSubView] = useState<'create' | 'manage'>('create');

  // Create Proctored Exam Form State
  const [title, setTitle] = useState(prefill?.title || 'Proctored Online Examination');
  const [setCode, setSetCode] = useState(prefill?.setCode || 'A');
  const [instructions, setInstructions] = useState(
    'Keep your face visible on camera and remain in fullscreen mode until you submit. Switching tabs or windows is disabled and logged.',
  );
  const [durationMinutes, setDurationMinutes] = useState(prefill?.durationMinutes || 30);
  const [questionCount, setQuestionCount] = useState(
    Math.min(200, Math.max(1, prefill?.questionCount || 20)),
  );
  const [startQuestionNumber, setStartQuestionNumber] = useState(prefill?.startQuestionNumber || 1);
  const [optionsText, setOptionsText] = useState(
    (prefill?.options?.length ? prefill.options : ['A', 'B', 'C', 'D']).join(', '),
  );
  const [multiSelect, setMultiSelect] = useState(Boolean(prefill?.multiSelect));
  const [resultMode, setResultMode] = useState<ProctoredResultMode>('examiner');
  const [marksPerCorrect, setMarksPerCorrect] = useState(prefill?.marksPerCorrect ?? 1);
  const [negativeMarks, setNegativeMarks] = useState(prefill?.negativeMarks ?? 0);
  const [weightedScoring, setWeightedScoring] = useState(Boolean(prefill?.weightedScoring));
  const [quickScaleInput, setQuickScaleInput] = useState('A=5, B=4, C=3, D=2, E=1');
  const [weightedMarksText, setWeightedMarksText] = useState(() =>
    prefill?.optionMarks
      ? formatOptionMarksToText(prefill.optionMarks)
      : '1: A=5, B=4, C=3, D=2, E=1\n2: A=5, B=4, C=3, D=2, E=1\n3: A=5, B=4, C=3, D=2, E=1',
  );
  const [requireCamera, setRequireCamera] = useState(true);
  const [lockScreenSwitch, setLockScreenSwitch] = useState(true);
  const [maxViolations, setMaxViolations] = useState(3);
  const [answerKeyText, setAnswerKeyText] = useState(prefill?.keyText || '1:A, 2:B, 3:C, 4:D, 5:A');
  const [questionPromptsText, setQuestionPromptsText] = useState(prefill?.questionPromptsText || '');
  const [showPromptsEditor, setShowPromptsEditor] = useState(Boolean(prefill?.questionPromptsText));
  const [structuredQuestions, setStructuredQuestions] = useState<ImportedExamQuestion[] | null>(
    prefill?.importedQuestions || null,
  );
  const [previewDraft, setPreviewDraft] = useState<ExamPreviewEditorDraft | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(prefill?.sourceSummary || null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importingDoc, setImportingDoc] = useState(false);

  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [lastPublished, setLastPublished] = useState<{ exam: ProctoredExam; shareUrl: string } | null>(
    null,
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const buildQuestionsFromFormState = useCallback((): ImportedExamQuestion[] => {
    const parsedOpts = optionsText
      .split(/[,\s]+/)
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    const opts = parsedOpts.length >= 2 ? Array.from(new Set(parsedOpts)).slice(0, 12) : ['A', 'B', 'C', 'D'];
    const promptMap = parseQuestionPromptsText(questionPromptsText, startQuestionNumber) || {};
    const stdKeyMap = parseQuickAnswerKeyText(answerKeyText, startQuestionNumber);
    const weightedParsed = weightedScoring
      ? parseWeightedOptionMarksText(weightedMarksText, startQuestionNumber)
      : null;

    if (structuredQuestions && structuredQuestions.length === questionCount) {
      return structuredQuestions.map((q, idx) => {
        const qNum = startQuestionNumber + idx;
        const qKey = `Q${qNum}`;
        const w = weightedParsed?.optionMarks?.[qKey] || q.optionMarks;
        return {
          ...q,
          qNum,
          correctAnswers: weightedScoring
            ? weightedParsed?.answers?.[qKey] || q.correctAnswers
            : stdKeyMap[qKey] || q.correctAnswers,
          optionMarks: weightedScoring ? w : q.optionMarks,
        };
      });
    }

    return Array.from({ length: Math.min(200, Math.max(1, questionCount)) }, (_, idx) => {
      const qNum = startQuestionNumber + idx;
      const qKey = `Q${qNum}`;
      const rawLine = promptMap[qKey] || '';
      // Split "Stem — [A] foo  [B] bar" back into clean stem & option texts when available
      let stem = rawLine;
      const optTexts = new Map<string, string>();
      const splitIdx = rawLine.indexOf(' — ');
      if (splitIdx > 0) {
        stem = rawLine.slice(0, splitIdx).trim();
        const optPart = rawLine.slice(splitIdx + 3);
        const matches = [...optPart.matchAll(/\[([A-Z0-9]+)\]\s*([^\[]+?)(?=\s+\[[A-Z0-9]+\]|$)/gi)];
        for (const m of matches) {
          optTexts.set(m[1].toUpperCase(), m[2].trim());
        }
      }
      const w = weightedParsed?.optionMarks?.[qKey];
      return {
        qNum,
        prompt: stem,
        options: opts.map((label) => ({ label, text: optTexts.get(label) || '' })),
        correctAnswers: weightedScoring
          ? weightedParsed?.answers?.[qKey] || []
          : stdKeyMap[qKey] || [],
        optionMarks: weightedScoring ? w : undefined,
      };
    });
  }, [
    optionsText,
    questionPromptsText,
    startQuestionNumber,
    answerKeyText,
    weightedScoring,
    weightedMarksText,
    structuredQuestions,
    questionCount,
  ]);

  const handleOpenVisualPreviewEditor = (customDraft?: ExamPreviewEditorDraft) => {
    if (customDraft) {
      setPreviewDraft(customDraft);
      return;
    }
    const parsedOpts = optionsText
      .split(/[,\s]+/)
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    const opts = parsedOpts.length >= 2 ? Array.from(new Set(parsedOpts)).slice(0, 12) : ['A', 'B', 'C', 'D'];
    setPreviewDraft({
      title,
      durationMinutes,
      startQuestionNumber,
      options: opts,
      multiSelect,
      weightedScoring,
      marksPerCorrect,
      negativeMarks,
      questions: buildQuestionsFromFormState(),
      sourceLabel: 'Interactive Exam Question Editor & Candidate Preview',
    });
  };

  const handleApplyPreviewEdits = (result: ExamPreviewEditorResult) => {
    setTitle(result.title);
    setDurationMinutes(result.durationMinutes);
    setQuestionCount(result.questionCount);
    setStartQuestionNumber(result.startQuestionNumber);
    setOptionsText(result.options.join(', '));
    setMultiSelect(result.multiSelect);
    setWeightedScoring(result.weightedScoring);
    setStructuredQuestions(result.questions);
    setQuestionPromptsText(result.questionPromptsText);
    if (result.questionPromptsText.trim().length > 0) setShowPromptsEditor(true);
    if (result.weightedScoring && result.optionMarks) {
      setWeightedMarksText(formatOptionMarksToText(result.optionMarks));
    }
    if (result.keyText) {
      setAnswerKeyText(result.keyText);
    }
    setPreviewDraft(null);
    setImportNotice(
      `Applied ${result.questionCount} reviewed question(s) (${
        result.weightedScoring ? 'Weighted Option Marks' : 'Standard +/- Scoring'
      }). Ready to publish your proctored exam.`,
    );
  };

  const handleApplyQuickScaleToAllFormQuestions = () => {
    const scale = parseOptionScaleString(quickScaleInput);
    const scaleKeys = Object.keys(scale);
    if (scaleKeys.length === 0) return;

    // Ensure optionsText includes all option labels from the quick scale (e.g. A, B, C, D, E)
    const existingOpts = optionsText
      .split(/[,\s]+/)
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    const mergedOpts = Array.from(new Set([...existingOpts, ...scaleKeys])).slice(0, 26);
    if (mergedOpts.length >= 2) {
      setOptionsText(mergedOpts.join(', '));
    }

    const lines: string[] = [];
    const pairsText = scaleKeys.map((k) => `${k}=${scale[k]}`).join(', ');
    for (let i = 0; i < questionCount; i++) {
      lines.push(`${startQuestionNumber + i}: ${pairsText}`);
    }
    setWeightedMarksText(lines.join('\n'));
    setWeightedScoring(true);
    if (structuredQuestions) {
      setStructuredQuestions((prev) =>
        prev
          ? prev.map((q) => ({
              ...q,
              optionMarks: { ...scale },
            }))
          : null,
      );
    }
  };

  const liveWeightedPreview = useMemo(() => {
    if (!weightedScoring) return null;
    const parsed = parseWeightedOptionMarksText(weightedMarksText, startQuestionNumber);
    let totalMax = 0;
    let count = 0;
    for (const weights of Object.values(parsed.optionMarks)) {
      const vals = Object.values(weights).filter((v) => Number.isFinite(v));
      if (vals.length === 0) continue;
      count++;
      totalMax += multiSelect
        ? vals.filter((v) => v > 0).reduce((a, b) => a + b, 0)
        : Math.max(0, ...vals);
    }
    return { count, totalMax: Number(totalMax.toFixed(2)) };
  }, [weightedScoring, weightedMarksText, startQuestionNumber, multiSelect]);

  // Sync whenever a new PDF / Word / Excel / Fillable PDF handoff arrives
  useEffect(() => {
    if (!prefill?.importNonce) return;
    const nextTitle = prefill.title || 'Proctored Online Examination';
    const nextDuration =
      prefill.durationMinutes && prefill.durationMinutes >= 1
        ? Math.min(600, Math.round(prefill.durationMinutes))
        : 30;
    const nextCount =
      prefill.questionCount && prefill.questionCount >= 1
        ? Math.min(200, Math.max(1, prefill.questionCount))
        : 20;
    const nextStart =
      prefill.startQuestionNumber && prefill.startQuestionNumber >= 1
        ? prefill.startQuestionNumber
        : 1;
    const nextOptions =
      prefill.options && prefill.options.length >= 2 ? prefill.options : ['A', 'B', 'C', 'D'];
    const nextMulti = Boolean(prefill.multiSelect);
    const nextWeighted = Boolean(
      prefill.weightedScoring ||
        (prefill.optionMarks && Object.keys(prefill.optionMarks).length > 0),
    );

    if (prefill.title) setTitle(prefill.title);
    if (prefill.setCode) setSetCode(prefill.setCode);
    if (prefill.durationMinutes && prefill.durationMinutes >= 1) {
      setDurationMinutes(nextDuration);
    }
    if (prefill.questionCount && prefill.questionCount >= 1) {
      setQuestionCount(nextCount);
    }
    if (prefill.startQuestionNumber && prefill.startQuestionNumber >= 1) {
      setStartQuestionNumber(nextStart);
    }
    if (prefill.options && prefill.options.length >= 2) {
      setOptionsText(nextOptions.join(', '));
    }
    if (typeof prefill.multiSelect === 'boolean') {
      setMultiSelect(nextMulti);
    }
    if (typeof prefill.marksPerCorrect === 'number') {
      setMarksPerCorrect(prefill.marksPerCorrect);
    }
    if (typeof prefill.negativeMarks === 'number') {
      setNegativeMarks(prefill.negativeMarks);
    }
    setWeightedScoring(nextWeighted);
    if (prefill.optionMarks && Object.keys(prefill.optionMarks).length > 0) {
      setWeightedMarksText(formatOptionMarksToText(prefill.optionMarks));
    }
    if (typeof prefill.keyText === 'string' && prefill.keyText.trim().length > 0) {
      setAnswerKeyText(prefill.keyText);
    }
    if (typeof prefill.questionPromptsText === 'string') {
      setQuestionPromptsText(prefill.questionPromptsText);
      if (prefill.questionPromptsText.trim().length > 0) {
        setShowPromptsEditor(true);
      }
    }
    if (prefill.importedQuestions && prefill.importedQuestions.length > 0) {
      setStructuredQuestions(prefill.importedQuestions);
    }
    if (prefill.sourceSummary) {
      setImportNotice(prefill.sourceSummary);
      setImportError(null);
    }
    setSubView('create');

    // Automatically open Preview & Edit Workbench for converted PDF / Word / Excel documents
    if (prefill.openPreviewOnImport) {
      const stdKey = prefill.keyText ? parseQuickAnswerKeyText(prefill.keyText, nextStart) : {};
      const draftQuestions: ImportedExamQuestion[] =
        prefill.importedQuestions && prefill.importedQuestions.length > 0
          ? prefill.importedQuestions
          : Array.from({ length: nextCount }, (_, idx) => {
              const qNum = nextStart + idx;
              const qKey = `Q${qNum}`;
              return {
                qNum,
                prompt: '',
                options: nextOptions.map((label) => ({ label, text: '' })),
                correctAnswers: stdKey[qKey] || [],
                optionMarks: prefill.optionMarks?.[qKey],
              };
            });
      setPreviewDraft({
        title: nextTitle,
        durationMinutes: nextDuration,
        startQuestionNumber: nextStart,
        options: nextOptions,
        multiSelect: nextMulti,
        weightedScoring: nextWeighted,
        marksPerCorrect: prefill.marksPerCorrect ?? 1,
        negativeMarks: prefill.negativeMarks ?? 0,
        questions: draftQuestions,
        sourceLabel: prefill.sourceLabel || 'Converted Document Preview & Edit Workbench',
      });
    }
  }, [prefill]);

  const handleImportDocumentFile = async (file: File) => {
    setImportingDoc(true);
    setImportError(null);
    setImportNotice(null);
    try {
      const bp = await importExamFromUploadedFile(file);
      setTitle(bp.title);
      if (bp.setCode) setSetCode(bp.setCode);
      if (bp.durationMinutes && bp.durationMinutes >= 1) setDurationMinutes(bp.durationMinutes);
      setQuestionCount(bp.questionCount);
      setStartQuestionNumber(bp.startQuestionNumber);
      setOptionsText(bp.options.join(', '));
      setMultiSelect(bp.multiSelect);
      if (typeof bp.marksPerCorrect === 'number') setMarksPerCorrect(bp.marksPerCorrect);
      if (typeof bp.negativeMarks === 'number') setNegativeMarks(bp.negativeMarks);
      if (bp.keyText) setAnswerKeyText(bp.keyText);
      if (bp.weightedScoring && bp.optionMarks) {
        setWeightedScoring(true);
        setWeightedMarksText(formatOptionMarksToText(bp.optionMarks));
      }
      setQuestionPromptsText(bp.questionPromptsText);
      setStructuredQuestions(bp.questions);
      if (bp.questionPromptsText.trim().length > 0) setShowPromptsEditor(true);
      setImportNotice(
        `${bp.sourceSummary}${
          bp.detectedAnswerCount > 0
            ? ` · Auto-loaded ${bp.detectedAnswerCount} answer key item(s).`
            : ' · Review or edit questions & marks in the Preview Workbench.'
        }`,
      );

      // Immediately launch Preview & Edit Workbench before converting into the live online exam
      setPreviewDraft({
        title: bp.title,
        durationMinutes: bp.durationMinutes || durationMinutes,
        startQuestionNumber: bp.startQuestionNumber,
        options: bp.options,
        multiSelect: bp.multiSelect,
        weightedScoring: Boolean(bp.weightedScoring),
        marksPerCorrect: bp.marksPerCorrect ?? marksPerCorrect,
        negativeMarks: bp.negativeMarks ?? negativeMarks,
        questions: bp.questions,
        sourceLabel: `Converted from ${bp.sourceType.toUpperCase()}: ${file.name}`,
      });
    } catch (err) {
      setImportError(
        err instanceof Error
          ? err.message
          : 'Could not extract exam questions from the uploaded file.',
      );
    } finally {
      setImportingDoc(false);
    }
  };

  // Manage Exams & Submissions State
  const [exams, setExams] = useState<ProctoredExam[]>([]);
  const [loadingExams, setLoadingExams] = useState(false);
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<ProctoredExamSubmission[]>([]);
  const [selectedExamKey, setSelectedExamKey] = useState<Record<string, string[]>>({});
  const [selectedExamOptionMarks, setSelectedExamOptionMarks] = useState<OptionMarksMap | undefined>(
    undefined,
  );
  const [loadingSubs, setLoadingSubs] = useState(false);
  const [manageError, setManageError] = useState<string | null>(null);
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const [bulkEvaluating, setBulkEvaluating] = useState(false);
  const [pdfBusyId, setPdfBusyId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setAuthUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadExams = useCallback(async () => {
    if (!auth.currentUser) return;
    setLoadingExams(true);
    setManageError(null);
    try {
      const list = await listMyProctoredExams();
      setExams(list);
      if (list.length > 0 && !selectedExamId) {
        setSelectedExamId(list[0].id);
      }
    } catch (err) {
      setManageError(err instanceof Error ? err.message : 'Unable to load proctored exams.');
    } finally {
      setLoadingExams(false);
    }
  }, [selectedExamId]);

  useEffect(() => {
    if (authReady && authUser && subView === 'manage') {
      void loadExams();
    }
  }, [authReady, authUser, subView, loadExams]);

  const selectedExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId) || null,
    [exams, selectedExamId],
  );

  const loadSubmissionsForExam = useCallback(async (examId: string) => {
    setLoadingSubs(true);
    setManageError(null);
    try {
      const [subs, keyBundle] = await Promise.all([
        listExamSubmissions(examId),
        getProctoredExamKeyBundle(examId).catch(() => null),
      ]);
      setSubmissions(subs);
      setSelectedExamKey(keyBundle?.answers || {});
      setSelectedExamOptionMarks(keyBundle?.optionMarks);
    } catch (err) {
      setManageError(err instanceof Error ? err.message : 'Unable to load candidate submissions.');
    } finally {
      setLoadingSubs(false);
    }
  }, []);

  useEffect(() => {
    if (authUser && subView === 'manage' && selectedExamId) {
      void loadSubmissionsForExam(selectedExamId);
    }
  }, [authUser, subView, selectedExamId, loadSubmissionsForExam]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const u = await signInWithGoogleAccount();
      setAuthUser(u);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed. Please try again.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleCopyLink = async (examId: string) => {
    const url = buildSharedProctoredExamUrl(examId);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(examId);
      window.setTimeout(() => setCopiedId((prev) => (prev === examId ? null : prev)), 2200);
    } catch {
      setManageError(`Copy failed. Share this link manually: ${url}`);
    }
  };

  const handleOpenExamLink = (examId: string) => {
    if (onOpenExamRoute) {
      onOpenExamRoute(examId);
      return;
    }
    window.location.assign(buildSharedProctoredExamUrl(examId));
  };

  const handlePublishExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishing(true);
    setPublishError(null);
    try {
      const parsedOptions = optionsText
        .split(/[,\s]+/)
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);

      let parsedKey: Record<string, string[]> = {};
      let parsedOptionMarks: OptionMarksMap | undefined = undefined;

      if (weightedScoring) {
        const parsedWeighted = parseWeightedOptionMarksText(weightedMarksText, startQuestionNumber);
        parsedKey = parsedWeighted.answers;
        parsedOptionMarks =
          Object.keys(parsedWeighted.optionMarks).length > 0
            ? parsedWeighted.optionMarks
            : undefined;
        if (!parsedOptionMarks || Object.keys(parsedOptionMarks).length === 0) {
          throw new Error(
            'Enter per-option weighted marks (e.g. "1: A=5, B=4, C=3, D=2, E=1") or click "Apply Scale to All Questions".',
          );
        }
      } else {
        parsedKey = parseQuickAnswerKeyText(answerKeyText, startQuestionNumber);
        if (Object.keys(parsedKey).length === 0) {
          throw new Error(
            'Enter at least one answer in the Answer Key (e.g. "1:A, 2:B, 3:C" or "ABCD...").',
          );
        }
      }

      const parsedPrompts = parseQuestionPromptsText(questionPromptsText, startQuestionNumber);
      const res = await createProctoredExam({
        title,
        setCode,
        instructions,
        durationMinutes,
        questionCount,
        startQuestionNumber,
        options: parsedOptions.length >= 2 ? parsedOptions : ['A', 'B', 'C', 'D'],
        multiSelect,
        resultMode,
        marksPerCorrect,
        negativeMarks,
        weightedScoring,
        requireCamera,
        lockScreenSwitch,
        maxViolations,
        answerKey: parsedKey,
        optionMarks: parsedOptionMarks,
        questionPrompts: parsedPrompts,
      });
      setLastPublished(res);
      setExams((prev) => [res.exam, ...prev]);
      setSelectedExamId(res.exam.id);
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : 'Unable to publish proctored exam.');
    } finally {
      setPublishing(false);
    }
  };

  const handleEvaluateOne = async (sub: ProctoredExamSubmission) => {
    if (!selectedExam) return;
    setEvaluatingId(sub.id);
    setManageError(null);
    try {
      let keyMap = selectedExamKey;
      let optMarks = selectedExamOptionMarks;
      if (Object.keys(keyMap).length === 0 && !optMarks) {
        const fetched = await getProctoredExamKeyBundle(selectedExam.id);
        keyMap = fetched?.answers || {};
        optMarks = fetched?.optionMarks;
        setSelectedExamKey(keyMap);
        setSelectedExamOptionMarks(optMarks);
      }
      const updated = await evaluateSingleSubmission(selectedExam, sub, keyMap, optMarks);
      setSubmissions((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    } catch (err) {
      setManageError(err instanceof Error ? err.message : 'Failed to evaluate submission.');
    } finally {
      setEvaluatingId(null);
    }
  };

  const handleEvaluateBulk = async () => {
    if (!selectedExam) return;
    const pending = submissions.filter((s) => s.status !== 'evaluated');
    if (pending.length === 0) return;
    setBulkEvaluating(true);
    setManageError(null);
    try {
      let keyMap = selectedExamKey;
      let optMarks = selectedExamOptionMarks;
      if (Object.keys(keyMap).length === 0 && !optMarks) {
        const fetched = await getProctoredExamKeyBundle(selectedExam.id);
        keyMap = fetched?.answers || {};
        optMarks = fetched?.optionMarks;
        setSelectedExamKey(keyMap);
        setSelectedExamOptionMarks(optMarks);
      }
      const evaluated = await evaluateBulkSubmissions(selectedExam, pending, keyMap, optMarks);
      const mapById = new Map(evaluated.map((s) => [s.id, s]));
      setSubmissions((prev) => prev.map((item) => mapById.get(item.id) || item));
    } catch (err) {
      setManageError(err instanceof Error ? err.message : 'Bulk evaluation failed.');
    } finally {
      setBulkEvaluating(false);
    }
  };

  const handleDownloadSinglePdf = async (sub: ProctoredExamSubmission) => {
    if (!selectedExam) return;
    setPdfBusyId(sub.id);
    try {
      const bytes = await generateProctoredSubmissionPdf(
        selectedExam,
        sub,
        sub.status === 'evaluated' ? selectedExamKey : undefined,
        sub.status === 'evaluated' ? selectedExamOptionMarks : undefined,
      );
      const safeCandidate = (sub.rollNumber || sub.candidateName || 'Candidate')
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .slice(0, 36);
      triggerPdfBytesDownload(bytes, `${selectedExam.id}_${safeCandidate}_AnswerSheet.pdf`);
    } catch (err) {
      setManageError(err instanceof Error ? err.message : 'Failed to generate PDF.');
    } finally {
      setPdfBusyId(null);
    }
  };

  const handleDownloadBulkPdf = async () => {
    if (!selectedExam || submissions.length === 0) return;
    setPdfBusyId('BULK');
    try {
      const bytes = await generateBulkProctoredSubmissionsPdf(
        selectedExam,
        submissions,
        selectedExamKey,
        selectedExamOptionMarks,
      );
      triggerPdfBytesDownload(bytes, `${selectedExam.id}_All_${submissions.length}_AnswerSheets.pdf`);
    } catch (err) {
      setManageError(err instanceof Error ? err.message : 'Failed to generate bulk PDF.');
    } finally {
      setPdfBusyId(null);
    }
  };

  const handleToggleActive = async (exam: ProctoredExam) => {
    try {
      const next = !exam.isActive;
      await toggleProctoredExamActive(exam.id, next);
      setExams((prev) => prev.map((e) => (e.id === exam.id ? { ...e, isActive: next } : e)));
    } catch (err) {
      setManageError(err instanceof Error ? err.message : 'Could not update exam status.');
    }
  };

  const handleDeleteExam = async (exam: ProctoredExam) => {
    try {
      await deleteProctoredExam(exam.id);
      setExams((prev) => {
        const remaining = prev.filter((e) => e.id !== exam.id);
        if (selectedExamId === exam.id) {
          setSelectedExamId(remaining[0]?.id || null);
          setSubmissions([]);
        }
        return remaining;
      });
    } catch (err) {
      setManageError(err instanceof Error ? err.message : 'Could not delete exam.');
    }
  };

  // =========================================================================
  // LOGIN GATE (Mandatory Authentication — Subscriber Benefit Ready)
  // =========================================================================
  if (!authReady) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 flex items-center justify-center gap-2 text-xs text-slate-600 dark:text-slate-300">
        <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
        Checking account session...
      </div>
    );
  }

  if (!authUser) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 max-w-2xl mx-auto text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 flex items-center justify-center mx-auto text-blue-700 dark:text-blue-400">
          <Lock className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-blue-700 dark:text-blue-400">
            Account Login Required &middot; Proctored Examination Suite
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Sign in to Create &amp; Manage Proctored Exams
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 max-w-lg mx-auto leading-relaxed">
            The Online Proctored Examination platform is available exclusively to signed-in accounts.
            Publish shared exam links with mandatory camera monitoring, screen-switch lockdown, direct or
            individual/bulk examiner evaluation, and print-ready highlighted answer PDFs.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-left pt-1">
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
            <Camera className="w-4 h-4 text-blue-600 dark:text-blue-400 mb-1" />
            <div className="text-xs font-semibold text-slate-900 dark:text-white">Live Camera Proctoring</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Requires examinee camera feed active throughout the shared-link exam.
            </div>
          </div>
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
            <MonitorOff className="w-4 h-4 text-rose-600 dark:text-rose-400 mb-1" />
            <div className="text-xs font-semibold text-slate-900 dark:text-white">No Screen Switching</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Enforces Fullscreen lock, logs tab/window switches, and auto-submits on limit.
            </div>
          </div>
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
            <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mb-1" />
            <div className="text-xs font-semibold text-slate-900 dark:text-white">Print-Ready Score PDFs</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Export print-ready PDFs with selected answers highlighted and score visible.
            </div>
          </div>
        </div>

        {authError && (
          <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {authError}
          </div>
        )}

        <div className="pt-1">
          <button
            type="button"
            onClick={() => void handleSignIn()}
            disabled={signingIn}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold shadow-xs"
          >
            {signingIn ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
            {signingIn ? 'Signing in...' : 'Sign in with Google to Access Examinations'}
          </button>
        </div>
      </div>
    );
  }

  const pendingCount = submissions.filter((s) => s.status !== 'evaluated').length;
  const evaluatedCount = submissions.filter((s) => s.status === 'evaluated').length;
  const avgPct =
    evaluatedCount > 0
      ? (
          submissions
            .filter((s) => s.status === 'evaluated')
            .reduce((acc, s) => acc + s.percentage, 0) / evaluatedCount
        ).toFixed(1)
      : '—';

  return (
    <div className="space-y-4">
      {/* Examiner Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            Proctored Online Examination Studio
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Signed in as <span className="font-semibold text-slate-700 dark:text-slate-200">{authUser.displayName || authUser.email}</span> · Publish shared proctored exam links &amp; evaluate submissions.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setSubView('create')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              subView === 'create'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            1. Create &amp; Share Exam
          </button>
          <button
            type="button"
            onClick={() => setSubView('manage')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
              subView === 'manage'
                ? 'bg-blue-700 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            2. Submissions &amp; Evaluate ({exams.length})
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SUB-VIEW 1: CREATE & PUBLISH PROCTORED EXAM                       */}
      {/* ================================================================= */}
      {subView === 'create' && (
        <form onSubmit={(e) => void handlePublishExam(e)} className="space-y-4">
          {/* Direct Import: Fillable PDF / Word (.docx) / Excel (.xlsx, .csv) -> Preview & Edit -> Proctored Exam */}
          <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/55 dark:bg-blue-950/20 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
                Auto-Convert Fillable PDF, Word (.docx), or Excel (.xlsx / .csv) with Preview &amp; Edit
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                Upload any Fillable PDF, Word question paper, or Excel quiz bank. You can preview, edit questions/options, and set differentiated marks before creating the live online exam.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleOpenVisualPreviewEditor()}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 hover:bg-blue-50 text-blue-800 dark:text-blue-200 text-xs font-semibold whitespace-nowrap transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                Preview &amp; Edit Questions
              </button>
              <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors">
                {importingDoc ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileText className="w-3.5 h-3.5" />
                )}
                {importingDoc ? 'Reading Document...' : 'Import PDF / Word / Excel'}
                <input
                  type="file"
                  accept=".pdf,.docx,.xlsx,.xls,.csv,application/pdf"
                  disabled={importingDoc}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      void handleImportDocumentFile(file);
                      e.target.value = '';
                    }
                  }}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {importNotice && (
            <div className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/30 px-3.5 py-2.5 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                {importNotice}
              </span>
              <button
                type="button"
                onClick={() => setImportNotice(null)}
                className="text-[11px] font-semibold underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {importError && (
            <div className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                {importError}
              </span>
              <button
                type="button"
                onClick={() => setImportError(null)}
                className="text-[11px] font-semibold underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {lastPublished && (
            <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Proctored Exam Published! Share this link with examinees:
                </div>
                <span className="font-mono text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                  ID: {lastPublished.exam.id}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={lastPublished.shareUrl}
                  className="flex-1 px-3 py-2 text-xs font-mono rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => void handleCopyLink(lastPublished.exam.id)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold whitespace-nowrap"
                >
                  {copiedId === lastPublished.exam.id ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedId === lastPublished.exam.id ? 'Link Copied' : 'Copy Exam Link'}
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenExamLink(lastPublished.exam.id)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-400 dark:border-emerald-700 bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-200 text-xs font-semibold hover:bg-emerald-50 whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open Exam Room
                </button>
              </div>
              <p className="text-[11px] text-emerald-900/80 dark:text-emerald-300/80">
                Examinees must sign in with Google, enable their camera (if required), and stay in fullscreen until submission. Go to <strong>Submissions &amp; Evaluate</strong> to grade candidates individually or in bulk.
              </p>
            </div>
          )}

          {/* Exam Title, Set Code, Duration */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Examination Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Semester Mid-Term Objective Examination"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Set Code
              </label>
              <input
                type="text"
                value={setCode}
                onChange={(e) => setSetCode(e.target.value.toUpperCase().slice(0, 8))}
                placeholder="A"
                className="w-full px-3 py-2 text-xs font-bold uppercase rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Duration (Min)
              </label>
              <input
                type="number"
                min={1}
                max={600}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Math.max(1, Math.min(600, Number(e.target.value) || 30)))}
                className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 tabular-nums"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Questions (1–200)
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={questionCount}
                onChange={(e) => setQuestionCount(Math.max(1, Math.min(200, Number(e.target.value) || 20)))}
                className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 tabular-nums"
              />
            </div>
          </div>

          {/* Options, Start Q, Marks & Negative Marks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Bubble Options (comma-separated)
              </label>
              <input
                type="text"
                value={optionsText}
                onChange={(e) => setOptionsText(e.target.value)}
                placeholder="A, B, C, D"
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Start Q#
              </label>
              <input
                type="number"
                min={1}
                max={1000}
                value={startQuestionNumber}
                onChange={(e) => setStartQuestionNumber(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                + Marks / Correct
              </label>
              <input
                type="number"
                step="0.25"
                min={0}
                max={100}
                value={marksPerCorrect}
                onChange={(e) => setMarksPerCorrect(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                - Negative Marks
              </label>
              <input
                type="number"
                step="0.25"
                min={0}
                max={100}
                value={negativeMarks}
                onChange={(e) => setNegativeMarks(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 tabular-nums"
              />
            </div>
          </div>

          {/* Result Release Mode (Direct Score vs Examiner Evaluation) */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Result &amp; Evaluation Mode
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setResultMode('examiner')}
                className={`p-3.5 rounded-xl border text-left transition-colors ${
                  resultMode === 'examiner'
                    ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/35 ring-1 ring-blue-600'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    Evaluate by Examiner (Individual or Bulk)
                  </span>
                  <span className="font-mono text-[10px] uppercase text-blue-700 dark:text-blue-300 font-semibold">
                    Recommended
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  Answer key stays strictly locked on the server. Examinees see submission confirmation only; examiner clicks <strong>Evaluate</strong> (per candidate or Bulk) to publish scores &amp; print-ready evaluated PDFs.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setResultMode('direct')}
                className={`p-3.5 rounded-xl border text-left transition-colors ${
                  resultMode === 'direct'
                    ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/35 ring-1 ring-emerald-600'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Show Direct Score to Examinee on Submit
                  </span>
                  <span className="font-mono text-[10px] uppercase text-emerald-700 dark:text-emerald-300 font-semibold">
                    Instant Result
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  Immediately after submitting, the examinee sees their score, accuracy breakdown, and can download their print-ready PDF with highlighted answers and score visible.
                </p>
              </button>
            </div>
          </div>

          {/* Proctoring Controls (Camera + Screen-Switch Lockdown) */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 p-4 space-y-3">
            <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Proctoring &amp; Anti-Cheating Controls
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireCamera}
                  onChange={(e) => setRequireCamera(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-blue-600"
                />
                <span className="text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white block">
                    Enable Live Camera Monitoring
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Examinee must allow webcam/front camera before starting.
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={lockScreenSwitch}
                  onChange={(e) => setLockScreenSwitch(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-blue-600"
                />
                <span className="text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white block">
                    Disable Screen / Tab Switching
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Enforces Fullscreen lock &amp; blocks tab switches until exam finishes.
                  </span>
                </span>
              </label>

              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                <label className="block text-xs font-semibold text-slate-900 dark:text-white mb-1">
                  Auto-Submit After Violations (0 = Warn Only)
                </label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  disabled={!lockScreenSwitch}
                  value={maxViolations}
                  onChange={(e) => setMaxViolations(Math.max(0, Math.min(20, Number(e.target.value) || 0)))}
                  className="w-24 px-2.5 py-1 text-xs font-semibold rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums disabled:opacity-50"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={multiSelect}
                onChange={(e) => setMultiSelect(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              Allow multiple options selected per question (Multi-Correct MCQ)
            </label>
          </div>

          {/* Scoring Mode & Secret Answer Key / Weighted Differentiated Marks */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Answer Key &amp; Marking Scheme (Protected in Firestore)
              </div>
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-950">
                <button
                  type="button"
                  onClick={() => setWeightedScoring(false)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                    !weightedScoring
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Standard (+{marksPerCorrect} / -{negativeMarks})
                </button>
                <button
                  type="button"
                  onClick={() => setWeightedScoring(true)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                    weightedScoring
                      ? 'bg-indigo-700 text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Differentiated Option Marks (e.g. A=5, B=4, C=3, D=2, E=1)
                </button>
              </div>
            </div>

            {!weightedScoring ? (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Answer Key (e.g. <span className="font-mono">1:A, 2:B, 3:C</span> or <span className="font-mono">ABCD...</span>)
                </label>
                <textarea
                  rows={2}
                  required
                  value={answerKeyText}
                  onChange={(e) => setAnswerKeyText(e.target.value)}
                  placeholder="1:A, 2:B, 3:C, 4:D, 5:A  (or paste a continuous sequence like ABCDABCD...)"
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  Assign individual marks to multiple single-correct options per question (for example, <strong>Option A = 5, B = 4, C = 3, D = 2, E = 1</strong>). Negative or zero marks are also supported.
                </p>

                {/* Quick Scale Helper Bar */}
                <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-lg border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/25">
                  <span className="text-[11px] font-semibold text-indigo-900 dark:text-indigo-200">
                    Option Scale:
                  </span>
                  <input
                    type="text"
                    value={quickScaleInput}
                    onChange={(e) => setQuickScaleInput(e.target.value)}
                    placeholder="A=5, B=4, C=3, D=2, E=1"
                    className="flex-1 min-w-[180px] max-w-xs px-2.5 py-1 text-xs font-mono rounded-md border border-indigo-300 dark:border-indigo-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={handleApplyQuickScaleToAllFormQuestions}
                    className="px-3 py-1 rounded-md bg-indigo-700 hover:bg-indigo-800 text-white text-[11px] font-semibold"
                  >
                    Apply to All {questionCount} Questions
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenVisualPreviewEditor()}
                    className="px-3 py-1 rounded-md border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 hover:bg-indigo-50 text-indigo-800 dark:text-indigo-200 text-[11px] font-semibold"
                  >
                    Open Visual Matrix Editor
                  </button>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Per-Question Weighted Marks (1 line per question)
                    </label>
                    {liveWeightedPreview && (
                      <span className="font-mono text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 tabular-nums">
                        {liveWeightedPreview.count} Qs weighted · Max Score: {liveWeightedPreview.totalMax}
                      </span>
                    )}
                  </div>
                  <textarea
                    rows={4}
                    required
                    value={weightedMarksText}
                    onChange={(e) => setWeightedMarksText(e.target.value)}
                    placeholder={'1: A=5, B=4, C=3, D=2, E=1\n2: A=1, B=5, C=4, D=2, E=0\n3: A=5, B=4, C=3, D=2, E=1'}
                    className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-indigo-200 dark:border-indigo-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Instructions & Optional Question Prompts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Examinee Instructions
              </label>
              <textarea
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Optional Question Text (1 line per question)
                </label>
                <button
                  type="button"
                  onClick={() => setShowPromptsEditor((v) => !v)}
                  className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  {showPromptsEditor ? 'Hide' : 'Add Question Text'}
                </button>
              </div>
              {showPromptsEditor ? (
                <textarea
                  rows={3}
                  value={questionPromptsText}
                  onChange={(e) => setQuestionPromptsText(e.target.value)}
                  placeholder={'1. Capital of India? (A) Mumbai (B) New Delhi (C) Chennai (D) Kolkata\n2. 12 × 12 = ? (A) 124 (B) 144 (C) 132 (D) 148'}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              ) : (
                <div className="p-2.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-[11px] text-slate-500 dark:text-slate-400">
                  Leave empty for fast OMR Bubble Answer Sheet mode (e.g. alongside a separate question paper), or click &ldquo;Add Question Text&rdquo; to display prompts directly on screen.
                </div>
              )}
            </div>
          </div>

          {publishError && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {publishError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={publishing}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold shadow-xs"
            >
              {publishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
              {publishing ? 'Publishing Proctored Exam...' : 'Publish Proctored Exam & Generate Shared Link'}
            </button>
            <button
              type="button"
              onClick={() => setSubView('manage')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              View Existing Exams &amp; Submissions
            </button>
          </div>
        </form>
      )}

      {/* ================================================================= */}
      {/* SUB-VIEW 2: MANAGE EXAMS, INDIVIDUAL / BULK EVALUATE & PRINT PDFS */}
      {/* ================================================================= */}
      {subView === 'manage' && (
        <div className="space-y-4">
          {manageError && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {manageError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Your Published Proctored Exams ({exams.length})
            </div>
            <button
              type="button"
              onClick={() => void loadExams()}
              disabled={loadingExams}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingExams ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {loadingExams && exams.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              Loading your proctored exams...
            </div>
          ) : exams.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                No proctored exams published yet
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Create your first proctored exam to generate a shared link with live camera monitoring and screen-switch lockdown.
              </p>
              <button
                type="button"
                onClick={() => setSubView('create')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
              >
                Create Proctored Exam
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Exam List Column */}
              <div className="lg:col-span-4 space-y-2">
                {exams.map((ex) => {
                  const isSelected = ex.id === selectedExamId;
                  return (
                    <div
                      key={ex.id}
                      onClick={() => setSelectedExamId(ex.id)}
                      className={`p-3 rounded-xl border cursor-pointer transition-colors space-y-2 ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/30'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {ex.title}
                          </div>
                          <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {ex.id} · Set {ex.setCode} · {ex.questionCount}Q · {ex.durationMinutes}m
                          </div>
                        </div>
                        <span
                          className={`font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded border shrink-0 ${
                            ex.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                              : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                          }`}
                        >
                          {ex.isActive ? 'OPEN' : 'CLOSED'}
                        </span>
                      </div>

                      <div className="text-[10.5px] text-slate-600 dark:text-slate-400 flex flex-wrap gap-x-2.5 gap-y-0.5">
                        <span>{ex.resultMode === 'direct' ? 'Direct Score' : 'Examiner Eval'}</span>
                        {ex.weightedScoring && (
                          <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                            · Weighted Marks
                          </span>
                        )}
                        <span>· {ex.requireCamera ? 'Cam ON' : 'Cam Off'}</span>
                        <span>· {ex.lockScreenSwitch ? 'Screen Lock' : 'Unlocked'}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => void handleCopyLink(ex.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900 dark:bg-slate-700 hover:bg-blue-700 text-white text-[10.5px] font-semibold"
                        >
                          {copiedId === ex.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          {copiedId === ex.id ? 'Copied' : 'Copy Link'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenExamLink(ex.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[10.5px] font-semibold hover:bg-slate-50"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Open
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleActive(ex)}
                          title={ex.isActive ? 'Close exam to new submissions' : 'Reopen exam'}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[10.5px] font-semibold hover:bg-slate-50"
                        >
                          {ex.isActive ? <PauseCircle className="w-3 h-3" /> : <PlayCircle className="w-3 h-3" />}
                          {ex.isActive ? 'Close' : 'Reopen'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteExam(ex)}
                          title="Delete exam"
                          className="p-1 rounded-md text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 ml-auto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Submissions & Evaluation Column */}
              <div className="lg:col-span-8 space-y-3">
                {selectedExam ? (
                  <>
                    {/* KPI Summary Strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                        <div className="text-[10px] font-mono uppercase text-slate-500">Submissions</div>
                        <div className="text-lg font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                          {submissions.length}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                        <div className="text-[10px] font-mono uppercase text-slate-500">Pending Eval</div>
                        <div className="text-lg font-bold text-amber-600 dark:text-amber-400 tabular-nums mt-0.5">
                          {pendingCount}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                        <div className="text-[10px] font-mono uppercase text-slate-500">Evaluated</div>
                        <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
                          {evaluatedCount}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                        <div className="text-[10px] font-mono uppercase text-slate-500">Avg Score</div>
                        <div className="text-lg font-bold text-blue-700 dark:text-blue-400 tabular-nums mt-0.5">
                          {avgPct === '—' ? '—' : `${avgPct}%`}
                        </div>
                      </div>
                    </div>

                    {/* Bulk Action Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {selectedExam.title} — Candidate Submissions
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {pendingCount > 0 && (
                          <button
                            type="button"
                            disabled={bulkEvaluating}
                            onClick={() => void handleEvaluateBulk()}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold shadow-xs"
                          >
                            {bulkEvaluating ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Award className="w-3.5 h-3.5" />
                            )}
                            Evaluate All Pending ({pendingCount})
                          </button>
                        )}
                        {submissions.length > 0 && (
                          <button
                            type="button"
                            disabled={pdfBusyId === 'BULK'}
                            onClick={() => void handleDownloadBulkPdf()}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold"
                          >
                            {pdfBusyId === 'BULK' ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Download className="w-3.5 h-3.5" />
                            )}
                            Print-Ready All PDFs ({submissions.length})
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void loadSubmissionsForExam(selectedExam.id)}
                          disabled={loadingSubs}
                          className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100"
                          title="Reload submissions"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${loadingSubs ? 'animate-spin' : ''}`} />
                        </button>
                      </div>
                    </div>

                    {/* Submissions Table */}
                    {loadingSubs ? (
                      <div className="p-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                        Loading submissions...
                      </div>
                    ) : submissions.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-2">
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                          No candidate submissions yet
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Copy the shared exam link and send it to examinees. Submitted answer sheets appear here automatically.
                        </p>
                        <button
                          type="button"
                          onClick={() => void handleCopyLink(selectedExam.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          Copy Shared Exam Link
                        </button>
                      </div>
                    ) : (
                      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300">
                            <tr>
                              <th className="px-3 py-2 font-semibold">Candidate</th>
                              <th className="px-3 py-2 font-semibold">Proctoring</th>
                              <th className="px-3 py-2 font-semibold">Status &amp; Score</th>
                              <th className="px-3 py-2 font-semibold text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-[#111827]">
                            {submissions.map((sub) => {
                              const totalViolations = sub.tabSwitchCount + sub.fullscreenExitCount;
                              return (
                                <tr key={sub.id}>
                                  <td className="px-3 py-2.5">
                                    <div className="font-semibold text-slate-900 dark:text-white">
                                      {sub.candidateName}
                                    </div>
                                    <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                                      {sub.rollNumber ? `Roll: ${sub.rollNumber} · ` : ''}
                                      {sub.candidateEmail}
                                    </div>
                                  </td>
                                  <td className="px-3 py-2.5">
                                    <div className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                                      Cam: {sub.cameraEnabled ? 'ON' : 'OFF'}
                                    </div>
                                    <div
                                      className={`text-[10.5px] font-semibold ${
                                        totalViolations > 0
                                          ? 'text-rose-600 dark:text-rose-400'
                                          : 'text-emerald-700 dark:text-emerald-400'
                                      }`}
                                    >
                                      {totalViolations > 0
                                        ? `${totalViolations} screen-switch flag${totalViolations === 1 ? '' : 's'}`
                                        : 'Clean session'}
                                    </div>
                                  </td>
                                  <td className="px-3 py-2.5 tabular-nums">
                                    {sub.status === 'evaluated' ? (
                                      <div>
                                        <div className="font-bold text-emerald-700 dark:text-emerald-400">
                                          {sub.finalScore} / {sub.maxScore} ({sub.percentage.toFixed(1)}%)
                                        </div>
                                        <div className="text-[10.5px] text-slate-500">
                                          C:{sub.correctCount} · W:{sub.wrongCount} · U:{sub.unattemptedCount}
                                        </div>
                                      </div>
                                    ) : (
                                      <span className="font-semibold text-amber-700 dark:text-amber-400">
                                        Pending Evaluation
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-3 py-2.5 text-right">
                                    <div className="inline-flex items-center gap-1.5 justify-end">
                                      {sub.status !== 'evaluated' && (
                                        <button
                                          type="button"
                                          disabled={evaluatingId === sub.id}
                                          onClick={() => void handleEvaluateOne(sub)}
                                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-[11px] font-semibold"
                                        >
                                          {evaluatingId === sub.id ? (
                                            <Loader2 className="w-3 h-3 animate-spin" />
                                          ) : (
                                            <Award className="w-3 h-3" />
                                          )}
                                          Evaluate
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        disabled={pdfBusyId === sub.id}
                                        onClick={() => void handleDownloadSinglePdf(sub)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 text-blue-800 dark:text-blue-200 text-[11px] font-semibold"
                                      >
                                        {pdfBusyId === sub.id ? (
                                          <Loader2 className="w-3 h-3 animate-spin" />
                                        ) : (
                                          <Download className="w-3 h-3" />
                                        )}
                                        Print PDF
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                ) : null}
              </div>
            </div>
          )}
        </div>
      )}
      {/* Interactive Preview & Edit Workbench for Converted PDF/Word/Excel & Weighted Marks */}
      {previewDraft && (
        <ExamImportPreviewEditor
          initialDraft={previewDraft}
          onApply={handleApplyPreviewEdits}
          onCancel={() => setPreviewDraft(null)}
        />
      )}
    </div>
  );
};

export default ProctoredExamStudio;
