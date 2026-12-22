/**
 * Unicode Indic Text Normalization, Shaping & Speech Repair Engine
 *
 * Fixes vowel/consonant combining corruption & subscript/conjunct misordering
 * introduced by PDF text layers and OCR across ALL major Indian scripts
 * (Telugu, Hindi/Marathi/Sanskrit Devanagari, Tamil, Kannada, Malayalam,
 * Bengali/Assamese, Gujarati, Gurmukhi/Punjabi, Odia):
 * - Reorders PDF visual-order Matra + Subscript/Conjunct sequences
 *   (e.g. Telugu "క + ి + ్త" -> "క + ్త + ి" = "క్తి",
 *         "స + ీ + ్త + ్ర" -> "స్త్రీ",
 *         Kannada "ಕ + ಿ + ್ತ" -> "ಕ್ತಿ")
 * - Removes stray spaces & zero-width joiners/non-joiners separating consonants
 *   from their dependent vowel signs (matras), virama/halant, anusvara, or visarga
 *   (e.g. "మాట్లాడ ేందుకు" -> "మాట్లాడేందుకు", "ह िंदी" -> "हिंदी")
 * - Reorders visually-left pre-base matras emitted before their base consonant in PDFs
 *   (Devanagari ि, Bengali ি/ে/ৈ, Gujarati િ, Gurmukhi ਿ, Oriya େ, Tamil ெ/ே/ை, Malayalam െ/േ/ൈ)
 * - Composes split two-part vowel signs across Telugu, Kannada, Tamil, Malayalam, Bengali, Oriya, Devanagari
 * - Rejoins broken non-Tamil conjuncts split after virama/halant ("క్ ష్" -> "క్ష్", "क् ष" -> "क्ष")
 * - Prepares canonical conjunct clusters for accurate Read Aloud pronunciation
 */

// Dependent vowel signs, combining signs, anusvara, visarga, chandrabindu, nukta, virama/halant
const INDIC_DEPENDENT_MARK_CLASS =
  '\\u0900-\\u0903\\u093A-\\u094F\\u0951-\\u0957\\u0962-\\u0963' + // Devanagari (Hindi/Marathi/Sanskrit)
  '\\u0981-\\u0983\\u09BC\\u09BE-\\u09CD\\u09D7\\u09E2-\\u09E3' + // Bengali / Assamese
  '\\u0A01-\\u0A03\\u0A3C\\u0A3E-\\u0A4D\\u0A51\\u0A70-\\u0A71' + // Gurmukhi (Punjabi)
  '\\u0A81-\\u0A83\\u0ABC\\u0ABE-\\u0ACD\\u0AE2-\\u0AE3' + // Gujarati
  '\\u0B01-\\u0B03\\u0B3C\\u0B3E-\\u0B4D\\u0B56-\\u0B57\\u0B62-\\u0B63' + // Odia (Oriya)
  '\\u0B82\\u0BBE-\\u0BCD\\u0BD7' + // Tamil
  '\\u0C00-\\u0C04\\u0C3C\\u0C3E-\\u0C4D\\u0C55-\\u0C56\\u0C62-\\u0C63' + // Telugu
  '\\u0C80-\\u0C83\\u0CBC\\u0CBE-\\u0CCD\\u0CD5-\\u0CD6\\u0CE2-\\u0CE3' + // Kannada
  '\\u0D00-\\u0D03\\u0D3B-\\u0D3C\\u0D3E-\\u0D4D\\u0D57\\u0D62-\\u0D63'; // Malayalam

const INDIC_BASE_OR_MARK_CLASS =
  '\\u0900-\\u097F\\u0980-\\u09FF\\u0A00-\\u0A7F\\u0A80-\\u0AFF\\u0B00-\\u0B7F\\u0B80-\\u0BFF\\u0C00-\\u0C7F\\u0C80-\\u0CFF\\u0D00-\\u0D7F';

const RE_COMPLEX_SHAPING_SCRIPT =
  /[\u0900-\u0DFF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\u0E00-\u0EFF\u1000-\u109F\u1780-\u17FF]/;

const RE_STARTS_WITH_DEPENDENT_MARK = new RegExp(`^[\\u200B\\u200C\\u200D]*[${INDIC_DEPENDENT_MARK_CLASS}]`);
const RE_HAS_INDIC_OR_COMBINING = new RegExp(`[${INDIC_BASE_OR_MARK_CLASS}]|\\p{M}`, 'u');
const RE_SPACE_BEFORE_INDIC_MARK = new RegExp(
  `([${INDIC_BASE_OR_MARK_CLASS}])[ \\t\\u00A0\\u200B\\u200C]+([${INDIC_DEPENDENT_MARK_CLASS}])`,
  'g',
);
const RE_SPACE_BEFORE_UNICODE_MARK = /(\p{L})[ \t\u00A0\u200B\u200C]+(\p{M})/gu;

// Pure subscript / combining-only Indic run (e.g. Telugu "్త", "్ర", "ి", "ే", Kannada "್ತ")
const RE_INDIC_SUBSCRIPT_OR_MARK_ONLY = new RegExp(
  `^(?:[\\u200B-\\u200D]*[${INDIC_DEPENDENT_MARK_CLASS}]+(?:[\\u0915-\\u0939\\u0958-\\u095F\\u0995-\\u09B9\\u0A15-\\u0A39\\u0A95-\\u0AB9\\u0B15-\\u0B39\\u0B95-\\u0BB9\\u0C15-\\u0C39\\u0C58-\\u0C5A\\u0C95-\\u0CB9\\u0D15-\\u0D39][\\u093C\\u09BC\\u0A3C\\u0ABC\\u0B3C\\u0C3C\\u0CBC]?)?)+$`,
);

// Non-Tamil virama/halant followed by stray space / ZWSP + same-script consonant (broken conjuncts)
const RE_DEVANAGARI_BROKEN_CONJUNCT = /([\u0915-\u0939\u0958-\u095F]\u093C?\u094D)[ \t\u00A0\u200B]+(?=[\u0915-\u0939\u0958-\u095F])/g;
const RE_TELUGU_BROKEN_CONJUNCT = /([\u0C15-\u0C39\u0C58-\u0C5A]\u0C4D)[ \t\u00A0\u200B]+(?=[\u0C15-\u0C39\u0C58-\u0C5A])/g;
const RE_KANNADA_BROKEN_CONJUNCT = /([\u0C95-\u0CB9\u0CDE]\u0CCD)[ \t\u00A0\u200B]+(?=[\u0C95-\u0CB9\u0CDE])/g;
const RE_MALAYALAM_BROKEN_CONJUNCT = /([\u0D15-\u0D39]\u0D4D)[ \t\u00A0\u200B]+(?=[\u0D15-\u0D39])/g;
const RE_BENGALI_BROKEN_CONJUNCT = /([\u0995-\u09B9\u09DC-\u09DF]\u09CD)[ \t\u00A0\u200B]+(?=[\u0995-\u09B9\u09DC-\u09DF])/g;
const RE_GUJARATI_BROKEN_CONJUNCT = /([\u0A95-\u0AB9]\u0ACD)[ \t\u00A0\u200B]+(?=[\u0A95-\u0AB9])/g;
const RE_GURMUKHI_BROKEN_CONJUNCT = /([\u0A15-\u0A39\u0A59-\u0A5E]\u0A4D)[ \t\u00A0\u200B]+(?=[\u0A15-\u0A39\u0A59-\u0A5E])/g;
const RE_ODIA_BROKEN_CONJUNCT = /([\u0B15-\u0B39\u0B5C-\u0B5F]\u0B4D)[ \t\u00A0\u200B]+(?=[\u0B15-\u0B39\u0B5C-\u0B5F])/g;

// Visual-order Matra/Anusvara BEFORE Subscript/Conjunct (Virama + Consonant) emitted by PDF writers
// e.g. Telugu "కి్త" (క + ి + ్త) -> "క్తి" (క + ్త + ి), "సీ్త్ర" -> "స్త్రీ", "కం్త" -> "క్తం"
const RE_TELUGU_MATRA_BEFORE_SUBSCRIPT =
  /([\u0C15-\u0C39\u0C58-\u0C5A])([\u0C3E-\u0C4C\u0C55\u0C56\u0C62\u0C63\u0C00-\u0C04]+)((?:\u0C4D[\u0C15-\u0C39\u0C58-\u0C5A])+)/g;
const RE_KANNADA_MATRA_BEFORE_SUBSCRIPT =
  /([\u0C95-\u0CB9\u0CDE]\u0CBC?)([\u0CBE-\u0CCC\u0CD5\u0CD6\u0CE2\u0CE3\u0C80-\u0C83]+)((?:\u0CCD[\u0C95-\u0CB9\u0CDE]\u0CBC?)+)/g;
const RE_MALAYALAM_MATRA_BEFORE_SUBSCRIPT =
  /([\u0D15-\u0D39])([\u0D3E-\u0D4C\u0D57\u0D62\u0D63\u0D00-\u0D03]+)((?:\u0D4D[\u0D15-\u0D39])+)/g;
const RE_DEVANAGARI_MATRA_BEFORE_SUBSCRIPT =
  /([\u0915-\u0939\u0958-\u095F]\u093C?)([\u093A-\u094C\u094E\u094F\u0962\u0963\u0900-\u0903]+)((?:\u094D[\u0915-\u0939\u0958-\u095F]\u093C?)+)/g;
const RE_BENGALI_MATRA_BEFORE_SUBSCRIPT =
  /([\u0995-\u09B9\u09DC-\u09DF]\u09BC?)([\u09BE-\u09CC\u09D7\u09E2\u09E3\u0981-\u0983]+)((?:\u09CD[\u0995-\u09B9\u09DC-\u09DF]\u09BC?)+)/g;
const RE_GUJARATI_MATRA_BEFORE_SUBSCRIPT =
  /([\u0A95-\u0AB9]\u0ABC?)([\u0ABE-\u0ACC\u0AE2\u0AE3\u0A81-\u0A83]+)((?:\u0ACD[\u0A95-\u0AB9]\u0ABC?)+)/g;
const RE_ODIA_MATRA_BEFORE_SUBSCRIPT =
  /([\u0B15-\u0B39\u0B5C-\u0B5F]\u0B3C?)([\u0B3E-\u0B4C\u0B56\u0B57\u0B62\u0B63\u0B01-\u0B03]+)((?:\u0B4D[\u0B15-\u0B39\u0B5C-\u0B5F]\u0B3C?)+)/g;
const RE_GURMUKHI_MATRA_BEFORE_SUBSCRIPT =
  /([\u0A15-\u0A39\u0A59-\u0A5E]\u0A3C?)([\u0A3E-\u0A4C\u0A01-\u0A03\u0A70\u0A71]+)((?:\u0A4D[\u0A15-\u0A39\u0A59-\u0A5E]\u0A3C?)+)/g;

// Visually-left pre-base vowel signs placed BEFORE their consonant/conjunct
const RE_DEVANAGARI_PREBASE_I =
  /(^|[\s([{"'“‘.,;:!?।॥\u093E-\u094F\u0901-\u09030-9-])\u093F[ \t\u00A0]*([\u0915-\u0939\u0958-\u095F]\u093C?(?:\u094D[\u0915-\u0939\u0958-\u095F]\u093C?)*)/g;
const RE_GUJARATI_PREBASE_I =
  /(^|[\s([{"'“‘.,;:!?।॥\u0ABE-\u0ACD\u0A81-\u0A830-9-])\u0ABF[ \t\u00A0]*([\u0A95-\u0AB9]\u0ABC?(?:\u0ACD[\u0A95-\u0AB9]\u0ABC?)*)/g;
const RE_GURMUKHI_PREBASE_I =
  /(^|[\s([{"'“‘.,;:!?।॥\u0A3E-\u0A4D\u0A01-\u0A030-9-])\u0A3F[ \t\u00A0]*([\u0A15-\u0A39\u0A59-\u0A5E]\u0A3C?(?:\u0A4D[\u0A15-\u0A39\u0A59-\u0A5E]\u0A3C?)*)/g;
const RE_BENGALI_PREBASE_SPLIT_O =
  /(^|[\s([{"'“‘.,;:!?।॥0-9-\u09BE-\u09CD\u0981-\u0983])\u09C7[ \t\u00A0]*([\u0995-\u09B9\u09DC-\u09DF]\u09BC?(?:\u09CD[\u0995-\u09B9\u09DC-\u09DF]\u09BC?)*)[ \t\u00A0]*\u09BE/g;
const RE_BENGALI_PREBASE_SPLIT_AU =
  /(^|[\s([{"'“‘.,;:!?।॥0-9-\u09BE-\u09CD\u0981-\u0983])\u09C7[ \t\u00A0]*([\u0995-\u09B9\u09DC-\u09DF]\u09BC?(?:\u09CD[\u0995-\u09B9\u09DC-\u09DF]\u09BC?)*)[ \t\u00A0]*\u09D7/g;
const RE_BENGALI_PREBASE_SINGLE =
  /(^|[\s([{"'“‘.,;:!?।॥0-9-\u09BE-\u09CD\u0981-\u0983])([\u09BF\u09C7\u09C8])[ \t\u00A0]*([\u0995-\u09B9\u09DC-\u09DF]\u09BC?(?:\u09CD[\u0995-\u09B9\u09DC-\u09DF]\u09BC?)*)/g;
const RE_ODIA_PREBASE_SPLIT_O =
  /(^|[\s([{"'“‘.,;:!?।॥0-9-\u0B3E-\u0B4D\u0B01-\u0B03])\u0B47[ \t\u00A0]*([\u0B15-\u0B39\u0B5C-\u0B5F]\u0B3C?(?:\u0B4D[\u0B15-\u0B39\u0B5C-\u0B5F]\u0B3C?)*)[ \t\u00A0]*\u0B3E/g;
const RE_ODIA_PREBASE_SPLIT_AU =
  /(^|[\s([{"'“‘.,;:!?।॥0-9-\u0B3E-\u0B4D\u0B01-\u0B03])\u0B47[ \t\u00A0]*([\u0B15-\u0B39\u0B5C-\u0B5F]\u0B3C?(?:\u0B4D[\u0B15-\u0B39\u0B5C-\u0B5F]\u0B3C?)*)[ \t\u00A0]*\u0B57/g;
const RE_ODIA_PREBASE_SINGLE =
  /(^|[\s([{"'“‘.,;:!?।॥0-9-\u0B3E-\u0B4D\u0B01-\u0B03])\u0B47[ \t\u00A0]*([\u0B15-\u0B39\u0B5C-\u0B5F]\u0B3C?(?:\u0B4D[\u0B15-\u0B39\u0B5C-\u0B5F]\u0B3C?)*)/g;

// Visually-left Tamil pre-base two-part vowel signs: ெ + C + ா -> Cொ, ே + C + ா -> Cோ, ெ + C + ௗ -> Cௌ
const RE_TAMIL_PREBASE_SPLIT_O =
  /(^|[\s([{"'“‘.,;:!?0-9-\u0BBE-\u0BCD\u0B82])\u0BC6[ \t\u00A0]*([\u0B95-\u0BB9])[ \t\u00A0]*\u0BBE/g;
const RE_TAMIL_PREBASE_SPLIT_OO =
  /(^|[\s([{"'“‘.,;:!?0-9-\u0BBE-\u0BCD\u0B82])\u0BC7[ \t\u00A0]*([\u0B95-\u0BB9])[ \t\u00A0]*\u0BBE/g;
const RE_TAMIL_PREBASE_SPLIT_AU =
  /(^|[\s([{"'“‘.,;:!?0-9-\u0BBE-\u0BCD\u0B82])\u0BC6[ \t\u00A0]*([\u0B95-\u0BB9])[ \t\u00A0]*\u0BD7/g;
const RE_TAMIL_PREBASE_SINGLE =
  /(^|[\s([{"'“‘.,;:!?0-9-\u0BBE-\u0BCD\u0B82])([\u0BC6\u0BC7\u0BC8])[ \t\u00A0]*([\u0B95-\u0BB9])/g;

// Visually-left Malayalam pre-base vowel signs: െ / േ / ൈ and split ൊ / ോ / ൌ
const RE_MALAYALAM_PREBASE_SPLIT_O =
  /(^|[\s([{"'“‘.,;:!?0-9-\u0D3E-\u0D4D\u0D02-\u0D03])\u0D46[ \t\u00A0]*([\u0D15-\u0D39](?:\u0D4D[\u0D15-\u0D39])*)[ \t\u00A0]*\u0D3E/g;
const RE_MALAYALAM_PREBASE_SPLIT_OO =
  /(^|[\s([{"'“‘.,;:!?0-9-\u0D3E-\u0D4D\u0D02-\u0D03])\u0D47[ \t\u00A0]*([\u0D15-\u0D39](?:\u0D4D[\u0D15-\u0D39])*)[ \t\u00A0]*\u0D3E/g;
const RE_MALAYALAM_PREBASE_SPLIT_AU =
  /(^|[\s([{"'“‘.,;:!?0-9-\u0D3E-\u0D4D\u0D02-\u0D03])\u0D46[ \t\u00A0]*([\u0D15-\u0D39](?:\u0D4D[\u0D15-\u0D39])*)[ \t\u00A0]*\u0D57/g;
const RE_MALAYALAM_PREBASE_SINGLE =
  /(^|[\s([{"'“‘.,;:!?0-9-\u0D3E-\u0D4D\u0D02-\u0D03])([\u0D46\u0D47\u0D48])[ \t\u00A0]*([\u0D15-\u0D39](?:\u0D4D[\u0D15-\u0D39])*)/g;

// Orphan visual-left Telugu (ె/ే/ై) & Kannada (ೆ/ೇ/ೈ) vowel signs placed before a consonant after whitespace/punctuation
const RE_TELUGU_ORPHAN_PREBASE_E =
  /(^|[\s([{"'“‘.,;:!?0-9-])([\u0C46\u0C47\u0C48])[ \t\u00A0]*([\u0C15-\u0C39\u0C58-\u0C5A](?:\u0C4D[\u0C15-\u0C39\u0C58-\u0C5A])*)/g;
const RE_KANNADA_ORPHAN_PREBASE_E =
  /(^|[\s([{"'“‘.,;:!?0-9-])([\u0CC6\u0CC7\u0CC8])[ \t\u00A0]*([\u0C95-\u0CB9\u0CDE]\u0CBC?(?:\u0CCD[\u0C95-\u0CB9\u0CDE]\u0CBC?)*)/g;

// Non-Tamil virama endings (used during PDF glyph-run joining)
const RE_ENDS_WITH_NON_TAMIL_VIRAMA = /[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0C4D\u0CCD\u0D4D][\u200B\u200C\u200D]*$/;

// Common Hindi postpositions/auxiliaries that occasionally get glued to a preceding vowel/anusvara
const RE_HINDI_GLUED_MEIN_AFTER = /(\u092E\u0947\u0902)(?=[\u0905-\u0939][\u0901-\u0963])/g;
const RE_HINDI_GLUED_MEIN_BEFORE = /([\u0915-\u0939][\u093E-\u094C\u0901-\u0903])(\u092E\u0947\u0902)(?=[\s.,;:!?।॥]|$)/g;
const RE_HINDI_GLUED_KE_AFTER_NE = /([\u0915-\u0939]\u0928\u0947)(\u0915[\u0947\u093E\u0940])(?=[\s.,;:!?।॥]|$)/g;

export function hasComplexShapingScript(str: string): boolean {
  if (!str) return false;
  return RE_COMPLEX_SHAPING_SCRIPT.test(str);
}

export function startsWithIndicDependentMark(str: string): boolean {
  if (!str) return false;
  return RE_STARTS_WITH_DEPENDENT_MARK.test(str) || /^[\u200B\u200C\u200D]*\p{M}/u.test(str);
}

export function isIndicSubscriptOrMarkOnly(str: string): boolean {
  const trimmed = (str || '').trim();
  if (!trimmed) return false;
  return RE_INDIC_SUBSCRIPT_OR_MARK_ONLY.test(trimmed);
}

export function endsWithNonTamilVirama(str: string): boolean {
  if (!str) return false;
  return RE_ENDS_WITH_NON_TAMIL_VIRAMA.test(str);
}

export function hasIndicOrCombiningChars(str: string): boolean {
  if (!str) return false;
  return RE_HAS_INDIC_OR_COMBINING.test(str);
}

/**
 * Returns true if the text contains clear signs of broken PDF Indic text encoding
 * (e.g., spaces inserted before dependent vowel signs/matras, orphan pre-base matras,
 * matra before virama+consonant, or broken non-Tamil virama conjuncts).
 */
export function hasBrokenIndicCombining(text: string): boolean {
  if (!text) return false;
  RE_SPACE_BEFORE_INDIC_MARK.lastIndex = 0;
  if (RE_SPACE_BEFORE_INDIC_MARK.test(text)) return true;
  RE_TELUGU_MATRA_BEFORE_SUBSCRIPT.lastIndex = 0;
  if (RE_TELUGU_MATRA_BEFORE_SUBSCRIPT.test(text)) return true;
  RE_KANNADA_MATRA_BEFORE_SUBSCRIPT.lastIndex = 0;
  if (RE_KANNADA_MATRA_BEFORE_SUBSCRIPT.test(text)) return true;
  RE_DEVANAGARI_PREBASE_I.lastIndex = 0;
  if (RE_DEVANAGARI_PREBASE_I.test(text)) return true;
  RE_TAMIL_PREBASE_SINGLE.lastIndex = 0;
  if (RE_TAMIL_PREBASE_SINGLE.test(text)) return true;
  RE_TELUGU_BROKEN_CONJUNCT.lastIndex = 0;
  if (RE_TELUGU_BROKEN_CONJUNCT.test(text)) return true;
  RE_DEVANAGARI_BROKEN_CONJUNCT.lastIndex = 0;
  if (RE_DEVANAGARI_BROKEN_CONJUNCT.test(text)) return true;
  return false;
}

/**
 * Detects raw PDF text strings whose embedded font /ToUnicode CMap failed to map
 * shaped glyphs/conjuncts (emitting NULL U+0000, replacement U+FFFD, Private Use Area
 * U+E000-U+F8FF, or isolated/leading dependent Indic vowel signs/viramas that lost their base consonant).
 */
export function hasCorruptedPdfUnicode(raw: string): boolean {
  if (!raw) return false;
  if (/[\u0000\uFFFD\uE000-\uF8FF]/.test(raw)) return true;
  // Detect isolated dependent vowel sign or leading virama standing alone after whitespace
  if (
    /(?:^|\s)[\u093E\u0940-\u094D\u09BE\u09C0-\u09CD\u0ABE\u0AC0-\u0ACD\u0B3E-\u0B4D\u0BBE\u0BC0-\u0BC2\u0BCD\u0C3E-\u0C4D\u0CBE-\u0CCD\u0D3E-\u0D4D](?=\s|$)/.test(
      raw,
    )
  ) {
    return true;
  }
  return false;
}

/**
 * Checks whether an Indic text string has broken/dropped conjuncts or subscript consonants
 * that cannot be repaired purely by reordering (meaning OCR should inspect the visual page).
 */
export function hasUnrepairableIndicConjunctLoss(text: string): boolean {
  if (!text) return false;
  const hasIndic = /[\u0900-\u0D7F]/.test(text);
  if (!hasIndic) return false;

  // Raw corruption / Latin-1 fallback characters sitting immediately adjacent to Indic characters
  if (
    /[\u0900-\u0D7F][\u0080-\u00FF\u0000-\u0008\u000E-\u001F\uFFFD]|[\u0080-\u00FF\u0000-\u0008\u000E-\u001F\uFFFD][\u0900-\u0D7F]/.test(
      text,
    )
  ) {
    return true;
  }

  const repaired = normalizeIndicText(text);
  // Count orphan leading viramas (word starting with virama/halant) or PUA/replacement glyphs
  const orphanViramas = (repaired.match(/(?:^|\s)[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0C4D\u0CCD\u0D4D]/g) || []).length;
  const orphanMatras = (
    repaired.match(/(?:^|\s)[\u093E-\u094C\u09BE-\u09CC\u0A3E-\u0A4C\u0ABE-\u0ACC\u0B3E-\u0B4C\u0BBE-\u0BCC\u0C3E-\u0C4C\u0CBE-\u0CCC\u0D3E-\u0D4C]/g) || []
  ).length;
  const puaHits = (repaired.match(/[\uE000-\uF8FF\uFFFD]/g) || []).length;
  if (orphanViramas >= 1 || orphanMatras >= 2 || puaHits >= 1) {
    return true;
  }

  // Isolated single-consonant Telugu/Kannada/Malayalam tokens (happen when below-baseline subscripts
  // lose their virama and get extracted as standalone stray consonant fragments)
  const isolatedSingleConsonants = (
    repaired.match(/(?:^|\s)[\u0C15-\u0C39\u0C95-\u0CB9\u0D15-\u0D39](?=\s|$)/g) || []
  ).length;
  if (isolatedSingleConsonants >= 4) {
    return true;
  }

  // Statistical virama/conjunct starvation check:
  // Real Telugu/Kannada/Malayalam prose has 6%-14% virama-to-consonant ratio;
  // when a PDF's /ToUnicode CMap silently omits subscript GIDs (ottu/vattu), virama density collapses below ~3.2%.
  const southScripts: Array<{ consRe: RegExp; viramaRe: RegExp; minCons: number; minRatio: number }> = [
    { consRe: /[\u0C15-\u0C39\u0C58-\u0C5A]/g, viramaRe: /\u0C4D/g, minCons: 35, minRatio: 0.032 }, // Telugu
    { consRe: /[\u0C95-\u0CB9\u0CDE]/g, viramaRe: /\u0CCD/g, minCons: 35, minRatio: 0.032 }, // Kannada
    { consRe: /[\u0D15-\u0D39]/g, viramaRe: /\u0D4D/g, minCons: 35, minRatio: 0.032 }, // Malayalam
    { consRe: /[\u0915-\u0939\u0958-\u095F]/g, viramaRe: /\u094D/g, minCons: 45, minRatio: 0.022 }, // Devanagari
    { consRe: /[\u0995-\u09B9\u09DC-\u09DF]/g, viramaRe: /\u09CD/g, minCons: 45, minRatio: 0.022 }, // Bengali
    { consRe: /[\u0A95-\u0AB9]/g, viramaRe: /\u0ACD/g, minCons: 45, minRatio: 0.022 }, // Gujarati
    { consRe: /[\u0B15-\u0B39\u0B5C-\u0B5F]/g, viramaRe: /\u0B4D/g, minCons: 45, minRatio: 0.022 }, // Odia
  ];
  for (const s of southScripts) {
    const consCount = (repaired.match(s.consRe) || []).length;
    if (consCount >= s.minCons) {
      const viramaCount = (repaired.match(s.viramaRe) || []).length;
      if (viramaCount / consCount < s.minRatio) {
        return true;
      }
    }
  }

  return false;
}

const RE_LEGACY_PRINT_PRESS_FONT =
  /\b(?:anu|priyanka|shree[-_\s]?lipi|shree[-_\s]?dev|shree[-_\s]?tel|shree[-_\s]?tam|shree[-_\s]?kan|shree[-_\s]?mal|kruti|chanakya|walkman|aps[-_\s]?c|dvb[-_\s]?tt|ml[-_\s]?tt|bamini|sree|eenadu|vaartha|sakshi|surabhi|hemant|tunga[-_\s]?legacy|sulekha|nandini|vanavil|latha[-_\s]?legacy|karthika[-_\s]?legacy|pagemaker|winsymbol|symbol|wingdings|webdings)\b/i;

/**
 * Checks whether a PDF font name belongs to a legacy non-Unicode Indian print-press / DTP font
 * (e.g. Anu Script, Priyanka, Shree-Lipi, Kruti Dev, Chanakya, Bamini, ML-TT, PageMaker PUA).
 */
export function isLegacyPrintPressFontName(fontName?: string): boolean {
  if (!fontName) return false;
  return RE_LEGACY_PRINT_PRESS_FONT.test(fontName);
}

/**
 * Strips Private Use Area (U+E000-U+F8FF), NULL, and Unicode replacement glyphs that
 * otherwise render as broken tofu boxes ("□□□") in Word, Excel, PowerPoint, and search output.
 */
export function stripCorruptPuaChars(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/[\u0000\uFFFD\uE000-\uF8FF]/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/**
 * Analyzes extracted PDF text (and optional font names) to determine whether a page uses
 * legacy print-press non-Unicode PUA encoding (such as Anu Script / Shree-Lipi / PageMaker).
 * When true, the embedded PDF text layer is visual symbol garbage and MUST be replaced via OCR.
 */
export function analyzeLegacyPrintPressText(
  rawText: string,
  fontNames?: string[],
): {
  isLegacyPrintPress: boolean;
  puaRatio: number;
  corruptChars: number;
  totalNonWs: number;
  legacyFontHit: boolean;
} {
  const nonWs = rawText.replace(/\s+/g, '');
  const totalNonWs = nonWs.length;
  let corruptChars = 0;
  for (let i = 0; i < nonWs.length; i++) {
    const cp = nonWs.charCodeAt(i);
    if (
      cp === 0x0000 ||
      cp === 0xfffd ||
      (cp >= 0xe000 && cp <= 0xf8ff) ||
      (cp >= 0x0001 && cp <= 0x0008) ||
      (cp >= 0x000e && cp <= 0x001f)
    ) {
      corruptChars++;
    }
  }
  const puaRatio = totalNonWs > 0 ? corruptChars / totalNonWs : 0;
  const legacyFontHit = Boolean(
    fontNames && fontNames.some((fn) => isLegacyPrintPressFontName(fn)),
  );
  const hasValidIndicUnicode = /[\u0900-\u0D7F]/.test(rawText);
  const isLegacyPrintPress =
    (totalNonWs >= 6 && puaRatio >= 0.15) ||
    (corruptChars >= 12 && puaRatio >= 0.08) ||
    (legacyFontHit && corruptChars >= 3) ||
    (legacyFontHit && totalNonWs >= 12 && !hasValidIndicUnicode);

  return {
    isLegacyPrintPress,
    puaRatio,
    corruptChars,
    totalNonWs,
    legacyFontHit,
  };
}

/**
 * Repairs split/misordered Indic vowel signs, anusvara/visarga marks, subscript consonants (ottu/vattu),
 * and conjuncts while preserving legitimate word boundaries and multi-script formatting.
 */
export function normalizeIndicText(input: string): string {
  if (!input) return input;
  let out = input.replace(/[\u0000\uFEFF\u00AD\u200B]/g, '');

  // Fast exit if no Indic or combining characters exist
  if (!RE_HAS_INDIC_OR_COMBINING.test(out)) {
    return out;
  }

  // 1. Remove stray spaces / ZWNJ inserted right before any Indic dependent vowel sign / combining mark.
  // Repeat up to 3 times in case multiple marks had separators between them (e.g. "క ి ్ త" or "ह ि ं").
  for (let pass = 0; pass < 3; pass++) {
    const next = out
      .replace(RE_SPACE_BEFORE_INDIC_MARK, '$1$2')
      .replace(RE_SPACE_BEFORE_UNICODE_MARK, '$1$2');
    if (next === out) break;
    out = next;
  }

  // 2. Collapse accidental double viramas produced by duplicate PDF glyph runs
  out = out
    .replace(/\u0C4D{2,}/g, '\u0C4D')
    .replace(/\u0CCD{2,}/g, '\u0CCD')
    .replace(/\u094D{2,}/g, '\u094D')
    .replace(/\u0D4D{2,}/g, '\u0D4D')
    .replace(/\u09CD{2,}/g, '\u09CD')
    .replace(/\u0ACD{2,}/g, '\u0ACD')
    .replace(/\u0B4D{2,}/g, '\u0B4D')
    .replace(/\u0A4D{2,}/g, '\u0A4D');

  // 3. Reorder visually-left pre-base vowel signs emitted before their consonant in PDFs
  out = out
    .replace(RE_DEVANAGARI_PREBASE_I, '$1$2\u093F')
    .replace(RE_GUJARATI_PREBASE_I, '$1$2\u0ABF')
    .replace(RE_GURMUKHI_PREBASE_I, '$1$2\u0A3F')
    .replace(RE_BENGALI_PREBASE_SPLIT_O, '$1$2\u09CB')
    .replace(RE_BENGALI_PREBASE_SPLIT_AU, '$1$2\u09CC')
    .replace(RE_BENGALI_PREBASE_SINGLE, '$1$3$2')
    .replace(RE_ODIA_PREBASE_SPLIT_O, '$1$2\u0B4B')
    .replace(RE_ODIA_PREBASE_SPLIT_AU, '$1$2\u0B4C')
    .replace(RE_ODIA_PREBASE_SINGLE, '$1$2\u0B47')
    .replace(RE_TAMIL_PREBASE_SPLIT_O, '$1$2\u0BCA')
    .replace(RE_TAMIL_PREBASE_SPLIT_OO, '$1$2\u0BCB')
    .replace(RE_TAMIL_PREBASE_SPLIT_AU, '$1$2\u0BCC')
    .replace(RE_TAMIL_PREBASE_SINGLE, '$1$3$2')
    .replace(RE_MALAYALAM_PREBASE_SPLIT_O, '$1$2\u0D4A')
    .replace(RE_MALAYALAM_PREBASE_SPLIT_OO, '$1$2\u0D4B')
    .replace(RE_MALAYALAM_PREBASE_SPLIT_AU, '$1$2\u0D4C')
    .replace(RE_MALAYALAM_PREBASE_SINGLE, '$1$3$2')
    .replace(RE_TELUGU_ORPHAN_PREBASE_E, '$1$3$2')
    .replace(RE_KANNADA_ORPHAN_PREBASE_E, '$1$3$2');

  // 4. Rejoin broken conjuncts split by a space right after non-Tamil virama/halant
  out = out
    .replace(RE_DEVANAGARI_BROKEN_CONJUNCT, '$1')
    .replace(RE_TELUGU_BROKEN_CONJUNCT, '$1')
    .replace(RE_KANNADA_BROKEN_CONJUNCT, '$1')
    .replace(RE_MALAYALAM_BROKEN_CONJUNCT, '$1')
    .replace(RE_BENGALI_BROKEN_CONJUNCT, '$1')
    .replace(RE_GUJARATI_BROKEN_CONJUNCT, '$1')
    .replace(RE_GURMUKHI_BROKEN_CONJUNCT, '$1')
    .replace(RE_ODIA_BROKEN_CONJUNCT, '$1');

  // 5. Reorder visual-order Matra/Anusvara BEFORE Subscript/Conjunct (e.g. Telugu "కి్త" -> "క్తి", "సీ్త్ర" -> "స్త్రీ")
  // Repeat up to 3 times to resolve multi-consonant conjuncts (e.g. C1 + V + Virama + C2 + Virama + C3)
  for (let pass = 0; pass < 3; pass++) {
    const next = out
      .replace(RE_TELUGU_MATRA_BEFORE_SUBSCRIPT, '$1$3$2')
      .replace(RE_KANNADA_MATRA_BEFORE_SUBSCRIPT, '$1$3$2')
      .replace(RE_MALAYALAM_MATRA_BEFORE_SUBSCRIPT, '$1$3$2')
      .replace(RE_DEVANAGARI_MATRA_BEFORE_SUBSCRIPT, '$1$3$2')
      .replace(RE_BENGALI_MATRA_BEFORE_SUBSCRIPT, '$1$3$2')
      .replace(RE_GUJARATI_MATRA_BEFORE_SUBSCRIPT, '$1$3$2')
      .replace(RE_ODIA_MATRA_BEFORE_SUBSCRIPT, '$1$3$2')
      .replace(RE_GURMUKHI_MATRA_BEFORE_SUBSCRIPT, '$1$3$2');
    if (next === out) break;
    out = next;
  }

  // 6. Compose split two-part vowel signs across Telugu, Kannada, Tamil, Malayalam, Bengali, Odia, Devanagari
  out = out
    // Telugu split vowels (including ె + ా -> ొ and length-mark combinations)
    .replace(/\u0C46\u0C55/g, '\u0C47') // ె + length mark -> ే
    .replace(/\u0C46\u0C56/g, '\u0C48') // ె + ai length mark -> ై
    .replace(/\u0C4A\u0C55/g, '\u0C4B') // ొ + length mark -> ో
    .replace(/\u0C46\u0C3E/g, '\u0C4A') // ె + ా -> ొ
    .replace(/\u0C4A\u0C3E/g, '\u0C4B') // ొ + ా -> ో
    // Kannada split vowels
    .replace(/\u0CBF\u0CD5/g, '\u0CC0') // ಿ + length mark -> ೀ
    .replace(/\u0CC6\u0CD5/g, '\u0CC7') // ೆ + length mark -> ೇ
    .replace(/\u0CC6\u0CD6/g, '\u0CC8') // ೆ + ai length mark -> ೈ
    .replace(/\u0CC6\u0CC2/g, '\u0CCA') // ೆ + ೂ -> ೊ
    .replace(/\u0CCA\u0CD5/g, '\u0CCB') // ೊ + length mark -> ೋ
    // Tamil split vowels
    .replace(/\u0BC6\u0BBE/g, '\u0BCA') // ெ + ா -> ொ
    .replace(/\u0BC7\u0BBE/g, '\u0BCB') // ே + ா -> ோ
    .replace(/\u0BC6\u0BD7/g, '\u0BCC') // ெ + ௗ -> ௌ
    // Malayalam split vowels
    .replace(/\u0D46\u0D3E/g, '\u0D4A') // െ + ാ -> ൊ
    .replace(/\u0D47\u0D3E/g, '\u0D4B') // േ + ാ -> ോ
    .replace(/\u0D46\u0D57/g, '\u0D4C') // െ + ൗ -> ൌ
    // Bengali split vowels
    .replace(/\u09C7\u09BE/g, '\u09CB') // ে + া -> ো
    .replace(/\u09C7\u09D7/g, '\u09CC') // ে + ৗ -> ৌ
    // Odia split vowels
    .replace(/\u0B47\u0B3E/g, '\u0B4B') // େ + ା -> ୋ
    .replace(/\u0B47\u0B57/g, '\u0B4C') // େ + ୗ -> ୌ
    .replace(/\u0B47\u0B56/g, '\u0B48') // େ + ୖ -> ୈ
    // Devanagari split vowels
    .replace(/\u093E\u0947/g, '\u094B') // ा + े -> ो
    .replace(/\u093E\u0948/g, '\u094C') // ा + ै -> ौ
    .replace(/\u0905\u093E/g, '\u0906') // अ + ा -> आ
    .replace(/\u0905\u094B/g, '\u0913') // अ + ो -> ओ
    .replace(/\u0905\u094C/g, '\u0914') // अ + ौ -> औ
    .replace(/\u090F\u0947/g, '\u0910'); // ए + े -> ऐ

  // 6b. Re-run Matra-before-Subscript reordering after two-part vowel composition so newly composed
  // vowels (e.g. Telugu ొ/ో/ై, Kannada ೊ/ೋ/ೈ) preceding a subscript move to canonical post-conjunct position
  out = out
    .replace(RE_TELUGU_MATRA_BEFORE_SUBSCRIPT, '$1$3$2')
    .replace(RE_KANNADA_MATRA_BEFORE_SUBSCRIPT, '$1$3$2')
    .replace(RE_MALAYALAM_MATRA_BEFORE_SUBSCRIPT, '$1$3$2')
    .replace(RE_DEVANAGARI_MATRA_BEFORE_SUBSCRIPT, '$1$3$2')
    .replace(RE_BENGALI_MATRA_BEFORE_SUBSCRIPT, '$1$3$2')
    .replace(RE_GUJARATI_MATRA_BEFORE_SUBSCRIPT, '$1$3$2')
    .replace(RE_ODIA_MATRA_BEFORE_SUBSCRIPT, '$1$3$2')
    .replace(RE_GURMUKHI_MATRA_BEFORE_SUBSCRIPT, '$1$3$2');

  // 7. Repair Devanagari word splits right after short-i + anusvara (e.g. "हिं दी" -> "हिंदी")
  out = out.replace(/(\u0939\u093F\u0902)[ \t\u00A0]+(\u0926\u0940)/g, '$1$2');

  // 8. Repair glued Hindi postpositions when PDF font metrics swallowed the space ("मेंबात", "करनेके")
  out = out
    .replace(RE_HINDI_GLUED_MEIN_BEFORE, '$1 $2')
    .replace(RE_HINDI_GLUED_MEIN_AFTER, '$1 ')
    .replace(RE_HINDI_GLUED_KE_AFTER_NE, '$1 $2');

  // 9. Standard Unicode NFC normalization
  return out.normalize('NFC');
}

/**
 * Prepares Indic & multilingual text specifically for Speech Synthesis (Gemini AI TTS,
 * Browser SpeechSynthesis, Native OS TTS, and Offline WASM eSpeak-NG) so that
 * consonant conjuncts, subscript consonants (ottu/vattu), and secondary consonant signs
 * are ALWAYS pronounced accurately instead of being dropped or split.
 */
export function prepareIndicTextForSpeech(input: string): string {
  if (!input) return '';
  let out = normalizeIndicText(input);
  if (!RE_HAS_INDIC_OR_COMBINING.test(out)) return out;

  // Strip stray ZWNJ / ZWJ sitting INSIDE a consonant-virama-consonant conjunct cluster,
  // which causes eSpeak-NG and OS TTS engines to drop the subscript/secondary consonant!
  // (Preserves Malayalam word-final chillu \u0D4D\u200D when NOT followed by another Malayalam consonant.)
  out = out
    .replace(/([\u0C4D\u0CCD\u094D\u09CD\u0ACD\u0B4D\u0A4D])[\u200C\u200D]+(?=[\u0915-\u0D39\u0C58-\u0C5A])/g, '$1')
    .replace(/(\u0D4D)[\u200C]+(?=[\u0D15-\u0D39])/g, '$1')
    // Remove stray directionality/format marks inside Indic words
    .replace(/[\u200E\u200F\u2060]/g, '')
    // Convert Telugu archaic ౘ/ౙ only if followed by standard marks? No, keep native Unicode, just NFC!
    .normalize('NFC');

  return out;
}

/**
 * Joins two text fragments (e.g. from adjacent PDF runs or wrapped lines) without
 * breaking Indic combining marks or non-Tamil conjuncts.
 */
export function joinIndicFragments(left: string, right: string, insertSpace: boolean): string {
  if (!left) return right;
  if (!right) return left;
  if (startsWithIndicDependentMark(right) || endsWithNonTamilVirama(left)) {
    return `${left.replace(/[ \t]+$/, '')}${right.replace(/^[ \t]+/, '')}`;
  }
  if (!insertSpace || /\s$/.test(left) || /^\s/.test(right)) {
    return `${left}${right}`;
  }
  return `${left} ${right}`;
}
