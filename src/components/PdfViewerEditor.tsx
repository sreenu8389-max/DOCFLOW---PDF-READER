import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  AlertTriangle,
  Award,
  Bold,
  Bookmark,
  BookOpen,
  BoxSelect,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudUpload,
  Columns2,
  Copy,
  Crop,
  Download,
  Edit3,
  Eraser,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  FlipHorizontal2,
  FlipVertical2,
  FolderOpen,
  HardDrive,
  Headphones,
  Highlighter,
  ImagePlus,
  Info,
  Italic,
  Languages,
  LayoutGrid,
  Lock,
  Maximize2,
  Menu,
  MessageSquarePlus,
  Minus,
  Moon,
  MousePointer,
  Move,
  Music,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Pencil,
  Play,
  Plus,
  Printer,
  Redo2,
  Repeat,
  RotateCcw,
  RotateCw,
  Save,
  Search,
  Shapes,
  ShieldCheck,
  Sparkles,
  Square,
  Stamp,
  Trash2,
  Type,
  Underline,
  Undo2,
  Unlock,
  Usb,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  DetectedImageRegion,
  DetectedTextRegion,
  DocFlowDocument,
  EditorTool,
  PdfAnnotation,
  Point2D,
  ReadingTint,
  ShapeType,
  StampLabel,
} from '../types/docflow';
import { getDocFlowNative } from '../types/docflowNative';
import {
  computeSafeRenderDpr,
  getBrowserFileHandle,
  getCachedSystemFonts,
  loadLocalSystemFonts,
  releaseCanvasMemory,
  savePdfDirectInBrowser,
  supportsBrowserFileSystemAccess,
  supportsLocalFontAccess,
} from '../lib/pdfBrowserCapabilities';
import { runPdfPreflight, type PdfPreflightReport } from '../lib/pdfPreflight';
import logo123PdfWorld from '../assets/logo-123pdfworld.png';
import {
  computeDifferentialEdit,
  cropImageDataUrl,
  cropRegionFromCanvas,
  destroyPdfProxy,
  detectVisualPhotoRegionsFromCanvas,
  extractEmbeddedDocFlowEdits,
  extractPageImageRegions,
  extractPageSelectableTextAndLinks,
  extractPageTextRegions,
  flattenAnnotationsToPdf,
  loadPdfJsDocument,
  makeRegionEditId,
  mergeDetectedImageRegions,
  mergeEmbeddedEditsIntoRegions,
  renderPdfPageToDataUrl,
  sampleImageRegionsBgFromCanvas,
  sampleRegionColorsFromCanvas,
  transformImageDataUrl,
  triggerDownload,
  type EmbeddedDocFlowEdit,
  type PdfPageLink,
  type SelectableTextSpan,
} from '../lib/pdfEngine';
import { MobileReaderAppMenu } from './MobileReaderAppMenu';
import {
  MobileReaderBottomDock,
  MobileReaderTopBar,
  type MobileSheetId,
} from './MobileReaderDock';
import { PdfFlipBookView } from './PdfFlipBookView';
import {
  PdfAcroFormOverlay,
  extractPageAcroFormWidgets,
  type AcroSignaturePreview,
  type ExtractedPdfWidget,
} from './PdfAcroFormOverlay';
import {
  fillAndCreatePdfForm,
  parseTimedFormSessionFromKeywords,
  readTimedFormSessionFromPdfBytes,
  type AcroFormFontFamily,
  type AcroFormTextAlign,
  type AcroFormTextFormatOptions,
  type SignatureStampSpec,
  type TimedFormSessionConfig,
} from '../lib/pdfFormsAndCompare';
import { INDIC_PHONETIC_LANGS, type IndicPhoneticLang } from '../lib/indicPhonetic';
import { ocrCanvasToRegions, prewarmOcrWorker } from '../lib/localOcrQa';
import { regionsToReadingOrderOutput } from '../lib/readingOrder';
import {
  buildWorldCssFontStack,
  detectDocumentLanguages,
  getOcrLanguageOption,
  getVisibleOcrLanguages,
  hasNonLatinScript,
  isOcrLangBundledOffline,
  isRtlScriptText,
  useOcrLanguage,
  type OcrLanguageId,
} from '../lib/ocrLanguages';
import { callOnlineGeminiDetectRegions } from '../lib/onlineAiClient';
import {
  BOOK_AMBIENCE_OPTIONS,
  DocFlowSpeechController,
  SING_STYLE_OPTIONS,
  SPEECH_SPEED_OPTIONS,
  SPEECH_VOICE_PERSONAS,
  buildSpeechChunksFromPositionedLines,
  getLangDisplayName,
  getSavedAiVoiceEnabled,
  getSavedBookAmbience,
  getSavedContinuousBookMode,
  getSavedReadingMode,
  getSavedSingStyle,
  getSavedSpeechLang,
  getSavedSpeechRate,
  getSavedVoicePersona,
  getSpeechLangOption,
  getVisibleSpeechLanguages,
  loadSpeechVoices,
  saveAiVoiceEnabled,
  saveBookAmbience,
  saveContinuousBookMode,
  saveReadingMode,
  saveSingStyle,
  saveSpeechLang,
  saveSpeechRate,
  saveVoicePersona,
  textNeedsIndicOcr,
  voiceMatchesLang,
  type BookAmbienceType,
  type SingMusicStyle,
  type SpeechChunkItem,
  type SpeechHighlightRect,
  type SpeechLangCode,
  type SpeechProgressState,
  type SpeechReadingMode,
  type SpeechVoicePersona,
} from '../lib/speechReader';
import { getDriveAccessToken } from '../lib/firebase';
import {
  detectEditableRegionsWithGoogleAccount,
  runGoogleAccountImageOcr,
  useAiScannerEngine,
} from '../lib/userAiScanner';
import { enrichOcrRegionStylesFromCanvas } from '../lib/rasterLayoutDetector';
import {
  analyzeLegacyPrintPressText,
  hasComplexShapingScript,
  hasCorruptedPdfUnicode,
  normalizeIndicText,
  stripCorruptPuaChars,
} from '../lib/indicTextNormalize';
import {
  TRANSLATE_LANGUAGES,
  buildEvenLineSlots,
  fitTranslatedToExactLines,
  getTranslateLanguageOption,
  getUnifiedTranslatedFontStack,
  groupRegionsIntoContextBlocks,
  harmonizePageTypography,
  resolveBlockOverlaps,
  sampleRichOverlayBackground,
  translateAnchoredBlocksWithLensVision,
  translateCanvasWithLensVision,
  translateItemsWithContext,
  translateViaGoogleBatch,
  type LineSlot,
  type TranslatedOverlayBlock,
} from '../lib/liveTranslate';
import { LiveTranslateOverlay } from './LiveTranslateOverlay';
import { SectionBoxesOverlay } from './SectionBoxesOverlay';
import {
  analyzePageSectionsWithAi,
  createCustomSectionFromRect,
  exportAnalyzedSectionsToDocx,
  exportAnalyzedSectionsToXlsx,
  extractSelectedWordsIntoNewSection,
  mergeSectionWithAdjacent,
  resizeSectionOuterBox,
  sectionsToEditableRegions,
  splitSectionManually,
  translateAnalyzedSectionsInPlace,
  type SemanticPageSection,
} from '../lib/semanticSections';
import { isPdfEncrypted } from '../lib/pdfSecurity';
import {
  inspectPdfSignatures,
  signPdfWithCertificate,
  type CertificateSigningRequest,
  type DetectedPdfSignature,
} from '../lib/pdfCertSign';
import {
  signAttrsWithUsbTokenBridge,
  signCmsDetachedWithUsbTokenBridge,
  useUsbTokenAutoDetect,
} from '../lib/usbTokenBridge';
import { AiScannerToggle } from './AiScannerToggle';
import { SignatureModal, type SigMode } from './SignatureModal';
import { LockPdfModal } from './LockPdfModal';
import {
  evaluateOmrCandidateValues,
  inspectOmrAnswerKeyInPdf,
  type InspectedOmrKeyInfo,
  type OmrEvaluationReport,
} from '../lib/omrAnswerKey';
import { OmrScorecardModal } from './OmrScorecardModal';

type ResizeHandle = 'nw' | 'sw' | 'se' | 'e' | 's';
type BoxHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface OutlineItemFlat {
  id: string;
  title: string;
  pageNumber: number | null;
  level: number;
}

interface SearchMatch {
  pageNumber: number;
  snippet: string;
}

interface PdfMetadataSummary {
  title: string;
  author: string;
  subject: string;
  creator: string;
  producer: string;
  pdfVersion: string;
  pageWidthPt: number;
  pageHeightPt: number;
}

const HIGHLIGHT_SWATCHES: Array<{ hex: string; label: string }> = [
  { hex: '#FACC15', label: 'Yellow' },
  { hex: '#4ADE80', label: 'Green' },
  { hex: '#38BDF8', label: 'Blue' },
  { hex: '#F472B6', label: 'Pink' },
  { hex: '#FB923C', label: 'Orange' },
];

function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '#FACC15').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(250, 204, 21, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

interface PdfViewerEditorProps {
  docItem: DocFlowDocument | null;
  pdfBytes: Uint8Array | null;
  initialAnnotations: PdfAnnotation[];
  onSaveDraftAnnotations: (docId: string, annotations: PdfAnnotation[]) => Promise<void>;
  onSaveFlattenedPdf: (docId: string, newBytes: Uint8Array) => Promise<void>;
  onBackToLibrary: () => void;
  userEmail?: string | null;
  userDisplayName?: string | null;
  googleConnected?: boolean;
  isOnline?: boolean;
  onConnectGoogle?: () => void;
  mode?: 'editor' | 'reader';
  onOpenLocalFile?: () => void;
  onUploadToDriveAndOpenOnline?: (bytes: Uint8Array, title: string) => Promise<void>;
  onRegisterWebHandoffTrigger?: (trigger: (() => void) | null) => void;
  uploadingToDrive?: boolean;
  nativeFilePath?: string | null;
  onUpdateNativeFilePath?: (docId: string, filePath: string) => void;
  onReadingAloudChange?: (active: boolean) => void;
  onOpenDonate?: () => void;
}

// Reusable offscreen canvas for measuring single-line CSS text width so replacement text never overlaps adjacent columns
let measureCtxCache: CanvasRenderingContext2D | null = null;
function measureCssTextWidth(
  text: string,
  fontSizePx: number,
  fontStack: string,
  bold = false,
  italic = false,
): number {
  if (!text) return 0;
  if (!measureCtxCache && typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    measureCtxCache = c.getContext('2d');
  }
  if (!measureCtxCache) return text.length * fontSizePx * 0.56;
  measureCtxCache.font = `${italic ? 'italic ' : ''}${bold ? '700 ' : '400 '}${fontSizePx}px ${fontStack}`;
  return measureCtxCache.measureText(text).width;
}

function cssFontFamily(
  fontFamily?: 'Helvetica' | 'Times' | 'Courier',
  textSample?: string,
  customCssFont?: string,
): string {
  const base = buildWorldCssFontStack(fontFamily || 'Helvetica', textSample);
  if (customCssFont && customCssFont.startsWith('local:')) {
    const fam = customCssFont.slice(6).replace(/"/g, '').trim();
    if (fam) return `"${fam}", ${base}`;
  }
  return base;
}

function boxesOverlapStrongly(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
): boolean {
  const xOverlap = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const yOverlap = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  if (xOverlap <= 0 || yOverlap <= 0) return false;
  const inter = xOverlap * yOverlap;
  const minArea = Math.max(1e-6, Math.min(a.width * a.height, b.width * b.height));
  return inter / minArea > 0.45;
}

function hydrateEditAnnotation(
  ann: PdfAnnotation,
  regions: DetectedTextRegion[],
): PdfAnnotation {
  if (ann.kind !== 'editText') return ann;
  if (ann.id.startsWith('ann_tr_')) return ann;
  if (
    ann.origX !== undefined &&
    ann.baselineY !== undefined &&
    ann.maxWidth !== undefined &&
    ann.charEnds !== undefined
  ) {
    return ann;
  }
  const match = regions.find(
    (r) =>
      r.pageNumber === ann.pageNumber &&
      (r.id === ann.id || r.id === ann.sourceRegionId || boxesOverlapStrongly(ann, r)),
  );
  if (!match) return ann;
  return {
    ...ann,
    sourceRegionId: ann.sourceRegionId ?? match.id,
    origText: ann.origText ?? match.text,
    origX: ann.origX ?? match.x,
    origY: ann.origY ?? match.y,
    origWidth: ann.origWidth ?? match.width,
    origHeight: ann.origHeight ?? match.height,
    baselineY: ann.baselineY ?? match.baselineY,
    maxWidth: ann.maxWidth ?? match.maxWidth,
    charEnds: ann.charEnds ?? match.charEnds,
    cssFont: ann.cssFont ?? match.cssFont,
    origFontFamily: ann.origFontFamily ?? match.fontFamily,
    origFontSize: ann.origFontSize ?? match.fontSizePt,
    origBold: ann.origBold ?? match.bold,
    origItalic: ann.origItalic ?? match.italic,
    origUnderline: ann.origUnderline ?? Boolean(match.underline),
    underline: ann.underline ?? Boolean(match.underline),
    origColor: ann.origColor ?? match.colorHex,
  };
}

const EMPTY_ANNS: PdfAnnotation[] = [];
const EMPTY_REGIONS: DetectedTextRegion[] = [];
const EMPTY_SPEECH_RECTS: SpeechHighlightRect[] = [];

interface PageCanvasProps {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  zoomPct: number;
  rotationDelta: number;
  containerWidth: number;
  twoPageSpread: boolean;
  tint: ReadingTint;
  activeTool: EditorTool;
  annotations: PdfAnnotation[];
  detectedRegions: DetectedTextRegion[];
  embeddedEdits: EmbeddedDocFlowEdit[];
  speechHighlightRects: SpeechHighlightRect[];
  speechActiveWordRect: SpeechHighlightRect | null;
  speechHighlightKey: number;
  selectedAnnId: string | null;
  editingAnnId: string | null;
  activeShape: ShapeType;
  activeStamp: StampLabel;
  activeColor: string;
  highlightColor: string;
  activeFontFamily: 'Helvetica' | 'Times' | 'Courier';
  activeFontSize: number;
  activeBold: boolean;
  activeItalic: boolean;
  activeUnderline: boolean;
  pendingImageUrl: string | null;
  pendingImageAspect: number | null;
  pendingIsCertSeal: boolean;
  onPlacedCertSignature?: (pageNumber: number) => void;
  onSelectAnn: (id: string | null) => void;
  onStartEditAnn: (id: string | null) => void;
  onCreateAnnotation: (ann: PdfAnnotation) => void;
  onCreateAnnotationsBatch: (anns: PdfAnnotation[]) => void;
  onUpdateAnnotation: (id: string, patch: Partial<PdfAnnotation>, commitHistory?: boolean) => void;
  onDeleteAnnotation: (id: string) => void;
  onFinishEditAnn: (ann: PdfAnnotation) => void;
  onPageRegionsExtracted: (pageNumber: number, regions: DetectedTextRegion[]) => void;
  onPageLegacyPrintPressDetected?: (pageNumber: number, nativeHints: DetectedTextRegion[]) => void;
  onRequestLegacyConvert?: (pageNumber: number, clickedHint?: DetectedTextRegion) => void;
  legacyHintRegions?: DetectedTextRegion[];
  translatedOverlays?: TranslatedOverlayBlock[];
  hideAllTranslations?: boolean;
  pageSections?: SemanticPageSection[];
  showSectionBoxes?: boolean;
  sectionWordSelectMode?: boolean;
  sectionDrawBoxMode?: boolean;
  onEditSection?: (section: SemanticPageSection) => void;
  onTranslateSection?: (section: SemanticPageSection) => void;
  onSplitSection?: (pageNumber: number, sectionId: string, direction: 'horizontal' | 'vertical') => void;
  onResizeSection?: (
    pageNumber: number,
    sectionId: string,
    newBox: { x: number; y: number; width: number; height: number },
  ) => void;
  onExtractSelectedWords?: (
    pageNumber: number,
    selectedWordKeys: Set<string>,
    action: 'section' | 'translate' | 'edit',
  ) => void;
  onDrawCustomSection?: (
    pageNumber: number,
    rect: { x: number; y: number; width: number; height: number },
  ) => void;
  onMergeSection?: (pageNumber: number, sectionId: string) => void;
  onRemoveSection?: (pageNumber: number, sectionId: string) => void;
  isReader?: boolean;
  onTranslateArea?: (
    pageNumber: number,
    box: { x: number; y: number; width: number; height: number },
    knownText?: string,
    sourceRegion?: DetectedTextRegion,
  ) => void;
  onToggleTranslatedBlockOriginal?: (pageNumber: number, blockId: string) => void;
  onRemoveTranslatedBlock?: (pageNumber: number, blockId: string) => void;
  onConvertTranslatedBlockToEdit?: (block: TranslatedOverlayBlock) => void;
  onQuickTranslateInlineAnn?: (ann: PdfAnnotation) => void;
  onPageColorsSampled: (pageNumber: number, sampled: DetectedTextRegion[]) => void;
  onJumpToPage: (pageNumber: number) => void;
  docId: string;
  registerPageEl: (pageNumber: number, el: HTMLDivElement | null) => void;
  acroWidgets?: ExtractedPdfWidget[];
  acroFormValues?: Record<string, string | boolean>;
  acroDirtyFields?: Set<string>;
  onChangeAcroField?: (fieldName: string, value: string | boolean) => void;
  acroHighlightFields?: boolean;
  acroTextFormat?: AcroFormTextFormatOptions;
  acroUseCustomFormat?: boolean;
  acroSignaturePreviews?: Record<string, AcroSignaturePreview>;
  onRequestSignAcroField?: (widget: ExtractedPdfWidget) => void;
  onClearAcroSignField?: (fieldName: string) => void;
  acroLockedFieldNames?: Set<string>;
  acroUnlockedFieldNames?: Set<string>;
  acroLockReason?: string;
  timedSessionPhase?: 'idle' | 'running' | 'locked_expired' | 'completed_saved';
  timedStartLabel?: string;
  timedTimerText?: string;
  onClickStartButton?: () => void;
  acroIndicLang?: IndicPhoneticLang;
  totalPages?: number;
  fileSizeBytes?: number;
}

const PageSurface: React.FC<PageCanvasProps> = React.memo(({
  pdfDoc,
  pageNumber,
  zoomPct,
  rotationDelta,
  containerWidth,
  twoPageSpread,
  tint,
  activeTool,
  annotations,
  detectedRegions,
  embeddedEdits,
  speechHighlightRects,
  speechActiveWordRect,
  speechHighlightKey,
  selectedAnnId,
  editingAnnId,
  activeShape,
  activeStamp,
  activeColor,
  highlightColor,
  activeFontFamily,
  activeFontSize,
  activeBold,
  activeItalic,
  activeUnderline,
  pendingImageUrl,
  pendingImageAspect,
  pendingIsCertSeal,
  onPlacedCertSignature,
  onSelectAnn,
  onStartEditAnn,
  onCreateAnnotation,
  onCreateAnnotationsBatch,
  onUpdateAnnotation,
  onDeleteAnnotation,
  onFinishEditAnn,
  onPageRegionsExtracted,
  onPageLegacyPrintPressDetected,
  onRequestLegacyConvert,
  legacyHintRegions,
  translatedOverlays,
  hideAllTranslations,
  pageSections,
  showSectionBoxes,
  sectionWordSelectMode,
  sectionDrawBoxMode,
  onEditSection,
  onTranslateSection,
  onSplitSection,
  onResizeSection,
  onExtractSelectedWords,
  onDrawCustomSection,
  onMergeSection,
  onRemoveSection,
  isReader,
  onTranslateArea,
  onToggleTranslatedBlockOriginal,
  onRemoveTranslatedBlock,
  onConvertTranslatedBlockToEdit,
  onQuickTranslateInlineAnn,
  onPageColorsSampled,
  onJumpToPage,
  docId,
  registerPageEl,
  acroWidgets,
  acroFormValues,
  acroDirtyFields,
  onChangeAcroField,
  acroHighlightFields = true,
  acroTextFormat,
  acroUseCustomFormat = false,
  acroSignaturePreviews,
  onRequestSignAcroField,
  onClearAcroSignField,
  acroLockedFieldNames,
  acroUnlockedFieldNames,
  acroLockReason,
  timedSessionPhase,
  timedStartLabel,
  timedTimerText,
  onClickStartButton,
  acroIndicLang = 'off',
  totalPages = 1,
  fileSizeBytes = 0,
}) => {
  const wrapperElRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const activeSpeechRectRef = useRef<HTMLDivElement | null>(null);

  // Smoothly auto-scroll the active Read Aloud highlighted line into view as speech advances
  useEffect(() => {
    if (!speechHighlightRects.length) return;
    const el = activeSpeechRectRef.current;
    if (!el) return;
    try {
      el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    } catch {
      // ignore scroll errors
    }
  }, [speechHighlightKey, speechHighlightRects]);
  const [isNearViewport, setIsNearViewport] = useState(pageNumber <= 2);
  const [hasRenderedCanvas, setHasRenderedCanvas] = useState(false);
  const [pdfPageSizePt, setPdfPageSizePt] = useState<{ w: number; h: number }>({ w: 595.28, h: 841.89 });
  const [pageSize, setPageSize] = useState<{ w: number; h: number }>(() => {
    const usable =
      containerWidth > 0
        ? twoPageSpread
          ? Math.max(280, (containerWidth - 88) / 2)
          : Math.max(240, containerWidth - (containerWidth >= 640 ? 64 : 28))
        : typeof window !== 'undefined'
          ? Math.max(240, Math.min(760, window.innerWidth - 32))
          : 760;
    const baseScale = Math.min(1.45, usable / 595.28) * (zoomPct / 100);
    return { w: Math.round(595.28 * baseScale), h: Math.round(841.89 * baseScale) };
  });
  const [dragBox, setDragBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [freehandPts, setFreehandPts] = useState<Point2D[] | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const movingRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);
  const resizingRef = useRef<{
    id: string;
    handle: ResizeHandle;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    keepAspect: boolean;
    aspectRatio: number;
    resized: boolean;
  } | null>(null);
  const justMovedRef = useRef(false);
  const sampledOnceRef = useRef<string>('');
  const extractedDocRef = useRef<PDFDocumentProxy | null>(null);
  const textLinkCacheKeyRef = useRef<string>('');
  const [selectableSpans, setSelectableSpans] = useState<SelectableTextSpan[]>([]);
  const [pageLinks, setPageLinks] = useState<PdfPageLink[]>([]);
  const [detectedImages, setDetectedImages] = useState<DetectedImageRegion[]>([]);
  const [selectedDetectedImgId, setSelectedDetectedImgId] = useState<string | null>(null);
  const resizingDetectedImgRef = useRef<{
    id: string;
    handle: BoxHandle;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    resized: boolean;
  } | null>(null);
  const [croppingAnnId, setCroppingAnnId] = useState<string | null>(null);
  const [cropDraft, setCropDraft] = useState<{ x: number; y: number; width: number; height: number }>({
    x: 0,
    y: 0,
    width: 1,
    height: 1,
  });
  const croppingHandleRef = useRef<{
    annId: string;
    handle: BoxHandle;
    startX: number;
    startY: number;
    origCrop: { x: number; y: number; width: number; height: number };
    annBox: { x: number; y: number; width: number; height: number };
  } | null>(null);
  const replaceImgInputRef = useRef<HTMLInputElement | null>(null);
  const replacingImgRef = useRef<DetectedImageRegion | null>(null);
  const replacingAnnIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (croppingAnnId && selectedAnnId !== croppingAnnId) {
      setCroppingAnnId(null);
    }
  }, [croppingAnnId, selectedAnnId]);

  // Smart Memory Manager: lazy-activate pages near viewport and recycle far-offscreen
  // canvas bitmaps on multi-page / large PDFs so browser tab RAM stays flat instead of crashing.
  const shouldRecycleOffscreen = totalPages >= 12 || fileSizeBytes >= 15 * 1024 * 1024;
  useEffect(() => {
    const el = wrapperElRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsNearViewport(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        if (visible) {
          setIsNearViewport(true);
          if (!shouldRecycleOffscreen) {
            io.disconnect();
          }
        } else if (shouldRecycleOffscreen) {
          setIsNearViewport(false);
          setHasRenderedCanvas(false);
          releaseCanvasMemory(canvasRef.current);
        }
      },
      { rootMargin: shouldRecycleOffscreen ? '1200px 0px' : '600px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shouldRecycleOffscreen]);

  // Reset per-document caches when a new PDF is opened
  useEffect(() => {
    sampledOnceRef.current = '';
    extractedDocRef.current = null;
    textLinkCacheKeyRef.current = '';
    setSelectableSpans([]);
    setPageLinks([]);
    setDetectedImages([]);
    setSelectedDetectedImgId(null);
    setHasRenderedCanvas(false);
    setIsNearViewport(pageNumber <= 2);
  }, [pdfDoc, pageNumber]);

  const pageRegions = detectedRegions;
  const pageRegionsRef = useRef(pageRegions);
  pageRegionsRef.current = pageRegions;
  const embeddedEditsRef = useRef<EmbeddedDocFlowEdit[]>(embeddedEdits);
  embeddedEditsRef.current = embeddedEdits;
  const inlineEditInputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  // Focus the direct on-document text input once when entering edit mode for an annotation
  useEffect(() => {
    if (!editingAnnId) return;
    const raf = window.requestAnimationFrame(() => {
      const el = inlineEditInputRef.current;
      if (!el) return;
      el.focus({ preventScroll: true });
      try {
        const len = el.value.length;
        el.setSelectionRange(len, len);
      } catch {
        // ignore selection range errors
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [editingAnnId]);

  const pageAnns = useMemo(
    () => annotations.map((a) => hydrateEditAnnotation(a, pageRegions)),
    [annotations, pageRegions],
  );

  // Keep placeholder aspect ratio synced even before the page is scrolled into view
  useEffect(() => {
    if (isNearViewport) return;
    const usableWidth =
      containerWidth > 0
        ? twoPageSpread
          ? Math.max(280, (containerWidth - 88) / 2)
          : Math.max(240, containerWidth - (containerWidth >= 640 ? 64 : 28))
        : typeof window !== 'undefined'
          ? Math.max(240, Math.min(760, window.innerWidth - 32))
          : 760;
    const baseFitScale = Math.min(1.45, usableWidth / Math.max(1, pdfPageSizePt.w));
    const scale = baseFitScale * (zoomPct / 100);
    setPageSize({
      w: Math.round(pdfPageSizePt.w * scale),
      h: Math.round(pdfPageSizePt.h * scale),
    });
  }, [isNearViewport, containerWidth, twoPageSpread, zoomPct, pdfPageSizePt]);

  // Render PDF page with native-reader HiDPI vector supersampling into an offscreen buffer,
  // then atomically swap onto the GPU-accelerated display canvas (zero white-flash on zoom).
  useEffect(() => {
    if (!isNearViewport) return;
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;
    const isRapidZoom = hasRenderedCanvas;

    const render = async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;
        const effectiveRot = (((page.rotate || 0) + rotationDelta) % 360 + 360) % 360;
        const vp1 = page.getViewport({ scale: 1.0, rotation: effectiveRot });
        setPdfPageSizePt({ w: vp1.width, h: vp1.height });

        const usableWidth =
          containerWidth > 0
            ? twoPageSpread
              ? Math.max(280, (containerWidth - 88) / 2)
              : Math.max(240, containerWidth - (containerWidth >= 640 ? 64 : 28))
            : typeof window !== 'undefined'
              ? Math.max(240, Math.min(760, window.innerWidth - 32))
              : 760;
        const baseFitScale = Math.min(1.45, usableWidth / Math.max(1, vp1.width));
        const scale = baseFitScale * (zoomPct / 100);
        const vp = page.getViewport({ scale, rotation: effectiveRot });
        if (cancelled) return;

        const cssW = Math.max(1, Math.round(vp.width));
        const cssH = Math.max(1, Math.round(vp.height));
        setPageSize({ w: cssW, h: cssH });

        const canvas = canvasRef.current;
        if (!canvas) return;

        // Native-reader crispness with automatic Low-Memory DPR throttling on huge PDFs
        const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
        const isSmallScreen = typeof window !== 'undefined' && window.innerWidth < 640;
        const isHeavyDoc = totalPages >= 45 || fileSizeBytes >= 25 * 1024 * 1024;
        const desiredScale = isHeavyDoc
          ? computeSafeRenderDpr(totalPages, fileSizeBytes, zoomPct, true)
          : Math.min(Math.max(rawDpr, 2), 3);
        const maxSide = isSmallScreen || isHeavyDoc ? 3600 : 6144;
        const maxPixels = isSmallScreen || isHeavyDoc ? 11_000_000 : 28_000_000;
        const sideCap = Math.min(maxSide / cssW, maxSide / cssH);
        const areaCap = Math.sqrt(maxPixels / (cssW * cssH));
        const outputScale = Math.max(1, Math.min(desiredScale, sideCap, areaCap));

        const pixelW = Math.max(1, Math.floor(vp.width * outputScale));
        const pixelH = Math.max(1, Math.floor(vp.height * outputScale));

        // Render to an offscreen buffer first so zooming never flashes blank white,
        // then immediately release buffer GPU/RAM after blitting onto the display canvas.
        const buffer = document.createElement('canvas');
        try {
          buffer.width = pixelW;
          buffer.height = pixelH;
          const bufCtx = buffer.getContext('2d', { alpha: false });
          if (!bufCtx) return;

          bufCtx.fillStyle = '#FFFFFF';
          bufCtx.fillRect(0, 0, pixelW, pixelH);
          bufCtx.imageSmoothingEnabled = true;
          bufCtx.imageSmoothingQuality = 'high';

          const renderTransform =
            outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined;

          renderTask = page.render({
            canvasContext: bufCtx,
            viewport: vp,
            transform: renderTransform,
            intent: 'display',
            canvas: buffer,
          });
          await renderTask.promise;
          if (cancelled) return;

          // Atomically blit the crisp rendered page onto the GPU-accelerated visible canvas
          if (canvas.width !== pixelW || canvas.height !== pixelH) {
            canvas.width = pixelW;
            canvas.height = pixelH;
          }
          const displayCtx = canvas.getContext('2d', { alpha: false });
          if (displayCtx) {
            displayCtx.imageSmoothingEnabled = true;
            displayCtx.imageSmoothingQuality = 'high';
            displayCtx.drawImage(buffer, 0, 0);
          }
          setHasRenderedCanvas(true);
        } finally {
          releaseCanvasMemory(buffer);
        }

        // Extract selectable text spans, clickable links & embedded PDF images once per (page, effectiveRotation)
        // so native text selection, hyperlinks, and Adobe/Sejda image editing work across Web, Desktop & Android
        const tlKey = `${pageNumber}_${effectiveRot}`;
        if (textLinkCacheKeyRef.current !== tlKey) {
          textLinkCacheKeyRef.current = tlKey;
          const [{ spans, links }, rawImages] = await Promise.all([
            extractPageSelectableTextAndLinks(pdfDoc, page, effectiveRot),
            extractPageImageRegions(page, pageNumber, effectiveRot),
          ]);
          if (!cancelled) {
            const selectableLegacy = analyzeLegacyPrintPressText(
              spans.map((s) => s.str).join(' '),
            );
            setSelectableSpans(selectableLegacy.isLegacyPrintPress ? [] : spans);
            setPageLinks(links);
            const textExclusionBoxes =
              pageRegionsRef.current.length > 0
                ? pageRegionsRef.current
                : spans.map((s) => ({
                    x: s.leftNorm,
                    y: s.topNorm,
                    width: s.widthNorm,
                    height: s.heightNorm,
                  }));
            const visualImages = detectVisualPhotoRegionsFromCanvas(
              buffer,
              pageNumber,
              textExclusionBoxes,
            );
            const candidateImages = mergeDetectedImageRegions(rawImages, visualImages);
            const sampledImgs =
              candidateImages.length > 0
                ? sampleImageRegionsBgFromCanvas(buffer, candidateImages)
                : candidateImages;
            setDetectedImages(sampledImgs);
          }
        }

        // Extract exact native text regions on-demand once per visible page,
        // and merge any previously saved DocFlow edits so edited words stay directly re-editable after saving.
        // CRITICAL: If the page uses a legacy non-Unicode print-press font (Anu Script / PageMaker PUA
        // U+F020-U+F0FF, Shree-Lipi, Kruti Dev), NEVER expose raw PUA tofu ("...") in Edit Text!
        // Instead store the exact native PDF line bounding boxes as geometry hints for AI Unicode conversion.
        const currentRegions = pageRegionsRef.current;
        if (extractedDocRef.current !== pdfDoc && currentRegions.length === 0) {
          extractedDocRef.current = pdfDoc;
          const { regions: extracted } = await extractPageTextRegions(page, pageNumber);
          if (cancelled) return;

          const legacyCheck = analyzeLegacyPrintPressText(
            extracted.map((r) => r.text).join('\n'),
            extracted.map((r) => r.cssFont || ''),
          );

          if (legacyCheck.isLegacyPrintPress && extracted.length > 0) {
            const sampledHints = sampleRegionColorsFromCanvas(buffer, extracted);
            onPageLegacyPrintPressDetected?.(pageNumber, sampledHints);
            // Still preserve any previously saved DocFlow edits on this page
            const savedOnly = mergeEmbeddedEditsIntoRegions(
              pageNumber,
              [],
              embeddedEditsRef.current,
            );
            if (savedOnly.length > 0) {
              sampledOnceRef.current = `${pageNumber}_${savedOnly.length}_${savedOnly[0]?.id || ''}`;
              onPageRegionsExtracted(pageNumber, savedOnly);
            }
            return;
          }

          const cleanExtracted = extracted
            .map((r) => {
              if (!hasCorruptedPdfUnicode(r.text)) return r;
              const cleaned = stripCorruptPuaChars(r.text);
              return cleaned ? { ...r, text: cleaned } : null;
            })
            .filter((r): r is DetectedTextRegion => r !== null);

          const sampledNative =
            cleanExtracted.length > 0 ? sampleRegionColorsFromCanvas(buffer, cleanExtracted) : [];
          const merged = mergeEmbeddedEditsIntoRegions(
            pageNumber,
            sampledNative,
            embeddedEditsRef.current,
          );
          if (merged.length > 0) {
            sampledOnceRef.current = `${pageNumber}_${merged.length}_${merged[0]?.id || ''}`;
            onPageRegionsExtracted(pageNumber, merged);
            return;
          }
        }

        // Sample real ink & background colors from the rendered PDF pixels
        const sig = `${pageNumber}_${currentRegions.length}_${currentRegions[0]?.id || ''}`;
        if (currentRegions.length > 0 && sampledOnceRef.current !== sig) {
          sampledOnceRef.current = sig;
          const sampled = sampleRegionColorsFromCanvas(buffer, currentRegions);
          onPageColorsSampled(pageNumber, sampled);
        }
      } catch (err) {
        // Ignore expected render cancellation during zoom/resize/scroll
        if (err && typeof err === 'object' && 'name' in err && (err as { name: string }).name === 'RenderingCancelledException') {
          return;
        }
      }
    };

    // Tiny debounce only on rapid zoom/resize updates so continuous pinch/wheel stays silky smooth
    const timer = isRapidZoom ? window.setTimeout(() => void render(), 45) : null;
    if (!isRapidZoom) {
      void render();
    }
    return () => {
      cancelled = true;
      if (timer !== null) window.clearTimeout(timer);
      try {
        renderTask?.cancel();
      } catch {
        // ignore cancel error
      }
    };
  }, [
    isNearViewport,
    pdfDoc,
    pageNumber,
    zoomPct,
    rotationDelta,
    containerWidth,
    twoPageSpread,
    onPageRegionsExtracted,
    onPageLegacyPrintPressDetected,
    onPageColorsSampled,
  ]);

  // Also sample colors if AI-detected regions arrive after the canvas is painted
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!hasRenderedCanvas || !canvas || canvas.width < 10 || pageRegions.length === 0) return;
    const sig = `${pageNumber}_${pageRegions.length}_${pageRegions[0]?.id || ''}`;
    if (sampledOnceRef.current === sig) return;
    sampledOnceRef.current = sig;
    const sampled = pageRegions.map((reg) =>
      reg.id.startsWith('saved_edit_') ? reg : sampleRegionColorsFromCanvas(canvas, [reg])[0],
    );
    onPageColorsSampled(pageNumber, sampled);
  }, [hasRenderedCanvas, pageNumber, pageRegions, onPageColorsSampled]);

  const liveScale = pageSize.w / Math.max(1, pdfPageSizePt.w);

  const toNorm = (clientX: number, clientY: number) => {
    const rect = overlayRef.current!.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const makeId = () => `ann_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const handleClickExistingRegion = (reg: DetectedTextRegion) => {
    // Hard safeguard: never open raw PUA legacy print-press glyphs inside inline editor
    if (hasCorruptedPdfUnicode(reg.text) && analyzeLegacyPrintPressText(reg.text).isLegacyPrintPress) {
      onRequestLegacyConvert?.(pageNumber, reg);
      return;
    }

    // Commit/cleanup any previously active edit before switching to this text line
    if (editingAnnId && editingAnnId !== reg.id) {
      const prevEdit = pageAnns.find((a) => a.id === editingAnnId);
      if (prevEdit) onFinishEditAnn(prevEdit);
    }

    // CRITICAL SEJDA RULE: Never duplicate an existing edit — re-open the same edit in place!
    const existing = pageAnns.find(
      (a) =>
        a.kind === 'editText' &&
        (a.id === reg.id || a.sourceRegionId === reg.id || boxesOverlapStrongly(a, reg)),
    );
    if (existing) {
      onSelectAnn(existing.id);
      onStartEditAnn(existing.id);
      return;
    }

    const editId = reg.id;
    const normalizedRegText = normalizeIndicText(reg.text);
    const usesComplexShaping = hasComplexShapingScript(normalizedRegText);
    onCreateAnnotation({
      id: editId,
      docId,
      pageNumber,
      kind: 'editText',
      x: reg.x,
      y: reg.y,
      width: reg.width,
      height: reg.height,
      origX: reg.x,
      origY: reg.y,
      origWidth: reg.width,
      origHeight: reg.height,
      baselineY: reg.baselineY,
      maxWidth: reg.maxWidth,
      charEnds: reg.charEnds,
      // Never lock complex-shaping Indic/Arabic text to a stripped PDF subset font!
      cssFont: usesComplexShaping ? undefined : reg.cssFont,
      sourceRegionId: reg.id,
      origText: normalizedRegText,
      origFontFamily: reg.fontFamily,
      origFontSize: reg.fontSizePt,
      origBold: reg.bold,
      origItalic: reg.italic,
      origUnderline: Boolean(reg.underline),
      origColor: reg.colorHex,
      text: normalizedRegText,
      fontFamily: reg.fontFamily,
      fontSize: reg.fontSizePt,
      bold: reg.bold,
      italic: reg.italic,
      underline: Boolean(reg.underline),
      color: reg.colorHex,
      bgColor: reg.bgHex,
      updatedAtMs: Date.now(),
    });
    onSelectAnn(editId);
    onStartEditAnn(editId);
  };

  const handleOverlayPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.target !== overlayRef.current) return;
    // Commit active edit if user clicks outside
    if (editingAnnId) {
      const activeEdit = pageAnns.find((a) => a.id === editingAnnId);
      if (activeEdit) onFinishEditAnn(activeEdit);
    }
    onSelectAnn(null);
    onStartEditAnn(null);

    // In select or editText mode, tapping empty space does NOT spawn duplicate text boxes!
    // (Prevents accidental overlapping "Replacement text" boxes on desktop clicks and Android touch scroll)
    if (activeTool === 'select' || activeTool === 'editText') {
      return;
    }

    const pt = toNorm(e.clientX, e.clientY);

    if (activeTool === 'addText') {
      e.preventDefault();
      const id = makeId();
      onCreateAnnotation({
        id,
        docId,
        pageNumber,
        kind: 'text',
        x: pt.x,
        y: pt.y,
        width: 0.28,
        height: 0.048,
        text: '',
        fontFamily: activeFontFamily,
        fontSize: activeFontSize,
        bold: activeBold,
        italic: activeItalic,
        underline: activeUnderline,
        color: activeColor,
        updatedAtMs: Date.now(),
      });
      onSelectAnn(id);
      onStartEditAnn(id);
      return;
    }

    if (activeTool === 'stamp') {
      const id = makeId();
      const stampColors: Record<StampLabel, string> = {
        APPROVED: '#15803D',
        CONFIDENTIAL: '#B91C1C',
        DRAFT: '#B45309',
        SIGNED: '#1D4ED8',
      };
      onCreateAnnotation({
        id,
        docId,
        pageNumber,
        kind: 'stamp',
        x: Math.max(0, pt.x - 0.1),
        y: Math.max(0, pt.y - 0.03),
        width: 0.22,
        height: 0.06,
        stampLabel: activeStamp,
        color: stampColors[activeStamp],
        updatedAtMs: Date.now(),
      });
      onSelectAnn(id);
      return;
    }

    if (activeTool === 'note') {
      e.preventDefault();
      const id = makeId();
      const boxW = 0.24;
      const boxH = 0.12;
      onCreateAnnotation({
        id,
        docId,
        pageNumber,
        kind: 'note',
        x: Math.max(0, Math.min(1 - boxW, pt.x - boxW / 2)),
        y: Math.max(0, Math.min(1 - boxH, pt.y - boxH / 2)),
        width: boxW,
        height: boxH,
        text: '',
        fontSize: 10,
        color: '#D97706',
        bgColor: '#FEF3C7',
        updatedAtMs: Date.now(),
      });
      onSelectAnn(id);
      onStartEditAnn(id);
      return;
    }

    if ((activeTool === 'image' || activeTool === 'signature') && pendingImageUrl) {
      const id = makeId();
      const isCert = activeTool === 'signature' && pendingIsCertSeal;
      let boxW = isCert ? 0.36 : 0.24;
      let boxH = isCert ? 0.105 : 0.09;
      if (pendingImageAspect && pendingImageAspect > 0.1 && pageSize.w > 0 && pageSize.h > 0) {
        const targetPxW = boxW * pageSize.w;
        const targetPxH = targetPxW / pendingImageAspect;
        boxH = Math.max(0.035, Math.min(0.45, targetPxH / pageSize.h));
      }
      onCreateAnnotation({
        id,
        docId,
        pageNumber,
        kind: activeTool === 'signature' ? 'signature' : 'image',
        x: Math.max(0, Math.min(1 - boxW, pt.x - boxW / 2)),
        y: Math.max(0, Math.min(1 - boxH, pt.y - boxH / 2)),
        width: boxW,
        height: boxH,
        imageDataUrl: pendingImageUrl,
        updatedAtMs: Date.now(),
      });
      if (isCert) {
        onPlacedCertSignature?.(pageNumber);
      }
      onSelectAnn(id);
      return;
    }

    if (activeTool === 'draw') {
      overlayRef.current?.setPointerCapture(e.pointerId);
      setFreehandPts([pt]);
      return;
    }

    if (
      activeTool === 'whiteout' ||
      activeTool === 'redact' ||
      activeTool === 'highlight' ||
      activeTool === 'shape' ||
      activeTool === 'translate' ||
      (activeTool === 'image' && !pendingImageUrl)
    ) {
      overlayRef.current?.setPointerCapture(e.pointerId);
      dragStartRef.current = pt;
      setDragBox({ x: pt.x, y: pt.y, w: 0, h: 0 });
    }
  };

  const handleOverlayPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (resizingDetectedImgRef.current) {
      const r = resizingDetectedImgRef.current;
      const pt = toNorm(e.clientX, e.clientY);
      const dx = pt.x - r.startX;
      const dy = pt.y - r.startY;
      const minW = 0.02;
      const minH = 0.015;
      let left = r.origX;
      let top = r.origY;
      let right = r.origX + r.origW;
      let bottom = r.origY + r.origH;

      if (r.handle.includes('w')) left = Math.max(0, Math.min(right - minW, r.origX + dx));
      if (r.handle.includes('e')) right = Math.min(1, Math.max(left + minW, r.origX + r.origW + dx));
      if (r.handle.includes('n')) top = Math.max(0, Math.min(bottom - minH, r.origY + dy));
      if (r.handle.includes('s')) bottom = Math.min(1, Math.max(top + minH, r.origY + r.origH + dy));

      r.resized = true;
      const nx = left;
      const ny = top;
      const nw = Math.max(minW, right - left);
      const nh = Math.max(minH, bottom - top);
      setDetectedImages((prev) =>
        prev.map((item) =>
          item.id === r.id ? { ...item, x: nx, y: ny, width: nw, height: nh } : item,
        ),
      );
      return;
    }

    if (croppingHandleRef.current) {
      const c = croppingHandleRef.current;
      const pt = toNorm(e.clientX, e.clientY);
      const dx = (pt.x - c.startX) / Math.max(0.001, c.annBox.width);
      const dy = (pt.y - c.startY) / Math.max(0.001, c.annBox.height);
      const minCrop = 0.08;
      let left = c.origCrop.x;
      let top = c.origCrop.y;
      let right = c.origCrop.x + c.origCrop.width;
      let bottom = c.origCrop.y + c.origCrop.height;

      if (c.handle.includes('w')) left = Math.max(0, Math.min(right - minCrop, c.origCrop.x + dx));
      if (c.handle.includes('e')) right = Math.min(1, Math.max(left + minCrop, c.origCrop.x + c.origCrop.width + dx));
      if (c.handle.includes('n')) top = Math.max(0, Math.min(bottom - minCrop, c.origCrop.y + dy));
      if (c.handle.includes('s')) bottom = Math.min(1, Math.max(top + minCrop, c.origCrop.y + c.origCrop.height + dy));

      setCropDraft({
        x: left,
        y: top,
        width: Math.max(minCrop, right - left),
        height: Math.max(minCrop, bottom - top),
      });
      return;
    }

    if (resizingRef.current) {
      const r = resizingRef.current;
      const pt = toNorm(e.clientX, e.clientY);
      const dx = pt.x - r.startX;
      const dy = pt.y - r.startY;
      const minW = 0.03;
      const minH = 0.024;
      let nx = r.origX;
      let ny = r.origY;
      let nw = r.origW;
      let nh = r.origH;

      const lockRatio = r.keepAspect && !e.shiftKey && r.aspectRatio > 0.05 && pageSize.w > 0 && pageSize.h > 0;
      const pageAspect = pageSize.w / Math.max(1, pageSize.h);

      if (r.handle === 'se') {
        nw = Math.max(minW, Math.min(1 - r.origX, r.origW + dx));
        nh = lockRatio
          ? Math.max(minH, (nw * pageAspect) / r.aspectRatio)
          : Math.max(minH, Math.min(1 - r.origY, r.origH + dy));
        if (lockRatio && ny + nh > 1) {
          nh = 1 - ny;
          nw = Math.max(minW, (nh * r.aspectRatio) / pageAspect);
        }
      } else if (r.handle === 'sw') {
        const rightEdge = r.origX + r.origW;
        nx = Math.max(0, Math.min(rightEdge - minW, r.origX + dx));
        nw = rightEdge - nx;
        nh = lockRatio
          ? Math.max(minH, (nw * pageAspect) / r.aspectRatio)
          : Math.max(minH, Math.min(1 - r.origY, r.origH + dy));
        if (lockRatio && ny + nh > 1) {
          nh = 1 - ny;
          nw = Math.max(minW, (nh * r.aspectRatio) / pageAspect);
          nx = Math.max(0, rightEdge - nw);
        }
      } else if (r.handle === 'nw') {
        const rightEdge = r.origX + r.origW;
        const bottomEdge = r.origY + r.origH;
        nx = Math.max(0, Math.min(rightEdge - minW, r.origX + dx));
        nw = rightEdge - nx;
        if (lockRatio) {
          nh = Math.max(minH, (nw * pageAspect) / r.aspectRatio);
          ny = bottomEdge - nh;
          if (ny < 0) {
            ny = 0;
            nh = bottomEdge;
            nw = Math.max(minW, (nh * r.aspectRatio) / pageAspect);
            nx = Math.max(0, rightEdge - nw);
          }
        } else {
          ny = Math.max(0, Math.min(bottomEdge - minH, r.origY + dy));
          nh = bottomEdge - ny;
        }
      } else if (r.handle === 'e') {
        nw = Math.max(minW, Math.min(1 - r.origX, r.origW + dx));
      } else if (r.handle === 's') {
        nh = Math.max(minH, Math.min(1 - r.origY, r.origH + dy));
      }

      r.resized = true;
      onUpdateAnnotation(
        r.id,
        {
          x: Math.max(0, Math.min(1 - minW, nx)),
          y: Math.max(0, Math.min(1 - minH, ny)),
          width: Math.max(minW, Math.min(1, nw)),
          height: Math.max(minH, Math.min(1, nh)),
        },
        false,
      );
      return;
    }

    if (movingRef.current) {
      const pt = toNorm(e.clientX, e.clientY);
      const dx = pt.x - movingRef.current.startX;
      const dy = pt.y - movingRef.current.startY;
      // Ignore tiny touch jitter (< 0.4% of page) so tapping on Android doesn't shift annotations!
      if (!movingRef.current.moved && Math.hypot(dx, dy) < 0.005) {
        return;
      }
      movingRef.current.moved = true;
      onUpdateAnnotation(
        movingRef.current.id,
        {
          x: Math.max(0, Math.min(0.95, movingRef.current.origX + dx)),
          y: Math.max(0, Math.min(0.95, movingRef.current.origY + dy)),
        },
        false,
      );
      return;
    }

    if (freehandPts) {
      const pt = toNorm(e.clientX, e.clientY);
      setFreehandPts((prev) => (prev ? [...prev, pt] : [pt]));
      return;
    }

    if (dragStartRef.current) {
      const pt = toNorm(e.clientX, e.clientY);
      const x = Math.min(dragStartRef.current.x, pt.x);
      const y = Math.min(dragStartRef.current.y, pt.y);
      const w = Math.abs(pt.x - dragStartRef.current.x);
      const h = Math.abs(pt.y - dragStartRef.current.y);
      setDragBox({ x, y, w, h });
    }
  };

  const handleOverlayPointerUp = () => {
    if (overlayRef.current) {
      overlayRef.current.style.pointerEvents = '';
    }
    if (resizingDetectedImgRef.current) {
      const { id, resized } = resizingDetectedImgRef.current;
      resizingDetectedImgRef.current = null;
      if (resized) {
        justMovedRef.current = true;
        setTimeout(() => {
          justMovedRef.current = false;
        }, 120);
        const canvas = canvasRef.current;
        if (canvas) {
          setDetectedImages((prev) =>
            prev.map((item) =>
              item.id === id
                ? sampleImageRegionsBgFromCanvas(canvas, [item])[0] || item
                : item,
            ),
          );
        }
      }
      return;
    }

    if (croppingHandleRef.current) {
      croppingHandleRef.current = null;
      justMovedRef.current = true;
      setTimeout(() => {
        justMovedRef.current = false;
      }, 120);
      return;
    }

    if (resizingRef.current) {
      const { id, resized } = resizingRef.current;
      resizingRef.current = null;
      if (resized) {
        justMovedRef.current = true;
        setTimeout(() => {
          justMovedRef.current = false;
        }, 120);
        onUpdateAnnotation(id, {}, true);
      }
      return;
    }

    if (movingRef.current) {
      const { id, moved } = movingRef.current;
      movingRef.current = null;
      if (moved) {
        justMovedRef.current = true;
        setTimeout(() => {
          justMovedRef.current = false;
        }, 120);
        onUpdateAnnotation(id, {}, true);
      }
      return;
    }

    if (freehandPts && freehandPts.length > 1) {
      const xs = freehandPts.map((p) => p.x);
      const ys = freehandPts.map((p) => p.y);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      const maxX = Math.max(...xs);
      const maxY = Math.max(...ys);
      const id = makeId();
      onCreateAnnotation({
        id,
        docId,
        pageNumber,
        kind: 'draw',
        x: minX,
        y: minY,
        width: Math.max(0.02, maxX - minX),
        height: Math.max(0.02, maxY - minY),
        points: freehandPts,
        color: activeColor,
        updatedAtMs: Date.now(),
      });
      setFreehandPts(null);
      return;
    }
    setFreehandPts(null);

    if (dragStartRef.current && dragBox) {
      const w = Math.max(dragBox.w, 0.03);
      const h = Math.max(dragBox.h, 0.02);
      if (dragBox.w > 0.012 || dragBox.h > 0.012) {
        const id = makeId();
        if (activeTool === 'whiteout' || activeTool === 'redact') {
          onCreateAnnotation({
            id,
            docId,
            pageNumber,
            kind: 'whiteout',
            x: dragBox.x,
            y: dragBox.y,
            width: w,
            height: h,
            bgColor: activeTool === 'redact' ? '#000000' : '#FFFFFF',
            updatedAtMs: Date.now(),
          });
          onSelectAnn(id);
        } else if (activeTool === 'highlight') {
          onCreateAnnotation({
            id,
            docId,
            pageNumber,
            kind: 'highlight',
            x: dragBox.x,
            y: dragBox.y,
            width: w,
            height: h,
            color: highlightColor || '#FACC15',
            updatedAtMs: Date.now(),
          });
          onSelectAnn(id);
        } else if (activeTool === 'shape') {
          onCreateAnnotation({
            id,
            docId,
            pageNumber,
            kind: 'shape',
            shapeType: activeShape,
            x: dragBox.x,
            y: dragBox.y,
            width: w,
            height: h,
            color: activeColor,
            updatedAtMs: Date.now(),
          });
          onSelectAnn(id);
        } else if (activeTool === 'translate') {
          onTranslateArea?.(pageNumber, {
            x: dragBox.x,
            y: dragBox.y,
            width: w,
            height: h,
          });
        } else if (activeTool === 'image' && !pendingImageUrl) {
          const canvas = canvasRef.current;
          if (canvas && w >= 0.025 && h >= 0.02) {
            const regionId = `manual_img_p${pageNumber}_${Date.now()}`;
            const rawReg: DetectedImageRegion = {
              id: regionId,
              pageNumber,
              x: dragBox.x,
              y: dragBox.y,
              width: w,
              height: h,
              bgHex: '#FFFFFF',
            };
            const sampled = sampleImageRegionsBgFromCanvas(canvas, [rawReg])[0] || rawReg;
            const cropped = cropRegionFromCanvas(canvas, sampled);
            if (cropped) {
              const now = Date.now();
              const maskAnn = makeImageMaskAnn(sampled, now);
              const liftedId = makeId();
              const liftedAnn: PdfAnnotation = {
                id: liftedId,
                docId,
                pageNumber,
                kind: 'image',
                sourceRegionId: regionId,
                x: sampled.x,
                y: sampled.y,
                width: sampled.width,
                height: sampled.height,
                imageDataUrl: cropped,
                updatedAtMs: now + 1,
              };
              onCreateAnnotationsBatch([maskAnn, liftedAnn]);
              onSelectAnn(liftedId);
            }
          }
        }
      }
      dragStartRef.current = null;
      setDragBox(null);
    }
  };

  const tintFilter =
    tint === 'sepia'
      ? 'sepia(0.32) brightness(0.97) contrast(0.98)'
      : tint === 'night'
        ? 'invert(0.91) hue-rotate(180deg) contrast(0.94)'
        : 'none';

  // Regions that do NOT yet have an active editText annotation covering them
  const uneditedRegions = useMemo(
    () =>
      pageRegions.filter(
        (reg) =>
          !pageAnns.some(
            (a) =>
              a.kind === 'editText' &&
              (a.id === reg.id || a.sourceRegionId === reg.id || boxesOverlapStrongly(a, reg)),
          ),
      ),
    [pageRegions, pageAnns],
  );

  // Embedded PDF images & signatures not yet replaced, moved, or deleted by a user annotation
  const uneditedImages = useMemo(
    () =>
      detectedImages.filter(
        (img) =>
          !pageAnns.some(
            (a) =>
              (a.kind === 'whiteout' || a.kind === 'image' || a.kind === 'signature') &&
              (a.sourceRegionId === img.id || boxesOverlapStrongly(a, img)),
          ),
      ),
    [detectedImages, pageAnns],
  );

  // Create a slightly bleed-padded erasure mask so anti-aliased edge pixels NEVER ghost after Move/Delete/Replace
  const makeImageMaskAnn = (img: DetectedImageRegion, now: number): PdfAnnotation => {
    const padX = 0.003;
    const padY = 0.0025;
    const x = Math.max(0, img.x - padX);
    const y = Math.max(0, img.y - padY);
    const right = Math.min(1, img.x + img.width + padX);
    const bottom = Math.min(1, img.y + img.height + padY);
    return {
      id: makeId(),
      docId,
      pageNumber,
      kind: 'whiteout',
      sourceRegionId: img.id,
      x,
      y,
      width: Math.max(0.01, right - x),
      height: Math.max(0.01, bottom - y),
      bgColor: img.bgHex || '#FFFFFF',
      updatedAtMs: now,
    };
  };

  const handleDeleteDetectedImage = (img: DetectedImageRegion) => {
    onCreateAnnotation(makeImageMaskAnn(img, Date.now()));
    setSelectedDetectedImgId(null);
  };

  const handleDetachDetectedImage = (img: DetectedImageRegion) => {
    const canvas = canvasRef.current;
    const cropped = canvas ? cropRegionFromCanvas(canvas, img) : null;
    if (!cropped) return;
    const now = Date.now();
    const maskAnn = makeImageMaskAnn(img, now);
    const newImgId = makeId();
    const liftedAnn: PdfAnnotation = {
      id: newImgId,
      docId,
      pageNumber,
      kind: img.kind === 'signature' ? 'signature' : 'image',
      sourceRegionId: img.id,
      x: img.x,
      y: img.y,
      width: img.width,
      height: img.height,
      imageDataUrl: cropped,
      updatedAtMs: now + 1,
    };
    onCreateAnnotationsBatch([maskAnn, liftedAnn]);
    setSelectedDetectedImgId(null);
    onSelectAnn(newImgId);
  };

  const handleRotateDetectedImage = async (img: DetectedImageRegion) => {
    const canvas = canvasRef.current;
    const cropped = canvas ? cropRegionFromCanvas(canvas, img) : null;
    if (!cropped) return;
    const { dataUrl: rotatedUrl } = await transformImageDataUrl(cropped, 'rotate90');
    const now = Date.now();
    const maskAnn = makeImageMaskAnn(img, now);
    const pageAspect = pageSize.w / Math.max(1, pageSize.h);
    const pxW = img.width * Math.max(1, pageSize.w);
    const pxH = img.height * Math.max(1, pageSize.h);
    const swappedW = Math.min(0.95, Math.max(0.03, pxH / Math.max(1, pageSize.w)));
    const swappedH = Math.min(0.95, Math.max(0.03, pxW / Math.max(1, pageSize.h)));
    const cx = img.x + img.width / 2;
    const cy = img.y + img.height / 2;
    const nx = Math.max(0, Math.min(1 - swappedW, cx - swappedW / 2));
    const ny = Math.max(0, Math.min(1 - swappedH, cy - swappedH / 2));
    const newImgId = makeId();
    const rotatedAnn: PdfAnnotation = {
      id: newImgId,
      docId,
      pageNumber,
      kind: img.kind === 'signature' ? 'signature' : 'image',
      sourceRegionId: img.id,
      x: Number.isFinite(pageAspect) ? nx : img.x,
      y: Number.isFinite(pageAspect) ? ny : img.y,
      width: Number.isFinite(pageAspect) ? swappedW : img.width,
      height: Number.isFinite(pageAspect) ? swappedH : img.height,
      imageDataUrl: rotatedUrl,
      updatedAtMs: now + 1,
    };
    onCreateAnnotationsBatch([maskAnn, rotatedAnn]);
    setSelectedDetectedImgId(null);
    onSelectAnn(newImgId);
  };

  const handleFlipDetectedImage = async (img: DetectedImageRegion, op: 'flipH' | 'flipV') => {
    const canvas = canvasRef.current;
    const cropped = canvas ? cropRegionFromCanvas(canvas, img) : null;
    if (!cropped) return;
    const { dataUrl: flippedUrl } = await transformImageDataUrl(cropped, op);
    const now = Date.now();
    const maskAnn = makeImageMaskAnn(img, now);
    const newImgId = makeId();
    const flippedAnn: PdfAnnotation = {
      id: newImgId,
      docId,
      pageNumber,
      kind: img.kind === 'signature' ? 'signature' : 'image',
      sourceRegionId: img.id,
      x: img.x,
      y: img.y,
      width: img.width,
      height: img.height,
      imageDataUrl: flippedUrl,
      updatedAtMs: now + 1,
    };
    onCreateAnnotationsBatch([maskAnn, flippedAnn]);
    setSelectedDetectedImgId(null);
    onSelectAnn(newImgId);
  };

  const handleTransformImageAnnotation = async (
    ann: PdfAnnotation,
    op: 'rotate90' | 'flipH' | 'flipV',
  ) => {
    if (!ann.imageDataUrl) return;
    const { dataUrl: nextUrl } = await transformImageDataUrl(ann.imageDataUrl, op);
    if (op === 'rotate90' && pageSize.w > 0 && pageSize.h > 0) {
      const pxW = ann.width * pageSize.w;
      const pxH = ann.height * pageSize.h;
      const swappedW = Math.min(0.95, Math.max(0.03, pxH / pageSize.w));
      const swappedH = Math.min(0.95, Math.max(0.03, pxW / pageSize.h));
      const cx = ann.x + ann.width / 2;
      const cy = ann.y + ann.height / 2;
      onUpdateAnnotation(
        ann.id,
        {
          imageDataUrl: nextUrl,
          x: Math.max(0, Math.min(1 - swappedW, cx - swappedW / 2)),
          y: Math.max(0, Math.min(1 - swappedH, cy - swappedH / 2)),
          width: swappedW,
          height: swappedH,
        },
        true,
      );
      return;
    }
    onUpdateAnnotation(ann.id, { imageDataUrl: nextUrl }, true);
  };

  const handleApplyCropAnnotation = async (ann: PdfAnnotation) => {
    if (!ann.imageDataUrl) return;
    const croppedUrl = await cropImageDataUrl(ann.imageDataUrl, cropDraft);
    const nextX = Math.max(0, Math.min(0.98, ann.x + cropDraft.x * ann.width));
    const nextY = Math.max(0, Math.min(0.98, ann.y + cropDraft.y * ann.height));
    const nextW = Math.max(0.02, Math.min(1 - nextX, cropDraft.width * ann.width));
    const nextH = Math.max(0.015, Math.min(1 - nextY, cropDraft.height * ann.height));
    onUpdateAnnotation(
      ann.id,
      {
        imageDataUrl: croppedUrl,
        x: nextX,
        y: nextY,
        width: nextW,
        height: nextH,
      },
      true,
    );
    setCroppingAnnId(null);
  };

  const handleDuplicateImageAnnotation = (ann: PdfAnnotation) => {
    const cloneId = makeId();
    onCreateAnnotation({
      ...ann,
      id: cloneId,
      sourceRegionId: undefined,
      x: Math.min(1 - ann.width, ann.x + 0.025),
      y: Math.min(1 - ann.height, ann.y + 0.025),
      updatedAtMs: Date.now(),
    });
    onSelectAnn(cloneId);
  };

  const handleReplaceDetectedImageFile = (file: File) => {
    const annIdToReplace = replacingAnnIdRef.current;
    const img = replacingImgRef.current;
    replacingAnnIdRef.current = null;
    replacingImgRef.current = null;
    if (!img && !annIdToReplace) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      if (annIdToReplace) {
        onUpdateAnnotation(annIdToReplace, { imageDataUrl: dataUrl }, true);
        onSelectAnn(annIdToReplace);
        return;
      }
      if (!img) return;
      const now = Date.now();
      const maskAnn = makeImageMaskAnn(img, now);
      const newImgId = makeId();
      const replacedAnn: PdfAnnotation = {
        id: newImgId,
        docId,
        pageNumber,
        kind: img.kind === 'signature' ? 'signature' : 'image',
        sourceRegionId: img.id,
        x: img.x,
        y: img.y,
        width: img.width,
        height: img.height,
        imageDataUrl: dataUrl,
        updatedAtMs: now + 1,
      };
      onCreateAnnotationsBatch([maskAnn, replacedAnn]);
      setSelectedDetectedImgId(null);
      onSelectAnn(newImgId);
    };
    reader.readAsDataURL(file);
  };

  const touchActionClass =
    activeTool === 'draw' ||
    activeTool === 'whiteout' ||
    activeTool === 'redact' ||
    activeTool === 'highlight' ||
    activeTool === 'shape' ||
    activeTool === 'translate' ||
    (activeTool === 'image' && !pendingImageUrl)
      ? 'touch-none'
      : 'touch-auto';

  const isSelectMode = activeTool === 'select';
  const nativeBridge = getDocFlowNative();

  return (
    <div
      ref={(el) => {
        wrapperElRef.current = el;
        registerPageEl(pageNumber, el);
      }}
      data-page-number={pageNumber}
      className={`relative bg-white shadow-sm border border-slate-200 mx-auto ${
        isSelectMode ? 'select-text' : 'select-none'
      }`}
      style={{ width: pageSize.w, height: pageSize.h }}
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block pointer-events-none"
        style={{ filter: tintFilter }}
      />
      {!hasRenderedCanvas && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-50/70 pointer-events-none">
          <span className="text-xs font-medium text-slate-400">Page {pageNumber}</span>
        </div>
      )}

      {/* Native Selectable Text Layer (active in viewing/select mode on Web, Desktop & Android WebView) */}
      {isSelectMode && selectableSpans.length > 0 && (
        <div
          onPointerDown={() => {
            if (selectedAnnId) onSelectAnn(null);
          }}
          className="absolute inset-0 overflow-hidden z-10 select-text cursor-text"
          style={{ userSelect: 'text', WebkitUserSelect: 'text' }}
        >
          {selectableSpans.map((sp) => {
            const fontPx = Math.max(4, sp.fontSizePt * liveScale);
            const targetW = sp.widthNorm * pageSize.w;
            const fontStack = cssFontFamily(sp.fontFamily);
            const measuredW = measureCssTextWidth(sp.str.trimEnd(), fontPx, fontStack, false, false);
            const rawScaleX =
              measuredW > 1 && targetW > 1 ? targetW / measuredW : 1;
            const scaleX = Math.max(0.55, Math.min(1.85, rawScaleX));
            const transformParts: string[] = [];
            if (sp.angleDeg !== 0) transformParts.push(`rotate(${sp.angleDeg}deg)`);
            if (Math.abs(scaleX - 1) > 0.04) transformParts.push(`scaleX(${scaleX.toFixed(3)})`);

            return (
              <span
                key={sp.id}
                className="absolute whitespace-pre text-transparent selection:bg-blue-500/35 leading-none origin-top-left"
                style={{
                  left: `${sp.leftNorm * 100}%`,
                  top: `${sp.topNorm * 100}%`,
                  fontSize: `${fontPx}px`,
                  fontFamily: fontStack,
                  transform: transformParts.length ? transformParts.join(' ') : undefined,
                  userSelect: 'text',
                  WebkitUserSelect: 'text',
                }}
              >
                {sp.str}
              </span>
            );
          })}
        </div>
      )}

      {/* Interactive Fillable PDF AcroForm Overlay (Text, Descriptive Boxes, Dropdowns, Checkboxes & OMR Bubbles) */}
      {acroWidgets &&
        acroWidgets.length > 0 &&
        acroFormValues &&
        acroDirtyFields &&
        onChangeAcroField && (
          <PdfAcroFormOverlay
            widgets={acroWidgets}
            pageWidthPx={pageSize.w}
            pageHeightPx={pageSize.h}
            values={acroFormValues}
            dirtyFields={acroDirtyFields}
            onChangeValue={onChangeAcroField}
            highlightFields={acroHighlightFields}
            textFormat={
              acroTextFormat || {
                fontFamily: 'Helvetica',
                fontSize: 10,
                textColorHex: '#0f172a',
                textAlign: 'left',
              }
            }
            useCustomFormat={acroUseCustomFormat}
            interactive={isSelectMode}
            signaturePreviews={acroSignaturePreviews}
            onRequestSignField={onRequestSignAcroField}
            onClearSignField={onClearAcroSignField}
            lockedFieldNames={acroLockedFieldNames}
            unlockedFieldNames={acroUnlockedFieldNames}
            lockReason={acroLockReason}
            timedSessionPhase={timedSessionPhase}
            timedStartLabel={timedStartLabel}
            timedTimerText={timedTimerText}
            onClickStartButton={onClickStartButton}
            indicPhoneticLang={acroIndicLang}
          />
        )}

      {/* Clickable PDF Hyperlinks Layer (external URLs & internal page destinations in viewing mode) */}
      {isSelectMode && pageLinks.length > 0 && (
        <div className="absolute inset-0 pointer-events-none z-20">
          {pageLinks.map((lnk) => {
            const boxStyle: React.CSSProperties = {
              left: `${lnk.leftNorm * 100}%`,
              top: `${lnk.topNorm * 100}%`,
              width: `${lnk.widthNorm * 100}%`,
              height: `${lnk.heightNorm * 100}%`,
            };

            if (lnk.url) {
              return (
                <a
                  key={lnk.id}
                  href={lnk.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={lnk.title || lnk.url}
                  aria-label={`Open link ${lnk.url}`}
                  onClick={(e) => {
                    // If user dragged to select text across a link, do not trigger navigation
                    const sel = window.getSelection?.()?.toString().trim();
                    if (sel && sel.length > 0) {
                      e.preventDefault();
                      return;
                    }
                    if (nativeBridge?.openExternal) {
                      e.preventDefault();
                      void nativeBridge.openExternal(lnk.url!);
                    }
                  }}
                  style={boxStyle}
                  className="absolute pointer-events-auto cursor-pointer rounded-[2px] hover:bg-blue-500/15 hover:ring-1 hover:ring-blue-500/50 active:bg-blue-500/25 transition-colors"
                />
              );
            }

            if (lnk.destPage) {
              return (
                <button
                  key={lnk.id}
                  type="button"
                  title={lnk.title || `Go to page ${lnk.destPage}`}
                  aria-label={`Go to page ${lnk.destPage}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    const sel = window.getSelection?.()?.toString().trim();
                    if (sel && sel.length > 0) return;
                    onJumpToPage(lnk.destPage!);
                  }}
                  style={boxStyle}
                  className="absolute pointer-events-auto cursor-pointer rounded-[2px] hover:bg-blue-500/15 hover:ring-1 hover:ring-blue-500/50 active:bg-blue-500/25 transition-colors"
                />
              );
            }
            return null;
          })}
        </div>
      )}

      {/* Interactive Annotation & Sejda In-Place Edit Layer */}
      <div
        ref={overlayRef}
        onPointerDown={handleOverlayPointerDown}
        onPointerMove={handleOverlayPointerMove}
        onPointerUp={handleOverlayPointerUp}
        onPointerCancel={handleOverlayPointerUp}
        className={`absolute inset-0 z-[15] ${touchActionClass} ${
          activeTool === 'select'
            ? 'pointer-events-none cursor-default'
            : activeTool === 'addText' || activeTool === 'editText'
              ? 'cursor-text'
              : 'cursor-crosshair'
        }`}
      >
        {/* Hidden image picker for replacing an embedded PDF image or image annotation in place */}
        <input
          ref={replaceImgInputRef}
          type="file"
          accept="image/*"
          aria-label="Replace PDF image"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleReplaceDetectedImageFile(f);
            e.target.value = '';
          }}
          className="hidden"
        />

        {/* Adobe / Sejda-Style Embedded PDF Image & Signature Recognition (Expand/Crop Bounds, Move/Resize, Rotate, Flip, Replace, Delete) */}
        {(activeTool === 'editText' || activeTool === 'image' || activeTool === 'signature') &&
          uneditedImages.map((img) => {
            const isImgSelected = selectedDetectedImgId === img.id;
            const isSig = img.kind === 'signature';
            const showBarInside = img.y < 0.08;
            const startResizeDetected = (e: React.PointerEvent, handle: BoxHandle) => {
              e.stopPropagation();
              e.preventDefault();
              const pt = toNorm(e.clientX, e.clientY);
              resizingDetectedImgRef.current = {
                id: img.id,
                handle,
                startX: pt.x,
                startY: pt.y,
                origX: img.x,
                origY: img.y,
                origW: img.width,
                origH: img.height,
                resized: false,
              };
              if (overlayRef.current) overlayRef.current.style.pointerEvents = 'auto';
              overlayRef.current?.setPointerCapture(e.pointerId);
            };
            const handleColorBorder = isSig ? 'border-emerald-600' : 'border-indigo-600';
            return (
              <div
                key={img.id}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  if (justMovedRef.current) return;
                  onSelectAnn(null);
                  onStartEditAnn(null);
                  setSelectedDetectedImgId((curr) => (curr === img.id ? null : img.id));
                }}
                title={
                  isSig
                    ? 'Detected signature — click to expand/crop area, Move, Rotate, Flip, Replace, or Delete'
                    : 'Detected PDF image — click to expand/crop area, Move, Rotate, Flip, Replace, or Delete'
                }
                className={`absolute pointer-events-auto rounded-[3px] transition-colors cursor-pointer group/img ${
                  isImgSelected
                    ? isSig
                      ? 'z-[35] border-2 border-emerald-600 bg-emerald-500/10 ring-2 ring-emerald-500/30'
                      : 'z-[35] border-2 border-indigo-600 bg-indigo-500/10 ring-2 ring-indigo-500/30'
                    : activeTool === 'image' || activeTool === 'signature'
                      ? isSig
                        ? 'z-[22] border-2 border-dashed border-emerald-500/80 bg-emerald-500/5 hover:border-emerald-700 hover:bg-emerald-500/15'
                        : 'z-[22] border-2 border-dashed border-indigo-500/75 bg-indigo-500/5 hover:border-indigo-700 hover:bg-indigo-500/15'
                      : isSig
                        ? 'z-[18] border border-dashed border-emerald-500/70 hover:border-emerald-600 hover:bg-emerald-500/12'
                        : 'z-[18] border border-dashed border-indigo-400/65 hover:border-indigo-600 hover:bg-indigo-500/12'
                }`}
                style={{
                  left: `${img.x * 100}%`,
                  top: `${img.y * 100}%`,
                  width: `${img.width * 100}%`,
                  height: `${img.height * 100}%`,
                }}
              >
                {!isImgSelected && (
                  <span
                    className={`absolute top-1 left-1 px-1.5 py-0.5 rounded ${
                      isSig ? 'bg-emerald-600/90' : 'bg-indigo-600/90'
                    } text-white text-[9px] font-semibold tracking-wide pointer-events-none transition-opacity ${
                      activeTool === 'image' || activeTool === 'signature'
                        ? 'opacity-90'
                        : 'opacity-0 group-hover/img:opacity-95'
                    }`}
                  >
                    {isSig ? 'Signature' : 'Image'}
                  </span>
                )}
                {isImgSelected && (
                  <>
                    <div
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      className={`absolute left-0 ${
                        showBarInside ? 'top-1.5' : '-top-9'
                      } z-[45] inline-flex items-center gap-1 px-1.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-medium shadow-xl border border-slate-700 whitespace-nowrap`}
                    >
                      <button
                        type="button"
                        onClick={() => handleDetachDetectedImage(img)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-500 text-white"
                        title="Detach selected area to move, resize, crop or edit freely"
                      >
                        <Move className="w-3 h-3" />
                        Move / Resize
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          replacingAnnIdRef.current = null;
                          replacingImgRef.current = img;
                          replaceImgInputRef.current?.click();
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white"
                        title="Replace with a new image or signature from your device"
                      >
                        <ImagePlus className="w-3 h-3" />
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRotateDetectedImage(img)}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-100"
                        title="Rotate 90° clockwise"
                      >
                        <RotateCw className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleFlipDetectedImage(img, 'flipH')}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-100"
                        title="Flip horizontally"
                      >
                        <FlipHorizontal2 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleFlipDetectedImage(img, 'flipV')}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-100"
                        title="Flip vertically"
                      >
                        <FlipVertical2 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDetectedImage(img)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-600 hover:bg-red-500 text-white"
                        title="Remove cleanly from page"
                      >
                        <Trash2 className="w-3 h-3" />
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedDetectedImgId(null)}
                        className="p-0.5 rounded hover:bg-slate-700 text-slate-300"
                        title="Close menu"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-slate-900/90 text-slate-100 text-[9px] font-medium whitespace-nowrap pointer-events-none shadow">
                      Drag corners or edges to expand / crop area
                    </span>
                    {/* 8 interactive handles to expand or shrink the detected image/signature area */}
                    <div
                      role="presentation"
                      onPointerDown={(e) => startResizeDetected(e, 'nw')}
                      onClick={(e) => e.stopPropagation()}
                      title="Drag to expand or shrink top-left"
                      className={`absolute -top-1.5 -left-1.5 z-[40] w-3.5 h-3.5 rounded-full bg-white border-2 ${handleColorBorder} shadow cursor-nwse-resize touch-none`}
                    />
                    <div
                      role="presentation"
                      onPointerDown={(e) => startResizeDetected(e, 'n')}
                      onClick={(e) => e.stopPropagation()}
                      title="Drag to expand or shrink top edge"
                      className={`absolute -top-1.5 left-1/2 -translate-x-1/2 z-[40] w-5 h-2.5 rounded-full bg-white border-2 ${handleColorBorder} shadow cursor-ns-resize touch-none`}
                    />
                    <div
                      role="presentation"
                      onPointerDown={(e) => startResizeDetected(e, 'ne')}
                      onClick={(e) => e.stopPropagation()}
                      title="Drag to expand or shrink top-right"
                      className={`absolute -top-1.5 -right-1.5 z-[40] w-3.5 h-3.5 rounded-full bg-white border-2 ${handleColorBorder} shadow cursor-nesw-resize touch-none`}
                    />
                    <div
                      role="presentation"
                      onPointerDown={(e) => startResizeDetected(e, 'e')}
                      onClick={(e) => e.stopPropagation()}
                      title="Drag to expand or shrink right edge"
                      className={`absolute top-1/2 -right-1.5 -translate-y-1/2 z-[40] w-2.5 h-5 rounded-full bg-white border-2 ${handleColorBorder} shadow cursor-ew-resize touch-none`}
                    />
                    <div
                      role="presentation"
                      onPointerDown={(e) => startResizeDetected(e, 'se')}
                      onClick={(e) => e.stopPropagation()}
                      title="Drag to expand or shrink bottom-right"
                      className={`absolute -bottom-1.5 -right-1.5 z-[40] w-3.5 h-3.5 rounded-full bg-white border-2 ${handleColorBorder} shadow cursor-nwse-resize touch-none`}
                    />
                    <div
                      role="presentation"
                      onPointerDown={(e) => startResizeDetected(e, 's')}
                      onClick={(e) => e.stopPropagation()}
                      title="Drag to expand or shrink bottom edge"
                      className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 z-[40] w-5 h-2.5 rounded-full bg-white border-2 ${handleColorBorder} shadow cursor-ns-resize touch-none`}
                    />
                    <div
                      role="presentation"
                      onPointerDown={(e) => startResizeDetected(e, 'sw')}
                      onClick={(e) => e.stopPropagation()}
                      title="Drag to expand or shrink bottom-left"
                      className={`absolute -bottom-1.5 -left-1.5 z-[40] w-3.5 h-3.5 rounded-full bg-white border-2 ${handleColorBorder} shadow cursor-nesw-resize touch-none`}
                    />
                    <div
                      role="presentation"
                      onPointerDown={(e) => startResizeDetected(e, 'w')}
                      onClick={(e) => e.stopPropagation()}
                      title="Drag to expand or shrink left edge"
                      className={`absolute top-1/2 -left-1.5 -translate-y-1/2 z-[40] w-2.5 h-5 rounded-full bg-white border-2 ${handleColorBorder} shadow cursor-ew-resize touch-none`}
                    />
                  </>
                )}
              </div>
            );
          })}

        {/* Sejda-Style Clickable Existing Text Lines (only shown for unedited regions when Edit Text is active) */}
        {activeTool === 'editText' &&
          uneditedRegions.map((reg, regIdx) => (
            <button
              key={`${reg.id}_${regIdx}`}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedDetectedImgId(null);
                handleClickExistingRegion(reg);
              }}
              title="Click or tap to edit this text in place (preserves font, color & table lines)"
              className="absolute z-[16] border border-blue-400/30 hover:border-blue-600 hover:bg-blue-500/12 active:bg-blue-500/20 transition-colors rounded-[2px] text-left cursor-text"
              style={{
                left: `${reg.x * 100}%`,
                top: `${reg.y * 100}%`,
                width: `${reg.width * 100}%`,
                height: `${reg.height * 100}%`,
              }}
            />
          ))}

        {/* Legacy Print-Press Click-to-Convert Outlines (triggers instant AI Unicode conversion on click instead of showing raw PUA tofu!) */}
        {activeTool === 'editText' &&
          uneditedRegions.length === 0 &&
          legacyHintRegions &&
          legacyHintRegions.length > 0 &&
          legacyHintRegions.map((hint, hIdx) => (
            <button
              key={`legacy_hint_${hint.id}_${hIdx}`}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedDetectedImgId(null);
                onRequestLegacyConvert?.(pageNumber, hint);
              }}
              title="Legacy print-press font detected — click to convert this page to clean editable Unicode text with AI"
              className="absolute z-[16] border border-dashed border-amber-500/40 hover:border-amber-600 hover:bg-amber-400/15 active:bg-amber-400/25 transition-colors rounded-[2px] text-left cursor-pointer"
              style={{
                left: `${hint.x * 100}%`,
                top: `${hint.y * 100}%`,
                width: `${hint.width * 100}%`,
                height: `${hint.height * 100}%`,
              }}
            />
          ))}

        {/* Live Translate Click-to-Translate Line Outlines (click any sentence OR drag anywhere to translate any word/area!) */}
        {activeTool === 'translate' &&
          (pageRegions.length > 0 ? pageRegions : legacyHintRegions || []).map((reg, tIdx) => (
            <button
              key={`tr_hint_${reg.id}_${tIdx}`}
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onTranslateArea?.(
                  pageNumber,
                  { x: reg.x, y: reg.y, width: reg.width, height: reg.height },
                  pageRegions.length > 0 ? reg.text : undefined,
                  reg,
                );
              }}
              title="Click to translate this line in place, or drag a box around any word/phrase"
              className="absolute z-16 border border-emerald-500/35 hover:border-emerald-600 hover:bg-emerald-400/18 active:bg-emerald-500/25 transition-colors rounded-[2px] text-left cursor-pointer"
              style={{
                left: `${reg.x * 100}%`,
                top: `${reg.y * 100}%`,
                width: `${reg.width * 100}%`,
                height: `${reg.height * 100}%`,
              }}
            />
          ))}

        {/* Existing Annotations & Sejda In-Place Text Replacements */}
        {pageAnns.map((ann, annIdx) => {
          const isSelected = selectedAnnId === ann.id;
          const isEditing = editingAnnId === ann.id;

          if (ann.kind === 'draw' && ann.points && ann.points.length > 1) {
            const pathD = ann.points
              .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x * 100} ${p.y * 100}`)
              .join(' ');
            return (
              <React.Fragment key={`${ann.id}_${annIdx}`}>
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onSelectAnn(ann.id);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectAnn(ann.id);
                  }}
                  className={`absolute inset-0 w-full h-full pointer-events-auto cursor-pointer ${
                    isSelected ? 'ring-1 ring-blue-600' : ''
                  }`}
                >
                  <path
                    d={pathD}
                    fill="none"
                    stroke={ann.color || '#1D4ED8'}
                    strokeWidth="0.45"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {isSelected && (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                    }}
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteAnnotation(ann.id);
                    }}
                    title="Delete drawing"
                    aria-label="Delete drawing"
                    style={{
                      left: `calc(${Math.min(0.96, ann.x + ann.width) * 100}% - 10px)`,
                      top: `calc(${Math.max(0.02, ann.y) * 100}% - 12px)`,
                    }}
                    className="absolute pointer-events-auto z-40 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow-md hover:bg-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </React.Fragment>
            );
          }

          // SEJDA DIFFERENTIAL IN-PLACE TEXT EDITING:
          // Preserves unchanged original PDF text untouched (e.g. "View Statement" -> "View Statements"
          // draws ONLY "s" right beside "View Statement" on the exact alphabetic baseline in the exact matching font/italic/size/color!)
          if (ann.kind === 'editText') {
            const diff = computeDifferentialEdit(ann);
            const origLeftPx = (ann.origX ?? ann.x) * pageSize.w;
            const origTopPx = (ann.origY ?? ann.y) * pageSize.h;
            const origWidthPx = (ann.origWidth ?? ann.width) * pageSize.w;
            const origHeightPx = (ann.origHeight ?? ann.height) * pageSize.h;

            const hasMoved =
              (ann.origX !== undefined && Math.abs(ann.x - ann.origX) > 0.0015) ||
              (ann.origY !== undefined && Math.abs(ann.y - ann.origY) > 0.0015);
            const deltaYPx =
              ann.origY !== undefined ? (ann.y - ann.origY) * pageSize.h : 0;

            const annTextStr = ann.text || '';
            const isComplexShaping = hasComplexShapingScript(annTextStr);
            const hasNonLatinText = hasNonLatinScript(annTextStr);
            // Only honor ann.cssFont for non-Latin if it starts with a full OpenType webfont (never a stripped PDF subset font like "g_d0_f3")
            const hasWorldWebFont = Boolean(ann.cssFont && /^"?Noto\s+(?:Sans|Serif)/i.test(ann.cssFont.trim()));
            const resolvedFontStack =
              isComplexShaping ||
              (ann.origFontFamily && ann.fontFamily !== ann.origFontFamily) ||
              (hasNonLatinText && !hasWorldWebFont)
                ? cssFontFamily(ann.fontFamily, annTextStr)
                : ann.cssFont || cssFontFamily(ann.fontFamily, annTextStr);
            const complexShapingStyle: React.CSSProperties = isComplexShaping
              ? {
                  fontFeatureSettings:
                    '"liga" 1, "clig" 1, "ccmp" 1, "abvs" 1, "blws" 1, "psts" 1, "haln" 1, "akhn" 1',
                  fontVariantLigatures: 'common-ligatures contextual',
                  letterSpacing: '0px',
                  textRendering: 'optimizeLegibility',
                }
              : {};

            // Guarantee readable foreground/background contrast during inline editing
            const rawEditBg = ann.bgColor || '#FFFFFF';
            let safeEditFg = ann.color || '#111827';
            const hexLum = (hex: string): number | null => {
              const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
              if (!m) return null;
              const n = parseInt(m[1], 16);
              return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
            };
            const bgLumVal = hexLum(rawEditBg);
            const fgLumVal = hexLum(safeEditFg);
            if (bgLumVal !== null && fgLumVal !== null && Math.abs(bgLumVal - fgLumVal) < 65) {
              safeEditFg = bgLumVal < 128 ? '#FFFFFF' : '#111827';
            }

            const baseFontPx = Math.max(5, (ann.fontSize || 12) * liveScale);
            const drawTextLines = diff.drawText.split('\n');
            const isMultiLine = drawTextLines.length > 1;
            const maxAvailDrawPx = Math.max(12, diff.availableDrawWidth * pageSize.w);

            let displayFontPx = baseFontPx;
            const measuredDrawPx = measureCssTextWidth(
              drawTextLines[0] || '',
              baseFontPx,
              resolvedFontStack,
              ann.bold,
              ann.italic,
            );
            if (!isMultiLine && measuredDrawPx > maxAvailDrawPx && measuredDrawPx > 0) {
              displayFontPx = Math.max(5, baseFontPx * (maxAvailDrawPx / measuredDrawPx));
            }
            const actualDrawWidthPx = isMultiLine
              ? maxAvailDrawPx
              : Math.min(maxAvailDrawPx, measuredDrawPx);

            const baselinePx =
              (ann.baselineY !== undefined
                ? ann.baselineY * pageSize.h
                : origTopPx + baseFontPx * 0.85) + deltaYPx;

            const drawXPx = diff.drawX * pageSize.w;
            const maskPadLeftPx = diff.preservePrefixLen > 0 ? 0.35 : 0.9;
            const maskLeftPx = Math.max(0, diff.maskX * pageSize.w - maskPadLeftPx);
            const maskTopPx = Math.max(0, diff.maskY * pageSize.h - 0.35);
            const maskWidthPx = Math.min(
              pageSize.w - maskLeftPx,
              diff.maskW * pageSize.w + maskPadLeftPx + 1.2,
            );
            const maskBottomExtraPx = ann.origUnderline ? Math.max(2.5, displayFontPx * 0.22) : 0.7;
            const maskHeightPx = Math.min(pageSize.h - maskTopPx, diff.maskH * pageSize.h + maskBottomExtraPx);

            // Hitbox tracks moved position when dragged, or spans full differential text in place
            const hitLeftPx = hasMoved ? ann.x * pageSize.w : Math.min(origLeftPx, drawXPx);
            const hitTopPx = hasMoved ? ann.y * pageSize.h : origTopPx;
            const hitRightPx = hasMoved
              ? hitLeftPx + Math.max(origWidthPx, actualDrawWidthPx + 8)
              : Math.max(origLeftPx + origWidthPx, drawXPx + actualDrawWidthPx + 4);
            const hitWidthPx = Math.max(20, hitRightPx - hitLeftPx);
            const hitHeightPx = Math.max(origHeightPx, displayFontPx * 1.15);

            // Direct on-document inline input geometry (sits directly on top of the PDF text with exact font/style/background)
            const fullText = annTextStr;
            const isTallIndicScript = /[\u0900-\u0D7F\u0E00-\u0E7F\u0600-\u06FF]/.test(fullText);
            const fullTextIsMultiLine = fullText.includes('\n');
            const fullTextLines = fullText.split('\n');
            const measuredFullPx = Math.max(
              ...fullTextLines.map((ln) =>
                measureCssTextWidth(ln || ' ', displayFontPx, resolvedFontStack, ann.bold, ann.italic),
              ),
              0,
            );
            const inlineLeftPx = hasMoved ? ann.x * pageSize.w : origLeftPx;
            const lineHeightMult = isTallIndicScript ? 1.46 : 1.2;
            const inlineLineHeightPx = Math.max(origHeightPx, displayFontPx * lineHeightMult);
            const inlineHeightPx = fullTextIsMultiLine
              ? Math.max(inlineLineHeightPx, fullTextLines.length * displayFontPx * lineHeightMult + 4)
              : inlineLineHeightPx;
            const alignedTopPx = Math.max(
              0,
              baselinePx - inlineLineHeightPx * (isTallIndicScript ? 0.72 : 0.82),
            );
            const inlineTopPx =
              Math.abs(alignedTopPx - hitTopPx) <= (isTallIndicScript ? 6 : 4)
                ? alignedTopPx
                : hitTopPx;
            const maxInlineWidthPx = Math.max(28, pageSize.w - inlineLeftPx - 4);
            const inlineWidthPx = Math.min(
              maxInlineWidthPx,
              Math.max(origWidthPx + 8, measuredFullPx + 16, 34),
            );

            // Compact formatting-only toolbar positioned cleanly above/below the directly edited text (no separate text input!)
            const showAbove = inlineTopPx > 46;
            const toolbarLeftPx = Math.max(
              6,
              Math.min(pageSize.w - 340, inlineLeftPx),
            );

            const startDragEditText = (e: React.PointerEvent) => {
              e.stopPropagation();
              onSelectAnn(ann.id);
              const pt = toNorm(e.clientX, e.clientY);
              movingRef.current = {
                id: ann.id,
                startX: pt.x,
                startY: pt.y,
                origX: ann.x,
                origY: ann.y,
                moved: false,
              };
              if (overlayRef.current) overlayRef.current.style.pointerEvents = 'auto';
              overlayRef.current?.setPointerCapture(e.pointerId);
            };

            return (
              <React.Fragment key={`${ann.id}_${annIdx}`}>
                {/* 1. Background Mask — covers original text cleanly (full span while editing directly, tight diff after Done) */}
                {isEditing ? (
                  <div
                    className="absolute pointer-events-none"
                    style={{
                      left: Math.max(0, origLeftPx - 1),
                      top: Math.max(0, origTopPx - (isTallIndicScript ? 2 : 0.5)),
                      width: Math.min(pageSize.w - Math.max(0, origLeftPx - 1), origWidthPx + 2),
                      height: Math.min(
                        pageSize.h - Math.max(0, origTopPx - (isTallIndicScript ? 2 : 0.5)),
                        origHeightPx + maskBottomExtraPx + (isTallIndicScript ? 3.5 : 0),
                      ),
                      backgroundColor: rawEditBg,
                      zIndex: 12,
                    }}
                  />
                ) : (
                  diff.needsMask &&
                  diff.maskW > 0 && (
                    <div
                      className="absolute pointer-events-none"
                      style={{
                        left: maskLeftPx,
                        top: Math.max(0, maskTopPx - (isTallIndicScript ? 1.5 : 0)),
                        width: maskWidthPx,
                        height: Math.min(
                          pageSize.h - Math.max(0, maskTopPx - (isTallIndicScript ? 1.5 : 0)),
                          maskHeightPx + (isTallIndicScript ? 3 : 0),
                        ),
                        backgroundColor: rawEditBg,
                        zIndex: 12,
                      }}
                    />
                  )
                )}

                {/* 2. Pixel-Exact SVG Alphabetic-Baseline Differential / Moved Text (hidden while editing directly on document) */}
                {!isEditing && diff.drawText.length > 0 && (
                  <svg
                    width={pageSize.w}
                    height={pageSize.h}
                    viewBox={`0 0 ${pageSize.w} ${pageSize.h}`}
                    className="absolute inset-0 pointer-events-none overflow-visible"
                    style={{ zIndex: 15 }}
                  >
                    {drawTextLines.map((line, idx) => {
                      const lineY = baselinePx + idx * displayFontPx * lineHeightMult;
                      const lineW = ann.underline
                        ? measureCssTextWidth(line, displayFontPx, resolvedFontStack, ann.bold, ann.italic)
                        : 0;
                      return (
                        <React.Fragment key={idx}>
                          <text
                            x={drawXPx}
                            y={lineY}
                            dominantBaseline="alphabetic"
                            direction={isRtlScriptText(line) ? 'rtl' : 'ltr'}
                            unicodeBidi="plaintext"
                            fill={safeEditFg}
                            fontFamily={resolvedFontStack}
                            fontSize={displayFontPx}
                            fontWeight={ann.bold ? 700 : 400}
                            fontStyle={ann.italic ? 'italic' : 'normal'}
                            style={{ whiteSpace: 'pre', ...complexShapingStyle }}
                          >
                            {line}
                          </text>
                          {ann.underline && lineW > 1 && (
                            <line
                              x1={drawXPx}
                              y1={lineY + Math.max(1.2, displayFontPx * 0.14)}
                              x2={drawXPx + Math.min(maxAvailDrawPx, lineW)}
                              y2={lineY + Math.max(1.2, displayFontPx * 0.14)}
                              stroke={safeEditFg}
                              strokeWidth={Math.max(0.8, displayFontPx * 0.068)}
                            />
                          )}
                        </React.Fragment>
                      );
                    })}
                  </svg>
                )}

                {/* 3. Direct On-Document Inline Text Editor OR Click-to-Re-Edit Hitbox */}
                {isEditing ? (
                  <>
                    {fullTextIsMultiLine ? (
                      <textarea
                        ref={(el) => {
                          inlineEditInputRef.current = el;
                        }}
                        dir={isRtlScriptText(fullText) ? 'rtl' : 'ltr'}
                        value={fullText}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          onUpdateAnnotation(ann.id, { text: e.target.value }, false)
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
                            e.preventDefault();
                            onFinishEditAnn(ann);
                          }
                        }}
                        spellCheck={false}
                        aria-label="Edit text directly on document"
                        className="absolute pointer-events-auto resize-none overflow-hidden rounded-[2px] outline-none"
                        style={{
                          left: inlineLeftPx,
                          top: inlineTopPx,
                          width: inlineWidthPx,
                          height: inlineHeightPx,
                          zIndex: 35,
                          padding: isTallIndicScript ? '1px 3px' : 0,
                          margin: 0,
                          border: 'none',
                          outline: '1.5px solid #2563EB',
                          boxShadow: '0 0 0 2px rgba(37, 99, 235, 0.18)',
                          backgroundColor: rawEditBg,
                          color: safeEditFg,
                          caretColor: '#2563EB',
                          fontFamily: resolvedFontStack,
                          fontSize: `${displayFontPx}px`,
                          lineHeight: lineHeightMult,
                          fontWeight: ann.bold ? 700 : 400,
                          fontStyle: ann.italic ? 'italic' : 'normal',
                          textDecoration: ann.underline ? 'underline' : 'none',
                          ...complexShapingStyle,
                        }}
                      />
                    ) : (
                      <input
                        ref={(el) => {
                          inlineEditInputRef.current = el;
                        }}
                        type="text"
                        dir={isRtlScriptText(fullText) ? 'rtl' : 'ltr'}
                        value={fullText}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          onUpdateAnnotation(ann.id, { text: e.target.value }, false)
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === 'Escape') {
                            e.preventDefault();
                            onFinishEditAnn(ann);
                          }
                        }}
                        spellCheck={false}
                        aria-label="Edit text directly on document"
                        className="absolute pointer-events-auto rounded-[2px] outline-none"
                        style={{
                          left: inlineLeftPx,
                          top: inlineTopPx,
                          width: inlineWidthPx,
                          height: inlineHeightPx,
                          zIndex: 35,
                          padding: isTallIndicScript ? '1px 3px' : '0 2px 0 0',
                          margin: 0,
                          border: 'none',
                          outline: '1.5px solid #2563EB',
                          boxShadow: '0 0 0 2px rgba(37, 99, 235, 0.18)',
                          backgroundColor: rawEditBg,
                          color: safeEditFg,
                          caretColor: '#2563EB',
                          fontFamily: resolvedFontStack,
                          fontSize: `${displayFontPx}px`,
                          lineHeight: `${inlineHeightPx}px`,
                          fontWeight: ann.bold ? 700 : 400,
                          fontStyle: ann.italic ? 'italic' : 'normal',
                          textDecoration: ann.underline ? 'underline' : 'none',
                          ...complexShapingStyle,
                        }}
                      />
                    )}

                    {/* Compact Desktop Formatting-Only Toolbar (no separate text input box!) */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      onPointerDown={(e) => e.stopPropagation()}
                      className="hidden sm:inline-flex pointer-events-auto items-center gap-1 px-2 py-1 bg-slate-900/95 text-white rounded-lg shadow-xl border border-slate-700 absolute z-40 whitespace-nowrap"
                      style={{
                        left: toolbarLeftPx,
                        ...(showAbove
                          ? { top: Math.max(4, inlineTopPx - 40) }
                          : { top: inlineTopPx + inlineHeightPx + 8 }),
                      }}
                    >
                      <button
                        type="button"
                        onPointerDown={startDragEditText}
                        onClick={(e) => e.stopPropagation()}
                        title="Drag to move this text block"
                        aria-label="Move text block"
                        className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-move touch-none"
                      >
                        <Move className="w-3 h-3" />
                      </button>
                      <select
                        value={ann.fontFamily || 'Helvetica'}
                        onChange={(e) =>
                          onUpdateAnnotation(ann.id, {
                            fontFamily: e.target.value as 'Helvetica' | 'Times' | 'Courier',
                          })
                        }
                        className="bg-slate-800 text-white text-[11px] px-1.5 py-0.5 rounded border border-slate-700 outline-none"
                      >
                        <option value="Helvetica">Sans</option>
                        <option value="Times">Serif</option>
                        <option value="Courier">Mono</option>
                      </select>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() =>
                          onUpdateAnnotation(ann.id, {
                            fontSize: Math.max(6, Math.round(((ann.fontSize || 12) - 0.5) * 2) / 2),
                          })
                        }
                        title="Decrease font size"
                        className="p-1 hover:bg-slate-700 rounded"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-[11px] font-mono tabular-nums px-0.5">
                        {ann.fontSize || 12}pt
                      </span>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() =>
                          onUpdateAnnotation(ann.id, {
                            fontSize: Math.min(72, Math.round(((ann.fontSize || 12) + 0.5) * 2) / 2),
                          })
                        }
                        title="Increase font size"
                        className="p-1 hover:bg-slate-700 rounded"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => onUpdateAnnotation(ann.id, { bold: !ann.bold })}
                        title="Bold"
                        className={`p-1 rounded ${ann.bold ? 'bg-blue-600 text-white' : 'hover:bg-slate-700'}`}
                      >
                        <Bold className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => onUpdateAnnotation(ann.id, { italic: !ann.italic })}
                        title="Italic"
                        className={`p-1 rounded ${ann.italic ? 'bg-blue-600 text-white' : 'hover:bg-slate-700'}`}
                      >
                        <Italic className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => onUpdateAnnotation(ann.id, { underline: !ann.underline })}
                        title="Underline"
                        className={`p-1 rounded ${ann.underline ? 'bg-blue-600 text-white' : 'hover:bg-slate-700'}`}
                      >
                        <Underline className="w-3 h-3" />
                      </button>
                      <label
                        title="Text color"
                        className="inline-flex items-center px-0.5 cursor-pointer"
                      >
                        <input
                          type="color"
                          value={ann.color || '#111827'}
                          onChange={(e) => onUpdateAnnotation(ann.id, { color: e.target.value })}
                          className="w-4 h-4 rounded border border-slate-600 bg-transparent cursor-pointer"
                        />
                      </label>
                      <label
                        title="Background cover color"
                        className="inline-flex items-center px-0.5 cursor-pointer"
                      >
                        <input
                          type="color"
                          value={ann.bgColor || '#FFFFFF'}
                          onChange={(e) => onUpdateAnnotation(ann.id, { bgColor: e.target.value })}
                          className="w-4 h-4 rounded border border-slate-600 bg-transparent cursor-pointer"
                        />
                      </label>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickTranslateInlineAnn?.(ann);
                        }}
                        title="Translate this line on the spot"
                        className="p-1 hover:bg-emerald-600 rounded text-emerald-300 hover:text-white"
                      >
                        <Languages className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteAnnotation(ann.id);
                        }}
                        title="Revert to original PDF text"
                        className="p-1 hover:bg-slate-700 rounded text-slate-300 hover:text-white"
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdateAnnotation(ann.id, { text: '' });
                          onStartEditAnn(null);
                        }}
                        title="Erase this text"
                        className="p-1 hover:bg-red-600 rounded text-red-300 hover:text-white"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => onFinishEditAnn(ann)}
                        title="Done editing (Enter)"
                        className="inline-flex items-center gap-0.5 px-2 py-0.5 text-[11px] font-medium bg-blue-600 hover:bg-blue-500 rounded text-white"
                      >
                        <Check className="w-3 h-3" />
                        Done
                      </button>
                    </div>
                  </>
                ) : (
                  <div
                    onPointerDown={(e) => {
                      e.stopPropagation();
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (justMovedRef.current) return;
                      if (editingAnnId && editingAnnId !== ann.id) {
                        const prevEdit = pageAnns.find((a) => a.id === editingAnnId);
                        if (prevEdit && prevEdit.kind === 'editText') {
                          onFinishEditAnn(prevEdit);
                        }
                      }
                      onSelectAnn(ann.id);
                      onStartEditAnn(ann.id);
                    }}
                    title="Click to edit text directly on document"
                    className={`absolute pointer-events-auto rounded-[2px] transition-colors cursor-text ${
                      isSelected
                        ? 'z-[20] ring-1 ring-blue-600 bg-blue-500/5'
                        : activeTool === 'editText'
                          ? 'z-[18] hover:ring-1 hover:ring-blue-500/80 hover:bg-blue-500/8'
                          : 'z-[18] hover:ring-1 hover:ring-blue-400/60'
                    }`}
                    style={{
                      left: hitLeftPx,
                      top: hitTopPx,
                      width: hitWidthPx,
                      height: hitHeightPx,
                    }}
                  >
                    {isSelected && (
                      <>
                        <button
                          type="button"
                          onPointerDown={startDragEditText}
                          onClick={(e) => e.stopPropagation()}
                          title="Drag to move this text block"
                          aria-label="Move text block"
                          className="absolute -top-6 left-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-600 text-white text-[10px] font-semibold shadow cursor-move touch-none whitespace-nowrap"
                        >
                          <Move className="w-3 h-3" />
                          Move
                        </button>
                        <button
                          type="button"
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                          }}
                          onMouseDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteAnnotation(ann.id);
                          }}
                          title="Delete / revert this text edit"
                          aria-label="Delete text edit"
                          className="absolute -top-3 -right-3 z-40 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow-md hover:bg-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>
                )}
              </React.Fragment>
            );
          }

          // Freeform Added Text, Sticky Note, Whiteout/Redact, Highlight, Shapes, Stamps, Images, Signatures/Certificates
          const freeformFontPx = Math.max(8, (ann.fontSize || 12) * liveScale);
          const startDragFreeform = (e: React.PointerEvent) => {
            e.stopPropagation();
            onSelectAnn(ann.id);
            const pt = toNorm(e.clientX, e.clientY);
            movingRef.current = {
              id: ann.id,
              startX: pt.x,
              startY: pt.y,
              origX: ann.x,
              origY: ann.y,
              moved: false,
            };
            if (overlayRef.current) overlayRef.current.style.pointerEvents = 'auto';
            overlayRef.current?.setPointerCapture(e.pointerId);
          };

          const startResizeFreeform = (e: React.PointerEvent, handle: ResizeHandle) => {
            e.stopPropagation();
            e.preventDefault();
            onSelectAnn(ann.id);
            const pt = toNorm(e.clientX, e.clientY);
            const pxW = ann.width * Math.max(1, pageSize.w);
            const pxH = ann.height * Math.max(1, pageSize.h);
            const isCorner = handle === 'nw' || handle === 'sw' || handle === 'se';
            const keepAspect = isCorner && (ann.kind === 'image' || ann.kind === 'signature');
            resizingRef.current = {
              id: ann.id,
              handle,
              startX: pt.x,
              startY: pt.y,
              origX: ann.x,
              origY: ann.y,
              origW: ann.width,
              origH: ann.height,
              keepAspect,
              aspectRatio: pxW / Math.max(1, pxH),
              resized: false,
            };
            if (overlayRef.current) overlayRef.current.style.pointerEvents = 'auto';
            overlayRef.current?.setPointerCapture(e.pointerId);
          };

          const isTextOrNote = ann.kind === 'text' || ann.kind === 'note';
          const isImageLike = ann.kind === 'image' || ann.kind === 'signature';
          const isCroppingThis = isImageLike && croppingAnnId === ann.id;
          // Auto-generated erasure masks behind moved/deleted images stay locked underneath so original pixels NEVER show through!
          const isLockedImageMask =
            ann.kind === 'whiteout' && Boolean(ann.sourceRegionId) && activeTool !== 'whiteout';

          const startCropDrag = (e: React.PointerEvent, handle: BoxHandle) => {
            e.stopPropagation();
            e.preventDefault();
            const pt = toNorm(e.clientX, e.clientY);
            croppingHandleRef.current = {
              annId: ann.id,
              handle,
              startX: pt.x,
              startY: pt.y,
              origCrop: { ...cropDraft },
              annBox: { x: ann.x, y: ann.y, width: ann.width, height: ann.height },
            };
            if (overlayRef.current) overlayRef.current.style.pointerEvents = 'auto';
            overlayRef.current?.setPointerCapture(e.pointerId);
          };

          return (
            <div
              key={`${ann.id}_${annIdx}`}
              onPointerDown={(e) => {
                if (isLockedImageMask) return;
                if (isCroppingThis) {
                  e.stopPropagation();
                  return;
                }
                if (isTextOrNote) {
                  e.stopPropagation();
                  onSelectAnn(ann.id);
                  if (!isEditing) {
                    e.preventDefault();
                    onStartEditAnn(ann.id);
                  }
                  return;
                }
                startDragFreeform(e);
              }}
              onClick={(e) => {
                if (isLockedImageMask) return;
                e.stopPropagation();
                if (justMovedRef.current) return;
                if (isTextOrNote && !isEditing) {
                  onSelectAnn(ann.id);
                  onStartEditAnn(ann.id);
                }
              }}
              onDoubleClick={(e) => {
                if (isLockedImageMask) return;
                e.stopPropagation();
                if (isTextOrNote) {
                  onSelectAnn(ann.id);
                  onStartEditAnn(ann.id);
                }
              }}
              className={`absolute ${
                isLockedImageMask
                  ? 'pointer-events-none z-[13]'
                  : `pointer-events-auto group ${isTextOrNote ? '' : 'touch-none'} ${
                      isSelected
                        ? 'ring-2 ring-blue-600 ring-offset-1 z-[25]'
                        : ann.kind === 'whiteout'
                          ? 'z-[15]'
                          : 'z-[19]'
                    } ${isTextOrNote ? 'cursor-text' : isCroppingThis ? 'cursor-default' : 'cursor-move'}`
              }`}
              style={{
                left: `${ann.x * 100}%`,
                top: `${ann.y * 100}%`,
                width: `${ann.width * 100}%`,
                height: `${ann.height * 100}%`,
                backgroundColor:
                  ann.kind === 'whiteout'
                    ? ann.bgColor || '#FFFFFF'
                    : ann.kind === 'highlight'
                      ? hexToRgba(ann.color || '#FACC15', 0.36)
                      : ann.kind === 'note'
                        ? ann.bgColor || '#FEF3C7'
                        : 'transparent',
              }}
            >
              {isSelected && !isLockedImageMask && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                  className={`absolute ${ann.y < 0.08 ? 'top-1.5' : '-top-9'} left-0 inline-flex items-center gap-1 z-[42] ${
                    isImageLike
                      ? 'px-1.5 py-1 rounded-lg bg-slate-900/95 border border-slate-700 shadow-xl'
                      : ''
                  }`}
                >
                  {isCroppingThis ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleApplyCropAnnotation(ann)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-semibold whitespace-nowrap cursor-pointer"
                        title="Apply crop to this image or signature"
                      >
                        <Check className="w-3 h-3" />
                        Apply Crop
                      </button>
                      <button
                        type="button"
                        onClick={() => setCroppingAnnId(null)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600 text-slate-100 text-[10px] font-semibold whitespace-nowrap cursor-pointer"
                        title="Cancel cropping"
                      >
                        <X className="w-3 h-3" />
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onPointerDown={startDragFreeform}
                        onClick={(e) => e.stopPropagation()}
                        title="Drag to move"
                        aria-label="Move block"
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-600 text-white text-[10px] font-semibold shadow cursor-move touch-none whitespace-nowrap"
                      >
                        <Move className="w-3 h-3" />
                        Move
                      </button>
                      {isImageLike && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setCropDraft({ x: 0.05, y: 0.05, width: 0.9, height: 0.9 });
                              setCroppingAnnId(ann.id);
                            }}
                            title="Crop this image or signature"
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-600 hover:bg-amber-500 text-white text-[10px] font-semibold whitespace-nowrap cursor-pointer"
                          >
                            <Crop className="w-3 h-3" />
                            Crop
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              replacingImgRef.current = null;
                              replacingAnnIdRef.current = ann.id;
                              replaceImgInputRef.current?.click();
                            }}
                            title="Replace with another image or signature file"
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-semibold whitespace-nowrap cursor-pointer"
                          >
                            <ImagePlus className="w-3 h-3" />
                            Replace
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleTransformImageAnnotation(ann, 'rotate90')}
                            title="Rotate 90° clockwise"
                            aria-label="Rotate 90 degrees"
                            className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer"
                          >
                            <RotateCw className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleTransformImageAnnotation(ann, 'flipH')}
                            title="Flip horizontally"
                            aria-label="Flip horizontally"
                            className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer"
                          >
                            <FlipHorizontal2 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleTransformImageAnnotation(ann, 'flipV')}
                            title="Flip vertically"
                            aria-label="Flip vertically"
                            className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer"
                          >
                            <FlipVertical2 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateImageAnnotation(ann)}
                            title="Duplicate"
                            aria-label="Duplicate"
                            className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </>
                      )}
                      {isTextOrNote && isEditing && (
                        <button
                          type="button"
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            onFinishEditAnn(ann);
                          }}
                          title="Finish typing (Esc)"
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-semibold shadow cursor-pointer whitespace-nowrap"
                        >
                          <Check className="w-3 h-3" />
                          Done
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}

              {ann.kind === 'note' && (
                <div
                  className="w-full h-full flex flex-col rounded-sm border shadow-xs overflow-hidden"
                  style={{ borderColor: ann.color || '#D97706' }}
                >
                  <div
                    onPointerDown={startDragFreeform}
                    title="Drag header to move sticky note"
                    className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-amber-300/80 text-amber-950 shrink-0 cursor-move touch-none select-none"
                  >
                    Sticky Note
                  </div>
                  {isEditing ? (
                    <textarea
                      ref={(el) => {
                        if (el && document.activeElement !== el) {
                          el.focus();
                          requestAnimationFrame(() => {
                            if (el.isConnected && document.activeElement !== el) {
                              el.focus();
                            }
                          });
                        }
                      }}
                      autoFocus
                      value={ann.text || ''}
                      onChange={(e) => onUpdateAnnotation(ann.id, { text: e.target.value }, false)}
                      onPointerDown={(e) => e.stopPropagation()}
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === 'Escape') {
                          e.preventDefault();
                          onFinishEditAnn(ann);
                        }
                      }}
                      placeholder="Write note..."
                      className="flex-1 w-full bg-amber-50/95 text-amber-950 resize-none outline-none p-1 text-[11px] leading-snug select-text cursor-text"
                      style={{
                        fontFamily: cssFontFamily('Helvetica', ann.text || ''),
                        ...(hasComplexShapingScript(ann.text || '')
                          ? {
                              fontFeatureSettings:
                                '"liga" 1, "clig" 1, "ccmp" 1, "abvs" 1, "blws" 1, "psts" 1, "haln" 1, "akhn" 1',
                              letterSpacing: '0px',
                            }
                          : {}),
                      }}
                    />
                  ) : (
                    <div
                      className="flex-1 w-full p-1 text-[11px] leading-snug text-amber-950 whitespace-pre-wrap break-words overflow-hidden cursor-text"
                      style={{
                        fontFamily: cssFontFamily('Helvetica', ann.text || ''),
                        ...(hasComplexShapingScript(ann.text || '')
                          ? {
                              fontFeatureSettings:
                                '"liga" 1, "clig" 1, "ccmp" 1, "abvs" 1, "blws" 1, "psts" 1, "haln" 1, "akhn" 1',
                              letterSpacing: '0px',
                            }
                          : {}),
                      }}
                    >
                      {ann.text || 'Click to write note...'}
                    </div>
                  )}
                </div>
              )}

              {ann.kind === 'text' &&
                (isEditing ? (
                  <textarea
                    ref={(el) => {
                      if (el && document.activeElement !== el) {
                        el.focus();
                        requestAnimationFrame(() => {
                          if (el.isConnected && document.activeElement !== el) {
                            el.focus();
                          }
                        });
                      }
                    }}
                    autoFocus
                    value={ann.text || ''}
                    onChange={(e) => onUpdateAnnotation(ann.id, { text: e.target.value }, false)}
                    onPointerDown={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === 'Escape') {
                        e.preventDefault();
                        onFinishEditAnn(ann);
                      }
                    }}
                    placeholder="Type text here..."
                    className="w-full h-full bg-white/95 resize-none outline-none border border-blue-500 p-0.5 leading-tight select-text cursor-text"
                    style={{
                      color: ann.color || '#111827',
                      fontSize: `${freeformFontPx}px`,
                      fontFamily: cssFontFamily(ann.fontFamily, ann.text || '', ann.cssFont),
                      fontWeight: ann.bold ? 700 : 400,
                      fontStyle: ann.italic ? 'italic' : 'normal',
                      textDecoration: ann.underline ? 'underline' : 'none',
                      ...(hasComplexShapingScript(ann.text || '')
                        ? {
                            fontFeatureSettings:
                              '"liga" 1, "clig" 1, "ccmp" 1, "abvs" 1, "blws" 1, "psts" 1, "haln" 1, "akhn" 1',
                            fontVariantLigatures: 'common-ligatures contextual',
                            letterSpacing: '0px',
                            lineHeight: 1.42,
                          }
                        : {}),
                    }}
                  />
                ) : (
                  <div
                    className={`w-full h-full whitespace-pre-wrap break-words leading-tight p-0.5 cursor-text ${
                      ann.text ? '' : 'opacity-60 italic'
                    }`}
                    style={{
                      color: ann.color || '#111827',
                      fontSize: `${freeformFontPx}px`,
                      fontFamily: cssFontFamily(ann.fontFamily, ann.text || '', ann.cssFont),
                      fontWeight: ann.bold ? 700 : 400,
                      fontStyle: ann.italic ? 'italic' : 'normal',
                      textDecoration: ann.underline ? 'underline' : 'none',
                      ...(hasComplexShapingScript(ann.text || '')
                        ? {
                            fontFeatureSettings:
                              '"liga" 1, "clig" 1, "ccmp" 1, "abvs" 1, "blws" 1, "psts" 1, "haln" 1, "akhn" 1',
                            fontVariantLigatures: 'common-ligatures contextual',
                            letterSpacing: '0px',
                            lineHeight: 1.42,
                          }
                        : {}),
                    }}
                  >
                    {ann.text || 'Click to type text...'}
                  </div>
                ))}

              {ann.kind === 'shape' && (
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                  {ann.shapeType === 'box' && (
                    <rect
                      x="3"
                      y="3"
                      width="94"
                      height="94"
                      fill="none"
                      stroke={ann.color || '#DC2626'}
                      strokeWidth="4"
                    />
                  )}
                  {ann.shapeType === 'line' && (
                    <line
                      x1="0"
                      y1="50"
                      x2="100"
                      y2="50"
                      stroke={ann.color || '#DC2626'}
                      strokeWidth="5"
                    />
                  )}
                  {ann.shapeType === 'check' && (
                    <polyline
                      points="15,52 42,82 88,18"
                      fill="none"
                      stroke={ann.color || '#15803D'}
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  {ann.shapeType === 'cross' && (
                    <g stroke={ann.color || '#DC2626'} strokeWidth="8" strokeLinecap="round">
                      <line x1="18" y1="18" x2="82" y2="82" />
                      <line x1="18" y1="82" x2="82" y2="18" />
                    </g>
                  )}
                </svg>
              )}

              {ann.kind === 'stamp' && (
                <div
                  className="w-full h-full border-2 rounded flex items-center justify-center font-bold tracking-wider text-xs"
                  style={{
                    borderColor: ann.color || '#15803D',
                    color: ann.color || '#15803D',
                  }}
                >
                  {ann.stampLabel || 'APPROVED'}
                </div>
              )}

              {(ann.kind === 'image' || ann.kind === 'signature') && ann.imageDataUrl && (
                <img
                  src={ann.imageDataUrl}
                  alt={ann.kind}
                  draggable={false}
                  className="w-full h-full object-fill pointer-events-none select-none"
                />
              )}

              {/* Interactive Inline Crop Box for Floating Images & Signatures */}
              {isCroppingThis && (
                <div className="absolute inset-0 z-[36] pointer-events-none">
                  {/* Dimmed areas outside the crop selection */}
                  <div
                    className="absolute left-0 right-0 top-0 bg-slate-950/55"
                    style={{ height: `${cropDraft.y * 100}%` }}
                  />
                  <div
                    className="absolute left-0 right-0 bottom-0 bg-slate-950/55"
                    style={{ height: `${Math.max(0, (1 - cropDraft.y - cropDraft.height) * 100)}%` }}
                  />
                  <div
                    className="absolute left-0 bg-slate-950/55"
                    style={{
                      top: `${cropDraft.y * 100}%`,
                      height: `${cropDraft.height * 100}%`,
                      width: `${cropDraft.x * 100}%`,
                    }}
                  />
                  <div
                    className="absolute right-0 bg-slate-950/55"
                    style={{
                      top: `${cropDraft.y * 100}%`,
                      height: `${cropDraft.height * 100}%`,
                      width: `${Math.max(0, (1 - cropDraft.x - cropDraft.width) * 100)}%`,
                    }}
                  />
                  {/* Active inner crop frame with 8 draggable handles */}
                  <div
                    className="absolute border-2 border-amber-400 shadow-[0_0_0_1px_rgba(15,23,42,0.85)] pointer-events-none"
                    style={{
                      left: `${cropDraft.x * 100}%`,
                      top: `${cropDraft.y * 100}%`,
                      width: `${cropDraft.width * 100}%`,
                      height: `${cropDraft.height * 100}%`,
                    }}
                  >
                    <div
                      role="presentation"
                      onPointerDown={(e) => startCropDrag(e, 'nw')}
                      className="absolute -top-1.5 -left-1.5 pointer-events-auto w-3.5 h-3.5 rounded-full bg-amber-400 border-2 border-slate-900 shadow cursor-nwse-resize touch-none"
                    />
                    <div
                      role="presentation"
                      onPointerDown={(e) => startCropDrag(e, 'n')}
                      className="absolute -top-1.5 left-1/2 -translate-x-1/2 pointer-events-auto w-5 h-2.5 rounded-full bg-amber-400 border-2 border-slate-900 shadow cursor-ns-resize touch-none"
                    />
                    <div
                      role="presentation"
                      onPointerDown={(e) => startCropDrag(e, 'ne')}
                      className="absolute -top-1.5 -right-1.5 pointer-events-auto w-3.5 h-3.5 rounded-full bg-amber-400 border-2 border-slate-900 shadow cursor-nesw-resize touch-none"
                    />
                    <div
                      role="presentation"
                      onPointerDown={(e) => startCropDrag(e, 'e')}
                      className="absolute top-1/2 -right-1.5 -translate-y-1/2 pointer-events-auto w-2.5 h-5 rounded-full bg-amber-400 border-2 border-slate-900 shadow cursor-ew-resize touch-none"
                    />
                    <div
                      role="presentation"
                      onPointerDown={(e) => startCropDrag(e, 'se')}
                      className="absolute -bottom-1.5 -right-1.5 pointer-events-auto w-3.5 h-3.5 rounded-full bg-amber-400 border-2 border-slate-900 shadow cursor-nwse-resize touch-none"
                    />
                    <div
                      role="presentation"
                      onPointerDown={(e) => startCropDrag(e, 's')}
                      className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 pointer-events-auto w-5 h-2.5 rounded-full bg-amber-400 border-2 border-slate-900 shadow cursor-ns-resize touch-none"
                    />
                    <div
                      role="presentation"
                      onPointerDown={(e) => startCropDrag(e, 'sw')}
                      className="absolute -bottom-1.5 -left-1.5 pointer-events-auto w-3.5 h-3.5 rounded-full bg-amber-400 border-2 border-slate-900 shadow cursor-nesw-resize touch-none"
                    />
                    <div
                      role="presentation"
                      onPointerDown={(e) => startCropDrag(e, 'w')}
                      className="absolute top-1/2 -left-1.5 -translate-y-1/2 pointer-events-auto w-2.5 h-5 rounded-full bg-amber-400 border-2 border-slate-900 shadow cursor-ew-resize touch-none"
                    />
                  </div>
                </div>
              )}

              {/* Working Corner Delete Button (stops pointerDown so parent drag capture never blocks click) */}
              {isSelected && !isLockedImageMask && !isCroppingThis && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                  }}
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteAnnotation(ann.id);
                  }}
                  title="Delete annotation (Del)"
                  aria-label="Delete annotation"
                  className="absolute -top-3 -right-3 z-40 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow-md hover:bg-red-700 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}

              {/* Drag-to-Resize Handles (corners lock aspect ratio on images/signatures/certificates; edges resize freely) */}
              {isSelected && !isLockedImageMask && !isCroppingThis && (
                <>
                  <div
                    role="presentation"
                    onPointerDown={(e) => startResizeFreeform(e, 'nw')}
                    onClick={(e) => e.stopPropagation()}
                    title="Drag corner to resize"
                    className="absolute -top-1.5 -left-1.5 z-[35] w-3.5 h-3.5 rounded-full bg-white border-2 border-blue-600 shadow cursor-nwse-resize touch-none"
                  />
                  <div
                    role="presentation"
                    onPointerDown={(e) => startResizeFreeform(e, 'sw')}
                    onClick={(e) => e.stopPropagation()}
                    title="Drag corner to resize"
                    className="absolute -bottom-1.5 -left-1.5 z-[35] w-3.5 h-3.5 rounded-full bg-white border-2 border-blue-600 shadow cursor-nesw-resize touch-none"
                  />
                  <div
                    role="presentation"
                    onPointerDown={(e) => startResizeFreeform(e, 'se')}
                    onClick={(e) => e.stopPropagation()}
                    title="Drag corner to resize (hold Shift for free resize)"
                    className="absolute -bottom-2 -right-2 z-[35] w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow-md cursor-nwse-resize touch-none"
                  />
                  <div
                    role="presentation"
                    onPointerDown={(e) => startResizeFreeform(e, 'e')}
                    onClick={(e) => e.stopPropagation()}
                    title="Drag edge to adjust width"
                    className="absolute top-1/2 -right-1.5 -translate-y-1/2 z-[35] w-2.5 h-5 rounded-full bg-white border-2 border-blue-600 shadow cursor-ew-resize touch-none"
                  />
                  <div
                    role="presentation"
                    onPointerDown={(e) => startResizeFreeform(e, 's')}
                    onClick={(e) => e.stopPropagation()}
                    title="Drag edge to adjust height"
                    className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 z-[35] w-5 h-2.5 rounded-full bg-white border-2 border-blue-600 shadow cursor-ns-resize touch-none"
                  />
                </>
              )}
            </div>
          );
        })}

        {/* Active Drag Preview */}
        {dragBox && (
          <div
            className={`absolute border-2 border-dashed pointer-events-none ${
              activeTool === 'translate'
                ? 'border-emerald-600 bg-emerald-500/15'
                : 'border-blue-600 bg-blue-500/10'
            }`}
            style={{
              left: `${dragBox.x * 100}%`,
              top: `${dragBox.y * 100}%`,
              width: `${dragBox.w * 100}%`,
              height: `${dragBox.h * 100}%`,
            }}
          />
        )}

        {/* AI Semantic Section Outer Boxes (Exact PDF Line Boxes, 8-Handle Drag Resize, Word-by-Word 1/2-Line Selection) */}
        {showSectionBoxes && ((pageSections && pageSections.length > 0) || sectionDrawBoxMode) && (
          <SectionBoxesOverlay
            pageNumber={pageNumber}
            sections={pageSections || []}
            pageSize={pageSize}
            visible={Boolean(showSectionBoxes)}
            isReader={Boolean(isReader)}
            wordSelectMode={Boolean(sectionWordSelectMode)}
            drawBoxMode={Boolean(sectionDrawBoxMode)}
            onEditSection={(sec) => onEditSection?.(sec)}
            onTranslateSection={(sec) => onTranslateSection?.(sec)}
            onSplitSection={(pg, sid, dir) => onSplitSection?.(pg, sid, dir)}
            onResizeSection={(pg, sid, box) => onResizeSection?.(pg, sid, box)}
            onExtractSelectedWords={(pg, keys, act) => onExtractSelectedWords?.(pg, keys, act)}
            onDrawCustomSection={(pg, rect) => onDrawCustomSection?.(pg, rect)}
            onMergeSection={(pg, sid) => onMergeSection?.(pg, sid)}
            onRemoveSection={(pg, sid) => onRemoveSection?.(pg, sid)}
          />
        )}

        {/* Google-Lens-Style Live Translated Overlays (Exact Position + Background Preservation) */}
        {translatedOverlays && translatedOverlays.length > 0 && (
          <LiveTranslateOverlay
            blocks={translatedOverlays}
            pageSize={pageSize}
            liveScale={liveScale}
            hideAll={Boolean(hideAllTranslations)}
            isReader={Boolean(isReader)}
            onToggleBlockOriginal={(pg, bid) => onToggleTranslatedBlockOriginal?.(pg, bid)}
            onRemoveBlock={(pg, bid) => onRemoveTranslatedBlock?.(pg, bid)}
            onConvertBlockToEdit={onConvertTranslatedBlockToEdit}
          />
        )}

        {/* Active Freehand Preview */}
        {freehandPts && freehandPts.length > 1 && (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
            <path
              d={freehandPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x * 100} ${p.y * 100}`).join(' ')}
              fill="none"
              stroke={activeColor}
              strokeWidth="0.45"
              strokeLinecap="round"
            />
          </svg>
        )}
        {/* Automatic Read-Aloud Live Word & Line Highlighter Overlay (always active while reading) */}
        {(speechHighlightRects.length > 0 || speechActiveWordRect) && (
          <div className="absolute inset-0 pointer-events-none z-20" aria-hidden="true">
            {/* Soft line guide across the active spoken sentence/phrase */}
            {speechHighlightRects.map((rect, idx) => {
              const padX = 0.004;
              const padY = 0.002;
              const left = Math.max(0, rect.x - padX);
              const top = Math.max(0, rect.y - padY);
              const width = Math.min(1 - left, rect.width + padX * 2);
              const height = Math.min(1 - top, rect.height + padY * 2);
              return (
                <div
                  key={`line-${speechHighlightKey}-${idx}`}
                  ref={idx === 0 ? activeSpeechRectRef : undefined}
                  className={`absolute rounded-[3px] transition-all duration-200 ${
                    tint === 'night'
                      ? 'bg-amber-300/20 ring-1 ring-amber-400/40'
                      : 'bg-amber-200/40 mix-blend-multiply'
                  }`}
                  style={{
                    left: `${left * 100}%`,
                    top: `${top * 100}%`,
                    width: `${width * 100}%`,
                    height: `${height * 100}%`,
                  }}
                />
              );
            })}

            {/* Crisp vivid highlight gliding automatically across the exact word being read */}
            {speechActiveWordRect && (() => {
              const padX = 0.003;
              const padY = 0.0025;
              const left = Math.max(0, speechActiveWordRect.x - padX);
              const top = Math.max(0, speechActiveWordRect.y - padY);
              const width = Math.min(1 - left, speechActiveWordRect.width + padX * 2);
              const height = Math.min(1 - top, speechActiveWordRect.height + padY * 2);
              return (
                <div
                  className={`absolute rounded-[3px] transition-all duration-100 ${
                    tint === 'night'
                      ? 'bg-amber-400/55 ring-2 ring-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.6)]'
                      : 'bg-amber-400/65 mix-blend-multiply ring-2 ring-amber-500/90 shadow-[0_0_8px_rgba(245,158,11,0.45)]'
                  }`}
                  style={{
                    left: `${left * 100}%`,
                    top: `${top * 100}%`,
                    width: `${width * 100}%`,
                    height: `${height * 100}%`,
                  }}
                />
              );
            })()}
          </div>
        )}
      </div>

      <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-slate-900/65 text-white text-[11px] font-mono tabular-nums pointer-events-none">
        {pageNumber}
      </div>
    </div>
  );
});

export const PdfViewerEditor: React.FC<PdfViewerEditorProps> = ({
  docItem,
  pdfBytes,
  initialAnnotations,
  onSaveDraftAnnotations,
  onSaveFlattenedPdf,
  onBackToLibrary,
  userEmail = null,
  userDisplayName = null,
  googleConnected = false,
  isOnline = true,
  onConnectGoogle,
  mode = 'editor',
  onOpenLocalFile,
  onUploadToDriveAndOpenOnline,
  onRegisterWebHandoffTrigger,
  uploadingToDrive = false,
  nativeFilePath = null,
  onUpdateNativeFilePath,
  onReadingAloudChange,
  onOpenDonate,
}) => {
  const isReader = mode === 'reader';
  const nativeBridge = getDocFlowNative();
  const isNativeDesktop = Boolean(nativeBridge?.isNativeDesktop);
  const isNativeAndroid = nativeBridge?.platform === 'android';
  const [isCompactViewport, setIsCompactViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => setIsCompactViewport(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const isMobileReader = isReader && (isNativeAndroid || isCompactViewport);
  const [mobileMenusOpen, setMobileMenusOpen] = useState(false);

  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoomPct, setZoomPct] = useState(100);
  const [twoPageSpread, setTwoPageSpread] = useState(false);
  const [flipBookMode, setFlipBookMode] = useState(false);
  const [tint, setTint] = useState<ReadingTint>('paper');
  const [showThumbs, setShowThumbs] = useState(() =>
    typeof window !== 'undefined' && !isNativeAndroid ? window.innerWidth >= 768 : false,
  );
  const [sidebarTab, setSidebarTab] = useState<'pages' | 'outline' | 'notes'>('pages');
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [pageRotations, setPageRotations] = useState<Record<number, number>>({});
  const [outlineItems, setOutlineItems] = useState<OutlineItemFlat[]>([]);
  const [userBookmarks, setUserBookmarks] = useState<Array<{ id: string; pageNumber: number; label: string }>>([]);
  const [newBookmarkLabel, setNewBookmarkLabel] = useState('');
  const [docMeta, setDocMeta] = useState<PdfMetadataSummary | null>(null);
  const [showDocInfo, setShowDocInfo] = useState(false);
  const [preflightReport, setPreflightReport] = useState<PdfPreflightReport | null>(null);
  const [dismissedCompatBanner, setDismissedCompatBanner] = useState(false);
  const [localSystemFonts, setLocalSystemFonts] = useState<string[]>(() => getCachedSystemFonts());
  const [loadingSystemFonts, setLoadingSystemFonts] = useState(false);
  const [activeLocalFont, setActiveLocalFont] = useState<string>('');

  // Interactive AcroForm Fillable PDF State (Works 100% Offline in Standalone Readers & Web Viewer)
  const [acroWidgetsByPage, setAcroWidgetsByPage] = useState<Record<number, ExtractedPdfWidget[]>>({});
  const [acroFormValues, setAcroFormValues] = useState<Record<string, string | boolean>>({});
  const [acroDirtyFields, setAcroDirtyFields] = useState<Set<string>>(() => new Set());
  const [acroHighlightFields, setAcroHighlightFields] = useState(true);
  const [acroFlattenOnSave, setAcroFlattenOnSave] = useState(false);
  const [acroUseCustomFormat, setAcroUseCustomFormat] = useState(false);
  const [acroTextFormat, setAcroTextFormat] = useState<AcroFormTextFormatOptions>({
    fontFamily: 'Helvetica',
    fontSize: 10,
    textColorHex: '#0f172a',
    textAlign: 'left',
  });
  const [acroIndicLang, setAcroIndicLang] = useState<IndicPhoneticLang>(() => {
    try {
      const saved = window.localStorage.getItem('docflow_indic_phonetic_lang_v1');
      if (saved && INDIC_PHONETIC_LANGS.some((l) => l.code === saved)) {
        return saved as IndicPhoneticLang;
      }
    } catch {
      // ignore storage access errors
    }
    return 'off';
  });
  const [acroSignatureStamps, setAcroSignatureStamps] = useState<
    Record<string, SignatureStampSpec & AcroSignaturePreview>
  >({});
  const [activeSigningAcroWidget, setActiveSigningAcroWidget] = useState<ExtractedPdfWidget | null>(null);
  // Optional Start button gate, countdown timer & auto-save/lock session state
  const [timedSessionConfig, setTimedSessionConfig] = useState<TimedFormSessionConfig | null>(null);
  const [timedSessionPhase, setTimedSessionPhase] = useState<
    'idle' | 'running' | 'locked_expired' | 'completed_saved'
  >('idle');
  const [timedStartedAtMs, setTimedStartedAtMs] = useState<number | null>(null);
  const [timedElapsedSec, setTimedElapsedSec] = useState<number>(0);
  const [timedInitialDurationSec, setTimedInitialDurationSec] = useState<number>(0);
  const [timedBaseElapsedSec, setTimedBaseElapsedSec] = useState<number>(0);
  const [timedAutoSaving, setTimedAutoSaving] = useState<boolean>(false);
  const [timedFinishSaving, setTimedFinishSaving] = useState<boolean>(false);
  const [showFinishConfirmModal, setShowFinishConfirmModal] = useState<boolean>(false);
  const timedExpiryTriggeredRef = useRef<boolean>(false);
  const preserveRunningSessionOnReloadRef = useRef<{
    startedAtMs: number;
    elapsedSec: number;
    initialDurationSec: number;
    baseElapsedSec: number;
  } | null>(null);

  // Full-text Search (Ctrl+F) state
  const [showSearchBar, setShowSearchBar] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchingDoc, setSearchingDoc] = useState(false);
  const [searchMatches, setSearchMatches] = useState<SearchMatch[]>([]);
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const pageTextCacheRef = useRef<Record<number, string>>({});
  const pageSpeechChunksCacheRef = useRef<Record<number, SpeechChunkItem[]>>({});
  const pageIndicSuspectCacheRef = useRef<Record<number, boolean>>({});

  // Multi-language Read Aloud, Audible-style Audiobook & Sing Aloud (Website + All Offline Readers)
  const [showReadAloudBar, setShowReadAloudBar] = useState(false);
  const [mobileActiveSheet, setMobileActiveSheet] = useState<MobileSheetId>(null);
  const [mobileOcrBusy, setMobileOcrBusy] = useState(false);
  const [mobileOcrText, setMobileOcrText] = useState('');
  const [mobileOcrError, setMobileOcrError] = useState('');
  const [speechRate, setSpeechRate] = useState<number>(() => getSavedSpeechRate());
  const [speechLang, setSpeechLang] = useState<SpeechLangCode>(() => getSavedSpeechLang());
  const [useOnlineAiVoice, setUseOnlineAiVoice] = useState<boolean>(() => getSavedAiVoiceEnabled());
  const [readingMode, setReadingMode] = useState<SpeechReadingMode>(() => getSavedReadingMode());
  const [voicePersona, setVoicePersona] = useState<SpeechVoicePersona>(() => getSavedVoicePersona());
  const [singStyle, setSingStyle] = useState<SingMusicStyle>(() => getSavedSingStyle());
  const [bookAmbience, setBookAmbience] = useState<BookAmbienceType>(() => getSavedBookAmbience());
  const [continuousBookMode, setContinuousBookMode] = useState<boolean>(() => getSavedContinuousBookMode());
  const [sleepTimerMins, setSleepTimerMins] = useState<0 | 15 | 30 | 60>(0);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number>(0);
  const [speechVoices, setSpeechVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [speechOcrBusy, setSpeechOcrBusy] = useState(false);
  const [speechState, setSpeechState] = useState<SpeechProgressState>({
    status: 'idle',
    chunkIndex: 0,
    totalChunks: 0,
    activeLang: '',
    activeVoiceName: '',
    warning: '',
    activePage: null,
    activeRects: [],
    activeWordRect: null,
    activeWordIndex: -1,
    activeText: '',
  });
  const isReadingAloud = speechState.status === 'speaking' || speechState.status === 'paused';
  const speechControllerRef = useRef<DocFlowSpeechController | null>(null);
  const readingPageRef = useRef<number>(1);
  const ocrPageTextCacheRef = useRef<Record<string, string>>({});
  const ocrSpeechChunksCacheRef = useRef<Record<string, SpeechChunkItem[]>>({});

  // Notify shell when Read Aloud starts/stops so outer app chrome auto-collapses while reading
  useEffect(() => {
    onReadingAloudChange?.(isReadingAloud);
    if (isReadingAloud) {
      setMobileMenusOpen(false);
      setShowThumbs(false);
    }
    return () => {
      onReadingAloudChange?.(false);
    };
  }, [isReadingAloud, onReadingAloudChange]);

  // Keep mobile reader clean: collapse desktop menus, thumbnails, and bottom sheets when opening a PDF
  useEffect(() => {
    if (isMobileReader) {
      setShowThumbs(false);
      setMobileMenusOpen(false);
      setMobileActiveSheet(null);
      setShowReadAloudBar(false);
    }
  }, [isMobileReader, docItem?.id]);

  // Clear mobile OCR preview state when switching pages or documents
  useEffect(() => {
    setMobileOcrText('');
    setMobileOcrError('');
  }, [currentPage, docItem?.id]);

  // Collapse top viewer & tool bars automatically while reading aloud (all platforms) or on mobile reader
  const collapseTopMenus = (isMobileReader || isReadingAloud) && !mobileMenusOpen;

  // In-app Print Preview modal state for reliable online browser printing
  const [printPreview, setPrintPreview] = useState<{
    title: string;
    pages: string[];
    pdfBytes: Uint8Array;
  } | null>(null);
  const [savingError, setSavingError] = useState<string>('');

  const [containerWidth, setContainerWidth] = useState(800);

  // Password-protected PDF unlock state
  const [pdfPassword, setPdfPassword] = useState<string>('');
  const [needsPassword, setNeedsPassword] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // Sejda-style Editor / Reader State + Undo/Redo stacks
  const [activeTool, setActiveTool] = useState<EditorTool>(isReader ? 'select' : 'editText');
  const [annotations, setAnnotations] = useState<PdfAnnotation[]>(initialAnnotations);
  const [undoStack, setUndoStack] = useState<PdfAnnotation[][]>([]);
  const [redoStack, setRedoStack] = useState<PdfAnnotation[][]>([]);
  const [selectedAnnId, setSelectedAnnId] = useState<string | null>(null);
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);

  const [activeFontFamily, setActiveFontFamily] = useState<'Helvetica' | 'Times' | 'Courier'>('Helvetica');
  const [activeFontSize, setActiveFontSize] = useState(12);
  const [activeBold, setActiveBold] = useState(false);
  const [activeItalic, setActiveItalic] = useState(false);
  const [activeUnderline, setActiveUnderline] = useState(false);
  const [activeColor, setActiveColor] = useState('#111827');
  const [highlightColor, setHighlightColor] = useState('#FACC15');
  const [activeShape, setActiveShape] = useState<ShapeType>('box');
  const [activeStamp, setActiveStamp] = useState<StampLabel>('APPROVED');
  const [pendingImageUrl, setPendingImageUrl] = useState<string | null>(null);
  const [pendingImageAspect, setPendingImageAspect] = useState<number | null>(null);
  const [showSigModal, setShowSigModal] = useState(false);
  const [sigModalInitialMode, setSigModalInitialMode] = useState<SigMode>('draw');
  const [showLockModal, setShowLockModal] = useState(false);
  const [pendingCertRequest, setPendingCertRequest] = useState<CertificateSigningRequest | null>(null);
  const [pendingCertQueue, setPendingCertQueue] = useState<CertificateSigningRequest[]>([]);
  const [certPlacedPage, setCertPlacedPage] = useState<number | null>(null);
  const [showSigDetails, setShowSigDetails] = useState(false);

  // Hidden OMR Answer Key inspection & post-submission evaluation state
  const [omrKeyInfo, setOmrKeyInfo] = useState<InspectedOmrKeyInfo | null>(null);
  const [omrSubmittedThisSession, setOmrSubmittedThisSession] = useState(false);
  const [showOmrScorecard, setShowOmrScorecard] = useState(false);
  const [omrScoreReport, setOmrScoreReport] = useState<OmrEvaluationReport | null>(null);

  const [ocrLang, setOcrLang] = useOcrLanguage();
  const [aiEngine, setAiEngine] = useAiScannerEngine();
  const [detectedRegions, setDetectedRegions] = useState<DetectedTextRegion[]>([]);
  const [legacyHintsByPage, setLegacyHintsByPage] = useState<Record<number, DetectedTextRegion[]>>({});
  const [embeddedEdits, setEmbeddedEdits] = useState<EmbeddedDocFlowEdit[]>([]);
  const [detectingAiText, setDetectingAiText] = useState(false);

  // Live Google-Lens-Style On-The-Spot Translation State (Word, Sentence, Page, Entire Document)
  const [showTranslateBar, setShowTranslateBar] = useState(false);
  const [translateTargetLang, setTranslateTargetLang] = useState<string>(() => {
    try {
      return localStorage.getItem('docflow_translate_lang_v1') || 'en';
    } catch {
      return 'en';
    }
  });
  const [translateEngine, setTranslateEngine] = useState<'ai-lens' | 'google'>('ai-lens');
  const [translatedOverlaysByPage, setTranslatedOverlaysByPage] = useState<
    Record<number, TranslatedOverlayBlock[]>
  >({});
  const [hideAllTranslations, setHideAllTranslations] = useState(false);
  const [translatingActive, setTranslatingActive] = useState(false);
  const [translatingProgress, setTranslatingProgress] = useState('');
  const translateAbortRef = useRef(false);

  // AI Semantic Section Understanding & Outer-Box Break State (Ready for Edit, Translate & Convert)
  const [sectionsByPage, setSectionsByPage] = useState<Record<number, SemanticPageSection[]>>({});
  const [showSectionsBar, setShowSectionsBar] = useState(false);
  const [showSectionBoxes, setShowSectionBoxes] = useState(true);
  const [sectionWordSelectMode, setSectionWordSelectMode] = useState(false);
  const [sectionDrawBoxMode, setSectionDrawBoxMode] = useState(false);
  const [analyzingSectionsActive, setAnalyzingSectionsActive] = useState(false);
  const [sectionsStatusText, setSectionsStatusText] = useState('');
  const sectionsByPageRef = useRef<Record<number, SemanticPageSection[]>>(sectionsByPage);
  sectionsByPageRef.current = sectionsByPage;
  const [selectionTranslatePopup, setSelectionTranslatePopup] = useState<{
    text: string;
    translated: string;
    loading: boolean;
    pageNumber: number;
    box?: { x: number; y: number; width: number; height: number };
  } | null>(null);
  const [copiedSelectionTr, setCopiedSelectionTr] = useState(false);
  const [savingStatus, setSavingStatus] = useState<string>('');
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfLoadError, setPdfLoadError] = useState<string>('');

  const isEncryptedDoc = useMemo(() => (pdfBytes ? isPdfEncrypted(pdfBytes) : false), [pdfBytes]);
  const detectedSignatures = useMemo<DetectedPdfSignature[]>(
    () => (pdfBytes ? inspectPdfSignatures(pdfBytes) : []),
    [pdfBytes],
  );
  const usbTokens = useUsbTokenAutoDetect(true);
  const usbHardwareCertCount = usbTokens.certificates.filter((c) => c.isHardwareToken).length;
  const hasDetectedUsbToken = usbHardwareCertCount > 0 || usbTokens.usbDevices.length > 0;

  // Measure natural aspect ratio whenever a pending image/signature/certificate seal is selected
  useEffect(() => {
    if (!pendingImageUrl) {
      setPendingImageAspect(null);
      return;
    }
    let active = true;
    const img = new Image();
    img.onload = () => {
      if (active && img.naturalWidth > 0 && img.naturalHeight > 0) {
        setPendingImageAspect(img.naturalWidth / img.naturalHeight);
      }
    };
    img.src = pendingImageUrl;
    return () => {
      active = false;
    };
  }, [pendingImageUrl]);

  // All Acrobat Reader Pro tools (View/Fill, Edit Text, Add Text, Highlight, Note, Draw, Shapes, Stamps, Whiteout, Redact, Image, eSign, Translate) are available offline in Standalone Readers too
  useEffect(() => {
    if (isReader) {
      setActiveTool((prev) => prev || 'select');
    }
  }, [isReader]);

  // Load & persist personal page bookmarks per document (Acrobat Reader Pro bookmarking)
  useEffect(() => {
    if (!docItem?.id) {
      setUserBookmarks([]);
      return;
    }
    try {
      const raw = localStorage.getItem(`docflow_user_bookmarks_v1_${docItem.id}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setUserBookmarks(parsed);
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    setUserBookmarks([]);
  }, [docItem?.id]);

  const saveUserBookmarks = useCallback(
    (next: Array<{ id: string; pageNumber: number; label: string }>) => {
      setUserBookmarks(next);
      if (!docItem?.id) return;
      try {
        localStorage.setItem(`docflow_user_bookmarks_v1_${docItem.id}`, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
    },
    [docItem?.id],
  );

  const handleAddCurrentPageBookmark = useCallback(() => {
    const label = (newBookmarkLabel || '').trim() || `Page ${currentPage}`;
    const next = [
      ...userBookmarks,
      { id: `ubm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, pageNumber: currentPage, label },
    ];
    saveUserBookmarks(next);
    setNewBookmarkLabel('');
  }, [newBookmarkLabel, currentPage, userBookmarks, saveUserBookmarks]);

  const handleDeleteUserBookmark = useCallback(
    (id: string) => {
      saveUserBookmarks(userBookmarks.filter((b) => b.id !== id));
    },
    [userBookmarks, saveUserBookmarks],
  );

  // Extract interactive AcroForm widgets from every page so Fillable PDFs work immediately offline in all readers
  useEffect(() => {
    if (!pdfDoc || numPages <= 0) {
      setAcroWidgetsByPage({});
      setAcroFormValues({});
      setAcroDirtyFields(new Set());
      setAcroSignatureStamps({});
      setActiveSigningAcroWidget(null);
      return;
    }
    let cancelled = false;
    void (async () => {
      const nextByPage: Record<number, ExtractedPdfWidget[]> = {};
      const initialVals: Record<string, string | boolean> = {};
      const pageCount = Math.min(numPages, 200);
      for (let p = 1; p <= pageCount; p++) {
        if (cancelled) return;
        const rot = pageRotations[p] || 0;
        const widgets = await extractPageAcroFormWidgets(pdfDoc, p, rot);
        if (cancelled) return;
        if (widgets.length > 0) {
          nextByPage[p] = widgets;
          for (const w of widgets) {
            if (!(w.fieldName in initialVals)) {
              initialVals[w.fieldName] = w.initialValue ?? (w.kind === 'checkbox' ? false : '');
            } else if (w.kind === 'radio' && typeof w.initialValue === 'string' && w.initialValue) {
              initialVals[w.fieldName] = w.initialValue;
            }
          }
        }
      }
      if (cancelled) return;
      setAcroWidgetsByPage(nextByPage);
      setAcroFormValues((prev) => {
        // Preserve already-typed values if only page rotation changed
        if (Object.keys(prev).length > 0 && Object.keys(nextByPage).length > 0) {
          return { ...initialVals, ...prev };
        }
        return initialVals;
      });
      if (Object.keys(nextByPage).length > 0) {
        // Immediately activate interactive form filling when opening a fillable PDF
        setActiveTool((cur) => (cur === 'select' ? cur : 'select'));
        if (isMobileReader && !isReadingAloud) {
          // Give maximum viewport height on Android/mobile phones for filling fields
          setShowReadAloudBar(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, numPages, pageRotations, isMobileReader]);

  // Automatic client-side PDF Preflight (XFA, DRM, Unembedded Fonts, CMYK/Print, Memory Risk)
  useEffect(() => {
    setDismissedCompatBanner(false);
    if (!pdfBytes || pdfBytes.byteLength === 0 || !pdfDoc) {
      setPreflightReport(null);
      return;
    }
    let cancelled = false;
    void runPdfPreflight(pdfBytes, pdfDoc)
      .then((report) => {
        if (!cancelled) setPreflightReport(report);
      })
      .catch(() => {
        if (!cancelled) setPreflightReport(null);
      });
    return () => {
      cancelled = true;
    };
  }, [pdfBytes, pdfDoc]);

  const acroFieldStats = useMemo(() => {
    const uniqueNames = new Set<string>();
    let totalWidgets = 0;
    for (const list of Object.values(acroWidgetsByPage)) {
      for (const w of list) {
        if (w.kind === 'start-button' || w.kind === 'timer-display') continue;
        totalWidgets += 1;
        uniqueNames.add(w.fieldName);
      }
    }
    let filledCount = 0;
    uniqueNames.forEach((name) => {
      if (acroSignatureStamps[name]) {
        filledCount++;
        return;
      }
      const v = acroFormValues[name];
      if (typeof v === 'boolean') {
        if (v) filledCount++;
      } else if (typeof v === 'string' && v.trim().length > 0) {
        filledCount++;
      }
    });
    return {
      totalWidgets,
      totalFields: uniqueNames.size,
      filledCount,
    };
  }, [acroWidgetsByPage, acroFormValues, acroSignatureStamps]);

  const handleChangeAcroField = useCallback((fieldName: string, value: string | boolean) => {
    setAcroFormValues((prev) => ({ ...prev, [fieldName]: value }));
    setAcroDirtyFields((prev) => {
      if (prev.has(fieldName)) return prev;
      const next = new Set(prev);
      next.add(fieldName);
      return next;
    });
  }, []);

  useEffect(() => {
    setOmrSubmittedThisSession(false);
    setShowOmrScorecard(false);
    setOmrScoreReport(null);
  }, [docItem?.id]);

  useEffect(() => {
    if (!pdfBytes || pdfBytes.length === 0) {
      setOmrKeyInfo(null);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const info = await inspectOmrAnswerKeyInPdf(pdfBytes);
        if (!cancelled) {
          setOmrKeyInfo(info);
        }
      } catch {
        if (!cancelled) setOmrKeyInfo(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pdfBytes, pdfPassword]);

  const triggerPostSaveOmrEvaluation = useCallback(
    async (candidateValues: Record<string, string | boolean>) => {
      if (!omrKeyInfo?.hasKey || !omrKeyInfo.rawEnvelope) return;
      setOmrSubmittedThisSession(true);
      if (omrKeyInfo.evaluationMode === 'immediate') {
        try {
          const candName =
            typeof candidateValues.Candidate_Name === 'string'
              ? candidateValues.Candidate_Name
              : undefined;
          const candRoll =
            typeof candidateValues.Roll_ID_Number === 'string'
              ? candidateValues.Roll_ID_Number
              : undefined;
          const report = await evaluateOmrCandidateValues({
            rawEnvelope: omrKeyInfo.rawEnvelope,
            candidateValues,
            candidateName: candName,
            rollNumber: candRoll,
            fileName: docItem?.title,
          });
          setOmrScoreReport(report);
          setShowOmrScorecard(true);
        } catch {
          // ignore evaluation error if key cannot be decoded
        }
      }
    },
    [omrKeyInfo, docItem?.title],
  );

  const handleRequestSignAcroField = useCallback((widget: ExtractedPdfWidget) => {
    setActiveSigningAcroWidget(widget);
    setSigModalInitialMode(widget.isMcaAnchor || widget.isNativeSig ? 'certificate' : 'draw');
    setShowSigModal(true);
  }, []);

  const handleClearAcroSignField = useCallback((fieldName: string) => {
    setAcroSignatureStamps((prev) => {
      if (!prev[fieldName]) return prev;
      const next = { ...prev };
      delete next[fieldName];
      return next;
    });
    setPendingCertQueue((prev) => prev.filter((item) => item.targetFieldName !== fieldName));
    setPendingCertRequest((prev) => {
      if (prev?.targetFieldName === fieldName) {
        setCertPlacedPage(null);
        return null;
      }
      return prev;
    });
  }, []);

  const acroSessionLocks = useMemo(() => {
    if (
      !timedSessionConfig ||
      (!timedSessionConfig.requireStartButton && !timedSessionConfig.lockedAfterExpiry)
    ) {
      return {
        locked: undefined as Set<string> | undefined,
        unlocked: undefined as Set<string> | undefined,
        reason: undefined as string | undefined,
      };
    }
    const allNames = new Set<string>();
    for (const list of Object.values(acroWidgetsByPage)) {
      for (const w of list) {
        if (w.kind === 'start-button' || w.kind === 'timer-display') continue;
        allNames.add(w.fieldName);
      }
    }
    const nonCoreSet = new Set(timedSessionConfig.nonCoreFieldNames || []);
    if (timedSessionPhase === 'idle') {
      const locked = new Set<string>();
      const unlocked = new Set<string>();
      allNames.forEach((n) => {
        if (nonCoreSet.has(n)) unlocked.add(n);
        else locked.add(n);
      });
      return {
        locked,
        unlocked,
        reason: `Click "${timedSessionConfig.startButtonLabel || 'Start Filling'}" to unlock this field`,
      };
    }
    if (timedSessionPhase === 'locked_expired' || timedSessionPhase === 'completed_saved') {
      const locked = new Set<string>();
      const unlocked = new Set<string>();
      allNames.forEach((n) => {
        if (nonCoreSet.has(n)) unlocked.add(n);
        else locked.add(n);
      });
      return {
        locked,
        unlocked,
        reason:
          timedSessionPhase === 'completed_saved'
            ? 'Form saved & finished — core fields are locked (non-core fields remain editable)'
            : 'Time expired — core fields are locked (non-core fields remain editable)',
      };
    }
    // 'running': unlock all form fields (overriding initial Acrobat ReadOnly gate)
    return {
      locked: new Set<string>(),
      unlocked: allNames,
      reason: undefined,
    };
  }, [timedSessionConfig, timedSessionPhase, acroWidgetsByPage]);

  const timedTimerDisplayText = useMemo(() => {
    if (!timedSessionConfig) return undefined;
    const fmt = (totalSec: number) => {
      const s = Math.max(0, Math.floor(totalSec));
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const sec = s % 60;
      const mm = String(m).padStart(2, '0');
      const ss = String(sec).padStart(2, '0');
      return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
    };
    if (timedSessionPhase === 'locked_expired') return 'TIME UP - LOCKED';
    if (timedSessionPhase === 'completed_saved') return 'SUBMITTED - LOCKED';
    if (!timedSessionConfig.enableTimer) {
      return timedSessionPhase === 'running' ? 'ACTIVE' : 'LOCKED';
    }
    const fixedSec = timedInitialDurationSec;
    if (timedSessionPhase === 'running') {
      if (fixedSec > 0) {
        return `Left: ${fmt(Math.max(0, fixedSec - timedElapsedSec))}`;
      }
      return `Time: ${fmt(timedBaseElapsedSec + timedElapsedSec)}`;
    }
    if (fixedSec > 0) {
      return `Time: ${fmt(fixedSec)}`;
    }
    return `Time: ${fmt(timedBaseElapsedSec)}`;
  }, [
    timedSessionConfig,
    timedSessionPhase,
    timedInitialDurationSec,
    timedElapsedSec,
    timedBaseElapsedSec,
  ]);

  const getTimedSessionStorageKey = useCallback(
    (cfg?: TimedFormSessionConfig | null) => {
      const id = cfg?.sessionId || docItem?.id || '';
      return id ? `docflow_timed_session_v1_${id}` : '';
    },
    [docItem?.id],
  );

  const readLocalTimedSession = useCallback(
    (cfg?: TimedFormSessionConfig | null): {
      remainingSeconds?: number;
      elapsedSeconds?: number;
      lockedAfterExpiry?: boolean;
      completedByUser?: boolean;
      updatedAtMs?: number;
    } | null => {
      const key = getTimedSessionStorageKey(cfg);
      if (!key) return null;
      try {
        const raw = window.localStorage.getItem(key);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return null;
        return parsed;
      } catch {
        return null;
      }
    },
    [getTimedSessionStorageKey],
  );

  const writeLocalTimedSession = useCallback(
    (
      cfg: TimedFormSessionConfig | null,
      rec: {
        remainingSeconds?: number;
        elapsedSeconds?: number;
        lockedAfterExpiry?: boolean;
        completedByUser?: boolean;
      },
    ) => {
      const key = getTimedSessionStorageKey(cfg);
      if (!key) return;
      try {
        const prev = readLocalTimedSession(cfg);
        const merged = {
          remainingSeconds:
            typeof rec.remainingSeconds === 'number' && typeof prev?.remainingSeconds === 'number'
              ? Math.min(rec.remainingSeconds, prev.remainingSeconds)
              : rec.remainingSeconds ?? prev?.remainingSeconds,
          elapsedSeconds: Math.max(rec.elapsedSeconds ?? 0, prev?.elapsedSeconds ?? 0),
          lockedAfterExpiry: Boolean(rec.lockedAfterExpiry || prev?.lockedAfterExpiry),
          completedByUser: Boolean(rec.completedByUser || prev?.completedByUser),
          updatedAtMs: Date.now(),
        };
        window.localStorage.setItem(key, JSON.stringify(merged));
      } catch {
        // ignore storage quota errors
      }
    },
    [getTimedSessionStorageKey, readLocalTimedSession],
  );

  const handleStartTimedSession = useCallback(() => {
    if (
      timedSessionPhase === 'locked_expired' ||
      timedSessionPhase === 'completed_saved' ||
      timedSessionConfig?.lockedAfterExpiry
    ) {
      return;
    }
    if (
      timedSessionConfig?.enableTimer &&
      timedSessionConfig.durationMinutes > 0 &&
      timedInitialDurationSec <= 0
    ) {
      timedExpiryTriggeredRef.current = true;
      setTimedSessionPhase('locked_expired');
      return;
    }
    setActiveTool('select');
    timedExpiryTriggeredRef.current = false;
    setTimedStartedAtMs(Date.now());
    setTimedElapsedSec(0);
    setTimedSessionPhase('running');
  }, [timedSessionPhase, timedSessionConfig, timedInitialDurationSec]);

  const handleClearAllAcroFields = useCallback(() => {
    const lockedSet = acroSessionLocks.locked;
    const cleared: Record<string, string | boolean> = { ...acroFormValues };
    const changedNames = new Set<string>(acroDirtyFields);
    for (const list of Object.values(acroWidgetsByPage)) {
      for (const w of list) {
        if (w.kind === 'start-button' || w.kind === 'timer-display') continue;
        if (lockedSet?.has(w.fieldName)) continue;
        changedNames.add(w.fieldName);
        cleared[w.fieldName] = w.kind === 'checkbox' ? false : '';
      }
    }
    setAcroFormValues(cleared);
    setAcroDirtyFields(changedNames);
    setAcroSignatureStamps((prev) => {
      const next: typeof prev = {};
      for (const [k, v] of Object.entries(prev)) {
        if (lockedSet?.has(k)) next[k] = v;
      }
      return next;
    });
    setPendingCertRequest((prev) => {
      if (prev?.targetFieldName && !lockedSet?.has(prev.targetFieldName)) {
        setCertPlacedPage(null);
        return null;
      }
      return prev;
    });
  }, [acroWidgetsByPage, acroFormValues, acroDirtyFields, acroSessionLocks.locked]);

  const handleFitFullPage = useCallback(() => {
    const sc = scrollContainerRef.current;
    if (!sc || !docMeta || docMeta.pageWidthPt <= 0 || docMeta.pageHeightPt <= 0) {
      setZoomPct(75);
      return;
    }
    const availW = Math.max(240, sc.clientWidth - 64);
    const availH = Math.max(280, sc.clientHeight - 56);
    const baseW = Math.min(availW, 880);
    const baseH = baseW * (docMeta.pageHeightPt / docMeta.pageWidthPt);
    const idealPct = Math.round((availH / Math.max(1, baseH)) * 100);
    setZoomPct(Math.max(50, Math.min(200, idealPct)));
  }, [docMeta]);

  const identifiedEditorLangs = useMemo(
    () =>
      detectDocumentLanguages(
        detectedRegions.map((r) => r.text).join(' '),
      ),
    [detectedRegions],
  );

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const pageRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const scrollRafRef = useRef<number | null>(null);
  const annotationsRef = useRef<PdfAnnotation[]>(annotations);
  annotationsRef.current = annotations;
  const detectedRegionsRef = useRef<DetectedTextRegion[]>(detectedRegions);
  detectedRegionsRef.current = detectedRegions;

  // Track viewport width for crisp responsive PDF scaling on desktop & Android phones
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const update = () => {
      if (el.clientWidth > 0) setContainerWidth(el.clientWidth);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pdfDoc, showThumbs]);

  // Native-reader smooth Ctrl/Cmd+Wheel zoom (Desktop/Web) & 2-finger Pinch-to-Zoom (Android/Touch)
  const zoomPctRef = useRef(zoomPct);
  zoomPctRef.current = zoomPct;
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 15 : -15;
      setZoomPct((prev) => Math.max(50, Math.min(500, Math.round((prev + delta) / 5) * 5)));
    };

    let pinchStartDist = 0;
    let pinchStartZoom = 100;
    const getTouchDist = (t1: Touch, t2: Touch) =>
      Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        pinchStartDist = getTouchDist(e.touches[0], e.touches[1]);
        pinchStartZoom = zoomPctRef.current;
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchStartDist > 10) {
        e.preventDefault();
        const dist = getTouchDist(e.touches[0], e.touches[1]);
        const nextZoom = Math.max(
          50,
          Math.min(500, Math.round(((pinchStartZoom * dist) / pinchStartDist) / 5) * 5),
        );
        if (Math.abs(nextZoom - zoomPctRef.current) >= 5) {
          setZoomPct(nextZoom);
        }
      }
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        pinchStartDist = 0;
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
    };
  }, [pdfDoc]);

  useEffect(() => {
    setActiveTool(isReader ? 'select' : 'editText');
    setUndoStack([]);
    setRedoStack([]);
    setSelectedAnnId(null);
    setEditingAnnId(null);
    setEmbeddedEdits([]);
    setPdfPassword('');
    setNeedsPassword(false);
    setPasswordInput('');
    setPasswordError('');
    setPendingCertRequest(null);
    setCertPlacedPage(null);
    setPendingImageUrl(null);
    setShowSigDetails(false);
    setPageRotations({});
    setOutlineItems([]);
    setDocMeta(null);
    setShowDocInfo(false);
    setShowSearchBar(false);
    setSearchQuery('');
    setSearchMatches([]);
    setActiveMatchIdx(0);
    setSectionsByPage({});
    setSectionsStatusText('');
    setTranslatedOverlaysByPage({});
    pageTextCacheRef.current = {};
    speechControllerRef.current?.stop();
  }, [docItem?.id, isReader]);

  useEffect(() => {
    setAnnotations(initialAnnotations);
  }, [initialAnnotations]);

  // Load PDF document immediately without blocking on 30-page inspection or thumbnail rendering
  useEffect(() => {
    if (!pdfBytes) {
      setPdfDoc(null);
      setEmbeddedEdits([]);
      setPdfLoading(false);
      setPdfLoadError('');
      return;
    }
    let active = true;
    let loadedProxy: PDFDocumentProxy | null = null;

    const load = async () => {
      setPdfLoading(true);
      setPdfLoadError('');
      try {
        const proxy = await loadPdfJsDocument(pdfBytes, pdfPassword || undefined);
        if (!active) {
          await destroyPdfProxy(proxy);
          return;
        }
        const savedEdits = await extractEmbeddedDocFlowEdits(proxy);
        if (!active) {
          await destroyPdfProxy(proxy);
          return;
        }
        loadedProxy = proxy;
        setEmbeddedEdits(savedEdits);
        setPdfDoc(proxy);
        setNumPages(proxy.numPages);
        setCurrentPage(1);
        setDetectedRegions([]);
        setLegacyHintsByPage({});
        setTranslatedOverlaysByPage({});
        setAcroWidgetsByPage({});
        setAcroFormValues({});
        setAcroDirtyFields(new Set());
        setAcroSignatureStamps({});
        setActiveSigningAcroWidget(null);
        setAcroUseCustomFormat(false);
        setSelectionTranslatePopup(null);
        setThumbs({});
        setNeedsPassword(false);
        setPasswordError('');
        setPdfLoadError('');

        // Lazily load PDF bookmarks / outline & document metadata for Acrobat-style navigation & properties
        void (async () => {
          try {
            const [metaResult, rawOutline, firstPage] = await Promise.all([
              proxy.getMetadata().catch(() => null),
              proxy.getOutline().catch(() => null),
              proxy.getPage(1).catch(() => null),
            ]);
            if (!active) return;
            const info = (metaResult?.info || {}) as Record<string, unknown>;
            const vp1 = firstPage ? firstPage.getViewport({ scale: 1.0 }) : { width: 595.28, height: 841.89 };
            setDocMeta({
              title: String(info.Title || '').trim(),
              author: String(info.Author || '').trim(),
              subject: String(info.Subject || '').trim(),
              creator: String(info.Creator || '').trim(),
              producer: String(info.Producer || '').trim(),
              pdfVersion: String(info.PDFFormatVersion || '').trim(),
              pageWidthPt: vp1.width,
              pageHeightPt: vp1.height,
            });

            // Detect optional Start-button gate & timed auto-lock session metadata from PDF
            // Always read full PDF bytes first so Acrobat-updated hidden DocFlow_Timer_State merges with Keywords!
            let detectedSession: TimedFormSessionConfig | null = null;
            if (pdfBytes) {
              detectedSession = await readTimedFormSessionFromPdfBytes(pdfBytes, pdfPassword || '');
            }
            if (!detectedSession) {
              detectedSession = parseTimedFormSessionFromKeywords(String(info.Keywords || ''));
            }
            if (active) {
              const preserved = preserveRunningSessionOnReloadRef.current;
              preserveRunningSessionOnReloadRef.current = null;
              if (detectedSession && (detectedSession.requireStartButton || detectedSession.lockedAfterExpiry)) {
                // Merge conservatively with locally persisted timer state so reopening ALWAYS resumes
                // from previous closing time (remaining seconds only) and NEVER unlocks expired/locked forms.
                const localRec = readLocalTimedSession(detectedSession);
                const fixedBudgetSec =
                  detectedSession.enableTimer && detectedSession.durationMinutes > 0
                    ? Math.round(detectedSession.durationMinutes * 60)
                    : 0;
                const pdfRemSec =
                  typeof detectedSession.remainingSeconds === 'number'
                    ? Math.max(0, Math.round(detectedSession.remainingSeconds))
                    : fixedBudgetSec;
                const localRemSec =
                  typeof localRec?.remainingSeconds === 'number'
                    ? Math.max(0, Math.round(localRec.remainingSeconds))
                    : fixedBudgetSec;
                const mergedRemSec =
                  fixedBudgetSec > 0 ? Math.max(0, Math.min(pdfRemSec, localRemSec)) : 0;
                const mergedElapSec = Math.max(
                  Math.max(0, Math.round(detectedSession.elapsedSeconds || 0)),
                  Math.max(0, Math.round(localRec?.elapsedSeconds || 0)),
                  fixedBudgetSec > 0 ? Math.max(0, fixedBudgetSec - mergedRemSec) : 0,
                );
                const mergedCompleted = Boolean(
                  detectedSession.completedByUser || localRec?.completedByUser,
                );
                const mergedLocked = Boolean(
                  detectedSession.lockedAfterExpiry ||
                    localRec?.lockedAfterExpiry ||
                    (fixedBudgetSec > 0 &&
                      mergedRemSec <= 0 &&
                      detectedSession.autoSaveAndLockOnExpiry !== false),
                );
                const effectiveSession: TimedFormSessionConfig = {
                  ...detectedSession,
                  remainingSeconds: fixedBudgetSec > 0 ? mergedRemSec : detectedSession.remainingSeconds,
                  elapsedSeconds: mergedElapSec,
                  lockedAfterExpiry: mergedLocked,
                  completedByUser: mergedCompleted,
                };
                setTimedSessionConfig(effectiveSession);
                writeLocalTimedSession(effectiveSession, {
                  remainingSeconds: fixedBudgetSec > 0 ? mergedRemSec : undefined,
                  elapsedSeconds: mergedElapSec,
                  lockedAfterExpiry: mergedLocked,
                  completedByUser: mergedCompleted,
                });

                if (mergedLocked) {
                  timedExpiryTriggeredRef.current = true;
                  setTimedSessionPhase(mergedCompleted ? 'completed_saved' : 'locked_expired');
                  setTimedStartedAtMs(null);
                  setTimedInitialDurationSec(0);
                  setTimedBaseElapsedSec(mergedElapSec);
                  setTimedElapsedSec(0);
                } else if (preserved) {
                  // Save Draft reloaded updated bytes: keep live timer running seamlessly without resetting to Start gate
                  timedExpiryTriggeredRef.current = false;
                  setTimedSessionPhase('running');
                  setTimedStartedAtMs(preserved.startedAtMs);
                  setTimedElapsedSec(preserved.elapsedSec);
                  setTimedInitialDurationSec(preserved.initialDurationSec);
                  setTimedBaseElapsedSec(preserved.baseElapsedSec);
                } else {
                  timedExpiryTriggeredRef.current = false;
                  setTimedSessionPhase('idle');
                  setTimedStartedAtMs(null);
                  setTimedElapsedSec(0);
                  setTimedBaseElapsedSec(mergedElapSec);
                  setTimedInitialDurationSec(fixedBudgetSec > 0 ? mergedRemSec : 0);
                  // Ensure Start button & non-core fields are immediately clickable even when opened in Web Editor
                  setActiveTool('select');
                }
              } else {
                setTimedSessionConfig(null);
                setTimedSessionPhase('idle');
                setTimedStartedAtMs(null);
                setTimedElapsedSec(0);
                setTimedInitialDurationSec(0);
                setTimedBaseElapsedSec(0);
                timedExpiryTriggeredRef.current = false;
              }
            }

            if (Array.isArray(rawOutline) && rawOutline.length > 0) {
              const flattened: OutlineItemFlat[] = [];
              let seq = 0;
              type RawOutlineNode = {
                title?: string;
                dest?: string | unknown[] | null;
                items?: RawOutlineNode[];
              };
              const walk = async (nodes: RawOutlineNode[], level: number) => {
                for (const node of nodes) {
                  if (!active || flattened.length >= 250) return;
                  let pageNum: number | null = null;
                  try {
                    let dest = node.dest;
                    if (typeof dest === 'string') {
                      dest = await proxy.getDestination(dest);
                    }
                    if (Array.isArray(dest) && dest[0]) {
                      const idx = await proxy.getPageIndex(dest[0] as Parameters<PDFDocumentProxy['getPageIndex']>[0]);
                      pageNum = idx + 1;
                    }
                  } catch {
                    pageNum = null;
                  }
                  flattened.push({
                    id: `bm_${seq++}`,
                    title: (node.title || 'Untitled Bookmark').trim(),
                    pageNumber: pageNum,
                    level,
                  });
                  if (Array.isArray(node.items) && node.items.length > 0) {
                    await walk(node.items, Math.min(3, level + 1));
                  }
                }
              };
              await walk(rawOutline as RawOutlineNode[], 0);
              if (active) setOutlineItems(flattened);
            } else if (active) {
              setOutlineItems([]);
            }
          } catch {
            // ignore optional metadata/outline errors
          }
        })();
      } catch (err) {
        if (!active) return;
        const errName = err && typeof err === 'object' && 'name' in err ? String((err as { name: string }).name) : '';
        const errMsg = err instanceof Error ? err.message : String(err || '');
        if (errName === 'PasswordException' || errMsg.toLowerCase().includes('password')) {
          setPdfDoc(null);
          setNeedsPassword(true);
          if (pdfPassword) {
            setPasswordError('Incorrect password. Please try again.');
          }
        } else {
          console.error('[DocFlow Reader] PDF load failed:', err);
          setPdfDoc(null);
          setPdfLoadError(errMsg || 'Unable to parse this PDF document.');
        }
      } finally {
        if (active) setPdfLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
      void destroyPdfProxy(loadedProxy);
    };
  }, [pdfBytes, pdfPassword]);

  // Generate sidebar thumbnails lazily ONLY when the thumbnail sidebar is open, yielding between pages
  useEffect(() => {
    if (!pdfDoc || !showThumbs) return;
    let active = true;
    let activeRenderTask: { cancel: () => void; promise: Promise<void> } | null = null;
    const maxThumbs = Math.min(pdfDoc.numPages, 32);

    const buildThumbs = async () => {
      for (let p = 1; p <= maxThumbs; p++) {
        if (!active) break;
        // Yield to main thread so scrolling and editing stay fluid
        await new Promise((r) => setTimeout(r, 12));
        if (!active) break;
        try {
          const page = await pdfDoc.getPage(p);
          if (!active) break;
          const vp = page.getViewport({ scale: 0.22 });
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.floor(vp.width));
          c.height = Math.max(1, Math.floor(vp.height));
          const ctx = c.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, c.width, c.height);
            const task = page.render({ canvasContext: ctx, viewport: vp, canvas: c });
            activeRenderTask = task;
            await task.promise;
            activeRenderTask = null;
            if (!active) break;
            const dataUrl = c.toDataURL('image/jpeg', 0.68);
            setThumbs((prev) => (prev[p] ? prev : { ...prev, [p]: dataUrl }));
          }
        } catch {
          activeRenderTask = null;
          // ignore cancelled/transient thumbnail errors
        }
      }
    };

    void buildThumbs();
    return () => {
      active = false;
      try {
        activeRenderTask?.cancel();
      } catch {
        // ignore cancel errors
      }
    };
  }, [pdfDoc, showThumbs]);

  const handlePageRegionsExtracted = useCallback(
    (pageNumber: number, regions: DetectedTextRegion[]) => {
      if (regions.length === 0) return;
      setDetectedRegions((prev) => {
        if (prev.some((r) => r.pageNumber === pageNumber)) return prev;
        const seen = new Set(prev.map((r) => r.id));
        const deduped = regions.map((r, idx) => {
          let uid = r.id || `sejda_p${pageNumber}_${idx}`;
          if (seen.has(uid)) {
            let s = 1;
            while (seen.has(`${uid}_${s}`)) s++;
            uid = `${uid}_${s}`;
          }
          seen.add(uid);
          return uid === r.id ? r : { ...r, id: uid };
        });
        return [...prev, ...deduped];
      });
    },
    [],
  );

  const handlePageLegacyPrintPressDetected = useCallback(
    (pageNumber: number, nativeHints: DetectedTextRegion[]) => {
      if (nativeHints.length === 0) return;
      setLegacyHintsByPage((prev) =>
        prev[pageNumber] && prev[pageNumber].length > 0
          ? prev
          : { ...prev, [pageNumber]: nativeHints },
      );
    },
    [],
  );

  const handlePageColorsSampled = useCallback(
    (pageNumber: number, sampled: DetectedTextRegion[]) => {
      setDetectedRegions((prev) => {
        const byId = new Map(sampled.map((r) => [r.id, r]));
        let changed = false;
        const next = prev.map((r) => {
          if (r.pageNumber !== pageNumber) return r;
          const hit = byId.get(r.id);
          if (!hit) return r;
          if (hit.bgHex !== r.bgHex || hit.colorHex !== r.colorHex) {
            changed = true;
            return hit;
          }
          return r;
        });
        return changed ? next : prev;
      });
    },
    [],
  );

  // Synchronized scroll page tracker throttled to 1 check per animation frame
  const handleScroll = useCallback(() => {
    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const container = scrollContainerRef.current;
      if (!container) return;
      const containerTop = container.getBoundingClientRect().top;
      let bestPage = 1;
      let bestDist = Infinity;

      for (let p = 1; p <= numPages; p++) {
        const el = pageRefs.current[p];
        if (!el) continue;
        const dist = Math.abs(el.getBoundingClientRect().top - containerTop - 24);
        if (dist < bestDist) {
          bestDist = dist;
          bestPage = p;
        }
      }
      setCurrentPage((prev) => (prev === bestPage ? prev : bestPage));
    });
  }, [numPages]);

  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) {
        window.cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, []);

  const scrollToPage = useCallback(
    (pageNum: number) => {
      const clamped = Math.max(1, Math.min(numPages, pageNum));
      setCurrentPage(clamped);
      const el = pageRefs.current[clamped];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [numPages],
  );

  const handleExitFlipBook = useCallback(() => {
    setFlipBookMode(false);
    window.requestAnimationFrame(() => {
      const el = pageRefs.current[currentPage];
      if (el) {
        el.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    });
  }, [currentPage]);

  const commitAnnotations = useCallback((next: PdfAnnotation[]) => {
    const prevSnapshot = annotationsRef.current;
    // Update ref synchronously so back-to-back calls within the same event tick NEVER overwrite each other!
    annotationsRef.current = next;
    setUndoStack((prev) => [...prev.slice(-30), prevSnapshot]);
    setRedoStack([]);
    setAnnotations(next);
  }, []);

  const handleCreateAnnotation = useCallback(
    (ann: PdfAnnotation) => {
      commitAnnotations([...annotationsRef.current, ann]);
    },
    [commitAnnotations],
  );

  const handleCreateAnnotationsBatch = useCallback(
    (anns: PdfAnnotation[]) => {
      if (anns.length === 0) return;
      commitAnnotations([...annotationsRef.current, ...anns]);
    },
    [commitAnnotations],
  );

  const handleUpdateAnnotation = useCallback(
    (id: string, patch: Partial<PdfAnnotation>, commitHistory = true) => {
      const updated = annotationsRef.current.map((a) =>
        a.id === id ? { ...a, ...patch, updatedAtMs: Date.now() } : a,
      );
      if (commitHistory) {
        commitAnnotations(updated);
      } else {
        annotationsRef.current = updated;
        setAnnotations(updated);
      }
    },
    [commitAnnotations],
  );

  const handleDeleteAnnotation = useCallback(
    (id: string) => {
      commitAnnotations(annotationsRef.current.filter((a) => a.id !== id));
      setSelectedAnnId((prev) => (prev === id ? null : prev));
      setEditingAnnId((prev) => (prev === id ? null : prev));
    },
    [commitAnnotations],
  );

  const registerPageEl = useCallback((p: number, el: HTMLDivElement | null) => {
    pageRefs.current[p] = el;
  }, []);

  const annotationsByPage = useMemo(() => {
    const map = new Map<number, PdfAnnotation[]>();
    for (const a of annotations) {
      const list = map.get(a.pageNumber);
      if (list) list.push(a);
      else map.set(a.pageNumber, [a]);
    }
    return map;
  }, [annotations]);

  const regionsByPage = useMemo(() => {
    const map = new Map<number, DetectedTextRegion[]>();
    for (const r of detectedRegions) {
      const list = map.get(r.pageNumber);
      if (list) list.push(r);
      else map.set(r.pageNumber, [r]);
    }
    return map;
  }, [detectedRegions]);

  const handleFinishEditAnn = useCallback((ann: PdfAnnotation) => {
    setEditingAnnId(null);
    if (ann.kind !== 'editText') return;
    const normalizedFinalText = normalizeIndicText(ann.text ?? '');
    if (normalizedFinalText !== (ann.text ?? '')) {
      const updatedList = annotationsRef.current.map((a) =>
        a.id === ann.id ? { ...a, text: normalizedFinalText, updatedAtMs: Date.now() } : a,
      );
      annotationsRef.current = updatedList;
      setAnnotations(updatedList);
    }
    const origRegion = detectedRegionsRef.current.find(
      (r) => r.pageNumber === ann.pageNumber && (r.id === ann.id || r.id === ann.sourceRegionId),
    );
    // If user clicked a text line and made NO changes to text, style, or position, remove the no-op overlay cleanly!
    const moved =
      origRegion &&
      (Math.abs(ann.x - origRegion.x) > 0.0015 || Math.abs(ann.y - origRegion.y) > 0.0015);
    if (
      origRegion &&
      !moved &&
      normalizedFinalText === normalizeIndicText(origRegion.text) &&
      (ann.fontFamily ?? origRegion.fontFamily) === origRegion.fontFamily &&
      Math.abs((ann.fontSize ?? origRegion.fontSizePt) - origRegion.fontSizePt) < 0.1 &&
      Boolean(ann.bold) === Boolean(origRegion.bold) &&
      Boolean(ann.italic) === Boolean(origRegion.italic) &&
      Boolean(ann.underline) === Boolean(origRegion.underline) &&
      (ann.color || origRegion.colorHex).toUpperCase() === origRegion.colorHex.toUpperCase() &&
      (ann.bgColor || origRegion.bgHex).toUpperCase() === origRegion.bgHex.toUpperCase()
    ) {
      const filtered = annotationsRef.current.filter((a) => a.id !== ann.id);
      annotationsRef.current = filtered;
      setAnnotations(filtered);
      setSelectedAnnId(null);
    }
  }, []);

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    annotationsRef.current = previous;
    setRedoStack((r) => [...r, annotations]);
    setUndoStack((u) => u.slice(0, -1));
    setAnnotations(previous);
    setEditingAnnId(null);
  }, [undoStack, annotations]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    annotationsRef.current = next;
    setUndoStack((u) => [...u, annotations]);
    setRedoStack((r) => r.slice(0, -1));
    setAnnotations(next);
    setEditingAnnId(null);
  }, [redoStack, annotations]);

  // Full-text Search across all pages (100% offline via PDF.js getTextContent)
  const runDocumentSearch = useCallback(
    async (rawQuery: string) => {
      const q = rawQuery.trim().toLowerCase();
      if (!pdfDoc || !q) {
        setSearchMatches([]);
        setActiveMatchIdx(0);
        return;
      }
      setSearchingDoc(true);
      try {
        const matches: SearchMatch[] = [];
        const total = pdfDoc.numPages;
        for (let p = 1; p <= total; p++) {
          let pageText = pageTextCacheRef.current[p];
          if (pageText === undefined) {
            const page = await pdfDoc.getPage(p);
            const tc = await page.getTextContent();
            pageText = tc.items
              .map((it) => ('str' in it ? it.str : ''))
              .join(' ')
              .replace(/\s+/g, ' ')
              .trim();
            pageTextCacheRef.current[p] = pageText;
          }
          const lower = pageText.toLowerCase();
          let from = 0;
          while (from < lower.length && matches.length < 300) {
            const idx = lower.indexOf(q, from);
            if (idx === -1) break;
            const start = Math.max(0, idx - 28);
            const end = Math.min(pageText.length, idx + q.length + 36);
            const snippet = `${start > 0 ? '…' : ''}${pageText.slice(start, end)}${end < pageText.length ? '…' : ''}`;
            matches.push({ pageNumber: p, snippet });
            from = idx + Math.max(1, q.length);
          }
        }
        setSearchMatches(matches);
        setActiveMatchIdx(0);
        if (matches.length > 0) {
          scrollToPage(matches[0].pageNumber);
        }
      } finally {
        setSearchingDoc(false);
      }
    },
    [pdfDoc, scrollToPage],
  );

  const jumpSearchMatch = useCallback(
    (delta: number) => {
      if (searchMatches.length === 0) return;
      const next = (activeMatchIdx + delta + searchMatches.length) % searchMatches.length;
      setActiveMatchIdx(next);
      scrollToPage(searchMatches[next].pageNumber);
    },
    [searchMatches, activeMatchIdx, scrollToPage],
  );

  // Rotate current page 90° clockwise (updates canvas live & persists when saved/exported/printed)
  const handleRotateCurrentPage = useCallback(() => {
    setPageRotations((prev) => ({
      ...prev,
      [currentPage]: ((prev[currentPage] || 0) + 90) % 360,
    }));
  }, [currentPage]);

  // Initialize multi-language Speech Controller and load browser/OS speech voices
  useEffect(() => {
    const ctrl = new DocFlowSpeechController((nextState) => {
      setSpeechState(nextState);
    });
    speechControllerRef.current = ctrl;

    let active = true;
    const syncVoices = async () => {
      const list = await loadSpeechVoices();
      if (active) setSpeechVoices(list);
    };
    void syncVoices();

    const onVoicesChanged = () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        setSpeechVoices(window.speechSynthesis.getVoices());
      }
    };
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', onVoicesChanged);
    }

    return () => {
      active = false;
      ctrl.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.removeEventListener?.('voiceschanged', onVoicesChanged);
      }
    };
  }, []);

  // Keep latest selected speech speed available to async OCR/Read callbacks
  const speechRateRef = useRef<number>(speechRate);
  useEffect(() => {
    speechRateRef.current = speechRate;
  }, [speechRate]);

  // Unlock all Indian languages offline + all World languages whenever the reader is online
  const visibleSpeechLangs = useMemo(
    () => getVisibleSpeechLanguages({ isOnline, offlineReaderOnly: isReader && !isOnline }),
    [isOnline, isReader],
  );
  const visibleOcrLangs = useMemo(
    () => getVisibleOcrLanguages({ isOnline, offlineReaderOnly: isReader && !isOnline }),
    [isOnline, isReader],
  );

  // Only fall back to offline-ready Indian languages when actually offline
  useEffect(() => {
    const speechOpt = getSpeechLangOption(speechLang);
    if (!isOnline && !speechOpt.offlineSupported) {
      setSpeechLang('auto');
    }
  }, [isOnline, speechLang]);

  useEffect(() => {
    if (!isOnline && !isOcrLangBundledOffline(ocrLang)) {
      setOcrLang('eng+hin+tel+tam');
    }
  }, [isOnline, ocrLang, setOcrLang]);

  // Pre-warm the fast SIMD Google Tesseract OCR worker when Read Aloud bar or mobile OCR/Listen sheet opens
  useEffect(() => {
    if (!showReadAloudBar && mobileActiveSheet !== 'readAloud' && mobileActiveSheet !== 'ocr') return;
    const langOpt = getSpeechLangOption(speechLang);
    const warmLang: OcrLanguageId =
      speechLang === 'auto' && ocrLang !== 'eng+hin+tel+tam' ? ocrLang : langOpt.ocrLang;
    prewarmOcrWorker(warmLang);
  }, [showReadAloudBar, mobileActiveSheet, speechLang, ocrLang]);

  // Reset OCR & speech highlight caches when switching documents
  useEffect(() => {
    pageSpeechChunksCacheRef.current = {};
    pageIndicSuspectCacheRef.current = {};
    ocrPageTextCacheRef.current = {};
    ocrSpeechChunksCacheRef.current = {};
    speechControllerRef.current?.stop();
  }, [docItem?.id]);

  // Extract section-ordered readable text + normalized bounding boxes for live Read Aloud highlighting,
  // automatically falling back to high-DPI Indian OCR offline or Gemini AI Vision OCR online whenever
  // the PDF is scanned OR has unmapped/broken Indic subscript consonants (ottu/vattu/conjuncts)
  const extractPageSpeechData = useCallback(
    async (
      pageNum: number,
      lang: SpeechLangCode,
      forceOcr = false,
      ocrLangOverride?: OcrLanguageId,
    ): Promise<{ text: string; chunkItems: SpeechChunkItem[]; ocrError?: string }> => {
      if (!pdfDoc) return { text: '', chunkItems: [] };
      let nativeText = pageTextCacheRef.current[pageNum];
      let nativeChunks = pageSpeechChunksCacheRef.current[pageNum];
      let indicSuspect = pageIndicSuspectCacheRef.current[pageNum];
      if (nativeText === undefined || nativeChunks === undefined || indicSuspect === undefined) {
        const page = await pdfDoc.getPage(pageNum);
        const { regions, lines, indicSubscriptSuspect } = await extractPageTextRegions(page, pageNum);
        const ordered = regions.length > 0 ? regionsToReadingOrderOutput(regions) : null;
        nativeText = ((ordered ? ordered.text : '') || lines.join('\n')).trim();
        nativeChunks = ordered
          ? buildSpeechChunksFromPositionedLines(ordered.positionedLines, pageNum)
          : [];
        indicSuspect = Boolean(indicSubscriptSuspect);
        pageTextCacheRef.current[pageNum] = nativeText;
        pageSpeechChunksCacheRef.current[pageNum] = nativeChunks;
        pageIndicSuspectCacheRef.current[pageNum] = indicSuspect;
      }

      const shouldOcr = forceOcr || indicSuspect || textNeedsIndicOcr(nativeText, lang);
      if (!shouldOcr) return { text: nativeText, chunkItems: nativeChunks };

      const langOpt = getSpeechLangOption(lang);
      const latinCount = (nativeText.match(/[A-Za-z]/g) || []).length;
      const scriptCounts: Array<{ pure: OcrLanguageId; mixed: OcrLanguageId; count: number }> = [
        { pure: 'tel', mixed: 'eng+tel', count: (nativeText.match(/[\u0C00-\u0C7F]/g) || []).length },
        { pure: 'hin', mixed: 'eng+hin', count: (nativeText.match(/[\u0900-\u097F]/g) || []).length },
        { pure: 'tam', mixed: 'eng+tam', count: (nativeText.match(/[\u0B80-\u0BFF]/g) || []).length },
        { pure: 'kan', mixed: 'eng+kan', count: (nativeText.match(/[\u0C80-\u0CFF]/g) || []).length },
        { pure: 'mal', mixed: 'eng+mal', count: (nativeText.match(/[\u0D00-\u0D7F]/g) || []).length },
        { pure: 'ben', mixed: 'eng+ben', count: (nativeText.match(/[\u0980-\u09FF]/g) || []).length },
        { pure: 'guj', mixed: 'eng+guj', count: (nativeText.match(/[\u0A80-\u0AFF]/g) || []).length },
        { pure: 'pan', mixed: 'eng+pan', count: (nativeText.match(/[\u0A00-\u0A7F]/g) || []).length },
        { pure: 'ori', mixed: 'eng+ori', count: (nativeText.match(/[\u0B00-\u0B7F]/g) || []).length },
      ];
      scriptCounts.sort((a, b) => b.count - a.count);
      const dominantIndic = scriptCounts[0]?.count >= 3 ? scriptCounts[0] : null;

      // Narrow OCR language pack cleanly: when a single Indic script clearly dominates the page,
      // prefer the pure single-script Tesseract pack (e.g. 'tel' instead of 'eng+tel') so offline
      // Tesseract never misclassifies small below-baseline subscripts (ottu/vattu) as English letters!
      let resolvedOcrLang: OcrLanguageId = ocrLangOverride || langOpt.ocrLang;
      if (!ocrLangOverride && lang === 'auto') {
        if (dominantIndic) {
          resolvedOcrLang =
            dominantIndic.count >= 12 && dominantIndic.count >= latinCount * 2
              ? dominantIndic.pure
              : dominantIndic.mixed;
        } else if (/[\u0600-\u06FF]{3,}/.test(nativeText)) {
          resolvedOcrLang = isOnline && !isReader ? 'world+auto' : 'eng+urd';
        } else if (ocrLang !== 'eng+hin+tel+tam') {
          resolvedOcrLang = ocrLang;
        } else if (isOnline && !isReader) {
          resolvedOcrLang = 'world+auto';
        }
      } else if (
        !ocrLangOverride &&
        resolvedOcrLang.startsWith('eng+') &&
        latinCount < 12 &&
        ['eng+tel', 'eng+hin', 'eng+tam', 'eng+kan', 'eng+mal', 'eng+ben', 'eng+guj', 'eng+pan', 'eng+ori', 'eng+mar', 'eng+san', 'eng+nep', 'eng+asm'].includes(
          resolvedOcrLang,
        )
      ) {
        resolvedOcrLang = resolvedOcrLang.slice(4) as OcrLanguageId;
      }

      const ocrKey = `${pageNum}_${resolvedOcrLang}_${isOnline && !isReader ? 'ai' : 'loc'}`;
      const cachedOcr = ocrPageTextCacheRef.current[ocrKey];
      const cachedOcrChunks = ocrSpeechChunksCacheRef.current[ocrKey];
      if (!forceOcr && cachedOcr && cachedOcrChunks !== undefined) {
        return { text: cachedOcr, chunkItems: cachedOcrChunks };
      }

      setSpeechOcrBusy(true);
      setSavingStatus(
        isOnline && !isReader
          ? `AI & Fast OCR (${langOpt.shortLabel}) scanning page ${pageNum}...`
          : `Offline OCR (${langOpt.shortLabel}) scanning page ${pageNum}...`,
      );
      try {
        const page = await pdfDoc.getPage(pageNum);
        const rotDelta = pageRotations[pageNum] || 0;
        const effRot = (((page.rotate || 0) + rotDelta) % 360 + 360) % 360;
        const vp1 = page.getViewport({ scale: 1.0, rotation: effRot });
        // Render Indic/non-English scripts at sharp DPI while respecting Android WebView RAM limits
        const isIndicOrComplexOcr = resolvedOcrLang !== 'eng';
        const maxIndicDim = isNativeAndroid ? 1850 : 2600;
        const maxEngDim = isNativeAndroid ? 1400 : 1800;
        const optimalScale = isIndicOrComplexOcr
          ? Math.max(
              isNativeAndroid ? 1.75 : 2.2,
              Math.min(isNativeAndroid ? 2.25 : 2.8, maxIndicDim / Math.max(1, vp1.width, vp1.height)),
            )
          : Math.max(
              1.25,
              Math.min(isNativeAndroid ? 1.65 : 1.85, maxEngDim / Math.max(1, vp1.width, vp1.height)),
            );
        const vp = page.getViewport({ scale: optimalScale, rotation: effRot });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return { text: nativeText, chunkItems: nativeChunks };
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;

        const ocrResult = await ocrCanvasToRegions(canvas, pageNum, vp1.height, resolvedOcrLang, {
          preferOnlineAi: isOnline && !isReader,
          title: docItem?.title,
          forReadAloud: true,
        });
        const ocrOrdered =
          ocrResult.regions && ocrResult.regions.length > 0
            ? regionsToReadingOrderOutput(ocrResult.regions)
            : null;
        const ocrChunks = ocrOrdered
          ? buildSpeechChunksFromPositionedLines(ocrOrdered.positionedLines, pageNum)
          : [];
        const ocrText = ((ocrOrdered ? ocrOrdered.text : '') || ocrResult.text || '')
          .replace(/\r\n?/g, '\n')
          .replace(/[ \t]+/g, ' ')
          .replace(/\n{3,}/g, '\n\n')
          .trim();
        if (ocrText) {
          ocrPageTextCacheRef.current[ocrKey] = ocrText;
          ocrSpeechChunksCacheRef.current[ocrKey] = ocrChunks;
          return { text: ocrText, chunkItems: ocrChunks };
        }
        return { text: nativeText, chunkItems: nativeChunks, ocrError: ocrResult.error };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err || '');
        return { text: nativeText, chunkItems: nativeChunks, ocrError: msg || undefined };
      } finally {
        setSpeechOcrBusy(false);
        setSavingStatus('');
      }
    },
    [pdfDoc, pageRotations, ocrLang, isOnline, isReader, isNativeAndroid, docItem?.title],
  );

  // Dedicated mobile OCR scanner action: extracts readable Unicode text in the chosen Indian/World script
  const handleRunMobileOcrCurrentPage = useCallback(async () => {
    if (!pdfDoc || mobileOcrBusy) return;
    setMobileOcrBusy(true);
    setMobileOcrError('');
    const langMeta = getOcrLanguageOption(ocrLang);
    setSavingStatus(`OCR (${langMeta.shortLabel}) scanning page ${currentPage}...`);
    try {
      const page = await pdfDoc.getPage(currentPage);
      const rotDelta = pageRotations[currentPage] || 0;
      const effRot = (((page.rotate || 0) + rotDelta) % 360 + 360) % 360;
      const vp1 = page.getViewport({ scale: 1.0, rotation: effRot });
      const isComplex = ocrLang !== 'eng';
      const maxDim = isNativeAndroid ? (isComplex ? 1850 : 1400) : isComplex ? 2500 : 1800;
      const scale = isComplex
        ? Math.max(1.7, Math.min(isNativeAndroid ? 2.25 : 2.7, maxDim / Math.max(1, vp1.width, vp1.height)))
        : Math.max(1.25, Math.min(1.8, maxDim / Math.max(1, vp1.width, vp1.height)));
      const vp = page.getViewport({ scale, rotation: effRot });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(vp.width));
      canvas.height = Math.max(1, Math.floor(vp.height));
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Unable to initialize canvas for OCR.');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;

      const ocrResult = await ocrCanvasToRegions(canvas, currentPage, vp1.height, ocrLang, {
        preferOnlineAi: isOnline && !isReader,
        title: docItem?.title,
      });
      const ordered =
        ocrResult.regions && ocrResult.regions.length > 0
          ? regionsToReadingOrderOutput(ocrResult.regions)
          : null;
      const extracted = ((ordered ? ordered.text : '') || ocrResult.text || '')
        .replace(/\r\n?/g, '\n')
        .replace(/[ \t]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      if (extracted) {
        setMobileOcrText(extracted);
        const ocrKey = `${currentPage}_${ocrLang}_${isOnline && !isReader ? 'ai' : 'loc'}`;
        ocrPageTextCacheRef.current[ocrKey] = extracted;
        if (ordered) {
          ocrSpeechChunksCacheRef.current[ocrKey] = buildSpeechChunksFromPositionedLines(
            ordered.positionedLines,
            currentPage,
          );
        }
      } else {
        setMobileOcrError(
          ocrResult.error ||
            `No ${langMeta.shortLabel} text detected on Page ${currentPage}. Select the exact language of this page and try again.`,
        );
      }
    } catch (err) {
      setMobileOcrError(
        err instanceof Error && err.message
          ? err.message
          : 'OCR could not complete on this page. Try choosing a single language pack (e.g. Hindi or Telugu).',
      );
    } finally {
      setMobileOcrBusy(false);
      setSavingStatus('');
    }
  }, [pdfDoc, mobileOcrBusy, ocrLang, currentPage, pageRotations, isNativeAndroid, isOnline, isReader, docItem?.title]);

  const startReadingCurrentPage = useCallback(
    async (opts?: {
      pageOverride?: number;
      forceOcr?: boolean;
      ocrLangOverride?: OcrLanguageId;
      langOverride?: SpeechLangCode;
      rateOverride?: number;
      voiceOverride?: string;
      modeOverride?: SpeechReadingMode;
      personaOverride?: SpeechVoicePersona;
      singStyleOverride?: SingMusicStyle;
      ambienceOverride?: BookAmbienceType;
    }) => {
      if (!pdfDoc) return;
      const targetPage = opts?.pageOverride ?? currentPage;
      const targetLang = opts?.langOverride ?? speechLang;
      const targetVoice = opts?.voiceOverride ?? selectedVoiceURI;
      const targetMode = opts?.modeOverride ?? readingMode;
      const targetPersona = opts?.personaOverride ?? voicePersona;
      const targetSingStyle = opts?.singStyleOverride ?? singStyle;
      const targetAmbience = opts?.ambienceOverride ?? bookAmbience;
      readingPageRef.current = targetPage;
      if (!isMobileReader) {
        setShowReadAloudBar(true);
      }

      const { text, chunkItems, ocrError } = await extractPageSpeechData(
        targetPage,
        targetLang,
        Boolean(opts?.forceOcr),
        opts?.ocrLangOverride,
      );
      if (!text) {
        setSpeechState({
          status: 'idle',
          chunkIndex: 0,
          totalChunks: 0,
          activeLang: targetLang === 'auto' ? '' : targetLang,
          activeVoiceName: '',
          warning:
            ocrError ||
            'No readable text found on this page. Pick the exact document language and tap "Scanned PDF? OCR & Read".',
          activePage: null,
          activeRects: [],
          activeText: '',
        });
        return;
      }

      const targetRate = opts?.rateOverride ?? speechRateRef.current;
      await speechControllerRef.current?.start({
        text,
        chunkItems,
        rate: targetRate,
        lang: targetLang,
        preferredVoiceURI: targetVoice,
        useOnlineAiVoice: isOnline && !isReader && useOnlineAiVoice,
        readingMode: targetMode,
        voicePersona: targetPersona,
        singStyle: targetSingStyle,
        bookAmbience: targetAmbience,
      });
    },
    [
      pdfDoc,
      currentPage,
      speechLang,
      selectedVoiceURI,
      readingMode,
      voicePersona,
      singStyle,
      bookAmbience,
      extractPageSpeechData,
      isOnline,
      isReader,
      isMobileReader,
      useOnlineAiVoice,
    ],
  );

  // Android hardware Back gesture / button integration: closes bottom sheets, popups, tools, or returns to Home
  useEffect(() => {
    if (!isNativeAndroid) return;
    const w = window as Window & { __docflowHandleAndroidBack?: () => boolean };
    w.__docflowHandleAndroidBack = () => {
      if (mobileActiveSheet !== null) {
        setMobileActiveSheet(null);
        return true;
      }
      if (showSearchBar) {
        setShowSearchBar(false);
        return true;
      }
      if (showTranslateBar) {
        setShowTranslateBar(false);
        return true;
      }
      if (showSigModal) {
        setShowSigModal(false);
        return true;
      }
      if (showLockModal) {
        setShowLockModal(false);
        return true;
      }
      if (showDocInfo) {
        setShowDocInfo(false);
        return true;
      }
      if (showThumbs) {
        setShowThumbs(false);
        return true;
      }
      if (flipBookMode) {
        setFlipBookMode(false);
        return true;
      }
      if (activeTool !== 'select') {
        setActiveTool('select');
        return true;
      }
      if (onBackToLibrary) {
        speechControllerRef.current?.stop();
        onBackToLibrary();
        return true;
      }
      return false;
    };
    return () => {
      delete w.__docflowHandleAndroidBack;
    };
  }, [
    isNativeAndroid,
    mobileActiveSheet,
    showSearchBar,
    showTranslateBar,
    showSigModal,
    showLockModal,
    showDocInfo,
    showThumbs,
    flipBookMode,
    activeTool,
    onBackToLibrary,
  ]);

  // Audible-style continuous auto-page-turn: when a page finishes naturally, smoothly advance to next page
  useEffect(() => {
    const ctrl = speechControllerRef.current;
    if (!ctrl) return;
    ctrl.setOnComplete(() => {
      if (!continuousBookMode || !pdfDoc) return;
      const nextPage = readingPageRef.current + 1;
      if (nextPage <= numPages) {
        scrollToPage(nextPage);
        setTimeout(() => {
          void startReadingCurrentPage({ pageOverride: nextPage });
        }, 280);
      }
    });
  }, [continuousBookMode, pdfDoc, numPages, scrollToPage, startReadingCurrentPage]);

  // Audiobook Sleep Timer countdown (pauses playback automatically when timer finishes)
  useEffect(() => {
    if (sleepTimerMins === 0 || !isReadingAloud) {
      if (sleepTimerMins === 0) setSleepRemainingSec(0);
      return;
    }
    const timer = setInterval(() => {
      setSleepRemainingSec((prev) => {
        if (prev <= 1) {
          speechControllerRef.current?.pause();
          setSleepTimerMins(0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [sleepTimerMins, isReadingAloud]);

  const handleToggleReadAloud = useCallback(async () => {
    if (isReadingAloud) {
      speechControllerRef.current?.stop();
      return;
    }
    setShowReadAloudBar(true);
    await startReadingCurrentPage();
  }, [isReadingAloud, startReadingCurrentPage]);

  const handleSpeechRateChange = useCallback((nextRate: number) => {
    speechRateRef.current = nextRate;
    setSpeechRate(nextRate);
    saveSpeechRate(nextRate);
    speechControllerRef.current?.setRate(nextRate);
  }, []);

  const handleSpeechLangChange = useCallback(
    (nextLang: SpeechLangCode) => {
      setSpeechLang(nextLang);
      saveSpeechLang(nextLang);
      setSelectedVoiceURI('');
      if (isReadingAloud) {
        void startReadingCurrentPage({ langOverride: nextLang, voiceOverride: '' });
      }
    },
    [isReadingAloud, startReadingCurrentPage],
  );

  const handleSpeechVoiceChange = useCallback(
    (uri: string) => {
      setSelectedVoiceURI(uri);
      if (isReadingAloud) {
        speechControllerRef.current?.setLanguage(speechLang, uri);
      }
    },
    [isReadingAloud, speechLang],
  );

  const handleToggleAiVoice = useCallback(() => {
    setUseOnlineAiVoice((prev) => {
      const next = !prev;
      saveAiVoiceEnabled(next);
      if (next) {
        setSelectedVoiceURI('');
      }
      speechControllerRef.current?.setUseOnlineAiVoice(next);
      return next;
    });
  }, []);

  const handleReadingModeChange = useCallback((nextMode: SpeechReadingMode) => {
    setReadingMode(nextMode);
    saveReadingMode(nextMode);
    speechControllerRef.current?.setReadingMode(nextMode);
  }, []);

  const handleVoicePersonaChange = useCallback((nextPersona: SpeechVoicePersona) => {
    setVoicePersona(nextPersona);
    saveVoicePersona(nextPersona);
    speechControllerRef.current?.setVoicePersona(nextPersona);
  }, []);

  const handleSingStyleChange = useCallback((nextStyle: SingMusicStyle) => {
    setSingStyle(nextStyle);
    saveSingStyle(nextStyle);
    speechControllerRef.current?.setSingStyle(nextStyle);
  }, []);

  const handleBookAmbienceChange = useCallback((nextAmbience: BookAmbienceType) => {
    setBookAmbience(nextAmbience);
    saveBookAmbience(nextAmbience);
    speechControllerRef.current?.setBookAmbience(nextAmbience);
  }, []);

  const handleToggleContinuousBookMode = useCallback(() => {
    setContinuousBookMode((prev) => {
      const next = !prev;
      saveContinuousBookMode(next);
      return next;
    });
  }, []);

  const handleSleepTimerChange = useCallback((mins: 0 | 15 | 30 | 60) => {
    setSleepTimerMins(mins);
    setSleepRemainingSec(mins * 60);
  }, []);

  const filteredSpeechVoices = useMemo(() => {
    if (speechLang === 'auto') {
      const priority = speechVoices.filter((v) =>
        ['hi-IN', 'te-IN', 'ta-IN', 'kn-IN', 'ml-IN', 'bn-IN', 'mr-IN', 'gu-IN', 'pa-IN', 'en-IN'].some((code) =>
          voiceMatchesLang(v, code),
        ),
      );
      return priority.length > 0 ? priority : speechVoices;
    }
    return speechVoices.filter((v) => voiceMatchesLang(v, speechLang));
  }, [speechVoices, speechLang]);

  // Export current page as crisp high-DPI PNG image
  const handleExportCurrentPagePng = useCallback(async () => {
    if (!pdfDoc || !docItem) return;
    setSavingStatus(`Exporting Page ${currentPage} as PNG...`);
    try {
      const page = await pdfDoc.getPage(currentPage);
      const rotDelta = pageRotations[currentPage] || 0;
      const effRot = (((page.rotate || 0) + rotDelta) % 360 + 360) % 360;
      const vp = page.getViewport({ scale: 2.0, rotation: effRot });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(vp.width));
      canvas.height = Math.max(1, Math.floor(vp.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${docItem.title.replace(/\.pdf$/i, '')}_page_${currentPage}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setSavingStatus(`Exported Page ${currentPage} PNG`);
      setTimeout(() => setSavingStatus(''), 2400);
    } catch (err) {
      setSavingStatus(err instanceof Error ? err.message : 'PNG export failed.');
    }
  }, [pdfDoc, docItem, currentPage, pageRotations]);

  // Ctrl+Z / Ctrl+Y / Ctrl+F / Ctrl+P / Delete / Escape / Arrow-key positioning inside viewer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      const isTyping = tag === 'TEXTAREA' || tag === 'INPUT';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setShowSearchBar(true);
        setTimeout(() => searchInputRef.current?.focus(), 40);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        void handlePrintPdfRef.current?.();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (e.shiftKey) {
          void handleSaveAsNativeRef.current?.();
        } else {
          void handleSaveDirectNativeRef.current?.();
        }
        return;
      }

      if (e.key === 'Escape') {
        if (showSearchBar) {
          setShowSearchBar(false);
          return;
        }
        if (showDocInfo) {
          setShowDocInfo(false);
          return;
        }
        if (editingAnnId) {
          setEditingAnnId(null);
          return;
        }
        if (!isTyping && selectedAnnId) {
          setSelectedAnnId(null);
          setEditingAnnId(null);
        }
        return;
      }

      if (isTyping) return;

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedAnnId) {
        e.preventDefault();
        handleDeleteAnnotation(selectedAnnId);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))
      ) {
        e.preventDefault();
        handleRedo();
      } else if (
        selectedAnnId &&
        (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      ) {
        const target = annotationsRef.current.find((a) => a.id === selectedAnnId);
        if (target && target.kind !== 'draw') {
          e.preventDefault();
          const step = e.shiftKey ? 0.01 : 0.002;
          const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
          const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
          handleUpdateAnnotation(
            target.id,
            {
              x: Math.max(0, Math.min(0.95, target.x + dx)),
              y: Math.max(0, Math.min(0.95, target.y + dy)),
            },
            true,
          );
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleUndo,
    handleRedo,
    handleUpdateAnnotation,
    handleDeleteAnnotation,
    selectedAnnId,
    editingAnnId,
    showSearchBar,
    showDocInfo,
  ]);

  const runDetectTextForPage = async (
    targetPage: number,
    focusAfterHint?: DetectedTextRegion,
  ) => {
    if (!pdfDoc || detectingAiText) return;
    const token = getDriveAccessToken();
    const useGoogleAi = aiEngine === 'google-account' && isOnline;
    const pageNativeHints = legacyHintsByPage[targetPage] || [];

    if (useGoogleAi && !token) {
      setSavingStatus('Connect your Google account in the toolbar to use My Google AI, or switch to Offline.');
      return;
    }

    setDetectingAiText(true);
    const selectedLangOpt = getOcrLanguageOption(ocrLang);
    setSavingStatus(
      pageNativeHints.length > 0
        ? useGoogleAi
          ? `Converting legacy print-press Page ${targetPage} to Unicode with My Google AI...`
          : `Converting legacy print-press Page ${targetPage} to Unicode (${selectedLangOpt.shortLabel})...`
        : useGoogleAi
          ? `Scanning Page ${targetPage} with your Google Account AI (${selectedLangOpt.shortLabel})...`
          : isOnline && !isReader
            ? `Running online AI OCR (${selectedLangOpt.shortLabel}) on Page ${targetPage}...`
            : `Running offline OCR (${selectedLangOpt.shortLabel}) on Page ${targetPage}...`,
    );
    try {
      const page = await pdfDoc.getPage(targetPage);
      const vp1 = page.getViewport({ scale: 1.0 });
      const vp = page.getViewport({ scale: 2.0 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(vp.width));
      canvas.height = Math.max(1, Math.floor(vp.height));
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Unable to initialize canvas for OCR.');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;

      let regions: DetectedTextRegion[] = [];
      let usedGeminiVision = false;

      if (useGoogleAi && token) {
        // Always anchor Google AI OCR onto pixel-exact line bounding boxes (native hints or local OCR boxes)
        // first so clicking any line selects THAT exact line instead of drifting by 1-2 lines!
        regions = (
          await detectEditableRegionsWithGoogleAccount(
            token,
            canvas,
            targetPage,
            vp1.height,
            ocrLang,
            docItem?.title || 'Document',
            undefined,
            pageNativeHints.length > 0 ? pageNativeHints : undefined,
          )
        ).regions;

        // Only fall back to LLM Vision bounding-box estimation when deterministic box anchoring returned 0 regions
        // (e.g. heavily stylized poster/book cover graphics).
        if (regions.length === 0 && isOnline && !isReader) {
          const aiRegions = await callOnlineGeminiDetectRegions({
            pageImageBase64: canvas.toDataURL('image/jpeg', 0.9),
            pageNumber: targetPage,
            pageHeightPt: vp1.height,
            lang: ocrLang,
          });
          if (aiRegions && aiRegions.length > 0) {
            regions = enrichOcrRegionStylesFromCanvas(
              canvas,
              sampleRegionColorsFromCanvas(canvas, aiRegions),
            );
            usedGeminiVision = true;
          }
        }
      }

      // Automatic fallback when My Google AI isn't selected OR if Drive returned 0 lines on a complex artwork page
      if (regions.length === 0) {
        if (isOnline && !isReader) {
          const aiRegions = await callOnlineGeminiDetectRegions({
            pageImageBase64: canvas.toDataURL('image/jpeg', 0.9),
            pageNumber: targetPage,
            pageHeightPt: vp1.height,
            lang: ocrLang,
          });
          if (aiRegions && aiRegions.length > 0) {
            regions = enrichOcrRegionStylesFromCanvas(
              canvas,
              sampleRegionColorsFromCanvas(canvas, aiRegions),
            );
            usedGeminiVision = true;
          }
        }
        if (regions.length === 0) {
          regions = (
            await ocrCanvasToRegions(canvas, targetPage, vp1.height, ocrLang, {
              preferOnlineAi: isOnline && !isReader,
              title: docItem?.title,
            })
          ).regions;
        }
      }

      // Final sanitation: strip any stray PUA chars and drop empty regions
      const cleanRegions = regions
        .map((r) => {
          const cleaned = stripCorruptPuaChars(r.text);
          return cleaned ? { ...r, text: cleaned } : null;
        })
        .filter((r): r is DetectedTextRegion => r !== null);

      if (cleanRegions.length === 0) {
        setSavingStatus('No additional text blocks detected on this page.');
        setTimeout(() => setSavingStatus(''), 2500);
        return;
      }

      const seenLocal = new Set<string>();
      const finalDeduped: DetectedTextRegion[] = cleanRegions.map((r, idx) => {
        let uid = r.id || `sejda_p${targetPage}_ai_${idx}`;
        if (!uid.includes(`_p${targetPage}_`)) {
          uid = `sejda_p${targetPage}_${uid}`;
        }
        if (seenLocal.has(uid)) {
          let s = 1;
          while (seenLocal.has(`${uid}_${s}`)) s++;
          uid = `${uid}_${s}`;
        }
        seenLocal.add(uid);
        return uid === r.id ? r : { ...r, id: uid };
      });

      setDetectedRegions((prev) => {
        const kept = prev.filter((p) => p.pageNumber !== targetPage);
        const seen = new Set(kept.map((r) => r.id));
        const safeAdded = finalDeduped.map((r) => {
          if (!seen.has(r.id)) {
            seen.add(r.id);
            return r;
          }
          let s = 1;
          while (seen.has(`${r.id}_${s}`)) s++;
          const uid = `${r.id}_${s}`;
          seen.add(uid);
          return { ...r, id: uid };
        });
        return [...kept, ...safeAdded];
      });
      setActiveTool('editText');

      // If the user clicked a specific legacy print-press line to trigger conversion,
      // automatically open the matching converted Unicode line right under their click!
      if (focusAfterHint && finalDeduped.length > 0) {
        const targetCx = focusAfterHint.x + focusAfterHint.width * 0.5;
        const targetCy = focusAfterHint.y + focusAfterHint.height * 0.5;
        let bestMatch = finalDeduped[0];
        let bestDist = Infinity;
        for (const cand of finalDeduped) {
          const cx = cand.x + cand.width * 0.5;
          const cy = cand.y + cand.height * 0.5;
          const d = Math.hypot(cx - targetCx, (cy - targetCy) * 2.2);
          if (d < bestDist) {
            bestDist = d;
            bestMatch = cand;
          }
        }
        if (bestMatch && bestDist < 0.25 && docItem) {
          const existing = annotationsRef.current.find(
            (a) =>
              a.pageNumber === targetPage &&
              a.kind === 'editText' &&
              (a.id === bestMatch.id || a.sourceRegionId === bestMatch.id),
          );
          if (existing) {
            setSelectedAnnId(existing.id);
            setEditingAnnId(existing.id);
          } else {
            const newAnn: PdfAnnotation = {
              id: bestMatch.id,
              docId: docItem.id,
              pageNumber: targetPage,
              kind: 'editText',
              x: bestMatch.x,
              y: bestMatch.y,
              width: bestMatch.width,
              height: bestMatch.height,
              origX: bestMatch.x,
              origY: bestMatch.y,
              origWidth: bestMatch.width,
              origHeight: bestMatch.height,
              baselineY: bestMatch.baselineY,
              maxWidth: bestMatch.maxWidth,
              charEnds: bestMatch.charEnds,
              cssFont: bestMatch.cssFont,
              sourceRegionId: bestMatch.id,
              origText: bestMatch.text,
              origFontFamily: bestMatch.fontFamily,
              origFontSize: bestMatch.fontSizePt,
              origBold: bestMatch.bold,
              origItalic: bestMatch.italic,
              origUnderline: Boolean(bestMatch.underline),
              origColor: bestMatch.colorHex,
              text: bestMatch.text,
              fontFamily: bestMatch.fontFamily,
              fontSize: bestMatch.fontSizePt,
              bold: bestMatch.bold,
              italic: bestMatch.italic,
              underline: Boolean(bestMatch.underline),
              color: bestMatch.colorHex,
              bgColor: bestMatch.bgHex,
              updatedAtMs: Date.now(),
            };
            handleCreateAnnotation(newAnn);
            setSelectedAnnId(newAnn.id);
            setEditingAnnId(newAnn.id);
          }
        }
      }

      setSavingStatus(
        usedGeminiVision
          ? `Detected ${cleanRegions.length} editable blocks via Online Gemini AI (${selectedLangOpt.shortLabel})`
          : useGoogleAi
            ? `Converted ${cleanRegions.length} editable Unicode blocks via your Google Account AI`
            : `Detected ${cleanRegions.length} editable text regions (${selectedLangOpt.shortLabel})`,
      );
      setTimeout(() => setSavingStatus(''), 3000);
    } catch (err) {
      setSavingStatus(err instanceof Error ? err.message : 'OCR text detection failed.');
    } finally {
      setDetectingAiText(false);
    }
  };

  const handleDetectTextWithAi = () => {
    void runDetectTextForPage(currentPage);
  };

  const handleRequestLegacyConvert = (pageNum: number, clickedHint?: DetectedTextRegion) => {
    void runDetectTextForPage(pageNum, clickedHint);
  };

  // Persist user's chosen translation language
  useEffect(() => {
    try {
      localStorage.setItem('docflow_translate_lang_v1', translateTargetLang);
    } catch {
      // ignore storage errors
    }
  }, [translateTargetLang]);

  // Capture native text selections in View/Select mode for 1-click word/sentence translation
  useEffect(() => {
    const onMouseUp = () => {
      if (activeTool !== 'select') return;
      const sel = window.getSelection?.();
      const raw = sel ? sel.toString().replace(/\s+/g, ' ').trim() : '';
      if (!raw || raw.length < 1 || raw.length > 1500) {
        return;
      }
      if (analyzeLegacyPrintPressText(raw).isLegacyPrintPress) return;

      const container = scrollContainerRef.current;
      if (!container || !sel || sel.rangeCount === 0) return;
      const range = sel.getRangeAt(0);
      const anchorNode = range.commonAncestorContainer;
      const anchorEl =
        anchorNode.nodeType === Node.ELEMENT_NODE
          ? (anchorNode as HTMLElement)
          : anchorNode.parentElement;
      if (!anchorEl || !container.contains(anchorEl)) return;

      const pageEl = anchorEl.closest('[data-page-number]') as HTMLElement | null;
      const pageNum = pageEl ? Number(pageEl.getAttribute('data-page-number')) || currentPage : currentPage;
      let box: { x: number; y: number; width: number; height: number } | undefined;
      if (pageEl) {
        const pRect = pageEl.getBoundingClientRect();
        const rRect = range.getBoundingClientRect();
        if (pRect.width > 20 && pRect.height > 20 && rRect.width > 2 && rRect.height > 2) {
          const x = Math.max(0, Math.min(0.96, (rRect.left - pRect.left) / pRect.width));
          const y = Math.max(0, Math.min(0.96, (rRect.top - pRect.top) / pRect.height));
          const width = Math.max(0.02, Math.min(1 - x, rRect.width / pRect.width));
          const height = Math.max(0.012, Math.min(1 - y, rRect.height / pRect.height));
          box = { x, y, width, height };
        }
      }
      setSelectionTranslatePopup({
        text: raw,
        translated: '',
        loading: false,
        pageNumber: pageNum,
        box,
      });
    };
    window.addEventListener('mouseup', onMouseUp);
    return () => window.removeEventListener('mouseup', onMouseUp);
  }, [activeTool, currentPage]);

  const renderPageCanvasForTranslate = async (
    targetPage: number,
    scale = 2.0,
  ): Promise<{ canvas: HTMLCanvasElement; pageHeightPt: number; page: Awaited<ReturnType<PDFDocumentProxy['getPage']>> }> => {
    if (!pdfDoc) throw new Error('PDF not loaded.');
    const page = await pdfDoc.getPage(targetPage);
    const rot = (((page.rotate || 0) + (pageRotations[targetPage] || 0)) % 360 + 360) % 360;
    const vp1 = page.getViewport({ scale: 1.0, rotation: rot });
    const vp = page.getViewport({ scale, rotation: rot });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(vp.width));
    canvas.height = Math.max(1, Math.floor(vp.height));
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Unable to initialize canvas for translation.');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
    return { canvas, pageHeightPt: vp1.height, page };
  };

  /**
   * Stage 1–3: AI Semantic Reading -> Line vs Two-Section Half-Line Decision -> Outer-Box Breaks.
   * Produces clean, non-overlapping section outer boxes on any page so it is immediately ready
   * for Edit Text, Live Translate, and Word/Excel Conversion.
   */
  const analyzeSinglePageSections = async (
    targetPage: number,
  ): Promise<SemanticPageSection[]> => {
    const { canvas, pageHeightPt, page } = await renderPageCanvasForTranslate(targetPage, 2.4);
    const { regions: nativeRaw } = await extractPageTextRegions(page, targetPage);
    const legacyCheck = analyzeLegacyPrintPressText(
      nativeRaw.map((r) => r.text).join('\n'),
      nativeRaw.map((r) => r.cssFont || ''),
    );
    const sampledNative = nativeRaw.length > 0 ? sampleRegionColorsFromCanvas(canvas, nativeRaw) : [];

    const result = await analyzePageSectionsWithAi({
      pageCanvas: canvas,
      pageNumber: targetPage,
      pageHeightPt,
      nativeRegions: sampledNative,
      isLegacyPrintPress: legacyCheck.isLegacyPrintPress,
      languageHint: ocrLang || undefined,
    });

    if (result && result.sections.length > 0) {
      setSectionsByPage((prev) => ({ ...prev, [targetPage]: result.sections }));
      return result.sections;
    }
    return [];
  };

  const handleAnalyzeCurrentPageSections = async () => {
    if (!pdfDoc || analyzingSectionsActive) return;
    setAnalyzingSectionsActive(true);
    setShowSectionsBar(true);
    setSectionsStatusText(`AI reading Page ${currentPage} lines & applying section outer boxes...`);
    try {
      const found = await analyzeSinglePageSections(currentPage);
      if (found.length === 0) {
        setSectionsStatusText('Could not detect text sections on this page. Ensure internet access is active.');
        setSavingStatus('No sections detected on this page.');
      } else {
        setShowSectionBoxes(true);
        const totalLines = found.reduce((sum, s) => sum + s.lines.length, 0);
        const msg = `Identified ${found.length} sections (${totalLines} lines) on Page ${currentPage} — ready for Edit, Translate, or Convert.`;
        setSectionsStatusText(msg);
        setSavingStatus(msg);
      }
      setTimeout(() => setSavingStatus(''), 3800);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Section analysis failed.';
      setSectionsStatusText(msg);
      setSavingStatus(msg);
    } finally {
      setAnalyzingSectionsActive(false);
    }
  };

  const handleLoadSectionsIntoEdit = (
    targetSections: SemanticPageSection[],
    pageNum: number,
    replaceWholePage = true,
  ) => {
    if (isReader || targetSections.length === 0) return;
    const newRegions = sectionsToEditableRegions(targetSections);
    if (newRegions.length === 0) return;

    setDetectedRegions((prev) => {
      if (replaceWholePage) {
        return [...prev.filter((r) => r.pageNumber !== pageNum), ...newRegions];
      }
      // Single-section load: replace any existing regions inside that section's outer box
      const sec = targetSections[0];
      const filtered = prev.filter((r) => {
        if (r.pageNumber !== pageNum) return true;
        const cx = r.x + r.width * 0.5;
        const cy = r.y + r.height * 0.5;
        const inside =
          cx >= sec.x - 0.005 &&
          cx <= sec.x + sec.width + 0.005 &&
          cy >= sec.y - 0.005 &&
          cy <= sec.y + sec.height + 0.005;
        return !inside;
      });
      return [...filtered, ...newRegions];
    });

    setActiveTool('editText');
    setShowSectionBoxes(false);
    setSavingStatus(
      replaceWholePage
        ? `Loaded ${newRegions.length} section-bounded Unicode lines on Page ${pageNum} into Edit Text.`
        : `Loaded "${targetSections[0].title}" (${newRegions.length} lines) into Edit Text.`,
    );
    setTimeout(() => setSavingStatus(''), 3500);
  };

  const handleTranslateSingleSection = async (section: SemanticPageSection) => {
    if (!pdfDoc || translatingActive) return;
    const langOpt = getTranslateLanguageOption(translateTargetLang);
    setTranslatingActive(true);
    setShowTranslateBar(true);
    setHideAllTranslations(false);
    setTranslatingProgress(`Translating "${section.title}" to ${langOpt.label}...`);
    try {
      const { canvas } = await renderPageCanvasForTranslate(section.pageNumber, 2.4);
      const secBlocks = await translateAnalyzedSectionsInPlace({
        sections: [section],
        pageCanvas: canvas,
        targetLangCode: translateTargetLang,
        preferContextAi: translateEngine === 'ai-lens' && isOnline,
        scope: 'sentence',
      });
      if (secBlocks.length > 0) {
        const prefix = `${section.id}_`;
        setTranslatedOverlaysByPage((prev) => {
          const existing = (prev[section.pageNumber] || []).filter(
            (b) => !b.id.startsWith(prefix),
          );
          const merged = harmonizePageTypography(
            resolveBlockOverlaps([...existing, ...secBlocks]),
            translateTargetLang,
          );
          return { ...prev, [section.pageNumber]: merged };
        });
        setSavingStatus(`Translated section "${section.title}" (${langOpt.label})`);
        setTimeout(() => setSavingStatus(''), 3000);
      }
    } catch (err) {
      setSavingStatus(err instanceof Error ? err.message : 'Section translation failed.');
    } finally {
      setTranslatingActive(false);
      setTranslatingProgress('');
    }
  };

  const handleTranslatePageFromSections = async (pageNum: number) => {
    if (!pdfDoc || translatingActive) return;
    let secs = sectionsByPageRef.current[pageNum] || [];
    const langOpt = getTranslateLanguageOption(translateTargetLang);
    setTranslatingActive(true);
    setShowTranslateBar(true);
    setHideAllTranslations(false);
    try {
      if (secs.length === 0) {
        setTranslatingProgress(`AI analyzing Page ${pageNum} sections first...`);
        secs = await analyzeSinglePageSections(pageNum);
      }
      if (secs.length === 0) {
        setSavingStatus('No sections found to translate on this page.');
        return;
      }
      setTranslatingProgress(`Translating ${secs.length} sections on Page ${pageNum} to ${langOpt.label}...`);
      const { canvas } = await renderPageCanvasForTranslate(pageNum, 2.4);
      const blocks = await translateAnalyzedSectionsInPlace({
        sections: secs,
        pageCanvas: canvas,
        targetLangCode: translateTargetLang,
        preferContextAi: translateEngine === 'ai-lens' && isOnline,
        scope: 'page',
      });
      if (blocks.length > 0) {
        setTranslatedOverlaysByPage((prev) => ({ ...prev, [pageNum]: blocks }));
        setShowSectionBoxes(false);
        setSavingStatus(`Translated ${secs.length} sections (${blocks.length} blocks) on Page ${pageNum} (${langOpt.label})`);
        setTimeout(() => setSavingStatus(''), 3500);
      }
    } catch (err) {
      setSavingStatus(err instanceof Error ? err.message : 'Section translation failed.');
    } finally {
      setTranslatingActive(false);
      setTranslatingProgress('');
    }
  };

  const handleSplitSectionBox = (
    pageNum: number,
    sectionId: string,
    direction: 'horizontal' | 'vertical',
  ) => {
    setSectionsByPage((prev) => {
      const curr = prev[pageNum] || [];
      if (curr.length === 0) return prev;
      return { ...prev, [pageNum]: splitSectionManually(curr, sectionId, direction) };
    });
    setSavingStatus(
      direction === 'horizontal'
        ? 'Split section into Left & Right outer boxes.'
        : 'Split section into Top & Bottom outer boxes.',
    );
    setTimeout(() => setSavingStatus(''), 2500);
  };

  const handleResizeSectionBox = (
    pageNum: number,
    sectionId: string,
    newBox: { x: number; y: number; width: number; height: number },
  ) => {
    setSectionsByPage((prev) => {
      const curr = prev[pageNum] || [];
      if (curr.length === 0) return prev;
      return { ...prev, [pageNum]: resizeSectionOuterBox(curr, sectionId, newBox) };
    });
    setSavingStatus('Adjusted section box boundaries to match exact lines/words.');
    setTimeout(() => setSavingStatus(''), 2500);
  };

  const handleExtractSelectedWords = (
    pageNum: number,
    selectedWordKeys: Set<string>,
    action: 'section' | 'translate' | 'edit',
  ) => {
    const curr = sectionsByPageRef.current[pageNum] || [];
    if (curr.length === 0 || selectedWordKeys.size === 0) return;
    const { sections: updated, createdSection } = extractSelectedWordsIntoNewSection(
      curr,
      selectedWordKeys,
    );
    if (!createdSection) return;
    setSectionsByPage((prev) => ({ ...prev, [pageNum]: updated }));

    if (action === 'translate') {
      void handleTranslateSingleSection(createdSection);
    } else if (action === 'edit') {
      handleLoadSectionsIntoEdit([createdSection], pageNum, false);
    } else {
      setSavingStatus(`Created section box from ${selectedWordKeys.size} selected words.`);
      setTimeout(() => setSavingStatus(''), 2500);
    }
  };

  const handleDrawCustomSectionBox = (
    pageNum: number,
    rect: { x: number; y: number; width: number; height: number },
  ) => {
    const curr = sectionsByPageRef.current[pageNum] || [];
    const { sections: updated, createdSection } = createCustomSectionFromRect(curr, pageNum, rect);
    if (createdSection) {
      setSectionsByPage((prev) => ({ ...prev, [pageNum]: updated }));
      setSavingStatus(`Created custom section box "${createdSection.title}".`);
      setTimeout(() => setSavingStatus(''), 2500);
    }
    setSectionDrawBoxMode(false);
  };

  const handleMergeSectionBox = (pageNum: number, sectionId: string) => {
    setSectionsByPage((prev) => {
      const curr = prev[pageNum] || [];
      if (curr.length < 2) return prev;
      return { ...prev, [pageNum]: mergeSectionWithAdjacent(curr, sectionId) };
    });
    setSavingStatus('Merged adjacent sections into one box.');
    setTimeout(() => setSavingStatus(''), 2500);
  };

  const handleRemoveSectionBox = (pageNum: number, sectionId: string) => {
    setSectionsByPage((prev) => {
      const curr = prev[pageNum] || [];
      const next = curr
        .filter((s) => s.id !== sectionId)
        .map((s, i) => ({ ...s, order: i + 1 }));
      return { ...prev, [pageNum]: next };
    });
  };

  const handleExportSectionsDocx = async () => {
    if (!pdfDoc || analyzingSectionsActive) return;
    let map = sectionsByPageRef.current;
    const hasAny = Object.values(map).some((arr) => arr && arr.length > 0);
    if (!hasAny) {
      setAnalyzingSectionsActive(true);
      setSectionsStatusText(`Analyzing Page ${currentPage} sections before Word export...`);
      try {
        const found = await analyzeSinglePageSections(currentPage);
        if (found.length === 0) {
          setSavingStatus('No sections detected to export.');
          return;
        }
        map = { ...map, [currentPage]: found };
      } finally {
        setAnalyzingSectionsActive(false);
      }
    }
    await exportAnalyzedSectionsToDocx({
      sectionsByPage: map,
      translatedByPage: translatedOverlaysByPage,
      docTitle: docItem?.title || 'document',
    });
    setSavingStatus('Exported AI-analyzed sections to Word (.docx).');
    setTimeout(() => setSavingStatus(''), 3000);
  };

  const handleExportSectionsXlsx = async () => {
    if (!pdfDoc || analyzingSectionsActive) return;
    let map = sectionsByPageRef.current;
    const hasAny = Object.values(map).some((arr) => arr && arr.length > 0);
    if (!hasAny) {
      setAnalyzingSectionsActive(true);
      setSectionsStatusText(`Analyzing Page ${currentPage} sections before Excel export...`);
      try {
        const found = await analyzeSinglePageSections(currentPage);
        if (found.length === 0) {
          setSavingStatus('No sections detected to export.');
          return;
        }
        map = { ...map, [currentPage]: found };
      } finally {
        setAnalyzingSectionsActive(false);
      }
    }
    await exportAnalyzedSectionsToXlsx({
      sectionsByPage: map,
      translatedByPage: translatedOverlaysByPage,
      docTitle: docItem?.title || 'document',
    });
    setSavingStatus('Exported AI-analyzed sections to Excel (.xlsx).');
    setTimeout(() => setSavingStatus(''), 3000);
  };

  /**
   * Translates a single page in-place with Google-Lens background preservation.
   * ALWAYS runs AI Semantic Section Understanding FIRST (Read -> Split Half-Lines of 2 Sections ->
   * Apply Non-Overlapping Outer Boxes) when online, or reuses already-approved Section Outer Boxes,
   * so every translated line stays strictly inside its section & original line count with 0 overlaps.
   */
  const translateSinglePageInPlace = async (
    targetPage: number,
    scope: 'page' | 'document',
    overrideTargetLang?: string,
  ): Promise<TranslatedOverlayBlock[]> => {
    const langCode = overrideTargetLang || translateTargetLang;
    // Render crisp high-resolution canvas (2.4x) for razor-sharp Indic print-press glyph reading
    const { canvas, pageHeightPt, page } = await renderPageCanvasForTranslate(targetPage, 2.4);
    const { regions: nativeRaw } = await extractPageTextRegions(page, targetPage);
    const legacyCheck = analyzeLegacyPrintPressText(
      nativeRaw.map((r) => r.text).join('\n'),
      nativeRaw.map((r) => r.cssFont || ''),
    );

    const token = getDriveAccessToken();
    const useGoogleAiAccount = aiEngine === 'google-account' && isOnline && Boolean(token);
    const preferAiLens = translateEngine === 'ai-lens' && isOnline;

    // STAGE 0: If user already analyzed (or manually split!) sections on this page, honor them directly!
    const existingSections = sectionsByPageRef.current[targetPage];
    if (existingSections && existingSections.length > 0) {
      const sectionBlocks = await translateAnalyzedSectionsInPlace({
        sections: existingSections,
        pageCanvas: canvas,
        targetLangCode: langCode,
        preferContextAi: preferAiLens,
        scope,
      });
      if (sectionBlocks.length > 0) {
        return sectionBlocks;
      }
    }

    // STAGE 1 (SEMANTIC SECTIONS FIRST): Let Gemini 4 HIGH read & understand every line FIRST,
    // decide complete line vs half-lines of 2 sections, and apply disjoint Outer-Box section breaks
    // before translating — and cache those sections so they are ALSO ready for Edit & Convert!
    if (isOnline && (legacyCheck.isLegacyPrintPress || nativeRaw.length === 0 || preferAiLens)) {
      const sampledHints =
        nativeRaw.length > 0 ? sampleRegionColorsFromCanvas(canvas, nativeRaw) : [];
      const aiSectionResult = await analyzePageSectionsWithAi({
        pageCanvas: canvas,
        pageNumber: targetPage,
        pageHeightPt,
        nativeRegions: sampledHints,
        isLegacyPrintPress: legacyCheck.isLegacyPrintPress,
        languageHint: ocrLang || undefined,
      });
      if (aiSectionResult && aiSectionResult.sections.length > 0) {
        setSectionsByPage((prev) => ({ ...prev, [targetPage]: aiSectionResult.sections }));
        const sectionBlocks = await translateAnalyzedSectionsInPlace({
          sections: aiSectionResult.sections,
          pageCanvas: canvas,
          targetLangCode: langCode,
          preferContextAi: preferAiLens,
          sourceLangHint: aiSectionResult.detectedLanguage || undefined,
          scope,
        });
        if (sectionBlocks.length > 0) {
          return sectionBlocks;
        }
      }
    }

    // PATH A: Legacy print-press (e.g. Anu Script / PageMaker) or Scanned/Image page fallback
    if (legacyCheck.isLegacyPrintPress || nativeRaw.length === 0) {
      // PATH A1: Legacy print-press PDF WITH exact native PDF line boxes
      if (legacyCheck.isLegacyPrintPress && nativeRaw.length > 0 && isOnline) {
        const sampledNativeHints = sampleRegionColorsFromCanvas(canvas, nativeRaw);
        const nativeAnchors = groupRegionsIntoContextBlocks(sampledNativeHints, { keepRawPua: true });
        if (nativeAnchors.length > 0) {
          const anchoredBlocks = await translateAnchoredBlocksWithLensVision({
            pageCanvas: canvas,
            pageNumber: targetPage,
            anchors: nativeAnchors,
            targetLangCode: langCode,
            scope,
          });
          if (anchoredBlocks && anchoredBlocks.length > 0) {
            return anchoredBlocks;
          }
        }
      }

      // PATH A2: Pure scanned / artwork / cover page -> Gemini 4 HIGH Vision + ink-band line slicing
      if (isOnline) {
        const visionBlocks = await translateCanvasWithLensVision({
          pageCanvas: canvas,
          pageNumber: targetPage,
          pageHeightPt,
          targetLangCode: langCode,
          scope,
        });
        if (visionBlocks && visionBlocks.length > 0) {
          return visionBlocks;
        }
      }

      // Fuse My Google AI onto exact native PDF line boxes (for 2026-dec-ms) OR run OCR -> translate
      let ocrRegions: DetectedTextRegion[] = [];
      const nativeHints = legacyCheck.isLegacyPrintPress
        ? sampleRegionColorsFromCanvas(canvas, nativeRaw)
        : legacyHintsByPage[targetPage] || [];

      if (useGoogleAiAccount && token) {
        ocrRegions = (
          await detectEditableRegionsWithGoogleAccount(
            token,
            canvas,
            targetPage,
            pageHeightPt,
            ocrLang,
            docItem?.title || 'Document',
            undefined,
            nativeHints.length > 0 ? nativeHints : undefined,
          )
        ).regions;
      }

      // If Google Account AI wasn't used or returned 0 regions, try Anchor-Locked or Lens Vision then local OCR
      if (ocrRegions.length === 0 && isOnline) {
        if (legacyCheck.isLegacyPrintPress && nativeHints.length > 0) {
          const nativeAnchors = groupRegionsIntoContextBlocks(nativeHints, { keepRawPua: true });
          const anchoredBlocks = await translateAnchoredBlocksWithLensVision({
            pageCanvas: canvas,
            pageNumber: targetPage,
            anchors: nativeAnchors,
            targetLangCode: langCode,
            scope,
          });
          if (anchoredBlocks && anchoredBlocks.length > 0) {
            return anchoredBlocks;
          }
        }
        const visionBlocks = await translateCanvasWithLensVision({
          pageCanvas: canvas,
          pageNumber: targetPage,
          pageHeightPt,
          targetLangCode: langCode,
          scope,
        });
        if (visionBlocks && visionBlocks.length > 0) {
          return visionBlocks;
        }
      }

      if (ocrRegions.length === 0) {
        ocrRegions = (
          await ocrCanvasToRegions(canvas, targetPage, pageHeightPt, ocrLang, {
            preferOnlineAi: isOnline && !isReader,
            title: docItem?.title,
          })
        ).regions;
      }

      const grouped = groupRegionsIntoContextBlocks(ocrRegions);
      if (grouped.length === 0) return [];
      const translatedMap = await translateItemsWithContext(
        grouped.map((g) => ({ id: g.id, text: g.text, lineCount: g.lineCount })),
        langCode,
        { preferContextAi: preferAiLens },
      );

      const built = grouped
        .map((g) => {
          const translatedText = (translatedMap.get(g.id) || '').trim();
          if (!translatedText) return null;
          const sampled = sampleRichOverlayBackground(
            canvas,
            { x: g.x, y: g.y, width: g.width, height: g.height },
            g.colorHex,
            g.bgHex,
          );
          return {
            id: g.id,
            pageNumber: targetPage,
            x: g.x,
            y: g.y,
            width: g.width,
            height: g.height,
            lineCount: g.lineCount,
            lineSlots: g.lineSlots,
            originalText: g.text,
            translatedText,
            targetLang: langCode,
            fontSizePt: g.fontSizePt,
            fontFamily: g.fontFamily,
            bold: g.bold,
            italic: g.italic,
            align: g.align,
            colorHex: sampled.colorHex,
            bgHex: sampled.bgHex,
            bgGradientCss: sampled.bgGradientCss,
            scope,
          } as TranslatedOverlayBlock;
        })
        .filter((b): b is TranslatedOverlayBlock => b !== null);

      return harmonizePageTypography(resolveBlockOverlaps(built), langCode);
    }

    // PATH B: Clean Native Unicode PDF -> Exact lineSlots + high-end contextual translation + unified typography
    const cleanNative = nativeRaw
      .map((r) => {
        const cleaned = stripCorruptPuaChars(r.text);
        return cleaned ? { ...r, text: cleaned } : null;
      })
      .filter((r): r is DetectedTextRegion => r !== null);
    const sampledNative = sampleRegionColorsFromCanvas(canvas, cleanNative);
    const grouped = groupRegionsIntoContextBlocks(sampledNative);
    if (grouped.length === 0) return [];

    const translatedMap = await translateItemsWithContext(
      grouped.map((g) => ({ id: g.id, text: g.text, lineCount: g.lineCount })),
      langCode,
      { preferContextAi: preferAiLens },
    );

    const built = grouped
      .map((g) => {
        const translatedText = (translatedMap.get(g.id) || '').trim();
        if (!translatedText) return null;
        const sampled = sampleRichOverlayBackground(
          canvas,
          { x: g.x, y: g.y, width: g.width, height: g.height },
          g.colorHex,
          g.bgHex,
        );
        return {
          id: g.id,
          pageNumber: targetPage,
          x: g.x,
          y: g.y,
          width: g.width,
          height: g.height,
          lineCount: g.lineCount,
          lineSlots: g.lineSlots,
          originalText: g.text,
          translatedText,
          targetLang: langCode,
          fontSizePt: g.fontSizePt,
          fontFamily: g.fontFamily,
          bold: g.bold,
          italic: g.italic,
          align: g.align,
          colorHex: sampled.colorHex,
          bgHex: sampled.bgHex,
          bgGradientCss: sampled.bgGradientCss,
          scope,
        } as TranslatedOverlayBlock;
      })
      .filter((b): b is TranslatedOverlayBlock => b !== null);

    return harmonizePageTypography(resolveBlockOverlaps(built), langCode);
  };

  const handleTranslateCurrentPage = async (overrideTargetLang?: string) => {
    if (!pdfDoc || translatingActive) return;
    const langOpt = getTranslateLanguageOption(overrideTargetLang || translateTargetLang);
    translateAbortRef.current = false;
    setTranslatingActive(true);
    setHideAllTranslations(false);
    setTranslatingProgress(`Translating Page ${currentPage} to ${langOpt.label}...`);
    try {
      const blocks = await translateSinglePageInPlace(currentPage, 'page', overrideTargetLang);
      if (blocks.length === 0) {
        setSavingStatus('No translatable text detected on this page.');
      } else {
        setTranslatedOverlaysByPage((prev) => ({ ...prev, [currentPage]: blocks }));
        setSavingStatus(`Translated ${blocks.length} blocks on Page ${currentPage} (${langOpt.label})`);
      }
      setTimeout(() => setSavingStatus(''), 3000);
    } catch (err) {
      setSavingStatus(err instanceof Error ? err.message : 'Page translation failed.');
    } finally {
      setTranslatingActive(false);
      setTranslatingProgress('');
    }
  };

  const handleTranslateEntireDocument = async () => {
    if (!pdfDoc || translatingActive) return;
    const langOpt = getTranslateLanguageOption(translateTargetLang);
    translateAbortRef.current = false;
    setTranslatingActive(true);
    setHideAllTranslations(false);
    let completedPages = 0;
    try {
      for (let p = 1; p <= numPages; p++) {
        if (translateAbortRef.current) break;
        setTranslatingProgress(`Translating Page ${p} of ${numPages} (${langOpt.label})...`);
        try {
          const blocks = await translateSinglePageInPlace(p, 'document');
          if (translateAbortRef.current) break;
          if (blocks.length > 0) {
            setTranslatedOverlaysByPage((prev) => ({ ...prev, [p]: blocks }));
            completedPages++;
          }
        } catch {
          // Continue to next page even if one page has only images/artwork
        }
      }
      setSavingStatus(
        translateAbortRef.current
          ? `Translation paused after ${completedPages} pages.`
          : `Translated ${completedPages} of ${numPages} pages to ${langOpt.label} with backgrounds preserved.`,
      );
      setTimeout(() => setSavingStatus(''), 3500);
    } finally {
      setTranslatingActive(false);
      setTranslatingProgress('');
    }
  };

  const handleStopTranslation = () => {
    translateAbortRef.current = true;
    setTranslatingProgress('Stopping...');
  };

  /**
   * Live on-the-spot Word / Sentence / Area Translation:
   * Triggered by clicking any text line OR dragging a Google-Lens rectangle over ANY word,
   * phrase, caption, or legacy print-press / scanned sentence!
   */
  const handleTranslateAreaOrLine = async (
    pageNum: number,
    box: { x: number; y: number; width: number; height: number },
    knownText?: string,
    sourceRegion?: DetectedTextRegion,
  ) => {
    if (!pdfDoc || translatingActive) return;
    const langOpt = getTranslateLanguageOption(translateTargetLang);
    setTranslatingActive(true);
    setHideAllTranslations(false);
    setTranslatingProgress(`Translating selection to ${langOpt.label}...`);
    try {
      const { canvas, pageHeightPt, page } = await renderPageCanvasForTranslate(pageNum, 2.4);
      const cleanKnown =
        knownText && !analyzeLegacyPrintPressText(knownText).isLegacyPrintPress
          ? stripCorruptPuaChars(knownText)
          : '';

      // 1. Check if dragged box overlaps already-known clean Unicode regions on this page
      let textToTranslate = cleanKnown;
      let targetBox = box;
      let targetLineSlots: LineSlot[] = [{ x: box.x, y: box.y, width: box.width, height: box.height }];
      let fontSizePt = sourceRegion?.fontSizePt || Math.max(9, Math.min(24, Math.round(box.height * pageHeightPt * 0.62)));
      let fontFamily: 'Helvetica' | 'Times' | 'Courier' = sourceRegion?.fontFamily || 'Helvetica';
      let bold = Boolean(sourceRegion?.bold);
      let italic = Boolean(sourceRegion?.italic);

      if (!textToTranslate) {
        const pageCleanRegions = detectedRegions.filter(
          (r) =>
            r.pageNumber === pageNum &&
            !analyzeLegacyPrintPressText(r.text).isLegacyPrintPress,
        );
        const overlapping = pageCleanRegions.filter((r) => {
          const ix = Math.max(0, Math.min(r.x + r.width, box.x + box.width) - Math.max(r.x, box.x));
          const iy = Math.max(0, Math.min(r.y + r.height, box.y + box.height) - Math.max(r.y, box.y));
          const inter = ix * iy;
          const rArea = Math.max(0.00001, r.width * r.height);
          return inter / rArea >= 0.35;
        });
        if (overlapping.length > 0) {
          const grouped = groupRegionsIntoContextBlocks(overlapping);
          if (grouped.length > 0) {
            textToTranslate = grouped.map((g) => g.text).join(' ').trim();
            const minX = Math.min(...overlapping.map((r) => r.x));
            const minY = Math.min(...overlapping.map((r) => r.y));
            const maxX = Math.max(...overlapping.map((r) => r.x + r.width));
            const maxY = Math.max(...overlapping.map((r) => r.y + r.height));
            targetBox = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
            targetLineSlots = grouped.flatMap((g) => g.lineSlots);
            fontSizePt = grouped[0].fontSizePt;
            fontFamily = grouped[0].fontFamily;
            bold = grouped[0].bold;
            italic = grouped[0].italic;
          }
        }
      }

      let newOverlays: TranslatedOverlayBlock[] = [];

      if (textToTranslate) {
        const trMap = await translateItemsWithContext(
          [{ id: 'sel', text: textToTranslate, lineCount: targetLineSlots.length }],
          translateTargetLang,
          { preferContextAi: translateEngine === 'ai-lens' },
        );
        const translatedText = (trMap.get('sel') || '').trim();
        if (translatedText) {
          const sampled = sampleRichOverlayBackground(
            canvas,
            targetBox,
            sourceRegion?.colorHex,
            sourceRegion?.bgHex,
          );
          newOverlays = [
            {
              id: `tr_sel_p${pageNum}_${Date.now().toString(36)}`,
              pageNumber: pageNum,
              x: targetBox.x,
              y: targetBox.y,
              width: targetBox.width,
              height: targetBox.height,
              lineCount: targetLineSlots.length,
              lineSlots: targetLineSlots,
              originalText: textToTranslate,
              translatedText,
              targetLang: translateTargetLang,
              fontSizePt,
              fontFamily,
              cssFont: getUnifiedTranslatedFontStack(translateTargetLang, translatedText, fontFamily),
              bold,
              italic,
              align: 'left',
              colorHex: sampled.colorHex,
              bgHex: sampled.bgHex,
              bgGradientCss: sampled.bgGradientCss,
              scope: textToTranslate.split(/\s+/).length <= 3 ? 'word' : 'sentence',
            },
          ];
        }
      } else {
        // Check if this page has exact native PDF line boxes (legacy print-press like 2026-dec-ms) overlapping the selection!
        const { regions: nativeRaw } = await extractPageTextRegions(page, pageNum);
        const overlappingNative = nativeRaw.filter((r) => {
          const ix = Math.max(0, Math.min(r.x + r.width, box.x + box.width) - Math.max(r.x, box.x));
          const iy = Math.max(0, Math.min(r.y + r.height, box.y + box.height) - Math.max(r.y, box.y));
          const inter = ix * iy;
          const rArea = Math.max(0.00001, r.width * r.height);
          return inter / rArea >= 0.35;
        });

        if (overlappingNative.length > 0 && isOnline) {
          const sampledNative = sampleRegionColorsFromCanvas(canvas, overlappingNative);
          const anchors = groupRegionsIntoContextBlocks(sampledNative, { keepRawPua: true });
          if (anchors.length > 0) {
            const anchoredBlocks = await translateAnchoredBlocksWithLensVision({
              pageCanvas: canvas,
              pageNumber: pageNum,
              anchors,
              targetLangCode: translateTargetLang,
              scope: anchors.length === 1 && anchors[0].lineCount === 1 ? 'word' : 'sentence',
            });
            if (anchoredBlocks && anchoredBlocks.length > 0) {
              newOverlays = anchoredBlocks;
            }
          }
        }

        // Legacy print-press or Scanned image (kupdf) word/sentence crop!
        const paddedCrop = {
          x: Math.max(0, box.x - 0.008),
          y: Math.max(0, box.y - 0.006),
          width: Math.min(1 - Math.max(0, box.x - 0.008), box.width + 0.016),
          height: Math.min(1 - Math.max(0, box.y - 0.006), box.height + 0.012),
        };
        if (newOverlays.length === 0 && isOnline) {
          const visionBlocks = await translateCanvasWithLensVision({
            pageCanvas: canvas,
            pageNumber: pageNum,
            pageHeightPt,
            targetLangCode: translateTargetLang,
            cropBox: paddedCrop,
            scope: box.height < 0.05 ? 'word' : 'sentence',
          });
          if (visionBlocks && visionBlocks.length > 0) {
            newOverlays = visionBlocks;
          }
        }

        // Static hosting / offline / My Google AI fallback for cropped word or sentence
        if (newOverlays.length === 0) {
          const sx = Math.max(0, Math.floor(paddedCrop.x * canvas.width));
          const sy = Math.max(0, Math.floor(paddedCrop.y * canvas.height));
          const sw = Math.max(12, Math.min(canvas.width - sx, Math.ceil(paddedCrop.width * canvas.width)));
          const sh = Math.max(12, Math.min(canvas.height - sy, Math.ceil(paddedCrop.height * canvas.height)));
          const cropCanvas = document.createElement('canvas');
          cropCanvas.width = sw;
          cropCanvas.height = sh;
          const cctx = cropCanvas.getContext('2d');
          if (cctx) {
            cctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
            let extractedCropText = '';
            const token = getDriveAccessToken();
            if (aiEngine === 'google-account' && isOnline && token) {
              try {
                const gRes = await runGoogleAccountImageOcr(
                  token,
                  cropCanvas.toDataURL('image/jpeg', 0.92),
                  ocrLang,
                  `Selection P${pageNum}`,
                  { cleanupTempDoc: true },
                );
                extractedCropText = stripCorruptPuaChars(gRes.text).replace(/\s+/g, ' ').trim();
              } catch {
                // fall through to local OCR
              }
            }
            if (!extractedCropText) {
              const localCrop = await ocrCanvasToRegions(
                cropCanvas,
                pageNum,
                Math.max(24, paddedCrop.height * pageHeightPt),
                ocrLang,
                { preferOnlineAi: isOnline && !isReader, title: docItem?.title },
              );
              extractedCropText = stripCorruptPuaChars(localCrop.text).replace(/\s+/g, ' ').trim();
            }
            if (extractedCropText) {
              const trArr = await translateViaGoogleBatch([extractedCropText], translateTargetLang);
              const translatedText = (trArr[0] || '').trim();
              if (translatedText) {
                const sampled = sampleRichOverlayBackground(
                  canvas,
                  box,
                  sourceRegion?.colorHex,
                  sourceRegion?.bgHex,
                );
                const estLines = Math.max(1, Math.round((box.height * pageHeightPt) / Math.max(10, fontSizePt * 1.25)));
                newOverlays = [
                  {
                    id: `tr_crop_p${pageNum}_${Date.now().toString(36)}`,
                    pageNumber: pageNum,
                    x: box.x,
                    y: box.y,
                    width: box.width,
                    height: box.height,
                    lineCount: estLines,
                    lineSlots: buildEvenLineSlots(box, estLines),
                    originalText: extractedCropText,
                    translatedText,
                    targetLang: translateTargetLang,
                    fontSizePt,
                    fontFamily,
                    cssFont: getUnifiedTranslatedFontStack(translateTargetLang, translatedText, fontFamily),
                    bold,
                    italic,
                    align: 'left',
                    colorHex: sampled.colorHex,
                    bgHex: sampled.bgHex,
                    bgGradientCss: sampled.bgGradientCss,
                    scope: extractedCropText.split(/\s+/).length <= 3 ? 'word' : 'sentence',
                  },
                ];
              }
            }
          }
        }
      }

      if (newOverlays.length > 0) {
        setTranslatedOverlaysByPage((prev) => {
          const existing = prev[pageNum] || [];
          const filtered = existing.filter((ex) => {
            return !newOverlays.some((ov) => {
              const ix = Math.max(0, Math.min(ex.x + ex.width, ov.x + ov.width) - Math.max(ex.x, ov.x));
              const iy = Math.max(0, Math.min(ex.y + ex.height, ov.y + ov.height) - Math.max(ex.y, ov.y));
              const area = Math.max(0.00001, Math.min(ex.width * ex.height, ov.width * ov.height));
              return (ix * iy) / area >= 0.45;
            });
          });
          return {
            ...prev,
            [pageNum]: harmonizePageTypography(
              resolveBlockOverlaps([...filtered, ...newOverlays]),
              translateTargetLang,
            ),
          };
        });
        setSavingStatus(`Translated selection to ${langOpt.label}`);
        setTimeout(() => setSavingStatus(''), 2500);
      } else {
        setSavingStatus('Could not read text in the selected box — try dragging slightly wider.');
        setTimeout(() => setSavingStatus(''), 2800);
      }
    } catch (err) {
      setSavingStatus(err instanceof Error ? err.message : 'Selection translation failed.');
    } finally {
      setTranslatingActive(false);
      setTranslatingProgress('');
    }
  };

  const handleTranslateNativeSelection = async () => {
    if (!selectionTranslatePopup) return;
    setSelectionTranslatePopup((prev) => (prev ? { ...prev, loading: true } : null));
    try {
      const trMap = await translateItemsWithContext(
        [{ id: 'sel', text: selectionTranslatePopup.text }],
        translateTargetLang,
        { preferContextAi: translateEngine === 'ai-lens' },
      );
      const translated = (trMap.get('sel') || '').trim();
      setSelectionTranslatePopup((prev) =>
        prev ? { ...prev, translated: translated || prev.text, loading: false } : null,
      );
    } catch {
      setSelectionTranslatePopup((prev) => (prev ? { ...prev, loading: false } : null));
    }
  };

  const handlePlaceSelectionOverlay = async () => {
    if (!selectionTranslatePopup?.translated || !selectionTranslatePopup.box || !pdfDoc) return;
    const { pageNumber: pg, box, text, translated } = selectionTranslatePopup;
    try {
      const { canvas, pageHeightPt } = await renderPageCanvasForTranslate(pg, 2.0);
      const sampled = sampleRichOverlayBackground(canvas, box);
      const estLines = Math.max(
        1,
        Math.min(12, Math.round((box.height * pageHeightPt) / 14)),
      );
      const block: TranslatedOverlayBlock = {
        id: `tr_nat_p${pg}_${Date.now().toString(36)}`,
        pageNumber: pg,
        x: box.x,
        y: box.y,
        width: box.width,
        height: box.height,
        lineCount: estLines,
        lineSlots: buildEvenLineSlots(box, estLines),
        originalText: text,
        translatedText: translated,
        targetLang: translateTargetLang,
        fontSizePt: Math.max(9, Math.min(20, Math.round((box.height / estLines) * pageHeightPt * 0.72))),
        fontFamily: 'Helvetica',
        cssFont: getUnifiedTranslatedFontStack(translateTargetLang, translated, 'Helvetica'),
        bold: false,
        italic: false,
        align: 'left',
        colorHex: sampled.colorHex,
        bgHex: sampled.bgHex,
        bgGradientCss: sampled.bgGradientCss,
        scope: text.split(/\s+/).length <= 3 ? 'word' : 'sentence',
      };
      setHideAllTranslations(false);
      setShowTranslateBar(true);
      setTranslatedOverlaysByPage((prev) => ({
        ...prev,
        [pg]: harmonizePageTypography(
          resolveBlockOverlaps([...(prev[pg] || []), block]),
          translateTargetLang,
        ),
      }));
      setSelectionTranslatePopup(null);
      window.getSelection?.()?.removeAllRanges();
    } catch {
      // ignore
    }
  };

  const handleQuickTranslateInlineAnn = async (ann: PdfAnnotation) => {
    const raw = (ann.text || '').trim();
    if (!raw) return;
    const langOpt = getTranslateLanguageOption(translateTargetLang);
    setSavingStatus(`Translating line to ${langOpt.label}...`);
    try {
      const trMap = await translateItemsWithContext([{ id: ann.id, text: raw }], translateTargetLang, {
        preferContextAi: translateEngine === 'ai-lens',
      });
      const translated = (trMap.get(ann.id) || '').trim();
      if (translated) {
        handleUpdateAnnotation(
          ann.id,
          {
            text: translated,
            cssFont: hasNonLatinScript(translated)
              ? buildWorldCssFontStack(ann.fontFamily || 'Helvetica', translated)
              : undefined,
          },
          true,
        );
        setSavingStatus(`Translated to ${langOpt.label}`);
        setTimeout(() => setSavingStatus(''), 2200);
      }
    } catch (err) {
      setSavingStatus(err instanceof Error ? err.message : 'Inline translation failed.');
    }
  };

  const handleToggleTranslatedBlockOriginal = useCallback((pageNum: number, blockId: string) => {
    setTranslatedOverlaysByPage((prev) => ({
      ...prev,
      [pageNum]: (prev[pageNum] || []).map((b) =>
        b.id === blockId ? { ...b, showOriginal: !b.showOriginal } : b,
      ),
    }));
  }, []);

  const handleRemoveTranslatedBlock = useCallback((pageNum: number, blockId: string) => {
    setTranslatedOverlaysByPage((prev) => {
      const nextList = (prev[pageNum] || []).filter((b) => b.id !== blockId);
      const next = { ...prev };
      if (nextList.length === 0) delete next[pageNum];
      else next[pageNum] = nextList;
      return next;
    });
  }, []);

  const blockToPdfEditAnnotations = useCallback(
    (block: TranslatedOverlayBlock): PdfAnnotation[] => {
      const pageW = docMeta?.pageWidthPt || 595.28;
      const pageH = docMeta?.pageHeightPt || 841.89;
      const rawSlots =
        block.lineSlots && block.lineSlots.length > 0
          ? block.lineSlots
          : buildEvenLineSlots(block, block.lineCount || 1);

      const slotsPt = rawSlots.map((s) => ({
        width: Math.max(16, s.width * pageW),
        height: Math.max(8, s.height * pageH),
      }));

      const unifiedFamily: 'Helvetica' | 'Times' | 'Courier' = block.fontFamily || 'Helvetica';
      const fontStack =
        block.cssFont ||
        getUnifiedTranslatedFontStack(block.targetLang, block.translatedText, unifiedFamily);

      const fitted = fitTranslatedToExactLines(
        block.translatedText,
        slotsPt,
        block.fontSizePt || 11,
        fontStack,
        block.bold,
        block.italic,
      );

      const unifiedFontPt = Math.max(5.5, Math.min(28, fitted.fontSizePx));
      const now = Date.now();

      // Emit ONE tight, non-overlapping single-line editText annotation PER exact original lineSlot!
      // Guarantees exported PDFs match the exact line-by-line placement with ZERO overflow or drift!
      return rawSlots.map((slot, idx) => {
        const lineText = (fitted.lines[idx] || '').trim();
        const scaleX = fitted.lineScalesX[idx] ?? 1;
        // If a single line needed gentle horizontal condensation in HTML, mirror it as a slight fontPt trim in PDF
        const slotFontPt =
          scaleX < 0.99
            ? Math.max(5.0, Math.round(unifiedFontPt * scaleX * 10) / 10)
            : Math.round(unifiedFontPt * 10) / 10;
        const slotHPt = Math.max(8, slot.height * pageH);
        const baselineOffsetNorm = Math.min(
          slot.height * 0.86,
          (slotHPt * 0.5 + slotFontPt * 0.32) / pageH,
        );

        return {
          id: `ann_tr_${block.id}_L${idx}`,
          docId: docItem?.id || 'doc',
          pageNumber: block.pageNumber,
          kind: 'editText' as const,
          x: slot.x,
          y: slot.y,
          width: slot.width,
          height: slot.height,
          origX: slot.x,
          origY: slot.y,
          origWidth: slot.width,
          origHeight: slot.height,
          baselineY: Math.min(0.99, slot.y + baselineOffsetNorm),
          maxWidth: slot.width,
          cssFont: fontStack,
          origText: block.originalText || ' ',
          origFontFamily: unifiedFamily,
          origFontSize: block.fontSizePt,
          origBold: block.bold,
          origItalic: block.italic,
          origColor: block.colorHex,
          text: lineText,
          fontFamily: unifiedFamily,
          fontSize: slotFontPt,
          bold: block.bold,
          italic: block.italic,
          underline: false,
          color: block.colorHex,
          bgColor: block.bgHex,
          updatedAtMs: now,
        };
      });
    },
    [docItem?.id, docMeta?.pageWidthPt, docMeta?.pageHeightPt],
  );

  const handleConvertTranslatedBlockToEdit = useCallback(
    (block: TranslatedOverlayBlock) => {
      const anns = blockToPdfEditAnnotations(block);
      if (anns.length === 0) return;
      commitAnnotations([...annotationsRef.current, ...anns]);
      handleRemoveTranslatedBlock(block.pageNumber, block.id);
      setActiveTool('editText');
      setSelectedAnnId(anns[0].id);
      setEditingAnnId(anns[0].id);
    },
    [blockToPdfEditAnnotations, handleRemoveTranslatedBlock],
  );

  const handleApplyAllTranslationsToPdf = () => {
    const allBlocks = Object.values(translatedOverlaysByPage).flat().filter((b) => !b.showOriginal);
    if (allBlocks.length === 0) return;
    const newAnns = allBlocks.flatMap((b) => blockToPdfEditAnnotations(b));
    commitAnnotations([...annotationsRef.current, ...newAnns]);
    setTranslatedOverlaysByPage({});
    setActiveTool('editText');
    setSavingStatus(
      `Applied ${allBlocks.length} translated blocks (${newAnns.length} exact lines) to PDF — click Save or Download PDF to export.`,
    );
    setTimeout(() => setSavingStatus(''), 4000);
  };

  const totalTranslatedBlocksCount = useMemo(
    () => Object.values(translatedOverlaysByPage).reduce((sum, arr) => sum + arr.length, 0),
    [translatedOverlaysByPage],
  );
  const translatedPagesCount = useMemo(
    () => Object.values(translatedOverlaysByPage).filter((arr) => arr.length > 0).length,
    [translatedOverlaysByPage],
  );

  const getHydratedAnnotations = useCallback(
    () => annotations.map((a) => hydrateEditAnnotation(a, detectedRegions)),
    [annotations, detectedRegions],
  );

  const buildFinalPdfBytes = useCallback(
    async (opts?: { mode?: 'draft' | 'finish_lock' | 'expire_lock' }): Promise<Uint8Array> => {
      if (!pdfBytes) {
        throw new Error('No PDF document loaded.');
      }
      const hydrated = getHydratedAnnotations();
      const hasRotations = Object.values(pageRotations).some((deg) => ((deg % 360) + 360) % 360 !== 0);
      let result: Uint8Array = pdfBytes;
      const activePwd = pdfPassword || undefined;

      // Determine session lock metadata to embed when saving
      let sessionConfigForSave: TimedFormSessionConfig | null | undefined = undefined;
      if (timedSessionConfig && (timedSessionConfig.requireStartButton || timedSessionConfig.lockedAfterExpiry)) {
        const liveSessionElapsed =
          timedSessionPhase === 'running' && timedStartedAtMs !== null
            ? Math.max(timedElapsedSec, Math.floor((Date.now() - timedStartedAtMs) / 1000))
            : timedElapsedSec;
        const totalElapsed = Math.max(0, timedBaseElapsedSec + liveSessionElapsed);
        const remainingNow =
          timedSessionConfig.enableTimer && timedInitialDurationSec > 0
            ? Math.max(0, timedInitialDurationSec - liveSessionElapsed)
            : timedSessionConfig.enableTimer && timedSessionConfig.durationMinutes > 0
              ? 0
              : undefined;
        if (opts?.mode === 'expire_lock' || (remainingNow === 0 && timedSessionConfig.autoSaveAndLockOnExpiry !== false)) {
          sessionConfigForSave = {
            ...timedSessionConfig,
            requireStartButton: false,
            lockedAfterExpiry: true,
            completedByUser: false,
            remainingSeconds: 0,
            elapsedSeconds: totalElapsed,
            lockedAtIso: new Date().toISOString(),
          };
        } else if (opts?.mode === 'finish_lock') {
          sessionConfigForSave = {
            ...timedSessionConfig,
            requireStartButton: false,
            lockedAfterExpiry: true,
            completedByUser: true,
            remainingSeconds: remainingNow ?? 0,
            elapsedSeconds: totalElapsed,
            lockedAtIso: new Date().toISOString(),
          };
        } else if (timedSessionPhase === 'locked_expired' || timedSessionPhase === 'completed_saved') {
          // Keep core fields permanently locked while saving subsequent non-core edits (Name, Date, Signature)
          sessionConfigForSave = {
            ...timedSessionConfig,
            requireStartButton: false,
            lockedAfterExpiry: true,
            completedByUser:
              timedSessionPhase === 'completed_saved' || Boolean(timedSessionConfig.completedByUser),
            remainingSeconds: 0,
            elapsedSeconds: totalElapsed,
          };
        } else {
          // Draft save while idle or running: preserve Start gate & exact remaining countdown WITHOUT stopping timer or locking core fields
          sessionConfigForSave = {
            ...timedSessionConfig,
            requireStartButton: true,
            lockedAfterExpiry: false,
            completedByUser: false,
            remainingSeconds: remainingNow,
            elapsedSeconds: totalElapsed,
          };
        }
        writeLocalTimedSession(sessionConfigForSave, {
          remainingSeconds: sessionConfigForSave.remainingSeconds,
          elapsedSeconds: sessionConfigForSave.elapsedSeconds,
          lockedAfterExpiry: sessionConfigForSave.lockedAfterExpiry,
          completedByUser: sessionConfigForSave.completedByUser,
        });
      }

      // 1. Persist live filled AcroForm values, non-cert e-Signatures & user-selected text formatting
      // IMPORTANT: Exclude certificate-backed signature stamps from triggering fillAndCreatePdfForm()
      // so MCA V3 / multi-DSC PDFs stay untouched and get true ISO 32000-1 incremental signature updates!
      const nonCertSigStamps = Object.values(acroSignatureStamps).filter((s) => !s.isCertificate);
      const shouldMarkOmrSubmitted = Boolean(omrKeyInfo?.hasKey);
      const hasFormChanges =
        acroDirtyFields.size > 0 ||
        nonCertSigStamps.length > 0 ||
        sessionConfigForSave !== undefined ||
        shouldMarkOmrSubmitted ||
        (acroFieldStats.totalFields > 0 && (acroUseCustomFormat || acroFlattenOnSave));
      if (hasFormChanges) {
        const mappedIndicChoice =
          acroIndicLang === 'off' ? 'auto' : acroIndicLang === 'mr' ? 'hi' : acroIndicLang;
        const filledRes = await fillAndCreatePdfForm(result, {
          updates: acroFormValues,
          flatten: acroFlattenOnSave,
          formTextFormat: acroTextFormat,
          signatureStamps: nonCertSigStamps,
          sessionConfig: sessionConfigForSave,
          indicFontChoice: mappedIndicChoice,
          password: activePwd,
          markOmrSubmitted: shouldMarkOmrSubmitted,
        });
        result = filledRes.bytes;
      }

      // 2. Apply annotations, text edits, shapes, stamps, redactions, images & page rotations
      if (hydrated.length > 0 || hasRotations) {
        result = await flattenAnnotationsToPdf(
          result,
          hydrated,
          hasRotations ? pageRotations : undefined,
          activePwd,
        );
      }

      // 3. Apply all queued digital certificate signatures sequentially as true incremental PDF updates
      // so every Director / CA / Witness USB DSC remains independently valid without breaking prior hashes
      const certRequestsToApply: CertificateSigningRequest[] = [...pendingCertQueue];
      if (pendingCertRequest && certPlacedPage !== null) {
        const alreadyQueued =
          pendingCertRequest.targetFieldName &&
          certRequestsToApply.some(
            (r) => r.targetFieldName === pendingCertRequest.targetFieldName,
          );
        if (!alreadyQueued) {
          certRequestsToApply.push({
            ...pendingCertRequest,
            pageNumber: certPlacedPage,
          });
        }
      }
      for (const certReqItem of certRequestsToApply) {
        if (certReqItem.usbTokenMeta) {
          const meta = certReqItem.usbTokenMeta;
          result = await signPdfWithCertificate(
            result,
            certReqItem,
            (signedAttrsDer) =>
              signAttrsWithUsbTokenBridge({
                thumbprint: meta.thumbprint,
                dataToSign: signedAttrsDer,
                pin: meta.pin,
                slotId: meta.slotId,
                keyId: meta.keyId,
              }),
            (signedBytes) =>
              signCmsDetachedWithUsbTokenBridge({
                thumbprint: meta.thumbprint,
                signedBytes,
                pin: meta.pin,
              }),
            activePwd,
          );
        } else {
          result = await signPdfWithCertificate(result, certReqItem, undefined, undefined, activePwd);
        }
      }
      return result;
    },
    [
      pdfBytes,
      pdfPassword,
      getHydratedAnnotations,
      pageRotations,
      pendingCertRequest,
      pendingCertQueue,
      certPlacedPage,
      omrKeyInfo?.hasKey,
      acroDirtyFields,
      acroSignatureStamps,
      acroFieldStats.totalFields,
      acroUseCustomFormat,
      acroFlattenOnSave,
      acroFormValues,
      acroTextFormat,
      acroIndicLang,
      timedSessionConfig,
      timedSessionPhase,
      timedStartedAtMs,
      timedBaseElapsedSec,
      timedElapsedSec,
      timedInitialDurationSec,
      writeLocalTimedSession,
    ],
  );

  // Automatic save & lock when fixed timer reaches 00:00 before user completed/saved
  const handleAutoSaveAndLockOnExpiry = useCallback(async () => {
    if (!docItem || !pdfBytes) return;
    setShowFinishConfirmModal(false);
    setEditingAnnId(null);
    setTimedAutoSaving(true);
    setSavingError('');
    setSavingStatus('Time up! Auto-saving & locking core fields...');
    try {
      const lockedBytes = await buildFinalPdfBytes({ mode: 'expire_lock' });
      const native = getDocFlowNative();
      let savedNative = false;
      if (native && nativeFilePath && native.savePdfDirect) {
        const res = await native.savePdfDirect(nativeFilePath, lockedBytes);
        savedNative = Boolean(res?.saved);
      }
      await onSaveFlattenedPdf(docItem.id, lockedBytes);
      if (!savedNative) {
        const baseName = docItem.title.replace(/\.pdf$/i, '');
        triggerDownload(lockedBytes, `${baseName}_autosaved_locked.pdf`);
      }
      setAnnotations([]);
      setUndoStack([]);
      setRedoStack([]);
      setPageRotations({});
      setAcroDirtyFields(new Set());
      setAcroSignatureStamps({});
      setActiveSigningAcroWidget(null);
      setPendingCertRequest(null);
      setCertPlacedPage(null);
      setPendingImageUrl(null);
      setSavingStatus('Time up! Auto-saved & locked core fields');
      setTimeout(() => setSavingStatus(''), 5000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to auto-save PDF on time expiry.';
      setSavingStatus('');
      setSavingError(msg);
    } finally {
      setTimedAutoSaving(false);
    }
  }, [docItem, pdfBytes, nativeFilePath, buildFinalPdfBytes, onSaveFlattenedPdf]);

  // Save Draft: saves current answers, OMR bubbles, signatures & remaining timer WITHOUT stopping timer or locking core fields
  const handleSaveTimedFormDraft = useCallback(async () => {
    if (!docItem || !pdfBytes) return;
    setEditingAnnId(null);
    setSavingError('');
    setSavingStatus('Saving form draft...');
    try {
      if (timedSessionPhase === 'running') {
        preserveRunningSessionOnReloadRef.current = {
          startedAtMs: timedStartedAtMs ?? Date.now(),
          elapsedSec: timedElapsedSec,
          initialDurationSec: timedInitialDurationSec,
          baseElapsedSec: timedBaseElapsedSec,
        };
      }
      const draftBytes = await buildFinalPdfBytes({ mode: 'draft' });
      const native = getDocFlowNative();
      if (native && nativeFilePath && native.savePdfDirect) {
        await native.savePdfDirect(nativeFilePath, draftBytes);
      }
      await onSaveFlattenedPdf(docItem.id, draftBytes);
      setAnnotations([]);
      setUndoStack([]);
      setRedoStack([]);
      setPageRotations({});
      setAcroDirtyFields(new Set());
      setAcroSignatureStamps({});
      setActiveSigningAcroWidget(null);
      setPendingCertRequest(null);
      setPendingCertQueue([]);
      setCertPlacedPage(null);
      setPendingImageUrl(null);
      void triggerPostSaveOmrEvaluation(acroFormValues);
      setSavingStatus(
        timedSessionPhase === 'running'
          ? 'Draft saved — timer still running, continue editing'
          : 'Draft saved',
      );
      setTimeout(() => setSavingStatus(''), 3500);
    } catch (err) {
      preserveRunningSessionOnReloadRef.current = null;
      const msg = err instanceof Error ? err.message : 'Unable to save draft.';
      setSavingStatus('');
      setSavingError(msg);
    }
  }, [
    docItem,
    pdfBytes,
    nativeFilePath,
    timedSessionPhase,
    timedStartedAtMs,
    timedElapsedSec,
    timedInitialDurationSec,
    timedBaseElapsedSec,
    buildFinalPdfBytes,
    onSaveFlattenedPdf,
  ]);

  // Save & Finish (confirmed via modal): permanently locks core fields, stops timer, keeps chosen Non-Core fields editable
  const handleConfirmSaveAndFinish = useCallback(async () => {
    if (!docItem || !pdfBytes) return;
    setShowFinishConfirmModal(false);
    setEditingAnnId(null);
    setTimedFinishSaving(true);
    setSavingError('');
    setSavingStatus('Saving & locking core fields...');
    try {
      timedExpiryTriggeredRef.current = true;
      preserveRunningSessionOnReloadRef.current = null;
      const lockedBytes = await buildFinalPdfBytes({ mode: 'finish_lock' });
      const native = getDocFlowNative();
      let savedNative = false;
      if (native && nativeFilePath && native.savePdfDirect) {
        const res = await native.savePdfDirect(nativeFilePath, lockedBytes);
        savedNative = Boolean(res?.saved);
      }
      await onSaveFlattenedPdf(docItem.id, lockedBytes);
      if (!savedNative) {
        const baseName = docItem.title.replace(/\.pdf$/i, '');
        triggerDownload(lockedBytes, `${baseName}_submitted_locked.pdf`);
      }
      setTimedSessionPhase('completed_saved');
      setTimedStartedAtMs(null);
      setAnnotations([]);
      setUndoStack([]);
      setRedoStack([]);
      setPageRotations({});
      setAcroDirtyFields(new Set());
      setAcroSignatureStamps({});
      setActiveSigningAcroWidget(null);
      setPendingCertRequest(null);
      setPendingCertQueue([]);
      setCertPlacedPage(null);
      setPendingImageUrl(null);
      void triggerPostSaveOmrEvaluation(acroFormValues);
      setSavingStatus('Form saved & finished — core fields locked');
      setTimeout(() => setSavingStatus(''), 4500);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save & finish PDF.';
      setSavingStatus('');
      setSavingError(msg);
    } finally {
      setTimedFinishSaving(false);
    }
  }, [docItem, pdfBytes, nativeFilePath, buildFinalPdfBytes, onSaveFlattenedPdf]);

  const handleAutoSaveOnExpiryRef = useRef(handleAutoSaveAndLockOnExpiry);
  handleAutoSaveOnExpiryRef.current = handleAutoSaveAndLockOnExpiry;

  // Live 1-second timer tick while timed form session is running, persisting elapsed/remaining time continuously
  useEffect(() => {
    if (timedSessionPhase !== 'running' || !timedSessionConfig?.enableTimer || timedStartedAtMs === null) {
      return;
    }
    const fixedDurationSec = timedInitialDurationSec;
    const persistProgress = () => {
      const elapsed = Math.max(0, Math.floor((Date.now() - timedStartedAtMs) / 1000));
      const rem = fixedDurationSec > 0 ? Math.max(0, fixedDurationSec - elapsed) : undefined;
      const expired = fixedDurationSec > 0 && elapsed >= fixedDurationSec;
      writeLocalTimedSession(timedSessionConfig, {
        remainingSeconds: rem,
        elapsedSeconds: Math.max(0, timedBaseElapsedSec + elapsed),
        lockedAfterExpiry: expired && timedSessionConfig.autoSaveAndLockOnExpiry !== false,
      });
      return { elapsed, expired };
    };
    const tick = () => {
      const { elapsed, expired } = persistProgress();
      setTimedElapsedSec(elapsed);
      if (expired && !timedExpiryTriggeredRef.current) {
        timedExpiryTriggeredRef.current = true;
        setTimedSessionPhase('locked_expired');
        if (timedSessionConfig.autoSaveAndLockOnExpiry !== false) {
          void handleAutoSaveOnExpiryRef.current();
        }
      }
    };
    tick();
    const timerId = window.setInterval(tick, 500);
    const onBeforeUnload = () => {
      persistProgress();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      persistProgress();
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.clearInterval(timerId);
    };
  }, [
    timedSessionPhase,
    timedSessionConfig,
    timedStartedAtMs,
    timedInitialDurationSec,
    timedBaseElapsedSec,
    writeLocalTimedSession,
  ]);

  const handleSaveDraft = async () => {
    if (!docItem) return;
    setEditingAnnId(null);
    setSavingError('');
    setSavingStatus('Saving editable draft...');
    try {
      await onSaveDraftAnnotations(docItem.id, getHydratedAnnotations());
      setSavingStatus('Editable draft saved');
      setTimeout(() => setSavingStatus(''), 2500);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save draft.';
      setSavingStatus('');
      setSavingError(msg);
    }
  };

  const handleFlattenAndDownload = async () => {
    if (!docItem || !pdfBytes) return;
    setEditingAnnId(null);
    setSavingError('');
    setSavingStatus(
      pendingCertRequest && certPlacedPage !== null
        ? 'Signing & exporting PDF...'
        : 'Preparing PDF download...',
    );
    try {
      const baked = await buildFinalPdfBytes({ mode: 'draft' });
      const filename = docItem.title.toLowerCase().endsWith('.pdf')
        ? docItem.title
        : `${docItem.title}.pdf`;
      triggerDownload(baked, filename);
      void triggerPostSaveOmrEvaluation(acroFormValues);
      setSavingStatus(
        pendingCertQueue.length > 0 || (pendingCertRequest && certPlacedPage !== null)
          ? 'Downloaded certificate-signed PDF'
          : timedSessionPhase === 'running'
            ? 'Downloaded draft PDF (timer still running)'
            : 'Downloaded PDF',
      );
      setTimeout(() => setSavingStatus(''), 3000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to export PDF.';
      setSavingStatus('');
      setSavingError(msg);
    }
  };

  const handleFlattenAndSaveToLibrary = async () => {
    if (!docItem || !pdfBytes) return;
    setEditingAnnId(null);
    setSavingError('');
    setSavingStatus(
      pendingCertRequest && certPlacedPage !== null
        ? 'Embedding certificate signature...'
        : 'Saving changes locally...',
    );
    try {
      if (timedSessionPhase === 'running') {
        preserveRunningSessionOnReloadRef.current = {
          startedAtMs: timedStartedAtMs ?? Date.now(),
          elapsedSec: timedElapsedSec,
          initialDurationSec: timedInitialDurationSec,
          baseElapsedSec: timedBaseElapsedSec,
        };
      }
      const baked = await buildFinalPdfBytes({ mode: 'draft' });
      const native = getDocFlowNative();
      if (native && nativeFilePath && native.savePdfDirect) {
        await native.savePdfDirect(nativeFilePath, baked);
      }
      await onSaveFlattenedPdf(docItem.id, baked);
      setAnnotations([]);
      setUndoStack([]);
      setRedoStack([]);
      setPageRotations({});
      setAcroDirtyFields(new Set());
      setAcroSignatureStamps({});
      setActiveSigningAcroWidget(null);
      setPendingCertRequest(null);
      setPendingCertQueue([]);
      setCertPlacedPage(null);
      setPendingImageUrl(null);
      void triggerPostSaveOmrEvaluation(acroFormValues);
      setSavingStatus(
        timedSessionPhase === 'running'
          ? 'Draft saved — timer still running'
          : native && nativeFilePath
            ? 'Saved to disk'
            : 'Saved locally',
      );
      setTimeout(() => setSavingStatus(''), 3000);
    } catch (err) {
      preserveRunningSessionOnReloadRef.current = null;
      const msg = err instanceof Error ? err.message : 'Unable to save PDF.';
      setSavingStatus('');
      setSavingError(msg);
    }
  };

  const handleSaveAsNative = useCallback(async () => {
    if (!docItem || !pdfBytes) return;
    setEditingAnnId(null);
    setSavingStatus(
      pendingCertRequest && certPlacedPage !== null
        ? 'Signing & saving PDF...'
        : 'Preparing Save As...',
    );
    try {
      if (timedSessionPhase === 'running') {
        preserveRunningSessionOnReloadRef.current = {
          startedAtMs: timedStartedAtMs ?? Date.now(),
          elapsedSec: timedElapsedSec,
          initialDurationSec: timedInitialDurationSec,
          baseElapsedSec: timedBaseElapsedSec,
        };
      }
      const baked = await buildFinalPdfBytes({ mode: 'draft' });
      const filename = docItem.title.toLowerCase().endsWith('.pdf')
        ? docItem.title
        : `${docItem.title}.pdf`;
      const native = getDocFlowNative();
      if (native?.savePdfAs) {
        const res = await native.savePdfAs(filename, baked);
        if (res.saved) {
          await onSaveFlattenedPdf(docItem.id, baked);
          if (res.filePath) {
            onUpdateNativeFilePath?.(docItem.id, res.filePath);
          }
          setAnnotations([]);
          setUndoStack([]);
          setRedoStack([]);
          setPageRotations({});
          setAcroDirtyFields(new Set());
          setAcroSignatureStamps({});
          setActiveSigningAcroWidget(null);
          setPendingCertRequest(null);
          setPendingCertQueue([]);
          setCertPlacedPage(null);
          setPendingImageUrl(null);
          void triggerPostSaveOmrEvaluation(acroFormValues);
          setSavingStatus(
            timedSessionPhase === 'running' ? 'Draft saved to disk (timer active)' : 'Saved PDF to disk',
          );
          setTimeout(() => setSavingStatus(''), 2500);
        } else {
          preserveRunningSessionOnReloadRef.current = null;
          setSavingStatus('');
        }
        return;
      }
      preserveRunningSessionOnReloadRef.current = null;
      triggerDownload(baked, filename);
      void triggerPostSaveOmrEvaluation(acroFormValues);
      setSavingStatus(
        timedSessionPhase === 'running' ? 'Downloaded draft PDF (timer active)' : 'Downloaded PDF',
      );
      setTimeout(() => setSavingStatus(''), 2500);
    } catch (err) {
      preserveRunningSessionOnReloadRef.current = null;
      const msg = err instanceof Error ? err.message : 'Unable to save PDF.';
      setSavingStatus('');
      setSavingError(msg);
    }
  }, [
    docItem,
    pdfBytes,
    pendingCertRequest,
    certPlacedPage,
    timedSessionPhase,
    timedStartedAtMs,
    timedElapsedSec,
    timedInitialDurationSec,
    timedBaseElapsedSec,
    buildFinalPdfBytes,
    onSaveFlattenedPdf,
    onUpdateNativeFilePath,
  ]);

  const handleSaveDirectBrowser = useCallback(
    async (forceSaveAs = false) => {
      if (!docItem || !pdfBytes) return;
      setEditingAnnId(null);
      setSavingError('');
      setSavingStatus('Saving directly to file...');
      try {
        if (timedSessionPhase === 'running') {
          preserveRunningSessionOnReloadRef.current = {
            startedAtMs: timedStartedAtMs ?? Date.now(),
            elapsedSec: timedElapsedSec,
            initialDurationSec: timedInitialDurationSec,
            baseElapsedSec: timedBaseElapsedSec,
          };
        }
        const baked = await buildFinalPdfBytes({ mode: 'draft' });
        const filename = docItem.title.toLowerCase().endsWith('.pdf')
          ? docItem.title
          : `${docItem.title}.pdf`;
        const res = await savePdfDirectInBrowser(docItem.id, baked, filename, forceSaveAs);
        if (res.saved) {
          await onSaveFlattenedPdf(docItem.id, baked);
          setAnnotations([]);
          setUndoStack([]);
          setRedoStack([]);
          setPageRotations({});
          setAcroDirtyFields(new Set());
          setAcroSignatureStamps({});
          setActiveSigningAcroWidget(null);
          setPendingCertRequest(null);
          setPendingCertQueue([]);
          setCertPlacedPage(null);
          setPendingImageUrl(null);
          void triggerPostSaveOmrEvaluation(acroFormValues);
          setSavingStatus(
            res.mode === 'overwrite'
              ? `Saved directly over ${res.fileName || filename}`
              : `Saved to ${res.fileName || filename}`,
          );
          setTimeout(() => setSavingStatus(''), 3200);
        } else if (res.mode === 'cancelled') {
          preserveRunningSessionOnReloadRef.current = null;
          setSavingStatus('');
        } else {
          preserveRunningSessionOnReloadRef.current = null;
          await handleFlattenAndDownload();
        }
      } catch (err) {
        preserveRunningSessionOnReloadRef.current = null;
        const msg = err instanceof Error ? err.message : 'Unable to save PDF directly.';
        setSavingStatus('');
        setSavingError(msg);
      }
    },
    [
      docItem,
      pdfBytes,
      timedSessionPhase,
      timedStartedAtMs,
      timedElapsedSec,
      timedInitialDurationSec,
      timedBaseElapsedSec,
      buildFinalPdfBytes,
      onSaveFlattenedPdf,
    ],
  );

  const handleSaveDirectNative = useCallback(async () => {
    if (!docItem || !pdfBytes) return;
    const native = getDocFlowNative();
    if (!native) {
      if (supportsBrowserFileSystemAccess() && getBrowserFileHandle(docItem.id)) {
        await handleSaveDirectBrowser(false);
        return;
      }
      await handleFlattenAndSaveToLibrary();
      return;
    }
    if (!nativeFilePath || !native.savePdfDirect) {
      await handleSaveAsNative();
      return;
    }
    setEditingAnnId(null);
    setSavingStatus('Saving PDF...');
    try {
      if (timedSessionPhase === 'running') {
        preserveRunningSessionOnReloadRef.current = {
          startedAtMs: timedStartedAtMs ?? Date.now(),
          elapsedSec: timedElapsedSec,
          initialDurationSec: timedInitialDurationSec,
          baseElapsedSec: timedBaseElapsedSec,
        };
      }
      const baked = await buildFinalPdfBytes({ mode: 'draft' });
      const res = await native.savePdfDirect(nativeFilePath, baked);
      if (res.saved) {
        await onSaveFlattenedPdf(docItem.id, baked);
        setAnnotations([]);
        setUndoStack([]);
        setRedoStack([]);
        setPageRotations({});
        setAcroDirtyFields(new Set());
        setAcroSignatureStamps({});
        setActiveSigningAcroWidget(null);
        setPendingCertRequest(null);
        setPendingCertQueue([]);
        setCertPlacedPage(null);
        setPendingImageUrl(null);
        void triggerPostSaveOmrEvaluation(acroFormValues);
        setSavingStatus(
          timedSessionPhase === 'running' ? 'Draft saved — timer still running' : 'Saved to file',
        );
        setTimeout(() => setSavingStatus(''), 2500);
      } else {
        preserveRunningSessionOnReloadRef.current = null;
        await handleSaveAsNative();
      }
    } catch (err) {
      preserveRunningSessionOnReloadRef.current = null;
      setSavingStatus(err instanceof Error ? err.message : 'Unable to save PDF.');
    }
  }, [
    docItem,
    pdfBytes,
    nativeFilePath,
    timedSessionPhase,
    timedStartedAtMs,
    timedElapsedSec,
    timedInitialDurationSec,
    timedBaseElapsedSec,
    buildFinalPdfBytes,
    onSaveFlattenedPdf,
    handleSaveAsNative,
  ]);

  const triggerBrowserPrintNow = useCallback((pages: string[]) => {
    if (typeof document === 'undefined' || pages.length === 0) return;
    let printRoot = document.getElementById('docflow-print-root');
    if (!printRoot) {
      printRoot = document.createElement('div');
      printRoot.id = 'docflow-print-root';
      document.body.appendChild(printRoot);
    }
    printRoot.innerHTML = '';
    const imgElements: HTMLImageElement[] = [];
    pages.forEach((src, idx) => {
      const img = document.createElement('img');
      img.src = src;
      img.alt = `Page ${idx + 1}`;
      img.className = 'docflow-print-page';
      printRoot!.appendChild(img);
      imgElements.push(img);
    });

    const cleanupPrintClass = () => {
      document.body.classList.remove('docflow-printing');
      window.removeEventListener('afterprint', cleanupPrintClass);
    };
    document.body.classList.add('docflow-printing');
    window.addEventListener('afterprint', cleanupPrintClass);

    void Promise.all(
      imgElements.map((img) =>
        img.complete
          ? img.decode?.().catch(() => {}) ?? Promise.resolve()
          : new Promise<void>((resolve) => {
              img.onload = () => resolve();
              img.onerror = () => resolve();
            }),
      ),
    ).finally(() => {
      try {
        window.print();
      } catch {
        // User can retry via Print Now button in Print Preview modal
      }
      // Fallback cleanup in browsers that don't fire afterprint reliably
      setTimeout(cleanupPrintClass, 4000);
    });
  }, []);

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') {
        document.body.classList.remove('docflow-printing');
        const pr = document.getElementById('docflow-print-root');
        if (pr) pr.innerHTML = '';
      }
    };
  }, []);

  const handlePrintPdf = useCallback(async () => {
    if (!pdfBytes) return;
    setSavingError('');
    setSavingStatus('Preparing pages for print...');
    try {
      let finalBytes: Uint8Array = pdfBytes;
      let usedFallbackOriginal = false;
      try {
        finalBytes = await buildFinalPdfBytes();
      } catch {
        // Gracefully fall back to original loaded PDF bytes so printing still works on restricted/unsigned docs
        finalBytes = pdfBytes;
        usedFallbackOriginal = true;
      }

      const printDoc = await loadPdfJsDocument(finalBytes, pdfPassword || undefined);
      const pageImgs: string[] = [];
      const renderScale = printDoc.numPages > 25 ? 1.35 : 1.7;
      try {
        for (let p = 1; p <= printDoc.numPages; p++) {
          const page = await printDoc.getPage(p);
          const rotDelta = usedFallbackOriginal ? pageRotations[p] || 0 : 0;
          const effRot = (((page.rotate || 0) + rotDelta) % 360 + 360) % 360;
          const vp = page.getViewport({ scale: renderScale, rotation: effRot });
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.floor(vp.width));
          canvas.height = Math.max(1, Math.floor(vp.height));
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
            pageImgs.push(canvas.toDataURL('image/jpeg', 0.9));
          }
        }
      } finally {
        await destroyPdfProxy(printDoc);
      }

      if (pageImgs.length === 0) {
        setSavingStatus('');
        setSavingError('No printable pages found.');
        return;
      }

      const safeTitle = (docItem?.title || 'Document').replace(/[<>&"]/g, '');
      const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${safeTitle}</title><style>@page{margin:0;}html,body{margin:0;padding:0;background:#fff;}img{display:block;width:100%;height:auto;page-break-after:always;break-after:page;}img:last-child{page-break-after:auto;break-after:auto;}</style></head><body>${pageImgs
        .map((src, i) => `<img src="${src}" alt="Page ${i + 1}" />`)
        .join('')}</body></html>`;

      const native = getDocFlowNative();
      if (native?.printPdf) {
        setSavingStatus('Opening print preview...');
        await native.printPdf({ html, title: safeTitle, pdfBytes: finalBytes });
        setSavingStatus('');
        return;
      }
      if (native?.printHtml) {
        setSavingStatus('Opening print preview...');
        await native.printHtml(html);
        setSavingStatus('');
        return;
      }

      // Online browser print: open visible Print Preview modal AND trigger clean @media print on #docflow-print-root
      setSavingStatus('');
      setPrintPreview({
        title: safeTitle,
        pages: pageImgs,
        pdfBytes: finalBytes,
      });
      setTimeout(() => triggerBrowserPrintNow(pageImgs), 120);
    } catch (err) {
      setSavingStatus('');
      setSavingError(err instanceof Error ? err.message : 'Print failed.');
    }
  }, [pdfBytes, buildFinalPdfBytes, pdfPassword, docItem?.title, pageRotations, triggerBrowserPrintNow]);

  const handlePrintPdfRef = useRef<(() => Promise<void>) | null>(null);
  handlePrintPdfRef.current = handlePrintPdf;
  const handleSaveDirectNativeRef = useRef<(() => Promise<void>) | null>(null);
  handleSaveDirectNativeRef.current = handleSaveDirectNative;
  const handleSaveAsNativeRef = useRef<(() => Promise<void>) | null>(null);
  handleSaveAsNativeRef.current = handleSaveAsNative;
  const handleExportPagePngRef = useRef<(() => Promise<void>) | null>(null);
  handleExportPagePngRef.current = handleExportCurrentPagePng;

  // Wire native desktop File menu actions (Save, Save As, Export PNG, Print, Find, Properties, Close)
  useEffect(() => {
    const native = getDocFlowNative();
    if (!native?.onMenuAction) return;
    return native.onMenuAction((action) => {
      switch (action) {
        case 'save':
          void handleSaveDirectNativeRef.current?.();
          break;
        case 'save-as':
          void handleSaveAsNativeRef.current?.();
          break;
        case 'export-png':
          void handleExportPagePngRef.current?.();
          break;
        case 'print':
          void handlePrintPdfRef.current?.();
          break;
        case 'find':
          setShowSearchBar(true);
          setTimeout(() => searchInputRef.current?.focus(), 40);
          break;
        case 'properties':
          setShowDocInfo(true);
          break;
        case 'close-doc':
          onBackToLibrary();
          break;
        case 'open-web-editor':
          void handleOpenInWebClickRef.current?.();
          break;
        default:
          break;
      }
    });
  }, [onBackToLibrary]);

  const handleUploadToDriveClick = async () => {
    if (!docItem || !pdfBytes || !onUploadToDriveAndOpenOnline) return;
    setEditingAnnId(null);
    setSavingStatus('Preparing PDF for 123pdfworld.com...');
    try {
      const baked = await buildFinalPdfBytes();
      await onUploadToDriveAndOpenOnline(baked, docItem.title);
      setAnnotations([]);
      setUndoStack([]);
      setRedoStack([]);
      setPendingCertRequest(null);
      setCertPlacedPage(null);
      setPendingImageUrl(null);
      setPageRotations({});
      setSavingStatus('');
    } catch (err) {
      setSavingStatus(err instanceof Error ? err.message : 'Unable to open PDF in 123pdfworld.com.');
    }
  };

  const handleOpenInWebClickRef = useRef<(() => Promise<void>) | null>(null);
  handleOpenInWebClickRef.current = handleUploadToDriveClick;

  useEffect(() => {
    if (!onRegisterWebHandoffTrigger) return;
    onRegisterWebHandoffTrigger(() => {
      void handleOpenInWebClickRef.current?.();
    });
    return () => {
      onRegisterWebHandoffTrigger(null);
    };
  }, [onRegisterWebHandoffTrigger]);

  const handlePickInsertImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPendingImageUrl(reader.result);
        setPendingCertRequest(null);
        setActiveTool('image');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Password Unlock Screen for encrypted PDFs
  if (docItem && pdfBytes && needsPassword) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-slate-100">
        <div className="bg-white border border-slate-200 rounded-2xl p-7 max-w-md w-full shadow-lg space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-slate-900 truncate">
                Password-Protected PDF
              </h3>
              <p className="text-xs text-slate-500 truncate">{docItem.title}</p>
            </div>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            This document is encrypted. Enter its open password to view, highlight, or sign it locally on your device.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPasswordError('');
              setPdfPassword(passwordInput);
            }}
            className="space-y-3"
          >
            <input
              type="password"
              autoFocus
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Enter document password"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {passwordError && (
              <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {passwordError}
              </div>
            )}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onBackToLibrary}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl"
              >
                Back
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl"
              >
                <Unlock className="w-3.5 h-3.5" />
                Unlock PDF
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (docItem && pdfBytes && pdfLoading && !pdfDoc) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-slate-50">
        <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-md text-center space-y-3 shadow-xs">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <h3 className="text-base font-semibold text-slate-900 truncate">
            Opening {docItem.title}.pdf...
          </h3>
          <p className="text-xs text-slate-500">Rendering PDF pages locally on this device</p>
        </div>
      </div>
    );
  }

  if (docItem && pdfBytes && pdfLoadError && !pdfDoc) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-slate-50">
        <div className="bg-white border border-rose-200 rounded-xl p-8 max-w-md text-center space-y-4 shadow-xs">
          <BookOpen className="w-8 h-8 text-rose-600 mx-auto" />
          <h3 className="text-base font-semibold text-slate-900">Unable to Open PDF</h3>
          <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 break-words">
            {pdfLoadError}
          </p>
          <div className="flex items-center justify-center gap-2">
            {onOpenLocalFile && (
              <button
                type="button"
                onClick={onOpenLocalFile}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                Open Another PDF
              </button>
            )}
            <button
              type="button"
              onClick={onBackToLibrary}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              {isReader ? 'Reader Home' : 'Go to Home'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!docItem || !pdfBytes || !pdfDoc) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-slate-50">
        <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-md text-center space-y-4">
          <BookOpen className="w-8 h-8 text-blue-600 mx-auto" />
          <h3 className="text-base font-semibold text-slate-900">No Document Selected</h3>
          <p className="text-sm text-slate-600">
            Select a PDF from Home or upload a local document from your device.
          </p>
          <div className="flex items-center justify-center gap-2">
            {onOpenLocalFile && (
              <button
                type="button"
                onClick={onOpenLocalFile}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                Upload / Open PDF
              </button>
            )}
            <button
              type="button"
              onClick={onBackToLibrary}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              {isReader ? 'Reader Home' : 'Go to Home'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const selectedAnn = annotations.find((a) => a.id === selectedAnnId) || null;
  const activeEditingAnn = annotations.find((a) => a.id === editingAnnId) || null;
  const currentPageHasRegions = detectedRegions.some((r) => r.pageNumber === currentPage);
  const currentPageIsLegacyPrintPress = (legacyHintsByPage[currentPage]?.length || 0) > 0;

  return (
    <div className="flex-1 flex flex-col min-h-0 min-w-0 w-full max-w-full overflow-hidden bg-slate-100">
      {/* Clean Touch-First Mobile Reader Top Bar (52px, max 4 actions) */}
      {isMobileReader && (
        <MobileReaderTopBar
          title={docItem.title}
          currentPage={currentPage}
          numPages={numPages}
          pdfBytes={pdfBytes}
          activeTool={activeTool}
          hasUnsavedEdits={annotations.length > 0 || acroDirtyFields.size > 0 || Object.keys(pageRotations).length > 0}
          showSearchBar={showSearchBar}
          onBack={() => {
            speechControllerRef.current?.stop();
            onBackToLibrary?.();
          }}
          onToggleSearch={() => {
            setMobileActiveSheet(null);
            setShowSearchBar((v) => !v);
          }}
          onSave={() => {
            if (timedSessionConfig) {
              void handleSaveTimedFormDraft();
            } else {
              void handleSaveDirectNative();
            }
          }}
          onResetTool={() => setActiveTool('select')}
          onOpenLocalFile={onOpenLocalFile}
          onOpenDonate={onOpenDonate}
          onOpenProtectModal={() => setShowLockModal(true)}
          onOpenSignModal={(mode) => {
            setSigModalInitialMode(mode);
            setShowSigModal(true);
          }}
          onShowToast={(msg) => setSavingStatus(msg)}
          onOpenPagesSheet={() => setMobileActiveSheet('view')}
        />
      )}

      {/* Top Viewer + Save Bar (auto-collapsed while reading aloud on all platforms & collapsed on mobile reader until Menu is tapped) */}
      {!collapseTopMenus && (
      <div className="bg-white border-b border-slate-200 px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 w-full max-w-full min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          {isReader && (
            <button
              type="button"
              onClick={onBackToLibrary}
              title="123PDFWORLD Reader Home"
              className="md:hidden w-7 h-7 rounded-lg bg-white ring-1 ring-slate-200 p-0.5 flex items-center justify-center overflow-hidden shrink-0"
            >
              <img
                src={logo123PdfWorld}
                alt="123PDFWORLD"
                className="w-full h-full object-contain"
                draggable={false}
              />
            </button>
          )}
          {isReader && onOpenLocalFile ? (
            <>
              <button
                type="button"
                onClick={onOpenLocalFile}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
              >
                <FolderOpen className="w-3.5 h-3.5 text-blue-600" />
                Open PDF
              </button>
              <button
                type="button"
                onClick={onBackToLibrary}
                className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg whitespace-nowrap"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Home
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onBackToLibrary}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg whitespace-nowrap"
              >
                <ChevronLeft className="w-4 h-4" />
                Home
              </button>
              {onOpenLocalFile && (
                <button
                  type="button"
                  onClick={onOpenLocalFile}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg whitespace-nowrap"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  Upload PDF
                </button>
              )}
            </>
          )}
          <button
            type="button"
            onClick={() => setShowThumbs((v) => !v)}
            title={showThumbs ? 'Hide side panel (Pages, Outline & Notes)' : 'Show side panel (Pages, Outline & Notes)'}
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap ${
              showThumbs
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {showThumbs ? (
              <PanelLeftClose className="w-4 h-4" />
            ) : (
              <PanelLeftOpen className="w-4 h-4" />
            )}
            <span className="hidden md:inline">{showThumbs ? 'Hide Panel' : 'Show Panel'}</span>
          </button>
          <span className="text-sm font-semibold text-slate-900 truncate max-w-[140px] sm:max-w-xs">
            {docItem.title}
          </span>
          {isEncryptedDoc && (
            <span
              title="This PDF is password-protected with 128-bit encryption"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold whitespace-nowrap shrink-0"
            >
              <Lock className="w-3 h-3" />
              Locked
            </span>
          )}
          {detectedSignatures.length > 0 && (
            <button
              type="button"
              onClick={() => setShowSigDetails((v) => !v)}
              title="Inspect embedded cryptographic PDF digital signatures"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-semibold whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="w-3 h-3" />
              Signed ({detectedSignatures.length})
            </button>
          )}
        </div>

        {/* Navigation, Zoom, Fit, Rotate, Find, Read Aloud, PNG Export, Properties, Print */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center border border-slate-200 rounded-lg bg-slate-50">
            <button
              type="button"
              onClick={() => scrollToPage(currentPage - 1)}
              disabled={currentPage <= 1}
              className="p-1.5 text-slate-600 hover:text-slate-900 disabled:opacity-35"
              title="Previous page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 text-xs font-mono tabular-nums text-slate-700">
              {currentPage} / {numPages}
            </span>
            <button
              type="button"
              onClick={() => scrollToPage(currentPage + 1)}
              disabled={currentPage >= numPages}
              className="p-1.5 text-slate-600 hover:text-slate-900 disabled:opacity-35"
              title="Next page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center border border-slate-200 rounded-lg bg-slate-50">
            <button
              type="button"
              onClick={() => setZoomPct((z) => Math.max(50, z <= 200 ? z - 25 : z - 50))}
              disabled={zoomPct <= 50}
              className="p-1.5 text-slate-600 hover:text-slate-900 disabled:opacity-35"
              title="Zoom out (Ctrl + Scroll)"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <select
              value={zoomPct}
              onChange={(e) => setZoomPct(Number(e.target.value))}
              aria-label="Zoom level"
              title="Select zoom percentage (50%–500%)"
              className="px-1 py-1 text-xs font-mono tabular-nums text-slate-700 bg-transparent outline-none cursor-pointer"
            >
              {![50, 75, 100, 125, 150, 200, 250, 300, 400, 500].includes(zoomPct) && (
                <option value={zoomPct}>{zoomPct}%</option>
              )}
              {[50, 75, 100, 125, 150, 200, 250, 300, 400, 500].map((pct) => (
                <option key={pct} value={pct}>
                  {pct}%
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setZoomPct((z) => Math.min(500, z < 200 ? z + 25 : z + 50))}
              disabled={zoomPct >= 500}
              className="p-1.5 text-slate-600 hover:text-slate-900 disabled:opacity-35"
              title="Zoom in (Ctrl + Scroll)"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoomPct(100)}
              title="Fit Width (100%)"
              className="px-1.5 py-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 border-l border-slate-200 whitespace-nowrap"
            >
              Fit W
            </button>
            <button
              type="button"
              onClick={handleFitFullPage}
              title="Fit Full Page to Window"
              className="px-1.5 py-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 border-l border-slate-200 whitespace-nowrap"
            >
              Fit P
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowSearchBar((v) => !v);
              setTimeout(() => searchInputRef.current?.focus(), 40);
            }}
            title="Find text in document (Ctrl+F)"
            className={`p-1.5 rounded-lg border ${
              showSearchBar
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleRotateCurrentPage}
            title="Rotate current page 90° clockwise (saved on export)"
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50"
          >
            <RotateCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setFlipBookMode(false);
              setTwoPageSpread((v) => !v);
            }}
            title="Toggle 2-page spread on wide screens"
            className={`hidden xl:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap ${
              twoPageSpread && !flipBookMode
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            Spread
          </button>

          <button
            type="button"
            onClick={() => setFlipBookMode((v) => !v)}
            title={
              flipBookMode
                ? 'Exit 3D Flip Book Reading Mode'
                : 'Read PDF as an interactive 3D Flip Book with realistic page turns'
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap transition-colors ${
              flipBookMode
                ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                : 'border-blue-200 bg-blue-50/70 text-blue-700 hover:bg-blue-100'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Flip Book</span>
          </button>

          <div className="hidden sm:flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200">
            {(['paper', 'sepia', 'night'] as ReadingTint[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTint(t)}
                className={`px-2 py-1 text-[11px] font-medium rounded-md capitalize whitespace-nowrap ${
                  tint === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {!isReader && (
            <>
              <button
                type="button"
                onClick={() => setShowSectionsBar((v) => !v)}
                title="AI Sections: Let AI read & understand lines, split half-lines of 2 sections, and apply outer boxes ready for Edit, Translate, or Word/Excel conversion"
                className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap ${
                  showSectionsBar || (sectionsByPage[currentPage]?.length || 0) > 0
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
                <span className="hidden xl:inline">Sections</span>
                {(sectionsByPage[currentPage]?.length || 0) > 0 && (
                  <span className="px-1 py-0.2 rounded bg-indigo-600 text-white text-[10px] font-bold">
                    {sectionsByPage[currentPage].length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowTranslateBar((v) => !v)}
                title="Live Google Translate on the spot (selected word, sentence, page, or entire document with background & image preservation)"
                className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap ${
                  showTranslateBar || totalTranslatedBlocksCount > 0
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Languages className="w-4 h-4" />
                <span className="hidden xl:inline">Translate</span>
                {translatedPagesCount > 0 && (
                  <span className="px-1 py-0.2 rounded bg-emerald-600 text-white text-[10px] font-bold">
                    {translatedPagesCount}p
                  </span>
                )}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => void handleToggleReadAloud()}
            title={
              isReadingAloud
                ? 'Stop reading aloud'
                : 'Read current page aloud (English & all 22 Indian languages offline + all World languages online AI)'
            }
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-medium ${
              isReadingAloud || showReadAloudBar
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            {isReadingAloud ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span className="hidden xl:inline">{isReadingAloud ? 'Stop' : 'Read'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportCurrentPagePng()}
            title="Export current page as high-res PNG image"
            className="hidden md:inline-flex p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50"
          >
            <Camera className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowDocInfo(true)}
            title="Document Properties, Fonts & PDF Preflight Inspector"
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-medium ${
              preflightReport?.issues.some((i) => i.severity === 'critical')
                ? 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
                : preflightReport?.issues.some((i) => i.severity === 'warning')
                  ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                  : 'border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Info className="w-4 h-4" />
            <span className="hidden xl:inline">Preflight</span>
            {preflightReport && preflightReport.issues.length > 0 && (
              <span className="px-1 rounded text-[10px] font-bold bg-white/80">
                {preflightReport.issues.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => void handlePrintPdf()}
            title="Print PDF (Ctrl+P)"
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-50"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden lg:inline">Print</span>
          </button>
        </div>

        {/* Save / Export */}
        <div className="flex items-center gap-1.5">
          {savingStatus && <span className="text-xs text-blue-700 font-medium mr-1">{savingStatus}</span>}
          {!isReader && (
            <button
              type="button"
              onClick={handleSaveDraft}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Save Draft</span>
              <span className="sm:hidden">Draft</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleFlattenAndSaveToLibrary}
            className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isReader ? 'Save Local' : 'Apply Changes'}</span>
            <span className="sm:hidden">Save</span>
          </button>
          {supportsBrowserFileSystemAccess() && (
            <button
              type="button"
              onClick={() => void handleSaveDirectBrowser(false)}
              title={
                getBrowserFileHandle(docItem.id)
                  ? 'Overwrite the original local PDF file directly without extra download copies'
                  : 'Save directly to a chosen local PDF file via Chrome/Edge File System Access'
              }
              className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg whitespace-nowrap"
            >
              <HardDrive className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">
                {getBrowserFileHandle(docItem.id) ? 'Save Over File' : 'Save Direct'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={handleFlattenAndDownload}
            className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Download PDF</span>
            <span className="sm:hidden">Export</span>
          </button>
        </div>
      </div>
      )}

      {/* Automatic XFA / Enterprise DRM / Heavy-File Compatibility Banner */}
      {preflightReport &&
        !dismissedCompatBanner &&
        (preflightReport.isPureXfa || preflightReport.drmVendor) && (
          <div className="shrink-0 bg-amber-50 border-b border-amber-200 px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="leading-snug">
                <strong>
                  {preflightReport.drmVendor
                    ? `${preflightReport.drmVendor} detected:`
                    : 'Dynamic XFA Form detected:'}
                </strong>{' '}
                {preflightReport.drmVendor
                  ? 'Proprietary enterprise DRM files require Adobe Acrobat Reader with its authorized plugin.'
                  : 'Browser PDF engines cannot run Adobe LiveCycle XFA scripts. Open in Adobe Acrobat Reader if fields appear blank.'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowDocInfo(true)}
                className="px-2 py-1 rounded bg-white border border-amber-300 text-amber-900 font-semibold hover:bg-amber-100"
              >
                View Preflight
              </button>
              <button
                type="button"
                onClick={() => setDismissedCompatBanner(true)}
                className="p-1 rounded text-amber-700 hover:bg-amber-100"
                title="Dismiss notice"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

      {/* Shared Hidden Image Picker Input (works in both Offline Reader and Studio modes) */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={handlePickInsertImage}
        className="hidden"
      />

      {/* Actionable Error Banner for Save / Download / Print / USB Token errors */}
      {savingError && (
        <div className="bg-red-50 border-b border-red-200 px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-red-900">
          <span className="font-medium">{savingError}</span>
          <div className="flex items-center gap-2">
            {pendingCertRequest && (
              <button
                type="button"
                onClick={() => {
                  setPendingCertRequest(null);
                  setCertPlacedPage(null);
                  setPendingImageUrl(null);
                  setSavingError('');
                }}
                className="px-2.5 py-1 rounded-md bg-white border border-red-300 text-red-800 hover:bg-red-100 font-semibold"
              >
                Clear Pending Certificate
              </button>
            )}
            <button
              type="button"
              onClick={() => setSavingError('')}
              className="p-1 rounded-md text-red-700 hover:bg-red-100"
              title="Dismiss error"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Multi-Language Read Aloud, Audible-style Audiobook & Sing Aloud Bar (Desktop & Web; mobile uses bottom sheet + mini-player) */}
      {showReadAloudBar && !isMobileReader && (
        <div
          className={`border-b flex flex-wrap items-center justify-between text-xs transition-colors ${
            readingMode === 'sing'
              ? 'bg-fuchsia-50/90 border-fuchsia-200'
              : readingMode === 'audiobook'
                ? 'bg-amber-50/90 border-amber-200'
                : 'bg-blue-50/90 border-blue-200'
          } ${isMobileReader ? 'px-2 py-1.5 gap-1.5' : 'px-3 sm:px-5 py-2 gap-2'}`}
        >
          <div className={`flex flex-wrap items-center ${isMobileReader ? 'gap-1.5' : 'gap-2'}`}>
            {!isMobileReader && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                {readingMode === 'sing' ? (
                  <Music className="w-4 h-4 text-fuchsia-600" />
                ) : readingMode === 'audiobook' ? (
                  <Headphones className="w-4 h-4 text-amber-600" />
                ) : (
                  <Volume2 className="w-4 h-4 text-blue-600" />
                )}
                {readingMode === 'sing'
                  ? 'Sing Aloud'
                  : readingMode === 'audiobook'
                    ? 'Audiobook'
                    : 'Read Aloud'}
              </span>
            )}

            {/* Reading Experience Mode Switcher: Reader | Audiobook | Sing Aloud (works both Online & Offline!) */}
            <div
              role="group"
              aria-label="Reading experience style"
              className="inline-flex items-center bg-white border border-slate-300 rounded-md p-0.5 shadow-2xs"
            >
              <button
                type="button"
                onClick={() => handleReadingModeChange('standard')}
                title="Standard document reading"
                className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                  readingMode === 'standard'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Volume2 className="w-3 h-3" />
                <span>{isMobileReader ? 'Read' : 'Reader'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleReadingModeChange('audiobook')}
                title="Audible-style natural audiobook narration with warm studio sound, ambience & auto-page turn (works online & offline)"
                className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                  readingMode === 'audiobook'
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Headphones className="w-3 h-3" />
                <span>{isMobileReader ? 'Book' : 'Audiobook'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleReadingModeChange('sing')}
                title="Sing Aloud with melodic voice and live musical accompaniment (Classical Raga, Folk, Rhythmic, Lullaby — online & offline)"
                className={`inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                  readingMode === 'sing'
                    ? 'bg-fuchsia-600 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Music className="w-3 h-3" />
                <span>Sing</span>
              </button>
            </div>

            {/* Play / Pause / Stop */}
            <div className="flex items-center gap-1">
              {speechState.status === 'speaking' ? (
                <button
                  type="button"
                  onClick={() => speechControllerRef.current?.pause()}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-white font-semibold ${
                    readingMode === 'sing'
                      ? 'bg-fuchsia-600 hover:bg-fuchsia-700'
                      : readingMode === 'audiobook'
                        ? 'bg-amber-600 hover:bg-amber-700'
                        : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                  title="Pause reading"
                >
                  <Pause className="w-3.5 h-3.5" />
                  Pause
                </button>
              ) : speechState.status === 'paused' ? (
                <button
                  type="button"
                  onClick={() => speechControllerRef.current?.resume()}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-white font-semibold ${
                    readingMode === 'sing'
                      ? 'bg-fuchsia-600 hover:bg-fuchsia-700'
                      : readingMode === 'audiobook'
                        ? 'bg-amber-600 hover:bg-amber-700'
                        : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                  title="Resume reading"
                >
                  <Play className="w-3.5 h-3.5" />
                  Resume
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void startReadingCurrentPage()}
                  disabled={speechOcrBusy}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-white font-semibold disabled:opacity-50 ${
                    readingMode === 'sing'
                      ? 'bg-fuchsia-600 hover:bg-fuchsia-700'
                      : readingMode === 'audiobook'
                        ? 'bg-amber-600 hover:bg-amber-700'
                        : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                  title={
                    readingMode === 'sing'
                      ? 'Sing current page aloud'
                      : readingMode === 'audiobook'
                        ? 'Start Audiobook narration'
                        : 'Read current page aloud'
                  }
                >
                  <Play className="w-3.5 h-3.5" />
                  {speechOcrBusy
                    ? 'OCR...'
                    : isMobileReader
                      ? readingMode === 'sing'
                        ? 'Sing'
                        : 'Play'
                      : readingMode === 'sing'
                        ? `Sing Page ${currentPage}`
                        : readingMode === 'audiobook'
                          ? `Listen Page ${currentPage}`
                          : `Read Page ${currentPage}`}
                </button>
              )}

              {isReadingAloud && (
                <button
                  type="button"
                  onClick={() => speechControllerRef.current?.stop()}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-medium"
                  title="Stop reading"
                >
                  <Square className="w-3 h-3" />
                  {!isMobileReader && 'Stop'}
                </button>
              )}
            </div>

            {/* Language Selector (All Indian Languages Offline + All World Languages Online) */}
            <label className="inline-flex items-center gap-1 text-slate-700">
              {!isMobileReader && <span className="font-medium hidden sm:inline">Language:</span>}
              <select
                value={speechLang}
                onChange={(e) => handleSpeechLangChange(e.target.value as SpeechLangCode)}
                aria-label="Read aloud language"
                className="px-1.5 sm:px-2 py-1 rounded-md bg-white border border-slate-300 text-slate-900 font-medium outline-none focus:border-blue-500 max-w-[130px] sm:max-w-[210px]"
              >
                <optgroup label="Indian Languages (Offline & Online)">
                  {visibleSpeechLangs.indian.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {isMobileReader ? opt.shortLabel : opt.label}
                    </option>
                  ))}
                </optgroup>
                {visibleSpeechLangs.world.length > 0 && (
                  <optgroup label="World Languages (Online AI)">
                    {visibleSpeechLangs.world.map((opt) => (
                      <option key={opt.code} value={opt.code}>
                        {isMobileReader ? opt.shortLabel : opt.label}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </label>

            {/* Sing Style selector (Classical Raga, Folk, Rhythmic, Lullaby — works online & offline!) */}
            {readingMode === 'sing' && (
              <select
                value={singStyle}
                onChange={(e) => handleSingStyleChange(e.target.value as SingMusicStyle)}
                aria-label="Singing music style"
                title="Choose musical style & accompaniment"
                className="px-1.5 sm:px-2 py-1 rounded-md bg-white border border-fuchsia-300 text-fuchsia-950 font-medium outline-none focus:border-fuchsia-500 max-w-[140px] sm:max-w-[190px]"
              >
                {SING_STYLE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {isMobileReader ? opt.shortLabel : opt.label}
                  </option>
                ))}
              </select>
            )}

            {/* Audiobook Ambience selector (Studio Quiet / Warm Rain / Tanpura / Soft Piano — works online & offline!) */}
            {readingMode === 'audiobook' && (
              <select
                value={bookAmbience}
                onChange={(e) => handleBookAmbienceChange(e.target.value as BookAmbienceType)}
                aria-label="Audiobook ambience"
                title="Background ambience for book listening (100% offline)"
                className="px-1.5 sm:px-2 py-1 rounded-md bg-white border border-amber-300 text-amber-950 font-medium outline-none focus:border-amber-500 max-w-[125px] sm:max-w-[160px]"
              >
                {BOOK_AMBIENCE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {isMobileReader ? opt.shortLabel : opt.label}
                  </option>
                ))}
              </select>
            )}

            {/* Online AI Narrator / Vocalist Persona Selector (when Online AI Voice active) */}
            {isOnline && !isReader && useOnlineAiVoice && readingMode !== 'standard' && (
              <select
                value={voicePersona}
                onChange={(e) => handleVoicePersonaChange(e.target.value as SpeechVoicePersona)}
                aria-label="AI narrator voice"
                title="Choose AI narrator / vocalist voice"
                className="px-1.5 sm:px-2 py-1 rounded-md bg-white border border-indigo-300 text-indigo-950 font-medium outline-none focus:border-indigo-500 max-w-[125px] sm:max-w-[180px]"
              >
                {SPEECH_VOICE_PERSONAS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {isMobileReader ? p.shortLabel : p.label}
                  </option>
                ))}
              </select>
            )}

            {/* Continuous Auto-Next-Page toggle (Audible-style hands-free book reading) */}
            {numPages > 1 && (readingMode === 'audiobook' || readingMode === 'sing') && (
              <button
                type="button"
                onClick={handleToggleContinuousBookMode}
                title={
                  continuousBookMode
                    ? 'Auto-turn pages enabled: smoothly continues reading onto the next page'
                    : 'Auto-turn pages off: stops at end of current page'
                }
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                  continuousBookMode
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                <Repeat className="w-3 h-3" />
                {isMobileReader ? 'Auto' : 'Auto-Page'}
              </button>
            )}

            {/* Sleep Timer for Audiobook Listening */}
            {readingMode === 'audiobook' && (
              <label className="inline-flex items-center gap-1 text-amber-900">
                <Moon className="w-3.5 h-3.5 text-amber-700" />
                <select
                  value={sleepTimerMins}
                  onChange={(e) =>
                    handleSleepTimerChange(Number(e.target.value) as 0 | 15 | 30 | 60)
                  }
                  aria-label="Audiobook sleep timer"
                  title="Sleep timer (auto-pause)"
                  className="px-1.5 py-1 rounded-md bg-white border border-amber-300 text-amber-950 font-medium outline-none focus:border-amber-500"
                >
                  <option value={0}>Sleep: Off</option>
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
              </label>
            )}

            {/* Online AI Voice Toggle (Web App Online Mode) */}
            {isOnline && !isReader && (
              <button
                type="button"
                onClick={handleToggleAiVoice}
                title={
                  useOnlineAiVoice
                    ? 'Online Gemini AI Voice active for all Indian & World languages (click to use browser/offline voice)'
                    : 'Using browser/offline voice (click to enable Online Gemini AI Voice)'
                }
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                  useOnlineAiVoice
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                AI Voice
              </button>
            )}

            {/* Voice Speed Controls (compact dropdown on mobile reader, direct pills on desktop) */}
            {isMobileReader ? (
              <select
                value={speechRate}
                onChange={(e) => handleSpeechRateChange(Number(e.target.value))}
                aria-label="Read aloud speed"
                title="Voice speed"
                className="px-1.5 py-1 rounded-md bg-white border border-slate-300 text-slate-900 font-mono font-semibold outline-none focus:border-blue-500"
              >
                {SPEECH_SPEED_OPTIONS.map((spd) => (
                  <option key={spd} value={spd}>
                    {spd}x
                  </option>
                ))}
              </select>
            ) : (
              <div className="inline-flex items-center gap-1 bg-white border border-slate-300 rounded-md px-1.5 py-0.5">
                <span className="text-[11px] font-semibold text-slate-600 px-1">Speed:</span>
                {SPEECH_SPEED_OPTIONS.map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => handleSpeechRateChange(spd)}
                    className={`px-1.5 py-0.5 rounded text-[11px] font-mono tabular-nums transition-colors ${
                      speechRate === spd
                        ? 'bg-blue-600 text-white font-bold'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                    title={`Set voice speed to ${spd}x`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            )}

            {/* Voice Selector when matching voices exist */}
            {filteredSpeechVoices.length > 0 && (
              <select
                value={selectedVoiceURI}
                onChange={(e) => handleSpeechVoiceChange(e.target.value)}
                title="Choose device/browser voice"
                aria-label="Choose voice"
                className={`${
                  isMobileReader ? 'max-w-[112px] px-1.5' : 'max-w-[180px] px-2'
                } py-1 rounded-md bg-white border border-slate-300 text-slate-800 outline-none focus:border-blue-500 truncate`}
              >
                <option value="">{isMobileReader ? 'Voice: Auto' : 'Auto Best Voice'}</option>
                {filteredSpeechVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            )}

            {/* OCR Read button for scanned / legacy-font Indian & World language PDFs */}
            <button
              type="button"
              onClick={() => void startReadingCurrentPage({ forceOcr: true })}
              disabled={speechOcrBusy}
              title="Run high-res OCR on this page to read scanned or legacy-font PDFs across English & all 22 Indian languages offline (plus World AI online)"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-blue-300 hover:bg-blue-100 text-blue-800 font-medium disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {isMobileReader ? 'OCR' : 'OCR Read'}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {isReadingAloud && speechState.totalChunks > 0 && (
              <span className="text-[11px] font-mono tabular-nums text-blue-900 bg-white/85 border border-slate-200 px-1.5 py-0.5 rounded-md max-w-[260px] truncate">
                {!isMobileReader &&
                  `${speechState.activeVoiceName || getLangDisplayName(speechState.activeLang || 'en-IN')} · ${speechRate}x · `}
                {Math.min(speechState.chunkIndex + 1, speechState.totalChunks)}/{speechState.totalChunks}
              </span>
            )}
            {(isReadingAloud || isMobileReader) && (
              <button
                type="button"
                onClick={() => setMobileMenusOpen((v) => !v)}
                title={mobileMenusOpen ? 'Hide top menus' : 'Show top menus'}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                  mobileMenusOpen
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-blue-300 text-blue-900 hover:bg-blue-100'
                }`}
              >
                {mobileMenusOpen ? <X className="w-3 h-3" /> : <Menu className="w-3 h-3" />}
                <span>{mobileMenusOpen ? 'Hide' : 'Menu'}</span>
              </button>
            )}
            {!isMobileReader && (
              <button
                type="button"
                onClick={() => {
                  speechControllerRef.current?.stop();
                  setShowReadAloudBar(false);
                }}
                className="p-1 rounded-md text-slate-500 hover:bg-blue-100 hover:text-slate-900"
                title="Close Read Aloud bar"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {speechState.warning && (
            <div className="w-full text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5">
              {speechState.warning}
            </div>
          )}
        </div>
      )}

      {/* AI Semantic Sections Bar (Read Lines -> Split 2-Section Rows -> Apply Outer Boxes -> Ready for Edit, Translate & Convert) */}
      {!isReader && showSectionsBar && (
        <div className="bg-indigo-50/95 border-b border-indigo-200 px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-950">
              <LayoutGrid className="w-4 h-4 text-indigo-700" />
              AI Sections
            </span>

            <button
              type="button"
              onClick={() => void handleAnalyzeCurrentPageSections()}
              disabled={analyzingSectionsActive}
              title="Let Gemini AI read & understand every line on this page, decide single-line vs 2-section half-lines, and draw crisp outer boxes"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {analyzingSectionsActive
                ? `Analyzing Page ${currentPage}...`
                : (sectionsByPage[currentPage]?.length || 0) > 0
                  ? `Re-Analyze Page ${currentPage}`
                  : `Analyze Page ${currentPage}`}
            </button>

            {(sectionsByPage[currentPage]?.length || 0) > 0 && (
              <>
                <div className="h-4 w-px bg-indigo-200 hidden sm:block" />

                <button
                  type="button"
                  onClick={() => setShowSectionBoxes((v) => !v)}
                  title={showSectionBoxes ? 'Hide section outer boxes' : 'Show section outer boxes'}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-semibold border whitespace-nowrap ${
                    showSectionBoxes
                      ? 'bg-white border-indigo-400 text-indigo-800'
                      : 'bg-indigo-100/70 border-indigo-200 text-slate-600'
                  }`}
                >
                  {showSectionBoxes ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {showSectionBoxes ? 'Hide Boxes' : 'Show Boxes'} ({sectionsByPage[currentPage].length})
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowSectionBoxes(true);
                    setSectionDrawBoxMode(false);
                    setSectionWordSelectMode((v) => !v);
                  }}
                  title="Select word-by-word directly on the PDF to split 1/2 line, partial phrase, or full line into its own box"
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-semibold border whitespace-nowrap ${
                    sectionWordSelectMode
                      ? 'bg-amber-500 border-amber-600 text-slate-950'
                      : 'bg-white border-indigo-300 text-indigo-900 hover:bg-indigo-100'
                  }`}
                >
                  <Type className="w-3.5 h-3.5" />
                  {sectionWordSelectMode ? 'Word Select (On)' : 'Word Select'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowSectionBoxes(true);
                    setSectionWordSelectMode(false);
                    setSectionDrawBoxMode((v) => !v);
                  }}
                  title="Drag a custom box around any lines or 1/2-lines on the page to create a new section box"
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-semibold border whitespace-nowrap ${
                    sectionDrawBoxMode
                      ? 'bg-indigo-700 border-indigo-800 text-white'
                      : 'bg-white border-indigo-300 text-indigo-900 hover:bg-indigo-100'
                  }`}
                >
                  <BoxSelect className="w-3.5 h-3.5" />
                  {sectionDrawBoxMode ? 'Drawing Box...' : '+ Draw Box'}
                </button>

                {!isReader && (
                  <button
                    type="button"
                    onClick={() =>
                      handleLoadSectionsIntoEdit(sectionsByPage[currentPage], currentPage, true)
                    }
                    title="Load all clean section-bounded Unicode lines into Edit Text"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit Text
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void handleTranslatePageFromSections(currentPage)}
                  disabled={translatingActive}
                  title="Translate every section strictly inside its outer box and exact line slots"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 whitespace-nowrap"
                >
                  <Languages className="w-3.5 h-3.5" />
                  Translate Sections
                </button>

                <button
                  type="button"
                  onClick={() => void handleExportSectionsDocx()}
                  title="Convert analyzed sections (preserving side-by-side columns & outer boxes) to Word (.docx)"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md font-semibold bg-white border border-indigo-300 text-indigo-900 hover:bg-indigo-100 whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  Word
                </button>

                <button
                  type="button"
                  onClick={() => void handleExportSectionsXlsx()}
                  title="Convert analyzed sections (original & translated) to Excel (.xlsx)"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md font-semibold bg-white border border-indigo-300 text-indigo-900 hover:bg-indigo-100 whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  Excel
                </button>
              </>
            )}

            {sectionsStatusText && (
              <span className="text-[11px] font-medium text-indigo-900 bg-white/90 border border-indigo-200 px-2 py-0.5 rounded-md">
                {sectionsStatusText}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 ml-auto">
            {(sectionsByPage[currentPage]?.length || 0) > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSectionsByPage((prev) => {
                    const next = { ...prev };
                    delete next[currentPage];
                    return next;
                  });
                  setSectionsStatusText('');
                }}
                title="Clear section boxes on this page"
                className="px-2 py-1 rounded-md text-slate-600 hover:text-red-700 hover:bg-red-50 font-medium"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowSectionsBar(false)}
              title="Close AI Sections bar"
              className="p-1 rounded-md text-slate-500 hover:bg-indigo-100 hover:text-slate-900"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Google-Lens-Style Live Translation Bar (Word, Sentence, Page, or Entire Document with Background Preservation) */}
      {!isReader && showTranslateBar && (
        <div className="bg-emerald-50/95 border-b border-emerald-200 px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-950">
              <Languages className="w-4 h-4 text-emerald-700" />
              Live Translate
            </span>

            <select
              value={translateTargetLang}
              onChange={(e) => setTranslateTargetLang(e.target.value)}
              aria-label="Target translation language"
              title="Choose target translation language"
              className="px-2 py-1 rounded-md bg-white border border-emerald-300 text-slate-900 font-medium outline-none focus:border-emerald-600 max-w-[175px]"
            >
              <optgroup label="Indian Languages">
                {TRANSLATE_LANGUAGES.filter((l) => l.group === 'indian').map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label} ({lang.nativeName})
                  </option>
                ))}
              </optgroup>
              <optgroup label="World Languages">
                {TRANSLATE_LANGUAGES.filter((l) => l.group === 'world').map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label} ({lang.nativeName})
                  </option>
                ))}
              </optgroup>
            </select>

            <div className="inline-flex items-center rounded-md bg-white border border-emerald-300 p-0.5">
              <button
                type="button"
                onClick={() => setTranslateEngine('ai-lens')}
                title="Google Lens AI Context Translate (best for Indian print-press magazines, idioms & scanned pages)"
                className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                  translateEngine === 'ai-lens'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Lens AI
              </button>
              <button
                type="button"
                onClick={() => setTranslateEngine('google')}
                title="Fast Google Translate engine"
                className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                  translateEngine === 'google'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Google Fast
              </button>
            </div>

            <div className="h-4 w-px bg-emerald-200 hidden sm:block" />

            {/* Scope Buttons: Word/Sentence Drag-or-Click, This Page, Entire Document */}
            <button
              type="button"
              onClick={() =>
                setActiveTool((curr) =>
                  curr === 'translate' ? (isReader ? 'select' : 'editText') : 'translate',
                )
              }
              title="Click any sentence/line OR drag a box over any word, caption, or scanned text to translate it on the spot"
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold border transition-colors whitespace-nowrap ${
                activeTool === 'translate'
                  ? 'bg-emerald-700 border-emerald-700 text-white shadow-xs'
                  : 'bg-white border-emerald-300 text-emerald-900 hover:bg-emerald-100'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {activeTool === 'translate' ? 'Click Line / Drag Word (Active)' : 'Word / Sentence'}
            </button>

            <button
              type="button"
              onClick={() => void handleAnalyzeCurrentPageSections()}
              disabled={analyzingSectionsActive || translatingActive}
              title="Inspect & adjust AI section outer boxes on this page before translating"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md font-semibold bg-white border border-indigo-300 text-indigo-800 hover:bg-indigo-50 disabled:opacity-50 whitespace-nowrap"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              {(sectionsByPage[currentPage]?.length || 0) > 0
                ? `Sections (${sectionsByPage[currentPage].length})`
                : 'Section Boxes'}
            </button>

            <button
              type="button"
              onClick={() => void handleTranslateCurrentPage()}
              disabled={translatingActive}
              title={`Translate all text on Page ${currentPage} in place while preserving backgrounds & images`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 whitespace-nowrap"
            >
              This Page ({currentPage})
            </button>

            {translatingActive ? (
              <button
                type="button"
                onClick={handleStopTranslation}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold bg-red-600 hover:bg-red-700 text-white whitespace-nowrap"
              >
                <Square className="w-3 h-3 fill-current" />
                Stop
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleTranslateEntireDocument()}
                title={`Translate all ${numPages} pages live while preserving every image and background`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold bg-slate-900 hover:bg-slate-800 text-white whitespace-nowrap"
              >
                Entire Document ({numPages}p)
              </button>
            )}

            {translatingProgress && (
              <span className="text-[11px] font-medium text-emerald-900 bg-white/90 border border-emerald-200 px-2 py-0.5 rounded-md">
                {translatingProgress}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 ml-auto">
            {totalTranslatedBlocksCount > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setHideAllTranslations((v) => !v)}
                  title={
                    hideAllTranslations
                      ? 'Show live translated overlays'
                      : 'Temporarily show original native document'
                  }
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-semibold border transition-colors whitespace-nowrap ${
                    hideAllTranslations
                      ? 'bg-amber-100 border-amber-300 text-amber-900'
                      : 'bg-white border-emerald-300 text-emerald-900 hover:bg-emerald-100'
                  }`}
                >
                  {hideAllTranslations ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  {hideAllTranslations ? 'Show Translated' : 'Peek Original'}
                </button>
                {!isReader && (
                  <button
                    type="button"
                    onClick={handleApplyAllTranslationsToPdf}
                    title="Convert live translations into permanent editable PDF text so Save / Download exports the translated PDF"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md font-semibold bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Apply to PDF
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setTranslatedOverlaysByPage({});
                    setHideAllTranslations(false);
                  }}
                  title="Clear all live translation overlays"
                  className="px-2 py-1 rounded-md text-slate-600 hover:text-red-700 hover:bg-red-50 font-medium"
                >
                  Clear
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setShowTranslateBar(false);
                if (activeTool === 'translate') {
                  setActiveTool(isReader ? 'select' : 'editText');
                }
              }}
              title="Close Live Translate bar"
              className="p-1 rounded-md text-slate-500 hover:bg-emerald-100 hover:text-slate-900"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Full-Text Search Bar (Ctrl+F) */}
      {showSearchBar && (
        <div className="bg-slate-50 border-b border-slate-200 px-3 sm:px-5 py-2 flex flex-wrap items-center gap-2 text-xs">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runDocumentSearch(searchQuery);
            }}
            className="flex items-center gap-1.5 flex-1 min-w-[220px] max-w-md"
          >
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Find text in this PDF..."
                className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 outline-none focus:border-blue-500"
              />
            </div>
            <button
              type="submit"
              disabled={searchingDoc}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold disabled:opacity-50"
            >
              {searchingDoc ? 'Searching...' : 'Find'}
            </button>
          </form>

          {searchMatches.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="font-mono tabular-nums text-slate-700 bg-white border border-slate-200 px-2 py-1 rounded-md">
                {activeMatchIdx + 1} / {searchMatches.length} (Page {searchMatches[activeMatchIdx]?.pageNumber})
              </span>
              <button
                type="button"
                onClick={() => jumpSearchMatch(-1)}
                title="Previous match"
                className="p-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => jumpSearchMatch(1)}
                title="Next match"
                className="p-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <span className="hidden lg:inline text-slate-500 truncate max-w-xs">
                {searchMatches[activeMatchIdx]?.snippet}
              </span>
            </div>
          )}

          {searchQuery.trim() && !searchingDoc && searchMatches.length === 0 && (
            <span className="text-slate-500">No matches found</span>
          )}

          <button
            type="button"
            onClick={() => setShowSearchBar(false)}
            title="Close search (Esc)"
            className="ml-auto p-1 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tool Strip: Auto-collapsed while reading aloud (all platforms), in Flip Book mode, and on mobile reader until Menu is tapped */}
      {isReader ? (
        !collapseTopMenus && !flipBookMode && (
        <div className="bg-white border-b border-slate-200 px-3 sm:px-5 py-2 flex items-center gap-2 overflow-x-auto">
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTool('select')}
              title={
                acroFieldStats.totalFields > 0
                  ? 'View PDF & fill interactive form fields directly'
                  : 'View & select PDF text'
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTool === 'select' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <MousePointer className="w-3.5 h-3.5" />
              {acroFieldStats.totalFields > 0 ? 'View & Fill' : 'View'}
            </button>

            <button
              type="button"
              onClick={() => setFlipBookMode(true)}
              title="Open 3D Flip Book Reading Mode with page-turn animations"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap text-blue-700 bg-blue-50 hover:bg-blue-100"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Flip Book
            </button>

            <button
              type="button"
              onClick={() => setActiveTool('editText')}
              title="Edit existing PDF text & images directly offline (Acrobat Pro mode)"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTool === 'editText'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Text
            </button>

            <button
              type="button"
              onClick={() => setActiveTool('addText')}
              title="Typewriter — click anywhere to add formatted text"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTool === 'addText'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Type className="w-3.5 h-3.5" />
              Text
            </button>

            <button
              type="button"
              onClick={() => {
                setShowTranslateBar(true);
                setActiveTool('translate');
              }}
              title="Click any sentence or drag a box around any word/area to translate in place with background preserved"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTool === 'translate'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100'
              }`}
            >
              <Languages className="w-3.5 h-3.5" />
              Translate
            </button>

            <button
              type="button"
              onClick={() => setActiveTool('highlight')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTool === 'highlight'
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Highlighter className="w-3.5 h-3.5" />
              Highlight
            </button>

            {activeTool === 'highlight' && (
              <div className="flex items-center gap-1 px-2 py-1 bg-slate-100 rounded-lg border border-slate-200">
                {HIGHLIGHT_SWATCHES.map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    title={`Highlight ${sw.label}`}
                    onClick={() => setHighlightColor(sw.hex)}
                    className={`w-4 h-4 rounded-full transition-transform ${
                      highlightColor === sw.hex ? 'ring-2 ring-slate-900 scale-110' : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setActiveTool('note')}
              title="Click on any page to attach a sticky comment note"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTool === 'note'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              Note
            </button>

            <button
              type="button"
              onClick={() => setActiveTool('draw')}
              title="Freehand pen drawing & markup"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTool === 'draw'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" />
              Draw
            </button>

            <button
              type="button"
              onClick={() => setActiveTool('shape')}
              title="Draw rectangles, lines, checkmarks & crosses"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTool === 'shape'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Shapes className="w-3.5 h-3.5" />
              Shapes
            </button>

            <button
              type="button"
              onClick={() => setActiveTool('stamp')}
              title="Place dynamic review stamps (APPROVED, CONFIDENTIAL, DRAFT, SIGNED)"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTool === 'stamp'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Stamp className="w-3.5 h-3.5" />
              Stamp
            </button>

            <button
              type="button"
              onClick={() => setActiveTool('whiteout')}
              title="Whiteout / cover unwanted areas cleanly"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTool === 'whiteout'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" />
              Whiteout
            </button>

            <button
              type="button"
              onClick={() => setActiveTool('redact')}
              title="Blackout redact sensitive text or numbers permanently on export"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTool === 'redact'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <EyeOff className="w-3.5 h-3.5" />
              Redact
            </button>

            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              title="Insert image or stamp onto PDF page (drag corners to resize)"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTool === 'image'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <ImagePlus className="w-3.5 h-3.5" />
              Image
            </button>

            <button
              type="button"
              onClick={() => {
                setSigModalInitialMode('draw');
                setShowSigModal(true);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTool === 'signature' && !pendingCertRequest
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              eSign
            </button>

            <button
              type="button"
              onClick={() => {
                setSigModalInitialMode('certificate');
                setShowSigModal(true);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTool === 'signature' && pendingCertRequest
                  ? 'bg-indigo-600 text-white'
                  : hasDetectedUsbToken
                    ? 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300'
                    : 'text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200'
              }`}
            >
              {hasDetectedUsbToken ? (
                <Usb className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Award className="w-3.5 h-3.5" />
              )}
              {usbHardwareCertCount > 0
                ? `USB Token DSC (${usbHardwareCertCount})`
                : hasDetectedUsbToken
                  ? 'USB Token Detected'
                  : 'Certificate Sign'}
            </button>

            <button
              type="button"
              onClick={() => setShowLockModal(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" />
              Lock PDF
            </button>
          </div>

          <div className="h-5 w-px bg-slate-200 shrink-0" />

          {/* Reader Pro Contextual Formatting Controls (Font, Size, B/I/U, Shapes, Stamps, Color) */}
          {(activeTool === 'addText' ||
            activeTool === 'editText' ||
            selectedAnn?.kind === 'text' ||
            selectedAnn?.kind === 'editText') && (
            <div className="flex items-center gap-1.5 shrink-0">
              <select
                value={
                  selectedAnn?.cssFont?.startsWith('local:')
                    ? selectedAnn.cssFont
                    : activeLocalFont
                      ? `local:${activeLocalFont}`
                      : selectedAnn?.fontFamily || activeFontFamily
                }
                onChange={(e) => {
                  const rawVal = e.target.value;
                  if (rawVal.startsWith('local:')) {
                    const fam = rawVal.slice(6);
                    setActiveLocalFont(fam);
                    if (selectedAnn) {
                      commitAnnotations(
                        annotations.map((a) => (a.id === selectedAnn.id ? { ...a, cssFont: rawVal } : a)),
                      );
                    }
                  } else {
                    const val = rawVal as 'Helvetica' | 'Times' | 'Courier';
                    setActiveLocalFont('');
                    setActiveFontFamily(val);
                    if (selectedAnn) {
                      commitAnnotations(
                        annotations.map((a) =>
                          a.id === selectedAnn.id ? { ...a, fontFamily: val, cssFont: undefined } : a,
                        ),
                      );
                    }
                  }
                }}
                className="px-2 py-1 text-xs border border-slate-200 rounded-md bg-white max-w-[160px]"
              >
                <optgroup label="Standard PDF Fonts">
                  <option value="Helvetica">Sans (Helvetica)</option>
                  <option value="Times">Serif (Times)</option>
                  <option value="Courier">Mono (Courier)</option>
                </optgroup>
                {localSystemFonts.length > 0 && (
                  <optgroup label={`PC System Fonts (${localSystemFonts.length})`}>
                    {localSystemFonts.map((fam) => (
                      <option key={fam} value={`local:${fam}`}>
                        {fam}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
              {supportsLocalFontAccess() && localSystemFonts.length === 0 && (
                <button
                  type="button"
                  disabled={loadingSystemFonts}
                  onClick={async () => {
                    setLoadingSystemFonts(true);
                    const res = await loadLocalSystemFonts();
                    setLoadingSystemFonts(false);
                    if (res.ok && res.fonts.length > 0) {
                      setLocalSystemFonts(res.fonts);
                      setSavingStatus(`Loaded ${res.fonts.length} PC system fonts`);
                      setTimeout(() => setSavingStatus(''), 2500);
                    } else if (res.error) {
                      setSavingError(res.error);
                    }
                  }}
                  title="Grant browser permission to use fonts installed on your PC when editing PDF text"
                  className="px-2 py-1 text-[11px] font-semibold rounded-md border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 whitespace-nowrap"
                >
                  {loadingSystemFonts ? 'Loading...' : '+ PC Fonts'}
                </button>
              )}
              <select
                value={Math.round(selectedAnn?.fontSize || activeFontSize)}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setActiveFontSize(val);
                  if (selectedAnn) {
                    commitAnnotations(
                      annotations.map((a) => (a.id === selectedAnn.id ? { ...a, fontSize: val } : a)),
                    );
                  }
                }}
                className="px-2 py-1 text-xs border border-slate-200 rounded-md bg-white tabular-nums"
              >
                {[7, 8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 24, 28, 36].map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}pt
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  const next = !(selectedAnn?.bold ?? activeBold);
                  setActiveBold(next);
                  if (selectedAnn) {
                    commitAnnotations(
                      annotations.map((a) => (a.id === selectedAnn.id ? { ...a, bold: next } : a)),
                    );
                  }
                }}
                className={`p-1.5 rounded border text-xs ${
                  (selectedAnn?.bold ?? activeBold)
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 text-slate-600'
                }`}
                title="Bold"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !(selectedAnn?.italic ?? activeItalic);
                  setActiveItalic(next);
                  if (selectedAnn) {
                    commitAnnotations(
                      annotations.map((a) => (a.id === selectedAnn.id ? { ...a, italic: next } : a)),
                    );
                  }
                }}
                className={`p-1.5 rounded border text-xs ${
                  (selectedAnn?.italic ?? activeItalic)
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 text-slate-600'
                }`}
                title="Italic"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !(selectedAnn?.underline ?? activeUnderline);
                  setActiveUnderline(next);
                  if (selectedAnn) {
                    commitAnnotations(
                      annotations.map((a) => (a.id === selectedAnn.id ? { ...a, underline: next } : a)),
                    );
                  }
                }}
                className={`p-1.5 rounded border text-xs ${
                  (selectedAnn?.underline ?? activeUnderline)
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 text-slate-600'
                }`}
                title="Underline"
              >
                <Underline className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {activeTool === 'shape' && (
            <div className="flex items-center gap-1 shrink-0">
              {(['box', 'line', 'check', 'cross'] as ShapeType[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setActiveShape(s)}
                  className={`px-2 py-1 text-xs font-medium rounded border capitalize ${
                    activeShape === s ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {activeTool === 'stamp' && (
            <select
              value={activeStamp}
              onChange={(e) => setActiveStamp(e.target.value as StampLabel)}
              className="px-2.5 py-1 text-xs font-medium border border-slate-200 rounded-md bg-white shrink-0"
            >
              <option value="APPROVED">APPROVED</option>
              <option value="CONFIDENTIAL">CONFIDENTIAL</option>
              <option value="DRAFT">DRAFT</option>
              <option value="SIGNED">SIGNED</option>
            </select>
          )}

          {(activeTool === 'addText' || activeTool === 'editText' || activeTool === 'draw' || activeTool === 'shape') && (
            <input
              type="color"
              value={selectedAnn?.color || activeColor}
              onChange={(e) => {
                const col = e.target.value;
                setActiveColor(col);
                if (selectedAnn) {
                  commitAnnotations(
                    annotations.map((a) => (a.id === selectedAnn.id ? { ...a, color: col } : a)),
                  );
                }
              }}
              title="Text / Stroke Color"
              className="w-7 h-7 rounded border border-slate-200 cursor-pointer p-0.5 bg-white shrink-0"
            />
          )}

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              title="Undo (Ctrl+Z)"
              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-35"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              title="Redo (Ctrl+Y)"
              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-35"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </div>

          {onUploadToDriveAndOpenOnline && (
            <button
              type="button"
              onClick={handleUploadToDriveClick}
              disabled={uploadingToDrive}
              title="Directly upload and open this PDF in 123pdfworld.com for full Editing, OCR, Organizing & Conversion"
              className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              {uploadingToDrive
                ? 'Opening in 123pdfworld.com...'
                : 'Open/Edit in 123pdfworld.com'}
              <ExternalLink className="w-3 h-3 opacity-90" />
            </button>
          )}
        </div>
        )
      ) : (
        !collapseTopMenus && !flipBookMode && (
        <div className="bg-white border-b border-slate-200 px-3 sm:px-5 py-2 flex items-center gap-2 overflow-x-auto w-full max-w-full min-w-0">
          <div className="flex items-center gap-1 shrink-0">
            {[
              { id: 'editText' as EditorTool, label: 'Edit Text & Images', icon: Edit3 },
              { id: 'translate' as EditorTool, label: 'Translate', icon: Languages },
              { id: 'addText' as EditorTool, label: 'Add Text', icon: Type },
              { id: 'select' as EditorTool, label: 'Select', icon: MousePointer },
              { id: 'whiteout' as EditorTool, label: 'Whiteout', icon: Eraser },
              { id: 'redact' as EditorTool, label: 'Redact', icon: EyeOff },
              { id: 'highlight' as EditorTool, label: 'Highlight', icon: Highlighter },
              { id: 'note' as EditorTool, label: 'Note', icon: MessageSquarePlus },
              { id: 'draw' as EditorTool, label: 'Draw', icon: Pencil },
              { id: 'shape' as EditorTool, label: 'Shapes', icon: Shapes },
              { id: 'stamp' as EditorTool, label: 'Stamp', icon: Stamp },
            ].map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => {
                    setActiveTool(tool.id);
                    if (tool.id === 'translate') {
                      setShowTranslateBar(true);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    activeTool === tool.id
                      ? tool.id === 'translate'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-blue-600 text-white'
                      : tool.id === 'translate'
                        ? 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100'
                        : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tool.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setPendingImageUrl(null);
                setActiveTool('image');
              }}
              title="Identify, Move, Resize, Rotate, Flip, Replace, Delete or Insert images"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                activeTool === 'image' ? 'bg-indigo-600 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <ImagePlus className="w-3.5 h-3.5" />
              Image
            </button>

            <button
              type="button"
              onClick={() => {
                setSigModalInitialMode('draw');
                setShowSigModal(true);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                activeTool === 'signature' ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              Sign / Cert
            </button>

            <button
              type="button"
              onClick={() => setShowLockModal(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg text-amber-800 hover:bg-amber-50 whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" />
              Lock
            </button>
          </div>

          <div className="h-5 w-px bg-slate-200 shrink-0" />

          {activeTool === 'highlight' && (
            <div className="flex items-center gap-1 px-2 py-1 bg-slate-100 rounded-lg border border-slate-200 shrink-0">
              {HIGHLIGHT_SWATCHES.map((sw) => (
                <button
                  key={sw.hex}
                  type="button"
                  title={`Highlight ${sw.label}`}
                  onClick={() => setHighlightColor(sw.hex)}
                  className={`w-4 h-4 rounded-full transition-transform ${
                    highlightColor === sw.hex ? 'ring-2 ring-slate-900 scale-110' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: sw.hex }}
                />
              ))}
            </div>
          )}

          {activeTool === 'image' && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white whitespace-nowrap"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                Insert New Image
              </button>
              <span className="text-[11px] text-slate-600 whitespace-nowrap">
                {pendingImageUrl
                  ? 'Click anywhere on the PDF to place your image'
                  : 'Click any highlighted image to Move, Rotate, Flip, Replace or Delete — or drag a box over any photo/logo to lift & edit it'}
              </span>
            </div>
          )}

          {/* Contextual Properties: AI Scan Text Detect + Engine + Language Pack */}
          {activeTool === 'editText' && (
            <div className="flex items-center gap-1.5 shrink-0">
              <AiScannerToggle
                engine={aiEngine}
                onChangeEngine={setAiEngine}
                userEmail={userEmail}
                googleConnected={googleConnected}
                isOnline={isOnline}
                onConnectGoogle={onConnectGoogle}
                compact
              />
              <select
                value={ocrLang}
                onChange={(e) => setOcrLang(e.target.value as typeof ocrLang)}
                aria-label="OCR language for scanned PDFs"
                title={
                  isOnline && !isReader
                    ? 'All Indian Languages (Offline & Online) + All World Languages (Online AI)'
                    : 'All Indian Languages + English (100% Offline)'
                }
                className="px-2 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 max-w-[185px]"
              >
                <optgroup label="Indian Languages (Offline & Online)">
                  {visibleOcrLangs.indian.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.shortLabel}
                    </option>
                  ))}
                </optgroup>
                {visibleOcrLangs.world.length > 0 && (
                  <optgroup label="World Languages (Online AI)">
                    {visibleOcrLangs.world.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.shortLabel}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
              <button
                type="button"
                onClick={handleDetectTextWithAi}
                disabled={detectingAiText}
                title={
                  aiEngine === 'google-account'
                    ? 'Run fast AI OCR under your logged-in Google account on this page'
                    : 'Run offline OCR on this page using selected language pack'
                }
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border rounded-lg whitespace-nowrap shrink-0 ${
                  aiEngine === 'google-account'
                    ? 'text-indigo-700 bg-indigo-50 border-indigo-200 hover:bg-indigo-100'
                    : 'text-blue-700 bg-blue-50 border-blue-200 hover:bg-blue-100'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {detectingAiText
                  ? 'Scanning page...'
                  : aiEngine === 'google-account'
                    ? 'Google AI Detect'
                    : 'AI Detect (Scans)'}
              </button>
              {identifiedEditorLangs.length > 0 && (
                <span className="hidden lg:inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 px-2 py-1 bg-slate-100 rounded-md whitespace-nowrap">
                  {identifiedEditorLangs.map((l) => l.nativeLabel).join(' · ')}
                </span>
              )}
            </div>
          )}

          {(activeTool === 'addText' ||
            activeTool === 'editText' ||
            selectedAnn?.kind === 'text' ||
            selectedAnn?.kind === 'editText') && (
            <div className="flex items-center gap-1.5 shrink-0">
              <select
                value={selectedAnn?.fontFamily || activeFontFamily}
                onChange={(e) => {
                  const val = e.target.value as 'Helvetica' | 'Times' | 'Courier';
                  setActiveFontFamily(val);
                  if (selectedAnn) {
                    commitAnnotations(
                      annotations.map((a) => (a.id === selectedAnn.id ? { ...a, fontFamily: val } : a)),
                    );
                  }
                }}
                className="px-2 py-1 text-xs border border-slate-200 rounded-md bg-white"
              >
                <option value="Helvetica">Sans (Helvetica)</option>
                <option value="Times">Serif (Times)</option>
                <option value="Courier">Mono (Courier)</option>
              </select>
              <select
                value={Math.round(selectedAnn?.fontSize || activeFontSize)}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setActiveFontSize(val);
                  if (selectedAnn) {
                    commitAnnotations(
                      annotations.map((a) => (a.id === selectedAnn.id ? { ...a, fontSize: val } : a)),
                    );
                  }
                }}
                className="px-2 py-1 text-xs border border-slate-200 rounded-md bg-white tabular-nums"
              >
                {[7, 8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 24, 28, 36, 48].map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}pt
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  const next = !(selectedAnn?.bold ?? activeBold);
                  setActiveBold(next);
                  if (selectedAnn) {
                    commitAnnotations(
                      annotations.map((a) => (a.id === selectedAnn.id ? { ...a, bold: next } : a)),
                    );
                  }
                }}
                className={`p-1.5 rounded border text-xs ${
                  (selectedAnn?.bold ?? activeBold)
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 text-slate-600'
                }`}
                title="Bold"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !(selectedAnn?.italic ?? activeItalic);
                  setActiveItalic(next);
                  if (selectedAnn) {
                    commitAnnotations(
                      annotations.map((a) => (a.id === selectedAnn.id ? { ...a, italic: next } : a)),
                    );
                  }
                }}
                className={`p-1.5 rounded border text-xs ${
                  (selectedAnn?.italic ?? activeItalic)
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 text-slate-600'
                }`}
                title="Italic"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !(selectedAnn?.underline ?? activeUnderline);
                  setActiveUnderline(next);
                  if (selectedAnn) {
                    commitAnnotations(
                      annotations.map((a) => (a.id === selectedAnn.id ? { ...a, underline: next } : a)),
                    );
                  }
                }}
                className={`p-1.5 rounded border text-xs ${
                  (selectedAnn?.underline ?? activeUnderline)
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 text-slate-600'
                }`}
                title="Underline"
              >
                <Underline className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {activeTool === 'shape' && (
            <div className="flex items-center gap-1 shrink-0">
              {(['box', 'line', 'check', 'cross'] as ShapeType[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setActiveShape(s)}
                  className={`px-2 py-1 text-xs font-medium rounded border capitalize ${
                    activeShape === s ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {activeTool === 'stamp' && (
            <select
              value={activeStamp}
              onChange={(e) => setActiveStamp(e.target.value as StampLabel)}
              className="px-2.5 py-1 text-xs font-medium border border-slate-200 rounded-md bg-white shrink-0"
            >
              <option value="APPROVED">APPROVED</option>
              <option value="CONFIDENTIAL">CONFIDENTIAL</option>
              <option value="DRAFT">DRAFT</option>
              <option value="SIGNED">SIGNED</option>
            </select>
          )}

          {(activeTool === 'addText' || activeTool === 'editText' || activeTool === 'draw' || activeTool === 'shape') && (
            <input
              type="color"
              value={selectedAnn?.color || activeColor}
              onChange={(e) => {
                const col = e.target.value;
                setActiveColor(col);
                if (selectedAnn) {
                  commitAnnotations(
                    annotations.map((a) => (a.id === selectedAnn.id ? { ...a, color: col } : a)),
                  );
                }
              }}
              title="Text / Stroke Color"
              className="w-7 h-7 rounded border border-slate-200 cursor-pointer p-0.5 bg-white shrink-0"
            />
          )}

          {/* Undo / Redo */}
          <div className="ml-auto flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              title="Undo (Ctrl+Z)"
              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-35"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              title="Redo (Ctrl+Y)"
              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-35"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </div>
        </div>
        )
      )}

      {/* Interactive Fillable PDF Form Bar (Auto-appears whenever PDF has AcroForm fields — Works 100% Offline) */}
      {acroFieldStats.totalFields > 0 && !flipBookMode && !isReadingAloud && (
        <div className="shrink-0 bg-blue-50/90 border-b border-blue-200 px-2 sm:px-5 py-1.5 flex items-center gap-2 overflow-x-auto text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-blue-950 whitespace-nowrap shrink-0">
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            Fillable Form
            <span className="px-1.5 py-0.5 rounded bg-white border border-blue-200 text-[11px] font-mono tabular-nums text-blue-800">
              {acroFieldStats.filledCount}/{acroFieldStats.totalFields}
            </span>
          </span>

          {activeTool !== 'select' && (
            <button
              type="button"
              onClick={() => setActiveTool('select')}
              className="px-2 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[11px] whitespace-nowrap shrink-0"
            >
              Click to Fill Fields
            </button>
          )}

          <div className="h-4 w-px bg-blue-200 shrink-0" />

          {/* Live Text Format Controls for Fillable Text & Descriptive Boxes */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-medium text-blue-900/80 whitespace-nowrap">Box Text:</span>
            <select
              value={acroTextFormat.fontFamily || 'Helvetica'}
              onChange={(e) => {
                setAcroUseCustomFormat(true);
                setAcroTextFormat((prev) => ({
                  ...prev,
                  fontFamily: e.target.value as AcroFormFontFamily,
                }));
              }}
              aria-label="Form text font family"
              title="Font family for text & descriptive boxes"
              className="px-2 py-1 text-[11px] font-medium rounded border border-blue-200 bg-white text-slate-800"
            >
              <option value="Helvetica">Helvetica</option>
              <option value="Helvetica-Bold">Helvetica Bold</option>
              <option value="Times-Roman">Times New Roman</option>
              <option value="Times-Bold">Times Bold</option>
              <option value="Courier">Courier Mono</option>
              <option value="Courier-Bold">Courier Bold</option>
            </select>

            <select
              value={acroTextFormat.fontSize ?? 10}
              onChange={(e) => {
                setAcroUseCustomFormat(true);
                setAcroTextFormat((prev) => ({
                  ...prev,
                  fontSize: Number(e.target.value),
                }));
              }}
              aria-label="Form text font size"
              title="Font size (pt) for text & descriptive boxes"
              className="px-1.5 py-1 text-[11px] font-semibold tabular-nums rounded border border-blue-200 bg-white text-slate-800"
            >
              {[7, 8, 9, 10, 11, 12, 13, 14, 16, 18, 20].map((sz) => (
                <option key={sz} value={sz}>
                  {sz}pt
                </option>
              ))}
            </select>

            <input
              type="color"
              value={acroTextFormat.textColorHex || '#0f172a'}
              onChange={(e) => {
                setAcroUseCustomFormat(true);
                setAcroTextFormat((prev) => ({
                  ...prev,
                  textColorHex: e.target.value,
                }));
              }}
              title="Form text color"
              className="w-6 h-6 rounded border border-blue-200 cursor-pointer p-0.5 bg-white shrink-0"
            />

            <div className="hidden md:flex items-center gap-0.5">
              {['#0f172a', '#1e3a8a', '#1d4ed8', '#b91c1c', '#047857'].map((hex) => (
                <button
                  key={hex}
                  type="button"
                  title={`Ink ${hex}`}
                  onClick={() => {
                    setAcroUseCustomFormat(true);
                    setAcroTextFormat((prev) => ({ ...prev, textColorHex: hex }));
                  }}
                  className={`w-3.5 h-3.5 rounded-full border ${
                    (acroTextFormat.textColorHex || '#0f172a') === hex
                      ? 'ring-2 ring-blue-600 border-white scale-110'
                      : 'border-slate-300'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>

            <div className="flex items-center rounded border border-blue-200 bg-white overflow-hidden">
              {(['left', 'center', 'right'] as AcroFormTextAlign[]).map((al) => (
                <button
                  key={al}
                  type="button"
                  onClick={() => {
                    setAcroUseCustomFormat(true);
                    setAcroTextFormat((prev) => ({ ...prev, textAlign: al }));
                  }}
                  title={`Align ${al}`}
                  className={`px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                    (acroTextFormat.textAlign || 'left') === al
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:bg-blue-50'
                  }`}
                >
                  {al[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="h-4 w-px bg-blue-200 shrink-0" />

          {/* Built-in Offline Indic Phonetic Typing Selector for Text & Description Boxes */}
          <div className="flex items-center gap-1 shrink-0">
            <span className="text-[11px] font-medium text-indigo-900/80 whitespace-nowrap">Indic Typing:</span>
            <select
              value={acroIndicLang}
              onChange={(e) => {
                const nextLang = e.target.value as IndicPhoneticLang;
                setAcroIndicLang(nextLang);
                try {
                  window.localStorage.setItem('docflow_indic_phonetic_lang_v1', nextLang);
                } catch {
                  // ignore storage errors
                }
              }}
              aria-label="Indic phonetic typing language"
              title="Type phonetically in English letters (e.g. namaskaram + Space) to enter Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, Gujarati or Marathi directly inside text & description boxes"
              className={`px-2 py-1 text-[11px] font-semibold rounded border transition-colors ${
                acroIndicLang !== 'off'
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                  : 'border-blue-200 bg-white text-slate-700'
              }`}
            >
              {INDIC_PHONETIC_LANGS.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.code === 'off' ? 'English (Standard)' : `${lang.label} (${lang.nativeLabel})`}
                </option>
              ))}
            </select>
          </div>

          <div className="h-4 w-px bg-blue-200 shrink-0" />

          <label className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-950 cursor-pointer whitespace-nowrap shrink-0">
            <input
              type="checkbox"
              checked={acroHighlightFields}
              onChange={(e) => setAcroHighlightFields(e.target.checked)}
              className="rounded border-blue-300 text-blue-600"
            />
            Highlight Fields
          </label>

          <label
            className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-950 cursor-pointer whitespace-nowrap shrink-0"
            title="Lock filled answers permanently as static PDF text on save (leave unchecked to keep editable)"
          >
            <input
              type="checkbox"
              checked={acroFlattenOnSave}
              onChange={(e) => setAcroFlattenOnSave(e.target.checked)}
              className="rounded border-blue-300 text-blue-600"
            />
            Flatten on Save
          </label>

          <button
            type="button"
            onClick={handleClearAllAcroFields}
            className="px-2 py-1 rounded border border-blue-200 bg-white hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-slate-700 text-[11px] font-medium whitespace-nowrap shrink-0"
          >
            Clear Form
          </button>

          {timedSessionConfig && (timedSessionConfig.requireStartButton || timedSessionConfig.lockedAfterExpiry) ? (
            <div className="ml-auto flex items-center gap-1.5 shrink-0">
              {timedSessionPhase === 'running' && (
                <>
                  <button
                    type="button"
                    onClick={handleSaveTimedFormDraft}
                    disabled={timedFinishSaving}
                    title="Save progress & remaining time without stopping the timer or locking core fields"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-blue-300 bg-white hover:bg-blue-50 text-blue-800 text-[11px] font-semibold whitespace-nowrap shrink-0 shadow-2xs"
                  >
                    <Save className="w-3 h-3" />
                    Save Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFinishConfirmModal(true)}
                    disabled={timedFinishSaving}
                    title="Finalize form, stop timer, and lock core fields (with confirmation)"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold whitespace-nowrap shrink-0 shadow-2xs"
                  >
                    <Lock className="w-3 h-3" />
                    Save &amp; Finish
                  </button>
                </>
              )}
              {timedSessionPhase === 'idle' && (
                <button
                  type="button"
                  onClick={handleSaveTimedFormDraft}
                  title="Save non-core field progress while keeping Start gate active"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-blue-300 bg-white hover:bg-blue-50 text-blue-800 text-[11px] font-semibold whitespace-nowrap shrink-0 shadow-2xs"
                >
                  <Save className="w-3 h-3" />
                  Save Draft
                </button>
              )}
              {(timedSessionPhase === 'locked_expired' || timedSessionPhase === 'completed_saved') && (
                <button
                  type="button"
                  onClick={handleSaveDirectNative}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold whitespace-nowrap shrink-0 shadow-2xs"
                >
                  <Save className="w-3 h-3" />
                  {(timedSessionConfig.nonCoreFieldNames?.length || 0) > 0
                    ? 'Save Non-Core Fields'
                    : 'Save Locked Copy'}
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSaveDirectNative}
              className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold whitespace-nowrap shrink-0 shadow-2xs"
            >
              <Save className="w-3 h-3" />
              Save Filled PDF
            </button>
          )}
        </div>
      )}

      {/* Frozen Optional Start-Button Gate & Live Countdown Timer Banner (Web & Standalone Readers) */}
      {timedSessionConfig && (timedSessionConfig.requireStartButton || timedSessionConfig.lockedAfterExpiry) && (() => {
        const formatClock = (totalSec: number) => {
          const s = Math.max(0, Math.floor(totalSec));
          const h = Math.floor(s / 3600);
          const m = Math.floor((s % 3600) / 60);
          const sec = s % 60;
          const mm = String(m).padStart(2, '0');
          const ss = String(sec).padStart(2, '0');
          return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
        };
        const fixedTotalSec = timedSessionConfig.enableTimer ? timedInitialDurationSec : 0;
        const originalDurationSec =
          timedSessionConfig.enableTimer && timedSessionConfig.durationMinutes > 0
            ? Math.round(timedSessionConfig.durationMinutes * 60)
            : 0;
        const remainingSec = fixedTotalSec > 0 ? Math.max(0, fixedTotalSec - timedElapsedSec) : 0;
        const pctLeft =
          originalDurationSec > 0
            ? Math.max(0, Math.min(100, (remainingSec / originalDurationSec) * 100))
            : fixedTotalSec > 0
              ? Math.max(0, Math.min(100, (remainingSec / fixedTotalSec) * 100))
              : 100;
        const totalElapsedSoFar = timedBaseElapsedSec + timedElapsedSec;
        const isResumedDraft =
          timedBaseElapsedSec > 0 ||
          (fixedTotalSec > 0 && originalDurationSec > 0 && fixedTotalSec < originalDurationSec);
        const isCritical = fixedTotalSec > 0 && timedSessionPhase === 'running' && remainingSec <= 60;
        const isWarning = fixedTotalSec > 0 && timedSessionPhase === 'running' && remainingSec > 60 && remainingSec <= 300;
        const nonCoreList = timedSessionConfig.nonCoreFieldNames || [];

        return (
          <div
            className={`shrink-0 border-b px-4 py-2 text-xs transition-colors ${
              timedSessionPhase === 'locked_expired'
                ? 'bg-rose-50 border-rose-200 text-rose-950'
                : timedSessionPhase === 'completed_saved'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : isCritical
                    ? 'bg-rose-600 border-rose-700 text-white'
                    : isWarning
                      ? 'bg-amber-50 border-amber-300 text-amber-950'
                      : timedSessionPhase === 'running'
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-950'
                        : isResumedDraft
                          ? 'bg-blue-50 border-blue-200 text-blue-950'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-950'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {timedSessionPhase === 'idle' && (
                <>
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span
                      className={`inline-flex items-center gap-1.5 font-bold ${
                        isResumedDraft ? 'text-blue-900' : 'text-emerald-900'
                      }`}
                    >
                      <Lock
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isResumedDraft ? 'text-blue-700' : 'text-emerald-700'
                        }`}
                      />
                      {isResumedDraft
                        ? 'Form paused — fields are locked until you click Continue (on the PDF or here)'
                        : 'Core fields are locked until you click Start (on the PDF or here)'}
                    </span>
                    {timedSessionConfig.enableTimer && (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white font-semibold tabular-nums text-[11px] border ${
                          isResumedDraft
                            ? 'border-blue-300 text-blue-900'
                            : 'border-emerald-300 text-emerald-900'
                        }`}
                      >
                        <Clock
                          className={`w-3 h-3 ${isResumedDraft ? 'text-blue-700' : 'text-emerald-700'}`}
                        />
                        {isResumedDraft
                          ? fixedTotalSec > 0
                            ? `Paused: ${formatClock(fixedTotalSec)} left (${formatClock(timedBaseElapsedSec)} lapsed)`
                            : `Paused: ${formatClock(timedBaseElapsedSec)} lapsed`
                          : fixedTotalSec > 0
                            ? `Fixed Time: ${timedSessionConfig.durationMinutes} min${
                                timedSessionConfig.autoSaveAndLockOnExpiry !== false ? ' (auto-save & lock)' : ''
                              }`
                            : 'Timer starts on Start'}
                      </span>
                    )}
                    {nonCoreList.length > 0 && (
                      <span
                        className={`text-[11px] ${
                          isResumedDraft ? 'text-blue-800/90' : 'text-emerald-800/90'
                        }`}
                      >
                        Editable anytime: {nonCoreList.slice(0, 4).join(', ')}
                        {nonCoreList.length > 4 ? ` +${nonCoreList.length - 4} more` : ''}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleStartTimedSession}
                    className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-white font-bold text-xs shadow-sm transition cursor-pointer shrink-0 ${
                      isResumedDraft
                        ? 'bg-blue-600 hover:bg-blue-700'
                        : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    {isResumedDraft
                      ? 'Continue'
                      : timedSessionConfig.startButtonLabel || 'Start Filling'}
                  </button>
                </>
              )}

              {timedSessionPhase === 'running' && (
                <>
                  <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                    <span
                      className={`inline-flex items-center gap-1.5 font-bold ${
                        isCritical ? 'text-white' : isWarning ? 'text-amber-900' : 'text-indigo-900'
                      }`}
                    >
                      <Unlock className="w-3.5 h-3.5 shrink-0" />
                      Form Active — All fields unlocked
                    </span>
                    {timedSessionConfig.enableTimer && (
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-mono font-bold text-xs tabular-nums ${
                          isCritical
                            ? 'bg-white text-rose-700 animate-pulse'
                            : isWarning
                              ? 'bg-amber-200 text-amber-950'
                              : 'bg-indigo-600 text-white'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        {fixedTotalSec > 0
                          ? `${formatClock(remainingSec)} remaining`
                          : `${formatClock(totalElapsedSoFar)} elapsed`}
                      </span>
                    )}
                    {fixedTotalSec > 0 && timedSessionConfig.autoSaveAndLockOnExpiry !== false && (
                      <span className={`text-[11px] ${isCritical ? 'text-rose-100' : 'text-slate-600'}`}>
                        Auto-saves &amp; locks core fields at 00:00
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleSaveTimedFormDraft}
                      disabled={timedFinishSaving}
                      title="Save progress now without stopping the timer or locking core fields"
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-semibold text-xs border shadow-2xs transition cursor-pointer ${
                        isCritical
                          ? 'bg-rose-700/80 border-rose-300 text-white hover:bg-rose-800'
                          : 'bg-white border-indigo-300 text-indigo-800 hover:bg-indigo-100'
                      }`}
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowFinishConfirmModal(true)}
                      disabled={timedFinishSaving}
                      title="Submit & permanently lock core fields (confirmation popup)"
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-bold text-xs shadow-sm transition cursor-pointer ${
                        isCritical
                          ? 'bg-white text-rose-700 hover:bg-rose-50'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5" />
                      {timedFinishSaving ? 'Locking...' : 'Save & Finish'}
                    </button>
                  </div>
                </>
              )}

              {timedSessionPhase === 'locked_expired' && (
                <>
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="inline-flex items-center gap-1.5 font-bold text-rose-900">
                      <Lock className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                      {timedAutoSaving
                        ? 'Time Up — Auto-saving & locking core answers...'
                        : 'Time Up — Core Answers Auto-Saved & Locked'}
                    </span>
                    {nonCoreList.length > 0 ? (
                      <span className="text-[11px] text-rose-800">
                        Non-core fields remain editable: <strong>{nonCoreList.slice(0, 5).join(', ')}</strong>
                        {nonCoreList.length > 5 ? ` +${nonCoreList.length - 5} more` : ''}
                      </span>
                    ) : (
                      <span className="text-[11px] text-rose-800">All fillable fields are locked.</span>
                    )}
                  </div>
                  {nonCoreList.length > 0 && !timedAutoSaving && (
                    <button
                      type="button"
                      onClick={handleSaveDirectNative}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-semibold text-xs shrink-0"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save Non-Core Fields
                    </button>
                  )}
                </>
              )}

              {timedSessionPhase === 'completed_saved' && (
                <>
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="inline-flex items-center gap-1.5 font-bold text-emerald-900">
                      <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      Saved &amp; Finished — Core fields locked
                    </span>
                    {timedSessionConfig.enableTimer && totalElapsedSoFar > 0 && (
                      <span className="text-[11px] text-emerald-800 tabular-nums">
                        Time taken: {formatClock(totalElapsedSoFar)}
                      </span>
                    )}
                    {nonCoreList.length > 0 ? (
                      <span className="text-[11px] text-emerald-800">
                        Non-core fields still editable: <strong>{nonCoreList.slice(0, 5).join(', ')}</strong>
                        {nonCoreList.length > 5 ? ` +${nonCoreList.length - 5} more` : ''}
                      </span>
                    ) : (
                      <span className="text-[11px] text-emerald-800">All fillable fields are locked.</span>
                    )}
                  </div>
                  {nonCoreList.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSaveDirectNative}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs shrink-0"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save Non-Core Fields
                    </button>
                  )}
                </>
              )}
            </div>

            {timedSessionPhase === 'running' && fixedTotalSec > 0 && (
              <div className="mt-1.5 h-1 w-full rounded-full bg-black/10 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    isCritical ? 'bg-white' : isWarning ? 'bg-amber-500' : 'bg-indigo-600'
                  }`}
                  style={{ width: `${pctLeft}%` }}
                />
              </div>
            )}
          </div>
        );
      })()}

      {/* Embedded Digital Signatures Verification Drawer */}
      {showSigDetails && detectedSignatures.length > 0 && (
        <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-2.5 text-xs text-emerald-950 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              Embedded PDF Digital Certificate Signatures ({detectedSignatures.length})
            </span>
            <button
              type="button"
              onClick={() => setShowSigDetails(false)}
              className="text-emerald-700 hover:underline font-medium"
            >
              Hide
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {detectedSignatures.map((sig, idx) => (
              <div
                key={`${sig.signerName}_${idx}`}
                className="bg-white/90 border border-emerald-200 rounded-lg px-3 py-2 space-y-0.5"
              >
                <div className="font-semibold text-slate-900 flex items-center justify-between gap-2">
                  <span>{sig.signerName}</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    {sig.byteRangeValid ? 'ByteRange Intact' : 'Modified'}
                  </span>
                </div>
                {sig.reason && <div className="text-slate-600">Reason: {sig.reason}</div>}
                {sig.location && <div className="text-slate-600">Location: {sig.location}</div>}
                {sig.signedDate && <div className="text-slate-500 font-mono text-[11px]">{sig.signedDate}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Post-Submission OMR Auto-Evaluation Banner (STRICTLY hidden until candidate saves/submits!) */}
      {omrKeyInfo?.hasKey && (omrKeyInfo.isSubmitted || omrSubmittedThisSession) && (
        <div className="bg-emerald-50 border-b border-emerald-200 px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950">
          <span className="inline-flex items-center gap-2 font-medium min-w-0">
            <Award className="w-4 h-4 text-emerald-700 shrink-0" />
            <span className="truncate">
              {omrKeyInfo.evaluationMode === 'evaluator-password'
                ? `OMR Sheet Submitted (${omrKeyInfo.totalQuestions} keyed questions) — Evaluator password required to grade.`
                : `OMR Sheet Submitted (${omrKeyInfo.totalQuestions} keyed questions) — Instant scorecard ready.`}
            </span>
          </span>
          <button
            type="button"
            onClick={async () => {
              if (!omrKeyInfo.rawEnvelope) return;
              if (omrKeyInfo.evaluationMode === 'evaluator-password') {
                setOmrScoreReport(null);
                setShowOmrScorecard(true);
              } else {
                const report = await evaluateOmrCandidateValues({
                  rawEnvelope: omrKeyInfo.rawEnvelope,
                  candidateValues: acroFormValues,
                  candidateName:
                    typeof acroFormValues.Candidate_Name === 'string'
                      ? acroFormValues.Candidate_Name
                      : undefined,
                  rollNumber:
                    typeof acroFormValues.Roll_ID_Number === 'string'
                      ? acroFormValues.Roll_ID_Number
                      : undefined,
                  fileName: docItem?.title,
                });
                setOmrScoreReport(report);
                setShowOmrScorecard(true);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs shrink-0 shadow-xs"
          >
            {omrKeyInfo.evaluationMode === 'evaluator-password' ? (
              <Lock className="w-3.5 h-3.5" />
            ) : (
              <Check className="w-3.5 h-3.5" />
            )}
            {omrKeyInfo.evaluationMode === 'evaluator-password' ? 'Evaluate OMR' : 'View Score'}
          </button>
        </div>
      )}

      {/* Pending Certificate Digital Signature Banner (Supports Multi-DSC Incremental Queue!) */}
      {(pendingCertRequest || pendingCertQueue.length > 0) && (
        <div className="bg-indigo-50 border-b border-indigo-200 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-indigo-950">
          <span className="inline-flex items-center gap-2 font-medium">
            <Award className="w-4 h-4 text-indigo-600 shrink-0" />
            {pendingCertQueue.length > 1
              ? `${pendingCertQueue.length} Digital Certificates queued for incremental signing (${pendingCertQueue.map((c) => c.targetFieldName || c.identity.commonName).join(', ')}). Click Save or Download PDF to embed all PKCS#7 signatures sequentially.`
              : pendingCertRequest && certPlacedPage === null
                ? `Click anywhere on a PDF page to place your "${pendingCertRequest.identity.commonName}" certificate seal.`
                : pendingCertRequest?.targetFieldName
                  ? `Digital Certificate "${pendingCertRequest.identity.commonName}" attached to "${pendingCertRequest.targetFieldName}" on Page ${certPlacedPage} (Incremental Update Ready). Click another DSC box to add a co-signer, or Save/Download PDF.`
                  : `Certificate seal placed on Page ${certPlacedPage}. Click Save Local, Download PDF, or Upload to Drive to embed the PKCS#7 digital signature.`}
          </span>
          <button
            type="button"
            onClick={() => {
              const targetNames = new Set<string>();
              if (pendingCertRequest?.targetFieldName) targetNames.add(pendingCertRequest.targetFieldName);
              for (const item of pendingCertQueue) {
                if (item.targetFieldName) targetNames.add(item.targetFieldName);
              }
              if (targetNames.size > 0) {
                setAcroSignatureStamps((prev) => {
                  const next = { ...prev };
                  targetNames.forEach((tn) => {
                    delete next[tn];
                  });
                  return next;
                });
              }
              setPendingCertRequest(null);
              setPendingCertQueue([]);
              setCertPlacedPage(null);
              setPendingImageUrl(null);
              setActiveTool(isReader ? 'select' : 'editText');
            }}
            className="text-indigo-700 hover:underline font-semibold"
          >
            Cancel Certificate{pendingCertQueue.length > 1 ? 's' : ''}
          </button>
        </div>
      )}

      {/* Contextual Sejda Hint Banner when scanned or legacy print-press page needs AI Unicode recognition */}
      {!isReader && activeTool === 'editText' && !currentPageHasRegions && !activeEditingAnn && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-1.5 flex items-center justify-between gap-3 text-xs text-amber-900">
          <span>
            {currentPageIsLegacyPrintPress
              ? `Legacy print-press font detected on Page ${currentPage} (non-Unicode glyph encoding). Click "Convert Print-Press Text" or tap any highlighted line to edit in clean Unicode while preserving columns, fonts & backgrounds.`
              : 'Scanned or image-based page detected. Recognize text in any language (all 22 Indian languages offline + all world languages online) to edit in place.'}
          </span>
          <button
            type="button"
            onClick={handleDetectTextWithAi}
            disabled={detectingAiText}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-amber-600 hover:bg-amber-700 text-white rounded-md whitespace-nowrap"
          >
            <Sparkles className="w-3 h-3" />
            {detectingAiText
              ? currentPageIsLegacyPrintPress
                ? 'Converting...'
                : 'Recognizing...'
              : currentPageIsLegacyPrintPress
                ? 'Convert Print-Press Text'
                : 'Recognize Text (All Languages)'}
          </button>
        </div>
      )}

      {/* Mobile/Android Compact Formatting Toolbar (typing happens directly on the document — no separate input box) */}
      {activeEditingAnn && activeEditingAnn.kind === 'editText' && (
        <div
          onMouseDown={(e) => e.preventDefault()}
          className="bg-slate-900 text-white px-3 py-1.5 border-b border-slate-800 flex items-center justify-between gap-2 sm:hidden"
        >
          <div className="flex items-center gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() =>
                commitAnnotations(
                  annotations.map((a) =>
                    a.id === activeEditingAnn.id
                      ? { ...a, fontSize: Math.max(6, Math.round(((a.fontSize || 12) - 0.5) * 2) / 2) }
                      : a,
                  ),
                )
              }
              title="Decrease font size"
              className="p-1.5 rounded-lg bg-slate-800 text-slate-200"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono tabular-nums px-1 text-slate-200">
              {activeEditingAnn.fontSize || 12}pt
            </span>
            <button
              type="button"
              onClick={() =>
                commitAnnotations(
                  annotations.map((a) =>
                    a.id === activeEditingAnn.id
                      ? { ...a, fontSize: Math.min(72, Math.round(((a.fontSize || 12) + 0.5) * 2) / 2) }
                      : a,
                  ),
                )
              }
              title="Increase font size"
              className="p-1.5 rounded-lg bg-slate-800 text-slate-200"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                commitAnnotations(
                  annotations.map((a) => (a.id === activeEditingAnn.id ? { ...a, bold: !a.bold } : a)),
                )
              }
              title="Bold"
              className={`p-1.5 rounded-lg ${activeEditingAnn.bold ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'}`}
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                commitAnnotations(
                  annotations.map((a) => (a.id === activeEditingAnn.id ? { ...a, italic: !a.italic } : a)),
                )
              }
              title="Italic"
              className={`p-1.5 rounded-lg ${activeEditingAnn.italic ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'}`}
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                commitAnnotations(
                  annotations.map((a) =>
                    a.id === activeEditingAnn.id ? { ...a, underline: !a.underline } : a,
                  ),
                )
              }
              title="Underline"
              className={`p-1.5 rounded-lg ${activeEditingAnn.underline ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'}`}
            >
              <Underline className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                commitAnnotations(annotations.filter((a) => a.id !== activeEditingAnn.id));
                setSelectedAnnId(null);
                setEditingAnnId(null);
              }}
              title="Revert to original"
              className="p-1.5 rounded-lg bg-slate-800 text-slate-300"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                commitAnnotations(
                  annotations.map((a) => (a.id === activeEditingAnn.id ? { ...a, text: '' } : a)),
                );
                setEditingAnnId(null);
              }}
              title="Erase text"
              className="p-1.5 rounded-lg bg-slate-800 text-red-400"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleFinishEditAnn(activeEditingAnn)}
              title="Done"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold"
            >
              <Check className="w-3.5 h-3.5" />
              Done
            </button>
          </div>
        </div>
      )}

      {/* Main Viewport: Collapsible Multi-Tab Side Panel + Continuous Scrolling Canvas */}
      <div className="flex-1 flex min-h-0 min-w-0 w-full max-w-full overflow-hidden">
        {showThumbs && (
          <aside className="w-48 sm:w-56 bg-white border-r border-slate-200 flex flex-col shrink-0">
            {/* Side Panel Header with Tabs + Hide Button */}
            <div className="px-2 py-2 border-b border-slate-200 flex items-center justify-between gap-1 bg-slate-50/80 shrink-0">
              <div className="flex items-center gap-0.5 bg-slate-200/70 p-0.5 rounded-lg">
                <button
                  type="button"
                  onClick={() => setSidebarTab('pages')}
                  className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                    sidebarTab === 'pages' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pages
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarTab('outline')}
                  className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                    sidebarTab === 'outline' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Outline
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarTab('notes')}
                  className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                    sidebarTab === 'notes' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Notes{annotations.length > 0 ? ` (${annotations.length})` : ''}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowThumbs(false)}
                title="Hide side panel"
                aria-label="Hide side panel"
                className="p-1 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Tab 1: Page Thumbnails */}
            {sidebarTab === 'pages' && (
              <div className="flex-1 overflow-y-auto p-3 space-y-3">
                {Array.from({ length: numPages }, (_, i) => i + 1).map((p) => {
                  const rotDeg = pageRotations[p] || 0;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => scrollToPage(p)}
                      className={`w-full rounded-lg p-1.5 border text-left transition-colors ${
                        currentPage === p
                          ? 'border-blue-600 bg-blue-50/70'
                          : 'border-slate-200 hover:border-slate-300 bg-slate-50'
                      }`}
                    >
                      <div className="aspect-[3/4] bg-white rounded overflow-hidden flex items-center justify-center mb-1 border border-slate-100">
                        {thumbs[p] ? (
                          <img
                            src={thumbs[p]}
                            alt={`Page ${p}`}
                            style={rotDeg ? { transform: `rotate(${rotDeg}deg)` } : undefined}
                            className="w-full h-full object-contain transition-transform"
                          />
                        ) : (
                          <span className="text-xs text-slate-400 font-mono">{p}</span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-center text-slate-600 flex items-center justify-center gap-1">
                        <span>Page {p}</span>
                        {rotDeg !== 0 && (
                          <span className="text-[10px] px-1 rounded bg-blue-100 text-blue-700">{rotDeg}°</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Tab 2: Personal Page Bookmarks + Embedded PDF Outline */}
            {sidebarTab === 'outline' && (
              <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
                {/* Acrobat Reader Pro Personal Bookmarks */}
                <div className="space-y-1.5 pb-2.5 border-b border-slate-200">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-1">
                    My Bookmarks ({userBookmarks.length})
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={newBookmarkLabel}
                      onChange={(e) => setNewBookmarkLabel(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAddCurrentPageBookmark();
                      }}
                      placeholder={`Label p.${currentPage}...`}
                      className="flex-1 min-w-0 px-2 py-1 text-[11px] rounded-md border border-slate-200 bg-white outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddCurrentPageBookmark}
                      title={`Bookmark Page ${currentPage}`}
                      className="px-2 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold shrink-0"
                    >
                      + Add
                    </button>
                  </div>
                  {userBookmarks.length > 0 && (
                    <div className="space-y-1 pt-1">
                      {userBookmarks.map((bm) => (
                        <div
                          key={bm.id}
                          className="flex items-center justify-between gap-1 px-2 py-1 rounded-lg bg-blue-50/70 hover:bg-blue-100/70 text-xs text-slate-800"
                        >
                          <button
                            type="button"
                            onClick={() => scrollToPage(bm.pageNumber)}
                            className="flex-1 min-w-0 text-left flex items-center gap-1.5"
                          >
                            <Bookmark className="w-3 h-3 text-blue-600 shrink-0" />
                            <span className="truncate font-medium">{bm.label}</span>
                            <span className="text-[10px] font-mono text-slate-500 ml-auto shrink-0">
                              p.{bm.pageNumber}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUserBookmark(bm.id)}
                            title="Remove bookmark"
                            className="p-0.5 text-slate-400 hover:text-red-600 shrink-0"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Embedded PDF Table of Contents / Outline */}
                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-1">
                    Document Outline
                  </div>
                  {outlineItems.length === 0 ? (
                    <div className="text-center py-5 px-3 text-xs text-slate-500 space-y-1.5">
                      <Bookmark className="w-4 h-4 mx-auto text-slate-300" />
                      <p>No embedded table of contents in this PDF.</p>
                    </div>
                  ) : (
                    outlineItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        disabled={!item.pageNumber}
                        onClick={() => {
                          if (item.pageNumber) scrollToPage(item.pageNumber);
                        }}
                        style={{ paddingLeft: `${8 + item.level * 12}px` }}
                        className="w-full pr-2 py-1.5 rounded-lg text-left text-xs text-slate-700 hover:bg-blue-50 hover:text-blue-700 flex items-center justify-between gap-2 disabled:opacity-50"
                      >
                        <span className="truncate">{item.title}</span>
                        {item.pageNumber && (
                          <span className="text-[10px] font-mono text-slate-400 shrink-0">
                            p.{item.pageNumber}
                          </span>
                        )}
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Tab 3: Annotations, Sticky Notes, Highlights & Signatures List */}
            {sidebarTab === 'notes' && (
              <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
                {annotations.length === 0 ? (
                  <div className="text-center py-8 px-3 text-xs text-slate-500 space-y-2">
                    <MessageSquarePlus className="w-5 h-5 mx-auto text-slate-300" />
                    <p>No highlights, notes, or signatures added yet.</p>
                  </div>
                ) : (
                  annotations.map((ann, annIdx) => (
                    <div
                      key={`${ann.id}_${annIdx}`}
                      onClick={() => {
                        scrollToPage(ann.pageNumber);
                        setSelectedAnnId(ann.id);
                      }}
                      className={`p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                        selectedAnnId === ann.id
                          ? 'border-blue-600 bg-blue-50/70'
                          : 'border-slate-200 hover:border-slate-300 bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className="font-semibold capitalize text-slate-800">
                          {ann.kind === 'whiteout' && ann.bgColor === '#000000'
                            ? 'Redaction'
                            : ann.kind === 'note'
                              ? 'Sticky Note'
                              : ann.kind}
                        </span>
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] font-mono text-slate-500">p.{ann.pageNumber}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteAnnotation(ann.id);
                            }}
                            title="Delete item"
                            className="p-0.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      {ann.text && (
                        <p className="text-[11px] text-slate-600 line-clamp-2 break-words">{ann.text}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </aside>
        )}

        {flipBookMode && pdfDoc && numPages > 0 ? (
          <PdfFlipBookView
            pdfDoc={pdfDoc}
            numPages={numPages}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
            pageRotations={pageRotations}
            onRotateCurrentPage={handleRotateCurrentPage}
            tint={tint}
            onTintChange={setTint}
            docTitle={docItem.title}
            isReader={isReader}
            onExitFlipBook={handleExitFlipBook}
          />
        ) : (
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className={`flex-1 min-w-0 w-full overflow-auto p-3 sm:p-8 ${
            tint === 'night'
              ? 'bg-slate-900'
              : tint === 'sepia'
                ? 'bg-stone-200'
                : 'bg-slate-200/75'
          }`}
        >
          <div
            className={`mx-auto ${
              twoPageSpread
                ? 'grid grid-cols-1 xl:grid-cols-2 gap-6 justify-items-center max-w-[1600px]'
                : 'w-fit min-w-full flex flex-col items-center gap-6'
            }`}
          >
            {Array.from({ length: numPages }, (_, idx) => idx + 1).map((pageNum) => {
              const pAnns = annotationsByPage.get(pageNum) || EMPTY_ANNS;
              const pRegions = regionsByPage.get(pageNum) || EMPTY_REGIONS;
              const isSpokenPage = isReadingAloud && speechState.activePage === pageNum;
              const pSpeechRects =
                isSpokenPage &&
                speechState.activeRects &&
                speechState.activeRects.length > 0
                  ? speechState.activeRects
                  : EMPTY_SPEECH_RECTS;
              const pActiveWordRect = isSpokenPage ? speechState.activeWordRect || null : null;
              const pageSelectedId =
                selectedAnnId && pAnns.some((a) => a.id === selectedAnnId) ? selectedAnnId : null;
              const pageEditingId =
                editingAnnId && pAnns.some((a) => a.id === editingAnnId) ? editingAnnId : null;
              return (
                <PageSurface
                  key={pageNum}
                  pdfDoc={pdfDoc}
                  pageNumber={pageNum}
                  totalPages={numPages}
                  fileSizeBytes={pdfBytes.byteLength}
                  zoomPct={zoomPct}
                  rotationDelta={pageRotations[pageNum] || 0}
                  containerWidth={containerWidth}
                  twoPageSpread={twoPageSpread}
                  tint={tint}
                  activeTool={activeTool}
                  annotations={pAnns}
                  detectedRegions={pRegions}
                  embeddedEdits={embeddedEdits}
                  speechHighlightRects={pSpeechRects}
                  speechActiveWordRect={pActiveWordRect}
                  speechHighlightKey={pSpeechRects.length > 0 ? speechState.chunkIndex : -1}
                  selectedAnnId={pageSelectedId}
                  editingAnnId={pageEditingId}
                  activeShape={activeShape}
                  activeStamp={activeStamp}
                  activeColor={activeColor}
                  highlightColor={highlightColor}
                  activeFontFamily={activeFontFamily}
                  activeFontSize={activeFontSize}
                  activeBold={activeBold}
                  activeItalic={activeItalic}
                  activeUnderline={activeUnderline}
                  pendingImageUrl={pendingImageUrl}
                  pendingImageAspect={pendingImageAspect}
                  pendingIsCertSeal={Boolean(pendingCertRequest)}
                  onPlacedCertSignature={(pg) => {
                    setCertPlacedPage(pg);
                    setActiveTool(isReader ? 'select' : 'editText');
                  }}
                  onSelectAnn={setSelectedAnnId}
                  onStartEditAnn={setEditingAnnId}
                  onCreateAnnotation={handleCreateAnnotation}
                  onCreateAnnotationsBatch={handleCreateAnnotationsBatch}
                  onUpdateAnnotation={handleUpdateAnnotation}
                  onDeleteAnnotation={handleDeleteAnnotation}
                  onFinishEditAnn={handleFinishEditAnn}
                  onPageRegionsExtracted={handlePageRegionsExtracted}
                  onPageLegacyPrintPressDetected={handlePageLegacyPrintPressDetected}
                  onRequestLegacyConvert={handleRequestLegacyConvert}
                  legacyHintRegions={legacyHintsByPage[pageNum]}
                  translatedOverlays={translatedOverlaysByPage[pageNum]}
                  hideAllTranslations={hideAllTranslations}
                  pageSections={sectionsByPage[pageNum]}
                  showSectionBoxes={showSectionBoxes}
                  sectionWordSelectMode={sectionWordSelectMode}
                  sectionDrawBoxMode={sectionDrawBoxMode}
                  onEditSection={(sec) => handleLoadSectionsIntoEdit([sec], sec.pageNumber, false)}
                  onTranslateSection={(sec) => void handleTranslateSingleSection(sec)}
                  onSplitSection={handleSplitSectionBox}
                  onResizeSection={handleResizeSectionBox}
                  onExtractSelectedWords={handleExtractSelectedWords}
                  onDrawCustomSection={handleDrawCustomSectionBox}
                  onMergeSection={handleMergeSectionBox}
                  onRemoveSection={handleRemoveSectionBox}
                  isReader={isReader}
                  onTranslateArea={handleTranslateAreaOrLine}
                  onToggleTranslatedBlockOriginal={handleToggleTranslatedBlockOriginal}
                  onRemoveTranslatedBlock={handleRemoveTranslatedBlock}
                  onConvertTranslatedBlockToEdit={handleConvertTranslatedBlockToEdit}
                  onQuickTranslateInlineAnn={handleQuickTranslateInlineAnn}
                  onPageColorsSampled={handlePageColorsSampled}
                  onJumpToPage={scrollToPage}
                  docId={docItem.id}
                  registerPageEl={registerPageEl}
                  acroWidgets={acroWidgetsByPage[pageNum]}
                  acroFormValues={acroFormValues}
                  acroDirtyFields={acroDirtyFields}
                  onChangeAcroField={handleChangeAcroField}
                  acroHighlightFields={acroHighlightFields}
                  acroTextFormat={acroTextFormat}
                  acroUseCustomFormat={acroUseCustomFormat}
                  acroSignaturePreviews={acroSignatureStamps}
                  onRequestSignAcroField={handleRequestSignAcroField}
                  onClearAcroSignField={handleClearAcroSignField}
                  acroLockedFieldNames={acroSessionLocks.locked}
                  acroUnlockedFieldNames={acroSessionLocks.unlocked}
                  acroLockReason={acroSessionLocks.reason}
                  timedSessionPhase={timedSessionPhase}
                  timedStartLabel={
                    timedBaseElapsedSec > 0 ||
                    (timedSessionConfig?.enableTimer &&
                      timedSessionConfig.durationMinutes > 0 &&
                      timedInitialDurationSec > 0 &&
                      timedInitialDurationSec < Math.round(timedSessionConfig.durationMinutes * 60))
                      ? 'Continue'
                      : timedSessionConfig?.startButtonLabel
                  }
                  timedTimerText={timedTimerDisplayText}
                  onClickStartButton={handleStartTimedSession}
                  acroIndicLang={acroIndicLang}
                />
              );
            })}
          </div>
        </div>
        )}
      </div>

      {/* Mobile Reader Thumb-Zone Bottom Bar + Slide-Up Sheets + Floating Read Aloud Mini-Player */}
      {isMobileReader && (
        <MobileReaderBottomDock
          activeSheet={mobileActiveSheet}
          setActiveSheet={setMobileActiveSheet}
          currentPage={currentPage}
          numPages={numPages}
          zoomPct={zoomPct}
          tint={tint}
          flipBookMode={flipBookMode}
          onJumpPage={scrollToPage}
          onZoomChange={(nextZoom) => setZoomPct(nextZoom)}
          onTintChange={setTint}
          onToggleFlipBook={() => setFlipBookMode((v) => !v)}
          onRotatePage={handleRotateCurrentPage}
          onOpenSidebar={() => setShowThumbs((v) => !v)}
          onPrint={() => void handlePrintPdf()}
          onSave={() => {
            if (timedSessionConfig) {
              void handleSaveTimedFormDraft();
            } else {
              void handleSaveDirectNative();
            }
          }}
          isReadingAloud={isReadingAloud}
          speechState={speechState}
          speechOcrBusy={speechOcrBusy}
          speechLang={speechLang}
          speechRate={speechRate}
          readingMode={readingMode}
          singStyle={singStyle}
          bookAmbience={bookAmbience}
          continuousBookMode={continuousBookMode}
          sleepTimerMins={sleepTimerMins}
          sleepRemainingSec={sleepRemainingSec}
          visibleSpeechLangs={visibleSpeechLangs}
          onStartRead={(opts) => void startReadingCurrentPage(opts)}
          onPauseRead={() => speechControllerRef.current?.pause()}
          onResumeRead={() => speechControllerRef.current?.resume()}
          onStopRead={() => speechControllerRef.current?.stop()}
          onSpeechLangChange={handleSpeechLangChange}
          onSpeechRateChange={handleSpeechRateChange}
          onReadingModeChange={handleReadingModeChange}
          onSingStyleChange={handleSingStyleChange}
          onBookAmbienceChange={handleBookAmbienceChange}
          onToggleContinuousBook={handleToggleContinuousBookMode}
          onSleepTimerChange={handleSleepTimerChange}
          ocrLang={ocrLang}
          visibleOcrLangs={visibleOcrLangs}
          mobileOcrBusy={mobileOcrBusy}
          mobileOcrText={mobileOcrText}
          mobileOcrError={mobileOcrError}
          onOcrLangChange={(lang) => setOcrLang(lang)}
          onRunMobileOcrPage={() => void handleRunMobileOcrCurrentPage()}
          onOcrAndReadPage={() => {
            setMobileActiveSheet('readAloud');
            void startReadingCurrentPage({
              forceOcr: true,
              ocrLangOverride: ocrLang,
              langOverride: 'auto',
            });
          }}
          activeTool={activeTool}
          canUndo={undoStack.length > 0}
          canRedo={redoStack.length > 0}
          hasUnsavedEdits={annotations.length > 0 || acroDirtyFields.size > 0 || Object.keys(pageRotations).length > 0}
          onSelectTool={(tool) => setActiveTool(tool)}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onOpenSignModal={(mode) => {
            setSigModalInitialMode(mode);
            setShowSigModal(true);
          }}
          onOpenLockModal={() => setShowLockModal(true)}
          showTranslateBar={showTranslateBar}
          onToggleTranslate={() => {
            setMobileActiveSheet(null);
            setShowTranslateBar((v) => !v);
          }}
          onShowToast={(msg) => setSavingStatus(msg)}
        />
      )}

      {/* Instant Floating Selection Translate Card (when user highlights a word or sentence in View/Select mode) */}
      {selectionTranslatePopup && (
        <div
          className={`fixed ${
            isMobileReader ? 'bottom-[68px]' : 'bottom-5'
          } left-1/2 -translate-x-1/2 z-50 max-w-lg w-[calc(100vw-24px)] bg-slate-900/95 text-white rounded-xl shadow-2xl border border-slate-700 px-3.5 py-2.5 text-xs`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-[11px] text-slate-400 truncate" title={selectionTranslatePopup.text}>
                Selected: “{selectionTranslatePopup.text}”
              </div>
              {selectionTranslatePopup.translated ? (
                <div className="text-sm font-medium text-emerald-300 leading-snug break-words">
                  {selectionTranslatePopup.translated}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <select
                    value={translateTargetLang}
                    onChange={(e) => setTranslateTargetLang(e.target.value)}
                    aria-label="Translate selected text to language"
                    className="px-2 py-1 rounded-md bg-slate-800 border border-slate-600 text-white text-xs outline-none"
                  >
                    {TRANSLATE_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label} ({l.nativeName})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleTranslateNativeSelection()}
                    disabled={selectionTranslatePopup.loading}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold disabled:opacity-50"
                  >
                    <Languages className="w-3.5 h-3.5" />
                    {selectionTranslatePopup.loading ? 'Translating...' : 'Translate Now'}
                  </button>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSelectionTranslatePopup(null)}
              title="Close translation popup"
              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {selectionTranslatePopup.translated && (
            <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-slate-800">
              {selectionTranslatePopup.box && (
                <button
                  type="button"
                  onClick={() => void handlePlaceSelectionOverlay()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                >
                  <Sparkles className="w-3 h-3" />
                  Place In-Place (Keep Background)
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  try {
                    void navigator.clipboard?.writeText(selectionTranslatePopup.translated);
                  } catch {
                    // ignore
                  }
                  setCopiedSelectionTr(true);
                  setTimeout(() => setCopiedSelectionTr(false), 1400);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium"
              >
                {copiedSelectionTr ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                {copiedSelectionTr ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Document Properties / Metadata Inspector Modal */}
      {showDocInfo && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setShowDocInfo(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">Document Properties</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDocInfo(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 text-xs space-y-2.5 text-slate-700">
              <div className="grid grid-cols-[110px_1fr] gap-2">
                <span className="font-semibold text-slate-500">File Name</span>
                <span className="font-medium text-slate-900 break-all">{docItem.title}</span>
              </div>
              <div className="grid grid-cols-[110px_1fr] gap-2">
                <span className="font-semibold text-slate-500">File Size</span>
                <span className="font-mono">
                  {pdfBytes.byteLength < 1024 * 1024
                    ? `${(pdfBytes.byteLength / 1024).toFixed(1)} KB`
                    : `${(pdfBytes.byteLength / (1024 * 1024)).toFixed(2)} MB`}
                </span>
              </div>
              <div className="grid grid-cols-[110px_1fr] gap-2">
                <span className="font-semibold text-slate-500">Pages</span>
                <span className="font-mono">{numPages}</span>
              </div>
              {docMeta && (
                <>
                  <div className="grid grid-cols-[110px_1fr] gap-2">
                    <span className="font-semibold text-slate-500">Page Size</span>
                    <span className="font-mono">
                      {(docMeta.pageWidthPt * 0.352778).toFixed(0)} × {(docMeta.pageHeightPt * 0.352778).toFixed(0)} mm (
                      {(docMeta.pageWidthPt / 72).toFixed(2)} × {(docMeta.pageHeightPt / 72).toFixed(2)} in)
                    </span>
                  </div>
                  {docMeta.pdfVersion && (
                    <div className="grid grid-cols-[110px_1fr] gap-2">
                      <span className="font-semibold text-slate-500">PDF Standard</span>
                      <span className="font-mono flex items-center gap-1.5 flex-wrap">
                        <span>PDF {docMeta.pdfVersion}</span>
                        {docMeta.pdfVersion.startsWith('2.') && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-sans font-semibold">
                            ISO 32000-2
                          </span>
                        )}
                      </span>
                    </div>
                  )}
                  {docMeta.title && (
                    <div className="grid grid-cols-[110px_1fr] gap-2">
                      <span className="font-semibold text-slate-500">Title</span>
                      <span>{docMeta.title}</span>
                    </div>
                  )}
                  {docMeta.author && (
                    <div className="grid grid-cols-[110px_1fr] gap-2">
                      <span className="font-semibold text-slate-500">Author</span>
                      <span>{docMeta.author}</span>
                    </div>
                  )}
                  {docMeta.creator && (
                    <div className="grid grid-cols-[110px_1fr] gap-2">
                      <span className="font-semibold text-slate-500">Creator</span>
                      <span>{docMeta.creator}</span>
                    </div>
                  )}
                  {docMeta.producer && (
                    <div className="grid grid-cols-[110px_1fr] gap-2">
                      <span className="font-semibold text-slate-500">Producer</span>
                      <span>{docMeta.producer}</span>
                    </div>
                  )}
                </>
              )}
              <div className="grid grid-cols-[110px_1fr] gap-2">
                <span className="font-semibold text-slate-500">Security</span>
                <span>{isEncryptedDoc ? 'Password Protected (128-bit)' : 'Unencrypted'}</span>
              </div>
              <div className="grid grid-cols-[110px_1fr] gap-2">
                <span className="font-semibold text-slate-500">Digital Sigs</span>
                <span>
                  {detectedSignatures.length > 0
                    ? `${detectedSignatures.length} embedded signature(s)`
                    : 'None'}
                </span>
              </div>

              {preflightReport && (
                <div className="mt-3 pt-3 border-t border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 text-xs">
                      PDF Preflight &amp; Compatibility
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        preflightReport.memoryRisk === 'heavy'
                          ? 'bg-amber-100 text-amber-800'
                          : preflightReport.memoryRisk === 'moderate'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {preflightReport.memoryRisk === 'heavy'
                        ? 'Low-Memory Recycling Active'
                        : preflightReport.memoryRisk === 'moderate'
                          ? 'Smart Memory Recycling'
                          : 'Optimal Browser Memory'}
                    </span>
                  </div>
                  <div className="grid grid-cols-[110px_1fr] gap-2">
                    <span className="font-semibold text-slate-500">Color Space</span>
                    <span>
                      {preflightReport.hasSpotOrOverprint
                        ? 'CMYK + Spot Colors / Overprint (Screen previews in sRGB)'
                        : preflightReport.hasCmykColors
                          ? 'CMYK Print Color Profile (Screen previews in sRGB)'
                          : 'sRGB / Standard'}
                    </span>
                  </div>
                  <div className="grid grid-cols-[110px_1fr] gap-2">
                    <span className="font-semibold text-slate-500">Forms / DRM</span>
                    <span>
                      {preflightReport.drmVendor
                        ? preflightReport.drmVendor
                        : preflightReport.isPureXfa
                          ? 'Dynamic XFA Form (Requires Acrobat)'
                          : preflightReport.hasXfa
                            ? 'Hybrid XFA + AcroForm'
                            : acroFieldStats.totalFields > 0
                              ? `Standard AcroForm (${acroFieldStats.totalFields} fields)`
                              : 'Standard Document'}
                    </span>
                  </div>
                  <div className="grid grid-cols-[110px_1fr] gap-2">
                    <span className="font-semibold text-slate-500">Fonts Audit</span>
                    <span>
                      {preflightReport.embeddedFonts.length} embedded
                      {preflightReport.unembeddedFonts.length > 0 ? (
                        <span className="text-amber-700 font-semibold">
                          {' '}
                          · {preflightReport.unembeddedFonts.length} unembedded (
                          {preflightReport.unembeddedFonts.slice(0, 3).join(', ')}
                          {preflightReport.unembeddedFonts.length > 3 ? '…' : ''})
                        </span>
                      ) : (
                        ' · All custom fonts embedded'
                      )}
                    </span>
                  </div>
                  {preflightReport.pdfALevel && (
                    <div className="grid grid-cols-[110px_1fr] gap-2">
                      <span className="font-semibold text-slate-500">Archival</span>
                      <span className="text-emerald-700 font-semibold">{preflightReport.pdfALevel}</span>
                    </div>
                  )}
                  {preflightReport.issues.length > 0 && (
                    <div className="space-y-1.5 pt-1 max-h-40 overflow-y-auto">
                      {preflightReport.issues.map((issue) => (
                        <div
                          key={issue.code}
                          className={`p-2 rounded-lg border text-[11px] leading-snug ${
                            issue.severity === 'critical'
                              ? 'bg-rose-50 border-rose-200 text-rose-900'
                              : issue.severity === 'warning'
                                ? 'bg-amber-50 border-amber-200 text-amber-900'
                                : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          <div className="font-bold">{issue.title}</div>
                          <div className="opacity-90 mt-0.5">{issue.detail}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setShowDocInfo(false)}
                className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <SignatureModal
        open={showSigModal}
        initialMode={sigModalInitialMode}
        defaultSignerName={userDisplayName || undefined}
        defaultSignerEmail={userEmail || undefined}
        usbTokens={usbTokens}
        onClose={() => {
          setShowSigModal(false);
          setActiveSigningAcroWidget(null);
        }}
        onApply={(dataUrl, certReq) => {
          if (activeSigningAcroWidget) {
            const target = activeSigningAcroWidget;
            setAcroSignatureStamps((prev) => ({
              ...prev,
              [target.fieldName]: {
                fieldName: target.fieldName,
                pageNumber: target.pageNumber,
                x: target.x,
                y: target.y,
                width: target.width,
                height: target.height,
                dataUrl,
                preserveField: Boolean(certReq),
                isCertificate: Boolean(certReq),
                signerLabel: certReq?.identity?.commonName || userDisplayName || undefined,
              },
            }));
            if (certReq) {
              const targetedReq: CertificateSigningRequest = {
                ...certReq,
                pageNumber: target.pageNumber,
                targetFieldName: target.fieldName,
                rectNorm: {
                  x: target.x,
                  y: target.y,
                  width: target.width,
                  height: target.height,
                },
              };
              setPendingCertRequest(targetedReq);
              setPendingCertQueue((prev) => [
                ...prev.filter((r) => r.targetFieldName !== target.fieldName),
                targetedReq,
              ]);
              setCertPlacedPage(target.pageNumber);
            } else {
              // Non-certificate visual signature needs form persistence
              setAcroDirtyFields((prev) => {
                const next = new Set(prev);
                next.add(target.fieldName);
                return next;
              });
              // If user switched from certificate to Draw/Type/Upload for this same field, clear prior cert targeting it
              setPendingCertQueue((prev) =>
                prev.filter((r) => r.targetFieldName !== target.fieldName),
              );
              setPendingCertRequest((prev) => {
                if (prev?.targetFieldName === target.fieldName) {
                  setCertPlacedPage(null);
                  return null;
                }
                return prev;
              });
            }
            setActiveSigningAcroWidget(null);
            setShowSigModal(false);
            return;
          }
          setPendingImageUrl(dataUrl);
          if (certReq) {
            setPendingCertRequest(certReq);
            setCertPlacedPage(null);
          } else {
            setPendingCertRequest(null);
            setCertPlacedPage(null);
          }
          setActiveTool('signature');
        }}
      />

      <LockPdfModal
        open={showLockModal}
        docTitle={docItem.title}
        existingPassword={pdfPassword || undefined}
        onClose={() => setShowLockModal(false)}
        getLatestPdfBytes={buildFinalPdfBytes}
        onLockedSave={async (lockedBytes) => {
          await onSaveFlattenedPdf(docItem.id, lockedBytes);
          setAnnotations([]);
          setUndoStack([]);
          setRedoStack([]);
          setPageRotations({});
          setPendingCertRequest(null);
          setPendingCertQueue([]);
          setCertPlacedPage(null);
          setSavingStatus('PDF protected & sealed');
          setTimeout(() => setSavingStatus(''), 3000);
        }}
        onLockedDownload={(lockedBytes, suggestedFilename) => {
          triggerDownload(lockedBytes, suggestedFilename);
          setSavingStatus('Downloaded protected PDF');
          setTimeout(() => setSavingStatus(''), 3000);
        }}
      />

      <OmrScorecardModal
        open={showOmrScorecard}
        title={docItem.title}
        requiresPassword={
          omrKeyInfo?.evaluationMode === 'evaluator-password' && !omrScoreReport
        }
        report={omrScoreReport}
        onClose={() => setShowOmrScorecard(false)}
        onUnlockWithPassword={async (password) => {
          if (!omrKeyInfo?.rawEnvelope) {
            throw new Error('No embedded OMR answer key found.');
          }
          const report = await evaluateOmrCandidateValues({
            rawEnvelope: omrKeyInfo.rawEnvelope,
            candidateValues: acroFormValues,
            evaluatorPassword: password,
            candidateName:
              typeof acroFormValues.Candidate_Name === 'string'
                ? acroFormValues.Candidate_Name
                : undefined,
            rollNumber:
              typeof acroFormValues.Roll_ID_Number === 'string'
                ? acroFormValues.Roll_ID_Number
                : undefined,
            fileName: docItem.title,
          });
          setOmrScoreReport(report);
        }}
      />

      {/* Online Browser Print Preview Modal (reliable synchronous Print trigger across all browsers) */}
      {printPreview && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex flex-col">
          <div className="bg-slate-900 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800">
            <div className="flex items-center gap-2 min-w-0">
              <Printer className="w-4 h-4 text-blue-400 shrink-0" />
              <span className="text-sm font-semibold truncate">
                Print Preview — {printPreview.title} ({printPreview.pages.length} page
                {printPreview.pages.length === 1 ? '' : 's'})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => triggerBrowserPrintNow(printPreview.pages)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Now
              </button>
              <button
                type="button"
                onClick={() => {
                  const fname = printPreview.title.toLowerCase().endsWith('.pdf')
                    ? printPreview.title
                    : `${printPreview.title}.pdf`;
                  triggerDownload(printPreview.pdfBytes, fname);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-100"
              >
                <Download className="w-3.5 h-3.5" />
                Download PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  document.body.classList.remove('docflow-printing');
                  const pr = document.getElementById('docflow-print-root');
                  if (pr) pr.innerHTML = '';
                  setPrintPreview(null);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
                Close
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-200 space-y-4">
            {printPreview.pages.map((src, idx) => (
              <div
                key={idx}
                className="max-w-3xl mx-auto bg-white shadow-lg rounded-sm overflow-hidden border border-slate-300"
              >
                <img src={src} alt={`Page ${idx + 1}`} className="w-full h-auto block" />
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Save & Finish Confirmation Modal (prevents accidental locking of core fields) */}
      {showFinishConfirmModal && timedSessionConfig && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => !timedFinishSaving && setShowFinishConfirmModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2 bg-amber-50/70">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Confirm Save &amp; Finish</h3>
                  <p className="text-[11px] text-slate-600">Review before permanently locking core answers</p>
                </div>
              </div>
              <button
                type="button"
                disabled={timedFinishSaving}
                onClick={() => setShowFinishConfirmModal(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs text-slate-700">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Fields Filled
                  </div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5 tabular-nums">
                    {acroFieldStats.filledCount} / {acroFieldStats.totalFields}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    {timedSessionConfig.enableTimer && timedInitialDurationSec > 0 ? 'Time Remaining' : 'Timer Status'}
                  </div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5 tabular-nums">
                    {timedTimerDisplayText || 'Active'}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-amber-950 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                  Core fields will be locked permanently
                </div>
                <p className="text-[11px] leading-relaxed text-amber-900">
                  Clicking <strong>Confirm Save &amp; Finish</strong> saves your answers, stops the timer, and locks
                  all core form fields against further editing.
                </p>
              </div>

              {(timedSessionConfig.nonCoreFieldNames?.length || 0) > 0 && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-emerald-950 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <Unlock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    Non-Core fields remain editable after finishing:
                  </div>
                  <div className="text-[11px] text-emerald-900">
                    {timedSessionConfig.nonCoreFieldNames!.join(', ')}
                  </div>
                </div>
              )}

              <p className="text-[11px] text-slate-500">
                Want to save your progress and keep filling? Choose <strong>Save Draft Instead</strong> to save without
                stopping the timer or locking fields.
              </p>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                disabled={timedFinishSaving}
                onClick={() => setShowFinishConfirmModal(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Keep Editing
              </button>
              <button
                type="button"
                disabled={timedFinishSaving}
                onClick={() => {
                  setShowFinishConfirmModal(false);
                  void handleSaveTimedFormDraft();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-semibold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Save Draft Instead
              </button>
              <button
                type="button"
                disabled={timedFinishSaving}
                onClick={() => void handleConfirmSaveAndFinish()}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
              >
                <Lock className="w-3.5 h-3.5" />
                {timedFinishSaving ? 'Locking...' : 'Confirm Save & Finish'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
