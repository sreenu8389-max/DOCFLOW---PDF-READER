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
  | 'close-doc';

export interface DocFlowNativeBridge {
  isNativeDesktop: true;
  platform: string;
  appVersion: string;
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
  }) => Promise<{ ok: boolean; error?: string }>;
  stopSpeak?: () => Promise<void>;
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
  };
}

export function getDocFlowNative(): DocFlowNativeBridge | null {
  if (typeof window === 'undefined') return null;
  const candidate = (window as unknown as { docflowNative?: DocFlowNativeBridge }).docflowNative;
  return candidate && candidate.isNativeDesktop ? candidate : null;
}
