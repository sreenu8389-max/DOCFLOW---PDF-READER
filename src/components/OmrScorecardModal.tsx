import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Lock,
  MinusCircle,
  X,
  XCircle,
} from 'lucide-react';
import {
  exportOmrReportsToCsv,
  type OmrEvaluationReport,
} from '../lib/omrAnswerKey';

interface OmrScorecardModalProps {
  open: boolean;
  title?: string;
  onClose: () => void;
  /** If report is already generated (immediate mode or unlocked), display it */
  report: OmrEvaluationReport | null;
  /** If locked behind evaluator password, prompt for password and invoke onUnlockWithPassword */
  requiresPassword?: boolean;
  onUnlockWithPassword?: (password: string) => Promise<void>;
  unlockError?: string;
  unlockBusy?: boolean;
}

export const OmrScorecardModal: React.FC<OmrScorecardModalProps> = ({
  open,
  title,
  onClose,
  report,
  requiresPassword = false,
  onUnlockWithPassword,
  unlockError,
  unlockBusy = false,
}) => {
  const [pwd, setPwd] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localBusy, setLocalBusy] = useState(false);

  if (!open) return null;

  const effectiveError = unlockError || localError;
  const effectiveBusy = unlockBusy || localBusy;

  const handleDownloadCsv = () => {
    if (!report) return;
    const csv = exportOmrReportsToCsv([report]);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(report.candidateName || report.fileName || 'omr-scorecard')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')}_score.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden flex flex-col max-h-[86vh]"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              {report ? <Award className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 truncate">
                {report ? 'OMR Evaluation Scorecard' : 'Evaluator Password Required'}
              </h3>
              <p className="text-xs text-slate-500 truncate">
                {report
                  ? `${report.candidateName || report.fileName || title || 'Candidate Submission'}${report.rollNumber ? ` · ID: ${report.rollNumber}` : ''}`
                  : title
                    ? `${title} — Enter evaluator password to decrypt hidden answer key`
                    : 'Enter the evaluator password to decrypt the hidden OMR answer key and calculate score'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70"
            aria-label="Close scorecard"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!report && requiresPassword ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!pwd.trim() || !onUnlockWithPassword) return;
              setLocalError(null);
              setLocalBusy(true);
              try {
                await onUnlockWithPassword(pwd.trim());
                setPwd('');
              } catch (err) {
                setLocalError(
                  err instanceof Error ? err.message : 'Incorrect evaluator password.',
                );
              } finally {
                setLocalBusy(false);
              }
            }}
            className="p-5 space-y-4"
          >
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Evaluator Password
              </label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={pwd}
                  onChange={(e) => {
                    setPwd(e.target.value);
                    if (localError) setLocalError(null);
                  }}
                  placeholder="Enter password set during OMR creation"
                  autoFocus
                  className="w-full px-3 py-2.5 pr-10 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {effectiveError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 font-medium">
                {effectiveError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={effectiveBusy || !pwd.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl disabled:opacity-50"
              >
                <Award className="w-3.5 h-3.5" />
                {effectiveBusy ? 'Evaluating...' : 'Unlock & Evaluate'}
              </button>
            </div>
          </form>
        ) : report ? (
          <>
            <div className="p-5 overflow-y-auto space-y-4">
              {/* Top Score Hero Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center">
                  <div className="text-[11px] font-semibold text-emerald-700">Final Score</div>
                  <div className="text-xl font-bold text-emerald-950 font-mono tabular-nums mt-0.5">
                    {report.finalScore} / {report.maxScore}
                  </div>
                  <div className="text-[11px] font-mono font-semibold text-emerald-700">
                    {report.percentage}%
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                  <div className="text-[11px] font-semibold text-slate-600">Correct</div>
                  <div className="text-xl font-bold text-emerald-700 font-mono tabular-nums mt-0.5">
                    {report.correct}
                  </div>
                  <div className="text-[10px] text-slate-500">+{report.positiveMarks} marks</div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                  <div className="text-[11px] font-semibold text-slate-600">Wrong</div>
                  <div className="text-xl font-bold text-rose-600 font-mono tabular-nums mt-0.5">
                    {report.wrong}
                  </div>
                  <div className="text-[10px] text-slate-500">-{report.negativeDeduction} marks</div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                  <div className="text-[11px] font-semibold text-slate-600">Unattempted</div>
                  <div className="text-xl font-bold text-slate-700 font-mono tabular-nums mt-0.5">
                    {report.unattempted}
                  </div>
                  <div className="text-[10px] text-slate-500">of {report.totalQuestions} Qs</div>
                </div>
              </div>

              {/* Per-Question Comparison Table */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="max-h-72 overflow-y-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="bg-slate-100 text-slate-700 sticky top-0">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Question</th>
                        <th className="px-3 py-2 font-semibold">Selected</th>
                        <th className="px-3 py-2 font-semibold">Correct Key</th>
                        <th className="px-3 py-2 font-semibold text-right">Marks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.rows.map((row) => (
                        <tr key={row.questionKey} className="hover:bg-slate-50">
                          <td className="px-3 py-2 font-mono font-semibold text-slate-900">
                            {row.questionKey}
                          </td>
                          <td className="px-3 py-2 font-mono text-slate-800">
                            {row.selected.length > 0 ? row.selected.join(', ') : '—'}
                          </td>
                          <td className="px-3 py-2 font-mono font-semibold text-slate-900">
                            {row.expected.join(', ')}
                          </td>
                          <td className="px-3 py-2 text-right font-mono tabular-nums">
                            <span
                              className={`inline-flex items-center gap-1 font-semibold ${
                                row.status === 'correct'
                                  ? 'text-emerald-700'
                                  : row.status === 'wrong'
                                    ? 'text-rose-600'
                                    : 'text-slate-500'
                              }`}
                            >
                              {row.status === 'correct' ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : row.status === 'wrong' ? (
                                <XCircle className="w-3.5 h-3.5" />
                              ) : (
                                <MinusCircle className="w-3.5 h-3.5" />
                              )}
                              {row.marksAwarded > 0 ? `+${row.marksAwarded}` : row.marksAwarded}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                Export Score CSV
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl"
              >
                Close
              </button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
};
