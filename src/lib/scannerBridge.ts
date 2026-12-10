import { getDocFlowNative } from '../types/docflowNative';
import { DOCFLOW_USB_BRIDGE_URL } from './usbTokenBridge';

const SCANNER_BRIDGE_CANDIDATES = [
  DOCFLOW_USB_BRIDGE_URL,
  'http://localhost:47219',
  'http://127.0.0.1:47220',
  'http://localhost:47220',
];
let activeScannerBridgeUrl = DOCFLOW_USB_BRIDGE_URL;

export const ALLOWED_LOCAL_BRIDGE_ORIGIN_RE =
  /^http:\/\/(127\.0\.0\.1|localhost):(47219|47220)$/i;

export function isEmbeddedInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function getActiveScannerBridgeBaseUrl(): string {
  return activeScannerBridgeUrl || DOCFLOW_USB_BRIDGE_URL;
}

export function buildLocalBridgeScannerWindowUrl(opts?: {
  deviceId?: string;
  scannerName?: string;
  address?: string;
  dpi?: number;
  colorMode?: ScannerColorMode;
  source?: ScannerSourceMode;
  paperSize?: ScannerPaperSize;
}): string {
  const base = getActiveScannerBridgeBaseUrl().replace(/\/+$/, '');
  const params = new URLSearchParams();
  if (typeof window !== 'undefined' && window.location.origin) {
    params.set('returnOrigin', window.location.origin);
  }
  if (opts?.deviceId) params.set('deviceId', opts.deviceId);
  if (opts?.scannerName) params.set('scannerName', opts.scannerName);
  if (opts?.address) params.set('address', opts.address);
  if (opts?.dpi) params.set('dpi', String(opts.dpi));
  if (opts?.colorMode) params.set('colorMode', opts.colorMode);
  if (opts?.source) params.set('source', opts.source);
  if (opts?.paperSize) params.set('paperSize', opts.paperSize);
  return `${base}/scanner?${params.toString()}`;
}

export type ScannerConnectionType = 'usb' | 'wifi' | 'network';
export type ScannerBackendType = 'wia' | 'sane' | 'escl' | 'webusb';
export type ScannerSourceMode = 'flatbed' | 'adf' | 'duplex';
export type ScannerColorMode = 'color' | 'grayscale' | 'bw';
export type ScannerPaperSize = 'A4' | 'Letter' | 'Legal' | 'Auto';

export interface PhysicalScannerDevice {
  id: string;
  name: string;
  manufacturer: string;
  connection: ScannerConnectionType;
  backend: ScannerBackendType;
  endpointUrl?: string;
  supportsFlatbed: boolean;
  supportsAdf: boolean;
  supportsDuplex: boolean;
  resolutions: number[];
  savedLocally?: boolean;
}

export interface ScannedHardwarePage {
  pageNumber: number;
  mimeType: string;
  imageDataUrl: string;
}

export interface HardwareScanOptions {
  deviceId: string;
  dpi: number;
  colorMode: ScannerColorMode;
  source: ScannerSourceMode;
  paperSize: ScannerPaperSize;
}

export interface ScannerDiscoverySnapshot {
  bridgeConnected: boolean;
  bridgeHasScannerApi: boolean;
  bridgePlatform: string;
  scanners: PhysicalScannerDevice[];
}

const SAVED_SCANNERS_KEY = 'docflow_saved_network_scanners_v1';

/** Major USB scanner & multi-function printer (MFP) USB Vendor IDs */
const KNOWN_SCANNER_USB_VENDORS: Array<{ vendorId: number; brand: string }> = [
  { vendorId: 0x03f0, brand: 'HP' },
  { vendorId: 0x04a9, brand: 'Canon' },
  { vendorId: 0x04b8, brand: 'Epson' },
  { vendorId: 0x04f9, brand: 'Brother' },
  { vendorId: 0x04c5, brand: 'Fujitsu / Ricoh' },
  { vendorId: 0x0924, brand: 'Xerox' },
  { vendorId: 0x040a, brand: 'Kodak' },
  { vendorId: 0x043d, brand: 'Lexmark' },
  { vendorId: 0x04e8, brand: 'Samsung' },
  { vendorId: 0x0482, brand: 'Kyocera' },
  { vendorId: 0x232b, brand: 'Pantum' },
  { vendorId: 0x07b3, brand: 'Plustek' },
  { vendorId: 0x05ca, brand: 'Ricoh' },
  { vendorId: 0x132b, brand: 'Konica Minolta' },
  { vendorId: 0x04dd, brand: 'Sharp' },
];

interface WebUsbDeviceLike {
  vendorId: number;
  productId: number;
  productName?: string;
  manufacturerName?: string;
  serialNumber?: string;
}

interface NavigatorWithUsb extends Navigator {
  usb?: {
    getDevices: () => Promise<WebUsbDeviceLike[]>;
    requestDevice: (options: {
      filters: Array<{ vendorId?: number; classCode?: number }>;
    }) => Promise<WebUsbDeviceLike>;
  };
}

function getNavigatorUsb() {
  if (typeof navigator === 'undefined') return undefined;
  return (navigator as NavigatorWithUsb).usb;
}

export function isWebUsbScannerSupported(): boolean {
  return Boolean(getNavigatorUsb());
}

export function loadSavedNetworkScanners(): PhysicalScannerDevice[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_SCANNERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.id === 'string' && typeof item.name === 'string')
      .map((item) => ({
        id: String(item.id),
        name: String(item.name),
        manufacturer: String(item.manufacturer || 'Network MFP'),
        connection: item.connection === 'network' ? 'network' : 'wifi',
        backend: 'escl' as const,
        endpointUrl: typeof item.endpointUrl === 'string' ? item.endpointUrl : undefined,
        supportsFlatbed: item.supportsFlatbed !== false,
        supportsAdf: Boolean(item.supportsAdf),
        supportsDuplex: Boolean(item.supportsDuplex),
        resolutions:
          Array.isArray(item.resolutions) && item.resolutions.length > 0
            ? item.resolutions.map(Number).filter((n: number) => Number.isFinite(n))
            : [150, 200, 300],
        savedLocally: true,
      }));
  } catch {
    return [];
  }
}

export function saveNetworkScanner(scanner: PhysicalScannerDevice): PhysicalScannerDevice[] {
  const existing = loadSavedNetworkScanners().filter((s) => s.id !== scanner.id);
  const next: PhysicalScannerDevice[] = [{ ...scanner, savedLocally: true }, ...existing].slice(0, 12);
  try {
    window.localStorage.setItem(SAVED_SCANNERS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function removeSavedNetworkScanner(scannerId: string): PhysicalScannerDevice[] {
  const next = loadSavedNetworkScanners().filter((s) => s.id !== scannerId);
  try {
    window.localStorage.setItem(SAVED_SCANNERS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

function normalizeScannerRecord(raw: Record<string, unknown>): PhysicalScannerDevice {
  const conn = raw.connection === 'wifi' || raw.connection === 'network' ? raw.connection : 'usb';
  const backend: ScannerBackendType =
    raw.backend === 'wia' || raw.backend === 'sane' || raw.backend === 'escl' || raw.backend === 'webusb'
      ? raw.backend
      : conn === 'usb'
        ? 'wia'
        : 'escl';
  return {
    id: String(raw.id || ''),
    name: String(raw.name || 'Connected Scanner'),
    manufacturer: String(raw.manufacturer || 'Scanner'),
    connection: conn,
    backend,
    endpointUrl: typeof raw.endpointUrl === 'string' ? raw.endpointUrl : undefined,
    supportsFlatbed: raw.supportsFlatbed !== false,
    supportsAdf: Boolean(raw.supportsAdf),
    supportsDuplex: Boolean(raw.supportsDuplex),
    resolutions:
      Array.isArray(raw.resolutions) && raw.resolutions.length > 0
        ? raw.resolutions.map(Number).filter((n) => Number.isFinite(n))
        : [150, 200, 300],
  };
}

async function fetchBridgeAtBase<T>(
  baseUrl: string,
  path: string,
  init: RequestInit = {},
  timeoutMs = 5000,
): Promise<{ ok: boolean; status: number; data: T | null }> {
  if (typeof fetch === 'undefined') return { ok: false, status: 0, data: null };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(`${baseUrl}${path}`, {
      ...init,
      signal: controller.signal,
      mode: 'cors',
      credentials: 'omit',
    });
    const data = (await resp.json().catch(() => null)) as T | null;
    return { ok: resp.ok, status: resp.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  } finally {
    clearTimeout(timer);
  }
}

async function resolveActiveScannerBridge(): Promise<{
  baseUrl: string;
  connected: boolean;
  hasScannerApi: boolean;
  platform: string;
}> {
  const ordered = [
    activeScannerBridgeUrl,
    ...SCANNER_BRIDGE_CANDIDATES.filter((u) => u !== activeScannerBridgeUrl),
  ];
  let fallbackConnected: { baseUrl: string; platform: string } | null = null;
  for (const baseUrl of ordered) {
    const res = await fetchBridgeAtBase<{
      ok?: boolean;
      platform?: string;
      capabilities?: string[];
    }>(baseUrl, '/status', { method: 'GET' }, 1800);
    if (res.ok && res.data?.ok) {
      const hasScanners =
        Array.isArray(res.data.capabilities) && res.data.capabilities.includes('scanners');
      if (hasScanners) {
        activeScannerBridgeUrl = baseUrl;
        return {
          baseUrl,
          connected: true,
          hasScannerApi: true,
          platform: res.data.platform || 'desktop',
        };
      }
      if (!fallbackConnected) {
        fallbackConnected = { baseUrl, platform: res.data.platform || 'desktop' };
      }
    }
  }
  if (fallbackConnected) {
    activeScannerBridgeUrl = fallbackConnected.baseUrl;
    return {
      baseUrl: fallbackConnected.baseUrl,
      connected: true,
      hasScannerApi: false,
      platform: fallbackConnected.platform,
    };
  }
  return { baseUrl: DOCFLOW_USB_BRIDGE_URL, connected: false, hasScannerApi: false, platform: '' };
}

async function fetchLocalBridge<T>(
  path: string,
  init: RequestInit = {},
  timeoutMs = 5000,
): Promise<{ ok: boolean; status: number; data: T | null }> {
  const prevBase = activeScannerBridgeUrl;
  const first = await fetchBridgeAtBase<T>(prevBase, path, init, timeoutMs);
  if (first.status !== 0 && first.status !== 404) {
    return first;
  }
  const resolved = await resolveActiveScannerBridge();
  if (resolved.connected && resolved.hasScannerApi && (resolved.baseUrl !== prevBase || first.status === 0)) {
    return fetchBridgeAtBase<T>(resolved.baseUrl, path, init, timeoutMs);
  }
  return first;
}

export async function getAuthorizedWebUsbScanners(): Promise<PhysicalScannerDevice[]> {
  const usb = getNavigatorUsb();
  if (!usb) return [];
  try {
    const devices = await usb.getDevices();
    const out: PhysicalScannerDevice[] = [];
    for (const dev of devices) {
      const known = KNOWN_SCANNER_USB_VENDORS.find((v) => v.vendorId === dev.vendorId);
      const label = `${dev.manufacturerName || ''} ${dev.productName || ''}`.trim();
      const looksLikeScannerOrMfp =
        Boolean(known) || /scan|print|mfp|deskjet|laserjet|officejet|pixma|ecotank|workforce|brother|canon|epson|xerox|ricoh|kyocera|pantum/i.test(label);
      if (!looksLikeScannerOrMfp) continue;
      out.push({
        id: `webusb::${dev.vendorId.toString(16)}_${dev.productId.toString(16)}_${dev.serialNumber || '0'}`,
        name: dev.productName || `${known?.brand || 'USB'} Scanner / MFP`,
        manufacturer: dev.manufacturerName || known?.brand || 'USB Scanner',
        connection: 'usb',
        backend: 'webusb',
        supportsFlatbed: true,
        supportsAdf: true,
        supportsDuplex: false,
        resolutions: [150, 200, 300],
      });
    }
    return out;
  } catch {
    return [];
  }
}

export async function requestWebUsbScannerPermission(): Promise<PhysicalScannerDevice> {
  const usb = getNavigatorUsb();
  if (!usb) {
    throw new Error('Browser USB device picker requires Chrome, Edge, or Brave on desktop.');
  }
  const filters: Array<{ vendorId?: number; classCode?: number }> = [
    { classCode: 0x06 }, // USB Still Image Capture (Scanners)
    { classCode: 0x07 }, // USB Printer / Multi-Function Printer
    ...KNOWN_SCANNER_USB_VENDORS.map((v) => ({ vendorId: v.vendorId })),
  ];
  const dev = await usb.requestDevice({ filters });
  const known = KNOWN_SCANNER_USB_VENDORS.find((v) => v.vendorId === dev.vendorId);
  return {
    id: `webusb::${dev.vendorId.toString(16)}_${dev.productId.toString(16)}_${dev.serialNumber || '0'}`,
    name: dev.productName || `${known?.brand || 'USB'} Scanner / MFP`,
    manufacturer: dev.manufacturerName || known?.brand || 'USB Scanner',
    connection: 'usb',
    backend: 'webusb',
    supportsFlatbed: true,
    supportsAdf: true,
    supportsDuplex: false,
    resolutions: [150, 200, 300],
  };
}

function normalizeBrowserEsclUrl(rawInput: string): string {
  let raw = rawInput.trim();
  if (raw.startsWith('escl::')) raw = raw.slice(6);
  if (!/^https?:\/\//i.test(raw)) {
    raw = `http://${raw}`;
  }
  const parsed = new URL(raw);
  const cleanPath = parsed.pathname.replace(/\/+$/, '');
  const withEscl = /\/eSCL$/i.test(cleanPath) ? cleanPath : `${cleanPath}/eSCL`;
  return `${parsed.protocol}//${parsed.host}${withEscl}`;
}

function parseBrowserEsclCapabilities(xml: string, baseUrl: string): PhysicalScannerDevice {
  const modelMatch = xml.match(/<(?:[a-z0-9_-]+:)?MakeAndModel[^>]*>([^<]+)</i);
  const model = modelMatch ? modelMatch[1].trim() : 'Wi-Fi / Network MFP';
  const hasAdf = /<(?:[a-z0-9_-]+:)?Adf\b/i.test(xml);
  const hasPlaten = /<(?:[a-z0-9_-]+:)?Platen\b/i.test(xml);
  const hasDuplex = /<(?:[a-z0-9_-]+:)?AdfDuplexInputCaps\b/i.test(xml);
  const dpiMatches = Array.from(xml.matchAll(/<(?:[a-z0-9_-]+:)?XResolution[^>]*>(\d+)</gi))
    .map((m) => Number(m[1]))
    .filter((n) => Number.isFinite(n) && n >= 75 && n <= 1200);
  const resolutions = Array.from(new Set(dpiMatches)).sort((a, b) => a - b);
  return {
    id: `escl::${baseUrl}`,
    name: model,
    manufacturer: model.split(/\s+/)[0] || 'Network MFP',
    connection: 'wifi',
    backend: 'escl',
    endpointUrl: baseUrl,
    supportsFlatbed: hasPlaten || !hasAdf,
    supportsAdf: hasAdf,
    supportsDuplex: hasDuplex,
    resolutions: resolutions.length > 0 ? resolutions : [150, 200, 300],
    savedLocally: true,
  };
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to decode scanned image.'));
    reader.readAsDataURL(blob);
  });
}

async function directBrowserEsclProbe(address: string): Promise<PhysicalScannerDevice> {
  const trimmed = address.trim();
  const candidates: string[] = [];
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('escl::')) {
    candidates.push(normalizeBrowserEsclUrl(trimmed));
  } else if (trimmed.includes(':')) {
    candidates.push(normalizeBrowserEsclUrl(`https://${trimmed}`));
    candidates.push(normalizeBrowserEsclUrl(`http://${trimmed}`));
  } else {
    candidates.push(normalizeBrowserEsclUrl(`https://${trimmed}`));
    candidates.push(normalizeBrowserEsclUrl(`http://${trimmed}`));
    candidates.push(normalizeBrowserEsclUrl(`http://${trimmed}:8080`));
  }

  let lastErr = '';
  for (const baseUrl of candidates) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const resp = await fetch(`${baseUrl}/ScannerCapabilities`, {
        method: 'GET',
        mode: 'cors',
        signal: controller.signal,
      });
      if (resp.ok) {
        const xml = await resp.text();
        if (/ScannerCapabilities/i.test(xml)) {
          return parseBrowserEsclCapabilities(xml, baseUrl);
        }
      }
      lastErr = `HTTP ${resp.status}`;
    } catch (err) {
      lastErr = err instanceof Error ? err.message : 'Blocked by browser CORS or unreachable';
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(
    `Could not connect directly from the browser (${lastErr || 'LAN HTTP/CORS restriction'}). Run the 123PDFWORLD Hardware Bridge or open 123PDFWORLD Desktop Reader to scan from any USB, Ethernet, or Wi-Fi MFP without browser CORS blocks.`,
  );
}

async function directBrowserEsclScan(opts: HardwareScanOptions): Promise<ScannedHardwarePage[]> {
  const baseUrl = normalizeBrowserEsclUrl(opts.deviceId);
  const isFeeder = opts.source === 'adf' || opts.source === 'duplex';
  const inputSource = isFeeder ? 'Feeder' : 'Platen';
  const colorMode =
    opts.colorMode === 'bw'
      ? 'BlackAndWhite1'
      : opts.colorMode === 'grayscale'
        ? 'Grayscale8'
        : 'RGB24';
  const dims =
    opts.paperSize === 'Letter'
      ? { w: 2550, h: 3300 }
      : opts.paperSize === 'Legal'
        ? { w: 2550, h: 4200 }
        : { w: 2480, h: 3508 };

  const xmlBody = `<?xml version="1.0" encoding="UTF-8"?>
<scan:ScanSettings xmlns:scan="http://schemas.hp.com/imaging/escl/2011/05/03" xmlns:pwg="http://www.pwg.org/schemas/2010/12/sm">
  <pwg:Version>2.6</pwg:Version>
  <pwg:ScanRegions><pwg:ScanRegion><pwg:Height>${dims.h}</pwg:Height><pwg:ContentRegionUnits>escl:ThreeHundredthsOfInches</pwg:ContentRegionUnits><pwg:Width>${dims.w}</pwg:Width><pwg:XOffset>0</pwg:XOffset><pwg:YOffset>0</pwg:YOffset></pwg:ScanRegion></pwg:ScanRegions>
  <pwg:InputSource>${inputSource}</pwg:InputSource>
  ${isFeeder ? `<scan:Duplex>${opts.source === 'duplex' ? 'true' : 'false'}</scan:Duplex>` : ''}
  <scan:ColorMode>${colorMode}</scan:ColorMode>
  <pwg:DocumentFormat>image/jpeg</pwg:DocumentFormat>
  <scan:XResolution>${opts.dpi}</scan:XResolution>
  <scan:YResolution>${opts.dpi}</scan:YResolution>
</scan:ScanSettings>`;

  let createResp: Response;
  try {
    createResp = await fetch(`${baseUrl}/ScanJobs`, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'text/xml; charset=utf-8' },
      body: xmlBody,
    });
  } catch {
    const inFrame = isEmbeddedInIframe();
    throw new Error(
      inFrame
        ? 'Embedded preview frames block direct connections to 127.0.0.1 and local Wi-Fi printers. Click "Open in Full Browser Tab" or "Open Local Bridge Scanner" below to scan seamlessly.'
        : 'Browser blocked direct connection to your local Wi-Fi printer (and could not reach the local bridge via background fetch). Click "Open Local Bridge Scanner" below to scan directly with zero browser CORS blocks, or allow Local Network Access for this site.',
    );
  }

  if (!createResp.ok) {
    throw new Error(`Printer rejected scan request (HTTP ${createResp.status}).`);
  }

  const loc = createResp.headers.get('location') || '';
  if (!loc) {
    throw new Error(
      'Printer accepted the scan job, but hid the Location header due to browser CORS policy. Use the 123PDFWORLD Hardware Bridge for full Wi-Fi/LAN scanning.',
    );
  }

  const jobBase = /^https?:\/\//i.test(loc)
    ? loc.replace(/\/+$/, '')
    : new URL(loc, `${baseUrl}/`).toString().replace(/\/+$/, '');

  const pages: ScannedHardwarePage[] = [];
  const maxPages = isFeeder ? 40 : 1;
  for (let i = 0; i < maxPages; i++) {
    const pageResp = await fetch(`${jobBase}/NextDocument`, { method: 'GET', mode: 'cors' });
    if (pageResp.status === 404) break;
    if (!pageResp.ok) {
      if (pages.length > 0) break;
      throw new Error(`Failed to download scanned page (HTTP ${pageResp.status}).`);
    }
    const blob = await pageResp.blob();
    const imageDataUrl = await blobToDataUrl(blob);
    pages.push({
      pageNumber: pages.length + 1,
      mimeType: blob.type || 'image/jpeg',
      imageDataUrl,
    });
  }

  if (pages.length === 0) {
    throw new Error('No pages were returned by the Wi-Fi scanner.');
  }
  return pages;
}

/**
 * Discovers all available physical scanners across:
 * 1. Native Desktop Reader IPC (Windows WIA / Linux SANE / Avahi AirScan)
 * 2. Local Hardware Bridge on 127.0.0.1:47219
 * 3. Saved Wi-Fi / Network eSCL scanners
 * 4. Already-permitted WebUSB scanners/MFPs
 */
export async function discoverPhysicalScanners(): Promise<ScannerDiscoverySnapshot> {
  const savedNetwork = loadSavedNetworkScanners();
  const webUsbScanners = await getAuthorizedWebUsbScanners();

  const native = getDocFlowNative();
  if (native?.scanners) {
    try {
      const res = await native.scanners.list();
      const nativeList = Array.isArray(res?.scanners)
        ? res.scanners.map((s) => normalizeScannerRecord(s as unknown as Record<string, unknown>))
        : [];
      const merged = mergeScannerLists(nativeList, savedNetwork, webUsbScanners);
      return {
        bridgeConnected: true,
        bridgeHasScannerApi: true,
        bridgePlatform: native.platform === 'win32' ? 'windows' : native.platform || 'desktop',
        scanners: merged,
      };
    } catch {
      return {
        bridgeConnected: true,
        bridgeHasScannerApi: true,
        bridgePlatform: native.platform === 'win32' ? 'windows' : native.platform || 'desktop',
        scanners: mergeScannerLists([], savedNetwork, webUsbScanners),
      };
    }
  }

  const resolved = await resolveActiveScannerBridge();
  if (resolved.connected) {
    const listRes = await fetchBridgeAtBase<{
      ok?: boolean;
      platform?: string;
      scanners?: Array<Record<string, unknown>> | Record<string, unknown>;
    }>(resolved.baseUrl, '/scanners', { method: 'GET' }, 12000);

    const rawScanners = listRes.data?.scanners;
    const normalizedBridgeList = Array.isArray(rawScanners)
      ? rawScanners.map(normalizeScannerRecord)
      : rawScanners && typeof rawScanners === 'object'
        ? [normalizeScannerRecord(rawScanners)]
        : [];

    return {
      bridgeConnected: true,
      bridgeHasScannerApi: resolved.hasScannerApi || listRes.ok,
      bridgePlatform: resolved.platform || listRes.data?.platform || 'desktop',
      scanners: mergeScannerLists(normalizedBridgeList, savedNetwork, webUsbScanners),
    };
  }

  return {
    bridgeConnected: false,
    bridgeHasScannerApi: false,
    bridgePlatform: '',
    scanners: mergeScannerLists([], savedNetwork, webUsbScanners),
  };
}

function mergeScannerLists(
  primary: PhysicalScannerDevice[],
  saved: PhysicalScannerDevice[],
  webUsb: PhysicalScannerDevice[],
): PhysicalScannerDevice[] {
  const out: PhysicalScannerDevice[] = [...primary];
  for (const s of saved) {
    if (!out.some((x) => x.id === s.id || (x.endpointUrl && s.endpointUrl && x.endpointUrl === s.endpointUrl))) {
      out.push(s);
    }
  }
  for (const w of webUsb) {
    // Skip showing a WebUSB-only entry if a real WIA/SANE driver already enumerated the same device name
    const alreadyHasNativeDriver = out.some(
      (x) =>
        x.backend !== 'webusb' &&
        x.name.toLowerCase().includes(w.name.toLowerCase().slice(0, 10)),
    );
    if (!alreadyHasNativeDriver && !out.some((x) => x.id === w.id)) {
      out.push(w);
    }
  }
  return out;
}

/**
 * Probes and saves a Network (LAN) or Wi-Fi Multi-Function Printer by IP address or `.local` hostname.
 */
export async function probeAndSaveNetworkScanner(
  address: string,
  customLabel?: string,
): Promise<{ scanner: PhysicalScannerDevice; verifiedOnline: boolean; note?: string }> {
  const trimmed = address.trim();
  if (!trimmed) {
    throw new Error('Enter your scanner IP address (e.g. 192.168.1.50) or hostname (e.g. HP-MFP.local).');
  }

  // 1. Native Desktop Reader IPC
  const native = getDocFlowNative();
  if (native?.scanners) {
    const res = await native.scanners.probe(trimmed);
    if (res?.ok && res.scanner) {
      const normalized = normalizeScannerRecord(res.scanner as unknown as Record<string, unknown>);
      if (customLabel?.trim()) normalized.name = customLabel.trim();
      saveNetworkScanner(normalized);
      return { scanner: normalized, verifiedOnline: true };
    }
    throw new Error(res?.error || 'Could not reach the scanner on your local network.');
  }

  // 2. Local Hardware Bridge (127.0.0.1:47219)
  const bridgeRes = await fetchLocalBridge<{
    ok?: boolean;
    scanner?: Record<string, unknown>;
    error?: string;
  }>(
    '/scanners/probe',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ address: trimmed }),
    },
    20000,
  );

  if (bridgeRes.status !== 0) {
    if (bridgeRes.ok && bridgeRes.data?.ok && bridgeRes.data.scanner) {
      const normalized = normalizeScannerRecord(bridgeRes.data.scanner);
      if (customLabel?.trim()) normalized.name = customLabel.trim();
      saveNetworkScanner(normalized);
      return { scanner: normalized, verifiedOnline: true };
    }
    if (bridgeRes.status !== 404) {
      throw new Error(
        bridgeRes.data?.error ||
          'Could not connect to that scanner IP. Confirm the printer is powered on and supports AirScan / Mopria (eSCL).',
      );
    }
  }

  // 3. Direct Browser eSCL attempt
  try {
    const detected = await directBrowserEsclProbe(trimmed);
    if (customLabel?.trim()) detected.name = customLabel.trim();
    saveNetworkScanner(detected);
    return { scanner: detected, verifiedOnline: true };
  } catch (err) {
    // Still let the user save the LAN endpoint so it works immediately once they start the Local Bridge
    const baseUrl = normalizeBrowserEsclUrl(trimmed);
    const fallbackScanner: PhysicalScannerDevice = {
      id: `escl::${baseUrl}`,
      name: customLabel?.trim() || `Wi-Fi / LAN Scanner (${trimmed})`,
      manufacturer: 'Network / Wi-Fi MFP',
      connection: 'wifi',
      backend: 'escl',
      endpointUrl: baseUrl,
      supportsFlatbed: true,
      supportsAdf: true,
      supportsDuplex: false,
      resolutions: [150, 200, 300],
      savedLocally: true,
    };
    saveNetworkScanner(fallbackScanner);
    return {
      scanner: fallbackScanner,
      verifiedOnline: false,
      note:
        err instanceof Error
          ? err.message
          : 'Saved scanner address. Start the 123PDFWORLD Hardware Bridge to bypass browser LAN restrictions.',
    };
  }
}

/**
 * Triggers a live physical scan (Flatbed, ADF batch, or Duplex) from the selected USB, LAN, or Wi-Fi scanner.
 */
export async function scanPagesFromPhysicalScanner(
  scanner: PhysicalScannerDevice,
  opts: Omit<HardwareScanOptions, 'deviceId'>,
): Promise<ScannedHardwarePage[]> {
  if (scanner.backend === 'webusb') {
    throw new Error(
      `"${scanner.name}" is connected via USB. To acquire full-resolution pages from USB WIA/SANE drivers, run the lightweight 123PDFWORLD Hardware Bridge (below) or open 123PDFWORLD Desktop Reader and click Refresh.`,
    );
  }

  const payload: HardwareScanOptions = {
    deviceId: scanner.id,
    dpi: opts.dpi,
    colorMode: opts.colorMode,
    source: opts.source,
    paperSize: opts.paperSize,
  };

  // 1. Native Desktop Reader IPC
  const native = getDocFlowNative();
  if (native?.scanners) {
    const res = await native.scanners.scan(payload);
    if (!res?.ok || !res.pages?.length) {
      throw new Error(res?.error || 'Scanner did not return any page.');
    }
    return res.pages;
  }

  // 2. Local Hardware Bridge (127.0.0.1:47219)
  const bridgeRes = await fetchLocalBridge<{
    ok?: boolean;
    pages?: ScannedHardwarePage[] | ScannedHardwarePage;
    error?: string;
  }>(
    '/scanners/scan',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    180000,
  );

  if (bridgeRes.status !== 0 && bridgeRes.status !== 404) {
    const rawPages = bridgeRes.data?.pages;
    const list = Array.isArray(rawPages) ? rawPages : rawPages ? [rawPages] : [];
    if (bridgeRes.ok && bridgeRes.data?.ok && list.length > 0) {
      return list;
    }
    throw new Error(
      bridgeRes.data?.error ||
        'Hardware scan failed. Verify the scanner lid/feeder has paper and is not busy.',
    );
  }

  // 3. Direct Browser eSCL fallback (Wi-Fi / LAN printers only)
  if (scanner.backend === 'escl') {
    return directBrowserEsclScan(payload);
  }

  throw new Error(
    'Start the 123PDFWORLD Hardware Bridge (or open 123PDFWORLD Desktop Reader) to scan directly from connected USB/WIA/SANE scanners.',
  );
}
