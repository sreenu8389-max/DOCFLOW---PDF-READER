import type { PDFDocumentProxy } from 'pdfjs-dist';
import { formatFileSizeMb } from './pdfBrowserCapabilities';

export interface PdfPreflightIssue {
  severity: 'info' | 'warning' | 'critical';
  code:
    | 'DYNAMIC_XFA'
    | 'STATIC_XFA'
    | 'DRM_PROTECTED'
    | 'UNEMBEDDED_FONTS'
    | 'CMYK_PRINT'
    | 'LARGE_FILE'
    | 'ENCRYPTED'
    | 'PDFA_COMPLIANT';
  title: string;
  detail: string;
}

export interface PdfPreflightReport {
  pdfVersion: string;
  fileSizeBytes: number;
  fileSizeLabel: string;
  pageCount: number;
  pageSizeSummary: string;
  isLinearized: boolean;
  isEncrypted: boolean;
  encryptionLabel: string;
  hasXfa: boolean;
  isPureXfa: boolean;
  drmVendor: string | null;
  pdfALevel: string | null;
  hasCmykColors: boolean;
  hasSpotOrOverprint: boolean;
  embeddedFonts: string[];
  unembeddedFonts: string[];
  memoryRisk: 'optimal' | 'moderate' | 'heavy';
  issues: PdfPreflightIssue[];
}

function decodeLatinSlice(bytes: Uint8Array, maxBytes = 4_000_000): string {
  const len = Math.min(bytes.byteLength, maxBytes);
  const chunk = 65536;
  const parts: string[] = [];
  for (let i = 0; i < len; i += chunk) {
    const end = Math.min(len, i + chunk);
    let s = '';
    for (let j = i; j < end; j++) {
      const b = bytes[j];
      s += b >= 9 && b <= 126 ? String.fromCharCode(b) : ' ';
    }
    parts.push(s);
  }
  return parts.join('');
}

function normalizeFontName(raw: string): string {
  const cleaned = raw.replace(/^\/+/, '').replace(/#20/g, ' ').trim();
  // Strip subset tag like "ABCDEF+"
  return cleaned.replace(/^[A-Z]{6}\+/, '');
}

const STANDARD_14_PDF_FONTS = new Set([
  'Helvetica',
  'Helvetica-Bold',
  'Helvetica-Oblique',
  'Helvetica-BoldOblique',
  'Times-Roman',
  'Times-Bold',
  'Times-Italic',
  'Times-BoldItalic',
  'Courier',
  'Courier-Bold',
  'Courier-Oblique',
  'Courier-BoldOblique',
  'Symbol',
  'ZapfDingbats',
]);

function classifyPageDimensionsPt(wPt: number, hPt: number): string {
  const minD = Math.min(wPt, hPt);
  const maxD = Math.max(wPt, hPt);
  const approx = (a: number, b: number) => Math.abs(a - b) <= 14;
  if (approx(minD, 595) && approx(maxD, 842)) return wPt > hPt ? 'A4 Landscape' : 'A4 Portrait';
  if (approx(minD, 612) && approx(maxD, 792)) return wPt > hPt ? 'US Letter Landscape' : 'US Letter Portrait';
  if (approx(minD, 612) && approx(maxD, 1008)) return 'US Legal';
  if (approx(minD, 842) && approx(maxD, 1191)) return 'A3';
  if (approx(minD, 420) && approx(maxD, 595)) return 'A5';
  return `${Math.round(wPt / 72 * 25.4)}×${Math.round(hPt / 72 * 25.4)} mm`;
}

/**
 * Inspects a loaded PDF in-browser (zero server upload) for XFA forms, enterprise DRM,
 * unembedded fonts, CMYK/spot print profiles, PDF/A archival tags, and memory risk.
 */
export async function runPdfPreflight(
  bytes: Uint8Array,
  pdfDoc?: PDFDocumentProxy | null,
): Promise<PdfPreflightReport> {
  const issues: PdfPreflightIssue[] = [];
  const headText = decodeLatinSlice(bytes.subarray(0, Math.min(bytes.byteLength, 2048)), 2048);
  const versionMatch = headText.match(/%PDF-(\d+\.\d+)/);
  const pdfVersion = versionMatch ? versionMatch[1] : '1.4';
  const isLinearized = /\/Linearized\s+\d/.test(headText);

  // Sample beginning + end of PDF for fast scanning even on 60+ MB files
  let scanText = '';
  if (bytes.byteLength <= 3_500_000) {
    scanText = decodeLatinSlice(bytes, bytes.byteLength);
  } else {
    const startPart = decodeLatinSlice(bytes.subarray(0, 1_800_000), 1_800_000);
    const tailPart = decodeLatinSlice(
      bytes.subarray(Math.max(0, bytes.byteLength - 1_600_000)),
      1_600_000,
    );
    scanText = `${startPart}\n${tailPart}`;
  }

  // 1. Encryption & Enterprise DRM Detection
  const isEncrypted = /\/Encrypt\s+\d+\s+\d+\s+R|\/Encrypt\s*<</.test(scanText);
  let drmVendor: string | null = null;
  if (/\/FOPN_foweb|FileOpen/i.test(scanText)) {
    drmVendor = 'FileOpen PDF DRM';
  } else if (/\/Adobe\.APS|\/Adobe\.PubSec|LiveCycle/i.test(scanText)) {
    drmVendor = 'Adobe LiveCycle / Policy Server DRM';
  } else if (/\/RMS|\/Microsoft\.IRM/i.test(scanText)) {
    drmVendor = 'Microsoft Purview / RMS Protection';
  }

  let encryptionLabel = 'None (Unencrypted)';
  if (drmVendor) {
    encryptionLabel = drmVendor;
  } else if (isEncrypted) {
    if (/\/V\s*5/.test(scanText) || /\/AESV3/.test(scanText)) {
      encryptionLabel = 'AES-256 Standard Encryption';
    } else if (/\/V\s*4/.test(scanText) || /\/AESV2/.test(scanText)) {
      encryptionLabel = 'AES-128 Standard Encryption';
    } else {
      encryptionLabel = 'RC4 Password Encryption';
    }
  }

  // 2. Dynamic / Static XFA Form Detection
  const hasXfaInBytes = /\/XFA\s*(\[|\d+\s+\d+\s+R)/.test(scanText);
  const isPureXfa = Boolean((pdfDoc as unknown as { isPureXfa?: boolean } | null)?.isPureXfa);
  const hasXfa = isPureXfa || hasXfaInBytes;

  // 3. PDF/A Archival Compliance Check
  let pdfALevel: string | null = null;
  const pdfaPart = scanText.match(/pdfaid:part[=>\s"']+([1-4])/i);
  const pdfaConf = scanText.match(/pdfaid:conformance[=>\s"']+([ABU])/i);
  if (pdfaPart) {
    pdfALevel = `PDF/A-${pdfaPart[1]}${(pdfaConf?.[1] || 'b').toLowerCase()}`;
  }

  // 4. Print Production CMYK / Spot Color / Overprint Check
  const hasCmykColors =
    /\/DeviceCMYK/.test(scanText) ||
    /\/N\s+4\b[\s\S]{0,120}\/ICCBased/.test(scanText) ||
    /\/Alternate\s*\/DeviceCMYK/.test(scanText);
  const hasSpotOrOverprint =
    /\/Separation\s*\//.test(scanText) ||
    /\/DeviceN\s*\[/.test(scanText) ||
    /\/OP\s+true\b|\/op\s+true\b/.test(scanText);

  // 5. Font Embedding Audit
  const embeddedSet = new Set<string>();
  const unembeddedSet = new Set<string>();

  const fontDescRegex = /\/Type\s*\/FontDescriptor\b([\s\S]{0,750}?)>>/g;
  let fdMatch: RegExpExecArray | null;
  while ((fdMatch = fontDescRegex.exec(scanText)) !== null) {
    const body = fdMatch[1];
    const nameM = body.match(/\/FontName\s*\/([^\s/<>\[\]()]+)/);
    if (!nameM) continue;
    const cleanName = normalizeFontName(nameM[1]);
    if (!cleanName) continue;
    const hasEmbeddedFile = /\/FontFile[23]?\s+\d+\s+\d+\s+R/.test(body);
    if (hasEmbeddedFile) {
      embeddedSet.add(cleanName);
    } else if (!STANDARD_14_PDF_FONTS.has(cleanName)) {
      unembeddedSet.add(cleanName);
    }
  }

  // Also check /BaseFont entries that lack any embedded descriptor
  const baseFontRegex = /\/BaseFont\s*\/([^\s/<>\[\]()]+)/g;
  let bfMatch: RegExpExecArray | null;
  let bfLimit = 0;
  while ((bfMatch = baseFontRegex.exec(scanText)) !== null && bfLimit < 250) {
    bfLimit++;
    const rawName = bfMatch[1];
    const cleanName = normalizeFontName(rawName);
    if (!cleanName || embeddedSet.has(cleanName) || unembeddedSet.has(cleanName)) continue;
    if (/^[A-Z]{6}\+/.test(rawName)) {
      // Subset prefix implies embedded subset stream
      embeddedSet.add(cleanName);
    } else if (!STANDARD_14_PDF_FONTS.has(cleanName)) {
      unembeddedSet.add(cleanName);
    }
  }

  // Remove any font from unembedded if it was also found embedded
  for (const f of embeddedSet) {
    unembeddedSet.delete(f);
  }

  // 6. Page Count & Dimensions from PDF.js proxy
  const pageCount = pdfDoc?.numPages || 0;
  let pageSizeSummary = 'Unknown';
  if (pdfDoc && pageCount > 0) {
    try {
      const sampleCount = Math.min(pageCount, 5);
      const sizeLabels = new Set<string>();
      for (let p = 1; p <= sampleCount; p++) {
        const pg = await pdfDoc.getPage(p);
        const vp = pg.getViewport({ scale: 1 });
        sizeLabels.add(classifyPageDimensionsPt(vp.width, vp.height));
      }
      const arr = Array.from(sizeLabels);
      pageSizeSummary = arr.length === 1 ? arr[0] : `Mixed (${arr.slice(0, 2).join(', ')})`;
    } catch {
      pageSizeSummary = 'Standard';
    }
  }

  // 7. Memory Risk Assessment
  const sizeMb = bytes.byteLength / (1024 * 1024);
  const memoryRisk: 'optimal' | 'moderate' | 'heavy' =
    sizeMb >= 35 || pageCount >= 120
      ? 'heavy'
      : sizeMb >= 15 || pageCount >= 45
        ? 'moderate'
        : 'optimal';

  // 8. Build Actionable Issues List
  if (drmVendor) {
    issues.push({
      severity: 'critical',
      code: 'DRM_PROTECTED',
      title: `${drmVendor} Detected`,
      detail:
        'Enterprise DRM files rely on proprietary third-party plugins that cannot run in web browsers. Open this document in Adobe Acrobat Reader with its authorized plugin.',
    });
  }
  if (isPureXfa) {
    issues.push({
      severity: 'critical',
      code: 'DYNAMIC_XFA',
      title: 'Dynamic XFA Form Detected',
      detail:
        'This government/enterprise PDF uses Adobe’s deprecated dynamic XML Forms Architecture (XFA). Browser PDF engines have limited support for dynamic XFA scripts — use Adobe Acrobat Reader if fields appear blank, or print to a standard PDF to convert it into an AcroForm.',
    });
  } else if (hasXfa) {
    issues.push({
      severity: 'warning',
      code: 'STATIC_XFA',
      title: 'Hybrid XFA / AcroForm Document',
      detail:
        'This PDF contains legacy XFA data alongside standard AcroForm fields. Standard fields can be filled here, while dynamic XFA calculations require Adobe Acrobat.',
    });
  }
  if (unembeddedSet.size > 0) {
    const preview = Array.from(unembeddedSet).slice(0, 4).join(', ');
    issues.push({
      severity: 'warning',
      code: 'UNEMBEDDED_FONTS',
      title: `${unembeddedSet.size} Unembedded Font${unembeddedSet.size > 1 ? 's' : ''} Found`,
      detail: `Fonts not embedded in this PDF (${preview}${unembeddedSet.size > 4 ? '…' : ''}) will fall back to browser/system fonts. Use Local System Fonts or convert to PDF/A-2b to stabilize print layouts.`,
    });
  }
  if (hasCmykColors || hasSpotOrOverprint) {
    issues.push({
      severity: 'info',
      code: 'CMYK_PRINT',
      title: hasSpotOrOverprint
        ? 'CMYK / Spot Color & Overprint Print Profile'
        : 'CMYK Print Color Space Detected',
      detail:
        'Web browsers preview colors in sRGB. For commercial offset printing, verify CMYK separations and overprint in a prepress tool; for office printing, use our Print-Ready PDF tool.',
    });
  }
  if (memoryRisk !== 'optimal') {
    issues.push({
      severity: memoryRisk === 'heavy' ? 'warning' : 'info',
      code: 'LARGE_FILE',
      title:
        memoryRisk === 'heavy'
          ? `Large Document (${formatFileSizeMb(bytes.byteLength)}, ${pageCount} pages) — Low-Memory Mode Active`
          : `Medium-Large Document (${formatFileSizeMb(bytes.byteLength)}, ${pageCount} pages)`,
      detail:
        'Offscreen pages are automatically recycled from browser memory to prevent tab crashes. Because 123PDFWORLD is a non-server free service, heavy OCR or conversion runs directly on your device.',
    });
  }
  if (pdfALevel) {
    issues.push({
      severity: 'info',
      code: 'PDFA_COMPLIANT',
      title: `Archival Standard: ${pdfALevel}`,
      detail: 'This document declares ISO 19005 archival PDF/A metadata for long-term preservation.',
    });
  }

  return {
    pdfVersion,
    fileSizeBytes: bytes.byteLength,
    fileSizeLabel: formatFileSizeMb(bytes.byteLength),
    pageCount,
    pageSizeSummary,
    isLinearized,
    isEncrypted,
    encryptionLabel,
    hasXfa,
    isPureXfa,
    drmVendor,
    pdfALevel,
    hasCmykColors,
    hasSpotOrOverprint,
    embeddedFonts: Array.from(embeddedSet).sort(),
    unembeddedFonts: Array.from(unembeddedSet).sort(),
    memoryRisk,
    issues,
  };
}
