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
  Heart,
  HelpCircle,
  Image as ImageIcon,
  Laptop,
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
  onOpenDonate?: () => void;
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
    iconBoxClass:
      'bg-blue-50 text-blue-600 border border-blue-200/80 dark:bg-blue-600/15 dark:text-[#60a5fa] dark:border-blue-500/30',
    hoverBorderClass: 'hover:border-blue-300 dark:hover:border-blue-500/40',
    actionHoverClass:
      'hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:hover:border-blue-400/50 dark:hover:bg-blue-500/15 dark:hover:text-white',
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
    iconBoxClass:
      'bg-emerald-50 text-emerald-600 border border-emerald-200/80 dark:bg-emerald-500/15 dark:text-[#34d399] dark:border-emerald-500/30',
    hoverBorderClass: 'hover:border-emerald-300 dark:hover:border-emerald-500/40',
    actionHoverClass:
      'hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:border-emerald-400/50 dark:hover:bg-emerald-500/15 dark:hover:text-white',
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
    iconBoxClass:
      'bg-rose-50 text-rose-600 border border-rose-200/80 dark:bg-rose-500/15 dark:text-[#fb7185] dark:border-rose-500/30',
    hoverBorderClass: 'hover:border-rose-300 dark:hover:border-rose-500/40',
    actionHoverClass:
      'hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:hover:border-rose-400/50 dark:hover:bg-rose-500/15 dark:hover:text-white',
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
    iconBoxClass:
      'bg-amber-50 text-amber-600 border border-amber-200/80 dark:bg-amber-500/15 dark:text-[#fbbf24] dark:border-amber-500/30',
    hoverBorderClass: 'hover:border-amber-300 dark:hover:border-amber-500/40',
    actionHoverClass:
      'hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 dark:hover:border-amber-400/50 dark:hover:bg-amber-500/15 dark:hover:text-white',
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
  onOpenDonate,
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
              ? 'bg-slate-200 text-slate-900 dark:bg-white/15 dark:text-white'
              : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10'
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
            } z-40 w-44 rounded-xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/12 shadow-xl dark:shadow-2xl py-1.5 text-xs`}
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpenMenuDocId(null);
                setMoveNewFolderName('');
                setMoveModalDoc(docItem);
              }}
              className="w-full px-3 py-2 flex items-center gap-2.5 text-left font-medium text-slate-700 hover:bg-slate-100 hover:text-blue-700 dark:text-slate-200 dark:hover:bg-white/[0.06] dark:hover:text-blue-300 transition-colors"
            >
              <FolderInput className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>Move to...</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => void handleTriggerShare(docItem)}
              className="w-full px-3 py-2 flex items-center gap-2.5 text-left font-medium text-slate-700 hover:bg-slate-100 hover:text-emerald-700 dark:text-slate-200 dark:hover:bg-white/[0.06] dark:hover:text-emerald-300 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Share</span>
            </button>
            <div className="my-1 border-t border-slate-100 dark:border-white/[0.08]" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpenMenuDocId(null);
                onDeleteDocument(docItem);
              }}
              className="w-full px-3 py-2 flex items-center gap-2.5 text-left font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/15 transition-colors"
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
      className="flex-1 flex flex-col min-h-0 overflow-y-auto"
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragActive(false);
      }}
      onDrop={handleDrop}
    >
      <div className="flex-1 flex flex-col px-4 sm:px-8 lg:px-14 py-8 lg:py-9 gap-7 max-w-[1380px] w-full mx-auto">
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
          <div className="rounded-2xl border-2 border-dashed border-blue-500 bg-blue-50/90 dark:bg-blue-500/15 p-8 text-center">
            <Upload className="w-8 h-8 text-blue-600 dark:text-blue-400 mx-auto mb-2" />
            <p className="font-display text-base font-bold text-slate-900 dark:text-white">
              Drop PDFs or photos here to add to {myPdfsName}
            </p>
          </div>
        )}

        {/* High-Impact Hero Banner (Light default + Dark blueprint mode) */}
        <section
          aria-label="123PDFWORLD Overview"
          className="text-center max-w-3xl mx-auto w-full flex flex-col items-center gap-4 pt-1"
        >
          <span className="font-mono text-[11px] sm:text-xs font-semibold tracking-[0.06em] uppercase text-blue-600 dark:text-[#60a5fa]">
            100% Private &amp; In-Browser &middot; Zero Cloud Uploads
          </span>

          <div className="space-y-2.5">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-[-0.04em] leading-[1.06] text-balance bg-gradient-to-b from-slate-950 via-slate-800 to-slate-600 dark:from-white dark:to-slate-400 bg-clip-text text-transparent">
              Free Online PDF Tools
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-[#94a3b8] max-w-2xl mx-auto leading-relaxed">
              Edit, scan, organize, compress, run offline OCR, and convert PDFs privately in your browser.
            </p>
          </div>

          {/* Primary Action Strip (3D pop-up hover buttons) */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-3d-prominent inline-flex items-center gap-2.5 px-5 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-br from-[#2563eb] to-[#1e40af] text-white border border-blue-500/30 dark:border-white/25 hover:from-[#3b82f6] hover:to-[#1d4ed8] shadow-[0_6px_18px_rgba(37,99,235,0.35)] transition-all whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4" />
              Upload PDF / Image
            </button>
            <button
              type="button"
              onClick={onOpenScanner}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-800 bg-white border border-slate-200 shadow-xs hover:border-emerald-400 hover:bg-emerald-50/40 dark:text-[#f8fafc] dark:bg-[#111c34] dark:border-white/[0.08] dark:hover:border-emerald-500/40 dark:hover:bg-[#182849] transition-all whitespace-nowrap shrink-0"
            >
              <Camera className="w-4 h-4 text-emerald-600 dark:text-[#34d399]" />
              Scan Photo
            </button>
            <button
              type="button"
              onClick={onCreateBlankPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-800 bg-white border border-slate-200 shadow-xs hover:border-blue-400 hover:bg-blue-50/40 dark:text-[#f8fafc] dark:bg-[#111c34] dark:border-white/[0.08] dark:hover:border-blue-500/40 dark:hover:bg-[#182849] transition-all whitespace-nowrap shrink-0"
            >
              <FilePlus2 className="w-4 h-4 text-blue-600 dark:text-[#60a5fa]" />
              Blank PDF
            </button>
            <button
              type="button"
              onClick={() => setShowUrlModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-800 bg-white border border-slate-200 shadow-xs hover:border-blue-400 hover:bg-blue-50/40 dark:text-[#f8fafc] dark:bg-[#111c34] dark:border-white/[0.08] dark:hover:border-blue-500/40 dark:hover:bg-[#182849] transition-all whitespace-nowrap shrink-0"
            >
              <Link2 className="w-4 h-4 text-blue-600 dark:text-[#60a5fa]" />
              Import URL
            </button>
            {driveFolderUrl ? (
              <a
                href={driveFolderUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open your folder in Google Drive"
                className="btn-3d inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-800 bg-white border border-slate-200 shadow-xs hover:border-emerald-400 hover:bg-emerald-50/40 dark:text-[#f8fafc] dark:bg-[#111c34] dark:border-white/[0.08] dark:hover:border-emerald-500/40 dark:hover:bg-[#182849] transition-all whitespace-nowrap shrink-0"
              >
                <HardDrive className="w-4 h-4 text-emerald-600 dark:text-[#34d399]" />
                Open Drive
                <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              </a>
            ) : (
              <button
                type="button"
                onClick={onConnectDrive}
                disabled={!isOnline}
                title="Connect Google Drive to sync across devices"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-800 bg-white border border-slate-200 shadow-xs hover:border-blue-400 hover:bg-blue-50/40 dark:text-[#f8fafc] dark:bg-[#111c34] dark:border-white/[0.08] dark:hover:border-blue-500/40 dark:hover:bg-[#182849] disabled:opacity-50 transition-all whitespace-nowrap shrink-0"
              >
                <HardDrive className="w-4 h-4 text-slate-500 dark:text-[#94a3b8]" />
                Connect Drive
              </button>
            )}
          </div>

          {/* Tech Search Bar + Unboxed Sync Info */}
          <div className="max-w-[600px] mx-auto w-full space-y-2 pt-1">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 dark:text-[#64748b] absolute left-4 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={`Search ${myPdfsName}, OCR text, or summaries (Ctrl+F)...`}
                aria-label="Search PDF library"
                className="w-full pl-11 pr-10 py-3.5 rounded-[14px] bg-white dark:bg-[#111c34]/75 border border-slate-200 dark:border-white/[0.08] shadow-xs text-sm text-slate-900 dark:text-[#f8fafc] placeholder:text-slate-400 dark:placeholder:text-[#64748b] focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  data-no-3d
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-3 p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500 dark:text-[#94a3b8]">
              {isOnline ? (
                <Cloud
                  className={`w-3.5 h-3.5 shrink-0 ${
                    driveConnected ? 'text-emerald-600 dark:text-[#34d399]' : 'text-blue-600 dark:text-[#60a5fa]'
                  }`}
                />
              ) : (
                <CloudOff className="w-3.5 h-3.5 text-amber-500 dark:text-[#fbbf24] shrink-0" />
              )}
              <span>
                {!isOnline
                  ? 'Offline mode · Local device cache active'
                  : driveConnected
                    ? 'Synced with Google Drive'
                    : isSignedIn
                      ? 'Reconnect Google Drive to sync across devices'
                      : 'Local browser processing · Background tabs supported'}
              </span>
              {driveConnected && isOnline && (
                <>
                  <span aria-hidden="true">&middot;</span>
                  <button
                    type="button"
                    onClick={onSyncNow}
                    disabled={syncing}
                    className="inline-flex items-center gap-1 text-blue-600 dark:text-[#60a5fa] hover:text-blue-700 dark:hover:text-blue-300 hover:underline font-semibold"
                  >
                    <RefreshCw className={`w-3 h-3 ${syncing ? 'animate-spin' : ''}`} />
                    {hasPendingMetadataSync ? 'Save to Drive' : 'Sync now'}
                  </button>
                </>
              )}
            </div>
          </div>
        </section>

        {/* 4 High-Tech Feature Suite Panes */}
        <section aria-labelledby="docflow-tools-heading" className="space-y-3">
          <h2 id="docflow-tools-heading" className="sr-only">
            PDF Tools
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {PDF_TOOL_GROUPS.map((group) => {
              const GroupIcon = group.icon;
              return (
                <div
                  key={group.section}
                  className={`card-3d rounded-[20px] bg-white dark:bg-[#111c34] border border-slate-200/90 dark:border-white/[0.08] shadow-xs dark:shadow-none ${group.hoverBorderClass} p-6 flex flex-col gap-4.5`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <a
                      href={group.href}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigateSection(group.section);
                      }}
                      className="flex items-center gap-3.5 group min-w-0"
                    >
                      <span
                        className={`w-12 h-12 rounded-[14px] flex items-center justify-center shrink-0 ${group.iconBoxClass}`}
                      >
                        <GroupIcon className="w-6 h-6" />
                      </span>
                      <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-[#60a5fa] transition-colors truncate">
                        {group.title}
                      </h3>
                    </a>
                    <button
                      type="button"
                      onClick={() => onNavigateSection(group.section)}
                      aria-label={`Open ${group.title}`}
                      className="p-2 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:text-[#64748b] dark:hover:text-white dark:hover:bg-white/[0.06] transition-colors shrink-0"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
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
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200/90 dark:text-[#94a3b8] dark:bg-white/[0.04] dark:border-white/[0.08] ${group.actionHoverClass} transition-colors whitespace-nowrap`}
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

        {/* Side-by-Side Workspace Library Hub + FAQ Accordion Row (expands full width when opened) */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {/* Customizable MyPDFs Library Hub */}
          <div
            aria-labelledby="mypdfs-folder-heading"
            className={`rounded-2xl bg-white dark:bg-[#111c34]/70 border border-slate-200/90 dark:border-white/[0.08] shadow-xs dark:shadow-none overflow-visible transition-all ${
              myPdfsOpen ? 'lg:col-span-2' : ''
            }`}
          >
            <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setMyPdfsOpen((v) => !v)}
                  aria-expanded={myPdfsOpen}
                  aria-label={myPdfsOpen ? `Collapse ${myPdfsName} folder` : `Open ${myPdfsName} folder`}
                  className="w-10 h-10 rounded-[10px] bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-600/15 dark:text-[#60a5fa] dark:hover:bg-blue-600/25 flex items-center justify-center transition-colors shrink-0"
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
                        className="px-2.5 py-1 rounded-lg text-sm font-bold text-slate-900 dark:text-white bg-slate-50 dark:bg-[#0b1120] border border-blue-500/60 focus:outline-none focus:ring-2 focus:ring-blue-500/30 w-44 sm:w-56"
                      />
                      <button
                        type="submit"
                        title="Save folder name"
                        className="p-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-500"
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
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10"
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
                        className="font-display text-base font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-[#60a5fa] transition-colors truncate"
                      >
                        {myPdfsName} Workspace
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDraftMyPdfsName(myPdfsName);
                          setEditingMyPdfsName(true);
                        }}
                        title="Rename folder"
                        aria-label="Rename library folder"
                        className="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:text-[#64748b] dark:hover:text-[#60a5fa] dark:hover:bg-white/[0.06] transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-[#64748b] font-mono tabular-nums mt-0.5">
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
                      className="px-3 py-1.5 rounded-lg text-xs text-slate-900 dark:text-white bg-slate-50 dark:bg-[#0b1120] border border-slate-300 dark:border-white/15 focus:outline-none focus:border-blue-500 w-36 sm:w-44 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500"
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowNewFolder(false)}
                      className="px-2 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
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
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 hover:border-blue-400 hover:bg-white dark:text-slate-200 dark:bg-white/[0.04] dark:border-white/[0.08] dark:hover:border-blue-500/40 dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap"
                  >
                    <FolderPlus className="w-3.5 h-3.5 text-blue-600 dark:text-[#60a5fa]" />
                    New Subfolder
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setMyPdfsOpen((v) => !v)}
                  aria-expanded={myPdfsOpen}
                  className="btn-3d-prominent inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-xs font-bold text-white bg-gradient-to-br from-blue-600 to-blue-700 border border-white/20 shadow-[0_4px_14px_rgba(37,99,235,0.3)] hover:from-blue-500 hover:to-blue-700 transition-all whitespace-nowrap"
                >
                  <span>{myPdfsOpen ? 'Hide Files' : 'Open Folder'}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${myPdfsOpen ? 'rotate-180' : ''}`}
                  />
                </button>
              </div>
            </div>

            {myPdfsOpen && (
              <div className="border-t border-slate-200/80 dark:border-white/[0.08] px-5 py-5 bg-slate-50/75 dark:bg-[#0b1120]/55 space-y-5 rounded-b-2xl">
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
                              ? 'bg-blue-600 text-white'
                              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 dark:bg-white/[0.04] dark:text-slate-300 dark:border-white/[0.08] dark:hover:bg-white/[0.08]'
                          }`}
                        >
                          All ({documents.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setFilterMode('starred')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                            filterMode === 'starred'
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-white text-slate-700 border border-slate-200 hover:border-amber-300 dark:bg-white/[0.04] dark:text-slate-300 dark:border-white/[0.08] dark:hover:border-amber-400/40'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${filterMode === 'starred' ? 'fill-slate-950' : 'text-amber-500 dark:text-amber-400'}`} />
                          Starred ({starredCount})
                        </button>
                        <button
                          type="button"
                          onClick={() => setFilterMode('offline')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                            filterMode === 'offline'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white text-slate-700 border border-slate-200 hover:border-emerald-300 dark:bg-white/[0.04] dark:text-slate-300 dark:border-white/[0.08] dark:hover:border-emerald-400/40'
                          }`}
                        >
                          <HardDrive className={`w-3.5 h-3.5 ${filterMode === 'offline' ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'}`} />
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
                                  : 'bg-white text-slate-700 border border-slate-200 hover:border-blue-300 dark:bg-white/[0.04] dark:text-slate-300 dark:border-white/[0.08] dark:hover:border-blue-400/40'
                              }`}
                            >
                              <Folder className={`w-3.5 h-3.5 ${filterMode === folder.id ? 'text-white' : 'text-blue-600 dark:text-blue-400'}`} />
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
                                className="ml-1 p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-400 dark:hover:text-rose-400 dark:hover:bg-rose-500/15"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                      </>
                    )}
                  </div>

                  {/* Folder View Mode Switcher */}
                  <div
                    role="group"
                    aria-label="Folder view layout"
                    className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08]"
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
                              ? 'bg-white text-slate-900 shadow-2xs border border-slate-200 dark:bg-[#182849] dark:text-white dark:border-white/15'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/[0.06]'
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
                    <FolderOpen className="w-8 h-8 text-slate-400 dark:text-slate-600 mx-auto" />
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      {searchQuery
                        ? 'No matching PDFs found'
                        : `${myPdfsName} is empty`}
                    </p>
                    {searchQuery ? (
                      <button
                        type="button"
                        onClick={() => onSearchChange('')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500"
                      >
                        Clear search
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Upload PDF to {myPdfsName}
                      </button>
                    )}
                  </div>
                ) : viewMode === 'list' ? (
                  /* List View */
                  <div className="rounded-xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/[0.08] divide-y divide-slate-100 dark:divide-white/[0.06] overflow-visible">
                    {filteredDocs.map((docItem) => {
                      const folderName = folders.find((f) => f.id === docItem.folderId)?.name;
                      return (
                        <div
                          key={docItem.id}
                          className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors first:rounded-t-xl last:rounded-b-xl"
                        >
                          <button
                            type="button"
                            data-no-3d
                            onClick={() => onOpenDocument(docItem)}
                            className="flex items-center gap-3 min-w-0 flex-1 text-left group"
                          >
                            <div className="w-9 h-11 rounded-lg bg-slate-100 dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                              {docItem.thumbnailDataUrl ? (
                                <img
                                  src={docItem.thumbnailDataUrl}
                                  alt={docItem.title}
                                  className="w-full h-full object-contain p-0.5"
                                />
                              ) : (
                                <FileText className="w-4 h-4 text-rose-500 dark:text-rose-400" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-[#60a5fa] truncate">
                                {docItem.title}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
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
                                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                      {docItem.lastPlatform === 'android' ? 'Drive (Android)' : 'Drive'}
                                    </span>
                                  </>
                                )}
                                {folderName && (
                                  <>
                                    <span aria-hidden="true">&middot;</span>
                                    <span className="text-blue-600 dark:text-blue-400 font-medium">{folderName}</span>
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
                              className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:text-amber-400 dark:hover:bg-amber-500/15 transition-colors"
                            >
                              <Star className={`w-3.5 h-3.5 ${docItem.starred ? 'fill-amber-400 text-amber-400' : ''}`} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenDocument(docItem)}
                              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-600 text-white hover:bg-blue-500 transition-colors whitespace-nowrap"
                            >
                              <FileText className="w-3 h-3" />
                              View / Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenInTool(docItem, 'organizer')}
                              title="Organise & Compress"
                              className="hidden md:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-500/15 transition-colors"
                            >
                              <Wrench className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenInTool(docItem, 'ai-studio')}
                              title="Offline OCR & Converter"
                              className="hidden md:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:text-amber-400 dark:hover:bg-amber-500/15 transition-colors"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDownloadDocument(docItem)}
                              title="Download PDF"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:text-blue-400 dark:hover:bg-blue-500/15 transition-colors"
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
                          className="card-3d rounded-xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/[0.08] hover:border-blue-400 dark:hover:border-blue-400/40 p-2.5 flex flex-col items-center text-center relative overflow-visible transition-all"
                        >
                          <div className="absolute top-1.5 left-1.5">
                            <button
                              type="button"
                              onClick={() => onToggleStar(docItem)}
                              title={docItem.starred ? 'Unstar' : 'Star favorite'}
                              aria-label={docItem.starred ? `Remove star from ${docItem.title}` : `Star ${docItem.title}`}
                              className="p-1 rounded-md text-slate-400 hover:text-amber-500 dark:hover:text-amber-400 transition-colors"
                            >
                              <Star className={`w-3 h-3 ${docItem.starred ? 'fill-amber-400 text-amber-400' : ''}`} />
                            </button>
                          </div>
                          <div className="absolute top-1.5 right-1.5">
                            {renderThreeDotsMenu(docItem, 'down', true)}
                          </div>

                          <button
                            type="button"
                            data-no-3d
                            onClick={() => onOpenDocument(docItem)}
                            className="w-full pt-4 pb-1 flex flex-col items-center gap-2 group"
                          >
                            <div className="w-11 h-14 rounded-lg bg-slate-100 dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 flex items-center justify-center overflow-hidden">
                              {docItem.thumbnailDataUrl ? (
                                <img
                                  src={docItem.thumbnailDataUrl}
                                  alt={docItem.title}
                                  className="w-full h-full object-contain p-0.5 transition-transform duration-200 group-hover:scale-105"
                                />
                              ) : (
                                <FileText className="w-5 h-5 text-rose-500 dark:text-rose-400" />
                              )}
                            </div>
                            <span className="font-display text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-[#60a5fa] line-clamp-2 w-full leading-snug">
                              {docItem.title}
                            </span>
                          </button>
                          <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums truncate max-w-full">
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
                          className="card-3d rounded-xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/[0.08] hover:border-blue-400 dark:hover:border-blue-400/40 p-3 flex flex-col items-center text-center relative overflow-visible transition-all"
                        >
                          <div className="absolute top-2 left-2">
                            <button
                              type="button"
                              onClick={() => onToggleStar(docItem)}
                              title={docItem.starred ? 'Unstar' : 'Star favorite'}
                              aria-label={docItem.starred ? `Remove star from ${docItem.title}` : `Star ${docItem.title}`}
                              className="p-1 rounded-lg bg-slate-100/90 dark:bg-[#0b1120]/80 text-slate-400 hover:text-amber-500 dark:hover:text-amber-400 transition-colors"
                            >
                              <Star className={`w-3.5 h-3.5 ${docItem.starred ? 'fill-amber-400 text-amber-400' : ''}`} />
                            </button>
                          </div>
                          <div className="absolute top-2 right-2">
                            {renderThreeDotsMenu(docItem, 'down', true)}
                          </div>

                          <button
                            type="button"
                            data-no-3d
                            onClick={() => onOpenDocument(docItem)}
                            className="w-full pt-5 pb-1.5 flex flex-col items-center gap-2.5 group"
                          >
                            <div className="w-20 h-24 rounded-xl bg-slate-100 dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 flex items-center justify-center overflow-hidden">
                              {docItem.thumbnailDataUrl ? (
                                <img
                                  src={docItem.thumbnailDataUrl}
                                  alt={docItem.title}
                                  className="w-full h-full object-contain p-1 transition-transform duration-200 group-hover:scale-[1.03]"
                                />
                              ) : (
                                <FileText className="w-7 h-7 text-rose-500 dark:text-rose-400" />
                              )}
                            </div>
                            <span className="font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-[#60a5fa] line-clamp-2 w-full leading-snug">
                              {docItem.title}
                            </span>
                          </button>

                          <div className="flex flex-wrap items-center justify-center gap-1 font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                            <span>
                              {docItem.pageCount} {docItem.pageCount === 1 ? 'pg' : 'pgs'}
                            </span>
                            <span aria-hidden="true">&middot;</span>
                            <span>{formatBytes(docItem.fileSize)}</span>
                            {folderName && (
                              <>
                                <span aria-hidden="true">&middot;</span>
                                <span className="text-blue-600 dark:text-blue-400 font-medium truncate max-w-[90px]">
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
                          className="card-3d rounded-xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/[0.08] overflow-visible flex flex-col hover:border-blue-400 dark:hover:border-blue-400/40 transition-all relative"
                        >
                          <div
                            className={`${
                              isLarge ? 'h-64' : 'h-40'
                            } bg-slate-100/80 dark:bg-[#0b1120]/80 border-b border-slate-100 dark:border-white/[0.06] relative overflow-hidden rounded-t-xl`}
                          >
                            <button
                              type="button"
                              data-no-3d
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
                                  } rounded-xl bg-rose-50 border border-rose-200 dark:bg-rose-500/15 dark:border-rose-500/30 flex items-center justify-center`}
                                >
                                  <FileText
                                    className={`${isLarge ? 'w-8 h-8' : 'w-6 h-6'} text-rose-500 dark:text-rose-400`}
                                  />
                                </div>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleStar(docItem)}
                              title={docItem.starred ? 'Unstar' : 'Star favorite'}
                              aria-label={docItem.starred ? `Remove star from ${docItem.title}` : `Star ${docItem.title}`}
                              className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/90 border border-slate-200 dark:bg-[#111c34]/90 dark:border-white/10 text-slate-400 hover:text-amber-500 dark:hover:text-amber-400 transition-colors"
                            >
                              <Star className={`w-3.5 h-3.5 ${docItem.starred ? 'fill-amber-400 text-amber-400' : ''}`} />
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
                                data-no-3d
                                onClick={() => onOpenDocument(docItem)}
                                className={`text-left font-display ${
                                  isLarge ? 'text-base' : 'text-sm'
                                } font-bold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-[#60a5fa] line-clamp-1 block w-full`}
                              >
                                {docItem.title}
                              </button>
                              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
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
                                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                      {docItem.lastPlatform === 'android' ? 'Drive (Android)' : 'Drive'}
                                    </span>
                                  </>
                                )}
                                {docItem.syncState === 'syncing' && (
                                  <>
                                    <span aria-hidden="true">&middot;</span>
                                    <span className="text-blue-600 dark:text-blue-400 font-semibold">Uploading...</span>
                                  </>
                                )}
                                {docItem.syncState === 'pending' && (
                                  <>
                                    <span aria-hidden="true">&middot;</span>
                                    <span className="text-amber-600 dark:text-amber-400 font-semibold">Pending</span>
                                  </>
                                )}
                                {folderName && (
                                  <>
                                    <span aria-hidden="true">&middot;</span>
                                    <span className="text-blue-600 dark:text-blue-400 font-medium">{folderName}</span>
                                  </>
                                )}
                              </div>
                            </div>

                            <div className="pt-2 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => onOpenDocument(docItem)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-600 text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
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
                                    className="btn-3d p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:text-emerald-400 dark:hover:bg-emerald-500/15 transition-colors"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onOpenInTool(docItem, 'organizer')}
                                  title="Organise & Compress"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-500/15 transition-colors"
                                >
                                  <Wrench className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onOpenInTool(docItem, 'ai-studio')}
                                  title="Offline OCR & Converter"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:text-amber-400 dark:hover:bg-amber-500/15 transition-colors"
                                >
                                  <Sparkles className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDownloadDocument(docItem)}
                                  title="Download PDF"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:text-blue-400 dark:hover:bg-blue-500/15 transition-colors"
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
          </div>

          {/* Collapsible FAQs Drawer */}
          <div
            aria-labelledby="docflow-faq-heading"
            className={`rounded-2xl bg-white dark:bg-[#111c34]/70 border border-slate-200/90 dark:border-white/[0.08] shadow-xs dark:shadow-none overflow-hidden transition-all ${
              faqsOpen ? 'lg:col-span-2' : ''
            }`}
          >
            <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setFaqsOpen((v) => !v)}
                  aria-expanded={faqsOpen}
                  aria-label="Toggle Frequently Asked Questions"
                  className="w-10 h-10 rounded-[10px] bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-[#818cf8] dark:hover:bg-indigo-500/25 flex items-center justify-center transition-colors shrink-0"
                >
                  <HelpCircle className="w-5 h-5" />
                </button>
                <div className="min-w-0">
                  <button
                    type="button"
                    id="docflow-faq-heading"
                    onClick={() => setFaqsOpen((v) => !v)}
                    className="font-display text-base font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-[#818cf8] transition-colors text-left"
                  >
                    Frequently Asked Questions
                  </button>
                  <div className="font-mono text-[11px] text-slate-500 dark:text-[#64748b] tabular-nums mt-0.5">
                    {DOCFLOW_FAQS.length} questions documented &amp; updated
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setFaqsOpen((v) => !v)}
                aria-expanded={faqsOpen}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 hover:border-indigo-400 hover:bg-white dark:text-slate-200 dark:bg-white/[0.04] dark:border-white/[0.08] dark:hover:border-indigo-400/40 dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0"
              >
                <span>{faqsOpen ? 'Hide FAQ' : 'Explore FAQ'}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${faqsOpen ? 'rotate-180' : ''}`}
                />
              </button>
            </div>

            {faqsOpen && (
              <div className="border-t border-slate-200/80 dark:border-white/[0.08] divide-y divide-slate-100 dark:divide-white/[0.06] px-5 bg-slate-50/70 dark:bg-[#0b1120]/45">
                {DOCFLOW_FAQS.map((item, idx) => {
                  const isItemOpen = openFaqIndex === idx;
                  return (
                    <div key={item.question}>
                      <button
                        type="button"
                        data-no-3d
                        onClick={() => setOpenFaqIndex(isItemOpen ? null : idx)}
                        aria-expanded={isItemOpen}
                        className="w-full py-3.5 flex items-center justify-between gap-4 text-left"
                      >
                        <span className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {item.question}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${
                            isItemOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isItemOpen && (
                        <p className="pb-4 text-sm text-slate-600 dark:text-[#94a3b8] leading-relaxed max-w-3xl">
                          {item.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Policy-compliant Google AdSense Unit */}
        <GoogleAdSlot placement="library" isOnline={isOnline} isOwner={isOwner} />

        {/* Software Company Style Footer Bar */}
        <footer className="mt-auto pt-5 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-[#64748b]">
          <span>123PDFWORLD &copy; 2026 &middot; All processing stays local in your browser</span>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href="/downloads"
              onClick={(e) => {
                e.preventDefault();
                onNavigateSection('downloads');
              }}
              className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-950 dark:text-[#94a3b8] dark:hover:text-white font-semibold transition-colors"
            >
              <Laptop className="w-3.5 h-3.5 text-blue-600 dark:text-[#60a5fa]" />
              Desktop &amp; Mobile Apps
            </a>
            {onOpenDonate && (
              <button
                type="button"
                onClick={onOpenDonate}
                className="inline-flex items-center gap-1.5 text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 font-semibold transition-colors"
              >
                <Heart className="w-3.5 h-3.5" />
                Support / Donate
              </button>
            )}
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

      {/* Public URL Import Modal */}
      {showUrlModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#111c34] rounded-2xl border border-slate-200 dark:border-white/12 shadow-2xl w-full max-w-md overflow-hidden text-slate-900 dark:text-slate-100">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Import PDF from Public URL
              </h3>
              <button
                type="button"
                onClick={() => setShowUrlModal(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              >
                Close
              </button>
            </div>
            <form onSubmit={handleUrlSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Google Drive, Dropbox, or Direct PDF URL
                </label>
                <input
                  type="url"
                  required
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://drive.google.com/file/d/.../view"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm text-slate-900 dark:text-white bg-slate-50 dark:bg-[#0b1120] border border-slate-200 dark:border-white/12 focus:outline-none focus:border-blue-500 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                  Ensure Google Drive or Dropbox sharing is set to &ldquo;Anyone with the link&rdquo;.
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Document Title (optional)
                </label>
                <input
                  type="text"
                  value={urlTitle}
                  onChange={(e) => setUrlTitle(e.target.value)}
                  placeholder="e.g., Q4 Financial Report"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm text-slate-900 dark:text-white bg-slate-50 dark:bg-[#0b1120] border border-slate-200 dark:border-white/12 focus:outline-none focus:border-blue-500 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
              {urlError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
                  {urlError}
                </div>
              )}
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUrlModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/12 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={importingUrl}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50"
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
          className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Move document to folder"
          onClick={() => setMoveModalDoc(null)}
        >
          <div
            className="bg-white dark:bg-[#111c34] rounded-2xl border border-slate-200 dark:border-white/12 shadow-2xl w-full max-w-md overflow-hidden text-slate-900 dark:text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Move to Folder
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {moveModalDoc.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMoveModalDoc(null)}
                aria-label="Close move modal"
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10"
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
                      ? 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-500/15 dark:border-blue-400/40 dark:text-blue-300'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-blue-300 hover:bg-white dark:bg-white/[0.03] dark:border-white/[0.08] dark:text-slate-200 dark:hover:border-blue-400/40 dark:hover:bg-white/[0.07]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    <FolderOpen className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span className="truncate">{myPdfsName} (Main Folder)</span>
                  </span>
                  {!moveModalDoc.folderId && <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />}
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
                          ? 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-500/15 dark:border-blue-400/40 dark:text-blue-300'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-blue-300 hover:bg-white dark:bg-white/[0.03] dark:border-white/[0.08] dark:text-slate-200 dark:hover:border-blue-400/40 dark:hover:bg-white/[0.07]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 truncate">
                        <Folder className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                        <span className="truncate">{folder.name}</span>
                      </span>
                      {isCurrent && <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />}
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
                className="pt-3 border-t border-slate-200 dark:border-white/[0.08] space-y-2"
              >
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Or create a new subfolder
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={moveNewFolderName}
                    onChange={(e) => setMoveNewFolderName(e.target.value)}
                    placeholder="e.g., Invoices, Receipts..."
                    maxLength={80}
                    className="flex-1 px-3 py-2 rounded-xl text-xs text-slate-900 dark:text-white bg-slate-50 dark:bg-[#0b1120] border border-slate-200 dark:border-white/12 focus:outline-none focus:border-blue-500 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                  <button
                    type="submit"
                    disabled={!moveNewFolderName.trim()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-50"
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
          className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Share document"
          onClick={() => setShareModalDoc(null)}
        >
          <div
            className="bg-white dark:bg-[#111c34] rounded-2xl border border-slate-200 dark:border-white/12 shadow-2xl w-full max-w-md overflow-hidden text-slate-900 dark:text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Share PDF
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {shareModalDoc.title} &middot; {shareModalDoc.pageCount}{' '}
                  {shareModalDoc.pageCount === 1 ? 'page' : 'pages'} &middot;{' '}
                  {formatBytes(shareModalDoc.fileSize)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShareModalDoc(null)}
                aria-label="Close share modal"
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {shareModalDoc.driveWebViewLink ? (
                <div className="space-y-2.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Google Drive Link
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={shareModalDoc.driveWebViewLink}
                      className="flex-1 px-3 py-2 rounded-xl text-xs font-mono bg-slate-50 dark:bg-[#0b1120] border border-slate-200 dark:border-white/12 text-slate-700 dark:text-slate-200 truncate"
                    />
                    <button
                      type="button"
                      onClick={() => void handleCopyShareLink(shareModalDoc.driveWebViewLink!)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500 whitespace-nowrap"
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
                      className="btn-3d inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 dark:text-emerald-300 dark:bg-emerald-500/15 dark:border-emerald-500/30 dark:hover:bg-emerald-500/25"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Manage Access in Drive
                    </a>
                    <a
                      href={`mailto:?subject=${encodeURIComponent(shareModalDoc.title)}&body=${encodeURIComponent(`View "${shareModalDoc.title}" here: ${shareModalDoc.driveWebViewLink}`)}`}
                      className="btn-3d inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 dark:text-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.12]"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Share via Email
                    </a>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0b1120] border border-slate-200 dark:border-white/[0.08] text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  This PDF is stored privately on your device with no public URL. Download the PDF file to attach it to email, WhatsApp, or chat, or connect Google Drive to create a shareable link.
                </div>
              )}

              <div className="pt-2 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-end gap-2">
                {!driveConnected && isOnline && (
                  <button
                    type="button"
                    onClick={() => {
                      setShareModalDoc(null);
                      onConnectDrive();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 hover:border-blue-400 hover:text-slate-900 dark:text-slate-200 dark:bg-white/[0.05] dark:border-white/12 dark:hover:border-blue-400/50 dark:hover:text-white"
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
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500"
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
