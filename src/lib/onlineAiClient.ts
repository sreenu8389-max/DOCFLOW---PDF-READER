import {
  buildWorldCssFontStack,
  classifyPdfFontFamily,
  getOcrLanguageOption,
  hasNonLatinScript,
  type OcrLanguageId,
} from './ocrLanguages';
import { normalizeIndicText } from './indicTextNormalize';
import type { DetectedTextRegion } from '../types/docflow';
import { makeRegionEditId } from './pdfEngine';

/**
 * Client wrapper for the server-side Gemini AI endpoints (/api/ai/ocr, /api/ai/tts,
 * /api/ai/qa, /api/ai/detect-text-regions). Automatically detects when running on
 * static hosting or offline (404 / HTML / network failure) and returns null so the
 * caller seamlessly falls back to Google Account AI or local offline engines.
 */

let aiApiReachable: boolean | null = null;
let aiTtsReachable: boolean | null = null;

function isOfflineOrNativeReader(): boolean {
  if (typeof window === 'undefined') return true;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  if (window.location.protocol === 'file:') return true;
  if (window.location.hostname === 'appassets.androidplatform.net') return true;
  const nativeBridge = (window as unknown as {
    docflowNative?: { isNativeDesktop?: boolean };
  }).docflowNative;
  if (nativeBridge?.isNativeDesktop) return true;
  return false;
}

export function resetOnlineAiAvailability(): void {
  aiApiReachable = null;
  aiTtsReachable = null;
}

export interface OnlineAiOcrResult {
  fullText: string;
  summary: string;
  pageTexts: Array<{ pageNumber: number; text: string }>;
}

/**
 * Runs Gemini AI multi-language OCR across rendered PDF/scan page images via server-side /api/ai/ocr.
 * Supports ALL world languages and ALL Indian languages when connected online.
 */
export async function callOnlineGeminiOcr(params: {
  pages: Array<{ pageNumber: number; imageBase64: string }>;
  title?: string;
  lang?: OcrLanguageId;
}): Promise<OnlineAiOcrResult | null> {
  if (isOfflineOrNativeReader() || aiApiReachable === false) return null;
  if (!params.pages.length) return null;

  const langOpt = params.lang ? getOcrLanguageOption(params.lang) : null;
  const languageLabel =
    langOpt && langOpt.id !== 'world+auto' && langOpt.id !== 'eng+hin+tel+tam'
      ? langOpt.label
      : 'Auto-detect any world or Indian language';

  try {
    const resp = await fetch('/api/ai/ocr', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pages: params.pages,
        title: params.title || 'Document',
        language: langOpt?.googleHint || 'auto',
        languageLabel,
      }),
    });

    const ct = resp.headers.get('content-type') || '';
    if (resp.status === 404 || !ct.includes('application/json')) {
      aiApiReachable = false;
      return null;
    }
    if (!resp.ok) {
      return null;
    }
    aiApiReachable = true;
    const data = (await resp.json()) as Partial<OnlineAiOcrResult>;
    const fullText = String(data.fullText || '').trim();
    const summary = String(data.summary || '').trim();
    const pageTexts = Array.isArray(data.pageTexts) ? data.pageTexts : [];
    if (!fullText && pageTexts.length === 0) return null;
    return {
      fullText:
        fullText ||
        pageTexts
          .map((p) => (pageTexts.length > 1 ? `--- Page ${p.pageNumber} ---\n${p.text}` : p.text))
          .join('\n\n')
          .trim(),
      summary,
      pageTexts,
    };
  } catch {
    return null;
  }
}

/**
 * Runs Gemini AI Q&A over extracted document text in any world or Indian language.
 */
export async function callOnlineGeminiQa(params: {
  question: string;
  contextText: string;
  history?: Array<{ role: 'user' | 'model'; text: string }>;
}): Promise<string | null> {
  if (isOfflineOrNativeReader() || aiApiReachable === false) return null;
  try {
    const resp = await fetch('/api/ai/qa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const ct = resp.headers.get('content-type') || '';
    if (resp.status === 404 || !ct.includes('application/json')) {
      aiApiReachable = false;
      return null;
    }
    if (!resp.ok) return null;
    aiApiReachable = true;
    const data = (await resp.json()) as { answer?: string };
    const ans = (data.answer || '').trim();
    return ans || null;
  } catch {
    return null;
  }
}

/**
 * Uses Gemini AI vision to detect editable text blocks on a scanned page in any world or Indian language.
 */
export async function callOnlineGeminiDetectRegions(params: {
  pageImageBase64: string;
  pageNumber: number;
  pageHeightPt: number;
  lang?: OcrLanguageId;
}): Promise<DetectedTextRegion[] | null> {
  if (isOfflineOrNativeReader() || aiApiReachable === false) return null;
  const langOpt = params.lang ? getOcrLanguageOption(params.lang) : null;
  try {
    const resp = await fetch('/api/ai/detect-text-regions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pageImageBase64: params.pageImageBase64,
        languageLabel: langOpt?.label || 'Auto-detect any world or Indian language',
      }),
    });
    const ct = resp.headers.get('content-type') || '';
    if (resp.status === 404 || !ct.includes('application/json')) {
      aiApiReachable = false;
      return null;
    }
    if (!resp.ok) return null;
    aiApiReachable = true;
    const data = (await resp.json()) as {
      regions?: Array<{
        text?: string;
        xPct?: number;
        yPct?: number;
        widthPct?: number;
        heightPct?: number;
        fontSizePt?: number;
        colorHex?: string;
        bgHex?: string;
        fontFamily?: string;
        bold?: boolean;
        italic?: boolean;
        underline?: boolean;
      }>;
    };
    if (!Array.isArray(data.regions) || data.regions.length === 0) return null;

    return data.regions
      .filter((r) => typeof r.text === 'string' && r.text.trim().length > 0)
      .map((r, idx) => {
        const cleanText = normalizeIndicText(r.text!.trim());
        const x = Math.max(0, Math.min(0.95, Number(r.xPct || 5) / 100));
        const y = Math.max(0, Math.min(0.96, Number(r.yPct || 5) / 100));
        const width = Math.max(0.02, Math.min(0.98 - x, Number(r.widthPct || 40) / 100));
        const height = Math.max(0.012, Math.min(0.3, Number(r.heightPct || 3) / 100));
        const baselineY = Math.min(0.99, y + height * 0.8);
        const fontFamily = classifyPdfFontFamily(r.fontFamily || '');
        return {
          id: `${makeRegionEditId(params.pageNumber, x, baselineY)}_ai${idx}`,
          pageNumber: params.pageNumber,
          text: cleanText,
          x,
          y,
          width,
          height,
          baselineY,
          maxWidth: Math.max(width, 0.96 - x),
          fontSizePt: Math.max(
            8,
            Math.min(36, Number(r.fontSizePt) || Math.round(height * params.pageHeightPt * 0.78)),
          ),
          colorHex: /^#[0-9a-fA-F]{6}$/.test(r.colorHex || '') ? r.colorHex! : '#111827',
          bgHex: /^#[0-9a-fA-F]{6}$/.test(r.bgHex || '') ? r.bgHex! : '#FFFFFF',
          fontFamily,
          cssFont: hasNonLatinScript(cleanText)
            ? buildWorldCssFontStack(fontFamily, cleanText)
            : undefined,
          bold: Boolean(r.bold),
          italic: Boolean(r.italic),
          underline: Boolean(r.underline),
        };
      });
  } catch {
    return null;
  }
}

/**
 * Generates natural AI Read Aloud speech (WAV audio) via server-side Gemini 3.8 Flash Lite TTS
 * (/api/ai/tts) for any world or Indian language when connected online.
 */
export async function callOnlineGeminiTts(params: {
  text: string;
  lang: string;
  langLabel: string;
  voiceName?: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';
  mode?: 'standard' | 'audiobook' | 'sing';
  singStyle?: 'folk' | 'classical' | 'rhythmic' | 'lullaby';
  signal?: AbortSignal;
}): Promise<Blob | null> {
  if (isOfflineOrNativeReader() || aiTtsReachable === false) return null;
  const clean = (params.text || '').trim();
  if (!clean) return null;

  try {
    const resp = await fetch('/api/ai/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: clean,
        lang: params.lang,
        langLabel: params.langLabel,
        voiceName: params.voiceName || 'Kore',
        mode: params.mode || 'standard',
        singStyle: params.singStyle || 'folk',
      }),
      signal: params.signal,
    });

    const ct = resp.headers.get('content-type') || '';
    if (resp.status === 404 || ct.includes('text/html')) {
      aiTtsReachable = false;
      return null;
    }
    if (!resp.ok || !ct.includes('audio/')) {
      return null;
    }
    const blob = await resp.blob();
    if (blob.size < 64) return null;
    aiTtsReachable = true;
    return blob;
  } catch {
    return null;
  }
}
