import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Chrome,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FolderArchive,
  Gamepad2,
  Globe,
  Image as ImageIcon,
  Laptop,
  Loader2,
  Lock,
  PlayCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Terminal,
} from 'lucide-react';
import {
  detectClientOs,
  downloadLatestReaderAsset,
  fetchLatestRelease,
  formatMb,
  GITHUB_REPO,
  type ReleaseInfo,
} from './DownloadReaderButton';
import {
  auth,
  ensureFirebaseAuthFromDriveSession,
  getDriveAccessToken,
  signInAdminFirebaseAuth,
  UnauthorizedDomainError,
} from '../lib/firebase';
import {
  completeBackgroundTask,
  failBackgroundTask,
  startBackgroundTask,
  updateBackgroundTask,
} from '../lib/backgroundTasks';
import { triggerDownload } from '../lib/pdfEngine';
import type { LegalPageKind } from './LegalPages';

interface DownloadsPageProps {
  isOwner: boolean;
  userEmail: string | null;
  onBackToLibrary: () => void;
  onOpenReaderMode: () => void;
  onConnectDrive: () => void;
  onNavigateLegal: (page: LegalPageKind) => void;
  onOpenDemo?: () => void;
}

interface AdminBundleItem {
  id: string;
  title: string;
  description: string;
  filename: string;
  category: 'hosting' | 'extension' | 'store';
  endpoint: string;
  chunked: boolean;
  available: boolean;
  size: number;
  updatedAtMs: number | null;
}

interface AdminStoreAssetItem {
  filename: string;
  endpoint: string;
  kind: 'csv' | 'png';
  available: boolean;
  size: number;
  updatedAtMs: number | null;
}

interface AdminCatalogResponse {
  adminEmail: string;
  bundles: AdminBundleItem[];
  storeAssets: AdminStoreAssetItem[];
}

type AdminTabFilter = 'all' | 'public' | 'admin';

function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatUpdatedDate(ms: number | null): string {
  if (!ms) return 'Not built yet';
  try {
    return new Date(ms).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Available';
  }
}

async function resolveAdminAuthHeaders(): Promise<Record<string, string> | null> {
  // 1. Prefer verified Firebase ID Token (works cleanly across Firebase Auth & silent Drive sync)
  try {
    if (!auth.currentUser) {
      await ensureFirebaseAuthFromDriveSession();
    }
    if (auth.currentUser) {
      const idToken = await auth.currentUser.getIdToken();
      if (idToken) {
        return {
          Authorization: `Bearer ${idToken}`,
          'X-Auth-Type': 'firebase',
        };
      }
    }
  } catch {
    // Fall through to Google OAuth token
  }

  // 2. Fallback to active in-memory Google OAuth2 access token (verified against our OAuth Client ID on server)
  const driveToken = getDriveAccessToken();
  if (driveToken) {
    return {
      Authorization: `Bearer ${driveToken}`,
      'X-Auth-Type': 'google-oauth',
    };
  }

  return null;
}

export const DownloadsPage: React.FC<DownloadsPageProps> = ({
  isOwner,
  userEmail,
  onBackToLibrary,
  onOpenReaderMode,
  onConnectDrive,
  onNavigateLegal,
  onOpenDemo,
}) => {
  const detectedOs = useMemo(() => detectClientOs(), []);
  const [release, setRelease] = useState<ReleaseInfo | null>(null);
  const [loadingRelease, setLoadingRelease] = useState(true);
  const [downloadingTarget, setDownloadingTarget] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTabFilter>('all');

  // Admin Release Vault state (strictly loaded only when isOwner === true)
  const isStaticPublicHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === '123pdfworld.com' ||
      window.location.hostname === 'www.123pdfworld.com' ||
      window.location.hostname === '123world.com' ||
      window.location.hostname === 'www.123world.com' ||
      window.location.hostname === 'docflowpdf.online' ||
      window.location.hostname === 'www.docflowpdf.online' ||
      window.location.hostname.endsWith('.web.app') ||
      window.location.hostname.endsWith('.firebaseapp.com'));

  const [catalog, setCatalog] = useState<AdminCatalogResponse | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [verifyingAdmin, setVerifyingAdmin] = useState(false);
  const [needsAdminAuth, setNeedsAdminAuth] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [activeBundleId, setActiveBundleId] = useState<string | null>(null);
  const [bundleProgress, setBundleProgress] = useState<number>(0);
  const [activeAssetName, setActiveAssetName] = useState<string | null>(null);
  const [assetSearch, setAssetSearch] = useState('');
  const [lastCompletedMsg, setLastCompletedMsg] = useState('');

  // Reset tab if user signs out of admin
  useEffect(() => {
    if (!isOwner && activeTab !== 'all') {
      setActiveTab('all');
    }
  }, [isOwner, activeTab]);

  const [requestedTarget] = useState<'windows' | 'android' | 'appimage' | 'deb' | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const q = new URLSearchParams(window.location.search).get('target')?.toLowerCase();
      const h = window.location.hash.replace(/^#/, '').toLowerCase();
      const raw = q || h;
      if (raw === 'windows' || raw === 'android' || raw === 'appimage' || raw === 'deb') {
        return raw;
      }
    } catch {
      // ignore invalid URL params
    }
    return null;
  });

  // Smoothly scroll directly to the requested platform card (e.g. from PDF footer ?target=windows link)
  useEffect(() => {
    if (!requestedTarget || typeof document === 'undefined') return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`reader-card-${requestedTarget}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [requestedTarget]);

  // Fetch public GitHub Release metadata for Desktop Readers & Android App
  useEffect(() => {
    let mounted = true;
    setLoadingRelease(true);
    void fetchLatestRelease(GITHUB_REPO)
      .then((info) => {
        if (mounted && info) setRelease(info);
      })
      .finally(() => {
        if (mounted) setLoadingRelease(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const loadAdminCatalog = useCallback(async () => {
    if (!isOwner || isStaticPublicHost) return;
    setLoadingCatalog(true);
    setAdminError('');
    try {
      const headers = await resolveAdminAuthHeaders();
      if (!headers) {
        setNeedsAdminAuth(true);
        setCatalog(null);
        return;
      }
      const resp = await fetch(`/api/admin/downloads/catalog?t=${Date.now()}`, {
        headers,
        cache: 'no-store',
      });
      if (resp.status === 401 || resp.status === 403) {
        setNeedsAdminAuth(true);
        setCatalog(null);
        const errBody = (await resp.json().catch(() => ({}))) as { error?: string };
        if (errBody.error) setAdminError(errBody.error);
        return;
      }
      const ct = resp.headers.get('content-type') || '';
      if (!resp.ok || !ct.includes('application/json')) {
        throw new Error(
          'Admin download server is unavailable on this host. Open the AI Studio backend preview to download build archives.',
        );
      }
      const data = (await resp.json()) as AdminCatalogResponse;
      setNeedsAdminAuth(false);
      setCatalog(data);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to load admin download catalog.');
    } finally {
      setLoadingCatalog(false);
    }
  }, [isOwner, isStaticPublicHost]);

  useEffect(() => {
    if (isOwner && !isStaticPublicHost) {
      void loadAdminCatalog();
    } else {
      setCatalog(null);
    }
  }, [isOwner, isStaticPublicHost, loadAdminCatalog]);

  const handleVerifyAdmin = async () => {
    setVerifyingAdmin(true);
    setAdminError('');
    try {
      await signInAdminFirebaseAuth(userEmail || 'sreenu8389@gmail.com');
      setNeedsAdminAuth(false);
      await loadAdminCatalog();
    } catch (err) {
      if (err instanceof UnauthorizedDomainError) {
        setAdminError(
          `Add "${err.hostname}" under Firebase Authentication Authorized Domains or connect Google Drive to verify admin access.`,
        );
      } else {
        setAdminError(err instanceof Error ? err.message : 'Admin verification failed.');
      }
    } finally {
      setVerifyingAdmin(false);
    }
  };

  const handlePublicDownload = async (target: 'windows' | 'android' | 'appimage' | 'deb') => {
    setDownloadingTarget(target);
    try {
      await downloadLatestReaderAsset(target);
    } finally {
      setTimeout(() => setDownloadingTarget(null), 900);
    }
  };

  const handleDownloadAdminBundle = async (bundle: AdminBundleItem) => {
    setAdminError('');
    setLastCompletedMsg('');
    setActiveBundleId(bundle.id);
    setBundleProgress(0);

    const taskId = startBackgroundTask({
      title: `Download: ${bundle.filename}`,
      detail: `Verifying admin session for ${bundle.title}...`,
      section: 'downloads',
      progress: 0,
    });

    try {
      const headers = await resolveAdminAuthHeaders();
      if (!headers) {
        setNeedsAdminAuth(true);
        throw new Error('Admin verification required. Click "Verify Admin Session" to continue.');
      }

      const ts = Date.now();
      if (bundle.chunked) {
        const metaResp = await fetch(`${bundle.endpoint}/meta?t=${ts}`, {
          headers,
          cache: 'no-store',
        });
        if (metaResp.status === 401 || metaResp.status === 403) {
          setNeedsAdminAuth(true);
          throw new Error('Admin session expired. Please verify your admin Google sign-in.');
        }
        const metaCt = metaResp.headers.get('content-type') || '';
        if (!metaResp.ok || !metaCt.includes('application/json')) {
          throw new Error(`Download metadata failed (HTTP ${metaResp.status}).`);
        }
        const meta = (await metaResp.json()) as {
          size: number;
          chunks: number;
          filename?: string;
        };
        if (!meta || !Number.isFinite(meta.size) || meta.size < 22 || !Number.isFinite(meta.chunks) || meta.chunks < 1) {
          throw new Error('Invalid archive metadata returned from server.');
        }

        const bytes = new Uint8Array(meta.size);
        let offset = 0;
        for (let i = 0; i < meta.chunks; i++) {
          const pctStart = Math.round((i / meta.chunks) * 100);
          updateBackgroundTask(taskId, {
            detail: `Downloading part ${i + 1} of ${meta.chunks} (${formatFileSize(meta.size)})...`,
            progress: pctStart,
          });
          const partResp = await fetch(`${bundle.endpoint}/chunk/${i}?t=${ts}`, {
            headers,
            cache: 'no-store',
          });
          if (partResp.status === 401 || partResp.status === 403) {
            setNeedsAdminAuth(true);
            throw new Error('Admin session expired during download. Please re-verify.');
          }
          if (!partResp.ok) {
            throw new Error(`Part ${i + 1}/${meta.chunks} failed (HTTP ${partResp.status}).`);
          }
          const partBuf = new Uint8Array(await partResp.arrayBuffer());
          if (offset + partBuf.byteLength > bytes.byteLength) {
            throw new Error('Archive size changed during download. Please try again.');
          }
          bytes.set(partBuf, offset);
          offset += partBuf.byteLength;
          const pctDone = Math.round(((i + 1) / meta.chunks) * 100);
          setBundleProgress(pctDone);
          updateBackgroundTask(taskId, {
            detail: `Downloaded part ${i + 1} of ${meta.chunks} (${pctDone}%)`,
            progress: pctDone,
          });
        }

        if (offset !== meta.size || bytes.byteLength < 22 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
          throw new Error('Downloaded ZIP archive was incomplete. Please try again.');
        }
        let hasEocd = false;
        const searchStart = Math.max(0, bytes.byteLength - 65557);
        for (let i = bytes.byteLength - 22; i >= searchStart; i--) {
          if (bytes[i] === 0x50 && bytes[i + 1] === 0x4b && bytes[i + 2] === 0x05 && bytes[i + 3] === 0x06) {
            hasEocd = true;
            break;
          }
        }
        if (!hasEocd) {
          throw new Error('ZIP archive end-of-central-directory verification failed. Please retry.');
        }

        triggerDownload(bytes, meta.filename || bundle.filename, 'application/zip');
        const msg = `${meta.filename || bundle.filename} (${formatFileSize(bytes.byteLength)}) downloaded.`;
        setLastCompletedMsg(msg);
        completeBackgroundTask(taskId, msg);
      } else {
        updateBackgroundTask(taskId, {
          detail: `Downloading ${bundle.filename}...`,
          progress: 35,
        });
        const resp = await fetch(`${bundle.endpoint}?t=${ts}`, {
          headers,
          cache: 'no-store',
        });
        if (resp.status === 401 || resp.status === 403) {
          setNeedsAdminAuth(true);
          throw new Error('Admin session expired. Please verify your admin Google sign-in.');
        }
        if (!resp.ok) {
          throw new Error(`Download failed (HTTP ${resp.status}).`);
        }
        const bytes = new Uint8Array(await resp.arrayBuffer());
        if (bytes.byteLength < 22 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
          throw new Error('Archive verification failed. Open the AI Studio backend preview to download.');
        }
        setBundleProgress(100);
        triggerDownload(bytes, bundle.filename, 'application/zip');
        const msg = `${bundle.filename} (${formatFileSize(bytes.byteLength)}) downloaded.`;
        setLastCompletedMsg(msg);
        completeBackgroundTask(taskId, msg);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : `Failed to download ${bundle.filename}.`;
      setAdminError(msg);
      failBackgroundTask(taskId, msg);
    } finally {
      setActiveBundleId(null);
      setBundleProgress(0);
    }
  };

  const handleDownloadStoreAsset = async (asset: AdminStoreAssetItem) => {
    setAdminError('');
    setActiveAssetName(asset.filename);
    try {
      const headers = await resolveAdminAuthHeaders();
      if (!headers) {
        setNeedsAdminAuth(true);
        throw new Error('Admin verification required.');
      }
      const resp = await fetch(`${asset.endpoint}?t=${Date.now()}`, {
        headers,
        cache: 'no-store',
      });
      if (resp.status === 401 || resp.status === 403) {
        setNeedsAdminAuth(true);
        throw new Error('Admin session expired. Please re-verify.');
      }
      if (!resp.ok) {
        throw new Error(`Unable to download ${asset.filename} (HTTP ${resp.status}).`);
      }
      const bytes = new Uint8Array(await resp.arrayBuffer());
      triggerDownload(
        bytes,
        asset.filename,
        asset.kind === 'csv' ? 'text/csv; charset=utf-8' : 'image/png',
      );
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : `Failed to download ${asset.filename}.`);
    } finally {
      setActiveAssetName(null);
    }
  };

  const primaryWinAsset = release?.windowsZip || release?.windowsExe;

  const publicApps = [
    {
      id: 'windows' as const,
      osMatch: 'windows' as const,
      title: 'Windows Offline PDF Reader',
      platformLabel: 'Windows 10 / 11 (64-bit)',
      formatLabel: release?.windowsZip ? 'Installer ZIP (.exe)' : 'Windows Installer (.exe)',
      sizeLabel: primaryWinAsset ? formatMb(primaryWinAsset.size) : '64-bit Desktop',
      description:
        'Fast native Windows PDF reader with offline highlighting, form filling, eSign, Digital Certificate signing, and multilingual OCR & Voice Read Aloud.',
      icon: Laptop,
      iconTone: 'bg-blue-50 text-blue-600 border-blue-200/80 dark:bg-blue-500/15 dark:text-[#60a5fa] dark:border-blue-500/25',
      buttonTone: 'bg-blue-600 hover:bg-blue-700 text-white',
    },
    {
      id: 'android' as const,
      osMatch: 'android' as const,
      title: 'Android Mobile PDF App',
      platformLabel: 'Android 7.0 & newer',
      formatLabel: 'Direct APK (.apk)',
      sizeLabel: release?.androidApk ? formatMb(release.androidApk.size) : 'Offline Mobile',
      description:
        'Full mobile PDF reader, camera document scanner, offline Indian & World language OCR, voice read aloud, and optional Google Drive sync.',
      icon: Smartphone,
      iconTone: 'bg-emerald-50 text-emerald-600 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-[#34d399] dark:border-emerald-500/25',
      buttonTone: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    },
    {
      id: 'appimage' as const,
      osMatch: 'linux' as const,
      title: 'Linux Desktop — AppImage',
      platformLabel: 'Ubuntu, Fedora, Arch, Mint',
      formatLabel: 'Universal x86_64 (.AppImage)',
      sizeLabel: release?.linuxAppImage ? formatMb(release.linuxAppImage.size) : 'Portable Linux',
      description:
        'Self-contained portable Linux PDF reader. Mark executable and run immediately on any modern 64-bit Linux desktop with zero system dependencies.',
      icon: Terminal,
      iconTone: 'bg-slate-100 text-slate-700 border-slate-200/90 dark:bg-white/[0.06] dark:text-slate-200 dark:border-white/12',
      buttonTone: 'bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white',
    },
    {
      id: 'deb' as const,
      osMatch: 'other' as const,
      title: 'Linux Desktop — Debian / Ubuntu',
      platformLabel: 'Debian, Ubuntu, Pop!_OS',
      formatLabel: 'Native Package (.deb)',
      sizeLabel: release?.linuxDeb ? formatMb(release.linuxDeb.size) : 'amd64 Package',
      description:
        'Native Debian package with desktop launcher integration and default PDF file association for Ubuntu and Debian-based workstations.',
      icon: Terminal,
      iconTone: 'bg-indigo-50 text-indigo-600 border-indigo-200/80 dark:bg-indigo-500/15 dark:text-[#818cf8] dark:border-indigo-500/25',
      buttonTone: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    },
  ];

  const recommendedTarget: 'windows' | 'android' | 'appimage' =
    detectedOs === 'android' ? 'android' : detectedOs === 'linux' ? 'appimage' : 'windows';
  const recommendedApp = publicApps.find((a) => a.id === recommendedTarget) || publicApps[0];

  const filteredStoreAssets = useMemo(() => {
    const list = catalog?.storeAssets || [];
    const q = assetSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((item) => item.filename.toLowerCase().includes(q));
  }, [catalog?.storeAssets, assetSearch]);

  const showPublicSection = !isOwner || activeTab === 'all' || activeTab === 'public';
  const showAdminSection = isOwner && (activeTab === 'all' || activeTab === 'admin');

  const getBundleIcon = (category: AdminBundleItem['category']) => {
    if (category === 'hosting') return Globe;
    if (category === 'extension') return Chrome;
    return FolderArchive;
  };

  return (
    <div className="flex-1 overflow-y-auto docflow-blueprint-bg text-slate-900 dark:text-[#f8fafc]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
        {/* Top Breadcrumb & View Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToLibrary}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-blue-400 hover:text-slate-950 dark:text-slate-200 dark:bg-[#111c34] dark:border-white/10 dark:hover:border-blue-500/40 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Workspace
          </button>

          {isOwner && (
            <div
              role="tablist"
              aria-label="Download Views"
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/10 shadow-xs"
            >
              {(
                [
                  { id: 'all', label: 'All Downloads' },
                  { id: 'public', label: 'Reader & Mobile Apps' },
                  { id: 'admin', label: 'Admin Release Vault' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Hero Banner */}
        <section className="bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/[0.08] rounded-3xl p-6 sm:p-8 lg:p-10 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>123PDFWORLD Downloads</span>
                <span aria-hidden="true">&middot;</span>
                <span>100% Free &amp; Offline</span>
                {release?.tagName && (
                  <>
                    <span aria-hidden="true">&middot;</span>
                    <span className="font-mono tabular-nums text-blue-700 dark:text-blue-300 font-semibold">
                      Latest Release {release.tagName}
                    </span>
                  </>
                )}
              </div>

              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
                Downloads
              </h1>

              <p className="text-sm sm:text-base text-slate-600 dark:text-[#94a3b8] leading-relaxed">
                Install the native 123PDFWORLD Offline PDF Reader on Windows, Linux, or Android, or play Asta Chamma directly on the web and Google Play.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {onOpenDemo && (
                  <button
                    type="button"
                    onClick={onOpenDemo}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs transition-colors"
                  >
                    <PlayCircle className="w-4 h-4" />
                    Watch Live Walkthrough Demo (3m 41s)
                  </button>
                )}
                <a
                  href="/demo/123pdfworld-complete-demo.mp4"
                  download="123pdfworld-live-walkthrough.mp4"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 dark:text-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] border border-slate-200 dark:border-white/10 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Walkthrough MP4 (9.2 MB)
                </a>
              </div>
            </div>

            {/* Recommended Download Action for Current Device */}
            <div className="lg:w-[340px] shrink-0 rounded-2xl bg-slate-50 dark:bg-[#0b1120]/80 border border-slate-200 dark:border-white/10 p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-blue-700 dark:text-blue-300">
                  Recommended for your device
                </span>
                <span className="font-mono tabular-nums">
                  {loadingRelease ? 'Checking...' : recommendedApp.sizeLabel}
                </span>
              </div>
              <div>
                <p className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {recommendedApp.title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {recommendedApp.platformLabel} &middot; {recommendedApp.formatLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handlePublicDownload(recommendedApp.id)}
                disabled={downloadingTarget === recommendedApp.id}
                className="btn-3d-prominent w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold text-white bg-gradient-to-br from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-700 shadow-[0_8px_20px_rgba(37,99,235,0.28)] disabled:opacity-60 transition-all whitespace-nowrap"
              >
                {downloadingTarget === recommendedApp.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                {downloadingTarget === recommendedApp.id
                  ? 'Starting Download...'
                  : `Download for ${recommendedApp.id === 'android' ? 'Android' : recommendedApp.id === 'appimage' ? 'Linux' : 'Windows'}`}
              </button>
            </div>
          </div>
        </section>

        {/* PUBLIC SECTION: Desktop Readers & Mobile App Only */}
        {showPublicSection && (
          <section aria-labelledby="public-downloads-heading" className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  id="public-downloads-heading"
                  className="font-display text-xl font-bold text-slate-900 dark:text-white tracking-tight"
                >
                  Desktop Readers &amp; Mobile App
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Direct installers verified from official 123PDFWORLD releases — zero adware, zero file uploads.
                </p>
              </div>
              {release?.htmlUrl && (
                <a
                  href={release.htmlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 hover:underline underline-offset-2 whitespace-nowrap"
                >
                  View Release Notes
                </a>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {publicApps.map((app) => {
                const Icon = app.icon;
                const isRecommended = app.id === recommendedApp.id;
                const isTargeted = requestedTarget === app.id;
                const isBusy = downloadingTarget === app.id;
                return (
                  <article
                    key={app.id}
                    id={`reader-card-${app.id}`}
                    className={`card-3d rounded-2xl bg-white dark:bg-[#111c34] border p-6 flex flex-col justify-between gap-5 transition-all ${
                      isTargeted
                        ? 'border-blue-600 ring-2 ring-blue-500/40 shadow-md dark:border-blue-400'
                        : isRecommended
                          ? 'border-blue-300 dark:border-blue-500/45 shadow-sm'
                          : 'border-slate-200 dark:border-white/[0.08]'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${app.iconTone}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="text-right text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          <div>{app.sizeLabel}</div>
                          {release?.tagName && (
                            <div className="text-[11px] text-slate-400 dark:text-slate-500">
                              {release.tagName}
                            </div>
                          )}
                        </div>
                      </div>

                      <div>
                        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                          {app.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {app.platformLabel} &middot; {app.formatLabel}
                        </p>
                      </div>

                      <p className="text-sm text-slate-600 dark:text-[#94a3b8] leading-relaxed">
                        {app.description}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {isRecommended ? 'Detected for your OS' : 'Free offline installer'}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handlePublicDownload(app.id)}
                        disabled={isBusy}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-60 ${app.buttonTone}`}
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        {isBusy ? 'Downloading...' : 'Download'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Asta Chamma Web Game & Google Play Card */}
            <article
              id="app-card-astachamma"
              className="card-3d rounded-2xl bg-gradient-to-br from-amber-50/90 via-white to-orange-50/70 dark:from-[#1b1710] dark:via-[#111c34] dark:to-[#131a2e] border border-amber-300/80 dark:border-amber-500/35 p-6 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-sm"
            >
              <div className="flex items-start gap-4 max-w-2xl">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm flex items-center justify-center shrink-0">
                  <Gamepad2 className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-amber-800 dark:text-amber-300 font-semibold">
                    <span>Playable on Web</span>
                    <span aria-hidden="true">&middot;</span>
                    <span>Android &amp; Windows</span>
                    <span aria-hidden="true">&middot;</span>
                    <span>Free to Play</span>
                  </div>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                    Asta Chamma &amp; Pedda Asta Chamma (9&times;9)
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-[#cbd5e1] leading-relaxed">
                    Play classic 5&times;5 Asta Chamma and 9&times;9 Pedda Asta Chamma PRO directly in your browser — Gold, Silver &amp; Wooden boards, 2P/3P/4P &amp; 2&times;2 teams, Big &amp; Chinna Juvva, Auto-Zoom, plus Android &amp; Windows apps.
                  </p>
                  <div className="pt-0.5 text-xs flex flex-wrap items-center gap-3">
                    <a
                      href="/astachamma/privacy-policy"
                      className="text-amber-700 hover:text-amber-800 dark:text-amber-300 dark:hover:text-amber-200 underline underline-offset-2 font-medium"
                    >
                      Privacy Policy &amp; Subscription Terms
                    </a>
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-stretch sm:items-end gap-2.5 shrink-0">
                <a
                  href="/astachamma/"
                  className="btn-3d-prominent inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white bg-gradient-to-br from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 shadow-[0_8px_20px_rgba(217,119,6,0.28)] transition-all whitespace-nowrap"
                >
                  <Gamepad2 className="w-4 h-4" />
                  Play Asta Chamma on Web
                </a>
                <a
                  href="https://play.google.com/store/apps/details?id=com.aistudio.jiggyboard.svsiwn"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-amber-900 bg-amber-100/90 hover:bg-amber-200/80 border border-amber-300/80 dark:text-amber-200 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 dark:border-amber-500/35 transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Get Android App on Google Play
                </a>
              </div>
            </article>

            {/* Instant Browser / macOS / iOS Web Reader Strip */}
            <div className="rounded-2xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/[0.08] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 border border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-400 dark:border-sky-500/25 flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    macOS, iOS, Chromebook &amp; Instant Browser Reader
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-[#94a3b8] mt-0.5">
                    Use the Standalone Offline Web Reader right in your browser or install it as a Progressive Web App (PWA) with zero downloads.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenReaderMode}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 dark:text-white dark:bg-white/[0.07] dark:hover:bg-white/[0.12] dark:border-white/12 transition-colors whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-[#38bdf8]" />
                Launch Web Reader
              </button>
            </div>

            {/* Quick Install Notes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 text-xs text-slate-600 dark:text-slate-400">
              <div className="space-y-1.5 border-t border-slate-200 dark:border-white/[0.08] pt-4">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Windows &amp; Linux Installation
                </h3>
                <p className="leading-relaxed">
                  On Windows, extract the downloaded ZIP and run the 123PDFWORLD Reader installer. On Linux AppImage, run{' '}
                  <code className="font-mono text-[11px] bg-slate-100 dark:bg-white/[0.06] px-1.5 py-0.5 rounded">
                    chmod +x DocFlow-PDF-Reader*.AppImage
                  </code>{' '}
                  and double-click to open.
                </p>
              </div>
              <div className="space-y-1.5 border-t border-slate-200 dark:border-white/[0.08] pt-4">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Android APK Installation
                </h3>
                <p className="leading-relaxed">
                  Tap the downloaded <code className="font-mono text-[11px] bg-slate-100 dark:bg-white/[0.06] px-1.5 py-0.5 rounded">.apk</code> file on your Android phone or tablet and allow installing from your browser when prompted. All PDF files stay private on your device.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* ADMIN-ONLY RELEASE & DISTRIBUTION VAULT (strictly visible & server-verified for Admin only) */}
        {showAdminSection && (
          <section
            aria-labelledby="admin-vault-heading"
            className="rounded-3xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-blue-500/25 p-6 sm:p-8 space-y-6 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200 dark:border-white/[0.08]">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id="admin-vault-heading"
                      className="font-display text-xl font-bold text-slate-900 dark:text-white tracking-tight"
                    >
                      Admin Release &amp; Distribution Vault
                    </h2>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Signed in as {userEmail} &middot; Server-verified access to Firebase Hosting ZIP, Chrome Extension ZIP, Store Assets ZIP &amp; Partner Center files
                  </p>
                </div>
              </div>

              {!isStaticPublicHost && (
                <button
                  type="button"
                  onClick={() => void loadAdminCatalog()}
                  disabled={loadingCatalog}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 dark:text-slate-200 dark:bg-white/[0.05] dark:hover:bg-white/[0.1] dark:border-white/10 transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingCatalog ? 'animate-spin' : ''}`} />
                  Refresh Catalog
                </button>
              )}
            </div>

            {isStaticPublicHost ? (
              <div className="rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 p-5 flex items-start gap-3 text-sm text-amber-900 dark:text-amber-200">
                <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold">Admin build archives are hosted on the private build server</p>
                  <p className="text-xs leading-relaxed opacity-90">
                    You are currently viewing the static public Firebase Hosting site ({window.location.hostname}). To download Firebase Hosting ZIP, Chrome Extension ZIP, and Store Assets ZIP directly, open this <code className="font-mono">/downloads</code> page in your AI Studio preview server.
                  </p>
                </div>
              </div>
            ) : needsAdminAuth ? (
              <div className="rounded-2xl bg-slate-50 dark:bg-[#0b1120]/70 border border-slate-200 dark:border-white/10 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Lock className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      Verify Admin Session to Unlock Release Archives
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      All admin download endpoints verify your signed Google / Firebase session on the server before streaming files.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleVerifyAdmin()}
                    disabled={verifyingAdmin}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap"
                  >
                    {verifyingAdmin ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ShieldCheck className="w-3.5 h-3.5" />
                    )}
                    {verifyingAdmin ? 'Verifying...' : 'Verify Admin Session'}
                  </button>
                  <button
                    type="button"
                    onClick={onConnectDrive}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 dark:text-slate-200 dark:bg-white/[0.06] dark:border-white/12 dark:hover:bg-white/[0.1] transition-colors whitespace-nowrap"
                  >
                    Reconnect Google
                  </button>
                </div>
              </div>
            ) : (
              <>
                {adminError && (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 px-4 py-3 flex items-center gap-2.5 text-xs text-rose-700 dark:text-rose-200">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{adminError}</span>
                  </div>
                )}

                {lastCompletedMsg && (
                  <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 px-4 py-3 flex items-center gap-2.5 text-xs text-emerald-800 dark:text-emerald-200">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{lastCompletedMsg}</span>
                  </div>
                )}

                {loadingCatalog && !catalog ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[1, 2, 3].map((idx) => (
                      <div
                        key={idx}
                        className="h-44 rounded-2xl bg-slate-100 dark:bg-white/[0.04] animate-pulse"
                      />
                    ))}
                  </div>
                ) : catalog ? (
                  <div className="space-y-8">
                    {/* Primary Admin ZIP Archives */}
                    <div className="space-y-3">
                      <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        Distribution Archives (ZIP)
                      </h3>
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        {catalog.bundles.map((bundle) => {
                          const Icon = getBundleIcon(bundle.category);
                          const isDownloadingThis = activeBundleId === bundle.id;
                          return (
                            <div
                              key={bundle.id}
                              className="card-3d rounded-2xl bg-slate-50/80 dark:bg-[#0b1120]/70 border border-slate-200 dark:border-white/[0.08] p-5 flex flex-col justify-between gap-4"
                            >
                              <div className="space-y-3">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/10 flex items-center justify-center shrink-0">
                                    <Icon className="w-5 h-5 text-blue-600 dark:text-[#60a5fa]" />
                                  </div>
                                  <div className="text-right font-mono text-xs tabular-nums">
                                    <div className="font-semibold text-slate-900 dark:text-white">
                                      {bundle.available ? formatFileSize(bundle.size) : 'Unavailable'}
                                    </div>
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                      {bundle.chunked ? 'Chunked ZIP' : 'Direct ZIP'}
                                    </div>
                                  </div>
                                </div>

                                <div>
                                  <h4 className="font-display text-base font-bold text-slate-900 dark:text-white">
                                    {bundle.title}
                                  </h4>
                                  <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                    {bundle.filename}
                                  </p>
                                </div>

                                <p className="text-xs text-slate-600 dark:text-[#94a3b8] leading-relaxed">
                                  {bundle.description}
                                </p>
                              </div>

                              <div className="space-y-2.5 pt-3 border-t border-slate-200/80 dark:border-white/[0.08]">
                                {isDownloadingThis && bundle.chunked && (
                                  <div className="space-y-1">
                                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-blue-700 dark:text-blue-300">
                                      <span>Streaming archive...</span>
                                      <span>{bundleProgress}%</span>
                                    </div>
                                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                                      <div
                                        className="h-full bg-blue-600 transition-all duration-150"
                                        style={{ width: `${Math.max(4, bundleProgress)}%` }}
                                      />
                                    </div>
                                  </div>
                                )}

                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
                                    {formatUpdatedDate(bundle.updatedAtMs)}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={!bundle.available || activeBundleId !== null}
                                    onClick={() => void handleDownloadAdminBundle(bundle)}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                                  >
                                    {isDownloadingThis ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Download className="w-3.5 h-3.5" />
                                    )}
                                    {isDownloadingThis ? `${bundleProgress || 0}%` : 'Download ZIP'}
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Individual Store Graphics & Partner Center CSV Table */}
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                            Individual Store Graphics &amp; Listing Metadata ({catalog.storeAssets.length})
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Download specific icons, screenshots, banners, or Partner Center CSV files individually.
                          </p>
                        </div>

                        <div className="relative w-full sm:w-64">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="search"
                            value={assetSearch}
                            onChange={(e) => setAssetSearch(e.target.value)}
                            placeholder="Filter store assets..."
                            aria-label="Filter store assets"
                            className="w-full pl-8 pr-3 py-1.5 rounded-xl text-xs bg-slate-50 dark:bg-[#0b1120] border border-slate-200 dark:border-white/12 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-slate-50 dark:bg-[#0b1120]/80 border-b border-slate-200 dark:border-white/[0.08] text-slate-500 dark:text-slate-400 font-semibold">
                                <th className="py-2.5 px-4">Asset File</th>
                                <th className="py-2.5 px-4">Type</th>
                                <th className="py-2.5 px-4 text-right">Size</th>
                                <th className="py-2.5 px-4 text-right">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                              {filteredStoreAssets.length === 0 ? (
                                <tr>
                                  <td colSpan={4} className="py-6 px-4 text-center text-slate-500 dark:text-slate-400">
                                    No store assets match &ldquo;{assetSearch}&rdquo;.
                                  </td>
                                </tr>
                              ) : (
                                filteredStoreAssets.map((asset) => {
                                  const busy = activeAssetName === asset.filename;
                                  return (
                                    <tr
                                      key={asset.filename}
                                      className="hover:bg-slate-50/80 dark:hover:bg-white/[0.03] transition-colors"
                                    >
                                      <td className="py-2.5 px-4 font-mono text-slate-800 dark:text-slate-200">
                                        <span className="inline-flex items-center gap-2">
                                          {asset.kind === 'csv' ? (
                                            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                          ) : (
                                            <ImageIcon className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                                          )}
                                          <span className="truncate max-w-[260px] sm:max-w-md">{asset.filename}</span>
                                        </span>
                                      </td>
                                      <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400 uppercase font-mono">
                                        {asset.kind}
                                      </td>
                                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                                        {asset.available ? formatFileSize(asset.size) : 'Missing'}
                                      </td>
                                      <td className="py-2.5 px-4 text-right">
                                        <button
                                          type="button"
                                          disabled={!asset.available || busy}
                                          onClick={() => void handleDownloadStoreAsset(asset)}
                                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200/80 dark:text-blue-300 dark:bg-blue-500/15 dark:hover:bg-blue-500/25 dark:border-blue-500/30 disabled:opacity-50 transition-colors whitespace-nowrap"
                                        >
                                          {busy ? (
                                            <Loader2 className="w-3 h-3 animate-spin" />
                                          ) : (
                                            <Download className="w-3 h-3" />
                                          )}
                                          Download
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}
              </>
            )}
          </section>
        )}

        {/* Clean Footer */}
        <footer className="pt-6 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-[#64748b]">
          <span>123PDFWORLD &copy; 2026 &middot; Offline-first PDF apps by VIKSHIT BHARAT TECHNOLOGIES</span>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href="/support"
              onClick={(e) => {
                e.preventDefault();
                onNavigateLegal('support');
              }}
              className="text-slate-600 hover:text-slate-950 dark:text-[#94a3b8] dark:hover:text-white font-semibold transition-colors"
            >
              Support
            </a>
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                onNavigateLegal('about');
              }}
              className="text-slate-600 hover:text-slate-950 dark:text-[#94a3b8] dark:hover:text-white font-semibold transition-colors"
            >
              About Us
            </a>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigateLegal('privacy-policy');
              }}
              className="text-slate-600 hover:text-slate-950 dark:text-[#94a3b8] dark:hover:text-white font-semibold transition-colors"
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigateLegal('terms-and-conditions');
              }}
              className="text-slate-600 hover:text-slate-950 dark:text-[#94a3b8] dark:hover:text-white font-semibold transition-colors"
            >
              Terms &amp; Conditions
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
};
