import { useEffect, useState } from 'react';

export type OcrLanguageId =
  | 'eng+hin+tel+tam'
  | 'eng'
  | 'eng+tel'
  | 'eng+tam'
  | 'eng+hin'
  | 'tel'
  | 'tam'
  | 'hin';

export interface OcrLanguageOption {
  id: OcrLanguageId;
  label: string;
  shortLabel: string;
}

export const OCR_LANGUAGE_OPTIONS: OcrLanguageOption[] = [
  {
    id: 'eng+hin+tel+tam',
    label: 'Auto / All (English + తెలుగు + தமிழ் + हिन्दी)',
    shortLabel: 'Auto (All 4)',
  },
  {
    id: 'eng+tel',
    label: 'Telugu + English (తెలుగు)',
    shortLabel: 'Telugu + Eng',
  },
  {
    id: 'eng+tam',
    label: 'Tamil + English (தமிழ்)',
    shortLabel: 'Tamil + Eng',
  },
  {
    id: 'eng+hin',
    label: 'Hindi + English (हिन्दी)',
    shortLabel: 'Hindi + Eng',
  },
  {
    id: 'tel',
    label: 'Telugu Only (తెలుగు)',
    shortLabel: 'తెలుగు',
  },
  {
    id: 'tam',
    label: 'Tamil Only (தமிழ்)',
    shortLabel: 'தமிழ்',
  },
  {
    id: 'hin',
    label: 'Hindi Only (हिन्दी)',
    shortLabel: 'हिन्दी',
  },
  {
    id: 'eng',
    label: 'English Only (Fastest)',
    shortLabel: 'English',
  },
];

export const DEFAULT_OCR_LANG: OcrLanguageId = 'eng+hin+tel+tam';
const STORAGE_KEY = 'docflow_ocr_lang';
const CHANGE_EVENT = 'docflow-ocr-lang-changed';

export const INDIC_FONT_FALLBACK =
  '"Noto Sans Telugu", "Noto Sans Tamil", "Noto Sans Devanagari", "Nirmala UI", "Kohinoor Telugu", "Tamil Sangam MN", "Devanagari Sangam MN"';

export function isValidOcrLang(val: string | null | undefined): val is OcrLanguageId {
  return Boolean(val && OCR_LANGUAGE_OPTIONS.some((o) => o.id === val));
}

export function getSelectedOcrLang(): OcrLanguageId {
  if (typeof window === 'undefined') return DEFAULT_OCR_LANG;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return isValidOcrLang(saved) ? saved : DEFAULT_OCR_LANG;
  } catch {
    return DEFAULT_OCR_LANG;
  }
}

export function setSelectedOcrLang(lang: OcrLanguageId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new CustomEvent<OcrLanguageId>(CHANGE_EVENT, { detail: lang }));
}

export function useOcrLanguage(): [OcrLanguageId, (lang: OcrLanguageId) => void] {
  const [lang, setLang] = useState<OcrLanguageId>(() => getSelectedOcrLang());

  useEffect(() => {
    const onChanged = (e: Event) => {
      const detail = (e as CustomEvent<OcrLanguageId>).detail;
      if (isValidOcrLang(detail)) {
        setLang(detail);
      } else {
        setLang(getSelectedOcrLang());
      }
    };
    window.addEventListener(CHANGE_EVENT, onChanged);
    return () => window.removeEventListener(CHANGE_EVENT, onChanged);
  }, []);

  return [lang, setSelectedOcrLang];
}

export interface DetectedLanguageInfo {
  code: 'tel' | 'tam' | 'hin' | 'eng';
  label: string;
  nativeLabel: string;
  count: number;
}

export function detectDocumentLanguages(text: string): DetectedLanguageInfo[] {
  if (!text) return [];
  const telCount = (text.match(/[\u0C00-\u0C7F]/g) || []).length;
  const tamCount = (text.match(/[\u0B80-\u0BFF]/g) || []).length;
  const hinCount = (text.match(/[\u0900-\u097F]/g) || []).length;
  const engCount = (text.match(/[A-Za-z]/g) || []).length;

  const entries: DetectedLanguageInfo[] = [
    { code: 'tel' as const, label: 'Telugu', nativeLabel: 'తెలుగు', count: telCount },
    { code: 'tam' as const, label: 'Tamil', nativeLabel: 'தமிழ்', count: tamCount },
    { code: 'hin' as const, label: 'Hindi', nativeLabel: 'हिन्दी', count: hinCount },
    { code: 'eng' as const, label: 'English', nativeLabel: 'English', count: engCount },
  ].filter((e) => e.count > 0);

  if (entries.length === 0) return [];
  entries.sort((a, b) => b.count - a.count);
  const topCount = entries[0].count;
  return entries.filter((e) => e.count >= 3 || e.count * 25 >= topCount);
}

export function hasNonWinAnsiChars(text: string): boolean {
  // StandardFonts in pdf-lib only support WinAnsi (ASCII + Latin-1)
  return /[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/.test(text);
}

export function hasIndicChars(text: string): boolean {
  return /[\u0900-\u097F\u0B80-\u0BFF\u0C00-\u0C7F]/.test(text);
}

export function getIndicOfficeFontName(text: string, fallback: string): string {
  if (/[\u0C00-\u0C7F\u0B80-\u0BFF\u0900-\u097F]/.test(text)) {
    // Nirmala UI renders Telugu, Tamil, and Devanagari cleanly in MS Office; if unavailable Word falls back to Noto Sans
    return 'Nirmala UI';
  }
  return fallback;
}
