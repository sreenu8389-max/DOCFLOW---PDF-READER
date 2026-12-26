import type { PDFDocument, PDFFont } from 'pdf-lib';
import * as fontkit from 'fontkit';

export type IndicAcroFontChoice =
  | 'auto'
  | 'te'
  | 'hi'
  | 'ta'
  | 'kn'
  | 'ml'
  | 'bn'
  | 'gu'
  | 'none';

export interface IndicAcroFontOption {
  id: IndicAcroFontChoice;
  label: string;
  fontName: string;
  localUrl?: string;
  cdnUrl?: string;
}

/**
 * Full Latin (A-Z, a-z, 0-9, punctuation, ₹) + Indic TrueType fonts (static, non-variable, SIL OFL).
 * Telugu (Hind Guntur) and Hindi/Marathi (Hind) are bundled locally in /public/fonts/ for 100% offline use;
 * additional Indian scripts are fetched on-demand with in-memory & browser Cache API caching.
 */
export const INDIC_ACRO_FONT_OPTIONS: IndicAcroFontOption[] = [
  { id: 'auto', label: 'Auto-Detect Indic / English', fontName: '' },
  {
    id: 'te',
    label: 'Telugu + English (తెలుగు · Hind Guntur)',
    fontName: 'HindGuntur-Regular',
    localUrl: '/fonts/HindGuntur-Regular.ttf',
    cdnUrl:
      'https://raw.githubusercontent.com/google/fonts/main/ofl/hindguntur/HindGuntur-Regular.ttf',
  },
  {
    id: 'hi',
    label: 'Hindi / Marathi + English (हिन्दी · Hind)',
    fontName: 'Hind-Regular',
    localUrl: '/fonts/Hind-Regular.ttf',
    cdnUrl: 'https://raw.githubusercontent.com/google/fonts/main/ofl/hind/Hind-Regular.ttf',
  },
  {
    id: 'ta',
    label: 'Tamil + English (தமிழ் · Hind Madurai)',
    fontName: 'HindMadurai-Regular',
    cdnUrl:
      'https://raw.githubusercontent.com/google/fonts/main/ofl/hindmadurai/HindMadurai-Regular.ttf',
  },
  {
    id: 'kn',
    label: 'Kannada + English (ಕನ್ನಡ · Hubballi)',
    fontName: 'Hubballi-Regular',
    cdnUrl:
      'https://raw.githubusercontent.com/google/fonts/main/ofl/hubballi/Hubballi-Regular.ttf',
  },
  {
    id: 'ml',
    label: 'Malayalam + English (മലയാളം · Gayathri)',
    fontName: 'Gayathri-Regular',
    cdnUrl:
      'https://raw.githubusercontent.com/google/fonts/main/ofl/gayathri/Gayathri-Regular.ttf',
  },
  {
    id: 'bn',
    label: 'Bengali + English (বাংলা · Hind Siliguri)',
    fontName: 'HindSiliguri-Regular',
    cdnUrl:
      'https://raw.githubusercontent.com/google/fonts/main/ofl/hindsiliguri/HindSiliguri-Regular.ttf',
  },
  {
    id: 'gu',
    label: 'Gujarati + English (ગુજરાતી · Hind Vadodara)',
    fontName: 'HindVadodara-Regular',
    cdnUrl:
      'https://raw.githubusercontent.com/google/fonts/main/ofl/hindvadodara/HindVadodara-Regular.ttf',
  },
  { id: 'none', label: 'Standard Latin Only (Helvetica/Times)', fontName: '' },
];

const fontBytesCache = new Map<IndicAcroFontChoice, Uint8Array>();

/**
 * Detects the dominant Indic script present in a block of text (Unicode range OR explicit language mention
 * such as "Write in Telugu" / "Write in Hindi" on exam papers).
 */
export function detectIndicScriptInText(text: string): Exclude<IndicAcroFontChoice, 'auto' | 'none'> | null {
  if (!text) return null;
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn';
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml';
  if (/[\u0980-\u09FF]/.test(text)) return 'bn';
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu';

  // Fallback: detect explicit language instruction inside English exam papers (e.g. "Write in Telugu")
  if (/\btelugu\b/i.test(text)) return 'te';
  if (/\b(?:hindi|marathi|devanagari|sanskrit)\b/i.test(text)) return 'hi';
  if (/\btamil\b/i.test(text)) return 'ta';
  if (/\bkannada\b/i.test(text)) return 'kn';
  if (/\bmalayalam\b/i.test(text)) return 'ml';
  if (/\b(?:bengali|bangla)\b/i.test(text)) return 'bn';
  if (/\bgujarati\b/i.test(text)) return 'gu';

  return null;
}

/**
 * Loads full static TTF font bytes for the given Indic script choice.
 * Works seamlessly in Browser (local /fonts/ + Cache API + CDN), Electron file:// / relative paths,
 * and Node.js (reads public/fonts/ directly for tests & SSR).
 */
export async function loadIndicAcroFontBytes(
  script: Exclude<IndicAcroFontChoice, 'auto' | 'none'>,
): Promise<Uint8Array | null> {
  const cached = fontBytesCache.get(script);
  if (cached && cached.byteLength > 10000) return cached;

  const opt = INDIC_ACRO_FONT_OPTIONS.find((o) => o.id === script);
  if (!opt) return null;

  // 1. Node.js runtime fallback (for automated tests)
  if (typeof window === 'undefined' && opt.localUrl) {
    try {
      const fsMod = await import(/* @vite-ignore */ 'node:fs');
      const pathMod = await import(/* @vite-ignore */ 'node:path');
      const rel = opt.localUrl.replace(/^\//, '');
      const fullPath = pathMod.resolve(process.cwd(), 'public', rel);
      if (fsMod.existsSync(fullPath)) {
        const buf = fsMod.readFileSync(fullPath);
        const bytes = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
        if (bytes.byteLength > 10000) {
          fontBytesCache.set(script, bytes);
          return bytes;
        }
      }
    } catch {
      // Fall through to fetch
    }
  }

  // 2. Browser / Electron relative & root URLs (bundled offline in public/fonts/)
  const urlsToTry: string[] = [];
  if (opt.localUrl) {
    // Support both web root (`/fonts/...`) and Electron/Capacitor relative (`./fonts/...`)
    urlsToTry.push(opt.localUrl);
    urlsToTry.push(`.${opt.localUrl}`);
  }
  if (opt.cdnUrl) {
    urlsToTry.push(opt.cdnUrl);
  }

  for (const url of urlsToTry) {
    try {
      const resp = await fetch(url, { cache: 'force-cache' });
      if (!resp.ok) continue;
      const arrBuf = await resp.arrayBuffer();
      const bytes = new Uint8Array(arrBuf);
      // Verify TrueType / OpenType magic header (0x00010000 or 'OTTO') to avoid caching HTML 404 pages
      if (
        bytes.byteLength > 10000 &&
        ((bytes[0] === 0x00 && bytes[1] === 0x01 && bytes[2] === 0x00 && bytes[3] === 0x00) ||
          (bytes[0] === 0x4f && bytes[1] === 0x54 && bytes[2] === 0x54 && bytes[3] === 0x4f))
      ) {
        fontBytesCache.set(script, bytes);
        return bytes;
      }
    } catch {
      // Try next URL
    }
  }

  return null;
}

/**
 * Registers fontkit 3.x on a PDFDocument and embeds a FULL (non-subsetted) Latin + Indic TrueType CIDFont
 * so Adobe Acrobat Reader, Foxit, Chrome, Edge, and Preview can render AND accept live typed Indic
 * characters (Telugu, Hindi, Tamil, etc.) cleanly without turning them into dots (••••).
 */
export async function embedIndicAcroFont(
  pdfDoc: PDFDocument,
  script: Exclude<IndicAcroFontChoice, 'auto' | 'none'>,
): Promise<PDFFont | null> {
  const bytes = await loadIndicAcroFontBytes(script);
  if (!bytes) return null;
  try {
    pdfDoc.registerFontkit(fontkit as unknown as Parameters<PDFDocument['registerFontkit']>[0]);
    const embedded = await pdfDoc.embedFont(bytes, { subset: false });
    return embedded;
  } catch {
    return null;
  }
}
