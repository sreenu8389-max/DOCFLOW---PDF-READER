import type { UiLanguageCode } from './i18n';

/**
 * Full-Website React-Safe Live DOM Translation Engine
 *
 * Translates every visible English word, sentence, heading, button, modal,
 * tooltip (`title`), `placeholder`, and `aria-label` across the entire
 * 123PDFWORLD application into any of the 20 UI languages:
 *
 * 1. React-safe: mutates `Text.nodeValue` and element attributes in-place
 *    without ever removing, splitting, or replacing React Fiber nodes.
 * 2. Reversible: stores exact original English text in WeakMaps so switching
 *    between any two languages always translates from clean English, and
 *    switching back to English restores originals in < 2ms.
 * 3. Instant + Offline-resilient: uses a 3-tier pipeline:
 *      Tier 0 — Built-in synchronous glossary (0ms, works offline)
 *      Tier 1 — Persistent localStorage cache per language (0ms on reload/revisit)
 *      Tier 2 — Fast parallel neural translation (/api/translate/google -> direct browser GTX)
 * 4. Safe Exclusions: skips PDF document pages (`[data-page-number]`),
 *    language picker native names (`[data-no-translate]`), code/pre/kbd/svg,
 *    URLs, emails, and user-typed input values.
 */

type TranslatableAttr = 'placeholder' | 'title' | 'aria-label';
const TRANSLATABLE_ATTRS: TranslatableAttr[] = ['placeholder', 'title', 'aria-label'];

const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'TEMPLATE',
  'TEXTAREA',
  'CODE',
  'PRE',
  'KBD',
  'SVG',
  'CANVAS',
  'MATH',
  'IFRAME',
  'AUDIO',
  'VIDEO',
]);

// Standalone brand tokens, file extensions, acronyms, and keyboard shortcuts that should never be mangled
const EXACT_SKIP_RE =
  /^(?:123PDFWORLD|123pdfworld\.com|DocFlow|PDF|PDF\/A|PDF\/A-2b|OCR|AI|TTS|PWA|UPI|DSC|ISO|AES|AES-256|SHA-256|RTL|LTR|URL|API|HTTP|HTTPS|HTML|CSS|JSON|XML|CSV|TXT|MD|DOC|DOCX|XLS|XLSX|PPT|PPTX|PNG|JPG|JPEG|WEBP|GIF|BMP|SVG|MP4|MP3|WAV|ZIP|APK|EXE|DEB|DMG|MSI|RPM|AppImage|DPI|KB|MB|GB|TB|MS|FPS|HD|4K|2D|3D|QR|PIN|OTP|ID|OK|v?\d+(?:\.\d+)*[a-z]?|Ctrl\+[A-Za-z0-9]+|Cmd\+[A-Za-z0-9]+|Alt\+[A-Za-z0-9]+|Shift\+[A-Za-z0-9]+|Esc|Enter|Tab|Space)$/i;

const URL_OR_EMAIL_RE = /^(?:https?:\/\/\S+|mailto:\S+|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|\/[\w./-]+)$/i;
const STORAGE_PREFIX = 'docflow-full-i18n-v1::';
const MAX_CACHE_ENTRIES = 2800;

interface TrackedTextEntry {
  original: string;
  lastApplied: string;
  lang: UiLanguageCode;
}

type TrackedAttrMap = Partial<Record<TranslatableAttr, TrackedTextEntry>>;

const trackedTextMap = new WeakMap<Text, TrackedTextEntry>();
const trackedAttrMap = new WeakMap<Element, TrackedAttrMap>();

// Keep weak-free registries via Set cleanup on restore/disconnect so switching back to English is instant
const activeTextNodes = new Set<Text>();
const activeAttrElements = new Set<Element>();

// Per-language translation dictionaries: lang -> Map<englishTrimmed, translatedTrimmed>
const langCaches = new Map<UiLanguageCode, Map<string, string>>();
const knownTargetValues = new Map<UiLanguageCode, Set<string>>();
const loadedFromStorage = new Set<UiLanguageCode>();
const inFlightStrings = new Map<string, Promise<string>>();
let saveTimers = new Map<UiLanguageCode, number>();

let activeLang: UiLanguageCode = 'en';
let observer: MutationObserver | null = null;
let isApplyingMutations = false;
let scanTimer: number | null = null;
let generation = 0;
let activeBatchCount = 0;
let serverEndpointAvailable: boolean | null = null;

// Original document title so we can translate and restore cleanly
let originalDocumentTitle: string | null = null;
let lastAppliedDocumentTitle: string | null = null;

const statusListeners = new Set<(translating: boolean) => void>();

function notifyTranslatingStatus(): void {
  const busy = activeBatchCount > 0;
  statusListeners.forEach((fn) => fn(busy));
}

export function subscribeDomTranslationStatus(fn: (translating: boolean) => void): () => void {
  statusListeners.add(fn);
  fn(activeBatchCount > 0);
  return () => {
    statusListeners.delete(fn);
  };
}

export function isDomTranslating(): boolean {
  return activeBatchCount > 0;
}

function getKnownTargets(lang: UiLanguageCode): Set<string> {
  let set = knownTargetValues.get(lang);
  if (!set) {
    set = new Set<string>();
    knownTargetValues.set(lang, set);
  }
  return set;
}

function getLangCache(lang: UiLanguageCode): Map<string, string> {
  let cache = langCaches.get(lang);
  if (!cache) {
    cache = new Map<string, string>();
    langCaches.set(lang, cache);
  }
  if (!loadedFromStorage.has(lang) && typeof window !== 'undefined') {
    loadedFromStorage.add(lang);
    const targets = getKnownTargets(lang);
    try {
      const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${lang}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string>;
        for (const [k, v] of Object.entries(parsed)) {
          if (typeof v === 'string' && v.trim()) {
            cache.set(k, v);
            targets.add(v.trim());
          }
        }
      }
    } catch {
      // Ignore storage read errors
    }
  }
  return cache;
}

function schedulePersistCache(lang: UiLanguageCode): void {
  if (typeof window === 'undefined' || lang === 'en') return;
  const existing = saveTimers.get(lang);
  if (existing !== undefined) {
    window.clearTimeout(existing);
  }
  const timerId = window.setTimeout(() => {
    saveTimers.delete(lang);
    const cache = langCaches.get(lang);
    if (!cache || cache.size === 0) return;
    try {
      // Keep the most recent MAX_CACHE_ENTRIES items
      const entries = Array.from(cache.entries());
      const trimmed =
        entries.length > MAX_CACHE_ENTRIES
          ? entries.slice(entries.length - MAX_CACHE_ENTRIES)
          : entries;
      const obj: Record<string, string> = {};
      for (const [k, v] of trimmed) {
        obj[k] = v;
      }
      window.localStorage.setItem(`${STORAGE_PREFIX}${lang}`, JSON.stringify(obj));
    } catch {
      // Ignore quota errors
    }
  }, 450);
  saveTimers.set(lang, timerId);
}

/**
 * Seeds Tier-0 instant built-in dictionary entries into the DOM translator cache
 * so known UI strings translate synchronously at 0ms even offline.
 */
export function seedDomTranslationGlossary(
  lang: UiLanguageCode,
  pairs: Array<[string, string]>,
): void {
  if (lang === 'en' || pairs.length === 0) return;
  const cache = getLangCache(lang);
  const targets = getKnownTargets(lang);
  for (const [en, tr] of pairs) {
    const cleanEn = en.trim();
    const cleanTr = tr.trim();
    if (cleanEn && cleanTr) {
      targets.add(cleanTr);
      if (!cache.has(cleanEn)) {
        cache.set(cleanEn, cleanTr);
      }
    }
  }
}

function shouldTranslateText(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1200) return false;
  // Must contain at least two ASCII letters (avoids numbers, punctuation, symbols, and already-Indic/CJK native scripts)
  if (!/[A-Za-z]{2,}/.test(trimmed)) return false;
  if (EXACT_SKIP_RE.test(trimmed)) return false;
  if (URL_OR_EMAIL_RE.test(trimmed)) return false;
  // Skip filename-only strings like "report_2026.pdf" or "scan_01.jpg"
  if (/^[\w.\-()]+\.(?:pdf|png|jpe?g|webp|docx?|xlsx?|pptx?|mp4|zip|apk|exe|deb|dmg)$/i.test(trimmed)) {
    return false;
  }
  // Skip pure file size / duration badges like "6.56 MB", "2m 51s", "1280x720"
  if (/^\d+(?:\.\d+)?\s*(?:B|KB|MB|GB|TB|ms|s|m|h|px|pt|dpi|fps|x\d+)$/i.test(trimmed)) {
    return false;
  }
  return true;
}

function isExcludedElement(el: Element | null): boolean {
  let curr: Element | null = el;
  while (curr) {
    if (SKIP_TAGS.has(curr.tagName)) return true;
    if (
      curr.hasAttribute('data-no-translate') ||
      curr.hasAttribute('data-page-number') ||
      curr.getAttribute('translate') === 'no' ||
      curr.classList.contains('notranslate')
    ) {
      return true;
    }
    const ce = curr.getAttribute('contenteditable');
    if (ce === '' || ce === 'true') return true;
    curr = curr.parentElement;
  }
  return false;
}

function splitWhitespace(raw: string): { lead: string; core: string; trail: string } {
  const leadMatch = raw.match(/^\s*/);
  const trailMatch = raw.match(/\s*$/);
  const lead = leadMatch ? leadMatch[0] : '';
  const trail = trailMatch ? trailMatch[0] : '';
  const core = raw.slice(lead.length, raw.length - trail.length);
  return { lead, core, trail };
}

function getGoogleTargetCode(lang: UiLanguageCode): string {
  if (lang === 'zh') return 'zh-CN';
  return lang;
}

function isOfflineEnvironment(): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  if (typeof window !== 'undefined') {
    const proto = window.location?.protocol || '';
    if (proto === 'file:' || proto === 'chrome-extension:') return true;
  }
  return false;
}

async function translateOneDirectGtx(text: string, targetCode: string): Promise<string> {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(
    targetCode,
  )}&dt=t&q=${encodeURIComponent(text)}`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`GTX HTTP ${resp.status}`);
  const data = (await resp.json()) as unknown[];
  const segs = Array.isArray(data?.[0]) ? (data[0] as unknown[][]) : [];
  const joined = segs
    .map((s) => (Array.isArray(s) && typeof s[0] === 'string' ? s[0] : ''))
    .join('')
    .trim();
  return joined || text;
}

async function translateBatchChunk(
  texts: string[],
  lang: UiLanguageCode,
): Promise<string[]> {
  if (texts.length === 0) return [];
  const targetCode = getGoogleTargetCode(lang);

  // 1. Try server-side /api/translate/google first (has Gemini fallback if GTX rate-limits)
  if (!isOfflineEnvironment() && serverEndpointAvailable !== false) {
    try {
      const resp = await fetch('/api/translate/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          texts,
          targetLang: targetCode,
          sourceLang: 'en',
        }),
      });
      const ct = resp.headers.get('content-type') || '';
      if (resp.status === 404 || !ct.includes('application/json')) {
        serverEndpointAvailable = false;
      } else if (resp.ok) {
        serverEndpointAvailable = true;
        const data = (await resp.json()) as { translations?: string[] };
        if (Array.isArray(data.translations) && data.translations.length === texts.length) {
          return data.translations.map((tr, idx) => String(tr || '').trim() || texts[idx]);
        }
      }
    } catch {
      // Fall through to direct browser Google Translate
    }
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return texts;
  }

  // 2. Direct browser Google Translate (works on static Firebase Hosting 123pdfworld.com!)
  if (texts.length === 1) {
    try {
      return [await translateOneDirectGtx(texts[0], targetCode)];
    } catch {
      return texts;
    }
  }

  try {
    const joined = texts.map((t, pos) => `[[${pos}]] ${t}`).join('\n');
    const translatedJoined = await translateOneDirectGtx(joined, targetCode);
    const markerRe = /\[\[\s*(\d+)\s*\]\]/g;
    const hits: Array<{ pos: number; start: number; end: number }> = [];
    let m: RegExpExecArray | null;
    while ((m = markerRe.exec(translatedJoined)) !== null) {
      hits.push({ pos: Number(m[1]), start: m.index, end: m.index + m[0].length });
    }
    if (hits.length === texts.length) {
      const out = texts.slice();
      for (let h = 0; h < hits.length; h++) {
        const cur = hits[h];
        const nextStart = h + 1 < hits.length ? hits[h + 1].start : translatedJoined.length;
        const segText = translatedJoined.slice(cur.end, nextStart).trim();
        if (cur.pos >= 0 && cur.pos < texts.length && segText) {
          out[cur.pos] = segText;
        }
      }
      return out;
    }
  } catch {
    // Fallback to smaller individual calls below
  }

  // Fallback: translate individually with modest concurrency
  const out = texts.slice();
  const CONCURRENCY = 4;
  let nextIdx = 0;
  const worker = async () => {
    while (nextIdx < texts.length) {
      const idx = nextIdx++;
      try {
        out[idx] = await translateOneDirectGtx(texts[idx], targetCode);
      } catch {
        out[idx] = texts[idx];
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, texts.length) }, worker));
  return out;
}

interface PendingTextTarget {
  kind: 'text';
  node: Text;
  original: string;
  lead: string;
  core: string;
  trail: string;
}

interface PendingAttrTarget {
  kind: 'attr';
  el: Element;
  attr: TranslatableAttr;
  original: string;
  core: string;
}

type PendingTarget = PendingTextTarget | PendingAttrTarget;

function applyTranslationToTarget(
  target: PendingTarget,
  translatedCore: string,
  lang: UiLanguageCode,
): void {
  if (!translatedCore) return;
  isApplyingMutations = true;
  try {
    if (target.kind === 'text') {
      if (!target.node.isConnected) return;
      const nextValue = `${target.lead}${translatedCore}${target.trail}`;
      if (target.node.nodeValue !== nextValue) {
        target.node.nodeValue = nextValue;
      }
      trackedTextMap.set(target.node, {
        original: target.original,
        lastApplied: nextValue,
        lang,
      });
      activeTextNodes.add(target.node);
    } else {
      if (!target.el.isConnected) return;
      if (target.el.getAttribute(target.attr) !== translatedCore) {
        target.el.setAttribute(target.attr, translatedCore);
      }
      const existing = trackedAttrMap.get(target.el) || {};
      existing[target.attr] = {
        original: target.original,
        lastApplied: translatedCore,
        lang,
      };
      trackedAttrMap.set(target.el, existing);
      activeAttrElements.add(target.el);
    }
  } finally {
    isApplyingMutations = false;
  }
}

function restoreAllToEnglish(): void {
  isApplyingMutations = true;
  try {
    activeTextNodes.forEach((node) => {
      if (!node.isConnected) return;
      const entry = trackedTextMap.get(node);
      if (entry && node.nodeValue === entry.lastApplied) {
        node.nodeValue = entry.original;
      }
      trackedTextMap.delete(node);
    });
    activeTextNodes.clear();

    activeAttrElements.forEach((el) => {
      if (!el.isConnected) return;
      const map = trackedAttrMap.get(el);
      if (map) {
        for (const attr of TRANSLATABLE_ATTRS) {
          const entry = map[attr];
          if (entry && el.getAttribute(attr) === entry.lastApplied) {
            el.setAttribute(attr, entry.original);
          }
        }
      }
      trackedAttrMap.delete(el);
    });
    activeAttrElements.clear();

    if (
      typeof document !== 'undefined' &&
      originalDocumentTitle &&
      document.title === lastAppliedDocumentTitle
    ) {
      document.title = originalDocumentTitle;
    }
    lastAppliedDocumentTitle = null;
  } finally {
    isApplyingMutations = false;
  }
}

function collectPendingTargets(root: Node, lang: UiLanguageCode): PendingTarget[] {
  const targets: PendingTarget[] = [];
  const cache = getLangCache(lang);
  const knownTargets = getKnownTargets(lang);

  const inspectTextNode = (node: Text) => {
    if (!node.isConnected) return;
    if (isExcludedElement(node.parentElement)) return;
    const currentVal = node.nodeValue || '';
    if (!currentVal.trim()) return;

    const existing = trackedTextMap.get(node);
    let sourceFull: string;

    if (existing) {
      if (currentVal === existing.lastApplied) {
        if (existing.lang === lang) return; // Already translated for current language!
        sourceFull = existing.original;
      } else {
        // React updated the text content dynamically! Treat new value as fresh English source.
        sourceFull = currentVal;
      }
    } else {
      sourceFull = currentVal;
    }

    const { lead, core, trail } = splitWhitespace(sourceFull);
    if (!shouldTranslateText(core)) return;
    if (!existing && knownTargets.has(core) && !cache.has(core)) return;

    const cached = cache.get(core);
    if (cached) {
      applyTranslationToTarget(
        { kind: 'text', node, original: sourceFull, lead, core, trail },
        cached,
        lang,
      );
      return;
    }

    targets.push({ kind: 'text', node, original: sourceFull, lead, core, trail });
  };

  const inspectElementAttrs = (el: Element) => {
    if (!el.isConnected || isExcludedElement(el)) return;
    const map = trackedAttrMap.get(el);
    for (const attr of TRANSLATABLE_ATTRS) {
      const currentVal = el.getAttribute(attr);
      if (!currentVal || !currentVal.trim()) continue;

      const existing = map?.[attr];
      let sourceVal: string;
      if (existing) {
        if (currentVal === existing.lastApplied) {
          if (existing.lang === lang) continue;
          sourceVal = existing.original;
        } else {
          sourceVal = currentVal;
        }
      } else {
        sourceVal = currentVal;
      }

      const core = sourceVal.trim();
      if (!shouldTranslateText(core)) continue;

      const cached = cache.get(core);
      if (cached) {
        applyTranslationToTarget({ kind: 'attr', el, attr, original: sourceVal, core }, cached, lang);
        continue;
      }
      targets.push({ kind: 'attr', el, attr, original: sourceVal, core });
    }
  };

  if (root.nodeType === Node.TEXT_NODE) {
    inspectTextNode(root as Text);
    return targets;
  }

  if (root.nodeType === Node.ELEMENT_NODE) {
    const el = root as Element;
    if (isExcludedElement(el)) return targets;
    inspectElementAttrs(el);
  }

  const walker = document.createTreeWalker(
    root,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const el = node as Element;
          if (
            SKIP_TAGS.has(el.tagName) ||
            el.hasAttribute('data-no-translate') ||
            el.hasAttribute('data-page-number') ||
            el.getAttribute('translate') === 'no' ||
            el.classList.contains('notranslate')
          ) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    },
  );

  let current = walker.nextNode();
  while (current) {
    if (current.nodeType === Node.TEXT_NODE) {
      inspectTextNode(current as Text);
    } else if (current.nodeType === Node.ELEMENT_NODE) {
      inspectElementAttrs(current as Element);
    }
    current = walker.nextNode();
  }

  return targets;
}

async function translateDocumentTitle(lang: UiLanguageCode, gen: number): Promise<void> {
  if (typeof document === 'undefined') return;
  const currTitle = document.title;
  if (!currTitle) return;

  if (!originalDocumentTitle || (lastAppliedDocumentTitle && currTitle !== lastAppliedDocumentTitle)) {
    originalDocumentTitle = currTitle;
  }
  const sourceTitle = originalDocumentTitle;
  if (!shouldTranslateText(sourceTitle)) return;

  const cache = getLangCache(lang);
  const cached = cache.get(sourceTitle);
  if (cached) {
    if (gen === generation && activeLang === lang) {
      document.title = cached;
      lastAppliedDocumentTitle = cached;
    }
    return;
  }

  try {
    const [translated] = await translateBatchChunk([sourceTitle], lang);
    if (translated && translated !== sourceTitle) {
      cache.set(sourceTitle, translated);
      schedulePersistCache(lang);
    }
    if (gen === generation && activeLang === lang && translated) {
      document.title = translated;
      lastAppliedDocumentTitle = translated;
    }
  } catch {
    // Ignore title translation errors
  }
}

async function processPendingTargets(
  targets: PendingTarget[],
  lang: UiLanguageCode,
  gen: number,
): Promise<void> {
  if (targets.length === 0 || lang === 'en') return;

  const cache = getLangCache(lang);

  // Deduplicate unique strings to minimize network calls
  const byCore = new Map<string, PendingTarget[]>();
  const uniqueStrings: string[] = [];

  for (const t of targets) {
    let list = byCore.get(t.core);
    if (!list) {
      list = [];
      byCore.set(t.core, list);
      uniqueStrings.push(t.core);
    }
    list.push(t);
  }

  // Separate strings already in-flight vs brand new
  const toFetch: string[] = [];
  const waitingInFlight: Array<{ core: string; promise: Promise<string> }> = [];

  for (const core of uniqueStrings) {
    const hit = cache.get(core);
    if (hit) {
      if (gen === generation && activeLang === lang) {
        byCore.get(core)?.forEach((t) => applyTranslationToTarget(t, hit, lang));
      }
      continue;
    }
    const flightKey = `${lang}::${core}`;
    const existingFlight = inFlightStrings.get(flightKey);
    if (existingFlight) {
      waitingInFlight.push({ core, promise: existingFlight });
    } else {
      toFetch.push(core);
    }
  }

  if (waitingInFlight.length > 0) {
    waitingInFlight.forEach(({ core, promise }) => {
      void promise.then((translated) => {
        if (gen === generation && activeLang === lang && translated) {
          byCore.get(core)?.forEach((t) => applyTranslationToTarget(t, translated, lang));
        }
      });
    });
  }

  if (toFetch.length === 0) return;

  // Split into fast parallel chunks (~32 items or ~1400 chars per chunk)
  const chunks: string[][] = [];
  let cursor = 0;
  while (cursor < toFetch.length) {
    const chunk: string[] = [];
    let chars = 0;
    while (cursor < toFetch.length && chunk.length < 32) {
      const s = toFetch[cursor];
      if (chunk.length > 0 && chars + s.length + 12 > 1400) break;
      chunk.push(s);
      chars += s.length + 12;
      cursor++;
    }
    chunks.push(chunk);
  }

  // Register in-flight promises for every string we are about to fetch
  const chunkResolvers = new Map<string, (tr: string) => void>();
  for (const s of toFetch) {
    const flightKey = `${lang}::${s}`;
    const p = new Promise<string>((resolve) => {
      chunkResolvers.set(flightKey, resolve);
    });
    inFlightStrings.set(flightKey, p);
  }

  activeBatchCount += 1;
  notifyTranslatingStatus();

  try {
    const MAX_PARALLEL = 3;
    let chunkCursor = 0;
    const runWorker = async () => {
      while (chunkCursor < chunks.length) {
        const chunk = chunks[chunkCursor++];
        try {
          const translatedList = await translateBatchChunk(chunk, lang);
          let cacheUpdated = false;
          for (let i = 0; i < chunk.length; i++) {
            const orig = chunk[i];
            const tr = (translatedList[i] || '').trim() || orig;
            if (tr && tr !== orig) {
              cache.set(orig, tr);
              getKnownTargets(lang).add(tr);
              cacheUpdated = true;
            }
            const flightKey = `${lang}::${orig}`;
            chunkResolvers.get(flightKey)?.(tr);
            inFlightStrings.delete(flightKey);
            if (gen === generation && activeLang === lang && tr) {
              byCore.get(orig)?.forEach((t) => applyTranslationToTarget(t, tr, lang));
            }
          }
          if (cacheUpdated) {
            schedulePersistCache(lang);
          }
        } catch {
          for (const orig of chunk) {
            const flightKey = `${lang}::${orig}`;
            chunkResolvers.get(flightKey)?.(orig);
            inFlightStrings.delete(flightKey);
          }
        }
      }
    };

    await Promise.all(Array.from({ length: Math.min(MAX_PARALLEL, chunks.length) }, runWorker));
  } finally {
    activeBatchCount = Math.max(0, activeBatchCount - 1);
    notifyTranslatingStatus();
  }
}

function scheduleFullScan(): void {
  if (typeof window === 'undefined' || activeLang === 'en') return;
  if (scanTimer !== null) {
    window.clearTimeout(scanTimer);
  }
  const scheduledLang = activeLang;
  const scheduledGen = generation;
  scanTimer = window.setTimeout(() => {
    scanTimer = null;
    if (scheduledGen !== generation || activeLang !== scheduledLang || !document.body) return;
    const pending = collectPendingTargets(document.body, scheduledLang);
    if (pending.length > 0) {
      void processPendingTargets(pending, scheduledLang, scheduledGen);
    }
  }, 45);
}

function ensureObserverRunning(): void {
  if (observer || typeof MutationObserver === 'undefined' || typeof document === 'undefined' || !document.body) {
    return;
  }
  observer = new MutationObserver((mutations) => {
    if (isApplyingMutations || activeLang === 'en') return;
    let hasRelevantChange = false;
    for (const m of mutations) {
      if (m.type === 'childList' && m.addedNodes.length > 0) {
        hasRelevantChange = true;
        break;
      }
      if (m.type === 'characterData') {
        hasRelevantChange = true;
        break;
      }
      if (m.type === 'attributes') {
        hasRelevantChange = true;
        break;
      }
    }
    if (hasRelevantChange) {
      scheduleFullScan();
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: TRANSLATABLE_ATTRS,
  });
}

function stopObserver(): void {
  if (observer) {
    observer.disconnect();
    observer = null;
  }
  if (scanTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(scanTimer);
    scanTimer = null;
  }
}

/**
 * Activates full-website translation for `lang` (or cleanly restores English when `lang === 'en'`).
 */
export function applyFullWebsiteTranslation(lang: UiLanguageCode): void {
  if (typeof document === 'undefined') return;
  generation += 1;
  const myGen = generation;
  activeLang = lang;

  if (lang === 'en') {
    stopObserver();
    restoreAllToEnglish();
    return;
  }

  const runPass = () => {
    if (myGen !== generation || activeLang !== lang || !document.body) return;
    ensureObserverRunning();
    const pending = collectPendingTargets(document.body, lang);
    void translateDocumentTitle(lang, myGen);
    if (pending.length > 0) {
      void processPendingTargets(pending, lang, myGen);
    }
  };

  if (document.body) {
    // Run immediately AND again after React flushes any pending re-render from setUiLanguage
    runPass();
    window.requestAnimationFrame(() => {
      runPass();
    });
  } else {
    window.addEventListener('DOMContentLoaded', runPass, { once: true });
  }
}

/**
 * Triggers a lightweight re-scan (e.g. after switching workspace tabs or updating document.title).
 */
export function refreshFullWebsiteTranslation(): void {
  if (typeof document === 'undefined' || activeLang === 'en') return;
  const lang = activeLang;
  const gen = generation;
  void translateDocumentTitle(lang, gen);
  scheduleFullScan();
}
