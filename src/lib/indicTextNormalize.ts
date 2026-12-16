/**
 * Unicode Indic Text Normalization & Repair Engine
 *
 * Fixes vowel/consonant combining corruption introduced by PDF text layers and OCR
 * across Telugu, Hindi (Devanagari), Tamil, Kannada, Malayalam, Bengali, and Gujarati:
 * - Removes stray spaces inserted before dependent vowel signs (matras), anusvara,
 *   visarga, chandrabindu, nukta, virama/halant, and Unicode combining marks
 *   (e.g. "మాట్లాడ ేందుకు" -> "మాట్లాడేందుకు", "ह िंदी" -> "हिंदी")
 * - Reorders visually-left pre-base matras emitted before their base consonant in PDFs
 *   (Devanagari short-i "ि", Tamil "ெ", "ே", "ை") and merges split two-part vowel signs
 * - Rejoins broken non-Tamil conjuncts split after virama/halant ("క్ ష్" -> "క్ష్", "क् ष" -> "क्ष")
 * - Preserves Tamil word-final pulli ("தமிழில் பேச") and valid word boundaries
 */

// Dependent vowel signs, combining signs, anusvara, visarga, chandrabindu, nukta, virama/halant
const INDIC_DEPENDENT_MARK_CLASS =
  '\\u0900-\\u0903\\u093A-\\u094F\\u0951-\\u0957\\u0962-\\u0963' + // Devanagari (Hindi/Marathi)
  '\\u0981-\\u0983\\u09BC\\u09BE-\\u09CD\\u09D7\\u09E2-\\u09E3' + // Bengali
  '\\u0A01-\\u0A03\\u0A3C\\u0A3E-\\u0A4D\\u0A51\\u0A70-\\u0A71' + // Gurmukhi
  '\\u0A81-\\u0A83\\u0ABC\\u0ABE-\\u0ACD\\u0AE2-\\u0AE3' + // Gujarati
  '\\u0B01-\\u0B03\\u0B3C\\u0B3E-\\u0B4D\\u0B56-\\u0B57' + // Oriya
  '\\u0B82\\u0BBE-\\u0BCD\\u0BD7' + // Tamil
  '\\u0C00-\\u0C04\\u0C3C\\u0C3E-\\u0C4D\\u0C55-\\u0C56\\u0C62-\\u0C63' + // Telugu
  '\\u0C80-\\u0C83\\u0CBC\\u0CBE-\\u0CCD\\u0CD5-\\u0CD6\\u0CE2-\\u0CE3' + // Kannada
  '\\u0D00-\\u0D03\\u0D3B-\\u0D3C\\u0D3E-\\u0D4D\\u0D57\\u0D62-\\u0D63'; // Malayalam

const INDIC_BASE_OR_MARK_CLASS =
  '\\u0900-\\u097F\\u0980-\\u09FF\\u0A00-\\u0A7F\\u0A80-\\u0AFF\\u0B00-\\u0B7F\\u0B80-\\u0BFF\\u0C00-\\u0C7F\\u0C80-\\u0CFF\\u0D00-\\u0D7F';

const RE_STARTS_WITH_DEPENDENT_MARK = new RegExp(`^[${INDIC_DEPENDENT_MARK_CLASS}]`);
const RE_HAS_INDIC_OR_COMBINING = new RegExp(`[${INDIC_BASE_OR_MARK_CLASS}]|\\p{M}`, 'u');
const RE_SPACE_BEFORE_INDIC_MARK = new RegExp(
  `([${INDIC_BASE_OR_MARK_CLASS}])[ \\t\\u00A0\\u200B]+([${INDIC_DEPENDENT_MARK_CLASS}])`,
  'g',
);
const RE_SPACE_BEFORE_UNICODE_MARK = /(\p{L})[ \t\u00A0\u200B]+(\p{M})/gu;

// Non-Tamil virama/halant followed by stray space + same-script consonant (broken conjuncts)
const RE_DEVANAGARI_BROKEN_CONJUNCT = /([\u0915-\u0939\u0958-\u095F]\u093C?\u094D)[ \t\u00A0]+(?=[\u0915-\u0939\u0958-\u095F])/g;
const RE_TELUGU_BROKEN_CONJUNCT = /([\u0C15-\u0C39]\u0C4D)[ \t\u00A0]+(?=[\u0C15-\u0C39])/g;
const RE_KANNADA_BROKEN_CONJUNCT = /([\u0C95-\u0CB9]\u0CCD)[ \t\u00A0]+(?=[\u0C95-\u0CB9])/g;
const RE_MALAYALAM_BROKEN_CONJUNCT = /([\u0D15-\u0D39]\u0D4D)[ \t\u00A0]+(?=[\u0D15-\u0D39])/g;
const RE_BENGALI_BROKEN_CONJUNCT = /([\u0995-\u09B9]\u09CD)[ \t\u00A0]+(?=[\u0995-\u09B9])/g;
const RE_GUJARATI_BROKEN_CONJUNCT = /([\u0A95-\u0AB9]\u0ACD)[ \t\u00A0]+(?=[\u0A95-\u0AB9])/g;

// Visually-left Devanagari short-i (ि U+093F) placed BEFORE its consonant/conjunct
const RE_DEVANAGARI_PREBASE_I =
  /(^|[\s([{"'“‘.,;:!?।॥\u093E-\u094F\u0901-\u09030-9-])\u093F[ \t\u00A0]*([\u0915-\u0939\u0958-\u095F]\u093C?(?:\u094D[\u0915-\u0939\u0958-\u095F]\u093C?)*)/g;

// Visually-left Tamil pre-base two-part vowel signs: ெ + C + ா -> Cொ, ே + C + ா -> Cோ, ெ + C + ௗ -> Cௌ
const RE_TAMIL_PREBASE_SPLIT_O =
  /(^|[\s([{"'“‘.,;:!?0-9-\u0BBE-\u0BCD\u0B82])\u0BC6[ \t\u00A0]*([\u0B95-\u0BB9])[ \t\u00A0]*\u0BBE/g;
const RE_TAMIL_PREBASE_SPLIT_OO =
  /(^|[\s([{"'“‘.,;:!?0-9-\u0BBE-\u0BCD\u0B82])\u0BC7[ \t\u00A0]*([\u0B95-\u0BB9])[ \t\u00A0]*\u0BBE/g;
const RE_TAMIL_PREBASE_SPLIT_AU =
  /(^|[\s([{"'“‘.,;:!?0-9-\u0BBE-\u0BCD\u0B82])\u0BC6[ \t\u00A0]*([\u0B95-\u0BB9])[ \t\u00A0]*\u0BD7/g;
// Visually-left Tamil single pre-base vowel signs: ெ / ே / ை before consonant
const RE_TAMIL_PREBASE_SINGLE =
  /(^|[\s([{"'“‘.,;:!?0-9-\u0BBE-\u0BCD\u0B82])([\u0BC6\u0BC7\u0BC8])[ \t\u00A0]*([\u0B95-\u0BB9])/g;

// Non-Tamil virama endings (used during PDF glyph-run joining)
const RE_ENDS_WITH_NON_TAMIL_VIRAMA = /[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0C4D\u0CCD\u0D4D]$/;

// Common Hindi postpositions/auxiliaries that occasionally get glued to a preceding vowel/anusvara
// when a PDF omits narrow spaces after matras (e.g. "मेंबात" -> "में बात", "करनेके" -> "करने के")
const RE_HINDI_GLUED_MEIN_AFTER = /(\u092E\u0947\u0902)(?=[\u0905-\u0939][\u0901-\u0963])/g;
const RE_HINDI_GLUED_MEIN_BEFORE = /([\u0915-\u0939][\u093E-\u094C\u0901-\u0903])(\u092E\u0947\u0902)(?=[\s.,;:!?।॥]|$)/g;
const RE_HINDI_GLUED_KE_AFTER_NE = /([\u0915-\u0939]\u0928\u0947)(\u0915[\u0947\u093E\u0940])(?=[\s.,;:!?।॥]|$)/g;

export function startsWithIndicDependentMark(str: string): boolean {
  if (!str) return false;
  return RE_STARTS_WITH_DEPENDENT_MARK.test(str) || /^\p{M}/u.test(str);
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
 * or broken non-Tamil virama conjuncts).
 */
export function hasBrokenIndicCombining(text: string): boolean {
  if (!text) return false;
  RE_SPACE_BEFORE_INDIC_MARK.lastIndex = 0;
  if (RE_SPACE_BEFORE_INDIC_MARK.test(text)) return true;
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
 * U+E000-U+F8FF, or isolated/leading dependent Indic vowel signs that lost their base consonant).
 */
export function hasCorruptedPdfUnicode(raw: string): boolean {
  if (!raw) return false;
  if (/[\u0000\uFFFD\uE000-\uF8FF]/.test(raw)) return true;
  // Detect isolated dependent vowel sign standing alone after whitespace (e.g. " ी" or " ే" where base consonant was dropped)
  if (/(?:^|\s)[\u093E\u0940-\u094C\u09BE\u09C0-\u09CC\u0ABE\u0AC0-\u0ACC\u0BBE\u0BC0-\u0BC2\u0C3E-\u0C4C\u0CBE-\u0CCC\u0D3E-\u0D4C](?=\s|$)/.test(raw)) {
    return true;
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
  // Treat as legacy print-press page when >= 15% of characters are PUA/corrupt
  // (typical PageMaker/Anu Script pages are 90-99% PUA), when a known legacy font
  // is present alongside any PUA corruption, or when a known legacy Indian DTP font
  // emits non-Indic ASCII-remapped characters.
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
 * Repairs split/misordered Indic vowel signs, anusvara/visarga marks, and conjuncts
 * while preserving legitimate word boundaries and multi-script formatting.
 */
export function normalizeIndicText(input: string): string {
  if (!input) return input;
  let out = input.replace(/[\u0000\uFEFF\u00AD]/g, '');

  // Fast exit if no Indic or combining characters exist
  if (!RE_HAS_INDIC_OR_COMBINING.test(out)) {
    return out;
  }

  // 1. Reorder visually-left pre-base vowel signs emitted before their consonant in PDFs
  out = out.replace(RE_DEVANAGARI_PREBASE_I, '$1$2\u093F');
  out = out.replace(RE_TAMIL_PREBASE_SPLIT_O, '$1$2\u0BCA');
  out = out.replace(RE_TAMIL_PREBASE_SPLIT_OO, '$1$2\u0BCB');
  out = out.replace(RE_TAMIL_PREBASE_SPLIT_AU, '$1$2\u0BCC');
  out = out.replace(RE_TAMIL_PREBASE_SINGLE, '$1$3$2');

  // 2. Remove stray spaces inserted before any Indic dependent vowel sign / combining mark.
  // Repeat twice in case multiple marks had spaces between them (e.g. "ह ि ं").
  for (let pass = 0; pass < 3; pass++) {
    const next = out
      .replace(RE_SPACE_BEFORE_INDIC_MARK, '$1$2')
      .replace(RE_SPACE_BEFORE_UNICODE_MARK, '$1$2');
    if (next === out) break;
    out = next;
  }

  // 3. Compose split two-part vowel signs across Telugu, Tamil, Devanagari
  out = out
    // Telugu split vowels
    .replace(/\u0C46\u0C55/g, '\u0C47') // ె + length mark -> ే
    .replace(/\u0C46\u0C56/g, '\u0C48') // ె + ai length mark -> ై
    .replace(/\u0C4A\u0C55/g, '\u0C4B') // ొ + length mark -> ో
    // Tamil split vowels
    .replace(/\u0BC6\u0BBE/g, '\u0BCA') // ெ + ா -> ொ
    .replace(/\u0BC7\u0BBE/g, '\u0BCB') // ே + ா -> ோ
    .replace(/\u0BC6\u0BD7/g, '\u0BCC') // ெ + ௗ -> ௌ
    // Devanagari split vowels
    .replace(/\u093E\u0947/g, '\u094B') // ा + े -> ो
    .replace(/\u093E\u0948/g, '\u094C') // ा + ै -> ौ
    .replace(/\u0905\u093E/g, '\u0906') // अ + ा -> आ
    .replace(/\u0905\u094B/g, '\u0913') // अ + ो -> ओ
    .replace(/\u0905\u094C/g, '\u0914') // अ + ौ -> औ
    .replace(/\u090F\u0947/g, '\u0910'); // ए + े -> ऐ

  // 4. Rejoin broken conjuncts split by a space right after non-Tamil virama/halant
  out = out
    .replace(RE_DEVANAGARI_BROKEN_CONJUNCT, '$1')
    .replace(RE_TELUGU_BROKEN_CONJUNCT, '$1')
    .replace(RE_KANNADA_BROKEN_CONJUNCT, '$1')
    .replace(RE_MALAYALAM_BROKEN_CONJUNCT, '$1')
    .replace(RE_BENGALI_BROKEN_CONJUNCT, '$1')
    .replace(RE_GUJARATI_BROKEN_CONJUNCT, '$1');

  // 5. Repair Devanagari word splits right after short-i + anusvara (e.g. "हिं दी" -> "हिंदी")
  // Note: "हिं" is not a standalone Hindi word; when followed by "दी" it is always "हिंदी".
  out = out.replace(/(\u0939\u093F\u0902)[ \t\u00A0]+(\u0926\u0940)/g, '$1$2');

  // 6. Repair glued Hindi postpositions when PDF font metrics swallowed the space ("मेंबात", "दीमें", "करनेके")
  out = out
    .replace(RE_HINDI_GLUED_MEIN_BEFORE, '$1 $2')
    .replace(RE_HINDI_GLUED_MEIN_AFTER, '$1 ')
    .replace(RE_HINDI_GLUED_KE_AFTER_NE, '$1 $2');

  // 7. Standard Unicode NFC normalization
  return out.normalize('NFC');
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
