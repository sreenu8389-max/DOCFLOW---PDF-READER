import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  Bluetooth,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FolderOpen,
  Heart,
  Info,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  MoreVertical,
  RefreshCw,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { getDocFlowNative } from '../types/docflowNative';
import logo123PdfWorld from '../assets/logo-123pdfworld.png';

const GITHUB_RELEASES_API =
  'https://api.github.com/repos/sreenu8389-max/DOCFLOW---PDF-READER/releases/latest';
const GITHUB_RELEASES_PAGE =
  'https://github.com/sreenu8389-max/DOCFLOW---PDF-READER/releases/latest';
const APP_WEBSITE = 'https://123pdfworld.com';
const FALLBACK_VERSION = '1.2.5';

interface MobileReaderAppMenuProps {
  activeDocTitle?: string;
  activePdfBytes?: Uint8Array | null;
  onOpenLocalFile?: () => void;
  onOpenDonate?: () => void;
  onOpenProtectModal?: () => void;
  onOpenSignModal?: (mode: 'draw' | 'certificate') => void;
  onShowToast?: (msg: string) => void;
  variant?: 'dark' | 'light';
}

interface UpdateCheckResult {
  status: 'idle' | 'checking' | 'up-to-date' | 'update-available' | 'error';
  currentVersion: string;
  latestVersion?: string;
  releaseNotes?: string;
  downloadUrl?: string;
  downloadLabel?: string;
  errorMessage?: string;
}

function compareSemver(a: string, b: string): number {
  const pa = a
    .replace(/^v/i, '')
    .split(/[^0-9]+/)
    .filter(Boolean)
    .map((n) => parseInt(n, 10) || 0);
  const pb = b
    .replace(/^v/i, '')
    .split(/[^0-9]+/)
    .filter(Boolean)
    .map((n) => parseInt(n, 10) || 0);
  const maxLen = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < maxLen; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export const MobileReaderAppMenu: React.FC<MobileReaderAppMenuProps> = ({
  activeDocTitle,
  activePdfBytes,
  onOpenLocalFile,
  onOpenDonate,
  onOpenProtectModal,
  onOpenSignModal,
  onShowToast,
  variant = 'dark',
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);
  const [shareModal, setShareModal] = useState<{
    mode: 'pdf' | 'app';
    title: string;
    text: string;
    url: string;
    filePath?: string;
    fileName?: string;
  } | null>(null);
  const [localNotice, setLocalNotice] = useState<string>('');
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  const native = getDocFlowNative();
  const installedVersion = native?.appVersion || FALLBACK_VERSION;
  const platform = native?.platform || 'web';

  const [updateState, setUpdateState] = useState<UpdateCheckResult>({
    status: 'idle',
    currentVersion: installedVersion,
  });

  const notify = useCallback(
    (msg: string) => {
      if (onShowToast) {
        onShowToast(msg);
      } else {
        setLocalNotice(msg);
        window.setTimeout(() => setLocalNotice(''), 3200);
      }
    },
    [onShowToast],
  );

  // Close dropdown when clicking/tapping outside
  useEffect(() => {
    if (!menuOpen) return;
    const onOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (menuContainerRef.current && target && !menuContainerRef.current.contains(target)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('touchstart', onOutside, { passive: true });
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('touchstart', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const openExternalLink = useCallback(
    (url: string) => {
      if (native?.openExternal) {
        void native.openExternal(url);
        return;
      }
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
    },
    [native],
  );

  const handleSharePdf = useCallback(async () => {
    setMenuOpen(false);
    if (!activePdfBytes || !activeDocTitle) return;
    const cleanName = activeDocTitle.toLowerCase().endsWith('.pdf')
      ? activeDocTitle
      : `${activeDocTitle}.pdf`;
    const shareMsg = `Sharing "${cleanName}" via 123PDFWORLD Reader (${APP_WEBSITE})`;
    setShareBusy(true);
    try {
      if (native?.sharePdf) {
        const res = await native.sharePdf(cleanName, activePdfBytes);
        if (res?.shared) {
          return;
        }
        setShareModal({
          mode: 'pdf',
          title: cleanName,
          text: shareMsg,
          url: APP_WEBSITE,
          filePath: res?.filePath,
          fileName: cleanName,
        });
        return;
      }
      const copy = new Uint8Array(activePdfBytes.byteLength);
      copy.set(activePdfBytes);
      const file = new File([copy.buffer], cleanName, { type: 'application/pdf' });
      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };
      if (typeof nav.share === 'function' && (!nav.canShare || nav.canShare({ files: [file] }))) {
        await nav.share({
          title: cleanName,
          text: shareMsg,
          files: [file],
        });
        return;
      }
      setShareModal({
        mode: 'pdf',
        title: cleanName,
        text: shareMsg,
        url: APP_WEBSITE,
        fileName: cleanName,
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setShareModal({
        mode: 'pdf',
        title: cleanName,
        text: shareMsg,
        url: APP_WEBSITE,
        fileName: cleanName,
      });
    } finally {
      setShareBusy(false);
    }
  }, [activeDocTitle, activePdfBytes, native]);

  const handleShareApp = useCallback(async () => {
    setMenuOpen(false);
    const title = '123PDFWORLD PDF Reader';
    const text =
      'Read, select text, run offline OCR & Read Aloud in English and all 22 Indian languages with 123PDFWORLD Reader (ISO 32000-2 PDF 2.0): https://123pdfworld.com';
    setShareBusy(true);
    try {
      if (native?.shareText) {
        const res = await native.shareText(title, text, APP_WEBSITE);
        const wasShared = typeof res === 'boolean' ? res : Boolean(res?.shared);
        if (wasShared) return;
        setShareModal({ mode: 'app', title, text, url: APP_WEBSITE });
        return;
      }
      if (typeof navigator.share === 'function') {
        await navigator.share({ title, text, url: APP_WEBSITE });
        return;
      }
      setShareModal({ mode: 'app', title, text, url: APP_WEBSITE });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setShareModal({ mode: 'app', title, text, url: APP_WEBSITE });
    } finally {
      setShareBusy(false);
    }
  }, [native]);

  const runUpdateCheck = useCallback(async () => {
    setUpdateState({
      status: 'checking',
      currentVersion: installedVersion,
    });
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setUpdateState({
        status: 'error',
        currentVersion: installedVersion,
        errorMessage: 'You are currently offline. Connect to the internet to check for updates.',
      });
      return;
    }

    try {
      const resp = await fetch(GITHUB_RELEASES_API, {
        headers: { Accept: 'application/vnd.github+json' },
        cache: 'no-store',
      });
      if (!resp.ok) {
        throw new Error(`Update server responded with HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as {
        tag_name?: string;
        name?: string;
        html_url?: string;
        body?: string;
        assets?: Array<{ name?: string; browser_download_url?: string }>;
      };
      const rawTag = String(data.tag_name || data.name || '').trim();
      const latestVersion = rawTag.replace(/^v/i, '') || installedVersion;
      const assets = Array.isArray(data.assets) ? data.assets : [];

      let preferredAsset: { name?: string; browser_download_url?: string } | undefined;
      if (platform === 'android') {
        preferredAsset = assets.find((a) => /\.apk$/i.test(a.name || ''));
      } else if (platform === 'win32') {
        preferredAsset = assets.find((a) => /\.exe$/i.test(a.name || ''));
      } else if (platform === 'linux') {
        preferredAsset =
          assets.find((a) => /\.AppImage$/i.test(a.name || '')) ||
          assets.find((a) => /\.deb$/i.test(a.name || ''));
      } else {
        preferredAsset = assets.find((a) => /\.apk$/i.test(a.name || ''));
      }

      const isNewer = compareSemver(latestVersion, installedVersion) > 0;
      setUpdateState({
        status: isNewer ? 'update-available' : 'up-to-date',
        currentVersion: installedVersion,
        latestVersion,
        releaseNotes: (data.body || '').trim().slice(0, 600),
        downloadUrl: preferredAsset?.browser_download_url || data.html_url || GITHUB_RELEASES_PAGE,
        downloadLabel: preferredAsset?.name
          ? `Download ${preferredAsset.name}`
          : 'Open Release Download',
      });
    } catch {
      setUpdateState({
        status: 'error',
        currentVersion: installedVersion,
        errorMessage:
          'Could not reach the update server right now. You can also check the GitHub Releases page directly.',
        downloadUrl: GITHUB_RELEASES_PAGE,
      });
    }
  }, [installedVersion, platform]);

  const handleOpenCheckUpdate = () => {
    setMenuOpen(false);
    setShowUpdateModal(true);
    void runUpdateCheck();
  };

  const triggerClass =
    variant === 'dark'
      ? 'p-1.5 rounded-md bg-slate-800 text-slate-100 hover:bg-slate-700 border border-slate-700/80 transition-colors'
      : 'p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition-colors';

  return (
    <div ref={menuContainerRef} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setMenuOpen((v) => !v)}
        disabled={shareBusy}
        title="App menu (Share, Check for Update, About)"
        aria-label="App menu"
        aria-expanded={menuOpen}
        className={triggerClass}
      >
        {shareBusy ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <MoreVertical className="w-4 h-4" />
        )}
      </button>

      {/* Dropdown App Menu — Feature-Sorted & Viewport-Safe */}
      {menuOpen && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-1.5 w-64 max-w-[calc(100vw-16px)] max-h-[76dvh] overflow-y-auto rounded-xl bg-white text-slate-900 shadow-2xl border border-slate-200 py-1.5 z-50 origin-top-right"
        >
          <div className="px-3 py-2 border-b border-slate-100 flex items-center gap-2">
            <img
              src={logo123PdfWorld}
              alt="123PDFWORLD"
              className="w-6 h-6 rounded-md object-contain bg-white ring-1 ring-slate-200 p-0.5 shrink-0"
              draggable={false}
            />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 truncate">123PDFWORLD Reader</div>
              <div className="text-[10px] text-slate-500 font-mono truncate">
                v{installedVersion} · PDF 2.0
              </div>
            </div>
          </div>

          {/* 1. FILE & SHARE */}
          {(onOpenLocalFile || (activePdfBytes && activeDocTitle)) && (
            <>
              <div className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                File &amp; Share
              </div>
              {onOpenLocalFile && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenLocalFile();
                  }}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-100 flex items-center gap-2.5 min-w-0"
                >
                  <FolderOpen className="w-4 h-4 text-[#0F766E] shrink-0" />
                  <span className="truncate">Open PDF File</span>
                </button>
              )}

              {activePdfBytes && activeDocTitle && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void handleSharePdf()}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-100 flex items-center gap-2.5 min-w-0"
                >
                  <Share2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="truncate">Share Current PDF</span>
                </button>
              )}
            </>
          )}

          {/* 2. SIGN & SECURITY */}
          {(onOpenSignModal || onOpenProtectModal) && (
            <>
              <div className="my-1 border-t border-slate-100" />
              <div className="px-3 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Sign &amp; Security
              </div>
              {onOpenSignModal && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenSignModal('certificate');
                  }}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-100 flex items-center gap-2.5 min-w-0"
                >
                  <Award className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span className="truncate">Digital Sign (DSC / .p12)</span>
                </button>
              )}
              {onOpenProtectModal && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenProtectModal();
                  }}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-100 flex items-center gap-2.5 min-w-0"
                >
                  <Lock className="w-4 h-4 text-rose-600 shrink-0" />
                  <span className="truncate">Protect &amp; Blockchain Seal</span>
                </button>
              )}
            </>
          )}

          {/* 3. APP & SUPPORT */}
          <div className="my-1 border-t border-slate-100" />
          <div className="px-3 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            App &amp; Support
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={handleOpenCheckUpdate}
            className="w-full px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-100 flex items-center gap-2.5 min-w-0"
          >
            <RefreshCw className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="truncate">Check for Update</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => void handleShareApp()}
            className="w-full px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-100 flex items-center gap-2.5 min-w-0"
          >
            <Share2 className="w-4 h-4 text-blue-600 shrink-0" />
            <span className="truncate">Share App</span>
          </button>

          {onOpenDonate && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                onOpenDonate();
              }}
              className="w-full px-3 py-2 text-left text-xs font-semibold text-rose-700 hover:bg-rose-50 flex items-center gap-2.5 min-w-0"
            >
              <Heart className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="truncate">Support / Donate</span>
            </button>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              setShowAbout(true);
            }}
            className="w-full px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-100 flex items-center gap-2.5 min-w-0"
          >
            <Info className="w-4 h-4 text-slate-600 shrink-0" />
            <span className="truncate">About</span>
          </button>
        </div>
      )}

      {/* Lightweight inline toast if parent didn't pass onShowToast */}
      {localNotice && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium shadow-lg">
          {localNotice}
        </div>
      )}

      {/* About Modal */}
      {showAbout && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setShowAbout(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full overflow-hidden text-slate-800"
          >
            <div className="px-5 py-4 bg-slate-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img
                  src={logo123PdfWorld}
                  alt="123PDFWORLD"
                  className="w-9 h-9 rounded-xl bg-white p-1 object-contain shrink-0"
                  draggable={false}
                />
                <div>
                  <h3 className="text-sm font-bold leading-tight">123PDFWORLD Reader</h3>
                  <p className="text-[11px] text-slate-300 font-mono">
                    Version {installedVersion} ({platform === 'android' ? 'Android' : platform})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAbout(false)}
                className="p-1 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs leading-relaxed">
              <p className="text-slate-600">
                Fast, privacy-first offline PDF Reader with HiDPI zoom up to 500%, native text
                selection, clickable links, offline OCR &amp; Read Aloud in English and all 22
                scheduled Indian languages, highlights, eSign, and password lock.
              </p>

              <div className="p-3 rounded-xl bg-blue-50 border border-blue-100 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div className="text-[11px] text-blue-950">
                  <div className="font-semibold">ISO 32000-2 (PDF 2.0) Compliant</div>
                  <div className="text-blue-800/90 mt-0.5">
                    Creates &amp; exports standards-compliant PDF 2.0 files with XMP metadata and
                    compressed object streams.
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 pt-1 border-t border-slate-100 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Website</span>
                  <button
                    type="button"
                    onClick={() => openExternalLink(APP_WEBSITE)}
                    className="font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
                  >
                    123pdfworld.com
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Privacy Policy</span>
                  <button
                    type="button"
                    onClick={() => openExternalLink(`${APP_WEBSITE}/privacy-policy.html`)}
                    className="font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
                  >
                    View Policy
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Support</span>
                  <a
                    href="mailto:ceo@123pdfworld.com"
                    className="font-medium text-slate-800 hover:text-blue-600"
                  >
                    ceo@123pdfworld.com
                  </a>
                </div>
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowAbout(false);
                  void handleShareApp();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold"
              >
                <Share2 className="w-3.5 h-3.5" />
                Share App
              </button>
              <button
                type="button"
                onClick={() => setShowAbout(false)}
                className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Check for Update Modal */}
      {showUpdateModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setShowUpdateModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full overflow-hidden text-slate-800"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">Check for Updates</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowUpdateModal(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between text-slate-600">
                <span>Installed version</span>
                <span className="font-mono font-semibold text-slate-900">
                  v{updateState.currentVersion}
                </span>
              </div>

              {updateState.status === 'checking' && (
                <div className="py-5 flex flex-col items-center justify-center gap-2 text-slate-600">
                  <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
                  <span>Checking latest release...</span>
                </div>
              )}

              {updateState.status === 'up-to-date' && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">You are up to date</div>
                    <p className="text-[11px] text-emerald-800 mt-0.5">
                      123PDFWORLD Reader v{updateState.currentVersion} is the latest release
                      {updateState.latestVersion ? ` (latest: v${updateState.latestVersion})` : ''}.
                    </p>
                  </div>
                </div>
              )}

              {updateState.status === 'update-available' && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-950">
                    <div className="font-semibold">
                      New version available: v{updateState.latestVersion}
                    </div>
                    <p className="text-[11px] text-blue-800 mt-0.5">
                      Download and install the latest package to get the newest features and fixes.
                    </p>
                  </div>
                  {updateState.releaseNotes && (
                    <div className="max-h-28 overflow-y-auto p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 whitespace-pre-wrap">
                      {updateState.releaseNotes}
                    </div>
                  )}
                  {updateState.downloadUrl && (
                    <button
                      type="button"
                      onClick={() => openExternalLink(updateState.downloadUrl!)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs"
                    >
                      <Download className="w-4 h-4" />
                      <span>{updateState.downloadLabel || 'Download Update'}</span>
                    </button>
                  )}
                </div>
              )}

              {updateState.status === 'error' && (
                <div className="space-y-2.5">
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-[11px]">
                    {updateState.errorMessage}
                  </div>
                  {updateState.downloadUrl && (
                    <button
                      type="button"
                      onClick={() => openExternalLink(updateState.downloadUrl!)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      View Releases Page
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button
                type="button"
                onClick={() => void runUpdateCheck()}
                disabled={updateState.status === 'checking'}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry
              </button>
              <button
                type="button"
                onClick={() => setShowUpdateModal(false)}
                className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Desktop Share Apps Modal (Fallback when OS Share Sheet is unavailable) */}
      {shareModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setShareModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-sm w-full overflow-hidden text-slate-800"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <Share2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 truncate">
                  {shareModal.mode === 'pdf' ? 'Share Current PDF' : 'Share 123PDFWORLD Reader'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShareModal(null)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-2.5">
              <p className="text-[11px] text-slate-500 truncate">{shareModal.title}</p>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const waUrl = `https://wa.me/?text=${encodeURIComponent(shareModal.text)}`;
                    openExternalLink(waUrl);
                    setShareModal(null);
                  }}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-semibold transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent(shareModal.title)}&body=${encodeURIComponent(shareModal.text)}`;
                    openExternalLink(gmailUrl);
                    setShareModal(null);
                  }}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-900 text-xs font-semibold transition-colors"
                >
                  <Mail className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>Gmail</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const mailtoUrl = `mailto:?subject=${encodeURIComponent(shareModal.title)}&body=${encodeURIComponent(shareModal.text)}`;
                    openExternalLink(mailtoUrl);
                    setShareModal(null);
                  }}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-900 text-xs font-semibold transition-colors"
                >
                  <Mail className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>Email App</span>
                </button>

                {shareModal.mode === 'pdf' && native?.sendBluetooth && platform === 'win32' ? (
                  <button
                    type="button"
                    onClick={() => {
                      void native.sendBluetooth?.({
                        filePath: shareModal.filePath,
                        fileName: shareModal.fileName,
                        bytes: activePdfBytes || undefined,
                      });
                      setShareModal(null);
                    }}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 text-xs font-semibold transition-colors"
                  >
                    <Bluetooth className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>Bluetooth</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(shareModal.text);
                        notify('Copied to clipboard');
                      } catch {
                        notify('Unable to copy');
                      }
                      setShareModal(null);
                    }}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold transition-colors"
                  >
                    <Copy className="w-4 h-4 text-slate-600 shrink-0" />
                    <span>Copy Link</span>
                  </button>
                )}
              </div>

              {shareModal.mode === 'pdf' && native?.revealInFolder && (
                <button
                  type="button"
                  onClick={async () => {
                    const res = await native.revealInFolder?.({
                      filePath: shareModal.filePath,
                      fileName: shareModal.fileName,
                      bytes: activePdfBytes || undefined,
                    });
                    if (res?.ok) {
                      notify('Opened PDF in File Explorer — right-click Share or drag to attach');
                    }
                    setShareModal(null);
                  }}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition-colors"
                >
                  <FolderOpen className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>Show PDF in Folder (Attach / Drag to Any App)</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
