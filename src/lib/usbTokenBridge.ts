import { useCallback, useEffect, useRef, useState } from 'react';
import type { StoredDigitalIdentity } from './pdfCertSign';
import { getDocFlowNative } from '../types/docflowNative';

export const DOCFLOW_USB_BRIDGE_URL = 'http://127.0.0.1:47219';

export interface KnownUsbTokenVendor {
  vendorId: number;
  brand: string;
  models: string;
}

/**
 * Known USB Digital Signature (DSC) / Smart Card / PKCS#11 token vendors
 * widely used on Windows & Linux (ePass2003, ProxKey, Watchdata, SafeNet, YubiKey, Gemalto, ACS, etc.).
 */
export const KNOWN_USB_DSC_VENDORS: KnownUsbTokenVendor[] = [
  { vendorId: 0x096e, brand: 'Feitian / ePass2003', models: 'ePass2003, ePass2003Auto, HyperPKI' },
  { vendorId: 0x163c, brand: 'Watchdata / ProxKey', models: 'WD ProxKey, Watchdata DSC Token' },
  { vendorId: 0x0529, brand: 'SafeNet / Thales', models: 'eToken 5110, Aladdin eToken PRO' },
  { vendorId: 0x1050, brand: 'Yubico', models: 'YubiKey 5 / PIV Smart Card' },
  { vendorId: 0x08e6, brand: 'Gemalto / Thales', models: 'IDPrime, USB Shell Token' },
  { vendorId: 0x072f, brand: 'ACS Smart Card', models: 'ACR38 / ACR39 / CryptoMate' },
  { vendorId: 0x058f, brand: 'Alcor Micro CCID', models: 'Smart Card / DSC Token Reader' },
  { vendorId: 0x04e6, brand: 'Identiv / SCM', models: 'uTrust / SCR Smart Card Reader' },
  { vendorId: 0x076b, brand: 'HID Omnikey', models: 'Omnikey Smart Card Token' },
  { vendorId: 0x20a0, brand: 'Nitrokey', models: 'Nitrokey Pro / HSM / Start' },
  { vendorId: 0x2581, brand: 'TrustKey / Moser Baer', models: 'USB DSC Hardware Token' },
  { vendorId: 0x1a44, brand: 'VASCO / Digipass', models: 'Smart Card Crypto Token' },
  { vendorId: 0x0dc3, brand: 'Athena / Bit4id', models: 'ASEKey / miniLector DSC' },
];

export interface DetectedUsbHardwareDevice {
  id: string;
  vendorId: number;
  productId: number;
  productName: string;
  manufacturerName: string;
  brandLabel: string;
  serialNumber?: string;
  source: 'webusb' | 'local-bridge';
}

export interface UsbTokenCertificate {
  thumbprint: string;
  commonName: string;
  email: string;
  organization: string;
  country: string;
  issuerName: string;
  serialHex: string;
  fingerprintSha256: string;
  validFromIso: string;
  validToIso: string;
  tokenLabel: string;
  providerName: string;
  isHardwareToken: boolean;
  certDerB64: string;
  slotId?: string;
  keyId?: string;
}

interface BridgeStatusResponse {
  ok: boolean;
  service?: string;
  version?: string;
  platform?: 'windows' | 'linux' | 'macos' | string;
}

interface BridgeCertificatesResponse {
  ok: boolean;
  certificates?: UsbTokenCertificate[] | UsbTokenCertificate;
  usbReaders?: Array<{ name: string; vendor?: string }> | { name: string; vendor?: string };
  error?: string;
}

interface BridgeSignResponse {
  ok: boolean;
  signatureB64?: string;
  error?: string;
}

interface WebUsbDeviceLike {
  vendorId: number;
  productId: number;
  productName?: string;
  manufacturerName?: string;
  serialNumber?: string;
  configuration?: {
    interfaces?: Array<{
      alternates?: Array<{ interfaceClass?: number }>;
    }>;
  };
}

interface NavigatorWithUsb extends Navigator {
  usb?: {
    getDevices: () => Promise<WebUsbDeviceLike[]>;
    requestDevice: (options: {
      filters: Array<{ vendorId?: number; classCode?: number }>;
    }) => Promise<WebUsbDeviceLike>;
    addEventListener: (type: 'connect' | 'disconnect', listener: (ev: { device: WebUsbDeviceLike }) => void) => void;
    removeEventListener: (type: 'connect' | 'disconnect', listener: (ev: { device: WebUsbDeviceLike }) => void) => void;
  };
}

function getNavigatorUsb() {
  if (typeof navigator === 'undefined') return undefined;
  return (navigator as NavigatorWithUsb).usb;
}

function classifyUsbDevice(dev: WebUsbDeviceLike): DetectedUsbHardwareDevice | null {
  const known = KNOWN_USB_DSC_VENDORS.find((v) => v.vendorId === dev.vendorId);
  const hasCcidInterface = Boolean(
    dev.configuration?.interfaces?.some((iface) =>
      iface.alternates?.some((alt) => alt.interfaceClass === 0x0b),
    ),
  );
  if (!known && !hasCcidInterface) {
    // Still surface if explicitly permitted by the user through the Smart Card filter
    const prod = (dev.productName || '').toLowerCase();
    const mfg = (dev.manufacturerName || '').toLowerCase();
    const looksLikeToken = /token|smart|card|ccid|epass|proxkey|watchdata|dsc|pkcs|yubikey|safenet|gemalto|crypto/.test(
      `${prod} ${mfg}`,
    );
    if (!looksLikeToken) return null;
  }

  return {
    id: `usb_${dev.vendorId.toString(16)}_${dev.productId.toString(16)}_${dev.serialNumber || '0'}`,
    vendorId: dev.vendorId,
    productId: dev.productId,
    productName: dev.productName || known?.models || 'USB Digital Signature Token',
    manufacturerName: dev.manufacturerName || known?.brand || 'Smart Card CCID',
    brandLabel: known?.brand || 'CCID Smart Card Token',
    serialNumber: dev.serialNumber || undefined,
    source: 'webusb',
  };
}

export function isWebUsbSupported(): boolean {
  return Boolean(getNavigatorUsb());
}

/**
 * Lists already-authorized WebUSB smart card / DSC hardware tokens connected right now.
 */
export async function getConnectedWebUsbTokens(): Promise<DetectedUsbHardwareDevice[]> {
  const usb = getNavigatorUsb();
  if (!usb) return [];
  try {
    const devices = await usb.getDevices();
    const matched: DetectedUsbHardwareDevice[] = [];
    for (const d of devices) {
      const info = classifyUsbDevice(d);
      if (info) matched.push(info);
    }
    return matched;
  } catch {
    return [];
  }
}

/**
 * Prompts the browser's native USB device picker filtered specifically to Smart Card CCID (0x0B)
 * and known DSC USB tokens so hot-plug auto-detection works whenever that token is connected.
 */
export async function requestUsbTokenBrowserPermission(): Promise<DetectedUsbHardwareDevice | null> {
  const usb = getNavigatorUsb();
  if (!usb) {
    throw new Error(
      'WebUSB is available in Chrome, Edge, and Brave desktop browsers. Use the Local USB Token Service for full automatic OS detection.',
    );
  }
  const filters: Array<{ vendorId?: number; classCode?: number }> = [
    { classCode: 0x0b }, // Standard USB Smart Card CCID class
    ...KNOWN_USB_DSC_VENDORS.map((v) => ({ vendorId: v.vendorId })),
  ];
  const dev = await usb.requestDevice({ filters });
  return (
    classifyUsbDevice(dev) || {
      id: `usb_${dev.vendorId.toString(16)}_${dev.productId.toString(16)}_${dev.serialNumber || '0'}`,
      vendorId: dev.vendorId,
      productId: dev.productId,
      productName: dev.productName || 'USB Token',
      manufacturerName: dev.manufacturerName || 'USB Hardware Token',
      brandLabel: 'USB DSC Token',
      serialNumber: dev.serialNumber || undefined,
      source: 'webusb',
    }
  );
}

function uint8ToBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function base64ToUint8(b64: string): Uint8Array {
  const clean = b64.replace(/\s+/g, '');
  const bin = atob(clean);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function fetchBridgeJson<T>(
  path: string,
  init: RequestInit = {},
  timeoutMs = 1800,
): Promise<T | null> {
  if (typeof fetch === 'undefined') return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(`${DOCFLOW_USB_BRIDGE_URL}${path}`, {
      ...init,
      signal: controller.signal,
      mode: 'cors',
      credentials: 'omit',
    });
    if (!resp.ok) return null;
    return (await resp.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function queryUsbTokenBridge(): Promise<{
  connected: boolean;
  platform: string;
  certificates: UsbTokenCertificate[];
  readers: DetectedUsbHardwareDevice[];
}> {
  const native = getDocFlowNative();
  if (native?.usbTokens) {
    try {
      const certResp = await native.usbTokens.listCertificates();
      const certs = (certResp?.certificates || []).sort((a, b) => {
        if (a.isHardwareToken !== b.isHardwareToken) return a.isHardwareToken ? -1 : 1;
        return a.commonName.localeCompare(b.commonName);
      });
      const readers: DetectedUsbHardwareDevice[] = (certResp?.usbReaders || []).map((r, idx) => ({
        id: `native_reader_${idx}_${r.name}`,
        vendorId: 0,
        productId: 0,
        productName: r.name,
        manufacturerName: r.vendor || 'System Smart Card Reader',
        brandLabel: r.vendor || 'USB Token Reader',
        source: 'local-bridge',
      }));
      return {
        connected: true,
        platform: native.platform === 'win32' ? 'windows' : native.platform || 'desktop',
        certificates: certs,
        readers,
      };
    } catch {
      return {
        connected: true,
        platform: native.platform === 'win32' ? 'windows' : native.platform || 'desktop',
        certificates: [],
        readers: [],
      };
    }
  }

  const status = await fetchBridgeJson<BridgeStatusResponse>('/status', { method: 'GET' }, 1800);
  if (!status?.ok) {
    return { connected: false, platform: '', certificates: [], readers: [] };
  }

  const certResp = await fetchBridgeJson<BridgeCertificatesResponse>(
    '/certificates',
    { method: 'GET' },
    10_000,
  );
  // PowerShell 5.1 ConvertTo-Json unwraps 1-element arrays into a single JSON object; normalize defensively
  const rawCerts = certResp?.certificates;
  const certList: UsbTokenCertificate[] = Array.isArray(rawCerts)
    ? rawCerts
    : rawCerts && typeof rawCerts === 'object'
      ? [rawCerts]
      : [];
  const certs = [...certList].sort((a, b) => {
    if (a.isHardwareToken !== b.isHardwareToken) return a.isHardwareToken ? -1 : 1;
    return (a.commonName || '').localeCompare(b.commonName || '');
  });

  const rawReaders = certResp?.usbReaders;
  const readerList = Array.isArray(rawReaders)
    ? rawReaders
    : rawReaders && typeof rawReaders === 'object'
      ? [rawReaders]
      : [];
  const readers: DetectedUsbHardwareDevice[] = readerList.map((r, idx) => ({
    id: `bridge_reader_${idx}_${r.name}`,
    vendorId: 0,
    productId: 0,
    productName: r.name,
    manufacturerName: r.vendor || 'System Smart Card Reader',
    brandLabel: r.vendor || 'USB Token Reader',
    source: 'local-bridge',
  }));

  return {
    connected: true,
    platform: status.platform || 'desktop',
    certificates: certs,
    readers,
  };
}

/**
 * Signs the DER-encoded CMS SignedAttributes bytes using the hardware USB token's
 * non-exportable RSA private key (SHA256-RSA-PKCS) via the native desktop app or local USB bridge.
 */
export async function signAttrsWithUsbTokenBridge(params: {
  thumbprint: string;
  dataToSign: Uint8Array;
  pin?: string;
  slotId?: string;
  keyId?: string;
}): Promise<Uint8Array> {
  const native = getDocFlowNative();
  if (native?.usbTokens) {
    const res = await native.usbTokens.signAttrs({
      thumbprint: params.thumbprint,
      attrsDerB64: uint8ToBase64(params.dataToSign),
      pin: params.pin || '',
      slotId: params.slotId || '',
      keyId: params.keyId || '',
    });
    if (!res?.ok || !res.signatureB64) {
      throw new Error(
        res?.error ||
          'USB Token signing failed. Check that your USB DSC token is connected and your token PIN is correct.',
      );
    }
    return base64ToUint8(res.signatureB64);
  }

  const b64Payload = uint8ToBase64(params.dataToSign);
  let resp: Response;
  try {
    resp = await fetch(`${DOCFLOW_USB_BRIDGE_URL}/sign-raw`, {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        thumbprint: params.thumbprint,
        dataB64: b64Payload,
        attrsDerB64: b64Payload,
        pin: params.pin || '',
        slotId: params.slotId || '',
        keyId: params.keyId || '',
      }),
    });
  } catch {
    throw new Error(
      'Cannot reach 123PDFWORLD USB Token Service on http://127.0.0.1:47219. Start the USB Token Service (or open 123PDFWORLD Reader) and try again.',
    );
  }

  const json = (await resp.json().catch(() => null)) as BridgeSignResponse | null;
  if (!resp.ok || !json?.ok || !json.signatureB64) {
    throw new Error(
      json?.error ||
        'USB Token signing failed. Check that your USB DSC token is connected and your token PIN is correct.',
    );
  }
  return base64ToUint8(json.signatureB64);
}

/**
 * Produces a complete detached RFC 5652 PKCS#7 / CMS signature directly via Windows native
 * CryptoAPI/CNG `SignedCms` (embeds full X.509 certificate chain and works with all Indian
 * USB DSC CSP/KSP tokens such as ePass2003, ProxKey, Watchdata, mToken, and SafeNet).
 * Returns null on non-Windows platforms so the caller falls back to `signAttrsWithUsbTokenBridge`.
 */
export async function signCmsDetachedWithUsbTokenBridge(params: {
  thumbprint: string;
  signedBytes: Uint8Array;
  pin?: string;
}): Promise<Uint8Array | null> {
  const native = getDocFlowNative();
  if (native?.usbTokens?.signCms) {
    if (native.platform !== 'win32') return null;
    const res = await native.usbTokens.signCms({
      thumbprint: params.thumbprint,
      dataBytes: params.signedBytes,
      pin: params.pin || '',
    });
    if (res?.ok && res.cmsDerB64) {
      return base64ToUint8(res.cmsDerB64);
    }
    const errMsg = res?.error || '';
    if (errMsg.includes('UNSUPPORTED_CMS_PLATFORM')) return null;
    if (/cancelled|Incorrect USB Token PIN|locked\/blocked/i.test(errMsg)) {
      throw new Error(errMsg);
    }
    throw new Error(
      errMsg ||
        'USB Token PKCS#7 signing failed. Ensure your USB DSC token is plugged in and your token PIN is correct.',
    );
  }

  // Local HTTP USB Token Bridge (Windows browser mode): try /sign-cms if available
  try {
    const resp = await fetch(`${DOCFLOW_USB_BRIDGE_URL}/sign-cms`, {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        thumbprint: params.thumbprint,
        dataB64: uint8ToBase64(params.signedBytes),
        pin: params.pin || '',
      }),
    });
    if (resp.status === 404) {
      // Older local bridge without /sign-cms -> fall back to /sign-raw
      return null;
    }
    const json = (await resp.json().catch(() => null)) as {
      ok?: boolean;
      cmsDerB64?: string;
      error?: string;
    } | null;
    if (resp.ok && json?.ok && json.cmsDerB64) {
      return base64ToUint8(json.cmsDerB64);
    }
    const errMsg = json?.error || '';
    if (errMsg.includes('UNSUPPORTED_CMS_PLATFORM')) return null;
    if (errMsg) throw new Error(errMsg);
    return null;
  } catch (err) {
    if (err instanceof Error && !/Failed to fetch|NetworkError|Load failed/i.test(err.message)) {
      throw err;
    }
    return null;
  }
}

/**
 * Converts a live UsbTokenCertificate into the StoredDigitalIdentity view shape
 * used by DocFlow's certificate stamp preview and PKCS#7 PDF embedder.
 */
export function usbCertToDigitalIdentity(cert: UsbTokenCertificate): StoredDigitalIdentity {
  return {
    id: `usbtoken_${cert.thumbprint}`,
    commonName: cert.commonName || 'USB Token Signer',
    email: cert.email || '',
    organization: cert.organization || cert.tokenLabel || '',
    country: cert.country || '',
    issuerName: cert.issuerName || cert.providerName || 'Hardware DSC CA',
    serialHex: cert.serialHex || '',
    fingerprintSha256: cert.fingerprintSha256 || cert.thumbprint,
    validFromIso: cert.validFromIso || '',
    validToIso: cert.validToIso || '',
    source: 'usb-token',
    certDerB64: cert.certDerB64,
    privateKeyPkcs8B64: '',
    createdAtMs: Date.now(),
  };
}

export interface UsbTokenAutoDetectState {
  bridgeConnected: boolean;
  bridgePlatform: string;
  usbDevices: DetectedUsbHardwareDevice[];
  certificates: UsbTokenCertificate[];
  scanning: boolean;
  lastEventMessage: string;
  refreshNow: () => Promise<void>;
  grantWebUsbAccess: () => Promise<DetectedUsbHardwareDevice | null>;
}

/**
 * React hook that automatically detects USB DSC tokens when plugged in or unplugged,
 * combining browser WebUSB hot-plug events with the local DocFlow USB Token Bridge.
 */
export function useUsbTokenAutoDetect(enabled = true): UsbTokenAutoDetectState {
  const [bridgeConnected, setBridgeConnected] = useState(false);
  const [bridgePlatform, setBridgePlatform] = useState('');
  const [usbDevices, setUsbDevices] = useState<DetectedUsbHardwareDevice[]>([]);
  const [certificates, setCertificates] = useState<UsbTokenCertificate[]>([]);
  const [scanning, setScanning] = useState(false);
  const [lastEventMessage, setLastEventMessage] = useState('');
  const prevCertCountRef = useRef(0);
  const prevHardwareCountRef = useRef(0);
  const inFlightRef = useRef(false);

  const refreshNow = useCallback(async () => {
    if (!enabled || inFlightRef.current) return;
    inFlightRef.current = true;
    setScanning(true);
    try {
      const [webUsbDevs, bridge] = await Promise.all([
        getConnectedWebUsbTokens(),
        queryUsbTokenBridge(),
      ]);

      const mergedDevices: DetectedUsbHardwareDevice[] = [...bridge.readers];
      for (const wd of webUsbDevs) {
        if (!mergedDevices.some((m) => m.productName === wd.productName)) {
          mergedDevices.push(wd);
        }
      }

      setBridgeConnected(bridge.connected);
      setBridgePlatform(bridge.platform);
      setUsbDevices(mergedDevices);
      setCertificates(bridge.certificates);

      const hwCertCount = bridge.certificates.filter((c) => c.isHardwareToken).length;
      const totalCertCount = bridge.certificates.length;
      if (hwCertCount > prevHardwareCountRef.current) {
        const first = bridge.certificates.find((c) => c.isHardwareToken);
        setLastEventMessage(
          first
            ? `USB DSC token detected: ${first.commonName} (${first.tokenLabel || first.providerName})`
            : 'USB DSC token certificate detected',
        );
      } else if (totalCertCount < prevCertCountRef.current && prevCertCountRef.current > 0) {
        setLastEventMessage('USB token disconnected');
      }
      prevHardwareCountRef.current = hwCertCount;
      prevCertCountRef.current = totalCertCount;
    } finally {
      setScanning(false);
      inFlightRef.current = false;
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    void refreshNow();

    // Poll every 3.5s while visible so newly plugged-in Windows/Linux USB tokens appear automatically
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshNow();
      }
    }, 3500);

    const onFocus = () => {
      void refreshNow();
    };
    window.addEventListener('focus', onFocus);

    const usb = getNavigatorUsb();
    const onUsbConnect = (ev: { device: WebUsbDeviceLike }) => {
      const info = classifyUsbDevice(ev.device);
      if (info) {
        setLastEventMessage(`USB token connected: ${info.brandLabel}`);
      }
      // Give OS smart-card middleware ~800ms to mount the certificate store, then rescan
      setTimeout(() => void refreshNow(), 800);
    };
    const onUsbDisconnect = () => {
      setLastEventMessage('USB token removed');
      setTimeout(() => void refreshNow(), 400);
    };

    if (usb) {
      usb.addEventListener('connect', onUsbConnect);
      usb.addEventListener('disconnect', onUsbDisconnect);
    }

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      if (usb) {
        usb.removeEventListener('connect', onUsbConnect);
        usb.removeEventListener('disconnect', onUsbDisconnect);
      }
    };
  }, [enabled, refreshNow]);

  const grantWebUsbAccess = useCallback(async () => {
    const dev = await requestUsbTokenBrowserPermission();
    await refreshNow();
    return dev;
  }, [refreshNow]);

  return {
    bridgeConnected,
    bridgePlatform,
    usbDevices,
    certificates,
    scanning,
    lastEventMessage,
    refreshNow,
    grantWebUsbAccess,
  };
}
