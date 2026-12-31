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
import { Cartoon3DIcon } from './Cartoon3DIcon';
import {
  EditorialWireframeCanvas,
  type EditorialWireframeVariant,
} from './EditorialWireframeCanvas';
import { SiteRatingCompactBadge, SiteRatingWidget } from './SiteRatingWidget';
import {
  getUploadSizePolicy,
  openPdfWithBrowserHandle,
  supportsBrowserFileSystemAccess,
  type BrowserFileSystemFileHandle,
} from '../lib/pdfBrowserCapabilities';
import { FEATURE_PAGES, type FeatureCategory } from '../lib/featurePages';

const EDITORIAL_INDEX_COLUMNS: Array<{
  heading: string;
  categories: FeatureCategory[];
}> = [
  { heading: 'PDF Tools & Forms', categories: ['PDF Tools & Forms'] },
  { heading: 'Edit & Sign', categories: ['Edit, Read & Sign'] },
  { heading: 'OCR & Convert', categories: ['OCR & Format Conversion'] },
  { heading: 'Organize & Scan', categories: ['Organize & Optimize', 'Scan to PDF'] },
];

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
  onUploadFiles: (
    files: FileList | File[],
    nativePaths?: string[],
    browserHandles?: BrowserFileSystemFileHandle[],
  ) => void;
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
  onNavigateFeature?: (slug: string) => void;
  onNavigateLegal: (target: LegalPageKind) => void;
  onOpenDonate?: () => void;
  onTrySamplePdf?: (mode: 'read-aloud' | 'edit' | 'convert') => Promise<void>;
  onOpenDemo?: () => void;
  userDisplayName?: string | null;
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
  onAction?: 'pdf-to-image';
}

interface ToolGroupDef {
  section: WorkspaceSection;
  href: string;
  indexTag: string;
  wireframeVariant: EditorialWireframeVariant;
  title: string;
  subtitle: string;
  actions: SubToolAction[];
}

const PDF_TOOL_GROUPS: ToolGroupDef[] = [
  {
    section: 'viewer',
    href: '/editor',
    indexTag: '[01] Interactive',
    wireframeVariant: 'cube',
    title: 'Viewer, Editor & Voice Reader',
    subtitle: 'Edit text in-place, e-sign, highlight, or listen & sing aloud in 40+ languages.',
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
    indexTag: '[02] Optics',
    wireframeVariant: 'cone',
    title: 'Live Camera & Hardware Scanner',
    subtitle: 'Scan paper with webcam, phone, or USB/Wi-Fi flatbed into editable, searchable PDFs.',
    actions: [
      { label: 'Live Camera' },
      { label: 'Auto-Crop' },
      { label: 'B&W Filter' },
      { label: 'Flatbed Scan' },
    ],
  },
  {
    section: 'organizer',
    href: '/organize',
    indexTag: '[03] Structure',
    wireframeVariant: 'dodecahedron',
    title: 'Organize & Compress',
    subtitle: 'Merge multiple files, split pages, re-order, rotate, or shrink file size locally.',
    actions: [
      { label: 'Merge' },
      { label: 'Split' },
      { label: 'Rotate' },
      { label: 'Compress' },
    ],
  },
  {
    section: 'ai-studio',
    href: '/convert',
    indexTag: '[04] Intelligence',
    wireframeVariant: 'sphere',
    title: 'Smart OCR & Office Converter',
    subtitle: 'Turn scanned tables & PDFs into editable Word, Excel, PowerPoint, or 600 DPI images.',
    actions: [
      { label: 'Word (DOCX)' },
      { label: 'Excel (XLSX)' },
      { label: 'PPT' },
      { label: '600 DPI Image', onAction: 'pdf-to-image' },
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
  onNavigateFeature,
  onNavigateLegal,
  onOpenDonate,
  onTrySamplePdf,
  onOpenDemo,
  userDisplayName,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'starred' | 'offline' | string>('all');
  const [dragActive, setDragActive] = useState(false);
  const [sampleBusy, setSampleBusy] = useState<'read-aloud' | 'edit' | 'convert' | null>(null);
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
          className={`${compactButton ? 'p-1' : 'p-1.5'} transition-colors ${
            menuOpen
              ? 'bg-[#0F172A] text-[#EDF2F7] dark:bg-[#EDF2F7] dark:text-[#0F172A]'
              : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#0F172A]/6 dark:text-[#94A3B8] dark:hover:text-[#EDF2F7] dark:hover:bg-[#EDF2F7]/10'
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
            } z-40 w-44 bg-[#FFFFFF] dark:bg-[#111827] border border-[#0F172A]/30 dark:border-[#EDF2F7]/25 shadow-xl py-1 text-xs`}
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpenMenuDocId(null);
                setMoveNewFolderName('');
                setMoveModalDoc(docItem);
              }}
              className="w-full px-3 py-2 flex items-center gap-2.5 text-left font-medium text-[#0F172A] hover:bg-[#EDF2F7] hover:text-[#1D4ED8] dark:text-[#EDF2F7] dark:hover:bg-[#0F172A] dark:hover:text-[#60A5FA] transition-colors"
            >
              <FolderInput className="w-3.5 h-3.5 shrink-0" />
              <span>Move to...</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => void handleTriggerShare(docItem)}
              className="w-full px-3 py-2 flex items-center gap-2.5 text-left font-medium text-[#0F172A] hover:bg-[#EDF2F7] hover:text-[#1D4ED8] dark:text-[#EDF2F7] dark:hover:bg-[#0F172A] dark:hover:text-[#60A5FA] transition-colors"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span>Share</span>
            </button>
            <div className="my-1 border-t border-[var(--line-subtle)]" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpenMenuDocId(null);
                onDeleteDocument(docItem);
              }}
              className="w-full px-3 py-2 flex items-center gap-2.5 text-left font-semibold text-[#1D4ED8] hover:bg-[#1D4ED8]/10 dark:text-[#60A5FA] dark:hover:bg-[#60A5FA]/15 transition-colors"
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
      <div className="flex-1 flex flex-col px-4 sm:px-7 lg:px-10 pt-5 sm:pt-6 pb-8 lg:pb-10 gap-5 sm:gap-6 max-w-[1360px] w-full mx-auto">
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
          <div className="border-2 border-dashed border-[#1D4ED8] dark:border-[#60A5FA] bg-[#FFFFFF] dark:bg-[#111827] p-7 text-center">
            <Upload className="w-7 h-7 text-[#1D4ED8] dark:text-[#60A5FA] mx-auto mb-2" />
            <p className="font-display text-base font-medium text-[#0F172A] dark:text-[#EDF2F7]">
              Drop PDFs or photos here to add to {myPdfsName}
            </p>
          </div>
        )}

        {/* Variation 12 Hero Split: Editorial Masthead Copy + 3D Local Vector Engine Showcase */}
        <section
          aria-label="123PDFWORLD Overview"
          className="grid grid-cols-1 lg:grid-cols-[1fr_285px] gap-6 lg:gap-8 items-start pb-5 border-b border-[var(--line)]"
        >
          <div className="min-w-0 flex flex-col gap-3.5">
            <span className="font-mono text-[10.5px] sm:text-[11px] font-semibold tracking-[0.14em] uppercase text-[#1D4ED8] dark:text-[#60A5FA]">
              Local Browser Suite &middot; 100% Free &amp; Private &middot; No Installation
            </span>

            <div className="space-y-2">
              <h1 className="font-display text-[2rem] sm:text-[2.55rem] lg:text-[2.85rem] font-normal tracking-[-0.025em] leading-[1.06] text-[#0F172A] dark:text-[#EDF2F7]">
                Edit, Listen, Scan &amp; Convert Any PDF
              </h1>
              <p className="text-[14.5px] sm:text-[15.5px] text-[#0F172A]/85 dark:text-[#EDF2F7]/80 max-w-2xl leading-[1.5]">
                Turn PDFs into audiobooks or songs, convert scanned tables to Word &amp; Excel, edit text &amp; e-sign directly on your device with zero uploads.
              </p>
            </div>

            {/* Crisp Rectangular Editorial Action Strip */}
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-3d-prominent inline-flex items-center gap-2 px-4 py-2 text-[13.5px] font-medium tracking-[0.02em] bg-[#0F172A] text-[#EDF2F7] border border-[#0F172A] hover:bg-[#1D4ED8] hover:border-[#1D4ED8] dark:bg-[#EDF2F7] dark:text-[#0F172A] dark:border-[#EDF2F7] dark:hover:bg-[#60A5FA] dark:hover:border-[#60A5FA] dark:hover:text-white transition-all whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5 shrink-0" />
                Drop or Pick PDF / Image
              </button>
              {supportsBrowserFileSystemAccess() && (
                <button
                  type="button"
                  onClick={async () => {
                    const picked = await openPdfWithBrowserHandle();
                    if (picked && picked.files.length > 0) {
                      onUploadFiles(picked.files, undefined, picked.handles);
                    }
                  }}
                  title="Open a PDF from your computer so Save writes directly back to the original file without extra download copies"
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-[13px] font-medium bg-[#FFFFFF] text-[#0F172A] border border-[#0F172A]/55 hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:bg-[#111827] dark:text-[#EDF2F7] dark:border-[#EDF2F7]/35 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap shrink-0"
                >
                  <HardDrive className="w-3.5 h-3.5 shrink-0" />
                  Open Direct (Save In-Place)
                </button>
              )}
              <button
                type="button"
                onClick={onOpenScanner}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium bg-[#FFFFFF] text-[#0F172A] border border-[#0F172A]/45 hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:bg-[#111827] dark:text-[#EDF2F7] dark:border-[#EDF2F7]/30 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap shrink-0"
              >
                <Camera className="w-3.5 h-3.5 shrink-0" />
                Scan Photo
              </button>
              <button
                type="button"
                onClick={onCreateBlankPdf}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium bg-[#FFFFFF] text-[#0F172A] border border-[#0F172A]/45 hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:bg-[#111827] dark:text-[#EDF2F7] dark:border-[#EDF2F7]/30 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap shrink-0"
              >
                <FilePlus2 className="w-3.5 h-3.5 shrink-0" />
                Blank PDF
              </button>
              <button
                type="button"
                onClick={() => setShowUrlModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium bg-[#FFFFFF] text-[#0F172A] border border-[#0F172A]/45 hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:bg-[#111827] dark:text-[#EDF2F7] dark:border-[#EDF2F7]/30 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap shrink-0"
              >
                <Link2 className="w-3.5 h-3.5 shrink-0" />
                Import URL
              </button>
              {driveFolderUrl ? (
                <a
                  href={driveFolderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open your folder in Google Drive"
                  className="btn-3d inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium bg-[#FFFFFF] text-[#0F172A] border border-[#0F172A]/45 hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:bg-[#111827] dark:text-[#EDF2F7] dark:border-[#EDF2F7]/30 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap shrink-0"
                >
                  <Cloud className="w-3.5 h-3.5 shrink-0" />
                  Open Drive
                  <ExternalLink className="w-3 h-3 opacity-60" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={onConnectDrive}
                  disabled={!isOnline}
                  title="Connect Google Drive to sync across devices"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium bg-[#FFFFFF] text-[#0F172A] border border-[#0F172A]/45 hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:bg-[#111827] dark:text-[#EDF2F7] dark:border-[#EDF2F7]/30 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <Cloud className="w-3.5 h-3.5 shrink-0" />
                  Connect Google Drive
                </button>
              )}
            </div>

            <p className="text-[11.5px] text-[#64748B] dark:text-[#94A3B8] max-w-2xl leading-relaxed">
              <strong className="font-semibold text-[#0F172A] dark:text-[#EDF2F7]">
                Non-server free PDF service:
              </strong>{' '}
              Your files stay 100% private on your device (never uploaded to a server). Browser-memory processing supports up to{' '}
              <strong className="font-semibold text-[#0F172A] dark:text-[#EDF2F7]">
                {getUploadSizePolicy().maxMb} MB per file
              </strong>
              .
            </p>

            {/* Instant 1-Click Live Tryout Strip */}
            {onTrySamplePdf && (
              <div className="w-full max-w-3xl bg-[#FFFFFF] dark:bg-[#111827] border border-[var(--line)] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="shrink-0">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#1D4ED8] dark:text-[#60A5FA]">
                    No PDF handy? Try live in 1 click
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Instant interactive sample &mdash; zero upload needed.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={sampleBusy !== null}
                    onClick={async () => {
                      setSampleBusy('read-aloud');
                      try {
                        await onTrySamplePdf('read-aloud');
                      } finally {
                        setSampleBusy(null);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] font-medium bg-[#EDF2F7] text-[#0F172A] border border-[var(--line)] hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:bg-[#0F172A] dark:text-[#EDF2F7] dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA] transition-colors disabled:opacity-60 whitespace-nowrap"
                  >
                    <Cartoon3DIcon name="audio" size="xs" animate={false} />
                    {sampleBusy === 'read-aloud' ? 'Opening...' : 'Listen / Sing Aloud'}
                  </button>
                  <button
                    type="button"
                    disabled={sampleBusy !== null}
                    onClick={async () => {
                      setSampleBusy('convert');
                      try {
                        await onTrySamplePdf('convert');
                      } finally {
                        setSampleBusy(null);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] font-medium bg-[#EDF2F7] text-[#0F172A] border border-[var(--line)] hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:bg-[#0F172A] dark:text-[#EDF2F7] dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA] transition-colors disabled:opacity-60 whitespace-nowrap"
                  >
                    <Cartoon3DIcon name="excel" size="xs" animate={false} />
                    {sampleBusy === 'convert' ? 'Loading...' : 'Table → Word / Excel'}
                  </button>
                  <button
                    type="button"
                    disabled={sampleBusy !== null}
                    onClick={async () => {
                      setSampleBusy('edit');
                      try {
                        await onTrySamplePdf('edit');
                      } finally {
                        setSampleBusy(null);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] font-medium bg-[#EDF2F7] text-[#0F172A] border border-[var(--line)] hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:bg-[#0F172A] dark:text-[#EDF2F7] dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA] transition-colors disabled:opacity-60 whitespace-nowrap"
                  >
                    <Cartoon3DIcon name="edit" size="xs" animate={false} />
                    {sampleBusy === 'edit' ? 'Opening...' : 'Edit & E-Sign'}
                  </button>
                  {onOpenDemo && (
                    <button
                      type="button"
                      onClick={onOpenDemo}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] font-medium bg-[#EDF2F7] text-[#1D4ED8] border border-[#1D4ED8]/40 hover:bg-[#1D4ED8] hover:text-white dark:bg-[#0F172A] dark:text-[#60A5FA] dark:border-[#60A5FA]/40 dark:hover:bg-[#60A5FA] dark:hover:text-white transition-colors whitespace-nowrap"
                    >
                      <Cartoon3DIcon name="demo" size="xs" animate={false} />
                      Live Walkthrough
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Archival Search Bar + Sync Info */}
            <div className="max-w-[640px] w-full space-y-1.5 pt-0.5">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] absolute left-3.5 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={`Search ${myPdfsName}, OCR text, or summaries (Ctrl+F)...`}
                  aria-label="Search PDF library"
                  className="w-full pl-10 pr-9 py-2.5 bg-[#FFFFFF] dark:bg-[#111827] border border-[var(--line)] text-sm text-[#0F172A] dark:text-[#EDF2F7] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA] transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    data-no-3d
                    onClick={() => onSearchChange('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 p-1 text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#EDF2F7]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-[#64748B] dark:text-[#94A3B8]">
                {isOnline ? (
                  <Cloud
                    className={`w-3.5 h-3.5 shrink-0 ${
                      driveConnected ? 'text-[#1D4ED8] dark:text-[#60A5FA]' : 'text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  />
                ) : (
                  <CloudOff className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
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
                      className="inline-flex items-center gap-1 text-[#1D4ED8] dark:text-[#60A5FA] hover:underline font-semibold"
                    >
                      <RefreshCw className={`w-3 h-3 ${syncing ? 'animate-spin' : ''}`} />
                      {hasPendingMetadataSync ? 'Save to Drive' : 'Sync now'}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Framed 3D Local Vector Engine Showcase + Compact Rating */}
          <div className="w-full lg:w-[285px] shrink-0 flex flex-col gap-2.5">
            <div className="w-full h-[185px] lg:h-[215px] relative border border-[var(--line)] bg-[#FFFFFF] dark:bg-[#111827] overflow-hidden">
              <EditorialWireframeCanvas variant="hero" />
              <span className="pointer-events-none absolute top-2 right-2.5 font-mono text-[9px] uppercase tracking-[0.12em] text-[#1D4ED8] dark:text-[#60A5FA]">
                [Local · 0 Uploads]
              </span>
              <span className="pointer-events-none absolute bottom-2 left-2.5 font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#64748B] dark:text-[#94A3B8]">
                3D Local Vector Engine
              </span>
            </div>
            <SiteRatingCompactBadge />
          </div>
        </section>

        {/* 4-Column Editorial Feature Cards Row (Variation 12: [01]..[04] with 3D Wireframes) */}
        <section aria-labelledby="docflow-tools-heading" className="space-y-3">
          <h2 id="docflow-tools-heading" className="sr-only">
            PDF Tools
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
            {PDF_TOOL_GROUPS.map((group) => (
              <div
                key={group.section}
                className="card-3d bg-[#FFFFFF] dark:bg-[#111827] border border-[var(--line)] hover:border-[#0F172A] dark:hover:border-[#EDF2F7]/65 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2 pb-2 border-b border-[var(--line-subtle)]">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#1D4ED8] dark:text-[#60A5FA]">
                      {group.indexTag}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="w-[46px] h-[46px]">
                        <EditorialWireframeCanvas variant={group.wireframeVariant} />
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigateSection(group.section)}
                        aria-label={`Open ${group.title}`}
                        className="p-1 text-[#64748B] hover:text-[#1D4ED8] dark:text-[#94A3B8] dark:hover:text-[#60A5FA] transition-colors"
                      >
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <a
                    href={group.href}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigateSection(group.section);
                    }}
                    className="block group"
                  >
                    <h3 className="font-display text-[17px] font-medium text-[#0F172A] dark:text-[#EDF2F7] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors leading-[1.2]">
                      {group.title}
                    </h3>
                    <p className="text-[12.5px] text-[#334155] dark:text-[#CBD5E1] mt-1 leading-[1.4]">
                      {group.subtitle}
                    </p>
                  </a>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {group.actions.map((action) => (
                    <button
                      key={action.label}
                      type="button"
                      onClick={() =>
                        action.onAction === 'pdf-to-image'
                          ? onOpenPdfToImage()
                          : onNavigateSection(group.section)
                      }
                      className="font-mono text-[10px] px-2 py-0.5 border border-[var(--line)] bg-[#EDF2F7] text-[#0F172A] hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:bg-[#0F172A] dark:text-[#EDF2F7] dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap"
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Complete On-Device Utility Index (Variation 12 Framed 4-Column Directory) */}
        <nav
          aria-label="Complete On-Device PDF Utility Index"
          className="bg-[#FFFFFF] dark:bg-[#111827] border border-[var(--line)] p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 mb-3.5 border-b border-[var(--line-subtle)]">
            <h2 className="font-display text-[13.5px] sm:text-[14.5px] font-medium uppercase tracking-[0.06em] text-[#0F172A] dark:text-[#EDF2F7]">
              Complete {FEATURE_PAGES.length} On-Device Utility Index
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#1D4ED8] dark:text-[#60A5FA]">
                Zero Server Uploads &middot; Offline Ready
              </span>
              <a
                href="/tools"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  onNavigateSection('tools');
                }}
                className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#0F172A] dark:text-[#EDF2F7] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] underline underline-offset-2"
              >
                Open Full Suite &rarr;
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {EDITORIAL_INDEX_COLUMNS.map((col) => {
              const items = FEATURE_PAGES.filter((f) => col.categories.includes(f.category));
              if (items.length === 0) return null;
              return (
                <div key={col.heading} className="space-y-1.5">
                  <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-[#94A3B8] pb-1 border-b border-[var(--line-subtle)]">
                    {col.heading}
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 pt-0.5">
                    {items.map((feat) => (
                      <a
                        key={feat.slug}
                        href={feat.path}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                          if (!onNavigateFeature) return;
                          e.preventDefault();
                          onNavigateFeature(feat.slug);
                        }}
                        className="text-[12.5px] text-[#0F172A] dark:text-[#EDF2F7] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] hover:underline underline-offset-2 transition-colors leading-[1.45]"
                      >
                        {feat.shortLabel}
                      </a>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </nav>

        {/* Side-by-Side Workspace Library Hub + FAQ Accordion Row (expands full width when opened) */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {/* Customizable MyPDFs Library Hub */}
          <div
            aria-labelledby="mypdfs-folder-heading"
            className={`bg-[#FFFFFF] dark:bg-[#111827] border border-[var(--line)] overflow-visible transition-all ${
              myPdfsOpen ? 'lg:col-span-2' : ''
            }`}
          >
            <div className="px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMyPdfsOpen((v) => !v)}
                  aria-expanded={myPdfsOpen}
                  aria-label={myPdfsOpen ? `Collapse ${myPdfsName} folder` : `Open ${myPdfsName} folder`}
                  className="w-9 h-9 bg-[#EDF2F7] dark:bg-[#0F172A] border border-[var(--line)] text-[#0F172A] dark:text-[#EDF2F7] hover:border-[#1D4ED8] hover:text-[#1D4ED8] flex items-center justify-center transition-colors shrink-0"
                >
                  {myPdfsOpen ? <FolderOpen className="w-4 h-4" /> : <Folder className="w-4 h-4" />}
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
                        className="px-2.5 py-1 text-sm font-medium text-[#0F172A] dark:text-[#EDF2F7] bg-[#EDF2F7] dark:bg-[#0F172A] border border-[#1D4ED8] focus:outline-none w-44 sm:w-56"
                      />
                      <button
                        type="submit"
                        title="Save folder name"
                        className="p-1.5 bg-[#0F172A] text-[#EDF2F7] hover:bg-[#1D4ED8] dark:bg-[#EDF2F7] dark:text-[#0F172A]"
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
                        className="p-1.5 text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#EDF2F7]"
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
                        className="font-display text-base font-medium text-[#0F172A] dark:text-[#EDF2F7] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors truncate"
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
                        className="p-1 text-[#64748B] hover:text-[#1D4ED8] dark:text-[#94A3B8] dark:hover:text-[#60A5FA] transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums mt-0.5">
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
                      className="px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-[#EDF2F7] bg-[#EDF2F7] dark:bg-[#0F172A] border border-[var(--line)] focus:outline-none focus:border-[#1D4ED8] w-36 sm:w-44 placeholder:text-[#64748B]"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 text-xs font-medium bg-[#0F172A] text-[#EDF2F7] hover:bg-[#1D4ED8] dark:bg-[#EDF2F7] dark:text-[#0F172A]"
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowNewFolder(false)}
                      className="px-2 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#EDF2F7]"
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
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F172A] bg-[#EDF2F7] border border-[var(--line)] hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:text-[#EDF2F7] dark:bg-[#0F172A] dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    New Subfolder
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setMyPdfsOpen((v) => !v)}
                  aria-expanded={myPdfsOpen}
                  className="btn-3d-prominent inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#EDF2F7] bg-[#0F172A] border border-[#0F172A] hover:bg-[#1D4ED8] hover:border-[#1D4ED8] dark:text-[#0F172A] dark:bg-[#EDF2F7] dark:border-[#EDF2F7] dark:hover:bg-[#60A5FA] dark:hover:border-[#60A5FA] dark:hover:text-white transition-all whitespace-nowrap"
                >
                  <span>{myPdfsOpen ? 'Hide Files' : 'Open Folder'}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${myPdfsOpen ? 'rotate-180' : ''}`}
                  />
                </button>
              </div>
            </div>

            {myPdfsOpen && (
              <div className="border-t border-[var(--line)] px-4 sm:px-5 py-4 bg-[#EDF2F7]/70 dark:bg-[#0F172A]/60 space-y-4">
                {/* Filter Tabs & View Mode Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(documents.length > 0 || folders.length > 0) && (
                      <>
                        <button
                          type="button"
                          onClick={() => setFilterMode('all')}
                          className={`px-3 py-1 text-xs font-mono transition-colors whitespace-nowrap border ${
                            filterMode === 'all'
                              ? 'bg-[#0F172A] text-[#EDF2F7] border-[#0F172A] dark:bg-[#EDF2F7] dark:text-[#0F172A] dark:border-[#EDF2F7]'
                              : 'bg-[#FFFFFF] text-[#0F172A] border-[var(--line)] hover:border-[#1D4ED8] dark:bg-[#111827] dark:text-[#EDF2F7]'
                          }`}
                        >
                          All ({documents.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setFilterMode('starred')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono transition-colors whitespace-nowrap border ${
                            filterMode === 'starred'
                              ? 'bg-[#1D4ED8] text-white border-[#1D4ED8] dark:bg-[#60A5FA] dark:border-[#60A5FA]'
                              : 'bg-[#FFFFFF] text-[#0F172A] border-[var(--line)] hover:border-[#1D4ED8] dark:bg-[#111827] dark:text-[#EDF2F7]'
                          }`}
                        >
                          <Star className={`w-3 h-3 ${filterMode === 'starred' ? 'fill-white' : 'text-[#1D4ED8] dark:text-[#60A5FA]'}`} />
                          Starred ({starredCount})
                        </button>
                        <button
                          type="button"
                          onClick={() => setFilterMode('offline')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono transition-colors whitespace-nowrap border ${
                            filterMode === 'offline'
                              ? 'bg-[#0F172A] text-[#EDF2F7] border-[#0F172A] dark:bg-[#EDF2F7] dark:text-[#0F172A] dark:border-[#EDF2F7]'
                              : 'bg-[#FFFFFF] text-[#0F172A] border-[var(--line)] hover:border-[#1D4ED8] dark:bg-[#111827] dark:text-[#EDF2F7]'
                          }`}
                        >
                          <HardDrive className="w-3 h-3" />
                          Offline ({offlineCount})
                        </button>
                        {folders.map((folder) => (
                          <div key={folder.id} className="inline-flex items-center">
                            <button
                              type="button"
                              onClick={() => setFilterMode(folder.id)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono transition-colors whitespace-nowrap border ${
                                filterMode === folder.id
                                  ? 'bg-[#0F172A] text-[#EDF2F7] border-[#0F172A] dark:bg-[#EDF2F7] dark:text-[#0F172A]'
                                  : 'bg-[#FFFFFF] text-[#0F172A] border-[var(--line)] hover:border-[#1D4ED8] dark:bg-[#111827] dark:text-[#EDF2F7]'
                              }`}
                            >
                              <Folder className="w-3 h-3" />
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
                                className="ml-1 p-1 text-[#64748B] hover:text-[#1D4ED8] dark:text-[#94A3B8] dark:hover:text-[#60A5FA]"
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
                    className="inline-flex items-center gap-0.5 p-0.5 bg-[#FFFFFF] dark:bg-[#111827] border border-[var(--line)]"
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
                          className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-[#0F172A] text-[#EDF2F7] dark:bg-[#EDF2F7] dark:text-[#0F172A]'
                              : 'text-[#334155] hover:text-[#0F172A] dark:text-[#CBD5E1] dark:hover:text-[#EDF2F7]'
                          }`}
                        >
                          {opt.id === 'list' && <List className="w-3 h-3" />}
                          {opt.id === 'grid' && <LayoutGrid className="w-3 h-3" />}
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
                    <FolderOpen className="w-7 h-7 text-[#64748B] dark:text-[#94A3B8] mx-auto" />
                    <p className="text-sm font-medium text-[#334155] dark:text-[#CBD5E1]">
                      {searchQuery
                        ? 'No matching PDFs found'
                        : `${myPdfsName} is empty`}
                    </p>
                    {searchQuery ? (
                      <button
                        type="button"
                        onClick={() => onSearchChange('')}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium bg-[#0F172A] text-[#EDF2F7] hover:bg-[#1D4ED8] dark:bg-[#EDF2F7] dark:text-[#0F172A]"
                      >
                        Clear search
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium bg-[#0F172A] text-[#EDF2F7] hover:bg-[#1D4ED8] dark:bg-[#EDF2F7] dark:text-[#0F172A]"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Upload PDF to {myPdfsName}
                      </button>
                    )}
                  </div>
                ) : viewMode === 'list' ? (
                  /* List View */
                  <div className="bg-[#FFFFFF] dark:bg-[#111827] border border-[var(--line)] divide-y divide-[var(--line-subtle)] overflow-visible">
                    {filteredDocs.map((docItem) => {
                      const folderName = folders.find((f) => f.id === docItem.folderId)?.name;
                      return (
                        <div
                          key={docItem.id}
                          className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#EDF2F7]/70 dark:hover:bg-[#0F172A]/60 transition-colors"
                        >
                          <button
                            type="button"
                            data-no-3d
                            onClick={() => onOpenDocument(docItem)}
                            className="flex items-center gap-3 min-w-0 flex-1 text-left group"
                          >
                            <div className="w-9 h-11 bg-[#EDF2F7] dark:bg-[#0F172A] border border-[var(--line)] flex items-center justify-center shrink-0 overflow-hidden">
                              {docItem.thumbnailDataUrl ? (
                                <img
                                  src={docItem.thumbnailDataUrl}
                                  alt={docItem.title}
                                  className="w-full h-full object-contain p-0.5"
                                />
                              ) : (
                                <FileText className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-display text-sm font-medium text-[#0F172A] dark:text-[#EDF2F7] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] truncate">
                                {docItem.title}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10.5px] text-[#64748B] dark:text-[#94A3B8] tabular-nums mt-0.5">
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
                                    <span className="text-[#1D4ED8] dark:text-[#60A5FA] font-semibold">
                                      {docItem.lastPlatform === 'android' ? 'Drive (Android)' : 'Drive'}
                                    </span>
                                  </>
                                )}
                                {folderName && (
                                  <>
                                    <span aria-hidden="true">&middot;</span>
                                    <span className="text-[#0F172A] dark:text-[#EDF2F7] font-medium">{folderName}</span>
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
                              className="p-1.5 text-[#64748B] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors"
                            >
                              <Star className={`w-3.5 h-3.5 ${docItem.starred ? 'fill-[#1D4ED8] text-[#1D4ED8] dark:fill-[#60A5FA] dark:text-[#60A5FA]' : ''}`} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenDocument(docItem)}
                              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-[#0F172A] text-[#EDF2F7] hover:bg-[#1D4ED8] dark:bg-[#EDF2F7] dark:text-[#0F172A] dark:hover:bg-[#60A5FA] dark:hover:text-white transition-colors whitespace-nowrap"
                            >
                              <FileText className="w-3 h-3" />
                              View / Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenInTool(docItem, 'organizer')}
                              title="Organise & Compress"
                              className="hidden md:inline-flex p-1.5 text-[#64748B] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors"
                            >
                              <Wrench className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenInTool(docItem, 'ai-studio')}
                              title="Offline OCR & Converter"
                              className="hidden md:inline-flex p-1.5 text-[#64748B] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDownloadDocument(docItem)}
                              title="Download PDF"
                              className="p-1.5 text-[#64748B] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors"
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
                          className="card-3d bg-[#FFFFFF] dark:bg-[#111827] border border-[var(--line)] hover:border-[#0F172A] dark:hover:border-[#EDF2F7]/60 p-2.5 flex flex-col items-center text-center relative overflow-visible transition-all"
                        >
                          <div className="absolute top-1.5 left-1.5">
                            <button
                              type="button"
                              onClick={() => onToggleStar(docItem)}
                              title={docItem.starred ? 'Unstar' : 'Star favorite'}
                              aria-label={docItem.starred ? `Remove star from ${docItem.title}` : `Star ${docItem.title}`}
                              className="p-1 text-[#64748B] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors"
                            >
                              <Star className={`w-3 h-3 ${docItem.starred ? 'fill-[#1D4ED8] text-[#1D4ED8] dark:fill-[#60A5FA] dark:text-[#60A5FA]' : ''}`} />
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
                            <div className="w-11 h-14 bg-[#EDF2F7] dark:bg-[#0F172A] border border-[var(--line)] flex items-center justify-center overflow-hidden">
                              {docItem.thumbnailDataUrl ? (
                                <img
                                  src={docItem.thumbnailDataUrl}
                                  alt={docItem.title}
                                  className="w-full h-full object-contain p-0.5 transition-transform duration-200 group-hover:scale-105"
                                />
                              ) : (
                                <FileText className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                              )}
                            </div>
                            <span className="font-display text-xs font-medium text-[#0F172A] dark:text-[#EDF2F7] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] line-clamp-2 w-full leading-snug">
                              {docItem.title}
                            </span>
                          </button>
                          <div className="font-mono text-[10px] text-[#64748B] dark:text-[#94A3B8] tabular-nums truncate max-w-full">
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
                          className="card-3d bg-[#FFFFFF] dark:bg-[#111827] border border-[var(--line)] hover:border-[#0F172A] dark:hover:border-[#EDF2F7]/60 p-3 flex flex-col items-center text-center relative overflow-visible transition-all"
                        >
                          <div className="absolute top-2 left-2">
                            <button
                              type="button"
                              onClick={() => onToggleStar(docItem)}
                              title={docItem.starred ? 'Unstar' : 'Star favorite'}
                              aria-label={docItem.starred ? `Remove star from ${docItem.title}` : `Star ${docItem.title}`}
                              className="p-1 bg-[#EDF2F7]/90 dark:bg-[#0F172A]/80 text-[#64748B] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors"
                            >
                              <Star className={`w-3.5 h-3.5 ${docItem.starred ? 'fill-[#1D4ED8] text-[#1D4ED8] dark:fill-[#60A5FA] dark:text-[#60A5FA]' : ''}`} />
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
                            <div className="w-20 h-24 bg-[#EDF2F7] dark:bg-[#0F172A] border border-[var(--line)] flex items-center justify-center overflow-hidden">
                              {docItem.thumbnailDataUrl ? (
                                <img
                                  src={docItem.thumbnailDataUrl}
                                  alt={docItem.title}
                                  className="w-full h-full object-contain p-1 transition-transform duration-200 group-hover:scale-[1.03]"
                                />
                              ) : (
                                <FileText className="w-7 h-7 text-[#1D4ED8] dark:text-[#60A5FA]" />
                              )}
                            </div>
                            <span className="font-display text-xs sm:text-sm font-medium text-[#0F172A] dark:text-[#EDF2F7] group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] line-clamp-2 w-full leading-snug">
                              {docItem.title}
                            </span>
                          </button>

                          <div className="flex flex-wrap items-center justify-center gap-1 font-mono text-[10px] text-[#64748B] dark:text-[#94A3B8] tabular-nums mt-0.5">
                            <span>
                              {docItem.pageCount} {docItem.pageCount === 1 ? 'pg' : 'pgs'}
                            </span>
                            <span aria-hidden="true">&middot;</span>
                            <span>{formatBytes(docItem.fileSize)}</span>
                            {folderName && (
                              <>
                                <span aria-hidden="true">&middot;</span>
                                <span className="text-[#1D4ED8] dark:text-[#60A5FA] font-medium truncate max-w-[90px]">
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
                        ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'
                        : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5'
                    }
                  >
                    {filteredDocs.map((docItem) => {
                      const folderName = folders.find((f) => f.id === docItem.folderId)?.name;
                      const isLarge = viewMode === 'large';
                      return (
                        <div
                          key={docItem.id}
                          className="card-3d bg-[#FFFFFF] dark:bg-[#111827] border border-[var(--line)] overflow-visible flex flex-col hover:border-[#0F172A] dark:hover:border-[#EDF2F7]/60 transition-all relative"
                        >
                          <div
                            className={`${
                              isLarge ? 'h-64' : 'h-40'
                            } bg-[#EDF2F7]/80 dark:bg-[#0F172A]/80 border-b border-[var(--line-subtle)] relative overflow-hidden`}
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
                                  } bg-[#FFFFFF] dark:bg-[#111827] border border-[var(--line)] flex items-center justify-center`}
                                >
                                  <FileText
                                    className={`${isLarge ? 'w-8 h-8' : 'w-6 h-6'} text-[#1D4ED8] dark:text-[#60A5FA]`}
                                  />
                                </div>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleStar(docItem)}
                              title={docItem.starred ? 'Unstar' : 'Star favorite'}
                              aria-label={docItem.starred ? `Remove star from ${docItem.title}` : `Star ${docItem.title}`}
                              className="absolute top-2 right-2 p-1.5 bg-[#FFFFFF]/95 border border-[var(--line)] dark:bg-[#111827]/95 text-[#64748B] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors"
                            >
                              <Star className={`w-3.5 h-3.5 ${docItem.starred ? 'fill-[#1D4ED8] text-[#1D4ED8] dark:fill-[#60A5FA] dark:text-[#60A5FA]' : ''}`} />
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
                                } font-medium text-[#0F172A] dark:text-[#EDF2F7] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] line-clamp-1 block w-full`}
                              >
                                {docItem.title}
                              </button>
                              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10.5px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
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
                                    <span className="text-[#1D4ED8] dark:text-[#60A5FA] font-semibold">
                                      {docItem.lastPlatform === 'android' ? 'Drive (Android)' : 'Drive'}
                                    </span>
                                  </>
                                )}
                                {docItem.syncState === 'syncing' && (
                                  <>
                                    <span aria-hidden="true">&middot;</span>
                                    <span className="font-semibold">Uploading...</span>
                                  </>
                                )}
                                {docItem.syncState === 'pending' && (
                                  <>
                                    <span aria-hidden="true">&middot;</span>
                                    <span className="font-semibold">Pending</span>
                                  </>
                                )}
                                {folderName && (
                                  <>
                                    <span aria-hidden="true">&middot;</span>
                                    <span className="text-[#0F172A] dark:text-[#EDF2F7] font-medium">{folderName}</span>
                                  </>
                                )}
                              </div>
                            </div>

                            <div className="pt-2 border-t border-[var(--line-subtle)] flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => onOpenDocument(docItem)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-[#0F172A] text-[#EDF2F7] hover:bg-[#1D4ED8] dark:bg-[#EDF2F7] dark:text-[#0F172A] dark:hover:bg-[#60A5FA] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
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
                                    className="btn-3d p-1.5 text-[#64748B] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onOpenInTool(docItem, 'organizer')}
                                  title="Organise & Compress"
                                  className="p-1.5 text-[#64748B] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors"
                                >
                                  <Wrench className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onOpenInTool(docItem, 'ai-studio')}
                                  title="Offline OCR & Converter"
                                  className="p-1.5 text-[#64748B] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors"
                                >
                                  <Sparkles className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDownloadDocument(docItem)}
                                  title="Download PDF"
                                  className="p-1.5 text-[#64748B] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors"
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
            className={`bg-[#FFFFFF] dark:bg-[#111827] border border-[var(--line)] overflow-hidden transition-all ${
              faqsOpen ? 'lg:col-span-2' : ''
            }`}
          >
            <div className="px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setFaqsOpen((v) => !v)}
                  aria-expanded={faqsOpen}
                  aria-label="Toggle Frequently Asked Questions"
                  className="w-9 h-9 bg-[#EDF2F7] dark:bg-[#0F172A] border border-[var(--line)] text-[#1D4ED8] dark:text-[#60A5FA] hover:border-[#1D4ED8] flex items-center justify-center transition-colors shrink-0"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>
                <div className="min-w-0">
                  <button
                    type="button"
                    id="docflow-faq-heading"
                    onClick={() => setFaqsOpen((v) => !v)}
                    className="font-display text-base font-medium text-[#0F172A] dark:text-[#EDF2F7] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors text-left"
                  >
                    Frequently Asked Questions
                  </button>
                  <div className="font-mono text-[10.5px] text-[#64748B] dark:text-[#94A3B8] tabular-nums mt-0.5">
                    {DOCFLOW_FAQS.length} questions documented &amp; updated
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setFaqsOpen((v) => !v)}
                aria-expanded={faqsOpen}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#0F172A] bg-[#EDF2F7] border border-[var(--line)] hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:text-[#EDF2F7] dark:bg-[#0F172A] dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap shrink-0"
              >
                <span>{faqsOpen ? 'Hide FAQ' : 'Explore FAQ'}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${faqsOpen ? 'rotate-180' : ''}`}
                />
              </button>
            </div>

            {faqsOpen && (
              <div className="border-t border-[var(--line)] divide-y divide-[var(--line-subtle)] px-4 sm:px-5 bg-[#EDF2F7]/60 dark:bg-[#0F172A]/50">
                {DOCFLOW_FAQS.map((item, idx) => {
                  const isItemOpen = openFaqIndex === idx;
                  return (
                    <div key={item.question}>
                      <button
                        type="button"
                        data-no-3d
                        onClick={() => setOpenFaqIndex(isItemOpen ? null : idx)}
                        aria-expanded={isItemOpen}
                        className="w-full py-3 flex items-center justify-between gap-4 text-left"
                      >
                        <span className="font-display text-sm font-medium text-[#0F172A] dark:text-[#EDF2F7]">
                          {item.question}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#64748B] transition-transform duration-200 shrink-0 ${
                            isItemOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isItemOpen && (
                        <p className="pb-3.5 text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed max-w-3xl">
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

        {/* 5-Star Community Rating Section */}
        <SiteRatingWidget defaultName={userDisplayName} />

        {/* Policy-compliant Google AdSense Unit */}
        <GoogleAdSlot placement="library" isOnline={isOnline} isOwner={isOwner} />

        {/* Variation 12 Editorial Broadsheet Footer */}
        <footer className="mt-auto pt-4 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#64748B] dark:text-[#94A3B8]">
          <span>
            123PDFWORLD &copy; 2026 &middot; Local Client-Side PDF Architecture &middot; No Tracking
          </span>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href="/downloads"
              onClick={(e) => {
                e.preventDefault();
                onNavigateSection('downloads');
              }}
              className="inline-flex items-center gap-1.5 text-[#0F172A] hover:text-[#1D4ED8] dark:text-[#EDF2F7] dark:hover:text-[#60A5FA] transition-colors"
            >
              <Laptop className="w-3.5 h-3.5" />
              Offline App
            </a>
            {onOpenDonate && (
              <button
                type="button"
                data-no-3d
                onClick={onOpenDonate}
                className="inline-flex items-center gap-1.5 text-[#1D4ED8] hover:underline dark:text-[#60A5FA] transition-colors"
              >
                <Heart className="w-3.5 h-3.5" />
                Donate &amp; Support
              </button>
            )}
            <a
              href="/support"
              onClick={(e) => {
                e.preventDefault();
                onNavigateLegal('support');
              }}
              className="text-[#0F172A] hover:text-[#1D4ED8] dark:text-[#EDF2F7] dark:hover:text-[#60A5FA] transition-colors"
            >
              Support
            </a>
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                onNavigateLegal('about');
              }}
              className="text-[#0F172A] hover:text-[#1D4ED8] dark:text-[#EDF2F7] dark:hover:text-[#60A5FA] transition-colors"
            >
              About
            </a>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigateLegal('privacy-policy');
              }}
              className="text-[#0F172A] hover:text-[#1D4ED8] dark:text-[#EDF2F7] dark:hover:text-[#60A5FA] transition-colors"
            >
              Privacy Notice
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigateLegal('terms-and-conditions');
              }}
              className="text-[#0F172A] hover:text-[#1D4ED8] dark:text-[#EDF2F7] dark:hover:text-[#60A5FA] transition-colors"
            >
              Terms
            </a>
          </div>
        </footer>
      </div>

      {/* Public URL Import Modal */}
      {showUrlModal && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/55 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] dark:bg-[#111827] border border-[#0F172A]/35 dark:border-[#EDF2F7]/25 shadow-2xl w-full max-w-md overflow-hidden text-[#0F172A] dark:text-[#EDF2F7]">
            <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between">
              <h3 className="font-display text-base font-medium">
                Import PDF from Public URL
              </h3>
              <button
                type="button"
                onClick={() => setShowUrlModal(false)}
                className="font-mono text-[11px] uppercase tracking-wider text-[#64748B] hover:text-[#1D4ED8] dark:text-[#94A3B8] dark:hover:text-[#60A5FA]"
              >
                Close
              </button>
            </div>
            <form onSubmit={handleUrlSubmit} className="p-5 space-y-4">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                  Google Drive, Dropbox, or Direct PDF URL
                </label>
                <input
                  type="url"
                  required
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://drive.google.com/file/d/.../view"
                  className="w-full px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#EDF2F7] bg-[#EDF2F7] dark:bg-[#0F172A] border border-[var(--line)] focus:outline-none focus:border-[#1D4ED8] placeholder:text-[#64748B]"
                />
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1.5">
                  Ensure Google Drive or Dropbox sharing is set to &ldquo;Anyone with the link&rdquo;.
                </p>
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                  Document Title (optional)
                </label>
                <input
                  type="text"
                  value={urlTitle}
                  onChange={(e) => setUrlTitle(e.target.value)}
                  placeholder="e.g., Q4 Financial Report"
                  className="w-full px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#EDF2F7] bg-[#EDF2F7] dark:bg-[#0F172A] border border-[var(--line)] focus:outline-none focus:border-[#1D4ED8] placeholder:text-[#64748B]"
                />
              </div>
              {urlError && (
                <div className="p-3 bg-[#1D4ED8]/10 border border-[#1D4ED8]/40 text-xs text-[#1D4ED8] dark:text-[#60A5FA]">
                  {urlError}
                </div>
              )}
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUrlModal(false)}
                  className="px-4 py-2 text-xs font-medium text-[#0F172A] dark:text-[#EDF2F7] border border-[var(--line)] hover:border-[#1D4ED8]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={importingUrl}
                  className="px-4 py-2 text-xs font-medium text-[#EDF2F7] bg-[#0F172A] hover:bg-[#1D4ED8] dark:bg-[#EDF2F7] dark:text-[#0F172A] dark:hover:bg-[#60A5FA] dark:hover:text-white disabled:opacity-50"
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
          className="fixed inset-0 z-50 bg-[#0F172A]/55 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Move document to folder"
          onClick={() => setMoveModalDoc(null)}
        >
          <div
            className="bg-[#FFFFFF] dark:bg-[#111827] border border-[#0F172A]/35 dark:border-[#EDF2F7]/25 shadow-2xl w-full max-w-md overflow-hidden text-[#0F172A] dark:text-[#EDF2F7]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-display text-base font-medium">
                  Move to Folder
                </h3>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate mt-0.5">
                  {moveModalDoc.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMoveModalDoc(null)}
                aria-label="Close move modal"
                className="p-1.5 text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#EDF2F7]"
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
                  className={`w-full px-3.5 py-2.5 border flex items-center justify-between gap-2 text-left text-sm font-medium transition-colors ${
                    !moveModalDoc.folderId
                      ? 'bg-[#0F172A] border-[#0F172A] text-[#EDF2F7] dark:bg-[#EDF2F7] dark:border-[#EDF2F7] dark:text-[#0F172A]'
                      : 'bg-[#EDF2F7] border-[var(--line)] text-[#0F172A] hover:border-[#1D4ED8] dark:bg-[#0F172A] dark:text-[#EDF2F7]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    <FolderOpen className="w-4 h-4 shrink-0" />
                    <span className="truncate">{myPdfsName} (Main Folder)</span>
                  </span>
                  {!moveModalDoc.folderId && <Check className="w-4 h-4 shrink-0" />}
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
                      className={`w-full px-3.5 py-2.5 border flex items-center justify-between gap-2 text-left text-sm font-medium transition-colors ${
                        isCurrent
                          ? 'bg-[#0F172A] border-[#0F172A] text-[#EDF2F7] dark:bg-[#EDF2F7] dark:border-[#EDF2F7] dark:text-[#0F172A]'
                          : 'bg-[#EDF2F7] border-[var(--line)] text-[#0F172A] hover:border-[#1D4ED8] dark:bg-[#0F172A] dark:text-[#EDF2F7]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 truncate">
                        <Folder className="w-4 h-4 shrink-0" />
                        <span className="truncate">{folder.name}</span>
                      </span>
                      {isCurrent && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = moveNewFolderName.trim();
                  if (!trimmed) return;
                  onCreateFolder(trimmed, '#1D4ED8');
                  setMoveNewFolderName('');
                }}
                className="pt-3 border-t border-[var(--line)] space-y-2"
              >
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                  Or create a new subfolder
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={moveNewFolderName}
                    onChange={(e) => setMoveNewFolderName(e.target.value)}
                    placeholder="e.g., Invoices, Receipts..."
                    maxLength={80}
                    className="flex-1 px-3 py-2 text-xs text-[#0F172A] dark:text-[#EDF2F7] bg-[#EDF2F7] dark:bg-[#0F172A] border border-[var(--line)] focus:outline-none focus:border-[#1D4ED8] placeholder:text-[#64748B]"
                  />
                  <button
                    type="submit"
                    disabled={!moveNewFolderName.trim()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#0F172A] text-[#EDF2F7] hover:bg-[#1D4ED8] dark:bg-[#EDF2F7] dark:text-[#0F172A] disabled:opacity-50"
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
          className="fixed inset-0 z-50 bg-[#0F172A]/55 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Share document"
          onClick={() => setShareModalDoc(null)}
        >
          <div
            className="bg-[#FFFFFF] dark:bg-[#111827] border border-[#0F172A]/35 dark:border-[#EDF2F7]/25 shadow-2xl w-full max-w-md overflow-hidden text-[#0F172A] dark:text-[#EDF2F7]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-display text-base font-medium">
                  Share PDF
                </h3>
                <p className="font-mono text-[10.5px] text-[#64748B] dark:text-[#94A3B8] truncate mt-0.5">
                  {shareModalDoc.title} &middot; {shareModalDoc.pageCount}{' '}
                  {shareModalDoc.pageCount === 1 ? 'page' : 'pages'} &middot;{' '}
                  {formatBytes(shareModalDoc.fileSize)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShareModalDoc(null)}
                aria-label="Close share modal"
                className="p-1.5 text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#EDF2F7]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {shareModalDoc.driveWebViewLink ? (
                <div className="space-y-2.5">
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                    Google Drive Link
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={shareModalDoc.driveWebViewLink}
                      className="flex-1 px-3 py-2 text-xs font-mono bg-[#EDF2F7] dark:bg-[#0F172A] border border-[var(--line)] text-[#0F172A] dark:text-[#EDF2F7] truncate"
                    />
                    <button
                      type="button"
                      onClick={() => void handleCopyShareLink(shareModalDoc.driveWebViewLink!)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#0F172A] text-[#EDF2F7] hover:bg-[#1D4ED8] dark:bg-[#EDF2F7] dark:text-[#0F172A] whitespace-nowrap"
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
                      className="btn-3d inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F172A] bg-[#EDF2F7] border border-[var(--line)] hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:text-[#EDF2F7] dark:bg-[#0F172A]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Manage Access in Drive
                    </a>
                    <a
                      href={`mailto:?subject=${encodeURIComponent(shareModalDoc.title)}&body=${encodeURIComponent(`View "${shareModalDoc.title}" here: ${shareModalDoc.driveWebViewLink}`)}`}
                      className="btn-3d inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F172A] bg-[#EDF2F7] border border-[var(--line)] hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:text-[#EDF2F7] dark:bg-[#0F172A]"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Share via Email
                    </a>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 bg-[#EDF2F7] dark:bg-[#0F172A] border border-[var(--line)] text-xs text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                  This PDF is stored privately on your device with no public URL. Download the PDF file to attach it to email, WhatsApp, or chat, or connect Google Drive to create a shareable link.
                </div>
              )}

              <div className="pt-2 border-t border-[var(--line)] flex flex-wrap items-center justify-end gap-2">
                {!driveConnected && isOnline && (
                  <button
                    type="button"
                    onClick={() => {
                      setShareModalDoc(null);
                      onConnectDrive();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0F172A] bg-[#EDF2F7] border border-[var(--line)] hover:border-[#1D4ED8] dark:text-[#EDF2F7] dark:bg-[#0F172A]"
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
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#0F172A] text-[#EDF2F7] hover:bg-[#1D4ED8] dark:bg-[#EDF2F7] dark:text-[#0F172A] dark:hover:bg-[#60A5FA] dark:hover:text-white"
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
