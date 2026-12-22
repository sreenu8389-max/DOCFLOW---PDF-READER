'use strict';

const { contextBridge, ipcRenderer } = require('electron');

let resolvedVersion = '1.2.5';
try {
  resolvedVersion = require('./package.json').version || '1.2.5';
} catch {
  // fallback
}

let resolvedPolicy = {
  airGapMode: false,
  disableUpdates: false,
  disableExternalLinks: false,
  disableWebHandoff: false,
  lowRamMode: false,
  totalRamMb: 0,
  policySource: 'default',
};
try {
  const { resolveDesktopPolicy } = require('./policyEngine.cjs');
  const p = resolveDesktopPolicy();
  resolvedPolicy = {
    airGapMode: Boolean(p.airGapMode),
    disableUpdates: Boolean(p.disableUpdates),
    disableExternalLinks: Boolean(p.disableExternalLinks),
    disableWebHandoff: Boolean(p.disableWebHandoff),
    lowRamMode: Boolean(p.lowRamMode),
    totalRamMb: Number(p.totalRamMb) || 0,
    policySource: String(p.policySource || 'default'),
  };
} catch {
  // fallback
}

contextBridge.exposeInMainWorld('docflowNative', {
  isNativeDesktop: true,
  platform: process.platform,
  appVersion: resolvedVersion,
  policy: resolvedPolicy,
  getPolicy: () => ipcRenderer.invoke('docflow:getPolicy'),

  /** Retrieve any .pdf files passed via OS double-click / command line at startup */
  getPendingPdfs: () => ipcRenderer.invoke('docflow:getPendingPdfs'),

  /** Subscribe to OS double-clicked .pdf files while the Reader is already open */
  onOpenPdf: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, payload) => {
      callback(payload);
    };
    ipcRenderer.on('docflow:open-pdf', listener);
    return () => {
      ipcRenderer.removeListener('docflow:open-pdf', listener);
    };
  },

  /** Subscribe to native menu bar File actions (save, save-as, print, export-png, find, properties, close-doc) */
  onMenuAction: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, action) => {
      callback(action);
    };
    ipcRenderer.on('docflow:menu-action', listener);
    return () => {
      ipcRenderer.removeListener('docflow:menu-action', listener);
    };
  },

  /** Open native OS file picker filtered to .pdf files */
  pickPdfFiles: () => ipcRenderer.invoke('docflow:pickPdfFiles'),

  /** Save modified PDF directly back to an existing file path on disk */
  savePdfDirect: (filePath, bytes) =>
    ipcRenderer.invoke('docflow:savePdfDirect', {
      filePath,
      bytes: bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes),
    }),

  /** Save modified/signed/locked PDF directly to disk with native OS Save As dialog */
  savePdfAs: (suggestedFileName, bytes) =>
    ipcRenderer.invoke('docflow:savePdfAs', {
      suggestedFileName,
      bytes: bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes),
    }),

  /** Open external URL (e.g. https://123pdfworld.com/) in the user's system browser */
  openExternal: (url) => ipcRenderer.invoke('docflow:openExternal', url),

  /** Invoke native OS Share Sheet (Windows 10/11 WinRT Share UI) for sharing a PDF file */
  sharePdf: (fileName, bytes) =>
    ipcRenderer.invoke('docflow:sharePdf', {
      fileName: typeof fileName === 'string' ? fileName : 'Document.pdf',
      bytes: bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes),
    }),

  /** Invoke native OS Share Sheet (Windows 10/11 WinRT Share UI) for sharing text / app link */
  shareText: (title, text, url) =>
    ipcRenderer.invoke('docflow:shareText', {
      title: typeof title === 'string' ? title : '123PDFWORLD PDF Reader',
      text: typeof text === 'string' ? text : '',
      url: typeof url === 'string' ? url : 'https://123pdfworld.com',
    }),

  /** Highlight a staged or saved PDF in Windows Explorer / Linux file manager */
  revealInFolder: (payload) =>
    ipcRenderer.invoke('docflow:revealInFolder', {
      filePath: payload?.filePath || '',
      fileName: payload?.fileName || 'Document.pdf',
      bytes: payload?.bytes
        ? payload.bytes instanceof Uint8Array
          ? payload.bytes
          : new Uint8Array(payload.bytes)
        : null,
    }),

  /** Launch Windows Bluetooth File Transfer wizard (fsquirt.exe) for a PDF */
  sendBluetooth: (payload) =>
    ipcRenderer.invoke('docflow:sendBluetooth', {
      filePath: payload?.filePath || '',
      fileName: payload?.fileName || 'Document.pdf',
      bytes: payload?.bytes
        ? payload.bytes instanceof Uint8Array
          ? payload.bytes
          : new Uint8Array(payload.bytes)
        : null,
    }),

  /** Stage current PDF bytes on loopback and open https://123pdfworld.com directly in the web editor */
  handoffPdfToWeb: (bytes, title) =>
    ipcRenderer.invoke('docflow:handoffPdfToWeb', {
      bytes: bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes),
      title: typeof title === 'string' ? title : 'Document',
    }),

  /** Print rendered PDF HTML document via visible Print Preview & native OS print dialog */
  printHtml: (html) => ipcRenderer.invoke('docflow:printHtml', { html }),

  /** Print PDF with visible preview, native print dialog, and optional system PDF viewer fallback */
  printPdf: (payload) =>
    ipcRenderer.invoke('docflow:printHtml', {
      html: payload?.html || '',
      title: payload?.title || 'Document',
      pdfBytes: payload?.pdfBytes
        ? payload.pdfBytes instanceof Uint8Array
          ? payload.pdfBytes
          : new Uint8Array(payload.pdfBytes)
        : null,
    }),

  /** Manually check for Windows/Linux desktop reader updates */
  checkForUpdates: () => ipcRenderer.invoke('docflow:checkForUpdates'),

  /** Native offline OS speech synthesis fallback (English + all 22 Indian languages) */
  speakText: (payload) => ipcRenderer.invoke('docflow:speakText', payload),
  stopSpeak: () => ipcRenderer.invoke('docflow:stopSpeak'),

  /** Native in-process USB DSC Token auto-detect and hardware signing (no localhost server required) */
  usbTokens: {
    listCertificates: () => ipcRenderer.invoke('docflow:usbList'),
    signAttrs: (payload) => ipcRenderer.invoke('docflow:usbSign', payload),
    signCms: (payload) =>
      ipcRenderer.invoke('docflow:usbSignCms', {
        thumbprint: payload?.thumbprint || '',
        dataBytes:
          payload?.dataBytes instanceof Uint8Array
            ? payload.dataBytes
            : new Uint8Array(payload?.dataBytes || []),
        pin: payload?.pin || '',
      }),
  },

  /** Native USB, Network (LAN), and Wi-Fi (eSCL/AirScan) physical scanner & MFP bridge */
  scanners: {
    list: () => ipcRenderer.invoke('docflow:scannerList'),
    probe: (address) => ipcRenderer.invoke('docflow:scannerProbe', { address }),
    scan: (payload) => ipcRenderer.invoke('docflow:scannerScan', payload),
  },
});
