import React, { useState } from 'react';
import { Check, Copy, Edit3, Eye, EyeOff, X } from 'lucide-react';
import {
  buildEvenLineSlots,
  fitTranslatedToExactLines,
  getUnifiedTranslatedFontStack,
  type TranslatedOverlayBlock,
} from '../lib/liveTranslate';

interface LiveTranslateOverlayProps {
  blocks: TranslatedOverlayBlock[];
  pageSize: { w: number; h: number };
  liveScale: number;
  hideAll: boolean;
  isReader: boolean;
  onToggleBlockOriginal: (pageNumber: number, blockId: string) => void;
  onRemoveBlock: (pageNumber: number, blockId: string) => void;
  onConvertBlockToEdit?: (block: TranslatedOverlayBlock) => void;
}

export const LiveTranslateOverlay: React.FC<LiveTranslateOverlayProps> = React.memo(
  ({
    blocks,
    pageSize,
    liveScale,
    hideAll,
    isReader,
    onToggleBlockOriginal,
    onRemoveBlock,
    onConvertBlockToEdit,
  }) => {
    const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
    const [copiedId, setCopiedId] = useState<string | null>(null);

    if (!blocks.length || hideAll || pageSize.w < 10 || pageSize.h < 10) {
      return null;
    }

    const handleCopy = (block: TranslatedOverlayBlock) => {
      try {
        void navigator.clipboard?.writeText(block.translatedText);
      } catch {
        // ignore clipboard error
      }
      setCopiedId(block.id);
      setTimeout(() => {
        setCopiedId((curr) => (curr === block.id ? null : curr));
      }, 1400);
    };

    return (
      <div className="absolute inset-0 pointer-events-none z-25">
        {blocks.map((block, idx) => {
          const isActive = activeBlockId === block.id;
          const isShowingOriginal = Boolean(block.showOriginal);

          const leftPx = Math.max(0, block.x * pageSize.w);
          const topPx = Math.max(0, block.y * pageSize.h);
          const widthPx = Math.min(pageSize.w - leftPx, Math.max(16, block.width * pageSize.w));
          const heightPx = Math.min(pageSize.h - topPx, Math.max(10, block.height * pageSize.h));

          const rawSlots =
            block.lineSlots && block.lineSlots.length > 0
              ? block.lineSlots
              : buildEvenLineSlots(block, block.lineCount || 1);

          // Convert exact normalized lineSlots into pixel coordinates relative to the block container
          const slotsPx = rawSlots.map((s) => {
            const sLeft = Math.max(0, s.x * pageSize.w - leftPx);
            const sTop = Math.max(0, s.y * pageSize.h - topPx);
            const sWidth = Math.max(14, Math.min(widthPx - sLeft, s.width * pageSize.w));
            const sHeight = Math.max(8, Math.min(heightPx - sTop, s.height * pageSize.h));
            return { left: sLeft, top: sTop, width: sWidth, height: sHeight };
          });

          const fontStack =
            block.cssFont ||
            getUnifiedTranslatedFontStack(block.targetLang, block.translatedText, block.fontFamily);

          const baseFontPx = Math.max(6, (block.fontSizePt || 11) * liveScale);
          const fitted = fitTranslatedToExactLines(
            block.translatedText,
            slotsPx,
            baseFontPx,
            fontStack,
            block.bold,
            block.italic,
          );

          const justifyClass =
            block.align === 'center'
              ? 'justify-center'
              : block.align === 'right'
                ? 'justify-end'
                : 'justify-start';
          const transformOrigin =
            block.align === 'center'
              ? 'center center'
              : block.align === 'right'
                ? 'right center'
                : 'left center';

          const showBarAbove = topPx > 42;

          return (
            <div
              key={`${block.id}_${idx}`}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setActiveBlockId((curr) => (curr === block.id ? null : block.id));
              }}
              title={
                isShowingOriginal
                  ? `Showing original (click to restore translation): ${block.translatedText}`
                  : `Original: ${block.originalText} — Click for options`
              }
              className={`absolute pointer-events-auto rounded-[2px] cursor-pointer ${
                isActive ? 'z-40 ring-2 ring-emerald-500' : 'z-25 hover:ring-1 hover:ring-emerald-500/70'
              }`}
              style={{
                left: leftPx,
                top: topPx,
                width: widthPx,
                height: heightPx,
                ...(isShowingOriginal
                  ? {
                      backgroundColor: 'rgba(16, 185, 129, 0.10)',
                      border: '1px dashed rgba(16, 185, 129, 0.75)',
                    }
                  : {}),
              }}
            >
              {/* Render EACH exact original line slot individually (1 line -> 1 exact line; 4 lines -> 4 exact lines) */}
              {!isShowingOriginal &&
                slotsPx.map((slot, lineIdx) => {
                  const lineText = fitted.lines[lineIdx] || '';
                  const scaleX = fitted.lineScalesX[lineIdx] ?? 1;
                  return (
                    <div
                      key={lineIdx}
                      dir={fitted.isRtl ? 'rtl' : 'ltr'}
                      className={`absolute overflow-hidden flex items-center ${justifyClass}`}
                      style={{
                        left: slot.left,
                        top: slot.top,
                        width: slot.width,
                        height: slot.height,
                        background: block.bgGradientCss || block.bgHex || '#FFFFFF',
                        padding: '0 1px',
                      }}
                    >
                      {lineText && (
                        <span
                          style={{
                            color: block.colorHex || '#111827',
                            fontFamily: fontStack,
                            fontSize: `${fitted.fontSizePx}px`,
                            lineHeight: 1.05,
                            fontWeight: block.bold ? 700 : 400,
                            fontStyle: block.italic ? 'italic' : 'normal',
                            whiteSpace: 'nowrap',
                            display: 'inline-block',
                            transformOrigin,
                            transform: scaleX < 0.995 ? `scaleX(${scaleX})` : undefined,
                            WebkitFontSmoothing: 'antialiased',
                          }}
                        >
                          {lineText}
                        </span>
                      )}
                    </div>
                  );
                })}

              {/* Interactive Per-Phrase Floating Micro-Toolbar */}
              {isActive && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                  className="absolute left-0 z-50 bg-slate-900/95 text-white rounded-lg shadow-xl border border-slate-700 px-2 py-1.5 flex items-center gap-1.5 text-[11px] whitespace-nowrap"
                  style={
                    showBarAbove
                      ? { bottom: 'calc(100% + 6px)' }
                      : { top: 'calc(100% + 6px)' }
                  }
                >
                  <span
                    className="max-w-[180px] truncate text-slate-300 border-r border-slate-700 pr-2"
                    title={block.originalText}
                  >
                    {block.originalText}
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleBlockOriginal(block.pageNumber, block.id)}
                    title={isShowingOriginal ? 'Show translated text' : 'Peek original text'}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300"
                  >
                    {isShowingOriginal ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    <span>{isShowingOriginal ? 'Translated' : 'Original'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(block)}
                    title="Copy translation"
                    className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
                  >
                    {copiedId === block.id ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                  {!isReader && onConvertBlockToEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        onConvertBlockToEdit(block);
                        setActiveBlockId(null);
                      }}
                      title="Convert to editable PDF text"
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-600 hover:bg-blue-500 text-white"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onRemoveBlock(block.pageNumber, block.id);
                      setActiveBlockId(null);
                    }}
                    title="Remove this translation overlay"
                    className="p-1 rounded hover:bg-red-600 text-slate-300 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  },
);
