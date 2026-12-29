import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  CloudUpload,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Highlighter,
  Laptop,
  Lock,
  PenTool,
  ShieldCheck,
  Smartphone,
  Terminal,
  Usb,
  WifiOff,
} from 'lucide-react';
import type { DocFlowDocument } from '../types/docflow';
import { getDocFlowNative } from '../types/docflowNative';
import { useUsbTokenAutoDetect } from '../lib/usbTokenBridge';
import { downloadLatestReaderAsset } from './DownloadReaderButton';
import logo123PdfWorld from '../assets/logo-123pdfworld.png';

interface StandaloneReaderHomeProps {
  documents: DocFlowDocument[];
  isOnline: boolean;
  onOpenLocalFiles: (files: FileList | File[]) => void;
  onTriggerOpenPicker: () => void;
  onOpenRecentDoc: (docItem: DocFlowDocument) => void;
  onSwitchToFullStudio: () => void;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const StandaloneReaderHome: React.FC<StandaloneReaderHomeProps> = ({
  documents,
  isOnline,
  onOpenLocalFiles,
  onTriggerOpenPicker,
  onOpenRecentDoc,
  onSwitchToFullStudio,
}) => {
  const [dragging, setDragging] = useState(false);
  const usbTokens = useUsbTokenAutoDetect(true);
  const nativeBridge = getDocFlowNative();
  const isNativeDesktop = Boolean(nativeBridge?.isNativeDesktop);
  const isAirGapped = Boolean(
    nativeBridge?.policy?.airGapMode || nativeBridge?.policy?.disableWebHandoff,
  );
  const isNativeAndroid = nativeBridge?.platform === 'android';
  const isChromeExtension = nativeBridge?.platform === 'chrome-extension';

  const offlineDocs = documents.filter((d) => d.cachedOffline).slice(0, 12);
  const hardwareCerts = usbTokens.certificates.filter((c) => c.isHardwareToken);
  const tokenCertCount = hardwareCerts.length;
  const connectedUsbCount = usbTokens.usbDevices.length;

  // Clean, touch-first mobile layout for Android Reader & narrow mobile screens
  if (isNativeAndroid) {
    return (
      <div className="flex-1 overflow-y-auto bg-slate-100 px-4 pt-4 pb-8">
        <div className="max-w-lg mx-auto space-y-4">
          {/* Primary Action Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3.5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-slate-50 ring-1 ring-slate-200 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                <img
                  src={logo123PdfWorld}
                  alt="123PDFWORLD"
                  className="w-full h-full object-contain"
                  draggable={false}
                />
              </div>
              <div className="min-w-0">
                <h1 className="text-base font-bold text-slate-900 leading-tight">
                  123PDFWORLD Reader
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Offline PDF Viewer · OCR · Read Aloud (22+ Languages)
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onTriggerOpenPicker}
              className="w-full h-13 rounded-xl bg-blue-600 active:bg-blue-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm"
            >
              <FolderOpen className="w-5 h-5" />
              <span>Open PDF from Phone</span>
            </button>

            {!isOnline && (
              <div className="flex items-center gap-1.5 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                <WifiOff className="w-4 h-4 shrink-0" />
                <span>Offline mode active — viewer, Indian OCR &amp; Read Aloud work offline.</span>
              </div>
            )}
          </div>

          {/* Recent PDFs Front-and-Center */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Recent PDFs</h2>
              <span className="text-[11px] text-slate-500">
                {offlineDocs.length > 0 ? `${offlineDocs.length} saved locally` : 'Local device'}
              </span>
            </div>

            {offlineDocs.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {offlineDocs.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => onOpenRecentDoc(doc)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 active:bg-slate-50 text-left min-h-[60px]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-12 rounded-lg bg-red-50 border border-red-100 flex items-center justify-center shrink-0 overflow-hidden">
                        {doc.thumbnailDataUrl ? (
                          <img
                            src={doc.thumbnailDataUrl}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <FileText className="w-5 h-5 text-red-600" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {doc.title}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                          {formatBytes(doc.fileSize)}
                        </div>
                      </div>
                    </div>
                    <span className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold shrink-0">
                      Open
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="px-4 py-6 text-center space-y-1.5">
                <BookOpen className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-xs font-medium text-slate-600">No recent PDFs yet</p>
                <p className="text-[11px] text-slate-400">
                  Tap &ldquo;Open PDF from Phone&rdquo; or open any PDF from Files, WhatsApp, or Gmail.
                </p>
              </div>
            )}
          </div>

          {/* Compact Capabilities Summary */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { icon: BookOpen, label: 'Read Aloud', sub: '22+ Languages', cls: 'text-blue-600 bg-blue-50' },
              { icon: Highlighter, label: 'Indian OCR', sub: 'Offline Scan', cls: 'text-indigo-600 bg-indigo-50' },
              { icon: Lock, label: 'Sign & Lock', sub: 'eSign & .p12', cls: 'text-emerald-600 bg-emerald-50' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="bg-white rounded-xl border border-slate-200 p-3 text-center space-y-1"
                >
                  <div className={`w-8 h-8 rounded-lg mx-auto flex items-center justify-center ${item.cls}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="text-xs font-semibold text-slate-900">{item.label}</div>
                  <div className="text-[10px] text-slate-500">{item.sub}</div>
                </div>
              );
            })}
          </div>

          {!isAirGapped && isOnline && (
            <button
              type="button"
              onClick={onSwitchToFullStudio}
              className="w-full h-11 rounded-xl bg-white border border-slate-200 active:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-2"
            >
              <ExternalLink className="w-3.5 h-3.5 text-emerald-600" />
              <span>Open Full 123pdfworld.com Online Studio</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex-1 overflow-y-auto bg-slate-100/80 px-4 sm:px-8 py-6 sm:py-10"
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (e.dataTransfer.files?.length) {
          onOpenLocalFiles(e.dataTransfer.files);
        }
      }}
    >
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Dropzone Hero Card */}
        <div
          className={`rounded-2xl border-2 border-dashed bg-white p-7 sm:p-10 text-center transition-all shadow-xs ${
            dragging
              ? 'border-blue-600 bg-blue-50/70 scale-[1.005]'
              : 'border-slate-300 hover:border-blue-400'
          }`}
        >
          <div className="w-16 h-16 rounded-2xl bg-white ring-1 ring-slate-200 p-1.5 flex items-center justify-center mx-auto shadow-md shadow-blue-600/10 mb-4 overflow-hidden">
            <img
              src={logo123PdfWorld}
              alt="123PDFWORLD"
              className="w-full h-full object-contain"
              draggable={false}
            />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {isChromeExtension
              ? '123PDFWORLD Chrome Offline PDF Reader'
              : '123PDFWORLD Offline PDF Reader'}
          </h1>
          <p className="text-sm text-slate-600 max-w-xl mx-auto mt-2">
            Lightweight standalone reader for local PDFs — crisp HiDPI zoom (up to 500%), offline OCR &amp; Read Aloud across English and all 22 Indian languages, highlights, 128-bit password lock, and eSign / certificate signing 100% offline.
          </p>

          {(tokenCertCount > 0 || connectedUsbCount > 0) && (
            <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900">
              <Usb className="w-4 h-4 text-emerald-600 shrink-0" />
              {tokenCertCount > 0 ? (
                <span>
                  USB DSC Token Auto-Detected: {tokenCertCount}{' '}
                  {tokenCertCount === 1 ? 'digital certificate' : 'digital certificates'} ready to sign
                  {hardwareCerts[0]?.commonName ? ` (${hardwareCerts[0].commonName})` : ''}
                </span>
              ) : (
                <span>
                  USB Hardware Token Detected ({usbTokens.usbDevices[0]?.brandLabel || usbTokens.usbDevices[0]?.productName}) — open a PDF and click Certificate Sign
                </span>
              )}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onTriggerOpenPicker}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm"
            >
              <FolderOpen className="w-4 h-4" />
              Open PDF from Computer
            </button>
            {!isAirGapped && (
              <button
                type="button"
                onClick={onSwitchToFullStudio}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-semibold"
              >
                <ExternalLink className="w-4 h-4 text-emerald-600" />
                Open Online 123pdfworld.com Studio
              </button>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span>
              {isChromeExtension
                ? 'Drop any .pdf file here, press Ctrl+O, or right-click any PDF link in Chrome'
                : 'Drop any .pdf file here or press Ctrl+O'}
            </span>
            {!isOnline && (
              <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                <WifiOff className="w-3.5 h-3.5" />
                Offline Mode Active — Reader tools ready
              </span>
            )}
          </div>

          {!isNativeDesktop && (
            <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-center gap-2">
              <span className="text-xs font-medium text-slate-500 mr-1">Download Offline App:</span>
              <button
                type="button"
                onClick={() => void downloadLatestReaderAsset('windows')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 text-xs font-semibold border border-slate-200 transition-colors"
              >
                <Laptop className="w-3.5 h-3.5 text-blue-600" />
                Windows (.exe)
                <Download className="w-3 h-3 opacity-70" />
              </button>
              <button
                type="button"
                onClick={() => void downloadLatestReaderAsset('android')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold border border-emerald-200 transition-colors"
              >
                <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                Android (.apk)
                <Download className="w-3 h-3 opacity-70" />
              </button>
              <button
                type="button"
                onClick={() => void downloadLatestReaderAsset('appimage')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-semibold border border-slate-200 transition-colors"
              >
                <Terminal className="w-3.5 h-3.5 text-slate-600" />
                Linux (.AppImage)
                <Download className="w-3 h-3 opacity-70" />
              </button>
            </div>
          )}
        </div>

        {/* Core Built-In Offline Capabilities */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            {
              icon: Highlighter,
              iconClass: 'bg-amber-100 text-amber-700',
              title: 'Crisp View, OCR & Read Aloud',
              desc: 'HiDPI zoom up to 500%, pinch/wheel zoom, offline OCR & Read Aloud for all 22 Indian languages, tints & highlights.',
            },
            {
              icon: Lock,
              iconClass: 'bg-rose-100 text-rose-700',
              title: 'Lock PDF Offline',
              desc: '128-bit password protection & print/copy/edit restrictions readable in Adobe Reader.',
            },
            {
              icon: Award,
              iconClass: 'bg-indigo-100 text-indigo-700',
              title: 'USB DSC & Certificate Sign',
              desc: 'Auto-detect USB tokens (ePass2003, ProxKey, SafeNet, YubiKey), eSign, or .p12/.pfx certificates.',
            },
            isAirGapped
              ? {
                  icon: ShieldCheck,
                  iconClass: 'bg-emerald-100 text-emerald-700',
                  title: 'Air-Gapped & Local-Only',
                  desc: 'Zero outbound network pings, zero cloud uploads — hardened for BOSS Linux, NICNET, and offline workstations.',
                }
              : {
                  icon: CloudUpload,
                  iconClass: 'bg-emerald-100 text-emerald-700',
                  title: isNativeDesktop ? 'Open in Online Studio' : 'Upload to Drive',
                  desc: isNativeDesktop
                    ? 'Launch 123pdfworld.com in your browser anytime for Google Drive sync, OCR, Merge & Office Convert.'
                    : '1-click upload to Google Drive and open in 123pdfworld.com for OCR, Edit & Convert.',
                },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 shadow-2xs"
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${card.iconClass}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <h2 className="text-sm font-semibold text-slate-900">{card.title}</h2>
                <p className="text-xs text-slate-600 leading-relaxed">{card.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Recent Offline Local PDFs */}
        {offlineDocs.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <h2 className="text-sm font-semibold text-slate-900">Recent Offline PDFs</h2>
              </div>
              <span className="text-xs text-slate-500">Stored locally on this device</span>
            </div>
            <div className="divide-y divide-slate-100">
              {offlineDocs.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => onOpenRecentDoc(doc)}
                  className="w-full px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-11 rounded-lg bg-red-50 border border-red-100 flex items-center justify-center shrink-0 overflow-hidden">
                      {doc.thumbnailDataUrl ? (
                        <img
                          src={doc.thumbnailDataUrl}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <FileText className="w-4 h-4 text-red-600" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {doc.title}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                        <span>{doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'}</span>
                        <span>·</span>
                        <span>{formatBytes(doc.fileSize)}</span>
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold shrink-0">
                    <PenTool className="w-3 h-3" />
                    Open
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
