import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BarChart3,
  BookOpen,
  Camera,
  CloudUpload,
  ExternalLink,
  FileCheck2,
  FolderOpen,
  Heart,
  Home,
  Laptop,
  Layers,
  LayoutGrid,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  PlayCircle,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import type { ProctoredExamStudioPrefill } from './components/ProctoredExamStudio';
import {
  ensureFreshDriveTokenIfKeptLoggedIn,
  getDriveAccessToken,
  getKeepLoggedInPreference,
  initAuth,
  setKeepLoggedInPreference,
  signInWithGoogleDrive,
  signOutGoogle,
  UnauthorizedDomainError,
} from './lib/firebase';
import {
  DriveAuthError,
  downloadPdfFromGoogleDrive,
  ensureDocFlowFolder,
  getCachedDocFlowFolderId,
  getDriveFileMeta,
  getDriveFolderUrl,
  resetDriveSessionCache,
  uploadNewPdfToGoogleDrive,
} from './lib/googleDrive';
import { resetGoogleAiScannerCache } from './lib/userAiScanner';
import { hasValidPdfHeader } from './lib/pdfSecurity';
import {
  registerBrowserFileHandle,
  validateUploadFileSize,
  type BrowserFileSystemFileHandle,
} from './lib/pdfBrowserCapabilities';
import {
  idbDeleteDocument,
  idbDeleteFolder,
  idbGetAllDocuments,
  idbGetAllFolders,
  idbGetAnnotationsForDoc,
  idbGetPdfBytes,
  idbPutDocument,
  idbPutFolder,
  idbReplaceAnnotationsForDoc,
  idbSavePdfBytes,
} from './lib/indexedDb';
import {
  backfillLocalPdfsToDrive,
  deleteDocumentFromDrive,
  downloadDocumentBlobFromDrive,
  getWebDeviceId,
  MAX_CLOUD_PDF_BYTES,
  overwriteDocumentInDrive,
  pullDriveWorkspace,
  saveWorkspaceIndexToDrive,
  uploadNewDocumentToDrive,
} from './lib/cloudSync';
import type {
  ConnectedDevice,
  DocFlowDocument,
  DocFlowFolder,
  PdfAnnotation,
  SourceType,
  WorkspaceSection,
} from './types/docflow';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LibraryWorkspace } from './components/LibraryWorkspace';
import { OfflineIndicator } from './components/PWAInstallButton';
import { GoogleDriveLogo, GoogleSignInButton } from './components/GoogleSignInButton';
import { ConfirmActionModal, type ConfirmModalRequest } from './components/ConfirmActionModal';
import { DriveConnectModal } from './components/DriveConnectModal';
import type { AiStudioMode } from './components/AiStudio';
import type { LegalPageKind } from './components/LegalPages';
import { ensureAdSenseScriptLoaded } from './lib/adsense';
import { GoogleAdSlot } from './components/GoogleAdSlot';
import { DocFlowLogo } from './components/DocFlowLogo';
import { Cartoon3DIcon, type Cartoon3DIconName } from './components/Cartoon3DIcon';
import { StandaloneReaderHome } from './components/StandaloneReaderHome';
import { MobileReaderAppMenu } from './components/MobileReaderAppMenu';
import { parseSectionRoute, sectionToPath, usePageSeo } from './hooks/usePageSeo';
import {
  FEATURE_PAGES_BY_SLUG,
  FEATURE_PAGE_BY_TOOL_ID,
  findFeaturePageByPath,
  type FeatureToolId,
} from './lib/featurePages';
import { getDocFlowNative, type NativePdfFilePayload } from './types/docflowNative';
import { ThemeSelector } from './components/ThemeSelector';
import { LanguageSelector } from './components/LanguageSelector';
import { useI18n } from './lib/i18n';
import { refreshFullWebsiteTranslation } from './lib/domTranslator';
import {
  BackgroundTaskFloatingDock,
  BackgroundTaskHeaderButton,
} from './components/BackgroundTaskDock';
import { registerTaskNavigator } from './lib/backgroundTasks';
import {
  hasDonationPromptShownInSession,
  isDonationAutoPromptMuted,
  markDonationPromptShownInSession,
  notifyDonationTaskCompleted,
  subscribeDonationTaskCompleted,
  type DonationPromptReason,
} from './lib/donations';

const PdfViewerEditor = lazy(() =>
  import('./components/PdfViewerEditor').then((m) => ({ default: m.PdfViewerEditor })),
);
const PhotoScanner = lazy(() =>
  import('./components/PhotoScanner').then((m) => ({ default: m.PhotoScanner })),
);
const PdfOrganizer = lazy(() =>
  import('./components/PdfOrganizer').then((m) => ({ default: m.PdfOrganizer })),
);
const PdfToolsSuite = lazy(() =>
  import('./components/PdfToolsSuite').then((m) => ({ default: m.PdfToolsSuite })),
);
const AiStudio = lazy(() =>
  import('./components/AiStudio').then((m) => ({ default: m.AiStudio })),
);
const DeviceSyncModal = lazy(() =>
  import('./components/DeviceSyncModal').then((m) => ({ default: m.DeviceSyncModal })),
);
const LegalPage = lazy(() =>
  import('./components/LegalPages').then((m) => ({ default: m.LegalPage })),
);
const AdminTrafficModal = lazy(() =>
  import('./components/AdminTrafficModal').then((m) => ({ default: m.AdminTrafficModal })),
);
const DownloadsPage = lazy(() =>
  import('./components/DownloadsPage').then((m) => ({ default: m.DownloadsPage })),
);
const SupportDonateModal = lazy(() =>
  import('./components/SupportDonateModal').then((m) => ({ default: m.SupportDonateModal })),
);
const DemoVideoModal = lazy(() =>
  import('./components/DemoVideoModal').then((m) => ({ default: m.DemoVideoModal })),
);
const ProctoredExamRoom = lazy(() =>
  import('./components/ProctoredExamRoom').then((m) => ({ default: m.ProctoredExamRoom })),
);
const ProctoredExamStudio = lazy(() =>
  import('./components/ProctoredExamStudio').then((m) => ({ default: m.ProctoredExamStudio })),
);

const ToolFallback = () => (
  <div className="flex-1 flex flex-col items-center justify-center gap-3 p-8 bg-slate-50 dark:bg-[#0b1120]">
    <div className="w-9 h-9 rounded-full border-2 border-blue-200 dark:border-blue-900 border-t-blue-600 animate-spin" />
    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
      Loading PDF workspace tool...
    </span>
  </div>
);

const OWNER_EMAIL = 'sreenu8389@gmail.com';

function makeSafeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

interface PendingConfirm {
  request: ConfirmModalRequest;
  resolve: (confirmed: boolean) => void;
}

function parseLegalRoute(pathname: string): LegalPageKind | null {
  const p = pathname.replace(/\/+$/, '').toLowerCase();
  if (p === '/privacy-policy' || p === '/privacy') return 'privacy-policy';
  if (p === '/terms-and-conditions' || p === '/terms') return 'terms-and-conditions';
  if (p === '/support' || p === '/help') return 'support';
  if (p === '/about' || p === '/developer' || p === '/team' || p === '/founders') return 'about';
  return null;
}

type ProctoredRouteState = { mode: 'room'; examId: string } | null;

function parseProctoredExamRoute(pathname: string): ProctoredRouteState {
  const trimmed = pathname.replace(/\/+$/, '');
  const roomMatch = trimmed.match(/^\/exam\/([a-zA-Z0-9_-]+)$/i);
  if (roomMatch && roomMatch[1]) {
    return { mode: 'room', examId: roomMatch[1] };
  }
  return null;
}

function isReaderUrl(loc: Location): boolean {
  const p = loc.pathname.replace(/\/+$/, '');
  if (p === '/reader') return true;
  const params = new URLSearchParams(loc.search);
  return params.get('mode') === 'reader';
}

function parseDriveFileIdFromUrl(loc: Location): string | null {
  const params = new URLSearchParams(loc.search);
  const directId = params.get('driveFileId')?.trim();
  if (directId) return directId;

  // Google Workspace Marketplace / Google Drive UI Integration "Open with -> 123PDFWORLD"
  // passes ?state={"ids":["<FILE_ID>"],"action":"open","userId":"..."}
  const rawState = params.get('state')?.trim();
  if (rawState) {
    try {
      const parsed = JSON.parse(rawState) as {
        ids?: unknown;
        exportIds?: unknown;
        action?: string;
      };
      const firstId = Array.isArray(parsed.ids)
        ? parsed.ids.find((v): v is string => typeof v === 'string' && v.trim().length > 0)
        : Array.isArray(parsed.exportIds)
          ? parsed.exportIds.find((v): v is string => typeof v === 'string' && v.trim().length > 0)
          : undefined;
      if (firstId) return firstId.trim();
    } catch {
      // Ignore malformed state parameter
    }
  }
  return null;
}

interface DriveHandoffInfo {
  driveFileId: string;
  title: string;
  webViewLink?: string;
  docId: string;
}

function DocFlowShell() {
  const [legalPage, setLegalPage] = useState<LegalPageKind | null>(() => {
    if (typeof window === 'undefined') return null;
    return parseLegalRoute(window.location.pathname);
  });
  const [proctoredRoute, setProctoredRoute] = useState<ProctoredRouteState>(() => {
    if (typeof window === 'undefined') return null;
    return parseProctoredExamRoute(window.location.pathname);
  });
  const [readerMode, setReaderMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (getDocFlowNative()?.isNativeDesktop) return true;
    return isReaderUrl(window.location);
  });
  const [pendingDriveFileId, setPendingDriveFileId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return parseDriveFileIdFromUrl(window.location);
  });
  const [uploadingReaderToDrive, setUploadingReaderToDrive] = useState(false);
  const [isReadingAloudActive, setIsReadingAloudActive] = useState(false);
  const [formsFocusMode, setFormsFocusMode] = useState(false);
  const [driveHandoffInfo, setDriveHandoffInfo] = useState<DriveHandoffInfo | null>(null);
  const readerWebHandoffTriggerRef = useRef<(() => void) | null>(null);
  const [section, setSection] = useState<WorkspaceSection>(() => {
    if (typeof window === 'undefined') return 'library';
    return parseSectionRoute(window.location.pathname);
  });
  const [activeFeatureSlug, setActiveFeatureSlug] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return findFeaturePageByPath(window.location.pathname)?.slug || null;
  });
  const [activeToolId, setActiveToolId] = useState<FeatureToolId | undefined>(() => {
    if (typeof window === 'undefined') return undefined;
    return findFeaturePageByPath(window.location.pathname)?.toolId;
  });
  const activeFeaturePage = activeFeatureSlug ? FEATURE_PAGES_BY_SLUG[activeFeatureSlug] || null : null;
  const [examStudioPrefill, setExamStudioPrefill] = useState<ProctoredExamStudioPrefill | undefined>(
    undefined,
  );
  // Keep visited tool tabs mounted so OCR, conversions, compression & scans continue running in background when switching tabs
  const [visitedSections, setVisitedSections] = useState<Record<WorkspaceSection, boolean>>(() => {
    const initial: WorkspaceSection =
      typeof window === 'undefined' ? 'library' : parseSectionRoute(window.location.pathname);
    return {
      library: true,
      viewer: initial === 'viewer',
      scanner: initial === 'scanner',
      organizer: initial === 'organizer',
      tools: initial === 'tools',
      exam: initial === 'exam',
      'ai-studio': initial === 'ai-studio',
      downloads: initial === 'downloads',
    };
  });
  const [globalDragActive, setGlobalDragActive] = useState(false);
  const globalDragDepthRef = useRef(0);
  const [user, setUser] = useState<User | null>(null);
  const [driveAccessToken, setDriveAccessToken] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [restoringDrive, setRestoringDrive] = useState(false);
  const [keepLoggedIn, setKeepLoggedIn] = useState<boolean>(() => getKeepLoggedInPreference());
  const [showDriveConnectModal, setShowDriveConnectModal] = useState(false);
  const [aiStudioMode, setAiStudioMode] = useState<AiStudioMode>('ocr-office');
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [syncing, setSyncing] = useState(false);
  const [hasPendingMetadataSync, setHasPendingMetadataSync] = useState(false);
  const [driveFolderId, setDriveFolderId] = useState<string | null>(null);
  const [workspaceFileId, setWorkspaceFileId] = useState<string | null>(null);

  const [documents, setDocuments] = useState<DocFlowDocument[]>([]);
  const [folders, setFolders] = useState<DocFlowFolder[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const [activeDoc, setActiveDoc] = useState<DocFlowDocument | null>(null);
  const [activeBytes, setActiveBytes] = useState<Uint8Array | null>(null);
  const [activeAnnotations, setActiveAnnotations] = useState<PdfAnnotation[]>([]);
  const [nativeFilePaths, setNativeFilePaths] = useState<Record<string, string>>({});
  const [pendingScanFiles, setPendingScanFiles] = useState<File[] | undefined>(undefined);
  const [devices, setDevices] = useState<ConnectedDevice[]>([]);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [showTrafficModal, setShowTrafficModal] = useState(false);
  const [showDonateModal, setShowDonateModal] = useState(false);
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [donatePromptReason, setDonatePromptReason] = useState<DonationPromptReason>('manual');
  const [donateTaskLabel, setDonateTaskLabel] = useState<string | null>(null);
  const showDonateModalRef = useRef(false);
  const otherModalOpenRef = useRef(false);
  const openManualDonateModal = useCallback(() => {
    setDonatePromptReason('manual');
    setDonateTaskLabel(null);
    setShowDonateModal(true);
  }, []);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const stored = window.localStorage.getItem('docflow-sidebar-collapsed');
      return stored === null ? true : stored === '1';
    } catch {
      return true;
    }
  });
  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('docflow-sidebar-collapsed', next ? '1' : '0');
      } catch {
        // ignore storage error
      }
      return next;
    });
  }, []);
  const [toast, setToast] = useState('');
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const currentDeviceId = getWebDeviceId();

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const globalOpenInputRef = useRef<HTMLInputElement | null>(null);

  const driveConnected = Boolean(user && driveAccessToken);
  const driveFolderUrl = driveConnected ? getDriveFolderUrl(driveFolderId) : null;
  const isOwner = Boolean(user?.email && user.email.toLowerCase() === OWNER_EMAIL);

  const nativePolicy = getDocFlowNative()?.policy;
  const isAirGapDesktop = Boolean(nativePolicy?.airGapMode || nativePolicy?.disableWebHandoff);

  useEffect(() => {
    if (isOnline && !isAirGapDesktop) {
      void ensureAdSenseScriptLoaded();
    }
  }, [isOnline, isAirGapDesktop]);

  const { t, lang: uiLang } = useI18n();

  usePageSeo(section, legalPage, readerMode, activeDoc?.title || null, activeFeaturePage);

  useEffect(() => {
    if (uiLang === 'en') return;
    const id = window.requestAnimationFrame(() => {
      refreshFullWebsiteTranslation();
    });
    return () => window.cancelAnimationFrame(id);
  }, [section, legalPage, readerMode, uiLang]);

  const navigateSection = useCallback((nextSection: WorkspaceSection) => {
    setLegalPage(null);
    setProctoredRoute(null);
    setReaderMode(false);
    setActiveFeatureSlug(null);
    setSection(nextSection);
    setVisitedSections((prev) => (prev[nextSection] ? prev : { ...prev, [nextSection]: true }));
    if (typeof window !== 'undefined') {
      const nextPath = sectionToPath(nextSection);
      if (window.location.pathname !== nextPath || window.location.search) {
        window.history.pushState({}, '', nextPath);
      }
    }
  }, []);

  const navigateFeature = useCallback((slug: string) => {
    const feat = FEATURE_PAGES_BY_SLUG[slug.toLowerCase()];
    if (!feat) return;
    setLegalPage(null);
    setProctoredRoute(null);
    setReaderMode(false);
    setActiveFeatureSlug(feat.slug);
    if (feat.toolId) {
      setActiveToolId(feat.toolId);
    }
    setSection(feat.section);
    setVisitedSections((prev) => (prev[feat.section] ? prev : { ...prev, [feat.section]: true }));
    if (typeof window !== 'undefined') {
      if (window.location.pathname !== feat.path || window.location.search) {
        window.history.pushState({}, '', feat.path);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const openProctoredExamRoom = useCallback((examId: string) => {
    const cleanId = examId.trim();
    if (!cleanId) return;
    setLegalPage(null);
    setReaderMode(false);
    setProctoredRoute({ mode: 'room', examId: cleanId });
    if (typeof window !== 'undefined') {
      const nextPath = `/exam/${encodeURIComponent(cleanId)}`;
      if (window.location.pathname !== nextPath) {
        window.history.pushState({}, '', nextPath);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const openExamWorldWithPrefill = useCallback(
    (prefill: ProctoredExamStudioPrefill) => {
      setExamStudioPrefill({ ...prefill, importNonce: Date.now() });
      navigateSection('exam');
    },
    [navigateSection],
  );

  const handleSelectedToolChange = useCallback((toolId: FeatureToolId) => {
    setActiveToolId(toolId);
    const feat = FEATURE_PAGE_BY_TOOL_ID[toolId];
    if (feat) {
      setActiveFeatureSlug(feat.slug);
      if (typeof window !== 'undefined' && window.location.pathname !== feat.path) {
        window.history.pushState({}, '', feat.path);
      }
    }
  }, []);

  useEffect(() => {
    setVisitedSections((prev) => (prev[section] ? prev : { ...prev, [section]: true }));
  }, [section]);

  useEffect(() => {
    registerTaskNavigator(navigateSection);
    return () => registerTaskNavigator(null);
  }, [navigateSection]);

  useEffect(() => {
    showDonateModalRef.current = showDonateModal;
  }, [showDonateModal]);

  useEffect(() => {
    otherModalOpenRef.current = Boolean(
      showSyncModal || showTrafficModal || showDriveConnectModal || pendingConfirm,
    );
  }, [showSyncModal, showTrafficModal, showDriveConnectModal, pendingConfirm]);

  // Auto-popup donation request after successful task completion (once per session, respects mute/donated)
  useEffect(() => {
    if (isAirGapDesktop) return;
    let timerId: number | null = null;
    const unsubscribe = subscribeDonationTaskCompleted((label) => {
      if (
        showDonateModalRef.current ||
        otherModalOpenRef.current ||
        isDonationAutoPromptMuted() ||
        hasDonationPromptShownInSession('task')
      ) {
        return;
      }
      if (timerId !== null) window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        timerId = null;
        if (
          showDonateModalRef.current ||
          otherModalOpenRef.current ||
          isDonationAutoPromptMuted() ||
          hasDonationPromptShownInSession('task')
        ) {
          return;
        }
        markDonationPromptShownInSession('task');
        setDonatePromptReason('task-complete');
        setDonateTaskLabel(label || null);
        setShowDonateModal(true);
      }, 900);
    });
    return () => {
      unsubscribe();
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [isAirGapDesktop]);

  // Auto-popup donation request on exit intent (cursor moving upward toward tab/browser close X button)
  useEffect(() => {
    if (isAirGapDesktop || typeof document === 'undefined' || typeof window === 'undefined') return;
    const mountedAt = Date.now();
    let hasMovedInside = false;

    const onPointerMove = (e: MouseEvent) => {
      if (e.clientY > 40) {
        hasMovedInside = true;
      }
    };

    const triggerExitIntent = (clientY: number) => {
      if (!hasMovedInside) return;
      if (Date.now() - mountedAt < 3000) return;
      if (clientY > 16) return;
      if (
        showDonateModalRef.current ||
        otherModalOpenRef.current ||
        isDonationAutoPromptMuted() ||
        hasDonationPromptShownInSession('exit')
      ) {
        return;
      }
      markDonationPromptShownInSession('exit');
      setDonatePromptReason('exit-intent');
      setDonateTaskLabel(null);
      setShowDonateModal(true);
    };

    const onMouseLeave = (e: MouseEvent) => {
      triggerExitIntent(e.clientY);
    };

    const onMouseOut = (e: MouseEvent) => {
      const related = e.relatedTarget || (e as MouseEvent & { toElement?: EventTarget | null }).toElement;
      if (!related) {
        triggerExitIntent(e.clientY);
      }
    };

    window.addEventListener('mousemove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    window.addEventListener('mouseout', onMouseOut);
    return () => {
      window.removeEventListener('mousemove', onPointerMove);
      document.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('mouseout', onMouseOut);
    };
  }, [isAirGapDesktop]);

  const enterReaderMode = useCallback(() => {
    setLegalPage(null);
    setReaderMode(true);
    if (typeof window !== 'undefined') {
      const target = '/?mode=reader';
      if (`${window.location.pathname}${window.location.search}` !== target) {
        window.history.pushState({}, '', target);
      }
    }
  }, []);

  const exitReaderModeToStudio = useCallback(
    (targetSection?: WorkspaceSection) => {
      const native = getDocFlowNative();
      if (native) {
        if (native.policy?.airGapMode || native.policy?.disableExternalLinks) return;
        void native.openExternal('https://123pdfworld.com/');
        return;
      }
      setReaderMode(false);
      navigateSection(targetSection || (activeDoc ? 'viewer' : 'library'));
    },
    [activeDoc, navigateSection],
  );

  // If File -> Open/Edit in 123pdfworld.com is clicked in Desktop Reader with no PDF open, open 123pdfworld.com
  useEffect(() => {
    const native = getDocFlowNative();
    if (!native?.onMenuAction) return;
    return native.onMenuAction((action) => {
      if (action === 'open-web-editor' && !readerWebHandoffTriggerRef.current) {
        if (native.policy?.airGapMode || native.policy?.disableExternalLinks) return;
        void native.openExternal('https://123pdfworld.com/');
      }
    });
  }, []);

  const navigateLegal = useCallback((target: LegalPageKind | null) => {
    setLegalPage(target);
    if (typeof window !== 'undefined') {
      const nextUrl =
        target === 'privacy-policy'
          ? '/privacy'
          : target === 'terms-and-conditions'
            ? '/terms'
            : target === 'support'
              ? '/support'
              : target === 'about'
                ? '/about'
                : sectionToPath(section);
      if (window.location.pathname !== nextUrl) {
        window.history.pushState({}, '', nextUrl);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [section]);

  useEffect(() => {
    const onPopState = () => {
      const nextLegal = parseLegalRoute(window.location.pathname);
      const nextProctored = parseProctoredExamRoute(window.location.pathname);
      setLegalPage(nextLegal);
      setProctoredRoute(nextProctored);
      setReaderMode(isReaderUrl(window.location));
      if (!nextLegal && !nextProctored) {
        const feat = findFeaturePageByPath(window.location.pathname);
        setActiveFeatureSlug(feat?.slug || null);
        if (feat?.toolId) {
          setActiveToolId(feat.toolId);
        }
        setSection(parseSectionRoute(window.location.pathname));
      }
    };
    const onOpenExamEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<{ examId?: string }>).detail;
      if (detail?.examId) {
        openProctoredExamRoom(detail.examId);
      }
    };
    const onConvertToExamEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<ProctoredExamStudioPrefill>).detail;
      if (detail) {
        openExamWorldWithPrefill(detail);
      }
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('docflow:open-proctored-exam', onOpenExamEvent);
    window.addEventListener('docflow:convert-to-exam', onConvertToExamEvent);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('docflow:open-proctored-exam', onOpenExamEvent);
      window.removeEventListener('docflow:convert-to-exam', onConvertToExamEvent);
    };
  }, [openProctoredExamRoom, openExamWorldWithPrefill]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  }, []);

  const requestConfirmation = useCallback((request: ConfirmModalRequest): Promise<boolean> => {
    return new Promise<boolean>((resolve) => {
      setPendingConfirm({ request, resolve });
    });
  }, []);

  const resolveConfirmation = (confirmed: boolean) => {
    setPendingConfirm((prev) => {
      if (prev) prev.resolve(confirmed);
      return null;
    });
  };

  const handleDriveError = useCallback(
    (err: unknown, fallbackMsg: string) => {
      if (err instanceof DriveAuthError) {
        if (getKeepLoggedInPreference()) {
          void ensureFreshDriveTokenIfKeptLoggedIn().then((refreshed) => {
            if (refreshed) {
              setUser(refreshed.user);
              setDriveAccessToken(refreshed.accessToken);
              showToast('Google Drive session refreshed automatically');
            } else {
              setDriveAccessToken(null);
              showToast(err.message);
            }
          });
          return;
        }
        setDriveAccessToken(null);
        showToast(err.message);
        return;
      }
      console.error(fallbackMsg, err);
      showToast(err instanceof Error ? err.message : fallbackMsg);
    },
    [showToast],
  );

  const refreshLocalLibrary = useCallback(async () => {
    const [docs, flds] = await Promise.all([idbGetAllDocuments(), idbGetAllFolders()]);
    setDocuments(docs);
    setFolders(flds);
  }, []);

  const runReadAndBackfillDriveSync = useCallback(
    async (activeUser: User, token: string, silent = false) => {
      if (!navigator.onLine) return;
      setSyncing(true);
      try {
        // 1. Pull all PDFs & workspace metadata from My Drive / DocFlow (read-only)
        const pulled = await pullDriveWorkspace(activeUser, token);
        setDevices(pulled.devices);
        setDriveFolderId(pulled.driveFolderId);
        setWorkspaceFileId(pulled.workspaceFileId);

        // 2. Upload any local-only PDFs that aren't in Google Drive yet (non-destructive POST)
        let uploadedNewCount = 0;
        if (pulled.hasUnuploadedLocalPdfs) {
          uploadedNewCount = await backfillLocalPdfsToDrive(token);
        }

        // 3. Create initial docflow-workspace.json only if one does not exist yet (non-destructive POST)
        if (!pulled.workspaceFileId) {
          const createdIndex = await saveWorkspaceIndexToDrive(activeUser, token, {
            allowOverwriteExisting: false,
            devices: pulled.devices,
            workspaceFileId: null,
          });
          if (createdIndex.workspaceFileId) {
            setWorkspaceFileId(createdIndex.workspaceFileId);
            setHasPendingMetadataSync(false);
          }
        }

        await refreshLocalLibrary();
        if (!silent) {
          if (uploadedNewCount > 0) {
            showToast(`Synced Google Drive · Uploaded ${uploadedNewCount} PDF${uploadedNewCount > 1 ? 's' : ''}`);
          } else {
            showToast('Google Drive workspace synced');
          }
        }
      } catch (err) {
        handleDriveError(err, 'Google Drive sync failed');
      } finally {
        setSyncing(false);
      }
    },
    [handleDriveError, refreshLocalLibrary, showToast],
  );

  // Load IndexedDB immediately on mount (offline-first)
  useEffect(() => {
    refreshLocalLibrary();
  }, [refreshLocalLibrary]);

  // Monitor online/offline status & refresh from Google Drive on reconnect
  useEffect(() => {
    const onOnline = async () => {
      setIsOnline(true);
      const token = getDriveAccessToken();
      if (user && token) {
        await runReadAndBackfillDriveSync(user, token, true);
      }
    };
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [user, runReadAndBackfillDriveSync]);

  // Firebase Auth listener with strictly in-memory Google Drive access token management
  useEffect(() => {
    return initAuth({
      onRestoringDrive: (nextUser) => {
        setUser(nextUser);
        setRestoringDrive(true);
        setAuthReady(true);
      },
      onAuthSuccess: (nextUser, token) => {
        setUser(nextUser);
        setDriveAccessToken(token);
        setRestoringDrive(false);
        setAuthReady(true);
        void runReadAndBackfillDriveSync(nextUser, token, true);
      },
      onNeedsDriveAuth: (nextUser) => {
        setUser(nextUser);
        setDriveAccessToken(null);
        setRestoringDrive(false);
        setAuthReady(true);
      },
      onSignedOut: () => {
        setUser(null);
        setDriveAccessToken(null);
        setRestoringDrive(false);
        setDevices([]);
        setDriveFolderId(null);
        setWorkspaceFileId(null);
        setHasPendingMetadataSync(false);
        resetDriveSessionCache();
        resetGoogleAiScannerCache();
        setAuthReady(true);
      },
    });
  }, [runReadAndBackfillDriveSync]);

  // Global keyboard shortcuts: Ctrl+F (Library Search when outside viewer), Ctrl+O (Open file)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        if (readerModeRef.current || section === 'viewer') return;
        e.preventDefault();
        navigateSection('library');
        setTimeout(() => searchInputRef.current?.focus(), 50);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') {
        const native = getDocFlowNative();
        if (native) return; // Handled by Electron native File -> Open PDF... accelerator
        e.preventDefault();
        globalOpenInputRef.current?.click();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigateSection, section]);

  const handleToggleKeepLoggedIn = (next: boolean) => {
    setKeepLoggedIn(next);
    void setKeepLoggedInPreference(next);
  };

  const handleOpenDriveConnect = () => {
    setShowDriveConnectModal(true);
  };

  const executeGoogleDriveSignIn = async (forceAccountChooser = false) => {
    setSigningIn(true);
    try {
      const result = await signInWithGoogleDrive({
        keepLoggedIn,
        forceAccountChooser,
      });
      setShowDriveConnectModal(false);
      setUser(result.user);
      setDriveAccessToken(result.accessToken);
      await runReadAndBackfillDriveSync(result.user, result.accessToken, false);
    } catch (err) {
      if (err instanceof UnauthorizedDomainError) {
        setShowDriveConnectModal(false);
        showToast('Google Drive sign-in is not enabled on this domain yet.');
      } else {
        showToast(err instanceof Error ? err.message : 'Google Sign-In failed.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutGoogle();
    resetDriveSessionCache();
    resetGoogleAiScannerCache();
    setUser(null);
    setDriveAccessToken(null);
    setDevices([]);
    setDriveFolderId(null);
    setWorkspaceFileId(null);
    setHasPendingMetadataSync(false);
    showToast('Signed out · Local offline cache retained');
  };

  const handleSyncNow = async () => {
    if (!user || !driveAccessToken || !isOnline) {
      if (isOnline && !driveAccessToken) {
        handleOpenDriveConnect();
      }
      return;
    }

    // If the user has local metadata/folder/annotation edits and docflow-workspace.json exists,
    // require explicit user confirmation before overwriting the existing Drive file.
    if (hasPendingMetadataSync && workspaceFileId) {
      const confirmed = await requestConfirmation({
        title: 'Update workspace metadata in Google Drive?',
        description:
          'This will overwrite docflow-workspace.json in your Google Drive "DocFlow" folder with your latest folders, stars, OCR text, summaries, and draft annotations.',
        items: ['My Drive / DocFlow / docflow-workspace.json'],
        confirmLabel: 'Update in Google Drive',
      });
      if (confirmed) {
        setSyncing(true);
        try {
          const saved = await saveWorkspaceIndexToDrive(user, driveAccessToken, {
            allowOverwriteExisting: true,
            devices,
            workspaceFileId,
          });
          setWorkspaceFileId(saved.workspaceFileId);
          setHasPendingMetadataSync(false);
        } catch (err) {
          handleDriveError(err, 'Unable to update workspace metadata in Google Drive');
          setSyncing(false);
          return;
        }
        setSyncing(false);
      }
    }

    await runReadAndBackfillDriveSync(user, driveAccessToken, false);
  };

  const createAndStorePdfDocument = useCallback(
    async (bytes: Uint8Array, title: string, sourceType: SourceType): Promise<DocFlowDocument> => {
      const id = makeSafeId('doc');
      let inspected: { pageCount: number; thumbnailDataUrl: string; extractedText: string } = {
        pageCount: 1,
        thumbnailDataUrl: '',
        extractedText: '',
      };
      if (sourceType !== 'upload' || bytes.byteLength > 2048) {
        try {
          const { inspectPdfQuick } = await import('./lib/pdfEngine');
          inspected = await Promise.race([
            inspectPdfQuick(bytes),
            new Promise<{ pageCount: number; thumbnailDataUrl: string; extractedText: string }>(
              (resolve) =>
                setTimeout(
                  () => resolve({ pageCount: 1, thumbnailDataUrl: '', extractedText: '' }),
                  3500,
                ),
            ),
          ]);
        } catch (err) {
          // Fallback: still open the PDF in the viewer even if quick thumbnail/text pre-indexing fails
          console.warn('[DocFlow] Quick PDF inspection fallback:', err);
        }
      }
      try {
        await idbSavePdfBytes(id, bytes);
      } catch (err) {
        console.warn('[DocFlow] IndexedDB PDF cache warning:', err);
      }

      const token = getDriveAccessToken();
      const canUploadNow = Boolean(user && token && isOnline);
      const now = Date.now();
      const docRecord: DocFlowDocument = {
        id,
        title: title.slice(0, 200),
        folderId: '',
        starred: false,
        pageCount: inspected.pageCount || 1,
        fileSize: bytes.byteLength,
        ocrText: (inspected.extractedText || '').slice(0, 120000),
        summary: '',
        sourceType,
        lastPlatform: 'web',
        thumbnailDataUrl: inspected.thumbnailDataUrl || '',
        hasCloudBlob: false,
        chunkCount: 0,
        cachedOffline: true,
        syncState: canUploadNow ? 'syncing' : user ? 'pending' : 'local-only',
        createdAtMs: now,
        updatedAtMs: now,
      };

      try {
        await idbPutDocument(docRecord);
        await refreshLocalLibrary();
      } catch (err) {
        console.warn('[DocFlow] IndexedDB metadata save warning:', err);
      }

      // Upload brand-new PDF file directly to user's Google Drive "DocFlow" folder in background
      if (canUploadNow && token) {
        if (bytes.byteLength > MAX_CLOUD_PDF_BYTES) {
          showToast('Saved offline · PDF exceeds 100 MB Google Drive upload limit');
        } else {
          setSyncing(true);
          void uploadNewDocumentToDrive(token, docRecord, bytes)
            .then(async (synced) => {
              setDriveFolderId((prev) => prev || getCachedDocFlowFolderId());
              setActiveDoc((curr) => (curr?.id === synced.id ? synced : curr));
              await refreshLocalLibrary();
              showToast(`Saved "${synced.title}.pdf" to Google Drive`);
            })
            .catch((err) => handleDriveError(err, 'Google Drive upload failed'))
            .finally(() => setSyncing(false));
        }
      }

      return docRecord;
    },
    [user, isOnline, refreshLocalLibrary, showToast, handleDriveError],
  );

  const handleUploadFiles = async (
    fileList: FileList | File[],
    nativePaths?: string[],
    browserHandles?: BrowserFileSystemFileHandle[],
  ) => {
    const files = Array.from(fileList);
    const isPdfFile = (f: File) =>
      f.type === 'application/pdf' ||
      f.type === 'application/x-pdf' ||
      f.name.toLowerCase().endsWith('.pdf');
    const isImageFile = (f: File) =>
      f.type.startsWith('image/') ||
      /\.(png|jpe?g|webp|gif|bmp|avif|heic|heif)$/i.test(f.name);

    const pdfFiles = files.filter(isPdfFile);
    const imageFiles = files.filter((f) => !isPdfFile(f) && isImageFile(f));

    if (pdfFiles.length === 0 && imageFiles.length === 0 && files.length > 0) {
      showToast('Please select a PDF (.pdf) or image file (.png, .jpg, .webp).');
      return;
    }

    if (pdfFiles.length > 0) {
      let openedCount = 0;
      let largeWarningShown = false;
      for (let i = 0; i < pdfFiles.length; i++) {
        const f = pdfFiles[i];
        try {
          if (f.size === 0) {
            showToast(`"${f.name}" is empty (0 bytes) and cannot be opened.`);
            continue;
          }
          const sizeCheck = validateUploadFileSize(f);
          if (!sizeCheck.ok) {
            showToast(sizeCheck.error || `"${f.name}" exceeds the ${sizeCheck.maxMb} MB browser file size limit.`);
            continue;
          }
          if (sizeCheck.warning && !largeWarningShown) {
            largeWarningShown = true;
            showToast(sizeCheck.warning);
          }
          const buf = await f.arrayBuffer();
          const bytes = new Uint8Array(buf);
          if (!hasValidPdfHeader(bytes)) {
            showToast(`"${f.name}" is not a valid PDF document (missing %PDF header).`);
            continue;
          }
          const created = await createAndStorePdfDocument(bytes, f.name.replace(/\.pdf$/i, ''), 'upload');
          const diskPath = nativePaths?.[i];
          if (diskPath) {
            setNativeFilePaths((prev) => ({ ...prev, [created.id]: diskPath }));
          }
          const fsHandle = browserHandles?.[i];
          if (fsHandle) {
            registerBrowserFileHandle(created.id, fsHandle);
          }
          setActiveDoc(created);
          setActiveBytes(bytes);
          setActiveAnnotations([]);
          openedCount += 1;
        } catch (err) {
          console.error('[123PDFWORLD] Failed to open PDF:', err);
          showToast(
            err instanceof Error
              ? `Could not open "${f.name}": ${err.message}`
              : `Could not open "${f.name}".`,
          );
        }
      }
      if (openedCount > 0) {
        if (!readerModeRef.current) {
          navigateSection('viewer');
        }
        if (!largeWarningShown) {
          showToast(`Opened ${openedCount} PDF${openedCount > 1 ? 's' : ''} in View & Edit mode`);
        }
      }
    }

    if (imageFiles.length > 0 && pdfFiles.length === 0) {
      setPendingScanFiles(imageFiles);
      navigateSection('scanner');
    } else if (imageFiles.length > 0) {
      try {
        const dataUrls: string[] = [];
        for (const imgFile of imageFiles) {
          if (imgFile.size === 0) continue;
          const url = await new Promise<string>((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(String(r.result || ''));
            r.onerror = () => reject(new Error(`Could not read image "${imgFile.name}".`));
            r.readAsDataURL(imgFile);
          });
          if (url) dataUrls.push(url);
        }
        if (dataUrls.length === 0) {
          showToast('No readable images were found to convert.');
          return;
        }
        const { createPdfFromScannedCanvases } = await import('./lib/pdfEngine');
        const bytes = await createPdfFromScannedCanvases(dataUrls);
        const created = await createAndStorePdfDocument(
          bytes,
          imageFiles[0].name.replace(/\.[^.]+$/, ''),
          'scan',
        );
        setActiveDoc(created);
        setActiveBytes(bytes);
        setActiveAnnotations([]);
        if (!readerModeRef.current) {
          navigateSection('viewer');
        }
        showToast('Converted images to PDF — opened in View & Edit mode');
      } catch (err) {
        console.error('[123PDFWORLD] Failed to convert images to PDF:', err);
        showToast(
          err instanceof Error
            ? `Could not convert images to PDF: ${err.message}`
            : 'Could not convert images to PDF.',
        );
      }
    }
  };

  // Support Windows & Linux desktop "Open with DocFlow" PWA file_handlers API (works 100% offline)
  const uploadHandlerRef = useRef(handleUploadFiles);
  uploadHandlerRef.current = handleUploadFiles;
  const readerModeRef = useRef(readerMode);
  readerModeRef.current = readerMode;

  useEffect(() => {
    const win = window as unknown as {
      launchQueue?: {
        setConsumer: (
          cb: (launchParams: {
            files?: Array<{ getFile: () => Promise<File> }>;
          }) => void | Promise<void>,
        ) => void;
      };
    };
    if (!win.launchQueue?.setConsumer) return;
    win.launchQueue.setConsumer(async (launchParams) => {
      if (!launchParams?.files?.length) return;
      const loadedFiles: File[] = [];
      for (const handle of launchParams.files) {
        try {
          loadedFiles.push(await handle.getFile());
        } catch {
          // ignore unreadable handles
        }
      }
      if (loadedFiles.length > 0) {
        await uploadHandlerRef.current(loadedFiles);
        if (!readerModeRef.current) {
          navigateSection('viewer');
        }
      }
    });
  }, [navigateSection]);

  // Support native Windows (.exe) & Linux (.AppImage / .deb) double-clicked .pdf files via Electron IPC
  useEffect(() => {
    const native = getDocFlowNative();
    if (!native) return;

    const toFile = (payload: NativePdfFilePayload): File => {
      const bytes = payload.bytes instanceof Uint8Array ? payload.bytes : new Uint8Array(payload.bytes);
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      return new File([copy.buffer], payload.fileName || 'document.pdf', {
        type: 'application/pdf',
      });
    };

    const openNativePayloads = async (payloads: NativePdfFilePayload[]) => {
      if (!payloads?.length) return;
      const files = payloads.map(toFile);
      const paths = payloads.map((p) => p.filePath || '');
      await uploadHandlerRef.current(files, paths);
    };

    void native.getPendingPdfs().then(openNativePayloads).catch(() => {});
    const unsubscribe = native.onOpenPdf((payload) => {
      void openNativePayloads([payload]);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  // If launched from Google Drive "Open with -> 123PDFWORLD" (?state=...) while signed out, open Drive connect modal
  useEffect(() => {
    if (!pendingDriveFileId || !authReady || driveAccessToken || restoringDrive || signingIn || !isOnline) {
      return;
    }
    setShowDriveConnectModal(true);
    showToast('Connect Google Drive to open your selected Drive PDF in 123PDFWORLD.');
  }, [pendingDriveFileId, authReady, driveAccessToken, restoringDrive, signingIn, isOnline, showToast]);

  // Auto-open PDF handed off via ?driveFileId=... or Google Drive "Open with" (?state=...) into Full Studio
  useEffect(() => {
    if (!pendingDriveFileId || !driveAccessToken || !isOnline) return;
    let cancelled = false;

    const loadFromDriveHandoff = async () => {
      showToast('Loading PDF from Google Drive into 123PDFWORLD Studio...');
      try {
        const [meta, bytes] = await Promise.all([
          getDriveFileMeta(driveAccessToken, pendingDriveFileId),
          downloadPdfFromGoogleDrive(driveAccessToken, pendingDriveFileId),
        ]);
        if (cancelled) return;
        const { inspectPdfQuick } = await import('./lib/pdfEngine');
        const inspected = await inspectPdfQuick(bytes);
        const docId = meta.appProperties?.docflowId || makeSafeId('doc');
        const cleanTitle = (meta.name || 'Drive Document').replace(/\.pdf$/i, '');
        const now = Date.now();
        const docRecord: DocFlowDocument = {
          id: docId,
          title: cleanTitle.slice(0, 200),
          folderId: meta.appProperties?.folderId || '',
          starred: meta.appProperties?.starred === '1',
          pageCount: inspected.pageCount || 1,
          fileSize: bytes.byteLength,
          ocrText: inspected.extractedText.slice(0, 120000),
          summary: '',
          sourceType: 'upload',
          lastPlatform: 'web',
          thumbnailDataUrl: inspected.thumbnailDataUrl,
          driveFileId: meta.id,
          driveWebViewLink: meta.webViewLink,
          hasCloudBlob: true,
          chunkCount: 0,
          cachedOffline: true,
          syncState: 'synced',
          createdAtMs: now,
          updatedAtMs: now,
        };
        await idbSavePdfBytes(docId, bytes);
        await idbPutDocument(docRecord);
        await refreshLocalLibrary();
        if (cancelled) return;

        setActiveDoc(docRecord);
        setActiveBytes(bytes);
        setActiveAnnotations([]);
        setPendingDriveFileId(null);
        setReaderMode(false);
        setSection('viewer');
        window.history.replaceState({}, '', '/viewer');
        showToast(`Opened "${docRecord.title}" from Google Drive in 123PDFWORLD Studio`);
      } catch (err) {
        if (!cancelled) {
          handleDriveError(err, 'Unable to open PDF from Google Drive');
          setPendingDriveFileId(null);
        }
      }
    };

    void loadFromDriveHandoff();
    return () => {
      cancelled = true;
    };
  }, [pendingDriveFileId, driveAccessToken, isOnline, refreshLocalLibrary, handleDriveError, showToast]);

  // Receive direct PDF handoff from 123PDFWORLD Offline Desktop Reader (?localHandoff=<token>&handoffPort=<port>&name=<title>)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const token = (params.get('localHandoff') || '').trim();
    if (!token || !/^[a-f0-9]{48}$/.test(token)) return;

    const rawPort = Number(params.get('handoffPort') || '47219');
    const port = Number.isInteger(rawPort) && rawPort >= 1024 && rawPort <= 65535 ? rawPort : 47219;
    const fallbackName = (params.get('name') || 'Document').trim() || 'Document';

    // Strip query parameters immediately so refreshes don't retry an expired token
    window.history.replaceState({}, '', '/viewer');
    setReaderMode(false);
    setSection('viewer');

    let cancelled = false;
    const receiveLocalReaderPdf = async () => {
      showToast(`Loading "${fallbackName}" from Offline Reader...`);
      const candidatePorts = port === 47219 ? [47219] : [port, 47219];
      let resp: Response | null = null;
      for (const candidatePort of candidatePorts) {
        try {
          const r = await fetch(`http://127.0.0.1:${candidatePort}/handoff/${encodeURIComponent(token)}`, {
            method: 'GET',
            mode: 'cors',
            cache: 'no-store',
          });
          if (r.ok) {
            resp = r;
            break;
          }
        } catch {
          // try next candidate port
        }
      }

      if (cancelled) return;
      if (!resp) {
        showToast(
          'Could not receive PDF from Offline Reader. Keep 123PDFWORLD Reader open and click "Open/Edit in 123pdfworld.com" again.',
        );
        return;
      }

      try {
        const headerTitle = resp.headers.get('X-DocFlow-Title');
        const resolvedTitle = (
          headerTitle ? decodeURIComponent(headerTitle) : fallbackName
        ).replace(/\.pdf$/i, '');
        const buf = await resp.arrayBuffer();
        const bytes = new Uint8Array(buf);
        if (!bytes.byteLength || cancelled) return;

        const { inspectPdfQuick } = await import('./lib/pdfEngine');
        const inspected = await inspectPdfQuick(bytes);
        if (cancelled) return;

        const now = Date.now();
        const docId = makeSafeId('doc');
        const docRecord: DocFlowDocument = {
          id: docId,
          title: resolvedTitle.slice(0, 200) || 'Document',
          folderId: '',
          starred: false,
          pageCount: inspected.pageCount || 1,
          fileSize: bytes.byteLength,
          ocrText: inspected.extractedText.slice(0, 120000),
          summary: '',
          sourceType: 'upload',
          lastPlatform: 'web',
          thumbnailDataUrl: inspected.thumbnailDataUrl,
          hasCloudBlob: false,
          chunkCount: 0,
          cachedOffline: true,
          syncState: 'local-only',
          createdAtMs: now,
          updatedAtMs: now,
        };

        await idbSavePdfBytes(docId, bytes);
        await idbReplaceAnnotationsForDoc(docId, []);
        await idbPutDocument(docRecord);
        await refreshLocalLibrary();
        if (cancelled) return;

        setActiveDoc(docRecord);
        setActiveBytes(bytes);
        setActiveAnnotations([]);
        setReaderMode(false);
        setSection('viewer');
        showToast(`Opened "${docRecord.title}" in 123pdfworld.com Editor`);

        // If the user is already connected to Google Drive on the web, back it up in the background
        const existingToken = getDriveAccessToken();
        if (existingToken && navigator.onLine) {
          void (async () => {
            try {
              const fId = await ensureDocFlowFolder(existingToken);
              setDriveFolderId(fId);
              const meta = await uploadNewPdfToGoogleDrive(existingToken, fId, docRecord, bytes);
              const syncedDoc: DocFlowDocument = {
                ...docRecord,
                driveFileId: meta.id,
                driveWebViewLink: meta.webViewLink,
                hasCloudBlob: true,
                syncState: 'synced',
              };
              await idbPutDocument(syncedDoc);
              setActiveDoc((curr) => (curr?.id === docId ? syncedDoc : curr));
              await refreshLocalLibrary();
            } catch {
              // Background Drive sync is best-effort
            }
          })();
        }
      } catch {
        if (!cancelled) {
          showToast('Failed to open handed-off PDF in 123pdfworld.com.');
        }
      }
    };

    void receiveLocalReaderPdf();
    return () => {
      cancelled = true;
    };
  }, [refreshLocalLibrary, showToast]);

  // Receive PDF URL launched from the 123PDFWORLD Chrome Extension (?importUrl=https://...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const rawImportUrl = (params.get('importUrl') || '').trim();
    if (!rawImportUrl || !/^https?:\/\//i.test(rawImportUrl)) return;

    window.history.replaceState({}, '', '/viewer');
    setReaderMode(false);
    setSection('viewer');

    let cancelled = false;
    const importFromExtensionUrl = async () => {
      showToast('Importing PDF from Chrome link...');
      try {
        let bytes: Uint8Array | null = null;
        // 1. Try direct browser fetch first (works on static Firebase Hosting for CORS-enabled public PDFs)
        try {
          const directResp = await fetch(rawImportUrl, { mode: 'cors' });
          if (directResp.ok) {
            const buf = await directResp.arrayBuffer();
            const candidate = new Uint8Array(buf);
            const hdr = new TextDecoder('ascii').decode(candidate.subarray(0, 16));
            if (hdr.includes('%PDF-') || (directResp.headers.get('content-type') || '').includes('pdf')) {
              bytes = candidate;
            }
          }
        } catch {
          // CORS blocked — try server proxy fallback below if available
        }

        // 2. Fallback to /api/proxy-pdf when running on full-stack server
        if (!bytes) {
          const proxyResp = await fetch('/api/proxy-pdf', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: rawImportUrl }),
          });
          if (proxyResp.ok) {
            const ct = proxyResp.headers.get('content-type') || '';
            if (ct.includes('pdf') || ct.includes('octet-stream')) {
              bytes = new Uint8Array(await proxyResp.arrayBuffer());
            }
          }
        }

        if (cancelled) return;
        if (!bytes || !bytes.byteLength) {
          setSection('library');
          window.history.replaceState({}, '', '/');
          showToast(
            'That site blocks direct cross-site PDF fetching. Download the PDF and drop it into 123PDFWORLD to edit.',
          );
          return;
        }

        const derivedName =
          decodeURIComponent(rawImportUrl.split('/').pop()?.split('?')[0] || 'Imported PDF').replace(
            /\.pdf$/i,
            '',
          ) || 'Imported PDF';
        const { inspectPdfQuick } = await import('./lib/pdfEngine');
        const inspected = await inspectPdfQuick(bytes);
        if (cancelled) return;

        const now = Date.now();
        const docId = makeSafeId('doc');
        const docRecord: DocFlowDocument = {
          id: docId,
          title: derivedName.slice(0, 200),
          folderId: '',
          starred: false,
          pageCount: inspected.pageCount || 1,
          fileSize: bytes.byteLength,
          ocrText: inspected.extractedText.slice(0, 120000),
          summary: '',
          sourceType: 'url',
          lastPlatform: 'web',
          thumbnailDataUrl: inspected.thumbnailDataUrl,
          hasCloudBlob: false,
          chunkCount: 0,
          cachedOffline: true,
          syncState: 'local-only',
          createdAtMs: now,
          updatedAtMs: now,
        };
        await idbSavePdfBytes(docId, bytes);
        await idbReplaceAnnotationsForDoc(docId, []);
        await idbPutDocument(docRecord);
        await refreshLocalLibrary();
        if (cancelled) return;

        setActiveDoc(docRecord);
        setActiveBytes(bytes);
        setActiveAnnotations([]);
        setReaderMode(false);
        setSection('viewer');
        showToast(`Opened "${docRecord.title}" in 123PDFWORLD Editor`);
      } catch {
        if (!cancelled) {
          setSection('library');
          window.history.replaceState({}, '', '/');
          showToast('Unable to import PDF URL directly. Save the PDF locally and drop it into 123PDFWORLD.');
        }
      }
    };

    void importFromExtensionUrl();
    return () => {
      cancelled = true;
    };
  }, [refreshLocalLibrary, showToast]);

  // Reader -> Direct upload & open in 123pdfworld.com Web Editor
  const handleUploadReaderPdfToDrive = async (bytes: Uint8Array, title: string) => {
    const native = getDocFlowNative();
    const cleanTitle = (title || activeDoc?.title || 'Document').replace(/\.pdf$/i, '');

    // 1. Native Electron Desktop Reader: stage PDF bytes on loopback and open 123pdfworld.com directly in the browser
    if (native?.handoffPdfToWeb) {
      if (!isOnline) {
        showToast('You are offline. Reconnect to open and edit this PDF in 123pdfworld.com.');
        return;
      }
      setUploadingReaderToDrive(true);
      try {
        const res = await native.handoffPdfToWeb(bytes, cleanTitle);
        if (!res.ok) {
          showToast(res.error || 'Could not open PDF in 123pdfworld.com.');
          return;
        }
        showToast(`Opening "${cleanTitle}" in 123pdfworld.com...`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not open PDF in 123pdfworld.com.');
      } finally {
        setUploadingReaderToDrive(false);
      }
      return;
    }

    // 2. Web / PWA Offline Reader: save latest baked PDF into local IndexedDB and switch directly into the full Web Editor
    if (!native) {
      setUploadingReaderToDrive(true);
      try {
        const { inspectPdfQuick } = await import('./lib/pdfEngine');
        const inspected = await inspectPdfQuick(bytes);
        const now = Date.now();
        const docId = activeDoc?.id || makeSafeId('doc');

        const updatedDoc: DocFlowDocument = {
          id: docId,
          title: cleanTitle.slice(0, 200),
          folderId: activeDoc?.folderId || '',
          starred: activeDoc?.starred || false,
          pageCount: inspected.pageCount || activeDoc?.pageCount || 1,
          fileSize: bytes.byteLength,
          ocrText: inspected.extractedText || activeDoc?.ocrText || '',
          summary: activeDoc?.summary || '',
          sourceType: activeDoc?.sourceType || 'upload',
          lastPlatform: 'web',
          thumbnailDataUrl: inspected.thumbnailDataUrl || activeDoc?.thumbnailDataUrl || '',
          driveFileId: activeDoc?.driveFileId,
          driveWebViewLink: activeDoc?.driveWebViewLink,
          hasCloudBlob: activeDoc?.hasCloudBlob || false,
          chunkCount: 0,
          cachedOffline: true,
          syncState: activeDoc?.driveFileId ? 'synced' : 'local-only',
          createdAtMs: activeDoc?.createdAtMs || now,
          updatedAtMs: now,
        };

        await idbSavePdfBytes(docId, bytes);
        await idbReplaceAnnotationsForDoc(docId, []);
        await idbPutDocument(updatedDoc);
        setActiveDoc(updatedDoc);
        setActiveBytes(bytes);
        setActiveAnnotations([]);
        await refreshLocalLibrary();

        // Open directly in the full 123pdfworld.com Editor
        setReaderMode(false);
        setSection('viewer');
        if (typeof window !== 'undefined') {
          window.history.pushState({}, '', '/viewer');
        }
        showToast(`Opened "${updatedDoc.title}" in 123pdfworld.com Editor`);

        // If already connected to Google Drive & online, sync quietly in the background
        const existingToken = getDriveAccessToken();
        if (existingToken && isOnline && !updatedDoc.driveFileId) {
          void (async () => {
            try {
              const folderId = await ensureDocFlowFolder(existingToken);
              setDriveFolderId(folderId);
              const uploadedMeta = await uploadNewPdfToGoogleDrive(
                existingToken,
                folderId,
                updatedDoc,
                bytes,
              );
              const syncedDoc: DocFlowDocument = {
                ...updatedDoc,
                driveFileId: uploadedMeta.id,
                driveWebViewLink: uploadedMeta.webViewLink,
                hasCloudBlob: true,
                syncState: 'synced',
              };
              await idbPutDocument(syncedDoc);
              setActiveDoc((curr) => (curr?.id === docId ? syncedDoc : curr));
              await refreshLocalLibrary();
            } catch {
              // Background Drive upload is non-blocking
            }
          })();
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to open PDF in 123pdfworld.com.');
      } finally {
        setUploadingReaderToDrive(false);
      }
      return;
    }

    // 3. Android / legacy native fallback: upload to Google Drive and launch 123pdfworld.com/?driveFileId=... directly
    if (!isOnline) {
      showToast('You are offline. Reconnect to upload and open in 123pdfworld.com.');
      return;
    }

    let token = getDriveAccessToken();
    if (!token) {
      setSigningIn(true);
      try {
        const result = await signInWithGoogleDrive();
        setUser(result.user);
        setDriveAccessToken(result.accessToken);
        token = result.accessToken;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Sign in with Google to upload to 123pdfworld.com.');
        return;
      } finally {
        setSigningIn(false);
      }
    }

    setUploadingReaderToDrive(true);
    try {
      const { inspectPdfQuick } = await import('./lib/pdfEngine');
      const inspected = await inspectPdfQuick(bytes);
      const now = Date.now();
      const docId = activeDoc?.id || makeSafeId('doc');

      const baseDoc: DocFlowDocument = {
        id: docId,
        title: cleanTitle.slice(0, 200),
        folderId: activeDoc?.folderId || '',
        starred: activeDoc?.starred || false,
        pageCount: inspected.pageCount || activeDoc?.pageCount || 1,
        fileSize: bytes.byteLength,
        ocrText: inspected.extractedText || activeDoc?.ocrText || '',
        summary: activeDoc?.summary || '',
        sourceType: activeDoc?.sourceType || 'upload',
        lastPlatform: 'web',
        thumbnailDataUrl: inspected.thumbnailDataUrl || activeDoc?.thumbnailDataUrl || '',
        hasCloudBlob: true,
        chunkCount: 0,
        cachedOffline: true,
        syncState: 'synced',
        createdAtMs: activeDoc?.createdAtMs || now,
        updatedAtMs: now,
      };

      const folderId = await ensureDocFlowFolder(token);
      setDriveFolderId(folderId);
      const uploadedMeta = await uploadNewPdfToGoogleDrive(token, folderId, baseDoc, bytes);

      const syncedDoc: DocFlowDocument = {
        ...baseDoc,
        driveFileId: uploadedMeta.id,
        driveWebViewLink: uploadedMeta.webViewLink,
      };

      await idbSavePdfBytes(docId, bytes);
      await idbReplaceAnnotationsForDoc(docId, []);
      await idbPutDocument(syncedDoc);
      setActiveDoc(syncedDoc);
      setActiveBytes(bytes);
      setActiveAnnotations([]);
      await refreshLocalLibrary();

      const targetUrl = `https://123pdfworld.com/?driveFileId=${encodeURIComponent(uploadedMeta.id)}`;
      await native.openExternal(targetUrl);
      showToast(`Uploaded "${syncedDoc.title}.pdf" · Opening in 123pdfworld.com`);
    } catch (err) {
      handleDriveError(err, 'Failed to upload PDF to 123pdfworld.com');
    } finally {
      setUploadingReaderToDrive(false);
    }
  };

  const handleImportUrl = async (url: string, customTitle?: string) => {
    const resp = await fetch('/api/proxy-pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    if (!resp.ok) {
      const errJson = await resp.json().catch(() => ({ error: 'Failed to fetch URL' }));
      throw new Error(errJson.error || 'Failed to import PDF from URL.');
    }
    const buf = await resp.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const derivedName =
      customTitle ||
      decodeURIComponent(url.split('/').pop()?.split('?')[0] || 'Imported PDF').replace(/\.pdf$/i, '') ||
      'Imported PDF';
    const created = await createAndStorePdfDocument(bytes, derivedName, 'url');
    setActiveDoc(created);
    setActiveBytes(bytes);
    setActiveAnnotations([]);
    if (!readerModeRef.current) {
      navigateSection('viewer');
    }
    showToast(`Imported "${created.title}" — opened in View & Edit mode`);
  };

  const handleCreateBlankPdf = async () => {
    try {
      const [{ PDFDocument }, { saveAsPdf20 }] = await Promise.all([
        import('pdf-lib'),
        import('./lib/pdfEngine'),
      ]);
      const title = `Untitled Document ${documents.length + 1}`;
      const pdf = await PDFDocument.create();
      pdf.addPage([595.28, 841.89]);
      let bytes: Uint8Array;
      try {
        bytes = await saveAsPdf20(pdf, { title });
      } catch {
        bytes = await pdf.save();
      }
      const created = await createAndStorePdfDocument(bytes, title, 'upload');
      setActiveDoc(created);
      setActiveBytes(bytes);
      setActiveAnnotations([]);
      navigateSection('viewer');
      showToast(`Created "${title}" — ready to edit`);
    } catch (err) {
      console.error('[DocFlow] Failed to create blank PDF:', err);
      showToast(
        err instanceof Error
          ? `Could not create blank PDF: ${err.message}`
          : 'Could not create blank PDF. Please try again.',
      );
    }
  };

  const handleTrySamplePdf = async (mode: 'read-aloud' | 'edit' | 'convert') => {
    try {
      const [{ PDFDocument, StandardFonts, rgb }, { saveAsPdf20 }] = await Promise.all([
        import('pdf-lib'),
        import('./lib/pdfEngine'),
      ]);

      const pdf = await PDFDocument.create();
      const page = pdf.addPage([595.28, 841.89]);
      const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
      const regular = await pdf.embedFont(StandardFonts.Helvetica);

      // Header Banner
      page.drawRectangle({ x: 40, y: 745, width: 515, height: 60, color: rgb(0.145, 0.388, 0.922) });
      page.drawText('123PDFWORLD — Interactive Sample Document', {
        x: 56,
        y: 780,
        size: 17,
        font: bold,
        color: rgb(1, 1, 1),
      });
      page.drawText('100% Private Browser Processing  |  Read Aloud  |  Edit & Sign  |  Convert to Word & Excel', {
        x: 56,
        y: 759,
        size: 9.5,
        font: regular,
        color: rgb(0.86, 0.92, 1),
      });

      // Read-Aloud / Story Welcome Section
      page.drawText('1. Try Read Aloud, Audiobook & Sing Aloud', {
        x: 44,
        y: 715,
        size: 13,
        font: bold,
        color: rgb(0.09, 0.14, 0.25),
      });
      const introLines = [
        'Welcome to 123PDFWORLD! Click the Read Aloud speaker icon in the toolbar to hear this',
        'page read naturally with live word highlighting. You can switch languages, adjust speed,',
        'turn study notes into an Audiobook, or even try Sing Aloud melody mode — all free.',
        'Double-click any text or choose Edit & Sign to modify words, highlight key points, or add',
        'your handwritten signature without uploading a single byte to any third-party server.',
      ];
      introLines.forEach((line, idx) => {
        page.drawText(line, {
          x: 44,
          y: 693 - idx * 16,
          size: 10.5,
          font: regular,
          color: rgb(0.2, 0.25, 0.33),
        });
      });

      // Structured Table (great for Word & Excel conversion test)
      page.drawText('2. Quarterly Budget Summary (Ready for Word / Excel Export)', {
        x: 44,
        y: 590,
        size: 13,
        font: bold,
        color: rgb(0.09, 0.14, 0.25),
      });

      const tableX = 44;
      const colWidths = [165, 110, 110, 122];
      const rows = [
        ['Department / Category', 'Planned (USD)', 'Actual (USD)', 'Status'],
        ['Cloud & Hosting', '1,200.00', '980.00', 'Under Budget'],
        ['Design & 3D Assets', '2,500.00', '2,450.00', 'On Track'],
        ['OCR & Voice Testing', '1,800.00', '1,620.00', 'Under Budget'],
        ['Community Support', '900.00', '890.00', 'Completed'],
        ['Total Quarterly Spend', '6,400.00', '5,940.00', 'Saved 460.00'],
      ];

      rows.forEach((row, rIdx) => {
        const y = 556 - rIdx * 28;
        const isHeader = rIdx === 0;
        const isTotal = rIdx === rows.length - 1;
        page.drawRectangle({
          x: tableX,
          y,
          width: colWidths.reduce((a, b) => a + b, 0),
          height: 28,
          color: isHeader
            ? rgb(0.118, 0.251, 0.686)
            : isTotal
              ? rgb(0.93, 0.96, 1)
              : rIdx % 2 === 0
                ? rgb(0.97, 0.98, 0.99)
                : rgb(1, 1, 1),
          borderColor: rgb(0.78, 0.83, 0.9),
          borderWidth: 0.75,
        });
        let cx = tableX;
        row.forEach((cell, cIdx) => {
          page.drawText(cell, {
            x: cx + 8,
            y: y + 9,
            size: isHeader || isTotal ? 10 : 9.5,
            font: isHeader || isTotal ? bold : regular,
            color: isHeader ? rgb(1, 1, 1) : rgb(0.1, 0.15, 0.25),
          });
          cx += colWidths[cIdx];
          if (cIdx < row.length - 1) {
            page.drawLine({
              start: { x: cx, y },
              end: { x: cx, y: y + 28 },
              thickness: 0.6,
              color: rgb(0.78, 0.83, 0.9),
            });
          }
        });
      });

      // Signature & Approval Box
      page.drawText('3. Approval & E-Signature Practice Box', {
        x: 44,
        y: 374,
        size: 13,
        font: bold,
        color: rgb(0.09, 0.14, 0.25),
      });
      page.drawRectangle({
        x: 44,
        y: 268,
        width: 507,
        height: 92,
        color: rgb(0.98, 0.99, 1),
        borderColor: rgb(0.58, 0.72, 0.95),
        borderWidth: 1,
      });
      page.drawText('Approved By: ________________________     Date: _______________', {
        x: 62,
        y: 325,
        size: 10.5,
        font: regular,
        color: rgb(0.22, 0.28, 0.38),
      });
      page.drawText('Tip: Use the Sign tool to draw, type, or upload your signature directly inside this box.', {
        x: 62,
        y: 290,
        size: 9.5,
        font: regular,
        color: rgb(0.35, 0.42, 0.52),
      });

      const title =
        mode === 'convert'
          ? '123PDFWORLD Sample Budget Table'
          : mode === 'read-aloud'
            ? '123PDFWORLD Read Aloud Sample'
            : '123PDFWORLD Interactive Sample';

      let bytes: Uint8Array;
      try {
        bytes = await saveAsPdf20(pdf, { title });
      } catch {
        bytes = await pdf.save();
      }

      const created = await createAndStorePdfDocument(bytes, title, 'upload');
      setActiveDoc(created);
      setActiveBytes(bytes);
      setActiveAnnotations([]);

      if (mode === 'convert') {
        setAiStudioMode('ocr-office');
        navigateSection('ai-studio');
        showToast('Sample table PDF loaded — click Word (.docx), Excel (.xlsx), or PPTX to convert instantly!');
      } else if (mode === 'read-aloud') {
        navigateSection('viewer');
        showToast('Sample PDF ready — click the Read Aloud speaker button in the toolbar to listen or sing!');
      } else {
        navigateSection('viewer');
        showToast('Sample PDF loaded — click Edit, Highlight, or Sign in the toolbar to try it live!');
      }
    } catch (err) {
      console.error('[DocFlow] Failed to create sample PDF:', err);
      showToast('Could not open sample PDF. Please try again.');
    }
  };

  const loadDocumentAndOpen = async (
    docItem: DocFlowDocument,
    targetSection: WorkspaceSection = 'viewer',
  ) => {
    let bytes = await idbGetPdfBytes(docItem.id);
    let resolvedDoc = docItem;
    const token = getDriveAccessToken();

    if (!bytes && token && isOnline) {
      showToast('Downloading PDF from Google Drive...');
      try {
        const downloaded = await downloadDocumentBlobFromDrive(token, docItem);
        if (downloaded) {
          bytes = downloaded.bytes;
          const { inspectPdfQuick } = await import('./lib/pdfEngine');
          const inspected = await inspectPdfQuick(bytes);
          resolvedDoc = {
            ...docItem,
            driveFileId: downloaded.driveFileId,
            driveWebViewLink: downloaded.driveWebViewLink || docItem.driveWebViewLink,
            pageCount: inspected.pageCount || docItem.pageCount,
            fileSize: bytes.byteLength,
            thumbnailDataUrl: inspected.thumbnailDataUrl || docItem.thumbnailDataUrl,
            cachedOffline: true,
            hasCloudBlob: true,
            syncState: 'synced',
          };
          await idbPutDocument(resolvedDoc);
          await refreshLocalLibrary();
        }
      } catch (err) {
        handleDriveError(err, 'Failed to download PDF from Google Drive');
        return;
      }
    }

    if (!bytes) {
      if (!isOnline) {
        showToast('You are offline and this PDF is not cached on this device yet.');
      } else if (!token) {
        showToast('Sign in with Google to download this PDF from your Google Drive.');
      } else {
        showToast('This PDF could not be found in your Google Drive "DocFlow" folder.');
      }
      return;
    }

    const anns = await idbGetAnnotationsForDoc(docItem.id);
    setActiveDoc(resolvedDoc);
    setActiveBytes(bytes);
    setActiveAnnotations(anns);
    navigateSection(targetSection);
  };

  const handleToggleStar = async (docItem: DocFlowDocument) => {
    const updated: DocFlowDocument = {
      ...docItem,
      starred: !docItem.starred,
      updatedAtMs: Date.now(),
    };
    await idbPutDocument(updated);
    if (driveConnected) setHasPendingMetadataSync(true);
    await refreshLocalLibrary();
  };

  const handleMoveToFolder = async (docItem: DocFlowDocument, folderId: string) => {
    const updated: DocFlowDocument = {
      ...docItem,
      folderId,
      updatedAtMs: Date.now(),
    };
    await idbPutDocument(updated);
    if (driveConnected) setHasPendingMetadataSync(true);
    await refreshLocalLibrary();
    const targetName = folderId
      ? folders.find((f) => f.id === folderId)?.name || 'folder'
      : 'MyPDFs';
    showToast(`Moved "${docItem.title}" to ${targetName}`);
  };

  const handleShareDoc = async (
    docItem: DocFlowDocument,
  ): Promise<'shared' | 'modal'> => {
    const native = getDocFlowNative();
    const fileName = docItem.title.toLowerCase().endsWith('.pdf')
      ? docItem.title
      : `${docItem.title}.pdf`;

    const loadDocBytes = async (): Promise<Uint8Array | null> => {
      let bytes = await idbGetPdfBytes(docItem.id);
      const token = getDriveAccessToken();
      if (!bytes && token && isOnline && docItem.driveFileId) {
        const downloaded = await downloadDocumentBlobFromDrive(token, docItem);
        if (downloaded) {
          bytes = downloaded.bytes;
        }
      }
      return bytes;
    };

    if (native?.sharePdf) {
      try {
        const bytes = await loadDocBytes();
        if (bytes && bytes.length > 0) {
          const res = await native.sharePdf(fileName, bytes);
          if (res?.shared) {
            showToast(`Opened share options for "${docItem.title}"`);
            return 'shared';
          }
        }
      } catch {
        // fall through to modal fallback
      }
    }

    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (nav && typeof nav.share === 'function') {
      try {
        const bytes = await loadDocBytes();
        if (bytes) {
          const pdfBlob = new Blob([bytes.slice()], { type: 'application/pdf' });
          const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });
          if (typeof nav.canShare === 'function' && nav.canShare({ files: [pdfFile] })) {
            await nav.share({
              title: docItem.title,
              text: `Shared from 123PDFWORLD: ${fileName}`,
              files: [pdfFile],
            });
            showToast(`Shared "${docItem.title}"`);
            return 'shared';
          }
        }
        if (docItem.driveWebViewLink) {
          await nav.share({
            title: docItem.title,
            text: `View "${docItem.title}"`,
            url: docItem.driveWebViewLink,
          });
          showToast(`Shared link for "${docItem.title}"`);
          return 'shared';
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return 'shared';
        }
      }
    }
    return 'modal';
  };

  // MANDATORY explicit confirmation before deleting a PDF from Google Drive
  const handleDeleteDoc = async (docItem: DocFlowDocument) => {
    const token = getDriveAccessToken();
    const willDeleteInDrive = Boolean(token && isOnline && docItem.driveFileId);
    const confirmed = await requestConfirmation({
      title: willDeleteInDrive ? 'Delete PDF from Google Drive?' : 'Delete PDF from this device?',
      description: willDeleteInDrive
        ? `Are you sure you want to permanently delete "${docItem.title}.pdf" from your Google Drive "DocFlow" folder and this device? This action cannot be undone.`
        : `Are you sure you want to remove "${docItem.title}" from this device's offline library?`,
      items: [willDeleteInDrive ? `My Drive / DocFlow / ${docItem.title}.pdf` : docItem.title],
      confirmLabel: willDeleteInDrive ? 'Delete from Google Drive' : 'Delete',
      destructive: true,
    });
    if (!confirmed) return;

    try {
      if (willDeleteInDrive && token) {
        setSyncing(true);
        await deleteDocumentFromDrive(token, docItem);
        if (user) {
          const saved = await saveWorkspaceIndexToDrive(user, token, {
            allowOverwriteExisting: true,
            devices,
            workspaceFileId,
          });
          setWorkspaceFileId(saved.workspaceFileId);
          setHasPendingMetadataSync(false);
        }
      } else {
        await idbDeleteDocument(docItem.id);
      }

      if (activeDoc?.id === docItem.id) {
        setActiveDoc(null);
        setActiveBytes(null);
        setActiveAnnotations([]);
      }
      await refreshLocalLibrary();
      showToast(
        willDeleteInDrive
          ? `Deleted "${docItem.title}" from Google Drive`
          : `Deleted "${docItem.title}"`,
      );
    } catch (err) {
      handleDriveError(err, 'Failed to delete PDF from Google Drive');
    } finally {
      setSyncing(false);
    }
  };

  const handleDownloadDoc = async (docItem: DocFlowDocument) => {
    let bytes = await idbGetPdfBytes(docItem.id);
    const token = getDriveAccessToken();
    if (!bytes && token && isOnline) {
      showToast('Downloading PDF from Google Drive...');
      try {
        const downloaded = await downloadDocumentBlobFromDrive(token, docItem);
        if (downloaded) {
          bytes = downloaded.bytes;
          await idbPutDocument({
            ...docItem,
            driveFileId: downloaded.driveFileId,
            driveWebViewLink: downloaded.driveWebViewLink || docItem.driveWebViewLink,
            cachedOffline: true,
            hasCloudBlob: true,
            syncState: 'synced',
          });
          await refreshLocalLibrary();
        }
      } catch (err) {
        handleDriveError(err, 'Failed to download PDF from Google Drive');
        return;
      }
    }
    if (!bytes) {
      showToast(
        !token
          ? 'Sign in with Google to download this PDF from your Google Drive.'
          : 'PDF file is not available offline yet.',
      );
      return;
    }
    const name = docItem.title.toLowerCase().endsWith('.pdf') ? docItem.title : `${docItem.title}.pdf`;
    const { triggerDownload } = await import('./lib/pdfEngine');
    triggerDownload(bytes, name);
  };

  const handleCreateFolder = async (name: string, color: string) => {
    const now = Date.now();
    const folder: DocFlowFolder = {
      id: makeSafeId('fld'),
      name: name.slice(0, 80),
      color,
      createdAtMs: now,
      updatedAtMs: now,
    };
    await idbPutFolder(folder);
    if (driveConnected) setHasPendingMetadataSync(true);
    await refreshLocalLibrary();
  };

  // MANDATORY explicit confirmation before deleting a folder in Google Drive workspace
  const handleDeleteFolder = async (folder: DocFlowFolder) => {
    const token = getDriveAccessToken();
    const willUpdateDrive = Boolean(user && token && isOnline);
    const confirmed = await requestConfirmation({
      title: willUpdateDrive ? 'Delete folder from Google Drive workspace?' : 'Delete folder?',
      description: willUpdateDrive
        ? `Delete the "${folder.name}" folder and update docflow-workspace.json in your Google Drive? Documents inside will remain in your library.`
        : `Delete the "${folder.name}" folder? Documents inside will remain in your library.`,
      items: [folder.name],
      confirmLabel: 'Delete Folder',
      destructive: true,
    });
    if (!confirmed) return;

    await idbDeleteFolder(folder.id);
    for (const d of documents.filter((doc) => doc.folderId === folder.id)) {
      await idbPutDocument({ ...d, folderId: '', updatedAtMs: Date.now() });
    }
    await refreshLocalLibrary();

    if (willUpdateDrive && user && token) {
      setSyncing(true);
      try {
        const saved = await saveWorkspaceIndexToDrive(user, token, {
          allowOverwriteExisting: true,
          devices,
          workspaceFileId,
        });
        setWorkspaceFileId(saved.workspaceFileId);
        setHasPendingMetadataSync(false);
        showToast(`Deleted folder "${folder.name}"`);
      } catch (err) {
        handleDriveError(err, 'Failed to update folders in Google Drive');
      } finally {
        setSyncing(false);
      }
    }
  };

  const handleSaveDraftAnnotations = async (docId: string, annotations: PdfAnnotation[]) => {
    setActiveAnnotations(annotations);
    await idbReplaceAnnotationsForDoc(docId, annotations);
    if (driveConnected) setHasPendingMetadataSync(true);
  };

  // MANDATORY explicit confirmation before overwriting an existing PDF file in Google Drive
  const handleUpdateExistingPdfBytes = async (docId: string, newBytes: Uint8Array) => {
    const target = documents.find((d) => d.id === docId) || activeDoc;
    if (!target) return;

    let inspected: {
      pageCount: number;
      thumbnailDataUrl: string;
      extractedText: string;
      isPasswordProtected?: boolean;
    } = {
      pageCount: target.pageCount || 1,
      thumbnailDataUrl: target.thumbnailDataUrl || '',
      extractedText: target.ocrText || '',
    };
    try {
      const { inspectPdfQuick } = await import('./lib/pdfEngine');
      inspected = await inspectPdfQuick(newBytes);
    } catch {
      // Keep existing metadata if quick inspection cannot open encrypted/locked PDF bytes
    }

    await idbSavePdfBytes(docId, newBytes);
    await idbReplaceAnnotationsForDoc(docId, []);
    setActiveBytes(newBytes);
    setActiveAnnotations([]);

    const updated: DocFlowDocument = {
      ...target,
      pageCount: inspected.isPasswordProtected ? target.pageCount : inspected.pageCount,
      fileSize: newBytes.byteLength,
      thumbnailDataUrl: inspected.thumbnailDataUrl || target.thumbnailDataUrl,
      ocrText: inspected.extractedText || target.ocrText,
      lastPlatform: 'web',
      syncState: driveConnected ? 'pending' : 'local-only',
      updatedAtMs: Date.now(),
    };
    setActiveDoc(updated);
    await idbPutDocument(updated);
    await refreshLocalLibrary();

    const token = getDriveAccessToken();
    if (!token || !isOnline) {
      showToast(`Saved "${updated.title}" locally`);
      notifyDonationTaskCompleted(`Saving "${updated.title}"`);
      return;
    }

    if (target.driveFileId) {
      const confirmed = await requestConfirmation({
        title: 'Update PDF in Google Drive?',
        description: `Overwrite "${target.title}.pdf" in your Google Drive "DocFlow" folder with these saved changes? Click Cancel to keep the changes locally on this device only.`,
        items: [`My Drive / DocFlow / ${target.title}.pdf`],
        confirmLabel: 'Update in Google Drive',
      });
      if (!confirmed) {
        showToast('Saved locally on this device (Google Drive file unchanged)');
        notifyDonationTaskCompleted(`Saving "${updated.title}"`);
        return;
      }

      setSyncing(true);
      try {
        const synced = await overwriteDocumentInDrive(token, updated, newBytes);
        setActiveDoc(synced);
        if (user) {
          const saved = await saveWorkspaceIndexToDrive(user, token, {
            allowOverwriteExisting: true,
            devices,
            workspaceFileId,
          });
          setWorkspaceFileId(saved.workspaceFileId);
          setHasPendingMetadataSync(false);
        }
        await refreshLocalLibrary();
        showToast(`Updated "${synced.title}.pdf" in Google Drive`);
        notifyDonationTaskCompleted(`Saving "${synced.title}"`);
      } catch (err) {
        handleDriveError(err, 'Failed to update PDF in Google Drive');
      } finally {
        setSyncing(false);
      }
    } else {
      // File did not exist in Google Drive yet -> non-destructive create (POST)
      setSyncing(true);
      try {
        const synced = await uploadNewDocumentToDrive(token, updated, newBytes);
        setActiveDoc(synced);
        await refreshLocalLibrary();
        showToast(`Saved "${synced.title}.pdf" to Google Drive`);
        notifyDonationTaskCompleted(`Saving "${synced.title}"`);
      } catch (err) {
        handleDriveError(err, 'Failed to upload PDF to Google Drive');
      } finally {
        setSyncing(false);
      }
    }
  };

  const handleUpdateOcrAndSummary = async (docId: string, ocrText: string, summary: string) => {
    const target = documents.find((d) => d.id === docId) || activeDoc;
    if (!target) return;
    const updated: DocFlowDocument = {
      ...target,
      ocrText: ocrText.slice(0, 120000),
      summary: summary.slice(0, 12000),
      updatedAtMs: Date.now(),
    };
    if (activeDoc?.id === docId) setActiveDoc(updated);
    await idbPutDocument(updated);
    if (driveConnected) setHasPendingMetadataSync(true);
    await refreshLocalLibrary();
    notifyDonationTaskCompleted('OCR text extraction');
  };

  const handleRemoveDevice = async (deviceId: string) => {
    const target = devices.find((d) => d.id === deviceId);
    const token = getDriveAccessToken();
    const confirmed = await requestConfirmation({
      title: 'Disconnect device from Google Drive sync?',
      description: `Remove "${target?.deviceName || deviceId}" from your synced devices list in Google Drive?`,
      items: [target?.deviceName || deviceId],
      confirmLabel: 'Remove Device',
      destructive: true,
    });
    if (!confirmed) return;

    const nextDevices = devices.filter((d) => d.id !== deviceId);
    setDevices(nextDevices);

    if (user && token && isOnline) {
      setSyncing(true);
      try {
        const saved = await saveWorkspaceIndexToDrive(user, token, {
          allowOverwriteExisting: true,
          devices: nextDevices,
          workspaceFileId,
        });
        setWorkspaceFileId(saved.workspaceFileId);
        showToast('Device removed from Google Drive sync');
      } catch (err) {
        handleDriveError(err, 'Failed to update devices in Google Drive');
      } finally {
        setSyncing(false);
      }
    }
  };

  const navItems: Array<{
    id: WorkspaceSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    cartoonIcon: Cartoon3DIconName;
    iconBg: string;
    iconColor: string;
    activeClass: string;
  }> = [
    {
      id: 'library',
      label: t('nav.library'),
      icon: Home,
      cartoonIcon: 'home',
      iconBg: 'bg-[#EDF2F7] text-[#0F172A] dark:bg-[#1E293B] dark:text-[#EDF2F7]',
      iconColor: 'text-[#0F172A] dark:text-[#EDF2F7]',
      activeClass:
        'bg-[#0F172A] text-[#EDF2F7] border-[#0F172A] dark:bg-[#EDF2F7] dark:text-[#0F172A] dark:border-[#EDF2F7]',
    },
    {
      id: 'viewer',
      label: t('nav.viewer'),
      icon: BookOpen,
      cartoonIcon: 'viewer',
      iconBg: 'bg-[#EDF2F7] text-[#0F172A] dark:bg-[#1E293B] dark:text-[#EDF2F7]',
      iconColor: 'text-[#0F172A] dark:text-[#EDF2F7]',
      activeClass:
        'bg-[#0F172A] text-[#EDF2F7] border-[#0F172A] dark:bg-[#EDF2F7] dark:text-[#0F172A] dark:border-[#EDF2F7]',
    },
    {
      id: 'scanner',
      label: t('nav.scanner'),
      icon: Camera,
      cartoonIcon: 'scanner',
      iconBg: 'bg-[#EDF2F7] text-[#1D4ED8] dark:bg-[#1E293B] dark:text-[#60A5FA]',
      iconColor: 'text-[#1D4ED8] dark:text-[#60A5FA]',
      activeClass:
        'bg-[#0F172A] text-[#EDF2F7] border-[#0F172A] dark:bg-[#EDF2F7] dark:text-[#0F172A] dark:border-[#EDF2F7]',
    },
    {
      id: 'organizer',
      label: t('nav.organizer'),
      icon: Layers,
      cartoonIcon: 'organizer',
      iconBg: 'bg-[#EDF2F7] text-[#0F172A] dark:bg-[#1E293B] dark:text-[#EDF2F7]',
      iconColor: 'text-[#0F172A] dark:text-[#EDF2F7]',
      activeClass:
        'bg-[#0F172A] text-[#EDF2F7] border-[#0F172A] dark:bg-[#EDF2F7] dark:text-[#0F172A] dark:border-[#EDF2F7]',
    },
    {
      id: 'tools',
      label: t('nav.tools'),
      icon: Wrench,
      cartoonIcon: 'tools',
      iconBg: 'bg-[#EDF2F7] text-[#1D4ED8] dark:bg-[#1E293B] dark:text-[#60A5FA]',
      iconColor: 'text-[#1D4ED8] dark:text-[#60A5FA]',
      activeClass:
        'bg-[#0F172A] text-[#EDF2F7] border-[#0F172A] dark:bg-[#EDF2F7] dark:text-[#0F172A] dark:border-[#EDF2F7]',
    },
    {
      id: 'exam',
      label: 'Exam World',
      icon: ShieldCheck,
      cartoonIcon: 'demo',
      iconBg: 'bg-[#EEF2FF] text-[#4338CA] dark:bg-[#1E1B4B] dark:text-[#A5B4FC]',
      iconColor: 'text-[#4338CA] dark:text-[#A5B4FC]',
      activeClass:
        'bg-[#312E81] text-white border-[#312E81] dark:bg-[#818CF8] dark:text-[#0F172A] dark:border-[#818CF8]',
    },
    {
      id: 'ai-studio',
      label: t('nav.ocrConvert'),
      icon: Sparkles,
      cartoonIcon: 'ocr',
      iconBg: 'bg-[#EDF2F7] text-[#1D4ED8] dark:bg-[#1E293B] dark:text-[#60A5FA]',
      iconColor: 'text-[#1D4ED8] dark:text-[#60A5FA]',
      activeClass:
        'bg-[#0F172A] text-[#EDF2F7] border-[#0F172A] dark:bg-[#EDF2F7] dark:text-[#0F172A] dark:border-[#EDF2F7]',
    },
  ];

  if (!readerMode && proctoredRoute?.mode === 'room') {
    return (
      <Suspense fallback={<ToolFallback />}>
        <ProctoredExamRoom
          examId={proctoredRoute.examId}
          onExitToHome={() => {
            setProctoredRoute(null);
            navigateSection('exam');
          }}
        />
      </Suspense>
    );
  }

  if (legalPage) {
    return (
      <Suspense fallback={<ToolFallback />}>
        <LegalPage page={legalPage} onNavigate={navigateLegal} />
      </Suspense>
    );
  }

  // Standalone Offline PDF Reader Shell (Adobe Acrobat Reader-style local desktop/PWA experience)
  if (readerMode) {
    const openOnlineUrl = driveHandoffInfo
      ? `https://123pdfworld.com/?driveFileId=${encodeURIComponent(driveHandoffInfo.driveFileId)}`
      : 'https://123pdfworld.com/';

    return (
      <div className="h-dvh w-full max-w-full overflow-hidden flex flex-col bg-slate-100 text-slate-900">
        <input
          ref={globalOpenInputRef}
          type="file"
          multiple
          accept="application/pdf"
          aria-label="Open local PDF files"
          onChange={(e) => {
            if (e.target.files?.length) {
              void handleUploadFiles(e.target.files);
              e.target.value = '';
            }
          }}
          className="hidden"
        />

        {/* Standalone Reader Dark Header (collapsed while reading aloud on all platforms, and collapsed on mobile/Android when a PDF is open) */}
        <header
          className={`${
            isReadingAloudActive
              ? 'hidden'
              : activeDoc && activeBytes
                ? getDocFlowNative()?.platform === 'android'
                  ? 'hidden'
                  : 'hidden md:flex'
                : 'flex'
          } ${
            getDocFlowNative()?.platform === 'android'
              ? 'h-[54px] overflow-x-clip px-2.5'
              : 'h-[64px] overflow-x-auto docflow-header-scroll px-3 sm:px-5'
          } w-full max-w-full min-w-0 bg-[#0F241D] text-white border-b border-[#1E3D32] items-center justify-between gap-2 shrink-0 z-30`}
        >
          <div className="flex items-center gap-2 min-w-0 overflow-hidden">
            <button
              type="button"
              onClick={() => {
                setActiveDoc(null);
                setActiveBytes(null);
              }}
              className="flex items-center gap-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 shrink-0"
              title="123PDFWORLD Offline PDF Reader Home"
            >
              <DocFlowLogo size="sm" tone="dark" />
            </button>
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-[11px] font-semibold whitespace-nowrap">
              Offline Reader
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {getDocFlowNative()?.platform !== 'android' && (
              <button
                type="button"
                onClick={() => {
                  const native = getDocFlowNative();
                  if (native) {
                    void native.pickPdfFiles().then((payloads) => {
                      if (!payloads?.length) return;
                      const files = payloads.map((p) => {
                        const b = p.bytes instanceof Uint8Array ? p.bytes : new Uint8Array(p.bytes);
                        const copy = new Uint8Array(b.byteLength);
                        copy.set(b);
                        return new File([copy.buffer], p.fileName || 'document.pdf', {
                          type: 'application/pdf',
                        });
                      });
                      void handleUploadFiles(
                        files,
                        payloads.map((p) => p.filePath || ''),
                      );
                    });
                    return;
                  }
                  globalOpenInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white whitespace-nowrap"
              >
                <FolderOpen className="w-3.5 h-3.5 text-blue-400" />
                <span className="hidden sm:inline">Open PDF</span>
              </button>
            )}

            {!isAirGapDesktop && getDocFlowNative()?.platform !== 'android' && (
              <button
                type="button"
                onClick={() => {
                  if (activeDoc && activeBytes) {
                    if (readerWebHandoffTriggerRef.current) {
                      readerWebHandoffTriggerRef.current();
                    } else {
                      void handleUploadReaderPdfToDrive(activeBytes, activeDoc.title);
                    }
                    return;
                  }
                  exitReaderModeToStudio();
                }}
                disabled={Boolean(activeDoc && activeBytes && uploadingReaderToDrive)}
                title={
                  activeDoc && activeBytes
                    ? 'Directly upload and open this PDF in 123pdfworld.com for full Editing, OCR, Organizing & Conversion'
                    : 'Switch to full 123pdfworld.com Studio (OCR, In-Place Edit, Scanner, Merge/Split, Office Convert)'
                }
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white whitespace-nowrap disabled:opacity-60"
              >
                {activeDoc && activeBytes ? (
                  <>
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>
                      {uploadingReaderToDrive
                        ? 'Opening in 123pdfworld.com...'
                        : 'Open/Edit in 123pdfworld.com'}
                    </span>
                  </>
                ) : (
                  <>
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">123pdfworld.com Studio</span>
                    <span className="md:hidden">Full Studio</span>
                  </>
                )}
              </button>
            )}

            {!getDocFlowNative()?.isNativeDesktop &&
              (driveConnected && user ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  title={`Signed in as ${user.email || user.displayName} (Click to sign out)`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5 text-slate-400" />
                  <span className="hidden lg:inline max-w-[110px] truncate">
                    {user.displayName || user.email}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenDriveConnect}
                  disabled={signingIn || restoringDrive || !isOnline}
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 whitespace-nowrap disabled:opacity-50"
                >
                  <GoogleDriveLogo className="w-3.5 h-3.5" />
                  {signingIn
                    ? 'Connecting...'
                    : restoringDrive
                      ? 'Restoring Drive...'
                      : user
                        ? 'Reconnect Drive'
                        : 'Connect Drive'}
                </button>
              ))}

            {!isAirGapDesktop && (
              <button
                type="button"
                onClick={openManualDonateModal}
                title="Support 123PDFWORLD — Help keep Desktop & Android Reader free"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-xs font-semibold text-rose-200 whitespace-nowrap transition-colors"
              >
                <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400/80" />
                <span className="hidden sm:inline">Donate</span>
              </button>
            )}

            <LanguageSelector compact />

            <MobileReaderAppMenu
              activeDocTitle={activeDoc?.title}
              activePdfBytes={activeBytes}
              onOpenDonate={!isAirGapDesktop ? openManualDonateModal : undefined}
              onOpenLocalFile={() => {
                const native = getDocFlowNative();
                if (native) {
                  void native.pickPdfFiles().then((payloads) => {
                    if (!payloads?.length) return;
                    const files = payloads.map((p) => {
                      const b = p.bytes instanceof Uint8Array ? p.bytes : new Uint8Array(p.bytes);
                      const copy = new Uint8Array(b.byteLength);
                      copy.set(b);
                      return new File([copy.buffer], p.fileName || 'document.pdf', {
                        type: 'application/pdf',
                      });
                    });
                    void handleUploadFiles(
                      files,
                      payloads.map((p) => p.filePath || ''),
                    );
                  });
                  return;
                }
                globalOpenInputRef.current?.click();
              }}
              onShowToast={showToast}
              variant="dark"
            />
          </div>
        </header>

        {/* Reader Main Viewport */}
        <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          {activeDoc && activeBytes ? (
            <Suspense fallback={<ToolFallback />}>
              <PdfViewerEditor
                mode="reader"
                docItem={activeDoc}
                pdfBytes={activeBytes}
                initialAnnotations={activeAnnotations}
                onSaveDraftAnnotations={handleSaveDraftAnnotations}
                onSaveFlattenedPdf={handleUpdateExistingPdfBytes}
                onReadingAloudChange={setIsReadingAloudActive}
                onBackToLibrary={() => {
                  setActiveDoc(null);
                  setActiveBytes(null);
                }}
                onOpenLocalFile={() => {
                  const native = getDocFlowNative();
                  if (native) {
                    void native.pickPdfFiles().then((payloads) => {
                      if (!payloads?.length) return;
                      const files = payloads.map((p) => {
                        const b = p.bytes instanceof Uint8Array ? p.bytes : new Uint8Array(p.bytes);
                        const copy = new Uint8Array(b.byteLength);
                        copy.set(b);
                        return new File([copy.buffer], p.fileName || 'document.pdf', {
                          type: 'application/pdf',
                        });
                      });
                      void handleUploadFiles(
                        files,
                        payloads.map((p) => p.filePath || ''),
                      );
                    });
                    return;
                  }
                  globalOpenInputRef.current?.click();
                }}
                onUploadToDriveAndOpenOnline={
                  isAirGapDesktop ? undefined : handleUploadReaderPdfToDrive
                }
                onRegisterWebHandoffTrigger={(fn) => {
                  readerWebHandoffTriggerRef.current = fn;
                }}
                uploadingToDrive={uploadingReaderToDrive}
                userEmail={user?.email || null}
                userDisplayName={user?.displayName || null}
                googleConnected={driveConnected}
                isOnline={isOnline}
                onConnectGoogle={handleOpenDriveConnect}
                nativeFilePath={activeDoc ? nativeFilePaths[activeDoc.id] || null : null}
                onUpdateNativeFilePath={(docId, fp) =>
                  setNativeFilePaths((prev) => ({ ...prev, [docId]: fp }))
                }
                onOpenDonate={!isAirGapDesktop ? openManualDonateModal : undefined}
              />
            </Suspense>
          ) : (
            <StandaloneReaderHome
              documents={documents}
              isOnline={isOnline}
              onOpenLocalFiles={(files) => void handleUploadFiles(files)}
              onTriggerOpenPicker={() => {
                const native = getDocFlowNative();
                if (native) {
                  void native.pickPdfFiles().then((payloads) => {
                    if (!payloads?.length) return;
                    const files = payloads.map((p) => {
                      const b = p.bytes instanceof Uint8Array ? p.bytes : new Uint8Array(p.bytes);
                      const copy = new Uint8Array(b.byteLength);
                      copy.set(b);
                      return new File([copy.buffer], p.fileName || 'document.pdf', {
                        type: 'application/pdf',
                      });
                    });
                    void handleUploadFiles(
                      files,
                      payloads.map((p) => p.filePath || ''),
                    );
                  });
                  return;
                }
                globalOpenInputRef.current?.click();
              }}
              onOpenRecentDoc={(doc) => {
                void (async () => {
                  const bytes = await idbGetPdfBytes(doc.id);
                  if (!bytes) {
                    showToast('This PDF is not cached locally yet.');
                    return;
                  }
                  const anns = await idbGetAnnotationsForDoc(doc.id);
                  setActiveDoc(doc);
                  setActiveBytes(bytes);
                  setActiveAnnotations(anns);
                })();
              }}
              onSwitchToFullStudio={() => exitReaderModeToStudio()}
              onOpenDonate={!isAirGapDesktop ? openManualDonateModal : undefined}
            />
          )}
        </main>

        {/* Drive Upload & "Open with DocFlowpdf.online" Handoff Modal */}
        {driveHandoffInfo && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-emerald-50/70">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <FileCheck2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900 truncate">
                      Uploaded to Google Drive
                    </h3>
                    <p className="text-xs text-slate-600 truncate">
                      My Drive / DocFlow / {driveHandoffInfo.title}.pdf
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDriveHandoffInfo(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70"
                  aria-label="Close Drive handoff dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-3">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Your PDF (with all highlights, signatures, or lock applied) is safely uploaded to your Google Drive. Open it in <strong>123pdfworld.com</strong> for full in-place text editing, multi-language OCR, page organizer, compression, and Office conversion.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setDriveHandoffInfo(null);
                    exitReaderModeToStudio('viewer');
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs"
                >
                  <LayoutGrid className="w-4 h-4" />
                  Continue in 123PDFWORLD Full Studio Now
                </button>

                <a
                  href={openOnlineUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setDriveHandoffInfo(null)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs"
                >
                  <ExternalLink className="w-4 h-4" />
                  Open with 123pdfworld.com in Browser
                </a>

                {driveHandoffInfo.webViewLink && (
                  <a
                    href={driveHandoffInfo.webViewLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                  >
                    <CloudUpload className="w-3.5 h-3.5" />
                    View File in Google Drive
                  </a>
                )}
              </div>
            </div>
          </div>
        )}

        <OfflineIndicator />

        {toast && (
          <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-medium shadow-lg border border-slate-700">
            {toast}
          </div>
        )}

        <ConfirmActionModal
          request={pendingConfirm?.request || null}
          busy={syncing}
          onConfirm={() => resolveConfirmation(true)}
          onCancel={() => resolveConfirmation(false)}
        />

        <DriveConnectModal
          open={showDriveConnectModal}
          isReconnect={Boolean(user)}
          accountEmail={user?.email || null}
          keepLoggedIn={keepLoggedIn}
          busy={signingIn}
          onToggleKeepLoggedIn={handleToggleKeepLoggedIn}
          onContinue={(forceChooser) => void executeGoogleDriveSignIn(Boolean(forceChooser))}
          onClose={() => setShowDriveConnectModal(false)}
        />

        {showDonateModal && !isAirGapDesktop && (
          <Suspense fallback={null}>
            <SupportDonateModal
              open={showDonateModal}
              onClose={() => setShowDonateModal(false)}
              defaultEmail={user?.email || null}
              defaultName={user?.displayName || null}
              promptReason={donatePromptReason}
              taskLabel={donateTaskLabel}
            />
          </Suspense>
        )}
      </div>
    );
  }

  return (
    <div
      className="h-dvh w-full max-w-full overflow-hidden flex flex-col bg-[#EDF2F7] text-[#0F172A] dark:bg-[#0F172A] dark:text-[#EDF2F7] relative"
      onDragEnter={(e) => {
        if (section === 'library') return;
        if (e.dataTransfer?.types?.includes('Files')) {
          globalDragDepthRef.current += 1;
          setGlobalDragActive(true);
        }
      }}
      onDragOver={(e) => {
        if (section === 'library') return;
        if (e.dataTransfer?.types?.includes('Files')) {
          e.preventDefault();
        }
      }}
      onDragLeave={(e) => {
        if (section === 'library') return;
        if (e.dataTransfer?.types?.includes('Files')) {
          globalDragDepthRef.current = Math.max(0, globalDragDepthRef.current - 1);
          if (globalDragDepthRef.current === 0) setGlobalDragActive(false);
        }
      }}
      onDrop={(e) => {
        if (section === 'library') return;
        globalDragDepthRef.current = 0;
        setGlobalDragActive(false);
        if (e.dataTransfer?.files?.length) {
          e.preventDefault();
          void handleUploadFiles(e.dataTransfer.files);
        }
      }}
    >
      {/* Hidden global Ctrl+O file picker — omit image/* accept so Android/OEM browsers show Folders & Documents instead of Gallery only */}
      <input
        ref={globalOpenInputRef}
        type="file"
        multiple
        aria-label="Open PDF or image files"
        onChange={(e) => {
          if (e.target.files?.length) {
            handleUploadFiles(e.target.files);
            e.target.value = '';
          }
        }}
        className="hidden"
      />

      {globalDragActive && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/20 dark:bg-black/65 backdrop-blur-xs flex items-center justify-center p-6 pointer-events-none">
          <div className="bg-[#FFFFFF] dark:bg-[#111827] border-2 border-dashed border-[#1D4ED8] dark:border-[#60A5FA] px-10 py-8 text-center shadow-2xl">
            <p className="font-display text-lg font-medium text-[#0F172A] dark:text-[#EDF2F7]">
              Drop PDF or Image anywhere to open
            </p>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] mt-1">
              Processed privately in your browser &middot; zero server uploads
            </p>
          </div>
        </div>
      )}

      {/* Editorial Broadsheet Masthead (Variation 12 — double-ruled ink border) */}
      <header
        className={`${
          (section === 'viewer' && isReadingAloudActive) || (section === 'tools' && formsFocusMode)
            ? 'hidden'
            : 'flex'
        } min-h-[54px] sm:min-h-[60px] w-full max-w-full min-w-0 bg-[#EDF2F7] dark:bg-[#0F172A] border-b-[3px] border-double border-[#0F172A] dark:border-[#EDF2F7]/45 px-3 sm:px-5 lg:px-7 py-2 items-center justify-between gap-2 sm:gap-4 shrink-0 z-30`}
      >
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex items-center justify-center w-8 h-8 bg-[#FFFFFF] hover:border-[#1D4ED8] border border-[#0F172A]/25 dark:bg-[#111827] dark:border-[#EDF2F7]/22 dark:hover:border-[#60A5FA] transition-colors shrink-0"
          >
            <Cartoon3DIcon
              name={sidebarCollapsed ? 'panel-open' : 'panel-close'}
              size="xs"
              animate={false}
            />
          </button>

          <a
            href="/"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              navigateSection('library');
            }}
            aria-label="123PDFWORLD Home"
            className="inline-flex items-center shrink-0 hover:opacity-85 transition-opacity"
          >
            <DocFlowLogo layout="editorial" size="md" />
          </a>
        </div>

        {/* Single unified top toolbar scroller */}
        <div className="flex-1 min-w-0 overflow-x-auto docflow-header-scroll flex items-center justify-end gap-1.5 sm:gap-2 py-0.5">
          {/* Editorial Typographic Navigation Links */}
          <nav
            aria-label="Primary PDF Tools"
            className="hidden xl:flex items-center gap-5 shrink-0 mx-auto"
          >
            {navItems
              .filter((item) => item.id !== 'library')
              .map((item) => {
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-no-3d
                    onClick={() => navigateSection(item.id)}
                    className={`font-display text-[13.5px] tracking-[0.02em] pb-0.5 border-b transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'text-[#1D4ED8] dark:text-[#60A5FA] border-[#1D4ED8] dark:border-[#60A5FA] font-medium'
                        : 'text-[#0F172A] dark:text-[#EDF2F7] border-transparent hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] hover:border-[#1D4ED8]/50'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => globalOpenInputRef.current?.click()}
              title="Upload PDF, Word, Excel, PowerPoint, or Images from any page (Ctrl+O)"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium tracking-[0.02em] bg-[#0F172A] text-[#EDF2F7] border border-[#0F172A] hover:bg-[#1D4ED8] hover:border-[#1D4ED8] dark:bg-[#EDF2F7] dark:text-[#0F172A] dark:border-[#EDF2F7] dark:hover:bg-[#60A5FA] dark:hover:border-[#60A5FA] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5 shrink-0" />
              <span>Upload PDF</span>
            </button>
            <BackgroundTaskHeaderButton
              onNavigateSection={navigateSection}
              onShowToast={showToast}
            />
            <LanguageSelector />
            <ThemeSelector />
            {!isAirGapDesktop && (
              <button
                type="button"
                onClick={() => setShowDemoModal(true)}
                title="Watch complete end-to-end HD Demo Video (Read Aloud, Audiobook, Sing Aloud & Offline Readers)"
                className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-[#FFFFFF] text-[#0F172A] border border-[#0F172A]/25 hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:bg-[#111827] dark:text-[#EDF2F7] dark:border-[#EDF2F7]/22 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap shrink-0"
              >
                <Cartoon3DIcon name="demo" size="xs" animate={false} />
                <span className="hidden lg:inline">Demo</span>
              </button>
            )}
            {!isAirGapDesktop && (
              <button
                type="button"
                onClick={openManualDonateModal}
                title="Support 123PDFWORLD — Help keep every PDF tool free forever"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-[#FFFFFF] text-[#1D4ED8] border border-[#1D4ED8]/50 hover:bg-[#1D4ED8] hover:text-white dark:bg-[#111827] dark:text-[#60A5FA] dark:border-[#60A5FA]/50 dark:hover:bg-[#60A5FA] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Cartoon3DIcon name="donate" size="xs" animate={false} />
                <span className="hidden sm:inline">Donate</span>
              </button>
            )}
            <button
              type="button"
              onClick={enterReaderMode}
              title="Switch to Standalone Offline PDF Reader mode (View, Highlight, Lock, eSign & Certificate Sign)"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-[#FFFFFF] text-[#0F172A] border border-[#0F172A]/25 hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:bg-[#111827] dark:text-[#EDF2F7] dark:border-[#EDF2F7]/22 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap shrink-0"
            >
              <Cartoon3DIcon name="reader" size="xs" animate={false} />
              <span className="hidden 2xl:inline">Reader</span>
            </button>
            {isOwner && !readerMode && (
              <button
                type="button"
                onClick={() => setShowTrafficModal(true)}
                title="Private Visitor Traffic (Admin Only)"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-[#FFFFFF] text-[#0F172A] border border-[#0F172A]/25 hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:bg-[#111827] dark:text-[#EDF2F7] dark:border-[#EDF2F7]/22 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap shrink-0"
              >
                <Cartoon3DIcon name="traffic" size="xs" animate={false} />
                <span className="hidden 2xl:inline">Traffic</span>
              </button>
            )}
            {!authReady ? (
              <span className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8] px-1">Loading...</span>
            ) : user && driveConnected ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowSyncModal(true)}
                  title="Google Drive & Android Sync"
                  className="inline-flex items-center gap-1.5 px-2 py-1.5 bg-[#FFFFFF] border border-[#0F172A]/25 hover:border-[#1D4ED8] dark:bg-[#111827] dark:border-[#EDF2F7]/22 dark:hover:border-[#60A5FA] transition-colors shrink-0"
                >
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'User'}
                      width={20}
                      height={20}
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 border border-[#0F172A]/20 object-cover"
                    />
                  ) : (
                    <GoogleDriveLogo className="w-4 h-4" />
                  )}
                  <span
                    data-no-translate="true"
                    className="hidden 2xl:inline text-xs font-medium text-[#0F172A] dark:text-[#EDF2F7] max-w-[110px] truncate"
                  >
                    {user.displayName || user.email}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-[#FFFFFF] text-[#0F172A] border border-[#0F172A]/25 hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:bg-[#111827] dark:text-[#EDF2F7] dark:border-[#EDF2F7]/22 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap shrink-0"
                >
                  <Cartoon3DIcon name="signout" size="xs" animate={false} />
                  <span className="hidden 2xl:inline">Sign out</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 shrink-0">
                <GoogleSignInButton
                  onClick={handleOpenDriveConnect}
                  disabled={signingIn || restoringDrive}
                  compact
                  tone="auto"
                  icon="drive"
                  label={
                    signingIn
                      ? 'Connecting...'
                      : restoringDrive
                        ? 'Restoring...'
                        : user
                          ? 'Reconnect'
                          : 'Drive Sync'
                  }
                />
                {user && (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    title="Sign out"
                    className="p-1.5 bg-[#FFFFFF] text-[#0F172A] border border-[#0F172A]/25 hover:border-[#1D4ED8] dark:bg-[#111827] dark:text-[#EDF2F7] dark:border-[#EDF2F7]/22 transition-colors"
                  >
                    <Cartoon3DIcon name="signout" size="xs" animate={false} />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Body: Collapsible Desktop Left Rail + Main Viewport */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <aside
          className={`${
            section === 'tools' && formsFocusMode ? 'hidden' : 'hidden lg:flex'
          } bg-[#FFFFFF] dark:bg-[#111827] border-r border-[var(--line)] flex-col justify-between shrink-0 overflow-y-auto overflow-x-visible transition-[width,padding] duration-200 ${
            sidebarCollapsed ? 'w-[74px] py-4 px-2.5 items-center' : 'w-[244px] xl:w-[254px] p-4'
          }`}
        >
          <div className={`flex flex-col ${sidebarCollapsed ? 'items-center gap-2.5 w-full' : 'gap-1 w-full'}`}>
            {!sidebarCollapsed && (
              <div className="flex items-center justify-between px-2 pb-2 mb-1 border-b border-[var(--line-subtle)]">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1D4ED8] dark:text-[#60A5FA]">
                  PDF Workspace
                </span>
                <button
                  type="button"
                  onClick={toggleSidebarCollapsed}
                  title="Collapse side toolbar"
                  aria-label="Collapse side toolbar"
                  className="p-1 text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#EDF2F7] transition-colors"
                >
                  <Cartoon3DIcon name="panel-close" size="xs" animate={false} />
                </button>
              </div>
            )}
            {navItems.map((item) => {
              const active = section === item.id;
              return sidebarCollapsed ? (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateSection(item.id)}
                  title={item.label}
                  aria-label={item.label}
                  className={`w-11 h-11 border flex items-center justify-center transition-all ${
                    active
                      ? 'bg-[#0F172A] border-[#0F172A] dark:bg-[#EDF2F7] dark:border-[#EDF2F7]'
                      : 'bg-[#EDF2F7] border-[var(--line)] hover:border-[#1D4ED8] dark:bg-[#0F172A] dark:hover:border-[#60A5FA]'
                  }`}
                >
                  <Cartoon3DIcon name={item.cartoonIcon} size="sm" animate={active} />
                </button>
              ) : (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateSection(item.id)}
                  title={item.label}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-[13.5px] font-medium transition-all whitespace-nowrap border ${
                    active
                      ? item.activeClass
                      : 'bg-transparent text-[#0F172A] border-transparent hover:bg-[#EDF2F7] hover:border-[var(--line)] dark:text-[#EDF2F7] dark:hover:bg-[#0F172A]'
                  }`}
                >
                  <Cartoon3DIcon name={item.cartoonIcon} size="sm" animate={active} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div
            className={`${
              sidebarCollapsed
                ? 'flex flex-col items-center gap-2 w-full pt-4 border-t border-[var(--line)]'
                : 'pt-4 border-t border-[var(--line)] space-y-4 w-full'
            }`}
          >
            <div className={sidebarCollapsed ? 'flex flex-col items-center gap-2 w-full' : 'space-y-1.5'}>
              {sidebarCollapsed ? (
                <button
                  type="button"
                  onClick={() => navigateSection('downloads')}
                  title="Downloads"
                  aria-label="Downloads"
                  className={`w-11 h-11 border flex items-center justify-center transition-all ${
                    section === 'downloads'
                      ? 'bg-[#0F172A] border-[#0F172A] dark:bg-[#EDF2F7] dark:border-[#EDF2F7]'
                      : 'bg-[#EDF2F7] border-[var(--line)] hover:border-[#1D4ED8] dark:bg-[#0F172A] dark:hover:border-[#60A5FA]'
                  }`}
                >
                  <Cartoon3DIcon name="apps" size="sm" animate={false} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigateSection('downloads')}
                  title="Downloads — Offline PDF Readers & Asta Chamma on Google Play"
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium border transition-all whitespace-nowrap ${
                    section === 'downloads'
                      ? 'bg-[#0F172A] text-[#EDF2F7] border-[#0F172A] dark:bg-[#EDF2F7] dark:text-[#0F172A] dark:border-[#EDF2F7]'
                      : 'bg-[#EDF2F7] text-[#0F172A] border-[var(--line)] hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:bg-[#0F172A] dark:text-[#EDF2F7] dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA]'
                  }`}
                >
                  <Cartoon3DIcon name="apps" size="xs" animate={false} />
                  <span>Offline Apps &amp; Downloads</span>
                </button>
              )}
              {!isAirGapDesktop && (
                sidebarCollapsed ? (
                  <button
                    type="button"
                    onClick={() => setShowDemoModal(true)}
                    title="Watch Full HD Demo Video"
                    aria-label="Watch Full HD Demo Video"
                    className="w-11 h-11 border border-[var(--line)] bg-[#EDF2F7] hover:border-[#1D4ED8] dark:bg-[#0F172A] dark:hover:border-[#60A5FA] flex items-center justify-center transition-colors"
                  >
                    <Cartoon3DIcon name="demo" size="sm" animate={false} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowDemoModal(true)}
                    title="Watch or Download Complete HD Demo Video"
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium border border-[var(--line)] bg-[#EDF2F7] text-[#0F172A] hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:bg-[#0F172A] dark:text-[#EDF2F7] dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA] transition-all whitespace-nowrap"
                  >
                    <Cartoon3DIcon name="demo" size="xs" animate={false} />
                    <span>Watch Demo Video</span>
                  </button>
                )
              )}
              {!isAirGapDesktop && (
                sidebarCollapsed ? (
                  <button
                    type="button"
                    onClick={openManualDonateModal}
                    title="Support / Donate to keep 123PDFWORLD free"
                    aria-label="Support / Donate"
                    className="w-11 h-11 border border-[#1D4ED8]/45 bg-[#EDF2F7] hover:border-[#1D4ED8] dark:border-[#60A5FA]/45 dark:bg-[#0F172A] flex items-center justify-center transition-colors"
                  >
                    <Cartoon3DIcon name="donate" size="sm" animate={false} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={openManualDonateModal}
                    title="Voluntary support to keep 123PDFWORLD free forever"
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium border border-[#1D4ED8]/45 bg-[#EDF2F7] text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white dark:border-[#60A5FA]/45 dark:bg-[#0F172A] dark:text-[#60A5FA] dark:hover:bg-[#60A5FA] dark:hover:text-white transition-all whitespace-nowrap"
                  >
                    <Cartoon3DIcon name="donate" size="xs" animate={false} />
                    <span>Support / Donate</span>
                  </button>
                )
              )}
              <button
                type="button"
                onClick={() => setShowSyncModal(true)}
                title="Drive & Android Sync"
                aria-label="Drive & Android Sync"
                className={
                  sidebarCollapsed
                    ? 'w-11 h-11 border border-[var(--line)] bg-[#EDF2F7] hover:border-[#1D4ED8] dark:bg-[#0F172A] dark:hover:border-[#60A5FA] flex items-center justify-center transition-colors'
                    : 'w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium text-[#0F172A] bg-[#EDF2F7] border border-[var(--line)] hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:text-[#EDF2F7] dark:bg-[#0F172A] dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap'
                }
              >
                <span className="inline-flex items-center gap-2.5">
                  <Cartoon3DIcon name="sync" size={sidebarCollapsed ? 'sm' : 'xs'} animate={false} />
                  {!sidebarCollapsed && <span>Drive &amp; Android</span>}
                </span>
                {!sidebarCollapsed && driveConnected && (
                  <span className="font-mono text-[10px] font-semibold text-[#EDF2F7] bg-[#1D4ED8] dark:bg-[#60A5FA] px-1.5 py-0.5 tabular-nums">
                    {devices.length}
                  </span>
                )}
              </button>
              {sidebarCollapsed && user && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  title="Sign Out"
                  aria-label="Sign Out"
                  className="w-11 h-11 border border-[var(--line)] bg-[#EDF2F7] hover:border-[#1D4ED8] dark:bg-[#0F172A] flex items-center justify-center transition-colors"
                >
                  <Cartoon3DIcon name="signout" size="sm" animate={false} />
                </button>
              )}
            </div>

            {!sidebarCollapsed && (
              <>
                <div>
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#64748B] dark:text-[#94A3B8] mb-2 block">
                    Shortcuts
                  </span>
                  <div className="space-y-1.5 text-xs text-[#334155] dark:text-[#CBD5E1]">
                    <div className="flex items-center justify-between">
                      <span>Search Library</span>
                      <kbd className="font-mono text-[10px] bg-[#EDF2F7] text-[#0F172A] border border-[var(--line)] dark:bg-[#0F172A] dark:text-[#EDF2F7] px-1.5 py-0.5">
                        Ctrl+F
                      </kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Open File</span>
                      <kbd className="font-mono text-[10px] bg-[#EDF2F7] text-[#0F172A] border border-[var(--line)] dark:bg-[#0F172A] dark:text-[#EDF2F7] px-1.5 py-0.5">
                        Ctrl+O
                      </kbd>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Undo / Redo</span>
                      <kbd className="font-mono text-[10px] bg-[#EDF2F7] text-[#0F172A] border border-[var(--line)] dark:bg-[#0F172A] dark:text-[#EDF2F7] px-1.5 py-0.5">
                        Ctrl+Z / Y
                      </kbd>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--line-subtle)]">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#64748B] dark:text-[#94A3B8] mb-1.5 block">
                    Info &amp; Legal
                  </span>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#334155] dark:text-[#CBD5E1]">
                    <a
                      href="/support"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateLegal('support');
                      }}
                      className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] hover:underline underline-offset-2"
                    >
                      Support
                    </a>
                    <span aria-hidden="true" className="opacity-40">&middot;</span>
                    <a
                      href="/about"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateLegal('about');
                      }}
                      className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] hover:underline underline-offset-2"
                    >
                      About
                    </a>
                    <span aria-hidden="true" className="opacity-40">&middot;</span>
                    <a
                      href="/privacy"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateLegal('privacy-policy');
                      }}
                      className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] hover:underline underline-offset-2"
                    >
                      Privacy
                    </a>
                    <span aria-hidden="true" className="opacity-40">&middot;</span>
                    <a
                      href="/terms"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateLegal('terms-and-conditions');
                      }}
                      className="hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] hover:underline underline-offset-2"
                    >
                      Terms
                    </a>
                  </div>
                </div>
              </>
            )}
          </div>
        </aside>

        <main
          className={`flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden ${
            section === 'library' || section === 'downloads'
              ? 'docflow-blueprint-bg text-[#0F172A] dark:text-[#EDF2F7]'
              : 'bg-[#EDF2F7] text-[#0F172A]'
          }`}
        >
          {pendingDriveFileId && !driveAccessToken && authReady && (
            <div className="bg-[#FFFFFF] dark:bg-[#111827] border-b border-[var(--line)] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#0F172A] dark:text-[#EDF2F7] shrink-0">
              <span className="font-medium">
                A PDF from Google Drive is ready to open in 123PDFWORLD Studio. Sign in with Google to load it.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenDriveConnect}
                  disabled={signingIn || restoringDrive}
                  className="px-3 py-1.5 bg-[#0F172A] hover:bg-[#1D4ED8] text-[#EDF2F7] dark:bg-[#EDF2F7] dark:text-[#0F172A] dark:hover:bg-[#60A5FA] dark:hover:text-white font-medium"
                >
                  {signingIn ? 'Connecting...' : restoringDrive ? 'Restoring...' : 'Sign in with Google'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPendingDriveFileId(null);
                    window.history.replaceState({}, '', '/');
                  }}
                  className="px-2 py-1.5 text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#EDF2F7] font-medium"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Keep-alive workspace panels: once visited, switching tabs preserves state & running background tasks */}
          <div className={section === 'library' ? 'flex-1 flex flex-col min-h-0 min-w-0 w-full max-w-full' : 'hidden'}>
            <LibraryWorkspace
              documents={documents}
              folders={folders}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              searchInputRef={searchInputRef}
              isOnline={isOnline}
              isSignedIn={Boolean(user)}
              isOwner={isOwner}
              driveConnected={driveConnected}
              driveFolderUrl={driveFolderUrl}
              hasPendingMetadataSync={hasPendingMetadataSync}
              syncing={syncing}
              onConnectDrive={handleOpenDriveConnect}
              onSyncNow={handleSyncNow}
              onUploadFiles={handleUploadFiles}
              onImportUrl={handleImportUrl}
              onCreateBlankPdf={handleCreateBlankPdf}
              onNavigateFeature={navigateFeature}
              onOpenDocument={(docItem) => loadDocumentAndOpen(docItem, 'viewer')}
              onOpenInTool={(docItem, target) => loadDocumentAndOpen(docItem, target)}
              onToggleStar={handleToggleStar}
              onMoveToFolder={handleMoveToFolder}
              onShareDocument={handleShareDoc}
              onDeleteDocument={handleDeleteDoc}
              onDownloadDocument={handleDownloadDoc}
              onCreateFolder={handleCreateFolder}
              onDeleteFolder={handleDeleteFolder}
              onOpenScanner={() => navigateSection('scanner')}
              onOpenPdfToImage={() => {
                setAiStudioMode('pdf-to-image');
                navigateSection('ai-studio');
              }}
              onNavigateSection={(next) => {
                if (next === 'ai-studio') setAiStudioMode('ocr-office');
                navigateSection(next);
              }}
              onNavigateLegal={navigateLegal}
              onOpenDonate={!isAirGapDesktop ? openManualDonateModal : undefined}
              onTrySamplePdf={handleTrySamplePdf}
              onOpenDemo={!isAirGapDesktop ? () => setShowDemoModal(true) : undefined}
              userDisplayName={user?.displayName || null}
            />
          </div>

          {visitedSections.viewer && (
            <div className={section === 'viewer' ? 'flex-1 flex flex-col min-h-0 min-w-0 w-full max-w-full' : 'hidden'}>
              <Suspense fallback={<ToolFallback />}>
                <PdfViewerEditor
                  docItem={activeDoc}
                  pdfBytes={activeBytes}
                  initialAnnotations={activeAnnotations}
                  onSaveDraftAnnotations={handleSaveDraftAnnotations}
                  onSaveFlattenedPdf={handleUpdateExistingPdfBytes}
                  onBackToLibrary={() => navigateSection('library')}
                  onOpenLocalFile={() => globalOpenInputRef.current?.click()}
                  onOpenDonate={!isAirGapDesktop ? openManualDonateModal : undefined}
                  userEmail={user?.email || null}
                  userDisplayName={user?.displayName || null}
                  googleConnected={driveConnected}
                  isOnline={isOnline}
                  onConnectGoogle={handleOpenDriveConnect}
                  onReadingAloudChange={setIsReadingAloudActive}
                />
              </Suspense>
            </div>
          )}

          {visitedSections.scanner && (
            <div className={section === 'scanner' ? 'flex-1 flex flex-col min-h-0 min-w-0 w-full max-w-full' : 'hidden'}>
              <Suspense fallback={<ToolFallback />}>
                <PhotoScanner
                  initialFiles={pendingScanFiles}
                  onSaveScannedPdf={async (bytes, title) => {
                    const created = await createAndStorePdfDocument(bytes, title, 'scan');
                    setPendingScanFiles(undefined);
                    setActiveDoc(created);
                    setActiveBytes(bytes);
                    setActiveAnnotations([]);
                    navigateSection('viewer');
                    notifyDonationTaskCompleted(`Scanning "${created.title}"`);
                  }}
                  userEmail={user?.email || null}
                  googleConnected={driveConnected}
                  isOnline={isOnline}
                  onConnectGoogle={handleOpenDriveConnect}
                />
              </Suspense>
            </div>
          )}

          {visitedSections.organizer && (
            <div className={section === 'organizer' ? 'flex-1 flex flex-col min-h-0 min-w-0 w-full max-w-full' : 'hidden'}>
              <Suspense fallback={<ToolFallback />}>
                <PdfOrganizer
                  documents={documents}
                  activeDoc={activeDoc}
                  activeBytes={activeBytes}
                  onSelectDoc={(docItem) => loadDocumentAndOpen(docItem, 'organizer')}
                  onSaveNewPdf={async (bytes, title, sourceType) => {
                    const created = await createAndStorePdfDocument(bytes, title, sourceType);
                    setActiveDoc(created);
                    setActiveBytes(bytes);
                    setActiveAnnotations([]);
                    notifyDonationTaskCompleted(`Creating "${created.title}"`);
                  }}
                  onUpdateExistingPdf={handleUpdateExistingPdfBytes}
                  onUploadFiles={handleUploadFiles}
                />
              </Suspense>
            </div>
          )}

          {visitedSections.tools && (
            <div className={section === 'tools' ? 'flex-1 flex flex-col min-h-0 min-w-0 w-full max-w-full' : 'hidden'}>
              <Suspense fallback={<ToolFallback />}>
                <PdfToolsSuite
                  documents={documents}
                  activeDoc={activeDoc}
                  activeBytes={activeBytes}
                  initialToolId={activeToolId}
                  onSelectedToolChange={handleSelectedToolChange}
                  onSelectDoc={(docItem) => loadDocumentAndOpen(docItem, 'tools')}
                  onUploadFiles={handleUploadFiles}
                  onFormsFocusModeChange={setFormsFocusMode}
                  onSaveNewPdf={async (bytes, title, sourceType) => {
                    const created = await createAndStorePdfDocument(bytes, title, sourceType);
                    setActiveDoc(created);
                    setActiveBytes(bytes);
                    setActiveAnnotations([]);
                    notifyDonationTaskCompleted(`Saving "${created.title}"`);
                  }}
                />
              </Suspense>
            </div>
          )}

          {visitedSections.exam && (
            <div className={section === 'exam' ? 'flex-1 flex flex-col min-h-0 min-w-0 w-full max-w-full overflow-y-auto bg-[#EFF3F8] dark:bg-[#0B1120]' : 'hidden'}>
              <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--line)]">
                  <div>
                    <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-indigo-700 dark:text-indigo-400">
                      EXAM WORLD · Core Proctored Examination Suite
                    </p>
                    <h1 className="font-display text-xl sm:text-2xl font-medium text-[#0F172A] dark:text-[#EDF2F7] mt-0.5">
                      Online Proctored Examinations &amp; Evaluation Portal
                    </h1>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      Create shared-link exams from scratch or convert any Fillable PDF, Word (.docx), Excel (.xlsx), or OMR sheet directly into a webcam-proctored online test with print-ready highlighted score PDFs.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => navigateFeature('omr-sheet-generator')}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-600 hover:text-blue-700 transition-colors whitespace-nowrap"
                    >
                      Open OMR World →
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateFeature('pdf-form')}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-600 hover:text-blue-700 transition-colors whitespace-nowrap"
                    >
                      Build Fillable PDF →
                    </button>
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-6 shadow-xs">
                  <Suspense fallback={<ToolFallback />}>
                    <ProctoredExamStudio
                      prefill={examStudioPrefill}
                      onOpenExamRoute={openProctoredExamRoom}
                    />
                  </Suspense>
                </div>
              </div>
            </div>
          )}

          {visitedSections['ai-studio'] && (
            <div className={section === 'ai-studio' ? 'flex-1 flex flex-col min-h-0 min-w-0 w-full max-w-full' : 'hidden'}>
              <Suspense fallback={<ToolFallback />}>
                <AiStudio
                  documents={documents}
                  activeDoc={activeDoc}
                  activeBytes={activeBytes}
                  initialMode={aiStudioMode}
                  onSelectDoc={(docItem) => loadDocumentAndOpen(docItem, 'ai-studio')}
                  onUploadFiles={handleUploadFiles}
                  onUpdateOcrAndSummary={handleUpdateOcrAndSummary}
                  userEmail={user?.email || null}
                  googleConnected={driveConnected}
                  isOnline={isOnline}
                  onConnectGoogle={handleOpenDriveConnect}
                />
              </Suspense>
            </div>
          )}

          {section === 'downloads' && (
            <div className="flex-1 flex flex-col min-h-0 min-w-0 w-full max-w-full">
              <Suspense fallback={<ToolFallback />}>
                <DownloadsPage
                  isOwner={isOwner}
                  userEmail={user?.email || null}
                  onBackToLibrary={() => navigateSection('library')}
                  onOpenReaderMode={enterReaderMode}
                  onConnectDrive={handleOpenDriveConnect}
                  onNavigateLegal={navigateLegal}
                  onOpenDemo={() => setShowDemoModal(true)}
                />
              </Suspense>
            </div>
          )}

          {(section === 'organizer' || (section === 'tools' && !formsFocusMode) || section === 'ai-studio') && (
            <GoogleAdSlot
              placement="tool"
              isOnline={isOnline}
              isOwner={isOwner}
              className="shrink-0 rounded-none border-x-0 border-b-0 border-t border-slate-200 px-4 sm:px-6"
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className={`${
          section === 'tools' && formsFocusMode ? 'hidden' : 'lg:hidden grid'
        } h-16 bg-[#FFFFFF] dark:bg-[#111827] border-t border-[var(--line)] grid-cols-7 shrink-0`}
      >
        {navItems.map((item) => {
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-no-3d
              onClick={() => navigateSection(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors border-t-2 ${
                active
                  ? 'border-[#1D4ED8] text-[#1D4ED8] bg-[#EDF2F7] dark:border-[#60A5FA] dark:text-[#60A5FA] dark:bg-[#0F172A]'
                  : 'border-transparent text-[#334155] hover:text-[#0F172A] dark:text-[#CBD5E1] dark:hover:text-[#EDF2F7]'
              }`}
            >
              <Cartoon3DIcon name={item.cartoonIcon} size="xs" animate={active} />
              <span className="truncate max-w-full px-1">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>

      <BackgroundTaskFloatingDock
        activeSection={section}
        onNavigateSection={navigateSection}
      />

      <OfflineIndicator />

      {toast && (
        <div className="fixed bottom-16 lg:bottom-5 right-5 z-50 px-4 py-2.5 bg-[#0F172A] dark:bg-[#FFFFFF] text-[#EDF2F7] dark:text-[#0F172A] text-xs font-medium shadow-xl border border-[#1D4ED8] dark:border-[#0F172A]">
          {toast}
        </div>
      )}

      {showSyncModal && (
        <Suspense fallback={null}>
          <DeviceSyncModal
            open={showSyncModal}
            onClose={() => setShowSyncModal(false)}
            user={user}
            driveConnected={driveConnected}
            devices={devices}
            currentDeviceId={currentDeviceId}
            isOnline={isOnline}
            syncing={syncing}
            keepLoggedIn={keepLoggedIn}
            onToggleKeepLoggedIn={handleToggleKeepLoggedIn}
            onSignIn={() => void executeGoogleDriveSignIn(false)}
            onSyncNow={handleSyncNow}
            onRemoveDevice={handleRemoveDevice}
          />
        </Suspense>
      )}

      {isOwner && showTrafficModal && (
        <Suspense fallback={null}>
          <AdminTrafficModal
            open={showTrafficModal}
            onClose={() => setShowTrafficModal(false)}
            accountEmail={user?.email || null}
          />
        </Suspense>
      )}

      {showDonateModal && !isAirGapDesktop && (
        <Suspense fallback={null}>
          <SupportDonateModal
            open={showDonateModal}
            onClose={() => setShowDonateModal(false)}
            defaultEmail={user?.email || null}
            defaultName={user?.displayName || null}
            promptReason={donatePromptReason}
            taskLabel={donateTaskLabel}
          />
        </Suspense>
      )}

      {showDemoModal && !isAirGapDesktop && (
        <Suspense fallback={null}>
          <DemoVideoModal
            open={showDemoModal}
            onClose={() => setShowDemoModal(false)}
            onNavigateSection={(target) => {
              if (target === 'ai-studio') setAiStudioMode('ocr-office');
              setShowDemoModal(false);
              navigateSection(target);
            }}
          />
        </Suspense>
      )}

      <ConfirmActionModal
        request={pendingConfirm?.request || null}
        busy={syncing}
        onConfirm={() => resolveConfirmation(true)}
        onCancel={() => resolveConfirmation(false)}
      />

      <DriveConnectModal
        open={showDriveConnectModal}
        isReconnect={Boolean(user)}
        accountEmail={user?.email || null}
        keepLoggedIn={keepLoggedIn}
        busy={signingIn}
        onToggleKeepLoggedIn={handleToggleKeepLoggedIn}
        onContinue={(forceChooser) => void executeGoogleDriveSignIn(Boolean(forceChooser))}
        onClose={() => setShowDriveConnectModal(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DocFlowShell />
    </ErrorBoundary>
  );
}
