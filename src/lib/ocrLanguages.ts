import { useEffect, useState } from 'react';

export type OcrLanguageRegion = 'indian' | 'world';

export type OcrLanguageId =
  // Bundled Offline Auto + English + All 22 Scheduled Indian Languages
  | 'eng+hin+tel+tam'
  | 'eng'
  | 'eng+hin'
  | 'eng+tel'
  | 'eng+tam'
  | 'eng+kan'
  | 'eng+mal'
  | 'eng+ben'
  | 'eng+mar'
  | 'eng+guj'
  | 'eng+pan'
  | 'eng+ori'
  | 'eng+asm'
  | 'eng+urd'
  | 'eng+san'
  | 'eng+nep'
  | 'eng+snd'
  | 'eng+kok'
  | 'eng+mai'
  | 'eng+doi'
  | 'eng+brx'
  | 'eng+ks'
  | 'eng+mni'
  | 'eng+sat'
  // Single-script Indian presets (used internally & for legacy saved prefs)
  | 'hin'
  | 'tel'
  | 'tam'
  | 'kan'
  | 'mal'
  | 'ben'
  | 'mar'
  | 'guj'
  | 'pan'
  | 'ori'
  | 'asm'
  | 'urd'
  | 'san'
  | 'nep'
  | 'snd'
  // World Languages (Online + AI Support)
  | 'world+auto'
  | 'ara'
  | 'chi_sim'
  | 'chi_tra'
  | 'jpn'
  | 'kor'
  | 'spa'
  | 'fra'
  | 'deu'
  | 'por'
  | 'rus'
  | 'ita'
  | 'nld'
  | 'tur'
  | 'pol'
  | 'vie'
  | 'tha'
  | 'ind'
  | 'msa'
  | 'tgl'
  | 'fas'
  | 'heb'
  | 'ell'
  | 'ukr'
  | 'ces'
  | 'ron'
  | 'hun'
  | 'swe'
  | 'nor'
  | 'dan'
  | 'fin'
  | 'bul'
  | 'hrv'
  | 'srp'
  | 'slk'
  | 'slv'
  | 'lit'
  | 'lav'
  | 'est'
  | 'swa'
  | 'amh'
  | 'mya'
  | 'khm'
  | 'lao'
  | 'sin'
  | 'pus'
  | 'cat'
  | 'afr'
  | 'lat';

export interface OcrLanguageOption {
  id: OcrLanguageId;
  /** Actual Tesseract traineddata code(s) joined with '+' */
  tessLang: string;
  /** BCP-47 / ISO-639 hint for Gemini AI & Google Drive OCR */
  googleHint?: string;
  label: string;
  shortLabel: string;
  region: OcrLanguageRegion;
  offlineSupported: boolean;
  /** Hide pure single-script legacy entries from main dropdowns to keep lists clean */
  hiddenInMenu?: boolean;
}

/**
 * Tesseract 4 tessdata_fast models bundled locally in /public/ocr/*.traineddata.gz
 * (and shipped inside Desktop & Android Offline Reader apps + PWA CacheFirst storage).
 */
export const BUNDLED_OFFLINE_TESS_LANGS = new Set<string>([
  'eng',
  'hin',
  'tel',
  'tam',
  'kan',
  'mal',
  'ben',
  'mar',
  'guj',
  'pan',
  'ori',
  'asm',
  'urd',
  'san',
  'nep',
  'snd',
]);

export const INDIAN_OCR_LANGUAGE_OPTIONS: OcrLanguageOption[] = [
  {
    id: 'eng+hin+tel+tam',
    tessLang: 'eng+hin+tel+tam',
    label: 'Auto Indian (English + हिन्दी + తెలుగు + தமிழ்)',
    shortLabel: 'Auto (Indian)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng',
    tessLang: 'eng',
    googleHint: 'en',
    label: 'English (Fastest)',
    shortLabel: 'English',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+hin',
    tessLang: 'eng+hin',
    googleHint: 'hi',
    label: 'Hindi + English (हिन्दी)',
    shortLabel: 'Hindi (हिन्दी)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+tel',
    tessLang: 'eng+tel',
    googleHint: 'te',
    label: 'Telugu + English (తెలుగు)',
    shortLabel: 'Telugu (తెలుగు)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+tam',
    tessLang: 'eng+tam',
    googleHint: 'ta',
    label: 'Tamil + English (தமிழ்)',
    shortLabel: 'Tamil (தமிழ்)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+kan',
    tessLang: 'eng+kan',
    googleHint: 'kn',
    label: 'Kannada + English (ಕನ್ನಡ)',
    shortLabel: 'Kannada (ಕನ್ನಡ)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+mal',
    tessLang: 'eng+mal',
    googleHint: 'ml',
    label: 'Malayalam + English (മലയാളം)',
    shortLabel: 'Malayalam (മലയാളം)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+ben',
    tessLang: 'eng+ben',
    googleHint: 'bn',
    label: 'Bengali + English (বাংলা)',
    shortLabel: 'Bengali (বাংলা)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+mar',
    tessLang: 'eng+mar',
    googleHint: 'mr',
    label: 'Marathi + English (मराठी)',
    shortLabel: 'Marathi (मराठी)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+guj',
    tessLang: 'eng+guj',
    googleHint: 'gu',
    label: 'Gujarati + English (ગુજરાતી)',
    shortLabel: 'Gujarati (ગુજરાતી)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+pan',
    tessLang: 'eng+pan',
    googleHint: 'pa',
    label: 'Punjabi + English (ਪੰਜਾਬੀ)',
    shortLabel: 'Punjabi (ਪੰਜਾਬੀ)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+ori',
    tessLang: 'eng+ori',
    googleHint: 'or',
    label: 'Odia + English (ଓଡ଼ିଆ)',
    shortLabel: 'Odia (ଓଡ଼ିଆ)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+asm',
    tessLang: 'eng+asm',
    googleHint: 'as',
    label: 'Assamese + English (অসমীয়া)',
    shortLabel: 'Assamese (অসমীয়া)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+urd',
    tessLang: 'eng+urd',
    googleHint: 'ur',
    label: 'Urdu + English (اردو)',
    shortLabel: 'Urdu (اردو)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+san',
    tessLang: 'eng+san',
    googleHint: 'sa',
    label: 'Sanskrit + English (संस्कृतम्)',
    shortLabel: 'Sanskrit (संस्कृतम्)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+nep',
    tessLang: 'eng+nep',
    googleHint: 'ne',
    label: 'Nepali + English (नेपाली)',
    shortLabel: 'Nepali (नेपाली)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+snd',
    tessLang: 'eng+snd',
    googleHint: 'sd',
    label: 'Sindhi + English (سنڌي)',
    shortLabel: 'Sindhi (سنڌي)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+kok',
    tessLang: 'eng+mar',
    googleHint: 'kok',
    label: 'Konkani + English (कोंकणी)',
    shortLabel: 'Konkani (कोंकणी)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+mai',
    tessLang: 'eng+hin',
    googleHint: 'mai',
    label: 'Maithili + English (मैथिली)',
    shortLabel: 'Maithili (मैथिली)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+doi',
    tessLang: 'eng+hin',
    googleHint: 'doi',
    label: 'Dogri + English (डोगरी)',
    shortLabel: 'Dogri (डोगरी)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+brx',
    tessLang: 'eng+hin',
    googleHint: 'brx',
    label: 'Bodo + English (बड़ो)',
    shortLabel: 'Bodo (बड़ो)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+ks',
    tessLang: 'eng+urd',
    googleHint: 'ks',
    label: 'Kashmiri + English (کٲشُر)',
    shortLabel: 'Kashmiri (کٲشُر)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+mni',
    tessLang: 'eng+ben',
    googleHint: 'mni',
    label: 'Manipuri / Meitei + English (মৈতৈলোন্)',
    shortLabel: 'Manipuri (মৈতৈলোন্)',
    region: 'indian',
    offlineSupported: true,
  },
  {
    id: 'eng+sat',
    tessLang: 'eng+hin',
    googleHint: 'sat',
    label: 'Santali + English (संताली)',
    shortLabel: 'Santali (संताली)',
    region: 'indian',
    offlineSupported: true,
  },
  // Pure single-script internal presets (kept valid for Read Aloud OCR & backwards compatibility)
  { id: 'hin', tessLang: 'hin', googleHint: 'hi', label: 'Hindi Only (हिन्दी)', shortLabel: 'हिन्दी', region: 'indian', offlineSupported: true, hiddenInMenu: true },
  { id: 'tel', tessLang: 'tel', googleHint: 'te', label: 'Telugu Only (తెలుగు)', shortLabel: 'తెలుగు', region: 'indian', offlineSupported: true, hiddenInMenu: true },
  { id: 'tam', tessLang: 'tam', googleHint: 'ta', label: 'Tamil Only (தமிழ்)', shortLabel: 'தமிழ்', region: 'indian', offlineSupported: true, hiddenInMenu: true },
  { id: 'kan', tessLang: 'kan', googleHint: 'kn', label: 'Kannada Only (ಕನ್ನಡ)', shortLabel: 'ಕನ್ನಡ', region: 'indian', offlineSupported: true, hiddenInMenu: true },
  { id: 'mal', tessLang: 'mal', googleHint: 'ml', label: 'Malayalam Only (മലയാളം)', shortLabel: 'മലയാളം', region: 'indian', offlineSupported: true, hiddenInMenu: true },
  { id: 'ben', tessLang: 'ben', googleHint: 'bn', label: 'Bengali Only (বাংলা)', shortLabel: 'বাংলা', region: 'indian', offlineSupported: true, hiddenInMenu: true },
  { id: 'mar', tessLang: 'mar', googleHint: 'mr', label: 'Marathi Only (मराठी)', shortLabel: 'मराठी', region: 'indian', offlineSupported: true, hiddenInMenu: true },
  { id: 'guj', tessLang: 'guj', googleHint: 'gu', label: 'Gujarati Only (ગુજરાતી)', shortLabel: 'ગુજરાતી', region: 'indian', offlineSupported: true, hiddenInMenu: true },
  { id: 'pan', tessLang: 'pan', googleHint: 'pa', label: 'Punjabi Only (ਪੰਜਾਬੀ)', shortLabel: 'ਪੰਜਾਬੀ', region: 'indian', offlineSupported: true, hiddenInMenu: true },
  { id: 'ori', tessLang: 'ori', googleHint: 'or', label: 'Odia Only (ଓଡ଼ିଆ)', shortLabel: 'ଓଡ଼ିଆ', region: 'indian', offlineSupported: true, hiddenInMenu: true },
  { id: 'asm', tessLang: 'asm', googleHint: 'as', label: 'Assamese Only (অসমীয়া)', shortLabel: 'অসমীয়া', region: 'indian', offlineSupported: true, hiddenInMenu: true },
  { id: 'urd', tessLang: 'urd', googleHint: 'ur', label: 'Urdu Only (اردو)', shortLabel: 'اردو', region: 'indian', offlineSupported: true, hiddenInMenu: true },
  { id: 'san', tessLang: 'san', googleHint: 'sa', label: 'Sanskrit Only (संस्कृतम्)', shortLabel: 'संस्कृतम्', region: 'indian', offlineSupported: true, hiddenInMenu: true },
  { id: 'nep', tessLang: 'nep', googleHint: 'ne', label: 'Nepali Only (नेपाली)', shortLabel: 'नेपाली', region: 'indian', offlineSupported: true, hiddenInMenu: true },
  { id: 'snd', tessLang: 'snd', googleHint: 'sd', label: 'Sindhi Only (سنڌي)', shortLabel: 'سنڌي', region: 'indian', offlineSupported: true, hiddenInMenu: true },
];

export const WORLD_OCR_LANGUAGE_OPTIONS: OcrLanguageOption[] = [
  { id: 'world+auto', tessLang: 'eng', label: 'Auto-Detect Any World Language (Online AI)', shortLabel: 'Auto World (AI)', region: 'world', offlineSupported: false },
  { id: 'ara', tessLang: 'ara', googleHint: 'ar', label: 'Arabic (العربية)', shortLabel: 'Arabic', region: 'world', offlineSupported: false },
  { id: 'chi_sim', tessLang: 'chi_sim', googleHint: 'zh-CN', label: 'Chinese Simplified (简体中文)', shortLabel: 'Chinese (Simp)', region: 'world', offlineSupported: false },
  { id: 'chi_tra', tessLang: 'chi_tra', googleHint: 'zh-TW', label: 'Chinese Traditional (繁體中文)', shortLabel: 'Chinese (Trad)', region: 'world', offlineSupported: false },
  { id: 'jpn', tessLang: 'jpn', googleHint: 'ja', label: 'Japanese (日本語)', shortLabel: 'Japanese', region: 'world', offlineSupported: false },
  { id: 'kor', tessLang: 'kor', googleHint: 'ko', label: 'Korean (한국어)', shortLabel: 'Korean', region: 'world', offlineSupported: false },
  { id: 'spa', tessLang: 'spa', googleHint: 'es', label: 'Spanish (Español)', shortLabel: 'Spanish', region: 'world', offlineSupported: false },
  { id: 'fra', tessLang: 'fra', googleHint: 'fr', label: 'French (Français)', shortLabel: 'French', region: 'world', offlineSupported: false },
  { id: 'deu', tessLang: 'deu', googleHint: 'de', label: 'German (Deutsch)', shortLabel: 'German', region: 'world', offlineSupported: false },
  { id: 'por', tessLang: 'por', googleHint: 'pt', label: 'Portuguese (Português)', shortLabel: 'Portuguese', region: 'world', offlineSupported: false },
  { id: 'rus', tessLang: 'rus', googleHint: 'ru', label: 'Russian (Русский)', shortLabel: 'Russian', region: 'world', offlineSupported: false },
  { id: 'ita', tessLang: 'ita', googleHint: 'it', label: 'Italian (Italiano)', shortLabel: 'Italian', region: 'world', offlineSupported: false },
  { id: 'nld', tessLang: 'nld', googleHint: 'nl', label: 'Dutch (Nederlands)', shortLabel: 'Dutch', region: 'world', offlineSupported: false },
  { id: 'tur', tessLang: 'tur', googleHint: 'tr', label: 'Turkish (Türkçe)', shortLabel: 'Turkish', region: 'world', offlineSupported: false },
  { id: 'pol', tessLang: 'pol', googleHint: 'pl', label: 'Polish (Polski)', shortLabel: 'Polish', region: 'world', offlineSupported: false },
  { id: 'vie', tessLang: 'vie', googleHint: 'vi', label: 'Vietnamese (Tiếng Việt)', shortLabel: 'Vietnamese', region: 'world', offlineSupported: false },
  { id: 'tha', tessLang: 'tha', googleHint: 'th', label: 'Thai (ไทย)', shortLabel: 'Thai', region: 'world', offlineSupported: false },
  { id: 'ind', tessLang: 'ind', googleHint: 'id', label: 'Indonesian (Bahasa Indonesia)', shortLabel: 'Indonesian', region: 'world', offlineSupported: false },
  { id: 'msa', tessLang: 'msa', googleHint: 'ms', label: 'Malay (Bahasa Melayu)', shortLabel: 'Malay', region: 'world', offlineSupported: false },
  { id: 'tgl', tessLang: 'tgl', googleHint: 'tl', label: 'Filipino / Tagalog', shortLabel: 'Filipino', region: 'world', offlineSupported: false },
  { id: 'fas', tessLang: 'fas', googleHint: 'fa', label: 'Persian / Farsi (فارسی)', shortLabel: 'Persian', region: 'world', offlineSupported: false },
  { id: 'heb', tessLang: 'heb', googleHint: 'he', label: 'Hebrew (עברית)', shortLabel: 'Hebrew', region: 'world', offlineSupported: false },
  { id: 'ell', tessLang: 'ell', googleHint: 'el', label: 'Greek (Ελληνικά)', shortLabel: 'Greek', region: 'world', offlineSupported: false },
  { id: 'ukr', tessLang: 'ukr', googleHint: 'uk', label: 'Ukrainian (Українська)', shortLabel: 'Ukrainian', region: 'world', offlineSupported: false },
  { id: 'ces', tessLang: 'ces', googleHint: 'cs', label: 'Czech (Čeština)', shortLabel: 'Czech', region: 'world', offlineSupported: false },
  { id: 'ron', tessLang: 'ron', googleHint: 'ro', label: 'Romanian (Română)', shortLabel: 'Romanian', region: 'world', offlineSupported: false },
  { id: 'hun', tessLang: 'hun', googleHint: 'hu', label: 'Hungarian (Magyar)', shortLabel: 'Hungarian', region: 'world', offlineSupported: false },
  { id: 'swe', tessLang: 'swe', googleHint: 'sv', label: 'Swedish (Svenska)', shortLabel: 'Swedish', region: 'world', offlineSupported: false },
  { id: 'nor', tessLang: 'nor', googleHint: 'nb', label: 'Norwegian (Norsk)', shortLabel: 'Norwegian', region: 'world', offlineSupported: false },
  { id: 'dan', tessLang: 'dan', googleHint: 'da', label: 'Danish (Dansk)', shortLabel: 'Danish', region: 'world', offlineSupported: false },
  { id: 'fin', tessLang: 'fin', googleHint: 'fi', label: 'Finnish (Suomi)', shortLabel: 'Finnish', region: 'world', offlineSupported: false },
  { id: 'bul', tessLang: 'bul', googleHint: 'bg', label: 'Bulgarian (Български)', shortLabel: 'Bulgarian', region: 'world', offlineSupported: false },
  { id: 'hrv', tessLang: 'hrv', googleHint: 'hr', label: 'Croatian (Hrvatski)', shortLabel: 'Croatian', region: 'world', offlineSupported: false },
  { id: 'srp', tessLang: 'srp', googleHint: 'sr', label: 'Serbian (Српски)', shortLabel: 'Serbian', region: 'world', offlineSupported: false },
  { id: 'slk', tessLang: 'slk', googleHint: 'sk', label: 'Slovak (Slovenčina)', shortLabel: 'Slovak', region: 'world', offlineSupported: false },
  { id: 'slv', tessLang: 'slv', googleHint: 'sl', label: 'Slovenian (Slovenščina)', shortLabel: 'Slovenian', region: 'world', offlineSupported: false },
  { id: 'lit', tessLang: 'lit', googleHint: 'lt', label: 'Lithuanian (Lietuvių)', shortLabel: 'Lithuanian', region: 'world', offlineSupported: false },
  { id: 'lav', tessLang: 'lav', googleHint: 'lv', label: 'Latvian (Latviešu)', shortLabel: 'Latvian', region: 'world', offlineSupported: false },
  { id: 'est', tessLang: 'est', googleHint: 'et', label: 'Estonian (Eesti)', shortLabel: 'Estonian', region: 'world', offlineSupported: false },
  { id: 'swa', tessLang: 'swa', googleHint: 'sw', label: 'Swahili (Kiswahili)', shortLabel: 'Swahili', region: 'world', offlineSupported: false },
  { id: 'amh', tessLang: 'amh', googleHint: 'am', label: 'Amharic (አማርኛ)', shortLabel: 'Amharic', region: 'world', offlineSupported: false },
  { id: 'mya', tessLang: 'mya', googleHint: 'my', label: 'Burmese / Myanmar (မြန်မာ)', shortLabel: 'Burmese', region: 'world', offlineSupported: false },
  { id: 'khm', tessLang: 'khm', googleHint: 'km', label: 'Khmer (ខ្មែរ)', shortLabel: 'Khmer', region: 'world', offlineSupported: false },
  { id: 'lao', tessLang: 'lao', googleHint: 'lo', label: 'Lao (ລາວ)', shortLabel: 'Lao', region: 'world', offlineSupported: false },
  { id: 'sin', tessLang: 'sin', googleHint: 'si', label: 'Sinhala (සිංහල)', shortLabel: 'Sinhala', region: 'world', offlineSupported: false },
  { id: 'pus', tessLang: 'pus', googleHint: 'ps', label: 'Pashto (پښتو)', shortLabel: 'Pashto', region: 'world', offlineSupported: false },
  { id: 'cat', tessLang: 'cat', googleHint: 'ca', label: 'Catalan (Català)', shortLabel: 'Catalan', region: 'world', offlineSupported: false },
  { id: 'afr', tessLang: 'afr', googleHint: 'af', label: 'Afrikaans', shortLabel: 'Afrikaans', region: 'world', offlineSupported: false },
  { id: 'lat', tessLang: 'lat', googleHint: 'la', label: 'Latin', shortLabel: 'Latin', region: 'world', offlineSupported: false },
];

export const OCR_LANGUAGE_OPTIONS: OcrLanguageOption[] = [
  ...INDIAN_OCR_LANGUAGE_OPTIONS,
  ...WORLD_OCR_LANGUAGE_OPTIONS,
];

export const DEFAULT_OCR_LANG: OcrLanguageId = 'eng+hin+tel+tam';
const STORAGE_KEY = 'docflow_ocr_lang';
const CHANGE_EVENT = 'docflow-ocr-lang-changed';

export const INDIC_FONT_FALLBACK =
  '"Noto Sans Devanagari", "Noto Sans Telugu", "Noto Sans Tamil", "Noto Sans Kannada", "Noto Sans Malayalam", "Noto Sans Bengali", "Noto Sans Gujarati", "Noto Sans Gurmukhi", "Noto Sans Oriya", "Noto Nastaliq Urdu", "Nirmala UI", "Kohinoor Telugu", "Tamil Sangam MN", "Devanagari Sangam MN", sans-serif';

export function getOcrLanguageOption(lang: string | null | undefined): OcrLanguageOption {
  const found = OCR_LANGUAGE_OPTIONS.find((o) => o.id === lang);
  return found || INDIAN_OCR_LANGUAGE_OPTIONS[0];
}

export function getVisibleOcrLanguages(options?: {
  isOnline?: boolean;
  offlineReaderOnly?: boolean;
}): { indian: OcrLanguageOption[]; world: OcrLanguageOption[] } {
  const indian = INDIAN_OCR_LANGUAGE_OPTIONS.filter((o) => !o.hiddenInMenu);
  const allowWorld = Boolean(options?.isOnline && !options?.offlineReaderOnly);
  const world = allowWorld ? WORLD_OCR_LANGUAGE_OPTIONS.filter((o) => !o.hiddenInMenu) : [];
  return { indian, world };
}

export function resolveTesseractLangCode(lang: OcrLanguageId): string {
  return getOcrLanguageOption(lang).tessLang;
}

export function isOcrLangBundledOffline(lang: OcrLanguageId): boolean {
  const opt = getOcrLanguageOption(lang);
  if (!opt.offlineSupported) return false;
  return opt.tessLang.split('+').every((code) => BUNDLED_OFFLINE_TESS_LANGS.has(code));
}

export function isWorldOcrLang(lang: OcrLanguageId): boolean {
  return getOcrLanguageOption(lang).region === 'world';
}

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
  code: string;
  label: string;
  nativeLabel: string;
  count: number;
}

export function detectDocumentLanguages(text: string): DetectedLanguageInfo[] {
  if (!text) return [];

  const entries: DetectedLanguageInfo[] = [
    { code: 'hin', label: 'Devanagari (Hindi/Marathi/Sanskrit/Nepali)', nativeLabel: 'हिन्दी/देवनागरी', count: (text.match(/[\u0900-\u097F]/g) || []).length },
    { code: 'tel', label: 'Telugu', nativeLabel: 'తెలుగు', count: (text.match(/[\u0C00-\u0C7F]/g) || []).length },
    { code: 'tam', label: 'Tamil', nativeLabel: 'தமிழ்', count: (text.match(/[\u0B80-\u0BFF]/g) || []).length },
    { code: 'kan', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', count: (text.match(/[\u0C80-\u0CFF]/g) || []).length },
    { code: 'mal', label: 'Malayalam', nativeLabel: 'മലയാളം', count: (text.match(/[\u0D00-\u0D7F]/g) || []).length },
    { code: 'ben', label: 'Bengali / Assamese', nativeLabel: 'বাংলা/অসমীয়া', count: (text.match(/[\u0980-\u09FF]/g) || []).length },
    { code: 'guj', label: 'Gujarati', nativeLabel: 'ગુજરાતી', count: (text.match(/[\u0A80-\u0AFF]/g) || []).length },
    { code: 'pan', label: 'Punjabi (Gurmukhi)', nativeLabel: 'ਪੰਜਾਬੀ', count: (text.match(/[\u0A00-\u0A7F]/g) || []).length },
    { code: 'ori', label: 'Odia', nativeLabel: 'ଓଡ଼ିଆ', count: (text.match(/[\u0B00-\u0B7F]/g) || []).length },
    { code: 'urd', label: 'Urdu / Arabic / Persian', nativeLabel: 'اردو / العربية', count: (text.match(/[\u0600-\u06FF\u0750-\u077F]/g) || []).length },
    { code: 'mni', label: 'Manipuri (Meitei)', nativeLabel: 'ꯃꯩꯇꯩꯂꯣꯟ', count: (text.match(/[\uABC0-\uABFF]/g) || []).length },
    { code: 'sat', label: 'Santali (Ol Chiki)', nativeLabel: 'ᱥᱟᱱᱛᱟᱲᱤ', count: (text.match(/[\u1C50-\u1C7F]/g) || []).length },
    { code: 'sin', label: 'Sinhala', nativeLabel: 'සිංහල', count: (text.match(/[\u0D80-\u0DFF]/g) || []).length },
    { code: 'jpn', label: 'Japanese', nativeLabel: '日本語', count: (text.match(/[\u3040-\u30FF]/g) || []).length },
    { code: 'kor', label: 'Korean', nativeLabel: '한국어', count: (text.match(/[\uAC00-\uD7AF\u1100-\u11FF]/g) || []).length },
    { code: 'chi', label: 'Chinese', nativeLabel: '中文', count: (text.match(/[\u4E00-\u9FFF]/g) || []).length },
    { code: 'rus', label: 'Cyrillic', nativeLabel: 'Кириллица', count: (text.match(/[\u0400-\u04FF]/g) || []).length },
    { code: 'ell', label: 'Greek', nativeLabel: 'Ελληνικά', count: (text.match(/[\u0370-\u03FF]/g) || []).length },
    { code: 'heb', label: 'Hebrew', nativeLabel: 'עברית', count: (text.match(/[\u0590-\u05FF]/g) || []).length },
    { code: 'tha', label: 'Thai', nativeLabel: 'ไทย', count: (text.match(/[\u0E00-\u0E7F]/g) || []).length },
    { code: 'mya', label: 'Burmese', nativeLabel: 'မြန်မာ', count: (text.match(/[\u1000-\u109F]/g) || []).length },
    { code: 'khm', label: 'Khmer', nativeLabel: 'ខ្មែរ', count: (text.match(/[\u1780-\u17FF]/g) || []).length },
    { code: 'amh', label: 'Amharic', nativeLabel: 'አማርኛ', count: (text.match(/[\u1200-\u137F]/g) || []).length },
    { code: 'eng', label: 'Latin / English', nativeLabel: 'English', count: (text.match(/[A-Za-z]/g) || []).length },
  ].filter((e) => e.count > 0);

  if (entries.length === 0) return [];
  entries.sort((a, b) => b.count - a.count);
  const topCount = entries[0].count;
  return entries.filter((e) => e.count >= 3 || e.count * 25 >= topCount).slice(0, 4);
}

export function hasNonWinAnsiChars(text: string): boolean {
  // StandardFonts in pdf-lib only support WinAnsi (ASCII + Latin-1)
  return /[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/.test(text);
}

export function hasIndicChars(text: string): boolean {
  return /[\u0900-\u0D7F\u0600-\u06FF\u0750-\u077F\uABC0-\uABFF\u1C50-\u1C7F]/.test(text);
}

export function getIndicOfficeFontName(text: string, fallback: string): string {
  if (/[\u0900-\u0D7F]/.test(text)) {
    // Nirmala UI renders all major Indian scripts cleanly in MS Office; falls back to Noto Sans
    return 'Nirmala UI';
  }
  if (/[\u0600-\u06FF\u0750-\u077F]/.test(text)) {
    return 'Segoe UI';
  }
  return fallback;
}
