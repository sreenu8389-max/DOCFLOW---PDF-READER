import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckSquare,
  Combine,
  Download,
  FileDown,
  Layers,
  Minimize2,
  RotateCw,
  Save,
  Scissors,
  Square,
  Trash2,
} from 'lucide-react';
import type { CompressionPreset, DocFlowDocument } from '../types/docflow';
import {
  compressPdf,
  destroyPdfProxy,
  loadPdfJsDocument,
  mergePdfs,
  organizePdf,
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
}) => {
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

  useEffect(() => {
    const isOwnSave = Boolean(activeBytes && activeBytes === lastInternalSavedBytesRef.current);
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
      try {
        const proxy = await loadPdfJsDocument(activeBytes);
        const list: PageTile[] = [];
        for (let p = 1; p <= proxy.numPages; p++) {
          if (cancelled) break;
          const page = await proxy.getPage(p);
          const vp = page.getViewport({ scale: 0.3 });
          const canvas = document.createElement('canvas');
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
        }
        await destroyPdfProxy(proxy);
        if (!cancelled) {
          setTiles(list);
          setInitialPageCount(list.length);
        }
      } finally {
        if (!cancelled) setLoadingPages(false);
      }
    };
    load();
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

  const rotateTile = (idx: number) => {
    setTiles((prev) =>
      prev.map((t, i) => (i === idx ? { ...t, rotationDeg: (t.rotationDeg + 90) % 360 } : t)),
    );
  };

  const deleteTile = (idx: number) => {
    if (tiles.length <= 1) return;
    setTiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const toggleSelectTile = (idx: number) => {
    setTiles((prev) =>
      prev.map((t, i) => (i === idx ? { ...t, selected: !t.selected } : t)),
    );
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
      const splitTitle = `${base} (Pages ${selectedPages.join(',')})`;
      const savedExport: SavedPdfExport = {
        bytes: splitBytes,
        filename: `${base}_pages_${selectedPages.join('-')}.pdf`,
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
    setWorking(true);
    setErrorMsg('');
    setStatusMsg(`Compressing (${preset} preset)...`);
    const docName = activeDoc?.title || 'Document';
    const taskId = startBackgroundTask({
      title: `Compress PDF: ${docName}`,
      detail: `Compressing with ${preset} preset...`,
      section: 'organizer',
    });
    try {
      const out = await compressPdf(activeBytes, preset);
      setSavedCompressedPdf(null);
      setCompressedResult({
        bytes: out,
        beforeSize: activeBytes.byteLength,
        afterSize: out.byteLength,
      });
      setStatusMsg('Compression complete — save changes to enable Download PDF.');
      completeBackgroundTask(
        taskId,
        `Compressed from ${formatBytes(activeBytes.byteLength)} to ${formatBytes(out.byteLength)}.`,
      );
      setTimeout(() => setStatusMsg(''), 3500);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Compression failed.';
      setErrorMsg(msg);
      setStatusMsg('');
      failBackgroundTask(taskId, msg);
    } finally {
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
            <p className="text-sm text-slate-500 py-6 text-center">
              Select a document above to reorder, rotate, delete, or split its pages.
            </p>
          ) : loadingPages ? (
            <p className="text-sm text-slate-500 py-6 text-center">Rendering page grid...</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {tiles.map((tile, idx) => (
                <div
                  key={tile.id}
                  className={`border rounded-xl p-2.5 flex flex-col gap-2 transition-colors ${
                    tile.selected ? 'border-blue-600 bg-blue-50/50' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <button
                      type="button"
                      onClick={() => toggleSelectTile(idx)}
                      className="inline-flex items-center gap-1 font-mono tabular-nums hover:text-blue-600"
                    >
                      {tile.selected ? (
                        <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-slate-400" />
                      )}
                      P{tile.pageNumber}
                    </button>
                    {tile.rotationDeg > 0 && (
                      <span className="text-[11px] font-mono text-blue-700">{tile.rotationDeg}°</span>
                    )}
                  </div>

                  <div className="aspect-[3/4] bg-white border border-slate-200 rounded-lg overflow-hidden flex items-center justify-center">
                    <img
                      src={tile.thumbUrl}
                      alt={`Page ${tile.pageNumber}`}
                      className="max-w-full max-h-full object-contain transition-transform"
                      style={{ transform: `rotate(${tile.rotationDeg}deg)` }}
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => moveTile(idx, -1)}
                        disabled={idx === 0}
                        title="Move left"
                        className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveTile(idx, 1)}
                        disabled={idx === tiles.length - 1}
                        title="Move right"
                        className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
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
                </div>
              ))}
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
              <button
                type="button"
                onClick={handleCompress}
                disabled={working || !activeBytes}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded-lg whitespace-nowrap"
              >
                <FileDown className="w-3.5 h-3.5" />
                Compress PDF
              </button>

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
    </div>
  );
};
