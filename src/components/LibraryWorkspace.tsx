import React, { useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Camera,
  Cloud,
  CloudOff,
  Download,
  ExternalLink,
  FilePlus2,
  FileText,
  Folder,
  FolderPlus,
  HardDrive,
  Layers,
  Link2,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import type { DocFlowDocument, DocFlowFolder, WorkspaceSection } from '../types/docflow';
import type { LegalPageKind } from './LegalPages';
import { GoogleSignInButton } from './GoogleSignInButton';
import { GoogleAdSlot } from './GoogleAdSlot';

interface LibraryWorkspaceProps {
  documents: DocFlowDocument[];
  folders: DocFlowFolder[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  isOnline: boolean;
  isSignedIn: boolean;
  isOwner: boolean;
  driveConnected: boolean;
  driveFolderUrl: string | null;
  hasPendingMetadataSync: boolean;
  syncing: boolean;
  onConnectDrive: () => void;
  onSyncNow: () => void;
  onUploadFiles: (files: FileList | File[]) => void;
  onImportUrl: (url: string, title?: string) => Promise<void>;
  onCreateBlankPdf: () => Promise<void>;
  onOpenDocument: (doc: DocFlowDocument) => void;
  onOpenInTool: (doc: DocFlowDocument, section: 'viewer' | 'organizer' | 'ai-studio') => void;
  onToggleStar: (doc: DocFlowDocument) => void;
  onMoveToFolder: (doc: DocFlowDocument, folderId: string) => void;
  onDeleteDocument: (doc: DocFlowDocument) => void;
  onDownloadDocument: (doc: DocFlowDocument) => void;
  onCreateFolder: (name: string, color: string) => void;
  onDeleteFolder: (folder: DocFlowFolder) => void;
  onOpenScanner: () => void;
  onNavigateSection: (section: WorkspaceSection) => void;
  onNavigateLegal: (target: LegalPageKind) => void;
}

interface ToolCardDef {
  index: string;
  section: WorkspaceSection;
  href: string;
  title: string;
  shortLabel: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  cardBg: string;
  borderHover: string;
  iconBoxClass: string;
  linkColor: string;
  accentHex: string;
  softHex: string;
}

const PDF_TOOL_CARDS: ToolCardDef[] = [
  {
    index: '01',
    section: 'viewer',
    href: '/editor',
    title: 'PDF Viewer & Editor',
    shortLabel: 'Edit & Sign',
    description:
      'Read multi-page PDFs smoothly, edit existing text in-place, highlight, whiteout, draw freehand, stamp, and place electronic signatures.',
    icon: BookOpen,
    cardBg: 'from-blue-50/70 via-white to-white',
    borderHover: 'hover:border-blue-300',
    iconBoxClass: 'bg-blue-600 text-white shadow-xs',
    linkColor: 'text-blue-600',
    accentHex: '#2563EB',
    softHex: '#DBEAFE',
  },
  {
    index: '02',
    section: 'scanner',
    href: '/scanner',
    title: 'Live Camera Scanner',
    shortLabel: 'Scan Camera',
    description:
      'Capture pages from a laptop webcam or phone camera, adjust 4 document corners, apply Flat Paper or B&W Ink filters, and save crisp A4 PDFs.',
    icon: Camera,
    cardBg: 'from-emerald-50/70 via-white to-white',
    borderHover: 'hover:border-emerald-300',
    iconBoxClass: 'bg-emerald-600 text-white shadow-xs',
    linkColor: 'text-emerald-700',
    accentHex: '#059669',
    softHex: '#D1FAE5',
  },
  {
    index: '03',
    section: 'organizer',
    href: '/organize',
    title: 'Organize & Compress',
    shortLabel: 'Merge & Split',
    description:
      'Merge multiple PDFs into one file, split custom page ranges, reorder or rotate individual pages, and compress large files locally.',
    icon: Layers,
    cardBg: 'from-rose-50/70 via-white to-white',
    borderHover: 'hover:border-rose-300',
    iconBoxClass: 'bg-rose-600 text-white shadow-xs',
    linkColor: 'text-rose-700',
    accentHex: '#E11D48',
    softHex: '#FFE4E6',
  },
  {
    index: '04',
    section: 'ai-studio',
    href: '/convert',
    title: 'Offline OCR & Converter',
    shortLabel: 'OCR & Convert',
    description:
      'Extract searchable text from scanned documents using on-device OCR and export editable Word (.docx), Excel (.xlsx), and PowerPoint (.pptx) files.',
    icon: Sparkles,
    cardBg: 'from-amber-50/70 via-white to-white',
    borderHover: 'hover:border-amber-300',
    iconBoxClass: 'bg-amber-500 text-white shadow-xs',
    linkColor: 'text-amber-700',
    accentHex: '#D97706',
    softHex: '#FEF3C7',
  },
];

const DOCFLOW_FAQS: Array<{ question: string; answer: string }> = [
  {
    question: 'Is DocFlow PDF free to use?',
    answer:
      'Yes. DocFlow PDF is free to use in your browser with no account required for viewing, editing, signing, scanning, organizing, OCR, and converting PDF files.',
  },
  {
    question: 'Are my PDF files uploaded to a third-party server?',
    answer:
      'No. PDF viewing, editing, signing, camera scanning, compression, offline OCR, and Office conversions run locally inside your browser and cache on your device. If you choose to sign in with Google, files sync directly to your own Google Drive DocFlow folder.',
  },
  {
    question: 'Can I use DocFlow PDF offline on Windows, Linux, or mobile?',
    answer:
      'Yes. DocFlow PDF is an installable Progressive Web App (PWA). Once opened or installed, your PDF viewer, editor, scanner, organizer, offline OCR, and local library continue working without an internet connection.',
  },
  {
    question: 'How does the live camera PDF scanner work on laptops and phones?',
    answer:
      'Open the Scanner tab and click Open Live Camera to stream directly from your laptop webcam or mobile camera in vertical portrait mode. Capture one or more pages, adjust the 4 document corners, rotate 90°, apply Flat Paper or B&W Ink filters, and save a multi-page A4 PDF.',
  },
  {
    question: 'Which formats can DocFlow convert PDFs into?',
    answer:
      "DocFlow's OCR & Convert tool extracts searchable text locally and exports PDFs to editable Word (.docx), Excel (.xlsx), and PowerPoint (.pptx) files directly in your browser.",
  },
];

function ToolCardMiniGraphic({ section }: { section: WorkspaceSection }) {
  if (section === 'viewer') {
    return (
      <svg viewBox="0 0 180 72" fill="none" className="w-full h-16" aria-hidden="true">
        <rect x="8" y="6" width="164" height="60" rx="10" fill="#EFF6FF" stroke="#BFDBFE" />
        <rect x="20" y="16" width="76" height="40" rx="6" fill="#FFFFFF" stroke="#93C5FD" />
        <rect x="28" y="24" width="42" height="5" rx="2.5" fill="#2563EB" />
        <rect x="28" y="33" width="58" height="4" rx="2" fill="#CBD5E1" />
        <rect x="28" y="41" width="48" height="4" rx="2" fill="#FEF08A" />
        <path
          d="M112 44C120 34 128 36 135 42C142 47 151 35 160 32"
          stroke="#4F46E5"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <circle cx="159" cy="24" r="6" fill="#E11D48" />
        <path d="M156 24L158.2 26.2L162 22.2" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (section === 'scanner') {
    return (
      <svg viewBox="0 0 180 72" fill="none" className="w-full h-16" aria-hidden="true">
        <rect x="8" y="6" width="164" height="60" rx="10" fill="#ECFDF5" stroke="#A7F3D0" />
        <rect x="64" y="11" width="52" height="50" rx="8" fill="#0F172A" />
        <rect x="70" y="17" width="40" height="38" rx="4" fill="#FFFFFF" />
        <path d="M73 25V20H78M102 20H107V25M73 47V52H78M102 52H107V47" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="77" y="29" width="26" height="3.5" rx="1.75" fill="#64748B" />
        <rect x="77" y="36" width="18" height="3.5" rx="1.75" fill="#94A3B8" />
        <rect x="72" y="33" width="36" height="2" fill="#34D399" />
      </svg>
    );
  }
  if (section === 'organizer') {
    return (
      <svg viewBox="0 0 180 72" fill="none" className="w-full h-16" aria-hidden="true">
        <rect x="8" y="6" width="164" height="60" rx="10" fill="#FFF1F2" stroke="#FECDD3" />
        <rect x="26" y="16" width="34" height="40" rx="6" fill="#FFFFFF" stroke="#FDA4AF" />
        <rect x="73" y="13" width="34" height="46" rx="6" fill="#FFFFFF" stroke="#E11D48" strokeWidth="1.6" />
        <rect x="120" y="16" width="34" height="40" rx="6" fill="#FFFFFF" stroke="#FDA4AF" />
        <rect x="33" y="25" width="20" height="4" rx="2" fill="#FDA4AF" />
        <rect x="80" y="23" width="20" height="4" rx="2" fill="#E11D48" />
        <rect x="127" y="25" width="20" height="4" rx="2" fill="#FDA4AF" />
        <path d="M62 36H70M109 36H117" stroke="#E11D48" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 180 72" fill="none" className="w-full h-16" aria-hidden="true">
      <rect x="8" y="6" width="164" height="60" rx="10" fill="#FFFBEB" stroke="#FDE68A" />
      <rect x="22" y="16" width="40" height="40" rx="7" fill="#FFFFFF" stroke="#F59E0B" />
      <rect x="29" y="24" width="26" height="4" rx="2" fill="#F59E0B" />
      <rect x="29" y="32" width="20" height="3.5" rx="1.75" fill="#94A3B8" />
      <rect x="29" y="39" width="24" height="3.5" rx="1.75" fill="#CBD5E1" />
      <path d="M70 36H86" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="94" y="18" width="22" height="36" rx="5" fill="#2563EB" />
      <rect x="120" y="18" width="22" height="36" rx="5" fill="#059669" />
      <rect x="146" y="18" width="18" height="36" rx="5" fill="#E11D48" />
      <text x="105" y="40" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="700">W</text>
      <text x="131" y="40" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="700">X</text>
      <text x="155" y="40" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="700">P</text>
    </svg>
  );
}

function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(i > 1 ? 1 : 0)} ${sizes[i]}`;
}

export const LibraryWorkspace: React.FC<LibraryWorkspaceProps> = ({
  documents,
  folders,
  searchQuery,
  onSearchChange,
  searchInputRef,
  isOnline,
  isSignedIn,
  isOwner,
  driveConnected,
  driveFolderUrl,
  hasPendingMetadataSync,
  syncing,
  onConnectDrive,
  onSyncNow,
  onUploadFiles,
  onImportUrl,
  onCreateBlankPdf,
  onOpenDocument,
  onOpenInTool,
  onToggleStar,
  onMoveToFolder,
  onDeleteDocument,
  onDownloadDocument,
  onCreateFolder,
  onDeleteFolder,
  onOpenScanner,
  onNavigateSection,
  onNavigateLegal,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'starred' | 'offline' | string>('all');
  const [dragActive, setDragActive] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [urlTitle, setUrlTitle] = useState('');
  const [showUrlModal, setShowUrlModal] = useState(false);
  const [importingUrl, setImportingUrl] = useState(false);
  const [urlError, setUrlError] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [zipError, setZipError] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isStaticPublicHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'docflowpdf.online' ||
      window.location.hostname === 'www.docflowpdf.online' ||
      window.location.hostname.endsWith('.web.app') ||
      window.location.hostname.endsWith('.firebaseapp.com'));
  const showHostingZipButton = isOwner && !isStaticPublicHost;

  const handleDownloadHostingZip = async () => {
    setDownloadingZip(true);
    setZipError('');
    try {
      const resp = await fetch(`/api/download-hosting-zip?t=${Date.now()}`, {
        cache: 'no-store',
        credentials: 'include',
      });
      if (!resp.ok) {
        throw new Error(`Download failed (HTTP ${resp.status}).`);
      }
      const buf = await resp.arrayBuffer();
      const bytes = new Uint8Array(buf);
      if (bytes.byteLength < 22 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
        const ct = resp.headers.get('content-type') || 'unknown';
        throw new Error(
          `Received ${ct} from ${window.location.hostname} instead of a ZIP. Open the AI Studio preview tab (not docflowpdf.online) and click Download Hosting ZIP there.`,
        );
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
        throw new Error('Downloaded ZIP was incomplete. Please try again.');
      }
      const { triggerDownload } = await import('../lib/pdfEngine');
      triggerDownload(bytes, 'docflow-firebase-hosting.zip', 'application/zip');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to download hosting ZIP.';
      setZipError(msg);
      console.error('Hosting ZIP download error:', err);
    } finally {
      setDownloadingZip(false);
    }
  };

  const filteredDocs = documents.filter((d) => {
    if (filterMode === 'starred' && !d.starred) return false;
    if (filterMode === 'offline' && !d.cachedOffline) return false;
    if (
      filterMode !== 'all' &&
      filterMode !== 'starred' &&
      filterMode !== 'offline' &&
      d.folderId !== filterMode
    ) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        d.title.toLowerCase().includes(q) ||
        (d.ocrText && d.ocrText.toLowerCase().includes(q)) ||
        (d.summary && d.summary.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUploadFiles(e.dataTransfer.files);
    }
  };

  const handleUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setUrlError('');
    setImportingUrl(true);
    try {
      await onImportUrl(urlInput.trim(), urlTitle.trim() || undefined);
      setUrlInput('');
      setUrlTitle('');
      setShowUrlModal(false);
    } catch (err) {
      setUrlError(err instanceof Error ? err.message : 'Unable to import PDF from URL.');
    } finally {
      setImportingUrl(false);
    }
  };

  const handleCreateFolderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    onCreateFolder(trimmed, '#2563EB');
    setNewFolderName('');
    setShowNewFolder(false);
  };

  return (
    <div
      className="flex-1 flex flex-col min-h-0 bg-slate-50 overflow-y-auto"
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragActive(false);
      }}
      onDrop={handleDrop}
    >
      <div className="flex-1 flex flex-col px-4 sm:px-6 lg:px-10 py-6 lg:py-8 gap-7 max-w-[1440px] w-full mx-auto">
        {/* Search & Quick Action Toolbar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex-1 max-w-xl space-y-2">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search PDFs, OCR text, or summaries (Ctrl+F)..."
                aria-label="Search PDF library"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-all"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 pl-1">
              {isOnline ? (
                <Cloud
                  className={`w-3.5 h-3.5 shrink-0 ${
                    driveConnected ? 'text-emerald-600' : 'text-blue-600'
                  }`}
                />
              ) : (
                <CloudOff className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              )}
              <span>
                {!isOnline
                  ? 'Offline mode · Local device cache active'
                  : driveConnected
                    ? 'Synced with Google Drive (My Drive/DocFlow)'
                    : isSignedIn
                      ? 'Reconnect Google Drive to sync across devices'
                      : 'Stored locally on device · Optional Google Drive sync'}
              </span>
              {driveConnected && isOnline && (
                <button
                  type="button"
                  onClick={onSyncNow}
                  disabled={syncing}
                  className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 hover:underline font-semibold ml-1"
                >
                  <RefreshCw className={`w-3 h-3 ${syncing ? 'animate-spin' : ''}`} />
                  {hasPendingMetadataSync ? 'Save to Drive' : 'Sync now'}
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="application/pdf,image/*"
              aria-label="Upload PDF or image files"
              onChange={(e) => {
                if (e.target.files?.length) {
                  onUploadFiles(e.target.files);
                  e.target.value = '';
                }
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-xs transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload PDF / Image
            </button>
            <button
              type="button"
              onClick={onOpenScanner}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0"
            >
              <Camera className="w-3.5 h-3.5" />
              Scan Photo
            </button>
            <button
              type="button"
              onClick={onCreateBlankPdf}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 transition-colors whitespace-nowrap shrink-0"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              Blank PDF
            </button>
            <button
              type="button"
              onClick={() => setShowUrlModal(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-blue-300 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Link2 className="w-3.5 h-3.5 text-blue-600" />
              Import URL
            </button>
            {driveFolderUrl ? (
              <a
                href={driveFolderUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open your DocFlow folder in Google Drive"
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-blue-300 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                <HardDrive className="w-3.5 h-3.5 text-emerald-600" />
                Open Drive
                <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <button
                type="button"
                onClick={onConnectDrive}
                disabled={!isOnline}
                title="Connect Google Drive to open your DocFlow folder"
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-blue-300 hover:text-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                <HardDrive className="w-3.5 h-3.5 text-slate-500" />
                Drive Folder
              </button>
            )}
          </div>
        </div>

        {/* Direct Drive Sync Card */}
        {isOnline && !driveConnected && (
          <div className="rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 via-indigo-50/75 to-sky-50 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-2xs">
            <div className="flex items-start gap-4 max-w-2xl">
              <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Cloud className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900">
                  {isSignedIn ? 'Reconnect Direct Google Drive Sync' : 'Sync Directly with Your Google Drive'}
                </p>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Keep your PDFs, folders, and edits stored privately inside your personal Google Drive &ldquo;DocFlow&rdquo; folder so Web and Android always share the same files.
                </p>
              </div>
            </div>
            <GoogleSignInButton
              onClick={onConnectDrive}
              label={isSignedIn ? 'Reconnect Google Drive' : 'Sign in with Google'}
              compact
            />
          </div>
        )}

        {/* Filter & Folder Controls */}
        {(documents.length > 0 || folders.length > 0) && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                  filterMode === 'all'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                }`}
              >
                All Files ({documents.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('starred')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                  filterMode === 'starred'
                    ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-amber-300'
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${filterMode === 'starred' ? 'fill-white' : 'text-amber-500'}`} />
                Starred ({documents.filter((d) => d.starred).length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('offline')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                  filterMode === 'offline'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300'
                }`}
              >
                <HardDrive className={`w-3.5 h-3.5 ${filterMode === 'offline' ? 'text-white' : 'text-emerald-600'}`} />
                Offline ({documents.filter((d) => d.cachedOffline).length})
              </button>
              {folders.map((folder) => (
                <div key={folder.id} className="inline-flex items-center">
                  <button
                    type="button"
                    onClick={() => setFilterMode(folder.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                      filterMode === folder.id
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    <Folder className={`w-3.5 h-3.5 ${filterMode === folder.id ? 'text-white' : 'text-indigo-500'}`} />
                    {folder.name}
                  </button>
                  {filterMode === folder.id && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteFolder(folder);
                        setFilterMode('all');
                      }}
                      title="Delete folder"
                      aria-label={`Delete folder ${folder.name}`}
                      className="ml-1 p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {showNewFolder ? (
              <form onSubmit={handleCreateFolderSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Folder name..."
                  aria-label="New folder name"
                  autoFocus
                  className="px-3 py-1.5 rounded-xl text-xs bg-white border border-slate-300 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewFolder(false)}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setShowNewFolder(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-blue-300 hover:text-blue-700 whitespace-nowrap"
              >
                <FolderPlus className="w-3.5 h-3.5 text-blue-600" />
                New Folder
              </button>
            )}
          </div>
        )}

        {/* Drag-and-Drop Banner when dragging */}
        {dragActive && (
          <div className="rounded-2xl border-2 border-dashed border-blue-500 bg-blue-50/90 p-10 text-center">
            <Upload className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <p className="font-display text-base font-bold text-slate-900">
              Drop PDFs or photos here to open in DocFlow &amp; Google Drive
            </p>
          </div>
        )}

        {/* Document Grid or Colorful Illustrated SaaS Hero */}
        {filteredDocs.length === 0 ? (
          searchQuery ? (
            <div className="rounded-3xl bg-white border border-slate-200 p-10 text-center max-w-xl mx-auto my-6 shadow-xs space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                <Search className="w-6 h-6" />
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                No matching documents found
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Try searching with another keyword across file titles, OCR text, or summaries.
              </p>
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors"
              >
                Clear search
              </button>
            </div>
          ) : (
            <section
              aria-label="DocFlow PDF Workspace Overview"
              className="rounded-3xl bg-gradient-to-br from-blue-50/90 via-white to-indigo-50/75 border border-slate-200 p-6 sm:p-10 shadow-sm"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                {/* Left Column: Vibrant Copy + Primary CTAs + Color-Coded Quick Launchers */}
                <div className="lg:col-span-6 space-y-6">
                  <div className="space-y-3">
                    <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-blue-600">
                      Free Browser PDF Suite &middot; No Sign-Up Required
                    </p>
                    <h1 className="font-display text-3xl sm:text-4xl xl:text-[44px] font-extrabold leading-[1.08] tracking-tight text-slate-900">
                      Edit, Scan, Merge &amp; Convert PDFs{' '}
                      <span className="text-blue-600">in Seconds.</span>
                    </h1>
                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                      Drop any PDF or photo right into your browser to sign forms, erase or edit text, scan paper receipts in vertical portrait mode, merge pages, or convert to Word, Excel, and PowerPoint.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-sm transition-colors whitespace-nowrap"
                    >
                      <Upload className="w-4 h-4" />
                      Upload PDF or Photo
                    </button>
                    <button
                      type="button"
                      onClick={onOpenScanner}
                      className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm transition-colors whitespace-nowrap"
                    >
                      <Camera className="w-4 h-4" />
                      Scan with Camera
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowUrlModal(true)}
                      className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:border-blue-300 hover:text-blue-700 transition-colors whitespace-nowrap"
                    >
                      <Link2 className="w-4 h-4 text-blue-600" />
                      Import URL
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                    {PDF_TOOL_CARDS.map((tool) => {
                      const Icon = tool.icon;
                      return (
                        <button
                          key={tool.section}
                          type="button"
                          onClick={() => onNavigateSection(tool.section)}
                          className={`group text-left p-3 rounded-2xl bg-white border border-slate-200 ${tool.borderHover} hover:shadow-xs transition-all flex flex-col gap-2`}
                        >
                          <span
                            className={`w-8 h-8 rounded-xl flex items-center justify-center ${tool.iconBoxClass}`}
                          >
                            <Icon className="w-4 h-4" />
                          </span>
                          <span className="text-xs font-bold text-slate-900 group-hover:text-blue-700 leading-tight">
                            {tool.shortLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Right Column: Custom Colorful PDF Workspace Illustration */}
                <div className="lg:col-span-6">
                  <div className="relative rounded-2xl bg-gradient-to-tr from-blue-100/70 via-white to-indigo-100/70 p-2 sm:p-3 border border-blue-200/70 shadow-md">
                    {!heroImgFailed ? (
                      <img
                        src="/assets/hero-workspace.webp"
                        alt="Colorful PDF workspace illustration showing editor, camera scanner, merge, and Office export tools"
                        width={880}
                        height={660}
                        onError={() => setHeroImgFailed(true)}
                        className="w-full h-auto rounded-xl object-cover shadow-xs"
                      />
                    ) : (
                      <div className="aspect-[4/3] rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-sky-500 p-8 flex flex-col items-center justify-center text-white gap-4">
                        <FileText className="w-16 h-16 text-white/90" />
                        <p className="font-display text-xl font-bold text-center">
                          DocFlow A-to-Z PDF Studio
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )
        ) : (
          <div className="space-y-4">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Your PDF Library ({filteredDocs.length})
            </h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredDocs.map((docItem) => {
                const folderName = folders.find((f) => f.id === docItem.folderId)?.name;
                return (
                  <div
                    key={docItem.id}
                    className="rounded-2xl bg-white border border-slate-200 overflow-hidden flex flex-col shadow-xs hover:border-blue-300 hover:shadow-md transition-all"
                  >
                    {/* Thumbnail Preview (non-nested interactive siblings) */}
                    <div className="h-44 bg-gradient-to-b from-slate-100 to-slate-50 border-b border-slate-100 relative overflow-hidden">
                      <button
                        type="button"
                        onClick={() => onOpenDocument(docItem)}
                        aria-label={`Open ${docItem.title}`}
                        className="w-full h-full flex items-center justify-center group cursor-pointer"
                      >
                        {docItem.thumbnailDataUrl ? (
                          <img
                            src={docItem.thumbnailDataUrl}
                            alt={docItem.title}
                            className="h-full w-full object-contain p-2.5 transition-transform duration-200 group-hover:scale-[1.02]"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center">
                            <FileText className="w-7 h-7 text-rose-600" />
                          </div>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleStar(docItem)}
                        title={docItem.starred ? 'Unstar' : 'Star favorite'}
                        aria-label={docItem.starred ? `Remove star from ${docItem.title}` : `Star ${docItem.title}`}
                        className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-white/95 border border-slate-200 text-slate-400 hover:text-amber-500 shadow-xs transition-colors"
                      >
                        <Star className={`w-4 h-4 ${docItem.starred ? 'fill-amber-400 text-amber-500' : ''}`} />
                      </button>
                    </div>

                    {/* Info & Metadata */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenDocument(docItem)}
                          className="text-left font-display text-sm font-bold text-slate-900 hover:text-blue-600 line-clamp-1 block w-full"
                        >
                          {docItem.title}
                        </button>
                        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-slate-500 tabular-nums">
                          <span>{docItem.pageCount} {docItem.pageCount === 1 ? 'pg' : 'pgs'}</span>
                          <span aria-hidden="true">&middot;</span>
                          <span>{formatBytes(docItem.fileSize)}</span>
                          <span aria-hidden="true">&middot;</span>
                          <span>{docItem.cachedOffline ? 'Offline' : 'Drive'}</span>
                          {docItem.driveFileId && docItem.syncState === 'synced' && (
                            <>
                              <span aria-hidden="true">&middot;</span>
                              <span className="text-emerald-700 font-semibold">
                                {docItem.lastPlatform === 'android' ? 'Drive (Android)' : 'Drive'}
                              </span>
                            </>
                          )}
                          {docItem.syncState === 'syncing' && (
                            <>
                              <span aria-hidden="true">&middot;</span>
                              <span className="text-blue-600 font-semibold">Uploading...</span>
                            </>
                          )}
                          {docItem.syncState === 'pending' && (
                            <>
                              <span aria-hidden="true">&middot;</span>
                              <span className="text-amber-700 font-semibold">Pending</span>
                            </>
                          )}
                          {folderName && (
                            <>
                              <span aria-hidden="true">&middot;</span>
                              <span className="text-indigo-700 font-medium">{folderName}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Folder assignment & Color-coded Quick Tool Actions */}
                      <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                        <select
                          value={docItem.folderId}
                          onChange={(e) => onMoveToFolder(docItem, e.target.value)}
                          aria-label={`Move ${docItem.title} to folder`}
                          className="text-[11px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 max-w-[115px] truncate focus:outline-none focus:border-blue-500"
                        >
                          <option value="">No folder</option>
                          {folders.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.name}
                            </option>
                          ))}
                        </select>

                        <div className="flex items-center gap-0.5">
                          {docItem.driveWebViewLink && (
                            <a
                              href={docItem.driveWebViewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Open in Google Drive"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenInTool(docItem, 'organizer')}
                            title="Organize & Compress"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Wrench className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenInTool(docItem, 'ai-studio')}
                            title="Offline OCR & Office Export"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition-colors"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDownloadDocument(docItem)}
                            title="Download PDF"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteDocument(docItem)}
                            title="Delete document"
                            aria-label={`Delete ${docItem.title}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Colorful Illustrated Tool Suite & FAQ Section */}
        <section
          aria-labelledby="docflow-tools-heading"
          className="pt-8 border-t border-slate-200 space-y-10"
        >
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-blue-600 block mb-1">
                  Browser-Native PDF Suite
                </span>
                <h2
                  id="docflow-tools-heading"
                  className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900"
                >
                  All-in-One Free PDF Tools
                </h2>
              </div>
              <p className="text-xs font-medium text-slate-500">
                100% Local Processing &middot; Works Offline
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              {PDF_TOOL_CARDS.map((tool) => {
                const Icon = tool.icon;
                return (
                  <a
                    key={tool.section}
                    href={tool.href}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigateSection(tool.section);
                    }}
                    className={`group rounded-2xl bg-gradient-to-b ${tool.cardBg} border border-slate-200 ${tool.borderHover} p-5 flex flex-col justify-between gap-4 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all`}
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between">
                        <span
                          className={`w-10 h-10 rounded-xl flex items-center justify-center ${tool.iconBoxClass}`}
                        >
                          <Icon className="w-5 h-5" />
                        </span>
                        <span className="font-mono text-xs font-semibold text-slate-400">
                          {tool.index}
                        </span>
                      </div>

                      <ToolCardMiniGraphic section={tool.section} />

                      <h3 className="font-display text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                        {tool.title}
                      </h3>
                      <p className="text-xs leading-relaxed text-slate-600">
                        {tool.description}
                      </p>
                    </div>
                    <span className={`inline-flex items-center gap-1 text-xs font-bold ${tool.linkColor}`}>
                      Open Tool
                      <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </a>
                );
              })}
            </div>
          </div>

          <div
            aria-labelledby="docflow-faq-heading"
            className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-2xs"
          >
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-blue-600 block mb-1">
              Common Questions
            </span>
            <h2
              id="docflow-faq-heading"
              className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mb-6"
            >
              Frequently Asked Questions
            </h2>
            <dl className="divide-y divide-slate-200 border-t border-slate-200">
              {DOCFLOW_FAQS.map((item) => (
                <div
                  key={item.question}
                  className="py-5 grid grid-cols-1 lg:grid-cols-12 gap-2 lg:gap-8"
                >
                  <dt className="lg:col-span-5 font-display text-sm sm:text-base font-bold text-slate-900">
                    {item.question}
                  </dt>
                  <dd className="lg:col-span-7 text-sm text-slate-600 leading-relaxed">
                    {item.answer}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Policy-compliant Google AdSense Unit */}
        <GoogleAdSlot placement="library" isOnline={isOnline} isOwner={isOwner} />

        {/* Clean SaaS Footer */}
        <footer className="mt-auto pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>DocFlow PDF &copy; 2026 &middot; All processing stays local in your browser</span>
          <div className="flex flex-wrap items-center gap-5">
            {showHostingZipButton && (
              <button
                type="button"
                onClick={handleDownloadHostingZip}
                disabled={downloadingZip}
                className="inline-flex items-center gap-1.5 text-blue-600 font-semibold hover:underline disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                {downloadingZip ? 'Preparing ZIP...' : 'Download Hosting ZIP'}
              </button>
            )}
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigateLegal('privacy-policy');
              }}
              className="text-slate-600 hover:text-blue-600 hover:underline underline-offset-2"
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigateLegal('terms-and-conditions');
              }}
              className="text-slate-600 hover:text-blue-600 hover:underline underline-offset-2"
            >
              Terms &amp; Conditions
            </a>
          </div>
          {showHostingZipButton && zipError && (
            <p className="w-full text-right text-rose-700 text-xs">{zipError}</p>
          )}
        </footer>
      </div>

      {/* Public URL Import Modal */}
      {showUrlModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                Import PDF from Public URL
              </h3>
              <button
                type="button"
                onClick={() => setShowUrlModal(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900"
              >
                Close
              </button>
            </div>
            <form onSubmit={handleUrlSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Google Drive, Dropbox, or Direct PDF URL
                </label>
                <input
                  type="url"
                  required
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://drive.google.com/file/d/.../view"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 border border-slate-300 focus:outline-none focus:bg-white focus:border-blue-500"
                />
                <p className="text-xs text-slate-500 mt-1.5">
                  Ensure Google Drive or Dropbox sharing is set to &ldquo;Anyone with the link&rdquo;.
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Document Title (optional)
                </label>
                <input
                  type="text"
                  value={urlTitle}
                  onChange={(e) => setUrlTitle(e.target.value)}
                  placeholder="e.g., Q4 Financial Report"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 border border-slate-300 focus:outline-none focus:bg-white focus:border-blue-500"
                />
              </div>
              {urlError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {urlError}
                </div>
              )}
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUrlModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={importingUrl}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
                >
                  {importingUrl ? 'Importing...' : 'Import PDF'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
