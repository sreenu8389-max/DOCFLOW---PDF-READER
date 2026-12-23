import React, { useEffect, useRef, useState } from 'react';
import { Download, Film, Play, Volume2, X } from 'lucide-react';

export interface DemoChapter {
  id: string;
  shortLabel: string;
  title: string;
  startSec: number;
  durationSec: number;
}

export const DEMO_VIDEO_URL = '/demo/123pdfworld-complete-demo.mp4';
export const DEMO_VIDEO_FILENAME = '123pdfworld-complete-demo.mp4';

const DEMO_CHAPTERS: DemoChapter[] = [
  {
    id: 'intro',
    shortLabel: 'Intro',
    title: '123PDFWORLD — Complete Free PDF Suite',
    startSec: 0,
    durationSec: 14.75,
  },
  {
    id: 'tools',
    shortLabel: '25+ PDF Tools',
    title: 'Merge, Split, Compress, Organize & Office Convert',
    startSec: 14.75,
    durationSec: 18.58,
  },
  {
    id: 'editor',
    shortLabel: 'Edit & DSC Sign',
    title: 'Click-to-Edit Text, Image Crop, Signatures & USB DSC',
    startSec: 33.33,
    durationSec: 17.85,
  },
  {
    id: 'readaloud',
    shortLabel: 'Read Aloud (Live Telugu)',
    title: '22 Indian + 60+ World Languages — Live Telugu Conjuncts',
    startSec: 51.18,
    durationSec: 27.63,
  },
  {
    id: 'audiobook',
    shortLabel: 'Audiobook (Live)',
    title: 'Audible-Style Studio Audiobook Experience',
    startSec: 78.81,
    durationSec: 26.58,
  },
  {
    id: 'singing',
    shortLabel: 'Sing Aloud (Live)',
    title: 'Sing Aloud Musical Mode — Live Vocal Demo',
    startSec: 105.39,
    durationSec: 30.27,
  },
  {
    id: 'offline',
    shortLabel: 'Offline Readers',
    title: 'Windows, Linux/BOSS Air-Gap, Android, Chrome & PWA',
    startSec: 135.66,
    durationSec: 21.5,
  },
  {
    id: 'finale',
    shortLabel: 'Forever Free',
    title: '123pdfworld.com — Forever Free For Everyone',
    startSec: 157.16,
    durationSec: 14.2,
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
}

export const DemoVideoModal: React.FC<DemoVideoModalProps> = ({ open, onClose }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [currentTime, setCurrentTime] = useState(0);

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
    DEMO_CHAPTERS.find(
      (ch, idx) =>
        currentTime >= ch.startSec &&
        (idx === DEMO_CHAPTERS.length - 1 || currentTime < DEMO_CHAPTERS[idx + 1].startSec),
    ) || DEMO_CHAPTERS[0];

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
                123PDFWORLD Complete End-to-End Demo
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                2m 51s HD Walkthrough &middot; Live Telugu Read Aloud, Audiobook &amp; Sing Aloud Demos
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
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            className="w-full h-full object-contain bg-black"
          />
        </div>

        {/* Chapter Jump Strip */}
        <div className="p-4 sm:p-5 space-y-3 bg-white dark:bg-[#0f172a]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <Volume2 className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
              <span>Now playing: {activeChapter.title}</span>
            </div>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              Jump to any chapter below
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {DEMO_CHAPTERS.map((ch) => {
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
