import React from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { Check, Clock, Lock, PenTool, Play, ShieldCheck, X } from 'lucide-react';
import {
  DOCFLOW_START_BUTTON_FIELD,
  DOCFLOW_TIMER_DISPLAY_FIELD,
  DOCFLOW_TIMER_STATE_FIELD,
  type AcroFormFontFamily,
  type AcroFormTextAlign,
  type AcroFormTextFormatOptions,
} from '../lib/pdfFormsAndCompare';
import {
  applyPhoneticOnBoundary,
  getActivePhoneticPreview,
  transliteratePhoneticWord,
  type IndicPhoneticLang,
} from '../lib/indicPhonetic';

export interface ExtractedPdfWidget {
  id: string;
  fieldName: string;
  pageNumber: number;
  kind:
    | 'text'
    | 'textarea'
    | 'checkbox'
    | 'radio'
    | 'dropdown'
    | 'signature'
    | 'start-button'
    | 'timer-display';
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
  isNativeSig?: boolean;
  isMcaAnchor?: boolean;
  mcaRoleTag?: string;
  mcaSignerId?: string;
  options?: Array<{ exportValue: string; displayValue: string }>;
  initialValue?: string | boolean;
  maxLen?: number;
  maxWords?: number;
  disablePaste?: boolean;
  tooltip?: string;
  fontSizePt?: number;
  textAlign?: AcroFormTextAlign;
}

export interface AcroSignaturePreview {
  dataUrl: string;
  isCertificate?: boolean;
  signerLabel?: string;
}

const INDIC_FALLBACK_FONTS =
  '"Noto Sans Telugu", "Noto Sans Devanagari", "Noto Sans Tamil", "Noto Sans Kannada", "Noto Sans Malayalam", "Noto Sans Bengali", "Noto Sans Gujarati", "Nirmala UI", "Kohinoor Telugu", "Gautami", "Latha", "Tunga", "Kartika"';

export function acroFontFamilyToCss(family?: AcroFormFontFamily): {
  fontFamily: string;
  fontWeight: number;
} {
  switch (family) {
    case 'Helvetica-Bold':
      return {
        fontFamily: `Helvetica, Arial, ${INDIC_FALLBACK_FONTS}, ui-sans-serif, system-ui, sans-serif`,
        fontWeight: 700,
      };
    case 'Times-Roman':
      return {
        fontFamily: `"Times New Roman", Times, Georgia, ${INDIC_FALLBACK_FONTS}, serif`,
        fontWeight: 400,
      };
    case 'Times-Bold':
      return {
        fontFamily: `"Times New Roman", Times, Georgia, ${INDIC_FALLBACK_FONTS}, serif`,
        fontWeight: 700,
      };
    case 'Courier':
      return {
        fontFamily: `"Courier New", Courier, ${INDIC_FALLBACK_FONTS}, ui-monospace, monospace`,
        fontWeight: 400,
      };
    case 'Courier-Bold':
      return {
        fontFamily: `"Courier New", Courier, ${INDIC_FALLBACK_FONTS}, ui-monospace, monospace`,
        fontWeight: 700,
      };
    case 'Helvetica':
    default:
      return {
        fontFamily: `Helvetica, Arial, ${INDIC_FALLBACK_FONTS}, ui-sans-serif, system-ui, sans-serif`,
        fontWeight: 400,
      };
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

    const widgets: ExtractedPdfWidget[] = [];
    if (Array.isArray(rawAnnots) && rawAnnots.length > 0) {
    for (let i = 0; i < rawAnnots.length; i++) {
      const a = rawAnnots[i];
      if (!a || a.subtype !== 'Widget' || !Array.isArray(a.rect) || a.rect.length < 4) {
        continue;
      }
      const fieldType = a.fieldType;
      const rawFieldName = (a.fieldName || '').trim();
      if (
        rawFieldName === DOCFLOW_TIMER_STATE_FIELD ||
        rawFieldName === 'DocFlow_OMR_AnswerKey' ||
        rawFieldName === 'DocFlow_OMR_Submitted'
      ) {
        continue;
      }
      const isEmbeddedStartBtn = rawFieldName === DOCFLOW_START_BUTTON_FIELD;
      const isEmbeddedTimerBox = rawFieldName === DOCFLOW_TIMER_DISPLAY_FIELD;
      if (a.pushButton && !isEmbeddedStartBtn) continue;

      const fieldName = rawFieldName || (fieldType === 'Sig' ? `Signature_P${pageNumber}_${i + 1}` : '');
      if (!fieldName) continue;

      const tooltip = typeof a.alternativeText === 'string' ? a.alternativeText.trim() : '';
      let kind: ExtractedPdfWidget['kind'] | null = null;
      let isNativeSig = false;
      if (isEmbeddedStartBtn) {
        kind = 'start-button';
      } else if (isEmbeddedTimerBox) {
        kind = 'timer-display';
      } else if (fieldType === 'Sig') {
        kind = 'signature';
        isNativeSig = true;
      } else if (fieldType === 'Tx') {
        const isSigText =
          !a.multiLine &&
          (/(?:^|[\s_-])(?:sign|signature)(?:$|[\s_-\d])/i.test(fieldName) ||
            /sign\s*here|e-?sign|digital\s+signature/i.test(tooltip));
        kind = isSigText ? 'signature' : a.multiLine ? 'textarea' : 'text';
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

      const maxWordsMatch = tooltip.match(/(?:Maximum|Max)\s+(\d+)\s+words?/i);
      const maxWords = maxWordsMatch ? Math.max(1, parseInt(maxWordsMatch[1], 10)) : undefined;
      const keystrokeJs = Array.isArray(a.actions?.Keystroke) ? a.actions!.Keystroke.join(' ') : '';
      const disablePaste =
        kind !== 'signature' &&
        (/paste\s*disabled|no[- ]?paste|manual\s+typing\s+only/i.test(tooltip) ||
          /event\.change\.length\s*>\s*(?:1|24)/i.test(keystrokeJs));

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
          /(?:omr|mcq|bubble|opt)/i.test(a.fieldName || ''));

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
        id: a.id || `w_p${pageNumber}_${i}_${fieldName}`,
        fieldName,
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
        bubbleCode: isOmrStyle ? deriveBubbleCode(exportValue, fieldName) : undefined,
        isOmrStyle,
        isNativeSig: isNativeSig || undefined,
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
    }

    // Auto-detect MCA V3 / Indian e-Governance hidden signature anchors (e.g. DIN1### 01660327, DIN2### 017799)
    try {
      const textContent = await page.getTextContent();
      const rawItems = (textContent?.items || []) as Array<{
        str?: string;
        transform?: number[];
        width?: number;
        height?: number;
      }>;
      const anchoredItems: Array<{
        roleTag: string;
        signerId: string;
        pdfX: number;
        pdfY: number;
      }> = [];

      const singleRx = /\b(DIN\d*|DSC\d*|PAN\d*|SIGN\d*|MEM\d*)###\s*([A-Za-z0-9]{4,20})/i;
      const tagOnlyRx = /\b(DIN\d*|DSC\d*|PAN\d*|SIGN\d*|MEM\d*)###\s*$/i;
      const idOnlyRx = /^([A-Za-z0-9]{4,20})\b/;

      for (let idx = 0; idx < rawItems.length; idx++) {
        const it = rawItems[idx];
        const str = (it?.str || '').trim();
        if (!str || !Array.isArray(it.transform) || it.transform.length < 6) continue;

        const mSingle = str.match(singleRx);
        if (mSingle) {
          anchoredItems.push({
            roleTag: mSingle[1].toUpperCase(),
            signerId: mSingle[2],
            pdfX: it.transform[4],
            pdfY: it.transform[5],
          });
          continue;
        }

        const mTag = str.match(tagOnlyRx);
        if (mTag) {
          // Look ahead up to 3 items on the same baseline for the signer DIN/Membership ID
          for (let look = idx + 1; look <= Math.min(rawItems.length - 1, idx + 3); look++) {
            const nxt = rawItems[look];
            const nxtStr = (nxt?.str || '').trim();
            if (!nxtStr) continue;
            const sameLine =
              Array.isArray(nxt.transform) &&
              nxt.transform.length >= 6 &&
              Math.abs(nxt.transform[5] - it.transform[5]) < 14;
            const mId = nxtStr.match(idOnlyRx);
            if (sameLine && mId) {
              anchoredItems.push({
                roleTag: mTag[1].toUpperCase(),
                signerId: mId[1],
                pdfX: it.transform[4],
                pdfY: it.transform[5],
              });
              idx = look;
              break;
            }
          }
        }
      }

      anchoredItems.forEach((anchor, aIdx) => {
        const pt = viewport.convertToViewportPoint(anchor.pdfX, anchor.pdfY);
        const anchorXNorm = pt[0] / viewport.width;
        const anchorYNorm = pt[1] / viewport.height;

        // Check if an existing native /Sig widget already covers this anchor
        const overlappingSig = widgets.find(
          (w) =>
            w.kind === 'signature' &&
            anchorXNorm >= w.x - 0.04 &&
            anchorXNorm <= w.x + w.width + 0.04 &&
            anchorYNorm >= w.y - 0.04 &&
            anchorYNorm <= w.y + w.height + 0.04,
        );
        if (overlappingSig) {
          overlappingSig.isMcaAnchor = true;
          overlappingSig.mcaRoleTag = anchor.roleTag;
          overlappingSig.mcaSignerId = anchor.signerId;
          overlappingSig.readOnly = false;
          overlappingSig.tooltip = `MCA V3 DSC Box (${anchor.roleTag} · ${anchor.signerId}) — Click to apply USB DSC / Digital Certificate`;
          return;
        }

        // Standard MCA V3 signature box dimensions around the hidden white anchor text (~170pt x 48pt)
        const boxWPt = Math.min(182, Math.max(138, viewport.width * 0.27));
        const boxHPt = 46;
        const boxLeftPx = Math.max(4, Math.min(viewport.width - boxWPt - 4, pt[0] - 8));
        const boxTopPx = Math.max(4, Math.min(viewport.height - boxHPt - 4, pt[1] - boxHPt * 0.52));

        widgets.push({
          id: `mca_sig_p${pageNumber}_${aIdx}_${anchor.roleTag}_${anchor.signerId}`,
          fieldName: `MCA_${anchor.roleTag}_${anchor.signerId}_P${pageNumber}`,
          pageNumber,
          kind: 'signature',
          x: Math.max(0, Math.min(1, boxLeftPx / viewport.width)),
          y: Math.max(0, Math.min(1, boxTopPx / viewport.height)),
          width: Math.max(0.05, Math.min(1 - boxLeftPx / viewport.width, boxWPt / viewport.width)),
          height: Math.max(0.025, Math.min(1 - boxTopPx / viewport.height, boxHPt / viewport.height)),
          widthPt: boxWPt,
          heightPt: boxHPt,
          readOnly: false,
          required: true,
          isNativeSig: true,
          isMcaAnchor: true,
          mcaRoleTag: anchor.roleTag,
          mcaSignerId: anchor.signerId,
          tooltip: `MCA V3 DSC Box (${anchor.roleTag} · ${anchor.signerId}) — Click to sign incrementally with USB DSC`,
        });
      });
    } catch {
      // Ignore text scan errors on image-only pages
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
  signaturePreviews?: Record<string, AcroSignaturePreview>;
  onRequestSignField?: (widget: ExtractedPdfWidget) => void;
  onClearSignField?: (fieldName: string) => void;
  lockedFieldNames?: Set<string>;
  unlockedFieldNames?: Set<string>;
  lockReason?: string;
  timedSessionPhase?: 'idle' | 'running' | 'locked_expired' | 'completed_saved';
  timedStartLabel?: string;
  timedTimerText?: string;
  onClickStartButton?: () => void;
  indicPhoneticLang?: IndicPhoneticLang;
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
    signaturePreviews,
    onRequestSignField,
    onClearSignField,
    lockedFieldNames,
    unlockedFieldNames,
    lockReason,
    timedSessionPhase,
    timedStartLabel,
    timedTimerText,
    onClickStartButton,
    indicPhoneticLang = 'off',
  }) => {
    const [pasteBlockedId, setPasteBlockedId] = React.useState<string | null>(null);
    const [phoneticHint, setPhoneticHint] = React.useState<{
      widgetId: string;
      latin: string;
      indic: string;
    } | null>(null);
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
      if (indicPhoneticLang === 'off') {
        setPhoneticHint(null);
      }
    }, [indicPhoneticLang]);

    React.useEffect(() => {
      return () => {
        if (pasteNoticeTimerRef.current !== null) {
          window.clearTimeout(pasteNoticeTimerRef.current);
        }
      };
    }, []);

    const handlePhoneticTextChange = React.useCallback(
      (
        el: HTMLInputElement | HTMLTextAreaElement,
        widget: ExtractedPdfWidget,
      ) => {
        let next = el.value;
        let cursor = el.selectionStart ?? next.length;
        if (indicPhoneticLang && indicPhoneticLang !== 'off') {
          const applied = applyPhoneticOnBoundary(next, cursor, indicPhoneticLang);
          if (applied.convertedWord) {
            next = applied.nextValue;
            cursor = applied.nextCursor;
            window.requestAnimationFrame(() => {
              try {
                el.setSelectionRange(cursor, cursor);
              } catch {
                // ignore selection errors on unfocused inputs
              }
            });
          }
          const preview = getActivePhoneticPreview(next, cursor, indicPhoneticLang);
          if (preview) {
            setPhoneticHint({ widgetId: widget.id, latin: preview.latin, indic: preview.indic });
          } else {
            setPhoneticHint((cur) => (cur?.widgetId === widget.id ? null : cur));
          }
        }
        if (widget.maxWords && countWords(next) > widget.maxWords) {
          next = clampToMaxWords(next, widget.maxWords);
        }
        onChangeValue(widget.fieldName, next);
      },
      [indicPhoneticLang, onChangeValue],
    );

    const handlePhoneticBlur = React.useCallback(
      (widget: ExtractedPdfWidget, currentVal: string) => {
        setPhoneticHint((cur) => (cur?.widgetId === widget.id ? null : cur));
        if (!indicPhoneticLang || indicPhoneticLang === 'off' || !currentVal) return;
        const trailingLatin = currentVal.match(/([A-Za-z]+)$/);
        if (!trailingLatin) return;
        const converted = transliteratePhoneticWord(trailingLatin[1], indicPhoneticLang);
        if (!converted || converted === trailingLatin[1]) return;
        let next = currentVal.slice(0, currentVal.length - trailingLatin[1].length) + converted;
        if (widget.maxWords && countWords(next) > widget.maxWords) {
          next = clampToMaxWords(next, widget.maxWords);
        }
        onChangeValue(widget.fieldName, next);
      },
      [indicPhoneticLang, onChangeValue],
    );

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
        className="absolute inset-0 z-[25] pointer-events-none select-none"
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
          const isSessionLocked = Boolean(lockedFieldNames?.has(w.fieldName));
          const isSessionUnlocked = Boolean(unlockedFieldNames?.has(w.fieldName));
          const isReadOnly = isSessionLocked ? true : isSessionUnlocked ? false : w.readOnly;
          const fieldTitle =
            isSessionLocked && lockReason
              ? `${w.fieldName} — ${lockReason}`
              : w.tooltip || w.fieldName;

          const stopAll = (e: React.SyntheticEvent) => {
            e.stopPropagation();
          };
          const needsExpandedTouchHit = boxW < 24 || boxH < 24;
          const handleTouchFocusScroll = (el: HTMLElement | null) => {
            if (!el || typeof window === 'undefined') return;
            const isTouch = 'ontouchstart' in window || (navigator.maxTouchPoints ?? 0) > 0;
            if (!isTouch) return;
            window.setTimeout(() => {
              try {
                el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
              } catch {
                // ignore scroll errors
              }
            }, 260);
          };

          if (w.kind === 'start-button') {
            const isIdle = !timedSessionPhase || timedSessionPhase === 'idle';
            const isLockedDone =
              timedSessionPhase === 'locked_expired' || timedSessionPhase === 'completed_saved';
            const btnLabel = timedStartLabel || 'Start Filling';
            const isContinue = btnLabel.trim().toLowerCase() === 'continue';
            return isIdle ? (
              <button
                key={w.id}
                type="button"
                onPointerDown={stopAll}
                onTouchStart={stopAll}
                onMouseDown={stopAll}
                onClick={(e) => {
                  e.stopPropagation();
                  onClickStartButton?.();
                }}
                title={
                  isContinue
                    ? 'Click Continue to unlock fields and resume the timer from remaining time'
                    : 'Click Start to unlock fillable fields and begin the timer'
                }
                style={{
                  left: leftPx,
                  top: topPx,
                  width: boxW,
                  height: boxH,
                  fontSize: `${Math.max(8, Math.min(13, boxH * 0.5))}px`,
                }}
                className={`absolute pointer-events-auto touch-manipulation cursor-pointer flex items-center justify-center gap-1 px-1.5 rounded-[3px] active:scale-[0.98] text-white font-bold border shadow-sm transition select-none ${
                  isContinue
                    ? 'bg-blue-600 hover:bg-blue-700 border-blue-800'
                    : 'bg-emerald-600 hover:bg-emerald-700 border-emerald-800'
                }`}
              >
                <Play
                  className="shrink-0 fill-current"
                  style={{
                    width: Math.max(8, Math.min(12, boxH * 0.45)),
                    height: Math.max(8, Math.min(12, boxH * 0.45)),
                  }}
                />
                <span className="truncate leading-none">{btnLabel}</span>
              </button>
            ) : (
              <div
                key={w.id}
                style={{
                  left: leftPx,
                  top: topPx,
                  width: boxW,
                  height: boxH,
                  fontSize: `${Math.max(8, Math.min(12, boxH * 0.48))}px`,
                }}
                className={`absolute pointer-events-none flex items-center justify-center gap-1 px-1.5 rounded-[3px] font-bold border select-none ${
                  isLockedDone
                    ? 'bg-rose-50 text-rose-800 border-rose-300'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                }`}
              >
                {isLockedDone ? (
                  <Lock className="w-2.5 h-2.5 shrink-0" />
                ) : (
                  <Check className="w-2.5 h-2.5 shrink-0" />
                )}
                <span className="truncate leading-none">
                  {timedSessionPhase === 'completed_saved'
                    ? 'Submitted'
                    : timedSessionPhase === 'locked_expired'
                      ? 'Time Up'
                      : 'Active'}
                </span>
              </div>
            );
          }

          if (w.kind === 'timer-display') {
            const isLockedDone =
              timedSessionPhase === 'locked_expired' || timedSessionPhase === 'completed_saved';
            const displayStr = timedTimerText || String(w.initialValue || 'Timer: Ready');
            return (
              <div
                key={w.id}
                style={{
                  left: leftPx,
                  top: topPx,
                  width: boxW,
                  height: boxH,
                  fontSize: `${Math.max(8, Math.min(12, boxH * 0.48))}px`,
                }}
                className={`absolute pointer-events-none flex items-center justify-center gap-1 px-1 rounded-[3px] font-mono font-bold border tabular-nums select-none ${
                  isLockedDone
                    ? 'bg-rose-100 text-rose-900 border-rose-400'
                    : timedSessionPhase === 'running'
                      ? 'bg-indigo-600 text-white border-indigo-700 shadow-xs'
                      : 'bg-blue-50 text-blue-900 border-blue-400'
                }`}
              >
                <Clock
                  className="shrink-0"
                  style={{
                    width: Math.max(8, Math.min(11, boxH * 0.42)),
                    height: Math.max(8, Math.min(11, boxH * 0.42)),
                  }}
                />
                <span className="truncate leading-none">{displayStr}</span>
              </div>
            );
          }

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
                disabled={isReadOnly || !interactive}
                title={isSessionLocked && lockReason ? `${w.fieldName} — ${lockReason}` : w.tooltip || `${w.fieldName}${targetOpt ? ` (${targetOpt})` : ''}`}
                onPointerDown={stopAll}
                onTouchStart={stopAll}
                onMouseDown={stopAll}
                onClick={(e) => {
                  e.stopPropagation();
                  if (isReadOnly || !interactive) return;
                  onChangeValue(w.fieldName, isSelected ? '' : targetOpt);
                }}
                style={{
                  left: leftPx,
                  top: topPx,
                  width: boxW,
                  height: boxH,
                  fontSize: `${Math.max(7, Math.min(boxH * 0.56, 15))}px`,
                }}
                className={`absolute flex items-center justify-center rounded-full transition-all select-none touch-manipulation ${
                  needsExpandedTouchHit ? "after:content-[''] after:absolute after:-inset-1.5 after:rounded-full" : ''
                } ${
                  interactive && !isReadOnly
                    ? 'pointer-events-auto cursor-pointer hover:scale-105'
                    : isSessionLocked
                      ? 'pointer-events-auto cursor-not-allowed'
                      : 'pointer-events-none'
                } ${
                  isSelected
                    ? isSessionLocked
                      ? 'bg-slate-700 text-white ring-1 ring-slate-400 font-bold opacity-85'
                      : 'bg-slate-900 text-white ring-2 ring-blue-500/70 font-bold shadow-xs'
                    : isSessionLocked
                      ? 'bg-slate-300/45 ring-1 ring-slate-400/70 opacity-75'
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
                disabled={isReadOnly || !interactive}
                title={fieldTitle}
                onPointerDown={stopAll}
                onTouchStart={stopAll}
                onMouseDown={stopAll}
                onClick={(e) => {
                  e.stopPropagation();
                  if (isReadOnly || !interactive) return;
                  onChangeValue(w.fieldName, !isChecked);
                }}
                style={{
                  left: leftPx,
                  top: topPx,
                  width: boxW,
                  height: boxH,
                }}
                className={`absolute flex items-center justify-center transition-colors select-none touch-manipulation ${
                  needsExpandedTouchHit ? "after:content-[''] after:absolute after:-inset-1.5" : ''
                } ${
                  w.isOmrStyle ? 'rounded-full' : 'rounded-[3px]'
                } ${
                  interactive && !isReadOnly
                    ? 'pointer-events-auto cursor-pointer'
                    : isSessionLocked
                      ? 'pointer-events-auto cursor-not-allowed'
                      : 'pointer-events-none'
                } ${
                  isChecked
                    ? w.isOmrStyle
                      ? 'bg-slate-900 text-white ring-2 ring-blue-500/60 font-bold'
                      : 'bg-blue-600 text-white border border-blue-700 shadow-2xs'
                    : isSessionLocked
                      ? 'bg-slate-200/70 border border-slate-400/80 opacity-75'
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
                disabled={isReadOnly || !interactive}
                title={fieldTitle}
                onPointerDown={stopAll}
                onTouchStart={stopAll}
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
                className={`absolute px-1 rounded-[2px] outline-none transition-colors touch-manipulation ${
                  interactive && !isReadOnly
                    ? 'pointer-events-auto cursor-pointer'
                    : isSessionLocked
                      ? 'pointer-events-auto cursor-not-allowed'
                      : 'pointer-events-none'
                } ${
                  isSessionLocked
                    ? 'bg-slate-200/70 border border-slate-400/75 text-slate-600'
                    : isDirty || hasVal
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
                onTouchStart={stopAll}
                onMouseDown={stopAll}
                onClick={stopAll}
              >
                <textarea
                  value={currentVal}
                  readOnly={isReadOnly || !interactive}
                  maxLength={w.maxLen}
                  title={fieldTitle}
                  onFocus={(e) => handleTouchFocusScroll(e.currentTarget)}
                  placeholder={
                    isSessionLocked && !currentVal
                      ? lockReason || 'Locked'
                      : highlightFields && !currentVal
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
                    if (isReadOnly) return;
                    handlePhoneticTextChange(e.target, w);
                  }}
                  onBlur={() => {
                    if (isReadOnly) return;
                    handlePhoneticBlur(w, currentVal);
                  }}
                  style={{
                    fontSize: `${scaledFontPx}px`,
                    lineHeight: 1.32,
                    fontFamily: cssFont.fontFamily,
                    fontWeight: cssFont.fontWeight,
                    color: globalColor,
                    textAlign: align,
                  }}
                  className={`w-full h-full px-1.5 py-1 rounded-[2px] resize-none outline-none overflow-y-auto transition-colors select-text touch-manipulation ${
                    isSessionLocked
                      ? 'bg-slate-200/70 border border-slate-400/75 cursor-not-allowed text-slate-700'
                      : isDirty || currentVal.length > 0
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
                {phoneticHint && phoneticHint.widgetId === w.id && pasteBlockedId !== w.id && (
                  <div className="absolute -top-6 left-0 px-2 py-0.5 rounded bg-indigo-700 text-white text-[11px] font-semibold whitespace-nowrap shadow z-30 pointer-events-none">
                    {phoneticHint.latin} → {phoneticHint.indic}{' '}
                    <span className="opacity-75 text-[9px]">(Space)</span>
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

          if (w.kind === 'signature') {
            const sigPreview = signaturePreviews?.[w.fieldName];
            const canClick = interactive && !isReadOnly && Boolean(onRequestSignField);
            return (
              <div
                key={w.id}
                style={{
                  left: leftPx,
                  top: topPx,
                  width: boxW,
                  height: boxH,
                }}
                onPointerDown={stopAll}
                onTouchStart={stopAll}
                onMouseDown={stopAll}
                onClick={stopAll}
                className={`absolute group rounded-[3px] transition-all overflow-hidden touch-manipulation ${
                  canClick ? 'pointer-events-auto' : isSessionLocked ? 'pointer-events-auto cursor-not-allowed' : 'pointer-events-none'
                } ${
                  isSessionLocked
                    ? 'bg-slate-200/70 border border-slate-400/75 opacity-75'
                    : sigPreview
                      ? sigPreview.isCertificate
                        ? 'bg-white border-2 border-emerald-600 shadow-xs'
                        : 'bg-white border border-blue-600 shadow-xs'
                      : highlightFields
                        ? 'bg-blue-50/90 border-2 border-dashed border-blue-600/80 hover:bg-blue-100/90 hover:border-blue-700'
                        : 'bg-blue-50/40 border border-blue-400/70 hover:bg-blue-50/85 hover:border-blue-600'
                }`}
              >
                {sigPreview ? (
                  <>
                    <button
                      type="button"
                      disabled={!canClick}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (canClick) onRequestSignField?.(w);
                      }}
                      title="Click to change signature (Draw · Type · Upload · Digital Certificate)"
                      className="w-full h-full flex items-center justify-center p-1 cursor-pointer bg-white"
                    >
                      <img
                        src={sigPreview.dataUrl}
                        alt={`Signature for ${w.fieldName}`}
                        className="max-w-full max-h-full object-contain pointer-events-none select-none"
                      />
                    </button>
                    {sigPreview.isCertificate && (
                      <div className="absolute bottom-0.5 left-1 inline-flex items-center gap-0.5 px-1 py-0.2 rounded bg-emerald-600 text-white text-[8px] font-bold shadow pointer-events-none">
                        <ShieldCheck className="w-2.5 h-2.5" />
                        DSC
                      </div>
                    )}
                    {canClick && onClearSignField && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onClearSignField(w.fieldName);
                        }}
                        title="Clear signature"
                        className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-rose-600 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center shadow"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={!canClick}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (canClick) onRequestSignField?.(w);
                    }}
                    title={
                      w.tooltip ||
                      'Click to e-Sign (Draw, Type Full Name, Upload Image, or Digital Certificate)'
                    }
                    className={`w-full h-full px-1.5 flex items-center justify-center gap-1.5 cursor-pointer select-none ${
                      w.isMcaAnchor
                        ? 'text-emerald-900 bg-emerald-50/75 hover:bg-emerald-100/90'
                        : 'text-blue-900 hover:text-blue-700'
                    }`}
                  >
                    {w.isMcaAnchor ? (
                      <ShieldCheck
                        className="shrink-0 text-emerald-600"
                        style={{
                          width: Math.max(12, Math.min(16, boxH * 0.42)),
                          height: Math.max(12, Math.min(16, boxH * 0.42)),
                        }}
                      />
                    ) : (
                      <PenTool
                        className="shrink-0 text-blue-600"
                        style={{
                          width: Math.max(11, Math.min(16, boxH * 0.42)),
                          height: Math.max(11, Math.min(16, boxH * 0.42)),
                        }}
                      />
                    )}
                    <span
                      className="font-semibold truncate leading-tight"
                      style={{ fontSize: `${Math.max(9, Math.min(12.5, boxH * 0.32))}px` }}
                    >
                      {w.isMcaAnchor
                        ? `MCA DSC (${w.mcaRoleTag || 'DSC'}: ${w.mcaSignerId || 'Sign'})`
                        : boxW >= 145
                          ? 'Click to Sign (Draw · Type · Upload · Cert)'
                          : boxW >= 78
                            ? 'Click to Sign'
                            : 'Sign'}
                    </span>
                  </button>
                )}
              </div>
            );
          }

          // Single-line Text / Date input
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
              className={`absolute ${
                interactive && !isReadOnly
                  ? 'pointer-events-auto'
                  : isSessionLocked
                    ? 'pointer-events-auto cursor-not-allowed'
                    : 'pointer-events-none'
              }`}
              onPointerDown={stopAll}
              onTouchStart={stopAll}
              onMouseDown={stopAll}
              onClick={stopAll}
            >
              <input
                type="text"
                value={currentVal}
                readOnly={isReadOnly || !interactive}
                maxLength={w.maxLen}
                title={fieldTitle}
                onFocus={(e) => handleTouchFocusScroll(e.currentTarget)}
                placeholder={
                  isSessionLocked && !currentVal
                    ? lockReason || 'Locked'
                    : highlightFields && !currentVal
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
                onChange={(e) => {
                  if (isReadOnly) return;
                  handlePhoneticTextChange(e.target, w);
                }}
                onBlur={() => {
                  if (isReadOnly) return;
                  handlePhoneticBlur(w, currentVal);
                }}
                style={{
                  fontSize: `${scaledFontPx}px`,
                  lineHeight: 1.15,
                  fontFamily: cssFont.fontFamily,
                  fontWeight: cssFont.fontWeight,
                  color: globalColor,
                  textAlign: align,
                }}
                className={`w-full h-full px-1.5 rounded-[2px] outline-none transition-colors select-text touch-manipulation ${
                  isSessionLocked
                    ? 'bg-slate-200/70 border border-slate-400/75 cursor-not-allowed text-slate-700'
                    : isDirty || currentVal.length > 0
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
              {phoneticHint && phoneticHint.widgetId === w.id && pasteBlockedId !== w.id && (
                <div className="absolute -top-6 left-0 px-2 py-0.5 rounded bg-indigo-700 text-white text-[11px] font-semibold whitespace-nowrap shadow z-30 pointer-events-none">
                  {phoneticHint.latin} → {phoneticHint.indic}{' '}
                  <span className="opacity-75 text-[9px]">(Space)</span>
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
