import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Camera,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  KeyRound,
  Loader2,
  MonitorPlay,
  Plus,
  ScanLine,
  ShieldCheck,
  Trash2,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import {
  applyHumanReviewOverride,
  computeExamAnalytics,
  computeStandaloneOmrLayout,
  deleteOmrAnswerKey,
  downloadUniversalAnalyticsExcel,
  evaluateUniversalFile,
  exportUniversalRankListToCsv,
  formatAnswerMapToQuickText,
  loadSavedOmrKeys,
  parseQuickAnswerKeyText,
  saveOmrAnswerKey,
  type MultipleMarkPolicy,
  type SavedOmrAnswerKey,
  type UniversalOmrSubmission,
} from '../lib/omrUniversalEngine';
import { buildOmrOptionLabels, type OmrOptionMode } from '../lib/pdfFormsAndCompare';
import { ProctoredExamStudio, type ProctoredExamStudioPrefill } from './ProctoredExamStudio';

export type UniversalOmrTab = 'create' | 'evaluate' | 'keys' | 'online-exam';

export interface CurrentOmrSheetSnapshot {
  title: string;
  setCode: string;
  questionCount: number;
  startQuestionNumber: number;
  optionMode: OmrOptionMode;
  optionCount: number;
  customOptions: string;
  columns: number;
  bubbleSize: number;
  pageSize: 'A4' | 'Letter';
  includeStudentHeader: boolean;
  multiSelect: boolean;
  keyText: string;
  marksPerCorrect: number;
  negativeMarks: number;
}

interface UniversalOmrStudioProps {
  activeTab: UniversalOmrTab;
  onChangeTab: (tab: UniversalOmrTab) => void;
  currentSheet: CurrentOmrSheetSnapshot;
  onApplySavedKeyToCreator?: (key: SavedOmrAnswerKey) => void;
  /** Render slot for the Create OMR Sheet tab so existing PdfToolsSuite creator stays seamless */
  createSlot: React.ReactNode;
}

interface QueuedEvalFile {
  id: string;
  name: string;
  mimeType: string;
  bytes: Uint8Array;
}



export const UniversalOmrStudio: React.FC<UniversalOmrStudioProps> = ({
  activeTab,
  onChangeTab,
  currentSheet,
  onApplySavedKeyToCreator,
  createSlot,
}) => {
  // Saved Multi-Set Answer Keys (localStorage)
  const [savedKeys, setSavedKeys] = useState<SavedOmrAnswerKey[]>(() => loadSavedOmrKeys());

  // Unified Submissions Pool (collects Mode 1 Digital PDFs + Mode 2 Paper Scans + Mode 3 Online Exams)
  const [submissions, setSubmissions] = useState<UniversalOmrSubmission[]>([]);
  const [evalErrors, setEvalErrors] = useState<Array<{ fileName: string; message: string }>>([]);

  // Bulk Evaluator controls
  const [queuedFiles, setQueuedFiles] = useState<QueuedEvalFile[]>([]);
  const [keySourceMode, setKeySourceMode] = useState<'embedded' | 'saved' | 'custom'>('embedded');
  const [selectedKeyId, setSelectedKeyId] = useState<string>('');
  const [evalPassword, setEvalPassword] = useState('');
  const [customKeyText, setCustomKeyText] = useState(currentSheet.keyText || '');
  const [customMarksCorrect, setCustomMarksCorrect] = useState(currentSheet.marksPerCorrect || 1);
  const [customNegativeMarks, setCustomNegativeMarks] = useState(currentSheet.negativeMarks || 0);
  const [customPartialMarking, setCustomPartialMarking] = useState(false);
  const [multipleMarkPolicy, setMultipleMarkPolicy] = useState<MultipleMarkPolicy>('review');
  const [opticalSensitivity, setOpticalSensitivity] = useState<number>(0.36);
  const [forcePaperScan, setForcePaperScan] = useState(false);
  const [evalBusy, setEvalBusy] = useState(false);
  const [evalProgressText, setEvalProgressText] = useState('');
  const [resultsView, setResultsView] = useState<'ranks' | 'analytics'>('ranks');

  // Candidate Inspection & Human Review Modal
  const [inspectSubId, setInspectSubId] = useState<string | null>(null);
  const [showOnlyFlagged, setShowOnlyFlagged] = useState(false);
  const [editingQuestionKey, setEditingQuestionKey] = useState<string | null>(null);
  const [overrideInput, setOverrideInput] = useState('');

  // Answer Keys Manager Form
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeySet, setNewKeySet] = useState('A');
  const [newKeyText, setNewKeyText] = useState('');
  const [newKeyMarks, setNewKeyMarks] = useState(4);
  const [newKeyNeg, setNewKeyNeg] = useState(1);
  const [newKeyPartial, setNewKeyPartial] = useState(false);
  const [newKeyMultiPolicy, setNewKeyMultiPolicy] = useState<MultipleMarkPolicy>('invalid');
  const [keyManagerNotice, setKeyManagerNotice] = useState<string | null>(null);

  // Optional saved key prefill for Proctored Exam Studio
  const [proctoredKeyPrefill, setProctoredKeyPrefill] = useState<SavedOmrAnswerKey | null>(null);

  // Sync custom key text when creator key changes and customKeyText is still empty
  useEffect(() => {
    if (!customKeyText && currentSheet.keyText) {
      setCustomKeyText(currentSheet.keyText);
    }
  }, [currentSheet.keyText, customKeyText]);

  // Unified Exam Analytics across all evaluated modes
  const analytics = useMemo(() => computeExamAnalytics(submissions, 40), [submissions]);

  const inspectedSubmission = useMemo(
    () =>
      inspectSubId
        ? analytics.rankedSubmissions.find((s) => s.id === inspectSubId) || null
        : null,
    [analytics.rankedSubmissions, inspectSubId],
  );

  // Prefill payload passed into the login-gated Proctored Exam Studio
  const proctoredPrefill = useMemo<ProctoredExamStudioPrefill>(() => {
    if (proctoredKeyPrefill) {
      const options = buildOmrOptionLabels(
        proctoredKeyPrefill.sheetConfig.optionMode,
        proctoredKeyPrefill.sheetConfig.optionCount,
        proctoredKeyPrefill.sheetConfig.customOptions,
      );
      return {
        title: proctoredKeyPrefill.name,
        setCode: proctoredKeyPrefill.setCode,
        questionCount: Math.min(200, proctoredKeyPrefill.sheetConfig.questionCount),
        startQuestionNumber: proctoredKeyPrefill.sheetConfig.startQuestionNumber,
        options,
        multiSelect: proctoredKeyPrefill.sheetConfig.multiSelect,
        keyText: formatAnswerMapToQuickText(proctoredKeyPrefill.answers),
        marksPerCorrect: proctoredKeyPrefill.marksPerCorrect,
        negativeMarks: proctoredKeyPrefill.negativeMarks,
      };
    }
    const options = buildOmrOptionLabels(
      currentSheet.optionMode,
      currentSheet.optionCount,
      currentSheet.customOptions,
    );
    return {
      title: currentSheet.title || 'Proctored Online Examination',
      setCode: currentSheet.setCode || 'A',
      questionCount: Math.min(200, currentSheet.questionCount),
      startQuestionNumber: currentSheet.startQuestionNumber,
      options,
      multiSelect: currentSheet.multiSelect,
      keyText: currentSheet.keyText,
      marksPerCorrect: currentSheet.marksPerCorrect || 1,
      negativeMarks: currentSheet.negativeMarks || 0,
    };
  }, [currentSheet, proctoredKeyPrefill]);

  const handleRunUniversalBatchEval = async () => {
    if (queuedFiles.length === 0) return;
    setEvalBusy(true);
    setEvalErrors([]);
    setEvalProgressText(`Evaluating 0 / ${queuedFiles.length} sheets...`);

    try {
      const selectedSavedKey =
        keySourceMode === 'saved' ? savedKeys.find((k) => k.id === selectedKeyId) || null : null;

      let externalAnswerKey:
        | {
            answers: Record<string, string[]>;
            marksPerCorrect: number;
            negativeMarks: number;
            partialMarking: boolean;
            multipleMarkPolicy: MultipleMarkPolicy;
            setCode?: string;
          }
        | undefined;

      let layoutConfig = {
        questionCount: currentSheet.questionCount,
        startQuestionNumber: currentSheet.startQuestionNumber,
        optionMode: currentSheet.optionMode,
        optionCount: currentSheet.optionCount,
        customOptions: currentSheet.customOptions,
        multiSelect: currentSheet.multiSelect,
        columns: currentSheet.columns,
        bubbleSize: currentSheet.bubbleSize,
        pageSize: currentSheet.pageSize,
        includeStudentHeader: currentSheet.includeStudentHeader,
      };

      if (keySourceMode === 'saved') {
        if (!selectedSavedKey) {
          setEvalErrors([{ fileName: 'Configuration', message: 'Please select a Saved Answer Key first.' }]);
          return;
        }
        externalAnswerKey = {
          answers: selectedSavedKey.answers,
          marksPerCorrect: selectedSavedKey.marksPerCorrect,
          negativeMarks: selectedSavedKey.negativeMarks,
          partialMarking: selectedSavedKey.partialMarking,
          multipleMarkPolicy: selectedSavedKey.multipleMarkPolicy,
          setCode: selectedSavedKey.setCode,
        };
        layoutConfig = {
          ...selectedSavedKey.sheetConfig,
          customOptions: selectedSavedKey.sheetConfig.customOptions || '',
        };
      } else if (keySourceMode === 'custom') {
        const parsed = parseQuickAnswerKeyText(customKeyText, currentSheet.startQuestionNumber);
        if (Object.keys(parsed).length === 0) {
          setEvalErrors([
            {
              fileName: 'Answer Key',
              message: 'Enter at least one answer (e.g. 1:A, 2:B, 3:C or ABCD) before evaluating.',
            },
          ]);
          return;
        }
        externalAnswerKey = {
          answers: parsed,
          marksPerCorrect: customMarksCorrect,
          negativeMarks: customNegativeMarks,
          partialMarking: customPartialMarking,
          multipleMarkPolicy,
          setCode: currentSheet.setCode || 'A',
        };
      }

      const layout = computeStandaloneOmrLayout(layoutConfig);
      const newSubs: UniversalOmrSubmission[] = [];
      const newErrs: Array<{ fileName: string; message: string }> = [];

      for (let i = 0; i < queuedFiles.length; i++) {
        const qf = queuedFiles[i];
        setEvalProgressText(`Evaluating ${i + 1} / ${queuedFiles.length}: ${qf.name}`);
        try {
          const sub = await evaluateUniversalFile({
            bytes: qf.bytes,
            mimeType: qf.mimeType,
            fileName: qf.name,
            evaluatorPassword: evalPassword.trim() || undefined,
            externalAnswerKey,
            layout,
            fillThreshold: opticalSensitivity,
            forcePaperScan,
          });
          newSubs.push(sub);
        } catch (err) {
          newErrs.push({
            fileName: qf.name,
            message: err instanceof Error ? err.message : 'Could not evaluate file.',
          });
        }
      }

      if (newSubs.length > 0) {
        setSubmissions((prev) => [...newSubs, ...prev]);
      }
      setEvalErrors(newErrs);
    } finally {
      setEvalBusy(false);
      setEvalProgressText('');
    }
  };

  const handleSaveCurrentToKeys = () => {
    const parsed = parseQuickAnswerKeyText(
      newKeyText.trim() || currentSheet.keyText,
      currentSheet.startQuestionNumber,
    );
    if (Object.keys(parsed).length === 0) {
      setKeyManagerNotice('Enter an answer key (e.g. 1:A, 2:B, 3:C or ABCD...) before saving.');
      return;
    }
    const keyObj: SavedOmrAnswerKey = {
      id: `key_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: (newKeyName.trim() || currentSheet.title || 'Exam Answer Key').slice(0, 80),
      setCode: (newKeySet.trim() || currentSheet.setCode || 'A').toUpperCase().slice(0, 8),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      sheetConfig: {
        questionCount: currentSheet.questionCount,
        startQuestionNumber: currentSheet.startQuestionNumber,
        optionMode: currentSheet.optionMode,
        optionCount: currentSheet.optionCount,
        customOptions: currentSheet.customOptions,
        columns: currentSheet.columns,
        bubbleSize: currentSheet.bubbleSize,
        pageSize: currentSheet.pageSize,
        includeStudentHeader: currentSheet.includeStudentHeader,
        multiSelect: currentSheet.multiSelect,
      },
      answers: parsed,
      marksPerCorrect: newKeyMarks,
      negativeMarks: newKeyNeg,
      partialMarking: newKeyPartial,
      multipleMarkPolicy: newKeyMultiPolicy,
    };
    const next = saveOmrAnswerKey(keyObj);
    setSavedKeys(next);
    setSelectedKeyId(keyObj.id);
    setNewKeyName('');
    setNewKeyText('');
    setKeyManagerNotice(`Saved "${keyObj.name}" (Set ${keyObj.setCode} · ${Object.keys(parsed).length} Qs).`);
  };

  const handleCloneKeyToNextSet = (source: SavedOmrAnswerKey) => {
    const nextLetter =
      source.setCode === 'A'
        ? 'B'
        : source.setCode === 'B'
          ? 'C'
          : source.setCode === 'C'
            ? 'D'
            : `${source.setCode}2`;
    const cloned: SavedOmrAnswerKey = {
      ...source,
      id: `key_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      setCode: nextLetter,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const next = saveOmrAnswerKey(cloned);
    setSavedKeys(next);
    setKeyManagerNotice(`Cloned "${source.name}" into Set ${nextLetter}.`);
  };

  const handleApplyOverride = (submissionId: string, qKey: string, rawVal: string) => {
    const tokens = rawVal
      .split(/[,+\s/|]+/)
      .map((t) => t.trim().toUpperCase())
      .filter(Boolean);
    setSubmissions((prev) =>
      prev.map((s) =>
        s.id === submissionId
          ? applyHumanReviewOverride(s, qKey, tokens, 'Manual examiner correction')
          : s,
      ),
    );
    setEditingQuestionKey(null);
    setOverrideInput('');
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-5">
        {/* Universal OMR Engine Header + 4-Mode Tab Strip */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3.5">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-blue-700 dark:text-blue-400">
              OMR WORLD &middot; EXAM WORLD &middot; Universal OMR Engine
            </div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 mt-0.5">
              <ScanLine className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              Digital OMR, Paper Scan Optical Grader, Online Exam &amp; Analytics
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              One unified engine for fillable OMR PDFs, scanned/photographed paper sheets, and timed browser exams—with rank lists, difficulty analysis, and Excel exports locally.
            </p>
          </div>

          <div className="inline-flex flex-wrap rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-900 shrink-0 gap-0.5">
            <button
              type="button"
              onClick={() => onChangeTab('create')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                activeTab === 'create'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Create OMR
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('evaluate')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                activeTab === 'evaluate'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              Evaluate &amp; Analytics
              {submissions.length > 0 && (
                <span className="ml-0.5 font-mono text-[10px] opacity-90">({submissions.length})</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('keys')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                activeTab === 'keys'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              Answer Keys
              {savedKeys.length > 0 && (
                <span className="ml-0.5 font-mono text-[10px] opacity-90">({savedKeys.length})</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('online-exam')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                activeTab === 'online-exam'
                  ? 'bg-indigo-700 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <MonitorPlay className="w-3.5 h-3.5" />
              Proctored Exam
            </button>
          </div>
        </div>

        {/* TAB 1: Create OMR Sheet (delegated cleanly to PdfToolsSuite creator controls) */}
        {activeTab === 'create' && createSlot}

        {/* TAB 2: Universal Bulk Evaluator (Mode 1 Digital PDF + Mode 2 Paper Scan/Camera Photo + Analytics) */}
        {activeTab === 'evaluate' && (
          <div className="space-y-5">
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/45 dark:bg-emerald-950/20 p-4 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-emerald-950 dark:text-emerald-200 flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    Unified Digital PDF + Scanned Paper OMR Batch Grader
                  </h3>
                  <p className="text-[11px] text-emerald-900/80 dark:text-emerald-300/80 mt-0.5">
                    Drop fillable OMR PDFs, scanned paper OMR PDFs, or mobile camera photos (JPG/PNG). Our Universal OMR Engine auto-aligns 4 corner marks, detects filled, faint, and multiple-marked bubbles, and computes live rankings &amp; difficulty analytics offline.
                  </p>
                </div>
              </div>

              {/* Upload Zone + Key Source Selector */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    1. Upload Candidate Submissions (Fillable PDFs, Scanned PDFs, or JPG/PNG Photos)
                  </label>
                  <label className="flex flex-col items-center justify-center gap-1.5 px-4 py-4 rounded-xl border-2 border-dashed border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 text-xs font-semibold text-emerald-800 dark:text-emerald-300 cursor-pointer hover:bg-emerald-50/60 transition-colors text-center">
                    <Upload className="w-5 h-5" />
                    <span>
                      {queuedFiles.length > 0
                        ? `${queuedFiles.length} file(s) ready — click to add or replace`
                        : 'Select 1 to 100+ OMR PDFs or Camera Photos'}
                    </span>
                    <span className="text-[10.5px] font-normal text-slate-500 dark:text-slate-400">
                      Supports Interactive PDFs, Scanned Multi-Page PDFs, JPG, PNG, WebP
                    </span>
                    <input
                      type="file"
                      accept="application/pdf,.pdf,image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                      multiple
                      className="hidden"
                      onChange={async (e) => {
                        const files = Array.from(e.target.files || []);
                        if (files.length === 0) return;
                        const loaded: QueuedEvalFile[] = await Promise.all(
                          files.map(async (f, idx) => ({
                            id: `qf_${Date.now()}_${idx}`,
                            name: f.name,
                            mimeType: f.type || (f.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'),
                            bytes: new Uint8Array(await f.arrayBuffer()),
                          })),
                        );
                        setQueuedFiles(loaded);
                        setEvalErrors([]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                <div className="space-y-2.5">
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    2. Answer Key &amp; Grading Policy Source
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'embedded', label: 'Embedded PDF Key' },
                        { id: 'saved', label: `Saved Key (${savedKeys.length})` },
                        { id: 'custom', label: 'Custom / Quick Key' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setKeySourceMode(opt.id)}
                        className={`px-2 py-2 rounded-lg text-[11px] font-semibold border transition-colors ${
                          keySourceMode === opt.id
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {keySourceMode === 'embedded' && (
                    <div>
                      <input
                        type="password"
                        value={evalPassword}
                        onChange={(e) => setEvalPassword(e.target.value)}
                        placeholder="Evaluator Password (if encrypted; leave blank for immediate keys)"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  )}

                  {keySourceMode === 'saved' && (
                    <div className="space-y-1.5">
                      {savedKeys.length === 0 ? (
                        <div className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
                          No saved keys yet. Switch to the <strong>Answer Keys</strong> tab to save your exam key (Set A/B/C/D).
                        </div>
                      ) : (
                        <select
                          value={selectedKeyId || savedKeys[0]?.id || ''}
                          onChange={(e) => setSelectedKeyId(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                        >
                          {savedKeys.map((k) => (
                            <option key={k.id} value={k.id}>
                              {k.name} — Set {k.setCode} ({Object.keys(k.answers).length} Qs · +{k.marksPerCorrect}/-{k.negativeMarks})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}

                  {keySourceMode === 'custom' && (
                    <div className="space-y-2">
                      <textarea
                        rows={2}
                        value={customKeyText}
                        onChange={(e) => setCustomKeyText(e.target.value)}
                        placeholder="1:A, 2:B, 3:C, 4:A+C  (or paste ABCDABCD...)"
                        className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                            +Marks
                          </label>
                          <input
                            type="number"
                            step="0.25"
                            min="0.25"
                            value={customMarksCorrect}
                            onChange={(e) => setCustomMarksCorrect(parseFloat(e.target.value) || 1)}
                            className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                            -Negative
                          </label>
                          <input
                            type="number"
                            step="0.25"
                            min="0"
                            value={customNegativeMarks}
                            onChange={(e) => setCustomNegativeMarks(Math.max(0, parseFloat(e.target.value) || 0))}
                            className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                            Multi-Mark
                          </label>
                          <select
                            value={multipleMarkPolicy}
                            onChange={(e) => setMultipleMarkPolicy(e.target.value as MultipleMarkPolicy)}
                            className="w-full px-1.5 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                          >
                            <option value="review">Flag Review</option>
                            <option value="invalid">0 Marks</option>
                            <option value="negative">Negative</option>
                          </select>
                        </div>
                      </div>
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={customPartialMarking}
                          onChange={(e) => setCustomPartialMarking(e.target.checked)}
                          className="rounded border-slate-300 text-emerald-600"
                        />
                        Enable Partial Marking (for multi-correct questions)
                      </label>
                    </div>
                  )}
                </div>
              </div>

              {/* Optical Paper Calibration Options + Run Button */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-emerald-200/70 dark:border-emerald-900/50">
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-700 dark:text-slate-300">
                  <label className="inline-flex items-center gap-1.5">
                    <span className="font-semibold">Paper Scan Sensitivity:</span>
                    <select
                      value={opticalSensitivity}
                      onChange={(e) => setOpticalSensitivity(parseFloat(e.target.value))}
                      className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                    >
                      <option value={0.28}>High (Light Pencil)</option>
                      <option value={0.36}>Balanced (Standard Pen/Pencil)</option>
                      <option value={0.44}>Strict (Dark Ink Only)</option>
                    </select>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={forcePaperScan}
                      onChange={(e) => setForcePaperScan(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-600"
                    />
                    <span>Force Optical Paper Scan on PDFs</span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={evalBusy || queuedFiles.length === 0}
                    onClick={() => void handleRunUniversalBatchEval()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold shadow-xs"
                  >
                    {evalBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Award className="w-3.5 h-3.5" />}
                    {evalBusy ? evalProgressText || 'Evaluating...' : `Evaluate Batch (${queuedFiles.length})`}
                  </button>

                  {submissions.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => downloadUniversalAnalyticsExcel(analytics, currentSheet.title)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-200 text-xs font-semibold hover:bg-emerald-50"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        Excel Report (.xlsx)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const csv = exportUniversalRankListToCsv(analytics);
                          const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = '123pdfworld_omr_ranklist.csv';
                          a.click();
                          setTimeout(() => URL.revokeObjectURL(url), 1500);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        CSV
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSubmissions([]);
                          setEvalErrors([]);
                        }}
                        className="px-2.5 py-2 rounded-lg text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      >
                        Clear Results
                      </button>
                    </>
                  )}
                </div>
              </div>

              {evalErrors.length > 0 && (
                <div className="rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 p-3 space-y-1">
                  {evalErrors.map((err, i) => (
                    <div key={i} className="text-xs text-rose-700 dark:text-rose-300">
                      <strong>{err.fileName}:</strong> {err.message}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Unified Class Summary + Rank List + Question-Wise Difficulty Analytics */}
            {analytics.totalCandidates > 0 && (
              <div className="space-y-4">
                {/* Summary Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3">
                    <div className="text-[10.5px] font-semibold text-slate-500 uppercase">Evaluated</div>
                    <div className="text-lg font-bold text-slate-900 dark:text-white font-mono tabular-nums mt-0.5">
                      {analytics.totalCandidates}
                    </div>
                    <div className="text-[10px] text-slate-500">All 3 OMR modes</div>
                  </div>
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3">
                    <div className="text-[10.5px] font-semibold text-slate-500 uppercase">Mean / Median</div>
                    <div className="text-lg font-bold text-blue-700 dark:text-blue-400 font-mono tabular-nums mt-0.5">
                      {analytics.meanScore} / {analytics.medianScore}
                    </div>
                    <div className="text-[10px] text-slate-500">Avg {analytics.averagePercentage}%</div>
                  </div>
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3">
                    <div className="text-[10.5px] font-semibold text-slate-500 uppercase">Highest / Lowest</div>
                    <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums mt-0.5">
                      {analytics.highestScore} / {analytics.lowestScore}
                    </div>
                    <div className="text-[10px] text-slate-500">Out of {analytics.maxPossibleScore}</div>
                  </div>
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3">
                    <div className="text-[10.5px] font-semibold text-slate-500 uppercase">Pass Rate (≥40%)</div>
                    <div className="text-lg font-bold text-slate-900 dark:text-white font-mono tabular-nums mt-0.5">
                      {analytics.passRate}%
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {analytics.passCount} / {analytics.totalCandidates} passed
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3">
                    <div className="text-[10.5px] font-semibold text-slate-500 uppercase">Review Flags</div>
                    <div
                      className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${
                        analytics.totalReviewFlags > 0
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {analytics.totalReviewFlags}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {analytics.totalReviewFlags > 0 ? 'Click Inspect to override' : '100% clean reads'}
                    </div>
                  </div>
                </div>

                {/* Sub-View Switcher: Rank List vs Question-Wise Difficulty Analysis */}
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
                  <div className="inline-flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setResultsView('ranks')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border ${
                        resultsView === 'ranks'
                          ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Trophy className="w-3.5 h-3.5" />
                      Merit Rank List ({analytics.rankedSubmissions.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setResultsView('analytics')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border ${
                        resultsView === 'analytics'
                          ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      Question-Wise Difficulty &amp; Item Analysis ({analytics.questionMetrics.length} Qs)
                    </button>
                  </div>
                </div>

                {resultsView === 'ranks' ? (
                  <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300">
                        <tr>
                          <th className="px-3 py-2 font-semibold">Rank</th>
                          <th className="px-3 py-2 font-semibold">Candidate / File</th>
                          <th className="px-3 py-2 font-semibold">Mode / Set</th>
                          <th className="px-3 py-2 font-semibold">Score</th>
                          <th className="px-3 py-2 font-semibold">% / %ile</th>
                          <th className="px-3 py-2 font-semibold">C / W / B</th>
                          <th className="px-3 py-2 font-semibold">Confidence</th>
                          <th className="px-3 py-2 font-semibold text-right">Review</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {analytics.rankedSubmissions.map((sub) => (
                          <tr key={sub.id} className="bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-900/50">
                            <td className="px-3 py-2.5 font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                              #{sub.rank}
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="font-semibold text-slate-900 dark:text-slate-100">
                                {sub.candidateName}
                              </div>
                              <div className="text-[10.5px] text-slate-500">
                                {sub.rollNumber ? `ID: ${sub.rollNumber} · ` : ''}
                                {sub.fileName}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 font-mono text-[10.5px] text-slate-600 dark:text-slate-300">
                              <div>
                                {sub.mode === 'digital-pdf'
                                  ? 'Digital PDF'
                                  : sub.mode === 'paper-scan'
                                    ? 'Paper Scan'
                                    : 'Online Exam'}
                              </div>
                              <div className="text-[10px] text-slate-400">Set {sub.setCode}</div>
                            </td>
                            <td className="px-3 py-2.5 font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                              {sub.finalScore} / {sub.maxScore}
                            </td>
                            <td className="px-3 py-2.5 font-mono tabular-nums">
                              <div className="font-semibold text-slate-900 dark:text-slate-100">
                                {sub.percentage.toFixed(1)}%
                              </div>
                              <div className="text-[10px] text-slate-500">{sub.percentile}th %ile</div>
                            </td>
                            <td className="px-3 py-2.5 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                              <span className="text-emerald-700 font-semibold">{sub.correct}</span>
                              {' / '}
                              <span className="text-rose-600 font-semibold">{sub.wrong}</span>
                              {' / '}
                              <span>{sub.unattempted}</span>
                            </td>
                            <td className="px-3 py-2.5 font-mono tabular-nums">
                              <div className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                                {sub.averageConfidence}%
                              </div>
                              {sub.needsReviewCount > 0 && (
                                <div className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-0.5">
                                  <AlertTriangle className="w-3 h-3" />
                                  {sub.needsReviewCount} flag(s)
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setInspectSubId(sub.id);
                                  setShowOnlyFlagged(sub.needsReviewCount > 0);
                                  setEditingQuestionKey(null);
                                }}
                                className="px-2.5 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold"
                              >
                                {sub.needsReviewCount > 0 ? 'Review & Fix' : 'Inspect'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300">
                        <tr>
                          <th className="px-3 py-2 font-semibold">Q#</th>
                          <th className="px-3 py-2 font-semibold">Key</th>
                          <th className="px-3 py-2 font-semibold">Difficulty</th>
                          <th className="px-3 py-2 font-semibold w-44">Correct Rate</th>
                          <th className="px-3 py-2 font-semibold">C / W / Blank / Multi</th>
                          <th className="px-3 py-2 font-semibold">Option Distribution</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {analytics.questionMetrics.map((m) => (
                          <tr key={m.questionKey} className="bg-white dark:bg-[#111827]">
                            <td className="px-3 py-2 font-mono font-bold text-slate-900 dark:text-white">
                              {m.questionKey}
                            </td>
                            <td className="px-3 py-2 font-mono font-semibold text-blue-700 dark:text-blue-400">
                              {m.expected.join('+')}
                            </td>
                            <td className="px-3 py-2 font-semibold">
                              <span
                                className={
                                  m.difficulty === 'Easy'
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : m.difficulty === 'Moderate'
                                      ? 'text-amber-700 dark:text-amber-400'
                                      : 'text-rose-700 dark:text-rose-400'
                                }
                              >
                                {m.difficulty}
                              </span>
                            </td>
                            <td className="px-3 py-2">
                              <div className="flex items-center gap-2">
                                <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-800 rounded overflow-hidden">
                                  <div
                                    style={{ width: `${Math.min(100, m.correctRate)}%` }}
                                    className={`h-full ${
                                      m.difficulty === 'Easy'
                                        ? 'bg-emerald-600'
                                        : m.difficulty === 'Moderate'
                                          ? 'bg-amber-500'
                                          : 'bg-rose-600'
                                    }`}
                                  />
                                </div>
                                <span className="font-mono text-[11px] font-semibold tabular-nums w-11 text-right">
                                  {m.correctRate}%
                                </span>
                              </div>
                            </td>
                            <td className="px-3 py-2 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                              <span className="text-emerald-700 font-semibold">{m.correctCount}</span>
                              {' / '}
                              <span className="text-rose-600 font-semibold">{m.wrongCount}</span>
                              {' / '}
                              <span>{m.blankCount}</span>
                              {m.multipleMarkedCount > 0 && (
                                <span className="text-amber-600 font-semibold"> / {m.multipleMarkedCount}M</span>
                              )}
                            </td>
                            <td className="px-3 py-2 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                              {Object.entries(m.optionCounts)
                                .sort(([a], [b]) => a.localeCompare(b))
                                .map(([opt, cnt]) => `${opt}:${cnt}`)
                                .join(' · ') || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Multi-Set Answer Keys Manager */}
        {activeTab === 'keys' && (
          <div className="space-y-5">
            <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    Save Reusable Exam Answer Key &amp; Layout Blueprint
                  </h3>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    Saves the current OMR layout ({currentSheet.questionCount} Qs · {currentSheet.pageSize}) together with Set A/B/C/D answer keys for Paper Scan grading, Digital PDF batch grading, and Online Exams.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setNewKeyName(currentSheet.title || 'Exam Answer Key');
                    setNewKeySet(currentSheet.setCode || 'A');
                    setNewKeyText(currentSheet.keyText || '');
                    setNewKeyMarks(currentSheet.marksPerCorrect || 1);
                    setNewKeyNeg(currentSheet.negativeMarks || 0);
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-blue-300 dark:border-blue-800 bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 text-[11px] font-semibold hover:bg-blue-50"
                >
                  Import from Create OMR Tab
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Exam / Test Name
                  </label>
                  <input
                    type="text"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    placeholder={currentSheet.title || 'e.g. NEET Mock Test #4'}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Paper Set Code
                  </label>
                  <input
                    type="text"
                    value={newKeySet}
                    onChange={(e) => setNewKeySet(e.target.value)}
                    placeholder="A / B / C / D"
                    className="w-full px-3 py-2 text-xs font-mono uppercase rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Multiple-Mark Rule
                  </label>
                  <select
                    value={newKeyMultiPolicy}
                    onChange={(e) => setNewKeyMultiPolicy(e.target.value as MultipleMarkPolicy)}
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="invalid">Invalid (0 marks)</option>
                    <option value="negative">Negative Penalty</option>
                    <option value="review">Flag for Human Review</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Correct Answers (<code className="font-mono">1:A, 2:B, 3:A+C</code> or <code className="font-mono">ABCD...</code>)
                </label>
                <textarea
                  rows={2}
                  value={newKeyText}
                  onChange={(e) => setNewKeyText(e.target.value)}
                  placeholder="1:A, 2:C, 3:B, 4:D, 5:A..."
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <label className="inline-flex items-center gap-1.5">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">+Correct:</span>
                    <input
                      type="number"
                      step="0.25"
                      min="0.25"
                      value={newKeyMarks}
                      onChange={(e) => setNewKeyMarks(parseFloat(e.target.value) || 1)}
                      className="w-16 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1.5">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">-Wrong:</span>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      value={newKeyNeg}
                      onChange={(e) => setNewKeyNeg(Math.max(0, parseFloat(e.target.value) || 0))}
                      className="w-16 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={newKeyPartial}
                      onChange={(e) => setNewKeyPartial(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    <span>Partial Marking</span>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handleSaveCurrentToKeys}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Save Answer Key
                </button>
              </div>

              {keyManagerNotice && (
                <div className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  {keyManagerNotice}
                </div>
              )}
            </div>

            {/* Saved Keys Library */}
            {savedKeys.length === 0 ? (
              <div className="text-center py-8 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-500">
                No saved exam answer keys yet. Save a key above to reuse it for Paper Scans, Multi-Set PDFs, and Online Exams.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {savedKeys.map((k) => (
                  <div
                    key={k.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                          {k.name}
                        </div>
                        <div className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                          SET {k.setCode} · {Object.keys(k.answers).length} Qs · +{k.marksPerCorrect} / -{k.negativeMarks}
                          {k.partialMarking ? ' · Partial' : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSavedKeys(deleteOmrAnswerKey(k.id))}
                        aria-label={`Delete ${k.name}`}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1.5 truncate">
                      {formatAnswerMapToQuickText(k.answers)}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setKeySourceMode('saved');
                          setSelectedKeyId(k.id);
                          onChangeTab('evaluate');
                        }}
                        className="px-2.5 py-1 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold"
                      >
                        Grade Sheets
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProctoredKeyPrefill(k);
                          const options = buildOmrOptionLabels(
                            k.sheetConfig.optionMode,
                            k.sheetConfig.optionCount,
                            k.sheetConfig.customOptions,
                          );
                          window.dispatchEvent(
                            new CustomEvent('docflow:convert-to-exam', {
                              detail: {
                                title: k.name,
                                setCode: k.setCode,
                                questionCount: Math.min(200, k.sheetConfig.questionCount),
                                startQuestionNumber: k.sheetConfig.startQuestionNumber,
                                options,
                                multiSelect: k.sheetConfig.multiSelect,
                                keyText: formatAnswerMapToQuickText(k.answers),
                                marksPerCorrect: k.marksPerCorrect,
                                negativeMarks: k.negativeMarks,
                                openPreviewOnImport: true,
                                sourceLabel: `OMR Answer Key: ${k.name} (Set ${k.setCode})`,
                                sourceSummary: `Loaded saved OMR Answer Key "${k.name}" (Set ${k.setCode}) into EXAM WORLD Preview Workbench.`,
                              },
                            }),
                          );
                        }}
                        className="px-2.5 py-1 rounded-md bg-indigo-700 hover:bg-indigo-800 text-white text-[11px] font-semibold"
                      >
                        Open in Exam World →
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCloneKeyToNextSet(k)}
                        className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-white dark:hover:bg-slate-800"
                      >
                        <Copy className="w-3 h-3" />
                        Clone Set
                      </button>
                      {onApplySavedKeyToCreator && (
                        <button
                          type="button"
                          onClick={() => {
                            onApplySavedKeyToCreator(k);
                            onChangeTab('create');
                          }}
                          className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold hover:bg-white dark:hover:bg-slate-800"
                        >
                          Load in Creator
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: Login-Gated Proctored Online Examination Studio (Shared Link + Camera + Anti-Screen-Switch + Individual/Bulk Evaluate + Print-Ready PDFs) */}
        {activeTab === 'online-exam' && (
          <ProctoredExamStudio
            prefill={proctoredPrefill}
            onOpenExamRoute={(examId) => {
              window.dispatchEvent(
                new CustomEvent('docflow:open-proctored-exam', { detail: { examId } }),
              );
            }}
          />
        )}
      </div>

      {/* Candidate Inspection, Optical Scan Overlay & Human Review Override Modal */}
      {inspectedSubmission && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setInspectSubId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  {inspectedSubmission.candidateName} — Rank #{inspectedSubmission.rank} ({inspectedSubmission.finalScore} / {inspectedSubmission.maxScore})
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Mode: {inspectedSubmission.mode} · Set {inspectedSubmission.setCode} · Avg Confidence: {inspectedSubmission.averageConfidence}%
                  {inspectedSubmission.alignmentQuality
                    ? ` · Corner Marks: ${inspectedSubmission.alignmentQuality === 'locked' ? '4-Corner Locked' : 'Estimated'}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectSubId(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
                aria-label="Close inspection modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
              {/* Visual Optical Overlay (for Paper OMR scans) */}
              {inspectedSubmission.annotatedPagePreviews &&
                inspectedSubmission.annotatedPagePreviews.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Optical Bubble Recognition Overlay (Green = Marked · Amber = Faint/Uncertain · Red = Multi-Marked)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {inspectedSubmission.annotatedPagePreviews.map((src, idx) => (
                        <img
                          key={idx}
                          src={src}
                          alt={`Optical OMR scan overlay page ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white object-contain max-h-80"
                        />
                      ))}
                    </div>
                  </div>
                )}

              {/* Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Per-Question Responses &amp; Human Review Overrides
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showOnlyFlagged}
                    onChange={(e) => setShowOnlyFlagged(e.target.checked)}
                    className="rounded border-slate-300 text-amber-600"
                  />
                  Show Needs-Review / Flagged Only ({inspectedSubmission.needsReviewCount})
                </label>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Q#</th>
                      <th className="px-3 py-2 font-semibold">Detected</th>
                      <th className="px-3 py-2 font-semibold">Correct Key</th>
                      <th className="px-3 py-2 font-semibold">Confidence / Status</th>
                      <th className="px-3 py-2 font-semibold text-right">Marks</th>
                      <th className="px-3 py-2 font-semibold text-right">Override</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {inspectedSubmission.rows
                      .filter((r) => !showOnlyFlagged || r.needsReview || r.multipleMarked)
                      .map((row) => (
                        <tr key={row.questionKey} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                          <td className="px-3 py-2 font-mono font-bold text-slate-900 dark:text-white">
                            {row.questionKey}
                          </td>
                          <td className="px-3 py-2 font-mono text-slate-800 dark:text-slate-200">
                            {editingQuestionKey === row.questionKey ? (
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  value={overrideInput}
                                  onChange={(e) => setOverrideInput(e.target.value)}
                                  placeholder="e.g. B or blank"
                                  className="w-24 px-2 py-1 text-xs font-mono border border-blue-400 rounded bg-white dark:bg-slate-900"
                                  autoFocus
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleApplyOverride(inspectedSubmission.id, row.questionKey, overrideInput)
                                  }
                                  className="px-2 py-1 rounded bg-emerald-700 text-white text-[10.5px] font-semibold"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingQuestionKey(null)}
                                  className="px-1.5 py-1 text-[10.5px] text-slate-500"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <span>{row.selected.length > 0 ? row.selected.join(', ') : '—'}</span>
                            )}
                          </td>
                          <td className="px-3 py-2 font-mono font-semibold text-blue-700 dark:text-blue-400">
                            {row.expected.join(', ')}
                          </td>
                          <td className="px-3 py-2">
                            <span className="font-mono text-[11px]">{row.confidence}%</span>
                            {row.overridden && (
                              <span className="ml-1.5 text-[10.5px] font-semibold text-blue-700 dark:text-blue-400">
                                (Overridden)
                              </span>
                            )}
                            {row.reviewReason && (
                              <div className="text-[10.5px] text-amber-700 dark:text-amber-400">
                                {row.reviewReason}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                            <span
                              className={
                                row.marksAwarded > 0
                                  ? 'text-emerald-700'
                                  : row.marksAwarded < 0
                                    ? 'text-rose-600'
                                    : 'text-slate-500'
                              }
                            >
                              {row.marksAwarded > 0 ? `+${row.marksAwarded}` : row.marksAwarded}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingQuestionKey(row.questionKey);
                                setOverrideInput(row.selected.join('+'));
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 text-[10.5px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <Edit3 className="w-3 h-3" />
                              Fix
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>

              {/* Correction Audit Trail */}
              {inspectedSubmission.auditLog.length > 0 && (
                <div className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20 p-3 space-y-1.5">
                  <div className="text-[11px] font-bold text-blue-900 dark:text-blue-300 uppercase">
                    Examiner Correction Audit Trail ({inspectedSubmission.auditLog.length})
                  </div>
                  {inspectedSubmission.auditLog.map((a, idx) => (
                    <div key={idx} className="text-[11px] font-mono text-slate-700 dark:text-slate-300">
                      [{new Date(a.timestamp).toLocaleTimeString()}] {a.questionKey}:{' '}
                      {a.previousSelected.join('+') || 'Blank'} &rarr; {a.newSelected.join('+') || 'Blank'} ({a.reason})
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
