import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BoxSelect,
  Columns2,
  Combine,
  Edit3,
  Languages,
  Maximize2,
  Rows2,
  Type,
  X,
} from 'lucide-react';
import {
  getLineWordBoxes,
  type SemanticPageSection,
  type SemanticWordBox,
} from '../lib/semanticSections';

type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface SectionBoxesOverlayProps {
  pageNumber: number;
  sections: SemanticPageSection[];
  pageSize: { w: number; h: number };
  visible: boolean;
  isReader: boolean;
  wordSelectMode?: boolean;
  drawBoxMode?: boolean;
  onEditSection: (section: SemanticPageSection) => void;
  onTranslateSection: (section: SemanticPageSection) => void;
  onSplitSection: (pageNumber: number, sectionId: string, direction: 'horizontal' | 'vertical') => void;
  onResizeSection: (
    pageNumber: number,
    sectionId: string,
    newBox: { x: number; y: number; width: number; height: number },
  ) => void;
  onExtractSelectedWords: (
    pageNumber: number,
    selectedWordKeys: Set<string>,
    action: 'section' | 'translate' | 'edit',
  ) => void;
  onDrawCustomSection: (
    pageNumber: number,
    rect: { x: number; y: number; width: number; height: number },
  ) => void;
  onMergeSection: (pageNumber: number, sectionId: string) => void;
  onRemoveSection: (pageNumber: number, sectionId: string) => void;
}

const SECTION_PALETTE = [
  { border: '#2563EB', bg: 'rgba(37, 99, 235, 0.05)', badge: '#1D4ED8' },
  { border: '#059669', bg: 'rgba(5, 150, 105, 0.05)', badge: '#047857' },
  { border: '#9333EA', bg: 'rgba(147, 51, 234, 0.05)', badge: '#7E22CE' },
  { border: '#D97706', bg: 'rgba(217, 119, 6, 0.05)', badge: '#B45309' },
  { border: '#DB2777', bg: 'rgba(219, 39, 119, 0.05)', badge: '#BE185D' },
  { border: '#0891B2', bg: 'rgba(8, 145, 178, 0.05)', badge: '#0E7490' },
];

const HANDLE_CURSORS: Record<ResizeHandle, string> = {
  nw: 'nwse-resize',
  se: 'nwse-resize',
  ne: 'nesw-resize',
  sw: 'nesw-resize',
  n: 'ns-resize',
  s: 'ns-resize',
  e: 'ew-resize',
  w: 'ew-resize',
};

export const SectionBoxesOverlay: React.FC<SectionBoxesOverlayProps> = React.memo(
  ({
    pageNumber,
    sections,
    pageSize,
    visible,
    isReader,
    wordSelectMode = false,
    drawBoxMode = false,
    onEditSection,
    onTranslateSection,
    onSplitSection,
    onResizeSection,
    onExtractSelectedWords,
    onDrawCustomSection,
    onMergeSection,
    onRemoveSection,
  }) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
    const [localWordSectionId, setLocalWordSectionId] = useState<string | null>(null);
    const [selectedWordKeys, setSelectedWordKeys] = useState<Set<string>>(new Set());
    const [isWordDragging, setIsWordDragging] = useState(false);
    const wordDragAnchorIdxRef = useRef<number | null>(null);
    const [hoveredLineId, setHoveredLineId] = useState<string | null>(null);

    // Live drag-resize preview state (normalized 0..1)
    const [resizeDraft, setResizeDraft] = useState<{
      sectionId: string;
      x: number;
      y: number;
      width: number;
      height: number;
    } | null>(null);
    const resizeSessionRef = useRef<{
      sectionId: string;
      handle: ResizeHandle;
      startClientX: number;
      startClientY: number;
      orig: { x: number; y: number; width: number; height: number };
    } | null>(null);

    // Live custom draw-box state (normalized 0..1)
    const [drawDraft, setDrawDraft] = useState<{
      x: number;
      y: number;
      width: number;
      height: number;
    } | null>(null);
    const drawStartRef = useRef<{ x: number; y: number } | null>(null);

    // Clear stale word selections whenever sections change
    useEffect(() => {
      setSelectedWordKeys(new Set());
      setLocalWordSectionId(null);
    }, [sections]);

    // Flatten all words in reading order for smooth word-by-word drag selection (1/2 line or full line)
    const orderedWords = useMemo<SemanticWordBox[]>(() => {
      const list: SemanticWordBox[] = [];
      for (const sec of sections) {
        for (const ln of sec.lines) {
          list.push(...getLineWordBoxes(ln));
        }
      }
      return list;
    }, [sections]);

    const wordIndexByKey = useMemo(() => {
      const m = new Map<string, number>();
      orderedWords.forEach((w, idx) => m.set(w.key, idx));
      return m;
    }, [orderedWords]);

    // Global pointer-move / pointer-up listener for 8-handle box resizing & word-drag release
    useEffect(() => {
      const onPointerMove = (e: PointerEvent) => {
        const rs = resizeSessionRef.current;
        if (!rs || pageSize.w < 10 || pageSize.h < 10) return;
        const dx = (e.clientX - rs.startClientX) / pageSize.w;
        const dy = (e.clientY - rs.startClientY) / pageSize.h;

        let x0 = rs.orig.x;
        let y0 = rs.orig.y;
        let x1 = rs.orig.x + rs.orig.width;
        let y1 = rs.orig.y + rs.orig.height;

        if (rs.handle.includes('w')) x0 = Math.max(0.002, Math.min(x1 - 0.025, x0 + dx));
        if (rs.handle.includes('e')) x1 = Math.min(0.998, Math.max(x0 + 0.025, x1 + dx));
        if (rs.handle.includes('n')) y0 = Math.max(0.002, Math.min(y1 - 0.014, y0 + dy));
        if (rs.handle.includes('s')) y1 = Math.min(0.998, Math.max(y0 + 0.014, y1 + dy));

        setResizeDraft({
          sectionId: rs.sectionId,
          x: x0,
          y: y0,
          width: x1 - x0,
          height: y1 - y0,
        });
      };

      const onPointerUp = () => {
        if (isWordDragging) {
          setIsWordDragging(false);
          wordDragAnchorIdxRef.current = null;
        }
        const rs = resizeSessionRef.current;
        if (rs) {
          resizeSessionRef.current = null;
          setResizeDraft((curr) => {
            if (curr && curr.sectionId === rs.sectionId) {
              onResizeSection(pageNumber, curr.sectionId, {
                x: curr.x,
                y: curr.y,
                width: curr.width,
                height: curr.height,
              });
            }
            return null;
          });
        }
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      return () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
      };
    }, [isWordDragging, onResizeSection, pageNumber, pageSize.h, pageSize.w]);

    const selectedWordsBoundingBox = useMemo(() => {
      if (selectedWordKeys.size === 0) return null;
      const picked = orderedWords.filter((w) => selectedWordKeys.has(w.key));
      if (picked.length === 0) return null;
      const x0 = Math.min(...picked.map((w) => w.x));
      const y0 = Math.min(...picked.map((w) => w.y));
      const x1 = Math.max(...picked.map((w) => w.x + w.width));
      const y1 = Math.max(...picked.map((w) => w.y + w.height));
      return { x: x0, y: y0, width: x1 - x0, height: y1 - y0, words: picked };
    }, [orderedWords, selectedWordKeys]);

    if (!visible || pageSize.w < 10 || pageSize.h < 10) {
      return null;
    }

    if (sections.length === 0 && !drawBoxMode) {
      return null;
    }

    const startResize = (
      e: React.PointerEvent,
      sec: SemanticPageSection,
      handle: ResizeHandle,
    ) => {
      e.stopPropagation();
      e.preventDefault();
      resizeSessionRef.current = {
        sectionId: sec.id,
        handle,
        startClientX: e.clientX,
        startClientY: e.clientY,
        orig: { x: sec.x, y: sec.y, width: sec.width, height: sec.height },
      };
      setResizeDraft({
        sectionId: sec.id,
        x: sec.x,
        y: sec.y,
        width: sec.width,
        height: sec.height,
      });
    };

    const handleWordPointerDown = (e: React.PointerEvent, wb: SemanticWordBox) => {
      e.stopPropagation();
      e.preventDefault();
      const idx = wordIndexByKey.get(wb.key);
      if (idx === undefined) return;
      wordDragAnchorIdxRef.current = idx;
      setIsWordDragging(true);

      if (e.shiftKey && selectedWordKeys.size > 0) {
        // Shift-click: extend selection cleanly from earliest selected word to clicked word
        const indices = Array.from(selectedWordKeys)
          .map((k) => wordIndexByKey.get(k))
          .filter((n): n is number => n !== undefined);
        const minI = Math.min(...indices, idx);
        const maxI = Math.max(...indices, idx);
        const next = new Set<string>();
        for (let i = minI; i <= maxI; i++) next.add(orderedWords[i].key);
        setSelectedWordKeys(next);
        return;
      }

      if (e.ctrlKey || e.metaKey) {
        setSelectedWordKeys((prev) => {
          const next = new Set(prev);
          if (next.has(wb.key)) next.delete(wb.key);
          else next.add(wb.key);
          return next;
        });
        return;
      }

      setSelectedWordKeys(new Set([wb.key]));
    };

    const handleWordPointerEnter = (wb: SemanticWordBox) => {
      if (!isWordDragging || wordDragAnchorIdxRef.current === null) return;
      const idx = wordIndexByKey.get(wb.key);
      if (idx === undefined) return;
      const a = Math.min(wordDragAnchorIdxRef.current, idx);
      const b = Math.max(wordDragAnchorIdxRef.current, idx);
      const next = new Set<string>();
      for (let i = a; i <= b; i++) {
        next.add(orderedWords[i].key);
      }
      setSelectedWordKeys(next);
    };

    const handleExpandSelectionToFullLine = () => {
      if (selectedWordKeys.size === 0) return;
      const touchedLines = new Set<string>();
      for (const wb of orderedWords) {
        if (selectedWordKeys.has(wb.key)) touchedLines.add(wb.lineId);
      }
      const next = new Set<string>();
      for (const wb of orderedWords) {
        if (touchedLines.has(wb.lineId)) next.add(wb.key);
      }
      setSelectedWordKeys(next);
    };

    // Custom Draw-Box pointer handlers (when "+ Draw Box" is toggled ON)
    const handleDrawPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!drawBoxMode || !containerRef.current) return;
      e.stopPropagation();
      const rect = containerRef.current.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      drawStartRef.current = { x: nx, y: ny };
      setDrawDraft({ x: nx, y: ny, width: 0.005, height: 0.005 });
    };

    const handleDrawPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!drawBoxMode || !drawStartRef.current || !containerRef.current) return;
      e.stopPropagation();
      const rect = containerRef.current.getBoundingClientRect();
      const cx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const cy = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      const sx = drawStartRef.current.x;
      const sy = drawStartRef.current.y;
      setDrawDraft({
        x: Math.min(sx, cx),
        y: Math.min(sy, cy),
        width: Math.abs(cx - sx),
        height: Math.abs(cy - sy),
      });
    };

    const handleDrawPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!drawBoxMode || !drawStartRef.current) return;
      e.stopPropagation();
      drawStartRef.current = null;
      const finished = drawDraft;
      setDrawDraft(null);
      if (finished && finished.width >= 0.02 && finished.height >= 0.01) {
        onDrawCustomSection(pageNumber, finished);
      }
    };

    return (
      <div
        ref={containerRef}
        onPointerDown={drawBoxMode ? handleDrawPointerDown : undefined}
        onPointerMove={drawBoxMode ? handleDrawPointerMove : undefined}
        onPointerUp={drawBoxMode ? handleDrawPointerUp : undefined}
        className={`absolute inset-0 z-22 ${
          drawBoxMode ? 'pointer-events-auto cursor-crosshair' : 'pointer-events-none'
        }`}
      >
        {/* Live Custom Box Drawing Preview */}
        {drawDraft && (
          <div
            className="absolute border-2 border-dashed border-indigo-600 bg-indigo-500/15 rounded-[3px] pointer-events-none z-50"
            style={{
              left: drawDraft.x * pageSize.w,
              top: drawDraft.y * pageSize.h,
              width: Math.max(6, drawDraft.width * pageSize.w),
              height: Math.max(6, drawDraft.height * pageSize.h),
            }}
          />
        )}

        {sections.map((sec, idx) => {
          const theme = SECTION_PALETTE[idx % SECTION_PALETTE.length];
          const isActive = activeSectionId === sec.id;
          const showWordsInThisSec = wordSelectMode || localWordSectionId === sec.id;

          const box =
            resizeDraft && resizeDraft.sectionId === sec.id
              ? resizeDraft
              : { x: sec.x, y: sec.y, width: sec.width, height: sec.height };

          const leftPx = Math.max(0, box.x * pageSize.w);
          const topPx = Math.max(0, box.y * pageSize.h);
          const widthPx = Math.min(pageSize.w - leftPx, Math.max(18, box.width * pageSize.w));
          const heightPx = Math.min(pageSize.h - topPx, Math.max(12, box.height * pageSize.h));
          const showBarAbove = topPx > 46;

          const handlePositions: Array<{ id: ResizeHandle; style: React.CSSProperties }> = [
            { id: 'nw', style: { left: -5, top: -5 } },
            { id: 'n', style: { left: '50%', top: -5, transform: 'translateX(-50%)' } },
            { id: 'ne', style: { right: -5, top: -5 } },
            { id: 'e', style: { right: -5, top: '50%', transform: 'translateY(-50%)' } },
            { id: 'se', style: { right: -5, bottom: -5 } },
            { id: 's', style: { left: '50%', bottom: -5, transform: 'translateX(-50%)' } },
            { id: 'sw', style: { left: -5, bottom: -5 } },
            { id: 'w', style: { left: -5, top: '50%', transform: 'translateY(-50%)' } },
          ];

          return (
            <div
              key={`${sec.id}_${idx}`}
              onPointerDown={(e) => {
                if (!drawBoxMode) e.stopPropagation();
              }}
              onClick={(e) => {
                if (drawBoxMode) return;
                e.stopPropagation();
                setActiveSectionId((curr) => (curr === sec.id ? null : sec.id));
              }}
              title={`Section S${sec.order}: ${sec.title} (${sec.lines.length} lines) — Click to resize handles, select words, edit, translate, or split`}
              className={`absolute rounded-[3px] transition-shadow ${
                drawBoxMode ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer'
              } ${isActive ? 'z-40 shadow-lg' : 'z-22 hover:shadow-md'}`}
              style={{
                left: leftPx,
                top: topPx,
                width: widthPx,
                height: heightPx,
                border: `${isActive ? 2 : 1.5}px solid ${theme.border}`,
                backgroundColor: isActive ? theme.bg.replace('0.05', '0.09') : theme.bg,
              }}
            >
              {/* Crisp compact Outer Box Section Tag */}
              <div
                className="absolute -top-4 left-0 px-1.5 py-0.5 rounded-t-[3px] text-[10px] font-bold text-white leading-none whitespace-nowrap max-w-full truncate shadow-xs"
                style={{ backgroundColor: theme.badge }}
              >
                S{sec.order} · {sec.title} ({sec.lines.length}L)
              </div>

              {/* Exact Line Guides & Interactive Word-by-Word Chips */}
              {sec.lines.map((ln) => {
                const lLeft = Math.max(0, ln.x * pageSize.w - leftPx);
                const lTop = Math.max(0, ln.y * pageSize.h - topPx);
                const lW = Math.max(8, Math.min(widthPx - lLeft, ln.width * pageSize.w));
                const lH = Math.max(6, Math.min(heightPx - lTop, ln.height * pageSize.h));
                const isLineHovered = hoveredLineId === ln.id;

                if (showWordsInThisSec && !drawBoxMode) {
                  const words = getLineWordBoxes(ln);
                  return (
                    <React.Fragment key={ln.id}>
                      {words.map((wb) => {
                        const wLeft = Math.max(0, wb.x * pageSize.w - leftPx);
                        const wTop = Math.max(0, wb.y * pageSize.h - topPx);
                        const wW = Math.max(6, Math.min(widthPx - wLeft, wb.width * pageSize.w));
                        const wH = Math.max(7, Math.min(heightPx - wTop, wb.height * pageSize.h));
                        const isSelected = selectedWordKeys.has(wb.key);
                        return (
                          <div
                            key={wb.key}
                            onPointerDown={(e) => handleWordPointerDown(e, wb)}
                            onPointerEnter={() => handleWordPointerEnter(wb)}
                            onClick={(e) => e.stopPropagation()}
                            title={`Word: "${wb.text}" — Click or drag across words to select 1/2 line or full line`}
                            className={`absolute rounded-[2px] cursor-text select-none transition-colors ${
                              isSelected
                                ? 'bg-amber-400/55 ring-1 ring-amber-600 z-30'
                                : 'bg-indigo-500/8 hover:bg-indigo-500/25 border border-indigo-400/35'
                            }`}
                            style={{
                              left: wLeft,
                              top: wTop,
                              width: wW,
                              height: wH,
                            }}
                          />
                        );
                      })}
                    </React.Fragment>
                  );
                }

                return (
                  <div
                    key={ln.id}
                    onMouseEnter={() => setHoveredLineId(ln.id)}
                    onMouseLeave={() => setHoveredLineId((curr) => (curr === ln.id ? null : curr))}
                    title={ln.text}
                    className={`absolute transition-colors ${
                      drawBoxMode ? 'pointer-events-none' : 'pointer-events-auto'
                    }`}
                    style={{
                      left: lLeft,
                      top: lTop,
                      width: lW,
                      height: lH,
                      borderBottom: `1px dashed ${theme.border}55`,
                      backgroundColor: isLineHovered ? `${theme.border}22` : 'transparent',
                    }}
                  />
                );
              })}

              {/* 8 Interactive Drag-Resize Handles when this section box is active */}
              {isActive && !drawBoxMode && (
                <>
                  {handlePositions.map((h) => (
                    <div
                      key={h.id}
                      onPointerDown={(e) => startResize(e, sec, h.id)}
                      onClick={(e) => e.stopPropagation()}
                      title="Drag to resize section box (splits 1/2 line cleanly at word boundaries)"
                      className="absolute w-2.5 h-2.5 bg-white border-2 rounded-[2px] z-50 shadow-xs"
                      style={{
                        ...h.style,
                        borderColor: theme.border,
                        cursor: HANDLE_CURSORS[h.id],
                      }}
                    />
                  ))}
                </>
              )}

              {/* Interactive Per-Section Action Micro-Toolbar */}
              {isActive && !drawBoxMode && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                  className="absolute left-0 z-50 bg-slate-900/95 text-white rounded-lg shadow-xl border border-slate-700 px-2 py-1.5 flex items-center gap-1 text-[11px] whitespace-nowrap"
                  style={
                    showBarAbove
                      ? { bottom: 'calc(100% + 18px)' }
                      : { top: 'calc(100% + 8px)' }
                  }
                >
                  {!isReader && (
                    <button
                      type="button"
                      onClick={() => {
                        onEditSection(sec);
                        setActiveSectionId(null);
                      }}
                      title="Load this section's clean lines into Edit Text"
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-semibold"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onTranslateSection(sec);
                      setActiveSectionId(null);
                    }}
                    title="Translate ONLY this section in place inside its outer box"
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                  >
                    <Languages className="w-3 h-3" />
                    <span>Translate</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLocalWordSectionId((curr) => (curr === sec.id ? null : sec.id))
                    }
                    title="Select word-by-word inside this box (pick 1/2 line, partial phrase, or full line)"
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-semibold ${
                      showWordsInThisSec
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-100'
                    }`}
                  >
                    <Type className="w-3 h-3" />
                    <span>Words</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSplitSection(sec.pageNumber, sec.id, 'horizontal')}
                    title="Split this section horizontally into Left & Right sections"
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-100"
                  >
                    <Columns2 className="w-3 h-3" />
                    <span>L/R</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSplitSection(sec.pageNumber, sec.id, 'vertical')}
                    title="Split this section vertically into Top & Bottom sections"
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-100"
                  >
                    <Rows2 className="w-3 h-3" />
                    <span>T/B</span>
                  </button>
                  {sections.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        onMergeSection(sec.pageNumber, sec.id);
                        setActiveSectionId(null);
                      }}
                      title="Merge this section with its nearest adjacent box"
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-100"
                    >
                      <Combine className="w-3 h-3" />
                      <span>Merge</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onRemoveSection(sec.pageNumber, sec.id);
                      setActiveSectionId(null);
                    }}
                    title="Remove this section box"
                    className="p-1 rounded hover:bg-red-600 text-slate-300 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          );
        })}

        {/* Floating Action Bar for Word-by-Word Selection (1/2 Line or Full Line) */}
        {selectedWordsBoundingBox && !drawBoxMode && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className="absolute z-50 pointer-events-auto bg-slate-950/95 text-white rounded-lg shadow-2xl border border-amber-500/60 px-2.5 py-1.5 flex items-center gap-1.5 text-[11px] whitespace-nowrap"
            style={{
              left: Math.max(
                8,
                Math.min(pageSize.w - 340, selectedWordsBoundingBox.x * pageSize.w),
              ),
              top:
                selectedWordsBoundingBox.y * pageSize.h > 44
                  ? selectedWordsBoundingBox.y * pageSize.h - 38
                  : (selectedWordsBoundingBox.y + selectedWordsBoundingBox.height) * pageSize.h + 8,
            }}
          >
            <span className="text-amber-300 font-semibold max-w-[110px] truncate">
              {selectedWordsBoundingBox.words.length}w:{' '}
              {selectedWordsBoundingBox.words.map((w) => w.text).join(' ')}
            </span>
            <button
              type="button"
              onClick={() => {
                onExtractSelectedWords(pageNumber, new Set(selectedWordKeys), 'section');
                setSelectedWordKeys(new Set());
              }}
              title="Turn these exact selected words (1/2 line or full line) into their own Section Outer Box"
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
            >
              <BoxSelect className="w-3 h-3" />
              <span>New Box</span>
            </button>
            <button
              type="button"
              onClick={handleExpandSelectionToFullLine}
              title="Expand selection to the full line"
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-100"
            >
              <Maximize2 className="w-3 h-3" />
              <span>Full Line</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onExtractSelectedWords(pageNumber, new Set(selectedWordKeys), 'translate');
                setSelectedWordKeys(new Set());
              }}
              title="Translate ONLY these exact selected words in place"
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
            >
              <Languages className="w-3 h-3" />
              <span>Translate</span>
            </button>
            {!isReader && (
              <button
                type="button"
                onClick={() => {
                  onExtractSelectedWords(pageNumber, new Set(selectedWordKeys), 'edit');
                  setSelectedWordKeys(new Set());
                }}
                title="Load ONLY these exact selected words into Edit Text"
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-semibold"
              >
                <Edit3 className="w-3 h-3" />
                <span>Edit</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedWordKeys(new Set())}
              title="Clear word selection"
              className="p-0.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>
    );
  },
);
