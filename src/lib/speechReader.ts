import { getDocFlowNative } from '../types/docflowNative';
import { normalizeIndicText } from './indicTextNormalize';
import type { OcrLanguageId } from './ocrLanguages';

export type SpeechLangCode = 'auto' | 'en-IN' | 'te-IN' | 'hi-IN' | 'ta-IN';

export interface SpeechLangOption {
  code: SpeechLangCode;
  label: string;
  shortLabel: string;
  ocrLang: OcrLanguageId;
}

export const SPEECH_LANGUAGE_OPTIONS: SpeechLangOption[] = [
  { code: 'auto', label: 'Auto Detect (EN / తె / हि / த)', shortLabel: 'Auto', ocrLang: 'eng+hin+tel+tam' },
  { code: 'te-IN', label: 'Telugu (తెలుగు)', shortLabel: 'తెలుగు', ocrLang: 'tel' },
  { code: 'hi-IN', label: 'Hindi (हिन्दी)', shortLabel: 'हिन्दी', ocrLang: 'hin' },
  { code: 'ta-IN', label: 'Tamil (தமிழ்)', shortLabel: 'தமிழ்', ocrLang: 'tam' },
  { code: 'en-IN', label: 'English', shortLabel: 'English', ocrLang: 'eng' },
];

export const SPEECH_SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;

const RATE_STORAGE_KEY = 'docflow_speech_rate';
const LANG_STORAGE_KEY = 'docflow_speech_lang';

export function getSavedSpeechRate(): number {
  if (typeof window === 'undefined') return 1;
  try {
    const raw = Number(window.localStorage.getItem(RATE_STORAGE_KEY));
    if (Number.isFinite(raw) && raw >= 0.5 && raw <= 2.0) return raw;
  } catch {
    // ignore storage errors
  }
  return 1;
}

export function saveSpeechRate(rate: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RATE_STORAGE_KEY, String(rate));
  } catch {
    // ignore storage errors
  }
}

export function getSavedSpeechLang(): SpeechLangCode {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(LANG_STORAGE_KEY) as SpeechLangCode | null;
    if (raw && SPEECH_LANGUAGE_OPTIONS.some((o) => o.code === raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return 'auto';
}

export function saveSpeechLang(lang: SpeechLangCode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore storage errors
  }
}

const LANG_NAME_HINTS: Record<string, RegExp> = {
  te: /telugu|తెలుగు|mohan|shruti|chitra|te[-_]in/i,
  hi: /hindi|हिन्दी|हिंदी|swara|madhur|hemant|kalpana|lekha|hi[-_]in/i,
  ta: /tamil|தமிழ்|pallavi|valluvar|vani|kaniyan|ta[-_](in|sg|lk|my)/i,
  kn: /kannada|ಕನ್ನಡ|sapna|gagan|kn[-_]in/i,
  ml: /malayalam|മലയാളം|sobhana|midhun|ml[-_]in/i,
  bn: /bengali|bangla|বাংলা|bn[-_](in|bd)/i,
  gu: /gujarati|ગુજરાતી|gu[-_]in/i,
  en: /english|en[-_](in|us|gb|au)/i,
};

export function getLangDisplayName(bcp47: string): string {
  const prefix = bcp47.toLowerCase().split(/[-_]/)[0];
  switch (prefix) {
    case 'te':
      return 'Telugu';
    case 'hi':
      return 'Hindi';
    case 'ta':
      return 'Tamil';
    case 'kn':
      return 'Kannada';
    case 'ml':
      return 'Malayalam';
    case 'bn':
      return 'Bengali';
    case 'gu':
      return 'Gujarati';
    default:
      return 'English';
  }
}

function getShortLangCode(bcp47: string): string {
  const prefix = bcp47.toLowerCase().split(/[-_]/)[0];
  if (['te', 'hi', 'ta', 'kn', 'ml', 'bn', 'gu', 'mr', 'en'].includes(prefix)) {
    return prefix;
  }
  return 'en';
}

function detectWordScriptFamily(word: string): string | null {
  if (/[\u0C00-\u0C7F]/.test(word)) return 'te';
  if (/[\u0900-\u097F]/.test(word)) return 'hi';
  if (/[\u0B80-\u0BFF]/.test(word)) return 'ta';
  if (/[\u0C80-\u0CFF]/.test(word)) return 'kn';
  if (/[\u0D00-\u0D7F]/.test(word)) return 'ml';
  if (/[\u0980-\u09FF]/.test(word)) return 'bn';
  if (/[\u0A80-\u0AFF]/.test(word)) return 'gu';
  return null;
}

/**
 * Detects the dominant language/script of a text snippet based on Unicode ranges.
 */
export function detectTextSpeechLang(text: string, fallback: string = 'en-IN'): string {
  if (!text) return fallback;
  const counts: Array<{ lang: string; count: number }> = [
    { lang: 'te-IN', count: (text.match(/[\u0C00-\u0C7F]/g) || []).length },
    { lang: 'hi-IN', count: (text.match(/[\u0900-\u097F]/g) || []).length },
    { lang: 'ta-IN', count: (text.match(/[\u0B80-\u0BFF]/g) || []).length },
    { lang: 'kn-IN', count: (text.match(/[\u0C80-\u0CFF]/g) || []).length },
    { lang: 'ml-IN', count: (text.match(/[\u0D00-\u0D7F]/g) || []).length },
    { lang: 'bn-IN', count: (text.match(/[\u0980-\u09FF]/g) || []).length },
    { lang: 'gu-IN', count: (text.match(/[\u0A80-\u0AFF]/g) || []).length },
    { lang: 'en-IN', count: (text.match(/[A-Za-z]/g) || []).length },
  ];

  // Prioritize Indic script whenever a meaningful run of Indic characters appears in a chunk
  const indicTop = counts.slice(0, 7).sort((a, b) => b.count - a.count)[0];
  const engCount = counts[7].count;
  if (indicTop.count >= 2 && indicTop.count * 3 >= engCount) {
    return indicTop.lang;
  }
  if (engCount > 0) return 'en-IN';
  if (indicTop.count > 0) return indicTop.lang;
  return fallback;
}

/**
 * Checks whether extracted PDF text looks empty or uses legacy non-Unicode Indic font encoding
 * (so we should fall back to offline Tesseract OCR to read Telugu/Hindi/Tamil cleanly).
 */
export function textNeedsIndicOcr(text: string, selectedLang: SpeechLangCode): boolean {
  const trimmed = (text || '').trim();
  if (!trimmed) return true;

  // If user explicitly chose Telugu, Hindi, or Tamil, verify the page text actually contains that script
  if (selectedLang === 'te-IN' && !/[\u0C00-\u0C7F]/.test(trimmed)) return true;
  if (selectedLang === 'hi-IN' && !/[\u0900-\u097F]/.test(trimmed)) return true;
  if (selectedLang === 'ta-IN' && !/[\u0B80-\u0BFF]/.test(trimmed)) return true;

  // Detect garbled PUA / replacement / high-Latin-symbol legacy PDF fonts (common in Anu/Bamini/KrutiDev PDFs)
  const garbledCount = (trimmed.match(/[\uE000-\uF8FF\uFFFD]|[\u00C0-\u00FF]{2,}/g) || []).length;
  if (garbledCount >= 8 && garbledCount * 6 >= trimmed.length) {
    return true;
  }
  return false;
}

/**
 * Reliably loads SpeechSynthesis voices (waiting for Chrome/Edge/Electron's async voiceschanged event).
 */
export async function loadSpeechVoices(timeoutMs = 800): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const synth = window.speechSynthesis;
  const immediate = synth.getVoices();
  if (immediate.length > 0) return immediate;

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      synth.removeEventListener?.('voiceschanged', onVoicesChanged);
      clearTimeout(timer);
      resolve(synth.getVoices());
    };
    const onVoicesChanged = () => {
      if (synth.getVoices().length > 0) {
        finish();
      }
    };
    synth.addEventListener?.('voiceschanged', onVoicesChanged);
    const timer = setTimeout(finish, timeoutMs);
  });
}

export function voiceMatchesLang(voice: SpeechSynthesisVoice, targetLang: string): boolean {
  const prefix = targetLang.toLowerCase().split(/[-_]/)[0];
  const vLang = (voice.lang || '').toLowerCase().replace('_', '-');
  if (vLang === prefix || vLang.startsWith(`${prefix}-`)) return true;
  const hint = LANG_NAME_HINTS[prefix];
  if (hint && hint.test(`${voice.name} ${voice.voiceURI}`)) return true;
  return false;
}

export function pickBestVoiceForLang(
  voices: SpeechSynthesisVoice[],
  targetLang: string,
  preferredVoiceURI?: string,
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  if (preferredVoiceURI) {
    const exact = voices.find((v) => v.voiceURI === preferredVoiceURI);
    if (exact && voiceMatchesLang(exact, targetLang)) {
      return exact;
    }
  }

  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const candidates = voices.filter((v) => voiceMatchesLang(v, targetLang));
  if (candidates.length === 0) return null;

  const targetLower = targetLang.toLowerCase().replace('_', '-');
  const score = (v: SpeechSynthesisVoice): number => {
    let s = 0;
    const vLang = (v.lang || '').toLowerCase().replace('_', '-');
    const name = (v.name || '').toLowerCase();
    if (vLang === targetLower) s += 40;
    if (isOffline) {
      // Strongly prefer local offline OS voices when offline so playback never hangs on network TTS
      if (v.localService) s += 100;
      else s -= 80;
    } else {
      // Online: Edge Natural & Google neural voices have dramatically better Telugu/Hindi/Tamil pronunciation
      if (/natural|neural|online/i.test(name)) s += 50;
      if (/google|microsoft/i.test(name)) s += 25;
      if (v.localService) s += 10;
    }
    if (v.default) s += 5;
    return s;
  };

  return [...candidates].sort((a, b) => score(b) - score(a))[0] || null;
}

/**
 * Splits a multi-script segment whenever the Indic script family changes between words
 * (e.g., Telugu followed directly by Hindi followed by Tamil on the same line without punctuation).
 */
function splitByIndicScriptRuns(segment: string): string[] {
  const tokens = segment.split(/\s+/).filter(Boolean);
  if (tokens.length <= 1) return [segment];

  const runs: string[] = [];
  let currentTokens: string[] = [];
  let currentScript: string | null = null;

  for (const tok of tokens) {
    const script = detectWordScriptFamily(tok);
    if (script && currentScript && script !== currentScript && currentTokens.length > 0) {
      runs.push(currentTokens.join(' '));
      currentTokens = [tok];
      currentScript = script;
    } else {
      currentTokens.push(tok);
      if (script) currentScript = script;
    }
  }

  if (currentTokens.length > 0) {
    runs.push(currentTokens.join(' '));
  }
  return runs;
}

/**
 * Normalizes Indic combining marks and splits long PDF page text into <=165-char
 * single-language sentence/clause chunks for reliable Chrome, Edge, and Offline speech.
 */
export function splitTextForSpeech(rawText: string, maxChunkLen = 165): string[] {
  const cleaned = normalizeIndicText(rawText || '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFD]+/g, ' ')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim();

  if (!cleaned) return [];

  // Split on sentence terminators including Indic danda (।, ॥), periods, question/exclamation, and line breaks
  const sentenceSegments = cleaned
    .split(/(?<=[.!?।॥\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .flatMap((s) => splitByIndicScriptRuns(s));

  const chunks: string[] = [];
  for (const seg of sentenceSegments) {
    if (seg.length <= maxChunkLen) {
      chunks.push(seg);
      continue;
    }
    // Further split long sentences on commas/semicolons/colons, then words
    const subParts = seg.split(/(?<=[,;:\u0964\u0965])\s+/);
    let buf = '';
    for (const part of subParts) {
      if ((buf ? `${buf} ${part}` : part).length <= maxChunkLen) {
        buf = buf ? `${buf} ${part}` : part;
      } else {
        if (buf) {
          chunks.push(buf);
          buf = '';
        }
        if (part.length <= maxChunkLen) {
          buf = part;
        } else {
          const words = part.split(/\s+/);
          for (const w of words) {
            if ((buf ? `${buf} ${w}` : w).length <= maxChunkLen) {
              buf = buf ? `${buf} ${w}` : w;
            } else {
              if (buf) chunks.push(buf);
              buf = w;
            }
          }
        }
      }
    }
    if (buf) chunks.push(buf);
  }

  return chunks;
}

// ---------------------------------------------------------------------------
// Bundled 100% Offline WASM Indic Speech Synthesizer (eSpeak-NG)
// Supports Telugu (te), Hindi (hi), Tamil (ta), Kannada, Malayalam, Bengali,
// Gujarati, Marathi, and English completely offline with zero OS voice installs.
// ---------------------------------------------------------------------------
interface ESpeakNgInstance {
  FS: {
    readFile: (path: string) => Uint8Array;
  };
}
type ESpeakNgFactory = (opts: {
  arguments: string[];
  wasmBinary?: ArrayBuffer | Uint8Array;
  locateFile?: (file: string) => string;
  print?: (msg: string) => void;
  printErr?: (msg: string) => void;
}) => Promise<ESpeakNgInstance>;

let cachedEspeakFactoryPromise: Promise<ESpeakNgFactory> | null = null;
let cachedEspeakWasmBytesPromise: Promise<Uint8Array> | null = null;

function getTtsAssetUrl(file: string): string {
  if (typeof window === 'undefined') return `/tts/${file}`;
  const base = window.location.origin === 'null' ? './tts/' : `${window.location.origin}/tts/`;
  return `${base}${file}`;
}

async function loadOfflineEspeakEngine(): Promise<{
  factory: ESpeakNgFactory;
  wasmBytes: Uint8Array;
}> {
  if (!cachedEspeakFactoryPromise) {
    const jsUrl = getTtsAssetUrl('espeak-ng.js');
    cachedEspeakFactoryPromise = import(/* @vite-ignore */ jsUrl)
      .then((mod) => {
        const fn = (mod?.default || mod) as ESpeakNgFactory;
        if (typeof fn !== 'function') {
          throw new Error('Offline speech synthesizer module failed to initialize.');
        }
        return fn;
      })
      .catch((err) => {
        cachedEspeakFactoryPromise = null;
        throw err;
      });
  }
  if (!cachedEspeakWasmBytesPromise) {
    const wasmUrl = getTtsAssetUrl('espeak-ng.wasm');
    cachedEspeakWasmBytesPromise = fetch(wasmUrl)
      .then(async (resp) => {
        if (!resp.ok) throw new Error(`Offline speech data unavailable (${resp.status})`);
        return new Uint8Array(await resp.arrayBuffer());
      })
      .catch((err) => {
        cachedEspeakWasmBytesPromise = null;
        throw err;
      });
  }
  const [factory, wasmBytes] = await Promise.all([
    cachedEspeakFactoryPromise,
    cachedEspeakWasmBytesPromise,
  ]);
  return { factory, wasmBytes };
}

async function synthesizeOfflineWav(
  text: string,
  langBcp47: string,
): Promise<Blob> {
  const { factory, wasmBytes } = await loadOfflineEspeakEngine();
  const shortLang = getShortLangCode(langBcp47);
  // Synthesize at a consistent natural 150 WPM baseline (baseRate = 1.0) so HTMLAudioElement
  // defaultPlaybackRate + playbackRate controls 0.5x–2.0x smoothly and never drifts across sentences.
  const inst = await factory({
    wasmBinary: wasmBytes.slice(),
    locateFile: (file) => getTtsAssetUrl(file),
    print: () => {},
    printErr: () => {},
    arguments: ['-v', shortLang, '-s', '150', '-w', 'out.wav', text],
  });
  const wavBytes = inst.FS.readFile('out.wav');
  if (!wavBytes || wavBytes.byteLength < 64) {
    throw new Error('Offline synthesizer produced empty audio.');
  }
  const copy = new Uint8Array(wavBytes.byteLength);
  copy.set(wavBytes);
  return new Blob([copy.buffer], { type: 'audio/wav' });
}

export interface SpeechHighlightRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SpeechWordHighlight {
  text: string;
  startChar: number;
  endChar: number;
  rect: SpeechHighlightRect;
}

export interface SpeechChunkItem {
  text: string;
  page: number;
  rects: SpeechHighlightRect[];
  words: SpeechWordHighlight[];
}

export interface SpeechProgressState {
  status: 'idle' | 'speaking' | 'paused';
  chunkIndex: number;
  totalChunks: number;
  activeLang: string;
  activeVoiceName: string;
  warning: string;
  activePage?: number | null;
  activeRects?: SpeechHighlightRect[];
  activeWordRect?: SpeechHighlightRect | null;
  activeWordIndex?: number;
  activeText?: string;
}

function buildProportionalWordsForRect(
  text: string,
  rect: SpeechHighlightRect,
  baseCharOffset: number,
): SpeechWordHighlight[] {
  const out: SpeechWordHighlight[] = [];
  const totalChars = Math.max(1, text.length);
  const re = /\S+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const startFrac = m.index / totalChars;
    const widthFrac = Math.max(0.04, m[0].length / totalChars);
    const rx = Math.max(0, Math.min(0.99, rect.x + rect.width * startFrac));
    const rw = Math.max(0.01, Math.min(1 - rx, rect.width * widthFrac));
    out.push({
      text: m[0],
      startChar: baseCharOffset + m.index,
      endChar: baseCharOffset + m.index + m[0].length,
      rect: { x: rx, y: rect.y, width: rw, height: rect.height },
    });
  }
  return out;
}

function alignWordsToText(
  text: string,
  lineWords: Array<{ text: string; x: number; y: number; width: number; height: number }> | undefined,
  fallbackRect: SpeechHighlightRect,
  baseCharOffset: number,
): SpeechWordHighlight[] {
  if (!lineWords || lineWords.length === 0) {
    return buildProportionalWordsForRect(text, fallbackRect, baseCharOffset);
  }
  const tokens: Array<{ word: string; start: number; end: number }> = [];
  const re = /\S+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    tokens.push({ word: m[0], start: m.index, end: m.index + m[0].length });
  }
  if (tokens.length === 0) return [];
  if (tokens.length === lineWords.length) {
    return tokens.map((tok, i) => {
      const lw = lineWords[i];
      return {
        text: tok.word,
        startChar: baseCharOffset + tok.start,
        endChar: baseCharOffset + tok.end,
        rect: {
          x: Math.max(0, Math.min(1, lw.x)),
          y: Math.max(0, Math.min(1, lw.y)),
          width: Math.max(0.008, Math.min(1 - Math.max(0, lw.x), lw.width)),
          height: Math.max(0.008, Math.min(1 - Math.max(0, lw.y), lw.height)),
        },
      };
    });
  }
  // Map proportionally by token index if normalization merged/split a couple tokens
  return tokens.map((tok, i) => {
    const mappedIdx = Math.min(
      lineWords.length - 1,
      Math.floor((i / Math.max(1, tokens.length)) * lineWords.length),
    );
    const lw = lineWords[mappedIdx];
    return {
      text: tok.word,
      startChar: baseCharOffset + tok.start,
      endChar: baseCharOffset + tok.end,
      rect: {
        x: Math.max(0, Math.min(1, lw.x)),
        y: Math.max(0, Math.min(1, lw.y)),
        width: Math.max(0.008, Math.min(1 - Math.max(0, lw.x), lw.width)),
        height: Math.max(0.008, Math.min(1 - Math.max(0, lw.y), lw.height)),
      },
    };
  });
}

/**
 * Builds synchronized speech chunks with normalized line & per-word highlight rects from positioned reading lines.
 * Splits at sentence boundaries or long-line clause breaks while preserving exact line & word bounding boxes.
 */
export function buildSpeechChunksFromPositionedLines(
  positionedLines: Array<{
    text: string;
    x: number;
    y: number;
    width: number;
    height: number;
    sectionIndex?: number;
    words?: Array<{ text: string; x: number; y: number; width: number; height: number }>;
  }>,
  page: number,
  maxLen = 165,
): SpeechChunkItem[] {
  if (!positionedLines.length) return [];

  const chunks: SpeechChunkItem[] = [];
  let accEntries: Array<{
    text: string;
    rect: SpeechHighlightRect;
    lineWords?: Array<{ text: string; x: number; y: number; width: number; height: number }>;
  }> = [];
  let accLen = 0;
  let lastSection: number | undefined;

  const flush = () => {
    if (accEntries.length === 0) return;
    let combined = '';
    const rects: SpeechHighlightRect[] = [];
    const words: SpeechWordHighlight[] = [];
    for (const entry of accEntries) {
      const piece = normalizeIndicText(entry.text.replace(/\s+/g, ' ').trim());
      if (!piece) continue;
      const offset = combined ? combined.length + 1 : 0;
      combined = combined ? `${combined} ${piece}` : piece;
      rects.push(entry.rect);
      words.push(...alignWordsToText(piece, entry.lineWords, entry.rect, offset));
    }
    if (combined) {
      chunks.push({ text: combined, page, rects, words });
    }
    accEntries = [];
    accLen = 0;
  };

  for (const line of positionedLines) {
    const cleaned = normalizeIndicText(line.text.replace(/\s+/g, ' ').trim());
    if (!cleaned) continue;

    // Never merge lines across distinct reading sections/columns
    if (lastSection !== undefined && line.sectionIndex !== lastSection && accEntries.length > 0) {
      flush();
    }
    lastSection = line.sectionIndex;

    const lineRect: SpeechHighlightRect = {
      x: Math.max(0, Math.min(1, line.x)),
      y: Math.max(0, Math.min(1, line.y)),
      width: Math.max(0.01, Math.min(1 - Math.max(0, line.x), line.width)),
      height: Math.max(0.008, Math.min(1 - Math.max(0, line.y), line.height)),
    };

    const subPieces = splitTextForSpeech(cleaned, maxLen);

    // If this single visual line splits into multiple sentences/clauses, flush accumulator first
    // and map each spoken piece to its horizontal slice and word boxes.
    if (subPieces.length > 1) {
      if (accEntries.length > 0) flush();
      const totalChars = Math.max(1, cleaned.length);
      let cursor = 0;
      for (const piece of subPieces) {
        const foundAt = cleaned.indexOf(piece, cursor);
        const startChar = foundAt >= 0 ? foundAt : cursor;
        const endChar = Math.min(totalChars, startChar + piece.length);
        cursor = endChar;
        const startFrac = startChar / totalChars;
        const widthFrac = Math.max(0.06, (endChar - startChar) / totalChars);
        const rx = Math.max(0, Math.min(0.99, lineRect.x + lineRect.width * startFrac));
        const rw = Math.max(0.015, Math.min(1 - rx, lineRect.width * widthFrac));
        const sliceRect: SpeechHighlightRect = { x: rx, y: lineRect.y, width: rw, height: lineRect.height };
        chunks.push({
          text: piece,
          page,
          rects: [sliceRect],
          words: buildProportionalWordsForRect(piece, sliceRect, 0),
        });
      }
      continue;
    }

    const piece = subPieces[0] || cleaned;
    const wouldExceed = accEntries.length > 0 && accLen + piece.length + 1 > maxLen;
    if (wouldExceed) {
      flush();
    }

    accEntries.push({ text: piece, rect: lineRect, lineWords: line.words });
    accLen += piece.length + 1;

    // Flush cleanly on sentence-ending punctuation or short standalone lines (headings/bullets)
    const endsSentence = /[.!?।॥:;]$/.test(piece);
    if (endsSentence || accEntries.length >= 2) {
      flush();
    }
  }

  flush();
  return chunks;
}

/**
 * Stateful, chunked, multi-language speech reader supporting Telugu, Hindi, Tamil, and English
 * across online browsers (Edge, Chrome, Firefox, Safari) and 100% offline Electron/PWA:
 *   Tier 1: High-quality browser SpeechSynthesis voice (e.g. Edge Natural voices / installed local OS voice)
 *   Tier 2: Online Neural Cloud Audio TTS (for Chrome/Firefox/Electron online when OS lacks Telugu/Hindi/Tamil voice)
 *   Tier 3: Native Desktop OS Speech (Windows OneCore/SAPI, Linux espeak-ng, or Android TextToSpeech)
 *   Tier 4: Bundled 100% Offline WASM eSpeak-NG Synthesizer (works everywhere offline with zero OS installs)
 */
export class DocFlowSpeechController {
  private chunks: string[] = [];
  private chunkItems: SpeechChunkItem[] = [];
  private chunkIndex = 0;
  private activeWordIndex = 0;
  private lastEmitLang = '';
  private lastEmitVoice = '';
  private wordSyncTimer: ReturnType<typeof setInterval> | null = null;
  private rate = 1.0;
  private selectedLang: SpeechLangCode = 'auto';
  private preferredVoiceURI = '';
  private sessionId = 0;
  private status: 'idle' | 'speaking' | 'paused' = 'idle';
  private voices: SpeechSynthesisVoice[] = [];
  private onProgress: (state: SpeechProgressState) => void;
  private usingNativeTts = false;
  private activeAudio: HTMLAudioElement | null = null;
  private activeAudioObjectUrl: string | null = null;
  private activeAudioBaseRate = 1.0;
  private noReferrerFrame: HTMLIFrameElement | null = null;
  private unavailableNativeLangs = new Set<string>();
  private cloudTtsFailed = false;

  constructor(onProgress: (state: SpeechProgressState) => void) {
    this.onProgress = onProgress;
    this.ensureNoReferrerAudioFrame();
  }

  /**
   * Hosts online cloud TTS <audio> elements inside a hidden same-origin srcdoc iframe
   * with <meta name="referrer" content="no-referrer"> so third-party Referer headers
   * never trigger 404 responses on Google Neural TTS in Chrome.
   */
  private ensureNoReferrerAudioFrame(): Document | null {
    if (typeof document === 'undefined') return null;
    try {
      if (this.noReferrerFrame && this.noReferrerFrame.isConnected && this.noReferrerFrame.contentDocument) {
        return this.noReferrerFrame.contentDocument;
      }
      const iframe = document.createElement('iframe');
      iframe.setAttribute('aria-hidden', 'true');
      iframe.tabIndex = -1;
      iframe.style.position = 'fixed';
      iframe.style.width = '1px';
      iframe.style.height = '1px';
      iframe.style.opacity = '0';
      iframe.style.pointerEvents = 'none';
      iframe.style.left = '-9999px';
      iframe.srcdoc =
        '<!doctype html><html><head><meta name="referrer" content="no-referrer"></head><body></body></html>';
      document.body.appendChild(iframe);
      this.noReferrerFrame = iframe;
      return iframe.contentDocument;
    } catch {
      return null;
    }
  }

  private stopWordSync(): void {
    if (this.wordSyncTimer !== null) {
      clearInterval(this.wordSyncTimer);
      this.wordSyncTimer = null;
    }
  }

  private setActiveWordIndex(sid: number, nextIdx: number): void {
    if (sid !== this.sessionId || this.status !== 'speaking') return;
    const item = this.chunkItems[this.chunkIndex];
    if (!item || item.words.length === 0) return;
    const clamped = Math.max(0, Math.min(item.words.length - 1, nextIdx));
    if (clamped === this.activeWordIndex) return;
    this.activeWordIndex = clamped;
    this.emit(this.lastEmitLang, this.lastEmitVoice, '');
  }

  private setActiveWordByCharIndex(sid: number, charIndex: number): void {
    const item = this.chunkItems[this.chunkIndex];
    if (!item || item.words.length === 0) return;
    let matched = 0;
    for (let i = 0; i < item.words.length; i += 1) {
      const w = item.words[i];
      if (charIndex >= w.startChar) {
        matched = i;
      } else {
        break;
      }
    }
    this.setActiveWordIndex(sid, matched);
  }

  private setActiveWordByProgress(sid: number, fraction: number): void {
    const item = this.chunkItems[this.chunkIndex];
    if (!item || item.words.length === 0) return;
    const clampedFrac = Math.max(0, Math.min(0.9999, fraction));
    const weights = item.words.map((w) => {
      const base = Math.max(2, w.text.length);
      const punctPause = /[.!?।॥]$/.test(w.text) ? 4 : /[,;:]$/.test(w.text) ? 2 : 0;
      return base + punctPause;
    });
    const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;
    const target = clampedFrac * totalWeight;
    let acc = 0;
    for (let i = 0; i < weights.length; i += 1) {
      acc += weights[i];
      if (target <= acc) {
        this.setActiveWordIndex(sid, i);
        return;
      }
    }
    this.setActiveWordIndex(sid, item.words.length - 1);
  }

  private startRateCalibratedWordSync(sid: number, chunkText: string): void {
    this.stopWordSync();
    const item = this.chunkItems[this.chunkIndex];
    if (!item || item.words.length <= 1) return;
    // Calibrated spoken duration (~68ms per character at 1.0x speed, scaled live by this.rate)
    const startMs = Date.now();
    const estDurationMs = Math.max(600, (chunkText.length * 68) / Math.max(0.5, this.rate));
    this.wordSyncTimer = setInterval(() => {
      if (sid !== this.sessionId || this.status !== 'speaking') {
        this.stopWordSync();
        return;
      }
      const elapsed = Date.now() - startMs;
      this.setActiveWordByProgress(sid, elapsed / estDurationMs);
    }, 65);
  }

  private emit(activeLang = '', activeVoiceName = '', warning = '') {
    if (activeLang) this.lastEmitLang = activeLang;
    if (activeVoiceName) this.lastEmitVoice = activeVoiceName;
    const isActive = this.status === 'speaking' || this.status === 'paused';
    const currentItem = isActive ? this.chunkItems[this.chunkIndex] : undefined;
    const activeWord =
      currentItem && currentItem.words.length > 0
        ? currentItem.words[Math.max(0, Math.min(currentItem.words.length - 1, this.activeWordIndex))]
        : undefined;
    this.onProgress({
      status: this.status,
      chunkIndex: this.chunkIndex,
      totalChunks: this.chunks.length,
      activeLang,
      activeVoiceName,
      warning,
      activePage: currentItem ? currentItem.page : null,
      activeRects: currentItem ? currentItem.rects : [],
      activeWordRect: activeWord ? activeWord.rect : null,
      activeWordIndex: activeWord ? this.activeWordIndex : -1,
      activeText: isActive ? this.chunks[this.chunkIndex] || '' : '',
    });
  }

  public async start(options: {
    text: string;
    chunkItems?: SpeechChunkItem[];
    rate: number;
    lang: SpeechLangCode;
    preferredVoiceURI?: string;
  }): Promise<void> {
    this.stop();
    const validItems = (options.chunkItems || []).filter((item) => item.text.trim().length > 0);
    const chunks =
      validItems.length > 0
        ? validItems.map((item) => item.text.trim())
        : splitTextForSpeech(options.text);
    if (chunks.length === 0) {
      this.emit('', '', 'No readable text found on this page.');
      return;
    }

    this.chunks = chunks;
    this.chunkItems = validItems.length > 0 ? validItems : [];
    this.chunkIndex = 0;
    this.activeWordIndex = 0;
    this.rate = Math.max(0.5, Math.min(2.0, options.rate || 1.0));
    this.selectedLang = options.lang;
    this.preferredVoiceURI = options.preferredVoiceURI || '';
    this.cloudTtsFailed = false;
    this.ensureNoReferrerAudioFrame();
    this.voices = await loadSpeechVoices(600);
    this.status = 'speaking';
    this.sessionId += 1;
    void this.speakCurrentChunk(this.sessionId);
  }

  private applyAudioRate(audio: HTMLAudioElement, baseRate = this.activeAudioBaseRate): void {
    const relRate = Math.max(0.5, Math.min(2.0, this.rate / Math.max(0.5, baseRate)));
    try {
      const pitchAudio = audio as HTMLAudioElement & {
        preservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
        mozPreservesPitch?: boolean;
      };
      if ('preservesPitch' in pitchAudio) pitchAudio.preservesPitch = true;
      if ('webkitPreservesPitch' in pitchAudio) pitchAudio.webkitPreservesPitch = true;
      if ('mozPreservesPitch' in pitchAudio) pitchAudio.mozPreservesPitch = true;
      // CRITICAL: Setting defaultPlaybackRate AND playbackRate prevents the HTML5 media load
      // algorithm from resetting playbackRate back to 1.0 whenever a new sentence src loads.
      audio.defaultPlaybackRate = relRate;
      audio.playbackRate = relRate;
    } catch {
      // ignore playbackRate errors
    }
  }

  public setRate(newRate: number): void {
    const clamped = Math.max(0.5, Math.min(2.0, newRate || 1.0));
    this.rate = clamped;
    if (this.activeAudio) {
      this.applyAudioRate(this.activeAudio, this.activeAudioBaseRate);
      return;
    }
    if (this.status === 'speaking' && this.chunks.length > 0) {
      // Restart the current sentence chunk immediately at the new speed for SpeechSynthesis/Native
      this.cancelActiveUtterance();
      this.sessionId += 1;
      void this.speakCurrentChunk(this.sessionId);
    }
  }

  public setLanguage(newLang: SpeechLangCode, preferredVoiceURI = ''): void {
    this.selectedLang = newLang;
    this.preferredVoiceURI = preferredVoiceURI;
    if (this.status === 'speaking' && this.chunks.length > 0) {
      this.cancelActiveUtterance();
      this.sessionId += 1;
      void this.speakCurrentChunk(this.sessionId);
    }
  }

  public pause(): void {
    if (this.status !== 'speaking') return;
    this.status = 'paused';
    if (this.activeAudio && !this.activeAudio.ended) {
      try {
        this.activeAudio.pause();
      } catch {
        // ignore pause errors
      }
      this.emit(this.resolveChunkLang(this.chunks[this.chunkIndex] || ''), '', '');
      return;
    }
    this.cancelActiveUtterance();
    this.sessionId += 1;
    this.emit(this.resolveChunkLang(this.chunks[this.chunkIndex] || ''), '', '');
  }

  public resume(): void {
    if (this.status !== 'paused' || this.chunks.length === 0) return;
    this.status = 'speaking';
    if (this.activeAudio && this.activeAudio.paused && !this.activeAudio.ended) {
      this.applyAudioRate(this.activeAudio, this.activeAudioBaseRate);
      this.emit(this.resolveChunkLang(this.chunks[this.chunkIndex] || ''), '', '');
      this.activeAudio
        .play()
        .then(() => {
          if (this.activeAudio) this.applyAudioRate(this.activeAudio, this.activeAudioBaseRate);
        })
        .catch(() => {
          this.cancelActiveUtterance();
          this.sessionId += 1;
          void this.speakCurrentChunk(this.sessionId);
        });
      return;
    }
    this.sessionId += 1;
    void this.speakCurrentChunk(this.sessionId);
  }

  public stop(): void {
    this.sessionId += 1;
    this.status = 'idle';
    this.chunks = [];
    this.chunkItems = [];
    this.chunkIndex = 0;
    this.cancelActiveUtterance();
    this.emit('', '', '');
  }

  private cleanupActiveAudio(): void {
    if (this.activeAudio) {
      try {
        this.activeAudio.onended = null;
        this.activeAudio.onerror = null;
        this.activeAudio.onloadedmetadata = null;
        this.activeAudio.oncanplay = null;
        this.activeAudio.onplaying = null;
        this.activeAudio.pause();
        this.activeAudio.removeAttribute('src');
        this.activeAudio.load();
      } catch {
        // ignore cleanup errors
      }
      this.activeAudio = null;
    }
    if (this.activeAudioObjectUrl) {
      try {
        URL.revokeObjectURL(this.activeAudioObjectUrl);
      } catch {
        // ignore revoke errors
      }
      this.activeAudioObjectUrl = null;
    }
    this.activeAudioBaseRate = 1.0;
  }

  private cancelActiveUtterance(): void {
    this.stopWordSync();
    this.cleanupActiveAudio();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore cancel errors
      }
    }
    if (this.usingNativeTts) {
      this.usingNativeTts = false;
      const native = getDocFlowNative();
      void native?.stopSpeak?.();
    }
  }

  private resolveChunkLang(chunk: string): string {
    if (this.selectedLang !== 'auto') return this.selectedLang;
    return detectTextSpeechLang(chunk, 'en-IN');
  }

  /**
   * Plays an audio URL (either online neural MP3 inside no-referrer iframe, or local offline WAV blob)
   * and resolves true when finished playing, false if loading/playback failed.
   */
  private playAudioElement(
    url: string,
    sid: number,
    options: { useNoReferrerFrame: boolean; baseRate?: number; objectUrlToRevoke?: string },
  ): Promise<boolean> {
    return new Promise((resolve) => {
      if (sid !== this.sessionId || this.status !== 'speaking') {
        if (options.objectUrlToRevoke) {
          try {
            URL.revokeObjectURL(options.objectUrlToRevoke);
          } catch {
            // ignore
          }
        }
        resolve(false);
        return;
      }

      this.cleanupActiveAudio();

      let audio: HTMLAudioElement;
      if (options.useNoReferrerFrame) {
        const frameDoc = this.ensureNoReferrerAudioFrame();
        audio = frameDoc ? frameDoc.createElement('audio') : new Audio();
      } else {
        audio = new Audio();
      }

      const baseRate = options.baseRate ?? 1.0;
      this.activeAudio = audio;
      this.activeAudioObjectUrl = options.objectUrlToRevoke || null;
      this.activeAudioBaseRate = baseRate;

      let settled = false;
      let audioSyncTimer: ReturnType<typeof setInterval> | null = null;
      const stopAudioSync = () => {
        if (audioSyncTimer !== null) {
          clearInterval(audioSyncTimer);
          audioSyncTimer = null;
        }
      };

      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(loadWatchdog);
        stopAudioSync();
        if (this.activeAudio === audio) {
          this.cleanupActiveAudio();
        } else if (options.objectUrlToRevoke) {
          try {
            URL.revokeObjectURL(options.objectUrlToRevoke);
          } catch {
            // ignore
          }
        }
        resolve(ok);
      };

      const loadWatchdog = setTimeout(() => {
        if (!settled && audio.readyState < 2) {
          finish(false);
        }
      }, 9000);

      audio.preload = 'auto';
      this.applyAudioRate(audio, baseRate);
      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);
      audio.onloadedmetadata = () => this.applyAudioRate(audio, baseRate);
      audio.oncanplay = () => this.applyAudioRate(audio, baseRate);
      audio.onplaying = () => {
        clearTimeout(loadWatchdog);
        this.applyAudioRate(audio, baseRate);
        stopAudioSync();
        audioSyncTimer = setInterval(() => {
          if (settled || sid !== this.sessionId || this.status !== 'speaking' || audio.paused) return;
          if (Number.isFinite(audio.duration) && audio.duration > 0) {
            this.setActiveWordByProgress(sid, audio.currentTime / audio.duration);
          }
        }, 60);
      };
      audio.src = url;
      // Re-apply immediately AFTER setting src (setting src resets playbackRate to defaultPlaybackRate)
      this.applyAudioRate(audio, baseRate);

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (this.activeAudio === audio) {
              this.applyAudioRate(audio, baseRate);
            }
          })
          .catch(() => finish(false));
      }
    });
  }

  /**
   * Tier 2: Plays online Google Neural TTS audio cleanly in Chrome/Firefox/Safari/Electron
   * via a hidden no-referrer iframe (avoids Referer 404s and requires no OS voice installs).
   */
  private async tryCloudNeuralAudio(chunk: string, targetLang: string, sid: number): Promise<boolean> {
    if (this.cloudTtsFailed) return false;
    const shortLang = getShortLangCode(targetLang);
    const q = encodeURIComponent(chunk);
    const endpoints = [
      `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${shortLang}&q=${q}`,
      `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${shortLang}&q=${q}`,
    ];

    for (const url of endpoints) {
      if (sid !== this.sessionId || this.status !== 'speaking') return false;
      const ok = await this.playAudioElement(url, sid, { useNoReferrerFrame: true, baseRate: 1.0 });
      if (ok) return true;
      if (sid !== this.sessionId || this.status !== 'speaking') return false;
    }

    this.cloudTtsFailed = true;
    return false;
  }

  /**
   * Tier 4: Synthesizes real WAV speech 100% offline using bundled WASM eSpeak-NG
   * (/tts/espeak-ng.js + /tts/espeak-ng.wasm) and plays via HTML5 <audio>.
   */
  private async tryOfflineWasmSpeech(chunk: string, targetLang: string, sid: number): Promise<boolean> {
    const langName = getLangDisplayName(targetLang);
    this.emit(targetLang, `Offline ${langName} Voice`, '');
    try {
      const wavBlob = await synthesizeOfflineWav(chunk, targetLang);
      if (sid !== this.sessionId || this.status !== 'speaking') return false;
      const objectUrl = URL.createObjectURL(wavBlob);
      return await this.playAudioElement(objectUrl, sid, {
        useNoReferrerFrame: false,
        baseRate: 1.0,
        objectUrlToRevoke: objectUrl,
      });
    } catch {
      return false;
    }
  }

  private async speakCurrentChunk(sid: number): Promise<void> {
    if (sid !== this.sessionId || this.status !== 'speaking') return;
    if (this.chunkIndex >= this.chunks.length) {
      this.status = 'idle';
      this.emit('', '', '');
      return;
    }

    this.activeWordIndex = 0;
    const chunk = this.chunks[this.chunkIndex];
    const targetLang = this.resolveChunkLang(chunk);
    const langName = getLangDisplayName(targetLang);
    if (this.voices.length === 0) {
      this.voices = await loadSpeechVoices(350);
      if (sid !== this.sessionId || this.status !== 'speaking') return;
    }

    const matchedVoice = pickBestVoiceForLang(this.voices, targetLang, this.preferredVoiceURI);
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const native = getDocFlowNative();
    const browserVoiceUsable = Boolean(matchedVoice && (!isOffline || matchedVoice.localService));

    // Tier 1: Browser native SpeechSynthesis voice (e.g., Edge Microsoft Online Natural voices
    // or installed local Windows/macOS/Android OS voices matching the target language)
    if (browserVoiceUsable && matchedVoice && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.emit(targetLang, matchedVoice.name, '');
      const ok = await this.speakViaBrowserSpeechSynthesis(chunk, targetLang, matchedVoice, sid);
      if (sid !== this.sessionId || this.status !== 'speaking') return;
      if (ok) {
        this.chunkIndex += 1;
        void this.speakCurrentChunk(sid);
        return;
      }
    }

    // Tier 2: Online Neural Cloud Audio TTS (works in Google Chrome, Firefox, Brave, Safari & Electron online
    // with ZERO OS language pack installs and ZERO "switch to Edge" warnings!)
    if (!isOffline && !this.cloudTtsFailed) {
      this.emit(targetLang, `${langName} Neural Voice (Online)`, '');
      const ok = await this.tryCloudNeuralAudio(chunk, targetLang, sid);
      if (sid !== this.sessionId || this.status !== 'speaking') return;
      if (ok) {
        this.chunkIndex += 1;
        void this.speakCurrentChunk(sid);
        return;
      }
    }

    // Tier 3: Native OS Voice (Android TextToSpeech, Windows OneCore/SAPI, or Linux espeak-ng)
    const shortLang = getShortLangCode(targetLang);
    if (native?.speakText && !this.unavailableNativeLangs.has(shortLang)) {
      this.usingNativeTts = true;
      this.emit(targetLang, `System ${langName} Voice`, '');
      this.startRateCalibratedWordSync(sid, chunk);
      const res = await native.speakText({
        text: chunk,
        lang: targetLang,
        rate: this.rate,
      });
      this.stopWordSync();
      this.usingNativeTts = false;
      if (sid !== this.sessionId || this.status !== 'speaking') return;
      if (res.ok) {
        this.chunkIndex += 1;
        void this.speakCurrentChunk(sid);
        return;
      }
      // Remember OS lacks this language voice so subsequent chunks jump straight to bundled WASM offline TTS
      this.unavailableNativeLangs.add(shortLang);
    }

    // Tier 4: Bundled 100% Offline WASM Indic Speech Synthesizer (Telugu, Hindi, Tamil, English)
    // Works 100% offline in both Standalone Desktop Reader (Windows & Linux) AND offline Chrome/PWA!
    const wasmOk = await this.tryOfflineWasmSpeech(chunk, targetLang, sid);
    if (sid !== this.sessionId || this.status !== 'speaking') return;
    if (wasmOk) {
      this.chunkIndex += 1;
      void this.speakCurrentChunk(sid);
      return;
    }

    // Final fallback: browser default SpeechSynthesis if available
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.emit(targetLang, `${langName} (System Default)`, '');
      const ok = await this.speakViaBrowserSpeechSynthesis(chunk, targetLang, null, sid);
      if (sid !== this.sessionId || this.status !== 'speaking') return;
      if (ok) {
        this.chunkIndex += 1;
        void this.speakCurrentChunk(sid);
        return;
      }
    }

    this.status = 'idle';
    this.emit(
      targetLang,
      '',
      `Unable to play ${langName} audio on this device. Check system audio output and try again.`,
    );
  }

  private speakViaBrowserSpeechSynthesis(
    chunk: string,
    targetLang: string,
    matchedVoice: SpeechSynthesisVoice | null,
    sid: number,
  ): Promise<boolean> {
    return new Promise((resolve) => {
      if (sid !== this.sessionId || this.status !== 'speaking') {
        resolve(false);
        return;
      }
      const utter = new SpeechSynthesisUtterance(chunk);
      utter.lang = matchedVoice?.lang || targetLang;
      if (matchedVoice) {
        utter.voice = matchedVoice;
      }
      utter.rate = this.rate;
      utter.pitch = 1.0;

      const estimatedMs = Math.max(12_000, Math.round((chunk.length * 140) / Math.max(0.5, this.rate)));
      let settled = false;
      let sawBoundary = false;
      const fallbackDelayTimer = setTimeout(() => {
        if (!settled && !sawBoundary && sid === this.sessionId && this.status === 'speaking') {
          this.startRateCalibratedWordSync(sid, chunk);
        }
      }, 380);

      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(watchdog);
        clearTimeout(fallbackDelayTimer);
        this.stopWordSync();
        resolve(ok);
      };

      const watchdog = setTimeout(() => {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
        done(true);
      }, estimatedMs);

      utter.onboundary = (ev) => {
        if (settled || sid !== this.sessionId || this.status !== 'speaking') return;
        sawBoundary = true;
        this.stopWordSync();
        if (typeof ev.charIndex === 'number') {
          this.setActiveWordByCharIndex(sid, ev.charIndex);
        }
      };

      utter.onend = () => done(true);
      utter.onerror = (ev) => {
        if (ev.error === 'interrupted' || ev.error === 'canceled') {
          done(false);
          return;
        }
        done(false);
      };

      try {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utter);
      } catch {
        done(false);
      }
    });
  }
}
