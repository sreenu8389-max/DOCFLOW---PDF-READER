import type { UsbTokenCertificate } from '../lib/usbTokenBridge';

export interface NativePdfFilePayload {
  fileName: string;
  filePath: string;
  bytes: Uint8Array;
}

export type NativeMenuAction =
  | 'save'
  | 'save-as'
  | 'export-png'
  | 'print'
  | 'find'
  | 'properties'
  | 'close-doc'
  | 'open-web-editor';

export interface DesktopRuntimePolicy {
  airGapMode: boolean;
  disableUpdates: boolean;
  disableExternalLinks: boolean;
  disableWebHandoff: boolean;
  lowRamMode: boolean;
  totalRamMb: number;
  policySource: string;
}

export interface DocFlowNativeBridge {
  isNativeDesktop: true;
  platform: string;
  appVersion: string;
  policy?: DesktopRuntimePolicy;
  getPolicy?: () => Promise<DesktopRuntimePolicy>;
  getPendingPdfs: () => Promise<NativePdfFilePayload[]>;
  onOpenPdf: (callback: (payload: NativePdfFilePayload) => void) => () => void;
  onMenuAction?: (callback: (action: NativeMenuAction) => void) => () => void;
  pickPdfFiles: () => Promise<NativePdfFilePayload[]>;
  savePdfDirect?: (
    filePath: string,
    bytes: Uint8Array,
  ) => Promise<{ saved: boolean; filePath?: string; error?: string }>;
  savePdfAs: (
    suggestedFileName: string,
    bytes: Uint8Array,
  ) => Promise<{ saved: boolean; filePath?: string }>;
  openExternal: (url: string) => Promise<boolean>;
  shareText?: (
    title: string,
    text: string,
    url?: string,
  ) => Promise<boolean | { shared: boolean; fallback?: boolean; error?: string }>;
  sharePdf?: (
    fileName: string,
    bytes: Uint8Array,
  ) => Promise<{ shared: boolean; fallback?: boolean; filePath?: string; error?: string }>;
  revealInFolder?: (payload: {
    filePath?: string;
    fileName?: string;
    bytes?: Uint8Array;
  }) => Promise<{ ok: boolean; filePath?: string; error?: string }>;
  sendBluetooth?: (payload: {
    filePath?: string;
    fileName?: string;
    bytes?: Uint8Array;
  }) => Promise<{ ok: boolean; filePath?: string; error?: string }>;
  handoffPdfToWeb?: (
    bytes: Uint8Array,
    title: string,
  ) => Promise<{ ok: boolean; url?: string; error?: string }>;
  printHtml: (html: string) => Promise<boolean>;
  printPdf?: (payload: {
    html: string;
    title?: string;
    pdfBytes?: Uint8Array;
  }) => Promise<boolean>;
  checkForUpdates?: () => Promise<void>;
  speakText?: (payload: {
    text: string;
    lang: string;
    rate?: number;
    pitch?: number;
  }) => Promise<{ ok: boolean; error?: string }>;
  stopSpeak?: () => Promise<void>;
  listTtsLanguages?: () => Promise<{ languages: string[]; engine: string }>;
  openTtsSettings?: () => Promise<boolean>;
  setKeepScreenOn?: (enabled: boolean) => void;
  usbTokens: {
    listCertificates: () => Promise<{
      ok: boolean;
      certificates?: UsbTokenCertificate[];
      usbReaders?: Array<{ name: string; vendor?: string }>;
      error?: string;
    }>;
    signAttrs: (payload: {
      thumbprint: string;
      attrsDerB64: string;
      pin?: string;
      keyId?: string;
      slotId?: string;
    }) => Promise<{ ok: boolean; signatureB64?: string; error?: string }>;
    signCms?: (payload: {
      thumbprint: string;
      dataBytes: Uint8Array;
      pin?: string;
    }) => Promise<{ ok: boolean; cmsDerB64?: string; error?: string }>;
  };
  scanners?: {
    list: () => Promise<{
      ok: boolean;
      platform?: string;
      scanners?: Array<{
        id: string;
        name: string;
        manufacturer?: string;
        connection: 'usb' | 'wifi' | 'network';
        backend: 'wia' | 'sane' | 'escl' | 'webusb';
        endpointUrl?: string;
        supportsFlatbed?: boolean;
        supportsAdf?: boolean;
        supportsDuplex?: boolean;
        resolutions?: number[];
      }>;
      error?: string;
    }>;
    probe: (address: string) => Promise<{
      ok: boolean;
      scanner?: {
        id: string;
        name: string;
        manufacturer?: string;
        connection: 'usb' | 'wifi' | 'network';
        backend: 'escl';
        endpointUrl?: string;
        supportsFlatbed?: boolean;
        supportsAdf?: boolean;
        supportsDuplex?: boolean;
        resolutions?: number[];
      };
      error?: string;
    }>;
    scan: (payload: {
      deviceId: string;
      dpi?: number;
      colorMode?: 'color' | 'grayscale' | 'bw';
      source?: 'flatbed' | 'adf' | 'duplex';
      paperSize?: 'A4' | 'Letter' | 'Legal' | 'Auto';
    }) => Promise<{
      ok: boolean;
      pages?: Array<{ pageNumber: number; mimeType: string; imageDataUrl: string }>;
      error?: string;
    }>;
  };
}

export function getDocFlowNative(): DocFlowNativeBridge | null {
  if (typeof window === 'undefined') return null;
  const candidate = (window as unknown as { docflowNative?: DocFlowNativeBridge }).docflowNative;
  return candidate && candidate.isNativeDesktop ? candidate : null;
}
