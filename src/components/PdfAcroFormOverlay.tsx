import React from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { Check } from 'lucide-react';
import type {
  AcroFormFontFamily,
  AcroFormTextAlign,
  AcroFormTextFormatOptions,
} from '../lib/pdfFormsAndCompare';

export interface ExtractedPdfWidget {
  id: string;
  fieldName: string;
  pageNumber: number;
  kind: 'text' | 'textarea' | 'checkbox' | 'radio' | 'dropdown';
  // Normalized 0..1 page coordinates (matching current viewport rotation)
  x: number;
  y: number;
  width: number;
  height: number;
  // Physical size in PDF points for accurate font-size scaling
  widthPt: number;
  heightPt: number;
  readOnly: boolean;
  required: boolean;
  exportValue?: string;
  bubbleCode?: string;
  isOmrStyle?: boolean;
  options?: Array<{ exportValue: string; displayValue: string }>;
  initialValue?: string | boolean;
  maxLen?: number;
  maxWords?: number;
  disablePaste?: boolean;
  tooltip?: string;
  fontSizePt?: number;
  textAlign?: AcroFormTextAlign;
}

export function acroFontFamilyToCss(family?: AcroFormFontFamily): {
  fontFamily: string;
  fontWeight: number;
} {
  switch (family) {
    case 'Helvetica-Bold':
      return { fontFamily: 'Helvetica, Arial, ui-sans-serif, system-ui, sans-serif', fontWeight: 700 };
    case 'Times-Roman':
      return { fontFamily: '"Times New Roman", Times, Georgia, serif', fontWeight: 400 };
    case 'Times-Bold':
      return { fontFamily: '"Times New Roman", Times, Georgia, serif', fontWeight: 700 };
    case 'Courier':
      return { fontFamily: '"Courier New", Courier, ui-monospace, monospace', fontWeight: 400 };
    case 'Courier-Bold':
      return { fontFamily: '"Courier New", Courier, ui-monospace, monospace', fontWeight: 700 };
    case 'Helvetica':
    default:
      return { fontFamily: 'Helvetica, Arial, ui-sans-serif, system-ui, sans-serif', fontWeight: 400 };
  }
}

function cleanPdfNameValue(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.startsWith('/') ? raw.slice(1) : raw;
}

function deriveBubbleCode(exportVal: string, fieldName: string): string {
  const clean = (exportVal || '').trim();
  if (clean.length >= 1 && clean.length <= 3 && clean.toLowerCase() !== 'yes' && clean.toLowerCase() !== 'on') {
    return clean;
  }
  const lead = clean.match(/^\(?([A-Za-z0-9]{1,2})[.):\]]/);
  if (lead) return lead[1].toUpperCase();
  const suffix = fieldName.match(/_([A-Za-z0-9]{1,2})$/);
  if (suffix) return suffix[1].toUpperCase();
  return '';
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function clampToMaxWords(text: string, maxWords: number): string {
  const words = text.trim().split(/\s+/);
  if (words.length <= maxWords) return text;
  // Preserve leading whitespace / structure up to maxWords
  const match = text.match(new RegExp(`^\\s*(?:\\S+\\s*){0,${maxWords}}`));
  return match ? match[0].trimEnd() : words.slice(0, maxWords).join(' ');
}

interface PdfJsRawAnnotation {
  id?: string;
  subtype?: string;
  fieldName?: string;
  fieldType?: string;
  rect?: number[];
  multiLine?: boolean;
  checkBox?: boolean;
  radioButton?: boolean;
  pushButton?: boolean;
  readOnly?: boolean;
  required?: boolean;
  buttonValue?: string;
  exportValue?: string;
  fieldValue?: unknown;
  options?: Array<{ exportValue?: string; displayValue?: string }>;
  maxLen?: number;
  alternativeText?: string;
  textAlignment?: number;
  actions?: Record<string, string[]>;
  defaultAppearanceData?: {
    fontSize?: number;
    fontName?: string;
    fontColor?: Uint8ClampedArray | number[];
  };
}

export async function extractPageAcroFormWidgets(
  pdfDoc: PDFDocumentProxy,
  pageNumber: number,
  rotationDelta = 0,
): Promise<ExtractedPdfWidget[]> {
  try {
    const page = await pdfDoc.getPage(pageNumber);
    const totalRot = (((page.rotate || 0) + rotationDelta) % 360 + 360) % 360;
    const viewport = page.getViewport({ scale: 1.0, rotation: totalRot });
    const rawAnnots = (await page.getAnnotations({ intent: 'display' })) as PdfJsRawAnnotation[];

    if (!Array.isArray(rawAnnots) || rawAnnots.length === 0) return [];

    const widgets: ExtractedPdfWidget[] = [];
    for (let i = 0; i < rawAnnots.length; i++) {
      const a = rawAnnots[i];
      if (!a || a.subtype !== 'Widget' || !a.fieldName || !Array.isArray(a.rect) || a.rect.length < 4) {
        continue;
      }
      if (a.pushButton) continue;

      const fieldType = a.fieldType;
      let kind: ExtractedPdfWidget['kind'] | null = null;
      if (fieldType === 'Tx') {
        kind = a.multiLine ? 'textarea' : 'text';
      } else if (fieldType === 'Ch') {
        kind = 'dropdown';
      } else if (fieldType === 'Btn') {
        kind = a.radioButton ? 'radio' : 'checkbox';
      }
      if (!kind) continue;

      const p1 = viewport.convertToViewportPoint(a.rect[0], a.rect[1]);
      const p2 = viewport.convertToViewportPoint(a.rect[2], a.rect[3]);
      const leftPx = Math.min(p1[0], p2[0]);
      const topPx = Math.min(p1[1], p2[1]);
      const widthPt = Math.abs(p2[0] - p1[0]);
      const heightPt = Math.abs(p2[1] - p1[1]);
      if (widthPt < 4 || heightPt < 4 || viewport.width <= 0 || viewport.height <= 0) continue;

      const x = Math.max(0, Math.min(1, leftPx / viewport.width));
      const y = Math.max(0, Math.min(1, topPx / viewport.height));
      const width = Math.max(0.005, Math.min(1 - x, widthPt / viewport.width));
      const height = Math.max(0.005, Math.min(1 - y, heightPt / viewport.height));

      const tooltip = typeof a.alternativeText === 'string' ? a.alternativeText.trim() : '';
      const maxWordsMatch = tooltip.match(/(?:Maximum|Max)\s+(\d+)\s+words?/i);
      const maxWords = maxWordsMatch ? Math.max(1, parseInt(maxWordsMatch[1], 10)) : undefined;
      const keystrokeJs = Array.isArray(a.actions?.Keystroke) ? a.actions!.Keystroke.join(' ') : '';
      const disablePaste =
        /paste\s*disabled|no[- ]?paste|manual\s+typing\s+only/i.test(tooltip) ||
        /event\.change\.length\s*>\s*1/i.test(keystrokeJs);

      const rawDaFontSize = a.defaultAppearanceData?.fontSize;
      // Ignore 0 (auto-fit giant text) so the overlay defaults cleanly to 10pt
      const fontSizePt =
        typeof rawDaFontSize === 'number' && rawDaFontSize >= 6 && rawDaFontSize <= 36
          ? rawDaFontSize
          : undefined;

      const textAlign: AcroFormTextAlign | undefined =
        a.textAlignment === 1 ? 'center' : a.textAlignment === 2 ? 'right' : 'left';

      const exportValue = cleanPdfNameValue(a.buttonValue || a.exportValue || '');
      const aspect = widthPt / Math.max(1, heightPt);
      const isCompactSquare = aspect >= 0.72 && aspect <= 1.38 && widthPt <= 34 && heightPt <= 34;
      const isOmrStyle =
        kind === 'radio' ||
        (kind === 'checkbox' &&
          isCompactSquare &&
          /(?:omr|mcq|bubble|opt)/i.test(a.fieldName));

      let initialValue: string | boolean = '';
      if (kind === 'checkbox') {
        const fv = cleanPdfNameValue(a.fieldValue);
        initialValue = Boolean(fv && fv.toLowerCase() !== 'off');
      } else if (kind === 'radio') {
        const fv = cleanPdfNameValue(a.fieldValue);
        initialValue = fv && fv.toLowerCase() !== 'off' ? fv : '';
      } else if (kind === 'dropdown') {
        if (Array.isArray(a.fieldValue)) {
          initialValue = String(a.fieldValue[0] ?? '');
        } else {
          initialValue = typeof a.fieldValue === 'string' ? a.fieldValue : '';
        }
      } else {
        initialValue = typeof a.fieldValue === 'string' ? a.fieldValue : '';
      }

      const options = Array.isArray(a.options)
        ? a.options
            .map((opt) => ({
              exportValue: String(opt.exportValue ?? opt.displayValue ?? ''),
              displayValue: String(opt.displayValue ?? opt.exportValue ?? ''),
            }))
            .filter((opt) => opt.displayValue.length > 0 || opt.exportValue.length > 0)
        : undefined;

      widgets.push({
        id: a.id || `w_p${pageNumber}_${i}_${a.fieldName}`,
        fieldName: a.fieldName,
        pageNumber,
        kind,
        x,
        y,
        width,
        height,
        widthPt,
        heightPt,
        readOnly: Boolean(a.readOnly),
        required: Boolean(a.required),
        exportValue: exportValue || undefined,
        bubbleCode: isOmrStyle ? deriveBubbleCode(exportValue, a.fieldName) : undefined,
        isOmrStyle,
        options,
        initialValue,
        maxLen: typeof a.maxLen === 'number' && a.maxLen > 0 ? a.maxLen : undefined,
        maxWords,
        disablePaste: disablePaste || undefined,
        tooltip: tooltip || undefined,
        fontSizePt,
        textAlign,
      });
    }

    return widgets;
  } catch {
    return [];
  }
}

interface PdfAcroFormOverlayProps {
  widgets: ExtractedPdfWidget[];
  pageWidthPx: number;
  pageHeightPx: number;
  values: Record<string, string | boolean>;
  dirtyFields: Set<string>;
  onChangeValue: (fieldName: string, value: string | boolean) => void;
  highlightFields: boolean;
  textFormat: AcroFormTextFormatOptions;
  useCustomFormat: boolean;
  interactive: boolean;
}

export const PdfAcroFormOverlay: React.FC<PdfAcroFormOverlayProps> = React.memo(
  ({
    widgets,
    pageWidthPx,
    pageHeightPx,
    values,
    dirtyFields,
    onChangeValue,
    highlightFields,
    textFormat,
    useCustomFormat,
    interactive,
  }) => {
    const [pasteBlockedId, setPasteBlockedId] = React.useState<string | null>(null);
    const pasteNoticeTimerRef = React.useRef<number | null>(null);

    const showPasteBlockedNotice = React.useCallback((widgetId: string) => {
      setPasteBlockedId(widgetId);
      if (pasteNoticeTimerRef.current !== null) {
        window.clearTimeout(pasteNoticeTimerRef.current);
      }
      pasteNoticeTimerRef.current = window.setTimeout(() => {
        setPasteBlockedId((cur) => (cur === widgetId ? null : cur));
      }, 2200);
    }, []);

    React.useEffect(() => {
      return () => {
        if (pasteNoticeTimerRef.current !== null) {
          window.clearTimeout(pasteNoticeTimerRef.current);
        }
      };
    }, []);

    if (!widgets || widgets.length === 0 || pageWidthPx <= 0 || pageHeightPx <= 0) {
      return null;
    }

    const cssFont = acroFontFamilyToCss(textFormat.fontFamily);
    const globalColor = textFormat.textColorHex || '#0f172a';
    const globalSizePt =
      typeof textFormat.fontSize === 'number' && textFormat.fontSize >= 6 && textFormat.fontSize <= 36
        ? textFormat.fontSize
        : 10;

    return (
      <div
        className={`absolute inset-0 z-20 ${interactive ? 'pointer-events-none' : 'pointer-events-none'}`}
        aria-label="Interactive PDF Form Fields"
      >
        {widgets.map((w) => {
          const leftPx = w.x * pageWidthPx;
          const topPx = w.y * pageHeightPx;
          const boxW = Math.max(12, w.width * pageWidthPx);
          const boxH = Math.max(12, w.height * pageHeightPx);
          // Scale factor from PDF points to live screen pixels for this widget
          const ptToPx = w.heightPt > 0 ? boxH / w.heightPt : 1;
          const isDirty = dirtyFields.has(w.fieldName);
          const effectivePt = useCustomFormat
            ? globalSizePt
            : w.fontSizePt && w.fontSizePt >= 6 && w.fontSizePt <= 24
              ? w.fontSizePt
              : globalSizePt;
          const scaledFontPx = Math.max(8, Math.min(40, effectivePt * ptToPx));
          const align = useCustomFormat && textFormat.textAlign ? textFormat.textAlign : w.textAlign || 'left';

          const stopAll = (e: React.SyntheticEvent) => {
            e.stopPropagation();
          };

          if (w.kind === 'radio') {
            const currentStr = String(values[w.fieldName] ?? '');
            const targetOpt = w.exportValue || '';
            const isSelected = Boolean(targetOpt && currentStr === targetOpt);
            const wasInitiallySelected = Boolean(targetOpt && String(w.initialValue ?? '') === targetOpt);
            const needsVisualCover = isDirty || isSelected || wasInitiallySelected;

            return (
              <button
                key={w.id}
                type="button"
                disabled={w.readOnly || !interactive}
                title={w.tooltip || `${w.fieldName}${targetOpt ? ` (${targetOpt})` : ''}`}
                onPointerDown={stopAll}
                onMouseDown={stopAll}
                onClick={(e) => {
                  e.stopPropagation();
                  if (w.readOnly || !interactive) return;
                  onChangeValue(w.fieldName, isSelected ? '' : targetOpt);
                }}
                style={{
                  left: leftPx,
                  top: topPx,
                  width: boxW,
                  height: boxH,
                  fontSize: `${Math.max(7, Math.min(boxH * 0.56, 15))}px`,
                }}
                className={`absolute flex items-center justify-center rounded-full transition-all select-none ${
                  interactive && !w.readOnly ? 'pointer-events-auto cursor-pointer hover:scale-105' : 'pointer-events-none'
                } ${
                  isSelected
                    ? 'bg-slate-900 text-white ring-2 ring-blue-500/70 font-bold shadow-xs'
                    : needsVisualCover
                      ? 'bg-white text-slate-800 border-2 border-slate-700 font-bold hover:border-blue-600'
                      : highlightFields
                        ? 'bg-blue-500/15 ring-1 ring-blue-500/60 hover:bg-blue-500/30'
                        : 'bg-transparent hover:bg-blue-500/20'
                }`}
              >
                {isSelected ? (
                  w.bubbleCode ? (
                    <span className="leading-none">{w.bubbleCode}</span>
                  ) : (
                    <span
                      className="rounded-full bg-white"
                      style={{
                        width: Math.max(4, boxW * 0.38),
                        height: Math.max(4, boxH * 0.38),
                      }}
                    />
                  )
                ) : needsVisualCover && w.bubbleCode ? (
                  <span className="leading-none">{w.bubbleCode}</span>
                ) : null}
              </button>
            );
          }

          if (w.kind === 'checkbox') {
            const isChecked = Boolean(values[w.fieldName]);
            const wasInitiallyChecked = Boolean(w.initialValue);
            const showSurface = isDirty || isChecked || wasInitiallyChecked;

            return (
              <button
                key={w.id}
                type="button"
                role="checkbox"
                aria-checked={isChecked}
                disabled={w.readOnly || !interactive}
                title={w.tooltip || w.fieldName}
                onPointerDown={stopAll}
                onMouseDown={stopAll}
                onClick={(e) => {
                  e.stopPropagation();
                  if (w.readOnly || !interactive) return;
                  onChangeValue(w.fieldName, !isChecked);
                }}
                style={{
                  left: leftPx,
                  top: topPx,
                  width: boxW,
                  height: boxH,
                }}
                className={`absolute flex items-center justify-center transition-colors select-none ${
                  w.isOmrStyle ? 'rounded-full' : 'rounded-[3px]'
                } ${
                  interactive && !w.readOnly ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
                } ${
                  isChecked
                    ? w.isOmrStyle
                      ? 'bg-slate-900 text-white ring-2 ring-blue-500/60 font-bold'
                      : 'bg-blue-600 text-white border border-blue-700 shadow-2xs'
                    : showSurface
                      ? 'bg-white border-2 border-slate-500 hover:border-blue-600'
                      : highlightFields
                        ? 'bg-blue-50/75 border border-blue-500/75 hover:bg-blue-100/80'
                        : 'bg-transparent border border-transparent hover:border-blue-500/70'
                }`}
              >
                {isChecked &&
                  (w.isOmrStyle && w.bubbleCode ? (
                    <span
                      className="leading-none font-bold"
                      style={{ fontSize: `${Math.max(7, boxH * 0.54)}px` }}
                    >
                      {w.bubbleCode}
                    </span>
                  ) : (
                    <Check
                      style={{
                        width: Math.max(9, boxW * 0.72),
                        height: Math.max(9, boxH * 0.72),
                      }}
                      strokeWidth={3}
                    />
                  ))}
              </button>
            );
          }

          if (w.kind === 'dropdown') {
            const currentVal = String(values[w.fieldName] ?? '');
            const opts = w.options || [];
            const hasVal = currentVal.length > 0;

            return (
              <select
                key={w.id}
                value={currentVal}
                disabled={w.readOnly || !interactive}
                title={w.tooltip || w.fieldName}
                onPointerDown={stopAll}
                onMouseDown={stopAll}
                onClick={stopAll}
                onKeyDown={stopAll}
                onChange={(e) => onChangeValue(w.fieldName, e.target.value)}
                style={{
                  left: leftPx,
                  top: topPx,
                  width: boxW,
                  height: boxH,
                  fontSize: `${scaledFontPx}px`,
                  fontFamily: cssFont.fontFamily,
                  fontWeight: cssFont.fontWeight,
                  color: globalColor,
                }}
                className={`absolute px-1 rounded-[2px] outline-none transition-colors ${
                  interactive && !w.readOnly ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
                } ${
                  isDirty || hasVal
                    ? 'bg-white/95 border border-blue-400/80 focus:border-blue-600 focus:ring-2 focus:ring-blue-500/30'
                    : highlightFields
                      ? 'bg-blue-50/80 border border-blue-400/70 focus:bg-white focus:border-blue-600'
                      : 'bg-transparent border border-transparent hover:border-blue-400/70 focus:bg-white'
                }`}
              >
                <option value="">-- Select --</option>
                {opts.map((opt, idx) => (
                  <option key={`${opt.exportValue}_${idx}`} value={opt.exportValue || opt.displayValue}>
                    {opt.displayValue || opt.exportValue}
                  </option>
                ))}
                {currentVal &&
                  !opts.some((o) => (o.exportValue || o.displayValue) === currentVal) && (
                    <option value={currentVal}>{currentVal}</option>
                  )}
              </select>
            );
          }

          if (w.kind === 'textarea') {
            const currentVal = String(values[w.fieldName] ?? '');
            const words = countWords(currentVal);
            const nearLimit = Boolean(w.maxWords && words >= w.maxWords);

            return (
              <div
                key={w.id}
                style={{
                  left: leftPx,
                  top: topPx,
                  width: boxW,
                  height: boxH,
                }}
                className={`absolute ${interactive ? 'pointer-events-auto' : 'pointer-events-none'}`}
                onPointerDown={stopAll}
                onMouseDown={stopAll}
                onClick={stopAll}
              >
                <textarea
                  value={currentVal}
                  readOnly={w.readOnly || !interactive}
                  maxLength={w.maxLen}
                  title={w.tooltip || w.fieldName}
                  placeholder={
                    highlightFields && !currentVal
                      ? w.disablePaste
                        ? `${w.fieldName.replace(/_/g, ' ')} (type manually — paste disabled)`
                        : w.fieldName.replace(/_/g, ' ')
                      : ''
                  }
                  onPaste={(e) => {
                    if (w.disablePaste) {
                      e.preventDefault();
                      showPasteBlockedNotice(w.id);
                    }
                  }}
                  onDrop={(e) => {
                    if (w.disablePaste) {
                      e.preventDefault();
                      showPasteBlockedNotice(w.id);
                    }
                  }}
                  onBeforeInput={(e) => {
                    const inputType = (e.nativeEvent as InputEvent | undefined)?.inputType;
                    if (w.disablePaste && (inputType === 'insertFromPaste' || inputType === 'insertFromDrop')) {
                      e.preventDefault();
                      showPasteBlockedNotice(w.id);
                    }
                  }}
                  onKeyDown={(e) => {
                    stopAll(e);
                    if (
                      w.disablePaste &&
                      (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') ||
                        (e.shiftKey && e.key === 'Insert'))
                    ) {
                      e.preventDefault();
                      showPasteBlockedNotice(w.id);
                    }
                  }}
                  onChange={(e) => {
                    let next = e.target.value;
                    if (w.maxWords && countWords(next) > w.maxWords) {
                      next = clampToMaxWords(next, w.maxWords);
                    }
                    onChangeValue(w.fieldName, next);
                  }}
                  style={{
                    fontSize: `${scaledFontPx}px`,
                    lineHeight: 1.32,
                    fontFamily: cssFont.fontFamily,
                    fontWeight: cssFont.fontWeight,
                    color: globalColor,
                    textAlign: align,
                  }}
                  className={`w-full h-full px-1.5 py-1 rounded-[2px] resize-none outline-none overflow-y-auto transition-colors ${
                    isDirty || currentVal.length > 0
                      ? 'bg-white/95 border border-indigo-400/80 focus:border-blue-600 focus:ring-2 focus:ring-blue-500/30'
                      : highlightFields
                        ? 'bg-blue-50/75 border border-blue-400/75 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/30'
                        : 'bg-transparent border border-transparent hover:border-blue-400/60 focus:bg-white'
                  }`}
                />
                {pasteBlockedId === w.id && (
                  <div className="absolute -top-6 left-0 px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-semibold whitespace-nowrap shadow z-30 pointer-events-none">
                    Paste disabled — please type manually
                  </div>
                )}
                {w.maxWords && interactive && (currentVal.length > 0 || highlightFields) && (
                  <div
                    className={`absolute bottom-0.5 right-1 px-1 py-0.5 rounded text-[9px] font-semibold tabular-nums pointer-events-none shadow-2xs ${
                      nearLimit
                        ? 'bg-amber-600 text-white'
                        : 'bg-white/90 text-indigo-700 border border-indigo-200/80'
                    }`}
                  >
                    {words}/{w.maxWords}w
                  </div>
                )}
              </div>
            );
          }

          // Single-line Text / Date / Signature input
          const currentVal = String(values[w.fieldName] ?? '');
          return (
            <div
              key={w.id}
              style={{
                left: leftPx,
                top: topPx,
                width: boxW,
                height: boxH,
              }}
              className={`absolute ${interactive && !w.readOnly ? 'pointer-events-auto' : 'pointer-events-none'}`}
              onPointerDown={stopAll}
              onMouseDown={stopAll}
              onClick={stopAll}
            >
              <input
                type="text"
                value={currentVal}
                readOnly={w.readOnly || !interactive}
                maxLength={w.maxLen}
                title={w.tooltip || w.fieldName}
                placeholder={
                  highlightFields && !currentVal
                    ? w.disablePaste
                      ? `${w.fieldName.replace(/_/g, ' ')} (type manually)`
                      : w.fieldName.replace(/_/g, ' ')
                    : ''
                }
                onPaste={(e) => {
                  if (w.disablePaste) {
                    e.preventDefault();
                    showPasteBlockedNotice(w.id);
                  }
                }}
                onDrop={(e) => {
                  if (w.disablePaste) {
                    e.preventDefault();
                    showPasteBlockedNotice(w.id);
                  }
                }}
                onBeforeInput={(e) => {
                  const inputType = (e.nativeEvent as InputEvent | undefined)?.inputType;
                  if (w.disablePaste && (inputType === 'insertFromPaste' || inputType === 'insertFromDrop')) {
                    e.preventDefault();
                    showPasteBlockedNotice(w.id);
                  }
                }}
                onKeyDown={(e) => {
                  stopAll(e);
                  if (
                    w.disablePaste &&
                    (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') ||
                      (e.shiftKey && e.key === 'Insert'))
                  ) {
                    e.preventDefault();
                    showPasteBlockedNotice(w.id);
                  }
                }}
                onChange={(e) => onChangeValue(w.fieldName, e.target.value)}
                style={{
                  fontSize: `${scaledFontPx}px`,
                  lineHeight: 1.15,
                  fontFamily: cssFont.fontFamily,
                  fontWeight: cssFont.fontWeight,
                  color: globalColor,
                  textAlign: align,
                }}
                className={`w-full h-full px-1.5 rounded-[2px] outline-none transition-colors ${
                  isDirty || currentVal.length > 0
                    ? 'bg-white/95 border border-blue-400/80 focus:border-blue-600 focus:ring-2 focus:ring-blue-500/30'
                    : highlightFields
                      ? 'bg-blue-50/75 border border-blue-400/75 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/30'
                      : 'bg-transparent border border-transparent hover:border-blue-400/60 focus:bg-white'
                }`}
              />
              {pasteBlockedId === w.id && (
                <div className="absolute -top-6 left-0 px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-semibold whitespace-nowrap shadow z-30 pointer-events-none">
                  Paste disabled — please type manually
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  },
);

PdfAcroFormOverlay.displayName = 'PdfAcroFormOverlay';
