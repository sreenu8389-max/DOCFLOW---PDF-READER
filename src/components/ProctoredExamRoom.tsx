import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Camera,
  CheckCircle2,
  Clock,
  Download,
  Flag,
  Loader2,
  Lock,
  LogIn,
  Maximize2,
  MonitorOff,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { auth, signInWithGoogleAccount } from '../lib/firebase';
import {
  generateProctoredSubmissionPdf,
  getCandidateOwnSubmission,
  getProctoredExamById,
  getProctoredExamKeyBundle,
  submitProctoredExam,
  triggerPdfBytesDownload,
  type OptionMarksMap,
  type ProctoredExam,
  type ProctoredExamSubmission,
} from '../lib/proctoredExamService';
import logo123PdfWorld from '../assets/logo-123pdfworld.png';

interface ProctoredExamRoomProps {
  examId: string;
  onExitToHome: () => void;
}

function formatCountdown(secondsLeft: number): string {
  const s = Math.max(0, Math.floor(secondsLeft));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const ProctoredExamRoom: React.FC<ProctoredExamRoomProps> = ({ examId, onExitToHome }) => {
  const [authUser, setAuthUser] = useState<User | null>(() => auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [exam, setExam] = useState<ProctoredExam | null>(null);
  const [loadingExam, setLoadingExam] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Submission state (either already submitted earlier OR just submitted now)
  const [submission, setSubmission] = useState<ProctoredExamSubmission | null>(null);
  const [directAnswerKey, setDirectAnswerKey] = useState<Record<string, string[]> | undefined>(
    undefined,
  );
  const [directOptionMarks, setDirectOptionMarks] = useState<OptionMarksMap | undefined>(
    undefined,
  );
  const [refreshingResult, setRefreshingResult] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);

  // Pre-Exam Setup State
  const [candidateName, setCandidateName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [requestingCam, setRequestingCam] = useState(false);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const liveVideoRef = useRef<HTMLVideoElement | null>(null);

  // Active Proctored Exam State
  const [stage, setStage] = useState<'setup' | 'active' | 'submitted'>('setup');
  const [startedAtIso, setStartedAtIso] = useState('');
  const startedAtMsRef = useRef<number>(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Proctoring & Anti-Screen-Switch Enforcement State
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [fullscreenExitCount, setFullscreenExitCount] = useState(0);
  const [violationLog, setViolationLog] = useState<string[]>([]);
  const [lockOverlayReason, setLockOverlayReason] = useState<string | null>(null);
  const tabSwitchRef = useRef(0);
  const fsExitRef = useRef(0);
  const violationLogRef = useRef<string[]>([]);
  const answersRef = useRef<Record<string, string[]>>({});
  const lastViolationTsRef = useRef<number>(0);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // Subscribe to Firebase Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setAuthUser(u);
      setAuthReady(true);
      if (u?.displayName && !candidateName) {
        setCandidateName(u.displayName);
      }
    });
    return unsub;
  }, [candidateName]);

  const stopCameraStream = useCallback(() => {
    const stream = mediaStreamRef.current;
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setCameraReady(false);
  }, []);

  // Cleanup camera on unmount
  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  // Attach live camera stream to whichever video element is currently mounted
  useEffect(() => {
    const stream = mediaStreamRef.current;
    if (!stream || !cameraReady) return;
    if (stage === 'setup' && previewVideoRef.current) {
      previewVideoRef.current.srcObject = stream;
      void previewVideoRef.current.play().catch(() => {});
    } else if (stage === 'active' && liveVideoRef.current) {
      liveVideoRef.current.srcObject = stream;
      void liveVideoRef.current.play().catch(() => {});
    }
  }, [stage, cameraReady]);

  // Load Exam + Candidate's Existing Submission once signed in
  const loadExamData = useCallback(async () => {
    if (!authUser) return;
    setLoadingExam(true);
    setLoadError(null);
    try {
      const fetched = await getProctoredExamById(examId);
      if (!fetched) {
        setLoadError(`Examination "${examId}" was not found or has been removed by the examiner.`);
        setExam(null);
        return;
      }
      setExam(fetched);
      setSecondsLeft(fetched.durationMinutes * 60);

      const existingSub = await getCandidateOwnSubmission(fetched.id, authUser.uid);
      if (existingSub) {
        setSubmission(existingSub);
        setStage('submitted');
        if (existingSub.status === 'evaluated' && fetched.resultMode === 'direct') {
          const bundle = await getProctoredExamKeyBundle(fetched.id).catch(() => null);
          if (bundle) {
            setDirectAnswerKey(bundle.answers);
            setDirectOptionMarks(bundle.optionMarks);
          }
        }
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load examination.');
    } finally {
      setLoadingExam(false);
    }
  }, [authUser, examId]);

  useEffect(() => {
    if (authReady && authUser) {
      void loadExamData();
    }
  }, [authReady, authUser, loadExamData]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const u = await signInWithGoogleAccount();
      setAuthUser(u);
      if (u.displayName) setCandidateName(u.displayName);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed. Please try again.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleEnableCamera = async () => {
    setRequestingCam(true);
    setCameraError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera access is not supported in this browser.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      mediaStreamRef.current = stream;
      setCameraReady(true);
      if (previewVideoRef.current) {
        previewVideoRef.current.srcObject = stream;
        void previewVideoRef.current.play().catch(() => {});
      }
    } catch (err) {
      setCameraError(
        err instanceof Error
          ? `Camera permission required: ${err.message}`
          : 'Please allow camera permission to enter this proctored examination.',
      );
      setCameraReady(false);
    } finally {
      setRequestingCam(false);
    }
  };

  const performSubmit = useCallback(
    async (autoReason?: string) => {
      if (!exam || !authUser || submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);
      setSubmitError(null);
      try {
        const elapsedSec = Math.max(
          1,
          Math.round((Date.now() - (startedAtMsRef.current || Date.now())) / 1000),
        );
        const res = await submitProctoredExam({
          exam,
          candidateName: candidateName.trim() || authUser.displayName || authUser.email || 'Candidate',
          rollNumber: rollNumber.trim(),
          answers: answersRef.current,
          startedAtIso: startedAtIso || new Date().toISOString(),
          durationSeconds: elapsedSec,
          cameraEnabled: cameraReady || Boolean(mediaStreamRef.current),
          tabSwitchCount: tabSwitchRef.current,
          fullscreenExitCount: fsExitRef.current,
          violationLog: violationLogRef.current,
          autoSubmittedReason: autoReason,
        });

        stopCameraStream();
        if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {});
        }
        setLockOverlayReason(null);
        setSubmission(res.submission);
        setDirectAnswerKey(res.answerKeyMap);
        setDirectOptionMarks(res.optionMarksMap);
        setStage('submitted');
      } catch (err) {
        setSubmitError(err instanceof Error ? err.message : 'Submission failed. Please retry.');
        submittingRef.current = false;
      } finally {
        setSubmitting(false);
      }
    },
    [authUser, cameraReady, candidateName, exam, rollNumber, startedAtIso, stopCameraStream],
  );

  // Record a screen-switch or fullscreen exit violation
  const recordViolation = useCallback(
    (kind: 'tab' | 'fullscreen' | 'camera', detail: string) => {
      if (!exam || stage !== 'active' || submittingRef.current) return;
      const now = Date.now();
      // Debounce simultaneous visibilitychange + blur firing within 700ms
      if (kind === 'tab' && now - lastViolationTsRef.current < 700) return;
      lastViolationTsRef.current = now;

      const stamp = new Date().toLocaleTimeString();
      const entry = `[${stamp}] ${detail}`;
      violationLogRef.current = [...violationLogRef.current.slice(-49), entry];
      setViolationLog(violationLogRef.current);

      if (kind === 'tab') {
        tabSwitchRef.current += 1;
        setTabSwitchCount(tabSwitchRef.current);
      } else if (kind === 'fullscreen') {
        fsExitRef.current += 1;
        setFullscreenExitCount(fsExitRef.current);
      }

      const totalFlags = tabSwitchRef.current + fsExitRef.current;
      if (exam.lockScreenSwitch && exam.maxViolations > 0 && totalFlags >= exam.maxViolations) {
        void performSubmit(
          `Auto-submitted: Screen-switching violation limit (${exam.maxViolations}) reached.`,
        );
        return;
      }

      if (exam.lockScreenSwitch) {
        setLockOverlayReason(detail);
      }
    },
    [exam, performSubmit, stage],
  );

  // Countdown Timer during active exam
  useEffect(() => {
    if (stage !== 'active' || !exam) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void performSubmit('Time expired (00:00) — auto-submitted');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage, exam, performSubmit]);

  // Anti-Screen-Switch, Anti-Tab-Switch, Fullscreen Lock & Shortcut Blocker during active exam
  useEffect(() => {
    if (stage !== 'active' || !exam?.lockScreenSwitch) return;

    const onVisibilityChange = () => {
      if (document.hidden) {
        recordViolation('tab', 'Switched browser tab or minimized window');
      }
    };
    const onWindowBlur = () => {
      recordViolation('tab', 'Window lost focus / switched application screen');
    };
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        recordViolation('fullscreen', 'Exited mandatory Fullscreen Exam Mode');
      }
    };
    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };
    const onClipboardBlock = (e: ClipboardEvent) => {
      e.preventDefault();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (
        e.key === 'F12' ||
        (e.ctrlKey && (k === 'c' || k === 'v' || k === 'x' || k === 'p' || k === 'u' || k === 's')) ||
        (e.ctrlKey && e.shiftKey && (k === 'i' || k === 'j' || k === 'c')) ||
        (e.metaKey && (k === 'c' || k === 'v' || k === 'p'))
      ) {
        e.preventDefault();
      }
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = 'Your proctored exam is still in progress.';
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('copy', onClipboardBlock);
    document.addEventListener('cut', onClipboardBlock);
    document.addEventListener('paste', onClipboardBlock);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('copy', onClipboardBlock);
      document.removeEventListener('cut', onClipboardBlock);
      document.removeEventListener('paste', onClipboardBlock);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [stage, exam?.lockScreenSwitch, recordViolation]);

  // Monitor camera track interruption during active exam
  useEffect(() => {
    if (stage !== 'active' || !exam?.requireCamera) return;
    const stream = mediaStreamRef.current;
    const track = stream?.getVideoTracks()[0];
    if (!track) return;
    const onEnded = () => {
      setCameraReady(false);
      recordViolation('camera', 'Camera stream disconnected during exam');
    };
    track.addEventListener('ended', onEnded);
    return () => track.removeEventListener('ended', onEnded);
  }, [stage, exam?.requireCamera, recordViolation]);

  const handleStartExam = async () => {
    if (!exam) return;
    if (!candidateName.trim()) {
      setSubmitError('Please enter your full name before starting.');
      return;
    }
    if (exam.requireCamera && !cameraReady) {
      setCameraError('Please enable your camera first to begin this proctored exam.');
      return;
    }
    setSubmitError(null);
    if (exam.lockScreenSwitch && document.documentElement.requestFullscreen) {
      try {
        await document.documentElement.requestFullscreen();
      } catch {
        // Proceed even if browser requires direct gesture fallback; lock overlay can re-request
      }
    }
    const nowIso = new Date().toISOString();
    startedAtMsRef.current = Date.now();
    setStartedAtIso(nowIso);
    setSecondsLeft(exam.durationMinutes * 60);
    setStage('active');
  };

  const handleReenterFullscreen = async () => {
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      try {
        await document.documentElement.requestFullscreen();
      } catch {
        // Ignore
      }
    }
    setLockOverlayReason(null);
  };

  const handleSelectOption = (qKey: string, opt: string) => {
    if (!exam) return;
    setAnswers((prev) => {
      const current = prev[qKey] || [];
      if (exam.multiSelect) {
        const next = current.includes(opt)
          ? current.filter((x) => x !== opt)
          : [...current, opt];
        return { ...prev, [qKey]: next };
      }
      const next = current.includes(opt) ? [] : [opt];
      return { ...prev, [qKey]: next };
    });
  };

  const handleRefreshEvaluationStatus = async () => {
    if (!exam || !authUser) return;
    setRefreshingResult(true);
    try {
      const updated = await getCandidateOwnSubmission(exam.id, authUser.uid);
      if (updated) {
        setSubmission(updated);
      }
    } finally {
      setRefreshingResult(false);
    }
  };

  const handleDownloadMyPdf = async () => {
    if (!exam || !submission) return;
    setPdfBusy(true);
    try {
      const bytes = await generateProctoredSubmissionPdf(
        exam,
        submission,
        submission.status === 'evaluated' ? directAnswerKey : undefined,
        submission.status === 'evaluated' ? directOptionMarks : undefined,
      );
      const safeName = (submission.rollNumber || submission.candidateName || 'Candidate')
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .slice(0, 32);
      triggerPdfBytesDownload(bytes, `${exam.id}_${safeName}_ResponseSheet.pdf`);
    } finally {
      setPdfBusy(false);
    }
  };

  const questionNumbers = useMemo(() => {
    if (!exam) return [];
    return Array.from({ length: exam.questionCount }, (_, i) => exam.startQuestionNumber + i);
  }, [exam]);

  const answeredCount = useMemo(
    () => Object.values(answers).filter((arr) => arr && arr.length > 0).length,
    [answers],
  );

  // =========================================================================
  // RENDER: LOADING AUTH / LOGIN GATE (Mandatory Login)
  // =========================================================================
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#EDF2F7] dark:bg-[#0B1120] flex items-center justify-center p-6">
        <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
          Preparing Proctored Examination Portal...
        </div>
      </div>
    );
  }

  if (!authUser) {
    return (
      <div className="min-h-screen bg-[#EDF2F7] dark:bg-[#0B1120] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-lg p-6 sm:p-8 text-center space-y-4">
          <img
            src={logo123PdfWorld}
            alt="123PDFWORLD"
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-xl mx-auto object-contain bg-white ring-1 ring-slate-200 p-1"
          />
          <div className="space-y-1">
            <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-blue-700 dark:text-blue-400">
              Proctored Exam Portal &middot; Login Required
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Sign in to Take Examination
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Exam ID: <span className="font-mono font-bold text-slate-900 dark:text-slate-100">{examId}</span>
              <br />
              Sign in with your verified Google account to verify your identity, enable camera proctoring, and begin the examination.
            </p>
          </div>

          {authError && (
            <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleSignIn()}
            disabled={signingIn}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold shadow-sm"
          >
            {signingIn ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
            {signingIn ? 'Signing in...' : 'Sign in with Google'}
          </button>

          <button
            type="button"
            onClick={onExitToHome}
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to 123PDFWORLD Home
          </button>
        </div>
      </div>
    );
  }

  if (loadingExam) {
    return (
      <div className="min-h-screen bg-[#EDF2F7] dark:bg-[#0B1120] flex items-center justify-center p-6">
        <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
          Loading proctored exam {examId}...
        </div>
      </div>
    );
  }

  if (loadError || !exam) {
    return (
      <div className="min-h-screen bg-[#EDF2F7] dark:bg-[#0B1120] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-amber-600 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">Examination Unavailable</h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {loadError || 'This examination link is invalid or no longer active.'}
          </p>
          <button
            type="button"
            onClick={onExitToHome}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-blue-700 text-white text-xs font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to 123PDFWORLD
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // RENDER: SUBMITTED / RESULT VIEW + PRINT-READY HIGHLIGHTED PDF DOWNLOAD
  // =========================================================================
  if (stage === 'submitted' && submission) {
    const isEvaluated = submission.status === 'evaluated' && submission.resultPublished;
    const totalFlags = submission.tabSwitchCount + submission.fullscreenExitCount;

    return (
      <div className="min-h-screen bg-[#EDF2F7] dark:bg-[#0B1120] py-8 px-4">
        <div className="max-w-2xl mx-auto bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-6 py-5 bg-slate-950 text-white flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-blue-300">
                123PDFWORLD Proctored Exam Receipt &middot; {exam.id}
              </div>
              <h1 className="text-lg font-bold mt-0.5">{exam.title}</h1>
              <p className="text-xs text-slate-300 mt-0.5">
                Candidate: {submission.candidateName}
                {submission.rollNumber ? ` (Roll: ${submission.rollNumber})` : ''} · Set {exam.setCode}
              </p>
            </div>
            {isEvaluated ? (
              <div className="px-4 py-2.5 rounded-xl bg-emerald-600/25 border border-emerald-400/50 text-right">
                <div className="font-mono text-[10px] uppercase text-emerald-200">Score Achieved</div>
                <div className="text-xl font-extrabold text-white tabular-nums">
                  {submission.finalScore} / {submission.maxScore}
                </div>
                <div className="text-[11px] font-semibold text-emerald-200 tabular-nums">
                  {submission.percentage.toFixed(1)}%
                </div>
              </div>
            ) : (
              <div className="px-4 py-2.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-right">
                <div className="font-mono text-[10px] uppercase text-amber-200">Evaluation Status</div>
                <div className="text-sm font-bold text-amber-100">Pending Examiner</div>
              </div>
            )}
          </div>

          <div className="p-6 space-y-5">
            {submission.autoSubmittedReason && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {submission.autoSubmittedReason}
              </div>
            )}

            {isEvaluated ? (
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                  <div className="text-[10.5px] font-semibold text-emerald-800 dark:text-emerald-300 uppercase">
                    Correct
                  </div>
                  <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
                    {submission.correctCount}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800">
                  <div className="text-[10.5px] font-semibold text-rose-800 dark:text-rose-300 uppercase">
                    Wrong
                  </div>
                  <div className="text-2xl font-bold text-rose-700 dark:text-rose-400 tabular-nums mt-0.5">
                    {submission.wrongCount}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <div className="text-[10.5px] font-semibold text-slate-600 dark:text-slate-400 uppercase">
                    Unattempted
                  </div>
                  <div className="text-2xl font-bold text-slate-800 dark:text-slate-200 tabular-nums mt-0.5">
                    {submission.unattemptedCount}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 space-y-2">
                <div className="text-xs font-bold text-blue-950 dark:text-blue-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  Your answers have been securely submitted!
                </div>
                <p className="text-xs text-blue-900/80 dark:text-blue-300/80 leading-relaxed">
                  This examination is configured for <strong>Examiner Evaluation</strong>. Once your examiner evaluates your submission, refresh this page to view your score and download your evaluated PDF with score visible.
                </p>
                <button
                  type="button"
                  onClick={() => void handleRefreshEvaluationStatus()}
                  disabled={refreshingResult}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-blue-300 dark:border-blue-700 text-blue-800 dark:text-blue-200 text-xs font-semibold hover:bg-blue-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshingResult ? 'animate-spin' : ''}`} />
                  Check Evaluation Status
                </button>
              </div>
            )}

            {/* Proctoring Summary */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="text-slate-700 dark:text-slate-300">
                Camera Proctoring: <strong>{submission.cameraEnabled ? 'Verified Active' : 'Not Used'}</strong>
              </div>
              <div
                className={
                  totalFlags > 0
                    ? 'font-semibold text-rose-600 dark:text-rose-400'
                    : 'font-semibold text-emerald-700 dark:text-emerald-400'
                }
              >
                Screen-Switch / Fullscreen Violations: {totalFlags}
              </div>
            </div>

            {/* Print-Ready PDF Download */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={onExitToHome}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to 123PDFWORLD
              </button>

              <button
                type="button"
                disabled={pdfBusy}
                onClick={() => void handleDownloadMyPdf()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold shadow-sm"
              >
                {pdfBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                {isEvaluated
                  ? 'Download Print-Ready Evaluated PDF (Score + Highlighted Answers)'
                  : 'Download Print-Ready Response PDF (Highlighted Answers)'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // RENDER: PRE-EXAM PROCTORING CHECKLIST & CAMERA VERIFICATION
  // =========================================================================
  if (stage === 'setup') {
    if (!exam.isActive) {
      return (
        <div className="min-h-screen bg-[#EDF2F7] dark:bg-[#0B1120] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center space-y-3">
            <Lock className="w-9 h-9 text-amber-600 mx-auto" />
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">{exam.title}</h1>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              This examination has been closed by the examiner and is no longer accepting new submissions.
            </p>
            <button
              type="button"
              onClick={onExitToHome}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Return to Home
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#EDF2F7] dark:bg-[#0B1120] py-8 px-4">
        <div className="max-w-3xl mx-auto bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-6 py-5 bg-slate-950 text-white flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-blue-300">
                123PDFWORLD Proctored Examination &middot; Set {exam.setCode}
              </div>
              <h1 className="text-xl font-bold mt-0.5">{exam.title}</h1>
              <p className="text-xs text-slate-300 mt-1">
                {exam.questionCount} Questions · {exam.durationMinutes} Minutes ·{' '}
                {exam.weightedScoring
                  ? 'Weighted Option Marks'
                  : `+${exam.marksPerCorrect} / -${exam.negativeMarks} Marking`}{' '}
                · {exam.resultMode === 'direct' ? 'Instant Score on Submit' : 'Examiner Evaluation'}
              </p>
            </div>
            <button
              type="button"
              onClick={onExitToHome}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Exit
            </button>
          </div>

          <div className="p-6 space-y-5">
            {exam.instructions && (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                <strong className="text-slate-900 dark:text-white">Instructions: </strong>
                {exam.instructions}
              </div>
            )}

            {/* Candidate Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Candidate Full Name
                </label>
                <input
                  type="text"
                  required
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Roll Number / Registration ID
                </label>
                <input
                  type="text"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  placeholder="e.g. 2026-CS-042"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Proctoring Verification Box */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Camera Verification */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/70 dark:bg-slate-900/50">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-blue-600" />
                    Examinee Camera Check
                  </span>
                  <span
                    className={`font-mono text-[10px] font-semibold uppercase ${
                      cameraReady
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : exam.requireCamera
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-slate-500'
                    }`}
                  >
                    {cameraReady ? 'Camera Active' : exam.requireCamera ? 'Required' : 'Optional'}
                  </span>
                </div>

                <div className="aspect-video w-full rounded-lg overflow-hidden bg-slate-900 border border-slate-700 flex items-center justify-center relative">
                  {cameraReady ? (
                    <video
                      ref={previewVideoRef}
                      autoPlay
                      muted
                      playsInline
                      className="w-full h-full object-cover scale-x-[-1]"
                    />
                  ) : (
                    <div className="text-center p-4 text-slate-400 text-xs space-y-1.5">
                      <Camera className="w-7 h-7 mx-auto opacity-60" />
                      <div>Click below to turn on your live proctoring camera.</div>
                    </div>
                  )}
                </div>

                {cameraError && (
                  <div className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                    {cameraError}
                  </div>
                )}

                {!cameraReady && (
                  <button
                    type="button"
                    disabled={requestingCam}
                    onClick={() => void handleEnableCamera()}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold"
                  >
                    {requestingCam ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Camera className="w-3.5 h-3.5" />
                    )}
                    {requestingCam ? 'Requesting Camera...' : 'Enable Camera & Verify'}
                  </button>
                )}
              </div>

              {/* Screen-Switch Lockdown Rules */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/70 dark:bg-slate-900/50 flex flex-col justify-between">
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <MonitorOff className="w-4 h-4 text-rose-600" />
                    Screen-Switch Lockdown Rules
                  </div>
                  <ul className="space-y-1.5 text-[11.5px] text-slate-600 dark:text-slate-300 list-disc pl-4">
                    <li>
                      Clicking <strong>Start Proctored Exam</strong> locks your browser into{' '}
                      <strong>Fullscreen Mode</strong>.
                    </li>
                    <li>
                      Switching browser tabs, minimizing, or switching applications is{' '}
                      <strong>disabled &amp; immediately logged</strong>.
                    </li>
                    <li>
                      Right-click, Copy/Paste, Print, and Developer Tools shortcuts are blocked during the exam.
                    </li>
                    {exam.maxViolations > 0 && (
                      <li className="text-rose-700 dark:text-rose-300 font-semibold">
                        Reaching {exam.maxViolations} screen-switch violation
                        {exam.maxViolations === 1 ? '' : 's'} will automatically submit your exam.
                      </li>
                    )}
                  </ul>
                </div>

                <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300">
                  Signed in as <strong>{authUser.email}</strong> (1 submission permitted per account).
                </div>
              </div>
            </div>

            {submitError && (
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                {submitError}
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                disabled={(exam.requireCamera && !cameraReady) || !candidateName.trim()}
                onClick={() => void handleStartExam()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-bold shadow-sm"
              >
                <ShieldCheck className="w-4 h-4" />
                Enter Fullscreen &amp; Start Proctored Exam
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // RENDER: ACTIVE PROCTORED EXAM ROOM (FULLSCREEN + CAMERA + ANTI-SWITCH)
  // =========================================================================
  const totalFlags = tabSwitchCount + fullscreenExitCount;

  return (
    <div className="min-h-screen bg-[#F1F5F9] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 select-none flex flex-col">
      {/* Blocking Screen-Switch Lockdown Overlay */}
      {lockOverlayReason && (
        <div className="fixed inset-0 z-[10000] bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white dark:bg-[#111827] border-2 border-rose-500 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
            <ShieldAlert className="w-12 h-12 text-rose-600 mx-auto" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Screen Switching is Disabled
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Violation recorded: <strong>{lockOverlayReason}</strong>
              <br />
              Total violations: <strong className="text-rose-600">{totalFlags}</strong>
              {exam.maxViolations > 0 ? ` / ${exam.maxViolations} (auto-submit at limit)` : ''}.
            </p>
            <button
              type="button"
              onClick={() => void handleReenterFullscreen()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold"
            >
              <Maximize2 className="w-4 h-4" />
              Return to Fullscreen &amp; Resume Exam
            </button>
          </div>
        </div>
      )}

      {/* Proctored Sticky Header */}
      <header className="sticky top-0 z-40 bg-slate-950 text-white border-b border-slate-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-bold truncate">{exam.title}</div>
          <div className="text-[11px] text-slate-300 truncate">
            {candidateName} {rollNumber ? `· ${rollNumber}` : ''} · Set {exam.setCode} · Answered {answeredCount}/{exam.questionCount}
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {exam.lockScreenSwitch && (
            <div
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold tabular-nums ${
                totalFlags > 0
                  ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                  : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
              }`}
            >
              Flags: {totalFlags}
              {exam.maxViolations > 0 ? `/${exam.maxViolations}` : ''}
            </div>
          )}

          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono text-sm font-bold tabular-nums ${
              secondsLeft <= 300
                ? 'bg-rose-600 text-white'
                : 'bg-slate-800 text-emerald-300 border border-slate-700'
            }`}
          >
            <Clock className="w-4 h-4" />
            {formatCountdown(secondsLeft)}
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => void performSubmit()}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold"
          >
            {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Award className="w-3.5 h-3.5" />}
            {submitting ? 'Submitting...' : 'Submit Exam'}
          </button>
        </div>
      </header>

      {/* Main Question Sheet + Navigator Palette */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 pb-36">
        <div className="lg:col-span-9 space-y-2.5">
          {submitError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 text-xs text-rose-700 dark:text-rose-300">
              {submitError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {questionNumbers.map((qNum) => {
              const qKey = `Q${qNum}`;
              const selected = answers[qKey] || [];
              const isFlagged = Boolean(flagged[qKey]);
              const promptText = exam.questionPrompts?.[qKey];

              return (
                <div
                  key={qKey}
                  id={`proctor-q-${qNum}`}
                  className={`p-3.5 rounded-xl border transition-colors ${
                    selected.length > 0
                      ? 'border-blue-300 dark:border-blue-800 bg-blue-50/40 dark:bg-blue-950/20'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                      <span className="font-mono text-blue-700 dark:text-blue-400 mr-1.5">Q{qNum}.</span>
                      {promptText || `Question ${qNum}`}
                    </div>
                    <button
                      type="button"
                      onClick={() => setFlagged((prev) => ({ ...prev, [qKey]: !prev[qKey] }))}
                      title="Mark for review"
                      className={`p-1 rounded-md shrink-0 ${
                        isFlagged
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
                          : 'text-slate-400 hover:text-amber-600'
                      }`}
                    >
                      <Flag className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {exam.options.map((opt) => {
                      const active = selected.includes(opt);
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleSelectOption(qKey, opt)}
                          className={`min-w-[36px] h-9 px-2.5 rounded-full text-xs font-bold border transition-all ${
                            active
                              ? 'bg-blue-700 border-blue-700 text-white shadow-xs scale-[1.03]'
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
        </div>

        {/* Side Question Navigator Palette */}
        <aside className="lg:col-span-3 space-y-3">
          <div className="sticky top-16 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 space-y-3">
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              Question Palette
            </div>
            <div className="grid grid-cols-5 gap-1.5 max-h-[45vh] overflow-y-auto pr-1">
              {questionNumbers.map((qNum) => {
                const qKey = `Q${qNum}`;
                const isAns = (answers[qKey] || []).length > 0;
                const isFlag = Boolean(flagged[qKey]);
                return (
                  <button
                    key={qKey}
                    type="button"
                    onClick={() => {
                      document
                        .getElementById(`proctor-q-${qNum}`)
                        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className={`h-8 rounded-md text-[11px] font-bold tabular-nums border ${
                      isFlag
                        ? 'bg-amber-500 border-amber-600 text-white'
                        : isAns
                          ? 'bg-emerald-600 border-emerald-700 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {qNum}
                  </button>
                );
              })}
            </div>
            <div className="text-[10.5px] text-slate-500 dark:text-slate-400 space-y-1 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span>Answered</span>
                <strong className="text-emerald-700 dark:text-emerald-400 tabular-nums">{answeredCount}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span>Unanswered</span>
                <strong className="tabular-nums">{exam.questionCount - answeredCount}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span>Marked for Review</span>
                <strong className="text-amber-600 tabular-nums">
                  {Object.values(flagged).filter(Boolean).length}
                </strong>
              </div>
            </div>
            {violationLog.length > 0 && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-[10px] text-rose-600 dark:text-rose-400">
                Latest flag: {violationLog[violationLog.length - 1]}
              </div>
            )}
          </div>
        </aside>
      </main>

      {/* Floating Live Proctoring Camera Monitor */}
      {cameraReady && (
        <div className="fixed bottom-4 right-4 z-50 w-44 sm:w-52 rounded-xl overflow-hidden border-2 border-emerald-500 bg-slate-950 shadow-2xl">
          <video
            ref={liveVideoRef}
            autoPlay
            muted
            playsInline
            className="w-full aspect-video object-cover scale-x-[-1]"
          />
          <div className="px-2 py-1 bg-slate-950/90 text-[10px] font-mono font-semibold text-emerald-300 flex items-center justify-between">
            <span className="inline-flex items-center gap-1">
              <Camera className="w-3 h-3" />
              PROCTOR CAM
            </span>
            <span>LIVE</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProctoredExamRoom;
