'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('docflowNative', {
  isNativeDesktop: true,
  platform: process.platform,
  appVersion: '1.1.0',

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

  /** Open native OS file picker filtered to .pdf files */
  pickPdfFiles: () => ipcRenderer.invoke('docflow:pickPdfFiles'),

  /** Save modified/signed/locked PDF directly to disk with native OS Save As dialog */
  savePdfAs: (suggestedFileName, bytes) =>
    ipcRenderer.invoke('docflow:savePdfAs', {
      suggestedFileName,
      bytes: bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes),
    }),

  /** Open external URL (e.g. https://docflowpdf.online/) in the user's system browser */
  openExternal: (url) => ipcRenderer.invoke('docflow:openExternal', url),

  /** Print rendered PDF HTML document via native OS print dialog */
  printHtml: (html) => ipcRenderer.invoke('docflow:printHtml', html),

  /** Manually check for Windows/Linux desktop reader updates */
  checkForUpdates: () => ipcRenderer.invoke('docflow:checkForUpdates'),

  /** Native in-process USB DSC Token auto-detect and hardware signing (no localhost server required) */
  usbTokens: {
    listCertificates: () => ipcRenderer.invoke('docflow:usbList'),
    signAttrs: (payload) => ipcRenderer.invoke('docflow:usbSign', payload),
  },
});
