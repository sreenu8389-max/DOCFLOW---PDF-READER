import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Columns2,
  FileText,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCw,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ReadingTint } from '../types/docflow';

interface PdfFlipBookViewProps {
  pdfDoc: PDFDocumentProxy;
  numPages: number;
  currentPage: number;
  onPageChange: (pageNum: number) => void;
  pageRotations: Record<number, number>;
  onRotateCurrentPage?: () => void;
  tint: ReadingTint;
  onTintChange: (tint: ReadingTint) => void;
  docTitle: string;
  isReader?: boolean;
  onExitFlipBook: () => void;
}

interface SpreadPair {
  left: number | null;
  right: number | null;
}

interface FlipAnimState {
  direction: 'next' | 'prev';
  fromIndex: number;
  toIndex: number;
  /** Progress 0 -> 1 */
  progress: number;
  dragging: boolean;
}

const MAX_CACHE_ENTRIES = 28;
const AUTO_FLIP_INTERVAL_MS = 6000;
const FLIP_DURATION_MS = 520;

/**
 * Synthesizes a soft, tactile archival paper page-turn sound offline via Web Audio API.
 * Zero external audio assets; silently skips if audio context is unavailable.
 */
function playPaperFlipSound(audioCtxRef: React.MutableRefObject<AudioContext | null>): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const duration = 0.2;
    const sampleRate = ctx.sampleRate;
    const frameCount = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);

    // Filtered pink-ish noise burst with gentle rustle envelope
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < frameCount; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      const t = i / frameCount;
      // Soft attack, airy middle whoosh, silky fade-out
      const env = Math.sin(Math.PI * Math.pow(t, 0.72)) * (1 - t * 0.25);
      data[i] = (b0 + b1 + b2 + white * 0.08) * env * 0.42;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1450, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(720, ctx.currentTime + duration);
    filter.Q.value = 0.95;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
  } catch {
    // Audio playback blocked or unsupported — safely ignore
  }
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export const PdfFlipBookView: React.FC<PdfFlipBookViewProps> = ({
  pdfDoc,
  numPages,
  currentPage,
  onPageChange,
  pageRotations,
  onRotateCurrentPage,
  tint,
  onTintChange,
  docTitle,
  isReader = false,
  onExitFlipBook,
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 1200,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  // Auto-select single-page flip on narrow viewports, 2-page book spread on desktop/tablet
  const [singlePageMode, setSinglePageMode] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );
  // Real book cover mode: Page 1 sits alone as Front Cover, then (2,3), (4,5)...
  const [bookCoverOffset, setBookCoverOffset] = useState<boolean>(true);
  const [bookZoomPct, setBookZoomPct] = useState<number>(100);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [autoFlip, setAutoFlip] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [cornerHover, setCornerHover] = useState<'left' | 'right' | null>(null);
  const [pageAspect, setPageAspect] = useState<number>(0.707); // default A4 portrait (w/h)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
      : false,
  );

  // Rendered page data URLs keyed by `${pageNum}_${rot}_${bucket}`
  const pageCacheRef = useRef<Map<string, string>>(new Map());
  const pendingRenderRef = useRef<Set<string>>(new Set());
  const [cacheVersion, setCacheVersion] = useState<number>(0);

  // Active 3D flip animation or drag gesture
  const [flipAnim, setFlipAnim] = useState<FlipAnimState | null>(null);
  const flipRafRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    active: boolean;
    direction: 'next' | 'prev' | null;
    bookWidth: number;
  } | null>(null);

  // Measure available stage dimensions cleanly via ResizeObserver
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      setViewportSize({
        w: Math.max(280, el.clientWidth),
        h: Math.max(280, el.clientHeight),
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Listen to prefers-reduced-motion & fullscreen changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const onMq = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq?.addEventListener?.('change', onMq);

    const onFs = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      mq?.removeEventListener?.('change', onMq);
      document.removeEventListener('fullscreenchange', onFs);
    };
  }, []);

  // Sample Page 1 aspect ratio (accounting for rotation) so the book proportions match the actual PDF!
  useEffect(() => {
    let cancelled = false;
    const sampleAspect = async () => {
      try {
        const page = await pdfDoc.getPage(Math.max(1, Math.min(numPages, currentPage)));
        if (cancelled) return;
        const rot = ((page.rotate || 0) + (pageRotations[page.pageNumber] || 0)) % 360;
        const vp = page.getViewport({ scale: 1, rotation: rot });
        if (vp.width > 0 && vp.height > 0) {
          const ratio = Math.max(0.45, Math.min(1.8, vp.width / vp.height));
          setPageAspect(ratio);
        }
      } catch {
        // Keep current aspect ratio
      }
    };
    void sampleAspect();
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, numPages, currentPage, pageRotations]);

  // Clear rendered cache when pdfDoc changes
  useEffect(() => {
    pageCacheRef.current.clear();
    pendingRenderRef.current.clear();
    setCacheVersion((v) => v + 1);
  }, [pdfDoc]);

  // Cleanup AudioContext and RAF on unmount
  useEffect(() => {
    return () => {
      if (flipRafRef.current !== null) {
        cancelAnimationFrame(flipRafRef.current);
      }
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  // Build list of spreads based on mode (Single Page vs 2-Page Book Spread)
  const spreads = useMemo<SpreadPair[]>(() => {
    if (numPages <= 0) return [];
    if (singlePageMode || numPages === 1) {
      return Array.from({ length: numPages }, (_, i) => ({
        left: null,
        right: i + 1,
      }));
    }
    const list: SpreadPair[] = [];
    if (bookCoverOffset) {
      // Front Cover alone on the right
      list.push({ left: null, right: 1 });
      for (let p = 2; p <= numPages; p += 2) {
        list.push({
          left: p,
          right: p + 1 <= numPages ? p + 1 : null,
        });
      }
    } else {
      for (let p = 1; p <= numPages; p += 2) {
        list.push({
          left: p,
          right: p + 1 <= numPages ? p + 1 : null,
        });
      }
    }
    return list;
  }, [numPages, singlePageMode, bookCoverOffset]);

  // Derive active spread index from currentPage prop
  const currentSpreadIndex = useMemo(() => {
    if (spreads.length === 0) return 0;
    const clamped = Math.max(1, Math.min(numPages, currentPage));
    const idx = spreads.findIndex((s) => s.left === clamped || s.right === clamped);
    return idx >= 0 ? idx : 0;
  }, [spreads, currentPage, numPages]);

  const activeSpread = spreads[currentSpreadIndex] || { left: null, right: 1 };

  // Compute optimal page box dimensions (single page width & height) that always fit cleanly in the stage
  const { pageWidth, pageHeight } = useMemo(() => {
    const padX = viewportSize.w < 640 ? 28 : 96;
    const padY = viewportSize.h < 600 ? 24 : 44;
    const availW = Math.max(220, viewportSize.w - padX);
    const availH = Math.max(240, viewportSize.h - padY);
    const slots = singlePageMode || numPages === 1 ? 1 : 2;
    const maxSingleW = availW / slots;

    let h = availH;
    let w = h * pageAspect;
    if (w > maxSingleW) {
      w = maxSingleW;
      h = w / pageAspect;
    }

    const scale = bookZoomPct / 100;
    return {
      pageWidth: Math.round(w * scale),
      pageHeight: Math.round(h * scale),
    };
  }, [viewportSize, singlePageMode, numPages, pageAspect, bookZoomPct]);

  // High-DPI render bucket so zooming up re-renders sharper images without thrashing
  const renderBucket = useMemo(() => {
    const targetPx = Math.round(pageWidth * Math.min(window.devicePixelRatio || 1, 2));
    if (targetPx <= 640) return 640;
    if (targetPx <= 960) return 960;
    if (targetPx <= 1280) return 1280;
    return 1600;
  }, [pageWidth]);

  const getCacheKey = useCallback(
    (pageNum: number) => `${pageNum}_${pageRotations[pageNum] || 0}_${renderBucket}`,
    [pageRotations, renderBucket],
  );

  // Render a single PDF page into our LRU cache
  const ensurePageRendered = useCallback(
    async (pageNum: number) => {
      if (pageNum < 1 || pageNum > numPages) return;
      const key = getCacheKey(pageNum);
      if (pageCacheRef.current.has(key) || pendingRenderRef.current.has(key)) return;
      pendingRenderRef.current.add(key);

      try {
        const page = await pdfDoc.getPage(pageNum);
        const rot = ((page.rotate || 0) + (pageRotations[pageNum] || 0)) % 360;
        const baseVp = page.getViewport({ scale: 1, rotation: rot });
        const scale = Math.max(0.5, Math.min(3.2, renderBucket / Math.max(1, baseVp.width)));
        const vp = page.getViewport({ scale, rotation: rot });

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) return;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({
          canvas,
          canvasContext: ctx,
          viewport: vp,
        }).promise;

        const dataUrl = canvas.toDataURL('image/jpeg', 0.91);

        // Enforce LRU eviction so RAM stays light on mobile & desktop
        if (pageCacheRef.current.size >= MAX_CACHE_ENTRIES) {
          const oldestKey = pageCacheRef.current.keys().next().value;
          if (oldestKey) pageCacheRef.current.delete(oldestKey);
        }
        pageCacheRef.current.set(key, dataUrl);
        setCacheVersion((v) => v + 1);
      } catch {
        // Ignore cancelled/destroyed document renders
      } finally {
        pendingRenderRef.current.delete(key);
      }
    },
    [pdfDoc, numPages, pageRotations, renderBucket, getCacheKey],
  );

  // Preload current spread immediately, then adjacent spreads (prev + next + next+1) for zero-lag turns
  useEffect(() => {
    const priorityPages: number[] = [];
    const addSpreadPages = (idx: number) => {
      const sp = spreads[idx];
      if (!sp) return;
      if (sp.left) priorityPages.push(sp.left);
      if (sp.right) priorityPages.push(sp.right);
    };

    addSpreadPages(currentSpreadIndex);
    addSpreadPages(currentSpreadIndex + 1);
    addSpreadPages(currentSpreadIndex - 1);
    addSpreadPages(currentSpreadIndex + 2);

    let cancelled = false;
    const run = async () => {
      for (const p of priorityPages) {
        if (cancelled) return;
        await ensurePageRendered(p);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [spreads, currentSpreadIndex, ensurePageRendered]);

  const getPageImage = useCallback(
    (pageNum: number | null): string | null => {
      if (!pageNum) return null;
      // Touch cacheVersion via closure so React re-renders once image finishes
      void cacheVersion;
      const exact = pageCacheRef.current.get(getCacheKey(pageNum));
      if (exact) return exact;
      // Fallback: if another resolution bucket of the same page+rotation is already cached, show it immediately while sharper bucket renders!
      const rotPrefix = `${pageNum}_${pageRotations[pageNum] || 0}_`;
      for (const [k, v] of pageCacheRef.current.entries()) {
        if (k.startsWith(rotPrefix)) return v;
      }
      return null;
    },
    [cacheVersion, getCacheKey, pageRotations],
  );

  // Commit landing on a target spread index and sync parent `currentPage`
  const commitSpread = useCallback(
    (targetIdx: number) => {
      const clampedIdx = Math.max(0, Math.min(spreads.length - 1, targetIdx));
      const sp = spreads[clampedIdx];
      if (!sp) return;
      const repPage = sp.left ?? sp.right ?? 1;
      onPageChange(repPage);
    },
    [spreads, onPageChange],
  );

  // Smoothly animate flip from startProgress -> targetProgress (1 to complete, 0 to cancel)
  const animateFlipTo = useCallback(
    (
      direction: 'next' | 'prev',
      fromIndex: number,
      toIndex: number,
      startProgress: number,
      complete: boolean,
    ) => {
      if (flipRafRef.current !== null) {
        cancelAnimationFrame(flipRafRef.current);
        flipRafRef.current = null;
      }

      if (prefersReducedMotion) {
        setFlipAnim(null);
        if (complete) {
          commitSpread(toIndex);
        }
        return;
      }

      const endProgress = complete ? 1 : 0;
      const distance = Math.abs(endProgress - startProgress);
      const duration = Math.max(140, Math.round(FLIP_DURATION_MS * Math.max(0.35, distance)));
      const startTime = performance.now();

      if (complete && soundEnabled && startProgress < 0.25) {
        playPaperFlipSound(audioCtxRef);
      }

      const tick = (now: number) => {
        const rawT = Math.min(1, (now - startTime) / duration);
        const eased = easeInOutCubic(rawT);
        const progress = startProgress + (endProgress - startProgress) * eased;

        if (rawT < 1) {
          setFlipAnim({
            direction,
            fromIndex,
            toIndex,
            progress,
            dragging: false,
          });
          flipRafRef.current = requestAnimationFrame(tick);
        } else {
          flipRafRef.current = null;
          setFlipAnim(null);
          if (complete) {
            commitSpread(toIndex);
          }
        }
      };

      flipRafRef.current = requestAnimationFrame(tick);
    },
    [prefersReducedMotion, soundEnabled, commitSpread],
  );

  const flipNext = useCallback(() => {
    if (flipAnim && !flipAnim.dragging) return;
    if (currentSpreadIndex >= spreads.length - 1) return;
    animateFlipTo('next', currentSpreadIndex, currentSpreadIndex + 1, 0, true);
  }, [flipAnim, currentSpreadIndex, spreads.length, animateFlipTo]);

  const flipPrev = useCallback(() => {
    if (flipAnim && !flipAnim.dragging) return;
    if (currentSpreadIndex <= 0) return;
    animateFlipTo('prev', currentSpreadIndex, currentSpreadIndex - 1, 0, true);
  }, [flipAnim, currentSpreadIndex, animateFlipTo]);

  const jumpToSpread = useCallback(
    (targetIdx: number) => {
      const clamped = Math.max(0, Math.min(spreads.length - 1, targetIdx));
      if (clamped === currentSpreadIndex) return;
      // Adjacent spread: animate natural page turn; distant jump: turn directly with subtle flip feel
      if (Math.abs(clamped - currentSpreadIndex) === 1) {
        animateFlipTo(
          clamped > currentSpreadIndex ? 'next' : 'prev',
          currentSpreadIndex,
          clamped,
          0,
          true,
        );
      } else {
        if (soundEnabled) playPaperFlipSound(audioCtxRef);
        animateFlipTo(
          clamped > currentSpreadIndex ? 'next' : 'prev',
          currentSpreadIndex,
          clamped,
          0,
          true,
        );
      }
    },
    [spreads.length, currentSpreadIndex, animateFlipTo, soundEnabled],
  );

  // Auto-flip timer for hands-free presentation reading
  useEffect(() => {
    if (!autoFlip) return;
    if (currentSpreadIndex >= spreads.length - 1) {
      setAutoFlip(false);
      return;
    }
    const timer = window.setInterval(() => {
      setFlipAnim((curr) => {
        if (curr) return curr;
        return curr;
      });
      if (currentSpreadIndex < spreads.length - 1) {
        flipNext();
      } else {
        setAutoFlip(false);
      }
    }, AUTO_FLIP_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [autoFlip, currentSpreadIndex, spreads.length, flipNext]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        setAutoFlip(false);
        flipNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setAutoFlip(false);
        flipPrev();
      } else if (e.key === 'Home') {
        e.preventDefault();
        setAutoFlip(false);
        jumpToSpread(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setAutoFlip(false);
        jumpToSpread(spreads.length - 1);
      } else if (e.key === 'Escape' && !document.fullscreenElement) {
        e.preventDefault();
        onExitFlipBook();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flipNext, flipPrev, jumpToSpread, spreads.length, onExitFlipBook]);

  // Pointer drag / swipe gesture on the book surface
  const handleBookPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (flipAnim && !flipAnim.dragging) return;
    if (bookZoomPct > 110) return; // Allow panning when zoomed in deeply

    const rect = e.currentTarget.getBoundingClientRect();
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      active: false,
      direction: null,
      bookWidth: Math.max(240, rect.width),
    };
  };

  const handleBookPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragStateRef.current;
    if (!ds || ds.pointerId !== e.pointerId) return;

    const dx = e.clientX - ds.startX;
    const dy = e.clientY - ds.startY;

    if (!ds.active) {
      if (Math.abs(dx) < 12) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.15) {
        dragStateRef.current = null;
        return;
      }
      const dir: 'next' | 'prev' = dx < 0 ? 'next' : 'prev';
      if (dir === 'next' && currentSpreadIndex >= spreads.length - 1) return;
      if (dir === 'prev' && currentSpreadIndex <= 0) return;
      ds.active = true;
      ds.direction = dir;
      setAutoFlip(false);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure
      }
    }

    if (ds.active && ds.direction) {
      const span = Math.max(160, ds.bookWidth * 0.65);
      const raw = ds.direction === 'next' ? -dx / span : dx / span;
      const progress = Math.max(0.01, Math.min(0.99, raw));
      setFlipAnim({
        direction: ds.direction,
        fromIndex: currentSpreadIndex,
        toIndex: ds.direction === 'next' ? currentSpreadIndex + 1 : currentSpreadIndex - 1,
        progress,
        dragging: true,
      });
    }
  };

  const handleBookPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragStateRef.current;
    if (!ds || ds.pointerId !== e.pointerId) return;
    dragStateRef.current = null;

    if (ds.active && ds.direction && flipAnim) {
      const shouldComplete = flipAnim.progress >= 0.22;
      animateFlipTo(
        ds.direction,
        flipAnim.fromIndex,
        flipAnim.toIndex,
        flipAnim.progress,
        shouldComplete,
      );
      return;
    }

    // Simple click/tap without drag: left side -> previous, right side -> next
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
    setAutoFlip(false);
    if (singlePageMode || numPages === 1) {
      if (relX < 0.35) {
        flipPrev();
      } else {
        flipNext();
      }
    } else {
      if (relX < 0.5) {
        flipPrev();
      } else {
        flipNext();
      }
    }
  };

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (rootRef.current?.requestFullscreen) {
        await rootRef.current.requestFullscreen();
      }
    } catch {
      // Fullscreen denied or unsupported in iframe
    }
  }, []);

  // Visual theme tokens matching curatorial reading surfaces
  const deskTheme = useMemo(() => {
    if (tint === 'night') {
      return {
        desk: 'bg-[#0b1220] text-slate-100',
        deskGradient:
          'radial-gradient(ellipse at 50% 42%, rgba(30, 58, 138, 0.22) 0%, rgba(11, 18, 32, 0.98) 72%)',
        dock: 'bg-slate-900/95 border-slate-800 text-slate-100',
        pageFilter: 'brightness(0.86) contrast(1.06)',
        paperBg: '#1e293b',
        coverBg: '#172554',
        edgeColor: '#cbd5e1',
      };
    }
    if (tint === 'sepia') {
      return {
        desk: 'bg-[#e7dccb] text-stone-900',
        deskGradient:
          'radial-gradient(ellipse at 50% 42%, rgba(251, 245, 234, 0.72) 0%, rgba(214, 198, 174, 0.92) 76%)',
        dock: 'bg-[#f6efe3]/95 border-[#d8cbb5] text-stone-900',
        pageFilter: 'sepia(0.24) brightness(0.98) contrast(1.02)',
        paperBg: '#fbf7ef',
        coverBg: '#5c4033',
        edgeColor: '#d9ccb6',
      };
    }
    return {
      desk: 'bg-[#ebe8e1] text-slate-900',
      deskGradient:
        'radial-gradient(ellipse at 50% 42%, rgba(255, 255, 255, 0.65) 0%, rgba(224, 219, 210, 0.92) 78%)',
      dock: 'bg-white/95 border-slate-200 text-slate-800',
      pageFilter: 'none',
      paperBg: '#ffffff',
      coverBg: '#1e293b',
      edgeColor: '#e2ded5',
    };
  }, [tint]);

  // Determine which pages sit in Base Left, Base Right, and Turning Leaf (Front & Back)
  const isTwoPageBook = !singlePageMode && numPages > 1;
  const fromSpread = flipAnim ? spreads[flipAnim.fromIndex] || activeSpread : activeSpread;
  const toSpread = flipAnim ? spreads[flipAnim.toIndex] || activeSpread : activeSpread;

  let baseLeftPage: number | null = activeSpread.left;
  let baseRightPage: number | null = activeSpread.right;
  let leafFrontPage: number | null = null;
  let leafBackPage: number | null = null;
  let leafAnchor: 'left' | 'right' = 'right';
  let leafAngleDeg = 0;

  if (flipAnim) {
    if (isTwoPageBook) {
      if (flipAnim.direction === 'next') {
        baseLeftPage = fromSpread.left;
        baseRightPage = toSpread.right;
        leafFrontPage = fromSpread.right;
        leafBackPage = toSpread.left;
        leafAnchor = 'right';
        leafAngleDeg = -180 * flipAnim.progress;
      } else {
        baseLeftPage = toSpread.left;
        baseRightPage = fromSpread.right;
        leafFrontPage = fromSpread.left;
        leafBackPage = toSpread.right;
        leafAnchor = 'left';
        leafAngleDeg = 180 * flipAnim.progress;
      }
    } else {
      // Single-page 3D hinge flip
      if (flipAnim.direction === 'next') {
        baseRightPage = toSpread.right;
        leafFrontPage = fromSpread.right;
        leafBackPage = null;
        leafAnchor = 'right';
        leafAngleDeg = -180 * flipAnim.progress;
      } else {
        baseRightPage = fromSpread.right;
        leafFrontPage = toSpread.right;
        leafBackPage = null;
        leafAnchor = 'right';
        leafAngleDeg = -180 * (1 - flipAnim.progress);
      }
    }
  }

  // Smooth horizontal cover centering when closed on front cover [null, 1] or back cover [N, null]
  const bookShiftX = useMemo(() => {
    if (!isTwoPageBook) return 0;
    const shiftFor = (sp: SpreadPair) => {
      if (sp.left === null && sp.right !== null) return -pageWidth * 0.5;
      if (sp.left !== null && sp.right === null) return pageWidth * 0.5;
      return 0;
    };
    if (flipAnim) {
      const a = shiftFor(fromSpread);
      const b = shiftFor(toSpread);
      return a + (b - a) * flipAnim.progress;
    }
    return shiftFor(activeSpread);
  }, [isTwoPageBook, pageWidth, flipAnim, fromSpread, toSpread, activeSpread]);

  // Stacked paper edge thickness (subtle visual cue of reading progress in the physical book)
  const leftStackPx = isTwoPageBook
    ? Math.min(10, Math.round((currentSpreadIndex / Math.max(1, spreads.length - 1)) * 10))
    : 0;
  const rightStackPx = isTwoPageBook
    ? Math.min(
        10,
        Math.round(((spreads.length - 1 - currentSpreadIndex) / Math.max(1, spreads.length - 1)) * 10),
      )
    : 0;

  // Dynamic shadow intensities during 3D leaf rotation (peaks at 90 degrees)
  const flipMidPeak = flipAnim ? Math.sin(Math.PI * flipAnim.progress) : 0;

  // Format readable spread label (e.g., "Cover · Page 1", "Pages 2–3 of 18")
  const spreadLabel = useMemo(() => {
    if (!isTwoPageBook) {
      return `Page ${activeSpread.right ?? currentPage} of ${numPages}`;
    }
    if (activeSpread.left && activeSpread.right) {
      return `Pages ${activeSpread.left}–${activeSpread.right} of ${numPages}`;
    }
    if (activeSpread.right === 1) {
      return `Front Cover · Page 1 of ${numPages}`;
    }
    if (activeSpread.left === numPages) {
      return `Back Cover · Page ${numPages} of ${numPages}`;
    }
    return `Page ${activeSpread.left ?? activeSpread.right ?? 1} of ${numPages}`;
  }, [isTwoPageBook, activeSpread, currentPage, numPages]);

  const renderPageFace = (pageNum: number | null, side: 'left' | 'right' | 'single') => {
    if (!pageNum) {
      return (
        <div
          className="w-full h-full flex items-center justify-center select-none"
          style={{ backgroundColor: 'transparent' }}
        />
      );
    }

    const imgUrl = getPageImage(pageNum);
    return (
      <div
        className="relative w-full h-full overflow-hidden select-none"
        style={{ backgroundColor: deskTheme.paperBg }}
      >
        {imgUrl ? (
          <img
            src={imgUrl}
            alt={`Page ${pageNum}`}
            draggable={false}
            className="w-full h-full object-contain pointer-events-none"
            style={{ filter: deskTheme.pageFilter }}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-400">
            <div className="w-6 h-6 rounded-full border-2 border-slate-300 border-t-blue-600 animate-spin" />
            <span className="text-[11px] font-mono tabular-nums">Page {pageNum}</span>
          </div>
        )}

        {/* Archival inner gutter crease shadow for physical book depth */}
        {isTwoPageBook && side === 'left' && (
          <div
            className="pointer-events-none absolute inset-y-0 right-0 w-9"
            style={{
              background:
                'linear-gradient(to left, rgba(15, 23, 42, 0.22) 0%, rgba(15, 23, 42, 0.08) 38%, transparent 100%)',
            }}
          />
        )}
        {isTwoPageBook && side === 'right' && (
          <div
            className="pointer-events-none absolute inset-y-0 left-0 w-9"
            style={{
              background:
                'linear-gradient(to right, rgba(15, 23, 42, 0.2) 0%, rgba(15, 23, 42, 0.06) 38%, transparent 100%)',
            }}
          />
        )}

        {/* Subtle outer page edge highlight */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            boxShadow:
              side === 'left'
                ? 'inset 1px 0 0 rgba(255,255,255,0.6), inset 0 1px 0 rgba(0,0,0,0.04), inset 0 -1px 0 rgba(0,0,0,0.06)'
                : 'inset -1px 0 0 rgba(255,255,255,0.6), inset 0 1px 0 rgba(0,0,0,0.04), inset 0 -1px 0 rgba(0,0,0,0.06)',
          }}
        />
      </div>
    );
  };

  const canGoPrev = currentSpreadIndex > 0;
  const canGoNext = currentSpreadIndex < spreads.length - 1;
  const totalBookWidth = isTwoPageBook ? pageWidth * 2 : pageWidth;

  return (
    <div
      ref={rootRef}
      className={`flex-1 min-h-0 min-w-0 w-full flex flex-col overflow-hidden relative ${deskTheme.desk}`}
      style={{ backgroundImage: deskTheme.deskGradient }}
    >
      {/* Top Curatorial Header Strip (compact, single-line) */}
      <div
        className={`shrink-0 px-3 sm:px-5 py-2 border-b backdrop-blur-md flex items-center justify-between gap-2 z-20 ${deskTheme.dock}`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-tight text-blue-600 dark:text-blue-400 shrink-0">
            <BookOpen className="w-4 h-4" />
            <span>Flip Book</span>
          </span>
          <span className="opacity-30 shrink-0">·</span>
          <span className="text-xs font-medium truncate max-w-[140px] sm:max-w-xs opacity-85" title={docTitle}>
            {docTitle}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* 2-Page Spread vs 1-Page Flip toggle */}
          {numPages > 1 && (
            <div className="flex items-center p-0.5 rounded-lg border border-current/15 bg-black/5 dark:bg-white/5">
              <button
                type="button"
                data-no-3d
                onClick={() => setSinglePageMode(false)}
                title="2-Page Open Book Spread"
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md transition-colors ${
                  !singlePageMode
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'opacity-75 hover:opacity-100'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">2-Page</span>
              </button>
              <button
                type="button"
                data-no-3d
                onClick={() => setSinglePageMode(true)}
                title="1-Page Single Leaf Flip"
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md transition-colors ${
                  singlePageMode
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'opacity-75 hover:opacity-100'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">1-Page</span>
              </button>
            </div>
          )}

          {/* Cover offset toggle (when in 2-page mode) */}
          {isTwoPageBook && (
            <button
              type="button"
              data-no-3d
              onClick={() => setBookCoverOffset((v) => !v)}
              title={
                bookCoverOffset
                  ? 'Front Cover mode ON (Page 1 opens like a real book). Click for flat 1–2 pairs.'
                  : 'Flat 2-Up pairs (1–2, 3–4). Click for real book Front Cover pagination.'
              }
              className={`hidden md:inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg border transition-colors ${
                bookCoverOffset
                  ? 'border-blue-500/50 bg-blue-600/10 text-blue-700 dark:text-blue-300'
                  : 'border-current/15 opacity-75 hover:opacity-100'
              }`}
            >
              Cover
            </button>
          )}

          {/* Reading Surface Tint */}
          <div className="hidden sm:flex items-center p-0.5 rounded-lg border border-current/15 bg-black/5 dark:bg-white/5">
            {(['paper', 'sepia', 'night'] as ReadingTint[]).map((t) => (
              <button
                key={t}
                type="button"
                data-no-3d
                onClick={() => onTintChange(t)}
                className={`px-2 py-1 text-[11px] font-medium rounded-md capitalize transition-colors ${
                  tint === t
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {onRotateCurrentPage && (
            <button
              type="button"
              data-no-3d
              onClick={onRotateCurrentPage}
              title="Rotate current page 90°"
              className="p-1.5 rounded-lg border border-current/15 opacity-80 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/10"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            data-no-3d
            onClick={() => void toggleFullscreen()}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen Flip Book'}
            className="p-1.5 rounded-lg border border-current/15 opacity-80 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/10"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            data-no-3d
            onClick={onExitFlipBook}
            title={isReader ? 'Return to Standard Scroll View' : 'Exit Flip Book & Return to Studio View'}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span>{isReader ? 'Scroll View' : 'Exit Book'}</span>
          </button>
        </div>
      </div>

      {/* Main 3D Flip Book Reading Stage */}
      <div
        ref={stageRef}
        className={`flex-1 min-h-0 w-full relative flex items-center justify-center ${
          bookZoomPct > 100 ? 'overflow-auto' : 'overflow-hidden'
        }`}
      >
        {/* Left Navigation Floating Arrow */}
        <button
          type="button"
          data-no-3d
          onClick={() => {
            setAutoFlip(false);
            flipPrev();
          }}
          disabled={!canGoPrev}
          aria-label="Previous page"
          title="Previous page (Left Arrow)"
          className="hidden sm:flex items-center justify-center absolute left-3 lg:left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full border border-current/15 bg-white/85 dark:bg-slate-900/85 text-slate-800 dark:text-slate-100 shadow-lg backdrop-blur-sm disabled:opacity-20 hover:bg-white dark:hover:bg-slate-800 transition-opacity"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        {/* Right Navigation Floating Arrow */}
        <button
          type="button"
          data-no-3d
          onClick={() => {
            setAutoFlip(false);
            flipNext();
          }}
          disabled={!canGoNext}
          aria-label="Next page"
          title="Next page (Right Arrow)"
          className="hidden sm:flex items-center justify-center absolute right-3 lg:right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full border border-current/15 bg-white/85 dark:bg-slate-900/85 text-slate-800 dark:text-slate-100 shadow-lg backdrop-blur-sm disabled:opacity-20 hover:bg-white dark:hover:bg-slate-800 transition-opacity"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* 3D Perspective Stage */}
        <div
          className="flipbook-stage flex items-center justify-center py-3 px-2"
          style={{
            minWidth: totalBookWidth + 24,
            minHeight: pageHeight + 16,
          }}
        >
          <div
            onPointerDown={handleBookPointerDown}
            onPointerMove={handleBookPointerMove}
            onPointerUp={handleBookPointerUp}
            onPointerCancel={() => {
              dragStateRef.current = null;
              setFlipAnim(null);
            }}
            onMouseMove={(e) => {
              if (flipAnim) {
                setCornerHover(null);
                return;
              }
              const rect = e.currentTarget.getBoundingClientRect();
              const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
              if (relX > 0.78 && canGoNext) setCornerHover('right');
              else if (relX < 0.22 && canGoPrev) setCornerHover('left');
              else setCornerHover(null);
            }}
            onMouseLeave={() => setCornerHover(null)}
            className="relative touch-pan-y cursor-pointer select-none"
            style={{
              width: totalBookWidth,
              height: pageHeight,
              transform: `translate3d(${bookShiftX}px, 0, 0)`,
              transition: flipAnim ? 'none' : 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* Ambient physical desk drop shadow beneath the open/closed book */}
            <div
              className="pointer-events-none absolute -bottom-3 rounded-full blur-xl opacity-40"
              style={{
                left: baseLeftPage ? '2%' : isTwoPageBook ? '51%' : '4%',
                right: baseRightPage ? '2%' : isTwoPageBook ? '51%' : '4%',
                height: 18,
                backgroundColor: tint === 'night' ? '#000000' : '#1e293b',
              }}
            />

            {isTwoPageBook ? (
              <>
                {/* Stacked left page-block edges */}
                {baseLeftPage && leftStackPx > 0 && (
                  <div
                    className="pointer-events-none absolute top-[2px] bottom-[2px] rounded-l-[3px]"
                    style={{
                      left: -leftStackPx,
                      width: leftStackPx,
                      background: `repeating-linear-gradient(to right, ${deskTheme.edgeColor} 0px, #ffffff 1px, rgba(15,23,42,0.14) 2px)`,
                      boxShadow: '-3px 4px 10px rgba(15, 23, 42, 0.22)',
                    }}
                  />
                )}

                {/* Stacked right page-block edges */}
                {baseRightPage && rightStackPx > 0 && (
                  <div
                    className="pointer-events-none absolute top-[2px] bottom-[2px] rounded-r-[3px]"
                    style={{
                      right: -rightStackPx,
                      width: rightStackPx,
                      background: `repeating-linear-gradient(to left, ${deskTheme.edgeColor} 0px, #ffffff 1px, rgba(15,23,42,0.14) 2px)`,
                      boxShadow: '3px 4px 10px rgba(15, 23, 42, 0.22)',
                    }}
                  />
                )}

                {/* Base Left Page Slot */}
                <div
                  className="absolute top-0 left-0 h-full overflow-hidden rounded-l-[4px]"
                  style={{
                    width: pageWidth,
                    boxShadow: baseLeftPage
                      ? '-6px 8px 24px -6px rgba(15, 23, 42, 0.28), 0 1px 3px rgba(15, 23, 42, 0.14)'
                      : 'none',
                  }}
                >
                  {renderPageFace(baseLeftPage, 'left')}

                  {/* Dynamic cast shadow falling onto Left page when turning leaf lands on left */}
                  {flipAnim && baseLeftPage && (
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(to left, rgba(15, 23, 42, 0.32) 0%, rgba(15, 23, 42, 0.08) 45%, transparent 100%)',
                        opacity:
                          flipAnim.direction === 'next'
                            ? Math.max(0, (flipAnim.progress - 0.45) * 1.4 * (1 - flipAnim.progress) * 2.2)
                            : Math.max(0, (0.55 - flipAnim.progress) * 1.6),
                      }}
                    />
                  )}

                  {/* Subtle interactive top/bottom left corner curl cue */}
                  {cornerHover === 'left' && !flipAnim && baseLeftPage && (
                    <div
                      className="pointer-events-none absolute bottom-0 left-0 w-12 h-12 transition-opacity"
                      style={{
                        background:
                          'linear-gradient(45deg, rgba(15,23,42,0.18) 0%, rgba(255,255,255,0.92) 48%, transparent 52%)',
                      }}
                    />
                  )}
                </div>

                {/* Base Right Page Slot */}
                <div
                  className="absolute top-0 right-0 h-full overflow-hidden rounded-r-[4px]"
                  style={{
                    width: pageWidth,
                    boxShadow: baseRightPage
                      ? '6px 8px 24px -6px rgba(15, 23, 42, 0.28), 0 1px 3px rgba(15, 23, 42, 0.14)'
                      : 'none',
                  }}
                >
                  {renderPageFace(baseRightPage, 'right')}

                  {/* Dynamic cast shadow falling onto Right page as turning leaf lifts away */}
                  {flipAnim && baseRightPage && (
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(to right, rgba(15, 23, 42, 0.34) 0%, rgba(15, 23, 42, 0.09) 48%, transparent 100%)',
                        opacity:
                          flipAnim.direction === 'next'
                            ? Math.max(0, (0.6 - flipAnim.progress) * 1.55)
                            : Math.max(0, (flipAnim.progress - 0.45) * 1.4 * (1 - flipAnim.progress) * 2.2),
                      }}
                    />
                  )}

                  {/* Subtle interactive outer right corner curl cue */}
                  {cornerHover === 'right' && !flipAnim && baseRightPage && (
                    <div
                      className="pointer-events-none absolute bottom-0 right-0 w-12 h-12 transition-opacity"
                      style={{
                        background:
                          'linear-gradient(315deg, rgba(15,23,42,0.18) 0%, rgba(255,255,255,0.92) 48%, transparent 52%)',
                      }}
                    />
                  )}
                </div>

                {/* Center book binding spine hairline when both pages are open */}
                {baseLeftPage && baseRightPage && (
                  <div
                    className="pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[2px] z-10"
                    style={{
                      background:
                        'linear-gradient(to bottom, rgba(15,23,42,0.12), rgba(15,23,42,0.34) 50%, rgba(15,23,42,0.12))',
                    }}
                  />
                )}

                {/* 3D Turning Page Leaf */}
                {flipAnim && (
                  <div
                    className="flipbook-leaf pointer-events-none absolute top-0 h-full z-20"
                    style={{
                      left: leafAnchor === 'right' ? pageWidth : 0,
                      width: pageWidth,
                      transformOrigin: leafAnchor === 'right' ? '0% 50%' : '100% 50%',
                      transform: `rotateY(${leafAngleDeg.toFixed(2)}deg)`,
                    }}
                  >
                    {/* Front face of turning sheet */}
                    <div
                      className={`flipbook-face absolute inset-0 overflow-hidden ${
                        leafAnchor === 'right' ? 'rounded-r-[4px]' : 'rounded-l-[4px]'
                      }`}
                      style={{
                        boxShadow: `0 14px 32px -6px rgba(15, 23, 42, ${(0.22 + flipMidPeak * 0.25).toFixed(2)})`,
                      }}
                    >
                      {renderPageFace(leafFrontPage, leafAnchor)}
                      {/* Specular curl highlight & shading across turning leaf */}
                      <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background:
                            leafAnchor === 'right'
                              ? 'linear-gradient(to right, rgba(255,255,255,0.18) 0%, rgba(15,23,42,0.16) 100%)'
                              : 'linear-gradient(to left, rgba(255,255,255,0.18) 0%, rgba(15,23,42,0.16) 100%)',
                          opacity: flipMidPeak * 0.85,
                        }}
                      />
                    </div>

                    {/* Back face of turning sheet (the incoming page!) */}
                    <div
                      className={`flipbook-face-back absolute inset-0 overflow-hidden ${
                        leafAnchor === 'right' ? 'rounded-l-[4px]' : 'rounded-r-[4px]'
                      }`}
                      style={{
                        boxShadow: `0 14px 32px -6px rgba(15, 23, 42, ${(0.22 + flipMidPeak * 0.25).toFixed(2)})`,
                      }}
                    >
                      {renderPageFace(leafBackPage, leafAnchor === 'right' ? 'left' : 'right')}
                      <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background:
                            leafAnchor === 'right'
                              ? 'linear-gradient(to left, rgba(255,255,255,0.18) 0%, rgba(15,23,42,0.16) 100%)'
                              : 'linear-gradient(to right, rgba(255,255,255,0.18) 0%, rgba(15,23,42,0.16) 100%)',
                          opacity: flipMidPeak * 0.85,
                        }}
                      />
                    </div>
                  </div>
                )}
              </>
            ) : (
              /* Single-Page Flip Mode (Mobile default or Desktop 1-Page toggle) */
              <>
                <div
                  className="absolute inset-0 overflow-hidden rounded-[5px]"
                  style={{
                    boxShadow:
                      '0 14px 34px -8px rgba(15, 23, 42, 0.3), 0 2px 6px rgba(15, 23, 42, 0.14)',
                  }}
                >
                  {renderPageFace(baseRightPage, 'single')}

                  {/* Left binding shadow on single page */}
                  <div
                    className="pointer-events-none absolute inset-y-0 left-0 w-5"
                    style={{
                      background:
                        'linear-gradient(to right, rgba(15, 23, 42, 0.14), transparent)',
                    }}
                  />

                  {flipAnim && (
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(to right, rgba(15,23,42,0.28) 0%, transparent 70%)',
                        opacity: flipMidPeak * 0.75,
                      }}
                    />
                  )}
                </div>

                {flipAnim && (
                  <div
                    className="flipbook-leaf pointer-events-none absolute inset-0 z-20"
                    style={{
                      transformOrigin: '0% 50%',
                      transform: `rotateY(${leafAngleDeg.toFixed(2)}deg)`,
                    }}
                  >
                    <div
                      className="flipbook-face absolute inset-0 overflow-hidden rounded-[5px]"
                      style={{
                        boxShadow: '8px 14px 32px -6px rgba(15, 23, 42, 0.34)',
                      }}
                    >
                      {renderPageFace(leafFrontPage, 'single')}
                      <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(to right, rgba(255,255,255,0.12), rgba(15,23,42,0.18))',
                          opacity: flipMidPeak * 0.8,
                        }}
                      />
                    </div>
                    <div
                      className="flipbook-face-back absolute inset-0 overflow-hidden rounded-[5px]"
                      style={{
                        backgroundColor: deskTheme.paperBg,
                        boxShadow: '-8px 14px 32px -6px rgba(15, 23, 42, 0.25)',
                      }}
                    >
                      <div
                        className="w-full h-full"
                        style={{
                          background:
                            'linear-gradient(to left, rgba(15,23,42,0.12) 0%, rgba(255,255,255,0.08) 40%, rgba(15,23,42,0.08) 100%)',
                        }}
                      />
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Reading Control Dock */}
      <div
        className={`shrink-0 px-3 sm:px-5 py-2 border-t backdrop-blur-md flex flex-wrap items-center justify-between gap-2 z-20 ${deskTheme.dock}`}
      >
        {/* Left: First / Prev / Spread Label / Next / Last */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            data-no-3d
            onClick={() => {
              setAutoFlip(false);
              jumpToSpread(0);
            }}
            disabled={!canGoPrev}
            title="Front Cover (Home)"
            className="p-1.5 rounded-lg border border-current/15 disabled:opacity-30 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <ChevronsLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            data-no-3d
            onClick={() => {
              setAutoFlip(false);
              flipPrev();
            }}
            disabled={!canGoPrev}
            title="Previous page (Left Arrow)"
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-current/15 text-xs font-medium disabled:opacity-30 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Prev</span>
          </button>
          <span className="px-2 text-xs font-mono tabular-nums font-medium whitespace-nowrap">
            {spreadLabel}
          </span>
          <button
            type="button"
            data-no-3d
            onClick={() => {
              setAutoFlip(false);
              flipNext();
            }}
            disabled={!canGoNext}
            title="Next page (Right Arrow)"
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-current/15 text-xs font-medium disabled:opacity-30 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            data-no-3d
            onClick={() => {
              setAutoFlip(false);
              jumpToSpread(spreads.length - 1);
            }}
            disabled={!canGoNext}
            title="Last page (End)"
            className="p-1.5 rounded-lg border border-current/15 disabled:opacity-30 hover:bg-black/5 dark:hover:bg-white/10"
          >
            <ChevronsRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Center: Smooth Page Scrubber */}
        {spreads.length > 1 && (
          <div className="flex-1 min-w-[120px] max-w-md flex items-center gap-2 px-1">
            <input
              type="range"
              min={0}
              max={spreads.length - 1}
              value={currentSpreadIndex}
              onChange={(e) => {
                setAutoFlip(false);
                jumpToSpread(Number(e.target.value));
              }}
              aria-label="Flip book reading progress"
              className="w-full h-1.5 accent-blue-600 cursor-pointer"
            />
          </div>
        )}

        {/* Right: Zoom, Sound, Auto-Flip */}
        <div className="flex items-center gap-1.5">
          <div className="flex items-center rounded-lg border border-current/15">
            <button
              type="button"
              data-no-3d
              onClick={() => setBookZoomPct((z) => Math.max(70, z - 15))}
              disabled={bookZoomPct <= 70}
              title="Zoom out"
              className="p-1.5 disabled:opacity-30 hover:bg-black/5 dark:hover:bg-white/10 rounded-l-lg"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              data-no-3d
              onClick={() => setBookZoomPct(100)}
              title="Fit book to screen"
              className="px-1.5 text-[11px] font-mono tabular-nums"
            >
              {bookZoomPct === 100 ? 'Fit' : `${bookZoomPct}%`}
            </button>
            <button
              type="button"
              data-no-3d
              onClick={() => setBookZoomPct((z) => Math.min(200, z + 15))}
              disabled={bookZoomPct >= 200}
              title="Zoom in"
              className="p-1.5 disabled:opacity-30 hover:bg-black/5 dark:hover:bg-white/10 rounded-r-lg"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            data-no-3d
            onClick={() => setSoundEnabled((v) => !v)}
            title={soundEnabled ? 'Mute page-turn sound' : 'Enable subtle paper page-turn sound'}
            className={`p-1.5 rounded-lg border transition-colors ${
              soundEnabled
                ? 'border-blue-500/40 bg-blue-600/10 text-blue-600 dark:text-blue-300'
                : 'border-current/15 opacity-60 hover:opacity-100'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          {spreads.length > 1 && (
            <button
              type="button"
              data-no-3d
              onClick={() => setAutoFlip((v) => !v)}
              title={autoFlip ? 'Stop automatic page turning' : 'Auto-flip pages every 6 seconds'}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap ${
                autoFlip
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-current/15 opacity-80 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              {autoFlip ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span className="hidden md:inline">{autoFlip ? 'Auto On' : 'Auto-Flip'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
