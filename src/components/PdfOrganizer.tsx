import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Combine,
  Download,
  FileDown,
  GripVertical,
  Layers,
  Minimize2,
  RotateCw,
  Save,
  Scissors,
  Square,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { CompressionPreset, DocFlowDocument } from '../types/docflow';
import {
  compressPdf,
  destroyPdfProxy,
  loadPdfJsDocument,
  mergePdfs,
  organizePdf,
  renderPdfPageToDataUrl,
  splitPdf,
  triggerDownload,
} from '../lib/pdfEngine';
import { idbGetPdfBytes } from '../lib/indexedDb';
import {
  completeBackgroundTask,
  failBackgroundTask,
  startBackgroundTask,
  updateBackgroundTask,
} from '../lib/backgroundTasks';

interface PdfOrganizerProps {
  documents: DocFlowDocument[];
  activeDoc: DocFlowDocument | null;
  activeBytes: Uint8Array | null;
  onSelectDoc: (doc: DocFlowDocument) => void;
  onSaveNewPdf: (bytes: Uint8Array, title: string, sourceType: DocFlowDocument['sourceType']) => Promise<void>;
  onUpdateExistingPdf: (docId: string, bytes: Uint8Array) => Promise<void>;
  onUploadFiles?: (files: FileList | File[]) => void;
}

interface PageTile {
  id: string;
  originalPageIndex: number; // 0-based
  pageNumber: number; // 1-based display
  rotationDeg: number;
  thumbUrl: string;
  selected: boolean;
}

interface SavedPdfExport {
  bytes: Uint8Array;
  filename: string;
}

interface SavedCompressedExport extends SavedPdfExport {
  beforeSize: number;
  afterSize: number;
}

function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(i > 1 ? 1 : 0)} ${sizes[i]}`;
}

export const PdfOrganizer: React.FC<PdfOrganizerProps> = ({
  documents,
  activeDoc,
  activeBytes,
  onSelectDoc,
  onSaveNewPdf,
  onUpdateExistingPdf,
  onUploadFiles,
}) => {
  const organizerUploadRef = useRef<HTMLInputElement | null>(null);
  const [tiles, setTiles] = useState<PageTile[]>([]);
  const [initialPageCount, setInitialPageCount] = useState(0);
  const [loadingPages, setLoadingPages] = useState(false);
  const [working, setWorking] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Merge state
  const [mergeIds, setMergeIds] = useState<string[]>([]);
  const [mergeTitle, setMergeTitle] = useState('Merged Document');

  // Compress state (unsaved preview before user saves)
  const [preset, setPreset] = useState<CompressionPreset>('recommended');
  const [compressProgress, setCompressProgress] = useState<{ done: number; total: number } | null>(null);
  const compressAbortRef = useRef<AbortController | null>(null);
  const [compressedResult, setCompressedResult] = useState<{
    bytes: Uint8Array;
    beforeSize: number;
    afterSize: number;
  } | null>(null);

  // Saved PDF exports (Download PDF buttons only show once a change has been made AND saved)
  const [savedStructurePdf, setSavedStructurePdf] = useState<SavedPdfExport | null>(null);
  const [savedMergedPdf, setSavedMergedPdf] = useState<SavedPdfExport | null>(null);
  const [savedCompressedPdf, setSavedCompressedPdf] = useState<SavedCompressedExport | null>(null);
  const [lastSavedPdf, setLastSavedPdf] = useState<SavedPdfExport | null>(null);

  // Prevents our own save (which updates activeBytes/activeDoc in App.tsx) from clearing saved download state
  const lastInternalSavedBytesRef = useRef<Uint8Array | null>(null);

  // Drag-and-drop reordering state
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  // Inline "Move to Page No." popover state on a tile
  const [movePromptTileId, setMovePromptTileId] = useState<string | null>(null);
  const [moveTargetInput, setMoveTargetInput] = useState('');
  const [moveFeedback, setMoveFeedback] = useState<{ type: 'info' | 'warn'; text: string } | null>(null);

  // Popup Zoom View state (tracks tile by stable ID so moving it keeps preview locked on the same page)
  const [zoomTileId, setZoomTileId] = useState<string | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [zoomHighResUrl, setZoomHighResUrl] = useState<string | null>(null);
  const [zoomLoading, setZoomLoading] = useState(false);
  const [zoomMoveInput, setZoomMoveInput] = useState('');
  const [zoomMoveFeedback, setZoomMoveFeedback] = useState<{ type: 'info' | 'warn'; text: string } | null>(null);
  const highResCacheRef = useRef<Map<number, string>>(new Map());

  useEffect(() => {
    const isOwnSave = Boolean(activeBytes && activeBytes === lastInternalSavedBytesRef.current);
    highResCacheRef.current.clear();
    setZoomTileId(null);
    setMovePromptTileId(null);
    setMoveFeedback(null);
    setZoomMoveFeedback(null);
    if (!isOwnSave) {
      lastInternalSavedBytesRef.current = null;
      setCompressedResult(null);
      setSavedStructurePdf(null);
      setSavedMergedPdf(null);
      setSavedCompressedPdf(null);
      setLastSavedPdf(null);
      setErrorMsg('');
    }

    if (!activeBytes) {
      setTiles([]);
      setInitialPageCount(0);
      return;
    }
    let cancelled = false;
    const load = async () => {
      setLoadingPages(true);
      let proxy: Awaited<ReturnType<typeof loadPdfJsDocument>> | null = null;
      try {
        proxy = await loadPdfJsDocument(activeBytes);
        const list: PageTile[] = [];
        for (let p = 1; p <= proxy.numPages; p++) {
          if (cancelled) break;
          const page = await proxy.getPage(p);
          const canvas = document.createElement('canvas');
          try {
            const vp1 = page.getViewport({ scale: 1.0 });
            const thumbScale = Math.min(0.3, 600 / Math.max(1, vp1.width, vp1.height));
            const vp = page.getViewport({ scale: Math.max(0.08, thumbScale) });
            canvas.width = Math.max(1, Math.floor(vp.width));
            canvas.height = Math.max(1, Math.floor(vp.height));
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.fillStyle = '#FFFFFF';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
            }
            list.push({
              id: `tile_${p}_${Date.now()}`,
              originalPageIndex: p - 1,
              pageNumber: p,
              rotationDeg: 0,
              thumbUrl: canvas.toDataURL('image/jpeg', 0.78),
              selected: false,
            });
          } finally {
            canvas.width = 0;
            canvas.height = 0;
            try {
              page.cleanup();
            } catch {
              // ignore
            }
          }
        }
        if (!cancelled) {
          setTiles(list);
          setInitialPageCount(list.length);
        }
      } catch (err) {
        if (!cancelled) {
          const name = (err as { name?: string })?.name || '';
          const msg = err instanceof Error ? err.message : String(err ?? '');
          setTiles([]);
          setInitialPageCount(0);
          if (name === 'PasswordException' || /password/i.test(msg)) {
            setErrorMsg(
              'This PDF is locked with an open password. Open and unlock it in View & Edit first before organizing pages.',
            );
          } else {
            setErrorMsg('Could not load pages from this PDF. The file may be corrupted or unsupported.');
          }
        }
      } finally {
        await destroyPdfProxy(proxy);
        if (!cancelled) setLoadingPages(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [activeBytes, activeDoc?.id]);

  const hasPageChanges =
    tiles.length > 0 &&
    (tiles.length !== initialPageCount ||
      tiles.some((t, i) => t.originalPageIndex !== i || t.rotationDeg !== 0));

  const moveTile = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= tiles.length) return;
    const copy = [...tiles];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    setTiles(copy);
  };

  const reorderTile = useCallback((fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    setTiles((prev) => {
      if (fromIdx < 0 || fromIdx >= prev.length || toIdx < 0 || toIdx >= prev.length) return prev;
      const copy = [...prev];
      const [removed] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, removed);
      return copy;
    });
  }, []);

  /**
   * Moves the page at `fromIdx` (0-based) to a user-specified page number:
   * - Same page number -> warns user without moving
   * - 0 (or <= 0) -> moves before Page 1 (position 1)
   * - Greater than total pages -> moves to the end (position N)
   * - 1..N -> moves to that page number, shifting the existing page at that slot forward
   */
  const executeMoveToPageNumber = (
    fromIdx: number,
    rawValue: string,
  ): { ok: boolean; type: 'info' | 'warn'; text: string; newIdx: number } => {
    const trimmed = rawValue.trim();
    if (!trimmed || !/^-?\d+$/.test(trimmed)) {
      return {
        ok: false,
        type: 'warn',
        text: 'Please enter a valid page number (0 for start, or 1 to ' + tiles.length + ').',
        newIdx: fromIdx,
      };
    }
    const targetNum = Number.parseInt(trimmed, 10);
    const currentPos = fromIdx + 1;
    const total = tiles.length;

    if (targetNum === currentPos) {
      return {
        ok: false,
        type: 'warn',
        text: `Existing page number and selected page number are the same (Page ${currentPos}).`,
        newIdx: fromIdx,
      };
    }

    let destIdx: number;
    let desc: string;
    if (targetNum <= 0) {
      if (fromIdx === 0) {
        return {
          ok: false,
          type: 'warn',
          text: 'Selected page is already before Page 1 (currently Page 1).',
          newIdx: 0,
        };
      }
      destIdx = 0;
      desc = `Moved Page ${currentPos} before Page 1 (now Page 1).`;
    } else if (targetNum > total) {
      if (fromIdx === total - 1) {
        return {
          ok: false,
          type: 'warn',
          text: `Selected page is already at the end of the document (Page ${total}).`,
          newIdx: fromIdx,
        };
      }
      destIdx = total - 1;
      desc = `Moved Page ${currentPos} to the end of the document (now Page ${total}).`;
    } else {
      destIdx = targetNum - 1;
      desc = `Moved Page ${currentPos} to Page ${targetNum}.`;
    }

    reorderTile(fromIdx, destIdx);
    return {
      ok: true,
      type: 'info',
      text: desc,
      newIdx: destIdx,
    };
  };

  const handleTileMoveSubmit = (idx: number) => {
    const res = executeMoveToPageNumber(idx, moveTargetInput);
    setMoveFeedback({ type: res.type, text: res.text });
    if (res.ok) {
      setMovePromptTileId(null);
      setMoveTargetInput('');
      setStatusMsg(res.text);
      setErrorMsg('');
      setTimeout(() => setStatusMsg(''), 3500);
    }
  };

  const rotateTile = (idx: number) => {
    setTiles((prev) =>
      prev.map((t, i) => (i === idx ? { ...t, rotationDeg: (t.rotationDeg + 90) % 360 } : t)),
    );
  };

  const deleteTile = (idx: number) => {
    if (tiles.length <= 1) return;
    const deletedTile = tiles[idx];
    const nextTiles = tiles.filter((_, i) => i !== idx);
    setTiles(nextTiles);
    if (deletedTile && zoomTileId === deletedTile.id) {
      const replacement = nextTiles[Math.min(idx, nextTiles.length - 1)];
      setZoomTileId(replacement ? replacement.id : null);
      setZoomMoveFeedback(null);
    }
    if (deletedTile && movePromptTileId === deletedTile.id) {
      setMovePromptTileId(null);
    }
  };

  const toggleSelectTile = (idx: number) => {
    setTiles((prev) =>
      prev.map((t, i) => (i === idx ? { ...t, selected: !t.selected } : t)),
    );
  };

  const zoomTileIdx = zoomTileId ? tiles.findIndex((t) => t.id === zoomTileId) : -1;
  const zoomTile = zoomTileIdx >= 0 ? tiles[zoomTileIdx] : null;

  // Render crisp high-resolution page preview whenever the zoomed page changes
  useEffect(() => {
    if (!zoomTile || !activeBytes) {
      setZoomHighResUrl(null);
      setZoomLoading(false);
      return;
    }
    const origPageNum = zoomTile.originalPageIndex + 1;
    const cached = highResCacheRef.current.get(origPageNum);
    if (cached) {
      setZoomHighResUrl(cached);
      setZoomLoading(false);
      return;
    }
    let cancelled = false;
    setZoomHighResUrl(null);
    setZoomLoading(true);
    void (async () => {
      try {
        const rendered = await renderPdfPageToDataUrl(activeBytes, origPageNum, 2.0, 'image/jpeg');
        if (!cancelled) {
          highResCacheRef.current.set(origPageNum, rendered.dataUrl);
          setZoomHighResUrl(rendered.dataUrl);
        }
      } catch {
        // Keep tile thumbnail as fallback
      } finally {
        if (!cancelled) setZoomLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [zoomTile?.originalPageIndex, activeBytes]);

  // Keyboard navigation for Popup Zoom View (Esc, ArrowLeft, ArrowRight)
  useEffect(() => {
    if (!zoomTileId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Escape') {
        setZoomTileId(null);
      } else if (e.key === 'ArrowLeft' && zoomTileIdx > 0) {
        setZoomTileId(tiles[zoomTileIdx - 1].id);
        setZoomMoveFeedback(null);
      } else if (e.key === 'ArrowRight' && zoomTileIdx >= 0 && zoomTileIdx < tiles.length - 1) {
        setZoomTileId(tiles[zoomTileIdx + 1].id);
        setZoomMoveFeedback(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomTileId, zoomTileIdx, tiles]);

  const openZoomPreview = (tile: PageTile) => {
    setZoomTileId(tile.id);
    setZoomLevel(1);
    setZoomMoveInput('');
    setZoomMoveFeedback(null);
  };

  const handleApplyPageOrder = async () => {
    if (!activeBytes || !activeDoc || tiles.length === 0 || !hasPageChanges) return;
    setWorking(true);
    setErrorMsg('');
    setStatusMsg('Applying page order & rotations...');
    const taskId = startBackgroundTask({
      title: `Organize PDF: ${activeDoc.title}`,
      detail: 'Applying page order & rotations...',
      section: 'organizer',
    });
    try {
      const updated = await organizePdf(
        activeBytes,
        tiles.map((t) => ({
          originalPageIndex: t.originalPageIndex,
          rotationDeg: t.rotationDeg,
        })),
      );
      const base = activeDoc.title.replace(/\.pdf$/i, '');
      const savedExport: SavedPdfExport = {
        bytes: updated,
        filename: `${base}.pdf`,
      };
      lastInternalSavedBytesRef.current = updated;
      await onUpdateExistingPdf(activeDoc.id, updated);
      setSavedStructurePdf(savedExport);
      setLastSavedPdf(savedExport);
      setStatusMsg('Page changes saved — you can now download the updated PDF.');
      completeBackgroundTask(taskId, `Updated page layout saved for "${activeDoc.title}".`);
      setTimeout(() => setStatusMsg(''), 3500);
    } catch (err) {
      lastInternalSavedBytesRef.current = null;
      const msg = err instanceof Error ? err.message : 'Failed to save page changes.';
      setErrorMsg(msg);
      setStatusMsg('');
      failBackgroundTask(taskId, msg);
    } finally {
      setWorking(false);
    }
  };

  const handleSplitSelected = async () => {
    if (!activeBytes || !activeDoc) return;
    const selectedPages = tiles.filter((t) => t.selected).map((t) => t.originalPageIndex + 1);
    if (selectedPages.length === 0) return;
    setWorking(true);
    setErrorMsg('');
    setStatusMsg('Splitting selected pages into new PDF...');
    const taskId = startBackgroundTask({
      title: `Split PDF: ${activeDoc.title}`,
      detail: `Extracting ${selectedPages.length} selected ${selectedPages.length === 1 ? 'page' : 'pages'}...`,
      section: 'organizer',
    });
    try {
      const splitBytes = await splitPdf(activeBytes, selectedPages);
      const base = activeDoc.title.replace(/\.pdf$/i, '');
      const ranges: string[] = [];
      let start = selectedPages[0];
      let prev = selectedPages[0];
      for (let i = 1; i < selectedPages.length; i++) {
        const cur = selectedPages[i];
        if (cur === prev + 1) {
          prev = cur;
        } else {
          ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
          start = cur;
          prev = cur;
        }
      }
      ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
      const rangeSummary =
        ranges.join(',').length <= 36
          ? ranges.join(',')
          : `${ranges.slice(0, 3).join(',')}_plus_${selectedPages.length}p`;
      const rangeFileToken = rangeSummary.replace(/,/g, '_');
      const splitTitle = `${base} (Pages ${rangeSummary})`;
      const savedExport: SavedPdfExport = {
        bytes: splitBytes,
        filename: `${base.slice(0, 80)}_pages_${rangeFileToken}.pdf`,
      };
      lastInternalSavedBytesRef.current = splitBytes;
      await onSaveNewPdf(splitBytes, splitTitle, 'split');
      setSavedStructurePdf(savedExport);
      setLastSavedPdf(savedExport);
      setStatusMsg('Split PDF saved to Library — you can now download it.');
      completeBackgroundTask(taskId, `Saved "${splitTitle}" to your Library.`);
      setTimeout(() => setStatusMsg(''), 3500);
    } catch (err) {
      lastInternalSavedBytesRef.current = null;
      const msg = err instanceof Error ? err.message : 'Failed to split selected pages.';
      setErrorMsg(msg);
      setStatusMsg('');
      failBackgroundTask(taskId, msg);
    } finally {
      setWorking(false);
    }
  };

  const handleMergeSelected = async () => {
    if (mergeIds.length < 2) return;
    setWorking(true);
    setErrorMsg('');
    setStatusMsg('Merging PDFs...');
    const cleanTitle = (mergeTitle.trim() || 'Merged PDF').replace(/\.pdf$/i, '');
    const taskId = startBackgroundTask({
      title: `Merge ${mergeIds.length} PDFs: ${cleanTitle}`,
      detail: `Loading ${mergeIds.length} documents to combine...`,
      section: 'organizer',
    });
    try {
      const byteArrays: Uint8Array[] = [];
      for (let idx = 0; idx < mergeIds.length; idx++) {
        const id = mergeIds[idx];
        updateBackgroundTask(taskId, {
          detail: `Reading document ${idx + 1} of ${mergeIds.length}...`,
          progress: Math.round(((idx + 1) / (mergeIds.length + 1)) * 100),
        });
        const b = await idbGetPdfBytes(id);
        if (b) byteArrays.push(b);
      }
      if (byteArrays.length >= 2) {
        updateBackgroundTask(taskId, { detail: 'Merging pages into combined PDF...', progress: 90 });
        const merged = await mergePdfs(byteArrays);
        const savedExport: SavedPdfExport = {
          bytes: merged,
          filename: `${cleanTitle}.pdf`,
        };
        lastInternalSavedBytesRef.current = merged;
        await onSaveNewPdf(merged, cleanTitle, 'merged');
        setMergeIds([]);
        setSavedMergedPdf(savedExport);
        setLastSavedPdf(savedExport);
        setStatusMsg('Merged PDF saved to Library — you can now download it.');
        completeBackgroundTask(taskId, `Merged "${cleanTitle}.pdf" saved to your Library.`);
        setTimeout(() => setStatusMsg(''), 3500);
      } else {
        failBackgroundTask(taskId, 'Could not read at least two selected PDFs.');
      }
    } catch (err) {
      lastInternalSavedBytesRef.current = null;
      const msg = err instanceof Error ? err.message : 'Failed to merge PDFs.';
      setErrorMsg(msg);
      setStatusMsg('');
      failBackgroundTask(taskId, msg);
    } finally {
      setWorking(false);
    }
  };

  const handleCompress = async () => {
    if (!activeBytes) return;
    const controller = new AbortController();
    compressAbortRef.current = controller;
    setWorking(true);
    setErrorMsg('');
    setCompressProgress({ done: 0, total: Math.max(1, tiles.length || 1) });
    setStatusMsg(`Compressing (${preset} preset)...`);
    const docName = activeDoc?.title || 'Document';
    const taskId = startBackgroundTask({
      title: `Compress PDF: ${docName}`,
      detail: `Compressing with ${preset} preset...`,
      section: 'organizer',
    });
    try {
      const out = await compressPdf(activeBytes, preset, '', {
        signal: controller.signal,
        onProgress: (done, total) => {
          setCompressProgress({ done, total });
          setStatusMsg(`Compressing page ${done} of ${total} (${preset} preset)...`);
          updateBackgroundTask(taskId, {
            detail: `Compressing page ${done} of ${total}...`,
            progress: Math.round((done / Math.max(1, total)) * 95),
          });
        },
      });
      setSavedCompressedPdf(null);
      setCompressedResult({
        bytes: out,
        beforeSize: activeBytes.byteLength,
        afterSize: out.byteLength,
      });
      const savedBytes = Math.max(0, activeBytes.byteLength - out.byteLength);
      const pct =
        activeBytes.byteLength > 0
          ? Math.round((savedBytes / activeBytes.byteLength) * 100)
          : 0;
      setStatusMsg(
        savedBytes > 0
          ? `Compression complete (${pct}% smaller) — save changes to enable Download PDF.`
          : 'This PDF is already optimally compressed — save changes to export a clean ISO 32000-2 copy.',
      );
      completeBackgroundTask(
        taskId,
        savedBytes > 0
          ? `Compressed from ${formatBytes(activeBytes.byteLength)} to ${formatBytes(out.byteLength)} (${pct}% smaller).`
          : `Already optimal at ${formatBytes(out.byteLength)}.`,
      );
      setTimeout(() => setStatusMsg(''), 4000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Compression failed.';
      setErrorMsg(msg);
      setStatusMsg('');
      failBackgroundTask(taskId, msg);
    } finally {
      compressAbortRef.current = null;
      setCompressProgress(null);
      setWorking(false);
    }
  };

  const handleSaveCompressed = async () => {
    if (!compressedResult) return;
    setWorking(true);
    setErrorMsg('');
    setStatusMsg('Saving compressed PDF to Library...');
    const base = (activeDoc?.title || 'Document').replace(/\.pdf$/i, '');
    const taskId = startBackgroundTask({
      title: `Save Compressed: ${base}`,
      detail: 'Saving compressed PDF to Library...',
      section: 'organizer',
    });
    try {
      const savedExport: SavedCompressedExport = {
        bytes: compressedResult.bytes,
        filename: `${base}_compressed.pdf`,
        beforeSize: compressedResult.beforeSize,
        afterSize: compressedResult.afterSize,
      };
      lastInternalSavedBytesRef.current = compressedResult.bytes;
      await onSaveNewPdf(compressedResult.bytes, `${base} (Compressed)`, 'compressed');
      setCompressedResult(null);
      setSavedCompressedPdf(savedExport);
      setLastSavedPdf({ bytes: savedExport.bytes, filename: savedExport.filename });
      setStatusMsg('Compressed PDF saved — you can now download it.');
      completeBackgroundTask(taskId, `"${base} (Compressed)" saved and ready to download.`);
      setTimeout(() => setStatusMsg(''), 3500);
    } catch (err) {
      lastInternalSavedBytesRef.current = null;
      const msg = err instanceof Error ? err.message : 'Failed to save compressed PDF.';
      setErrorMsg(msg);
      setStatusMsg('');
      failBackgroundTask(taskId, msg);
    } finally {
      setWorking(false);
    }
  };

  const selectedCount = tiles.filter((t) => t.selected).length;

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-50 overflow-y-auto">
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">PDF Organizer &amp; Compressor</h2>
          <p className="text-xs text-slate-500">
            Reorder, rotate, delete, split pages into a new PDF, merge multiple PDFs, and compress file sizes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onUploadFiles && (
            <>
              <input
                ref={organizerUploadRef}
                type="file"
                accept="application/pdf,.pdf"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    onUploadFiles(e.target.files);
                  }
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => organizerUploadRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap shadow-xs"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload PDF
              </button>
            </>
          )}
          {lastSavedPdf && (
            <button
              type="button"
              onClick={() => triggerDownload(lastSavedPdf.bytes, lastSavedPdf.filename)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg whitespace-nowrap shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              Download PDF
            </button>
          )}
          <select
            value={activeDoc?.id || ''}
            onChange={(e) => {
              const found = documents.find((d) => d.id === e.target.value);
              if (found) {
                lastInternalSavedBytesRef.current = null;
                setCompressedResult(null);
                setSavedStructurePdf(null);
                setSavedMergedPdf(null);
                setSavedCompressedPdf(null);
                setLastSavedPdf(null);
                setErrorMsg('');
                onSelectDoc(found);
              }
            }}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg max-w-xs"
          >
            <option value="" disabled>
              Choose a PDF to organize...
            </option>
            {documents.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title} ({d.pageCount}p)
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
        {errorMsg && (
          <div className="px-4 py-2.5 bg-red-50 border border-red-200 rounded-lg text-xs font-medium text-red-800">
            {errorMsg}
          </div>
        )}

        {statusMsg && (
          <div className="px-4 py-2.5 bg-blue-50 border border-blue-200 rounded-lg text-xs font-medium text-blue-800">
            {statusMsg}
          </div>
        )}

        {/* Section 1: Page Reorder, Rotate, Delete, Split */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                Page Structure {activeDoc ? `— ${activeDoc.title}` : ''}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSplitSelected}
                disabled={working || selectedCount === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 rounded-lg whitespace-nowrap"
              >
                <Scissors className="w-3.5 h-3.5" />
                Split Selected ({selectedCount})
              </button>
              <button
                type="button"
                onClick={handleApplyPageOrder}
                disabled={working || !hasPageChanges}
                title={
                  hasPageChanges
                    ? 'Save page order, rotation, or deletion changes'
                    : 'Make at least one page change (reorder, rotate, or delete) first'
                }
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded-lg whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                Save Page Changes
              </button>
              {savedStructurePdf && (
                <button
                  type="button"
                  onClick={() => triggerDownload(savedStructurePdf.bytes, savedStructurePdf.filename)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF
                </button>
              )}
            </div>
          </div>

          {!activeDoc ? (
            <div className="py-6 text-center space-y-3">
              <p className="text-sm text-slate-500">
                Select a document above or upload a PDF to reorder, rotate, delete, or split its pages.
              </p>
              {onUploadFiles && (
                <button
                  type="button"
                  onClick={() => organizerUploadRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload PDF from Device
                </button>
              )}
            </div>
          ) : loadingPages ? (
            <p className="text-sm text-slate-500 py-6 text-center">Rendering page grid...</p>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2">
                <span>
                  Drag any page card to reorder, click a page thumbnail to open <strong>Popup Zoom View</strong>, or use <strong>Move to #</strong> to jump directly to a page number.
                </span>
                {selectedCount === 1 && (() => {
                  const singleSelectedIdx = tiles.findIndex((t) => t.selected);
                  const singleTile = singleSelectedIdx >= 0 ? tiles[singleSelectedIdx] : null;
                  if (!singleTile) return null;
                  return (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-medium text-slate-700">
                        Selected: Page {singleSelectedIdx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => openZoomPreview(singleTile)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md"
                      >
                        <ZoomIn className="w-3 h-3" />
                        Zoom View
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMovePromptTileId(singleTile.id);
                          setMoveTargetInput('');
                          setMoveFeedback(null);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md"
                      >
                        <ArrowRightLeft className="w-3 h-3" />
                        Move to Page...
                      </button>
                    </div>
                  );
                })()}
              </div>

              {moveFeedback && !movePromptTileId && (
                <div
                  className={`px-3 py-2 rounded-lg text-xs font-medium border ${
                    moveFeedback.type === 'warn'
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-blue-50 border-blue-200 text-blue-900'
                  }`}
                >
                  {moveFeedback.text}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {tiles.map((tile, idx) => {
                  const isDragging = draggedIdx === idx;
                  const isDropTarget = dragOverIdx === idx && draggedIdx !== null && draggedIdx !== idx;
                  const isMoveOpen = movePromptTileId === tile.id;
                  const wasMoved = tile.pageNumber !== idx + 1;

                  return (
                    <div
                      key={tile.id}
                      draggable={!isMoveOpen}
                      onDragStart={(e) => {
                        setDraggedIdx(idx);
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', String(idx));
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (dragOverIdx !== idx) setDragOverIdx(idx);
                      }}
                      onDragLeave={() => {
                        if (dragOverIdx === idx) setDragOverIdx(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const fromRaw = e.dataTransfer.getData('text/plain');
                        const from = draggedIdx !== null ? draggedIdx : Number.parseInt(fromRaw, 10);
                        if (!Number.isNaN(from) && from !== idx) {
                          reorderTile(from, idx);
                          setStatusMsg(`Moved Page ${from + 1} to Page ${idx + 1}.`);
                          setErrorMsg('');
                          setTimeout(() => setStatusMsg(''), 3000);
                        }
                        setDraggedIdx(null);
                        setDragOverIdx(null);
                      }}
                      onDragEnd={() => {
                        setDraggedIdx(null);
                        setDragOverIdx(null);
                      }}
                      className={`relative border rounded-xl p-2.5 flex flex-col gap-2 transition-all select-none ${
                        isDragging
                          ? 'opacity-45 scale-95 border-blue-400 bg-blue-50/40'
                          : isDropTarget
                            ? 'ring-2 ring-blue-500 border-blue-500 bg-blue-50/80 shadow-md'
                            : tile.selected
                              ? 'border-blue-600 bg-blue-50/50'
                              : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                      } ${!isMoveOpen ? 'cursor-grab active:cursor-grabbing' : ''}`}
                    >
                      {isDropTarget && (
                        <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-semibold whitespace-nowrap shadow-xs pointer-events-none">
                          Drop → Page {idx + 1}
                        </div>
                      )}

                      <div className="flex items-center justify-between text-xs text-slate-600 gap-1">
                        <div className="flex items-center gap-1 min-w-0">
                          <GripVertical className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <button
                            type="button"
                            onClick={() => toggleSelectTile(idx)}
                            className="inline-flex items-center gap-1 font-mono tabular-nums hover:text-blue-600 truncate"
                            title="Select page"
                          >
                            {tile.selected ? (
                              <CheckSquare className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            ) : (
                              <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            )}
                            <span className="font-semibold text-slate-800">P{idx + 1}</span>
                            {wasMoved && (
                              <span className="text-[10px] text-slate-400">(was {tile.pageNumber})</span>
                            )}
                          </button>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {tile.rotationDeg > 0 && (
                            <span className="text-[10px] font-mono text-blue-700">{tile.rotationDeg}°</span>
                          )}
                          <button
                            type="button"
                            onClick={() => openZoomPreview(tile)}
                            title="Popup Zoom View"
                            className="p-0.5 text-slate-500 hover:text-blue-600 rounded"
                          >
                            <ZoomIn className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openZoomPreview(tile)}
                        title="Click to open Popup Zoom View"
                        className="group relative aspect-[3/4] bg-white border border-slate-200 rounded-lg overflow-hidden flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <img
                          src={tile.thumbUrl}
                          alt={`Page ${idx + 1}`}
                          draggable={false}
                          className="max-w-full max-h-full object-contain transition-transform"
                          style={{ transform: `rotate(${tile.rotationDeg}deg)` }}
                        />
                        <span className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/15 transition-colors flex items-center justify-center">
                          <span className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900/80 text-white text-[10px] font-semibold shadow-xs">
                            <ZoomIn className="w-3 h-3" />
                            Zoom
                          </span>
                        </span>
                      </button>

                      {isMoveOpen ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleTileMoveSubmit(idx);
                          }}
                          className="space-y-1.5 pt-0.5"
                        >
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              value={moveTargetInput}
                              onChange={(e) => {
                                setMoveTargetInput(e.target.value);
                                setMoveFeedback(null);
                              }}
                              placeholder={`0–${tiles.length}`}
                              autoFocus
                              aria-label={`Move Page ${idx + 1} to page number`}
                              className="w-full min-w-0 px-2 py-1 text-xs border border-blue-400 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 tabular-nums"
                            />
                            <button
                              type="submit"
                              className="px-2 py-1 text-[11px] font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md shrink-0"
                            >
                              Go
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setMovePromptTileId(null);
                                setMoveTargetInput('');
                                setMoveFeedback(null);
                              }}
                              title="Cancel"
                              className="p-1 text-slate-400 hover:text-slate-700 rounded-md shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-[10px] text-slate-500 leading-tight">
                            0 = before P1 · &gt;{tiles.length} = end
                          </p>
                          {moveFeedback && (
                            <p
                              className={`text-[10px] font-medium leading-tight ${
                                moveFeedback.type === 'warn' ? 'text-amber-700' : 'text-blue-700'
                              }`}
                            >
                              {moveFeedback.text}
                            </p>
                          )}
                        </form>
                      ) : (
                        <div className="flex items-center justify-between pt-1">
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => moveTile(idx, -1)}
                              disabled={idx === 0}
                              title="Move 1 step left"
                              className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveTile(idx, 1)}
                              disabled={idx === tiles.length - 1}
                              title="Move 1 step right"
                              className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded"
                            >
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setMovePromptTileId(tile.id);
                                setMoveTargetInput('');
                                setMoveFeedback(null);
                              }}
                              disabled={tiles.length <= 1}
                              title="Move to specific page number"
                              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200/80 disabled:opacity-30 rounded"
                            >
                              <ArrowRightLeft className="w-3 h-3" />
                              Move
                            </button>
                          </div>
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => rotateTile(idx)}
                              title="Rotate 90°"
                              className="p-1 text-slate-500 hover:text-blue-600 rounded"
                            >
                              <RotateCw className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteTile(idx)}
                              disabled={tiles.length <= 1}
                              title="Delete page"
                              className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-30 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Section 2: Merge PDFs + Compress PDF */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Merge Multiple PDFs */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Combine className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-semibold text-slate-900">Merge Multiple PDFs</h3>
            </div>
            <p className="text-xs text-slate-500">
              Select two or more documents cached offline in your Library to combine into one PDF.
            </p>
            <div className="max-h-52 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
              {documents.filter((d) => d.cachedOffline).map((d) => {
                const checked = mergeIds.includes(d.id);
                return (
                  <label
                    key={d.id}
                    className="flex items-center justify-between px-3 py-2 text-xs hover:bg-slate-50 cursor-pointer"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setMergeIds((prev) =>
                            checked ? prev.filter((id) => id !== d.id) : [...prev, d.id],
                          )
                        }
                        className="rounded border-slate-300 text-blue-600"
                      />
                      <span className="font-medium text-slate-800 truncate">{d.title}</span>
                    </span>
                    <span className="text-slate-400 font-mono tabular-nums shrink-0 ml-2">
                      {d.pageCount}p
                    </span>
                  </label>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={mergeTitle}
                onChange={(e) => setMergeTitle(e.target.value)}
                placeholder="Merged PDF name"
                className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
              <button
                type="button"
                onClick={handleMergeSelected}
                disabled={working || mergeIds.length < 2}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded-lg whitespace-nowrap"
              >
                Merge &amp; Save ({mergeIds.length})
              </button>
              {savedMergedPdf && (
                <button
                  type="button"
                  onClick={() => triggerDownload(savedMergedPdf.bytes, savedMergedPdf.filename)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF
                </button>
              )}
            </div>
          </section>

          {/* Compress PDF */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Minimize2 className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-semibold text-slate-900">Compress PDF</h3>
            </div>
            <p className="text-xs text-slate-500">
              Reduce file size on {activeDoc ? `"${activeDoc.title}"` : 'the selected PDF'} using calibrated presets.
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'extreme', title: 'Extreme', desc: 'Smallest size · 96 DPI' },
                  { id: 'recommended', title: 'Recommended', desc: 'Balanced · 144 DPI' },
                  { id: 'high', title: 'High Quality', desc: 'Lossless structure' },
                ] as Array<{ id: CompressionPreset; title: string; desc: string }>
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPreset(p.id)}
                  className={`p-3 rounded-lg border text-left transition-colors ${
                    preset === p.id
                      ? 'border-blue-600 bg-blue-50/70'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-900">{p.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{p.desc}</div>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCompress}
                  disabled={working || !activeBytes}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded-lg whitespace-nowrap"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  {compressProgress
                    ? `Compressing ${compressProgress.done}/${compressProgress.total}...`
                    : 'Compress PDF'}
                </button>
                {compressProgress && (
                  <button
                    type="button"
                    onClick={() => compressAbortRef.current?.abort()}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg whitespace-nowrap"
                  >
                    <X className="w-3.5 h-3.5" />
                    Cancel
                  </button>
                )}
              </div>

              {compressedResult && (
                <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                  <span className="text-slate-600">
                    {formatBytes(compressedResult.beforeSize)} →{' '}
                    <strong className="text-emerald-700">{formatBytes(compressedResult.afterSize)}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleSaveCompressed}
                    disabled={working}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded-lg whitespace-nowrap"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Save Changes
                  </button>
                </div>
              )}

              {!compressedResult && savedCompressedPdf && (
                <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                  <span className="inline-flex items-center gap-1 text-slate-600">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    {formatBytes(savedCompressedPdf.beforeSize)} →{' '}
                    <strong className="text-emerald-700">{formatBytes(savedCompressedPdf.afterSize)}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      triggerDownload(savedCompressedPdf.bytes, savedCompressedPdf.filename)
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PDF
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Popup Zoom View Modal for inspecting a page before moving, rotating, or deleting */}
      {zoomTile && zoomTileIdx >= 0 && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={() => setZoomTileId(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-900 tabular-nums">
                  Page {zoomTileIdx + 1} of {tiles.length}
                </span>
                {zoomTile.pageNumber !== zoomTileIdx + 1 && (
                  <span className="text-xs text-slate-500 font-mono">
                    (Original P{zoomTile.pageNumber})
                  </span>
                )}
                {zoomTile.rotationDeg > 0 && (
                  <span className="text-xs font-mono text-blue-700 font-semibold">
                    · {zoomTile.rotationDeg}°
                  </span>
                )}
                {zoomLoading && (
                  <span className="text-xs text-slate-500">· Enhancing preview...</span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() => {
                      if (zoomTileIdx > 0) {
                        setZoomTileId(tiles[zoomTileIdx - 1].id);
                        setZoomMoveFeedback(null);
                      }
                    }}
                    disabled={zoomTileIdx === 0}
                    title="Previous page (Left arrow)"
                    className="p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (zoomTileIdx < tiles.length - 1) {
                        setZoomTileId(tiles[zoomTileIdx + 1].id);
                        setZoomMoveFeedback(null);
                      }
                    }}
                    disabled={zoomTileIdx >= tiles.length - 1}
                    title="Next page (Right arrow)"
                    className="p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30 border-l border-slate-200"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
                    disabled={zoomLevel <= 0.75}
                    title="Zoom out"
                    className="p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomLevel(1)}
                    title="Reset zoom to 100%"
                    className="px-2 py-1 text-xs font-mono font-semibold text-slate-700 hover:bg-slate-100 border-x border-slate-200 tabular-nums"
                  >
                    {Math.round(zoomLevel * 100)}%
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                    disabled={zoomLevel >= 2.5}
                    title="Zoom in"
                    className="p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setZoomTileId(null)}
                  title="Close zoom view (Esc)"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
                  aria-label="Close popup zoom view"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Zoomable Page Viewport */}
            <div className="flex-1 min-h-0 overflow-auto bg-slate-100 p-6 sm:p-10 flex">
              <div
                className="m-auto transition-all origin-center flex items-center justify-center shrink-0"
                style={{
                  width: `${Math.round(zoomLevel * 100)}%`,
                  maxWidth: `${Math.round(zoomLevel * 680)}px`,
                }}
              >
                <img
                  src={zoomHighResUrl || zoomTile.thumbUrl}
                  alt={`Zoom preview of Page ${zoomTileIdx + 1}`}
                  className="w-full h-auto rounded-lg shadow-lg border border-slate-300 bg-white transition-transform"
                  style={{ transform: `rotate(${zoomTile.rotationDeg}deg)` }}
                />
              </div>
            </div>

            {/* Action Bar: Move to Page No., Rotate, Select, Delete */}
            <div className="px-4 py-3 border-t border-slate-200 bg-white space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const res = executeMoveToPageNumber(zoomTileIdx, zoomMoveInput);
                    setZoomMoveFeedback({ type: res.type, text: res.text });
                    if (res.ok) {
                      setZoomMoveInput('');
                      setStatusMsg(res.text);
                      setErrorMsg('');
                      setTimeout(() => setStatusMsg(''), 3500);
                    }
                  }}
                  className="flex flex-wrap items-center gap-2"
                >
                  <label className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                    Move to Page No.
                  </label>
                  <input
                    type="number"
                    value={zoomMoveInput}
                    onChange={(e) => {
                      setZoomMoveInput(e.target.value);
                      setZoomMoveFeedback(null);
                    }}
                    placeholder={`0 (start) or 1–${tiles.length}`}
                    disabled={tiles.length <= 1}
                    className="w-40 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 tabular-nums"
                  />
                  <button
                    type="submit"
                    disabled={tiles.length <= 1}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded-lg whitespace-nowrap"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    Move Page
                  </button>
                  <span className="text-[11px] text-slate-400 hidden sm:inline">
                    0 = before P1 · &gt;{tiles.length} = move to end
                  </span>
                </form>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleSelectTile(zoomTileIdx)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                      zoomTile.selected
                        ? 'text-blue-700 bg-blue-50 border-blue-300'
                        : 'text-slate-700 bg-white border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {zoomTile.selected ? (
                      <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
                    ) : (
                      <Square className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    {zoomTile.selected ? 'Selected' : 'Select'}
                  </button>
                  <button
                    type="button"
                    onClick={() => rotateTile(zoomTileIdx)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                  >
                    <RotateCw className="w-3.5 h-3.5 text-blue-600" />
                    Rotate 90°
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTile(zoomTileIdx)}
                    disabled={tiles.length <= 1}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 disabled:opacity-40 rounded-lg"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Page
                  </button>
                </div>
              </div>

              {zoomMoveFeedback && (
                <div
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                    zoomMoveFeedback.type === 'warn'
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-blue-50 border-blue-200 text-blue-900'
                  }`}
                >
                  {zoomMoveFeedback.text}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
