import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Eye,
  FileEdit,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatImportedQuestionPrompt,
  type ImportedExamQuestion,
} from '../lib/examDocumentImporter';
import { formatAnswerMapToQuickText } from '../lib/omrUniversalEngine';
import {
  deriveTopAnswersFromOptionMarks,
  parseOptionScaleString,
  type OptionMarksMap,
} from '../lib/proctoredExamService';

export interface ExamPreviewEditorDraft {
  title: string;
  durationMinutes: number;
  startQuestionNumber: number;
  options: string[];
  multiSelect: boolean;
  weightedScoring: boolean;
  marksPerCorrect: number;
  negativeMarks: number;
  questions: ImportedExamQuestion[];
  sourceLabel?: string;
}

export interface ExamPreviewEditorResult {
  title: string;
  durationMinutes: number;
  questionCount: number;
  startQuestionNumber: number;
  options: string[];
  multiSelect: boolean;
  weightedScoring: boolean;
  keyText: string;
  optionMarks?: OptionMarksMap;
  questionPromptsText: string;
  questions: ImportedExamQuestion[];
}

interface ExamImportPreviewEditorProps {
  initialDraft: ExamPreviewEditorDraft;
  onApply: (result: ExamPreviewEditorResult) => void;
  onCancel: () => void;
}

function buildDefaultDescendingScale(options: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  const total = options.length;
  options.forEach((opt, idx) => {
    out[opt.toUpperCase()] = Math.max(1, total - idx);
  });
  return out;
}

function formatScaleText(weights: Record<string, number>, options: string[]): string {
  return options
    .map((opt) => {
      const key = opt.toUpperCase();
      const val = Object.prototype.hasOwnProperty.call(weights, key) ? weights[key] : 0;
      return `${key}=${val}`;
    })
    .join(', ');
}

export const ExamImportPreviewEditor: React.FC<ExamImportPreviewEditorProps> = ({
  initialDraft,
  onApply,
  onCancel,
}) => {
  const [tab, setTab] = useState<'edit' | 'preview'>('edit');
  const [title, setTitle] = useState(initialDraft.title || 'Proctored Online Examination');
  const [durationMinutes, setDurationMinutes] = useState(
    Math.max(1, Math.min(600, initialDraft.durationMinutes || 30)),
  );
  const [optionsInput, setOptionsInput] = useState(
    (initialDraft.options.length >= 2 ? initialDraft.options : ['A', 'B', 'C', 'D']).join(', '),
  );
  const [multiSelect, setMultiSelect] = useState(Boolean(initialDraft.multiSelect));
  const [weightedScoring, setWeightedScoring] = useState(Boolean(initialDraft.weightedScoring));

  const parsedOptions = useMemo(() => {
    const clean = optionsInput
      .split(/[,\s]+/)
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    const unique = Array.from(new Set(clean)).slice(0, 12);
    return unique.length >= 2 ? unique : ['A', 'B', 'C', 'D'];
  }, [optionsInput]);

  const [questions, setQuestions] = useState<ImportedExamQuestion[]>(() => {
    const baseOpts = initialDraft.options.length >= 2 ? initialDraft.options : ['A', 'B', 'C', 'D'];
    if (initialDraft.questions.length > 0) {
      return initialDraft.questions.map((q, idx) => {
        const textMap = new Map(q.options.map((o) => [o.label.toUpperCase(), o.text]));
        return {
          qNum: q.qNum || initialDraft.startQuestionNumber + idx,
          prompt: q.prompt || '',
          options: baseOpts.map((lbl) => ({ label: lbl, text: textMap.get(lbl.toUpperCase()) || '' })),
          correctAnswers: [...(q.correctAnswers || [])],
          optionMarks: q.optionMarks ? { ...q.optionMarks } : undefined,
        };
      });
    }
    return [
      {
        qNum: initialDraft.startQuestionNumber || 1,
        prompt: '',
        options: baseOpts.map((lbl) => ({ label: lbl, text: '' })),
        correctAnswers: [],
      },
    ];
  });

  const [bulkScaleText, setBulkScaleText] = useState(() => {
    const baseOpts = initialDraft.options.length >= 2 ? initialDraft.options : ['A', 'B', 'C', 'D'];
    const firstWeighted = initialDraft.questions.find(
      (q) => q.optionMarks && Object.keys(q.optionMarks).length > 0,
    )?.optionMarks;
    return formatScaleText(firstWeighted || buildDefaultDescendingScale(baseOpts), baseOpts);
  });

  // Live Candidate Preview test selections
  const [previewSelections, setPreviewSelections] = useState<Record<string, string[]>>({});

  // Keep each question's option slots aligned when option labels change
  const syncQuestionsWithOptions = (nextOpts: string[]) => {
    setQuestions((prev) =>
      prev.map((q) => {
        const map = new Map(q.options.map((o) => [o.label.toUpperCase(), o.text]));
        const nextWeights = q.optionMarks ? { ...q.optionMarks } : undefined;
        return {
          ...q,
          options: nextOpts.map((lbl) => ({ label: lbl, text: map.get(lbl) || '' })),
          correctAnswers: q.correctAnswers.filter((a) => nextOpts.includes(a.toUpperCase())),
          optionMarks: nextWeights,
        };
      }),
    );
  };

  const handleOptionsInputBlur = () => {
    syncQuestionsWithOptions(parsedOptions);
    const currentParsed = parseOptionScaleString(bulkScaleText);
    const missingAny = parsedOptions.some((o) => !Object.prototype.hasOwnProperty.call(currentParsed, o));
    if (missingAny) {
      setBulkScaleText(formatScaleText(buildDefaultDescendingScale(parsedOptions), parsedOptions));
    }
  };

  const handleEnableWeightedMode = (enable: boolean) => {
    setWeightedScoring(enable);
    if (enable) {
      const parsedScale = parseOptionScaleString(bulkScaleText);
      const fallbackScale =
        Object.keys(parsedScale).length > 0
          ? parsedScale
          : buildDefaultDescendingScale(parsedOptions);
      setQuestions((prev) =>
        prev.map((q) => {
          if (q.optionMarks && Object.keys(q.optionMarks).length > 0) return q;
          const nextWeights: Record<string, number> = {};
          parsedOptions.forEach((opt) => {
            nextWeights[opt] = Object.prototype.hasOwnProperty.call(fallbackScale, opt)
              ? fallbackScale[opt]
              : 0;
          });
          return {
            ...q,
            optionMarks: nextWeights,
            correctAnswers: deriveTopAnswersFromOptionMarks(nextWeights),
          };
        }),
      );
    }
  };

  const handleApplyScaleToAll = () => {
    const parsedScale = parseOptionScaleString(bulkScaleText);
    if (Object.keys(parsedScale).length === 0) return;
    setWeightedScoring(true);
    setQuestions((prev) =>
      prev.map((q) => {
        const nextWeights: Record<string, number> = {};
        parsedOptions.forEach((opt) => {
          nextWeights[opt] = Object.prototype.hasOwnProperty.call(parsedScale, opt)
            ? parsedScale[opt]
            : 0;
        });
        return {
          ...q,
          optionMarks: nextWeights,
          correctAnswers: deriveTopAnswersFromOptionMarks(nextWeights),
        };
      }),
    );
  };

  const updateQuestionPrompt = (index: number, prompt: string) => {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, prompt } : q)));
  };

  const updateOptionText = (qIndex: number, optLabel: string, text: string) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q;
        const exists = q.options.some((o) => o.label === optLabel);
        const nextOptions = exists
          ? q.options.map((o) => (o.label === optLabel ? { ...o, text } : o))
          : [...q.options, { label: optLabel, text }];
        return { ...q, options: nextOptions };
      }),
    );
  };

  const toggleStandardAnswer = (qIndex: number, optLabel: string) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q;
        const curr = q.correctAnswers.map((a) => a.toUpperCase());
        let next: string[];
        if (multiSelect) {
          next = curr.includes(optLabel) ? curr.filter((a) => a !== optLabel) : [...curr, optLabel];
        } else {
          next = curr.includes(optLabel) ? [] : [optLabel];
        }
        return { ...q, correctAnswers: next };
      }),
    );
  };

  const updateOptionMark = (qIndex: number, optLabel: string, valueStr: string) => {
    const num = valueStr === '' || valueStr === '-' ? 0 : Number(valueStr);
    if (!Number.isFinite(num)) return;
    const clamped = Math.max(-100, Math.min(100, num));
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q;
        const nextWeights: Record<string, number> = { ...(q.optionMarks || {}) };
        nextWeights[optLabel] = clamped;
        return {
          ...q,
          optionMarks: nextWeights,
          correctAnswers: deriveTopAnswersFromOptionMarks(nextWeights),
        };
      }),
    );
  };

  const addQuestion = () => {
    if (questions.length >= 200) return;
    const nextNum =
      questions.length > 0
        ? Math.max(...questions.map((q) => q.qNum)) + 1
        : initialDraft.startQuestionNumber || 1;
    const scale = weightedScoring ? parseOptionScaleString(bulkScaleText) : undefined;
    const optionMarks =
      weightedScoring && scale && Object.keys(scale).length > 0
        ? Object.fromEntries(parsedOptions.map((o) => [o, scale[o] ?? 0]))
        : weightedScoring
          ? buildDefaultDescendingScale(parsedOptions)
          : undefined;
    setQuestions((prev) => [
      ...prev,
      {
        qNum: nextNum,
        prompt: '',
        options: parsedOptions.map((lbl) => ({ label: lbl, text: '' })),
        correctAnswers: optionMarks ? deriveTopAnswersFromOptionMarks(optionMarks) : [],
        optionMarks,
      },
    ]);
  };

  const moveQuestion = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= questions.length) return;
    setQuestions((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      const baseStart = initialDraft.startQuestionNumber || 1;
      return copy.map((item, idx) => ({ ...item, qNum: baseStart + idx }));
    });
  };

  const deleteQuestion = (index: number) => {
    if (questions.length <= 1) return;
    setQuestions((prev) => {
      const remaining = prev.filter((_, i) => i !== index);
      const baseStart = initialDraft.startQuestionNumber || 1;
      return remaining.map((item, idx) => ({ ...item, qNum: baseStart + idx }));
    });
  };

  // Compute compiled answer key, weighted marks, and total maximum score (for examiner edit summary only)
  const compiled = useMemo(() => {
    const startNum = questions[0]?.qNum || initialDraft.startQuestionNumber || 1;
    const answerMap: Record<string, string[]> = {};
    const optionMarksMap: OptionMarksMap = {};
    const promptLines: string[] = [];
    let totalMaxScore = 0;

    questions.forEach((q, idx) => {
      const qNum = startNum + idx;
      const qKey = `Q${qNum}`;
      const formatted = formatImportedQuestionPrompt({
        prompt: q.prompt,
        options: parsedOptions.map((lbl) => {
          const found = q.options.find((o) => o.label.toUpperCase() === lbl);
          return { label: lbl, text: found?.text || '' };
        }),
      });
      if (formatted) {
        promptLines.push(`${qKey}: ${formatted}`);
      }
      if (weightedScoring) {
        const weights: Record<string, number> = {};
        parsedOptions.forEach((opt) => {
          const val = q.optionMarks && Object.prototype.hasOwnProperty.call(q.optionMarks, opt)
            ? q.optionMarks[opt]
            : 0;
          weights[opt] = Number(val);
        });
        optionMarksMap[qKey] = weights;
        const vals = Object.values(weights).filter((v) => Number.isFinite(v));
        totalMaxScore += multiSelect
          ? vals.filter((v) => v > 0).reduce((a, b) => a + b, 0)
          : Math.max(0, ...vals);
        const top = deriveTopAnswersFromOptionMarks(weights);
        answerMap[qKey] = top.length > 0 ? top : [parsedOptions[0]];
      } else if (q.correctAnswers.length > 0) {
        answerMap[qKey] = q.correctAnswers.map((a) => a.toUpperCase());
        totalMaxScore += initialDraft.marksPerCorrect || 1;
      }
    });

    const previewAnsweredCount = Object.values(previewSelections).filter(
      (arr) => arr && arr.length > 0,
    ).length;

    return {
      startNum,
      answerMap,
      optionMarksMap: weightedScoring ? optionMarksMap : undefined,
      keyText: formatAnswerMapToQuickText(answerMap),
      promptText: promptLines.join('\n'),
      keyedCount: Object.keys(answerMap).length,
      maxScore: Number(totalMaxScore.toFixed(2)),
      previewAnsweredCount,
    };
  }, [
    questions,
    parsedOptions,
    weightedScoring,
    multiSelect,
    previewSelections,
    initialDraft.startQuestionNumber,
    initialDraft.marksPerCorrect,
  ]);

  const handleTogglePreviewBubble = (qKey: string, opt: string) => {
    setPreviewSelections((prev) => {
      const curr = prev[qKey] || [];
      if (multiSelect) {
        const next = curr.includes(opt) ? curr.filter((x) => x !== opt) : [...curr, opt];
        return { ...prev, [qKey]: next };
      }
      return { ...prev, [qKey]: curr.includes(opt) ? [] : [opt] };
    });
  };

  const handleConfirm = () => {
    const startNum = compiled.startNum;
    const normalizedQuestions: ImportedExamQuestion[] = questions.map((q, idx) => ({
      ...q,
      qNum: startNum + idx,
      options: parsedOptions.map((lbl) => {
        const found = q.options.find((o) => o.label.toUpperCase() === lbl);
        return { label: lbl, text: found?.text || '' };
      }),
    }));
    onApply({
      title: title.trim() || 'Proctored Online Examination',
      durationMinutes,
      questionCount: normalizedQuestions.length,
      startQuestionNumber: startNum,
      options: parsedOptions,
      multiSelect,
      weightedScoring,
      keyText: compiled.keyText,
      optionMarks: compiled.optionMarksMap,
      questionPromptsText: compiled.promptText,
      questions: normalizedQuestions,
    });
  };

  return (
    <div className="fixed inset-0 z-[9990] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-6xl max-h-[92vh] bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Top Workbench Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-blue-700 dark:text-blue-400">
              {initialDraft.sourceLabel || 'Converted Exam Preview & Edit Workbench'}
            </div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
              Review, Edit &amp; Preview Questions Before Creating Online Exam
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Edit / Candidate Preview Switcher */}
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-white dark:bg-slate-950">
              <button
                type="button"
                onClick={() => setTab('edit')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  tab === 'edit'
                    ? 'bg-slate-900 dark:bg-blue-700 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                <FileEdit className="w-3.5 h-3.5" />
                Edit Questions ({questions.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('preview')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  tab === 'preview'
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                Candidate Preview
              </button>
            </div>

            <button
              type="button"
              onClick={onCancel}
              title="Close workbench"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Editable Exam Controls Strip */}
        <div className="px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-2.5 shrink-0">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-5">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Examination Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Option Labels (e.g. A, B, C, D, E)
              </label>
              <input
                type="text"
                value={optionsInput}
                onChange={(e) => setOptionsInput(e.target.value)}
                onBlur={handleOptionsInputBlur}
                className="w-full px-2.5 py-1.5 text-xs font-mono uppercase rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="sm:col-span-1">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Min
              </label>
              <input
                type="number"
                min={1}
                max={600}
                value={durationMinutes}
                onChange={(e) =>
                  setDurationMinutes(Math.max(1, Math.min(600, Number(e.target.value) || 30)))
                }
                className="w-full px-2 py-1.5 text-xs font-semibold tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Scoring Scheme
              </label>
              <div className="grid grid-cols-2 rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => handleEnableWeightedMode(false)}
                  className={`py-1 px-2 rounded-md text-[11px] font-semibold transition-colors ${
                    !weightedScoring
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Standard +/-
                </button>
                <button
                  type="button"
                  onClick={() => handleEnableWeightedMode(true)}
                  className={`py-1 px-2 rounded-md text-[11px] font-semibold transition-colors ${
                    weightedScoring
                      ? 'bg-indigo-700 text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Weighted Marks
                </button>
              </div>
            </div>
          </div>

          {/* Bulk Action Bar */}
          {tab === 'edit' ? (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
              {weightedScoring ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 flex items-center gap-1">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Quick Scale:
                  </span>
                  <input
                    type="text"
                    value={bulkScaleText}
                    onChange={(e) => setBulkScaleText(e.target.value)}
                    placeholder="A=5, B=4, C=3, D=2, E=1"
                    className="w-56 px-2.5 py-1 text-xs font-mono rounded-md border border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/30 text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={handleApplyScaleToAll}
                    className="px-2.5 py-1 rounded-md bg-indigo-700 hover:bg-indigo-800 text-white text-[11px] font-semibold"
                  >
                    Apply to All Questions
                  </button>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    Total Max: <strong className="text-slate-900 dark:text-white">{compiled.maxScore}</strong> pts
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-300">
                  <span className="tabular-nums">
                    Answer Key Set: <strong>{compiled.keyedCount} / {questions.length}</strong>
                  </span>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={multiSelect}
                      onChange={(e) => setMultiSelect(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    Multi-Select MCQ
                  </label>
                </div>
              )}

              <button
                type="button"
                onClick={addQuestion}
                disabled={questions.length >= 200}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-800 dark:text-slate-100 text-xs font-semibold disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Question
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div className="text-slate-600 dark:text-slate-300">
                Examinee layout preview — scores and option marks stay hidden during the exam and are released only after completion per your chosen Result Mode.
              </div>
              <div className="flex items-center gap-3 tabular-nums">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  Answered: {compiled.previewAnsweredCount} / {questions.length}
                </span>
                {compiled.previewAnsweredCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setPreviewSelections({})}
                    className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Clear Selections
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-slate-50/70 dark:bg-slate-950/60">
          {tab === 'edit' ? (
            <div className="space-y-3">
              {questions.map((q, qIdx) => {
                const displayQNum = compiled.startNum + qIdx;
                const qMax = weightedScoring
                  ? Math.max(
                      0,
                      ...parsedOptions.map((o) =>
                        q.optionMarks && Object.prototype.hasOwnProperty.call(q.optionMarks, o)
                          ? q.optionMarks[o]
                          : 0,
                      ),
                    )
                  : initialDraft.marksPerCorrect || 1;

                return (
                  <div
                    key={`${q.qNum}-${qIdx}`}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 space-y-2.5"
                  >
                    {/* Question Row Header */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="font-mono text-xs font-bold text-blue-700 dark:text-blue-400 shrink-0">
                          Q{displayQNum}.
                        </span>
                        <input
                          type="text"
                          value={q.prompt}
                          onChange={(e) => updateQuestionPrompt(qIdx, e.target.value)}
                          placeholder={`Enter question ${displayQNum} stem (optional for OMR-only sheet)...`}
                          className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {weightedScoring && (
                          <span className="font-mono text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 mr-1.5 tabular-nums">
                            Max {qMax}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => moveQuestion(qIdx, -1)}
                          disabled={qIdx === 0}
                          title="Move up"
                          className="p-1 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveQuestion(qIdx, 1)}
                          disabled={qIdx === questions.length - 1}
                          title="Move down"
                          className="p-1 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteQuestion(qIdx)}
                          disabled={questions.length <= 1}
                          title="Delete question"
                          className="p-1 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 disabled:opacity-30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Editable Options + Key / Differentiated Mark Inputs */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {parsedOptions.map((opt) => {
                        const optObj = q.options.find((o) => o.label.toUpperCase() === opt);
                        const isKey = q.correctAnswers.map((a) => a.toUpperCase()).includes(opt);
                        const weightVal =
                          q.optionMarks && Object.prototype.hasOwnProperty.call(q.optionMarks, opt)
                            ? q.optionMarks[opt]
                            : 0;

                        return (
                          <div
                            key={opt}
                            className={`flex items-center gap-1.5 p-1.5 rounded-lg border transition-colors ${
                              !weightedScoring && isKey
                                ? 'border-emerald-400 dark:border-emerald-700 bg-emerald-50/60 dark:bg-emerald-950/25'
                                : weightedScoring && weightVal > 0
                                  ? 'border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/30 dark:bg-indigo-950/20'
                                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50'
                            }`}
                          >
                            {!weightedScoring ? (
                              <button
                                type="button"
                                onClick={() => toggleStandardAnswer(qIdx, opt)}
                                title={isKey ? 'Marked as correct answer' : 'Mark as correct answer'}
                                className={`w-7 h-7 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 transition-colors ${
                                  isKey
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:border-emerald-500'
                                }`}
                              >
                                {isKey ? <Check className="w-3.5 h-3.5" /> : opt}
                              </button>
                            ) : (
                              <span className="w-6 h-7 rounded-md bg-slate-900 dark:bg-slate-700 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                                {opt}
                              </span>
                            )}

                            <input
                              type="text"
                              value={optObj?.text || ''}
                              onChange={(e) => updateOptionText(qIdx, opt, e.target.value)}
                              placeholder={`Option ${opt} text...`}
                              className="flex-1 min-w-0 px-2 py-1 text-xs bg-white dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                            />

                            {weightedScoring && (
                              <div className="flex items-center gap-0.5 shrink-0">
                                <input
                                  type="number"
                                  step="0.5"
                                  min={-100}
                                  max={100}
                                  aria-label={`Marks for Q${displayQNum} Option ${opt}`}
                                  value={weightVal}
                                  onChange={(e) => updateOptionMark(qIdx, opt, e.target.value)}
                                  className="w-14 px-1.5 py-1 text-xs font-bold text-right tabular-nums rounded border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 text-indigo-900 dark:text-indigo-200"
                                />
                                <span className="text-[10px] text-slate-500 font-semibold">m</span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* CANDIDATE PREVIEW TAB (Exact Examinee View — Zero Scores or Key Hints Shown) */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {questions.map((q, qIdx) => {
                const displayQNum = compiled.startNum + qIdx;
                const qKey = `Q${displayQNum}`;
                const selected = previewSelections[qKey] || [];
                const promptDisplay = formatImportedQuestionPrompt({
                  prompt: q.prompt,
                  options: parsedOptions.map((lbl) => {
                    const found = q.options.find((o) => o.label.toUpperCase() === lbl);
                    return { label: lbl, text: found?.text || '' };
                  }),
                });

                return (
                  <div
                    key={qKey}
                    className={`p-3.5 rounded-xl border transition-colors ${
                      selected.length > 0
                        ? 'border-blue-300 dark:border-blue-800 bg-blue-50/40 dark:bg-blue-950/20'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]'
                    }`}
                  >
                    <div className="mb-2.5 text-xs font-bold text-slate-900 dark:text-white leading-snug">
                      <span className="font-mono text-blue-700 dark:text-blue-400 mr-1.5">
                        Q{displayQNum}.
                      </span>
                      {promptDisplay || `Question ${displayQNum}`}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {parsedOptions.map((opt) => {
                        const active = selected.includes(opt);
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => handleTogglePreviewBubble(qKey, opt)}
                            className={`w-9 h-9 rounded-full border text-xs font-bold flex items-center justify-center transition-colors ${
                              active
                                ? 'bg-blue-700 border-blue-700 text-white'
                                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Confirmation Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
            <strong>{questions.length}</strong> question{questions.length === 1 ? '' : 's'} ·{' '}
            <strong>{parsedOptions.length}</strong> options ({parsedOptions.join(', ')}) ·{' '}
            {weightedScoring ? (
              <span className="text-indigo-700 dark:text-indigo-300 font-semibold">
                Weighted Option Marks (Max {compiled.maxScore} pts)
              </span>
            ) : (
              <span>
                Standard Scoring ({compiled.keyedCount} keyed)
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold shadow-xs"
            >
              <CheckCircle2 className="w-4 h-4" />
              Confirm &amp; Load into Proctored Exam
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExamImportPreviewEditor;
