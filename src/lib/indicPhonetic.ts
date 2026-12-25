/**
 * Lightweight, 100% offline Indic Phonetic Transliteration Engine (ITRANS / Romanized Phonetic)
 * Supports Telugu, Hindi/Marathi (Devanagari), Tamil, Kannada, Malayalam, Bengali, and Gujarati.
 * Works completely offline inside 123PDFReader (Web, Desktop, Mobile & Chrome Extension)
 * with zero external API calls.
 */

export type IndicPhoneticLang =
  | 'off'
  | 'te'
  | 'hi'
  | 'ta'
  | 'kn'
  | 'ml'
  | 'bn'
  | 'gu'
  | 'mr';

export interface IndicLangOption {
  code: IndicPhoneticLang;
  label: string;
  nativeLabel: string;
  sample: string;
}

export const INDIC_PHONETIC_LANGS: IndicLangOption[] = [
  { code: 'off', label: 'English (Default)', nativeLabel: 'EN', sample: '' },
  { code: 'te', label: 'Telugu Phonetic', nativeLabel: 'తెలుగు', sample: 'namaskaram -> నమస్కారం' },
  { code: 'hi', label: 'Hindi Phonetic', nativeLabel: 'हिन्दी', sample: 'namaste -> नमस्ते' },
  { code: 'ta', label: 'Tamil Phonetic', nativeLabel: 'தமிழ்', sample: 'vanakkam -> வணக்கம்' },
  { code: 'kn', label: 'Kannada Phonetic', nativeLabel: 'ಕನ್ನಡ', sample: 'namaskara -> ನಮಸ್ಕಾರ' },
  { code: 'ml', label: 'Malayalam Phonetic', nativeLabel: 'മലയാളം', sample: 'namaskaram -> നമസ്കാരം' },
  { code: 'bn', label: 'Bengali Phonetic', nativeLabel: 'বাংলা', sample: 'namaskar -> নমস্কার' },
  { code: 'gu', label: 'Gujarati Phonetic', nativeLabel: 'ગુજરાતી', sample: 'namaste -> નમસ્તે' },
  { code: 'mr', label: 'Marathi Phonetic', nativeLabel: 'मराठी', sample: 'namaskar -> नमस्कार' },
];

interface ScriptMap {
  // Base Unicode offset (0x0C00 for Telugu, 0x0900 for Devanagari, etc.)
  vowels: Record<string, string>;
  matras: Record<string, string>;
  consonants: Record<string, string>;
  virama: string;
  anusvara: string;
  visarga: string;
  candrabindu?: string;
  digits?: string[];
}

function buildOffsetScript(base: number, opts?: { hasShortEO?: boolean; tamilLite?: boolean }): ScriptMap {
  const ch = (offset: number) => String.fromCharCode(base + offset);
  const hasShortEO = Boolean(opts?.hasShortEO);
  const tamilLite = Boolean(opts?.tamilLite);

  const vowels: Record<string, string> = {
    a: ch(0x05),
    aa: ch(0x06),
    A: ch(0x06),
    i: ch(0x07),
    ii: ch(0x08),
    ee: ch(0x08),
    I: ch(0x08),
    u: ch(0x09),
    uu: ch(0x0a),
    oo: ch(0x0a),
    U: ch(0x0a),
    ru: tamilLite ? ch(0x30) + ch(0x41) : ch(0x0b),
    ri: tamilLite ? ch(0x30) + ch(0x3f) : ch(0x0b),
    R: tamilLite ? ch(0x30) + ch(0x41) : ch(0x0b),
    e: hasShortEO ? ch(0x0e) : ch(0x0f),
    E: ch(0x0f),
    ae: ch(0x0f),
    ea: ch(0x0f),
    ai: ch(0x10),
    o: hasShortEO ? ch(0x12) : ch(0x13),
    O: ch(0x13),
    oa: ch(0x13),
    au: ch(0x14),
    ou: ch(0x14),
  };

  const matras: Record<string, string> = {
    a: '',
    aa: ch(0x3e),
    A: ch(0x3e),
    i: ch(0x3f),
    ii: ch(0x40),
    ee: ch(0x40),
    I: ch(0x40),
    u: ch(0x41),
    uu: ch(0x42),
    oo: ch(0x42),
    U: ch(0x42),
    ru: tamilLite ? ch(0x41) : ch(0x43),
    R: tamilLite ? ch(0x41) : ch(0x43),
    e: hasShortEO ? ch(0x46) : ch(0x47),
    E: ch(0x47),
    ae: ch(0x47),
    ea: ch(0x47),
    ai: ch(0x48),
    o: hasShortEO ? ch(0x4a) : ch(0x4b),
    O: ch(0x4b),
    oa: ch(0x4b),
    au: ch(0x4c),
    ou: ch(0x4c),
  };

  const consonants: Record<string, string> = tamilLite
    ? {
        k: ch(0x15), kh: ch(0x15), g: ch(0x15), gh: ch(0x15), c: ch(0x15), q: ch(0x15),
        ng: ch(0x19),
        ch: ch(0x1a), chh: ch(0x1a), j: ch(0x1c), jh: ch(0x1c),
        ny: ch(0x1e), nj: ch(0x1e),
        T: ch(0x1f), Th: ch(0x1f), D: ch(0x1f), Dh: ch(0x1f),
        N: ch(0x23),
        t: ch(0x24), th: ch(0x24), d: ch(0x24), dh: ch(0x24),
        n: ch(0x28), n2: ch(0x29),
        p: ch(0x2a), ph: ch(0x2a), f: ch(0x2a), b: ch(0x2a), bh: ch(0x2a),
        m: ch(0x2e),
        y: ch(0x2f),
        r: ch(0x30), R: ch(0x31),
        l: ch(0x32), L: ch(0x33), zh: ch(0x34),
        v: ch(0x35), w: ch(0x35),
        sh: ch(0x37), Sh: ch(0x37), s: ch(0x38), S: ch(0x37),
        h: ch(0x39),
        ksh: ch(0x15) + ch(0x4d) + ch(0x37),
        x: ch(0x15) + ch(0x4d) + ch(0x38),
        z: ch(0x34),
      }
    : {
        k: ch(0x15), c: ch(0x15), q: ch(0x15),
        kh: ch(0x16), K: ch(0x16),
        g: ch(0x17),
        gh: ch(0x18), G: ch(0x18),
        ng: ch(0x19),
        ch: ch(0x1a),
        chh: ch(0x1b), Ch: ch(0x1b),
        j: ch(0x1c), z: ch(0x1c),
        jh: ch(0x1d), J: ch(0x1d),
        ny: ch(0x1e), nj: ch(0x1e),
        T: ch(0x1f),
        Th: ch(0x20),
        D: ch(0x21),
        Dh: ch(0x22),
        N: ch(0x23),
        t: ch(0x24),
        th: ch(0x25),
        d: ch(0x26),
        dh: ch(0x27),
        n: ch(0x28),
        p: ch(0x2a),
        ph: ch(0x2b), f: ch(0x2b), P: ch(0x2b),
        b: ch(0x2c),
        bh: ch(0x2d), B: ch(0x2d),
        m: ch(0x2e),
        y: ch(0x2f),
        r: ch(0x30),
        l: ch(0x32),
        L: base === 0x0980 ? ch(0x32) : ch(0x33),
        v: base === 0x0980 ? ch(0x2c) : ch(0x35),
        w: base === 0x0980 ? ch(0x2c) : ch(0x35),
        sh: ch(0x36), S: ch(0x36),
        Sh: ch(0x37),
        s: ch(0x38),
        h: ch(0x39),
        ksh: ch(0x15) + ch(0x4d) + ch(0x37),
        x: ch(0x15) + ch(0x4d) + ch(0x37),
        gn: ch(0x1c) + ch(0x4d) + ch(0x1e),
        gy: ch(0x1c) + ch(0x4d) + ch(0x1e),
        tr: ch(0x24) + ch(0x4d) + ch(0x30),
        shr: ch(0x36) + ch(0x4d) + ch(0x30),
      };

  return {
    vowels,
    matras,
    consonants,
    virama: ch(0x4d),
    anusvara: ch(0x02),
    visarga: ch(0x03),
  };
}

const SCRIPT_MAPS: Record<Exclude<IndicPhoneticLang, 'off'>, ScriptMap> = {
  te: buildOffsetScript(0x0c00, { hasShortEO: true }),
  hi: buildOffsetScript(0x0900, { hasShortEO: false }),
  mr: buildOffsetScript(0x0900, { hasShortEO: false }),
  ta: buildOffsetScript(0x0b80, { hasShortEO: true, tamilLite: true }),
  kn: buildOffsetScript(0x0c80, { hasShortEO: true }),
  ml: buildOffsetScript(0x0d00, { hasShortEO: true }),
  bn: buildOffsetScript(0x0980, { hasShortEO: false }),
  gu: buildOffsetScript(0x0a80, { hasShortEO: false }),
};

// High-frequency phonetic word overrides for natural everyday spelling
const COMMON_WORD_OVERRIDES: Partial<Record<Exclude<IndicPhoneticLang, 'off'>, Record<string, string>>> = {
  te: {
    telugu: 'తెలుగు',
    namaskaram: 'నమస్కారం',
    namaste: 'నమస్తే',
    andhra: 'ఆంధ్ర',
    pradesh: 'ప్రదేశ్',
    dhanyavadalu: 'ధన్యవాదాలు',
    dhanyavaadaalu: 'ధన్యవాదాలు',
    sangham: 'సంఘం',
    mahila: 'మహిళ',
    mahilalu: 'మహిళలు',
    gramam: 'గ్రామం',
    mandalam: 'మండలం',
    jilla: 'జిల్లా',
    shikshana: 'శిక్షణ',
    karyakramam: 'కార్యక్రమం',
    samavesham: 'సమావేశం',
    sabhya: 'సభ్య',
    sabhyulu: 'సభ్యులు',
    runam: 'రుణం',
    byanku: 'బ్యాంకు',
    bank: 'బ్యాంకు',
    bharat: 'భారత్',
    bharath: 'భారత్',
    desham: 'దేశం',
    peru: 'పేరు',
    tedi: 'తేదీ',
    sthanam: 'స్థానం',
    samayam: 'సమయం',
    roju: 'రోజు',
    rendu: 'రెండు',
    oka: 'ఒక',
    meeru: 'మీరు',
    memu: 'మేము',
    maa: 'మా',
    mee: 'మీ',
    kavali: 'కావాలి',
    undi: 'ఉంది',
    unnaru: 'ఉన్నారు',
    chestunnaru: 'చేస్తున్నారు',
    chala: 'చాలా',
    manchi: 'మంచి',
    baga: 'బాగా',
    avunu: 'అవును',
    kadu: 'కాదు',
    ledu: 'లేదు',
    ani: 'అని',
    mariyu: 'మరియు',
    kani: 'కానీ',
    kosam: 'కోసం',
    nundi: 'నుండి',
    varaku: 'వరకు',
  },
  hi: {
    namaste: 'नमस्ते',
    namaskar: 'नमस्कार',
    hindi: 'हिन्दी',
    bharat: 'भारत',
    dhanyavad: 'धन्यवाद',
    kripaya: 'कृपया',
    samuh: 'समूह',
    mahila: 'महिला',
    gram: 'ग्राम',
    jila: 'जिला',
    prashikshan: 'प्रशिक्षण',
    baithak: 'बैठक',
    rin: 'ऋण',
    bank: 'बैंक',
    naam: 'नाम',
    dinank: 'दिनांक',
    sthan: 'स्थान',
    samay: 'समय',
    aur: 'और',
    hai: 'है',
    hain: 'हैं',
    mein: 'में',
    ke: 'के',
    ki: 'की',
    ka: 'का',
    ko: 'को',
    se: 'से',
    par: 'पर',
    nahi: 'नहीं',
    haan: 'हाँ',
  },
  ta: {
    vanakkam: 'வணக்கம்',
    tamil: 'தமிழ்',
    nandri: 'நன்றி',
    peyar: 'பெயர்',
    thethi: 'தேதி',
    idam: 'இடம்',
    neram: 'நேரம்',
  },
  kn: {
    namaskara: 'ನಮಸ್ಕಾರ',
    kannada: 'ಕನ್ನಡ',
    dhanyavadagalu: 'ಧನ್ಯವಾದಗಳು',
    hesaru: 'ಹೆಸರು',
    dinanka: 'ದಿನಾಂಕ',
  },
  ml: {
    namaskaram: 'നమസ്കാരം',
    malayalam: 'മലയാളം',
    nanni: 'നന്ദി',
    peru: 'പേര്',
    theeyathi: 'തീയതി',
  },
};

const CONS_KEYS_SORTED = [
  'ksh', 'chh', 'shr',
  'kh', 'gh', 'ng', 'ch', 'Ch', 'jh', 'ny', 'nj', 'Th', 'Dh', 'th', 'dh', 'ph', 'bh', 'sh', 'Sh', 'gn', 'gy', 'tr', 'zh',
  'k', 'c', 'q', 'K', 'g', 'G', 'j', 'z', 'J', 'T', 'D', 'N', 't', 'd', 'n', 'p', 'f', 'P', 'b', 'B', 'm', 'y', 'r', 'R', 'l', 'L', 'v', 'w', 's', 'S', 'h', 'x',
];

const VOWEL_KEYS_SORTED = [
  'aa', 'ii', 'ee', 'uu', 'oo', 'ai', 'au', 'ou', 'ae', 'ea', 'oa', 'ru', 'ri',
  'A', 'I', 'U', 'E', 'O', 'a', 'i', 'u', 'e', 'o',
];

/**
 * Transliterates a single Roman/English phonetic word into the target Indic script.
 * Pure Latin words with digits/symbols keep digits & symbols untouched.
 */
export function transliteratePhoneticWord(
  rawWord: string,
  lang: IndicPhoneticLang,
): string {
  if (lang === 'off' || !rawWord) return rawWord;
  // Only transliterate pure ASCII letters (preserve already-typed Indic text, URLs, emails, numbers)
  if (!/^[A-Za-z]+$/.test(rawWord)) return rawWord;

  const map = SCRIPT_MAPS[lang];
  if (!map) return rawWord;

  const lower = rawWord.toLowerCase();
  const override = COMMON_WORD_OVERRIDES[lang]?.[lower];
  if (override) return override;

  let out = '';
  let i = 0;
  const len = rawWord.length;

  while (i < len) {
    // Handle standalone 'M' (anusvara) or 'H' (visarga)
    if (rawWord[i] === 'M') {
      out += map.anusvara;
      i += 1;
      continue;
    }
    if (rawWord[i] === 'H') {
      out += map.visarga;
      i += 1;
      continue;
    }

    // Check consonant match first (longest match)
    let matchedCons: string | null = null;
    for (const ck of CONS_KEYS_SORTED) {
      if (rawWord.startsWith(ck, i) && map.consonants[ck]) {
        matchedCons = ck;
        break;
      }
    }

    if (matchedCons) {
      // Natural 'm' at word end in Telugu/Kannada/Malayalam/Hindi -> anusvara after vowel (e.g., sangham -> సంఘం)
      if (
        matchedCons === 'm' &&
        i + 1 === len &&
        i > 0 &&
        (lang === 'te' || lang === 'kn' || lang === 'ml')
      ) {
        out += map.anusvara;
        i += 1;
        continue;
      }

      const consGlyph = map.consonants[matchedCons];
      i += matchedCons.length;

      // Look for following vowel matra (longest match)
      let matchedVowel: string | null = null;
      for (const vk of VOWEL_KEYS_SORTED) {
        if (rawWord.startsWith(vk, i) && vk in map.matras) {
          matchedVowel = vk;
          break;
        }
      }

      if (matchedVowel) {
        out += consGlyph + map.matras[matchedVowel];
        i += matchedVowel.length;
      } else if (i < len && rawWord[i] !== 'M' && rawWord[i] !== 'H') {
        // Consonant cluster: add virama (halant)
        out += consGlyph + map.virama;
      } else {
        // Word-final consonant:
        // Hindi/Marathi/Gujarati/Bengali drop schwa naturally without explicit virama;
        // Telugu/Kannada/Tamil/Malayalam add virama on word-final bare consonant (except 'm' handled above)
        if (lang === 'te' || lang === 'kn' || lang === 'ta' || lang === 'ml') {
          out += consGlyph + map.virama;
        } else {
          out += consGlyph;
        }
      }
      continue;
    }

    // Check standalone vowel (at start of word or after another vowel)
    let matchedVowel: string | null = null;
    for (const vk of VOWEL_KEYS_SORTED) {
      if (rawWord.startsWith(vk, i) && map.vowels[vk]) {
        matchedVowel = vk;
        break;
      }
    }

    if (matchedVowel) {
      out += map.vowels[matchedVowel];
      i += matchedVowel.length;
      continue;
    }

    // Fallback: pass unknown character through
    out += rawWord[i];
    i += 1;
  }

  return out;
}

/**
 * Given the current text and cursor position after a boundary character (space, newline, punctuation),
 * transliterates the ASCII word immediately preceding the boundary.
 */
export function applyPhoneticOnBoundary(
  value: string,
  cursorPos: number,
  lang: IndicPhoneticLang,
): { nextValue: string; nextCursor: number; convertedWord?: { from: string; to: string } } {
  if (lang === 'off' || cursorPos <= 1) {
    return { nextValue: value, nextCursor: cursorPos };
  }
  const charJustTyped = value[cursorPos - 1];
  if (!/[\s.,;:!?()[\]{}"'/\-\n\r]/.test(charJustTyped)) {
    return { nextValue: value, nextCursor: cursorPos };
  }
  const beforeBoundary = value.slice(0, cursorPos - 1);
  const match = beforeBoundary.match(/([A-Za-z]+)$/);
  if (!match) {
    return { nextValue: value, nextCursor: cursorPos };
  }
  const latinWord = match[1];
  const converted = transliteratePhoneticWord(latinWord, lang);
  if (converted === latinWord) {
    return { nextValue: value, nextCursor: cursorPos };
  }
  const wordStart = beforeBoundary.length - latinWord.length;
  const nextValue = value.slice(0, wordStart) + converted + value.slice(cursorPos - 1);
  const nextCursor = wordStart + converted.length + 1;
  return {
    nextValue,
    nextCursor,
    convertedWord: { from: latinWord, to: converted },
  };
}

/**
 * Computes a live preview for the Latin word currently being typed at the cursor (before Space/Enter).
 */
export function getActivePhoneticPreview(
  value: string,
  cursorPos: number,
  lang: IndicPhoneticLang,
): { latin: string; indic: string } | null {
  if (lang === 'off' || cursorPos <= 0) return null;
  const before = value.slice(0, cursorPos);
  const match = before.match(/([A-Za-z]{1,28})$/);
  if (!match) return null;
  const latin = match[1];
  const indic = transliteratePhoneticWord(latin, lang);
  if (!indic || indic === latin) return null;
  return { latin, indic };
}
