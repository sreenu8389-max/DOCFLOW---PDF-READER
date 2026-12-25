import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Eye,
  FileCheck2,
  ListChecks,
  Loader2,
  Pencil,
  Sparkles,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { destroyPdfProxy, loadPdfJsDocument } from '../lib/pdfEngine';
import { parsePageRange, type PageNumberFormat, type PageNumberPosition } from '../lib/pdfCoreTools';
import {
  computeOmrBoundingBox,
  computeOmrBubbleLayout,
  extractPageTextLinesForFormDesigner,
  getOmrBubbleCode,
  type DetectedPdfTextLine,
  type DirectTextEditSpec,
  type NewAcroFormFieldSpec,
} from '../lib/pdfFormsAndCompare';
import { acroFontFamilyToCss } from './PdfAcroFormOverlay';

export type FormDesignerToolMode =
  | 'select'
  | 'edit-text'
  | 'text'
  | 'textarea'
  | 'dropdown-lines'
  | 'dropdown'
  | 'omr'
  | 'omr-lines'
  | 'checkbox'
  | 'date'
  | 'signature';

export interface PageNumberPreviewConfig {
  position: PageNumberPosition;
  format: PageNumberFormat;
  startPage: number;
  startNumber: number;
  fontSize: number;
  marginPt: number;
  colorHex: string;
  pageRange: string;
}

export interface WatermarkPreviewConfig {
  mode: 'text' | 'image';
  text: string;
  imageDataUrl: string;
  opacity: number;
  angle: number;
  fontSize: number;
  colorHex: string;
  tiled: boolean;
  pageRange: string;
}

export interface CropPreviewConfig {
  top: number;
  right: number;
  bottom: number;
  left: number;
  unit: 'pt' | 'mm' | 'in';
  pageRange: string;
}

export interface RedactPreviewConfig {
  keywords: string[];
  redactEmails: boolean;
  redactPhones: boolean;
  redactSsn: boolean;
  label: string;
}

export interface PdfToolLivePreviewProps {
  toolId: string;
  inputBytes: Uint8Array | null;
  outputBytes?: Uint8Array | null;
  password?: string;
  previewSource: 'input' | 'output';
  onPreviewSourceChange: (src: 'input' | 'output') => void;
  currentPage: number;
  onPageChange: (page: number) => void;
  onTotalPagesChange?: (total: number) => void;

  // Live tool overlays
  pageNumberConfig?: PageNumberPreviewConfig;
  watermarkConfig?: WatermarkPreviewConfig;
  cropConfig?: CropPreviewConfig;
  redactConfig?: RedactPreviewConfig;

  // Interactive Form Designer props (toolId === 'forms')
  formToolMode?: FormDesignerToolMode;
  onFormToolModeChange?: (mode: FormDesignerToolMode) => void;
  newFields?: NewAcroFormFieldSpec[];
  onChangeNewFields?: React.Dispatch<React.SetStateAction<NewAcroFormFieldSpec[]>>;
  textEdits?: DirectTextEditSpec[];
  onChangeTextEdits?: React.Dispatch<React.SetStateAction<DirectTextEditSpec[]>>;
  selectedFieldId?: string | null;
  onSelectField?: (id: string | null) => void;
  selectedTextEditId?: string | null;
  onSelectTextEdit?: (id: string | null) => void;
  defaultMaxWords?: number;
  /** Lock preview chrome at top and scroll ONLY the PDF page canvas within parent flex height */
  fillHeight?: boolean;
}

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}/;
const SSN_OR_CARD_RE = /\b(?:\d{3}-\d{2}-\d{4}|\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4})\b/;

function unitToPt(val: number, unit: 'pt' | 'mm' | 'in'): number {
  const n = Math.max(0, Number.isFinite(val) ? val : 0);
  if (unit === 'mm') return (n * 72) / 25.4;
  if (unit === 'in') return n * 72;
  return n;
}

function cleanBulletPrefix(text: string): string {
  return text
    .replace(/^[\s•·▪▫◦\-–—*☐☑✓✔□■○●◯◉\[\]()]+/, '')
    .replace(/^\d+[.)]\s+/, '')
    .replace(/^[a-zA-Z][.)]\s+/, '')
    .trim();
}

function parseDropdownOptionsFromLines(lines: DetectedPdfTextLine[]): string[] {
  if (lines.length === 1) {
    const raw = lines[0].text.trim();
    // Strip leading "Label:" if user selected "Gender: Male / Female / Other"
    const afterColon = raw.includes(':') ? raw.split(':').slice(1).join(':').trim() : raw;
    const candidate = afterColon || raw;
    const parts = candidate
      .split(/\s*(?:\/|\||,|;|•|·)\s*/)
      .map((s) => cleanBulletPrefix(s))
      .filter(Boolean);
    if (parts.length >= 2) {
      return Array.from(new Set(parts));
    }
    return [cleanBulletPrefix(candidate) || raw, 'Option 2'];
  }
  const opts = lines
    .map((l) => cleanBulletPrefix(l.text) || l.text.trim())
    .filter(Boolean);
  return Array.from(new Set(opts));
}

function inferFieldNameFromLines(lines: DetectedPdfTextLine[], index: number): string {
  const first = lines[0]?.text || '';
  if (first.includes(':')) {
    const prefix = first.split(':')[0].replace(/[^a-zA-Z0-9_ ]/g, '').trim();
    if (prefix.length >= 2 && prefix.length <= 32) {
      return prefix.replace(/\s+/g, '_');
    }
  }
  return `Dropdown_${index + 1}`;
}

export const PdfToolLivePreview: React.FC<PdfToolLivePreviewProps> = ({
  toolId,
  inputBytes,
  outputBytes,
  password = '',
  previewSource,
  onPreviewSourceChange,
  currentPage,
  onPageChange,
  onTotalPagesChange,
  pageNumberConfig,
  watermarkConfig,
  cropConfig,
  redactConfig,
  formToolMode = 'select',
  onFormToolModeChange,
  newFields = [],
  onChangeNewFields,
  textEdits = [],
  onChangeTextEdits,
  selectedFieldId = null,
  onSelectField,
  selectedTextEditId = null,
  onSelectTextEdit,
  defaultMaxWords = 100,
  fillHeight = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [zoom, setZoom] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [pageSizePt, setPageSizePt] = useState({ width: 595.28, height: 841.89 });
  const [cssSize, setCssSize] = useState({ width: 595, height: 842 });
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  // Detected text lines on current page (for Forms direct-edit/dropdown & Redact preview)
  const [detectedLines, setDetectedLines] = useState<DetectedPdfTextLine[]>([]);
  const [loadingLines, setLoadingLines] = useState(false);
  const [selectedLineIds, setSelectedLineIds] = useState<string[]>([]);

  // Active inline text editing directly on the PDF canvas
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const inlineTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Active drag or resize operation on interactive Form Designer items
  const dragStateRef = useRef<{
    kind: 'field' | 'textEdit';
    id: string;
    action: 'move' | 'resize';
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const effectiveSource: 'input' | 'output' =
    previewSource === 'output' && outputBytes
      ? 'output'
      : inputBytes
        ? 'input'
        : outputBytes
          ? 'output'
          : 'input';

  const activeBytes = effectiveSource === 'output' ? outputBytes || null : inputBytes;
  const isInteractiveForms = toolId === 'forms' && effectiveSource === 'input';

  // Reset selected lines and inline editing whenever page, mode, or document changes
  useEffect(() => {
    setSelectedLineIds([]);
    if (formToolMode !== 'edit-text' && formToolMode !== 'select') {
      setEditingTextId(null);
    }
  }, [currentPage, formToolMode, activeBytes]);

  useEffect(() => {
    setEditingTextId(null);
  }, [currentPage, activeBytes]);

  // Auto-focus inline textarea whenever user opens a text edit directly on the PDF
  useEffect(() => {
    if (!editingTextId) return;
    const raf = requestAnimationFrame(() => {
      const el = inlineTextareaRef.current;
      if (el) {
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [editingTextId]);

  // Render PDF page to canvas
  useEffect(() => {
    if (!activeBytes || activeBytes.byteLength === 0) {
      setTotalPages(0);
      setRenderError(null);
      return;
    }

    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;
    let pdfProxy: Awaited<ReturnType<typeof loadPdfJsDocument>> | null = null;

    (async () => {
      setRendering(true);
      setRenderError(null);
      try {
        pdfProxy = await loadPdfJsDocument(activeBytes, password);
        if (cancelled) return;

        const numPages = pdfProxy.numPages;
        setTotalPages(numPages);
        onTotalPagesChange?.(numPages);

        const safePage = Math.max(1, Math.min(numPages, currentPage));
        if (safePage !== currentPage) {
          onPageChange(safePage);
        }

        const page = await pdfProxy.getPage(safePage);
        if (cancelled) {
          page.cleanup();
          return;
        }

        const baseVp = page.getViewport({ scale: 1 });
        // Base fit so A4/Letter renders crisply inside ~640px width at 100% zoom
        const fitScale = Math.min(1.15, 640 / Math.max(1, baseVp.width));
        const visualScale = fitScale * zoom;
        const dpr = Math.min(2, window.devicePixelRatio || 1);

        const renderVp = page.getViewport({ scale: visualScale * dpr });
        const displayW = Math.round(baseVp.width * visualScale);
        const displayH = Math.round(baseVp.height * visualScale);

        setPageSizePt({ width: baseVp.width, height: baseVp.height });
        setCssSize({ width: displayW, height: displayH });

        const canvas = canvasRef.current;
        if (canvas) {
          canvas.width = Math.max(1, Math.round(renderVp.width));
          canvas.height = Math.max(1, Math.round(renderVp.height));
          canvas.style.width = `${displayW}px`;
          canvas.style.height = `${displayH}px`;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            renderTask = page.render({ canvas, canvasContext: ctx, viewport: renderVp }) as unknown as {
              cancel: () => void;
              promise: Promise<void>;
            };
            await renderTask.promise;
          }
        }
        page.cleanup();
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : 'Unable to render PDF preview.';
          if (!msg.toLowerCase().includes('cancelled')) {
            setRenderError(msg);
          }
        }
      } finally {
        if (pdfProxy) {
          await destroyPdfProxy(pdfProxy);
        }
        if (!cancelled) {
          setRendering(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {
        // ignore cancel errors
      }
    };
  }, [activeBytes, currentPage, zoom, password]);

  // Extract clickable text lines for Forms & Redact live preview
  useEffect(() => {
    const needsLines =
      effectiveSource === 'input' &&
      activeBytes &&
      (toolId === 'forms' || toolId === 'redact');
    if (!needsLines || !activeBytes) {
      setDetectedLines([]);
      return;
    }

    let cancelled = false;
    setLoadingLines(true);
    (async () => {
      try {
        const res = await extractPageTextLinesForFormDesigner(activeBytes, currentPage, password);
        if (!cancelled) {
          setDetectedLines(res.lines);
        }
      } catch {
        if (!cancelled) setDetectedLines([]);
      } finally {
        if (!cancelled) setLoadingLines(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeBytes, currentPage, password, toolId, effectiveSource]);

  const displayScale = cssSize.width / Math.max(1, pageSizePt.width);

  // Page-number live overlay calculation
  const livePageNumberOverlay = useMemo(() => {
    if (toolId !== 'page-numbers' || effectiveSource !== 'input' || !pageNumberConfig || totalPages === 0) {
      return null;
    }
    const pageIdx = currentPage - 1;
    const startPageIdx = Math.max(0, (pageNumberConfig.startPage ?? 1) - 1);
    const selectedIndices = new Set(parsePageRange(pageNumberConfig.pageRange, totalPages));
    if (pageIdx < startPageIdx || !selectedIndices.has(pageIdx)) {
      return { hidden: true as const };
    }
    const startNumber = pageNumberConfig.startNumber ?? 1;
    const numberedTotal = Math.max(1, totalPages - startPageIdx + (startNumber - 1));
    const displayNum = startNumber + (pageIdx - startPageIdx);
    let label = String(displayNum);
    if (pageNumberConfig.format === 'x-of-n') label = `${displayNum} / ${numberedTotal}`;
    else if (pageNumberConfig.format === 'page-x-of-n') label = `Page ${displayNum} of ${numberedTotal}`;
    else if (pageNumberConfig.format === 'dash-x-dash') label = `- ${displayNum} -`;

    const isTop = pageNumberConfig.position.startsWith('top-');
    const isLeft = pageNumberConfig.position.endsWith('-left');
    const isRight = pageNumberConfig.position.endsWith('-right');
    const marginPx = Math.max(6, pageNumberConfig.marginPt * displayScale);
    const fontPx = Math.max(8, pageNumberConfig.fontSize * displayScale);

    return {
      hidden: false as const,
      label,
      isTop,
      isLeft,
      isRight,
      marginPx,
      fontPx,
      color: pageNumberConfig.colorHex || '#334155',
    };
  }, [toolId, effectiveSource, pageNumberConfig, totalPages, currentPage, displayScale]);

  // Watermark live overlay calculation
  const showWatermarkOverlay = useMemo(() => {
    if (toolId !== 'watermark' || effectiveSource !== 'input' || !watermarkConfig || totalPages === 0) {
      return false;
    }
    const selected = new Set(parsePageRange(watermarkConfig.pageRange, totalPages));
    return selected.has(currentPage - 1);
  }, [toolId, effectiveSource, watermarkConfig, totalPages, currentPage]);

  // Crop live overlay calculation
  const cropOverlayPx = useMemo(() => {
    if (toolId !== 'crop' || effectiveSource !== 'input' || !cropConfig || totalPages === 0) {
      return null;
    }
    const selected = new Set(parsePageRange(cropConfig.pageRange, totalPages));
    if (!selected.has(currentPage - 1)) return null;

    const topPt = Math.min(pageSizePt.height * 0.48, unitToPt(cropConfig.top, cropConfig.unit));
    const bottomPt = Math.min(pageSizePt.height * 0.48, unitToPt(cropConfig.bottom, cropConfig.unit));
    const leftPt = Math.min(pageSizePt.width * 0.48, unitToPt(cropConfig.left, cropConfig.unit));
    const rightPt = Math.min(pageSizePt.width * 0.48, unitToPt(cropConfig.right, cropConfig.unit));

    return {
      top: topPt * displayScale,
      right: rightPt * displayScale,
      bottom: bottomPt * displayScale,
      left: leftPt * displayScale,
      remainingW: Math.max(0, Math.round(pageSizePt.width - leftPt - rightPt)),
      remainingH: Math.max(0, Math.round(pageSizePt.height - topPt - bottomPt)),
    };
  }, [toolId, effectiveSource, cropConfig, totalPages, currentPage, pageSizePt, displayScale]);

  // Redact live overlay calculation
  const matchedRedactLines = useMemo(() => {
    if (toolId !== 'redact' || effectiveSource !== 'input' || !redactConfig) return [];
    const kws = redactConfig.keywords.map((k) => k.trim().toLowerCase()).filter(Boolean);
    return detectedLines.filter((line) => {
      const lower = line.text.toLowerCase();
      if (kws.some((kw) => lower.includes(kw))) return true;
      if (redactConfig.redactEmails && EMAIL_RE.test(line.text)) return true;
      if (redactConfig.redactPhones && PHONE_RE.test(line.text)) return true;
      if (redactConfig.redactSsn && SSN_OR_CARD_RE.test(line.text)) return true;
      return false;
    });
  }, [toolId, effectiveSource, redactConfig, detectedLines]);

  // Page-specific form designer items
  const pageFields = useMemo(
    () => newFields.filter((f) => f.pageNumber === currentPage),
    [newFields, currentPage],
  );
  const pageTextEdits = useMemo(
    () => textEdits.filter((e) => e.pageNumber === currentPage),
    [textEdits, currentPage],
  );

  // Convert pointer event into PDF points (top-left origin)
  const clientToPdfPt = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x: 40, y: 40 };
    const cssX = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const cssY = Math.max(0, Math.min(rect.height, clientY - rect.top));
    return {
      x: Math.round((cssX / Math.max(0.01, displayScale)) * 10) / 10,
      y: Math.round((cssY / Math.max(0.01, displayScale)) * 10) / 10,
    };
  };

  // Click on canvas stage (for placing fields or adding new text label)
  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isInteractiveForms) return;
    if (e.target !== e.currentTarget) return;

    // Clicking outside while actively typing commits & exits inline typing cleanly
    if (editingTextId) {
      setEditingTextId(null);
      if (formToolMode === 'select') {
        onSelectField?.(null);
        onSelectTextEdit?.(null);
      }
      return;
    }

    if (formToolMode === 'select') {
      onSelectField?.(null);
      onSelectTextEdit?.(null);
      return;
    }

    if (formToolMode === 'dropdown-lines' || formToolMode === 'omr-lines') {
      return;
    }

    const pt = clientToPdfPt(e.clientX, e.clientY);

    if (formToolMode === 'edit-text' && onChangeTextEdits) {
      const id = `te_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const w = 200;
      const h = 22;
      const x = Math.max(8, Math.min(pageSizePt.width - w - 8, pt.x - 10));
      const y = Math.max(8, Math.min(pageSizePt.height - h - 8, pt.y - h / 2));
      const spec: DirectTextEditSpec = {
        id,
        pageNumber: currentPage,
        x: Math.round(x),
        y: Math.round(y),
        width: w,
        height: h,
        newText: '',
        fontSize: 11,
        colorHex: '#0f172a',
        bold: false,
        // Automatically mask underlying scan pixels when PDF has no selectable text layer
        coverBackground: detectedLines.length === 0,
      };
      onChangeTextEdits((prev) => [...prev, spec]);
      onSelectField?.(null);
      onSelectTextEdit?.(id);
      setEditingTextId(id);
      return;
    }

    if (!onChangeNewFields) return;

    if (formToolMode === 'omr') {
      const existingOmrCount = newFields.filter((f) => f.kind === 'omr').length;
      const qNum = existingOmrCount + 1;
      const defaultOpts = ['A', 'B', 'C', 'D'];
      const qLabel = `Q${qNum}.`;
      const dims = computeOmrBoundingBox({
        options: defaultOpts,
        omrLayout: 'horizontal',
        omrBubbleSize: 16,
        omrBubbleGap: 14,
        omrShowQuestionLabel: true,
        omrQuestionLabel: qLabel,
      });
      const id = `nf_omr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const x = Math.max(8, Math.min(pageSizePt.width - dims.width - 8, pt.x - dims.width / 2));
      const y = Math.max(8, Math.min(pageSizePt.height - dims.height - 8, pt.y - dims.height / 2));
      const spec: NewAcroFormFieldSpec = {
        id,
        name: `MCQ_Q${qNum}`,
        kind: 'omr',
        pageNumber: currentPage,
        x: Math.round(x),
        y: Math.round(y),
        width: dims.width,
        height: dims.height,
        options: defaultOpts,
        defaultValue: '',
        omrLayout: 'horizontal',
        omrMultiSelect: false,
        omrBubbleSize: 16,
        omrBubbleGap: 14,
        omrShowQuestionLabel: true,
        omrQuestionLabel: qLabel,
        omrColorHex: '#0f172a',
        omrSelectedOptions: [],
      };
      onChangeNewFields((prev) => [...prev, spec]);
      onSelectTextEdit?.(null);
      onSelectField?.(id);
      return;
    }

    const kindMap: Record<
      Exclude<FormDesignerToolMode, 'select' | 'edit-text' | 'dropdown-lines' | 'omr' | 'omr-lines'>,
      { kind: NewAcroFormFieldSpec['kind']; w: number; h: number; prefix: string }
    > = {
      text: { kind: 'text', w: 180, h: 24, prefix: 'Text_Field' },
      textarea: { kind: 'textarea', w: 300, h: 86, prefix: 'Description' },
      dropdown: { kind: 'dropdown', w: 190, h: 24, prefix: 'Dropdown' },
      checkbox: { kind: 'checkbox', w: 18, h: 18, prefix: 'Checkbox' },
      date: { kind: 'date', w: 130, h: 24, prefix: 'Date' },
      signature: { kind: 'signature', w: 200, h: 40, prefix: 'Signature' },
    };

    const meta = kindMap[formToolMode as keyof typeof kindMap];
    if (!meta) return;

    const id = `nf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const x = Math.max(8, Math.min(pageSizePt.width - meta.w - 8, pt.x - meta.w / 2));
    const y = Math.max(8, Math.min(pageSizePt.height - meta.h - 8, pt.y - meta.h / 2));
    const spec: NewAcroFormFieldSpec = {
      id,
      name: `${meta.prefix}_${newFields.length + 1}`,
      kind: meta.kind,
      pageNumber: currentPage,
      x: Math.round(x),
      y: Math.round(y),
      width: meta.w,
      height: meta.h,
      defaultValue: '',
      placeholder: meta.kind === 'date' ? 'YYYY-MM-DD' : '',
      maxWords: meta.kind === 'textarea' ? defaultMaxWords : undefined,
      options: meta.kind === 'dropdown' ? ['Option 1', 'Option 2', 'Option 3'] : undefined,
      signatureMode: meta.kind === 'signature' ? 'native-sig' : undefined,
      fontFamily: 'Helvetica',
      fontSize: 10,
      textColorHex: '#0f172a',
      textAlign: 'left',
    };
    onChangeNewFields((prev) => [...prev, spec]);
    onSelectTextEdit?.(null);
    onSelectField?.(id);
    onFormToolModeChange?.('select');
  };

  // Click on a detected PDF text line (for edit-text, dropdown-lines, OR omr-lines mode)
  const handleClickDetectedLine = (e: React.MouseEvent, line: DetectedPdfTextLine) => {
    e.stopPropagation();
    if (!isInteractiveForms) return;

    if (formToolMode === 'edit-text' && onChangeTextEdits) {
      // Check if an edit already exists right over this line
      const existing = pageTextEdits.find(
        (ed) => Math.abs(ed.x - line.x) < 6 && Math.abs(ed.y - line.y) < 6,
      );
      if (existing) {
        onSelectField?.(null);
        onSelectTextEdit?.(existing.id);
        setEditingTextId(existing.id);
        return;
      }
      const id = `te_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const spec: DirectTextEditSpec = {
        id,
        pageNumber: currentPage,
        x: line.x,
        y: line.y,
        width: Math.max(line.width + 18, 84),
        height: Math.max(line.height + 4, 18),
        originalText: line.text,
        newText: line.text,
        fontSize: Math.max(8, Math.min(32, Math.round(line.fontSize))),
        colorHex: '#0f172a',
        bold: false,
        coverBackground: true,
      };
      onChangeTextEdits((prev) => [...prev, spec]);
      onSelectField?.(null);
      onSelectTextEdit?.(id);
      setEditingTextId(id);
      return;
    }

    if (formToolMode === 'dropdown-lines' || formToolMode === 'omr-lines') {
      setSelectedLineIds((prev) =>
        prev.includes(line.id) ? prev.filter((id) => id !== line.id) : [...prev, line.id],
      );
    }
  };

  // Convert currently selected PDF MCQ choice lines into aligned circular OMR Bubbles
  const handleConvertSelectedLinesToOmr = () => {
    if (!onChangeNewFields || selectedLineIds.length === 0) return;
    const chosen = selectedLineIds
      .map((id) => detectedLines.find((l) => l.id === id))
      .filter((l): l is DetectedPdfTextLine => Boolean(l));
    if (chosen.length === 0) return;

    const sorted = [...chosen].sort((a, b) => (Math.abs(a.y - b.y) > 4 ? a.y - b.y : a.x - b.x));
    const existingOmrCount = newFields.filter((f) => f.kind === 'omr').length;
    const qNum = existingOmrCount + 1;
    const bubbleSize = 15;

    if (sorted.length === 1) {
      // Single line like "A) Yes / B) No / C) Maybe" -> place clean horizontal OMR bubble row directly below
      const opts = parseDropdownOptionsFromLines(sorted);
      const bubbleLabels = opts.map((o, i) => getOmrBubbleCode(o, i));
      const dims = computeOmrBoundingBox({
        options: bubbleLabels,
        omrLayout: 'horizontal',
        omrBubbleSize: bubbleSize,
        omrBubbleGap: 14,
        omrShowQuestionLabel: false,
      });
      const id = `nf_omr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const baseX = Math.max(8, Math.min(pageSizePt.width - dims.width - 8, sorted[0].x));
      const baseY = Math.max(8, Math.min(pageSizePt.height - dims.height - 8, sorted[0].y + sorted[0].height + 4));
      const spec: NewAcroFormFieldSpec = {
        id,
        name: `MCQ_Q${qNum}`,
        kind: 'omr',
        pageNumber: currentPage,
        x: Math.round(baseX),
        y: Math.round(baseY),
        width: dims.width,
        height: dims.height,
        options: bubbleLabels,
        defaultValue: '',
        omrLayout: 'horizontal',
        omrMultiSelect: false,
        omrBubbleSize: bubbleSize,
        omrBubbleGap: 14,
        omrShowQuestionLabel: false,
        omrQuestionLabel: `Q${qNum}.`,
        omrColorHex: '#0f172a',
        omrSelectedOptions: [],
      };
      onChangeNewFields((prev) => [...prev, spec]);
      setSelectedLineIds([]);
      onSelectTextEdit?.(null);
      onSelectField?.(id);
      return;
    }

    // Multiple lines selected -> place one circular OMR bubble right to the left of each choice line!
    const absPositions = sorted.map((line, idx) => {
      const code = getOmrBubbleCode(line.text, idx);
      const bx = Math.max(6, line.x - bubbleSize - 6);
      const by = Math.max(6, line.y + (line.height - bubbleSize) / 2);
      return { label: code, bx, by };
    });
    const minX = Math.min(...absPositions.map((p) => p.bx));
    const minY = Math.min(...absPositions.map((p) => p.by));
    const relPositions = absPositions.map((p) => ({
      label: p.label,
      dx: Math.round((p.bx - minX) * 10) / 10,
      dy: Math.round((p.by - minY) * 10) / 10,
    }));
    const options = absPositions.map((p) => p.label);
    const dims = computeOmrBoundingBox({
      options,
      omrBubbleSize: bubbleSize,
      omrItemPositions: relPositions,
      omrShowQuestionLabel: false,
    });

    const id = `nf_omr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const spec: NewAcroFormFieldSpec = {
      id,
      name: `MCQ_Q${qNum}`,
      kind: 'omr',
      pageNumber: currentPage,
      x: Math.round(minX),
      y: Math.round(minY),
      width: dims.width,
      height: dims.height,
      options,
      defaultValue: '',
      omrLayout: 'vertical',
      omrMultiSelect: false,
      omrBubbleSize: bubbleSize,
      omrBubbleGap: 12,
      omrShowQuestionLabel: false,
      omrQuestionLabel: `Q${qNum}.`,
      omrColorHex: '#0f172a',
      omrSelectedOptions: [],
      omrItemPositions: relPositions,
    };

    onChangeNewFields((prev) => [...prev, spec]);
    setSelectedLineIds([]);
    onSelectTextEdit?.(null);
    onSelectField?.(id);
  };

  // 1-click Auto-Detect all MCQ option sequences (a/b/c/d) on current PDF page and attach aligned Line OMR bubbles
  const handleAutoDetectPageMcqsToOmr = () => {
    if (!onChangeNewFields || detectedLines.length === 0) return;
    const optLineRe = /^\s*(?:\(?[a-eA-E][.):\]]|\([a-eA-E]\))\s+/;
    const sorted = [...detectedLines].sort((a, b) => (Math.abs(a.y - b.y) > 4 ? a.y - b.y : a.x - b.x));
    const groups: DetectedPdfTextLine[][] = [];
    let currentGroup: DetectedPdfTextLine[] = [];

    const flushGroup = () => {
      if (currentGroup.length >= 2) {
        groups.push([...currentGroup]);
      }
      currentGroup = [];
    };

    for (const ln of sorted) {
      const txt = ln.text.trim();
      if (optLineRe.test(txt)) {
        const letterMatch = txt.match(/^\s*\(?([a-eA-E])/);
        const letter = letterMatch ? letterMatch[1].toUpperCase() : '';
        // If 'A' restarts while we already collected options, start a fresh MCQ group
        if (letter === 'A' && currentGroup.length >= 2) {
          flushGroup();
        }
        currentGroup.push(ln);
      } else {
        flushGroup();
      }
    }
    flushGroup();

    if (groups.length === 0) return;

    const bubbleSize = 15;
    const startQ = newFields.filter((f) => f.kind === 'omr').length + 1;
    const now = Date.now();
    const created: NewAcroFormFieldSpec[] = [];

    groups.forEach((grp, gIdx) => {
      const qNum = startQ + gIdx;
      const absPositions = grp.map((line, idx) => {
        const code = getOmrBubbleCode(line.text, idx);
        const bx = Math.max(6, line.x - bubbleSize - 6);
        const by = Math.max(6, line.y + (line.height - bubbleSize) / 2);
        return { label: code, bx, by };
      });
      const minX = Math.min(...absPositions.map((p) => p.bx));
      const minY = Math.min(...absPositions.map((p) => p.by));
      const relPositions = absPositions.map((p) => ({
        label: p.label,
        dx: Math.round((p.bx - minX) * 10) / 10,
        dy: Math.round((p.by - minY) * 10) / 10,
      }));
      const options = absPositions.map((p) => p.label);
      const dims = computeOmrBoundingBox({
        options,
        omrBubbleSize: bubbleSize,
        omrItemPositions: relPositions,
        omrShowQuestionLabel: false,
      });
      created.push({
        id: `nf_omr_auto_${now}_${gIdx}`,
        name: `MCQ_Q${qNum}`,
        kind: 'omr',
        pageNumber: currentPage,
        x: Math.round(minX),
        y: Math.round(minY),
        width: dims.width,
        height: dims.height,
        options,
        defaultValue: '',
        omrLayout: 'vertical',
        omrMultiSelect: false,
        omrBubbleSize: bubbleSize,
        omrBubbleGap: 12,
        omrShowQuestionLabel: false,
        omrQuestionLabel: `Q${qNum}.`,
        omrColorHex: '#0f172a',
        omrSelectedOptions: [],
        omrItemPositions: relPositions,
      });
    });

    if (created.length > 0) {
      onChangeNewFields((prev) => [...prev, ...created]);
      setSelectedLineIds([]);
      onSelectTextEdit?.(null);
      onSelectField?.(created[0].id);
    }
  };

  // Convert currently selected PDF lines into a single interactive Dropdown field
  const handleConvertSelectedLinesToDropdown = () => {
    if (!onChangeNewFields || selectedLineIds.length === 0) return;
    const chosen = selectedLineIds
      .map((id) => detectedLines.find((l) => l.id === id))
      .filter((l): l is DetectedPdfTextLine => Boolean(l));
    if (chosen.length === 0) return;

    const sorted = [...chosen].sort((a, b) => (Math.abs(a.y - b.y) > 4 ? a.y - b.y : a.x - b.x));
    const options = parseDropdownOptionsFromLines(sorted);
    const minX = Math.min(...sorted.map((l) => l.x));
    const minY = Math.min(...sorted.map((l) => l.y));
    const maxW = Math.max(...sorted.map((l) => l.width));
    const dropdownW = Math.max(130, Math.min(pageSizePt.width - minX - 16, Math.round(maxW + 34)));
    const dropdownH = 24;

    const id = `nf_dd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const spec: NewAcroFormFieldSpec = {
      id,
      name: inferFieldNameFromLines(sorted, newFields.length),
      kind: 'dropdown',
      pageNumber: currentPage,
      x: Math.round(minX),
      y: Math.round(minY),
      width: dropdownW,
      height: dropdownH,
      options,
      defaultValue: options[0] || '',
      fontSize: 10,
      coverRects: sorted.map((l) => ({
        x: Math.max(0, l.x - 1),
        y: Math.max(0, l.y - 1),
        width: l.width + 4,
        height: l.height + 2,
      })),
    };

    onChangeNewFields((prev) => [...prev, spec]);
    setSelectedLineIds([]);
    onSelectTextEdit?.(null);
    onSelectField?.(id);
    onFormToolModeChange?.('select');
  };

  // Pointer drag / resize handlers for placed items
  const startPointerDrag = (
    e: React.PointerEvent,
    kind: 'field' | 'textEdit',
    id: string,
    action: 'move' | 'resize',
    orig: { x: number; y: number; width: number; height: number },
  ) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    if (kind === 'field') {
      onSelectTextEdit?.(null);
      onSelectField?.(id);
    } else {
      onSelectField?.(null);
      onSelectTextEdit?.(id);
    }
    dragStateRef.current = {
      kind,
      id,
      action,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: orig.x,
      origY: orig.y,
      origW: orig.width,
      origH: orig.height,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const drag = dragStateRef.current;
    if (!drag) return;
    e.stopPropagation();
    const dxPt = (e.clientX - drag.startClientX) / Math.max(0.01, displayScale);
    const dyPt = (e.clientY - drag.startClientY) / Math.max(0.01, displayScale);

    if (drag.kind === 'field' && onChangeNewFields) {
      onChangeNewFields((prev) =>
        prev.map((item) => {
          if (item.id !== drag.id) return item;
          if (drag.action === 'move') {
            return {
              ...item,
              x: Math.round(Math.max(4, Math.min(pageSizePt.width - item.width - 4, drag.origX + dxPt))),
              y: Math.round(Math.max(4, Math.min(pageSizePt.height - item.height - 4, drag.origY + dyPt))),
            };
          }
          const minW = item.kind === 'checkbox' ? 14 : 44;
          const minH = item.kind === 'textarea' ? 40 : 14;
          return {
            ...item,
            width: Math.round(Math.max(minW, Math.min(pageSizePt.width - item.x - 4, drag.origW + dxPt))),
            height: Math.round(Math.max(minH, Math.min(pageSizePt.height - item.y - 4, drag.origH + dyPt))),
          };
        }),
      );
    } else if (drag.kind === 'textEdit' && onChangeTextEdits) {
      onChangeTextEdits((prev) =>
        prev.map((item) => {
          if (item.id !== drag.id) return item;
          if (drag.action === 'move') {
            return {
              ...item,
              x: Math.round(Math.max(4, Math.min(pageSizePt.width - item.width - 4, drag.origX + dxPt))),
              y: Math.round(Math.max(4, Math.min(pageSizePt.height - item.height - 4, drag.origY + dyPt))),
            };
          }
          return {
            ...item,
            width: Math.round(Math.max(36, Math.min(pageSizePt.width - item.x - 4, drag.origW + dxPt))),
            height: Math.round(Math.max(14, Math.min(pageSizePt.height - item.y - 4, drag.origH + dyPt))),
          };
        }),
      );
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!dragStateRef.current) return;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    dragStateRef.current = null;
  };

  const placementHint = useMemo(() => {
    if (!isInteractiveForms) return null;
    if (formToolMode === 'edit-text') {
      if (!loadingLines && detectedLines.length === 0) {
        return 'Scanned PDF detected — click anywhere on the page to place a whiteout text box and type directly over it.';
      }
      return 'Click any highlighted PDF text line to type and edit directly in-place, or click blank space to add new text.';
    }
    if (formToolMode === 'dropdown-lines') {
      return 'Click 1 line with options (e.g. "Yes / No / Maybe") or multiple option lines, then click Convert to Dropdown.';
    }
    if (formToolMode === 'omr-lines') {
      return 'Click MCQ choice lines on the PDF (e.g. A, B, C, D) to place circular OMR bubbles aligned beside each choice.';
    }
    if (formToolMode === 'select') {
      return 'Drag any field or text box to move it, double-click any text box to type directly, or click a selected OMR bubble to toggle.';
    }
    const labels: Record<string, string> = {
      text: 'Text Field',
      textarea: `Descriptive Text Box (Max ${defaultMaxWords} words)`,
      dropdown: 'Dropdown Menu',
      omr: 'OMR Answer Bubble Row (A B C D)',
      checkbox: 'Checkbox',
      date: 'Date Field',
      signature: 'Signature Box',
    };
    return `Click anywhere on the PDF page below to place a ${labels[formToolMode] || 'Form Field'}.`;
  }, [isInteractiveForms, formToolMode, defaultMaxWords, loadingLines, detectedLines.length]);

  if (!activeBytes) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/70 dark:bg-[#111827]/70 p-8 text-center space-y-2">
        <Eye className="w-6 h-6 mx-auto text-slate-400" />
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          Live Document Preview
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          {toolId === 'forms'
            ? 'Upload a PDF, Word (.docx), or Excel (.xlsx/.csv) file—or pick a PDF from your Library—to edit text directly and place fillable fields on the live page.'
            : 'Select a PDF from your Library, upload a local file, or run a conversion to preview every page live right here.'}
        </p>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden shadow-xs ${
        fillHeight ? 'h-full flex flex-col min-h-0' : ''
      }`}
    >
      {/* Preview Toolbar (frozen when fillHeight is enabled) */}
      <div className="shrink-0 px-3.5 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/70 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
            {effectiveSource === 'output' ? (
              <FileCheck2 className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Eye className="w-3.5 h-3.5 text-blue-600" />
            )}
            {effectiveSource === 'output' ? 'Generated Output Preview' : 'Live PDF Preview'}
          </span>

          {/* Input vs Output Switcher */}
          {inputBytes && outputBytes && (
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden text-[11px] bg-white dark:bg-slate-950">
              <button
                type="button"
                onClick={() => onPreviewSourceChange('input')}
                className={`px-2.5 py-1 font-medium transition-colors ${
                  effectiveSource === 'input'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                Live Edit / Input
              </button>
              <button
                type="button"
                onClick={() => onPreviewSourceChange('output')}
                className={`px-2.5 py-1 font-medium transition-colors ${
                  effectiveSource === 'output'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                Generated Output
              </button>
            </div>
          )}

          {/* Contextual Live Status Chips */}
          {toolId === 'crop' && cropOverlayPx && (
            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900 tabular-nums">
              Kept area: {cropOverlayPx.remainingW} × {cropOverlayPx.remainingH} pt
            </span>
          )}
          {toolId === 'redact' && effectiveSource === 'input' && (
            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900 tabular-nums">
              {matchedRedactLines.length} match(es) on page {currentPage}
            </span>
          )}
          {toolId === 'page-numbers' && livePageNumberOverlay?.hidden && (
            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              Page {currentPage} skipped by range/start settings
            </span>
          )}
        </div>

        {/* Page Navigation & Zoom */}
        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1 py-0.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
              title="Previous page"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-medium px-1.5 tabular-nums text-slate-700 dark:text-slate-200">
              Page {Math.min(currentPage, Math.max(1, totalPages))} / {Math.max(1, totalPages)}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
              title="Next page"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1 py-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, Math.round((z - 0.15) * 100) / 100))}
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="text-[11px] font-medium px-1.5 tabular-nums text-slate-700 dark:text-slate-200 hover:underline"
              title="Reset zoom"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.8, Math.round((z + 0.15) * 100) / 100))}
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Contextual Hint / Frozen Line-to-OMR & Line-to-Dropdown Bar */}
      {isInteractiveForms && (
        <div className="shrink-0 px-3.5 py-2 border-b border-slate-200 dark:border-slate-800 bg-blue-50/70 dark:bg-blue-950/30 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-blue-900 dark:text-blue-200">
            <Sparkles className="w-3.5 h-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
            <span>{placementHint}</span>
            {loadingLines && <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" />}
          </div>
          {(formToolMode === 'dropdown-lines' || formToolMode === 'omr-lines' || formToolMode === 'omr') && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(formToolMode === 'dropdown-lines' || formToolMode === 'omr-lines') && (
                <span
                  className={`text-[11px] font-semibold tabular-nums ${
                    formToolMode === 'omr-lines'
                      ? 'text-violet-800 dark:text-violet-300'
                      : 'text-emerald-800 dark:text-emerald-300'
                  }`}
                >
                  {selectedLineIds.length} line(s) selected
                </span>
              )}
              {formToolMode === 'omr-lines' && (
                <>
                  <button
                    type="button"
                    disabled={selectedLineIds.length === 0}
                    onClick={handleConvertSelectedLinesToOmr}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-violet-600 hover:bg-violet-700 disabled:opacity-45 text-white"
                  >
                    <CircleDot className="w-3.5 h-3.5" />
                    Convert to OMR Bubbles
                  </button>
                  <button
                    type="button"
                    disabled={detectedLines.length === 0}
                    onClick={handleAutoDetectPageMcqsToOmr}
                    title="Auto-detect all MCQ option lines (a/b/c/d) on this page and attach circular OMR bubbles"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border border-violet-300 dark:border-violet-700 bg-white dark:bg-slate-900 text-violet-800 dark:text-violet-200 hover:bg-violet-100 disabled:opacity-45"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Auto Page MCQs → OMR
                  </button>
                </>
              )}
              {formToolMode === 'dropdown-lines' && (
                <button
                  type="button"
                  disabled={selectedLineIds.length === 0}
                  onClick={handleConvertSelectedLinesToDropdown}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white"
                >
                  <ListChecks className="w-3.5 h-3.5" />
                  Convert to Dropdown
                </button>
              )}
              {selectedLineIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedLineIds([])}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                >
                  <X className="w-3 h-3" />
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => onFormToolModeChange?.('select')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold bg-slate-800 text-white hover:bg-slate-700"
              >
                Done
              </button>
            </div>
          )}
        </div>
      )}

      {/* Canvas Viewport (only the PDF page scrolls while toolbars remain frozen!) */}
      <div
        className={`relative bg-slate-200/75 dark:bg-slate-950/90 p-4 overflow-auto flex justify-center items-start ${
          fillHeight ? 'flex-1 min-h-0' : 'max-h-[680px]'
        }`}
      >
        {renderError ? (
          <div className="p-6 text-xs text-rose-700 dark:text-rose-300 text-center max-w-md">
            {renderError}
          </div>
        ) : (
          <div
            ref={stageRef}
            onClick={handleStageClick}
            className={`relative bg-white shadow-lg border border-slate-300 dark:border-slate-700 select-none shrink-0 ${
              isInteractiveForms &&
              formToolMode !== 'select' &&
              formToolMode !== 'dropdown-lines' &&
              formToolMode !== 'omr-lines'
                ? 'cursor-crosshair'
                : 'cursor-default'
            }`}
            style={{ width: cssSize.width, height: cssSize.height }}
          >
            <canvas ref={canvasRef} className="block pointer-events-none" />

            {/* Loading spinner overlay */}
            {rendering && (
              <div className="absolute inset-0 bg-white/55 dark:bg-slate-950/55 flex items-center justify-center pointer-events-none z-40">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium shadow-sm">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                  Rendering page {currentPage}...
                </div>
              </div>
            )}

            {/* 1. LIVE OVERLAY: PAGE NUMBERS */}
            {livePageNumberOverlay && !livePageNumberOverlay.hidden && (
              <div
                className="absolute pointer-events-none z-20 font-sans whitespace-nowrap"
                style={{
                  top: livePageNumberOverlay.isTop ? livePageNumberOverlay.marginPx : undefined,
                  bottom: !livePageNumberOverlay.isTop ? livePageNumberOverlay.marginPx : undefined,
                  left: livePageNumberOverlay.isLeft
                    ? livePageNumberOverlay.marginPx
                    : !livePageNumberOverlay.isRight
                      ? '50%'
                      : undefined,
                  right: livePageNumberOverlay.isRight ? livePageNumberOverlay.marginPx : undefined,
                  transform:
                    !livePageNumberOverlay.isLeft && !livePageNumberOverlay.isRight
                      ? 'translateX(-50%)'
                      : undefined,
                  fontSize: `${livePageNumberOverlay.fontPx}px`,
                  color: livePageNumberOverlay.color,
                  lineHeight: 1.1,
                }}
              >
                <span className="px-1.5 py-0.5 rounded bg-blue-500/10 ring-1 ring-blue-500/40">
                  {livePageNumberOverlay.label}
                </span>
              </div>
            )}

            {/* 2. LIVE OVERLAY: WATERMARK */}
            {showWatermarkOverlay && watermarkConfig && (
              <div className="absolute inset-0 overflow-hidden pointer-events-none z-20">
                {watermarkConfig.tiled ? (
                  <div className="w-full h-full grid grid-cols-3 grid-rows-3 place-items-center">
                    {Array.from({ length: 9 }).map((_, idx) => (
                      <div
                        key={idx}
                        style={{
                          opacity: watermarkConfig.opacity,
                          transform: `rotate(${-watermarkConfig.angle}deg)`,
                          color: watermarkConfig.colorHex,
                          fontSize: `${Math.max(10, watermarkConfig.fontSize * 0.58 * displayScale)}px`,
                        }}
                        className="font-bold whitespace-nowrap select-none"
                      >
                        {watermarkConfig.mode === 'image' && watermarkConfig.imageDataUrl ? (
                          <img
                            src={watermarkConfig.imageDataUrl}
                            alt="Watermark"
                            className="max-w-[90px] max-h-[60px] object-contain"
                          />
                        ) : (
                          watermarkConfig.text || 'CONFIDENTIAL'
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <div
                      style={{
                        opacity: watermarkConfig.opacity,
                        transform: `rotate(${-watermarkConfig.angle}deg)`,
                        color: watermarkConfig.colorHex,
                        fontSize: `${Math.max(12, watermarkConfig.fontSize * displayScale)}px`,
                      }}
                      className="font-bold whitespace-nowrap select-none"
                    >
                      {watermarkConfig.mode === 'image' && watermarkConfig.imageDataUrl ? (
                        <img
                          src={watermarkConfig.imageDataUrl}
                          alt="Watermark"
                          className="max-w-[220px] max-h-[160px] object-contain"
                        />
                      ) : (
                        watermarkConfig.text || 'CONFIDENTIAL'
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 3. LIVE OVERLAY: CROP MARGINS */}
            {cropOverlayPx && (
              <div className="absolute inset-0 pointer-events-none z-20">
                {/* Top mask */}
                <div
                  className="absolute top-0 left-0 right-0 bg-rose-900/35"
                  style={{ height: cropOverlayPx.top }}
                />
                {/* Bottom mask */}
                <div
                  className="absolute bottom-0 left-0 right-0 bg-rose-900/35"
                  style={{ height: cropOverlayPx.bottom }}
                />
                {/* Left mask */}
                <div
                  className="absolute left-0 bg-rose-900/35"
                  style={{
                    top: cropOverlayPx.top,
                    bottom: cropOverlayPx.bottom,
                    width: cropOverlayPx.left,
                  }}
                />
                {/* Right mask */}
                <div
                  className="absolute right-0 bg-rose-900/35"
                  style={{
                    top: cropOverlayPx.top,
                    bottom: cropOverlayPx.bottom,
                    width: cropOverlayPx.right,
                  }}
                />
                {/* Safe crop area dashed border */}
                <div
                  className="absolute border-2 border-dashed border-blue-600"
                  style={{
                    top: cropOverlayPx.top,
                    right: cropOverlayPx.right,
                    bottom: cropOverlayPx.bottom,
                    left: cropOverlayPx.left,
                  }}
                />
              </div>
            )}

            {/* 4. LIVE OVERLAY: PERMANENT REDACT MATCHES */}
            {toolId === 'redact' && effectiveSource === 'input' && matchedRedactLines.length > 0 && (
              <div className="absolute inset-0 pointer-events-none z-20">
                {matchedRedactLines.map((line) => (
                  <div
                    key={line.id}
                    className="absolute bg-slate-950/90 border border-rose-500 flex items-center justify-center overflow-hidden"
                    style={{
                      left: line.x * displayScale,
                      top: line.y * displayScale,
                      width: Math.max(24, line.width * displayScale),
                      height: Math.max(12, line.height * displayScale),
                    }}
                  >
                    {redactConfig?.label && (
                      <span
                        className="text-white font-bold tracking-wider truncate px-1"
                        style={{ fontSize: `${Math.max(7, Math.min(11, line.height * displayScale * 0.65))}px` }}
                      >
                        {redactConfig.label}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* 5. INTERACTIVE FORM DESIGNER: CLICKABLE DETECTED PDF LINES */}
            {isInteractiveForms &&
              (formToolMode === 'edit-text' ||
                formToolMode === 'dropdown-lines' ||
                formToolMode === 'omr-lines') && (
                <div className="absolute inset-0 z-40 pointer-events-none">
                  {detectedLines.map((line) => {
                    const orderIdx = selectedLineIds.indexOf(line.id);
                    const isPicked = orderIdx >= 0;
                    const isDropdownMode = formToolMode === 'dropdown-lines';
                    const isOmrMode = formToolMode === 'omr-lines';
                    return (
                      <button
                        key={line.id}
                        type="button"
                        onClick={(e) => handleClickDetectedLine(e, line)}
                        title={
                          isOmrMode
                            ? `Click to ${isPicked ? 'deselect' : 'select'} MCQ option line for OMR bubble: "${line.text}"`
                            : isDropdownMode
                              ? `Click to ${isPicked ? 'deselect' : 'select'} line for Dropdown: "${line.text}"`
                              : `Click to edit text in-place: "${line.text}"`
                        }
                        className={`absolute pointer-events-auto text-left transition-all rounded-[2px] ${
                          isOmrMode
                            ? isPicked
                              ? 'bg-violet-500/20 border-2 border-violet-600 ring-1 ring-violet-400'
                              : 'bg-violet-500/5 border border-dashed border-violet-500/60 hover:bg-violet-500/20 hover:border-violet-600'
                            : isDropdownMode
                              ? isPicked
                                ? 'bg-emerald-500/25 border-2 border-emerald-600 ring-1 ring-emerald-400'
                                : 'bg-emerald-500/5 border border-dashed border-emerald-500/60 hover:bg-emerald-500/20 hover:border-emerald-600'
                              : 'cursor-text bg-blue-500/5 border border-dashed border-blue-500/50 hover:bg-blue-500/20 hover:border-blue-600'
                        }`}
                        style={{
                          left: Math.max(0, line.x * displayScale - 2),
                          top: Math.max(0, line.y * displayScale - 1),
                          width: Math.max(18, line.width * displayScale + 4),
                          height: Math.max(13, line.height * displayScale + 2),
                        }}
                      >
                        {(isDropdownMode || isOmrMode) && isPicked && (
                          <span
                            className={`absolute -top-2.5 -left-2.5 w-4 h-4 rounded-full text-white text-[9px] font-bold flex items-center justify-center shadow ${
                              isOmrMode ? 'bg-violet-600' : 'bg-emerald-600'
                            }`}
                          >
                            {isOmrMode ? getOmrBubbleCode(line.text, orderIdx) : orderIdx + 1}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

            {/* 6. INTERACTIVE FORM DESIGNER: COVER RECTS FOR DROPDOWNS CONVERTED FROM LINES */}
            {isInteractiveForms &&
              pageFields.map((field) =>
                (field.coverRects || []).map((rect, rIdx) => (
                  <div
                    key={`${field.id}_cov_${rIdx}`}
                    className="absolute pointer-events-none bg-white/95 border border-dashed border-emerald-300 z-20"
                    style={{
                      left: rect.x * displayScale,
                      top: rect.y * displayScale,
                      width: rect.width * displayScale,
                      height: rect.height * displayScale,
                    }}
                  />
                )),
              )}

            {/* 7. INTERACTIVE FORM DESIGNER: DIRECT INLINE PDF TEXT EDITS */}
            {isInteractiveForms &&
              pageTextEdits.map((edit) => {
                const isSelected = edit.id === selectedTextEditId;
                const isEditing = edit.id === editingTextId;
                const renderedFontPx = Math.max(8, edit.fontSize * displayScale);

                return (
                  <div
                    key={edit.id}
                    onPointerDown={(e) => {
                      if (isEditing) return;
                      startPointerDrag(e, 'textEdit', edit.id, 'move', {
                        x: edit.x,
                        y: edit.y,
                        width: edit.width,
                        height: edit.height,
                      });
                    }}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectField?.(null);
                      onSelectTextEdit?.(edit.id);
                      if (formToolMode === 'edit-text' && !isEditing) {
                        setEditingTextId(edit.id);
                      }
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      onSelectField?.(null);
                      onSelectTextEdit?.(edit.id);
                      setEditingTextId(edit.id);
                    }}
                    className={`absolute group transition-shadow ${
                      isEditing ? 'z-50 cursor-text' : 'z-30 cursor-move'
                    } ${edit.coverBackground ? 'bg-white' : 'bg-transparent'} ${
                      isEditing
                        ? 'ring-2 ring-blue-600 shadow-lg'
                        : isSelected
                          ? 'ring-2 ring-indigo-600 shadow-md z-40'
                          : 'ring-1 ring-indigo-400/70 hover:ring-indigo-600'
                    }`}
                    style={{
                      left: edit.x * displayScale,
                      top: edit.y * displayScale,
                      width: Math.max(40, edit.width * displayScale),
                      minHeight: Math.max(16, edit.height * displayScale),
                      padding: '1px 3px',
                    }}
                  >
                    {/* Floating mini formatting toolbar while actively editing text directly on the PDF */}
                    {isEditing && (
                      <div
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => e.stopPropagation()}
                        className="absolute -top-9 left-0 flex items-center gap-1 px-1.5 py-1 rounded-lg bg-slate-900 text-white shadow-lg border border-slate-700 whitespace-nowrap z-50"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            onChangeTextEdits?.((prev) =>
                              prev.map((item) =>
                                item.id === edit.id ? { ...item, bold: !item.bold } : item,
                              ),
                            )
                          }
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            edit.bold ? 'bg-blue-600 text-white' : 'hover:bg-slate-700 text-slate-200'
                          }`}
                          title="Toggle bold"
                        >
                          B
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeTextEdits?.((prev) =>
                              prev.map((item) =>
                                item.id === edit.id
                                  ? { ...item, fontSize: Math.max(7, item.fontSize - 1) }
                                  : item,
                              ),
                            )
                          }
                          className="px-1.5 py-0.5 rounded text-[10px] hover:bg-slate-700 text-slate-200"
                          title="Decrease font size"
                        >
                          A-
                        </button>
                        <span className="text-[10px] text-slate-300 tabular-nums px-0.5">
                          {edit.fontSize}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeTextEdits?.((prev) =>
                              prev.map((item) =>
                                item.id === edit.id
                                  ? { ...item, fontSize: Math.min(40, item.fontSize + 1) }
                                  : item,
                              ),
                            )
                          }
                          className="px-1.5 py-0.5 rounded text-[10px] hover:bg-slate-700 text-slate-200"
                          title="Increase font size"
                        >
                          A+
                        </button>
                        <input
                          type="color"
                          value={edit.colorHex || '#0f172a'}
                          onChange={(e) =>
                            onChangeTextEdits?.((prev) =>
                              prev.map((item) =>
                                item.id === edit.id ? { ...item, colorHex: e.target.value } : item,
                              ),
                            )
                          }
                          className="w-4 h-4 rounded border-0 bg-transparent cursor-pointer"
                          title="Text color"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onChangeTextEdits?.((prev) =>
                              prev.map((item) =>
                                item.id === edit.id
                                  ? { ...item, coverBackground: !item.coverBackground }
                                  : item,
                              ),
                            )
                          }
                          className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                            edit.coverBackground
                              ? 'bg-emerald-600 text-white'
                              : 'hover:bg-slate-700 text-slate-300'
                          }`}
                          title="Toggle white background mask over original PDF text"
                        >
                          Mask
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTextId(null)}
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-600 hover:bg-blue-500 text-white"
                          title="Finish typing (Esc)"
                        >
                          <Check className="w-2.5 h-2.5" />
                          Done
                        </button>
                      </div>
                    )}

                    {isEditing ? (
                      <textarea
                        ref={inlineTextareaRef}
                        value={edit.newText}
                        placeholder="Type text..."
                        rows={Math.max(1, edit.newText.split('\n').length)}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            e.preventDefault();
                            setEditingTextId(null);
                          }
                        }}
                        onChange={(e) => {
                          const val = e.target.value;
                          const target = e.currentTarget;
                          target.style.height = 'auto';
                          const neededPt = Math.max(
                            edit.fontSize * 1.45,
                            Math.ceil((target.scrollHeight + 4) / Math.max(0.1, displayScale)),
                          );
                          onChangeTextEdits?.((prev) =>
                            prev.map((item) =>
                              item.id === edit.id
                                ? { ...item, newText: val, height: Math.max(item.height, neededPt) }
                                : item,
                            ),
                          );
                        }}
                        className="w-full h-full resize-none border-0 outline-none bg-transparent leading-tight p-0 m-0 overflow-hidden select-text"
                        style={{
                          fontSize: `${renderedFontPx}px`,
                          color: edit.colorHex || '#0f172a',
                          fontWeight: edit.bold ? 700 : 400,
                          minHeight: `${Math.max(14, edit.height * displayScale - 2)}px`,
                        }}
                      />
                    ) : (
                      <div
                        className="w-full h-full leading-tight whitespace-pre-wrap break-words"
                        style={{
                          fontSize: `${renderedFontPx}px`,
                          color: edit.colorHex || '#0f172a',
                          fontWeight: edit.bold ? 700 : 400,
                        }}
                        title="Double-click to edit text directly"
                      >
                        {edit.newText || (
                          <span className="text-slate-400 italic text-[10px]">(double-click to type)</span>
                        )}
                      </div>
                    )}

                    {isSelected && !isEditing && (
                      <>
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingTextId(edit.id);
                          }}
                          className="absolute -top-6 left-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-semibold shadow whitespace-nowrap"
                          title="Edit text directly on PDF"
                        >
                          <Pencil className="w-2.5 h-2.5" />
                          Edit Text
                        </button>
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            onChangeTextEdits?.((prev) => prev.filter((item) => item.id !== edit.id));
                            onSelectTextEdit?.(null);
                            setEditingTextId(null);
                          }}
                          className="absolute -top-2.5 -right-2.5 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow hover:bg-rose-700"
                          title="Delete text edit"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                        <div
                          onPointerDown={(e) =>
                            startPointerDrag(e, 'textEdit', edit.id, 'resize', {
                              x: edit.x,
                              y: edit.y,
                              width: edit.width,
                              height: edit.height,
                            })
                          }
                          onPointerMove={handlePointerMove}
                          onPointerUp={handlePointerUp}
                          className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 rounded-sm bg-indigo-600 border-2 border-white cursor-nwse-resize shadow"
                          title="Drag to resize"
                        />
                      </>
                    )}
                  </div>
                );
              })}

            {/* 8. INTERACTIVE FORM DESIGNER: PLACED FILLABLE FORM FIELDS */}
            {isInteractiveForms &&
              pageFields.map((field) => {
                const isSelected = field.id === selectedFieldId;
                const isOmr = field.kind === 'omr';
                const omrLayout = isOmr ? computeOmrBubbleLayout(field) : null;
                const omrColor = field.omrColorHex || '#0f172a';
                const isExisting = Boolean(field.isExisting);
                const colorStyles = isOmr
                  ? isSelected
                    ? 'bg-violet-50/45 border-violet-500 border-dashed text-slate-900'
                    : isExisting
                      ? 'bg-teal-50/20 border-teal-500/60 border-dashed hover:border-violet-500 text-slate-900'
                      : 'bg-transparent border-transparent hover:border-violet-400/70 hover:border-dashed text-slate-900'
                  : field.kind === 'dropdown'
                    ? isExisting
                      ? 'bg-emerald-50/55 border-emerald-600/80 border-dashed text-emerald-950'
                      : 'bg-emerald-50/95 border-emerald-600 text-emerald-950'
                    : field.kind === 'textarea'
                      ? isExisting
                        ? 'bg-indigo-50/45 border-indigo-600/80 border-dashed text-indigo-950'
                        : 'bg-indigo-50/95 border-indigo-600 text-indigo-950'
                      : field.kind === 'signature'
                        ? isExisting
                          ? 'bg-amber-50/60 border-amber-600/85 border-dashed text-amber-950'
                          : 'bg-amber-50/95 border-amber-600 text-amber-950'
                        : field.kind === 'checkbox'
                          ? isExisting
                            ? 'bg-sky-50/55 border-sky-600/80 border-dashed text-sky-950'
                            : 'bg-sky-50/95 border-sky-600 text-sky-950'
                          : isExisting
                            ? 'bg-teal-50/45 border-teal-600/80 border-dashed text-teal-950'
                            : 'bg-blue-50/95 border-blue-600 text-blue-950';

                const toggleOmrBubbleOption = (optionVal: string) => {
                  if (!onChangeNewFields) return;
                  onChangeNewFields((prev) =>
                    prev.map((item) => {
                      if (item.id !== field.id) return item;
                      if (item.omrMultiSelect) {
                        const cur = new Set(item.omrSelectedOptions || []);
                        if (cur.has(optionVal)) cur.delete(optionVal);
                        else cur.add(optionVal);
                        return { ...item, omrSelectedOptions: Array.from(cur) };
                      }
                      return {
                        ...item,
                        defaultValue: item.defaultValue === optionVal ? '' : optionVal,
                      };
                    }),
                  );
                };

                return (
                  <div
                    key={field.id}
                    onPointerDown={(e) =>
                      startPointerDrag(e, 'field', field.id, 'move', {
                        x: field.x,
                        y: field.y,
                        width: field.width,
                        height: field.height,
                      })
                    }
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectTextEdit?.(null);
                      onSelectField?.(field.id);
                    }}
                    className={`absolute z-30 cursor-move border rounded-[3px] flex flex-col justify-between transition-shadow ${colorStyles} ${
                      formToolMode === 'omr-lines' || formToolMode === 'dropdown-lines'
                        ? 'pointer-events-none opacity-80'
                        : ''
                    } ${
                      isSelected
                        ? isOmr
                          ? 'ring-2 ring-violet-500/80 ring-offset-1 shadow-sm z-40'
                          : 'ring-2 ring-blue-500 ring-offset-1 shadow-md z-40'
                        : 'hover:shadow'
                    }`}
                    style={{
                      left: field.x * displayScale,
                      top: field.y * displayScale,
                      width: Math.max(14, field.width * displayScale),
                      height: Math.max(14, field.height * displayScale),
                    }}
                  >
                    {/* Tiny floating name label above field when selected */}
                    {isSelected && (
                      <div className="absolute -top-5 left-0 px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9px] font-semibold whitespace-nowrap pointer-events-none shadow flex items-center gap-1">
                        {field.isExisting && (
                          <span className="px-1 rounded bg-teal-500/90 text-white text-[8px] uppercase">
                            Existing
                          </span>
                        )}
                        <span>
                          {field.name}
                          {field.kind === 'textarea' && field.maxWords ? ` · Max ${field.maxWords}w` : ''}
                          {field.kind === 'omr'
                            ? ` · OMR ${field.omrMultiSelect ? 'Multi' : 'Single'}`
                            : ''}
                          {field.kind === 'signature'
                            ? ` · ${field.signatureMode === 'text-box' ? 'Text Sig' : 'e-Sign / Cert'}`
                            : ''}
                        </span>
                      </div>
                    )}

                    {/* Field Visual Content */}
                    {isOmr && omrLayout ? (
                      <div className="relative w-full h-full">
                        {omrLayout.prefixWidth > 0 && field.omrQuestionLabel?.trim() && (
                          <div
                            className="absolute font-bold leading-none select-none pointer-events-none truncate"
                            style={{
                              left: 1,
                              top:
                                omrLayout.bubbles[0]
                                  ? (omrLayout.bubbles[0].y - field.y + omrLayout.size * 0.2) * displayScale
                                  : 4,
                              maxWidth: omrLayout.prefixWidth * displayScale,
                              fontSize: `${Math.max(8, Math.min(13, omrLayout.size * 0.62 * displayScale))}px`,
                              color: omrColor,
                            }}
                          >
                            {field.omrQuestionLabel}
                          </div>
                        )}
                        {omrLayout.bubbles.map((b) => {
                          const isChecked = field.omrMultiSelect
                            ? (field.omrSelectedOptions || []).includes(b.option)
                            : field.defaultValue === b.option || field.defaultValue === b.bubbleCode;
                          const pxSize = Math.max(11, b.size * displayScale);
                          return (
                            <button
                              key={`${field.id}_b_${b.index}`}
                              type="button"
                              onPointerDown={(e) => {
                                if (isSelected) e.stopPropagation();
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!isSelected) {
                                  onSelectTextEdit?.(null);
                                  onSelectField?.(field.id);
                                } else {
                                  toggleOmrBubbleOption(b.option);
                                }
                              }}
                              title={
                                isSelected
                                  ? `Click to ${isChecked ? 'clear' : 'fill'} OMR bubble "${b.option}"`
                                  : `OMR Option ${b.option} (click to select group)`
                              }
                              className="absolute rounded-full flex items-center justify-center font-bold leading-none transition-transform hover:scale-105"
                              style={{
                                left: (b.x - field.x) * displayScale,
                                top: (b.y - field.y) * displayScale,
                                width: pxSize,
                                height: pxSize,
                                borderWidth: Math.max(1.2, 1.3 * displayScale),
                                borderStyle: 'solid',
                                borderColor: omrColor,
                                backgroundColor: isChecked ? omrColor : '#ffffff',
                                color: isChecked ? '#ffffff' : omrColor,
                                fontSize: `${Math.max(
                                  6.5,
                                  (b.bubbleCode.length >= 2 ? b.size * 0.4 : b.size * 0.54) * displayScale,
                                )}px`,
                              }}
                            >
                              {b.bubbleCode}
                            </button>
                          );
                        })}
                      </div>
                    ) : field.kind === 'checkbox' ? (
                      <div className="w-full h-full flex items-center justify-center">
                        {field.checked && <Check className="w-3 h-3 text-sky-700" />}
                      </div>
                    ) : field.kind === 'dropdown' ? (
                      (() => {
                        const fCss = acroFontFamilyToCss(field.fontFamily);
                        const fPx = Math.max(8, Math.min(28, (field.fontSize ?? 10) * displayScale));
                        return (
                          <div className="w-full h-full px-1.5 flex items-center justify-between gap-1 overflow-hidden">
                            <span
                              className="truncate flex-1"
                              style={{
                                fontFamily: fCss.fontFamily,
                                fontWeight: fCss.fontWeight,
                                fontSize: `${fPx}px`,
                                color: field.textColorHex || '#0f172a',
                                textAlign: field.textAlign || 'left',
                              }}
                            >
                              {field.defaultValue || field.options?.[0] || 'Select option'}
                            </span>
                            <ChevronDown className="w-3 h-3 shrink-0 opacity-75" />
                          </div>
                        );
                      })()
                    ) : field.kind === 'textarea' ? (
                      (() => {
                        const fCss = acroFontFamilyToCss(field.fontFamily);
                        const fPx = Math.max(8, Math.min(28, (field.fontSize ?? 10) * displayScale));
                        return (
                          <div className="w-full h-full p-1.5 flex flex-col justify-between overflow-hidden">
                            <div
                              className="leading-snug truncate"
                              style={{
                                fontFamily: fCss.fontFamily,
                                fontWeight: fCss.fontWeight,
                                fontSize: `${fPx}px`,
                                color: field.textColorHex || '#0f172a',
                                textAlign: field.textAlign || 'left',
                                opacity: field.defaultValue ? 0.95 : 0.75,
                              }}
                            >
                              {field.defaultValue || field.placeholder || `Descriptive box (${field.name})`}
                            </div>
                            <div className="space-y-1 opacity-25 pointer-events-none">
                              <div className="h-px bg-indigo-700 w-full" />
                              <div className="h-px bg-indigo-700 w-5/6" />
                            </div>
                            {field.maxWords && field.maxWords > 0 && (
                              <div className="text-[9px] font-semibold text-indigo-700 text-right tabular-nums">
                                Max {field.maxWords} words · {field.fontSize ?? 10}pt
                              </div>
                            )}
                          </div>
                        );
                      })()
                    ) : field.kind === 'signature' ? (
                      (() => {
                        const fCss = acroFontFamilyToCss(field.fontFamily);
                        const fPx = Math.max(8, Math.min(28, (field.fontSize ?? 10) * displayScale));
                        return (
                          <div className="w-full h-full px-2 py-1 flex flex-col justify-end overflow-hidden">
                            <div
                              className="italic truncate"
                              style={{
                                fontFamily: fCss.fontFamily,
                                fontWeight: fCss.fontWeight,
                                fontSize: `${fPx}px`,
                                color: field.textColorHex || '#1e3a8a',
                                textAlign: field.textAlign || 'left',
                                opacity: field.defaultValue ? 0.95 : 0.85,
                              }}
                            >
                              {field.defaultValue ||
                                (field.signatureMode === 'text-box'
                                  ? 'Sign here (Typed / e-Sign)'
                                  : 'Click to Sign (Draw · Type · Upload · Cert)')}
                            </div>
                            <div className="h-px bg-amber-700/60 w-full mt-0.5" />
                          </div>
                        );
                      })()
                    ) : (
                      (() => {
                        const fCss = acroFontFamilyToCss(field.fontFamily);
                        const fPx = Math.max(8, Math.min(28, (field.fontSize ?? 10) * displayScale));
                        return (
                          <div className="w-full h-full px-1.5 flex items-center overflow-hidden">
                            <span
                              className="truncate w-full"
                              style={{
                                fontFamily: fCss.fontFamily,
                                fontWeight: fCss.fontWeight,
                                fontSize: `${fPx}px`,
                                color: field.textColorHex || '#0f172a',
                                textAlign: field.textAlign || 'left',
                                opacity: field.defaultValue ? 0.95 : 0.75,
                              }}
                            >
                              {field.defaultValue ||
                                field.placeholder ||
                                (field.kind === 'date' ? 'YYYY-MM-DD' : field.name)}
                            </span>
                          </div>
                        );
                      })()
                    )}

                    {/* Selected Controls: Delete & Resize */}
                    {isSelected && (
                      <>
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            onChangeNewFields?.((prev) => prev.filter((item) => item.id !== field.id));
                            onSelectField?.(null);
                          }}
                          className="absolute -top-2.5 -right-2.5 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow hover:bg-rose-700"
                          title="Delete field"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                        </button>
                        {!isOmr && (
                          <div
                            onPointerDown={(e) =>
                              startPointerDrag(e, 'field', field.id, 'resize', {
                                x: field.x,
                                y: field.y,
                                width: field.width,
                                height: field.height,
                              })
                            }
                            onPointerMove={handlePointerMove}
                            onPointerUp={handlePointerUp}
                            className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 rounded-sm bg-blue-600 border-2 border-white cursor-nwse-resize shadow"
                            title="Drag to resize"
                          />
                        )}
                      </>
                    )}
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
};

export default PdfToolLivePreview;
