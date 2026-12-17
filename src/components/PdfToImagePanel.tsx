import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckSquare,
  Download,
  Eye,
  FolderArchive,
  Image as ImageIcon,
  Loader2,
  Square,
  X,
} from 'lucide-react';
import type { DocFlowDocument } from '../types/docflow';
import {
  estimatePixelDimensions,
  exportPdfPagesToImages,
  getFormatMeta,
  IMAGE_DPI_OPTIONS,
  IMAGE_FORMAT_OPTIONS,
  parsePageRange,
  renderPdfPageThumbnails,
  renderSinglePageHighRes,
  type BatchExportSummary,
  type ImageDpiPreset,
  type ImageExportFormat,
  type PdfPageThumb,
} from '../lib/pdfToImage';
import { triggerDownload } from '../lib/pdfEngine';
import {
  completeBackgroundTask,
  dismissBackgroundTask,
  failBackgroundTask,
  startBackgroundTask,
  updateBackgroundTask,
} from '../lib/backgroundTasks';

interface PdfToImagePanelProps {
  activeDoc: DocFlowDocument;
  activeBytes: Uint8Array;
}

interface PreviewLightboxState {
  pageNumber: number;
  objectUrl: string;
  widthPx: number;
  heightPx: number;
  effectiveDpi: number;
  sizeBytes: number;
  fileName: string;
  mimeType: string;
  blob: Blob;
}

function formatSize(bytes: number): string {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const PdfToImagePanel: React.FC<PdfToImagePanelProps> = ({
  activeDoc,
  activeBytes,
}) => {
  const [format, setFormat] = useState<ImageExportFormat>('png');
  const [dpi, setDpi] = useState<ImageDpiPreset>(300);
  const [quality, setQuality] = useState<number>(95);
  const [transparentBg, setTransparentBg] = useState<boolean>(false);

  const [thumbs, setThumbs] = useState<PdfPageThumb[]>([]);
  const [totalPages, setTotalPages] = useState<number>(activeDoc.pageCount || 1);
  const [loadingThumbs, setLoadingThumbs] = useState<boolean>(false);
  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [rangeInput, setRangeInput] = useState<string>('');

  const [exporting, setExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<string>('');
  const [exportPercent, setExportPercent] = useState<number>(0);
  const [singleBusyPage, setSingleBusyPage] = useState<number | null>(null);
  const [previewBusyPage, setPreviewBusyPage] = useState<number | null>(null);
  const [previewModal, setPreviewModal] = useState<PreviewLightboxState | null>(null);
  const [lastSummary, setLastSummary] = useState<BatchExportSummary | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const exportAbortRef = useRef<AbortController | null>(null);

  const formatMeta = useMemo(() => getFormatMeta(format), [format]);

  // Render lightweight page thumbnails whenever the active PDF changes
  useEffect(() => {
    const controller = new AbortController();
    setThumbs([]);
    setLastSummary(null);
    setErrorMsg('');
    setLoadingThumbs(true);
    const initialCount = Math.max(1, activeDoc.pageCount || 1);
    setTotalPages(initialCount);
    setSelectedPages(Array.from({ length: initialCount }, (_, i) => i + 1));
    setRangeInput(initialCount > 1 ? `1-${initialCount}` : '1');

    void renderPdfPageThumbnails(
      activeBytes,
      (thumb, count) => {
        if (controller.signal.aborted) return;
        setTotalPages(count);
        setThumbs((prev) => {
          if (prev.some((t) => t.pageNumber === thumb.pageNumber)) return prev;
          return [...prev, thumb].sort((a, b) => a.pageNumber - b.pageNumber);
        });
      },
      controller.signal,
    )
      .then((count) => {
        if (controller.signal.aborted) return;
        setTotalPages(count);
        setSelectedPages((prev) =>
          prev.length === initialCount
            ? Array.from({ length: count }, (_, i) => i + 1)
            : prev.filter((p) => p <= count),
        );
        setRangeInput(count > 1 ? `1-${count}` : '1');
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setErrorMsg(err instanceof Error ? err.message : 'Unable to preview PDF pages.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingThumbs(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [activeDoc.id, activeDoc.pageCount, activeBytes]);

  // Revoke object URL when preview lightbox closes or unmounts
  useEffect(() => {
    return () => {
      if (previewModal?.objectUrl) {
        URL.revokeObjectURL(previewModal.objectUrl);
      }
    };
  }, [previewModal]);

  const firstThumb = thumbs[0];
  const estimatedOutput = useMemo(() => {
    const wPt = firstThumb?.widthPt || 595.28;
    const hPt = firstThumb?.heightPt || 841.89;
    return estimatePixelDimensions(wPt, hPt, dpi);
  }, [firstThumb, dpi]);

  const togglePage = (pageNum: number) => {
    setSelectedPages((prev) => {
      const exists = prev.includes(pageNum);
      const next = exists ? prev.filter((p) => p !== pageNum) : [...prev, pageNum].sort((a, b) => a - b);
      setRangeInput(next.length === totalPages ? (totalPages > 1 ? `1-${totalPages}` : '1') : next.join(', '));
      return next;
    });
  };

  const handleSelectAll = () => {
    const all = Array.from({ length: totalPages }, (_, i) => i + 1);
    setSelectedPages(all);
    setRangeInput(totalPages > 1 ? `1-${totalPages}` : '1');
  };

  const handleClearSelection = () => {
    setSelectedPages([]);
    setRangeInput('');
  };

  const handleApplyRange = (value: string) => {
    setRangeInput(value);
    const parsed = parsePageRange(value, totalPages);
    setSelectedPages(parsed);
  };

  const currentOptions = {
    format,
    dpi,
    quality: quality / 100,
    transparentBg: formatMeta.supportsTransparentBg ? transparentBg : false,
  };

  const handleExportSelected = async () => {
    if (selectedPages.length === 0) {
      setErrorMsg('Select at least one page to convert.');
      return;
    }
    setErrorMsg('');
    setLastSummary(null);
    setExporting(true);
    setExportPercent(0);
    const controller = new AbortController();
    exportAbortRef.current = controller;

    const pageWord = selectedPages.length === 1 ? 'page' : 'pages';
    const taskId = startBackgroundTask({
      title: `PDF to ${format.toUpperCase()} (${selectedPages.length} ${pageWord})`,
      detail: `Rendering "${activeDoc.title}" at ${dpi} DPI...`,
      section: 'ai-studio',
      progress: 0,
    });

    try {
      const summary = await exportPdfPagesToImages(
        activeBytes,
        selectedPages,
        currentOptions,
        activeDoc.title,
        (curr, total, msg) => {
          const pct = Math.round((curr / Math.max(1, total)) * 100);
          setExportProgress(msg);
          setExportPercent(pct);
          updateBackgroundTask(taskId, { detail: msg, progress: pct });
        },
        controller.signal,
      );
      setLastSummary(summary);
      completeBackgroundTask(
        taskId,
        `Exported ${summary.downloadName} (${summary.exportedCount} ${summary.exportedCount === 1 ? 'page' : 'pages'}).`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Image export failed.';
      if (/cancelled/i.test(msg)) {
        dismissBackgroundTask(taskId);
      } else {
        setErrorMsg(msg);
        failBackgroundTask(taskId, msg);
      }
    } finally {
      setExporting(false);
      setExportProgress('');
      exportAbortRef.current = null;
    }
  };

  const handleDownloadSinglePage = async (pageNum: number) => {
    setErrorMsg('');
    setSingleBusyPage(pageNum);
    try {
      const rendered = await renderSinglePageHighRes(
        activeBytes,
        pageNum,
        currentOptions,
        activeDoc.title,
      );
      triggerDownload(rendered.blob, rendered.fileName, rendered.mimeType);
      setLastSummary({
        exportedCount: 1,
        widthPx: rendered.widthPx,
        heightPx: rendered.heightPx,
        effectiveDpi: rendered.effectiveDpi,
        totalBytes: rendered.blob.size,
        downloadName: rendered.fileName,
        isZip: false,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : `Failed to convert page ${pageNum}.`);
    } finally {
      setSingleBusyPage(null);
    }
  };

  const handlePreviewSinglePage = async (pageNum: number) => {
    setErrorMsg('');
    setPreviewBusyPage(pageNum);
    try {
      const rendered = await renderSinglePageHighRes(
        activeBytes,
        pageNum,
        currentOptions,
        activeDoc.title,
      );
      const objectUrl = URL.createObjectURL(rendered.blob);
      setPreviewModal({
        pageNumber: rendered.pageNumber,
        objectUrl,
        widthPx: rendered.widthPx,
        heightPx: rendered.heightPx,
        effectiveDpi: rendered.effectiveDpi,
        sizeBytes: rendered.blob.size,
        fileName: rendered.fileName,
        mimeType: rendered.mimeType,
        blob: rendered.blob,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : `Unable to preview page ${pageNum}.`);
    } finally {
      setPreviewBusyPage(null);
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
      {/* Header & Export CTA */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-blue-600 shrink-0" />
            <h3 className="font-display text-sm sm:text-base font-bold text-slate-900">
              Convert &ldquo;{activeDoc.title}&rdquo; to High-Resolution Images
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
            <span>{totalPages} {totalPages === 1 ? 'page' : 'pages'}</span>
            <span aria-hidden="true">&middot;</span>
            <span>
              Output ~{estimatedOutput.widthPx} &times; {estimatedOutput.heightPx} px
            </span>
            <span aria-hidden="true">&middot;</span>
            <span>{estimatedOutput.effectiveDpi} DPI</span>
            <span aria-hidden="true">&middot;</span>
            <span>100% Local Offline Render</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {exporting && (
            <button
              type="button"
              onClick={() => exportAbortRef.current?.abort()}
              className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 whitespace-nowrap"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={handleExportSelected}
            disabled={exporting || selectedPages.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shadow-xs"
          >
            {exporting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : selectedPages.length > 1 ? (
              <FolderArchive className="w-4 h-4" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            {exporting
              ? 'Converting...'
              : selectedPages.length > 1
                ? `Export ${selectedPages.length} Pages as ${formatMeta.label} (ZIP)`
                : selectedPages.length === 1
                  ? `Download Page ${selectedPages[0]} as ${formatMeta.label}`
                  : 'Select Pages to Export'}
          </button>
        </div>
      </div>

      {/* Controls Grid: Format + Resolution DPI + Quality / Transparency */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-4 border-t border-slate-100">
        {/* Format Selector */}
        <div className="lg:col-span-5 space-y-2">
          <label className="text-xs font-semibold text-slate-700 block">Image Format</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {IMAGE_FORMAT_OPTIONS.map((opt) => {
              const active = format === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFormat(opt.id)}
                  className={`px-3 py-2.5 rounded-xl border text-left transition-colors ${
                    active
                      ? 'bg-blue-50 border-blue-500 text-blue-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <div className="text-xs font-bold">{opt.label}</div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    {opt.hint.split('·')[0].trim()}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* DPI Resolution Selector */}
        <div className="lg:col-span-4 space-y-2">
          <label className="text-xs font-semibold text-slate-700 block">Resolution (DPI)</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {IMAGE_DPI_OPTIONS.map((opt) => {
              const active = dpi === opt.dpi;
              return (
                <button
                  key={opt.dpi}
                  type="button"
                  onClick={() => setDpi(opt.dpi)}
                  className={`px-2.5 py-2.5 rounded-xl border text-left transition-colors ${
                    active
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <div className="font-mono text-xs font-bold tabular-nums">{opt.dpi}</div>
                  <div
                    className={`text-[10px] truncate mt-0.5 ${
                      active ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {opt.hint}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Fine Options (Quality or Transparency) */}
        <div className="lg:col-span-3 space-y-2">
          <label className="text-xs font-semibold text-slate-700 block">Export Options</label>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 min-h-[62px] flex flex-col justify-center">
            {formatMeta.supportsQuality && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 font-medium">Quality</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {quality}%
                  </span>
                </div>
                <input
                  type="range"
                  min={75}
                  max={100}
                  step={1}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  aria-label="Image compression quality"
                  className="w-full accent-blue-600"
                />
              </div>
            )}
            {formatMeta.supportsTransparentBg ? (
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={transparentBg}
                  onChange={(e) => setTransparentBg(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Transparent background</span>
              </label>
            ) : (
              <div className="text-[11px] text-slate-500">
                White paper background applied automatically for JPG.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Progress / Status / Error */}
      {exporting && (
        <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-blue-900">
            <span>{exportProgress || 'Rendering high-resolution pages...'}</span>
            <span className="font-mono tabular-nums">{exportPercent}%</span>
          </div>
          <div className="h-1.5 w-full bg-blue-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 transition-all duration-200"
              style={{ width: `${Math.max(6, exportPercent)}%` }}
            />
          </div>
        </div>
      )}

      {lastSummary && !exporting && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
          <div className="flex items-center gap-2 font-medium">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Exported <strong>{lastSummary.downloadName}</strong> ({lastSummary.exportedCount}{' '}
              {lastSummary.exportedCount === 1 ? 'page' : 'pages'} &middot; {lastSummary.widthPx}&times;
              {lastSummary.heightPx} px &middot; {lastSummary.effectiveDpi} DPI &middot;{' '}
              {formatSize(lastSummary.totalBytes)})
            </span>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Page Selection Bar */}
      <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-700">Pages to Export</span>
          <input
            type="text"
            value={rangeInput}
            onChange={(e) => handleApplyRange(e.target.value)}
            placeholder={`e.g. 1-${Math.min(3, totalPages)}, ${totalPages}`}
            aria-label="Page range to export"
            className="px-3 py-1.5 rounded-lg text-xs font-mono bg-slate-50 border border-slate-200 focus:outline-none focus:border-blue-500 w-44"
          />
          <button
            type="button"
            onClick={handleSelectAll}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 whitespace-nowrap"
          >
            <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
            All ({totalPages})
          </button>
          <button
            type="button"
            onClick={handleClearSelection}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 whitespace-nowrap"
          >
            <Square className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>

        <span className="text-xs text-slate-500 font-mono tabular-nums">
          {selectedPages.length} of {totalPages} selected
        </span>
      </div>

      {/* Page Thumbnail Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
        {Array.from({ length: totalPages }, (_, idx) => {
          const pageNum = idx + 1;
          const thumb = thumbs.find((t) => t.pageNumber === pageNum);
          const isSelected = selectedPages.includes(pageNum);
          const isSingleBusy = singleBusyPage === pageNum;
          const isPreviewBusy = previewBusyPage === pageNum;

          return (
            <div
              key={pageNum}
              className={`rounded-xl border overflow-hidden flex flex-col transition-all ${
                isSelected
                  ? 'border-blue-500 bg-blue-50/30 ring-1 ring-blue-500/20'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <button
                type="button"
                onClick={() => togglePage(pageNum)}
                className="relative aspect-[3/4] bg-slate-100/80 flex items-center justify-center p-2 cursor-pointer group"
                aria-label={`${isSelected ? 'Deselect' : 'Select'} page ${pageNum}`}
              >
                {thumb ? (
                  <img
                    src={thumb.dataUrl}
                    alt={`Page ${pageNum}`}
                    className="max-h-full max-w-full object-contain shadow-2xs bg-white"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1 text-slate-400">
                    {loadingThumbs ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ImageIcon className="w-5 h-5" />
                    )}
                    <span className="font-mono text-[11px]">p.{pageNum}</span>
                  </div>
                )}

                <span
                  className={`absolute top-2 left-2 w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                    isSelected
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'bg-white/95 border-slate-300 text-transparent group-hover:border-blue-400'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                </span>
              </button>

              <div className="px-2.5 py-2 border-t border-slate-100 bg-white flex items-center justify-between gap-1">
                <span className="font-mono text-[11px] font-semibold text-slate-700 tabular-nums">
                  Page {pageNum}
                </span>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => handlePreviewSinglePage(pageNum)}
                    disabled={isPreviewBusy || exporting}
                    title={`Inspect high-res ${formatMeta.label} preview`}
                    aria-label={`Preview page ${pageNum} as ${formatMeta.label}`}
                    className="p-1 rounded-md text-slate-500 hover:text-blue-600 hover:bg-blue-50 disabled:opacity-40"
                  >
                    {isPreviewBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadSinglePage(pageNum)}
                    disabled={isSingleBusy || exporting}
                    title={`Download page ${pageNum} as ${formatMeta.label} (${dpi} DPI)`}
                    aria-label={`Download page ${pageNum} as ${formatMeta.label}`}
                    className="p-1 rounded-md text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 disabled:opacity-40"
                  >
                    {isSingleBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* High-Res Single-Page Preview Lightbox */}
      {previewModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`High-resolution preview of page ${previewModal.pageNumber}`}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="font-display text-sm font-bold text-slate-900">
                  {previewModal.fileName}
                </h4>
                <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                  {previewModal.widthPx} &times; {previewModal.heightPx} px &middot;{' '}
                  {previewModal.effectiveDpi} DPI &middot; {formatSize(previewModal.sizeBytes)}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    triggerDownload(previewModal.blob, previewModal.fileName, previewModal.mimeType)
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download {formatMeta.label}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewModal(null)}
                  aria-label="Close high-resolution preview"
                  className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-6 bg-slate-100 flex items-center justify-center">
              <img
                src={previewModal.objectUrl}
                alt={`Rendered page ${previewModal.pageNumber}`}
                className="max-w-full max-h-[70vh] object-contain shadow-md bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
