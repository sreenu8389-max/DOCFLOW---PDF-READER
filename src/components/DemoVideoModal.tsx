import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Download, Film, Play, Volume2, X } from 'lucide-react';
import type { WorkspaceSection } from '../types/docflow';

export interface DemoChapter {
  id: string;
  shortLabel: string;
  title: string;
  startSec: number;
  durationSec: number;
  section?: WorkspaceSection;
}

export const DEMO_VIDEO_URL = '/demo/123pdfworld-complete-demo.mp4';
export const DEMO_CHAPTERS_URL = '/demo/demo-chapters.json';
export const DEMO_VIDEO_FILENAME = '123pdfworld-live-walkthrough.mp4';

const DEFAULT_DEMO_CHAPTERS: DemoChapter[] = [
  {
    id: 'home',
    shortLabel: '1. Home & Sample',
    title: 'Home Dashboard, 1-Click Sample PDF & 5-Star Rating',
    startSec: 0,
    durationSec: 29.72,
    section: 'library',
  },
  {
    id: 'editor',
    shortLabel: '2. Viewer & Edit',
    title: 'Open PDF, Edit Text In-Place, Highlight & E-Sign',
    startSec: 29.72,
    durationSec: 27.66,
    section: 'viewer',
  },
  {
    id: 'voice',
    shortLabel: '3. Read & Sing Aloud',
    title: 'Voice Reader, Audiobook Studio & Sing Aloud Controls',
    startSec: 57.38,
    durationSec: 25.66,
    section: 'viewer',
  },
  {
    id: 'scanner',
    shortLabel: '4. Camera Scanner',
    title: 'Live Camera, USB/Wi-Fi Scanner, Auto-Crop & Editable OCR',
    startSec: 83.04,
    durationSec: 26,
    section: 'scanner',
  },
  {
    id: 'organize',
    shortLabel: '5. Organise & Merge',
    title: 'Merge, Split, Rotate, Reorder & Compress PDFs Locally',
    startSec: 109.05,
    durationSec: 26.11,
    section: 'organizer',
  },
  {
    id: 'tools',
    shortLabel: '6. All PDF Tools',
    title: 'Lock, Watermark, DSC Certificate Sign, Forms & Compare',
    startSec: 135.16,
    durationSec: 25.67,
    section: 'tools',
  },
  {
    id: 'convert',
    shortLabel: '7. OCR & Convert',
    title: 'Convert Scanned Tables to Word, Excel, PPT & 600 DPI Images',
    startSec: 160.83,
    durationSec: 31,
    section: 'ai-studio',
  },
  {
    id: 'apps',
    shortLabel: '8. Themes & Offline Apps',
    title: 'Full-Page Languages, Dark/Light Theme, Offline Apps & Rating',
    startSec: 191.83,
    durationSec: 29.46,
    section: 'downloads',
  },
];

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

interface DemoVideoModalProps {
  open: boolean;
  onClose: () => void;
  onNavigateSection?: (section: WorkspaceSection) => void;
}

export const DemoVideoModal: React.FC<DemoVideoModalProps> = ({
  open,
  onClose,
  onNavigateSection,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [chapters, setChapters] = useState<DemoChapter[]>(DEFAULT_DEMO_CHAPTERS);
  const [totalDuration, setTotalDuration] = useState<number>(221.3);

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch(`${DEMO_CHAPTERS_URL}?v=${Date.now()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || !Array.isArray(data.chapters) || data.chapters.length === 0) return;
        setChapters(data.chapters as DemoChapter[]);
        if (typeof data.totalDurationSec === 'number' && data.totalDurationSec > 0) {
          setTotalDuration(data.totalDurationSec);
        }
      })
      .catch(() => {
        // Keep default chapter map
      });
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open && videoRef.current) {
      videoRef.current.pause();
    }
  }, [open]);

  if (!open) return null;

  const activeChapter =
    chapters.find(
      (ch, idx) =>
        currentTime >= ch.startSec &&
        (idx === chapters.length - 1 || currentTime < chapters[idx + 1].startSec),
    ) || chapters[0];

  const handleJumpChapter = (startSec: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = startSec;
    setCurrentTime(startSec);
    void v.play().catch(() => {});
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-video-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0b1120]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Film className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="demo-video-modal-title"
                className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate"
              >
                123PDFWORLD Step-by-Step Live Walkthrough Demo
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                {formatTime(totalDuration)} Real Screen Tutorial &middot; Every Tab &amp; Feature Demonstrated Live
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={DEMO_VIDEO_URL}
              download={DEMO_VIDEO_FILENAME}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors whitespace-nowrap shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              Download HD MP4
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close demo video"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Video Stage */}
        <div className="bg-black relative aspect-video w-full">
          <video
            ref={videoRef}
            src={DEMO_VIDEO_URL}
            controls
            autoPlay
            playsInline
            preload="metadata"
            onLoadedMetadata={(e) => {
              if (e.currentTarget.duration > 0) {
                setTotalDuration(e.currentTarget.duration);
              }
            }}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            className="w-full h-full object-contain bg-black"
          />
        </div>

        {/* Chapter Jump Strip + Live Tryout CTA */}
        <div className="p-4 sm:p-5 space-y-3 bg-white dark:bg-[#0f172a]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 min-w-0">
              <Volume2 className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" />
              <span className="truncate">Now showing: {activeChapter.title}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {onNavigateSection && activeChapter.section && (
                <button
                  type="button"
                  onClick={() => onNavigateSection(activeChapter.section!)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap shadow-xs"
                >
                  Try This Tab Live
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
              <span className="hidden sm:inline text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                Click any step to jump
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {chapters.map((ch) => {
              const isActive = activeChapter.id === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => handleJumpChapter(ch.startSec)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs font-semibold border transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-400 hover:bg-white dark:bg-white/[0.04] dark:text-slate-200 dark:border-white/10 dark:hover:border-blue-500/40'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Play className="w-3 h-3 shrink-0" />
                    <span className="truncate">{ch.shortLabel}</span>
                  </span>
                  <span
                    className={`text-[10px] font-mono tabular-nums shrink-0 ${
                      isActive ? 'text-blue-100' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {formatTime(ch.startSec)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
