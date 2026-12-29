import { getDocFlowNative } from '../types/docflowNative';
import {
  hasUnrepairableIndicConjunctLoss,
  normalizeIndicText,
  prepareIndicTextForSpeech,
} from './indicTextNormalize';
import type { OcrLanguageId } from './ocrLanguages';
import { callOnlineGeminiTts } from './onlineAiClient';
import {
  SpeechAudioStudio,
  type BookAmbienceType,
  type SingMusicStyle,
  type SpeechReadingMode,
} from './speechAudioStudio';

export type { BookAmbienceType, SingMusicStyle, SpeechReadingMode };
export type SpeechVoicePersona = 'Kore' | 'Charon' | 'Zephyr' | 'Puck' | 'Fenrir';

export const SPEECH_VOICE_PERSONAS: Array<{ id: SpeechVoicePersona; label: string; shortLabel: string }> = [
  { id: 'Kore', label: 'Kore · Warm Storyteller', shortLabel: 'Kore' },
  { id: 'Charon', label: 'Charon · Deep Audiobook', shortLabel: 'Charon' },
  { id: 'Zephyr', label: 'Zephyr · Bright Melodic', shortLabel: 'Zephyr' },
  { id: 'Puck', label: 'Puck · Lively Expressive', shortLabel: 'Puck' },
  { id: 'Fenrir', label: 'Fenrir · Rich Dramatic', shortLabel: 'Fenrir' },
];

export const SING_STYLE_OPTIONS: Array<{ id: SingMusicStyle; label: string; shortLabel: string }> = [
  { id: 'classical', label: 'Classical Raga & Tanpura', shortLabel: 'Raga' },
  { id: 'folk', label: 'Acoustic Folk Melody', shortLabel: 'Folk' },
  { id: 'rhythmic', label: 'Rhythmic Poetry Groove', shortLabel: 'Rhythm' },
  { id: 'lullaby', label: 'Soothing Lullaby', shortLabel: 'Lullaby' },
];

export const BOOK_AMBIENCE_OPTIONS: Array<{ id: BookAmbienceType; label: string; shortLabel: string }> = [
  { id: 'off', label: 'Studio Quiet', shortLabel: 'Quiet' },
  { id: 'rain', label: 'Warm Rain', shortLabel: 'Rain' },
  { id: 'tanpura', label: 'Soft Tanpura', shortLabel: 'Tanpura' },
  { id: 'piano', label: 'Soft Piano Pad', shortLabel: 'Piano' },
];

export type SpeechLangRegion = 'indian' | 'world';

export type SpeechLangCode =
  | 'auto'
  // Indian Languages (100% Offline + Online)
  | 'en-IN'
  | 'hi-IN'
  | 'te-IN'
  | 'ta-IN'
  | 'kn-IN'
  | 'ml-IN'
  | 'bn-IN'
  | 'mr-IN'
  | 'gu-IN'
  | 'pa-IN'
  | 'or-IN'
  | 'as-IN'
  | 'ur-IN'
  | 'sa-IN'
  | 'ne-IN'
  | 'sd-IN'
  | 'kok-IN'
  | 'mai-IN'
  | 'doi-IN'
  | 'brx-IN'
  | 'ks-IN'
  | 'mni-IN'
  | 'sat-IN'
  // World Languages (Online + AI Support)
  | 'en-US'
  | 'en-GB'
  | 'ar-SA'
  | 'zh-CN'
  | 'zh-TW'
  | 'ja-JP'
  | 'ko-KR'
  | 'es-ES'
  | 'fr-FR'
  | 'de-DE'
  | 'pt-BR'
  | 'ru-RU'
  | 'it-IT'
  | 'nl-NL'
  | 'tr-TR'
  | 'pl-PL'
  | 'vi-VN'
  | 'th-TH'
  | 'id-ID'
  | 'ms-MY'
  | 'fil-PH'
  | 'fa-IR'
  | 'he-IL'
  | 'el-GR'
  | 'uk-UA'
  | 'cs-CZ'
  | 'ro-RO'
  | 'hu-HU'
  | 'sv-SE'
  | 'nb-NO'
  | 'da-DK'
  | 'fi-FI'
  | 'bg-BG'
  | 'hr-HR'
  | 'sr-RS'
  | 'sk-SK'
  | 'sl-SI'
  | 'lt-LT'
  | 'lv-LV'
  | 'et-EE'
  | 'sw-KE'
  | 'am-ET'
  | 'my-MM'
  | 'km-KH'
  | 'lo-LA'
  | 'si-LK'
  | 'ca-ES'
  | 'af-ZA';

export interface SpeechLangOption {
  code: SpeechLangCode;
  label: string;
  shortLabel: string;
  ocrLang: OcrLanguageId;
  region: SpeechLangRegion;
  offlineSupported: boolean;
  /** Exact voice identifier compiled into bundled /tts/espeak-ng.wasm */
  espeakVoice: string;
  /** Cloud translate_tts short language code */
  cloudTtsCode: string;
}

export const INDIAN_SPEECH_LANGUAGE_OPTIONS: SpeechLangOption[] = [
  { code: 'auto', label: 'Auto Detect (All Languages)', shortLabel: 'Auto', ocrLang: 'eng+hin+tel+tam', region: 'indian', offlineSupported: true, espeakVoice: 'en', cloudTtsCode: 'en' },
  { code: 'en-IN', label: 'English (India)', shortLabel: 'English', ocrLang: 'eng', region: 'indian', offlineSupported: true, espeakVoice: 'en', cloudTtsCode: 'en' },
  { code: 'hi-IN', label: 'Hindi (हिन्दी)', shortLabel: 'हिन्दी', ocrLang: 'hin', region: 'indian', offlineSupported: true, espeakVoice: 'hi', cloudTtsCode: 'hi' },
  { code: 'te-IN', label: 'Telugu (తెలుగు)', shortLabel: 'తెలుగు', ocrLang: 'tel', region: 'indian', offlineSupported: true, espeakVoice: 'te', cloudTtsCode: 'te' },
  { code: 'ta-IN', label: 'Tamil (தமிழ்)', shortLabel: 'தமிழ்', ocrLang: 'tam', region: 'indian', offlineSupported: true, espeakVoice: 'ta', cloudTtsCode: 'ta' },
  { code: 'kn-IN', label: 'Kannada (ಕನ್ನಡ)', shortLabel: 'ಕನ್ನಡ', ocrLang: 'kan', region: 'indian', offlineSupported: true, espeakVoice: 'kn', cloudTtsCode: 'kn' },
  { code: 'ml-IN', label: 'Malayalam (മലയാളം)', shortLabel: 'മലയാളം', ocrLang: 'mal', region: 'indian', offlineSupported: true, espeakVoice: 'ml', cloudTtsCode: 'ml' },
  { code: 'bn-IN', label: 'Bengali (বাংলা)', shortLabel: 'বাংলা', ocrLang: 'ben', region: 'indian', offlineSupported: true, espeakVoice: 'bn', cloudTtsCode: 'bn' },
  { code: 'mr-IN', label: 'Marathi (मराठी)', shortLabel: 'मराठी', ocrLang: 'mar', region: 'indian', offlineSupported: true, espeakVoice: 'mr', cloudTtsCode: 'mr' },
  { code: 'gu-IN', label: 'Gujarati (ગુજરાતી)', shortLabel: 'ગુજરાતી', ocrLang: 'guj', region: 'indian', offlineSupported: true, espeakVoice: 'gu', cloudTtsCode: 'gu' },
  { code: 'pa-IN', label: 'Punjabi (ਪੰਜਾਬੀ)', shortLabel: 'ਪੰਜਾਬੀ', ocrLang: 'pan', region: 'indian', offlineSupported: true, espeakVoice: 'pa', cloudTtsCode: 'pa' },
  { code: 'or-IN', label: 'Odia (ଓଡ଼ିଆ)', shortLabel: 'ଓଡ଼ିଆ', ocrLang: 'ori', region: 'indian', offlineSupported: true, espeakVoice: 'or', cloudTtsCode: 'or' },
  { code: 'as-IN', label: 'Assamese (অসমীয়া)', shortLabel: 'অসমীয়া', ocrLang: 'asm', region: 'indian', offlineSupported: true, espeakVoice: 'as', cloudTtsCode: 'as' },
  { code: 'ur-IN', label: 'Urdu (اردو)', shortLabel: 'اردو', ocrLang: 'urd', region: 'indian', offlineSupported: true, espeakVoice: 'ur', cloudTtsCode: 'ur' },
  { code: 'sa-IN', label: 'Sanskrit (संस्कृतम्)', shortLabel: 'संस्कृतम्', ocrLang: 'san', region: 'indian', offlineSupported: true, espeakVoice: 'hi', cloudTtsCode: 'sa' },
  { code: 'ne-IN', label: 'Nepali (नेपाली)', shortLabel: 'नेपाली', ocrLang: 'nep', region: 'indian', offlineSupported: true, espeakVoice: 'ne', cloudTtsCode: 'ne' },
  { code: 'sd-IN', label: 'Sindhi (سنڌي)', shortLabel: 'سنڌي', ocrLang: 'snd', region: 'indian', offlineSupported: true, espeakVoice: 'sd', cloudTtsCode: 'sd' },
  { code: 'kok-IN', label: 'Konkani (कोंकणी)', shortLabel: 'कोंकणी', ocrLang: 'eng+kok', region: 'indian', offlineSupported: true, espeakVoice: 'kok', cloudTtsCode: 'mr' },
  { code: 'mai-IN', label: 'Maithili (मैथिली)', shortLabel: 'मैथिली', ocrLang: 'eng+mai', region: 'indian', offlineSupported: true, espeakVoice: 'hi', cloudTtsCode: 'hi' },
  { code: 'doi-IN', label: 'Dogri (डोगरी)', shortLabel: 'डोगरी', ocrLang: 'eng+doi', region: 'indian', offlineSupported: true, espeakVoice: 'hi', cloudTtsCode: 'hi' },
  { code: 'brx-IN', label: 'Bodo (बड़ो)', shortLabel: 'बड़ो', ocrLang: 'eng+brx', region: 'indian', offlineSupported: true, espeakVoice: 'hi', cloudTtsCode: 'hi' },
  { code: 'ks-IN', label: 'Kashmiri (کٲشُر)', shortLabel: 'کٲشُر', ocrLang: 'eng+ks', region: 'indian', offlineSupported: true, espeakVoice: 'ur', cloudTtsCode: 'ur' },
  { code: 'mni-IN', label: 'Manipuri (মৈতৈলোন্)', shortLabel: 'মৈতৈলোন্', ocrLang: 'eng+mni', region: 'indian', offlineSupported: true, espeakVoice: 'bpy', cloudTtsCode: 'bn' },
  { code: 'sat-IN', label: 'Santali (संताली)', shortLabel: 'संताली', ocrLang: 'eng+sat', region: 'indian', offlineSupported: true, espeakVoice: 'hi', cloudTtsCode: 'hi' },
];

export const WORLD_SPEECH_LANGUAGE_OPTIONS: SpeechLangOption[] = [
  { code: 'en-US', label: 'English (US)', shortLabel: 'Eng US', ocrLang: 'eng', region: 'world', offlineSupported: false, espeakVoice: 'en-us', cloudTtsCode: 'en' },
  { code: 'en-GB', label: 'English (UK)', shortLabel: 'Eng UK', ocrLang: 'eng', region: 'world', offlineSupported: false, espeakVoice: 'en-gb', cloudTtsCode: 'en' },
  { code: 'ar-SA', label: 'Arabic (العربية)', shortLabel: 'العربية', ocrLang: 'ara', region: 'world', offlineSupported: false, espeakVoice: 'ar', cloudTtsCode: 'ar' },
  { code: 'zh-CN', label: 'Chinese Mandarin (简体中文)', shortLabel: '中文', ocrLang: 'chi_sim', region: 'world', offlineSupported: false, espeakVoice: 'cmn', cloudTtsCode: 'zh-CN' },
  { code: 'zh-TW', label: 'Chinese Traditional (繁體中文)', shortLabel: '繁體', ocrLang: 'chi_tra', region: 'world', offlineSupported: false, espeakVoice: 'cmn', cloudTtsCode: 'zh-TW' },
  { code: 'ja-JP', label: 'Japanese (日本語)', shortLabel: '日本語', ocrLang: 'jpn', region: 'world', offlineSupported: false, espeakVoice: 'ja', cloudTtsCode: 'ja' },
  { code: 'ko-KR', label: 'Korean (한국어)', shortLabel: '한국어', ocrLang: 'kor', region: 'world', offlineSupported: false, espeakVoice: 'ko', cloudTtsCode: 'ko' },
  { code: 'es-ES', label: 'Spanish (Español)', shortLabel: 'Español', ocrLang: 'spa', region: 'world', offlineSupported: false, espeakVoice: 'es', cloudTtsCode: 'es' },
  { code: 'fr-FR', label: 'French (Français)', shortLabel: 'Français', ocrLang: 'fra', region: 'world', offlineSupported: false, espeakVoice: 'fr-fr', cloudTtsCode: 'fr' },
  { code: 'de-DE', label: 'German (Deutsch)', shortLabel: 'Deutsch', ocrLang: 'deu', region: 'world', offlineSupported: false, espeakVoice: 'de', cloudTtsCode: 'de' },
  { code: 'pt-BR', label: 'Portuguese (Português)', shortLabel: 'Português', ocrLang: 'por', region: 'world', offlineSupported: false, espeakVoice: 'pt-br', cloudTtsCode: 'pt' },
  { code: 'ru-RU', label: 'Russian (Русский)', shortLabel: 'Русский', ocrLang: 'rus', region: 'world', offlineSupported: false, espeakVoice: 'ru', cloudTtsCode: 'ru' },
  { code: 'it-IT', label: 'Italian (Italiano)', shortLabel: 'Italiano', ocrLang: 'ita', region: 'world', offlineSupported: false, espeakVoice: 'it', cloudTtsCode: 'it' },
  { code: 'nl-NL', label: 'Dutch (Nederlands)', shortLabel: 'Nederlands', ocrLang: 'nld', region: 'world', offlineSupported: false, espeakVoice: 'nl', cloudTtsCode: 'nl' },
  { code: 'tr-TR', label: 'Turkish (Türkçe)', shortLabel: 'Türkçe', ocrLang: 'tur', region: 'world', offlineSupported: false, espeakVoice: 'tr', cloudTtsCode: 'tr' },
  { code: 'pl-PL', label: 'Polish (Polski)', shortLabel: 'Polski', ocrLang: 'pol', region: 'world', offlineSupported: false, espeakVoice: 'pl', cloudTtsCode: 'pl' },
  { code: 'vi-VN', label: 'Vietnamese (Tiếng Việt)', shortLabel: 'Tiếng Việt', ocrLang: 'vie', region: 'world', offlineSupported: false, espeakVoice: 'vi', cloudTtsCode: 'vi' },
  { code: 'th-TH', label: 'Thai (ไทย)', shortLabel: 'ไทย', ocrLang: 'tha', region: 'world', offlineSupported: false, espeakVoice: 'th', cloudTtsCode: 'th' },
  { code: 'id-ID', label: 'Indonesian (Bahasa Indonesia)', shortLabel: 'Indonesia', ocrLang: 'ind', region: 'world', offlineSupported: false, espeakVoice: 'id', cloudTtsCode: 'id' },
  { code: 'ms-MY', label: 'Malay (Bahasa Melayu)', shortLabel: 'Melayu', ocrLang: 'msa', region: 'world', offlineSupported: false, espeakVoice: 'ms', cloudTtsCode: 'ms' },
  { code: 'fil-PH', label: 'Filipino / Tagalog', shortLabel: 'Filipino', ocrLang: 'tgl', region: 'world', offlineSupported: false, espeakVoice: 'id', cloudTtsCode: 'tl' },
  { code: 'fa-IR', label: 'Persian / Farsi (فارسی)', shortLabel: 'فارسی', ocrLang: 'fas', region: 'world', offlineSupported: false, espeakVoice: 'fa', cloudTtsCode: 'fa' },
  { code: 'he-IL', label: 'Hebrew (עברית)', shortLabel: 'עברית', ocrLang: 'heb', region: 'world', offlineSupported: false, espeakVoice: 'he', cloudTtsCode: 'iw' },
  { code: 'el-GR', label: 'Greek (Ελληνικά)', shortLabel: 'Ελληνικά', ocrLang: 'ell', region: 'world', offlineSupported: false, espeakVoice: 'el', cloudTtsCode: 'el' },
  { code: 'uk-UA', label: 'Ukrainian (Українська)', shortLabel: 'Українська', ocrLang: 'ukr', region: 'world', offlineSupported: false, espeakVoice: 'uk', cloudTtsCode: 'uk' },
  { code: 'cs-CZ', label: 'Czech (Čeština)', shortLabel: 'Čeština', ocrLang: 'ces', region: 'world', offlineSupported: false, espeakVoice: 'cs', cloudTtsCode: 'cs' },
  { code: 'ro-RO', label: 'Romanian (Română)', shortLabel: 'Română', ocrLang: 'ron', region: 'world', offlineSupported: false, espeakVoice: 'ro', cloudTtsCode: 'ro' },
  { code: 'hu-HU', label: 'Hungarian (Magyar)', shortLabel: 'Magyar', ocrLang: 'hun', region: 'world', offlineSupported: false, espeakVoice: 'hu', cloudTtsCode: 'hu' },
  { code: 'sv-SE', label: 'Swedish (Svenska)', shortLabel: 'Svenska', ocrLang: 'swe', region: 'world', offlineSupported: false, espeakVoice: 'sv', cloudTtsCode: 'sv' },
  { code: 'nb-NO', label: 'Norwegian (Norsk)', shortLabel: 'Norsk', ocrLang: 'nor', region: 'world', offlineSupported: false, espeakVoice: 'nb', cloudTtsCode: 'no' },
  { code: 'da-DK', label: 'Danish (Dansk)', shortLabel: 'Dansk', ocrLang: 'dan', region: 'world', offlineSupported: false, espeakVoice: 'da', cloudTtsCode: 'da' },
  { code: 'fi-FI', label: 'Finnish (Suomi)', shortLabel: 'Suomi', ocrLang: 'fin', region: 'world', offlineSupported: false, espeakVoice: 'fi', cloudTtsCode: 'fi' },
  { code: 'bg-BG', label: 'Bulgarian (Български)', shortLabel: 'Български', ocrLang: 'bul', region: 'world', offlineSupported: false, espeakVoice: 'bg', cloudTtsCode: 'bg' },
  { code: 'hr-HR', label: 'Croatian (Hrvatski)', shortLabel: 'Hrvatski', ocrLang: 'hrv', region: 'world', offlineSupported: false, espeakVoice: 'hr', cloudTtsCode: 'hr' },
  { code: 'sr-RS', label: 'Serbian (Српски)', shortLabel: 'Српски', ocrLang: 'srp', region: 'world', offlineSupported: false, espeakVoice: 'sr', cloudTtsCode: 'sr' },
  { code: 'sk-SK', label: 'Slovak (Slovenčina)', shortLabel: 'Slovenčina', ocrLang: 'slk', region: 'world', offlineSupported: false, espeakVoice: 'sk', cloudTtsCode: 'sk' },
  { code: 'sl-SI', label: 'Slovenian (Slovenščina)', shortLabel: 'Slovenščina', ocrLang: 'slv', region: 'world', offlineSupported: false, espeakVoice: 'sl', cloudTtsCode: 'sl' },
  { code: 'lt-LT', label: 'Lithuanian (Lietuvių)', shortLabel: 'Lietuvių', ocrLang: 'lit', region: 'world', offlineSupported: false, espeakVoice: 'lt', cloudTtsCode: 'lt' },
  { code: 'lv-LV', label: 'Latvian (Latviešu)', shortLabel: 'Latviešu', ocrLang: 'lav', region: 'world', offlineSupported: false, espeakVoice: 'lv', cloudTtsCode: 'lv' },
  { code: 'et-EE', label: 'Estonian (Eesti)', shortLabel: 'Eesti', ocrLang: 'est', region: 'world', offlineSupported: false, espeakVoice: 'et', cloudTtsCode: 'et' },
  { code: 'sw-KE', label: 'Swahili (Kiswahili)', shortLabel: 'Kiswahili', ocrLang: 'swa', region: 'world', offlineSupported: false, espeakVoice: 'sw', cloudTtsCode: 'sw' },
  { code: 'am-ET', label: 'Amharic (አማርኛ)', shortLabel: 'አማርኛ', ocrLang: 'amh', region: 'world', offlineSupported: false, espeakVoice: 'am', cloudTtsCode: 'am' },
  { code: 'my-MM', label: 'Burmese (မြန်မာ)', shortLabel: 'မြန်မာ', ocrLang: 'mya', region: 'world', offlineSupported: false, espeakVoice: 'my', cloudTtsCode: 'my' },
  { code: 'km-KH', label: 'Khmer (ខ្មែរ)', shortLabel: 'ខ្មែរ', ocrLang: 'khm', region: 'world', offlineSupported: false, espeakVoice: 'th', cloudTtsCode: 'km' },
  { code: 'lo-LA', label: 'Lao (ລາວ)', shortLabel: 'ລາວ', ocrLang: 'lao', region: 'world', offlineSupported: false, espeakVoice: 'th', cloudTtsCode: 'lo' },
  { code: 'si-LK', label: 'Sinhala (සිංහල)', shortLabel: 'සිංහල', ocrLang: 'sin', region: 'world', offlineSupported: false, espeakVoice: 'si', cloudTtsCode: 'si' },
  { code: 'ca-ES', label: 'Catalan (Català)', shortLabel: 'Català', ocrLang: 'cat', region: 'world', offlineSupported: false, espeakVoice: 'ca', cloudTtsCode: 'ca' },
  { code: 'af-ZA', label: 'Afrikaans', shortLabel: 'Afrikaans', ocrLang: 'afr', region: 'world', offlineSupported: false, espeakVoice: 'af', cloudTtsCode: 'af' },
];

export const SPEECH_LANGUAGE_OPTIONS: SpeechLangOption[] = [
  ...INDIAN_SPEECH_LANGUAGE_OPTIONS,
  ...WORLD_SPEECH_LANGUAGE_OPTIONS,
];

export function getVisibleSpeechLanguages(options?: {
  isOnline?: boolean;
  offlineReaderOnly?: boolean;
}): { indian: SpeechLangOption[]; world: SpeechLangOption[] } {
  const allowWorld = Boolean(options?.isOnline && !options?.offlineReaderOnly);
  return {
    indian: INDIAN_SPEECH_LANGUAGE_OPTIONS,
    world: allowWorld ? WORLD_SPEECH_LANGUAGE_OPTIONS : [],
  };
}

export function getSpeechLangOption(code: string | null | undefined): SpeechLangOption {
  const found = SPEECH_LANGUAGE_OPTIONS.find((o) => o.code === code);
  return found || INDIAN_SPEECH_LANGUAGE_OPTIONS[0];
}

export const SPEECH_SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;

const RATE_STORAGE_KEY = 'docflow_speech_rate';
const LANG_STORAGE_KEY = 'docflow_speech_lang';
const AI_VOICE_STORAGE_KEY = 'docflow_speech_ai_voice';
const MODE_STORAGE_KEY = 'docflow_speech_mode';
const VOICE_PERSONA_STORAGE_KEY = 'docflow_speech_persona';
const SING_STYLE_STORAGE_KEY = 'docflow_speech_sing_style';
const BOOK_AMBIENCE_STORAGE_KEY = 'docflow_speech_ambience';
const CONTINUOUS_BOOK_STORAGE_KEY = 'docflow_speech_continuous_book';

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

export function getSavedAiVoiceEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(AI_VOICE_STORAGE_KEY);
    if (raw === '0' || raw === 'false') return false;
  } catch {
    // ignore
  }
  return true;
}

export function saveAiVoiceEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AI_VOICE_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore
  }
}

export function getSavedReadingMode(): SpeechReadingMode {
  if (typeof window === 'undefined') return 'standard';
  try {
    const raw = window.localStorage.getItem(MODE_STORAGE_KEY);
    if (raw === 'audiobook' || raw === 'sing' || raw === 'standard') return raw;
  } catch {
    // ignore
  }
  return 'standard';
}

export function saveReadingMode(mode: SpeechReadingMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MODE_STORAGE_KEY, mode);
  } catch {
    // ignore
  }
}

export function getSavedVoicePersona(): SpeechVoicePersona {
  if (typeof window === 'undefined') return 'Kore';
  try {
    const raw = window.localStorage.getItem(VOICE_PERSONA_STORAGE_KEY) as SpeechVoicePersona | null;
    if (raw && SPEECH_VOICE_PERSONAS.some((p) => p.id === raw)) return raw;
  } catch {
    // ignore
  }
  return 'Kore';
}

export function saveVoicePersona(persona: SpeechVoicePersona): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VOICE_PERSONA_STORAGE_KEY, persona);
  } catch {
    // ignore
  }
}

export function getSavedSingStyle(): SingMusicStyle {
  if (typeof window === 'undefined') return 'classical';
  try {
    const raw = window.localStorage.getItem(SING_STYLE_STORAGE_KEY) as SingMusicStyle | null;
    if (raw && SING_STYLE_OPTIONS.some((s) => s.id === raw)) return raw;
  } catch {
    // ignore
  }
  return 'classical';
}

export function saveSingStyle(style: SingMusicStyle): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SING_STYLE_STORAGE_KEY, style);
  } catch {
    // ignore
  }
}

export function getSavedBookAmbience(): BookAmbienceType {
  if (typeof window === 'undefined') return 'off';
  try {
    const raw = window.localStorage.getItem(BOOK_AMBIENCE_STORAGE_KEY) as BookAmbienceType | null;
    if (raw && BOOK_AMBIENCE_OPTIONS.some((a) => a.id === raw)) return raw;
  } catch {
    // ignore
  }
  return 'off';
}

export function saveBookAmbience(ambience: BookAmbienceType): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BOOK_AMBIENCE_STORAGE_KEY, ambience);
  } catch {
    // ignore
  }
}

export function getSavedContinuousBookMode(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(CONTINUOUS_BOOK_STORAGE_KEY);
    if (raw === '0' || raw === 'false') return false;
  } catch {
    // ignore
  }
  return true;
}

export function saveContinuousBookMode(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONTINUOUS_BOOK_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore
  }
}

const LANG_NAME_HINTS: Record<string, RegExp> = {
  te: /telugu|తెలుగు|mohan|shruti|chitra|te[-_]in/i,
  hi: /hindi|हिन्दी|हिंदी|swara|madhur|hemant|kalpana|lekha|hi[-_]in/i,
  ta: /tamil|தமிழ்|pallavi|valluvar|vani|kaniyan|ta[-_](in|sg|lk|my)/i,
  kn: /kannada|ಕನ್ನಡ|sapna|gagan|kn[-_]in/i,
  ml: /malayalam|മലയാളം|sobhana|midhun|ml[-_]in/i,
  bn: /bengali|bangla|বাংলা|tanishaa|bashkar|bn[-_](in|bd)/i,
  mr: /marathi|मराठी|aarohi|manohar|mr[-_]in/i,
  gu: /gujarati|ગુજરાતી|dhwani|niranjan|gu[-_]in/i,
  pa: /punjabi|ਪੰਜਾਬੀ|pa[-_]in/i,
  or: /odia|oriya|ଓଡ଼ିଆ|or[-_]in/i,
  as: /assamese|অসমীয়া|as[-_]in/i,
  ur: /urdu|اردو|gul|salman|ur[-_](in|pk)/i,
  sa: /sanskrit|संस्कृत|sa[-_]in/i,
  ne: /nepali|नेपाली|hemkala|sagar|ne[-_](np|in)/i,
  sd: /sindhi|سنڌي|sd[-_](in|pk)/i,
  kok: /konkani|कोंकणी|kok[-_]in/i,
  ar: /arabic|العربية|ar[-_]/i,
  zh: /chinese|mandarin|cantonese|中文|zh[-_]/i,
  ja: /japanese|日本語|nanami|keita|kyoko|ja[-_]jp/i,
  ko: /korean|한국어|sun-hi|injoon|yuna|ko[-_]kr/i,
  es: /spanish|español|es[-_]/i,
  fr: /french|français|fr[-_]/i,
  de: /german|deutsch|de[-_]/i,
  pt: /portuguese|português|pt[-_]/i,
  ru: /russian|русский|ru[-_]/i,
  it: /italian|italiano|it[-_]/i,
  nl: /dutch|nederlands|nl[-_]/i,
  tr: /turkish|türkçe|tr[-_]/i,
  pl: /polish|polski|pl[-_]/i,
  vi: /vietnamese|tiếng việt|vi[-_]/i,
  th: /thai|ไทย|th[-_]/i,
  id: /indonesian|bahasa indonesia|id[-_]/i,
  ms: /malay|bahasa melayu|ms[-_]/i,
  fa: /persian|farsi|فارسی|fa[-_]/i,
  he: /hebrew|עברית|he[-_]|iw[-_]/i,
  el: /greek|ελληνικά|el[-_]/i,
  uk: /ukrainian|українська|uk[-_]/i,
  en: /english|en[-_](in|us|gb|au)/i,
};

export function getLangDisplayName(bcp47: string): string {
  const exact = SPEECH_LANGUAGE_OPTIONS.find(
    (o) => o.code.toLowerCase() === bcp47.toLowerCase(),
  );
  if (exact && exact.code !== 'auto') {
    return exact.label.replace(/\s*\([^)]*\)\s*/g, '').trim() || exact.shortLabel;
  }
  const prefix = bcp47.toLowerCase().split(/[-_]/)[0];
  const byPrefix = SPEECH_LANGUAGE_OPTIONS.find(
    (o) => o.code !== 'auto' && o.code.toLowerCase().split(/[-_]/)[0] === prefix,
  );
  if (byPrefix) {
    return byPrefix.label.replace(/\s*\([^)]*\)\s*/g, '').trim() || byPrefix.shortLabel;
  }
  return 'English';
}

function getEspeakVoiceCode(bcp47: string): string {
  const exact = SPEECH_LANGUAGE_OPTIONS.find(
    (o) => o.code.toLowerCase() === bcp47.toLowerCase(),
  );
  if (exact && exact.code !== 'auto') return exact.espeakVoice;
  const prefix = bcp47.toLowerCase().split(/[-_]/)[0];
  const byPrefix = SPEECH_LANGUAGE_OPTIONS.find(
    (o) => o.code !== 'auto' && o.code.toLowerCase().split(/[-_]/)[0] === prefix,
  );
  return byPrefix ? byPrefix.espeakVoice : 'en';
}

function getCloudTtsLangCode(bcp47: string): string {
  const exact = SPEECH_LANGUAGE_OPTIONS.find(
    (o) => o.code.toLowerCase() === bcp47.toLowerCase(),
  );
  if (exact && exact.code !== 'auto') return exact.cloudTtsCode;
  const prefix = bcp47.toLowerCase().split(/[-_]/)[0];
  const byPrefix = SPEECH_LANGUAGE_OPTIONS.find(
    (o) => o.code !== 'auto' && o.code.toLowerCase().split(/[-_]/)[0] === prefix,
  );
  return byPrefix ? byPrefix.cloudTtsCode : 'en';
}

function detectWordScriptFamily(word: string): string | null {
  if (/[\u0C00-\u0C7F]/.test(word)) return 'te';
  if (/[\u0900-\u097F]/.test(word)) return 'hi';
  if (/[\u0B80-\u0BFF]/.test(word)) return 'ta';
  if (/[\u0C80-\u0CFF]/.test(word)) return 'kn';
  if (/[\u0D00-\u0D7F]/.test(word)) return 'ml';
  if (/[\u0980-\u09FF]/.test(word)) return 'bn';
  if (/[\u0A80-\u0AFF]/.test(word)) return 'gu';
  if (/[\u0A00-\u0A7F]/.test(word)) return 'pa';
  if (/[\u0B00-\u0B7F]/.test(word)) return 'or';
  if (/[\u0600-\u06FF\u0750-\u077F]/.test(word)) return 'ur';
  if (/[\u0D80-\u0DFF]/.test(word)) return 'si';
  if (/[\u3040-\u30FF]/.test(word)) return 'ja';
  if (/[\uAC00-\uD7AF\u1100-\u11FF]/.test(word)) return 'ko';
  if (/[\u4E00-\u9FFF]/.test(word)) return 'zh';
  if (/[\u0400-\u04FF]/.test(word)) return 'ru';
  if (/[\u0370-\u03FF]/.test(word)) return 'el';
  if (/[\u0590-\u05FF]/.test(word)) return 'he';
  if (/[\u0E00-\u0E7F]/.test(word)) return 'th';
  if (/[\u1000-\u109F]/.test(word)) return 'my';
  if (/[\u1780-\u17FF]/.test(word)) return 'km';
  if (/[\u0E80-\u0EFF]/.test(word)) return 'lo';
  if (/[\u1200-\u137F]/.test(word)) return 'am';
  return null;
}

/**
 * Detects the dominant language/script of a text snippet based on Unicode ranges
 * across all Indian and major World scripts.
 */
export function detectTextSpeechLang(text: string, fallback: string = 'en-IN'): string {
  if (!text) return fallback;

  // Distinguish Urdu vs Arabic/Persian within Arabic script using Urdu-specific letters (ٹ ڈ ڑ ں ے ہ چ پ گ)
  const arabicChars = (text.match(/[\u0600-\u06FF\u0750-\u077F]/g) || []).length;
  const urduMarkers = (text.match(/[\u0679\u0688\u0691\u06BA\u06D2\u06C1\u06BE\u067E\u0686\u06AF]/g) || []).length;
  const assameseMarkers = (text.match(/[\u09F0\u09F1]/g) || []).length;
  const bengaliChars = (text.match(/[\u0980-\u09FF]/g) || []).length;

  const nonLatinCounts: Array<{ lang: string; count: number }> = [
    { lang: 'te-IN', count: (text.match(/[\u0C00-\u0C7F]/g) || []).length },
    { lang: 'hi-IN', count: (text.match(/[\u0900-\u097F]/g) || []).length },
    { lang: 'ta-IN', count: (text.match(/[\u0B80-\u0BFF]/g) || []).length },
    { lang: 'kn-IN', count: (text.match(/[\u0C80-\u0CFF]/g) || []).length },
    { lang: 'ml-IN', count: (text.match(/[\u0D00-\u0D7F]/g) || []).length },
    { lang: assameseMarkers > 0 ? 'as-IN' : 'bn-IN', count: bengaliChars },
    { lang: 'gu-IN', count: (text.match(/[\u0A80-\u0AFF]/g) || []).length },
    { lang: 'pa-IN', count: (text.match(/[\u0A00-\u0A7F]/g) || []).length },
    { lang: 'or-IN', count: (text.match(/[\u0B00-\u0B7F]/g) || []).length },
    { lang: urduMarkers > 0 ? 'ur-IN' : 'ar-SA', count: arabicChars },
    { lang: 'si-LK', count: (text.match(/[\u0D80-\u0DFF]/g) || []).length },
    { lang: 'ja-JP', count: (text.match(/[\u3040-\u30FF]/g) || []).length },
    { lang: 'ko-KR', count: (text.match(/[\uAC00-\uD7AF\u1100-\u11FF]/g) || []).length },
    { lang: 'zh-CN', count: (text.match(/[\u4E00-\u9FFF]/g) || []).length },
    { lang: 'ru-RU', count: (text.match(/[\u0400-\u04FF]/g) || []).length },
    { lang: 'el-GR', count: (text.match(/[\u0370-\u03FF]/g) || []).length },
    { lang: 'he-IL', count: (text.match(/[\u0590-\u05FF]/g) || []).length },
    { lang: 'th-TH', count: (text.match(/[\u0E00-\u0E7F]/g) || []).length },
    { lang: 'my-MM', count: (text.match(/[\u1000-\u109F]/g) || []).length },
    { lang: 'km-KH', count: (text.match(/[\u1780-\u17FF]/g) || []).length },
    { lang: 'lo-LA', count: (text.match(/[\u0E80-\u0EFF]/g) || []).length },
    { lang: 'am-ET', count: (text.match(/[\u1200-\u137F]/g) || []).length },
  ];

  const topNonLatin = nonLatinCounts.sort((a, b) => b.count - a.count)[0];
  const latinCount = (text.match(/[A-Za-z]/g) || []).length;

  if (topNonLatin && topNonLatin.count >= 2 && topNonLatin.count * 3 >= latinCount) {
    return topNonLatin.lang;
  }
  if (latinCount > 0) return 'en-IN';
  if (topNonLatin && topNonLatin.count > 0) return topNonLatin.lang;
  return fallback;
}

const SCRIPT_REGEX_BY_SPEECH_LANG: Partial<Record<SpeechLangCode, RegExp>> = {
  'te-IN': /[\u0C00-\u0C7F]/,
  'hi-IN': /[\u0900-\u097F]/,
  'mr-IN': /[\u0900-\u097F]/,
  'sa-IN': /[\u0900-\u097F]/,
  'ne-IN': /[\u0900-\u097F]/,
  'kok-IN': /[\u0900-\u097F]/,
  'mai-IN': /[\u0900-\u097F]/,
  'doi-IN': /[\u0900-\u097F]/,
  'brx-IN': /[\u0900-\u097F]/,
  'ta-IN': /[\u0B80-\u0BFF]/,
  'kn-IN': /[\u0C80-\u0CFF]/,
  'ml-IN': /[\u0D00-\u0D7F]/,
  'bn-IN': /[\u0980-\u09FF]/,
  'as-IN': /[\u0980-\u09FF]/,
  'mni-IN': /[\u0980-\u09FF\uABC0-\uABFF]/,
  'gu-IN': /[\u0A80-\u0AFF]/,
  'pa-IN': /[\u0A00-\u0A7F]/,
  'or-IN': /[\u0B00-\u0B7F]/,
  'ur-IN': /[\u0600-\u06FF\u0750-\u077F]/,
  'sd-IN': /[\u0600-\u06FF\u0750-\u077F]/,
  'ks-IN': /[\u0600-\u06FF\u0750-\u077F]/,
  'ar-SA': /[\u0600-\u06FF\u0750-\u077F]/,
  'fa-IR': /[\u0600-\u06FF\u0750-\u077F]/,
  'zh-CN': /[\u4E00-\u9FFF]/,
  'zh-TW': /[\u4E00-\u9FFF]/,
  'ja-JP': /[\u3040-\u30FF\u4E00-\u9FFF]/,
  'ko-KR': /[\uAC00-\uD7AF\u1100-\u11FF]/,
  'ru-RU': /[\u0400-\u04FF]/,
  'uk-UA': /[\u0400-\u04FF]/,
  'bg-BG': /[\u0400-\u04FF]/,
  'sr-RS': /[\u0400-\u04FF]/,
  'el-GR': /[\u0370-\u03FF]/,
  'he-IL': /[\u0590-\u05FF]/,
  'th-TH': /[\u0E00-\u0E7F]/,
  'my-MM': /[\u1000-\u109F]/,
  'km-KH': /[\u1780-\u17FF]/,
  'lo-LA': /[\u0E80-\u0EFF]/,
  'si-LK': /[\u0D80-\u0DFF]/,
  'am-ET': /[\u1200-\u137F]/,
};

/**
 * Checks whether extracted PDF text looks empty or uses legacy non-Unicode font encoding
 * (so we should fall back to OCR to read the selected Indian or World language cleanly).
 */
export function textNeedsIndicOcr(text: string, selectedLang: SpeechLangCode): boolean {
  const trimmed = (text || '').trim();
  if (!trimmed) return true;

  const expectedScript = SCRIPT_REGEX_BY_SPEECH_LANG[selectedLang];
  if (expectedScript && !expectedScript.test(trimmed)) return true;

  // Detect garbled PUA / replacement / high-Latin-symbol legacy PDF fonts (common in Anu/Bamini/KrutiDev PDFs)
  const garbledCount = (trimmed.match(/[\uE000-\uF8FF\uFFFD]|[\u00C0-\u00FF]{2,}/g) || []).length;
  if (garbledCount >= 8 && garbledCount * 6 >= trimmed.length) {
    return true;
  }

  // Detect PDFs whose embedded ToUnicode map broke Indic consonant conjuncts / subscript consonants
  if (hasUnrepairableIndicConjunctLoss(trimmed)) {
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
      if (v.localService) s += 100;
      else s -= 80;
    } else {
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
 * Splits a multi-script segment whenever the script family changes between words.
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
 * single-language sentence/clause chunks for reliable Chrome, Edge, AI TTS, and Offline speech.
 */
export function splitTextForSpeech(rawText: string, maxChunkLen = 165): string[] {
  const cleaned = prepareIndicTextForSpeech(normalizeIndicText(rawText || ''))
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFD]+/g, ' ')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim();

  if (!cleaned) return [];

  // Split on sentence terminators including Indic danda (।, ॥), CJK terminators (。！？), Arabic ؟, and line breaks
  const sentenceSegments = cleaned
    .split(/(?<=[.!?।॥。！？؟\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .flatMap((s) => splitByIndicScriptRuns(s));

  const chunks: string[] = [];
  for (const seg of sentenceSegments) {
    if (seg.length <= maxChunkLen) {
      chunks.push(seg);
      continue;
    }
    const subParts = seg.split(/(?<=[,;:\u0964\u0965，；：])\s+/);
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
// Bundled 100% Offline WASM Speech Synthesizer (eSpeak-NG)
// Supports ALL 22 Indian Languages (Hindi, Telugu, Tamil, Kannada, Malayalam,
// Bengali, Marathi, Gujarati, Punjabi, Odia, Assamese, Urdu, Sanskrit, Nepali,
// Sindhi, Konkani, Manipuri, etc.) & 50+ World Languages completely offline.
// ---------------------------------------------------------------------------
interface ESpeakNgInstance {
  FS: {
    readFile: (path: string) => Uint8Array;
  };
}
type ESpeakNgFactory = (opts: {
  arguments: string[];
  wasmBinary?: ArrayBuffer | Uint8Array;
  instantiateWasm?: (
    imports: WebAssembly.Imports,
    successCallback: (instance: WebAssembly.Instance, module?: WebAssembly.Module) => void,
  ) => Record<string, unknown>;
  locateFile?: (file: string) => string;
  print?: (msg: string) => void;
  printErr?: (msg: string) => void;
}) => Promise<ESpeakNgInstance>;

let cachedEspeakFactoryPromise: Promise<ESpeakNgFactory> | null = null;
let cachedEspeakWasmBytesPromise: Promise<Uint8Array> | null = null;
let cachedEspeakWasmModulePromise: Promise<WebAssembly.Module | null> | null = null;

function getTtsAssetUrl(file: string): string {
  const baseUrl = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL || '/';
  const rawPath = `${baseUrl}tts/${file}`;
  if (typeof window === 'undefined' || !window.location?.href) return rawPath;
  try {
    return new URL(rawPath, window.location.href).href;
  } catch {
    const base = window.location.origin === 'null' ? './tts/' : `${window.location.origin}/tts/`;
    return `${base}${file}`;
  }
}

async function loadOfflineEspeakEngine(): Promise<{
  factory: ESpeakNgFactory;
  wasmBytes: Uint8Array;
  wasmModule: WebAssembly.Module | null;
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

  // Compile the 18 MB WASM module ONCE and reuse it across every sentence chunk.
  // Eliminates 5-12s per-sentence recompile stalls and OOM crashes on Android WebView!
  if (!cachedEspeakWasmModulePromise) {
    cachedEspeakWasmModulePromise = (async () => {
      try {
        if (typeof WebAssembly !== 'undefined' && typeof WebAssembly.compile === 'function') {
          const copy = new Uint8Array(wasmBytes.byteLength);
          copy.set(wasmBytes);
          return await WebAssembly.compile(copy.buffer);
        }
      } catch {
        // Fall back to passing wasmBinary directly
      }
      return null;
    })();
  }
  const wasmModule = await cachedEspeakWasmModulePromise;
  return { factory, wasmBytes, wasmModule };
}

async function synthesizeOfflineWav(
  text: string,
  langBcp47: string,
  opts?: { speedWpm?: number; pitch?: number },
): Promise<Blob> {
  const synthWork = (async () => {
    const { factory, wasmBytes, wasmModule } = await loadOfflineEspeakEngine();
    const espeakVoice = getEspeakVoiceCode(langBcp47);
    const wpm = Math.max(95, Math.min(220, Math.round(opts?.speedWpm ?? 150)));
    const pitch = Math.max(20, Math.min(88, Math.round(opts?.pitch ?? 50)));
    const speechReadyText = prepareIndicTextForSpeech(text);

    const baseOpts = {
      locateFile: (file: string) => getTtsAssetUrl(file),
      print: () => {},
      printErr: () => {},
      arguments: ['-v', espeakVoice, '-s', String(wpm), '-p', String(pitch), '-w', 'out.wav', speechReadyText],
    };

    const inst = wasmModule
      ? await factory({
          ...baseOpts,
          instantiateWasm: (imports, successCallback) => {
            WebAssembly.instantiate(wasmModule, imports)
              .then((instance) => successCallback(instance, wasmModule))
              .catch(() => {
                // Emscripten will reject the factory promise if instantiation fails
              });
            return {};
          },
        })
      : await factory({
          ...baseOpts,
          wasmBinary: wasmBytes.slice(),
        });

    const wavBytes = inst.FS.readFile('out.wav');
    if (!wavBytes || wavBytes.byteLength < 64) {
      throw new Error('Offline synthesizer produced empty audio.');
    }
    const copy = new Uint8Array(wavBytes.byteLength);
    copy.set(wavBytes);
    return new Blob([copy.buffer], { type: 'audio/wav' });
  })();

  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error('Offline speech synthesis timed out.'));
    }, 25_000);
  });

  try {
    return await Promise.race([synthWork, timeoutPromise]);
  } finally {
    if (timeoutId !== null) clearTimeout(timeoutId);
  }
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
      const piece = prepareIndicTextForSpeech(normalizeIndicText(entry.text.replace(/\s+/g, ' ').trim()));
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
    const cleaned = prepareIndicTextForSpeech(normalizeIndicText(line.text.replace(/\s+/g, ' ').trim()));
    if (!cleaned) continue;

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

    const endsSentence = /[.!?।॥。！？؟:;]$/.test(piece);
    if (endsSentence || accEntries.length >= 2) {
      flush();
    }
  }

  flush();
  return chunks;
}

/**
 * Stateful, chunked, multilingual speech reader supporting ALL 22 Indian Languages offline
 * and ALL 45+ World Languages (including Indian) online with Gemini AI TTS support:
 *   Tier 0 (Online AI): Gemini 3.8 Flash Lite TTS (/api/ai/tts) with gapless chunk prefetching
 *   Tier 1: High-quality browser SpeechSynthesis voice (Edge Natural / Google / OS voice)
 *   Tier 2: Online Neural Cloud Audio TTS (works online across browsers even on static hosting)
 *   Tier 3: Native OS Speech (Android TextToSpeech, Windows OneCore/SAPI, Linux espeak-ng)
 *   Tier 4: Bundled 100% Offline WASM eSpeak-NG Synthesizer (zero OS installs required)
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
  private useOnlineAiVoice = true;
  private readingMode: SpeechReadingMode = 'standard';
  private voicePersona: SpeechVoicePersona = 'Kore';
  private singStyle: SingMusicStyle = 'classical';
  private bookAmbience: BookAmbienceType = 'off';
  private onComplete?: () => void;
  private studio = new SpeechAudioStudio();
  private cadenceTimer: ReturnType<typeof setTimeout> | null = null;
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
  private failedCloudLangs = new Set<string>();
  private geminiTtsFailed = false;
  private geminiPrefetchCache = new Map<string, Promise<Blob | null>>();

  constructor(onProgress: (state: SpeechProgressState) => void, onComplete?: () => void) {
    this.onProgress = onProgress;
    this.onComplete = onComplete;
    this.ensureNoReferrerAudioFrame();
  }

  public setOnComplete(cb?: () => void): void {
    this.onComplete = cb;
  }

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
      const punctPause = /[.!?।॥。！？؟]$/.test(w.text) ? 4 : /[,;:，；：]$/.test(w.text) ? 2 : 0;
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
    useOnlineAiVoice?: boolean;
    readingMode?: SpeechReadingMode;
    voicePersona?: SpeechVoicePersona;
    singStyle?: SingMusicStyle;
    bookAmbience?: BookAmbienceType;
  }): Promise<void> {
    this.stop();
    // Unlock Web Audio synchronously inside user tap before any async step (critical on Android WebView)
    this.studio.unlock();
    const targetMode: SpeechReadingMode = options.readingMode || 'standard';
    const maxChunkLen = targetMode === 'audiobook' ? 240 : targetMode === 'sing' ? 120 : 165;
    const validItems = (options.chunkItems || []).filter((item) => item.text.trim().length > 0);
    const chunks =
      validItems.length > 0
        ? validItems.map((item) => prepareIndicTextForSpeech(item.text.trim()))
        : splitTextForSpeech(options.text, maxChunkLen);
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
    this.useOnlineAiVoice = options.useOnlineAiVoice !== false;
    this.readingMode = targetMode;
    this.voicePersona = options.voicePersona || 'Kore';
    this.singStyle = options.singStyle || 'classical';
    this.bookAmbience = options.bookAmbience || 'off';
    this.failedCloudLangs.clear();
    this.unavailableNativeLangs.clear();
    const isStandaloneAndroidAssets =
      getDocFlowNative()?.platform === 'android' &&
      typeof window !== 'undefined' &&
      window.location?.hostname === 'appassets.androidplatform.net';
    this.geminiTtsFailed = isStandaloneAndroidAssets;
    this.geminiPrefetchCache.clear();
    if (!isStandaloneAndroidAssets) {
      this.ensureNoReferrerAudioFrame();
    }
    this.voices = getDocFlowNative()?.platform === 'android' ? [] : await loadSpeechVoices(600);
    this.status = 'speaking';
    this.sessionId += 1;
    this.syncStudioAccompaniment();
    void this.speakCurrentChunk(this.sessionId);
  }

  private syncStudioAccompaniment(): void {
    if (this.status === 'speaking') {
      this.studio.startAccompaniment({
        mode: this.readingMode,
        singStyle: this.singStyle,
        ambience: this.bookAmbience,
      });
    } else if (this.status === 'paused') {
      this.studio.setPaused(true);
    } else {
      this.studio.stopAccompaniment();
    }
  }

  public setUseOnlineAiVoice(enabled: boolean): void {
    this.useOnlineAiVoice = enabled;
    this.geminiPrefetchCache.clear();
    if (this.status === 'speaking' && this.chunks.length > 0) {
      this.cancelActiveUtterance();
      this.sessionId += 1;
      void this.speakCurrentChunk(this.sessionId);
    }
  }

  public setReadingMode(mode: SpeechReadingMode): void {
    if (this.readingMode === mode) return;
    this.studio.unlock();
    this.readingMode = mode;
    this.geminiPrefetchCache.clear();
    this.syncStudioAccompaniment();
    if (this.status === 'speaking' && this.chunks.length > 0) {
      this.cancelActiveUtterance();
      this.sessionId += 1;
      void this.speakCurrentChunk(this.sessionId);
    }
  }

  public setVoicePersona(persona: SpeechVoicePersona): void {
    if (this.voicePersona === persona) return;
    this.voicePersona = persona;
    this.geminiPrefetchCache.clear();
    if (this.status === 'speaking' && this.chunks.length > 0) {
      this.cancelActiveUtterance();
      this.sessionId += 1;
      void this.speakCurrentChunk(this.sessionId);
    }
  }

  public setSingStyle(style: SingMusicStyle): void {
    if (this.singStyle === style) return;
    this.studio.unlock();
    this.singStyle = style;
    this.geminiPrefetchCache.clear();
    this.syncStudioAccompaniment();
    if (this.status === 'speaking' && this.readingMode === 'sing' && this.chunks.length > 0) {
      this.cancelActiveUtterance();
      this.sessionId += 1;
      void this.speakCurrentChunk(this.sessionId);
    }
  }

  public setBookAmbience(ambience: BookAmbienceType): void {
    this.studio.unlock();
    this.bookAmbience = ambience;
    this.syncStudioAccompaniment();
  }

  private applyAudioRate(audio: HTMLAudioElement, baseRate = this.activeAudioBaseRate): void {
    const modeRateMult =
      this.readingMode === 'sing' ? 0.94 : this.readingMode === 'audiobook' ? 0.97 : 1.0;
    const relRate = Math.max(0.5, Math.min(2.0, (this.rate * modeRateMult) / Math.max(0.5, baseRate)));
    try {
      const pitchAudio = audio as HTMLAudioElement & {
        preservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
        mozPreservesPitch?: boolean;
      };
      if ('preservesPitch' in pitchAudio) pitchAudio.preservesPitch = true;
      if ('webkitPreservesPitch' in pitchAudio) pitchAudio.webkitPreservesPitch = true;
      if ('mozPreservesPitch' in pitchAudio) pitchAudio.mozPreservesPitch = true;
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
      this.cancelActiveUtterance();
      this.sessionId += 1;
      void this.speakCurrentChunk(this.sessionId);
    }
  }

  public setLanguage(newLang: SpeechLangCode, preferredVoiceURI = ''): void {
    this.selectedLang = newLang;
    this.preferredVoiceURI = preferredVoiceURI;
    this.geminiPrefetchCache.clear();
    if (this.status === 'speaking' && this.chunks.length > 0) {
      this.cancelActiveUtterance();
      this.sessionId += 1;
      void this.speakCurrentChunk(this.sessionId);
    }
  }

  public pause(): void {
    if (this.status !== 'speaking') return;
    this.status = 'paused';
    getDocFlowNative()?.setKeepScreenOn?.(false);
    this.studio.setPaused(true);
    if (this.cadenceTimer !== null) {
      clearTimeout(this.cadenceTimer);
      this.cadenceTimer = null;
    }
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
    this.studio.unlock();
    this.status = 'speaking';
    getDocFlowNative()?.setKeepScreenOn?.(true);
    this.syncStudioAccompaniment();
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
    getDocFlowNative()?.setKeepScreenOn?.(false);
    this.chunks = [];
    this.chunkItems = [];
    this.chunkIndex = 0;
    this.geminiPrefetchCache.clear();
    if (this.cadenceTimer !== null) {
      clearTimeout(this.cadenceTimer);
      this.cadenceTimer = null;
    }
    this.studio.stopAccompaniment();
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
    if (this.cadenceTimer !== null) {
      clearTimeout(this.cadenceTimer);
      this.cadenceTimer = null;
    }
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
      let startedPlaying = false;
      let lastCurrentTime = 0;
      let lastProgressAt = Date.now();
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
        clearTimeout(maxDurationWatchdog);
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

      // Fail fast if network/iframe audio never starts playing
      const loadTimeoutMs = options.useNoReferrerFrame ? 5000 : 8000;
      const loadWatchdog = setTimeout(() => {
        if (!settled && (!startedPlaying || audio.readyState < 2)) {
          finish(false);
        }
      }, loadTimeoutMs);

      // Absolute safety ceiling so a chunk can never hang forever even if onended never fires
      const maxDurationWatchdog = setTimeout(() => {
        if (!settled && this.status === 'speaking' && !audio.paused) {
          finish(audio.currentTime > 0.5);
        }
      }, 55_000);

      audio.preload = 'auto';
      this.applyAudioRate(audio, baseRate);
      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);
      audio.onloadedmetadata = () => this.applyAudioRate(audio, baseRate);
      audio.oncanplay = () => this.applyAudioRate(audio, baseRate);
      audio.onplaying = () => {
        startedPlaying = true;
        lastCurrentTime = audio.currentTime || 0;
        lastProgressAt = Date.now();
        clearTimeout(loadWatchdog);
        this.applyAudioRate(audio, baseRate);
        stopAudioSync();
        audioSyncTimer = setInterval(() => {
          if (settled) return;
          if (sid !== this.sessionId) {
            finish(false);
            return;
          }
          if (this.status !== 'speaking' || audio.paused) {
            // Reset stall timer while user has paused playback
            lastProgressAt = Date.now();
            return;
          }
          const ct = audio.currentTime || 0;
          if (ct > lastCurrentTime + 0.015) {
            lastCurrentTime = ct;
            lastProgressAt = Date.now();
          } else if (Date.now() - lastProgressAt > 6500) {
            // Audio stalled silently (common in mobile WebViews); either finish cleanly or fall back
            if (Number.isFinite(audio.duration) && audio.duration > 0 && ct >= audio.duration - 0.35) {
              finish(true);
            } else {
              finish(false);
            }
            return;
          }
          if (Number.isFinite(audio.duration) && audio.duration > 0) {
            this.setActiveWordByProgress(sid, ct / audio.duration);
          }
        }, 60);
      };
      audio.src = url;
      this.studio.attachVoiceMastering(audio, url, this.readingMode);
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
   * Tier 0 (Online AI): Gemini 3.8 Flash / Flash-Lite TTS via /api/ai/tts with next-chunk prefetching
   * for natural narration, Audible-style Audiobook storytelling, and melodic Sing Aloud across all languages.
   */
  private getOrFetchGeminiTtsBlob(chunk: string, targetLang: string): Promise<Blob | null> {
    const cleanSpeech = prepareIndicTextForSpeech(chunk);
    const key = `${targetLang}::${this.readingMode}::${this.voicePersona}::${this.singStyle}::${cleanSpeech}`;
    const existing = this.geminiPrefetchCache.get(key);
    if (existing) return existing;
    const langLabel = getLangDisplayName(targetLang);
    const promise = callOnlineGeminiTts({
      text: cleanSpeech,
      lang: targetLang,
      langLabel,
      voiceName: this.voicePersona,
      mode: this.readingMode,
      singStyle: this.singStyle,
    });
    if (this.geminiPrefetchCache.size >= 4) {
      const oldest = this.geminiPrefetchCache.keys().next().value;
      if (oldest) this.geminiPrefetchCache.delete(oldest);
    }
    this.geminiPrefetchCache.set(key, promise);
    return promise;
  }

  private async tryOnlineGeminiAiSpeech(chunk: string, targetLang: string, sid: number): Promise<boolean> {
    if (this.geminiTtsFailed) return false;
    const langName = getLangDisplayName(targetLang);
    const modeTag =
      this.readingMode === 'audiobook'
        ? `Audiobook · ${this.voicePersona}`
        : this.readingMode === 'sing'
          ? `Sing Aloud · ${this.voicePersona}`
          : `${langName} AI Voice`;
    this.emit(targetLang, modeTag, '');
    const wavBlob = await this.getOrFetchGeminiTtsBlob(chunk, targetLang);
    if (sid !== this.sessionId || this.status !== 'speaking') return false;
    if (!wavBlob) {
      this.geminiTtsFailed = true;
      return false;
    }

    // Prefetch next chunk in the background while current chunk plays so narration stays seamless
    const nextChunk = this.chunks[this.chunkIndex + 1];
    if (nextChunk) {
      const nextLang = this.resolveChunkLang(nextChunk);
      void this.getOrFetchGeminiTtsBlob(nextChunk, nextLang);
    }

    const objectUrl = URL.createObjectURL(wavBlob);
    return await this.playAudioElement(objectUrl, sid, {
      useNoReferrerFrame: false,
      baseRate: 1.0,
      objectUrlToRevoke: objectUrl,
    });
  }

  /**
   * Tier 2: Plays online Google Neural TTS audio cleanly across browsers & Android WebView
   * for any Indian or World language.
   */
  private async tryCloudNeuralAudio(chunk: string, targetLang: string, sid: number): Promise<boolean> {
    const cloudCode = getCloudTtsLangCode(targetLang);
    if (this.failedCloudLangs.has(cloudCode)) return false;
    const q = encodeURIComponent(prepareIndicTextForSpeech(chunk));
    const endpoints = [
      `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${encodeURIComponent(cloudCode)}&q=${q}`,
      `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(cloudCode)}&q=${q}`,
    ];
    const isAndroid = getDocFlowNative()?.platform === 'android';

    for (const url of endpoints) {
      if (sid !== this.sessionId || this.status !== 'speaking') return false;
      // On Android WebView, hidden srcdoc iframes sometimes block audio playback; try direct <audio> first
      const ok = await this.playAudioElement(url, sid, {
        useNoReferrerFrame: !isAndroid,
        baseRate: 1.0,
      });
      if (ok) return true;
      if (sid !== this.sessionId || this.status !== 'speaking') return false;
      if (isAndroid) {
        const frameOk = await this.playAudioElement(url, sid, {
          useNoReferrerFrame: true,
          baseRate: 1.0,
        });
        if (frameOk) return true;
        if (sid !== this.sessionId || this.status !== 'speaking') return false;
      }
    }

    this.failedCloudLangs.add(cloudCode);
    return false;
  }

  /**
   * Computes melodic pitch contour for Offline Sing Aloud mode across pentatonic / Raga Bhupali intervals.
   */
  private getOfflineSingPitchMultiplier(): number {
    const contour =
      this.singStyle === 'classical'
        ? [0.96, 1.06, 1.15, 1.24, 1.18, 1.08, 1.0, 0.94]
        : this.singStyle === 'lullaby'
          ? [0.94, 1.02, 1.09, 1.04, 0.98, 0.92]
          : this.singStyle === 'rhythmic'
            ? [1.0, 1.12, 1.06, 1.2, 1.1, 0.98]
            : [0.98, 1.08, 1.16, 1.12, 1.22, 1.06, 0.96];
    return contour[this.chunkIndex % contour.length];
  }

  /**
   * Tier 4: Synthesizes real WAV speech 100% offline using bundled WASM eSpeak-NG
   * (/tts/espeak-ng.js + /tts/espeak-ng.wasm) and plays via HTML5 <audio> with Studio mastering.
   */
  private async tryOfflineWasmSpeech(chunk: string, targetLang: string, sid: number): Promise<boolean> {
    const langName = getLangDisplayName(targetLang);
    const modeLabel =
      this.readingMode === 'audiobook'
        ? `Offline Audiobook · ${langName}`
        : this.readingMode === 'sing'
          ? `Offline Sing Aloud · ${langName}`
          : `Offline ${langName} Voice`;
    this.emit(targetLang, modeLabel, '');
    try {
      const espeakOpts =
        this.readingMode === 'sing'
          ? {
              speedWpm: 126,
              pitch: Math.round(48 * this.getOfflineSingPitchMultiplier()),
            }
          : this.readingMode === 'audiobook'
            ? { speedWpm: 136, pitch: 44 }
            : { speedWpm: 150, pitch: 50 };
      const wavBlob = await synthesizeOfflineWav(chunk, targetLang, espeakOpts);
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

  private scheduleNextChunk(sid: number, finishedChunk: string): void {
    if (sid !== this.sessionId || this.status !== 'speaking') return;
    this.chunkIndex += 1;
    if (this.chunkIndex >= this.chunks.length) {
      this.status = 'idle';
      getDocFlowNative()?.setKeepScreenOn?.(false);
      this.studio.stopAccompaniment();
      this.emit('', '', '');
      this.onComplete?.();
      return;
    }

    // Add natural Audible-style breathing cadence between sentences in Audiobook / Sing mode
    const pauseMs =
      this.readingMode === 'audiobook'
        ? /[.!?।॥。！？؟]$/.test(finishedChunk.trim())
          ? 280
          : 150
        : this.readingMode === 'sing'
          ? 190
          : 0;

    if (pauseMs > 0) {
      this.cadenceTimer = setTimeout(() => {
        this.cadenceTimer = null;
        void this.speakCurrentChunk(sid);
      }, pauseMs);
    } else {
      void this.speakCurrentChunk(sid);
    }
  }

  private async speakCurrentChunk(sid: number): Promise<void> {
    if (sid !== this.sessionId || this.status !== 'speaking') return;
    if (this.chunkIndex >= this.chunks.length) {
      this.status = 'idle';
      getDocFlowNative()?.setKeepScreenOn?.(false);
      this.studio.stopAccompaniment();
      this.emit('', '', '');
      this.onComplete?.();
      return;
    }
    getDocFlowNative()?.setKeepScreenOn?.(true);

    this.activeWordIndex = 0;
    const chunk = prepareIndicTextForSpeech(this.chunks[this.chunkIndex]);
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

    const isNativeAndroid = native?.platform === 'android';
    const shortLang = targetLang.toLowerCase().split(/[-_]/)[0];

    // Tier 0: Online Gemini AI Voice (when online, AI Voice enabled, and user didn't lock a specific local browser voice)
    if (!isOffline && !isNativeAndroid && this.useOnlineAiVoice && !this.preferredVoiceURI && !this.geminiTtsFailed) {
      const aiOk = await this.tryOnlineGeminiAiSpeech(chunk, targetLang, sid);
      if (sid !== this.sessionId || this.status !== 'speaking') return;
      if (aiOk) {
        this.scheduleNextChunk(sid, chunk);
        return;
      }
    }

    // Tier 1 (Android Priority): Native Android TextToSpeech (Google Speech Services preferred) runs BEFORE
    // cloud audio so Indian & World languages use fast, crisp native/Google voices immediately.
    if (isNativeAndroid && native?.speakText && !this.unavailableNativeLangs.has(shortLang)) {
      const nativeOutcome = await this.speakViaNativeBridge(chunk, targetLang, langName, sid);
      if (nativeOutcome === 'cancelled') return;
      if (nativeOutcome === 'ok') {
        this.scheduleNextChunk(sid, chunk);
        return;
      }
      if (nativeOutcome === 'no_voice') {
        this.unavailableNativeLangs.add(shortLang);
      }
    }

    // Tier 1: Browser native SpeechSynthesis voice (Edge Natural / Google / OS voice)
    if (browserVoiceUsable && matchedVoice && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const modePrefix =
        this.readingMode === 'audiobook'
          ? 'Audiobook · '
          : this.readingMode === 'sing'
            ? 'Sing Aloud · '
            : '';
      this.emit(targetLang, `${modePrefix}${matchedVoice.name}`, '');
      const ok = await this.speakViaBrowserSpeechSynthesis(chunk, targetLang, matchedVoice, sid);
      if (sid !== this.sessionId || this.status !== 'speaking') return;
      if (ok) {
        this.scheduleNextChunk(sid, chunk);
        return;
      }
    }

    // Tier 2: Online Neural Cloud Audio TTS (works online across browsers & Android for all Indian & World languages)
    const cloudCode = getCloudTtsLangCode(targetLang);
    if (!isOffline && !this.failedCloudLangs.has(cloudCode)) {
      this.emit(targetLang, `${langName} Neural Voice (Online)`, '');
      const ok = await this.tryCloudNeuralAudio(chunk, targetLang, sid);
      if (sid !== this.sessionId || this.status !== 'speaking') return;
      if (ok) {
        this.scheduleNextChunk(sid, chunk);
        return;
      }
    }

    // Tier 3: Native OS Voice (Windows OneCore/SAPI, Linux espeak-ng, or Android if not already tried)
    if (!isNativeAndroid && native?.speakText && !this.unavailableNativeLangs.has(shortLang)) {
      const nativeOutcome = await this.speakViaNativeBridge(chunk, targetLang, langName, sid);
      if (nativeOutcome === 'cancelled') return;
      if (nativeOutcome === 'ok') {
        this.scheduleNextChunk(sid, chunk);
        return;
      }
      if (nativeOutcome === 'no_voice') {
        this.unavailableNativeLangs.add(shortLang);
      }
    }

    // Tier 4: Bundled 100% Offline WASM Speech Synthesizer (All Indian Languages + World Languages)
    const wasmOk = await this.tryOfflineWasmSpeech(chunk, targetLang, sid);
    if (sid !== this.sessionId || this.status !== 'speaking') return;
    if (wasmOk) {
      this.scheduleNextChunk(sid, chunk);
      return;
    }

    // Final fallback: browser default SpeechSynthesis if available
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.emit(targetLang, `${langName} (System Default)`, '');
      const ok = await this.speakViaBrowserSpeechSynthesis(chunk, targetLang, null, sid);
      if (sid !== this.sessionId || this.status !== 'speaking') return;
      if (ok) {
        this.scheduleNextChunk(sid, chunk);
        return;
      }
    }

    this.status = 'idle';
    this.studio.stopAccompaniment();
    this.emit(
      targetLang,
      '',
      `Unable to play ${langName} audio on this device. Check system audio output and try again.`,
    );
  }

  private async speakViaNativeBridge(
    chunk: string,
    targetLang: string,
    langName: string,
    sid: number,
  ): Promise<'ok' | 'cancelled' | 'no_voice' | 'failed'> {
    const native = getDocFlowNative();
    if (!native?.speakText) return 'failed';
    this.usingNativeTts = true;
    const modePrefix =
      this.readingMode === 'audiobook'
        ? 'Audiobook · '
        : this.readingMode === 'sing'
          ? 'Sing Aloud · '
          : '';
    this.emit(targetLang, `${modePrefix}System ${langName} Voice`, '');
    this.startRateCalibratedWordSync(sid, chunk);
    const nativeRate =
      this.readingMode === 'sing'
        ? Math.max(0.55, this.rate * 0.88)
        : this.readingMode === 'audiobook'
          ? Math.max(0.55, this.rate * 0.94)
          : this.rate;
    const nativePitch =
      this.readingMode === 'sing'
        ? Math.max(0.78, Math.min(1.38, this.getOfflineSingPitchMultiplier()))
        : this.readingMode === 'audiobook'
          ? 0.95
          : 1.0;

    const safetyTimeoutMs = Math.max(
      15_000,
      Math.min(60_000, Math.round((chunk.length * 165) / Math.max(0.5, nativeRate)) + 7000),
    );
    let safetyTimer: ReturnType<typeof setTimeout> | null = null;
    try {
      const res = await Promise.race([
        native.speakText({
          text: chunk,
          lang: targetLang,
          rate: nativeRate,
          pitch: nativePitch,
        }),
        new Promise<{ ok: boolean; error?: string }>((resolve) => {
          safetyTimer = setTimeout(() => {
            void native.stopSpeak?.();
            resolve({ ok: true });
          }, safetyTimeoutMs);
        }),
      ]);
      if (safetyTimer !== null) clearTimeout(safetyTimer);
      this.stopWordSync();
      this.usingNativeTts = false;
      if (sid !== this.sessionId || this.status !== 'speaking') return 'cancelled';
      if (res?.ok) return 'ok';
      if (res?.error === 'NO_OS_VOICE') return 'no_voice';
      return 'failed';
    } catch {
      if (safetyTimer !== null) clearTimeout(safetyTimer);
      this.stopWordSync();
      this.usingNativeTts = false;
      if (sid !== this.sessionId || this.status !== 'speaking') return 'cancelled';
      return 'failed';
    }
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
      const utter = new SpeechSynthesisUtterance(prepareIndicTextForSpeech(chunk));
      utter.lang = matchedVoice?.lang || targetLang;
      if (matchedVoice) {
        utter.voice = matchedVoice;
      }
      if (this.readingMode === 'sing') {
        utter.rate = Math.max(0.55, Math.min(1.6, this.rate * 0.88));
        utter.pitch = Math.max(0.75, Math.min(1.45, this.getOfflineSingPitchMultiplier()));
      } else if (this.readingMode === 'audiobook') {
        utter.rate = Math.max(0.55, Math.min(1.85, this.rate * 0.94));
        utter.pitch = 0.95;
      } else {
        utter.rate = this.rate;
        utter.pitch = 1.0;
      }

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
