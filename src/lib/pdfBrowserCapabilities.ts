import { getDocFlowNative } from '../types/docflowNative';

export interface FileSizePolicy {
  maxMb: number;
  maxBytes: number;
  warnMb: number;
  warnBytes: number;
  maxBatchTotalMb: number;
  maxBatchTotalBytes: number;
  platformLabel: string;
}

export function getUploadSizePolicy(): FileSizePolicy {
  const native = getDocFlowNative();
  if (native?.platform === 'android') {
    return {
      maxMb: 60,
      maxBytes: 60 * 1024 * 1024,
      warnMb: 20,
      warnBytes: 20 * 1024 * 1024,
      maxBatchTotalMb: 120,
      maxBatchTotalBytes: 120 * 1024 * 1024,
      platformLabel: 'Android Reader',
    };
  }
  if (native) {
    return {
      maxMb: 250,
      maxBytes: 250 * 1024 * 1024,
      warnMb: 80,
      warnBytes: 80 * 1024 * 1024,
      maxBatchTotalMb: 500,
      maxBatchTotalBytes: 500 * 1024 * 1024,
      platformLabel: 'Desktop Reader',
    };
  }
  return {
    maxMb: 85,
    maxBytes: 85 * 1024 * 1024,
    warnMb: 30,
    warnBytes: 30 * 1024 * 1024,
    maxBatchTotalMb: 180,
    maxBatchTotalBytes: 180 * 1024 * 1024,
    platformLabel: 'Browser',
  };
}

export function formatFileSizeMb(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getNonServerFileSizeNotice(): string {
  const { maxMb } = getUploadSizePolicy();
  return `Non-server free PDF service: all files stay 100% on your device (never uploaded to a server). Because processing runs in browser memory, support for very large files is limited to ${maxMb} MB per file.`;
}

export function validateUploadFileSize(file: File): {
  ok: boolean;
  isLarge: boolean;
  error?: string;
  warning?: string;
  maxMb: number;
} {
  const policy = getUploadSizePolicy();
  if (file.size > policy.maxBytes) {
    return {
      ok: false,
      isLarge: true,
      maxMb: policy.maxMb,
      error: `"${file.name}" (${formatFileSizeMb(file.size)}) exceeds the ${policy.maxMb} MB limit. Because 123PDFWORLD is a free, non-server browser PDF service (100% private on your device), we have limited support for high-memory big files. Try splitting or compressing it first, or use 123PDFWORLD Desktop Reader.`,
    };
  }
  if (file.size > policy.warnBytes) {
    return {
      ok: true,
      isLarge: true,
      maxMb: policy.maxMb,
      warning: `"${file.name}" (${formatFileSizeMb(file.size)}) is a large file — Smart Low-Memory Mode is automatically enabled for smooth browser performance.`,
    };
  }
  return { ok: true, isLarge: false, maxMb: policy.maxMb };
}

export function validateUploadFilesBatch(files: File[]): {
  accepted: File[];
  rejected: Array<{ file: File; reason: string }>;
  warnings: string[];
} {
  const policy = getUploadSizePolicy();
  const accepted: File[] = [];
  const rejected: Array<{ file: File; reason: string }> = [];
  const warnings: string[] = [];
  let runningBytes = 0;

  for (const file of files) {
    const check = validateUploadFileSize(file);
    if (!check.ok) {
      rejected.push({ file, reason: check.error || `Exceeds ${policy.maxMb} MB limit.` });
      continue;
    }
    if (runningBytes + file.size > policy.maxBatchTotalBytes && accepted.length > 0) {
      rejected.push({
        file,
        reason: `"${file.name}" skipped — total batch exceeds ${policy.maxBatchTotalMb} MB browser memory limit. Process remaining files in a second batch.`,
      });
      continue;
    }
    runningBytes += file.size;
    accepted.push(file);
    if (check.warning) warnings.push(check.warning);
  }
  return { accepted, rejected, warnings };
}

// ---------------------------------------------------------------------------
// File System Access API (Direct Browser Overwrite Save & Native Open Picker)
// ---------------------------------------------------------------------------
export interface BrowserFileSystemWritable {
  write: (data: Blob | BufferSource | string) => Promise<void>;
  close: () => Promise<void>;
}

export interface BrowserFileSystemFileHandle {
  name: string;
  getFile: () => Promise<File>;
  createWritable: () => Promise<BrowserFileSystemWritable>;
  queryPermission?: (desc: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
  requestPermission?: (desc: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
}

interface FileSystemAccessWindow extends Window {
  showOpenFilePicker?: (opts?: {
    multiple?: boolean;
    types?: Array<{ description: string; accept: Record<string, string[]> }>;
    excludeAcceptAllOption?: boolean;
  }) => Promise<BrowserFileSystemFileHandle[]>;
  showSaveFilePicker?: (opts?: {
    suggestedName?: string;
    types?: Array<{ description: string; accept: Record<string, string[]> }>;
  }) => Promise<BrowserFileSystemFileHandle>;
  queryLocalFonts?: () => Promise<Array<{ family: string; fullName: string; postscriptName: string; style: string }>>;
}

const docFileHandles = new Map<string, BrowserFileSystemFileHandle>();

export function registerBrowserFileHandle(docId: string, handle: BrowserFileSystemFileHandle): void {
  docFileHandles.set(docId, handle);
}

export function getBrowserFileHandle(docId: string): BrowserFileSystemFileHandle | undefined {
  return docFileHandles.get(docId);
}

export function supportsBrowserFileSystemAccess(): boolean {
  if (typeof window === 'undefined') return false;
  if (getDocFlowNative()) return false; // Native Desktop/Android apps already have native fs bridge
  const w = window as unknown as FileSystemAccessWindow;
  return typeof w.showOpenFilePicker === 'function' && typeof w.showSaveFilePicker === 'function';
}

export async function openPdfWithBrowserHandle(): Promise<{
  files: File[];
  handles: BrowserFileSystemFileHandle[];
} | null> {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as FileSystemAccessWindow;
  if (typeof w.showOpenFilePicker !== 'function') return null;
  try {
    const handles = await w.showOpenFilePicker({
      multiple: true,
      types: [
        {
          description: 'PDF Documents',
          accept: { 'application/pdf': ['.pdf'] },
        },
      ],
    });
    const files: File[] = [];
    for (const h of handles) {
      files.push(await h.getFile());
    }
    return { files, handles };
  } catch (err) {
    if ((err as DOMException)?.name === 'AbortError') {
      return null;
    }
    return null;
  }
}

export async function savePdfDirectInBrowser(
  docId: string,
  bytes: Uint8Array,
  suggestedFilename: string,
  forceSaveAs = false,
): Promise<{ saved: boolean; mode: 'overwrite' | 'save-as' | 'cancelled' | 'unsupported'; fileName?: string }> {
  if (typeof window === 'undefined') return { saved: false, mode: 'unsupported' };
  const w = window as unknown as FileSystemAccessWindow;
  if (typeof w.showSaveFilePicker !== 'function') {
    return { saved: false, mode: 'unsupported' };
  }

  let handle = !forceSaveAs ? docFileHandles.get(docId) : undefined;
  let mode: 'overwrite' | 'save-as' = handle ? 'overwrite' : 'save-as';

  try {
    if (handle) {
      if (handle.queryPermission && handle.requestPermission) {
        let perm = await handle.queryPermission({ mode: 'readwrite' });
        if (perm !== 'granted') {
          perm = await handle.requestPermission({ mode: 'readwrite' });
        }
        if (perm !== 'granted') {
          handle = undefined;
          mode = 'save-as';
        }
      }
    }

    if (!handle) {
      const safeName = suggestedFilename.toLowerCase().endsWith('.pdf')
        ? suggestedFilename
        : `${suggestedFilename}.pdf`;
      handle = await w.showSaveFilePicker({
        suggestedName: safeName,
        types: [
          {
            description: 'PDF Document',
            accept: { 'application/pdf': ['.pdf'] },
          },
        ],
      });
      docFileHandles.set(docId, handle);
      mode = 'save-as';
    }

    const writable = await handle.createWritable();
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    await writable.write(new Blob([copy.buffer], { type: 'application/pdf' }));
    await writable.close();
    return { saved: true, mode, fileName: handle.name };
  } catch (err) {
    if ((err as DOMException)?.name === 'AbortError') {
      return { saved: false, mode: 'cancelled' };
    }
    return { saved: false, mode: 'unsupported' };
  }
}

// ---------------------------------------------------------------------------
// Local Font Access API (PC System Fonts in Chrome/Edge)
// ---------------------------------------------------------------------------
let cachedSystemFontFamilies: string[] | null = null;

export function supportsLocalFontAccess(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as FileSystemAccessWindow;
  return typeof w.queryLocalFonts === 'function';
}

export function getCachedSystemFonts(): string[] {
  return cachedSystemFontFamilies || [];
}

export async function loadLocalSystemFonts(): Promise<{
  ok: boolean;
  fonts: string[];
  error?: string;
}> {
  if (cachedSystemFontFamilies && cachedSystemFontFamilies.length > 0) {
    return { ok: true, fonts: cachedSystemFontFamilies };
  }
  if (!supportsLocalFontAccess()) {
    return {
      ok: false,
      fonts: [],
      error: 'Local Font Access requires Chrome or Edge on desktop. Built-in fonts & Indic Unicode fonts remain available.',
    };
  }
  try {
    const w = window as unknown as FileSystemAccessWindow;
    const raw = await w.queryLocalFonts!();
    const seen = new Set<string>();
    for (const item of raw) {
      const fam = (item.family || '').trim();
      if (fam && !fam.startsWith('@') && !fam.startsWith('.')) {
        seen.add(fam);
      }
    }
    const sorted = Array.from(seen).sort((a, b) => a.localeCompare(b));
    cachedSystemFontFamilies = sorted;
    return { ok: true, fonts: sorted };
  } catch (err) {
    return {
      ok: false,
      fonts: [],
      error:
        err instanceof Error
          ? err.message
          : 'Permission to read system fonts was declined or blocked by the browser.',
    };
  }
}

// ---------------------------------------------------------------------------
// Browser Memory Protection & Non-Blocking Yield Helpers
// ---------------------------------------------------------------------------
export function releaseCanvasMemory(canvas: HTMLCanvasElement | null | undefined): void {
  if (!canvas) return;
  try {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    canvas.width = 0;
    canvas.height = 0;
  } catch {
    // ignore cleanup failures
  }
}

export function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(() => setTimeout(resolve, 0));
    } else {
      setTimeout(resolve, 0);
    }
  });
}

/**
 * Computes a memory-safe device pixel ratio for PDF page rendering so 100–500 page
 * or 30+ MB PDFs stay crisp without exhausting browser GPU/tab RAM.
 */
export function computeSafeRenderDpr(
  numPages: number,
  fileSizeBytes: number,
  zoomPct: number,
  lowMemoryMode = false,
): number {
  const nativeDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const isHeavyDoc = lowMemoryMode || numPages >= 45 || fileSizeBytes >= 25 * 1024 * 1024;
  const isHugeDoc = numPages >= 120 || fileSizeBytes >= 50 * 1024 * 1024;

  let maxDpr = 2.0;
  if (isHugeDoc) {
    maxDpr = zoomPct > 150 ? 1.15 : 1.25;
  } else if (isHeavyDoc) {
    maxDpr = zoomPct > 150 ? 1.35 : 1.5;
  } else if (zoomPct > 200) {
    maxDpr = 1.5;
  }
  return Math.max(1, Math.min(nativeDpr, maxDpr));
}
