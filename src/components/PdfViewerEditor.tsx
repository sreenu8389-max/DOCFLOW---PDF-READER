import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  Award,
  Bold,
  Bookmark,
  BookOpen,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Columns2,
  Download,
  Edit3,
  Eraser,
  ExternalLink,
  EyeOff,
  FolderOpen,
  Highlighter,
  ImagePlus,
  Info,
  Italic,
  Lock,
  Maximize2,
  Menu,
  MessageSquarePlus,
  Minus,
  MousePointer,
  Move,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Pencil,
  Play,
  Plus,
  Printer,
  Redo2,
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
import logo123PdfWorld from '../assets/logo-123pdfworld.png';
import {
  computeDifferentialEdit,
  destroyPdfProxy,
  extractPageSelectableTextAndLinks,
  extractPageTextRegions,
  flattenAnnotationsToPdf,
  loadPdfJsDocument,
  makeRegionEditId,
  renderPdfPageToDataUrl,
  sampleRegionColorsFromCanvas,
  triggerDownload,
  type PdfPageLink,
  type SelectableTextSpan,
} from '../lib/pdfEngine';
import { MobileReaderAppMenu } from './MobileReaderAppMenu';
import { ocrCanvasToRegions, prewarmOcrWorker } from '../lib/localOcrQa';
import { regionsToReadingOrderOutput } from '../lib/readingOrder';
import {
  INDIC_FONT_FALLBACK,
  detectDocumentLanguages,
  getOcrLanguageOption,
  getVisibleOcrLanguages,
  isOcrLangBundledOffline,
  useOcrLanguage,
  type OcrLanguageId,
} from '../lib/ocrLanguages';
import { callOnlineGeminiDetectRegions } from '../lib/onlineAiClient';
import {
  DocFlowSpeechController,
  SPEECH_SPEED_OPTIONS,
  buildSpeechChunksFromPositionedLines,
  getLangDisplayName,
  getSavedAiVoiceEnabled,
  getSavedSpeechLang,
  getSavedSpeechRate,
  getSpeechLangOption,
  getVisibleSpeechLanguages,
  loadSpeechVoices,
  saveAiVoiceEnabled,
  saveSpeechLang,
  saveSpeechRate,
  textNeedsIndicOcr,
  voiceMatchesLang,
  type SpeechChunkItem,
  type SpeechHighlightRect,
  type SpeechLangCode,
  type SpeechProgressState,
} from '../lib/speechReader';
import { getDriveAccessToken } from '../lib/firebase';
import {
  detectEditableRegionsWithGoogleAccount,
  useAiScannerEngine,
} from '../lib/userAiScanner';
import { isPdfEncrypted } from '../lib/pdfSecurity';
import {
  inspectPdfSignatures,
  signPdfWithCertificate,
  type CertificateSigningRequest,
  type DetectedPdfSignature,
} from '../lib/pdfCertSign';
import {
  signAttrsWithUsbTokenBridge,
  useUsbTokenAutoDetect,
} from '../lib/usbTokenBridge';
import { AiScannerToggle } from './AiScannerToggle';
import { SignatureModal, type SigMode } from './SignatureModal';
import { LockPdfModal } from './LockPdfModal';

type ResizeHandle = 'nw' | 'sw' | 'se' | 'e' | 's';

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

function cssFontFamily(fontFamily?: 'Helvetica' | 'Times' | 'Courier'): string {
  if (fontFamily === 'Times') return `${INDIC_FONT_FALLBACK}, "Times New Roman", Georgia, serif`;
  if (fontFamily === 'Courier') return `${INDIC_FONT_FALLBACK}, "Courier New", Courier, monospace`;
  return `${INDIC_FONT_FALLBACK}, Helvetica, Arial, sans-serif`;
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
  pendingImageUrl: string | null;
  pendingImageAspect: number | null;
  pendingIsCertSeal: boolean;
  onPlacedCertSignature?: (pageNumber: number) => void;
  onSelectAnn: (id: string | null) => void;
  onStartEditAnn: (id: string | null) => void;
  onCreateAnnotation: (ann: PdfAnnotation) => void;
  onUpdateAnnotation: (id: string, patch: Partial<PdfAnnotation>, commitHistory?: boolean) => void;
  onDeleteAnnotation: (id: string) => void;
  onFinishEditAnn: (ann: PdfAnnotation) => void;
  onPageRegionsExtracted: (pageNumber: number, regions: DetectedTextRegion[]) => void;
  onPageColorsSampled: (pageNumber: number, sampled: DetectedTextRegion[]) => void;
  onJumpToPage: (pageNumber: number) => void;
  docId: string;
  registerPageEl: (pageNumber: number, el: HTMLDivElement | null) => void;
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
  pendingImageUrl,
  pendingImageAspect,
  pendingIsCertSeal,
  onPlacedCertSignature,
  onSelectAnn,
  onStartEditAnn,
  onCreateAnnotation,
  onUpdateAnnotation,
  onDeleteAnnotation,
  onFinishEditAnn,
  onPageRegionsExtracted,
  onPageColorsSampled,
  onJumpToPage,
  docId,
  registerPageEl,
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
          ? Math.max(300, (containerWidth - 72) / 2)
          : Math.max(280, containerWidth - 32)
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

  // Lazy-activate pages only when scrolled within 600px of the viewport
  useEffect(() => {
    if (isNearViewport) return;
    const el = wrapperElRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsNearViewport(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setIsNearViewport(true);
          io.disconnect();
        }
      },
      { rootMargin: '600px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [isNearViewport]);

  // Reset per-document caches when a new PDF is opened
  useEffect(() => {
    sampledOnceRef.current = '';
    extractedDocRef.current = null;
    textLinkCacheKeyRef.current = '';
    setSelectableSpans([]);
    setPageLinks([]);
    setHasRenderedCanvas(false);
    setIsNearViewport(pageNumber <= 2);
  }, [pdfDoc, pageNumber]);

  const pageRegions = detectedRegions;
  const pageRegionsRef = useRef(pageRegions);
  pageRegionsRef.current = pageRegions;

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
          ? Math.max(300, (containerWidth - 72) / 2)
          : Math.max(280, containerWidth - 32)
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
              ? Math.max(300, (containerWidth - 72) / 2)
              : Math.max(280, containerWidth - 32)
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

        // Native-reader crispness: supersample at least 2.0x on standard monitors and up to 3.0x
        // on Retina/Android HiDPI displays, bounded cleanly by memory-safe canvas dimensions.
        const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
        const isSmallScreen = typeof window !== 'undefined' && window.innerWidth < 640;
        const desiredScale = Math.min(Math.max(rawDpr, 2), 3);
        const maxSide = isSmallScreen ? 4096 : 6144;
        const maxPixels = isSmallScreen ? 14_000_000 : 28_000_000;
        const sideCap = Math.min(maxSide / cssW, maxSide / cssH);
        const areaCap = Math.sqrt(maxPixels / (cssW * cssH));
        const outputScale = Math.max(1, Math.min(desiredScale, sideCap, areaCap));

        const pixelW = Math.max(1, Math.floor(vp.width * outputScale));
        const pixelH = Math.max(1, Math.floor(vp.height * outputScale));

        // Render to an offscreen buffer first so zooming never flashes blank white
        const buffer = document.createElement('canvas');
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

        // Extract selectable text spans & clickable links once per (page, effectiveRotation)
        // so native text selection and hyperlinks work on every non-OCR PDF across Web, Desktop & Android
        const tlKey = `${pageNumber}_${effectiveRot}`;
        if (textLinkCacheKeyRef.current !== tlKey) {
          textLinkCacheKeyRef.current = tlKey;
          const { spans, links } = await extractPageSelectableTextAndLinks(
            pdfDoc,
            page,
            effectiveRot,
          );
          if (!cancelled) {
            setSelectableSpans(spans);
            setPageLinks(links);
          }
        }

        // Extract exact native text regions on-demand once per visible page
        const currentRegions = pageRegionsRef.current;
        if (extractedDocRef.current !== pdfDoc && currentRegions.length === 0) {
          extractedDocRef.current = pdfDoc;
          const { regions: extracted } = await extractPageTextRegions(page, pageNumber);
          if (cancelled) return;
          if (extracted.length > 0) {
            const sampled = sampleRegionColorsFromCanvas(buffer, extracted);
            sampledOnceRef.current = `${pageNumber}_${sampled.length}_${sampled[0]?.id || ''}`;
            onPageRegionsExtracted(pageNumber, sampled);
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
    onPageColorsSampled,
  ]);

  // Also sample colors if AI-detected regions arrive after the canvas is painted
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!hasRenderedCanvas || !canvas || canvas.width < 10 || pageRegions.length === 0) return;
    const sig = `${pageNumber}_${pageRegions.length}_${pageRegions[0]?.id || ''}`;
    if (sampledOnceRef.current === sig) return;
    sampledOnceRef.current = sig;
    const sampled = sampleRegionColorsFromCanvas(canvas, pageRegions);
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
      cssFont: reg.cssFont,
      sourceRegionId: reg.id,
      origText: reg.text,
      origFontFamily: reg.fontFamily,
      origFontSize: reg.fontSizePt,
      origBold: reg.bold,
      origItalic: reg.italic,
      origColor: reg.colorHex,
      text: reg.text,
      fontFamily: reg.fontFamily,
      fontSize: reg.fontSizePt,
      bold: reg.bold,
      italic: reg.italic,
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
      activeTool === 'shape'
    ) {
      overlayRef.current?.setPointerCapture(e.pointerId);
      dragStartRef.current = pt;
      setDragBox({ x: pt.x, y: pt.y, w: 0, h: 0 });
    }
  };

  const handleOverlayPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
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

  const touchActionClass =
    activeTool === 'draw' ||
    activeTool === 'whiteout' ||
    activeTool === 'redact' ||
    activeTool === 'highlight' ||
    activeTool === 'shape'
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
        className={`absolute inset-0 z-15 ${touchActionClass} ${
          activeTool === 'select'
            ? 'pointer-events-none cursor-default'
            : activeTool === 'addText' || activeTool === 'editText'
              ? 'cursor-text'
              : 'cursor-crosshair'
        }`}
      >
        {/* Sejda-Style Clickable Existing Text Lines (only shown for unedited regions when Edit Text is active) */}
        {activeTool === 'editText' &&
          uneditedRegions.map((reg) => (
            <button
              key={reg.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleClickExistingRegion(reg);
              }}
              title="Click or tap to edit this text in place"
              className="absolute border border-blue-400/30 hover:border-blue-600 hover:bg-blue-500/12 active:bg-blue-500/20 transition-colors rounded-[2px] text-left cursor-text"
              style={{
                left: `${reg.x * 100}%`,
                top: `${reg.y * 100}%`,
                width: `${reg.width * 100}%`,
                height: `${reg.height * 100}%`,
              }}
            />
          ))}

        {/* Existing Annotations & Sejda In-Place Text Replacements */}
        {pageAnns.map((ann) => {
          const isSelected = selectedAnnId === ann.id;
          const isEditing = editingAnnId === ann.id;

          if (ann.kind === 'draw' && ann.points && ann.points.length > 1) {
            const pathD = ann.points
              .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x * 100} ${p.y * 100}`)
              .join(' ');
            return (
              <React.Fragment key={ann.id}>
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

            const resolvedFontStack =
              ann.origFontFamily && ann.fontFamily !== ann.origFontFamily
                ? cssFontFamily(ann.fontFamily)
                : ann.cssFont || cssFontFamily(ann.fontFamily);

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
            const maskPadLeftPx = diff.preservePrefixLen > 0 ? 0.5 : 1.5;
            const maskLeftPx = Math.max(0, diff.maskX * pageSize.w - maskPadLeftPx);
            const maskTopPx = Math.max(0, diff.maskY * pageSize.h - 1);
            const maskWidthPx = Math.min(
              pageSize.w - maskLeftPx,
              diff.maskW * pageSize.w + maskPadLeftPx + 2,
            );
            const maskHeightPx = Math.min(pageSize.h - maskTopPx, diff.maskH * pageSize.h + 2);

            // Hitbox tracks moved position when dragged, or spans full differential text in place
            const hitLeftPx = hasMoved ? ann.x * pageSize.w : Math.min(origLeftPx, drawXPx);
            const hitTopPx = hasMoved ? ann.y * pageSize.h : origTopPx;
            const hitRightPx = hasMoved
              ? hitLeftPx + Math.max(origWidthPx, actualDrawWidthPx + 8)
              : Math.max(origLeftPx + origWidthPx, drawXPx + actualDrawWidthPx + 4);
            const hitWidthPx = Math.max(20, hitRightPx - hitLeftPx);
            const hitHeightPx = Math.max(origHeightPx, displayFontPx * 1.15);

            // Keep floating Sejda popover cleanly inside page bounds
            const showAbove = hitTopPx > 106;
            const popoverWidthPx = Math.min(Math.max(300, pageSize.w - 16), 410);
            const popoverLeftPx = Math.max(
              8,
              Math.min(pageSize.w - popoverWidthPx - 8, hitLeftPx),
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
              <React.Fragment key={ann.id}>
                {/* 1. Tight Differential Mask — covers removed/moved original text cleanly */}
                {diff.needsMask && diff.maskW > 0 && (
                  <div
                    className="absolute pointer-events-none"
                    style={{
                      left: maskLeftPx,
                      top: maskTopPx,
                      width: maskWidthPx,
                      height: maskHeightPx,
                      backgroundColor: ann.bgColor || '#FFFFFF',
                      zIndex: 12,
                    }}
                  />
                )}

                {/* 2. Pixel-Exact SVG Alphabetic-Baseline Differential / Moved Text */}
                {diff.drawText.length > 0 && (
                  <svg
                    width={pageSize.w}
                    height={pageSize.h}
                    viewBox={`0 0 ${pageSize.w} ${pageSize.h}`}
                    className="absolute inset-0 pointer-events-none overflow-visible"
                    style={{ zIndex: 15 }}
                  >
                    {drawTextLines.map((line, idx) => (
                      <text
                        key={idx}
                        x={drawXPx}
                        y={baselinePx + idx * displayFontPx * 1.18}
                        dominantBaseline="alphabetic"
                        fill={ann.color || '#111827'}
                        fontFamily={resolvedFontStack}
                        fontSize={displayFontPx}
                        fontWeight={ann.bold ? 700 : 400}
                        fontStyle={ann.italic ? 'italic' : 'normal'}
                        style={{ whiteSpace: 'pre' }}
                      >
                        {line}
                      </text>
                    ))}
                  </svg>
                )}

                {/* 3. Interactive Drag & Click Hitbox */}
                <div
                  onPointerDown={startDragEditText}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (justMovedRef.current) return;
                    onSelectAnn(ann.id);
                    onStartEditAnn(ann.id);
                  }}
                  title="Click to edit text or drag to move"
                  className={`absolute pointer-events-auto touch-none rounded-[2px] transition-colors ${
                    isEditing
                      ? 'z-25 border-b-2 border-blue-600 bg-blue-500/8 cursor-move'
                      : isSelected
                        ? 'z-20 ring-1 ring-blue-600 cursor-move'
                        : activeTool === 'editText'
                          ? 'z-18 hover:ring-1 hover:ring-blue-500/80 hover:bg-blue-500/8 cursor-move'
                          : 'z-18 cursor-move'
                  }`}
                  style={{
                    left: hitLeftPx,
                    top: hitTopPx,
                    width: hitWidthPx,
                    height: hitHeightPx,
                  }}
                >
                  {(isSelected || isEditing) && (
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

                {/* 4. Desktop Sejda Floating Inline Editor Popover */}
                {isEditing && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    onPointerDown={(e) => e.stopPropagation()}
                    className="hidden sm:flex pointer-events-auto flex-col gap-1.5 p-2 bg-slate-900 text-white rounded-xl shadow-xl border border-slate-700 absolute z-40"
                    style={{
                      left: popoverLeftPx,
                      width: popoverWidthPx,
                      ...(showAbove
                        ? { top: Math.max(4, hitTopPx - 104) }
                        : { top: hitTopPx + hitHeightPx + 8 }),
                    }}
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        autoFocus={typeof window === 'undefined' || window.innerWidth >= 640}
                        onFocus={(e) => {
                          const len = e.currentTarget.value.length;
                          e.currentTarget.setSelectionRange(len, len);
                        }}
                        value={ann.text || ''}
                        onChange={(e) =>
                          onUpdateAnnotation(ann.id, { text: e.target.value }, false)
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === 'Escape') {
                            e.preventDefault();
                            onFinishEditAnn(ann);
                          }
                        }}
                        placeholder="Edit existing text..."
                        className="flex-1 min-w-0 px-2.5 py-1 text-xs bg-slate-800 text-white border border-slate-600 focus:border-blue-500 rounded-md outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => onFinishEditAnn(ann)}
                        title="Apply edit (Enter)"
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-blue-600 hover:bg-blue-500 rounded-md text-white shrink-0"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Done
                      </button>
                    </div>

                    <div
                      onMouseDown={(e) => e.preventDefault()}
                      className="flex items-center gap-1 flex-wrap"
                    >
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
                        onClick={() => onUpdateAnnotation(ann.id, { bold: !ann.bold })}
                        title="Bold"
                        className={`p-1 rounded ${ann.bold ? 'bg-blue-600 text-white' : 'hover:bg-slate-700'}`}
                      >
                        <Bold className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateAnnotation(ann.id, { italic: !ann.italic })}
                        title="Italic"
                        className={`p-1 rounded ${ann.italic ? 'bg-blue-600 text-white' : 'hover:bg-slate-700'}`}
                      >
                        <Italic className="w-3 h-3" />
                      </button>
                      <label
                        title="Text color"
                        className="inline-flex items-center px-1 cursor-pointer"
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
                        className="inline-flex items-center px-1 cursor-pointer"
                      >
                        <input
                          type="color"
                          value={ann.bgColor || '#FFFFFF'}
                          onChange={(e) => onUpdateAnnotation(ann.id, { bgColor: e.target.value })}
                          className="w-4 h-4 rounded border border-slate-600 bg-transparent cursor-pointer"
                        />
                      </label>
                      <div className="ml-auto flex items-center gap-1">
                        <button
                          type="button"
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                          }}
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
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                          }}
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
                      </div>
                    </div>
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

          return (
            <div
              key={ann.id}
              onPointerDown={(e) => {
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
                e.stopPropagation();
                if (justMovedRef.current) return;
                if (isTextOrNote && !isEditing) {
                  onSelectAnn(ann.id);
                  onStartEditAnn(ann.id);
                }
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                if (isTextOrNote) {
                  onSelectAnn(ann.id);
                  onStartEditAnn(ann.id);
                }
              }}
              className={`absolute pointer-events-auto group ${isTextOrNote ? '' : 'touch-none'} ${
                isSelected ? 'ring-2 ring-blue-600 ring-offset-1 z-25' : 'z-15'
              } ${isTextOrNote ? 'cursor-text' : 'cursor-move'}`}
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
              {isSelected && (
                <div className="absolute -top-6 left-0 inline-flex items-center gap-1 z-30">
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
                    />
                  ) : (
                    <div className="flex-1 w-full p-1 text-[11px] leading-snug text-amber-950 whitespace-pre-wrap break-words overflow-hidden cursor-text">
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
                      fontFamily: cssFontFamily(ann.fontFamily),
                      fontWeight: ann.bold ? 700 : 400,
                      fontStyle: ann.italic ? 'italic' : 'normal',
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
                      fontFamily: cssFontFamily(ann.fontFamily),
                      fontWeight: ann.bold ? 700 : 400,
                      fontStyle: ann.italic ? 'italic' : 'normal',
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

              {/* Working Corner Delete Button (stops pointerDown so parent drag capture never blocks click) */}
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
                  title="Delete annotation (Del)"
                  aria-label="Delete annotation"
                  className="absolute -top-3 -right-3 z-40 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow-md hover:bg-red-700 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}

              {/* Drag-to-Resize Handles (corners lock aspect ratio on images/signatures/certificates; edges resize freely) */}
              {isSelected && (
                <>
                  <div
                    role="presentation"
                    onPointerDown={(e) => startResizeFreeform(e, 'nw')}
                    onClick={(e) => e.stopPropagation()}
                    title="Drag corner to resize"
                    className="absolute -top-1.5 -left-1.5 z-35 w-3.5 h-3.5 rounded-full bg-white border-2 border-blue-600 shadow cursor-nwse-resize touch-none"
                  />
                  <div
                    role="presentation"
                    onPointerDown={(e) => startResizeFreeform(e, 'sw')}
                    onClick={(e) => e.stopPropagation()}
                    title="Drag corner to resize"
                    className="absolute -bottom-1.5 -left-1.5 z-35 w-3.5 h-3.5 rounded-full bg-white border-2 border-blue-600 shadow cursor-nesw-resize touch-none"
                  />
                  <div
                    role="presentation"
                    onPointerDown={(e) => startResizeFreeform(e, 'se')}
                    onClick={(e) => e.stopPropagation()}
                    title="Drag corner to resize (hold Shift for free resize)"
                    className="absolute -bottom-2 -right-2 z-35 w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow-md cursor-nwse-resize touch-none"
                  />
                  <div
                    role="presentation"
                    onPointerDown={(e) => startResizeFreeform(e, 'e')}
                    onClick={(e) => e.stopPropagation()}
                    title="Drag edge to adjust width"
                    className="absolute top-1/2 -right-1.5 -translate-y-1/2 z-35 w-2.5 h-5 rounded-full bg-white border-2 border-blue-600 shadow cursor-ew-resize touch-none"
                  />
                  <div
                    role="presentation"
                    onPointerDown={(e) => startResizeFreeform(e, 's')}
                    onClick={(e) => e.stopPropagation()}
                    title="Drag edge to adjust height"
                    className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 z-35 w-5 h-2.5 rounded-full bg-white border-2 border-blue-600 shadow cursor-ns-resize touch-none"
                  />
                </>
              )}
            </div>
          );
        })}

        {/* Active Drag Preview */}
        {dragBox && (
          <div
            className="absolute border-2 border-dashed border-blue-600 bg-blue-500/10 pointer-events-none"
            style={{
              left: `${dragBox.x * 100}%`,
              top: `${dragBox.y * 100}%`,
              width: `${dragBox.w * 100}%`,
              height: `${dragBox.h * 100}%`,
            }}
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
  const [tint, setTint] = useState<ReadingTint>('paper');
  const [showThumbs, setShowThumbs] = useState(() =>
    typeof window !== 'undefined' && !isNativeAndroid ? window.innerWidth >= 768 : false,
  );
  const [sidebarTab, setSidebarTab] = useState<'pages' | 'outline' | 'notes'>('pages');
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [pageRotations, setPageRotations] = useState<Record<number, number>>({});
  const [outlineItems, setOutlineItems] = useState<OutlineItemFlat[]>([]);
  const [docMeta, setDocMeta] = useState<PdfMetadataSummary | null>(null);
  const [showDocInfo, setShowDocInfo] = useState(false);

  // Full-text Search (Ctrl+F) state
  const [showSearchBar, setShowSearchBar] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchingDoc, setSearchingDoc] = useState(false);
  const [searchMatches, setSearchMatches] = useState<SearchMatch[]>([]);
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const pageTextCacheRef = useRef<Record<number, string>>({});
  const pageSpeechChunksCacheRef = useRef<Record<number, SpeechChunkItem[]>>({});

  // Multi-language Read Aloud (English + all 22 Scheduled Indian Languages offline & all World Languages online AI) + Live Highlighting
  const [showReadAloudBar, setShowReadAloudBar] = useState(() => isMobileReader);
  const [speechRate, setSpeechRate] = useState<number>(() => getSavedSpeechRate());
  const [speechLang, setSpeechLang] = useState<SpeechLangCode>(() => getSavedSpeechLang());
  const [useOnlineAiVoice, setUseOnlineAiVoice] = useState<boolean>(() => getSavedAiVoiceEnabled());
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

  // Keep mobile reader clean: collapse all menus & thumbnails by default and show Read Aloud options
  useEffect(() => {
    if (isMobileReader) {
      setShowThumbs(false);
      setMobileMenusOpen(false);
      setShowReadAloudBar(true);
    }
  }, [isMobileReader, docItem?.id]);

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
  const [certPlacedPage, setCertPlacedPage] = useState<number | null>(null);
  const [showSigDetails, setShowSigDetails] = useState(false);

  const [ocrLang, setOcrLang] = useOcrLanguage();
  const [aiEngine, setAiEngine] = useAiScannerEngine();
  const [detectedRegions, setDetectedRegions] = useState<DetectedTextRegion[]>([]);
  const [detectingAiText, setDetectingAiText] = useState(false);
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

  // Keep tool sensible when toggling between Reader and Full Studio modes
  useEffect(() => {
    if (isReader) {
      setActiveTool((prev) =>
        prev === 'select' ||
        prev === 'highlight' ||
        prev === 'note' ||
        prev === 'addText' ||
        prev === 'draw' ||
        prev === 'redact' ||
        prev === 'image' ||
        prev === 'signature'
          ? prev
          : 'select',
      );
    }
  }, [isReader]);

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
    setUndoStack([]);
    setRedoStack([]);
    setSelectedAnnId(null);
    setEditingAnnId(null);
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
    pageTextCacheRef.current = {};
    speechControllerRef.current?.stop();
  }, [docItem?.id]);

  useEffect(() => {
    setAnnotations(initialAnnotations);
  }, [initialAnnotations]);

  // Load PDF document immediately without blocking on 30-page inspection or thumbnail rendering
  useEffect(() => {
    if (!pdfBytes) {
      setPdfDoc(null);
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
        loadedProxy = proxy;
        setPdfDoc(proxy);
        setNumPages(proxy.numPages);
        setCurrentPage(1);
        setDetectedRegions([]);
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
        return [...prev, ...regions];
      });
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

  const commitAnnotations = useCallback((next: PdfAnnotation[]) => {
    setUndoStack((prev) => [...prev.slice(-30), annotationsRef.current]);
    setRedoStack([]);
    setAnnotations(next);
  }, []);

  const handleCreateAnnotation = useCallback(
    (ann: PdfAnnotation) => {
      commitAnnotations([...annotationsRef.current, ann]);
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
      (ann.text ?? '') === origRegion.text &&
      (ann.fontFamily ?? origRegion.fontFamily) === origRegion.fontFamily &&
      Math.abs((ann.fontSize ?? origRegion.fontSizePt) - origRegion.fontSizePt) < 0.1 &&
      Boolean(ann.bold) === Boolean(origRegion.bold) &&
      Boolean(ann.italic) === Boolean(origRegion.italic) &&
      (ann.color || origRegion.colorHex).toUpperCase() === origRegion.colorHex.toUpperCase()
    ) {
      setAnnotations((prev) => prev.filter((a) => a.id !== ann.id));
      setSelectedAnnId(null);
    }
  }, []);

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, annotations]);
    setUndoStack((u) => u.slice(0, -1));
    setAnnotations(previous);
    setEditingAnnId(null);
  }, [undoStack, annotations]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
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

  const visibleSpeechLangs = useMemo(
    () => getVisibleSpeechLanguages({ isOnline, offlineReaderOnly: isReader }),
    [isOnline, isReader],
  );
  const visibleOcrLangs = useMemo(
    () => getVisibleOcrLanguages({ isOnline, offlineReaderOnly: isReader }),
    [isOnline, isReader],
  );

  // If offline or in Offline Reader mode, keep language selectors on an offline-ready Indian language
  useEffect(() => {
    const speechOpt = getSpeechLangOption(speechLang);
    if ((!isOnline || isReader) && !speechOpt.offlineSupported) {
      setSpeechLang('auto');
    }
  }, [isOnline, isReader, speechLang]);

  useEffect(() => {
    if ((!isOnline || isReader) && !isOcrLangBundledOffline(ocrLang)) {
      setOcrLang('eng+hin+tel+tam');
    }
  }, [isOnline, isReader, ocrLang, setOcrLang]);

  // Pre-warm the fast SIMD Google Tesseract OCR worker when Read Aloud bar opens
  useEffect(() => {
    if (!showReadAloudBar) return;
    const langOpt = getSpeechLangOption(speechLang);
    const warmLang: OcrLanguageId =
      speechLang === 'auto' && ocrLang !== 'eng+hin+tel+tam' ? ocrLang : langOpt.ocrLang;
    prewarmOcrWorker(warmLang);
  }, [showReadAloudBar, speechLang, ocrLang]);

  // Reset OCR & speech highlight caches when switching documents
  useEffect(() => {
    pageSpeechChunksCacheRef.current = {};
    ocrPageTextCacheRef.current = {};
    ocrSpeechChunksCacheRef.current = {};
    speechControllerRef.current?.stop();
  }, [docItem?.id]);

  // Extract section-ordered readable text + normalized bounding boxes for live Read Aloud highlighting,
  // automatically falling back to fast SIMD Indian OCR offline or Gemini AI World OCR online
  const extractPageSpeechData = useCallback(
    async (
      pageNum: number,
      lang: SpeechLangCode,
      forceOcr = false,
    ): Promise<{ text: string; chunkItems: SpeechChunkItem[] }> => {
      if (!pdfDoc) return { text: '', chunkItems: [] };
      let nativeText = pageTextCacheRef.current[pageNum];
      let nativeChunks = pageSpeechChunksCacheRef.current[pageNum];
      if (nativeText === undefined || nativeChunks === undefined) {
        const page = await pdfDoc.getPage(pageNum);
        const { regions, lines } = await extractPageTextRegions(page, pageNum);
        const ordered = regions.length > 0 ? regionsToReadingOrderOutput(regions) : null;
        nativeText = ((ordered ? ordered.text : '') || lines.join('\n')).trim();
        nativeChunks = ordered
          ? buildSpeechChunksFromPositionedLines(ordered.positionedLines, pageNum)
          : [];
        pageTextCacheRef.current[pageNum] = nativeText;
        pageSpeechChunksCacheRef.current[pageNum] = nativeChunks;
      }

      const shouldOcr = forceOcr || textNeedsIndicOcr(nativeText, lang);
      if (!shouldOcr) return { text: nativeText, chunkItems: nativeChunks };

      const langOpt = getSpeechLangOption(lang);
      // Narrow Auto OCR language pack when a clear Indian/World script hint is already present
      let resolvedOcrLang: OcrLanguageId = langOpt.ocrLang;
      if (lang === 'auto') {
        if (/[\u0C00-\u0C7F]{3,}/.test(nativeText)) resolvedOcrLang = 'eng+tel';
        else if (/[\u0900-\u097F]{3,}/.test(nativeText)) resolvedOcrLang = 'eng+hin';
        else if (/[\u0B80-\u0BFF]{3,}/.test(nativeText)) resolvedOcrLang = 'eng+tam';
        else if (/[\u0C80-\u0CFF]{3,}/.test(nativeText)) resolvedOcrLang = 'eng+kan';
        else if (/[\u0D00-\u0D7F]{3,}/.test(nativeText)) resolvedOcrLang = 'eng+mal';
        else if (/[\u0980-\u09FF]{3,}/.test(nativeText)) resolvedOcrLang = 'eng+ben';
        else if (/[\u0A80-\u0AFF]{3,}/.test(nativeText)) resolvedOcrLang = 'eng+guj';
        else if (/[\u0A00-\u0A7F]{3,}/.test(nativeText)) resolvedOcrLang = 'eng+pan';
        else if (/[\u0B00-\u0B7F]{3,}/.test(nativeText)) resolvedOcrLang = 'eng+ori';
        else if (/[\u0600-\u06FF]{3,}/.test(nativeText)) resolvedOcrLang = isOnline && !isReader ? 'world+auto' : 'eng+urd';
        else if (ocrLang !== 'eng+hin+tel+tam') resolvedOcrLang = ocrLang;
        else if (isOnline && !isReader) resolvedOcrLang = 'world+auto';
      }

      const ocrKey = `${pageNum}_${resolvedOcrLang}_${isOnline && !isReader ? 'ai' : 'loc'}`;
      const cachedOcr = ocrPageTextCacheRef.current[ocrKey];
      const cachedOcrChunks = ocrSpeechChunksCacheRef.current[ocrKey];
      if (cachedOcr && cachedOcrChunks !== undefined) {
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
        const optimalScale = Math.max(
          1.35,
          Math.min(1.85, 1800 / Math.max(1, vp1.width, vp1.height)),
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
        return { text: nativeText, chunkItems: nativeChunks };
      } catch {
        return { text: nativeText, chunkItems: nativeChunks };
      } finally {
        setSpeechOcrBusy(false);
        setSavingStatus('');
      }
    },
    [pdfDoc, pageRotations, ocrLang, isOnline, isReader, docItem?.title],
  );

  const startReadingCurrentPage = useCallback(
    async (opts?: { forceOcr?: boolean; langOverride?: SpeechLangCode; rateOverride?: number; voiceOverride?: string }) => {
      if (!pdfDoc) return;
      const targetLang = opts?.langOverride ?? speechLang;
      const targetVoice = opts?.voiceOverride ?? selectedVoiceURI;
      setShowReadAloudBar(true);

      const { text, chunkItems } = await extractPageSpeechData(
        currentPage,
        targetLang,
        Boolean(opts?.forceOcr),
      );
      if (!text) {
        setSpeechState({
          status: 'idle',
          chunkIndex: 0,
          totalChunks: 0,
          activeLang: targetLang === 'auto' ? '' : targetLang,
          activeVoiceName: '',
          warning: 'No readable text found on this page. Try OCR Read for scanned pages in any Indian or world language.',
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
      });
    },
    [pdfDoc, currentPage, speechLang, selectedVoiceURI, extractPageSpeechData, isOnline, isReader, useOnlineAiVoice],
  );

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

  const handleDetectTextWithAi = async () => {
    if (!pdfDoc) return;
    const token = getDriveAccessToken();
    const useGoogleAi = aiEngine === 'google-account' && isOnline;

    if (useGoogleAi && !token) {
      setSavingStatus('Connect your Google account in the toolbar to use My Google AI, or switch to Offline.');
      return;
    }

    setDetectingAiText(true);
    const selectedLangOpt = getOcrLanguageOption(ocrLang);
    setSavingStatus(
      useGoogleAi
        ? `Scanning page with your Google Account AI (${selectedLangOpt.shortLabel})...`
        : isOnline && !isReader
          ? `Running online AI OCR (${selectedLangOpt.shortLabel}) on this page...`
          : `Running offline OCR (${selectedLangOpt.shortLabel}) on this page...`,
    );
    try {
      const page = await pdfDoc.getPage(currentPage);
      const vp1 = page.getViewport({ scale: 1.0 });
      const vp = page.getViewport({ scale: 1.75 });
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
        regions = (
          await detectEditableRegionsWithGoogleAccount(
            token,
            canvas,
            currentPage,
            vp1.height,
            ocrLang,
            docItem?.title || 'Document',
          )
        ).regions;
      } else {
        if (isOnline && !isReader) {
          const aiRegions = await callOnlineGeminiDetectRegions({
            pageImageBase64: canvas.toDataURL('image/jpeg', 0.88),
            pageNumber: currentPage,
            pageHeightPt: vp1.height,
            lang: ocrLang,
          });
          if (aiRegions && aiRegions.length > 0) {
            regions = sampleRegionColorsFromCanvas(canvas, aiRegions);
            usedGeminiVision = true;
          }
        }
        if (regions.length === 0) {
          regions = (
            await ocrCanvasToRegions(canvas, currentPage, vp1.height, ocrLang, {
              preferOnlineAi: isOnline && !isReader,
              title: docItem?.title,
            })
          ).regions;
        }
      }

      if (regions.length === 0) {
        setSavingStatus('No additional text blocks detected on this page.');
        setTimeout(() => setSavingStatus(''), 2500);
        return;
      }
      setDetectedRegions((prev) => [
        ...prev.filter((p) => p.pageNumber !== currentPage),
        ...regions,
      ]);
      setActiveTool('editText');
      setSavingStatus(
        useGoogleAi
          ? `Detected ${regions.length} editable blocks via your Google Account AI`
          : usedGeminiVision
            ? `Detected ${regions.length} editable blocks via Online Gemini AI (${selectedLangOpt.shortLabel})`
            : `Detected ${regions.length} editable text regions (${selectedLangOpt.shortLabel})`,
      );
      setTimeout(() => setSavingStatus(''), 3000);
    } catch (err) {
      setSavingStatus(err instanceof Error ? err.message : 'OCR text detection failed.');
    } finally {
      setDetectingAiText(false);
    }
  };

  const getHydratedAnnotations = useCallback(
    () => annotations.map((a) => hydrateEditAnnotation(a, detectedRegions)),
    [annotations, detectedRegions],
  );

  const buildFinalPdfBytes = useCallback(async (): Promise<Uint8Array> => {
    if (!pdfBytes) {
      throw new Error('No PDF document loaded.');
    }
    const hydrated = getHydratedAnnotations();
    const hasRotations = Object.values(pageRotations).some((deg) => ((deg % 360) + 360) % 360 !== 0);
    let result: Uint8Array = pdfBytes;
    if (hydrated.length > 0 || hasRotations) {
      result = await flattenAnnotationsToPdf(result, hydrated, hasRotations ? pageRotations : undefined);
    }
    if (pendingCertRequest && certPlacedPage !== null) {
      const requestWithPage: CertificateSigningRequest = {
        ...pendingCertRequest,
        pageNumber: certPlacedPage,
      };
      if (requestWithPage.usbTokenMeta) {
        const meta = requestWithPage.usbTokenMeta;
        result = await signPdfWithCertificate(result, requestWithPage, (signedAttrsDer) =>
          signAttrsWithUsbTokenBridge({
            thumbprint: meta.thumbprint,
            dataToSign: signedAttrsDer,
            pin: meta.pin,
            slotId: meta.slotId,
            keyId: meta.keyId,
          }),
        );
      } else {
        result = await signPdfWithCertificate(result, requestWithPage);
      }
    }
    return result;
  }, [pdfBytes, getHydratedAnnotations, pageRotations, pendingCertRequest, certPlacedPage]);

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
      const baked = await buildFinalPdfBytes();
      const filename = docItem.title.toLowerCase().endsWith('.pdf')
        ? docItem.title
        : `${docItem.title}.pdf`;
      triggerDownload(baked, filename);
      setSavingStatus(
        pendingCertRequest && certPlacedPage !== null
          ? 'Downloaded certificate-signed PDF'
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
      const baked = await buildFinalPdfBytes();
      const native = getDocFlowNative();
      if (native && nativeFilePath && native.savePdfDirect) {
        await native.savePdfDirect(nativeFilePath, baked);
      }
      await onSaveFlattenedPdf(docItem.id, baked);
      setAnnotations([]);
      setUndoStack([]);
      setRedoStack([]);
      setPageRotations({});
      setPendingCertRequest(null);
      setCertPlacedPage(null);
      setPendingImageUrl(null);
      setSavingStatus(native && nativeFilePath ? 'Saved to disk' : 'Saved locally');
      setTimeout(() => setSavingStatus(''), 3000);
    } catch (err) {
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
      const baked = await buildFinalPdfBytes();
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
          setPendingCertRequest(null);
          setCertPlacedPage(null);
          setPendingImageUrl(null);
          setSavingStatus('Saved PDF to disk');
          setTimeout(() => setSavingStatus(''), 2500);
        } else {
          setSavingStatus('');
        }
        return;
      }
      triggerDownload(baked, filename);
      setSavingStatus('Downloaded PDF');
      setTimeout(() => setSavingStatus(''), 2500);
    } catch (err) {
      setSavingStatus(err instanceof Error ? err.message : 'Unable to save PDF.');
    }
  }, [
    docItem,
    pdfBytes,
    pendingCertRequest,
    certPlacedPage,
    buildFinalPdfBytes,
    onSaveFlattenedPdf,
    onUpdateNativeFilePath,
  ]);

  const handleSaveDirectNative = useCallback(async () => {
    if (!docItem || !pdfBytes) return;
    const native = getDocFlowNative();
    if (!native) {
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
      const baked = await buildFinalPdfBytes();
      const res = await native.savePdfDirect(nativeFilePath, baked);
      if (res.saved) {
        await onSaveFlattenedPdf(docItem.id, baked);
        setAnnotations([]);
        setUndoStack([]);
        setRedoStack([]);
        setPageRotations({});
        setPendingCertRequest(null);
        setCertPlacedPage(null);
        setPendingImageUrl(null);
        setSavingStatus('Saved to file');
        setTimeout(() => setSavingStatus(''), 2500);
      } else {
        await handleSaveAsNative();
      }
    } catch (err) {
      setSavingStatus(err instanceof Error ? err.message : 'Unable to save PDF.');
    }
  }, [
    docItem,
    pdfBytes,
    nativeFilePath,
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
              {isReader ? 'Reader Home' : 'Go to Library'}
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
            Select a PDF from your Library or open a local file from your device.
          </p>
          <div className="flex items-center justify-center gap-2">
            {onOpenLocalFile && (
              <button
                type="button"
                onClick={onOpenLocalFile}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                Open Local PDF
              </button>
            )}
            <button
              type="button"
              onClick={onBackToLibrary}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              {isReader ? 'Reader Home' : 'Go to Library'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const selectedAnn = annotations.find((a) => a.id === selectedAnnId) || null;
  const activeEditingAnn = annotations.find((a) => a.id === editingAnnId) || null;
  const currentPageHasRegions = detectedRegions.some((r) => r.pageNumber === currentPage);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-100">
      {/* Compact Mobile Reader Header (shown when idle on mobile; completely collapsed while reading aloud so ONLY Read Aloud bar + Document remain visible) */}
      {isMobileReader && !isReadingAloud && (
        <div className="bg-slate-900 text-white border-b border-slate-800 px-2 py-1.5 flex items-center justify-between gap-1.5 shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={onBackToLibrary}
              title="Back to 123PDFWORLD Reader Home"
              className="inline-flex items-center gap-1 p-1 rounded-md text-slate-200 hover:bg-slate-800 shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="w-6 h-6 rounded-md bg-white p-0.5 flex items-center justify-center overflow-hidden shadow-xs">
                <img
                  src={logo123PdfWorld}
                  alt="123PDFWORLD"
                  className="w-full h-full object-contain"
                  draggable={false}
                />
              </span>
            </button>
            <span className="text-xs font-semibold text-white truncate max-w-[96px]">
              {docItem.title}
            </span>
          </div>

          <div className="flex items-center gap-0.5 bg-slate-800 rounded-md px-1 py-0.5 shrink-0">
            <button
              type="button"
              onClick={() => scrollToPage(currentPage - 1)}
              disabled={currentPage <= 1}
              className="p-0.5 text-slate-200 disabled:opacity-35"
              title="Previous page"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-1 text-[11px] font-mono tabular-nums text-slate-100">
              {currentPage}/{numPages || 1}
            </span>
            <button
              type="button"
              onClick={() => scrollToPage(currentPage + 1)}
              disabled={currentPage >= numPages}
              className="p-0.5 text-slate-200 disabled:opacity-35"
              title="Next page"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <div className="flex items-center bg-slate-800 rounded-md">
              <button
                type="button"
                onClick={() => setZoomPct((z) => Math.max(50, z - 25))}
                disabled={zoomPct <= 50}
                title="Zoom out"
                className="p-1 text-slate-200 disabled:opacity-35"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoomPct(100)}
                title="Reset zoom to 100%"
                className="px-1 text-[10px] font-mono tabular-nums text-slate-100"
              >
                {zoomPct}%
              </button>
              <button
                type="button"
                onClick={() => setZoomPct((z) => Math.min(500, z + 25))}
                disabled={zoomPct >= 500}
                title="Zoom in"
                className="p-1 text-slate-200 disabled:opacity-35"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowReadAloudBar((v) => !v)}
              title={showReadAloudBar ? 'Hide Read Aloud controls' : 'Show Read Aloud controls'}
              className={`p-1.5 rounded-md transition-colors ${
                showReadAloudBar || isReadingAloud
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenusOpen((v) => !v)}
              title={mobileMenusOpen ? 'Collapse reader menus' : 'Expand reader tools & menus'}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                mobileMenusOpen
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-100 hover:bg-slate-700'
              }`}
            >
              {mobileMenusOpen ? <X className="w-3.5 h-3.5" /> : <Menu className="w-3.5 h-3.5" />}
              <span>{mobileMenusOpen ? 'Close' : 'Menu'}</span>
            </button>
            <MobileReaderAppMenu
              activeDocTitle={docItem.title}
              activePdfBytes={pdfBytes}
              onOpenLocalFile={onOpenLocalFile}
              onShowToast={(msg) => setSavingStatus(msg)}
              variant="dark"
            />
          </div>
        </div>
      )}

      {/* Top Viewer + Save Bar (auto-collapsed while reading aloud on all platforms & collapsed on mobile reader until Menu is tapped) */}
      {!collapseTopMenus && (
      <div className="bg-white border-b border-slate-200 px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2">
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
                Recent
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onBackToLibrary}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4" />
              Library
            </button>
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
              title="Reset zoom / Fit to page width"
              className="p-1.5 text-slate-600 hover:text-slate-900 border-l border-slate-200"
            >
              <Maximize2 className="w-3.5 h-3.5" />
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
            onClick={() => setTwoPageSpread((v) => !v)}
            title="Toggle 2-page spread on wide screens"
            className={`hidden xl:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap ${
              twoPageSpread ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            Spread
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
            title="Document Properties & Metadata"
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50"
          >
            <Info className="w-4 h-4" />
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

      {/* Multi-Language Read Aloud Bar (English & all 22 Indian languages offline + World AI online) */}
      {showReadAloudBar && (
        <div
          className={`bg-blue-50/90 border-b border-blue-200 flex flex-wrap items-center justify-between text-xs ${
            isMobileReader ? 'px-2 py-1.5 gap-1.5' : 'px-3 sm:px-5 py-2 gap-2'
          }`}
        >
          <div className={`flex flex-wrap items-center ${isMobileReader ? 'gap-1.5' : 'gap-2'}`}>
            {!isMobileReader && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-blue-950">
                <Volume2 className="w-4 h-4 text-blue-600" />
                Read Aloud
              </span>
            )}

            {/* Play / Pause / Stop */}
            <div className="flex items-center gap-1">
              {speechState.status === 'speaking' ? (
                <button
                  type="button"
                  onClick={() => speechControllerRef.current?.pause()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                  title="Pause reading"
                >
                  <Pause className="w-3.5 h-3.5" />
                  Pause
                </button>
              ) : speechState.status === 'paused' ? (
                <button
                  type="button"
                  onClick={() => speechControllerRef.current?.resume()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-semibold"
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
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-semibold disabled:opacity-50"
                  title="Read current page aloud"
                >
                  <Play className="w-3.5 h-3.5" />
                  {speechOcrBusy ? 'OCR...' : isMobileReader ? 'Read' : `Read Page ${currentPage}`}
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
                title="Choose voice"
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
              title="Run OCR on this page to read scanned or legacy-font PDFs across English & all 22 Indian languages offline (plus World AI online)"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-blue-300 hover:bg-blue-100 text-blue-800 font-medium disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {isMobileReader ? 'OCR' : 'OCR Read'}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {isReadingAloud && speechState.totalChunks > 0 && (
              <span className="text-[11px] font-mono tabular-nums text-blue-800 bg-white/80 border border-blue-200 px-1.5 py-0.5 rounded-md">
                {!isMobileReader && `${getLangDisplayName(speechState.activeLang || 'en-IN')} · ${speechRate}x · `}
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

      {/* Tool Strip: Auto-collapsed while reading aloud (all platforms) and on mobile reader until Menu is tapped */}
      {isReader ? (
        !collapseTopMenus && (
        <div className="bg-white border-b border-slate-200 px-3 sm:px-5 py-2 flex items-center gap-2 overflow-x-auto">
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTool('select')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTool === 'select' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <MousePointer className="w-3.5 h-3.5" />
              View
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
              onClick={() => setActiveTool('addText')}
              title="Typewriter — click anywhere to add text"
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
        !collapseTopMenus && (
        <div className="bg-white border-b border-slate-200 px-3 sm:px-5 py-2 flex items-center gap-2 overflow-x-auto">
          <div className="flex items-center gap-1 shrink-0">
            {[
              { id: 'editText' as EditorTool, label: 'Edit Text', icon: Edit3 },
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
                  onClick={() => setActiveTool(tool.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    activeTool === tool.id
                      ? 'bg-blue-600 text-white'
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
              onClick={() => imageInputRef.current?.click()}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                activeTool === 'image' ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-100'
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

      {/* Pending Certificate Digital Signature Banner */}
      {pendingCertRequest && (
        <div className="bg-indigo-50 border-b border-indigo-200 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-indigo-950">
          <span className="inline-flex items-center gap-2 font-medium">
            <Award className="w-4 h-4 text-indigo-600 shrink-0" />
            {certPlacedPage === null
              ? `Click anywhere on a PDF page to place your "${pendingCertRequest.identity.commonName}" certificate seal.`
              : `Certificate seal placed on Page ${certPlacedPage}. Click Save Local, Download PDF, or Upload to Drive to embed the PKCS#7 digital signature.`}
          </span>
          <button
            type="button"
            onClick={() => {
              setPendingCertRequest(null);
              setCertPlacedPage(null);
              setPendingImageUrl(null);
              setActiveTool(isReader ? 'select' : 'editText');
            }}
            className="text-indigo-700 hover:underline font-semibold"
          >
            Cancel Certificate
          </button>
        </div>
      )}

      {/* Contextual Sejda Hint Banner when scanned page has no native text */}
      {!isReader && activeTool === 'editText' && !currentPageHasRegions && !activeEditingAnn && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-1.5 flex items-center justify-between gap-3 text-xs text-amber-900">
          <span>
            This page looks like a scanned image without native PDF text. Run AI Detect to make text editable in place.
          </span>
          <button
            type="button"
            onClick={handleDetectTextWithAi}
            disabled={detectingAiText}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-amber-600 hover:bg-amber-700 text-white rounded-md whitespace-nowrap"
          >
            <Sparkles className="w-3 h-3" />
            {detectingAiText ? 'Scanning...' : 'Detect Text Now'}
          </button>
        </div>
      )}

      {/* Mobile/Android & Quick In-Place Edit Dock (comfortably edit tiny PDF text on touchscreens without overlapping) */}
      {activeEditingAnn && activeEditingAnn.kind === 'editText' && (
        <div className="bg-slate-900 text-white px-3 py-2 border-b border-slate-800 flex flex-wrap items-center gap-2 sm:hidden">
          <input
            type="text"
            autoFocus={typeof window !== 'undefined' && window.innerWidth < 640}
            onFocus={(e) => {
              const len = e.currentTarget.value.length;
              e.currentTarget.setSelectionRange(len, len);
            }}
            value={activeEditingAnn.text || ''}
            onChange={(e) => {
              const val = e.target.value;
              setAnnotations((prev) =>
                prev.map((a) =>
                  a.id === activeEditingAnn.id ? { ...a, text: val, updatedAtMs: Date.now() } : a,
                ),
              );
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') {
                e.preventDefault();
                handleFinishEditAnn(activeEditingAnn);
              }
            }}
            placeholder="Edit existing text..."
            className="flex-1 min-w-[160px] px-2.5 py-1.5 text-sm bg-slate-800 text-white border border-slate-700 rounded-lg outline-none focus:border-blue-500"
          />
          <button
            type="button"
            onClick={() => {
              commitAnnotations(annotations.filter((a) => a.id !== activeEditingAnn.id));
              setSelectedAnnId(null);
              setEditingAnnId(null);
            }}
            title="Revert to original"
            className="p-2 rounded-lg bg-slate-800 text-slate-300"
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
            className="p-2 rounded-lg bg-slate-800 text-red-400"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleFinishEditAnn(activeEditingAnn)}
            title="Done"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold"
          >
            <Check className="w-4 h-4" />
            Done
          </button>
        </div>
      )}

      {/* Main Viewport: Collapsible Multi-Tab Side Panel + Continuous Scrolling Canvas */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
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

            {/* Tab 2: PDF Bookmarks / Table of Contents */}
            {sidebarTab === 'outline' && (
              <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
                {outlineItems.length === 0 ? (
                  <div className="text-center py-8 px-3 text-xs text-slate-500 space-y-2">
                    <Bookmark className="w-5 h-5 mx-auto text-slate-300" />
                    <p>This PDF does not contain embedded bookmarks.</p>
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
                  annotations.map((ann) => (
                    <div
                      key={ann.id}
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

        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className={`flex-1 overflow-auto p-3 sm:p-8 ${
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
                  zoomPct={zoomPct}
                  rotationDelta={pageRotations[pageNum] || 0}
                  containerWidth={containerWidth}
                  twoPageSpread={twoPageSpread}
                  tint={tint}
                  activeTool={activeTool}
                  annotations={pAnns}
                  detectedRegions={pRegions}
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
                  onUpdateAnnotation={handleUpdateAnnotation}
                  onDeleteAnnotation={handleDeleteAnnotation}
                  onFinishEditAnn={handleFinishEditAnn}
                  onPageRegionsExtracted={handlePageRegionsExtracted}
                  onPageColorsSampled={handlePageColorsSampled}
                  onJumpToPage={scrollToPage}
                  docId={docItem.id}
                  registerPageEl={registerPageEl}
                />
              );
            })}
          </div>
        </div>
      </div>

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
        onClose={() => setShowSigModal(false)}
        onApply={(dataUrl, certReq) => {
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
        onClose={() => setShowLockModal(false)}
        getLatestPdfBytes={buildFinalPdfBytes}
        onLockedSave={async (lockedBytes) => {
          await onSaveFlattenedPdf(docItem.id, lockedBytes);
          setAnnotations([]);
          setUndoStack([]);
          setRedoStack([]);
          setPageRotations({});
          setPendingCertRequest(null);
          setCertPlacedPage(null);
          setSavingStatus('PDF locked with 128-bit password');
          setTimeout(() => setSavingStatus(''), 3000);
        }}
        onLockedDownload={(lockedBytes, suggestedFilename) => {
          triggerDownload(lockedBytes, suggestedFilename);
          setSavingStatus('Downloaded password-locked PDF');
          setTimeout(() => setSavingStatus(''), 3000);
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
    </div>
  );
};
