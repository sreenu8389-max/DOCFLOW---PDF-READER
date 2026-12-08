import { useEffect, useState } from 'react';
import JSZip from 'jszip';
import { clearDriveAccessToken } from './firebase';
import {
  DriveAuthError,
  ensureDocFlowFolder,
  resetDriveSessionCache,
} from './googleDrive';
import {
  buildLocalExecutiveSummary,
  ocrCanvasToRegions,
} from './localOcrQa';
import { hasIndicChars, type OcrLanguageId } from './ocrLanguages';
import {
  endsWithNonTamilVirama,
  hasBrokenIndicCombining,
  normalizeIndicText,
  startsWithIndicDependentMark,
} from './indicTextNormalize';
import {
  destroyPdfProxy,
  loadPdfJsDocument,
  makeRegionEditId,
  triggerDownload,
} from './pdfEngine';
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
const GOOGLE_DIRECT_PDF_LIMIT_BYTES = 10 * 1024 * 1024; // 10 MB Google Docs OCR import limit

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

export function mapOcrLangToGoogleHint(lang: OcrLanguageId): string | undefined {
  switch (lang) {
    case 'tel':
    case 'eng+tel':
      return 'te';
    case 'tam':
    case 'eng+tam':
      return 'ta';
    case 'hin':
    case 'eng+hin':
      return 'hi';
    case 'eng':
      return 'en';
    case 'eng+hin+tel+tam':
    default:
      // Leave unspecified so Google's neural OCR auto-detects mixed EN + HI + TE + TA scripts
      return undefined;
  }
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
  throw new Error(`${context} failed (${resp.status})${detail ? `: ${detail}` : ''}`);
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

export interface GoogleAiScanDocRef {
  googleDocId: string;
  googleDocUrl: string;
}

/**
 * Uploads an image or PDF to the signed-in user's own Google Drive and invokes
 * Google's built-in cloud OCR / document AI converter (billed to $0 on developer account).
 */
async function convertBytesToGoogleOcrDoc(
  accessToken: string,
  bytes: Uint8Array,
  sourceMimeType: string,
  lang: OcrLanguageId,
  title: string,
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

  const { body, boundary } = buildMultipartUploadBody(metadata, sourceMimeType, bytes);
  const ocrHint = mapOcrLangToGoogleHint(lang);
  const params = new URLSearchParams({
    uploadType: 'multipart',
    fields: 'id,name,webViewLink',
  });
  if (ocrHint) {
    params.set('ocrLanguage', ocrHint);
  }

  const url = `${DRIVE_UPLOAD_BASE}/files?${params.toString()}`;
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
}

async function exportGoogleDocText(
  accessToken: string,
  googleDocId: string,
  mimeType: 'text/plain' | 'text/html',
): Promise<string> {
  const url = `${DRIVE_API_BASE}/files/${encodeURIComponent(googleDocId)}/export?mimeType=${encodeURIComponent(mimeType)}`;
  const resp = await googleAiFetch(url, accessToken);
  await assertGoogleOk(resp, `Export ${mimeType} from Google AI Scan`);
  const raw = (await resp.text()).replace(/^\uFEFF/, '').trim();
  return mimeType === 'text/plain' ? normalizeIndicText(raw) : raw;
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
 * Inspects up to the first 3 pages of a PDF to check whether it contains Indic script
 * (Telugu/Hindi/Tamil) or broken Indic combining marks in its raw PDF text stream.
 */
async function inspectPdfIndicProfile(
  pdfBytes: Uint8Array,
): Promise<{ numPages: number; hasIndic: boolean; hasBrokenIndic: boolean }> {
  const pdfDoc = await loadPdfJsDocument(pdfBytes);
  try {
    const numPages = pdfDoc.numPages;
    const sampleLimit = Math.min(numPages, 3);
    let sample = '';
    for (let p = 1; p <= sampleLimit; p++) {
      const page = await pdfDoc.getPage(p);
      const tc = await page.getTextContent();
      sample +=
        tc.items
          .map((it) => ('str' in it && typeof it.str === 'string' ? it.str : ''))
          .join('') + '\n';
    }
    return {
      numPages,
      hasIndic: hasIndicChars(sample),
      hasBrokenIndic: hasBrokenIndicCombining(sample),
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
}

/**
 * Fast, high-accuracy OCR for a scanned photo or rendered page image using the user's logged-in Google account.
 */
export async function runGoogleAccountImageOcr(
  accessToken: string,
  imageDataUrl: string,
  lang: OcrLanguageId,
  title: string,
): Promise<GoogleImageOcrResult> {
  const { bytes, mimeType } = dataUrlToBytes(imageDataUrl);
  const docRef = await convertBytesToGoogleOcrDoc(accessToken, bytes, mimeType, lang, title);
  const text = await exportGoogleDocText(accessToken, docRef.googleDocId, 'text/plain');
  return {
    text,
    ...docRef,
  };
}

export interface GooglePdfOcrResult {
  fullText: string;
  summary: string;
  html: string;
  googleDocId?: string;
  googleDocUrl?: string;
  usedOnDeviceNanoSummary: boolean;
}

/**
 * Runs fast Google Account AI OCR across a PDF document (direct single-shot upload up to 10 MB,
 * or page-by-page JPEG conversion for larger PDFs). Zero developer billing.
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

  let useRenderedImageVisionOcr = pdfBytes.byteLength > GOOGLE_DIRECT_PDF_LIMIT_BYTES;
  if (!useRenderedImageVisionOcr) {
    try {
      const profile = await inspectPdfIndicProfile(pdfBytes);
      // Google Drive's direct PDF importer copies raw broken PDF glyph streams for Indic scripts;
      // rendering pages as crisp 2x images triggers Google's neural Vision OCR with proper combining!
      if ((profile.hasIndic || profile.hasBrokenIndic) && profile.numPages <= 12) {
        useRenderedImageVisionOcr = true;
      }
    } catch {
      // fall back to direct PDF upload
    }
  }

  if (!useRenderedImageVisionOcr) {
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
      exportGoogleDocText(accessToken, docRef.googleDocId, 'text/html'),
    ]);
    fullText = normalizeIndicText(plain);
    html = exportedHtml;
  } else {
    // Render pages to crisp 2x JPEGs and run Google's neural Vision OCR so Telugu/Hindi/Tamil
    // vowels and consonants combine cleanly without raw PDF glyph corruption
    const pdfDoc = await loadPdfJsDocument(pdfBytes);
    try {
      const limit = Math.min(pdfDoc.numPages, 12);
      const chunks: string[] = [];
      for (let p = 1; p <= limit; p++) {
        onProgress?.(`Google Account AI Vision OCR scanning page ${p}/${limit}...`);
        const page = await pdfDoc.getPage(p);
        const vp = page.getViewport({ scale: 2.0 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        const res = await runGoogleAccountImageOcr(
          accessToken,
          dataUrl,
          lang,
          `${title} Page ${p}`,
        );
        if (!googleDocId) {
          googleDocId = res.googleDocId;
          googleDocUrl = res.googleDocUrl;
        }
        chunks.push(limit > 1 ? `--- Page ${p} ---\n${normalizeIndicText(res.text)}` : normalizeIndicText(res.text));
      }
      fullText = chunks.join('\n\n');
    } finally {
      await destroyPdfProxy(pdfDoc);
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
    summary = buildLocalExecutiveSummary(fullText, Math.max(1, pageCount));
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
  if (pdfBytes.byteLength > GOOGLE_DIRECT_PDF_LIMIT_BYTES) {
    throw new Error('PDF exceeds 10 MB Google Drive single-file OCR limit; falling back to local Word export.');
  }

  // For Indic PDFs (Telugu/Hindi/Tamil), render crisp page images for Google's neural Vision OCR
  // so broken PDF font/matra streams never corrupt vowel/consonant combining in the exported Word file.
  let indicImageRoute = false;
  let totalPages = 1;
  try {
    const profile = await inspectPdfIndicProfile(pdfBytes);
    totalPages = profile.numPages;
    if ((profile.hasIndic || profile.hasBrokenIndic) && profile.numPages <= 12) {
      indicImageRoute = true;
    }
  } catch {
    indicImageRoute = false;
  }

  if (indicImageRoute) {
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
    onProgress?.('Building normalized Indic Word (.docx)...');
    await exportLayoutToDocx(pages, title);
    return {
      googleDocId: scanned.googleDocId || '',
      googleDocUrl: scanned.googleDocUrl || '',
    };
  }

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
 * Hybrid Google Account AI + exact bounding-box detection for fast, accurate PDF editing.
 * Uses Google's neural OCR (for crisp Telugu/Tamil/Hindi/English accuracy) fused onto
 * the page's clickable, draggable region geometry so users can edit and move text anywhere.
 */
export async function detectEditableRegionsWithGoogleAccount(
  accessToken: string,
  canvas: HTMLCanvasElement,
  pageNumber: number,
  pageHeightPt: number,
  lang: OcrLanguageId,
  title: string,
): Promise<{ regions: DetectedTextRegion[]; googleDocUrl: string; lineCount: number }> {
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.88);

  // Run Google Account AI OCR and local box geometry detection in parallel
  const [googleRes, localRes] = await Promise.all([
    runGoogleAccountImageOcr(accessToken, jpegDataUrl, lang, `${title} Page ${pageNumber}`),
    ocrCanvasToRegions(canvas, pageNumber, pageHeightPt, lang).catch(() => ({
      regions: [] as DetectedTextRegion[],
      fullText: '',
    })),
  ]);

  const googleLines = googleRes.text
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line.length > 0);

  // Sort local boxes in top-to-bottom, left-to-right reading order
  const sortedLocal = [...localRes.regions].sort((a, b) => {
    const dy = a.y - b.y;
    if (Math.abs(dy) > 0.012) return dy;
    return a.x - b.x;
  });

  if (googleLines.length === 0) {
    return {
      regions: sortedLocal,
      googleDocUrl: googleRes.googleDocUrl,
      lineCount: sortedLocal.length,
    };
  }

  // Case 1: Local bounding boxes match reasonably well -> replace their text with Google AI's accurate Unicode text
  if (sortedLocal.length > 0) {
    const merged: DetectedTextRegion[] = [];
    const usableCount = Math.min(sortedLocal.length, googleLines.length);

    for (let i = 0; i < usableCount; i++) {
      const box = sortedLocal[i];
      const text = googleLines[i];
      merged.push({
        ...box,
        text,
      });
    }

    // If Google AI found extra lines below/beyond local boxes, append clean draggable blocks
    if (googleLines.length > usableCount) {
      const lastBottom = sortedLocal.reduce((max, r) => Math.max(max, r.y + r.height), 0.08);
      const remaining = googleLines.slice(usableCount);
      const avail = Math.max(0.18, 0.94 - lastBottom);
      const step = Math.min(0.042, avail / Math.max(1, remaining.length));

      remaining.forEach((line, idx) => {
        const y = Math.min(0.92, lastBottom + 0.01 + idx * step);
        const h = Math.max(0.024, step * 0.8);
        const baselineY = y + h * 0.78;
        merged.push({
          id: makeRegionEditId(pageNumber, 0.07, baselineY),
          pageNumber,
          text: line,
          x: 0.07,
          y,
          width: 0.86,
          height: h,
          baselineY,
          maxWidth: 0.88,
          fontSizePt: Math.max(9, Math.min(18, Math.round(h * pageHeightPt * 0.72))),
          fontFamily: 'Helvetica',
          colorHex: '#0F172A',
          bgHex: '#FFFFFF',
          bold: false,
          italic: false,
        });
      });
    }

    return {
      regions: merged,
      googleDocUrl: googleRes.googleDocUrl,
      lineCount: merged.length,
    };
  }

  // Case 2: Local OCR found 0 boxes (e.g. stylized/handwritten/dense Indic scan) -> lay out Google AI lines cleanly
  const topMargin = 0.06;
  const bottomMargin = 0.94;
  const step = Math.min(0.045, (bottomMargin - topMargin) / Math.max(1, googleLines.length));
  const synthesized: DetectedTextRegion[] = googleLines.map((line, idx) => {
    const y = Math.min(0.92, topMargin + idx * step);
    const height = Math.max(0.024, step * 0.78);
    const baselineY = y + height * 0.78;
    const isHeading = idx === 0 && line.length < 75;
    return {
      id: makeRegionEditId(pageNumber, 0.07, baselineY),
      pageNumber,
      text: line,
      x: 0.07,
      y,
      width: 0.86,
      height,
      baselineY,
      maxWidth: 0.88,
      fontSizePt: isHeading ? 15 : Math.max(10, Math.min(14, Math.round(height * pageHeightPt * 0.72))),
      fontFamily: 'Helvetica',
      colorHex: '#0F172A',
      bgHex: '#FFFFFF',
      bold: isHeading,
      italic: false,
    };
  });

  return {
    regions: synthesized,
    googleDocUrl: googleRes.googleDocUrl,
    lineCount: synthesized.length,
  };
}
