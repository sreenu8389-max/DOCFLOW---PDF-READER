import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  HardDrive,
  Laptop,
  Monitor,
  Smartphone,
  Terminal,
  Usb,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import {
  buildLinuxReaderInstallerScript,
  buildLinuxUsbBridgeScript,
  buildWindowsPdfIconFixScript,
  buildWindowsReaderInstallerScript,
  buildWindowsUsbBridgeScript,
  downloadTextFile,
} from '../lib/desktopInstallers';
import { getDocFlowNative } from '../types/docflowNative';

interface PWAInstallButtonProps {
  variant?: 'header' | 'sidebar';
}

type InstallTab = 'windows' | 'linux' | 'mobile';

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, platform, offlineReady, install } = usePWAInstall();
  const [openModal, setOpenModal] = useState(false);
  const [activeTab, setActiveTab] = useState<InstallTab>('windows');
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (platform === 'linux') setActiveTab('linux');
    else if (platform === 'ios' || platform === 'android') setActiveTab('mobile');
    else setActiveTab('windows');
  }, [platform]);

  // Already running inside the compiled native desktop app (.exe / .AppImage / .deb)
  if (getDocFlowNative()?.isNativeDesktop) {
    return null;
  }

  // Hide header install button when already running in standalone mode; keep sidebar helper on desktop so Windows/Linux users can enable USB Token Auto-Detect or repair .pdf icons
  if (isInstalled && (variant === 'header' || (platform !== 'windows' && platform !== 'linux'))) {
    return null;
  }

  const handleDirectInstall = async () => {
    if (!isInstallable) {
      setOpenModal(true);
      return;
    }
    setInstalling(true);
    try {
      const accepted = await install();
      if (accepted) {
        setOpenModal(false);
      }
    } finally {
      setInstalling(false);
    }
  };

  const handleDownloadWindowsReaderScript = () => {
    const script = buildWindowsReaderInstallerScript();
    downloadTextFile('Install-DocFlow-Reader-Windows.cmd', script, 'text/plain;charset=utf-8');
  };

  const handleDownloadWindowsUsbBridge = () => {
    const script = buildWindowsUsbBridgeScript();
    downloadTextFile('Enable-DocFlow-USB-Token-Windows.cmd', script, 'text/plain;charset=utf-8');
  };

  const handleDownloadWindowsPdfIconFix = () => {
    const script = buildWindowsPdfIconFixScript();
    downloadTextFile('Fix-DocFlow-PDF-Icons-Windows.cmd', script, 'text/plain;charset=utf-8');
  };

  const handleDownloadLinuxReaderScript = () => {
    const script = buildLinuxReaderInstallerScript();
    downloadTextFile('install-docflow-reader-linux.sh', script, 'application/x-sh;charset=utf-8');
  };

  const handleDownloadLinuxUsbBridge = () => {
    const script = buildLinuxUsbBridgeScript();
    downloadTextFile('enable-docflow-usb-token-linux.sh', script, 'application/x-sh;charset=utf-8');
  };

  const linuxRunCommand =
    'chmod +x ~/Downloads/install-docflow-reader-linux.sh && ~/Downloads/install-docflow-reader-linux.sh';
  const windowsRunCommand = '"%USERPROFILE%\\Downloads\\Install-DocFlow-Reader-Windows.cmd"';

  const copyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <>
      {variant === 'sidebar' ? (
        <button
          type="button"
          onClick={() => setOpenModal(true)}
          className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-semibold text-blue-700 bg-blue-50/90 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors whitespace-nowrap"
        >
          <span className="inline-flex items-center gap-2">
            <Download className="w-3.5 h-3.5 text-blue-600" />
            {isInstalled ? 'USB Token & PDF Icons' : 'Install PDF Reader'}
          </span>
          {offlineReady && (
            <span className="text-[11px] font-medium text-emerald-700">Ready</span>
          )}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpenModal(true)}
          title="Install Lightweight DocFlow Offline PDF Reader + USB Token Auto-Detect"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-blue-600" />
          <span className="hidden sm:inline">Install Reader</span>
          <span className="sm:hidden">Reader</span>
        </button>
      )}

      {openModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
          onClick={() => setOpenModal(false)}
        >
          <div
            className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Monitor className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-slate-900 truncate">
                    DocFlow Standalone PDF Reader Installer
                  </h2>
                  <p className="text-xs text-slate-500 truncate">
                    Reader-only offline install + USB DSC token auto-detect (studio tools stay online)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpenModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg"
                aria-label="Close installer modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Offline Cache Status & Native 1-Click Install Banner */}
            <div className="px-5 pt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2.5 text-xs">
                  <HardDrive className={`w-4 h-4 shrink-0 ${offlineReady ? 'text-emerald-600' : 'text-blue-600'}`} />
                  <div>
                    <div className="font-medium text-slate-900">
                      {offlineReady ? 'Lightweight Offline Reader Ready' : 'Caching Lightweight PDF Reader...'}
                    </div>
                    <div className="text-slate-500">
                      Installs ONLY View, Highlight, Lock, eSign, X.509 &amp; USB DSC Token Sign offline.
                    </div>
                  </div>
                </div>
                {offlineReady && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Reader Cached
                  </span>
                )}
              </div>

              {isInstallable && (
                <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-blue-600 text-white">
                  <div className="text-xs space-y-0.5">
                    <div className="font-semibold text-sm">Instant Standalone Reader Install</div>
                    <div className="text-blue-100">
                      Installs DocFlow PDF Reader directly to Start Menu / Applications with .pdf opening.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleDirectInstall}
                    disabled={installing}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-white text-blue-700 hover:bg-blue-50 rounded-lg shadow-sm whitespace-nowrap disabled:opacity-60"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {installing ? 'Installing...' : 'Install Reader'}
                  </button>
                </div>
              )}

              {/* OS Tabs */}
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setActiveTab('windows')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium transition-colors ${
                    activeTab === 'windows'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  Windows
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('linux')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium transition-colors ${
                    activeTab === 'linux'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5" />
                  Linux
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('mobile')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium transition-colors ${
                    activeTab === 'mobile'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  Android / iOS
                </button>
              </div>
            </div>

            {/* Tab Content */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs text-slate-600">
              {activeTab === 'windows' && (
                <>
                  <div className="p-3.5 rounded-xl border border-blue-200 bg-blue-50/60 space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h4 className="text-xs font-semibold text-slate-900">
                          Recommended: Windows Standalone Reader + USB DSC Installer (.cmd)
                        </h4>
                        <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                          Installs ONLY <strong>DocFlow PDF Reader</strong> (no full-app offline install), sets crisp <span className="font-mono">.pdf</span> file icons, and enables automatic USB DSC token detection (ePass2003, ProxKey, SafeNet eToken, Watchdata, YubiKey).
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleDownloadWindowsReaderScript}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap shrink-0 shadow-xs"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download Reader .cmd
                      </button>
                    </div>
                    <div className="flex items-center gap-2 bg-slate-900 text-slate-100 px-3 py-2 rounded-lg font-mono text-[11px]">
                      <code className="flex-1 overflow-x-auto whitespace-nowrap">{windowsRunCommand}</code>
                      <button
                        type="button"
                        onClick={() => copyCommand(windowsRunCommand)}
                        className="p-1 text-slate-400 hover:text-white shrink-0"
                        title="Copy Command Prompt command"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/70 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h4 className="text-xs font-semibold text-emerald-950 flex items-center gap-1.5">
                          <Usb className="w-3.5 h-3.5 text-emerald-700" />
                          Enable USB Token Auto-Detect Only (Already Installed via Browser)
                        </h4>
                        <p className="text-[11px] text-emerald-900/90 mt-0.5 leading-relaxed">
                          Runs the local Windows Certificate Store bridge (<span className="font-mono">127.0.0.1:47219</span>) so plugged-in USB DSC tokens auto-appear inside Certificate Sign without admin rights.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleDownloadWindowsUsbBridge}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg whitespace-nowrap shrink-0 shadow-xs"
                      >
                        <Usb className="w-3.5 h-3.5" />
                        USB Service (.cmd)
                      </button>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl border border-indigo-200 bg-indigo-50/70 space-y-1.5">
                    <h4 className="text-xs font-semibold text-indigo-950 flex items-center gap-1.5">
                      <HardDrive className="w-3.5 h-3.5 text-indigo-700" />
                      Native Windows Offline Binary (.exe Setup &amp; Portable)
                    </h4>
                    <p className="text-[11px] text-indigo-900/90 leading-relaxed">
                      Full-fledged standalone Electron desktop build (<span className="font-mono">DocFlow-PDF-Reader-Setup-1.0.0-x64.exe</span> &amp; Portable <span className="font-mono">.exe</span>) with zero browser dependency, native <span className="font-mono">.pdf</span> double-click icons, and built-in USB DSC token auto-detect. Build via <span className="font-mono">desktop-reader/</span> or GitHub Actions workflow.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50/70 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h4 className="text-xs font-semibold text-slate-900">
                          Fix Plain White .pdf File Icons on Windows
                        </h4>
                        <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                          If you installed via Chrome/Edge directly and local <span className="font-mono">.pdf</span> files show a blank white icon, run this repair script (no admin needed) to apply the DocFlow PDF file icon.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleDownloadWindowsPdfIconFix}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg whitespace-nowrap shrink-0 shadow-xs"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Fix PDF Icons (.cmd)
                      </button>
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'linux' && (
                <>
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Recommended: Native Linux Standalone Reader + USB DSC Installer (.sh)
                    </h3>
                    <p className="leading-relaxed">
                      Works on Ubuntu, Debian, Linux Mint, Fedora, Arch, and Pop!_OS (GNOME, KDE Plasma, XFCE).
                      Installs ONLY <strong>DocFlow PDF Reader</strong> with <span className="font-mono">application/pdf</span>{' '}
                      handling plus the local PKCS#11 USB DSC token auto-detect service (OpenSC / eToken / ProxKey).
                    </p>
                    <div className="p-3.5 rounded-xl border border-blue-200 bg-blue-50/60 space-y-2.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-[11px] text-slate-700">
                          Download <span className="font-mono font-medium text-slate-900">install-docflow-reader-linux.sh</span> and run in Terminal:
                        </div>
                        <button
                          type="button"
                          onClick={handleDownloadLinuxReaderScript}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download Reader .sh
                        </button>
                      </div>
                      <div className="flex items-center gap-2 bg-slate-900 text-slate-100 px-3 py-2 rounded-lg font-mono text-[11px]">
                        <code className="flex-1 overflow-x-auto whitespace-nowrap">{linuxRunCommand}</code>
                        <button
                          type="button"
                          onClick={() => copyCommand(linuxRunCommand)}
                          className="p-1 text-slate-400 hover:text-white shrink-0"
                          title="Copy Linux terminal command"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/70 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h4 className="text-xs font-semibold text-emerald-950 flex items-center gap-1.5">
                          <Usb className="w-3.5 h-3.5 text-emerald-700" />
                          Enable Linux USB Token Auto-Detect Only (.sh)
                        </h4>
                        <p className="text-[11px] text-emerald-900/90 mt-0.5 leading-relaxed">
                          Starts the lightweight Python PKCS#11 bridge (<span className="font-mono">127.0.0.1:47219</span>) for automatic USB DSC token detection in Chrome, Brave, or Edge.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleDownloadLinuxUsbBridge}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg whitespace-nowrap shrink-0 shadow-xs"
                      >
                        <Usb className="w-3.5 h-3.5" />
                        USB Service (.sh)
                      </button>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-indigo-200 bg-indigo-50/70 space-y-1.5">
                    <h4 className="text-xs font-semibold text-indigo-950 flex items-center gap-1.5">
                      <HardDrive className="w-3.5 h-3.5 text-indigo-700" />
                      Native Linux Offline Packages (.AppImage &amp; .deb)
                    </h4>
                    <p className="text-[11px] text-indigo-900/90 leading-relaxed">
                      Full-fledged standalone native packages (<span className="font-mono">DocFlow-PDF-Reader-1.0.0-x86_64.AppImage</span> &amp; <span className="font-mono">docflow-pdf-reader_1.0.0_amd64.deb</span>) with zero browser dependency, native <span className="font-mono">application/pdf</span> MIME icons, and built-in PKCS#11 USB DSC token detection. Build via <span className="font-mono">desktop-reader/</span> or GitHub Actions workflow.
                    </p>
                  </div>
                </>
              )}

              {activeTab === 'mobile' && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5">
                    <h4 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5 text-blue-600" />
                      Android (Chrome / Edge / Brave)
                    </h4>
                    <p className="leading-relaxed">
                      Tap <strong>Install Reader</strong> above or open browser menu (⋮) →{' '}
                      <strong>Install app / Add to Home screen</strong> to install the lightweight DocFlow Offline PDF Reader.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5">
                    <h4 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                      <Laptop className="w-3.5 h-3.5 text-slate-700" />
                      iPhone / iPad (Safari)
                    </h4>
                    <ol className="list-decimal list-inside space-y-1 leading-relaxed">
                      <li>
                        Tap the <strong>Share</strong> button in the Safari toolbar.
                      </li>
                      <li>
                        Scroll down and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                      </li>
                    </ol>
                  </div>
                </div>
              )}

              {copiedCmd && (
                <div className="text-[11px] font-medium text-emerald-700">
                  Command copied to clipboard.
                </div>
              )}

              {/* Offline Capability Matrix */}
              <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200/80 text-emerald-900">
                  <div className="font-semibold mb-1">Installed Offline: Lightweight Reader + USB DSC</div>
                  <p className="text-emerald-800/90 leading-relaxed">
                    Opens system .pdf files offline to View, Highlight, Lock with 128-bit password, Print, eSign, and Certificate-Sign using X.509 or auto-detected USB DSC tokens.
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
                  <div className="font-semibold mb-1">Online Only: DocFlowpdf.online Studio</div>
                  <p className="text-slate-600 leading-relaxed">
                    No bulky offline install for OCR, Photo Scanner, Organizer, or Office Conversion — send any PDF via <em>Upload to Drive · Open with DocFlowpdf.online</em>.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-16 lg:bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Standalone PDF Reader active</span>
    </div>
  );
};
