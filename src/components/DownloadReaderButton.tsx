import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Download, Laptop, Loader2, Smartphone, Terminal } from 'lucide-react';
import { getDocFlowNative } from '../types/docflowNative';

export interface GithubAsset {
  name: string;
  browser_download_url: string;
  size: number;
}

export interface ReleaseInfo {
  tagName: string;
  htmlUrl: string;
  windowsZip?: GithubAsset;
  windowsExe?: GithubAsset;
  androidApk?: GithubAsset;
  linuxAppImage?: GithubAsset;
  linuxDeb?: GithubAsset;
}

const DEFAULT_GITHUB_REPO = 'sreenu8389-max/DOCFLOW---PDF-READER';
const FALLBACK_WINDOWS_URL =
  'https://github.com/sreenu8389-max/DOCFLOW---PDF-READER/releases/download/v1.1.4/DocFlow-PDF-Reader-Windows-Setup.zip';
const FALLBACK_ANDROID_URL =
  'https://github.com/sreenu8389-max/DOCFLOW---PDF-READER/releases/download/v1.1.4/DocFlow-PDF-Reader-Android-1.1.4.apk';
const FALLBACK_APPIMAGE_URL =
  'https://github.com/sreenu8389-max/DOCFLOW---PDF-READER/releases/download/v1.1.4/DocFlow-PDF-Reader-1.1.4-x86_64.AppImage';
const FALLBACK_DEB_URL =
  'https://github.com/sreenu8389-max/DOCFLOW---PDF-READER/releases/download/v1.1.4/docflow-pdf-reader_1.1.4_amd64.deb';

export const GITHUB_REPO = (
  (import.meta.env.VITE_GITHUB_REPO as string | undefined) || DEFAULT_GITHUB_REPO
)
  .trim()
  .replace(/^https?:\/\/github\.com\//i, '')
  .replace(/\/+$/, '');

export function detectClientOs(): 'windows' | 'linux' | 'android' | 'other' {
  if (typeof navigator === 'undefined') return 'windows';
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('android')) return 'android';
  if (ua.includes('win')) return 'windows';
  if (ua.includes('linux')) return 'linux';
  return 'other';
}

export function formatMb(bytes: number): string {
  if (!bytes) return '';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function triggerDirectFileDownload(url: string, filename?: string): void {
  const a = document.createElement('a');
  a.href = url;
  if (filename) a.download = filename;
  a.rel = 'noopener noreferrer';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => a.remove(), 1500);
}

let cachedReleasePromise: Promise<ReleaseInfo | null> | null = null;

export async function fetchLatestRelease(repoSlug: string = GITHUB_REPO): Promise<ReleaseInfo | null> {
  if (!repoSlug || !repoSlug.includes('/')) return null;
  if (!cachedReleasePromise) {
    cachedReleasePromise = fetch(`https://api.github.com/repos/${repoSlug}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = (await res.json()) as {
          tag_name?: string;
          html_url?: string;
          assets?: GithubAsset[];
        };
        const assets = Array.isArray(data.assets) ? data.assets : [];
        return {
          tagName: data.tag_name || 'latest',
          htmlUrl: data.html_url || `https://github.com/${repoSlug}/releases/latest`,
          windowsZip: assets.find((a) => {
            const lower = a.name.toLowerCase();
            return lower.endsWith('.zip') && (lower.includes('win') || lower.includes('setup') || lower.includes('exe'));
          }),
          windowsExe: assets.find((a) => a.name.toLowerCase().endsWith('.exe')),
          androidApk: assets.find((a) => a.name.toLowerCase().endsWith('.apk')),
          linuxAppImage: assets.find((a) => a.name.toLowerCase().endsWith('.appimage')),
          linuxDeb: assets.find((a) => a.name.toLowerCase().endsWith('.deb')),
        };
      })
      .catch(() => null);
  }
  return cachedReleasePromise;
}

export async function downloadLatestReaderAsset(
  target: 'windows' | 'android' | 'appimage' | 'deb',
): Promise<void> {
  const info = await fetchLatestRelease(GITHUB_REPO);
  if (target === 'windows') {
    const asset = info?.windowsZip || info?.windowsExe;
    triggerDirectFileDownload(
      asset?.browser_download_url || FALLBACK_WINDOWS_URL,
      asset?.name || 'DocFlow-PDF-Reader-Windows-Setup.zip',
    );
  } else if (target === 'android') {
    const asset = info?.androidApk;
    triggerDirectFileDownload(
      asset?.browser_download_url || FALLBACK_ANDROID_URL,
      asset?.name || 'DocFlow-PDF-Reader-Android-1.1.4.apk',
    );
  } else if (target === 'appimage') {
    const asset = info?.linuxAppImage;
    triggerDirectFileDownload(
      asset?.browser_download_url || FALLBACK_APPIMAGE_URL,
      asset?.name || 'DocFlow-PDF-Reader-1.1.4-x86_64.AppImage',
    );
  } else {
    const asset = info?.linuxDeb;
    triggerDirectFileDownload(
      asset?.browser_download_url || FALLBACK_DEB_URL,
      asset?.name || 'docflow-pdf-reader_1.1.4_amd64.deb',
    );
  }
}

export const DIRECT_ANDROID_APK_FALLBACK_URL = FALLBACK_ANDROID_URL;

interface DownloadReaderButtonProps {
  variant?: 'header' | 'sidebar';
  collapsed?: boolean;
  onOpenDownloadsPage?: () => void;
}

export const DownloadReaderButton: React.FC<DownloadReaderButtonProps> = ({
  variant = 'header',
  collapsed = false,
  onOpenDownloadsPage,
}) => {
  const [open, setOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [release, setRelease] = useState<ReleaseInfo | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const detectedOs = detectClientOs();
  const isNativeDesktop = Boolean(getDocFlowNative()?.isNativeDesktop);

  // Preload latest GitHub release asset URLs silently on mount so downloads start instantly
  useEffect(() => {
    if (isNativeDesktop) return;
    let active = true;
    void fetchLatestRelease(GITHUB_REPO).then((info) => {
      if (active && info) setRelease(info);
    });
    return () => {
      active = false;
    };
  }, [isNativeDesktop]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  // Hide download button inside the already-installed native Electron desktop app
  if (isNativeDesktop) {
    return null;
  }

  const resolveRelease = async (): Promise<ReleaseInfo | null> => {
    if (release) return release;
    const info = await fetchLatestRelease(GITHUB_REPO);
    if (info) setRelease(info);
    return info;
  };

  const startPlatformDownload = async (target: 'windows' | 'android' | 'appimage' | 'deb') => {
    setOpen(false);
    setDownloading(true);
    try {
      await downloadLatestReaderAsset(target);
      if (!release) {
        const info = await resolveRelease();
        if (info) setRelease(info);
      }
    } finally {
      setTimeout(() => setDownloading(false), 900);
    }
  };

  const handlePrimaryDownload = () => {
    if (detectedOs === 'android') {
      void startPlatformDownload('android');
      return;
    }
    void startPlatformDownload(detectedOs === 'linux' ? 'appimage' : 'windows');
  };

  const primaryWinAsset = release?.windowsZip || release?.windowsExe;
  const winLabel = release?.windowsZip
    ? 'Windows Installer (.exe ZIP)'
    : 'Windows Installer (.exe)';

  const menuAlignClass =
    variant === 'sidebar'
      ? collapsed
        ? 'left-full bottom-0 ml-2'
        : 'left-0 bottom-full mb-2'
      : 'right-0 top-full mt-2';

  return (
    <div ref={containerRef} className="relative">
      {variant === 'sidebar' ? (
        collapsed ? (
          <button
            type="button"
            onClick={handlePrimaryDownload}
            disabled={downloading}
            title="Download Offline Desktop Reader directly"
            className="w-full h-11 flex items-center justify-center rounded-xl text-xs font-semibold text-white bg-gradient-to-br from-blue-600 to-blue-700 border border-white/20 hover:from-blue-500 hover:to-blue-700 shadow-[0_0_16px_rgba(37,99,235,0.4)] transition-all disabled:opacity-70"
          >
            {downloading ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Download className="w-4 h-4 shrink-0" />
            )}
          </button>
        ) : (
          <div className="w-full flex items-stretch rounded-xl overflow-hidden bg-gradient-to-br from-blue-600 to-blue-700 border border-white/20 shadow-[0_0_18px_rgba(37,99,235,0.35)]">
            <button
              type="button"
              onClick={handlePrimaryDownload}
              disabled={downloading}
              title="Download Offline Desktop Reader directly"
              className="flex-1 flex items-center gap-2 px-3 py-2.5 text-xs font-bold text-white hover:bg-white/10 transition-colors whitespace-nowrap disabled:opacity-70"
            >
              {downloading ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Download className="w-4 h-4 shrink-0" />
              )}
              <span>{downloading ? 'Downloading...' : 'Download Reader'}</span>
            </button>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              title="Choose Windows or Linux installer"
              aria-label="Choose installer platform"
              className="px-2.5 border-l border-white/20 text-white hover:bg-white/10 transition-colors flex items-center justify-center"
            >
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
          </div>
        )
      ) : (
        <div className="inline-flex items-stretch rounded-[10px] overflow-hidden bg-gradient-to-br from-blue-600 to-blue-700 border border-white/20 shadow-[0_0_20px_rgba(37,99,235,0.4)] shrink-0">
          <button
            type="button"
            onClick={handlePrimaryDownload}
            disabled={downloading}
            title="Download Native Offline Desktop Reader directly"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/10 transition-colors whitespace-nowrap disabled:opacity-70"
          >
            {downloading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : (
              <Download className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden sm:inline">
              {downloading
                ? 'Downloading...'
                : detectedOs === 'android'
                  ? 'Download Android App'
                  : 'Download Reader'}
            </span>
            <span className="sm:hidden">
              {downloading ? '...' : detectedOs === 'android' ? 'Android App' : 'App'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            title="Choose Windows (.exe), Android (.apk), or Linux (.AppImage / .deb)"
            aria-label="Choose installer platform"
            className="px-2 border-l border-white/20 text-white hover:bg-white/10 transition-colors flex items-center justify-center"
          >
            <ChevronDown className={`w-3 h-3 opacity-90 transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
        </div>
      )}

      {open && (
        <div
          className={`absolute ${menuAlignClass} w-72 rounded-2xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/12 shadow-xl dark:shadow-2xl p-3 z-50 text-left`}
        >
          <div className="flex items-center justify-between px-1 pb-2 mb-2 border-b border-slate-100 dark:border-white/[0.08]">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Direct Installer Download</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">100% offline Windows, Android &amp; Linux</p>
            </div>
            {release?.tagName && (
              <span className="font-mono text-[10px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-400/30 px-1.5 py-0.5 rounded-md">
                {release.tagName}
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => void startPlatformDownload('windows')}
              className={`w-full text-left flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition-colors ${
                detectedOs === 'windows'
                  ? 'bg-blue-50 border-blue-200 hover:bg-blue-100/70 dark:bg-blue-500/15 dark:border-blue-400/35 dark:hover:bg-blue-500/25'
                  : 'bg-slate-50 border-slate-200/80 hover:bg-slate-100 dark:bg-white/[0.03] dark:border-white/[0.08] dark:hover:bg-white/[0.07]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Laptop className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {winLabel}
                  </span>
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                    {primaryWinAsset
                      ? `Windows 64-bit · ${formatMb(primaryWinAsset.size)}`
                      : 'Windows 10 / 11 (64-bit)'}
                  </span>
                </span>
              </span>
              <Download className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => void startPlatformDownload('android')}
              className={`w-full text-left flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition-colors ${
                detectedOs === 'android'
                  ? 'bg-emerald-50 border-emerald-200 hover:bg-emerald-100/70 dark:bg-emerald-500/15 dark:border-emerald-400/35 dark:hover:bg-emerald-500/25'
                  : 'bg-slate-50 border-slate-200/80 hover:bg-slate-100 dark:bg-white/[0.03] dark:border-white/[0.08] dark:hover:bg-white/[0.07]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Smartphone className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    Android Offline App (.apk)
                  </span>
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                    {release?.androidApk
                      ? `Android 7+ · ${formatMb(release.androidApk.size)}`
                      : 'Android 7+ · Offline OCR & Voice'}
                  </span>
                </span>
              </span>
              <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => void startPlatformDownload('appimage')}
              className={`w-full text-left flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition-colors ${
                detectedOs === 'linux'
                  ? 'bg-blue-50 border-blue-200 hover:bg-blue-100/70 dark:bg-blue-500/15 dark:border-blue-400/35 dark:hover:bg-blue-500/25'
                  : 'bg-slate-50 border-slate-200/80 hover:bg-slate-100 dark:bg-white/[0.03] dark:border-white/[0.08] dark:hover:bg-white/[0.07]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Terminal className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    Linux AppImage (.AppImage)
                  </span>
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                    {release?.linuxAppImage
                      ? `Universal x86_64 · ${formatMb(release.linuxAppImage.size)}`
                      : 'Ubuntu, Fedora, Arch, Mint'}
                  </span>
                </span>
              </span>
              <Download className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => void startPlatformDownload('deb')}
              className="w-full text-left flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border bg-slate-50 border-slate-200/80 hover:bg-slate-100 dark:bg-white/[0.03] dark:border-white/[0.08] dark:hover:bg-white/[0.07] transition-colors"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Terminal className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    Linux Debian/Ubuntu (.deb)
                  </span>
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                    {release?.linuxDeb
                      ? `amd64 Package · ${formatMb(release.linuxDeb.size)}`
                      : 'Debian, Ubuntu, Pop!_OS'}
                  </span>
                </span>
              </span>
              <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            </button>
          </div>

          {onOpenDownloadsPage && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenDownloadsPage();
              }}
              className="mt-2.5 w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 dark:text-blue-300 dark:bg-blue-500/15 dark:hover:bg-blue-500/25 dark:border-blue-400/30 transition-colors"
            >
              Open Full Downloads Page
            </button>
          )}
        </div>
      )}
    </div>
  );
};
