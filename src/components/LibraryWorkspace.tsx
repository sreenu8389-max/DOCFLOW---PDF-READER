import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  Cloud,
  CloudOff,
  Copy,
  Download,
  ExternalLink,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderInput,
  FolderOpen,
  FolderPlus,
  HardDrive,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Link2,
  List,
  Minimize2,
  MoreVertical,
  Pencil,
  Presentation,
  RefreshCw,
  RotateCw,
  Scissors,
  Search,
  Share2,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import type { DocFlowDocument, DocFlowFolder, WorkspaceSection } from '../types/docflow';
import type { LegalPageKind } from './LegalPages';
import { GoogleAdSlot } from './GoogleAdSlot';
import { downloadLatestReaderAsset } from './DownloadReaderButton';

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
  onShareDocument: (doc: DocFlowDocument) => Promise<'shared' | 'modal'>;
  onDeleteDocument: (doc: DocFlowDocument) => void;
  onDownloadDocument: (doc: DocFlowDocument) => void;
  onCreateFolder: (name: string, color: string) => void;
  onDeleteFolder: (folder: DocFlowFolder) => void;
  onOpenScanner: () => void;
  onOpenPdfToImage: () => void;
  onNavigateSection: (section: WorkspaceSection) => void;
  onNavigateLegal: (target: LegalPageKind) => void;
}

const MY_PDFS_STORAGE_KEY = 'docflow_mypdfs_folder_name';
const FOLDER_VIEW_STORAGE_KEY = 'docflow_folder_view_mode_v1';

type FolderViewMode = 'list' | 'grid' | 'small' | 'medium' | 'large';

const FOLDER_VIEW_OPTIONS: Array<{
  id: FolderViewMode;
  label: string;
  shortLabel: string;
  title: string;
}> = [
  { id: 'list', label: 'List', shortLabel: 'List', title: 'List view' },
  { id: 'grid', label: 'Grid', shortLabel: 'Grid', title: 'Grid view' },
  { id: 'small', label: 'Small', shortLabel: 'S', title: 'Small icons view' },
  { id: 'medium', label: 'Medium', shortLabel: 'M', title: 'Medium icons view' },
  { id: 'large', label: 'Large', shortLabel: 'L', title: 'Large icons view' },
];

interface SubToolAction {
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  onAction?: 'pdf-to-image';
}

interface ToolGroupDef {
  section: WorkspaceSection;
  href: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBoxClass: string;
  hoverBorderClass: string;
  actionHoverClass: string;
  actions: SubToolAction[];
}

const PDF_TOOL_GROUPS: ToolGroupDef[] = [
  {
    section: 'viewer',
    href: '/editor',
    title: 'PDF Viewer & Editor',
    icon: BookOpen,
    iconBoxClass: 'bg-blue-600 text-white',
    hoverBorderClass: 'hover:border-blue-300',
    actionHoverClass: 'hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700',
    actions: [
      { label: 'Edit Text' },
      { label: 'Sign PDF' },
      { label: 'Highlight' },
      { label: 'Read Aloud' },
    ],
  },
  {
    section: 'scanner',
    href: '/scanner',
    title: 'Live Camera & Hardware Scanner',
    icon: Camera,
    iconBoxClass: 'bg-emerald-600 text-white',
    hoverBorderClass: 'hover:border-emerald-300',
    actionHoverClass: 'hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700',
    actions: [
      { label: 'Live Camera' },
      { label: 'USB & Wi-Fi Scanner' },
      { label: 'Auto Crop' },
      { label: 'B&W / Paper Filter' },
      { label: 'Save A4 PDF' },
    ],
  },
  {
    section: 'organizer',
    href: '/organize',
    title: 'Organise & Compress',
    icon: Layers,
    iconBoxClass: 'bg-rose-600 text-white',
    hoverBorderClass: 'hover:border-rose-300',
    actionHoverClass: 'hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700',
    actions: [
      { label: 'Merge', icon: Layers },
      { label: 'Split', icon: Scissors },
      { label: 'Re-order', icon: Wrench },
      { label: 'Rotate', icon: RotateCw },
      { label: 'Compress', icon: Minimize2 },
    ],
  },
  {
    section: 'ai-studio',
    href: '/convert',
    title: 'Offline OCR & Converter',
    icon: Sparkles,
    iconBoxClass: 'bg-amber-500 text-white',
    hoverBorderClass: 'hover:border-amber-300',
    actionHoverClass: 'hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800',
    actions: [
      { label: 'Extract Text', icon: FileText },
      { label: 'Convert to Word', icon: FileText },
      { label: 'Excel', icon: FileSpreadsheet },
      { label: 'PowerPoint', icon: Presentation },
      { label: 'High-Res Image (JPG, PNG, SVG)', icon: ImageIcon, onAction: 'pdf-to-image' },
    ],
  },
];

const DOCFLOW_FAQS: Array<{ question: string; answer: string }> = [
  {
    question: 'Is 123PDFWORLD free to use?',
    answer:
      'Yes. 123PDFWORLD is free to use in your browser with no account required for viewing, editing, signing, scanning, organizing, OCR, and converting PDF files.',
  },
  {
    question: 'Are my PDF files uploaded to a third-party server?',
    answer:
      'No. PDF viewing, editing, signing, camera scanning, compression, offline OCR, and Office conversions run locally inside your browser and cache on your device. If you choose to sign in with Google, files sync directly to your own Google Drive folder.',
  },
  {
    question: 'Can I use 123PDFWORLD offline on Windows, Linux, or Android?',
    answer:
      'Yes. 123PDFWORLD is available as an installable Progressive Web App (PWA) and standalone offline Reader apps for Windows, Linux, and Android so your PDF viewer, voice reader, highlighter, offline OCR, and signing tools work without internet.',
  },
  {
    question: 'How does the live camera PDF scanner work on laptops and phones?',
    answer:
      'Open the Scanner tab and click Open Live Camera to stream directly from your laptop webcam or mobile camera in vertical portrait mode. Capture one or more pages, adjust the 4 document corners, rotate 90°, apply Flat Paper or B&W Ink filters, and save a multi-page A4 PDF.',
  },
  {
    question: 'Which formats can 123PDFWORLD convert PDFs into?',
    answer:
      "123PDFWORLD's OCR & Convert tool extracts searchable text locally and exports PDFs to editable Word (.docx), Excel (.xlsx), PowerPoint (.pptx), and high-resolution images (JPG, PNG, WebP, and SVG up to 600 DPI) directly in your browser.",
  },
];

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
  onShareDocument,
  onDeleteDocument,
  onDownloadDocument,
  onCreateFolder,
  onDeleteFolder,
  onOpenScanner,
  onOpenPdfToImage,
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

  // Customizable primary Library folder ("MyPDFs" by default, persisted locally)
  const [myPdfsName, setMyPdfsName] = useState<string>(() => {
    if (typeof window === 'undefined') return 'MyPDFs';
    try {
      const saved = window.localStorage.getItem(MY_PDFS_STORAGE_KEY)?.trim();
      return saved || 'MyPDFs';
    } catch {
      return 'MyPDFs';
    }
  });
  const [editingMyPdfsName, setEditingMyPdfsName] = useState(false);
  const [draftMyPdfsName, setDraftMyPdfsName] = useState(myPdfsName);
  // Hide files in MyPDFs by default when loading the Library / Home page
  const [myPdfsOpen, setMyPdfsOpen] = useState(false);

  // Persisted folder view mode: List, Grid, Small icons, Medium icons, Large icons
  const [viewMode, setViewMode] = useState<FolderViewMode>(() => {
    if (typeof window === 'undefined') return 'grid';
    try {
      const saved = window.localStorage.getItem(FOLDER_VIEW_STORAGE_KEY);
      if (
        saved === 'list' ||
        saved === 'grid' ||
        saved === 'small' ||
        saved === 'medium' ||
        saved === 'large'
      ) {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'grid';
  });

  const handleSelectViewMode = (mode: FolderViewMode) => {
    setViewMode(mode);
    setOpenMenuDocId(null);
    try {
      window.localStorage.setItem(FOLDER_VIEW_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
  };

  // Per-file three-dots menu + Move to Folder & Share modals
  const [openMenuDocId, setOpenMenuDocId] = useState<string | null>(null);
  const [moveModalDoc, setMoveModalDoc] = useState<DocFlowDocument | null>(null);
  const [moveNewFolderName, setMoveNewFolderName] = useState('');
  const [shareModalDoc, setShareModalDoc] = useState<DocFlowDocument | null>(null);
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  // Collapsed FAQs section + per-question accordion state
  const [faqsOpen, setFaqsOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Auto-open MyPDFs folder only when actively searching
  useEffect(() => {
    if (searchQuery.trim()) {
      setMyPdfsOpen(true);
    }
  }, [searchQuery]);

  // Close open file action menu on outside click or Escape
  useEffect(() => {
    if (!openMenuDocId) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-file-menu-root]')) {
        setOpenMenuDocId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuDocId(null);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuDocId]);

  const handleTriggerShare = async (docItem: DocFlowDocument) => {
    setOpenMenuDocId(null);
    const result = await onShareDocument(docItem);
    if (result === 'modal') {
      setCopiedShareLink(false);
      setShareModalDoc(docItem);
    }
  };

  const handleCopyShareLink = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link);
      setCopiedShareLink(true);
      setTimeout(() => setCopiedShareLink(false), 2000);
    } catch {
      // Fallback ignored if clipboard is restricted
    }
  };

  const handleSaveMyPdfsName = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = draftMyPdfsName.trim() || 'MyPDFs';
    setMyPdfsName(cleaned);
    setDraftMyPdfsName(cleaned);
    setEditingMyPdfsName(false);
    try {
      window.localStorage.setItem(MY_PDFS_STORAGE_KEY, cleaned);
    } catch {
      // ignore storage errors
    }
  };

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
  const showHostingZipButton = isOwner && !isStaticPublicHost;
  const [downloadingChromeZip, setDownloadingChromeZip] = useState(false);
  const [downloadingStoreAssetsZip, setDownloadingStoreAssetsZip] = useState(false);

  const handleDownloadStoreAssetsZip = async () => {
    setDownloadingStoreAssetsZip(true);
    setZipError('');
    try {
      const resp = await fetch(`/api/download-store-assets-zip?t=${Date.now()}`, {
        cache: 'no-store',
        credentials: 'include',
      });
      if (!resp.ok) {
        throw new Error(`Download failed (HTTP ${resp.status}).`);
      }
      const buf = await resp.arrayBuffer();
      const bytes = new Uint8Array(buf);
      if (bytes.byteLength < 22 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
        throw new Error('Open the AI Studio preview tab and click Store Graphics ZIP there.');
      }
      const { triggerDownload } = await import('../lib/pdfEngine');
      triggerDownload(bytes, '123pdfworld-store-assets.zip', 'application/zip');
    } catch (err) {
      setZipError(err instanceof Error ? err.message : 'Failed to download Store Graphics ZIP.');
    } finally {
      setDownloadingStoreAssetsZip(false);
    }
  };

  const handleDownloadChromeExtZip = async () => {
    setDownloadingChromeZip(true);
    setZipError('');
    try {
      const ts = Date.now();
      const metaResp = await fetch(`/api/download-chrome-extension-zip/meta?t=${ts}`, {
        cache: 'no-store',
        credentials: 'include',
      });
      if (!metaResp.ok) {
        throw new Error(`Download metadata failed (HTTP ${metaResp.status}).`);
      }
      const metaCt = metaResp.headers.get('content-type') || '';
      if (!metaCt.includes('application/json')) {
        throw new Error('Open the AI Studio preview tab and click Chrome Extension ZIP there.');
      }
      const meta = (await metaResp.json()) as {
        size: number;
        chunks: number;
        filename?: string;
      };
      if (!meta || !Number.isFinite(meta.size) || meta.size < 22 || !Number.isFinite(meta.chunks) || meta.chunks < 1) {
        throw new Error('Invalid Chrome Extension bundle metadata.');
      }

      const bytes = new Uint8Array(meta.size);
      let offset = 0;
      for (let i = 0; i < meta.chunks; i++) {
        const partResp = await fetch(`/api/download-chrome-extension-zip/chunk/${i}?t=${ts}`, {
          cache: 'no-store',
          credentials: 'include',
        });
        if (!partResp.ok) {
          throw new Error(`Chunk ${i + 1}/${meta.chunks} failed (HTTP ${partResp.status}).`);
        }
        const partBuf = new Uint8Array(await partResp.arrayBuffer());
        if (offset + partBuf.byteLength > bytes.byteLength) {
          throw new Error('Chrome Extension bundle size changed during download. Please try again.');
        }
        bytes.set(partBuf, offset);
        offset += partBuf.byteLength;
      }

      if (offset !== meta.size || bytes.byteLength < 22 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
        throw new Error('Downloaded Chrome Extension ZIP was incomplete. Please try again.');
      }
      const { triggerDownload } = await import('../lib/pdfEngine');
      triggerDownload(bytes, meta.filename || '123pdfworld-chrome-extension.zip', 'application/zip');
    } catch (err) {
      setZipError(err instanceof Error ? err.message : 'Failed to download Chrome Extension ZIP.');
    } finally {
      setDownloadingChromeZip(false);
    }
  };

  const handleDownloadHostingZip = async () => {
    setDownloadingZip(true);
    setZipError('');
    try {
      const ts = Date.now();
      const metaResp = await fetch(`/api/download-hosting-zip/meta?t=${ts}`, {
        cache: 'no-store',
        credentials: 'include',
      });
      if (!metaResp.ok) {
        throw new Error(`Download metadata failed (HTTP ${metaResp.status}).`);
      }
      const metaCt = metaResp.headers.get('content-type') || '';
      if (!metaCt.includes('application/json')) {
        throw new Error(
          `Received ${metaCt || 'HTML'} from ${window.location.hostname} instead of bundle metadata. Open the AI Studio preview tab (not 123pdfworld.com) and click Download Hosting ZIP there.`,
        );
      }
      const meta = (await metaResp.json()) as {
        size: number;
        chunks: number;
        filename?: string;
      };
      if (!meta || !Number.isFinite(meta.size) || meta.size < 22 || !Number.isFinite(meta.chunks) || meta.chunks < 1) {
        throw new Error('Invalid hosting bundle metadata.');
      }

      const bytes = new Uint8Array(meta.size);
      let offset = 0;
      for (let i = 0; i < meta.chunks; i++) {
        const partResp = await fetch(`/api/download-hosting-zip/chunk/${i}?t=${ts}`, {
          cache: 'no-store',
          credentials: 'include',
        });
        if (!partResp.ok) {
          throw new Error(`Chunk ${i + 1}/${meta.chunks} failed (HTTP ${partResp.status}).`);
        }
        const partBuf = new Uint8Array(await partResp.arrayBuffer());
        if (offset + partBuf.byteLength > bytes.byteLength) {
          throw new Error('Hosting bundle size changed during download. Please try again.');
        }
        bytes.set(partBuf, offset);
        offset += partBuf.byteLength;
      }

      if (offset !== meta.size || bytes.byteLength < 22 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
        throw new Error('Downloaded ZIP was incomplete. Please try again.');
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
      triggerDownload(bytes, meta.filename || 'docflow-firebase-hosting.zip', 'application/zip');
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
      setMyPdfsOpen(true);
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
      setMyPdfsOpen(true);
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
    setMyPdfsOpen(true);
  };

  const starredCount = documents.filter((d) => d.starred).length;
  const offlineCount = documents.filter((d) => d.cachedOffline).length;

  const renderThreeDotsMenu = (
    docItem: DocFlowDocument,
    direction: 'up' | 'down' = 'up',
    compactButton = false,
  ) => {
    const menuOpen = openMenuDocId === docItem.id;
    return (
      <div className="relative" data-file-menu-root>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setOpenMenuDocId((prev) => (prev === docItem.id ? null : docItem.id));
          }}
          title="More options"
          aria-label={`More options for ${docItem.title}`}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          className={`${compactButton ? 'p-1' : 'p-1.5'} rounded-lg transition-colors ${
            menuOpen
              ? 'bg-slate-200 text-slate-900'
              : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <MoreVertical className={compactButton ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
        </button>

        {menuOpen && (
          <div
            role="menu"
            aria-label={`Actions for ${docItem.title}`}
            onClick={(e) => e.stopPropagation()}
            className={`absolute right-0 ${
              direction === 'up' ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
            } z-40 w-44 rounded-xl bg-white border border-slate-200 shadow-lg py-1.5 text-xs`}
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpenMenuDocId(null);
                setMoveNewFolderName('');
                setMoveModalDoc(docItem);
              }}
              className="w-full px-3 py-2 flex items-center gap-2.5 text-left font-medium text-slate-700 hover:bg-slate-50 hover:text-blue-700 transition-colors"
            >
              <FolderInput className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>Move to...</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => void handleTriggerShare(docItem)}
              className="w-full px-3 py-2 flex items-center gap-2.5 text-left font-medium text-slate-700 hover:bg-slate-50 hover:text-emerald-700 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Share</span>
            </button>
            <div className="my-1 border-t border-slate-100" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpenMenuDocId(null);
                onDeleteDocument(docItem);
              }}
              className="w-full px-3 py-2 flex items-center gap-2.5 text-left font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="flex-1 flex flex-col min-h-0 bg-slate-50/70 overflow-y-auto"
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragActive(false);
      }}
      onDrop={handleDrop}
    >
      <div className="flex-1 flex flex-col px-4 sm:px-6 lg:px-10 py-8 lg:py-10 gap-8 max-w-[1280px] w-full mx-auto">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          aria-label="Upload PDF or image files"
          onChange={(e) => {
            if (e.target.files?.length) {
              onUploadFiles(e.target.files);
              e.target.value = '';
            }
          }}
          className="hidden"
        />

        {/* Drag-and-Drop Banner when dragging */}
        {dragActive && (
          <div className="rounded-2xl border-2 border-dashed border-blue-500 bg-blue-50/90 p-8 text-center">
            <Upload className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <p className="font-display text-base font-bold text-slate-900">
              Drop PDFs or photos here to add to {myPdfsName}
            </p>
          </div>
        )}

        {/* Clean, Modern Centered Hero */}
        <section
          aria-label="123PDFWORLD Overview"
          className="text-center max-w-3xl mx-auto w-full space-y-5 pt-1"
        >
          <div className="space-y-2.5">
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 text-balance leading-[1.1]">
              Free Online PDF Tools
            </h1>
            <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto leading-relaxed">
              Edit, scan, organize, compress, run offline OCR, and convert PDFs privately in your browser.
            </p>
          </div>

          {/* Primary Action Strip */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-xs transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4" />
              Upload PDF / Image
            </button>
            <button
              type="button"
              onClick={onOpenScanner}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-800 bg-white border border-slate-200 hover:border-emerald-300 hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Camera className="w-4 h-4 text-emerald-600" />
              Scan Photo
            </button>
            <button
              type="button"
              onClick={onCreateBlankPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-800 bg-white border border-slate-200 hover:border-blue-300 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <FilePlus2 className="w-4 h-4 text-blue-600" />
              Blank PDF
            </button>
            <button
              type="button"
              onClick={() => setShowUrlModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-800 bg-white border border-slate-200 hover:border-blue-300 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Link2 className="w-4 h-4 text-blue-600" />
              Import URL
            </button>
            {driveFolderUrl ? (
              <a
                href={driveFolderUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open your folder in Google Drive"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-800 bg-white border border-slate-200 hover:border-emerald-300 hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0"
              >
                <HardDrive className="w-4 h-4 text-emerald-600" />
                Open Drive
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ) : (
              <button
                type="button"
                onClick={onConnectDrive}
                disabled={!isOnline}
                title="Connect Google Drive to sync across devices"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-800 bg-white border border-slate-200 hover:border-blue-300 hover:text-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                <HardDrive className="w-4 h-4 text-slate-500" />
                Connect Drive
              </button>
            )}
          </div>

          {/* Centered Search Bar + Unboxed Sync Info */}
          <div className="max-w-xl mx-auto w-full space-y-2 pt-1">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={`Search ${myPdfsName}, OCR text, or summaries (Ctrl+F)...`}
                aria-label="Search PDF library"
                className="w-full pl-11 pr-10 py-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-3 p-1 rounded-md text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500">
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
                    ? 'Synced with Google Drive'
                    : isSignedIn
                      ? 'Reconnect Google Drive to sync across devices'
                      : 'Local browser processing · Optional Google Drive sync'}
              </span>
              {driveConnected && isOnline && (
                <>
                  <span aria-hidden="true">&middot;</span>
                  <button
                    type="button"
                    onClick={onSyncNow}
                    disabled={syncing}
                    className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 hover:underline font-semibold"
                  >
                    <RefreshCw className={`w-3 h-3 ${syncing ? 'animate-spin' : ''}`} />
                    {hasPendingMetadataSync ? 'Save to Drive' : 'Sync now'}
                  </button>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Full-Sized, Zero-Waste PDF Tools Grid (No Descriptions) */}
        <section aria-labelledby="docflow-tools-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="docflow-tools-heading"
              className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900"
            >
              PDF Tools
            </h2>
            <span className="text-xs text-slate-500">100% Local Processing &middot; Works Offline</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PDF_TOOL_GROUPS.map((group) => {
              const GroupIcon = group.icon;
              return (
                <div
                  key={group.section}
                  className={`rounded-2xl bg-white border border-slate-200 ${group.hoverBorderClass} p-5 sm:p-6 shadow-2xs hover:shadow-sm transition-all flex flex-col gap-4`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <a
                      href={group.href}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigateSection(group.section);
                      }}
                      className="flex items-center gap-3 group min-w-0"
                    >
                      <span
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${group.iconBoxClass}`}
                      >
                        <GroupIcon className="w-5 h-5" />
                      </span>
                      <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                        {group.title}
                      </h3>
                    </a>
                    <button
                      type="button"
                      onClick={() => onNavigateSection(group.section)}
                      aria-label={`Open ${group.title}`}
                      className="p-2 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {group.actions.map((action) => {
                      const ActionIcon = action.icon;
                      return (
                        <button
                          key={action.label}
                          type="button"
                          onClick={() =>
                            action.onAction === 'pdf-to-image'
                              ? onOpenPdfToImage()
                              : onNavigateSection(group.section)
                          }
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 bg-slate-50 border border-slate-200 ${group.actionHoverClass} transition-colors whitespace-nowrap`}
                        >
                          {ActionIcon && <ActionIcon className="w-3.5 h-3.5 opacity-80" />}
                          {action.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Customizable MyPDFs Library Folder */}
        <section aria-labelledby="mypdfs-folder-heading" className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-visible">
          <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMyPdfsOpen((v) => !v)}
                aria-expanded={myPdfsOpen}
                aria-label={myPdfsOpen ? `Collapse ${myPdfsName} folder` : `Open ${myPdfsName} folder`}
                className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-100 flex items-center justify-center transition-colors shrink-0"
              >
                {myPdfsOpen ? <FolderOpen className="w-5 h-5" /> : <Folder className="w-5 h-5" />}
              </button>

              <div className="min-w-0">
                {editingMyPdfsName ? (
                  <form onSubmit={handleSaveMyPdfsName} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={draftMyPdfsName}
                      onChange={(e) => setDraftMyPdfsName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setDraftMyPdfsName(myPdfsName);
                          setEditingMyPdfsName(false);
                        }
                      }}
                      maxLength={40}
                      autoFocus
                      aria-label="Custom library folder name"
                      className="px-2.5 py-1 rounded-lg text-sm font-bold text-slate-900 bg-slate-50 border border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 w-44 sm:w-56"
                    />
                    <button
                      type="submit"
                      title="Save folder name"
                      className="p-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftMyPdfsName(myPdfsName);
                        setEditingMyPdfsName(false);
                      }}
                      title="Cancel rename"
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      id="mypdfs-folder-heading"
                      onClick={() => setMyPdfsOpen((v) => !v)}
                      className="font-display text-base sm:text-lg font-bold text-slate-900 hover:text-blue-600 transition-colors truncate"
                    >
                      {myPdfsName}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftMyPdfsName(myPdfsName);
                        setEditingMyPdfsName(true);
                      }}
                      title="Rename folder"
                      aria-label="Rename library folder"
                      className="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                  <span>
                    {documents.length} {documents.length === 1 ? 'file' : 'files'}
                  </span>
                  {starredCount > 0 && (
                    <>
                      <span aria-hidden="true">&middot;</span>
                      <span>{starredCount} starred</span>
                    </>
                  )}
                  {offlineCount > 0 && (
                    <>
                      <span aria-hidden="true">&middot;</span>
                      <span>{offlineCount} offline</span>
                    </>
                  )}
                  {folders.length > 0 && (
                    <>
                      <span aria-hidden="true">&middot;</span>
                      <span>
                        {folders.length} {folders.length === 1 ? 'subfolder' : 'subfolders'}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {showNewFolder ? (
                <form onSubmit={handleCreateFolderSubmit} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="Subfolder name..."
                    aria-label="New subfolder name"
                    autoFocus
                    className="px-3 py-1.5 rounded-lg text-xs bg-slate-50 border border-slate-300 focus:outline-none focus:border-blue-500 w-36 sm:w-44"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewFolder(false)}
                    className="px-2 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMyPdfsOpen(true);
                    setShowNewFolder(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 hover:border-blue-300 hover:text-blue-700 transition-colors whitespace-nowrap"
                >
                  <FolderPlus className="w-3.5 h-3.5 text-blue-600" />
                  New Subfolder
                </button>
              )}

              <button
                type="button"
                onClick={() => setMyPdfsOpen((v) => !v)}
                aria-expanded={myPdfsOpen}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors whitespace-nowrap"
              >
                <span>{myPdfsOpen ? 'Hide Files' : 'Open Folder'}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${myPdfsOpen ? 'rotate-180' : ''}`}
                />
              </button>
            </div>
          </div>

          {myPdfsOpen && (
            <div className="border-t border-slate-200 px-5 py-5 bg-slate-50/50 space-y-5">
              {/* Filter Tabs & View Mode Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(documents.length > 0 || folders.length > 0) && (
                    <>
                      <button
                        type="button"
                        onClick={() => setFilterMode('all')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          filterMode === 'all'
                            ? 'bg-slate-900 text-white'
                            : 'bg-white text-slate-700 border border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        All ({documents.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setFilterMode('starred')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          filterMode === 'starred'
                            ? 'bg-amber-500 text-white'
                            : 'bg-white text-slate-700 border border-slate-200 hover:border-amber-300'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${filterMode === 'starred' ? 'fill-white' : 'text-amber-500'}`} />
                        Starred ({starredCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setFilterMode('offline')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          filterMode === 'offline'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white text-slate-700 border border-slate-200 hover:border-emerald-300'
                        }`}
                      >
                        <HardDrive className={`w-3.5 h-3.5 ${filterMode === 'offline' ? 'text-white' : 'text-emerald-600'}`} />
                        Offline ({offlineCount})
                      </button>
                      {folders.map((folder) => (
                        <div key={folder.id} className="inline-flex items-center">
                          <button
                            type="button"
                            onClick={() => setFilterMode(folder.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                              filterMode === folder.id
                                ? 'bg-blue-600 text-white'
                                : 'bg-white text-slate-700 border border-slate-200 hover:border-blue-300'
                            }`}
                          >
                            <Folder className={`w-3.5 h-3.5 ${filterMode === folder.id ? 'text-white' : 'text-blue-500'}`} />
                            {folder.name}
                          </button>
                          {filterMode === folder.id && (
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteFolder(folder);
                                setFilterMode('all');
                              }}
                              title="Delete subfolder"
                              aria-label={`Delete subfolder ${folder.name}`}
                              className="ml-1 p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </>
                  )}
                </div>

                {/* Folder View Mode Switcher: List, Grid, Small, Medium, Large */}
                <div
                  role="group"
                  aria-label="Folder view layout"
                  className="inline-flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200 shadow-2xs"
                >
                  {FOLDER_VIEW_OPTIONS.map((opt) => {
                    const active = viewMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectViewMode(opt.id)}
                        title={opt.title}
                        aria-pressed={active}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-slate-900 text-white shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                        }`}
                      >
                        {opt.id === 'list' && <List className="w-3.5 h-3.5" />}
                        {opt.id === 'grid' && <LayoutGrid className="w-3.5 h-3.5" />}
                        <span className="hidden sm:inline">{opt.label}</span>
                        <span className="sm:hidden">{opt.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Folder Contents */}
              {filteredDocs.length === 0 ? (
                <div className="py-8 text-center space-y-3">
                  <FolderOpen className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-sm font-semibold text-slate-700">
                    {searchQuery
                      ? 'No matching PDFs found'
                      : `${myPdfsName} is empty`}
                  </p>
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => onSearchChange('')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
                    >
                      Clear search
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Upload PDF to {myPdfsName}
                    </button>
                  )}
                </div>
              ) : viewMode === 'list' ? (
                /* List View */
                <div className="rounded-xl bg-white border border-slate-200 divide-y divide-slate-200 overflow-visible">
                  {filteredDocs.map((docItem) => {
                    const folderName = folders.find((f) => f.id === docItem.folderId)?.name;
                    return (
                      <div
                        key={docItem.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/90 transition-colors first:rounded-t-xl last:rounded-b-xl"
                      >
                        <button
                          type="button"
                          onClick={() => onOpenDocument(docItem)}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left group"
                        >
                          <div className="w-9 h-11 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden">
                            {docItem.thumbnailDataUrl ? (
                              <img
                                src={docItem.thumbnailDataUrl}
                                alt={docItem.title}
                                className="w-full h-full object-contain p-0.5"
                              />
                            ) : (
                              <FileText className="w-4 h-4 text-rose-600" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-display text-sm font-bold text-slate-900 group-hover:text-blue-600 truncate">
                              {docItem.title}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-slate-500 tabular-nums mt-0.5">
                              <span>
                                {docItem.pageCount} {docItem.pageCount === 1 ? 'pg' : 'pgs'}
                              </span>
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
                              {folderName && (
                                <>
                                  <span aria-hidden="true">&middot;</span>
                                  <span className="text-blue-700 font-medium">{folderName}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onToggleStar(docItem)}
                            title={docItem.starred ? 'Unstar' : 'Star favorite'}
                            aria-label={docItem.starred ? `Remove star from ${docItem.title}` : `Star ${docItem.title}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-amber-50 transition-colors"
                          >
                            <Star className={`w-3.5 h-3.5 ${docItem.starred ? 'fill-amber-400 text-amber-500' : ''}`} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenDocument(docItem)}
                            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                          >
                            <FileText className="w-3 h-3" />
                            View / Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenInTool(docItem, 'organizer')}
                            title="Organise & Compress"
                            className="hidden md:inline-flex p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Wrench className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenInTool(docItem, 'ai-studio')}
                            title="Offline OCR & Converter"
                            className="hidden md:inline-flex p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition-colors"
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
                          {renderThreeDotsMenu(docItem, 'down')}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : viewMode === 'small' ? (
                /* Small Icons View */
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2.5">
                  {filteredDocs.map((docItem) => {
                    const folderName = folders.find((f) => f.id === docItem.folderId)?.name;
                    return (
                      <div
                        key={docItem.id}
                        className="rounded-xl bg-white border border-slate-200 hover:border-blue-300 hover:shadow-xs p-2.5 flex flex-col items-center text-center relative overflow-visible transition-all"
                      >
                        <div className="absolute top-1.5 left-1.5">
                          <button
                            type="button"
                            onClick={() => onToggleStar(docItem)}
                            title={docItem.starred ? 'Unstar' : 'Star favorite'}
                            aria-label={docItem.starred ? `Remove star from ${docItem.title}` : `Star ${docItem.title}`}
                            className="p-1 rounded-md text-slate-400 hover:text-amber-500 transition-colors"
                          >
                            <Star className={`w-3 h-3 ${docItem.starred ? 'fill-amber-400 text-amber-500' : ''}`} />
                          </button>
                        </div>
                        <div className="absolute top-1.5 right-1.5">
                          {renderThreeDotsMenu(docItem, 'down', true)}
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenDocument(docItem)}
                          className="w-full pt-4 pb-1 flex flex-col items-center gap-2 group"
                        >
                          <div className="w-11 h-14 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden">
                            {docItem.thumbnailDataUrl ? (
                              <img
                                src={docItem.thumbnailDataUrl}
                                alt={docItem.title}
                                className="w-full h-full object-contain p-0.5 transition-transform duration-200 group-hover:scale-105"
                              />
                            ) : (
                              <FileText className="w-5 h-5 text-rose-600" />
                            )}
                          </div>
                          <span className="font-display text-xs font-bold text-slate-900 group-hover:text-blue-600 line-clamp-2 w-full leading-snug">
                            {docItem.title}
                          </span>
                        </button>
                        <div className="font-mono text-[10px] text-slate-500 tabular-nums truncate max-w-full">
                          {docItem.pageCount}p &middot; {formatBytes(docItem.fileSize)}
                          {folderName ? ` · ${folderName}` : ''}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : viewMode === 'medium' ? (
                /* Medium Icons View */
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
                  {filteredDocs.map((docItem) => {
                    const folderName = folders.find((f) => f.id === docItem.folderId)?.name;
                    return (
                      <div
                        key={docItem.id}
                        className="rounded-xl bg-white border border-slate-200 hover:border-blue-300 hover:shadow-sm p-3 flex flex-col items-center text-center relative overflow-visible transition-all"
                      >
                        <div className="absolute top-2 left-2">
                          <button
                            type="button"
                            onClick={() => onToggleStar(docItem)}
                            title={docItem.starred ? 'Unstar' : 'Star favorite'}
                            aria-label={docItem.starred ? `Remove star from ${docItem.title}` : `Star ${docItem.title}`}
                            className="p-1 rounded-lg bg-white/90 text-slate-400 hover:text-amber-500 transition-colors"
                          >
                            <Star className={`w-3.5 h-3.5 ${docItem.starred ? 'fill-amber-400 text-amber-500' : ''}`} />
                          </button>
                        </div>
                        <div className="absolute top-2 right-2">
                          {renderThreeDotsMenu(docItem, 'down', true)}
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenDocument(docItem)}
                          className="w-full pt-5 pb-1.5 flex flex-col items-center gap-2.5 group"
                        >
                          <div className="w-20 h-24 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden">
                            {docItem.thumbnailDataUrl ? (
                              <img
                                src={docItem.thumbnailDataUrl}
                                alt={docItem.title}
                                className="w-full h-full object-contain p-1 transition-transform duration-200 group-hover:scale-[1.03]"
                              />
                            ) : (
                              <FileText className="w-7 h-7 text-rose-600" />
                            )}
                          </div>
                          <span className="font-display text-xs sm:text-sm font-bold text-slate-900 group-hover:text-blue-600 line-clamp-2 w-full leading-snug">
                            {docItem.title}
                          </span>
                        </button>

                        <div className="flex flex-wrap items-center justify-center gap-1 font-mono text-[10px] text-slate-500 tabular-nums mt-0.5">
                          <span>
                            {docItem.pageCount} {docItem.pageCount === 1 ? 'pg' : 'pgs'}
                          </span>
                          <span aria-hidden="true">&middot;</span>
                          <span>{formatBytes(docItem.fileSize)}</span>
                          {folderName && (
                            <>
                              <span aria-hidden="true">&middot;</span>
                              <span className="text-blue-700 font-medium truncate max-w-[90px]">
                                {folderName}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Grid View (default) & Large Icons View */
                <div
                  className={
                    viewMode === 'large'
                      ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'
                      : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'
                  }
                >
                  {filteredDocs.map((docItem) => {
                    const folderName = folders.find((f) => f.id === docItem.folderId)?.name;
                    const isLarge = viewMode === 'large';
                    return (
                      <div
                        key={docItem.id}
                        className="rounded-xl bg-white border border-slate-200 overflow-visible flex flex-col hover:border-blue-300 hover:shadow-sm transition-all relative"
                      >
                        <div
                          className={`${
                            isLarge ? 'h-64' : 'h-40'
                          } bg-slate-100/80 border-b border-slate-100 relative overflow-hidden rounded-t-xl`}
                        >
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
                                className={`h-full w-full object-contain ${
                                  isLarge ? 'p-3' : 'p-2'
                                } transition-transform duration-200 group-hover:scale-[1.02]`}
                              />
                            ) : (
                              <div
                                className={`${
                                  isLarge ? 'w-16 h-16' : 'w-12 h-12'
                                } rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center`}
                              >
                                <FileText
                                  className={`${isLarge ? 'w-8 h-8' : 'w-6 h-6'} text-rose-600`}
                                />
                              </div>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleStar(docItem)}
                            title={docItem.starred ? 'Unstar' : 'Star favorite'}
                            aria-label={docItem.starred ? `Remove star from ${docItem.title}` : `Star ${docItem.title}`}
                            className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/95 border border-slate-200 text-slate-400 hover:text-amber-500 transition-colors"
                          >
                            <Star className={`w-3.5 h-3.5 ${docItem.starred ? 'fill-amber-400 text-amber-500' : ''}`} />
                          </button>
                        </div>

                        <div
                          className={`${
                            isLarge ? 'p-4' : 'p-3.5'
                          } flex-1 flex flex-col justify-between space-y-2.5`}
                        >
                          <div className="space-y-1">
                            <button
                              type="button"
                              onClick={() => onOpenDocument(docItem)}
                              className={`text-left font-display ${
                                isLarge ? 'text-base' : 'text-sm'
                              } font-bold text-slate-900 hover:text-blue-600 line-clamp-1 block w-full`}
                            >
                              {docItem.title}
                            </button>
                            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-slate-500 tabular-nums">
                              <span>
                                {docItem.pageCount} {docItem.pageCount === 1 ? 'pg' : 'pgs'}
                              </span>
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
                                  <span className="text-blue-700 font-medium">{folderName}</span>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenDocument(docItem)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                            >
                              <FileText className="w-3 h-3" />
                              View / Edit
                            </button>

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
                                title="Organise & Compress"
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              >
                                <Wrench className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenInTool(docItem, 'ai-studio')}
                                title="Offline OCR & Converter"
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
                              {renderThreeDotsMenu(docItem, 'up')}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Collapsible FAQs Section (collapsed by default) */}
        <section
          aria-labelledby="docflow-faq-heading"
          className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden"
        >
          <button
            type="button"
            onClick={() => setFaqsOpen((v) => !v)}
            aria-expanded={faqsOpen}
            className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/80 transition-colors"
          >
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h2
                id="docflow-faq-heading"
                className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900"
              >
                Frequently Asked Questions
              </h2>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {DOCFLOW_FAQS.length} questions
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-500 transition-transform duration-200 shrink-0 ${
                faqsOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {faqsOpen && (
            <div className="border-t border-slate-200 divide-y divide-slate-200 px-5">
              {DOCFLOW_FAQS.map((item, idx) => {
                const isItemOpen = openFaqIndex === idx;
                return (
                  <div key={item.question}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isItemOpen ? null : idx)}
                      aria-expanded={isItemOpen}
                      className="w-full py-3.5 flex items-center justify-between gap-4 text-left"
                    >
                      <span className="font-display text-sm font-semibold text-slate-900">
                        {item.question}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${
                          isItemOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isItemOpen && (
                      <p className="pb-4 text-sm text-slate-600 leading-relaxed max-w-3xl">
                        {item.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Policy-compliant Google AdSense Unit */}
        <GoogleAdSlot placement="library" isOnline={isOnline} isOwner={isOwner} />

        {/* Clean SaaS Footer */}
        <footer className="mt-auto pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>123PDFWORLD &copy; 2026 &middot; All processing stays local in your browser</span>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => void downloadLatestReaderAsset('android')}
              className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold hover:underline"
            >
              <Download className="w-3.5 h-3.5" />
              Android Reader (.apk)
            </button>
            {showHostingZipButton && (
              <>
                <button
                  type="button"
                  onClick={handleDownloadHostingZip}
                  disabled={downloadingZip}
                  className="inline-flex items-center gap-1.5 text-blue-600 font-semibold hover:underline disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  {downloadingZip ? 'Preparing ZIP...' : 'Download Hosting ZIP'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadChromeExtZip}
                  disabled={downloadingChromeZip}
                  className="inline-flex items-center gap-1.5 text-indigo-600 font-semibold hover:underline disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  {downloadingChromeZip ? 'Preparing Reader Extension...' : 'Reader Chrome Extension ZIP'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadStoreAssetsZip}
                  disabled={downloadingStoreAssetsZip}
                  className="inline-flex items-center gap-1.5 text-violet-600 font-semibold hover:underline disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  {downloadingStoreAssetsZip ? 'Preparing Graphics...' : 'Store Graphics ZIP'}
                </button>
              </>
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

      {/* Move to Folder Modal */}
      {moveModalDoc && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Move document to folder"
          onClick={() => setMoveModalDoc(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Move to Folder
                </h3>
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  {moveModalDoc.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMoveModalDoc(null)}
                aria-label="Close move modal"
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                <button
                  type="button"
                  onClick={() => {
                    onMoveToFolder(moveModalDoc, '');
                    setMoveModalDoc(null);
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-left text-sm font-semibold transition-colors ${
                    !moveModalDoc.folderId
                      ? 'bg-blue-50 border-blue-300 text-blue-700'
                      : 'bg-white border-slate-200 text-slate-800 hover:border-blue-300 hover:bg-slate-50'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    <FolderOpen className="w-4 h-4 text-blue-600 shrink-0" />
                    <span className="truncate">{myPdfsName} (Main Folder)</span>
                  </span>
                  {!moveModalDoc.folderId && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                </button>

                {folders.map((folder) => {
                  const isCurrent = moveModalDoc.folderId === folder.id;
                  return (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => {
                        onMoveToFolder(moveModalDoc, folder.id);
                        setMoveModalDoc(null);
                      }}
                      className={`w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-left text-sm font-semibold transition-colors ${
                        isCurrent
                          ? 'bg-blue-50 border-blue-300 text-blue-700'
                          : 'bg-white border-slate-200 text-slate-800 hover:border-blue-300 hover:bg-slate-50'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 truncate">
                        <Folder className="w-4 h-4 text-blue-500 shrink-0" />
                        <span className="truncate">{folder.name}</span>
                      </span>
                      {isCurrent && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = moveNewFolderName.trim();
                  if (!trimmed) return;
                  onCreateFolder(trimmed, '#2563EB');
                  setMoveNewFolderName('');
                }}
                className="pt-3 border-t border-slate-200 space-y-2"
              >
                <label className="block text-xs font-semibold text-slate-600">
                  Or create a new subfolder
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={moveNewFolderName}
                    onChange={(e) => setMoveNewFolderName(e.target.value)}
                    placeholder="e.g., Invoices, Receipts..."
                    maxLength={80}
                    className="flex-1 px-3 py-2 rounded-xl text-xs bg-slate-50 border border-slate-300 focus:outline-none focus:bg-white focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    disabled={!moveNewFolderName.trim()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Share Document Modal (Desktop Fallback) */}
      {shareModalDoc && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Share document"
          onClick={() => setShareModalDoc(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Share PDF
                </h3>
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  {shareModalDoc.title} &middot; {shareModalDoc.pageCount}{' '}
                  {shareModalDoc.pageCount === 1 ? 'page' : 'pages'} &middot;{' '}
                  {formatBytes(shareModalDoc.fileSize)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShareModalDoc(null)}
                aria-label="Close share modal"
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {shareModalDoc.driveWebViewLink ? (
                <div className="space-y-2.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Google Drive Link
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={shareModalDoc.driveWebViewLink}
                      className="flex-1 px-3 py-2 rounded-xl text-xs font-mono bg-slate-50 border border-slate-200 text-slate-700 truncate"
                    />
                    <button
                      type="button"
                      onClick={() => void handleCopyShareLink(shareModalDoc.driveWebViewLink!)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap"
                    >
                      {copiedShareLink ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy Link
                        </>
                      )}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={shareModalDoc.driveWebViewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Manage Access in Drive
                    </a>
                    <a
                      href={`mailto:?subject=${encodeURIComponent(shareModalDoc.title)}&body=${encodeURIComponent(`View "${shareModalDoc.title}" here: ${shareModalDoc.driveWebViewLink}`)}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Share via Email
                    </a>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
                  This PDF is stored privately on your device with no public URL. Download the PDF file to attach it to email, WhatsApp, or chat, or connect Google Drive to create a shareable link.
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
                {!driveConnected && isOnline && (
                  <button
                    type="button"
                    onClick={() => {
                      setShareModalDoc(null);
                      onConnectDrive();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-blue-300 hover:text-blue-700"
                  >
                    <HardDrive className="w-3.5 h-3.5" />
                    Connect Drive
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onDownloadDocument(shareModalDoc);
                    setShareModalDoc(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF to Share
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
