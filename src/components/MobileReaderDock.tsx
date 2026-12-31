import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Edit3,
  Headphones,
  Highlighter,
  Languages,
  Lock,
  MessageSquarePlus,
  Moon,
  MousePointer,
  Music,
  PanelLeftOpen,
  Pause,
  Pencil,
  Play,
  Printer,
  Redo2,
  Repeat,
  RotateCw,
  Save,
  ScanText,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Square,
  Type,
  Undo2,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { EditorTool, ReadingTint } from '../types/docflow';
import { getDocFlowNative } from '../types/docflowNative';
import type { OcrLanguageId, OcrLanguageOption } from '../lib/ocrLanguages';
import {
  BOOK_AMBIENCE_OPTIONS,
  getLangDisplayName,
  SING_STYLE_OPTIONS,
  SPEECH_SPEED_OPTIONS,
  type SpeechLangCode,
  type SpeechLangOption,
  type SpeechProgressState,
} from '../lib/speechReader';
import type {
  BookAmbienceType,
  SingMusicStyle,
  SpeechReadingMode,
} from '../lib/speechAudioStudio';
import { MobileReaderAppMenu } from './MobileReaderAppMenu';

export type MobileSheetId = null | 'readAloud' | 'ocr' | 'view' | 'annotate';

export interface MobileReaderTopBarProps {
  title: string;
  currentPage: number;
  numPages: number;
  pdfBytes: Uint8Array;
  activeTool: EditorTool;
  hasUnsavedEdits: boolean;
  showSearchBar: boolean;
  hidden?: boolean;
  onBack: () => void;
  onToggleSearch: () => void;
  onSave: () => void;
  onResetTool: () => void;
  onOpenLocalFile?: () => void;
  onOpenDonate?: () => void;
  onOpenProtectModal?: () => void;
  onOpenSignModal?: (mode: 'draw' | 'certificate') => void;
  onShowToast: (msg: string) => void;
  onOpenPagesSheet: () => void;
}

const TOOL_DISPLAY_LABELS: Partial<Record<EditorTool, string>> = {
  highlight: 'Highlight',
  draw: 'Draw',
  note: 'Sticky Note',
  addText: 'Add Text',
  editText: 'Edit Text',
  signature: 'Signature',
  stamp: 'Stamp',
  shape: 'Shape',
};

export const MobileReaderTopBar: React.FC<MobileReaderTopBarProps> = ({
  title,
  currentPage,
  numPages,
  pdfBytes,
  activeTool,
  hasUnsavedEdits,
  showSearchBar,
  hidden = false,
  onBack,
  onToggleSearch,
  onSave,
  onResetTool,
  onOpenLocalFile,
  onOpenDonate,
  onOpenProtectModal,
  onOpenSignModal,
  onShowToast,
  onOpenPagesSheet,
}) => {
  if (hidden) return null;

  return (
    <div className="w-full max-w-full overflow-x-clip bg-[#0F241D] text-white border-b border-[#1E3D32] h-[52px] px-1.5 flex items-center justify-between gap-1 shrink-0 z-30 select-none">
      {/* Left: Back + Title (strictly truncates, never overlaps right controls) */}
      <div className="flex items-center gap-1 min-w-0 flex-1 overflow-hidden">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Recent PDFs"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-emerald-100 active:bg-[#1A392E] shrink-0"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onOpenPagesSheet}
          className="min-w-0 flex-1 text-left py-1 pr-1 active:opacity-80 overflow-hidden"
        >
          <div className="text-[13px] font-semibold text-white truncate leading-tight">
            {title || 'PDF Document'}
          </div>
          <div className="text-[10px] text-emerald-200/80 font-mono tabular-nums truncate leading-tight mt-0.5">
            Page {currentPage} / {numPages || 1}
          </div>
        </button>
      </div>

      {/* Right: Compact non-overlapping action controls */}
      <div className="flex items-center gap-1 shrink-0">
        {activeTool !== 'select' && (
          <button
            type="button"
            onClick={onResetTool}
            className="inline-flex items-center gap-1 h-8 px-2 max-w-[88px] rounded-lg bg-amber-400 text-slate-950 text-[11px] font-bold shrink-0"
          >
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{TOOL_DISPLAY_LABELS[activeTool] || 'Done'}</span>
          </button>
        )}

        {hasUnsavedEdits && (
          <button
            type="button"
            onClick={onSave}
            aria-label="Save PDF changes"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-emerald-300 active:bg-[#1A392E] shrink-0"
          >
            <Save className="w-4 h-4" />
          </button>
        )}

        {activeTool === 'select' && (
          <button
            type="button"
            onClick={onToggleSearch}
            aria-label="Search in PDF"
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
              showSearchBar ? 'bg-[#0F766E] text-white' : 'text-emerald-100 active:bg-[#1A392E]'
            }`}
          >
            <Search className="w-4 h-4" />
          </button>
        )}

        <MobileReaderAppMenu
          activeDocTitle={title}
          activePdfBytes={pdfBytes}
          onOpenLocalFile={onOpenLocalFile}
          onOpenDonate={onOpenDonate}
          onOpenProtectModal={onOpenProtectModal}
          onOpenSignModal={onOpenSignModal}
          onShowToast={onShowToast}
          variant="dark"
        />
      </div>
    </div>
  );
};

export interface MobileReaderBottomDockProps {
  activeSheet: MobileSheetId;
  setActiveSheet: (sheet: MobileSheetId) => void;
  hidden?: boolean;
  // Navigation & View
  currentPage: number;
  numPages: number;
  zoomPct: number;
  tint: ReadingTint;
  flipBookMode: boolean;
  onJumpPage: (page: number) => void;
  onZoomChange: (nextZoom: number) => void;
  onTintChange: (nextTint: ReadingTint) => void;
  onToggleFlipBook: () => void;
  onRotatePage: () => void;
  onOpenSidebar: () => void;
  onPrint: () => void;
  onSave: () => void;
  // Read Aloud
  isReadingAloud: boolean;
  speechState: SpeechProgressState;
  speechOcrBusy: boolean;
  speechLang: SpeechLangCode;
  speechRate: number;
  readingMode: SpeechReadingMode;
  singStyle: SingMusicStyle;
  bookAmbience: BookAmbienceType;
  continuousBookMode: boolean;
  sleepTimerMins: 0 | 15 | 30 | 60;
  sleepRemainingSec: number;
  visibleSpeechLangs: { indian: SpeechLangOption[]; world: SpeechLangOption[] };
  onStartRead: (opts?: { forceOcr?: boolean; langOverride?: SpeechLangCode }) => void;
  onPauseRead: () => void;
  onResumeRead: () => void;
  onStopRead: () => void;
  onSpeechLangChange: (lang: SpeechLangCode) => void;
  onSpeechRateChange: (rate: number) => void;
  onReadingModeChange: (mode: SpeechReadingMode) => void;
  onSingStyleChange: (style: SingMusicStyle) => void;
  onBookAmbienceChange: (ambience: BookAmbienceType) => void;
  onToggleContinuousBook: () => void;
  onSleepTimerChange: (mins: 0 | 15 | 30 | 60) => void;
  // OCR
  ocrLang: OcrLanguageId;
  visibleOcrLangs: { indian: OcrLanguageOption[]; world: OcrLanguageOption[] };
  mobileOcrBusy: boolean;
  mobileOcrText: string;
  mobileOcrError: string;
  onOcrLangChange: (lang: OcrLanguageId) => void;
  onRunMobileOcrPage: () => void;
  onOcrAndReadPage: () => void;
  // Annotate & Tools
  activeTool: EditorTool;
  canUndo: boolean;
  canRedo: boolean;
  hasUnsavedEdits: boolean;
  onSelectTool: (tool: EditorTool) => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenSignModal: (mode: 'draw' | 'certificate') => void;
  onOpenLockModal: () => void;
  // Translate
  showTranslateBar: boolean;
  onToggleTranslate: () => void;
  onShowToast: (msg: string) => void;
}

export const MobileReaderBottomDock: React.FC<MobileReaderBottomDockProps> = ({
  activeSheet,
  setActiveSheet,
  hidden = false,
  currentPage,
  numPages,
  zoomPct,
  tint,
  flipBookMode,
  onJumpPage,
  onZoomChange,
  onTintChange,
  onToggleFlipBook,
  onRotatePage,
  onOpenSidebar,
  onPrint,
  onSave,
  isReadingAloud,
  speechState,
  speechOcrBusy,
  speechLang,
  speechRate,
  readingMode,
  singStyle,
  bookAmbience,
  continuousBookMode,
  sleepTimerMins,
  sleepRemainingSec,
  visibleSpeechLangs,
  onStartRead,
  onPauseRead,
  onResumeRead,
  onStopRead,
  onSpeechLangChange,
  onSpeechRateChange,
  onReadingModeChange,
  onSingStyleChange,
  onBookAmbienceChange,
  onToggleContinuousBook,
  onSleepTimerChange,
  ocrLang,
  visibleOcrLangs,
  mobileOcrBusy,
  mobileOcrText,
  mobileOcrError,
  onOcrLangChange,
  onRunMobileOcrPage,
  onOcrAndReadPage,
  activeTool,
  canUndo,
  canRedo,
  hasUnsavedEdits,
  onSelectTool,
  onUndo,
  onRedo,
  onOpenSignModal,
  onOpenLockModal,
  showTranslateBar,
  onToggleTranslate,
  onShowToast,
}) => {
  const [copiedOcr, setCopiedOcr] = useState(false);
  const nativeBridge = getDocFlowNative();
  const isNativeAndroid = nativeBridge?.platform === 'android';

  const cycleSpeed = () => {
    const idx = SPEECH_SPEED_OPTIONS.indexOf(speechRate as (typeof SPEECH_SPEED_OPTIONS)[number]);
    const next = SPEECH_SPEED_OPTIONS[(idx + 1) % SPEECH_SPEED_OPTIONS.length];
    onSpeechRateChange(next);
  };

  const handleCopyOcrText = async () => {
    if (!mobileOcrText.trim()) return;
    try {
      await navigator.clipboard.writeText(mobileOcrText);
      setCopiedOcr(true);
      onShowToast('OCR text copied to clipboard');
      setTimeout(() => setCopiedOcr(false), 1800);
    } catch {
      onShowToast('Unable to copy text');
    }
  };

  const toggleSheet = (id: Exclude<MobileSheetId, null>) => {
    setActiveSheet(activeSheet === id ? null : id);
  };

  const chooseToolAndClose = (tool: EditorTool) => {
    onSelectTool(tool);
    setActiveSheet(null);
  };

  return (
    <>
      {/* Backdrop for active bottom sheet */}
      {activeSheet !== null && (
        <div
          onClick={() => setActiveSheet(null)}
          className="fixed inset-0 bg-slate-950/45 z-40 transition-opacity"
          aria-hidden="true"
        />
      )}

      {/* Active Slide-Up Bottom Sheet */}
      {activeSheet !== null && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-x-0 bottom-[56px] z-50 bg-white rounded-t-2xl shadow-2xl border-t border-slate-200 max-h-[72dvh] flex flex-col overflow-hidden"
        >
          {/* Sheet Drag Handle + Header */}
          <div className="pt-2 pb-2.5 px-4 border-b border-slate-100 shrink-0">
            <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto mb-2.5" />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {activeSheet === 'readAloud' && <Volume2 className="w-4 h-4 text-blue-600" />}
                {activeSheet === 'ocr' && <ScanText className="w-4 h-4 text-indigo-600" />}
                {activeSheet === 'view' && <SlidersHorizontal className="w-4 h-4 text-slate-700" />}
                {activeSheet === 'annotate' && <Highlighter className="w-4 h-4 text-amber-600" />}
                <h2 className="text-sm font-bold text-slate-900">
                  {activeSheet === 'readAloud'
                    ? 'Read Aloud'
                    : activeSheet === 'ocr'
                      ? 'OCR Text Scanner'
                      : activeSheet === 'view'
                        ? 'Pages & Display'
                        : 'Annotate & Sign'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveSheet(null)}
                aria-label="Close panel"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 active:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Sheet Scrollable Content */}
          <div className="overflow-y-auto px-4 py-3.5 space-y-4">
            {/* ==================== READ ALOUD SHEET ==================== */}
            {activeSheet === 'readAloud' && (
              <>
                {/* Primary Play / Pause / Stop Row */}
                <div className="flex items-center gap-2">
                  {speechState.status === 'speaking' ? (
                    <button
                      type="button"
                      onClick={onPauseRead}
                      className="flex-1 h-12 rounded-xl bg-blue-600 active:bg-blue-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-xs"
                    >
                      <Pause className="w-5 h-5" />
                      <span>Pause Reading</span>
                    </button>
                  ) : speechState.status === 'paused' ? (
                    <button
                      type="button"
                      onClick={onResumeRead}
                      className="flex-1 h-12 rounded-xl bg-blue-600 active:bg-blue-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-xs"
                    >
                      <Play className="w-5 h-5" />
                      <span>Resume Reading</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onStartRead()}
                      disabled={speechOcrBusy}
                      className="flex-1 h-12 rounded-xl bg-blue-600 active:bg-blue-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-xs disabled:opacity-55"
                    >
                      <Play className="w-5 h-5" />
                      <span>
                        {speechOcrBusy
                          ? 'Scanning page text...'
                          : readingMode === 'sing'
                            ? `Sing Page ${currentPage}`
                            : readingMode === 'audiobook'
                              ? `Listen to Page ${currentPage}`
                              : `Read Page ${currentPage}`}
                      </span>
                    </button>
                  )}

                  {isReadingAloud && (
                    <button
                      type="button"
                      onClick={onStopRead}
                      aria-label="Stop reading"
                      className="w-12 h-12 rounded-xl border border-slate-300 bg-slate-50 active:bg-slate-200 text-slate-800 inline-flex items-center justify-center shrink-0"
                    >
                      <Square className="w-4 h-4 fill-current" />
                    </button>
                  )}
                </div>

                {/* Live Active Voice Info */}
                {isReadingAloud && (
                  <div className="rounded-xl bg-blue-50 border border-blue-200 px-3 py-2 flex items-center justify-between gap-2 text-xs text-blue-950">
                    <span className="font-medium truncate">
                      {speechState.activeVoiceName ||
                        getLangDisplayName(speechState.activeLang || 'en-IN')}
                    </span>
                    {speechState.totalChunks > 0 && (
                      <span className="font-mono tabular-nums text-blue-700 font-semibold shrink-0">
                        {Math.min(speechState.chunkIndex + 1, speechState.totalChunks)} /{' '}
                        {speechState.totalChunks}
                      </span>
                    )}
                  </div>
                )}

                {speechState.warning && (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs text-amber-950 leading-relaxed">
                    {speechState.warning}
                  </div>
                )}

                {/* Language Selector */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="mobile-speech-lang"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Document Language
                  </label>
                  <select
                    id="mobile-speech-lang"
                    value={speechLang}
                    onChange={(e) => onSpeechLangChange(e.target.value as SpeechLangCode)}
                    className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-300 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
                  >
                    <optgroup label="Indian Languages (Offline & Online)">
                      {visibleSpeechLangs.indian.map((opt) => (
                        <option key={opt.code} value={opt.code}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                    {visibleSpeechLangs.world.length > 0 && (
                      <optgroup label="World Languages">
                        {visibleSpeechLangs.world.map((opt) => (
                          <option key={opt.code} value={opt.code}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </div>

                {/* Reading Style (Read | Audiobook | Sing) */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-700">Reading Mode</span>
                  <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
                    {(
                      [
                        { id: 'standard', label: 'Read', icon: Volume2, active: 'bg-blue-600 text-white' },
                        { id: 'audiobook', label: 'Audiobook', icon: Headphones, active: 'bg-amber-600 text-white' },
                        { id: 'sing', label: 'Sing', icon: Music, active: 'bg-fuchsia-600 text-white' },
                      ] as const
                    ).map((m) => {
                      const Icon = m.icon;
                      const isSel = readingMode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => onReadingModeChange(m.id)}
                          className={`h-10 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                            isSel ? `${m.active} shadow-2xs` : 'text-slate-700'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Speed Selector */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-700">
                    Voice Speed ({speechRate}x)
                  </span>
                  <div className="grid grid-cols-5 gap-1.5">
                    {SPEECH_SPEED_OPTIONS.filter((s) => s >= 0.75 && s <= 2.0)
                      .slice(0, 5)
                      .map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => onSpeechRateChange(spd)}
                          className={`h-10 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                            speechRate === spd
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200 active:bg-slate-100'
                          }`}
                        >
                          {spd}x
                        </button>
                      ))}
                  </div>
                </div>

                {/* Audiobook / Sing Mode Extras */}
                {readingMode === 'audiobook' && (
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-slate-700">Ambience</label>
                      <select
                        value={bookAmbience}
                        onChange={(e) => onBookAmbienceChange(e.target.value as BookAmbienceType)}
                        className="w-full h-10 px-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs font-medium text-amber-950"
                      >
                        {BOOK_AMBIENCE_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.shortLabel}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-slate-700">Sleep Timer</label>
                      <select
                        value={sleepTimerMins}
                        onChange={(e) =>
                          onSleepTimerChange(Number(e.target.value) as 0 | 15 | 30 | 60)
                        }
                        className="w-full h-10 px-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs font-medium text-amber-950"
                      >
                        <option value={0}>Off</option>
                        <option value={15}>
                          {sleepTimerMins === 15 && sleepRemainingSec > 0
                            ? `${Math.ceil(sleepRemainingSec / 60)}m left`
                            : '15 min'}
                        </option>
                        <option value={30}>
                          {sleepTimerMins === 30 && sleepRemainingSec > 0
                            ? `${Math.ceil(sleepRemainingSec / 60)}m left`
                            : '30 min'}
                        </option>
                        <option value={60}>
                          {sleepTimerMins === 60 && sleepRemainingSec > 0
                            ? `${Math.ceil(sleepRemainingSec / 60)}m left`
                            : '60 min'}
                        </option>
                      </select>
                    </div>
                  </div>
                )}

                {readingMode === 'sing' && (
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">Music Style</label>
                    <select
                      value={singStyle}
                      onChange={(e) => onSingStyleChange(e.target.value as SingMusicStyle)}
                      className="w-full h-10 px-3 rounded-xl bg-fuchsia-50 border border-fuchsia-200 text-xs font-medium text-fuchsia-950"
                    >
                      {SING_STYLE_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Secondary Actions: Auto-Turn Pages, Force OCR Read, Android Voice Data */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {numPages > 1 && (
                    <button
                      type="button"
                      onClick={onToggleContinuousBook}
                      className={`h-10 px-3 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 ${
                        continuousBookMode
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      <Repeat className="w-3.5 h-3.5" />
                      <span>Auto-Next Page: {continuousBookMode ? 'On' : 'Off'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onStartRead({ forceOcr: true })}
                    disabled={speechOcrBusy}
                    className="h-10 px-3 rounded-xl text-xs font-semibold border border-indigo-200 bg-indigo-50 text-indigo-800 inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Scanned PDF? OCR &amp; Read</span>
                  </button>

                  {isNativeAndroid && nativeBridge?.openTtsSettings && (
                    <button
                      type="button"
                      onClick={() => void nativeBridge.openTtsSettings?.()}
                      className="h-10 px-3 rounded-xl text-xs font-semibold border border-slate-200 bg-slate-50 text-slate-700 inline-flex items-center gap-1.5"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      <span>Android Voice Packs</span>
                    </button>
                  )}
                </div>
              </>
            )}

            {/* ==================== OCR SCANNER SHEET ==================== */}
            {activeSheet === 'ocr' && (
              <>
                <div className="space-y-1.5">
                  <label
                    htmlFor="mobile-ocr-lang"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    OCR Recognition Language
                  </label>
                  <select
                    id="mobile-ocr-lang"
                    value={ocrLang}
                    onChange={(e) => onOcrLangChange(e.target.value as OcrLanguageId)}
                    className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-300 text-sm font-medium text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
                  >
                    <optgroup label="Indian Languages (100% Offline Ready)">
                      {visibleOcrLangs.indian.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                    {visibleOcrLangs.world.length > 0 && (
                      <optgroup label="World Languages (Online)">
                        {visibleOcrLangs.world.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                  <p className="text-[11px] text-slate-500">
                    Tip: Select the exact script (e.g. Telugu, Hindi, Tamil) for fastest and most accurate OCR.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onRunMobileOcrPage}
                    disabled={mobileOcrBusy || speechOcrBusy}
                    className="h-12 rounded-xl bg-indigo-600 active:bg-indigo-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-xs disabled:opacity-55"
                  >
                    <ScanText className="w-4 h-4" />
                    <span>{mobileOcrBusy ? 'Scanning...' : `OCR Page ${currentPage}`}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOcrAndReadPage}
                    disabled={mobileOcrBusy || speechOcrBusy}
                    className="h-12 rounded-xl bg-blue-600 active:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-xs disabled:opacity-55"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>{speechOcrBusy ? 'Scanning...' : 'OCR & Read Aloud'}</span>
                  </button>
                </div>

                {mobileOcrError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2.5 text-xs text-rose-900">
                    {mobileOcrError}
                  </div>
                )}

                {mobileOcrText && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        Extracted Text (Page {currentPage})
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopyOcrText()}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 active:bg-slate-200 text-xs font-semibold text-slate-800"
                      >
                        {copiedOcr ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedOcr ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800 leading-relaxed max-h-44 overflow-y-auto whitespace-pre-wrap select-text">
                      {mobileOcrText}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* ==================== PAGES & VIEW SHEET ==================== */}
            {activeSheet === 'view' && (
              <>
                {/* Page Jump Slider */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>Jump to Page</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      {currentPage} / {numPages || 1}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onJumpPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage <= 1}
                      aria-label="Previous page"
                      className="w-11 h-11 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-800 disabled:opacity-35 shrink-0"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <input
                      type="range"
                      min={1}
                      max={Math.max(1, numPages)}
                      value={currentPage}
                      onChange={(e) => onJumpPage(Number(e.target.value))}
                      aria-label="Page slider"
                      className="flex-1 accent-blue-600 h-2"
                    />
                    <button
                      type="button"
                      onClick={() => onJumpPage(Math.min(numPages || 1, currentPage + 1))}
                      disabled={currentPage >= numPages}
                      aria-label="Next page"
                      className="w-11 h-11 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-800 disabled:opacity-35 shrink-0"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Zoom Controls */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-700">Zoom ({zoomPct}%)</span>
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => onZoomChange(Math.max(50, zoomPct - 25))}
                      disabled={zoomPct <= 50}
                      className="h-11 rounded-xl border border-slate-200 bg-slate-50 active:bg-slate-200 flex items-center justify-center text-slate-800 disabled:opacity-35"
                    >
                      <ZoomOut className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onZoomChange(100)}
                      className="h-11 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
                    >
                      Fit 100%
                    </button>
                    <button
                      type="button"
                      onClick={() => onZoomChange(150)}
                      className="h-11 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
                    >
                      150%
                    </button>
                    <button
                      type="button"
                      onClick={() => onZoomChange(Math.min(500, zoomPct + 25))}
                      disabled={zoomPct >= 500}
                      className="h-11 rounded-xl border border-slate-200 bg-slate-50 active:bg-slate-200 flex items-center justify-center text-slate-800 disabled:opacity-35"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Reading Theme */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-700">Reading Theme</span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'paper', label: 'Paper', cls: 'bg-white text-slate-900 border-slate-300' },
                        { id: 'sepia', label: 'Sepia', cls: 'bg-amber-50 text-amber-950 border-amber-300' },
                        { id: 'night', label: 'Night', cls: 'bg-slate-900 text-slate-100 border-slate-700' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onTintChange(t.id)}
                        className={`h-11 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 ${t.cls} ${
                          tint === t.id ? 'ring-2 ring-blue-600 ring-offset-1' : ''
                        }`}
                      >
                        {t.id === 'night' && <Moon className="w-3.5 h-3.5" />}
                        <span>{t.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Display & Document Actions */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onToggleFlipBook();
                      setActiveSheet(null);
                    }}
                    className={`h-11 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 ${
                      flipBookMode
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-800 border-slate-200'
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>{flipBookMode ? 'Exit Flipbook' : '3D Flipbook'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onRotatePage}
                    className="h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-2"
                  >
                    <RotateCw className="w-4 h-4" />
                    <span>Rotate Page</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenSidebar();
                      setActiveSheet(null);
                    }}
                    className="h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-2"
                  >
                    <PanelLeftOpen className="w-4 h-4" />
                    <span>Thumbnails</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onPrint();
                      setActiveSheet(null);
                    }}
                    className="h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-2"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print PDF</span>
                  </button>
                </div>
              </>
            )}

            {/* ==================== TOOLS: ANNOTATE, SIGN & PROTECT SHEET (SORTED BY FEATURE) ==================== */}
            {activeSheet === 'annotate' && (
              <div className="space-y-4 w-full max-w-full overflow-x-hidden">
                {/* 1. Annotate & Edit */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Annotate &amp; Edit
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { tool: 'select' as EditorTool, label: 'Select / Pan', icon: MousePointer },
                      { tool: 'highlight' as EditorTool, label: 'Highlight', icon: Highlighter },
                      { tool: 'draw' as EditorTool, label: 'Freehand Draw', icon: Pencil },
                      { tool: 'note' as EditorTool, label: 'Sticky Note', icon: MessageSquarePlus },
                      { tool: 'addText' as EditorTool, label: 'Add Text', icon: Type },
                      { tool: 'editText' as EditorTool, label: 'Edit Text', icon: Edit3 },
                    ].map((item) => {
                      const Icon = item.icon;
                      const active = activeTool === item.tool;
                      return (
                        <button
                          key={item.tool}
                          type="button"
                          onClick={() => chooseToolAndClose(item.tool)}
                          className={`h-11 px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 min-w-0 ${
                            active
                              ? 'bg-[#0F766E] text-white border-[#0F766E]'
                              : 'bg-slate-50 text-slate-800 border-slate-200 active:bg-slate-100'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Sign & Security */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Sign &amp; Security
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSheet(null);
                        onOpenSignModal('draw');
                      }}
                      className="h-11 px-2.5 rounded-xl border border-slate-200 bg-slate-50 active:bg-slate-100 text-xs font-semibold text-slate-800 inline-flex items-center gap-2 min-w-0"
                    >
                      <Pencil className="w-4 h-4 text-[#0F766E] shrink-0" />
                      <span className="truncate">eSign PDF</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveSheet(null);
                        onOpenSignModal('certificate');
                      }}
                      className="h-11 px-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 active:bg-indigo-100 text-xs font-semibold text-indigo-900 inline-flex items-center gap-2 min-w-0"
                    >
                      <Award className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span className="truncate">DSC / Cert Sign</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveSheet(null);
                        onOpenLockModal();
                      }}
                      className="col-span-2 h-11 px-3 rounded-xl border border-emerald-200 bg-emerald-50 active:bg-emerald-100 text-xs font-semibold text-emerald-950 inline-flex items-center justify-center gap-2 min-w-0"
                    >
                      <Lock className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span className="truncate">Protect PDF &amp; Blockchain Integrity Seal</span>
                    </button>
                  </div>
                </div>

                {/* 3. History & Save (Fixed 3-col grid — never overflows narrow widths) */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    History &amp; Save
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={onUndo}
                      disabled={!canUndo}
                      className="h-11 px-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5 disabled:opacity-35 min-w-0"
                    >
                      <Undo2 className="w-4 h-4 shrink-0" />
                      <span className="truncate">Undo</span>
                    </button>
                    <button
                      type="button"
                      onClick={onRedo}
                      disabled={!canRedo}
                      className="h-11 px-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5 disabled:opacity-35 min-w-0"
                    >
                      <Redo2 className="w-4 h-4 shrink-0" />
                      <span className="truncate">Redo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSave();
                        setActiveSheet(null);
                      }}
                      className={`h-11 px-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 min-w-0 ${
                        hasUnsavedEdits
                          ? 'bg-[#0F766E] text-white'
                          : 'bg-slate-900 text-white'
                      }`}
                    >
                      <Save className="w-4 h-4 shrink-0" />
                      <span className="truncate">Save</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Compact Floating Mini-Player when Read Aloud is active & sheet is closed */}
      {isReadingAloud && activeSheet !== 'readAloud' && (
        <div
          className={`fixed inset-x-2 ${
            hidden ? 'bottom-3' : 'bottom-[64px]'
          } z-40 rounded-2xl bg-slate-900/95 text-white shadow-xl border border-slate-700/80 px-2.5 py-1.5 flex items-center justify-between gap-2`}
        >
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            {speechState.status === 'speaking' ? (
              <button
                type="button"
                onClick={onPauseRead}
                aria-label="Pause reading"
                className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0"
              >
                <Pause className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onResumeRead}
                aria-label="Resume reading"
                className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0"
              >
                <Play className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveSheet('readAloud')}
              className="min-w-0 flex-1 text-left"
            >
              <div className="text-xs font-semibold text-white truncate">
                {speechState.activeVoiceName ||
                  getLangDisplayName(speechState.activeLang || 'en-IN')}
              </div>
              <div className="text-[10px] text-slate-300 font-mono tabular-nums">
                Page {currentPage}
                {speechState.totalChunks > 0
                  ? ` · ${Math.min(speechState.chunkIndex + 1, speechState.totalChunks)}/${speechState.totalChunks}`
                  : ''}
              </div>
            </button>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={cycleSpeed}
              className="h-9 px-2 rounded-lg bg-slate-800 text-[11px] font-mono font-bold text-slate-100"
            >
              {speechRate}x
            </button>
            <button
              type="button"
              onClick={() => setActiveSheet('readAloud')}
              aria-label="Open Read Aloud controls"
              className="w-9 h-9 rounded-lg bg-slate-800 text-slate-200 flex items-center justify-center"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onStopRead}
              aria-label="Stop reading"
              className="w-9 h-9 rounded-lg bg-slate-800 text-rose-300 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Fixed Thumb-Zone Bottom Action Bar (56px, strictly fits width, zero overflow, sorted by workflow) */}
      {!hidden && (
        <nav
          aria-label="PDF Reader tools"
          className="w-full max-w-full overflow-hidden bg-white border-t border-slate-200 h-[56px] px-1 grid grid-cols-5 items-center shrink-0 z-50 select-none"
        >
          {(
            [
              {
                id: 'view' as const,
                label: 'View',
                icon: SlidersHorizontal,
                active: activeSheet === 'view' || flipBookMode,
                onClick: () => toggleSheet('view'),
              },
              {
                id: 'readAloud' as const,
                label: 'Listen',
                icon: Volume2,
                active: activeSheet === 'readAloud' || isReadingAloud,
                onClick: () => toggleSheet('readAloud'),
              },
              {
                id: 'ocr' as const,
                label: 'OCR',
                icon: ScanText,
                active: activeSheet === 'ocr' || mobileOcrBusy,
                onClick: () => toggleSheet('ocr'),
              },
              {
                id: 'annotate' as const,
                label: 'Tools',
                icon: Highlighter,
                active: activeSheet === 'annotate' || activeTool !== 'select',
                onClick: () => toggleSheet('annotate'),
              },
              {
                id: 'translate' as const,
                label: 'Translate',
                icon: Languages,
                active: showTranslateBar,
                onClick: () => {
                  setActiveSheet(null);
                  onToggleTranslate();
                },
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={tab.onClick}
                className={`min-w-0 w-full h-12 px-0.5 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  tab.active ? 'text-[#0F766E]' : 'text-slate-600 active:bg-slate-100'
                }`}
              >
                <Icon className="w-[19px] h-[19px] shrink-0" />
                <span className="text-[10px] font-semibold leading-none truncate max-w-full whitespace-nowrap">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </nav>
      )}
    </>
  );
};
