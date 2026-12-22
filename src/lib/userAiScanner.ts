import { useEffect, useState } from 'react';
import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import { clearDriveAccessToken } from './firebase';
import {
  DriveAuthError,
  ensureDocFlowFolder,
  resetDriveSessionCache,
} from './googleDrive';
import {
  buildLocalExecutiveSummary,
  ocrCanvasToRegions,
  ocrImageDataUrl,
} from './localOcrQa';
import {
  buildWorldCssFontStack,
  classifyPdfFontFamily,
  getOcrLanguageOption,
  hasIndicChars,
  hasNonLatinScript,
  type OcrLanguageId,
} from './ocrLanguages';
import {
  analyzeLegacyPrintPressText,
  endsWithNonTamilVirama,
  hasBrokenIndicCombining,
  normalizeIndicText,
  startsWithIndicDependentMark,
  stripCorruptPuaChars,
} from './indicTextNormalize';
import { orderRegionsInReadingOrder } from './readingOrder';
import {
  destroyPdfProxy,
  loadPdfJsDocument,
  loadReadablePdfDocument,
  makeRegionEditId,
  sampleRegionColorsFromCanvas,
  triggerDownload,
} from './pdfEngine';
import {
  enrichOcrRegionStylesFromCanvas,
  extractRasterPrimitivesFromCanvas,
} from './rasterLayoutDetector';
import type {
  DetectedTextRegion,
  LayoutBlock,
  LayoutPage,
} from '../types/docflow';

export type AiScannerEngine = 'offline' | 'google-account';

const STORAGE_KEY = 'docflow_ai_scanner_engine_v1';
const ENGINE_CHANGE_EVENT = 'docflow-ai-engine-changed';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const AI_SCANS_SUBFOLDER_NAME = 'AI Scans';
// Google Drive's OCR converter (application/vnd.google-apps.document) has a 2 MB limit
// and frequently throws HTTP 500 Internal Error on large or many-page scanned PDFs.
const GOOGLE_DIRECT_PDF_LIMIT_BYTES = Math.floor(1.8 * 1024 * 1024);
const GOOGLE_DIRECT_PDF_MAX_PAGES = 6;
const GOOGLE_PDF_CHUNK_MAX_PAGES = 4;
const GOOGLE_PDF_CHUNK_MAX_BYTES = Math.floor(1.5 * 1024 * 1024);
const GOOGLE_PDF_SCAN_MAX_PAGES = 100;
const GOOGLE_IMAGE_MAX_BYTES = Math.floor(1.6 * 1024 * 1024);
const GOOGLE_IMAGE_RETRY_MAX_BYTES = Math.floor(900 * 1024);

let cachedAiScansFolderId: string | null = null;

export function resetGoogleAiScannerCache(): void {
  cachedAiScansFolderId = null;
}

export function getSelectedAiEngine(): AiScannerEngine {
  if (typeof window === 'undefined') return 'offline';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'google-account' || saved === 'offline') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'offline';
}

export function setSelectedAiEngine(engine: AiScannerEngine): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, engine);
    window.dispatchEvent(new CustomEvent<AiScannerEngine>(ENGINE_CHANGE_EVENT, { detail: engine }));
  } catch {
    // ignore storage errors
  }
}

export function useAiScannerEngine(): [AiScannerEngine, (next: AiScannerEngine) => void] {
  const [engine, setEngineState] = useState<AiScannerEngine>(() => getSelectedAiEngine());

  useEffect(() => {
    const onChanged = (ev: Event) => {
      const custom = ev as CustomEvent<AiScannerEngine>;
      if (custom.detail === 'offline' || custom.detail === 'google-account') {
        setEngineState(custom.detail);
      } else {
        setEngineState(getSelectedAiEngine());
      }
    };
    window.addEventListener(ENGINE_CHANGE_EVENT, onChanged);
    window.addEventListener('storage', onChanged);
    return () => {
      window.removeEventListener(ENGINE_CHANGE_EVENT, onChanged);
      window.removeEventListener('storage', onChanged);
    };
  }, []);

  const updateEngine = (next: AiScannerEngine) => {
    setEngineState(next);
    setSelectedAiEngine(next);
  };

  return [engine, updateEngine];
}

const DRIVE_OCR_LANG_FALLBACK_MAP: Record<string, string> = {
  kok: 'mr',
  mai: 'hi',
  doi: 'hi',
  brx: 'hi',
  sat: 'hi',
  mni: 'bn',
  ks: 'ur',
};

export function mapOcrLangToGoogleHint(lang: OcrLanguageId): string | undefined {
  const opt = getOcrLanguageOption(lang);
  if (opt.id === 'eng+hin+tel+tam' || opt.id === 'world+auto') {
    // Leave unspecified so Google's neural OCR auto-detects multi-script & world documents
    return undefined;
  }
  const raw = opt.googleHint?.trim();
  if (!raw) return undefined;
  const mapped = DRIVE_OCR_LANG_FALLBACK_MAP[raw] || raw;
  // Google Drive ocrLanguage expects ISO 639-1 2-letter codes (or zh-CN / zh-TW)
  return /^[a-z]{2}(?:-[A-Z]{2})?$/.test(mapped) ? mapped : undefined;
}

interface BrowserLanguageModelApi {
  availability?: (options?: Record<string, unknown>) => Promise<string>;
  create?: (options?: Record<string, unknown>) => Promise<{
    prompt: (input: string) => Promise<string>;
    destroy?: () => void;
  }>;
}

function getBrowserLanguageModel(): BrowserLanguageModelApi | null {
  if (typeof globalThis === 'undefined') return null;
  const candidate = (globalThis as unknown as { LanguageModel?: BrowserLanguageModelApi }).LanguageModel;
  if (candidate && typeof candidate.create === 'function') {
    return candidate;
  }
  return null;
}

export async function isBrowserOnDeviceAiAvailable(): Promise<boolean> {
  const api = getBrowserLanguageModel();
  if (!api) return false;
  try {
    if (typeof api.availability === 'function') {
      const status = await api.availability();
      return status === 'available' || status === 'readily';
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Optional zero-billing Chrome Built-in Gemini Nano helper for Q&A and summaries
 * when supported by the user's browser. Returns null gracefully when unavailable.
 */
export async function tryBrowserOnDeviceAiText(
  systemPrompt: string,
  userPrompt: string,
): Promise<string | null> {
  const api = getBrowserLanguageModel();
  if (!api || typeof api.create !== 'function') return null;
  try {
    if (typeof api.availability === 'function') {
      const status = await api.availability();
      if (status !== 'available' && status !== 'readily') {
        return null;
      }
    }
    const session = await api.create({
      initialPrompts: [{ role: 'system', content: systemPrompt }],
    });
    try {
      const out = await session.prompt(userPrompt);
      const cleaned = (out || '').trim();
      return cleaned.length > 0 ? cleaned : null;
    } finally {
      session.destroy?.();
    }
  } catch {
    return null;
  }
}

function escapeDriveQuery(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function sanitizeScanTitle(title: string): string {
  const base = (title || 'Document')
    .replace(/\.pdf$/i, '')
    .replace(/[\\/:*?"<>|]/g, '_')
    .trim()
    .slice(0, 120);
  return base || 'Document';
}

async function googleAiFetch(
  url: string,
  accessToken: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${accessToken}`);
  const resp = await fetch(url, { ...init, headers });
  if (resp.status === 401) {
    clearDriveAccessToken();
    resetDriveSessionCache();
    resetGoogleAiScannerCache();
    throw new DriveAuthError('Your Google account session expired. Please sign in with Google again.');
  }
  return resp;
}

class GoogleDriveApiError extends Error {
  status: number;
  detail: string;

  constructor(context: string, status: number, detail: string) {
    super(`${context} failed (${status})${detail ? `: ${detail}` : ''}`);
    this.name = 'GoogleDriveApiError';
    this.status = status;
    this.detail = detail;
  }
}

function isRetryableGoogleStatus(status: number): boolean {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

function isRecoverableGoogleOcrError(err: unknown): boolean {
  if (err instanceof DriveAuthError) return false;
  if (err instanceof GoogleDriveApiError) {
    return (
      isRetryableGoogleStatus(err.status) ||
      err.status === 400 ||
      err.status === 413 ||
      err.status === 415
    );
  }
  return false;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function deleteGoogleDriveFileBestEffort(
  accessToken: string,
  fileId: string,
): Promise<void> {
  if (!fileId) return;
  try {
    await googleAiFetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`, accessToken, {
      method: 'DELETE',
    });
  } catch {
    // Best-effort cleanup of temporary OCR docs
  }
}

async function assertGoogleOk(resp: Response, context: string): Promise<void> {
  if (resp.ok) return;
  let detail = '';
  try {
    const json = (await resp.json()) as { error?: { message?: string } };
    detail = json?.error?.message || '';
  } catch {
    detail = await resp.text().catch(() => '');
  }
  if (resp.status === 403 && detail.toLowerCase().includes('insufficient')) {
    clearDriveAccessToken();
    resetDriveSessionCache();
    resetGoogleAiScannerCache();
    throw new DriveAuthError('Google Drive permission is required. Please reconnect your Google account.');
  }
  throw new GoogleDriveApiError(context, resp.status, detail);
}

async function ensureAiScansSubfolder(accessToken: string): Promise<string> {
  if (cachedAiScansFolderId) return cachedAiScansFolderId;
  const parentId = await ensureDocFlowFolder(accessToken);

  const q = `name='${escapeDriveQuery(AI_SCANS_SUBFOLDER_NAME)}' and '${escapeDriveQuery(parentId)}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const listUrl = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}&fields=files(id,name)&spaces=drive&pageSize=5`;
  const listResp = await googleAiFetch(listUrl, accessToken);
  await assertGoogleOk(listResp, 'Find AI Scans folder');
  const listData = (await listResp.json()) as { files?: Array<{ id: string }> };
  if (listData.files && listData.files.length > 0) {
    cachedAiScansFolderId = listData.files[0].id;
    return cachedAiScansFolderId;
  }

  const createResp = await googleAiFetch(`${DRIVE_API_BASE}/files?fields=id`, accessToken, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: AI_SCANS_SUBFOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId],
    }),
  });
  await assertGoogleOk(createResp, 'Create AI Scans folder');
  const created = (await createResp.json()) as { id: string };
  cachedAiScansFolderId = created.id;
  return cachedAiScansFolderId;
}

function buildMultipartUploadBody(
  metadata: Record<string, unknown>,
  contentType: string,
  bytes: Uint8Array,
): { body: Blob; boundary: string } {
  const boundary = `docflow_ai_ocr_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const metaPart =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${contentType}\r\n\r\n`;
  const closingPart = `\r\n--${boundary}--`;

  const safeBytes = new Uint8Array(bytes.byteLength);
  safeBytes.set(bytes);
  return {
    body: new Blob([metaPart, safeBytes.buffer, closingPart], {
      type: `multipart/related; boundary=${boundary}`,
    }),
    boundary,
  };
}

function dataUrlToBytes(dataUrl: string): { bytes: Uint8Array; mimeType: string } {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    throw new Error('Invalid image data for Google Account AI OCR.');
  }
  const mimeType = match[1] || 'image/jpeg';
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { bytes, mimeType };
}

/**
 * Re-encodes / downscales an image data URL so it safely stays under Google Drive's
 * 2 MB OCR conversion cap with a solid white background and clean JPEG encoding.
 */
async function normalizeImageDataUrlForGoogleOcr(
  imageDataUrl: string,
  options: {
    maxDimension?: number;
    quality?: number;
    maxBytes?: number;
    forceReencode?: boolean;
  } = {},
): Promise<{ bytes: Uint8Array; mimeType: string; dataUrl: string }> {
  const maxDimension = options.maxDimension ?? 1800;
  const initialQuality = options.quality ?? 0.88;
  const maxBytes = options.maxBytes ?? GOOGLE_IMAGE_MAX_BYTES;
  const parsed = dataUrlToBytes(imageDataUrl);

  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return { ...parsed, dataUrl: imageDataUrl };
  }

  // Fast path: already a compact JPEG and caller did not ask to force downscale/re-encode
  if (
    !options.forceReencode &&
    parsed.mimeType === 'image/jpeg' &&
    parsed.bytes.byteLength <= maxBytes
  ) {
    return { ...parsed, dataUrl: imageDataUrl };
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode image for Google OCR.'));
      el.src = imageDataUrl;
    });

    const naturalW = Math.max(1, img.naturalWidth || img.width);
    const naturalH = Math.max(1, img.naturalHeight || img.height);
    let scale = Math.min(1, maxDimension / Math.max(naturalW, naturalH));
    let quality = initialQuality;

    for (let attempt = 0; attempt < 4; attempt++) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(naturalW * scale));
      canvas.height = Math.max(1, Math.round(naturalH * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) break;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const outUrl = canvas.toDataURL('image/jpeg', quality);
      const outParsed = dataUrlToBytes(outUrl);
      if (outParsed.bytes.byteLength <= maxBytes || attempt === 3) {
        return { ...outParsed, dataUrl: outUrl };
      }
      scale *= 0.8;
      quality = Math.max(0.65, quality - 0.08);
    }
  } catch {
    // Fall back to original decoded bytes if canvas decode fails
  }

  return { ...parsed, dataUrl: imageDataUrl };
}

export interface GoogleAiScanDocRef {
  googleDocId: string;
  googleDocUrl: string;
}

/**
 * Uploads an image or PDF to the signed-in user's own Google Drive and invokes
 * Google's built-in cloud OCR / document AI converter (billed to $0 on developer account).
 * Includes automatic retries with exponential backoff and ocrLanguage fallback on 5xx/429.
 */
async function convertBytesToGoogleOcrDoc(
  accessToken: string,
  bytes: Uint8Array,
  sourceMimeType: string,
  lang: OcrLanguageId,
  title: string,
  options?: { omitOcrLanguage?: boolean; maxAttempts?: number },
): Promise<GoogleAiScanDocRef> {
  const folderId = await ensureAiScansSubfolder(accessToken);
  const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const metadata = {
    name: `${sanitizeScanTitle(title)} — AI Scan (${stamp})`,
    mimeType: 'application/vnd.google-apps.document',
    parents: [folderId],
    appProperties: {
      docflowType: 'ai-scan',
      ocrLang: lang,
    },
  };

  const initialOcrHint = options?.omitOcrLanguage ? undefined : mapOcrLangToGoogleHint(lang);
  const maxAttempts = Math.max(1, options?.maxAttempts ?? 3);
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    // On retry after a 5xx/400 failure, omit ocrLanguage so Google auto-detects the script
    const ocrHint = attempt === 1 ? initialOcrHint : undefined;
    const { body, boundary } = buildMultipartUploadBody(metadata, sourceMimeType, bytes);
    const params = new URLSearchParams({
      uploadType: 'multipart',
      fields: 'id,name,webViewLink',
    });
    if (ocrHint) {
      params.set('ocrLanguage', ocrHint);
    }

    const url = `${DRIVE_UPLOAD_BASE}/files?${params.toString()}`;
    try {
      const resp = await googleAiFetch(url, accessToken, {
        method: 'POST',
        headers: {
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body,
      });
      await assertGoogleOk(resp, 'Google Account AI Scan');
      const created = (await resp.json()) as { id: string; webViewLink?: string };
      return {
        googleDocId: created.id,
        googleDocUrl:
          created.webViewLink || `https://docs.google.com/document/d/${encodeURIComponent(created.id)}/edit`,
      };
    } catch (err) {
      if (err instanceof DriveAuthError) throw err;
      lastError = err;
      const shouldRetry =
        attempt < maxAttempts &&
        err instanceof GoogleDriveApiError &&
        (isRetryableGoogleStatus(err.status) || (err.status === 400 && Boolean(ocrHint)));
      if (!shouldRetry) {
        throw err;
      }
      await sleep(attempt === 1 ? 650 : 1500);
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Google Account AI Scan failed.');
}

async function createCombinedGoogleScanDocBestEffort(
  accessToken: string,
  fullText: string,
  title: string,
  lang: OcrLanguageId,
): Promise<GoogleAiScanDocRef | null> {
  const cleaned = fullText.trim();
  if (!cleaned) return null;
  try {
    const encoded = new TextEncoder().encode(cleaned);
    return await convertBytesToGoogleOcrDoc(
      accessToken,
      encoded,
      'text/plain; charset=UTF-8',
      lang,
      title,
      { omitOcrLanguage: true, maxAttempts: 1 },
    );
  } catch {
    return null;
  }
}

async function exportGoogleDocText(
  accessToken: string,
  googleDocId: string,
  mimeType: 'text/plain' | 'text/html',
): Promise<string> {
  const url = `${DRIVE_API_BASE}/files/${encodeURIComponent(googleDocId)}/export?mimeType=${encodeURIComponent(mimeType)}`;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const resp = await googleAiFetch(url, accessToken);
      await assertGoogleOk(resp, `Export ${mimeType} from Google AI Scan`);
      const raw = (await resp.text()).replace(/^\uFEFF/, '').trim();
      return mimeType === 'text/plain' ? normalizeIndicText(raw) : raw;
    } catch (err) {
      if (err instanceof DriveAuthError) throw err;
      if (attempt < 2 && err instanceof GoogleDriveApiError && isRetryableGoogleStatus(err.status)) {
        await sleep(600);
        continue;
      }
      throw err;
    }
  }
  return '';
}

/**
 * Post-processes a Google Docs exported .docx archive so any Indic vowel signs (matras),
 * anusvaras, or conjuncts split within or across adjacent Word <w:t> runs are cleanly recombined.
 */
async function normalizeDocxIndicXml(docxBuffer: ArrayBuffer): Promise<Uint8Array> {
  try {
    const zip = await JSZip.loadAsync(docxBuffer);
    const xmlTargets = Object.keys(zip.files).filter((name) =>
      /^word\/(document|header\d*|footer\d*)\.xml$/i.test(name),
    );
    let modified = false;

    for (const xmlPath of xmlTargets) {
      const file = zip.file(xmlPath);
      if (!file) continue;
      const xmlStr = await file.async('string');
      if (!hasIndicChars(xmlStr)) continue;

      const doc = new DOMParser().parseFromString(xmlStr, 'application/xml');
      if (doc.querySelector('parsererror')) continue;

      const paragraphs = Array.from(doc.getElementsByTagName('w:p'));
      for (const p of paragraphs) {
        const textNodes = Array.from(p.getElementsByTagName('w:t'));
        if (textNodes.length === 0) continue;

        // First repair combining marks split across adjacent <w:t> runs inside the same paragraph
        for (let i = 1; i < textNodes.length; i++) {
          const prevEl = textNodes[i - 1];
          const currEl = textNodes[i];
          const prevText = prevEl.textContent || '';
          const currText = currEl.textContent || '';
          const trimmedCurrStart = currText.replace(/^[ \t\u00A0]+/, '');
          if (
            trimmedCurrStart &&
            (startsWithIndicDependentMark(trimmedCurrStart) ||
              endsWithNonTamilVirama(prevText.replace(/[ \t\u00A0]+$/, '')))
          ) {
            const fixedPrev = prevText.replace(/[ \t\u00A0]+$/, '');
            if (fixedPrev !== prevText) prevEl.textContent = fixedPrev;
            if (trimmedCurrStart !== currText) currEl.textContent = trimmedCurrStart;
          }
        }

        // Normalize every individual <w:t> run
        for (const tEl of textNodes) {
          const orig = tEl.textContent || '';
          const fixed = normalizeIndicText(orig);
          if (fixed !== orig) {
            tEl.textContent = fixed;
            if (/^\s|\s$/.test(fixed)) {
              tEl.setAttribute('xml:space', 'preserve');
            }
          }
        }
      }

      const serialized = new XMLSerializer().serializeToString(doc);
      if (serialized !== xmlStr) {
        zip.file(xmlPath, serialized);
        modified = true;
      }
    }

    if (!modified) {
      return new Uint8Array(docxBuffer);
    }
    return await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  } catch {
    return new Uint8Array(docxBuffer);
  }
}

/**
 * Inspects up to 8 pages (skipping pure image cover/poster pages until 3 text-bearing pages
 * are sampled) to detect Indic scripts, broken Indic combining marks, OR legacy print-press
 * PUA fonts (Anu Script / Shree-Lipi / PageMaker) that require visual JPEG Vision OCR.
 */
async function inspectPdfIndicProfile(
  pdfBytes: Uint8Array,
): Promise<{
  numPages: number;
  hasIndic: boolean;
  hasBrokenIndic: boolean;
  hasLegacyPrintPress: boolean;
}> {
  const pdfDoc = await loadPdfJsDocument(pdfBytes);
  try {
    const numPages = pdfDoc.numPages;
    const maxCheck = Math.min(numPages, 8);
    let sample = '';
    let textPagesSampled = 0;
    for (let p = 1; p <= maxCheck; p++) {
      const page = await pdfDoc.getPage(p);
      const tc = await page.getTextContent();
      const pageStr = tc.items
        .map((it) => ('str' in it && typeof it.str === 'string' ? it.str : ''))
        .join('');
      if (pageStr.replace(/\s+/g, '').length >= 12) {
        sample += pageStr + '\n';
        textPagesSampled++;
        if (textPagesSampled >= 3) break;
      }
    }
    const legacyInfo = analyzeLegacyPrintPressText(sample);
    return {
      numPages,
      hasIndic: hasIndicChars(sample),
      hasBrokenIndic: hasBrokenIndicCombining(sample),
      hasLegacyPrintPress: legacyInfo.isLegacyPrintPress,
    };
  } finally {
    await destroyPdfProxy(pdfDoc);
  }
}

export async function exportGoogleScanDocToDocx(
  accessToken: string,
  googleDocId: string,
  title: string,
): Promise<void> {
  const mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  const url = `${DRIVE_API_BASE}/files/${encodeURIComponent(googleDocId)}/export?mimeType=${encodeURIComponent(mime)}`;
  const resp = await googleAiFetch(url, accessToken);
  await assertGoogleOk(resp, 'Export Word (.docx) from Google Account AI');
  const buf = await resp.arrayBuffer();
  const normalizedBytes = await normalizeDocxIndicXml(buf);
  const base = sanitizeScanTitle(title);
  triggerDownload(
    normalizedBytes,
    `${base}.docx`,
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  );
}

export interface GoogleImageOcrResult extends GoogleAiScanDocRef {
  text: string;
  html?: string;
}

/**
 * Fast, high-accuracy OCR for a scanned photo or rendered page image using the user's logged-in Google account.
 * Automatically normalizes image size under Google Drive's 2 MB OCR cap and retries at a safer resolution
 * if Google's OCR converter returns a 500 Internal Error.
 */
export async function runGoogleAccountImageOcr(
  accessToken: string,
  imageDataUrl: string,
  lang: OcrLanguageId,
  title: string,
  options?: { cleanupTempDoc?: boolean },
): Promise<GoogleImageOcrResult> {
  const primary = await normalizeImageDataUrlForGoogleOcr(imageDataUrl, {
    maxDimension: 1800,
    quality: 0.88,
    maxBytes: GOOGLE_IMAGE_MAX_BYTES,
  });

  let docRef: GoogleAiScanDocRef;
  try {
    docRef = await convertBytesToGoogleOcrDoc(
      accessToken,
      primary.bytes,
      primary.mimeType,
      lang,
      title,
    );
  } catch (err) {
    if (!isRecoverableGoogleOcrError(err)) {
      throw err;
    }
    // Retry with a freshly re-encoded, compact white-backed JPEG and auto language detection
    const compact = await normalizeImageDataUrlForGoogleOcr(imageDataUrl, {
      maxDimension: 1280,
      quality: 0.78,
      maxBytes: GOOGLE_IMAGE_RETRY_MAX_BYTES,
      forceReencode: true,
    });
    docRef = await convertBytesToGoogleOcrDoc(
      accessToken,
      compact.bytes,
      compact.mimeType,
      lang,
      title,
      { omitOcrLanguage: true, maxAttempts: 2 },
    );
  }

  try {
    const [text, html] = await Promise.all([
      exportGoogleDocText(accessToken, docRef.googleDocId, 'text/plain'),
      exportGoogleDocText(accessToken, docRef.googleDocId, 'text/html').catch(() => ''),
    ]);
    return {
      text,
      html,
      ...docRef,
    };
  } finally {
    if (options?.cleanupTempDoc) {
      void deleteGoogleDriveFileBestEffort(accessToken, docRef.googleDocId);
    }
  }
}

export interface GooglePdfOcrResult {
  fullText: string;
  summary: string;
  html: string;
  googleDocId?: string;
  googleDocUrl?: string;
  usedOnDeviceNanoSummary: boolean;
}

interface PdfChunkSlice {
  startPage: number;
  endPage: number;
  bytes: Uint8Array;
}

/**
 * Splits a multi-page PDF into small byte-bounded & page-bounded PDF slices
 * (each <= 4 pages and <= 1.5 MB) so every slice stays safely inside Google Drive OCR limits.
 */
async function splitPdfIntoSafeChunks(
  pdfBytes: Uint8Array,
  maxPagesToScan: number,
): Promise<{ totalPages: number; scanPages: number; chunks: PdfChunkSlice[] } | null> {
  try {
    const srcPdf = await loadReadablePdfDocument(pdfBytes);
    const totalPages = srcPdf.getPageCount();
    const scanPages = Math.min(totalPages, Math.max(1, maxPagesToScan));
    const chunks: PdfChunkSlice[] = [];

    let pageIdx = 0;
    while (pageIdx < scanPages) {
      let count = Math.min(GOOGLE_PDF_CHUNK_MAX_PAGES, scanPages - pageIdx);
      let chunkBytes: Uint8Array | null = null;

      while (count >= 1) {
        const sub = await PDFDocument.create();
        const indices = Array.from({ length: count }, (_, i) => pageIdx + i);
        const copied = await sub.copyPages(srcPdf, indices);
        copied.forEach((p) => sub.addPage(p));
        const saved = await sub.save();
        if (saved.byteLength <= GOOGLE_PDF_CHUNK_MAX_BYTES || count === 1) {
          chunkBytes = saved;
          break;
        }
        count = Math.max(1, Math.floor(count / 2));
      }

      if (chunkBytes) {
        chunks.push({
          startPage: pageIdx + 1,
          endPage: pageIdx + count,
          bytes: chunkBytes,
        });
      }
      pageIdx += count;
    }

    return { totalPages, scanPages, chunks };
  } catch {
    return null;
  }
}

async function renderPdfPageToJpegDataUrl(
  pdfDoc: Awaited<ReturnType<typeof loadPdfJsDocument>>,
  pageNumber: number,
  targetMaxDimension = 1650,
  quality = 0.88,
): Promise<string> {
  const page = await pdfDoc.getPage(pageNumber);
  const vp1 = page.getViewport({ scale: 1.0 });
  const longestSide = Math.max(1, vp1.width, vp1.height);
  const adaptiveScale = Math.max(1.25, Math.min(2.35, targetMaxDimension / longestSide));
  const vp = page.getViewport({ scale: adaptiveScale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(vp.width));
  canvas.height = Math.max(1, Math.floor(vp.height));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize canvas for PDF page rendering.');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Scans a specific page range by rendering each page to a clean JPEG and running
 * Google Account Image OCR (with graceful offline OCR fallback if Google rejects a single artwork/corrupt page).
 */
async function ocrRenderedPdfPageRange(
  accessToken: string,
  pdfDoc: Awaited<ReturnType<typeof loadPdfJsDocument>>,
  startPage: number,
  endPage: number,
  totalScanPages: number,
  lang: OcrLanguageId,
  title: string,
  onProgress?: (msg: string) => void,
): Promise<string[]> {
  const pageTexts: string[] = [];

  for (let p = startPage; p <= endPage; p++) {
    onProgress?.(
      `Google Account AI Vision OCR scanning page ${p}/${totalScanPages}...`,
    );
    const dataUrl = await renderPdfPageToJpegDataUrl(pdfDoc, p, 1900, 0.9);
    let pageText = '';

    try {
      const res = await runGoogleAccountImageOcr(
        accessToken,
        dataUrl,
        lang,
        `${title} Page ${p}`,
        { cleanupTempDoc: true },
      );
      pageText = stripCorruptPuaChars(normalizeIndicText(res.text));
    } catch (err) {
      if (err instanceof DriveAuthError) throw err;
      // Single page failed on Google (e.g. painted book cover / complex raster): fall back to offline OCR
      onProgress?.(`Using local OCR fallback for page ${p}/${totalScanPages}...`);
      try {
        const localText = await ocrImageDataUrl(dataUrl, lang, {
          preferOnlineAi: false,
          title: `${title} Page ${p}`,
        });
        pageText = stripCorruptPuaChars(normalizeIndicText(localText));
      } catch {
        pageText = '';
      }
    }

    if (pageText.trim()) {
      pageTexts.push(totalScanPages > 1 ? `--- Page ${p} ---\n${pageText}` : pageText);
    }
    if (p < endPage) {
      await sleep(140);
    }
  }

  return pageTexts;
}

/**
 * Runs fast, resilient Google Account AI OCR across any PDF document:
 * - Small, short PDFs (<= 1.8 MB & <= 6 pages) use fast single-shot upload with automatic fallback on 5xx.
 * - Larger or multi-page scanned PDFs (e.g. 55-page books) automatically split into 2 MB-safe PDF chunks,
 *   falling back per-chunk to clean rendered JPEG Vision OCR and per-page offline OCR if Google returns 500.
 */
export async function runGoogleAccountPdfOcr(
  accessToken: string,
  pdfBytes: Uint8Array,
  lang: OcrLanguageId,
  title: string,
  pageCount: number,
  onProgress?: (msg: string) => void,
): Promise<GooglePdfOcrResult> {
  let fullText = '';
  let html = '';
  let googleDocId: string | undefined;
  let googleDocUrl: string | undefined;

  let detectedPages = Math.max(1, pageCount || 1);
  let hasIndic = false;
  let hasBrokenIndic = false;
  let hasLegacyPrintPress = false;
  try {
    const profile = await inspectPdfIndicProfile(pdfBytes);
    detectedPages = Math.max(1, profile.numPages);
    hasIndic = profile.hasIndic;
    hasBrokenIndic = profile.hasBrokenIndic;
    hasLegacyPrintPress = profile.hasLegacyPrintPress;
  } catch {
    // proceed with caller-supplied pageCount
  }

  // Legacy print-press PUA PDFs (Anu Script / Shree-Lipi / PageMaker) MUST be rendered as crisp
  // images so Google's neural Vision OCR reads the actual printed glyphs instead of Drive reading
  // the raw PUA font bytes as garbage!
  const preferIndicImageVision =
    hasLegacyPrintPress || ((hasIndic || hasBrokenIndic) && detectedPages <= 16);
  const canTryDirectSingleShot =
    !preferIndicImageVision &&
    pdfBytes.byteLength <= GOOGLE_DIRECT_PDF_LIMIT_BYTES &&
    detectedPages <= GOOGLE_DIRECT_PDF_MAX_PAGES;

  let directSucceeded = false;

  if (canTryDirectSingleShot) {
    try {
      onProgress?.('Scanning PDF with your Google Account AI...');
      const docRef = await convertBytesToGoogleOcrDoc(
        accessToken,
        pdfBytes,
        'application/pdf',
        lang,
        title,
      );
      googleDocId = docRef.googleDocId;
      googleDocUrl = docRef.googleDocUrl;
      onProgress?.('Extracting structured Unicode text from Google AI...');
      const [plain, exportedHtml] = await Promise.all([
        exportGoogleDocText(accessToken, docRef.googleDocId, 'text/plain'),
        exportGoogleDocText(accessToken, docRef.googleDocId, 'text/html').catch(() => ''),
      ]);
      // If Google Drive extracted legacy PUA garbage from an embedded print-press font,
      // reject the direct PDF import and re-scan via crisp JPEG Vision OCR!
      if (analyzeLegacyPrintPressText(plain).isLegacyPrintPress) {
        void deleteGoogleDriveFileBestEffort(accessToken, docRef.googleDocId);
        googleDocId = undefined;
        googleDocUrl = undefined;
        hasLegacyPrintPress = true;
        onProgress?.('Detected legacy print-press font — switching to Google Vision image OCR...');
      } else {
        fullText = stripCorruptPuaChars(normalizeIndicText(plain));
        html = exportedHtml;
        directSucceeded = true;
      }
    } catch (err) {
      if (!isRecoverableGoogleOcrError(err)) {
        throw err;
      }
      // Google returned 5xx/400 on direct PDF upload -> fall through to resilient chunked/image OCR
      onProgress?.('Switching to resilient page-by-page Google Account AI scan...');
    }
  }

  if (!directSucceeded) {
    if (preferIndicImageVision || hasLegacyPrintPress) {
      // Render pages to crisp JPEGs for Google's neural Vision OCR so legacy print-press glyphs
      // and Indic matras convert cleanly into pure Unicode NFC!
      const pdfDoc = await loadPdfJsDocument(pdfBytes);
      try {
        const limit = Math.min(
          pdfDoc.numPages,
          hasLegacyPrintPress ? GOOGLE_PDF_SCAN_MAX_PAGES : 16,
        );
        const chunks = await ocrRenderedPdfPageRange(
          accessToken,
          pdfDoc,
          1,
          limit,
          limit,
          lang,
          title,
          onProgress,
        );
        fullText = chunks.join('\n\n');
      } finally {
        await destroyPdfProxy(pdfDoc);
      }
    } else {
      // Split large or multi-page PDFs into 2 MB-safe chunks (<= 4 pages, <= 1.5 MB each)
      // so Google Drive OCR never hits size/timeout 500 Internal Errors!
      onProgress?.(`Preparing ${detectedPages}-page PDF in safe chunks for Google Account AI...`);
      const split = await splitPdfIntoSafeChunks(pdfBytes, GOOGLE_PDF_SCAN_MAX_PAGES);
      let lazyPdfDoc: Awaited<ReturnType<typeof loadPdfJsDocument>> | null = null;
      const getLazyPdfDoc = async () => {
        if (!lazyPdfDoc) {
          lazyPdfDoc = await loadPdfJsDocument(pdfBytes);
        }
        return lazyPdfDoc;
      };

      try {
        const mergedChunks: string[] = [];

        if (split && split.chunks.length > 0) {
          const { scanPages, chunks } = split;
          for (let i = 0; i < chunks.length; i++) {
            const slice = chunks[i];
            const rangeLabel =
              slice.startPage === slice.endPage
                ? `page ${slice.startPage} of ${scanPages}`
                : `pages ${slice.startPage}–${slice.endPage} of ${scanPages}`;

            let chunkSucceeded = false;

            if (slice.bytes.byteLength <= GOOGLE_PDF_CHUNK_MAX_BYTES) {
              onProgress?.(`Google Account AI scanning ${rangeLabel}...`);
              try {
                const docRef = await convertBytesToGoogleOcrDoc(
                  accessToken,
                  slice.bytes,
                  'application/pdf',
                  lang,
                  `${title} (${slice.startPage}-${slice.endPage})`,
                  { maxAttempts: 2 },
                );
                try {
                  const plain = await exportGoogleDocText(
                    accessToken,
                    docRef.googleDocId,
                    'text/plain',
                  );
                  if (analyzeLegacyPrintPressText(plain).isLegacyPrintPress) {
                    chunkSucceeded = false;
                  } else {
                    const cleaned = stripCorruptPuaChars(normalizeIndicText(plain));
                    if (cleaned.trim()) {
                      const header =
                        slice.startPage === slice.endPage
                          ? `--- Page ${slice.startPage} ---`
                          : `--- Pages ${slice.startPage}–${slice.endPage} ---`;
                      mergedChunks.push(scanPages > 1 ? `${header}\n${cleaned}` : cleaned);
                    }
                    chunkSucceeded = true;
                  }
                } finally {
                  void deleteGoogleDriveFileBestEffort(accessToken, docRef.googleDocId);
                }
              } catch (err) {
                if (!isRecoverableGoogleOcrError(err)) {
                  throw err;
                }
                chunkSucceeded = false;
              }
            }

            // If this PDF chunk still hit a Google 500 or single page > 1.5 MB,
            // render ONLY these pages to clean compressed JPEGs and OCR page-by-page!
            if (!chunkSucceeded) {
              onProgress?.(`Retrying ${rangeLabel} via high-compatibility page scan...`);
              const pdfDoc = await getLazyPdfDoc();
              const pageChunks = await ocrRenderedPdfPageRange(
                accessToken,
                pdfDoc,
                slice.startPage,
                slice.endPage,
                scanPages,
                lang,
                title,
                onProgress,
              );
              mergedChunks.push(...pageChunks);
            }

            if (i < chunks.length - 1) {
              await sleep(160);
            }
          }
        } else {
          // pdf-lib could not split this PDF -> render pages via pdfjs-dist
          const pdfDoc = await getLazyPdfDoc();
          const limit = Math.min(pdfDoc.numPages, GOOGLE_PDF_SCAN_MAX_PAGES);
          const pageChunks = await ocrRenderedPdfPageRange(
            accessToken,
            pdfDoc,
            1,
            limit,
            limit,
            lang,
            title,
            onProgress,
          );
          mergedChunks.push(...pageChunks);
        }

        fullText = mergedChunks.join('\n\n');
      } finally {
        if (lazyPdfDoc) {
          await destroyPdfProxy(lazyPdfDoc);
        }
      }
    }

    // Save ONE clean combined Google Doc in Drive (best-effort) so "Open in Google Docs" works cleanly
    if (fullText.trim() && !googleDocId) {
      onProgress?.('Saving combined Google AI scan document...');
      const combinedRef = await createCombinedGoogleScanDocBestEffort(
        accessToken,
        fullText,
        title,
        lang,
      );
      if (combinedRef) {
        googleDocId = combinedRef.googleDocId;
        googleDocUrl = combinedRef.googleDocUrl;
      }
    }
  }

  // Try Chrome on-device Gemini Nano for an enhanced abstractive summary if available; otherwise local Unicode summarizer
  let usedOnDeviceNanoSummary = false;
  let summary = '';
  if (fullText.trim().length > 40) {
    const nanoSummary = await tryBrowserOnDeviceAiText(
      'You are a concise document summarizer. Return a clean 4-bullet executive summary with key facts, dates, and numbers in the same language as the document.',
      `Summarize this document ("${title}"):\n\n${fullText.slice(0, 12000)}`,
    );
    if (nanoSummary) {
      summary = nanoSummary;
      usedOnDeviceNanoSummary = true;
    }
  }
  if (!summary) {
    summary = buildLocalExecutiveSummary(fullText, Math.max(1, detectedPages));
  }

  return {
    fullText,
    summary,
    html,
    googleDocId,
    googleDocUrl,
    usedOnDeviceNanoSummary,
  };
}

/**
 * Direct PDF -> Editable Word (.docx) conversion powered by the user's logged-in Google account.
 * Preserves Telugu, Tamil, Hindi, and English Unicode, headings, tables, and embedded images.
 */
export async function exportPdfToWordWithGoogleAccount(
  accessToken: string,
  pdfBytes: Uint8Array,
  lang: OcrLanguageId,
  title: string,
  onProgress?: (msg: string) => void,
): Promise<GoogleAiScanDocRef> {
  // For Indic PDFs or PDFs exceeding Google Drive's safe single-shot OCR limits (1.8 MB / 6 pages),
  // use our resilient chunked Google Account AI scan + normalized Word export.
  let useChunkedWordRoute = pdfBytes.byteLength > GOOGLE_DIRECT_PDF_LIMIT_BYTES;
  let totalPages = 1;
  try {
    const profile = await inspectPdfIndicProfile(pdfBytes);
    totalPages = profile.numPages;
    if (
      profile.numPages > GOOGLE_DIRECT_PDF_MAX_PAGES ||
      ((profile.hasIndic || profile.hasBrokenIndic) && profile.numPages <= 12)
    ) {
      useChunkedWordRoute = true;
    }
  } catch {
    // keep size-based decision
  }

  if (!useChunkedWordRoute) {
    try {
      onProgress?.('Converting PDF with your Google Account AI...');
      const docRef = await convertBytesToGoogleOcrDoc(
        accessToken,
        pdfBytes,
        'application/pdf',
        lang,
        title,
      );
      onProgress?.('Downloading editable Word (.docx) from Google AI...');
      await exportGoogleScanDocToDocx(accessToken, docRef.googleDocId, title);
      return docRef;
    } catch (err) {
      if (!isRecoverableGoogleOcrError(err)) {
        throw err;
      }
      // Fall through to resilient chunked route on Google 5xx
    }
  }

  const scanned = await runGoogleAccountPdfOcr(
    accessToken,
    pdfBytes,
    lang,
    title,
    totalPages,
    onProgress,
  );
  const pages = parseGoogleHtmlToLayoutPages(scanned.html, scanned.fullText);
  const { exportLayoutToDocx } = await import('./officeConverter');
  onProgress?.('Building editable Word (.docx)...');
  await exportLayoutToDocx(pages, title);
  return {
    googleDocId: scanned.googleDocId || '',
    googleDocUrl: scanned.googleDocUrl || '',
  };
}

/**
 * Parses Google Docs exported HTML safely with DOMParser (no HTML injection)
 * into LayoutPage[] blocks so Excel (.xlsx) and PowerPoint (.pptx) exports get
 * clean headings, paragraphs, and tables in Telugu, Tamil, Hindi, and English.
 */
export function parseGoogleHtmlToLayoutPages(
  html: string,
  fallbackText: string,
  widthPt = 595,
  heightPt = 842,
): LayoutPage[] {
  const blocks: LayoutBlock[] = [];
  let yCursor = 6;

  if (html.trim()) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const body = doc.body;
    if (body) {
      const elements = Array.from(body.querySelectorAll('h1, h2, h3, h4, p, li, table'));
      const seenInsideTable = new Set<Element>();

      for (const el of elements) {
        if (seenInsideTable.has(el)) continue;
        const tag = el.tagName.toLowerCase();

        if (tag === 'table') {
          el.querySelectorAll('p, li, h1, h2, h3, h4').forEach((child) => seenInsideTable.add(child));
          const rows: string[][] = [];
          el.querySelectorAll('tr').forEach((tr) => {
            const cells = Array.from(tr.querySelectorAll('th, td')).map((td) =>
              normalizeIndicText((td.textContent || '').replace(/\s+/g, ' ').trim()),
            );
            if (cells.some((c) => c.length > 0)) {
              rows.push(cells);
            }
          });
          if (rows.length > 0) {
            const maxCols = Math.max(...rows.map((r) => r.length));
            const normalizedRows = rows.map((r) => {
              const copy = [...r];
              while (copy.length < maxCols) copy.push('');
              return copy;
            });
            const rowHeightPct = Math.min(45, Math.max(8, normalizedRows.length * 3.8));
            blocks.push({
              type: 'table',
              xPct: 6,
              yPct: yCursor,
              widthPct: 88,
              heightPct: rowHeightPct,
              columnIndex: 0,
              fontSizePt: 10,
              colorHex: '#0F172A',
              headerBgHex: '#EFF6FF',
              rows: normalizedRows,
            });
            yCursor += rowHeightPct + 2.5;
          }
          continue;
        }

        const text = normalizeIndicText((el.textContent || '').replace(/\s+/g, ' ').trim());
        if (!text) continue;

        const isHeading = tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4';
        const fontSizePt = tag === 'h1' ? 18 : tag === 'h2' ? 15 : tag === 'h3' ? 13 : isHeading ? 12 : 11;
        const blockHeightPct = Math.min(24, Math.max(3.5, Math.ceil(text.length / 78) * 3.2));
        blocks.push({
          type: isHeading ? 'heading' : 'paragraph',
          xPct: 6,
          yPct: yCursor,
          widthPct: 88,
          heightPct: blockHeightPct,
          columnIndex: 0,
          text: tag === 'li' ? `• ${text}` : text,
          fontSizePt,
          bold: isHeading,
          colorHex: '#0F172A',
          align: 'left',
        });
        yCursor += blockHeightPct + 1.8;
      }
    }
  }

  // Fallback to plain text lines if HTML had no parseable elements
  if (blocks.length === 0 && fallbackText.trim()) {
    const paragraphs = normalizeIndicText(fallbackText)
      .replace(/\r/g, '')
      .split(/\n+/)
      .map((p) => normalizeIndicText(p.replace(/\s+/g, ' ').trim()))
      .filter((p) => p.length > 0 && !/^---\s*Page\s+\d+\s*---$/i.test(p));
    for (let i = 0; i < paragraphs.length; i++) {
      const text = paragraphs[i];
      const isHeading = i === 0 && text.length < 90;
      const h = Math.min(24, Math.max(4, Math.ceil(text.length / 80) * 3.2));
      blocks.push({
        type: isHeading ? 'heading' : 'paragraph',
        xPct: 6,
        yPct: yCursor,
        widthPct: 88,
        heightPct: h,
        columnIndex: 0,
        text,
        fontSizePt: isHeading ? 16 : 11,
        bold: isHeading,
        colorHex: '#0F172A',
        align: 'left',
      });
      yCursor += h + 2;
    }
  }

  // Split into clean page-sized chunks (~90% vertical span per slide/page)
  const pages: LayoutPage[] = [];
  let currentBlocks: LayoutBlock[] = [];
  let localY = 6;

  for (const blk of blocks) {
    if (localY + blk.heightPct > 94 && currentBlocks.length > 0) {
      pages.push({
        pageNumber: pages.length + 1,
        widthPt,
        heightPt,
        backgroundColor: '#FFFFFF',
        columnCount: 1,
        pageCanvasDataUrl: '',
        blocks: currentBlocks,
      });
      currentBlocks = [];
      localY = 6;
    }
    currentBlocks.push({ ...blk, yPct: localY });
    localY += blk.heightPct + 2;
  }

  if (currentBlocks.length > 0) {
    pages.push({
      pageNumber: pages.length + 1,
      widthPt,
      heightPt,
      backgroundColor: '#FFFFFF',
      columnCount: 1,
      pageCanvasDataUrl: '',
      blocks: currentBlocks,
    });
  }

  return pages;
}

/**
 * Fast canvas ink-band detector for stylized covers/posters when Tesseract finds too few boxes.
 * Scans horizontal pixel-contrast bands inside detected columns so OCR lines map onto real
 * visual text rows instead of blind stacked strips piled at y=0.92.
 */
function detectVisualTextBandsFromCanvas(
  canvas: HTMLCanvasElement,
  pageNumber: number,
  pageHeightPt: number,
  verticalGutters: number[],
): DetectedTextRegion[] {
  if (canvas.width < 40 || canvas.height < 40) return [];
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  let imgData: ImageData;
  try {
    imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  } catch {
    return [];
  }
  const { data, width: cw, height: ch } = imgData;
  const cols: Array<[number, number]> = [];
  const validGutters = verticalGutters
    .filter((g) => g >= 0.25 && g <= 0.75)
    .sort((a, b) => a - b);
  if (validGutters.length === 1) {
    cols.push([0.03, validGutters[0] - 0.01], [validGutters[0] + 0.01, 0.97]);
  } else {
    cols.push([0.04, 0.96]);
  }

  const bands: DetectedTextRegion[] = [];
  const stepX = Math.max(2, Math.floor(cw / 220));
  const stepY = Math.max(2, Math.floor(ch / 300));

  for (const [colL, colR] of cols) {
    const xStart = Math.max(0, Math.floor(colL * cw));
    const xEnd = Math.min(cw - 1, Math.ceil(colR * cw));
    const colW = Math.max(1, xEnd - xStart);

    const rowActive: boolean[] = [];
    const rowMinX: number[] = [];
    const rowMaxX: number[] = [];
    const rowsY: number[] = [];

    for (let y = Math.floor(ch * 0.03); y < Math.floor(ch * 0.97); y += stepY) {
      let edgeHits = 0;
      let totalChecks = 0;
      let minEx = xEnd;
      let maxEx = xStart;
      let prevLum = -1;
      for (let x = xStart; x < xEnd; x += stepX) {
        const off = (y * cw + x) * 4;
        const lum = 0.299 * data[off] + 0.587 * data[off + 1] + 0.114 * data[off + 2];
        if (prevLum >= 0) {
          totalChecks++;
          if (Math.abs(lum - prevLum) > 42) {
            edgeHits++;
            if (x < minEx) minEx = x;
            if (x > maxEx) maxEx = x;
          }
        }
        prevLum = lum;
      }
      const edgeDensity = edgeHits / Math.max(1, totalChecks);
      // Text rows have crisp high-frequency stroke edges (typically 3%-45% transitions),
      // whereas solid backgrounds have <2% and dense photographic foliage often spans huge vertical blocks
      const active = edgeHits >= 4 && edgeDensity >= 0.035 && edgeDensity <= 0.55;
      rowsY.push(y);
      rowActive.push(active);
      rowMinX.push(minEx);
      rowMaxX.push(maxEx);
    }

    let i = 0;
    while (i < rowActive.length) {
      if (!rowActive[i]) {
        i++;
        continue;
      }
      const startI = i;
      let minX = rowMinX[i];
      let maxX = rowMaxX[i];
      while (i < rowActive.length && rowActive[i]) {
        if (rowMinX[i] < minX) minX = rowMinX[i];
        if (rowMaxX[i] > maxX) maxX = rowMaxX[i];
        i++;
      }
      const endI = i - 1;
      const y0 = rowsY[startI];
      const y1 = rowsY[endI] + stepY;
      const bandH = (y1 - y0) / ch;
      const bandW = Math.max(0.06, (maxX - minX) / cw);
      // Skip noise slivers (<1%) and huge photo blocks (>11% page height)
      if (bandH < 0.011 || bandH > 0.11 || bandW < 0.06) continue;
      if ((maxX - minX) / colW < 0.08) continue;

      const xNorm = Math.max(0.02, Math.min(0.92, (minX - stepX * 2) / cw));
      const yNorm = Math.max(0.02, Math.min(0.95, y0 / ch));
      const wNorm = Math.min(0.96 - xNorm, bandW + (stepX * 4) / cw);
      const baselineY = Math.min(0.98, yNorm + bandH * 0.8);
      bands.push({
        id: `${makeRegionEditId(pageNumber, xNorm, baselineY)}_band${bands.length}`,
        pageNumber,
        text: '',
        x: xNorm,
        y: yNorm,
        width: wNorm,
        height: bandH,
        baselineY,
        maxWidth: Math.min(0.96 - xNorm, Math.max(wNorm, colR - xNorm)),
        fontSizePt: Math.max(9, Math.min(28, Math.round(bandH * pageHeightPt * 0.72))),
        fontFamily: 'Helvetica',
        colorHex: '#0F172A',
        bgHex: '#FFFFFF',
        bold: bandH * pageHeightPt >= 16,
        italic: false,
        underline: false,
      });
    }
  }
  return bands;
}

/**
 * Distributes words of a clean Unicode paragraph across exact individual native PDF line boxes
 * proportionally to each line's visual width capacity so every original PDF line remains
 * individually clickable in place with its exact column, font size, color, and baseline.
 */
function distributeWordsAcrossLineBoxes(
  text: string,
  lineBoxes: DetectedTextRegion[],
): DetectedTextRegion[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0 || lineBoxes.length === 0) return [];
  if (lineBoxes.length === 1) {
    return [{ ...lineBoxes[0], text: words.join(' '), charEnds: undefined }];
  }
  if (words.length <= lineBoxes.length) {
    // Fewer words than boxes: map words cleanly into the first N boxes (preserving top alignment)
    return words.map((w, i) => ({
      ...lineBoxes[i],
      text: w,
      charEnds: undefined,
    }));
  }

  const capacities = lineBoxes.map((b) =>
    Math.max(4, (b.width * 100) / Math.max(6, b.fontSizePt || 11)),
  );
  const totalCap = capacities.reduce((s, c) => s + c, 0);
  const totalChars = words.reduce((s, w) => s + w.length + 1, 0);

  const out: DetectedTextRegion[] = [];
  let wordIdx = 0;
  for (let i = 0; i < lineBoxes.length && wordIdx < words.length; i++) {
    if (i === lineBoxes.length - 1) {
      out.push({
        ...lineBoxes[i],
        text: words.slice(wordIdx).join(' '),
        charEnds: undefined,
      });
      break;
    }
    const targetChars = (capacities[i] / totalCap) * totalChars;
    const remainingBoxes = lineBoxes.length - 1 - i;
    const maxTake = Math.max(1, words.length - wordIdx - remainingBoxes);
    const chosen: string[] = [];
    let accChars = 0;
    while (chosen.length < maxTake && wordIdx < words.length) {
      const nextW = words[wordIdx];
      if (chosen.length > 0 && accChars + nextW.length * 0.55 > targetChars) {
        break;
      }
      chosen.push(nextW);
      accChars += nextW.length + 1;
      wordIdx++;
    }
    if (chosen.length === 0 && wordIdx < words.length) {
      chosen.push(words[wordIdx++]);
    }
    out.push({
      ...lineBoxes[i],
      text: chosen.join(' '),
      charEnds: undefined,
    });
  }
  return out;
}

/**
 * Hybrid Google Account AI + exact bounding-box detection for fast, accurate PDF editing.
 * Uses Google's neural OCR (for crisp Telugu/Tamil/Hindi/English accuracy) fused onto
 * the page's exact native PDF line geometry (when available, e.g. legacy print-press PDFs)
 * or local OCR / canvas ink-band geometry so users can edit and move text accurately in place.
 */
export async function detectEditableRegionsWithGoogleAccount(
  accessToken: string,
  canvas: HTMLCanvasElement,
  pageNumber: number,
  pageHeightPt: number,
  lang: OcrLanguageId,
  title: string,
  extraGutters?: number[],
  nativeBoxHints?: DetectedTextRegion[],
): Promise<{ regions: DetectedTextRegion[]; googleDocUrl: string; lineCount: number }> {
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.9);
  const verticalGutters =
    extraGutters ?? extractRasterPrimitivesFromCanvas(canvas, 595, pageHeightPt).verticalGutterPcts;
  const hasNativeHints = Boolean(nativeBoxHints && nativeBoxHints.length > 0);

  // Run Google Account AI Vision OCR. Only run Tesseract geometry detection when exact native PDF
  // line boxes were NOT already provided (on legacy print-press pages, the PDF already gives us
  // 100% pixel-exact line bounding boxes, column edges, font sizes, bold/italic & colors!).
  const [googleRes, localRes] = await Promise.all([
    runGoogleAccountImageOcr(accessToken, jpegDataUrl, lang, `${title} Page ${pageNumber}`, {
      cleanupTempDoc: true,
    }).catch((err) => {
      if (err instanceof DriveAuthError) throw err;
      return { text: '', html: '', googleDocId: '', googleDocUrl: '' } as GoogleImageOcrResult;
    }),
    hasNativeHints
      ? Promise.resolve({ regions: nativeBoxHints!, text: '' })
      : ocrCanvasToRegions(canvas, pageNumber, pageHeightPt, lang, {
          preferOnlineAi: false,
          title,
          extraGutters: verticalGutters,
        }).catch(() => ({
          regions: [] as DetectedTextRegion[],
          text: '',
        })),
  ]);

  const googleLines = googleRes.text
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => stripCorruptPuaChars(normalizeIndicText(line.replace(/\s+/g, ' ').trim())))
    .filter((line) => line.length > 0);

  // Extract inline HTML formatting cues (bold/italic/underline/font-family) returned by Google Docs OCR
  const htmlStyleByNorm = new Map<
    string,
    { bold: boolean; italic: boolean; underline: boolean; fontFamily?: 'Helvetica' | 'Times' | 'Courier' }
  >();
  if (googleRes.html && typeof DOMParser !== 'undefined') {
    try {
      const doc = new DOMParser().parseFromString(googleRes.html, 'text/html');
      doc.querySelectorAll('p, td, th, li, h1, h2, h3, h4, span').forEach((el) => {
        const txt = stripCorruptPuaChars(
          normalizeIndicText((el.textContent || '').replace(/\s+/g, ' ').trim()),
        );
        if (!txt) return;
        const styleAttr = (el.getAttribute('style') || '').toLowerCase();
        const bold =
          /^H[1-4]$/.test(el.tagName) ||
          Boolean(el.querySelector('b, strong')) ||
          /font-weight\s*:\s*(bold|[6-9]00)/.test(styleAttr);
        const italic =
          Boolean(el.querySelector('i, em')) || /font-style\s*:\s*italic/.test(styleAttr);
        const underline =
          Boolean(el.querySelector('u')) || /text-decoration[^;]*underline/.test(styleAttr);
        const famMatch = styleAttr.match(/font-family\s*:\s*([^;]+)/);
        const detectedFamily = famMatch ? classifyPdfFontFamily(famMatch[1]) : undefined;
        const hasNonDefaultFam = detectedFamily && detectedFamily !== 'Helvetica';
        if (bold || italic || underline || hasNonDefaultFam) {
          const key = txt.toLowerCase();
          const prev = htmlStyleByNorm.get(key);
          htmlStyleByNorm.set(key, {
            bold: Boolean(prev?.bold || bold),
            italic: Boolean(prev?.italic || italic),
            underline: Boolean(prev?.underline || underline),
            fontFamily: prev?.fontFamily || (hasNonDefaultFam ? detectedFamily : undefined),
          });
        }
      });
    } catch {
      // Ignore DOMParser edge cases
    }
  }

  const applyHtmlAndPixelStyles = (regs: DetectedTextRegion[]): DetectedTextRegion[] => {
    const seenIds = new Set<string>();
    const withHtml = regs
      .map((r, idx) => {
        const clean = stripCorruptPuaChars(normalizeIndicText(r.text));
        if (!clean) return null;
        let uniqueId = r.id || `sejda_p${pageNumber}_g_${idx}`;
        if (seenIds.has(uniqueId)) {
          let suffix = 1;
          while (seenIds.has(`${uniqueId}_${suffix}`)) suffix++;
          uniqueId = `${uniqueId}_${suffix}`;
        }
        seenIds.add(uniqueId);
        const hint = htmlStyleByNorm.get(clean.trim().toLowerCase());
        const resolvedFamily =
          hint?.fontFamily || (r.fontFamily !== 'Helvetica' ? r.fontFamily : 'Helvetica');
        // Always build a proper Unicode webfont stack for non-Latin text (never inherit legacy PUA font names!)
        const resolvedCssFont = hasNonLatinScript(clean)
          ? buildWorldCssFontStack(resolvedFamily, clean)
          : hasNativeHints
            ? undefined
            : r.cssFont;
        return {
          ...r,
          id: uniqueId,
          text: clean,
          charEnds: undefined,
          fontFamily: resolvedFamily,
          cssFont: resolvedCssFont,
          bold: Boolean(r.bold || hint?.bold),
          italic: Boolean(r.italic || hint?.italic),
          underline: Boolean(r.underline || hint?.underline),
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);
    return enrichOcrRegionStylesFromCanvas(canvas, sampleRegionColorsFromCanvas(canvas, withHtml));
  };

  // CRITICAL: Sort geometry boxes in TRUE multi-column / multi-section reading order
  // (Full-width Header -> Left Column top-to-bottom -> Right Column top-to-bottom -> Footer)
  // so box order matches Google Vision OCR's column-by-column reading order!
  const sortedLocal = orderRegionsInReadingOrder(localRes.regions);

  if (googleLines.length === 0) {
    // NEVER return raw PUA legacy native hints if Google Vision OCR failed to return text!
    if (hasNativeHints) {
      return {
        regions: [],
        googleDocUrl: googleRes.googleDocUrl,
        lineCount: 0,
      };
    }
    const styled = applyHtmlAndPixelStyles(sortedLocal);
    return {
      regions: styled,
      googleDocUrl: googleRes.googleDocUrl,
      lineCount: styled.length,
    };
  }

  // Helper: groups consecutive wrapped lines within the SAME column into visual paragraphs
  // while keeping references to each individual native line box for crisp line-level restoration.
  const groupColumnLinesIntoParagraphGroups = (
    ordered: DetectedTextRegion[],
  ): Array<{ box: DetectedTextRegion; lines: DetectedTextRegion[] }> => {
    const groups: Array<{ box: DetectedTextRegion; lines: DetectedTextRegion[] }> = [];
    for (const line of ordered) {
      const prevGroup = groups[groups.length - 1];
      if (prevGroup) {
        const prevBox = prevGroup.box;
        const lastLine = prevGroup.lines[prevGroup.lines.length - 1];
        const sameColumnX =
          Math.abs(line.x - prevBox.x) <= 0.065 &&
          Math.abs(line.x + line.width - (prevBox.x + prevBox.width)) <= 0.18;
        const vertGap = line.y - (lastLine.y + lastLine.height);
        const similarSize = Math.abs(line.fontSizePt - lastLine.fontSizePt) <= 2.2;
        const sameBold = Boolean(line.bold) === Boolean(lastLine.bold);
        if (
          sameColumnX &&
          similarSize &&
          sameBold &&
          vertGap >= -0.008 &&
          vertGap <= Math.max(0.018, lastLine.height * 0.95)
        ) {
          const newX = Math.min(prevBox.x, line.x);
          const newX1 = Math.max(prevBox.x + prevBox.width, line.x + line.width);
          const newY1 = Math.max(prevBox.y + prevBox.height, line.y + line.height);
          prevBox.x = newX;
          prevBox.width = newX1 - newX;
          prevBox.height = newY1 - prevBox.y;
          prevBox.baselineY = Math.min(0.99, newY1 - 0.002);
          prevBox.text = `${prevBox.text} ${line.text}`.trim();
          prevGroup.lines.push(line);
          continue;
        }
      }
      groups.push({ box: { ...line }, lines: [line] });
    }
    return groups;
  };

  // Case 1: Exact native PDF line boxes (legacy print-press magazines like Pages 3-34)
  // Fuse Google Vision's clean Unicode Telugu/Indic paragraphs directly back onto EVERY exact native line box!
  if (hasNativeHints && sortedLocal.length > 0) {
    const lineRatio =
      Math.max(sortedLocal.length, googleLines.length) /
      Math.max(1, Math.min(sortedLocal.length, googleLines.length));

    let mapped: DetectedTextRegion[] = [];

    if (lineRatio <= 1.2) {
      // Nearly 1-to-1 line count match
      if (googleLines.length <= sortedLocal.length) {
        mapped = googleLines.map((gl, idx) => ({
          ...sortedLocal[idx],
          text: gl,
          charEnds: undefined,
        }));
      } else {
        // Slightly more Google lines than native boxes -> distribute extra lines proportionally across native boxes
        mapped = distributeWordsAcrossLineBoxes(googleLines.join(' '), sortedLocal);
      }
    } else {
      // Google Docs OCR merged wrapped lines into paragraphs (very common on 2-column magazines!)
      const paraGroups = groupColumnLinesIntoParagraphGroups(sortedLocal);
      if (paraGroups.length > 0 && paraGroups.length <= googleLines.length * 1.45) {
        // Assign Google lines to visual paragraph groups by proportional line-capacity weight,
        // then word-wrap each paragraph cleanly back onto its exact individual native line boxes!
        const paraWeights = paraGroups.map((pg) =>
          pg.lines.reduce(
            (sum, ln) => sum + Math.max(4, (ln.width * 100) / Math.max(6, ln.fontSizePt || 11)),
            0,
          ),
        );
        const totalParaWeight = paraWeights.reduce((a, b) => a + b, 0);
        const totalGoogleChars = Math.max(
          1,
          googleLines.reduce((sum, l) => sum + l.length, 0),
        );

        let gCursor = 0;
        for (let pi = 0; pi < paraGroups.length && gCursor < googleLines.length; pi++) {
          const pg = paraGroups[pi];
          if (pi === paraGroups.length - 1) {
            const combined = googleLines.slice(gCursor).join(' ');
            mapped.push(...distributeWordsAcrossLineBoxes(combined, pg.lines));
            gCursor = googleLines.length;
            break;
          }
          const remainingParas = paraGroups.length - 1 - pi;
          const maxTake = Math.max(1, googleLines.length - gCursor - remainingParas);
          const targetChars = (paraWeights[pi] / Math.max(1, totalParaWeight)) * totalGoogleChars;
          const picked: string[] = [];
          let acc = 0;
          while (picked.length < maxTake && gCursor < googleLines.length) {
            const gl = googleLines[gCursor];
            if (picked.length > 0 && acc + gl.length * 0.55 > targetChars) break;
            picked.push(gl);
            acc += gl.length + 1;
            gCursor++;
          }
          if (picked.length === 0 && gCursor < googleLines.length) {
            picked.push(googleLines[gCursor++]);
          }
          mapped.push(...distributeWordsAcrossLineBoxes(picked.join(' '), pg.lines));
        }
      } else {
        // Fallback: distribute all clean Google Unicode words smoothly across all reading-order native lines
        mapped = distributeWordsAcrossLineBoxes(googleLines.join(' '), sortedLocal);
      }
    }

    const styled = applyHtmlAndPixelStyles(mapped);
    return {
      regions: styled,
      googleDocUrl: googleRes.googleDocUrl,
      lineCount: styled.length,
    };
  }

  // Case 2: Scanned / image-based page with local OCR boxes
  // CRITICAL: Always preserve Tesseract's pixel-exact line bounding boxes (`sortedLocal`) whenever available!
  // Only fall back to canvas ink-band detection when Tesseract found 0-1 boxes (e.g. heavily stylized cover art).
  let visualBoxes = sortedLocal;
  const usingLocalTesseractBoxes = sortedLocal.length >= 2;
  if (!usingLocalTesseractBoxes && visualBoxes.length < Math.ceil(googleLines.length * 0.45)) {
    const canvasBands = orderRegionsInReadingOrder(
      detectVisualTextBandsFromCanvas(canvas, pageNumber, pageHeightPt, verticalGutters),
    );
    if (canvasBands.length > visualBoxes.length) {
      visualBoxes = canvasBands;
    }
  }

  if (visualBoxes.length > 0) {
    // Unicode-aware similarity scorer (works across Latin, Devanagari, Telugu, Tamil, Kannada, Malayalam, Arabic, CJK, etc.)
    const normUnicode = (s: string) =>
      s
        .normalize('NFKC')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ')
        .trim();

    const tokenize = (s: string) => {
      const n = normUnicode(s);
      return n ? n.split(/\s+/).filter(Boolean) : [];
    };

    const bigrams = (s: string): Map<string, number> => {
      const compact = normUnicode(s).replace(/\s+/g, '');
      const map = new Map<string, number>();
      if (compact.length < 2) {
        if (compact) map.set(compact, 1);
        return map;
      }
      for (let i = 0; i < compact.length - 1; i++) {
        const bg = compact.slice(i, i + 2);
        map.set(bg, (map.get(bg) || 0) + 1);
      }
      return map;
    };

    const lineSimilarity = (a: string, b: string): number => {
      const tokA = tokenize(a);
      const tokB = tokenize(b);
      if (tokA.length === 0 || tokB.length === 0) return 0;

      // Word Jaccard / overlap
      const setB = new Set(tokB);
      let wordHits = 0;
      for (const t of tokA) if (setB.has(t)) wordHits++;
      const wordScore = (2 * wordHits) / (tokA.length + tokB.length);

      // Character bigram Dice (robust against minor Tesseract OCR typos & Indic matra variations)
      const bgA = bigrams(a);
      const bgB = bigrams(b);
      let bgHits = 0;
      let totalA = 0;
      let totalB = 0;
      for (const [k, v] of bgA.entries()) {
        totalA += v;
        const bv = bgB.get(k) || 0;
        bgHits += Math.min(v, bv);
      }
      for (const v of bgB.values()) totalB += v;
      const diceScore = totalA + totalB > 0 ? (2 * bgHits) / (totalA + totalB) : 0;

      // Length ratio guard: prevents matching a 2-word line to a 20-word merged paragraph directly
      const lenA = Math.max(1, normUnicode(a).length);
      const lenB = Math.max(1, normUnicode(b).length);
      const lenRatio = Math.min(lenA, lenB) / Math.max(lenA, lenB);

      return Math.max(wordScore, diceScore) * (0.45 + 0.55 * lenRatio);
    };

    // Anchor-Verified Alignment for Tesseract pixel-exact boxes:
    // NEVER blindly map `visualBoxes[i] = googleLines[i]` (if Google skips 1 header/stamp or merges 2 lines,
    // blind index mapping shifts EVERY subsequent line off by 1-3 lines!).
    // Instead, match each pixel-exact local box ONLY to a Google line (or a contiguous sub-slice of a merged
    // Google paragraph) that genuinely matches its text content, preserving the box's own text when unsure.
    if (usingLocalTesseractBoxes && visualBoxes === sortedLocal) {
      const usedGoogleIdx = new Set<number>();
      let lastMatchedGoogleIdx = -1;

      // Pre-split merged Google paragraphs into word arrays for sub-slice matching when Google merged wrapped lines
      const googleWordArrays = googleLines.map((gl) => gl.trim().split(/\s+/).filter(Boolean));
      const googleWordCursor = googleLines.map(() => 0);

      const aligned = sortedLocal.map((box, boxIdx) => {
        const localText = (box.text || '').trim();
        const localTokens = tokenize(localText);
        if (localTokens.length === 0) return box;

        // 1. Search for best direct 1-to-1 Google line match within a generous monotonic reading-order window
        const expectedGIdx = Math.round((boxIdx / Math.max(1, sortedLocal.length)) * googleLines.length);
        const searchStart = Math.max(0, Math.min(lastMatchedGoogleIdx + 1, expectedGIdx - 6));
        const searchEnd = Math.min(
          googleLines.length - 1,
          Math.max(lastMatchedGoogleIdx + 10, expectedGIdx + 8),
        );

        let bestIdx = -1;
        let bestScore = 0;

        for (let gi = searchStart; gi <= searchEnd; gi++) {
          if (usedGoogleIdx.has(gi)) continue;
          const gLine = googleLines[gi];
          const sim = lineSimilarity(localText, gLine);
          // Slight proximity preference so identical repeated lines (e.g. "Total", "Yes") stay in reading order
          const distPenalty = Math.abs(gi - Math.max(0, lastMatchedGoogleIdx + 1)) * 0.012;
          const adjScore = sim - distPenalty;
          if (sim >= 0.34 && adjScore > bestScore) {
            bestScore = adjScore;
            bestIdx = gi;
          }
        }

        if (bestIdx >= 0) {
          usedGoogleIdx.add(bestIdx);
          lastMatchedGoogleIdx = Math.max(lastMatchedGoogleIdx, bestIdx);
          return { ...box, text: googleLines[bestIdx], charEnds: undefined };
        }

        // 2. Check if Google merged multiple wrapped visual lines into one longer paragraph line:
        //    match a contiguous word sub-slice of the expected Google paragraph!
        const paraWindowStart = Math.max(0, Math.min(lastMatchedGoogleIdx, expectedGIdx - 3));
        const paraWindowEnd = Math.min(googleLines.length - 1, expectedGIdx + 4);
        let bestSliceText = '';
        let bestSliceScore = 0;
        let bestSliceParaIdx = -1;
        let bestSliceEndWord = 0;

        for (let gi = paraWindowStart; gi <= paraWindowEnd; gi++) {
          if (usedGoogleIdx.has(gi)) continue;
          const words = googleWordArrays[gi];
          if (words.length < localTokens.length + 2) continue;
          const startW = googleWordCursor[gi];
          if (startW >= words.length) continue;

          const minLen = Math.max(1, localTokens.length - 2);
          const maxLen = Math.min(words.length - startW, localTokens.length + 3);
          const maxOffset = Math.min(words.length - 1, startW + Math.max(6, localTokens.length * 2));

          for (let offset = startW; offset <= maxOffset; offset++) {
            for (let len = minLen; len <= maxLen && offset + len <= words.length; len++) {
              const candidate = words.slice(offset, offset + len).join(' ');
              const sim = lineSimilarity(localText, candidate);
              if (sim >= 0.42 && sim > bestSliceScore) {
                bestSliceScore = sim;
                bestSliceText = candidate;
                bestSliceParaIdx = gi;
                bestSliceEndWord = offset + len;
              }
            }
          }
        }

        if (bestSliceParaIdx >= 0 && bestSliceText) {
          googleWordCursor[bestSliceParaIdx] = bestSliceEndWord;
          if (bestSliceEndWord >= googleWordArrays[bestSliceParaIdx].length) {
            usedGoogleIdx.add(bestSliceParaIdx);
          }
          lastMatchedGoogleIdx = Math.max(lastMatchedGoogleIdx, bestSliceParaIdx);
          return { ...box, text: bestSliceText, charEnds: undefined };
        }

        // 3. No confident match in Google output (Google skipped or reordered this line):
        //    KEEP the pixel-exact local OCR text on this box so clicking it NEVER edits a different line!
        return box;
      });

      const styled = applyHtmlAndPixelStyles(aligned);
      return {
        regions: styled,
        googleDocUrl: googleRes.googleDocUrl,
        lineCount: styled.length,
      };
    }

    // Fallback path ONLY when Tesseract found 0-1 boxes and we synthesized visual ink bands from canvas
    if (visualBoxes.length > googleLines.length * 1.3) {
      const distributed = distributeWordsAcrossLineBoxes(googleLines.join(' '), visualBoxes);
      if (distributed.length > 0) {
        const styled = applyHtmlAndPixelStyles(distributed);
        return {
          regions: styled,
          googleDocUrl: googleRes.googleDocUrl,
          lineCount: styled.length,
        };
      }
    }

    const merged: DetectedTextRegion[] = [];
    if (googleLines.length > visualBoxes.length) {
      const perBox = googleLines.length / visualBoxes.length;
      for (let i = 0; i < visualBoxes.length; i++) {
        const startIdx = Math.round(i * perBox);
        const endIdx =
          i === visualBoxes.length - 1 ? googleLines.length : Math.round((i + 1) * perBox);
        const slice = googleLines.slice(startIdx, Math.max(startIdx + 1, endIdx)).join(' ').trim();
        if (slice) {
          merged.push({ ...visualBoxes[i], text: slice, charEnds: undefined });
        }
      }
    } else {
      for (let i = 0; i < googleLines.length; i++) {
        merged.push({ ...visualBoxes[i], text: googleLines[i], charEnds: undefined });
      }
    }

    const styled = applyHtmlAndPixelStyles(merged);
    return {
      regions: styled,
      googleDocUrl: googleRes.googleDocUrl,
      lineCount: styled.length,
    };
  }

  // Case 3: Pure fallback when canvas ink detection & Tesseract both found 0 boxes
  // Spread lines cleanly top-to-bottom without ever piling overlapping boxes on the same y coordinate.
  const topMargin = 0.06;
  const bottomMargin = 0.94;
  const maxLines = Math.max(1, googleLines.length);
  const step = (bottomMargin - topMargin) / maxLines;
  const synthesized: DetectedTextRegion[] = googleLines.map((line, idx) => {
    const y = topMargin + idx * step;
    const height = Math.max(0.016, Math.min(0.038, step * 0.78));
    const baselineY = Math.min(0.985, y + height * 0.78);
    const isHeading = idx === 0 && line.length < 75;
    return {
      id: `${makeRegionEditId(pageNumber, 0.07, baselineY)}_gsyn${idx}`,
      pageNumber,
      text: line,
      x: 0.07,
      y,
      width: 0.86,
      height,
      baselineY,
      maxWidth: 0.88,
      fontSizePt: isHeading ? 15 : Math.max(9, Math.min(14, Math.round(height * pageHeightPt * 0.72))),
      fontFamily: 'Helvetica',
      colorHex: '#0F172A',
      bgHex: '#FFFFFF',
      bold: isHeading,
      italic: false,
      underline: false,
    };
  });

  const styledSynth = applyHtmlAndPixelStyles(synthesized);
  return {
    regions: styledSynth,
    googleDocUrl: googleRes.googleDocUrl,
    lineCount: styledSynth.length,
  };
}
