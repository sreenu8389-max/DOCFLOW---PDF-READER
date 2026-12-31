import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Heart,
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
  onOpenDonate?: () => void;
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
  onOpenDonate,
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

  // Simple, clean Android Reader home page in a distinct Warm Sage & Forest Emerald palette
  if (isNativeAndroid) {
    return (
      <div className="flex-1 overflow-y-auto bg-[#EEF4F0] dark:bg-[#0D1713] text-[#0F241D] dark:text-[#ECFDF5] px-4 pt-4 pb-8 w-full max-w-full overflow-x-hidden">
        <div className="max-w-lg mx-auto space-y-4">
          {/* Simple Hero Card */}
          <div className="bg-white dark:bg-[#14221C] rounded-2xl border border-[#C8DBCF] dark:border-[#243B31] p-4 shadow-xs space-y-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[#F3F8F5] dark:bg-[#1A2D25] ring-1 ring-[#C8DBCF] dark:ring-[#2A463A] p-1 flex items-center justify-center shrink-0 overflow-hidden">
                <img
                  src={logo123PdfWorld}
                  alt="123PDFWORLD"
                  className="w-full h-full object-contain"
                  draggable={false}
                />
              </div>
              <div className="min-w-0">
                <h1 className="text-base font-bold text-[#0F241D] dark:text-[#ECFDF5] leading-tight truncate">
                  123PDFWORLD Reader
                </h1>
                <p className="text-xs text-[#446256] dark:text-[#9FC2B3] mt-0.5 truncate">
                  Offline Viewer · OCR · Read Aloud · Sign &amp; Seal
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onTriggerOpenPicker}
              className="w-full h-12 rounded-xl bg-[#0F766E] active:bg-[#115E59] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm"
            >
              <FolderOpen className="w-5 h-5 shrink-0" />
              <span className="truncate">Open PDF from Phone</span>
            </button>

            {!isOnline && (
              <div className="flex items-center gap-1.5 text-xs text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2">
                <WifiOff className="w-4 h-4 shrink-0" />
                <span>Offline mode active — viewer, OCR &amp; Read Aloud work offline.</span>
              </div>
            )}
          </div>

          {/* Recent PDFs */}
          <div className="bg-white dark:bg-[#14221C] rounded-2xl border border-[#C8DBCF] dark:border-[#243B31] overflow-hidden shadow-xs">
            <div className="px-4 py-3 border-b border-[#DFECE4] dark:border-[#243B31] flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#0F241D] dark:text-[#ECFDF5]">Recent PDFs</h2>
              <span className="text-[11px] text-[#446256] dark:text-[#9FC2B3] shrink-0">
                {offlineDocs.length > 0 ? `${offlineDocs.length} local` : 'On device'}
              </span>
            </div>

            {offlineDocs.length > 0 ? (
              <div className="divide-y divide-[#E7F0EA] dark:divide-[#1F352C]">
                {offlineDocs.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => onOpenRecentDoc(doc)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 active:bg-[#F3F8F5] dark:active:bg-[#1B2E26] text-left min-h-[58px]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-11 rounded-lg bg-[#E6F3EE] dark:bg-[#1C332B] border border-[#C8DBCF] dark:border-[#2A463A] flex items-center justify-center shrink-0 overflow-hidden">
                        {doc.thumbnailDataUrl ? (
                          <img
                            src={doc.thumbnailDataUrl}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <FileText className="w-4 h-4 text-[#0F766E] dark:text-[#5EEAD4]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#0F241D] dark:text-[#ECFDF5] truncate">
                          {doc.title}
                        </div>
                        <div className="text-xs text-[#446256] dark:text-[#9FC2B3] mt-0.5 tabular-nums">
                          {doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'} · {formatBytes(doc.fileSize)}
                        </div>
                      </div>
                    </div>
                    <span className="px-3 py-1.5 rounded-lg bg-[#E6F3EE] dark:bg-[#1C332B] text-[#0F766E] dark:text-[#5EEAD4] text-xs font-semibold shrink-0">
                      Open
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="px-4 py-6 text-center space-y-1.5">
                <BookOpen className="w-6 h-6 text-[#8EB3A3] mx-auto" />
                <p className="text-xs font-semibold text-[#2E4A3E] dark:text-[#B9D8CA]">
                  No recent PDFs yet
                </p>
                <p className="text-[11px] text-[#557366] dark:text-[#8FB4A4]">
                  Tap &ldquo;Open PDF from Phone&rdquo; or open any PDF from Files, WhatsApp, or Gmail.
                </p>
              </div>
            )}
          </div>

          {/* Simple Quick Footer Actions */}
          <div className="flex flex-col gap-2">
            {!isAirGapped && onOpenDonate && (
              <button
                type="button"
                onClick={onOpenDonate}
                className="w-full h-11 rounded-xl bg-white dark:bg-[#14221C] border border-[#C8DBCF] dark:border-[#243B31] active:bg-[#F3F8F5] text-xs font-semibold text-[#0F766E] dark:text-[#5EEAD4] inline-flex items-center justify-center gap-2"
              >
                <Heart className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                <span className="truncate">Support / Donate — Keep 123PDFWORLD Free</span>
              </button>
            )}

            {!isAirGapped && isOnline && (
              <button
                type="button"
                onClick={onSwitchToFullStudio}
                className="w-full h-11 rounded-xl bg-white dark:bg-[#14221C] border border-[#C8DBCF] dark:border-[#243B31] active:bg-[#F3F8F5] text-xs font-semibold text-[#1D3A2F] dark:text-[#CFE6DC] inline-flex items-center justify-center gap-2"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#5EEAD4] shrink-0" />
                <span className="truncate">Open Online 123pdfworld.com Studio</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Simple, clean Desktop & Chrome Extension Reader home page in a distinct Warm Sage & Forest Emerald palette
  return (
    <div
      className="flex-1 overflow-y-auto bg-[#EEF4F0] dark:bg-[#0D1713] text-[#0F241D] dark:text-[#ECFDF5] px-4 sm:px-8 py-6 sm:py-10"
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
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Clean Minimal Hero & Dropzone (like website, distinct Sage & Emerald color theme) */}
        <div
          className={`rounded-2xl border-2 border-dashed bg-white dark:bg-[#14221C] p-6 sm:p-9 text-center transition-all shadow-xs ${
            dragging
              ? 'border-[#0F766E] bg-[#E6F4F0] dark:bg-[#183029] scale-[1.004]'
              : 'border-[#BFD6C9] dark:border-[#2A463A] hover:border-[#0F766E]'
          }`}
        >
          <div className="w-14 h-14 rounded-2xl bg-[#F3F8F5] dark:bg-[#1A2D25] ring-1 ring-[#C8DBCF] dark:ring-[#2A463A] p-1.5 flex items-center justify-center mx-auto mb-3.5 overflow-hidden">
            <img
              src={logo123PdfWorld}
              alt="123PDFWORLD"
              className="w-full h-full object-contain"
              draggable={false}
            />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F241D] dark:text-[#ECFDF5] tracking-tight">
            {isChromeExtension
              ? '123PDFWORLD Chrome PDF Reader'
              : '123PDFWORLD Offline PDF Reader'}
          </h1>
          <p className="text-sm text-[#446256] dark:text-[#9FC2B3] max-w-lg mx-auto mt-1.5">
            Fast offline reading, OCR &amp; Read Aloud in 22+ languages, multi-DSC incremental signing, and Blockchain PDF protection.
          </p>

          {(tokenCertCount > 0 || connectedUsbCount > 0) && (
            <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-[#E6F4F0] dark:bg-[#17322A] border border-[#99D5C6] dark:border-[#265648] text-xs font-semibold text-[#0F4C43] dark:text-[#86EFAC]">
              <Usb className="w-4 h-4 text-[#0F766E] dark:text-[#5EEAD4] shrink-0" />
              {tokenCertCount > 0 ? (
                <span>
                  USB DSC Token Ready: {tokenCertCount}{' '}
                  {tokenCertCount === 1 ? 'certificate' : 'certificates'}
                  {hardwareCerts[0]?.commonName ? ` (${hardwareCerts[0].commonName})` : ''}
                </span>
              ) : (
                <span>
                  USB Token Detected ({usbTokens.usbDevices[0]?.brandLabel || usbTokens.usbDevices[0]?.productName}) — open a PDF to sign
                </span>
              )}
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onTriggerOpenPicker}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold shadow-sm"
            >
              <FolderOpen className="w-4 h-4" />
              Open PDF from Computer
            </button>
            {!isAirGapped && (
              <button
                type="button"
                onClick={onSwitchToFullStudio}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F3F8F5] dark:bg-[#1A2D25] hover:bg-[#E4EFE8] dark:hover:bg-[#223B31] text-[#0F241D] dark:text-[#ECFDF5] border border-[#C8DBCF] dark:border-[#2A463A] text-sm font-semibold"
              >
                <ExternalLink className="w-4 h-4 text-[#0F766E] dark:text-[#5EEAD4]" />
                Online Studio
              </button>
            )}
            {!isAirGapped && onOpenDonate && (
              <button
                type="button"
                onClick={onOpenDonate}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-[#14221C] hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-700 dark:text-rose-300 border border-[#C8DBCF] dark:border-[#2A463A] text-sm font-semibold transition-colors"
              >
                <Heart className="w-4 h-4 text-rose-600" />
                Donate
              </button>
            )}
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-[#557366] dark:text-[#8FB4A4]">
            <span>
              {isChromeExtension
                ? 'Drop any .pdf here or press Ctrl+O'
                : 'Drop any .pdf file here or press Ctrl+O'}
            </span>
            {!isOnline && (
              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-medium">
                <WifiOff className="w-3.5 h-3.5" />
                Offline Mode Active
              </span>
            )}
          </div>

          {!isNativeDesktop && (
            <div className="mt-5 pt-4 border-t border-[#E4EFE8] dark:border-[#21382F] flex flex-wrap items-center justify-center gap-2">
              <span className="text-xs font-medium text-[#557366] dark:text-[#8FB4A4] mr-1">Offline Apps:</span>
              <button
                type="button"
                onClick={() => void downloadLatestReaderAsset('windows')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F3F8F5] dark:bg-[#1A2D25] hover:bg-[#E4EFE8] text-[#0F241D] dark:text-[#ECFDF5] text-xs font-semibold border border-[#C8DBCF] dark:border-[#2A463A]"
              >
                <Laptop className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#5EEAD4]" />
                Windows
                <Download className="w-3 h-3 opacity-70" />
              </button>
              <button
                type="button"
                onClick={() => void downloadLatestReaderAsset('android')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F3F8F5] dark:bg-[#1A2D25] hover:bg-[#E4EFE8] text-[#0F241D] dark:text-[#ECFDF5] text-xs font-semibold border border-[#C8DBCF] dark:border-[#2A463A]"
              >
                <Smartphone className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#5EEAD4]" />
                Android
                <Download className="w-3 h-3 opacity-70" />
              </button>
              <button
                type="button"
                onClick={() => void downloadLatestReaderAsset('appimage')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F3F8F5] dark:bg-[#1A2D25] hover:bg-[#E4EFE8] text-[#0F241D] dark:text-[#ECFDF5] text-xs font-semibold border border-[#C8DBCF] dark:border-[#2A463A]"
              >
                <Terminal className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#5EEAD4]" />
                Linux
                <Download className="w-3 h-3 opacity-70" />
              </button>
            </div>
          )}
        </div>

        {/* Minimal 4-Item Capability Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { icon: Highlighter, title: 'View, OCR & Read Aloud', sub: '22+ languages offline' },
            { icon: Award, title: 'Multi-DSC & MCA Sign', sub: 'USB token incremental sign' },
            { icon: Lock, title: 'Lock & Blockchain Seal', sub: '128-bit + SHA-256 Merkle' },
            { icon: ShieldCheck, title: isAirGapped ? 'Air-Gapped Local' : '100% Private Local', sub: 'Zero server uploads' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white dark:bg-[#14221C] rounded-xl border border-[#C8DBCF] dark:border-[#243B31] px-3.5 py-3 flex items-center gap-2.5"
              >
                <div className="w-8 h-8 rounded-lg bg-[#E6F3EE] dark:bg-[#1C332B] text-[#0F766E] dark:text-[#5EEAD4] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#0F241D] dark:text-[#ECFDF5] truncate">{item.title}</div>
                  <div className="text-[11px] text-[#557366] dark:text-[#8FB4A4] truncate">{item.sub}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Recent Offline Local PDFs */}
        {offlineDocs.length > 0 && (
          <div className="bg-white dark:bg-[#14221C] rounded-2xl border border-[#C8DBCF] dark:border-[#243B31] overflow-hidden shadow-xs">
            <div className="px-5 py-3 border-b border-[#DFECE4] dark:border-[#243B31] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0F766E] dark:text-[#5EEAD4]" />
                <h2 className="text-sm font-semibold text-[#0F241D] dark:text-[#ECFDF5]">Recent Local PDFs</h2>
              </div>
              <span className="text-xs text-[#557366] dark:text-[#8FB4A4]">Stored on this device</span>
            </div>
            <div className="divide-y divide-[#E7F0EA] dark:divide-[#1F352C]">
              {offlineDocs.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => onOpenRecentDoc(doc)}
                  className="w-full px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#F3F8F5] dark:hover:bg-[#1B2E26] transition-colors text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-11 rounded-lg bg-[#E6F3EE] dark:bg-[#1C332B] border border-[#C8DBCF] dark:border-[#2A463A] flex items-center justify-center shrink-0 overflow-hidden">
                      {doc.thumbnailDataUrl ? (
                        <img
                          src={doc.thumbnailDataUrl}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <FileText className="w-4 h-4 text-[#0F766E] dark:text-[#5EEAD4]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#0F241D] dark:text-[#ECFDF5] truncate">
                        {doc.title}
                      </div>
                      <div className="text-xs text-[#557366] dark:text-[#8FB4A4] flex items-center gap-2 mt-0.5 tabular-nums">
                        <span>{doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'}</span>
                        <span>·</span>
                        <span>{formatBytes(doc.fileSize)}</span>
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E6F3EE] dark:bg-[#1C332B] text-[#0F766E] dark:text-[#5EEAD4] text-xs font-semibold shrink-0">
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
