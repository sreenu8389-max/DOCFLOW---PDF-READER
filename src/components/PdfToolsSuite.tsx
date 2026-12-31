import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignLeft,
  Archive,
  Award,
  Calendar,
  Check,
  CheckSquare,
  ChevronDown,
  CircleDot,
  Clock,
  Code2,
  Copy,
  Crop,
  Download,
  Droplets,
  EyeOff,
  FileCode2,
  FileDiff,
  FileSpreadsheet,
  FileText,
  FolderPlus,
  Grid2x2,
  Hash,
  Layers,
  Link2,
  ListChecks,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  MousePointer2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  PenTool,
  Play,
  Presentation,
  Printer,
  ShieldAlert,
  ShieldCheck,
  TextCursorInput,
  Trash2,
  Type,
  Unlock,
  Upload,
  Wrench,
  XCircle,
} from 'lucide-react';
import { zipSync } from 'fflate';
import type { DocFlowDocument, SourceType } from '../types/docflow';
import {
  compressPdf,
  convertPdfToPrintReady,
  organizePdf,
  triggerDownload,
} from '../lib/pdfEngine';
import {
  formatFileSizeMb,
  getNonServerFileSizeNotice,
  getUploadSizePolicy,
  validateUploadFileSize,
  validateUploadFilesBatch,
  yieldToMainThread,
} from '../lib/pdfBrowserCapabilities';
import { runPdfPreflight, type PdfPreflightReport } from '../lib/pdfPreflight';
import { idbGetPdfBytes } from '../lib/indexedDb';
import { INDIC_ACRO_FONT_OPTIONS, type IndicAcroFontChoice } from '../lib/indicPdfFonts';
import {
  completeBackgroundTask,
  failBackgroundTask,
  startBackgroundTask,
  updateBackgroundTask,
} from '../lib/backgroundTasks';
import {
  addPageNumbersToPdf,
  addWatermarkToPdf,
  applyIrreversibleRedactions,
  convertPdfToMarkdown,
  convertPdfToPdfA2b,
  cropPdfPages,
  repairPdfOffline,
  unlockPdfOffline,
  type PageNumberFormat,
  type PageNumberPosition,
} from '../lib/pdfCoreTools';
import {
  convertExcelToPdf,
  convertHtmlToPdf,
  convertPowerPointToPdf,
  convertWordDocxToPdf,
  parseExcelToEditableSheets,
  parseWordDocxToBlocks,
  renderEditableDocBlocksToPdf,
  renderEditableSheetsToPdf,
} from '../lib/officeToPdfEngine';
import {
  buildComparisonReportPdf,
  buildOmrOptionLabels,
  comparePdfDocuments,
  computeOmrBoundingBox,
  fillAndCreatePdfForm,
  generateStandaloneOmrSheetPdf,
  getOmrBubbleCode,
  inspectPdfFormFields,
  isLikelyNonCoreFieldName,
  type AcroFormFontFamily,
  type AcroFormTextAlign,
  type DirectTextEditSpec,
  type InspectedFormField,
  type NewAcroFormFieldSpec,
  type OmrOptionMode,
  type PdfComparisonReport,
  type TimedFormSessionConfig,
} from '../lib/pdfFormsAndCompare';
import { UI_LANGUAGES, useI18n, type TranslationKey } from '../lib/i18n';
import { getFeaturePathForToolId } from '../lib/featurePages';
import { encryptPdfOffline } from '../lib/pdfSecurity';
import {
  sealPdfWithBlockchain,
  verifyLocalBlockchainLedger,
  verifyPdfBlockchainSeal,
  type BlockchainVerificationResult,
  type PdfBlockchainBlock,
} from '../lib/pdfBlockchain';
import {
  evaluateSubmittedOmrPdfBytes,
  exportOmrReportsToCsv,
  parseQuickAnswerKeyText,
  type OmrAnswerKeyConfig,
  type OmrEvaluationMode,
  type OmrEvaluationReport,
} from '../lib/omrAnswerKey';
import { OmrScorecardModal } from './OmrScorecardModal';
import PdfToolLivePreview, { type FormDesignerToolMode } from './PdfToolLivePreview';
import { OfficeFormDraftEditor, type OfficeFormDraftState } from './OfficeFormDraftEditor';

export type PdfToolId =
  | 'page-numbers'
  | 'watermark'
  | 'crop'
  | 'protect'
  | 'unlock'
  | 'repair'
  | 'pdfa'
  | 'markdown'
  | 'word-to-pdf'
  | 'excel-to-pdf'
  | 'ppt-to-pdf'
  | 'html-to-pdf'
  | 'forms'
  | 'omr-generator'
  | 'compare'
  | 'redact'
  | 'print-ready'
  | 'batch-process';

interface ToolMeta {
  id: PdfToolId;
  category: 'Core PDF' | 'Convert to PDF' | 'Pro & Security';
  label: string;
  labelKey: TranslationKey;
  shortDesc: string;
  needsPdfInput: boolean;
  icon: React.ComponentType<{ className?: string }>;
}

const CATEGORY_KEY_MAP: Record<ToolMeta['category'], TranslationKey> = {
  'Core PDF': 'tools.catCore',
  'Convert to PDF': 'tools.catConvert',
  'Pro & Security': 'tools.catPro',
};

const TOOL_ITEMS: ToolMeta[] = [
  {
    id: 'page-numbers',
    category: 'Core PDF',
    label: 'Add Page Numbers',
    labelKey: 'tools.pageNumbers',
    shortDesc: 'Stamp sequential numbering in header or footer margins.',
    needsPdfInput: true,
    icon: Hash,
  },
  {
    id: 'watermark',
    category: 'Core PDF',
    label: 'Add Watermark',
    labelKey: 'tools.watermark',
    shortDesc: 'Overlay diagonal text or logo watermarks (single or tiled, all scripts).',
    needsPdfInput: true,
    icon: Droplets,
  },
  {
    id: 'crop',
    category: 'Core PDF',
    label: 'Crop PDF',
    labelKey: 'tools.crop',
    shortDesc: 'Trim outer page margins cleanly across all or selected pages.',
    needsPdfInput: true,
    icon: Crop,
  },
  {
    id: 'protect',
    category: 'Pro & Security',
    label: 'Protect & Blockchain Seal',
    labelKey: 'tools.protect',
    shortDesc: 'Protect PDFs with 128-bit password encryption and tamper-evident SHA-256 Merkle Blockchain Integrity Seals & verification.',
    needsPdfInput: true,
    icon: ShieldCheck,
  },
  {
    id: 'unlock',
    category: 'Core PDF',
    label: 'Unlock PDF',
    labelKey: 'tools.unlock',
    shortDesc: 'Remove open passwords and editing restrictions offline.',
    needsPdfInput: true,
    icon: Unlock,
  },
  {
    id: 'repair',
    category: 'Core PDF',
    label: 'Repair PDF',
    labelKey: 'tools.repair',
    shortDesc: 'Fix damaged headers, xref tables, and rebuild ISO 32000-2.',
    needsPdfInput: true,
    icon: Wrench,
  },
  {
    id: 'pdfa',
    category: 'Core PDF',
    label: 'PDF to PDF/A-2b',
    labelKey: 'tools.pdfa',
    shortDesc: 'Convert to ISO 19005-2 archival format with sRGB ICC profile & language tag.',
    needsPdfInput: true,
    icon: Archive,
  },
  {
    id: 'markdown',
    category: 'Core PDF',
    label: 'PDF to Markdown',
    labelKey: 'tools.markdown',
    shortDesc: 'Extract headings, lists, paragraphs, and tables as clean UTF-8 .md.',
    needsPdfInput: true,
    icon: FileCode2,
  },
  {
    id: 'word-to-pdf',
    category: 'Convert to PDF',
    label: 'Word to PDF',
    labelKey: 'tools.wordToPdf',
    shortDesc: 'Convert .docx documents into clean paginated PDF locally (all world scripts).',
    needsPdfInput: false,
    icon: FileText,
  },
  {
    id: 'excel-to-pdf',
    category: 'Convert to PDF',
    label: 'Excel to PDF',
    labelKey: 'tools.excelToPdf',
    shortDesc: 'Convert .xlsx, .xls, or .csv sheets with auto-fit Unicode tables.',
    needsPdfInput: false,
    icon: FileSpreadsheet,
  },
  {
    id: 'ppt-to-pdf',
    category: 'Convert to PDF',
    label: 'PowerPoint to PDF',
    labelKey: 'tools.pptToPdf',
    shortDesc: 'Convert .pptx slide decks preserving exact slide dimensions & scripts.',
    needsPdfInput: false,
    icon: Presentation,
  },
  {
    id: 'html-to-pdf',
    category: 'Convert to PDF',
    label: 'HTML to PDF',
    labelKey: 'tools.htmlToPdf',
    shortDesc: 'Turn .html files or pasted markup into structured multilingual PDF pages.',
    needsPdfInput: false,
    icon: Code2,
  },
  {
    id: 'forms',
    category: 'Pro & Security',
    label: 'PDF Forms',
    labelKey: 'tools.forms',
    shortDesc:
      'Edit PDF text directly, place fillable fields, convert lines into dropdowns, add word-limited descriptive boxes, or upload Word/Excel to turn into a fillable PDF.',
    needsPdfInput: true,
    icon: CheckSquare,
  },
  {
    id: 'omr-generator',
    category: 'Pro & Security',
    label: 'OMR Answer Sheet',
    labelKey: 'tools.omrGenerator',
    shortDesc:
      'Generate a ready-to-fill interactive OMR Answer Sheet PDF directly—no document upload needed. Customize questions (1–500) and options (A–Z, 1–99, 0–99, True/False, or Custom).',
    needsPdfInput: false,
    icon: Grid2x2,
  },
  {
    id: 'compare',
    category: 'Pro & Security',
    label: 'Compare PDF',
    labelKey: 'tools.compare',
    shortDesc: 'Side-by-side visual pixel diff and line-by-line Unicode text comparison.',
    needsPdfInput: false,
    icon: FileDiff,
  },
  {
    id: 'redact',
    category: 'Pro & Security',
    label: 'Permanent Redact',
    labelKey: 'tools.redact',
    shortDesc: 'Irreversibly burn sensitive text, emails, phones, or SSNs.',
    needsPdfInput: true,
    icon: EyeOff,
  },
  {
    id: 'print-ready',
    category: 'Core PDF',
    label: 'Print-Ready PDF',
    labelKey: 'tools.printReady',
    shortDesc:
      'Convert PDFs to calibrated Full Color, True Grayscale, or Ink-Saver High-Contrast B&W at 150 or 300 DPI with CMYK/font preflight check.',
    needsPdfInput: true,
    icon: Printer,
  },
  {
    id: 'batch-process',
    category: 'Pro & Security',
    label: 'Batch PDF Processor',
    labelKey: 'tools.batchProcess',
    shortDesc:
      'Process multiple PDFs sequentially with automatic memory cleanup (Compress, Watermark, Page Numbers, Rotate, Unlock, Grayscale) and download as one ZIP.',
    needsPdfInput: false,
    icon: Layers,
  },
];

interface PdfToolsSuiteProps {
  documents: DocFlowDocument[];
  activeDoc: DocFlowDocument | null;
  activeBytes: Uint8Array | null;
  initialToolId?: PdfToolId;
  onSelectedToolChange?: (toolId: PdfToolId) => void;
  onSelectDoc: (doc: DocFlowDocument) => Promise<void> | void;
  onSaveNewPdf: (bytes: Uint8Array, title: string, sourceType: SourceType) => Promise<void>;
  onUploadFiles?: (files: FileList | File[]) => void;
  onFormsFocusModeChange?: (focused: boolean) => void;
}

const CATEGORIES: Array<ToolMeta['category']> = ['Core PDF', 'Convert to PDF', 'Pro & Security'];

function formatBytes(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

export const PdfToolsSuite: React.FC<PdfToolsSuiteProps> = ({
  documents,
  activeDoc,
  activeBytes,
  initialToolId,
  onSelectedToolChange,
  onSelectDoc,
  onSaveNewPdf,
  onUploadFiles,
  onFormsFocusModeChange,
}) => {
  const { t, meta: uiLangMeta } = useI18n();
  const [selectedTool, setSelectedTool] = useState<PdfToolId>(initialToolId || 'page-numbers');

  useEffect(() => {
    if (initialToolId && initialToolId !== selectedTool) {
      setSelectedTool(initialToolId);
    }
  }, [initialToolId]);

  const handleSelectTool = (toolId: PdfToolId) => {
    setSelectedTool(toolId);
    onSelectedToolChange?.(toolId);
  };
  const [toolSearch, setToolSearch] = useState('');
  const [toolsSidebarCollapsed, setToolsSidebarCollapsed] = useState(false);
  // Collapses top app toolbars & non-form chrome while designing PDF Forms
  const [formsFocusMode, setFormsFocusMode] = useState(true);
  const [showFormsInspector, setShowFormsInspector] = useState(true);

  // Editable Word / Excel Pre-PDF Draft Studio state (adjust spaces & MCQs before PDF conversion!)
  const [officeFormDraft, setOfficeFormDraft] = useState<OfficeFormDraftState | null>(null);
  const [showOfficeDraftEditor, setShowOfficeDraftEditor] = useState(false);

  // Local uploaded PDF override (or Word/Excel converted into PDF for Form Designer)
  const [localPdfBytes, setLocalPdfBytes] = useState<Uint8Array | null>(null);
  const [localPdfName, setLocalPdfName] = useState<string>('');
  const [localConvertedFrom, setLocalConvertedFrom] = useState<string | null>(null);
  const [pdfPassword, setPdfPassword] = useState('');

  // Shared live preview state
  const [previewPage, setPreviewPage] = useState(1);
  const [previewSource, setPreviewSource] = useState<'input' | 'output'>('input');

  // Processing & result state
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultInfo, setResultInfo] = useState<{
    summary: string;
    details?: string[];
    pdfBytes?: Uint8Array;
    suggestedFilename?: string;
    savedToLibrary?: boolean;
  } | null>(null);

  // 1. Page Numbers options
  const [pnPosition, setPnPosition] = useState<PageNumberPosition>('bottom-center');
  const [pnFormat, setPnFormat] = useState<PageNumberFormat>('page-x-of-n');
  const [pnStartPage, setPnStartPage] = useState(1);
  const [pnStartNumber, setPnStartNumber] = useState(1);
  const [pnFontSize, setPnFontSize] = useState(11);
  const [pnMarginPt, setPnMarginPt] = useState(28);
  const [pnColorHex, setPnColorHex] = useState('#334155');
  const [pnPageRange, setPnPageRange] = useState('all');

  // 2. Watermark options
  const [wmMode, setWmMode] = useState<'text' | 'image'>('text');
  const [wmText, setWmText] = useState('CONFIDENTIAL');
  const [wmImageUrl, setWmImageUrl] = useState<string>('');
  const [wmOpacity, setWmOpacity] = useState(0.22);
  const [wmAngle, setWmAngle] = useState(45);
  const [wmFontSize, setWmFontSize] = useState(48);
  const [wmColorHex, setWmColorHex] = useState('#64748B');
  const [wmTiled, setWmTiled] = useState(false);
  const [wmPageRange, setWmPageRange] = useState('all');

  // 3. Crop options
  const [cropTop, setCropTop] = useState(36);
  const [cropRight, setCropRight] = useState(36);
  const [cropBottom, setCropBottom] = useState(36);
  const [cropLeft, setCropLeft] = useState(36);
  const [cropUnit, setCropUnit] = useState<'pt' | 'mm' | 'in'>('pt');
  const [cropPageRange, setCropPageRange] = useState('all');

  // 6. PDF/A options
  const [pdfaTitle, setPdfaTitle] = useState('');
  const [pdfaAuthor, setPdfaAuthor] = useState('');
  const [pdfaLang, setPdfaLang] = useState('');

  // 7. Markdown output
  const [mdIncludeBreaks, setMdIncludeBreaks] = useState(true);
  const [mdIncludePageNums, setMdIncludePageNums] = useState(false);
  const [mdOutput, setMdOutput] = useState<string>('');
  const [mdCopied, setMdCopied] = useState(false);

  // 8-11. Office & HTML to PDF state
  const [officeFile, setOfficeFile] = useState<{ name: string; bytes: Uint8Array } | null>(null);
  const [excelOrientation, setExcelOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [htmlInput, setHtmlInput] = useState(
    '<h1>Quarterly Report</h1>\n<p>Prepared offline with 123PDFWORLD.</p>\n<ul>\n  <li>ISO 32000-2 compliant output</li>\n  <li>Zero server uploads</li>\n</ul>\n<table>\n  <tr><th>Metric</th><th>Q1</th><th>Q2</th></tr>\n  <tr><td>Revenue</td><td>$120,000</td><td>$148,500</td></tr>\n</table>',
  );
  const [htmlPageSize, setHtmlPageSize] = useState<'a4' | 'letter'>('a4');
  const [htmlLandscape, setHtmlLandscape] = useState(false);

  // 12. PDF Forms & Visual Direct-Edit Designer state
  const [formFields, setFormFields] = useState<InspectedFormField[]>([]);
  const [formValues, setFormValues] = useState<Record<string, string | boolean>>({});
  const [formPageCount, setFormPageCount] = useState(1);
  const [formLoadedForKey, setFormLoadedForKey] = useState<string>('');
  const [newFormFields, setNewFormFields] = useState<NewAcroFormFieldSpec[]>([]);
  const [textEdits, setTextEdits] = useState<DirectTextEditSpec[]>([]);
  const [formToolMode, setFormToolMode] = useState<FormDesignerToolMode>('select');
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [selectedTextEditId, setSelectedTextEditId] = useState<string | null>(null);
  const [defaultMaxWords, setDefaultMaxWords] = useState<number>(100);
  const [formDisablePaste, setFormDisablePaste] = useState(false);
  const [formIndicFont, setFormIndicFont] = useState<IndicAcroFontChoice>('auto');
  const [formWasFlattenedHint, setFormWasFlattenedHint] = useState(false);
  // Optional Start button gate, countdown timer & selective Non-Core field lock settings
  const [formRequireStart, setFormRequireStart] = useState(false);
  const [formStartButtonLabel, setFormStartButtonLabel] = useState('Start Test / Form');
  const [formEnableTimer, setFormEnableTimer] = useState(false);
  const [formUseFixedTime, setFormUseFixedTime] = useState(true);
  const [formDurationMinutes, setFormDurationMinutes] = useState(90);
  const [formAutoSaveAndLock, setFormAutoSaveAndLock] = useState(true);
  const [formNonCoreNames, setFormNonCoreNames] = useState<string[]>([]);
  const hadImportedSessionRef = useRef<boolean>(false);
  const importedFieldSnapshotsRef = useRef<Record<string, string>>({});
  const importedOriginalNamesRef = useRef<string[]>([]);

  // Quick OMR Answer Sheet Grid generator state
  const [showOmrGridBuilder, setShowOmrGridBuilder] = useState(false);
  const [omrGridCount, setOmrGridCount] = useState(10);
  const [omrGridPreset, setOmrGridPreset] = useState<'ABCD' | 'ABCDE' | 'TF' | '12345'>('ABCD');
  const [omrGridCols, setOmrGridCols] = useState<1 | 2>(2);
  const [omrGridColor, setOmrGridColor] = useState('#0f172a');

  // 13. Compare PDF state
  const [cmpFileA, setCmpFileA] = useState<{ name: string; bytes: Uint8Array } | null>(null);
  const [cmpFileB, setCmpFileB] = useState<{ name: string; bytes: Uint8Array } | null>(null);
  const [cmpReport, setCmpReport] = useState<PdfComparisonReport | null>(null);
  const [cmpSelectedPage, setCmpSelectedPage] = useState(1);
  const [cmpViewMode, setCmpViewMode] = useState<'overlay' | 'side-by-side' | 'text'>('overlay');

  // 14. Permanent Redact state
  const [redactKeywords, setRedactKeywords] = useState('');
  const [redactEmails, setRedactEmails] = useState(true);
  const [redactPhones, setRedactPhones] = useState(false);
  const [redactSsn, setRedactSsn] = useState(false);
  const [redactLabel, setRedactLabel] = useState('REDACTED');

  // 15. Print-Ready PDF state
  const [printColorMode, setPrintColorMode] = useState<'color' | 'grayscale' | 'bw'>('grayscale');
  const [printDpi, setPrintDpi] = useState<150 | 300>(150);
  const [printProgress, setPrintProgress] = useState<{ done: number; total: number } | null>(null);
  const [printPreflight, setPrintPreflight] = useState<PdfPreflightReport | null>(null);

  // 16. Sequential Batch PDF Processor state
  const [batchFiles, setBatchFiles] = useState<
    Array<{
      id: string;
      name: string;
      size: number;
      bytes: Uint8Array;
      status: 'pending' | 'running' | 'done' | 'error';
      note?: string;
    }>
  >([]);
  const [batchOp, setBatchOp] = useState<
    | 'compress-recommended'
    | 'compress-extreme'
    | 'watermark'
    | 'page-numbers'
    | 'rotate'
    | 'unlock'
    | 'print-grayscale'
  >('compress-recommended');
  const [batchWatermarkText, setBatchWatermarkText] = useState('CONFIDENTIAL');
  const [batchRotateDeg, setBatchRotateDeg] = useState<90 | 180 | 270>(90);
  const [batchPassword, setBatchPassword] = useState('');
  const [batchProgress, setBatchProgress] = useState<{ done: number; total: number; currentName: string } | null>(null);
  const [batchZipOutput, setBatchZipOutput] = useState<{ bytes: Uint8Array; filename: string; count: number } | null>(
    null,
  );

  // Standalone OMR Answer Sheet Generator state (no document upload required)
  const [omrTitle, setOmrTitle] = useState('OMR Answer Sheet');
  const [omrSubtitle, setOmrSubtitle] = useState('');
  const [omrQuestionCount, setOmrQuestionCount] = useState(50);
  const [omrStartNumber, setOmrStartNumber] = useState(1);
  const [omrOptionMode, setOmrOptionMode] = useState<OmrOptionMode>('letters');
  const [omrOptionCount, setOmrOptionCount] = useState(4);
  const [omrCustomOptions, setOmrCustomOptions] = useState('A, B, C, D, E');
  const [omrMultiSelect, setOmrMultiSelect] = useState(false);
  const [omrColumns, setOmrColumns] = useState(0); // 0 = Auto
  const [omrBubbleSize, setOmrBubbleSize] = useState(15);
  const [omrInkColor, setOmrInkColor] = useState('#0f172a');
  const [omrPageSize, setOmrPageSize] = useState<'A4' | 'Letter'>('A4');
  const [omrIncludeStudentHeader, setOmrIncludeStudentHeader] = useState(true);
  const [omrShowRegMarks, setOmrShowRegMarks] = useState(true);

  // Hidden Prefilled OMR Answer Key state (Standalone OMR Generator + 1-Click Evaluator)
  const [omrSubTab, setOmrSubTab] = useState<'create' | 'evaluate'>('create');
  const [omrEnableKey, setOmrEnableKey] = useState(false);
  const [omrKeyText, setOmrKeyText] = useState('');
  const [omrKeyMode, setOmrKeyMode] = useState<OmrEvaluationMode>('evaluator-password');
  const [omrKeyPassword, setOmrKeyPassword] = useState('');
  const [omrMarksCorrect, setOmrMarksCorrect] = useState(1);
  const [omrNegativeMarks, setOmrNegativeMarks] = useState(0);

  // Hidden Prefilled OMR Answer Key state for Fillable PDF Forms tool
  const [formOmrEnableKey, setFormOmrEnableKey] = useState(false);
  const [formOmrKeyText, setFormOmrKeyText] = useState('');
  const [formOmrKeyMode, setFormOmrKeyMode] = useState<OmrEvaluationMode>('evaluator-password');
  const [formOmrKeyPassword, setFormOmrKeyPassword] = useState('');
  const [formOmrMarksCorrect, setFormOmrMarksCorrect] = useState(1);
  const [formOmrNegativeMarks, setFormOmrNegativeMarks] = useState(0);

  // 1-Click OMR Evaluator state
  const [evalFiles, setEvalFiles] = useState<Array<{ name: string; bytes: Uint8Array }>>([]);
  const [evalPassword, setEvalPassword] = useState('');
  const [evalBusy, setEvalBusy] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [evalReports, setEvalReports] = useState<
    Array<{ fileName: string; report?: OmrEvaluationReport; error?: string }>
  >([]);
  const [activeEvalModalReport, setActiveEvalModalReport] = useState<OmrEvaluationReport | null>(null);

  // Protect & Blockchain Seal tool state
  const [protectTab, setProtectTab] = useState<'seal' | 'verify'>('seal');
  const [protectEnablePassword, setProtectEnablePassword] = useState(false);
  const [protectUserPassword, setProtectUserPassword] = useState('');
  const [protectOwnerPassword, setProtectOwnerPassword] = useState('');
  const [protectAllowPrint, setProtectAllowPrint] = useState(true);
  const [protectAllowCopy, setProtectAllowCopy] = useState(false);
  const [protectEnableBlockchain, setProtectEnableBlockchain] = useState(true);
  const [protectBcIssuer, setProtectBcIssuer] = useState('');
  const [protectBcNote, setProtectBcNote] = useState('');
  const [protectLastProof, setProtectLastProof] = useState<PdfBlockchainBlock | null>(null);
  const [protectVerifyResult, setProtectVerifyResult] = useState<BlockchainVerificationResult | null>(null);
  const [protectVerifyBusy, setProtectVerifyBusy] = useState(false);
  const [protectExternalProofJson, setProtectExternalProofJson] = useState<string | null>(null);
  const [protectLedgerAudit, setProtectLedgerAudit] = useState<{
    valid: boolean;
    blockCount: number;
    brokenAtIndex?: number;
  } | null>(null);

  const omrPreviewOptions = useMemo(
    () => buildOmrOptionLabels(omrOptionMode, omrOptionCount, omrCustomOptions),
    [omrOptionMode, omrOptionCount, omrCustomOptions],
  );
  const omrParsedKeyCount = useMemo(
    () => Object.keys(parseQuickAnswerKeyText(omrKeyText, omrStartNumber)).length,
    [omrKeyText, omrStartNumber],
  );
  const formOmrParsedKeyCount = useMemo(
    () => Object.keys(parseQuickAnswerKeyText(formOmrKeyText, 1)).length,
    [formOmrKeyText],
  );

  const activeAbortRef = useRef<AbortController | null>(null);
  const batchUploadRef = useRef<HTMLInputElement | null>(null);
  const pdfUploadRef = useRef<HTMLInputElement | null>(null);
  const libraryUploadRef = useRef<HTMLInputElement | null>(null);
  const officeUploadRef = useRef<HTMLInputElement | null>(null);

  const effectivePdfBytes = localPdfBytes || activeBytes;
  const effectivePdfTitle = localPdfName || activeDoc?.title || 'Document';
  const effectiveKey = `${effectivePdfTitle}_${effectivePdfBytes?.byteLength || 0}`;

  const currentToolMeta = useMemo(
    () => TOOL_ITEMS.find((t) => t.id === selectedTool) || TOOL_ITEMS[0],
    [selectedTool],
  );

  const filteredTools = useMemo(() => {
    const q = toolSearch.trim().toLowerCase();
    if (!q) return TOOL_ITEMS;
    return TOOL_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        t(item.labelKey).toLowerCase().includes(q) ||
        item.shortDesc.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        t(CATEGORY_KEY_MAP[item.category]).toLowerCase().includes(q),
    );
  }, [toolSearch, uiLangMeta.code]);

  // Reset transient feedback when switching tools; auto-collapse PDF tools sidebar & top chrome during PDF Forms editing
  useEffect(() => {
    setErrorMsg(null);
    setResultInfo(null);
    setPreviewSource('input');
    setPreviewPage(1);
    const inForms = selectedTool === 'forms';
    setToolsSidebarCollapsed(inForms);
    if (inForms) {
      setFormsFocusMode(true);
    }
  }, [selectedTool]);

  const isFormsFocused = selectedTool === 'forms' && formsFocusMode;

  useEffect(() => {
    onFormsFocusModeChange?.(isFormsFocused);
  }, [isFormsFocused, onFormsFocusModeChange]);

  useEffect(() => {
    return () => {
      onFormsFocusModeChange?.(false);
    };
  }, [onFormsFocusModeChange]);

  // Reset page when active document changes
  useEffect(() => {
    setPreviewPage(1);
    setPreviewSource('input');
  }, [effectiveKey]);

  // Auto-inspect form fields when Forms tool is active and PDF changes
  useEffect(() => {
    if (selectedTool !== 'forms' || !effectivePdfBytes) return;
    if (formLoadedForKey === effectiveKey) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await inspectPdfFormFields(effectivePdfBytes, pdfPassword);
        if (cancelled) return;
        setFormPageCount(res.pageCount);
        setFormFields(res.fields);
        setFormWasFlattenedHint(res.wasFlattenedHint);
        const initVals: Record<string, string | boolean> = {};
        res.fields.forEach((f) => {
          initVals[f.name] = f.value;
        });
        setFormValues(initVals);

        // Load all existing PDF form fields onto the visual Form Designer canvas so users can
        // select, drag, resize, reformat, delete, or add new fields alongside them!
        const snapshots: Record<string, string> = {};
        const origNames: string[] = [];
        for (const spec of res.editableSpecs) {
          const { isNonCore: _ignoreNonCore, ...snapshotSpec } = spec;
          void _ignoreNonCore;
          snapshots[spec.id] = JSON.stringify(snapshotSpec);
          if (spec.originalFieldName) {
            origNames.push(spec.originalFieldName);
          }
        }
        importedFieldSnapshotsRef.current = snapshots;
        importedOriginalNamesRef.current = origNames;
        setNewFormFields(res.editableSpecs);
        setSelectedFieldId(null);

        // Restore embedded Start-gate & Timer config if present in uploaded PDF
        if (res.sessionConfig && (res.sessionConfig.requireStartButton || res.sessionConfig.lockedAfterExpiry)) {
          hadImportedSessionRef.current = true;
          if (res.sessionConfig.requireStartButton && !res.sessionConfig.lockedAfterExpiry) {
            setFormRequireStart(true);
            setFormStartButtonLabel(res.sessionConfig.startButtonLabel || 'Start Test / Form');
            setFormEnableTimer(Boolean(res.sessionConfig.enableTimer));
            setFormUseFixedTime((res.sessionConfig.durationMinutes || 0) > 0);
            setFormDurationMinutes(res.sessionConfig.durationMinutes > 0 ? res.sessionConfig.durationMinutes : 90);
            setFormAutoSaveAndLock(res.sessionConfig.autoSaveAndLockOnExpiry !== false);
            setFormNonCoreNames(res.sessionConfig.nonCoreFieldNames || []);
          } else {
            // Imported PDF was previously expired/locked — reset Start gate off so re-building unlocks cleanly
            setFormRequireStart(false);
            setFormEnableTimer(false);
            setFormUseFixedTime(true);
            setFormDurationMinutes(90);
            setFormAutoSaveAndLock(true);
            setFormNonCoreNames(
              res.sessionConfig.nonCoreFieldNames?.length
                ? res.sessionConfig.nonCoreFieldNames
                : res.editableSpecs
                    .filter((s) => isLikelyNonCoreFieldName(s.name, s.kind))
                    .map((s) => s.name),
            );
          }
        } else {
          hadImportedSessionRef.current = false;
          setFormRequireStart(false);
          setFormEnableTimer(false);
          setFormUseFixedTime(true);
          setFormDurationMinutes(90);
          setFormAutoSaveAndLock(true);
          setFormNonCoreNames(
            res.editableSpecs
              .filter((s) => isLikelyNonCoreFieldName(s.name, s.kind))
              .map((s) => s.name),
          );
        }
        setFormLoadedForKey(effectiveKey);
      } catch {
        if (!cancelled) {
          setFormFields([]);
          setFormValues({});
          setFormWasFlattenedHint(false);
          hadImportedSessionRef.current = false;
          setFormRequireStart(false);
          setFormEnableTimer(false);
          setFormNonCoreNames([]);
          importedFieldSnapshotsRef.current = {};
          importedOriginalNamesRef.current = [];
          setNewFormFields([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedTool, effectivePdfBytes, effectiveKey, formLoadedForKey, pdfPassword]);

  // Pre-fill Compare A with active document if empty
  useEffect(() => {
    if (selectedTool === 'compare' && !cmpFileA && activeBytes && activeDoc) {
      setCmpFileA({ name: `${activeDoc.title}.pdf`, bytes: activeBytes });
    }
  }, [selectedTool, cmpFileA, activeBytes, activeDoc]);

  useEffect(() => {
    if (selectedTool !== 'print-ready' || !effectivePdfBytes) {
      setPrintPreflight(null);
      return;
    }
    let cancelled = false;
    void runPdfPreflight(effectivePdfBytes)
      .then((rep) => {
        if (!cancelled) setPrintPreflight(rep);
      })
      .catch(() => {
        if (!cancelled) setPrintPreflight(null);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedTool, effectivePdfBytes]);

  const handleLocalPdfSelect = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setResultInfo(null);
    const sizeCheck = validateUploadFileSize(file);
    if (!sizeCheck.ok) {
      setErrorMsg(sizeCheck.error || 'File exceeds the browser size limit.');
      return;
    }
    const lower = file.name.toLowerCase();
    const rawBytes = new Uint8Array(await file.arrayBuffer());

    // Open uploaded Word (.docx) in Editable Docs Layout Studio FIRST (do not immediately bake into rigid PDF!)
    if (lower.endsWith('.docx')) {
      setBusy(true);
      try {
        const title = file.name.replace(/\.docx$/i, '');
        if (selectedTool === 'forms') {
          const blocks = await parseWordDocxToBlocks(rawBytes);
          setOfficeFormDraft({
            kind: 'docx',
            sourceFileName: file.name,
            title,
            blocks,
            docOptions: {
              title,
              lang: uiLangMeta.bcp47,
              pageSize: 'a4',
              landscape: false,
              marginPt: 44,
              baseFontSize: 10.5,
              lineSpacing: 1.46,
              paragraphGapPt: 6,
            },
          });
          setShowOfficeDraftEditor(true);
          setLocalConvertedFrom(`Word Docs Editor (${file.name})`);
        } else {
          const res = await convertWordDocxToPdf(rawBytes, title, uiLangMeta.bcp47);
          setLocalPdfBytes(res.bytes);
          setLocalPdfName(title);
          setLocalConvertedFrom(`Word (${file.name})`);
          setOfficeFormDraft(null);
          setShowOfficeDraftEditor(false);
          setFormLoadedForKey('');
          setNewFormFields([]);
          setTextEdits([]);
          setSelectedFieldId(null);
          setSelectedTextEditId(null);
          setPreviewPage(1);
          setPreviewSource('input');
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to load Word file.');
      } finally {
        setBusy(false);
      }
      return;
    }

    // Open uploaded Excel / CSV in Editable Sheets Layout Studio FIRST (do not immediately bake into rigid PDF!)
    if (lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.csv')) {
      setBusy(true);
      try {
        const title = file.name.replace(/\.(xlsx|xls|csv)$/i, '');
        if (selectedTool === 'forms') {
          const sheets = parseExcelToEditableSheets(rawBytes);
          setOfficeFormDraft({
            kind: 'excel',
            sourceFileName: file.name,
            title,
            sheets,
            sheetOptions: {
              orientation: 'auto',
              title,
              lang: uiLangMeta.bcp47,
              fontSize: 9,
            },
          });
          setShowOfficeDraftEditor(true);
          setLocalConvertedFrom(`Excel Sheets Editor (${file.name})`);
        } else {
          const res = await convertExcelToPdf(rawBytes, file.name, {
            orientation: 'auto',
            title,
            lang: uiLangMeta.bcp47,
          });
          setLocalPdfBytes(res.bytes);
          setLocalPdfName(title);
          setLocalConvertedFrom(`Excel (${file.name})`);
          setOfficeFormDraft(null);
          setShowOfficeDraftEditor(false);
          setFormLoadedForKey('');
          setNewFormFields([]);
          setTextEdits([]);
          setSelectedFieldId(null);
          setSelectedTextEditId(null);
          setPreviewPage(1);
          setPreviewSource('input');
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to load Excel spreadsheet.');
      } finally {
        setBusy(false);
      }
      return;
    }

    setLocalPdfBytes(rawBytes);
    setLocalPdfName(file.name.replace(/\.pdf$/i, ''));
    setLocalConvertedFrom(null);
    setOfficeFormDraft(null);
    setShowOfficeDraftEditor(false);
    setFormLoadedForKey('');
    setNewFormFields([]);
    setTextEdits([]);
    setSelectedFieldId(null);
    setSelectedTextEditId(null);
    setPreviewPage(1);
    setPreviewSource('input');
  };

  const handleConvertOfficeDraftToPdf = async () => {
    if (!officeFormDraft) return;
    setBusy(true);
    setErrorMsg(null);
    setResultInfo(null);
    try {
      const res =
        officeFormDraft.kind === 'docx'
          ? await renderEditableDocBlocksToPdf(officeFormDraft.blocks || [], {
              ...(officeFormDraft.docOptions || {}),
              title: officeFormDraft.title,
              lang: uiLangMeta.bcp47,
            })
          : await renderEditableSheetsToPdf(officeFormDraft.sheets || [], {
              ...(officeFormDraft.sheetOptions || {}),
              title: officeFormDraft.title,
              lang: uiLangMeta.bcp47,
            });

      // CRITICAL: Compute exact effectiveKey & set formLoadedForKey to it so the auto-inspect
      // useEffect does NOT overwrite res.generatedFields (OMR Bubbles, Line Bubbles, Text Box,
      // Description Box, Signature, etc.) with [] from the freshly rendered base PDF!
      const nextKey = `${officeFormDraft.title}_${res.bytes.byteLength}`;
      importedFieldSnapshotsRef.current = {};
      importedOriginalNamesRef.current = [];
      hadImportedSessionRef.current = false;

      setFormLoadedForKey(nextKey);
      setLocalPdfBytes(res.bytes);
      setLocalPdfName(officeFormDraft.title);
      setLocalConvertedFrom(
        officeFormDraft.kind === 'docx'
          ? `Docs Layout (${officeFormDraft.sourceFileName})`
          : `Sheets Layout (${officeFormDraft.sourceFileName})`,
      );
      setFormPageCount(res.pageCount);
      setFormFields([]);
      setFormValues({});
      setFormWasFlattenedHint(false);
      setNewFormFields(res.generatedFields);
      setFormNonCoreNames(
        res.generatedFields
          .filter((f) => isLikelyNonCoreFieldName(f.name, f.kind))
          .map((f) => f.name),
      );
      setTextEdits([]);
      setSelectedFieldId(res.generatedFields[0]?.id || null);
      setSelectedTextEditId(null);
      setShowOfficeDraftEditor(false);
      setPreviewPage(1);
      setPreviewSource('input');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to convert Docs/Sheets layout into PDF form.');
    } finally {
      setBusy(false);
    }
  };

  const handleOpenResultInForms = () => {
    if (!resultInfo?.pdfBytes) return;
    const title = (resultInfo.suggestedFilename || effectivePdfTitle).replace(/\.pdf$/i, '');
    setLocalPdfBytes(resultInfo.pdfBytes);
    setLocalPdfName(title);
    setLocalConvertedFrom(`Converted via ${currentToolMeta.label}`);
    setFormLoadedForKey('');
    setNewFormFields([]);
    setTextEdits([]);
    setSelectedFieldId(null);
    setSelectedTextEditId(null);
    setFormToolMode('select');
    setSelectedTool('forms');
    setPreviewPage(1);
    setPreviewSource('input');
  };

  const handleOfficeFileSelect = async (file: File | undefined) => {
    if (!file) return;
    const sizeCheck = validateUploadFileSize(file);
    if (!sizeCheck.ok) {
      setErrorMsg(sizeCheck.error || 'File exceeds the browser size limit.');
      return;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    setOfficeFile({ name: file.name, bytes });
    setErrorMsg(null);
    setResultInfo(null);
    setPreviewSource('input');
  };

  const handleBatchFilesSelect = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);
    setBatchZipOutput(null);
    const rawFiles = Array.from(fileList).filter((f) => f.name.toLowerCase().endsWith('.pdf'));
    if (rawFiles.length === 0) {
      setErrorMsg('Select one or more PDF files for batch processing.');
      return;
    }
    const batchCheck = validateUploadFilesBatch(rawFiles);
    if (batchCheck.rejected.length > 0) {
      setErrorMsg(batchCheck.rejected[0].reason);
    }
    const loaded: Array<{
      id: string;
      name: string;
      size: number;
      bytes: Uint8Array;
      status: 'pending' | 'running' | 'done' | 'error';
    }> = [];
    for (const f of batchCheck.accepted) {
      const bytes = new Uint8Array(await f.arrayBuffer());
      loaded.push({
        id: `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
        name: f.name,
        size: f.size,
        bytes,
        status: 'pending',
      });
    }
    if (loaded.length > 0) {
      setBatchFiles((prev) => [...prev, ...loaded]);
    }
  };

  const handleAddLibraryToBatch = async () => {
    setErrorMsg(null);
    setBatchZipOutput(null);
    const policy = getUploadSizePolicy();
    let totalBytes = batchFiles.reduce((acc, f) => acc + f.size, 0);
    const added: Array<{
      id: string;
      name: string;
      size: number;
      bytes: Uint8Array;
      status: 'pending' | 'running' | 'done' | 'error';
    }> = [];
    for (const doc of documents) {
      if (batchFiles.some((b) => b.name === `${doc.title}.pdf`)) continue;
      const bytes = await idbGetPdfBytes(doc.id);
      if (!bytes) continue;
      if (bytes.byteLength > policy.maxBytes) continue;
      if (totalBytes + bytes.byteLength > policy.maxBatchTotalBytes) {
        setErrorMsg(
          `Batch memory cap reached (${policy.maxBatchTotalMb} MB max in browser). Remaining files were skipped to prevent tab crash.`,
        );
        break;
      }
      totalBytes += bytes.byteLength;
      added.push({
        id: `lib_${doc.id}`,
        name: doc.title.toLowerCase().endsWith('.pdf') ? doc.title : `${doc.title}.pdf`,
        size: bytes.byteLength,
        bytes: new Uint8Array(bytes),
        status: 'pending',
      });
    }
    if (added.length > 0) {
      setBatchFiles((prev) => [...prev, ...added]);
    } else if (documents.length === 0) {
      setErrorMsg('No PDFs in Library yet. Upload local PDFs using the button above.');
    }
  };

  const handleLoadLibraryDocForCompare = async (docId: string, slot: 'A' | 'B') => {
    const doc = documents.find((d) => d.id === docId);
    if (!doc) return;
    const blob = await idbGetPdfBytes(doc.id);
    if (!blob) {
      setErrorMsg(`"${doc.title}" is not cached locally yet. Open it from Library first.`);
      return;
    }
    const payload = { name: `${doc.title}.pdf`, bytes: new Uint8Array(blob) };
    if (slot === 'A') setCmpFileA(payload);
    else setCmpFileB(payload);
    setCmpReport(null);
    setErrorMsg(null);
  };

  const handleSaveOutputToLibrary = async () => {
    if (!resultInfo?.pdfBytes || !resultInfo.suggestedFilename) return;
    setBusy(true);
    try {
      // Pin current designer PDF locally before updating global Library activeDoc so saving
      // never resets or reloads the Form Designer canvas!
      if (selectedTool === 'forms' && !localPdfBytes && effectivePdfBytes) {
        setLocalPdfBytes(effectivePdfBytes);
        setLocalPdfName(effectivePdfTitle);
      }
      const cleanTitle = resultInfo.suggestedFilename.replace(/\.pdf$/i, '');
      await onSaveNewPdf(resultInfo.pdfBytes, cleanTitle, 'upload');
      setResultInfo((prev) => (prev ? { ...prev, savedToLibrary: true } : null));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save PDF to library.');
    } finally {
      setBusy(false);
    }
  };

  const runSelectedTool = async () => {
    setErrorMsg(null);
    setResultInfo(null);
    setBusy(true);
    const taskId = startBackgroundTask({
      title: currentToolMeta.label,
      detail: `Processing ${effectivePdfTitle}...`,
      section: 'tools',
      progress: 20,
    });

    try {
      const baseName = effectivePdfTitle.replace(/\.pdf$/i, '');

      if (selectedTool === 'page-numbers') {
        if (!effectivePdfBytes) throw new Error('Select or upload a PDF document first.');
        const out = await addPageNumbersToPdf(effectivePdfBytes, {
          position: pnPosition,
          format: pnFormat,
          startPage: pnStartPage,
          startNumber: pnStartNumber,
          fontSize: pnFontSize,
          marginPt: pnMarginPt,
          colorHex: pnColorHex,
          pageRange: pnPageRange,
          password: pdfPassword,
        });
        setResultInfo({
          summary: `Added page numbers (${formatBytes(out.byteLength)})`,
          pdfBytes: out,
          suggestedFilename: `${baseName}_numbered.pdf`,
        });
      } else if (selectedTool === 'watermark') {
        if (!effectivePdfBytes) throw new Error('Select or upload a PDF document first.');
        const out = await addWatermarkToPdf(effectivePdfBytes, {
          mode: wmMode,
          text: wmText,
          imageDataUrl: wmImageUrl,
          opacity: wmOpacity,
          angleDeg: wmAngle,
          fontSize: wmFontSize,
          colorHex: wmColorHex,
          tiled: wmTiled,
          pageRange: wmPageRange,
          password: pdfPassword,
        });
        setResultInfo({
          summary: `Applied ${wmTiled ? 'tiled ' : ''}${wmMode} watermark (${formatBytes(out.byteLength)})`,
          pdfBytes: out,
          suggestedFilename: `${baseName}_watermarked.pdf`,
        });
      } else if (selectedTool === 'crop') {
        if (!effectivePdfBytes) throw new Error('Select or upload a PDF document first.');
        const out = await cropPdfPages(effectivePdfBytes, {
          top: cropTop,
          right: cropRight,
          bottom: cropBottom,
          left: cropLeft,
          unit: cropUnit,
          pageRange: cropPageRange,
          password: pdfPassword,
        });
        setResultInfo({
          summary: `Cropped margins cleanly (${formatBytes(out.byteLength)})`,
          pdfBytes: out,
          suggestedFilename: `${baseName}_cropped.pdf`,
        });
      } else if (selectedTool === 'protect') {
        if (!effectivePdfBytes) throw new Error('Select or upload a PDF document first.');
        if (!protectEnablePassword && !protectEnableBlockchain) {
          throw new Error('Enable at least one protection mode: Blockchain Integrity Seal or 128-bit Password Lock.');
        }
        let workingBytes = effectivePdfBytes;
        const detailsList: string[] = [];
        if (protectEnablePassword) {
          if (!protectUserPassword.trim() && !protectOwnerPassword.trim()) {
            throw new Error('Enter an Open Password or Owner Permission Password.');
          }
          workingBytes = await encryptPdfOffline(workingBytes, {
            userPassword: protectUserPassword.trim(),
            ownerPassword: protectOwnerPassword.trim() || undefined,
            existingPassword: pdfPassword || undefined,
            permissions: {
              allowPrint: protectAllowPrint,
              allowCopy: protectAllowCopy,
              allowModify: false,
              allowAnnotate: false,
            },
          });
          detailsList.push('Encrypted with 128-bit RC4 PDF security handler.');
        }
        if (protectEnableBlockchain) {
          const sealed = await sealPdfWithBlockchain(workingBytes, {
            fileName: effectivePdfTitle,
            issuer: protectBcIssuer.trim() || '123PDFWORLD User',
            note: protectBcNote.trim() || undefined,
          });
          workingBytes = sealed.sealedBytes;
          setProtectLastProof(sealed.block);
          detailsList.push(
            `Blockchain Block #${sealed.block.blockIndex} sealed · Merkle Root: ${sealed.block.merkleRoot.slice(0, 20)}… (${sealed.block.chunkCount} chunks).`,
          );
          detailsList.push(
            `Block Hash: ${sealed.block.blockHash.slice(0, 28)}… (PoW Nonce ${sealed.block.nonce}). Any 1-byte modification is immediately detected.`,
          );
        } else {
          setProtectLastProof(null);
        }
        setResultInfo({
          summary: protectEnableBlockchain && protectEnablePassword
            ? `PDF encrypted (128-bit) & Blockchain-Sealed (${formatBytes(workingBytes.byteLength)})`
            : protectEnableBlockchain
              ? `PDF sealed with SHA-256 Merkle Blockchain Proof (${formatBytes(workingBytes.byteLength)})`
              : `PDF protected with 128-bit password (${formatBytes(workingBytes.byteLength)})`,
          details: detailsList,
          pdfBytes: workingBytes,
          suggestedFilename: protectEnableBlockchain
            ? `${baseName}_blockchain_sealed.pdf`
            : `${baseName}_protected.pdf`,
        });
      } else if (selectedTool === 'unlock') {
        if (!effectivePdfBytes) throw new Error('Select or upload a PDF document first.');
        const res = await unlockPdfOffline(effectivePdfBytes, pdfPassword);
        setResultInfo({
          summary: res.wasEncrypted
            ? `Unlocked ${res.pageCount} page(s) — encryption & restrictions removed.`
            : `Document was already unencrypted; saved clean ISO 32000-2 copy (${res.pageCount} pages).`,
          pdfBytes: res.bytes,
          suggestedFilename: `${baseName}_unlocked.pdf`,
        });
      } else if (selectedTool === 'repair') {
        if (!effectivePdfBytes) throw new Error('Select or upload a PDF document first.');
        const res = await repairPdfOffline(effectivePdfBytes, pdfPassword);
        setResultInfo({
          summary: `Repaired ${res.pageCount} page(s) (${formatBytes(res.bytes.byteLength)})`,
          details: res.actions,
          pdfBytes: res.bytes,
          suggestedFilename: `${baseName}_repaired.pdf`,
        });
      } else if (selectedTool === 'pdfa') {
        if (!effectivePdfBytes) throw new Error('Select or upload a PDF document first.');
        const res = await convertPdfToPdfA2b(effectivePdfBytes, {
          title: pdfaTitle || baseName,
          author: pdfaAuthor || undefined,
          lang: pdfaLang || uiLangMeta.bcp47,
          password: pdfPassword,
        });
        setResultInfo({
          summary: `Archived ${res.pageCount} page(s) to ${res.standard} (${formatBytes(res.bytes.byteLength)})`,
          details: res.checklist,
          pdfBytes: res.bytes,
          suggestedFilename: `${baseName}_PDFA2b.pdf`,
        });
      } else if (selectedTool === 'markdown') {
        if (!effectivePdfBytes) throw new Error('Select or upload a PDF document first.');
        const res = await convertPdfToMarkdown(effectivePdfBytes, {
          includePageBreaks: mdIncludeBreaks,
          includePageNumbers: mdIncludePageNums,
          password: pdfPassword,
        });
        setMdOutput(res.markdown);
        setResultInfo({
          summary: `Extracted ${res.wordCount.toLocaleString()} words across ${res.pageCount} page(s) into Markdown.`,
        });
      } else if (selectedTool === 'word-to-pdf') {
        if (!officeFile) throw new Error('Please upload a .docx Word file first.');
        const title = officeFile.name.replace(/\.docx$/i, '');
        const res = await convertWordDocxToPdf(officeFile.bytes, title, uiLangMeta.bcp47);
        setResultInfo({
          summary: `Converted Word document into ${res.pageCount} PDF page(s) (${formatBytes(res.bytes.byteLength)})`,
          pdfBytes: res.bytes,
          suggestedFilename: `${title}.pdf`,
        });
      } else if (selectedTool === 'excel-to-pdf') {
        if (!officeFile) throw new Error('Please upload an .xlsx, .xls, or .csv spreadsheet first.');
        const title = officeFile.name.replace(/\.(xlsx|xls|csv)$/i, '');
        const res = await convertExcelToPdf(officeFile.bytes, officeFile.name, {
          orientation: excelOrientation,
          title,
          lang: uiLangMeta.bcp47,
        });
        setResultInfo({
          summary: `Converted ${res.sheetCount} sheet(s) into ${res.pageCount} PDF page(s) (${formatBytes(res.bytes.byteLength)})`,
          pdfBytes: res.bytes,
          suggestedFilename: `${title}.pdf`,
        });
      } else if (selectedTool === 'ppt-to-pdf') {
        if (!officeFile) throw new Error('Please upload a .pptx PowerPoint presentation first.');
        const title = officeFile.name.replace(/\.pptx$/i, '');
        const res = await convertPowerPointToPdf(officeFile.bytes, title, uiLangMeta.bcp47);
        setResultInfo({
          summary: `Converted ${res.pageCount} slide(s) to PDF (${formatBytes(res.bytes.byteLength)})`,
          pdfBytes: res.bytes,
          suggestedFilename: `${title}.pdf`,
        });
      } else if (selectedTool === 'html-to-pdf') {
        const res = await convertHtmlToPdf(htmlInput, {
          pageSize: htmlPageSize,
          landscape: htmlLandscape,
          lang: uiLangMeta.bcp47,
        });
        setResultInfo({
          summary: `Rendered HTML into ${res.pageCount} PDF page(s) (${formatBytes(res.bytes.byteLength)})`,
          pdfBytes: res.bytes,
          suggestedFilename: 'html_document.pdf',
        });
      } else if (selectedTool === 'forms') {
        if (!effectivePdfBytes) throw new Error('Select or upload a PDF, Word, or Excel document first.');

        // Diff current designer fields against the imported snapshot so untouched existing fields
        // remain 100% intact (preserving their circular OMR bubbles & formatting), while modified
        // or deleted existing fields are cleanly updated/removed!
        const snapshots = importedFieldSnapshotsRef.current;
        const brandNewFields = newFormFields.filter((f) => !f.isExisting);
        const modifiedExistingFields = newFormFields.filter((f) => {
          if (!f.isExisting) return false;
          const { isNonCore: _ignoreNonCore, ...currentComparable } = f;
          void _ignoreNonCore;
          return snapshots[f.id] !== JSON.stringify(currentComparable);
        });
        const remainingOriginalNames = new Set(
          newFormFields
            .filter((f) => f.isExisting && f.originalFieldName)
            .map((f) => f.originalFieldName!),
        );
        const deletedExistingNames = importedOriginalNamesRef.current.filter(
          (origName) => !remainingOriginalNames.has(origName),
        );

        let sessionConfigArg: TimedFormSessionConfig | null | undefined = undefined;
        if (formRequireStart) {
          const allFieldNames = new Set(newFormFields.map((f) => f.name));
          const nonCoreSelected = formNonCoreNames.filter((n) => allFieldNames.has(n));
          sessionConfigArg = {
            sessionId: `df_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
            requireStartButton: true,
            enableTimer: formEnableTimer,
            durationMinutes:
              formEnableTimer && formUseFixedTime
                ? Math.max(1, Math.min(1440, Math.round(formDurationMinutes || 60)))
                : 0,
            autoSaveAndLockOnExpiry: formEnableTimer && formUseFixedTime ? formAutoSaveAndLock : false,
            nonCoreFieldNames: nonCoreSelected,
            startButtonLabel: formStartButtonLabel.trim() || 'Start Test / Form',
          };
        } else if (hadImportedSessionRef.current || formFields.some((f) => f.readOnly)) {
          // Ensure preparing/saving a fillable PDF without Start gate NEVER leaves any fields locked/read-only
          sessionConfigArg = null;
        }

        let formAnswerKeyArg: OmrAnswerKeyConfig | undefined = undefined;
        if (formOmrEnableKey) {
          const parsedAnswers = parseQuickAnswerKeyText(formOmrKeyText, 1);
          if (Object.keys(parsedAnswers).length === 0) {
            throw new Error('Hidden OMR Answer Key is enabled, but no valid answers were parsed (example: 1:A, 2:B, 3:C).');
          }
          if (formOmrKeyMode === 'evaluator-password' && !formOmrKeyPassword.trim()) {
            throw new Error('Enter an Evaluator Password for password-protected OMR evaluation.');
          }
          formAnswerKeyArg = {
            enabled: true,
            answers: parsedAnswers,
            marksPerCorrect: Math.max(0.25, Number(formOmrMarksCorrect) || 1),
            negativeMarks: Math.max(0, Number(formOmrNegativeMarks) || 0),
            evaluationMode: formOmrKeyMode,
            evaluatorPassword:
              formOmrKeyMode === 'evaluator-password' ? formOmrKeyPassword.trim() : undefined,
          };
        }

        // Fillable PDF Designer ALWAYS outputs a live editable AcroForm PDF (flatten: false)
        // so users can never accidentally lock/flatten fillable fields while preparing a form!
        const res = await fillAndCreatePdfForm(effectivePdfBytes, {
          updates: formValues,
          newFields: brandNewFields,
          modifiedFields: modifiedExistingFields,
          deletedFieldNames: deletedExistingNames,
          sessionConfig: sessionConfigArg,
          textEdits,
          flatten: false,
          disablePaste: formDisablePaste,
          addGeneratorFooter: true,
          indicFontChoice: formIndicFont,
          password: pdfPassword,
          answerKey: formAnswerKeyArg,
        });
        const editPart = res.textEditCount > 0 ? ` and ${res.textEditCount} direct text edit(s)` : '';
        const modPart =
          modifiedExistingFields.length > 0 || deletedExistingNames.length > 0
            ? ` · ${modifiedExistingFields.length} modified, ${deletedExistingNames.length} removed`
            : '';
        const pastePart = formDisablePaste ? ' · Paste disabled (manual typing only)' : '';
        const startPart =
          sessionConfigArg && sessionConfigArg.requireStartButton
            ? sessionConfigArg.enableTimer && sessionConfigArg.durationMinutes > 0
              ? ` · Start gate + ${sessionConfigArg.durationMinutes}m timer (${sessionConfigArg.nonCoreFieldNames.length} non-core)`
              : sessionConfigArg.enableTimer
                ? ` · Start gate + open timer (${sessionConfigArg.nonCoreFieldNames.length} non-core)`
                : ` · Start gate enabled (${sessionConfigArg.nonCoreFieldNames.length} non-core)`
            : '';
        const keyPart = formAnswerKeyArg
          ? ` · Hidden OMR Key (${Object.keys(formAnswerKeyArg.answers).length} Qs, ${
              formAnswerKeyArg.evaluationMode === 'immediate' ? 'Immediate Score' : 'Password-Protected Evaluate'
            })`
          : '';
        setResultInfo({
          summary: `Ready! Editable Fillable PDF with ${res.fieldCount} fillable field(s)${modPart}${editPart}${pastePart}${startPart}${keyPart} (${formatBytes(res.bytes.byteLength)})`,
          pdfBytes: res.bytes,
          suggestedFilename: `${baseName}_fillable_form.pdf`,
        });
      } else if (selectedTool === 'omr-generator') {
        let omrAnswerKeyArg: OmrAnswerKeyConfig | undefined = undefined;
        if (omrEnableKey) {
          const parsedAnswers = parseQuickAnswerKeyText(omrKeyText, omrStartNumber);
          if (Object.keys(parsedAnswers).length === 0) {
            throw new Error('Hidden Answer Key is enabled, but no answers were parsed. Enter e.g. "1:A, 2:B, 3:C" or "ABCD...".');
          }
          if (omrKeyMode === 'evaluator-password' && !omrKeyPassword.trim()) {
            throw new Error('Enter an Evaluator Password to encrypt the hidden OMR answer key.');
          }
          omrAnswerKeyArg = {
            enabled: true,
            answers: parsedAnswers,
            marksPerCorrect: Math.max(0.25, Number(omrMarksCorrect) || 1),
            negativeMarks: Math.max(0, Number(omrNegativeMarks) || 0),
            evaluationMode: omrKeyMode,
            evaluatorPassword:
              omrKeyMode === 'evaluator-password' ? omrKeyPassword.trim() : undefined,
          };
        }
        updateBackgroundTask(taskId, {
          detail: `Building ${omrQuestionCount}-question fillable OMR sheet (${omrPreviewOptions.length} options)...`,
          progress: 35,
        });
        const res = await generateStandaloneOmrSheetPdf({
          title: omrTitle.trim() || 'OMR Answer Sheet',
          subtitle: omrSubtitle.trim() || undefined,
          questionCount: omrQuestionCount,
          startQuestionNumber: omrStartNumber,
          optionMode: omrOptionMode,
          optionCount: omrOptionCount,
          customOptions: omrCustomOptions,
          multiSelect: omrMultiSelect,
          columns: omrColumns,
          bubbleSize: omrBubbleSize,
          inkColorHex: omrInkColor,
          pageSize: omrPageSize,
          includeStudentHeader: omrIncludeStudentHeader,
          showRegistrationMarks: omrShowRegMarks,
          answerKey: omrAnswerKeyArg,
        });
        const safeSlug = (omrTitle.trim() || 'OMR_Answer_Sheet')
          .replace(/[^a-zA-Z0-9_-]+/g, '_')
          .replace(/^_+|_+$/g, '')
          .slice(0, 48) || 'OMR_Answer_Sheet';
        setResultInfo({
          summary: `Generated fillable OMR Answer Sheet (${res.questionCount} questions × ${res.optionCount} options, ${res.pageCount} page${res.pageCount === 1 ? '' : 's'}, ${formatBytes(res.bytes.byteLength)}).`,
          details: [
            `Options per question: ${res.options.length <= 12 ? res.options.join(', ') : `${res.options.slice(0, 6).join(', ')} … ${res.options.slice(-3).join(', ')} (${res.options.length} total)`}.`,
            `Layout: ${res.columnsUsed} column${res.columnsUsed === 1 ? '' : 's'} on ${omrPageSize} · ${omrMultiSelect ? 'Multi-select checkboxes' : 'Single-choice radio bubbles'}.`,
            ...(omrAnswerKeyArg
              ? [
                  `Hidden Answer Key embedded (${Object.keys(omrAnswerKeyArg.answers).length} keyed Qs · +${omrAnswerKeyArg.marksPerCorrect} / -${omrAnswerKeyArg.negativeMarks}) — ${
                    omrAnswerKeyArg.evaluationMode === 'immediate'
                      ? 'Generates score immediately after candidate Save/Submit.'
                      : 'AES-256-GCM encrypted; password-protected Evaluate button appears only after candidate Save/Submit (or evaluate in 1-Click Evaluator).'
                  }`,
                ]
              : []),
            'Interactive AcroForm bubbles work directly in browsers, Adobe Acrobat, Desktop Reader, and Android Reader.',
          ],
          pdfBytes: res.bytes,
          suggestedFilename: `${safeSlug}_${res.questionCount}Q_${res.optionCount}opt.pdf`,
        });
      } else if (selectedTool === 'compare') {
        if (!cmpFileA || !cmpFileB) {
          throw new Error('Select both Original (A) and Revised (B) PDF files to compare.');
        }
        const report = await comparePdfDocuments(cmpFileA.bytes, cmpFileB.bytes, {
          includeVisualDiff: true,
          onProgress: (p, total) => {
            updateBackgroundTask(taskId, {
              detail: `Comparing page ${p} of ${total}...`,
              progress: Math.round((p / Math.max(1, total)) * 90),
            });
          },
        });
        setCmpReport(report);
        setCmpSelectedPage(1);
        setResultInfo({
          summary: `Compared ${report.totalPagesCompared} page(s): ${report.identicalPages} identical, ${report.modifiedPages} changed (+${report.totalAddedLines} / -${report.totalRemovedLines} lines).`,
        });
      } else if (selectedTool === 'redact') {
        if (!effectivePdfBytes) throw new Error('Select or upload a PDF document first.');
        const kws = redactKeywords
          .split(/[\n,]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (kws.length === 0 && !redactEmails && !redactPhones && !redactSsn) {
          throw new Error('Enter at least one keyword or enable a pattern (Email / Phone / SSN) to redact.');
        }
        const res = await applyIrreversibleRedactions(effectivePdfBytes, {
          keywords: kws,
          redactEmails,
          redactPhones,
          redactSsnOrCards: redactSsn,
          labelText: redactLabel.trim() || undefined,
          password: pdfPassword,
        });
        setResultInfo({
          summary: `Permanently redacted ${res.redactedRegionCount} region(s) across ${res.redactedPages.length} page(s).`,
          details: [
            `Redacted pages: ${res.redactedPages.join(', ')}`,
            res.permanentlyRasterized
              ? 'Underlying text operators on redacted pages were permanently destroyed via high-DPI raster burn.'
              : 'Opaque black redaction boxes applied.',
          ],
          pdfBytes: res.bytes,
          suggestedFilename: `${baseName}_redacted.pdf`,
        });
      } else if (selectedTool === 'print-ready') {
        if (!effectivePdfBytes) throw new Error('Select or upload a PDF document first.');
        const controller = new AbortController();
        activeAbortRef.current = controller;
        setPrintProgress({ done: 0, total: 1 });
        try {
          const out = await convertPdfToPrintReady(effectivePdfBytes, {
            colorMode: printColorMode,
            dpi: printDpi,
            password: pdfPassword || undefined,
            signal: controller.signal,
            onProgress: (done, total) => {
              setPrintProgress({ done, total });
              updateBackgroundTask(taskId, {
                detail: `Rendering print page ${done} of ${total} (${printDpi} DPI)...`,
                progress: Math.round((done / Math.max(1, total)) * 95),
              });
            },
          });
          const modeLabel =
            printColorMode === 'bw'
              ? 'High-Contrast B&W'
              : printColorMode === 'grayscale'
                ? 'True Grayscale'
                : 'Full Color sRGB';
          setResultInfo({
            summary: `Print-Ready PDF (${modeLabel}, ${printDpi} DPI) created (${formatBytes(out.byteLength)}).`,
            details: [
              'All fonts and graphics flattened for reliable office/print-shop output with zero missing-font substitution.',
              'Note: Browser export uses calibrated sRGB/Grayscale/B&W rasterization (true CMYK plate separation requires desktop prepress software).',
            ],
            pdfBytes: out,
            suggestedFilename: `${baseName}_print_${printColorMode}_${printDpi}dpi.pdf`,
          });
        } finally {
          activeAbortRef.current = null;
          setPrintProgress(null);
        }
      } else if (selectedTool === 'batch-process') {
        if (batchFiles.length === 0) {
          throw new Error('Add one or more PDF files to the batch queue first.');
        }
        const controller = new AbortController();
        activeAbortRef.current = controller;
        setBatchZipOutput(null);
        const zipEntries: Record<string, Uint8Array> = {};
        const usedNames = new Set<string>();
        let successCount = 0;
        let failCount = 0;

        try {
          for (let idx = 0; idx < batchFiles.length; idx++) {
            if (controller.signal.aborted) {
              throw new Error('Batch processing cancelled by user.');
            }
            const item = batchFiles[idx];
            setBatchProgress({ done: idx, total: batchFiles.length, currentName: item.name });
            setBatchFiles((prev) =>
              prev.map((f, i) => (i === idx ? { ...f, status: 'running', note: 'Processing...' } : f)),
            );
            updateBackgroundTask(taskId, {
              detail: `Processing ${idx + 1}/${batchFiles.length}: ${item.name}`,
              progress: Math.round((idx / batchFiles.length) * 90),
            });

            await yieldToMainThread();

            try {
              let outBytes: Uint8Array;
              let suffix = 'processed';
              if (batchOp === 'compress-recommended') {
                outBytes = await compressPdf(item.bytes, 'recommended', batchPassword || '', {
                  signal: controller.signal,
                });
                suffix = 'compressed';
              } else if (batchOp === 'compress-extreme') {
                outBytes = await compressPdf(item.bytes, 'extreme', batchPassword || '', {
                  signal: controller.signal,
                });
                suffix = 'compressed_small';
              } else if (batchOp === 'watermark') {
                outBytes = await addWatermarkToPdf(item.bytes, {
                  mode: 'text',
                  text: batchWatermarkText.trim() || 'CONFIDENTIAL',
                  opacity: 0.25,
                  angleDeg: -35,
                  fontSize: 44,
                  colorHex: '#475569',
                  tiled: false,
                  password: batchPassword || undefined,
                });
                suffix = 'watermarked';
              } else if (batchOp === 'page-numbers') {
                outBytes = await addPageNumbersToPdf(item.bytes, {
                  position: 'bottom-center',
                  format: 'x-of-n',
                  startPage: 1,
                  startNumber: 1,
                  fontSize: 10,
                  marginPt: 22,
                  colorHex: '#334155',
                  password: batchPassword || undefined,
                });
                suffix = 'numbered';
              } else if (batchOp === 'rotate') {
                const { PDFDocument } = await import('pdf-lib');
                const loaded = await PDFDocument.load(item.bytes, { ignoreEncryption: true });
                const totalP = loaded.getPageCount();
                const instructions = Array.from({ length: totalP }, (_, pi) => ({
                  originalPageIndex: pi,
                  rotationDeg: batchRotateDeg,
                }));
                outBytes = await organizePdf(item.bytes, instructions);
                suffix = `rotated_${batchRotateDeg}`;
              } else if (batchOp === 'unlock') {
                const res = await unlockPdfOffline(item.bytes, batchPassword || undefined);
                outBytes = res.bytes;
                suffix = 'unlocked';
              } else {
                outBytes = await convertPdfToPrintReady(item.bytes, {
                  colorMode: 'grayscale',
                  dpi: 150,
                  password: batchPassword || undefined,
                  signal: controller.signal,
                });
                suffix = 'print_gray';
              }

              const stem = item.name.replace(/\.pdf$/i, '');
              let entryName = `${stem}_${suffix}.pdf`;
              let dup = 2;
              while (usedNames.has(entryName)) {
                entryName = `${stem}_${suffix}_${dup++}.pdf`;
              }
              usedNames.add(entryName);
              zipEntries[entryName] = outBytes;
              successCount += 1;
              setBatchFiles((prev) =>
                prev.map((f, i) =>
                  i === idx
                    ? {
                        ...f,
                        status: 'done',
                        note: `${formatBytes(item.size)} → ${formatBytes(outBytes.byteLength)}`,
                      }
                    : f,
                ),
              );
            } catch (fileErr) {
              if (controller.signal.aborted) {
                throw new Error('Batch processing cancelled by user.');
              }
              failCount += 1;
              const fMsg = fileErr instanceof Error ? fileErr.message : 'Failed';
              setBatchFiles((prev) =>
                prev.map((f, i) => (i === idx ? { ...f, status: 'error', note: fMsg } : f)),
              );
            }

            await yieldToMainThread();
          }

          setBatchProgress({ done: batchFiles.length, total: batchFiles.length, currentName: 'Packing ZIP...' });
          if (successCount === 0) {
            throw new Error('No files could be processed in this batch.');
          }
          const zipBytes = zipSync(zipEntries, { level: 1 });
          const zipFilename = `123pdfworld_batch_${batchOp}_${new Date().toISOString().slice(0, 10)}.zip`;
          setBatchZipOutput({ bytes: zipBytes, filename: zipFilename, count: successCount });
          setResultInfo({
            summary: `Batch complete! Processed ${successCount} of ${batchFiles.length} PDF(s)${failCount > 0 ? ` (${failCount} failed)` : ''} into ${zipFilename} (${formatBytes(zipBytes.byteLength)}).`,
          });
          triggerDownload(zipBytes, zipFilename);
        } finally {
          activeAbortRef.current = null;
          setBatchProgress(null);
        }
      }

      // Switch preview automatically to the generated PDF output so user can inspect immediately
      if (selectedTool !== 'markdown' && selectedTool !== 'compare' && selectedTool !== 'batch-process') {
        setPreviewSource('output');
      }
      completeBackgroundTask(taskId, `${currentToolMeta.label} finished.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Operation failed.';
      setErrorMsg(msg);
      failBackgroundTask(taskId, msg);
    } finally {
      setBusy(false);
    }
  };

  const activeComparePage = cmpReport?.pages.find((p) => p.pageNumber === cmpSelectedPage) || cmpReport?.pages[0];
  const selectedField = useMemo(
    () => newFormFields.find((f) => f.id === selectedFieldId) || null,
    [newFormFields, selectedFieldId],
  );
  const selectedTextEdit = useMemo(
    () => textEdits.find((e) => e.id === selectedTextEditId) || null,
    [textEdits, selectedTextEditId],
  );
  const parsedRedactKeywords = useMemo(
    () =>
      redactKeywords
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    [redactKeywords],
  );

  // Freeze toolbars at top & scroll ONLY the document page when working inside PDF Forms
  const isFormsFixedViewport =
    selectedTool === 'forms' && Boolean(effectivePdfBytes || officeFormDraft);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-50 dark:bg-[#0b1120] text-slate-900 dark:text-slate-100">
      {/* Persistent hidden upload input so Upload PDF / Word / Excel works even when top bars are collapsed in PDF Forms Focus Mode */}
      <input
        ref={pdfUploadRef}
        type="file"
        accept={
          selectedTool === 'forms'
            ? 'application/pdf,.pdf,.docx,.xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            : 'application/pdf'
        }
        className="hidden"
        onChange={(e) => {
          void handleLocalPdfSelect(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Top Bar (auto-collapsed in PDF Forms Focus Mode so ONLY the PDF Fill Form tools remain visible!) */}
      {!isFormsFocused && (
        <header className="shrink-0 border-b border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0f172a] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setToolsSidebarCollapsed((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 shrink-0"
              title={toolsSidebarCollapsed ? 'Expand PDF Tools sidebar' : 'Collapse PDF Tools sidebar'}
            >
              {toolsSidebarCollapsed ? (
                <>
                  <PanelLeftOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>PDF Tools</span>
                </>
              ) : (
                <>
                  <PanelLeftClose className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                  <span className="hidden sm:inline">Hide Tools</span>
                </>
              )}
            </button>
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                {t('tools.suiteTitle')} · {t(CATEGORY_KEY_MAP[currentToolMeta.category])} · {t('tools.subtitle')}
              </div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate">
                {t(currentToolMeta.labelKey)}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onUploadFiles && (
              <>
                <input
                  ref={libraryUploadRef}
                  type="file"
                  accept="application/pdf,.pdf,image/jpeg,image/png,image/webp,.docx,.xlsx,.xls,.csv,.pptx,.html,.htm"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      onUploadFiles(e.target.files);
                    }
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => libraryUploadRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-blue-900/50 whitespace-nowrap"
                  title="Upload a PDF, Office document, or image to your workspace"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload</span>
                </button>
              </>
            )}
            {selectedTool === 'forms' && (
              <button
                type="button"
                onClick={() => setFormsFocusMode(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 hover:bg-blue-100"
                title="Collapse all top toolbars and focus on the PDF Fill Form"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                Focus Form
              </button>
            )}
            {resultInfo?.pdfBytes && resultInfo.suggestedFilename && (
              <>
                <button
                  type="button"
                  onClick={handleSaveOutputToLibrary}
                  disabled={busy || resultInfo.savedToLibrary}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-60 whitespace-nowrap"
                >
                  {resultInfo.savedToLibrary ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <FolderPlus className="w-3.5 h-3.5" />}
                  {resultInfo.savedToLibrary ? t('tools.savedInLibrary') : t('tools.saveToLibrary')}
                </button>
                <button
                  type="button"
                  onClick={() => triggerDownload(resultInfo.pdfBytes!, resultInfo.suggestedFilename!)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t('tools.downloadPdf')}
                </button>
              </>
            )}
          </div>
        </header>
      )}

      {/* Main 2-Pane Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* Left Tool Directory (auto-collapsed while editing PDF Forms) */}
        {!toolsSidebarCollapsed && (
          <aside className="w-full lg:w-64 xl:w-72 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0f172a] flex flex-col max-h-56 lg:max-h-none overflow-hidden">
            <div className="p-3 border-b border-slate-200 dark:border-white/[0.08]">
              <input
                type="search"
                value={toolSearch}
                onChange={(e) => setToolSearch(e.target.value)}
                placeholder={t('tools.filterPlaceholder')}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-4">
              {CATEGORIES.map((category) => {
                const items = filteredTools.filter((item) => item.category === category);
                if (items.length === 0) return null;
                return (
                  <div key={category}>
                    <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      {t(CATEGORY_KEY_MAP[category])}
                    </div>
                    <div className="space-y-0.5">
                      {items.map((tool) => {
                        const Icon = tool.icon;
                        const active = tool.id === selectedTool;
                        const toolHref = getFeaturePathForToolId(tool.id);
                        return (
                          <a
                            key={tool.id}
                            href={toolHref}
                            onClick={(e) => {
                              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                                return;
                              }
                              e.preventDefault();
                              handleSelectTool(tool.id);
                            }}
                            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-start text-xs font-medium transition-colors ${
                              active
                                ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05]'
                            }`}
                          >
                            <Icon className="w-4 h-4 shrink-0" />
                            <span className="truncate">{t(tool.labelKey)}</span>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        )}

        {/* Right Interactive Workbench */}
        <section
          className={`flex-1 min-h-0 ${
            isFormsFixedViewport
              ? 'flex flex-col overflow-hidden p-2 sm:p-3'
              : `overflow-y-auto ${isFormsFocused ? 'p-2 sm:p-3' : 'p-4 sm:p-6'}`
          }`}
        >
          <div
            className={`${selectedTool === 'forms' ? 'max-w-[1680px] w-full' : 'max-w-6xl'} mx-auto ${
              isFormsFixedViewport
                ? 'flex-1 flex flex-col min-h-0 gap-2 overflow-hidden'
                : isFormsFocused
                  ? 'space-y-2.5'
                  : 'space-y-5'
            }`}
          >
            {!isFormsFocused && !isFormsFixedViewport && (
              <p className="text-sm text-slate-600 dark:text-slate-300">{currentToolMeta.shortDesc}</p>
            )}

            {/* Shared PDF Source Selector (hidden in PDF Forms Focus Mode once a file/draft is active—accessible from compact toolbar!) */}
            {currentToolMeta.needsPdfInput && (!isFormsFocused || (!effectivePdfBytes && !officeFormDraft)) && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {selectedTool === 'forms' ? 'Source Document (PDF, Word .docx, or Excel .xlsx/.csv — Word/Excel opens in Docs/Sheets Editor first!)' : t('tools.sourcePdf')}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {selectedTool === 'forms' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleSelectTool('omr-generator')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 disabled:opacity-50"
                      >
                        <Grid2x2 className="w-3.5 h-3.5" />
                        Generate Blank OMR Sheet (No Upload)
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => pdfUploadRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-800 dark:text-blue-200 disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {selectedTool === 'forms' ? 'Upload PDF / Word / Excel' : t('tools.chooseLocalPdf')}
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {getNonServerFileSizeNotice()}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Or pick from your Library
                    </label>
                    <select
                      value={localPdfBytes ? '__local__' : activeDoc?.id || ''}
                      onChange={(e) => {
                        const id = e.target.value;
                        if (id === '__local__') return;
                        setLocalPdfBytes(null);
                        setLocalPdfName('');
                        setLocalConvertedFrom(null);
                        setFormLoadedForKey('');
                        setNewFormFields([]);
                        setTextEdits([]);
                        setSelectedFieldId(null);
                        setSelectedTextEditId(null);
                        const doc = documents.find((d) => d.id === id);
                        if (doc) void onSelectDoc(doc);
                      }}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      {localPdfBytes && (
                        <option value="__local__">
                          {localConvertedFrom ? `${localPdfName}.pdf (from ${localConvertedFrom})` : `Uploaded: ${localPdfName}.pdf`}
                        </option>
                      )}
                      <option value="">-- Select a PDF from Library --</option>
                      {documents.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.title} ({d.pageCount} pages)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Document Password (if encrypted)
                    </label>
                    <input
                      type="password"
                      value={pdfPassword}
                      onChange={(e) => {
                        setPdfPassword(e.target.value);
                        setFormLoadedForKey('');
                      }}
                      placeholder="Leave blank if unprotected"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                {effectivePdfBytes ? (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>
                      Active file: <span className="font-semibold text-slate-800 dark:text-slate-200">{effectivePdfTitle}.pdf</span> · {formatBytes(effectivePdfBytes.byteLength)}
                    </span>
                    {localConvertedFrom && (
                      <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900 text-[11px] font-medium">
                        Auto-converted from {localConvertedFrom} — ready to edit &amp; add fillable fields
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="text-xs text-amber-700 dark:text-amber-400">
                    {selectedTool === 'forms'
                      ? 'No document loaded yet — upload a PDF, Word (.docx), or Excel (.xlsx/.csv) file above, or pick a PDF from your Library.'
                      : 'No PDF selected yet — choose one from your Library or upload a local file above.'}
                  </div>
                )}
              </div>
            )}

            {/* TOOL-SPECIFIC CONFIGURATION PANELS */}
            {selectedTool === 'page-numbers' && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Position</label>
                  <select
                    value={pnPosition}
                    onChange={(e) => setPnPosition(e.target.value as PageNumberPosition)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  >
                    <option value="bottom-center">Bottom Center</option>
                    <option value="bottom-right">Bottom Right</option>
                    <option value="bottom-left">Bottom Left</option>
                    <option value="top-center">Top Center</option>
                    <option value="top-right">Top Right</option>
                    <option value="top-left">Top Left</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Format</label>
                  <select
                    value={pnFormat}
                    onChange={(e) => setPnFormat(e.target.value as PageNumberFormat)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  >
                    <option value="page-x-of-n">Page 1 of N</option>
                    <option value="x-of-n">1 / N</option>
                    <option value="number">1, 2, 3</option>
                    <option value="dash-x-dash">- 1 -</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Pages</label>
                  <input
                    type="text"
                    value={pnPageRange}
                    onChange={(e) => setPnPageRange(e.target.value)}
                    placeholder="all, 1-5, odd, even"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Start on Page #</label>
                  <input
                    type="number"
                    min={1}
                    value={pnStartPage}
                    onChange={(e) => setPnStartPage(Math.max(1, parseInt(e.target.value || '1', 10)))}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">First Number</label>
                  <input
                    type="number"
                    min={1}
                    value={pnStartNumber}
                    onChange={(e) => setPnStartNumber(Math.max(1, parseInt(e.target.value || '1', 10)))}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 tabular-nums"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Size</label>
                    <input
                      type="number"
                      min={7}
                      max={32}
                      value={pnFontSize}
                      onChange={(e) => setPnFontSize(parseInt(e.target.value || '11', 10))}
                      className="w-full px-2 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Margin</label>
                    <input
                      type="number"
                      min={10}
                      max={100}
                      value={pnMarginPt}
                      onChange={(e) => setPnMarginPt(parseInt(e.target.value || '28', 10))}
                      className="w-full px-2 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Color</label>
                    <input
                      type="color"
                      value={pnColorHex}
                      onChange={(e) => setPnColorHex(e.target.value)}
                      className="w-full h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}

            {selectedTool === 'watermark' && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setWmMode('text')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                      wmMode === 'text'
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    Text Watermark
                  </button>
                  <button
                    type="button"
                    onClick={() => setWmMode('image')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                      wmMode === 'image'
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    Image / Logo Watermark
                  </button>
                </div>

                {wmMode === 'text' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Watermark Text</label>
                      <input
                        type="text"
                        value={wmText}
                        onChange={(e) => setWmText(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Font pt</label>
                        <input
                          type="number"
                          min={12}
                          max={120}
                          value={wmFontSize}
                          onChange={(e) => setWmFontSize(parseInt(e.target.value || '48', 10))}
                          className="w-full px-2 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Color</label>
                        <input
                          type="color"
                          value={wmColorHex}
                          onChange={(e) => setWmColorHex(e.target.value)}
                          className="w-full h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Upload PNG or JPEG Logo
                    </label>
                    <input
                      type="file"
                      accept="image/png,image/jpeg"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => setWmImageUrl(String(reader.result || ''));
                        reader.readAsDataURL(file);
                      }}
                      className="text-xs text-slate-600 dark:text-slate-300"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1 tabular-nums">
                      Opacity: {Math.round(wmOpacity * 100)}%
                    </label>
                    <input
                      type="range"
                      min={0.05}
                      max={1}
                      step={0.05}
                      value={wmOpacity}
                      onChange={(e) => setWmOpacity(parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1 tabular-nums">
                      Rotation: {wmAngle}°
                    </label>
                    <input
                      type="range"
                      min={-90}
                      max={90}
                      step={5}
                      value={wmAngle}
                      onChange={(e) => setWmAngle(parseInt(e.target.value, 10))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Page Range</label>
                    <input
                      type="text"
                      value={wmPageRange}
                      onChange={(e) => setWmPageRange(e.target.value)}
                      placeholder="all, 1-3"
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                    />
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wmTiled}
                    onChange={(e) => setWmTiled(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Repeat as full-page tiled security grid
                </label>
              </div>
            )}

            {selectedTool === 'crop' && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Top', val: cropTop, set: setCropTop },
                    { label: 'Right', val: cropRight, set: setCropRight },
                    { label: 'Bottom', val: cropBottom, set: setCropBottom },
                    { label: 'Left', val: cropLeft, set: setCropLeft },
                  ].map((m) => (
                    <div key={m.label}>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        {m.label} ({cropUnit})
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={cropUnit === 'in' ? 0.1 : 1}
                        value={m.val}
                        onChange={(e) => m.set(Math.max(0, parseFloat(e.target.value || '0')))}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 tabular-nums"
                      />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Units</label>
                    <select
                      value={cropUnit}
                      onChange={(e) => setCropUnit(e.target.value as 'pt' | 'mm' | 'in')}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                    >
                      <option value="pt">Points (72 pt = 1 inch)</option>
                      <option value="mm">Millimeters (mm)</option>
                      <option value="in">Inches (in)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Pages to Crop</label>
                    <input
                      type="text"
                      value={cropPageRange}
                      onChange={(e) => setCropPageRange(e.target.value)}
                      placeholder="all, 1-3, odd, even"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                    />
                  </div>
                </div>
              </div>
            )}

            {selectedTool === 'protect' && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      Protect PDF &amp; Blockchain Integrity Seal
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Seal PDFs on an immutable SHA-256 Merkle Proof-of-Work hash chain (detects any 1-byte tampering) and optionally encrypt with a 128-bit password.
                    </p>
                  </div>
                  <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-900">
                    <button
                      type="button"
                      onClick={() => setProtectTab('seal')}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                        protectTab === 'seal'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Protect &amp; Seal
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProtectTab('verify');
                        void verifyLocalBlockchainLedger().then(setProtectLedgerAudit).catch(() => {});
                      }}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                        protectTab === 'verify'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Verify Seal &amp; Ledger
                    </button>
                  </div>
                </div>

                {protectTab === 'seal' ? (
                  <div className="space-y-4">
                    {/* Blockchain SHA-256 Merkle Seal Section */}
                    <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5 space-y-3">
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={protectEnableBlockchain}
                          onChange={(e) => setProtectEnableBlockchain(e.target.checked)}
                          className="mt-0.5 rounded border-emerald-400 text-emerald-600"
                        />
                        <div className="text-xs">
                          <div className="font-bold text-emerald-950 dark:text-emerald-200 flex items-center gap-1.5">
                            <Link2 className="w-3.5 h-3.5 text-emerald-600" />
                            Enable SHA-256 Merkle Blockchain Integrity Seal (Tamper-Proof)
                          </div>
                          <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80 mt-0.5">
                            Splits PDF into 64 KB blocks, computes a SHA-256 Merkle Root, mines a Proof-of-Work hash-chained block into your local ledger, and embeds a PDF-safe integrity trailer.
                          </p>
                        </div>
                      </label>

                      {protectEnableBlockchain && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                              Issuer / Organization Name
                            </label>
                            <input
                              type="text"
                              value={protectBcIssuer}
                              onChange={(e) => setProtectBcIssuer(e.target.value)}
                              placeholder="e.g. Legal Compliance / Author Name"
                              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                              Audit Note / Reference ID (Optional)
                            </label>
                            <input
                              type="text"
                              value={protectBcNote}
                              onChange={(e) => setProtectBcNote(e.target.value)}
                              placeholder="e.g. Contract v2 Final Approved"
                              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Optional 128-bit Password Lock Section */}
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3.5 space-y-3">
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={protectEnablePassword}
                          onChange={(e) => setProtectEnablePassword(e.target.checked)}
                          className="mt-0.5 rounded border-slate-400 text-blue-600"
                        />
                        <div className="text-xs">
                          <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <Lock className="w-3.5 h-3.5 text-blue-600" />
                            Also Encrypt PDF with 128-Bit Password &amp; Permissions
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            Require a password to open and restrict copying or printing. Works together with the Blockchain Seal.
                          </p>
                        </div>
                      </label>

                      {protectEnablePassword && (
                        <div className="space-y-3 pt-1">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                                Open Password (User)
                              </label>
                              <input
                                type="password"
                                value={protectUserPassword}
                                onChange={(e) => setProtectUserPassword(e.target.value)}
                                placeholder="Required to open PDF"
                                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                                Owner Password (Optional)
                              </label>
                              <input
                                type="password"
                                value={protectOwnerPassword}
                                onChange={(e) => setProtectOwnerPassword(e.target.value)}
                                placeholder="Controls edit/print permissions"
                                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                              />
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-4 text-xs text-slate-700 dark:text-slate-300">
                            <label className="inline-flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={protectAllowPrint}
                                onChange={(e) => setProtectAllowPrint(e.target.checked)}
                              />
                              Allow Printing
                            </label>
                            <label className="inline-flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={protectAllowCopy}
                                onChange={(e) => setProtectAllowCopy(e.target.checked)}
                              />
                              Allow Text Copy
                            </label>
                          </div>
                        </div>
                      )}
                    </div>

                    {protectLastProof && (
                      <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-bold text-emerald-900 dark:text-emerald-200">
                            Blockchain Proof Certificate Ready (Block #{protectLastProof.blockIndex})
                          </div>
                          <div className="font-mono text-[10px] text-emerald-800 dark:text-emerald-300 truncate">
                            Merkle Root: {protectLastProof.merkleRoot}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const json = JSON.stringify(protectLastProof, null, 2);
                            const blob = new Blob([json], { type: 'application/json' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `${effectivePdfTitle.replace(/\.pdf$/i, '')}.bcproof.json`;
                            a.click();
                            URL.revokeObjectURL(url);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download .bcproof.json
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3.5 space-y-3">
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                        Verify Any PDF Against Embedded Blockchain Proof or External .bcproof.json Receipt
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          disabled={!effectivePdfBytes || protectVerifyBusy}
                          onClick={async () => {
                            if (!effectivePdfBytes) return;
                            setProtectVerifyBusy(true);
                            try {
                              const res = await verifyPdfBlockchainSeal(
                                effectivePdfBytes,
                                protectExternalProofJson || undefined,
                              );
                              setProtectVerifyResult(res);
                              const audit = await verifyLocalBlockchainLedger();
                              setProtectLedgerAudit(audit);
                            } finally {
                              setProtectVerifyBusy(false);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold"
                        >
                          {protectVerifyBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                          Verify Current PDF Now
                        </button>
                        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer hover:bg-slate-100">
                          <Upload className="w-3.5 h-3.5" />
                          {protectExternalProofJson ? 'Receipt Loaded ✓' : 'Optional .bcproof.json Receipt'}
                          <input
                            type="file"
                            accept=".json,.bcproof.json"
                            className="hidden"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const txt = await f.text();
                              setProtectExternalProofJson(txt);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>

                      {protectVerifyResult && (
                        <div
                          className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                            protectVerifyResult.status === 'verified'
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-100'
                              : protectVerifyResult.status === 'tampered'
                                ? 'border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-100'
                                : 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100'
                          }`}
                        >
                          <div className="font-bold">
                            {protectVerifyResult.status === 'verified'
                              ? 'VERIFIED AUTHENTIC & UNTAMPERED'
                              : protectVerifyResult.status === 'tampered'
                                ? 'TAMPERING DETECTED — HASH MISMATCH'
                                : 'UNSEALED PDF DOCUMENT'}
                          </div>
                          <div>{protectVerifyResult.summary}</div>
                          <div className="font-mono text-[10px] opacity-85 break-all">
                            Computed SHA-256: {protectVerifyResult.computedDocumentHash}
                          </div>
                          {protectVerifyResult.block && (
                            <div className="font-mono text-[10px] opacity-85 break-all">
                              Merkle Root: {protectVerifyResult.block.merkleRoot} · Block #{protectVerifyResult.block.blockIndex} · Issuer: {protectVerifyResult.block.issuer}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {protectLedgerAudit && (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-xs space-y-1">
                        <div className="font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-between">
                          <span>Local Hash-Chained Ledger Audit</span>
                          <span
                            className={`font-mono text-[11px] font-bold ${
                              protectLedgerAudit.valid ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600'
                            }`}
                          >
                            {protectLedgerAudit.valid ? 'CHAIN INTACT' : 'BROKEN LINK'} · {protectLedgerAudit.blockCount} block(s)
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Every sealed PDF appends a cryptographically linked block referencing the previous block hash in browser IndexedDB.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {selectedTool === 'pdfa' && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Archival Document Title</label>
                  <input
                    type="text"
                    value={pdfaTitle}
                    onChange={(e) => setPdfaTitle(e.target.value)}
                    placeholder={effectivePdfTitle}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Author / Organization</label>
                  <input
                    type="text"
                    value={pdfaAuthor}
                    onChange={(e) => setPdfaAuthor(e.target.value)}
                    placeholder="Optional author metadata"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Document Language (ISO /Lang)</label>
                  <select
                    value={pdfaLang || uiLangMeta.bcp47}
                    onChange={(e) => setPdfaLang(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  >
                    {UI_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.bcp47}>
                        {l.nativeName} ({l.bcp47})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {selectedTool === 'markdown' && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-3">
                <div className="flex flex-wrap gap-4 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mdIncludeBreaks}
                      onChange={(e) => setMdIncludeBreaks(e.target.checked)}
                    />
                    Insert horizontal page dividers (---)
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mdIncludePageNums}
                      onChange={(e) => setMdIncludePageNums(e.target.checked)}
                    />
                    Include page number comments
                  </label>
                </div>

                {mdOutput && (
                  <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Extracted Markdown Preview
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await navigator.clipboard.writeText(mdOutput);
                            setMdCopied(true);
                            setTimeout(() => setMdCopied(false), 1800);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          {mdCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          {mdCopied ? 'Copied' : 'Copy'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            triggerDownload(
                              new TextEncoder().encode(mdOutput),
                              `${effectivePdfTitle.replace(/\.pdf$/i, '')}.md`,
                              'text/markdown;charset=utf-8',
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download .md
                        </button>
                      </div>
                    </div>
                    <textarea
                      readOnly
                      value={mdOutput}
                      rows={12}
                      className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200"
                    />
                  </div>
                )}
              </div>
            )}

            {(selectedTool === 'word-to-pdf' ||
              selectedTool === 'excel-to-pdf' ||
              selectedTool === 'ppt-to-pdf') && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-4">
                <input
                  ref={officeUploadRef}
                  type="file"
                  accept={
                    selectedTool === 'word-to-pdf'
                      ? '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document'
                      : selectedTool === 'excel-to-pdf'
                        ? '.xlsx,.xls,.csv'
                        : '.pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation'
                  }
                  className="hidden"
                  onChange={(e) => {
                    void handleOfficeFileSelect(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                      {officeFile ? officeFile.name : 'Select an Office file from your device'}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {officeFile
                        ? `${formatBytes(officeFile.bytes.byteLength)} · Ready for offline ISO 32000-2 conversion`
                        : selectedTool === 'word-to-pdf'
                          ? 'Accepts .docx files'
                          : selectedTool === 'excel-to-pdf'
                            ? 'Accepts .xlsx, .xls, and .csv files'
                            : 'Accepts .pptx slide decks'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => officeUploadRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Choose File
                  </button>
                </div>

                {selectedTool === 'excel-to-pdf' && (
                  <div className="max-w-xs">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Page Orientation
                    </label>
                    <select
                      value={excelOrientation}
                      onChange={(e) => setExcelOrientation(e.target.value as 'auto' | 'portrait' | 'landscape')}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                    >
                      <option value="auto">Auto (Landscape for 6+ columns)</option>
                      <option value="portrait">Portrait (A4)</option>
                      <option value="landscape">Landscape (A4)</option>
                    </select>
                  </div>
                )}
              </div>
            )}

            {selectedTool === 'html-to-pdf' && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <select
                      value={htmlPageSize}
                      onChange={(e) => setHtmlPageSize(e.target.value as 'a4' | 'letter')}
                      className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                    >
                      <option value="a4">A4 Page</option>
                      <option value="letter">US Letter</option>
                    </select>
                    <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={htmlLandscape}
                        onChange={(e) => setHtmlLandscape(e.target.checked)}
                      />
                      Landscape
                    </label>
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Load .html File
                    <input
                      type="file"
                      accept=".html,.htm,text/html"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) setHtmlInput(await f.text());
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
                <textarea
                  value={htmlInput}
                  onChange={(e) => setHtmlInput(e.target.value)}
                  rows={10}
                  placeholder="Paste HTML markup here..."
                  className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200"
                />
              </div>
            )}

            {selectedTool === 'forms' && (
              <div className={isFormsFixedViewport ? 'flex-1 flex flex-col min-h-0 gap-2 overflow-hidden' : 'space-y-3'}>
                {/* Compact Focused Header Row when Top Toolbars are collapsed (FROZEN at top) */}
                {isFormsFocused && (
                  <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f172a]">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => setFormsFocusMode(false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                        title="Restore main top toolbar and navigation sidebar"
                      >
                        <Minimize2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        Show Top Bars
                      </button>
                      <button
                        type="button"
                        onClick={() => setToolsSidebarCollapsed((v) => !v)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                        title={toolsSidebarCollapsed ? 'Show PDF Tools list' : 'Hide PDF Tools list'}
                      >
                        {toolsSidebarCollapsed ? (
                          <PanelLeftOpen className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                        ) : (
                          <PanelLeftClose className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                        )}
                        <span className="hidden sm:inline">PDF Tools</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => pdfUploadRef.current?.click()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-800 dark:text-blue-200"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Upload PDF / Word / Excel
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleSelectTool('omr-generator')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200"
                        title="Generate a blank fillable OMR Answer Sheet directly without uploading any document"
                      >
                        <Grid2x2 className="w-3.5 h-3.5" />
                        Blank OMR Sheet
                      </button>
                      {officeFormDraft && !showOfficeDraftEditor && (
                        <button
                          type="button"
                          onClick={() => setShowOfficeDraftEditor(true)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-200"
                          title="Re-open Docs/Sheets layout editor to adjust spaces, MCQ page breaks, or descriptive box areas"
                        >
                          {officeFormDraft.kind === 'docx' ? (
                            <FileText className="w-3.5 h-3.5" />
                          ) : (
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                          )}
                          Edit {officeFormDraft.kind === 'docx' ? 'Docs' : 'Sheets'} Layout
                        </button>
                      )}
                      {(effectivePdfBytes || officeFormDraft) && (
                        <span className="hidden md:inline-block text-xs font-semibold text-slate-600 dark:text-slate-300 truncate max-w-[210px] pl-1">
                          {officeFormDraft ? officeFormDraft.sourceFileName : `${effectivePdfTitle}.pdf`}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {!showOfficeDraftEditor && (
                        <>
                          <button
                            type="button"
                            onClick={() => setShowFormsInspector((v) => !v)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 text-slate-700 dark:text-slate-200"
                            title={showFormsInspector ? 'Hide Field Properties panel for wider form view' : 'Show Field Properties panel'}
                          >
                            {showFormsInspector ? (
                              <PanelRightClose className="w-3.5 h-3.5" />
                            ) : (
                              <PanelRightOpen className="w-3.5 h-3.5 text-blue-600" />
                            )}
                            <span className="hidden sm:inline">{showFormsInspector ? 'Hide Panel' : 'Properties'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const next = !formRequireStart;
                              setFormRequireStart(next);
                              if (next) {
                                setShowFormsInspector(true);
                                if (formNonCoreNames.length === 0 && newFormFields.length > 0) {
                                  setFormNonCoreNames(
                                    newFormFields
                                      .filter((f) => isLikelyNonCoreFieldName(f.name, f.kind))
                                      .map((f) => f.name),
                                  );
                                }
                              }
                            }}
                            title="Require clicking Start before filling, with optional countdown timer & auto-lock (configure duration & non-core fields in Properties panel)"
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                              formRequireStart
                                ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200'
                                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {formRequireStart && formEnableTimer ? (
                              <Clock className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Play className="w-3.5 h-3.5 text-emerald-600" />
                            )}
                            <span>
                              {formRequireStart
                                ? formEnableTimer && formUseFixedTime
                                  ? `Start + ${formDurationMinutes}m`
                                  : formEnableTimer
                                    ? 'Start + Timer'
                                    : 'Start Gate ON'
                                : 'Start / Timer'}
                            </span>
                          </button>
                          <label
                            title="Block copy-paste and drag-drop inside text & descriptive boxes so answers must be typed manually"
                            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                              formDisablePaste
                                ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200'
                                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={formDisablePaste}
                              onChange={(e) => setFormDisablePaste(e.target.checked)}
                              className="rounded border-slate-300 text-rose-600"
                            />
                            <span>Disable Paste</span>
                          </label>
                          <select
                            value={formIndicFont}
                            onChange={(e) => setFormIndicFont(e.target.value as IndicAcroFontChoice)}
                            aria-label="Acrobat Indic Unicode Font"
                            title="Embed a full Latin + Indic Unicode TrueType font so Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali & Gujarati render visibly in Adobe Acrobat Reader (instead of dots)"
                            className={`px-2 py-1 rounded-lg text-xs font-semibold border cursor-pointer max-w-[165px] ${
                              formIndicFont !== 'none'
                                ? 'border-indigo-300 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200'
                                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {INDIC_ACRO_FONT_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={busy || !effectivePdfBytes}
                            onClick={runSelectedTool}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white"
                          >
                            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                            Build Fillable PDF
                          </button>
                        </>
                      )}
                      {resultInfo?.pdfBytes && resultInfo.suggestedFilename && (
                        <>
                          <button
                            type="button"
                            onClick={handleSaveOutputToLibrary}
                            disabled={busy || resultInfo.savedToLibrary}
                            title="Save editable fillable PDF to your Library (all fillable fields stay unlocked and editable)"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 disabled:opacity-60"
                          >
                            {resultInfo.savedToLibrary ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <FolderPlus className="w-3.5 h-3.5" />
                            )}
                            <span className="hidden sm:inline">
                              {resultInfo.savedToLibrary ? 'Saved to Library' : 'Save Fillable'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => triggerDownload(resultInfo.pdfBytes!, resultInfo.suggestedFilename!)}
                            title="Download editable fillable PDF (all fillable fields remain interactive)"
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Download Fillable PDF
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* STEP 1 FOR UPLOADED WORD / EXCEL: Editable Docs / Sheets Layout Studio */}
                {showOfficeDraftEditor && officeFormDraft ? (
                  <OfficeFormDraftEditor
                    draft={officeFormDraft}
                    onChangeDraft={setOfficeFormDraft}
                    onConvertToFillablePdf={() => void handleConvertOfficeDraftToPdf()}
                    onUploadDifferentFile={() => pdfUploadRef.current?.click()}
                    onBackToPdfCanvas={effectivePdfBytes ? () => setShowOfficeDraftEditor(false) : undefined}
                    hasExistingPdf={Boolean(effectivePdfBytes)}
                    busy={busy}
                    defaultMaxWords={defaultMaxWords}
                  />
                ) : (
                  <>
                {/* Visual Interactive Form Designer & Direct-Edit Toolbar (FROZEN while page scrolls!) */}
                <div className="shrink-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-2.5 sm:p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        PDF Fill Form Tools
                      </span>
                      {officeFormDraft && !isFormsFocused && (
                        <button
                          type="button"
                          onClick={() => setShowOfficeDraftEditor(true)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100"
                        >
                          Edit {officeFormDraft.kind === 'docx' ? 'Docs' : 'Sheets'} Layout
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowOmrGridBuilder((v) => !v)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                          showOmrGridBuilder
                            ? 'bg-violet-600 border-violet-600 text-white'
                            : 'border-violet-200 dark:border-violet-800 bg-violet-50/80 dark:bg-violet-950/40 text-violet-800 dark:text-violet-200 hover:bg-violet-100 dark:hover:bg-violet-900/50'
                        }`}
                      >
                        <Grid2x2 className="w-3.5 h-3.5" />
                        + OMR Answer Sheet Block
                      </button>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>Descriptive Limit:</span>
                        <input
                          type="number"
                          min={5}
                          max={5000}
                          value={defaultMaxWords}
                          onChange={(e) => setDefaultMaxWords(Math.max(5, parseInt(e.target.value || '100', 10)))}
                          className="w-16 px-2 py-0.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 tabular-nums"
                        />
                        <span>words</span>
                      </div>
                      {!isFormsFocused && (
                        <>
                          <button
                            type="button"
                            onClick={() => setShowFormsInspector((v) => !v)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 text-slate-700 dark:text-slate-200"
                          >
                            {showFormsInspector ? (
                              <PanelRightClose className="w-3.5 h-3.5" />
                            ) : (
                              <PanelRightOpen className="w-3.5 h-3.5 text-blue-600" />
                            )}
                            <span className="hidden sm:inline">{showFormsInspector ? 'Hide Panel' : 'Properties'}</span>
                          </button>
                          <label
                            title="Block copy-paste and drag-drop inside text & descriptive boxes so answers must be typed manually"
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer whitespace-nowrap ${
                              formDisablePaste
                                ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200'
                                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={formDisablePaste}
                              onChange={(e) => setFormDisablePaste(e.target.checked)}
                              className="rounded border-slate-300 text-rose-600"
                            />
                            <span>Disable Paste</span>
                          </label>
                          <select
                            value={formIndicFont}
                            onChange={(e) => setFormIndicFont(e.target.value as IndicAcroFontChoice)}
                            aria-label="Acrobat Indic Unicode Font"
                            title="Embed a full Latin + Indic Unicode TrueType font so Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali & Gujarati render visibly in Adobe Acrobat Reader"
                            className={`px-2 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer max-w-[150px] ${
                              formIndicFont !== 'none'
                                ? 'border-indigo-300 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200'
                                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {INDIC_ACRO_FONT_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={busy || !effectivePdfBytes}
                            onClick={runSelectedTool}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white"
                          >
                            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                            Build Fillable PDF
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Quick OMR Multi-Question Grid Builder */}
                  {showOmrGridBuilder && (
                    <div className="rounded-lg border border-violet-200 dark:border-violet-900/60 bg-violet-50/70 dark:bg-violet-950/30 p-3 flex flex-wrap items-end gap-3">
                      <div>
                        <label className="block text-[10px] font-semibold text-violet-900 dark:text-violet-200 mb-1">
                          Questions
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={50}
                          value={omrGridCount}
                          onChange={(e) => setOmrGridCount(Math.max(1, Math.min(50, parseInt(e.target.value || '10', 10))))}
                          className="w-16 px-2 py-1 text-xs rounded border border-violet-300 dark:border-violet-800 bg-white dark:bg-slate-900 tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-violet-900 dark:text-violet-200 mb-1">
                          Choices
                        </label>
                        <select
                          value={omrGridPreset}
                          onChange={(e) => setOmrGridPreset(e.target.value as 'ABCD' | 'ABCDE' | 'TF' | '12345')}
                          className="px-2 py-1 text-xs rounded border border-violet-300 dark:border-violet-800 bg-white dark:bg-slate-900"
                        >
                          <option value="ABCD">A, B, C, D</option>
                          <option value="ABCDE">A, B, C, D, E</option>
                          <option value="TF">True / False (T, F)</option>
                          <option value="12345">1, 2, 3, 4, 5</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-violet-900 dark:text-violet-200 mb-1">
                          Columns
                        </label>
                        <select
                          value={omrGridCols}
                          onChange={(e) => setOmrGridCols((parseInt(e.target.value, 10) === 2 ? 2 : 1) as 1 | 2)}
                          className="px-2 py-1 text-xs rounded border border-violet-300 dark:border-violet-800 bg-white dark:bg-slate-900"
                        >
                          <option value={1}>1 Column</option>
                          <option value={2}>2 Columns</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-violet-900 dark:text-violet-200 mb-1">
                          Ink Color
                        </label>
                        <div className="flex items-center gap-1">
                          {['#0f172a', '#be123c', '#1d4ed8', '#047857'].map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => setOmrGridColor(hex)}
                              className={`w-5 h-5 rounded-full border-2 ${
                                omrGridColor === hex ? 'border-violet-500 scale-110' : 'border-white dark:border-slate-800'
                              }`}
                              style={{ backgroundColor: hex }}
                              title={hex}
                            />
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!effectivePdfBytes}
                        onClick={() => {
                          const optMap = {
                            ABCD: ['A', 'B', 'C', 'D'],
                            ABCDE: ['A', 'B', 'C', 'D', 'E'],
                            TF: ['T', 'F'],
                            '12345': ['1', '2', '3', '4', '5'],
                          };
                          const opts = optMap[omrGridPreset];
                          const startQ = newFormFields.filter((f) => f.kind === 'omr').length + 1;
                          const rowsPerCol = Math.ceil(omrGridCount / omrGridCols);
                          const bubbleSize = 15;
                          const bubbleGap = 11;
                          const rowStepY = 26;
                          const colStepX = omrGridCols === 2 ? 250 : 0;
                          const startX = 48;
                          const startY = 88;
                          const batch: NewAcroFormFieldSpec[] = [];
                          const now = Date.now();

                          for (let i = 0; i < omrGridCount; i++) {
                            const col = Math.floor(i / rowsPerCol);
                            const row = i % rowsPerCol;
                            const qNum = startQ + i;
                            const qLabel = `Q${qNum}.`;
                            const dims = computeOmrBoundingBox({
                              options: opts,
                              omrLayout: 'horizontal',
                              omrBubbleSize: bubbleSize,
                              omrBubbleGap: bubbleGap,
                              omrShowQuestionLabel: true,
                              omrQuestionLabel: qLabel,
                            });
                            batch.push({
                              id: `nf_omr_${now}_${i}`,
                              name: `MCQ_Q${qNum}`,
                              kind: 'omr',
                              pageNumber: previewPage,
                              x: startX + col * colStepX,
                              y: Math.min(760, startY + row * rowStepY),
                              width: dims.width,
                              height: dims.height,
                              options: [...opts],
                              defaultValue: '',
                              omrLayout: 'horizontal',
                              omrMultiSelect: false,
                              omrBubbleSize: bubbleSize,
                              omrBubbleGap: bubbleGap,
                              omrShowQuestionLabel: true,
                              omrQuestionLabel: qLabel,
                              omrColorHex: omrGridColor,
                              omrSelectedOptions: [],
                            });
                          }

                          setNewFormFields((prev) => [...prev, ...batch]);
                          if (batch[0]) {
                            setSelectedTextEditId(null);
                            setSelectedFieldId(batch[0].id);
                          }
                          setPreviewSource('input');
                          setFormToolMode('select');
                          setShowOmrGridBuilder(false);
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-violet-600 hover:bg-violet-700 disabled:opacity-45 text-white"
                      >
                        Insert {omrGridCount} OMR Rows on Page {previewPage}
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'select', label: 'Select / Move', icon: MousePointer2, accent: 'blue' },
                        { id: 'edit-text', label: 'Edit PDF Text', icon: Type, accent: 'indigo' },
                        { id: 'omr', label: '+ OMR Bubbles', icon: CircleDot, accent: 'violet' },
                        { id: 'omr-lines', label: 'Lines → OMR', icon: CircleDot, accent: 'violet' },
                        { id: 'text', label: '+ Text Field', icon: TextCursorInput, accent: 'blue' },
                        { id: 'textarea', label: '+ Descriptive Box', icon: AlignLeft, accent: 'indigo' },
                        { id: 'dropdown-lines', label: 'Lines → Dropdown', icon: ListChecks, accent: 'emerald' },
                        { id: 'dropdown', label: '+ Dropdown', icon: ChevronDown, accent: 'emerald' },
                        { id: 'checkbox', label: '+ Checkbox', icon: CheckSquare, accent: 'sky' },
                        { id: 'date', label: '+ Date', icon: Calendar, accent: 'blue' },
                        { id: 'signature', label: '+ Signature', icon: PenTool, accent: 'amber' },
                      ] as const
                    ).map((toolBtn) => {
                      const Icon = toolBtn.icon;
                      const active = formToolMode === toolBtn.id;
                      return (
                        <button
                          key={toolBtn.id}
                          type="button"
                          onClick={() => {
                            setFormToolMode(toolBtn.id);
                            setPreviewSource('input');
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                            active
                              ? toolBtn.accent === 'violet'
                                ? 'bg-violet-600 border-violet-600 text-white shadow-xs'
                                : toolBtn.accent === 'emerald'
                                  ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                                  : toolBtn.accent === 'indigo'
                                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                                    : toolBtn.accent === 'amber'
                                      ? 'bg-amber-600 border-amber-600 text-white shadow-xs'
                                      : 'bg-blue-600 border-blue-600 text-white shadow-xs'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          {toolBtn.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Interactive Canvas + Collapsible Selected Element Inspector (Independent Page & Inspector Scrolling!) */}
                <div
                  className={`grid grid-cols-1 xl:grid-cols-12 gap-3 ${
                    isFormsFixedViewport ? 'flex-1 min-h-0 overflow-hidden items-stretch' : 'items-start'
                  }`}
                >
                  <div
                    className={`${showFormsInspector ? 'xl:col-span-9' : 'xl:col-span-12'} ${
                      isFormsFixedViewport ? 'h-full min-h-0 flex flex-col overflow-hidden' : ''
                    }`}
                  >
                    <PdfToolLivePreview
                      toolId="forms"
                      fillHeight={isFormsFixedViewport}
                      inputBytes={effectivePdfBytes}
                      outputBytes={resultInfo?.pdfBytes || null}
                      password={pdfPassword}
                      previewSource={previewSource}
                      onPreviewSourceChange={setPreviewSource}
                      currentPage={previewPage}
                      onPageChange={setPreviewPage}
                      onTotalPagesChange={(n) => {
                        setFormPageCount(n);
                      }}
                      formToolMode={formToolMode}
                      onFormToolModeChange={setFormToolMode}
                      newFields={newFormFields}
                      onChangeNewFields={setNewFormFields}
                      textEdits={textEdits}
                      onChangeTextEdits={setTextEdits}
                      selectedFieldId={selectedFieldId}
                      onSelectField={setSelectedFieldId}
                      selectedTextEditId={selectedTextEditId}
                      onSelectTextEdit={setSelectedTextEditId}
                      defaultMaxWords={defaultMaxWords}
                    />
                  </div>

                  {/* Right Inspector Panel (collapsible & independently scrollable) */}
                  {showFormsInspector && (
                  <div
                    className={`xl:col-span-3 space-y-3 ${
                      isFormsFixedViewport ? 'h-full min-h-0 overflow-y-auto pr-0.5' : ''
                    }`}
                  >
                    {/* Selected Field Inspector */}
                    {selectedField ? (
                      <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-white dark:bg-[#111827] p-3.5 space-y-3">
                        <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                            Field Properties
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setNewFormFields((prev) => prev.filter((f) => f.id !== selectedField.id));
                              setSelectedFieldId(null);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="col-span-2">
                            <label className="block text-[11px] font-medium text-slate-500 mb-1">Field Name</label>
                            <input
                              type="text"
                              value={selectedField.name}
                              onChange={(e) =>
                                setNewFormFields((list) =>
                                  list.map((f) => (f.id === selectedField.id ? { ...f, name: e.target.value } : f)),
                                )
                              }
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-medium text-slate-500 mb-1">Field Type</label>
                            <select
                              value={selectedField.kind}
                              onChange={(e) => {
                                const nextKind = e.target.value as NewAcroFormFieldSpec['kind'];
                                setNewFormFields((list) =>
                                  list.map((f) => {
                                    if (f.id !== selectedField.id) return f;
                                    if (nextKind === 'omr') {
                                      const opts =
                                        f.options && f.options.length >= 2 ? f.options : ['A', 'B', 'C', 'D'];
                                      const nextSpec: NewAcroFormFieldSpec = {
                                        ...f,
                                        kind: 'omr',
                                        options: opts,
                                        omrLayout: f.omrLayout || 'horizontal',
                                        omrBubbleSize: f.omrBubbleSize || 16,
                                        omrBubbleGap: f.omrBubbleGap || 14,
                                        omrShowQuestionLabel: f.omrShowQuestionLabel ?? true,
                                        omrQuestionLabel: f.omrQuestionLabel || 'Q1.',
                                        omrColorHex: f.omrColorHex || '#0f172a',
                                      };
                                      const dims = computeOmrBoundingBox(nextSpec);
                                      return { ...nextSpec, width: dims.width, height: dims.height };
                                    }
                                    return {
                                      ...f,
                                      kind: nextKind,
                                      height: nextKind === 'textarea' ? Math.max(f.height, 84) : f.height,
                                      maxWords: nextKind === 'textarea' ? f.maxWords || defaultMaxWords : undefined,
                                      options:
                                        nextKind === 'dropdown' && (!f.options || f.options.length === 0)
                                          ? ['Option 1', 'Option 2', 'Option 3']
                                          : f.options,
                                    };
                                  }),
                                );
                              }}
                              className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                            >
                              <option value="omr">OMR Bubbles (MCQ)</option>
                              <option value="text">Text Field</option>
                              <option value="textarea">Descriptive Text Box</option>
                              <option value="dropdown">Dropdown</option>
                              <option value="checkbox">Checkbox</option>
                              <option value="date">Date</option>
                              <option value="signature">Signature</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-medium text-slate-500 mb-1">
                              Page (1–{Math.max(1, formPageCount)})
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={Math.max(1, formPageCount)}
                              value={selectedField.pageNumber}
                              onChange={(e) => {
                                const p = Math.max(1, Math.min(formPageCount, parseInt(e.target.value || '1', 10)));
                                setNewFormFields((list) =>
                                  list.map((f) => (f.id === selectedField.id ? { ...f, pageNumber: p } : f)),
                                );
                                setPreviewPage(p);
                              }}
                              className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 tabular-nums"
                            />
                          </div>
                        </div>

                        {/* OMR Sheet MCQ Bubble Controls */}
                        {selectedField.kind === 'omr' && (
                          <div className="p-2.5 rounded-lg bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-900/60 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold text-violet-900 dark:text-violet-200">
                                OMR Bubble Options
                              </span>
                              <div className="flex flex-wrap gap-1">
                                {(
                                  [
                                    { label: 'A–D', opts: ['A', 'B', 'C', 'D'] },
                                    { label: 'A–E', opts: ['A', 'B', 'C', 'D', 'E'] },
                                    { label: 'T/F', opts: ['T', 'F'] },
                                    { label: '1–5', opts: ['1', '2', '3', '4', '5'] },
                                  ] as const
                                ).map((preset) => (
                                  <button
                                    key={preset.label}
                                    type="button"
                                    onClick={() =>
                                      setNewFormFields((list) =>
                                        list.map((f) => {
                                          if (f.id !== selectedField.id) return f;
                                          const next: NewAcroFormFieldSpec = {
                                            ...f,
                                            options: [...preset.opts],
                                            omrItemPositions: undefined,
                                            defaultValue: '',
                                            omrSelectedOptions: [],
                                          };
                                          const dims = computeOmrBoundingBox(next);
                                          return { ...next, width: dims.width, height: dims.height };
                                        }),
                                      )
                                    }
                                    className="px-1.5 py-0.5 rounded text-[10px] font-semibold border border-violet-300 dark:border-violet-700 bg-white dark:bg-slate-900 text-violet-800 dark:text-violet-200 hover:bg-violet-100"
                                  >
                                    {preset.label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div>
                              <label className="block text-[10px] text-violet-800/80 dark:text-violet-300 mb-0.5">
                                Bubble Choices (comma-separated)
                              </label>
                              <input
                                type="text"
                                value={(selectedField.options || ['A', 'B', 'C', 'D']).join(', ')}
                                onChange={(e) => {
                                  const opts = e.target.value
                                    .split(/[,;\n]+/)
                                    .map((s) => s.trim())
                                    .filter(Boolean);
                                  setNewFormFields((list) =>
                                    list.map((f) => {
                                      if (f.id !== selectedField.id) return f;
                                      const next: NewAcroFormFieldSpec = {
                                        ...f,
                                        options: opts.length ? opts : ['A', 'B'],
                                      };
                                      const dims = computeOmrBoundingBox(next);
                                      return { ...next, width: dims.width, height: dims.height };
                                    }),
                                  );
                                }}
                                className="w-full px-2 py-1 text-xs rounded border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-900 font-mono"
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[10px] text-violet-800/80 dark:text-violet-300 mb-0.5">
                                  Selection Type
                                </label>
                                <select
                                  value={selectedField.omrMultiSelect ? 'multi' : 'single'}
                                  onChange={(e) => {
                                    const multi = e.target.value === 'multi';
                                    setNewFormFields((list) =>
                                      list.map((f) =>
                                        f.id === selectedField.id
                                          ? { ...f, omrMultiSelect: multi, defaultValue: '', omrSelectedOptions: [] }
                                          : f,
                                      ),
                                    );
                                  }}
                                  className="w-full px-2 py-1 text-xs rounded border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-900"
                                >
                                  <option value="single">Single Answer (Radio)</option>
                                  <option value="multi">Multi-Select (Check)</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[10px] text-violet-800/80 dark:text-violet-300 mb-0.5">
                                  Layout
                                </label>
                                <select
                                  value={selectedField.omrLayout || 'horizontal'}
                                  onChange={(e) => {
                                    const layout = e.target.value as 'horizontal' | 'vertical';
                                    setNewFormFields((list) =>
                                      list.map((f) => {
                                        if (f.id !== selectedField.id) return f;
                                        const next: NewAcroFormFieldSpec = {
                                          ...f,
                                          omrLayout: layout,
                                          omrItemPositions: undefined,
                                        };
                                        const dims = computeOmrBoundingBox(next);
                                        return { ...next, width: dims.width, height: dims.height };
                                      }),
                                    );
                                  }}
                                  className="w-full px-2 py-1 text-xs rounded border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-900"
                                >
                                  <option value="horizontal">Horizontal Row</option>
                                  <option value="vertical">Vertical Stack</option>
                                </select>
                              </div>
                            </div>

                            {selectedField.omrItemPositions && selectedField.omrItemPositions.length > 0 && (
                              <div className="flex items-center justify-between text-[10px] text-violet-800 dark:text-violet-300 bg-violet-100/80 dark:bg-violet-900/40 px-2 py-1 rounded">
                                <span>Aligned to {selectedField.omrItemPositions.length} MCQ PDF lines</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setNewFormFields((list) =>
                                      list.map((f) => {
                                        if (f.id !== selectedField.id) return f;
                                        const next: NewAcroFormFieldSpec = {
                                          ...f,
                                          omrItemPositions: undefined,
                                          omrLayout: 'horizontal',
                                        };
                                        const dims = computeOmrBoundingBox(next);
                                        return { ...next, width: dims.width, height: dims.height };
                                      }),
                                    )
                                  }
                                  className="underline font-semibold"
                                >
                                  Make uniform row
                                </button>
                              </div>
                            )}

                            <div className="grid grid-cols-3 gap-1.5 items-end">
                              <div>
                                <label className="block text-[10px] text-violet-800/80 dark:text-violet-300 mb-0.5">
                                  Bubble (pt)
                                </label>
                                <input
                                  type="number"
                                  min={11}
                                  max={28}
                                  value={selectedField.omrBubbleSize ?? 16}
                                  onChange={(e) => {
                                    const size = Math.max(11, Math.min(28, parseInt(e.target.value || '16', 10)));
                                    setNewFormFields((list) =>
                                      list.map((f) => {
                                        if (f.id !== selectedField.id) return f;
                                        const next: NewAcroFormFieldSpec = { ...f, omrBubbleSize: size };
                                        const dims = computeOmrBoundingBox(next);
                                        return { ...next, width: dims.width, height: dims.height };
                                      }),
                                    );
                                  }}
                                  className="w-full px-1.5 py-1 text-xs rounded border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-900 tabular-nums"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] text-violet-800/80 dark:text-violet-300 mb-0.5">
                                  Gap (pt)
                                </label>
                                <input
                                  type="number"
                                  min={4}
                                  max={64}
                                  value={selectedField.omrBubbleGap ?? 14}
                                  onChange={(e) => {
                                    const gap = Math.max(4, Math.min(64, parseInt(e.target.value || '14', 10)));
                                    setNewFormFields((list) =>
                                      list.map((f) => {
                                        if (f.id !== selectedField.id) return f;
                                        const next: NewAcroFormFieldSpec = { ...f, omrBubbleGap: gap };
                                        const dims = computeOmrBoundingBox(next);
                                        return { ...next, width: dims.width, height: dims.height };
                                      }),
                                    );
                                  }}
                                  className="w-full px-1.5 py-1 text-xs rounded border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-900 tabular-nums"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] text-violet-800/80 dark:text-violet-300 mb-0.5">
                                  Ink Color
                                </label>
                                <input
                                  type="color"
                                  value={selectedField.omrColorHex || '#0f172a'}
                                  onChange={(e) =>
                                    setNewFormFields((list) =>
                                      list.map((f) =>
                                        f.id === selectedField.id ? { ...f, omrColorHex: e.target.value } : f,
                                      ),
                                    )
                                  }
                                  className="w-full h-7 rounded border border-violet-200 dark:border-violet-800 bg-transparent cursor-pointer"
                                />
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer text-violet-900 dark:text-violet-200">
                                <input
                                  type="checkbox"
                                  checked={Boolean(selectedField.omrShowQuestionLabel)}
                                  onChange={(e) => {
                                    const show = e.target.checked;
                                    setNewFormFields((list) =>
                                      list.map((f) => {
                                        if (f.id !== selectedField.id) return f;
                                        const next: NewAcroFormFieldSpec = {
                                          ...f,
                                          omrShowQuestionLabel: show,
                                          omrQuestionLabel: f.omrQuestionLabel || 'Q1.',
                                        };
                                        const dims = computeOmrBoundingBox(next);
                                        return { ...next, width: dims.width, height: dims.height };
                                      }),
                                    );
                                  }}
                                />
                                Show label
                              </label>
                              {selectedField.omrShowQuestionLabel && (
                                <input
                                  type="text"
                                  value={selectedField.omrQuestionLabel || ''}
                                  onChange={(e) => {
                                    const lbl = e.target.value;
                                    setNewFormFields((list) =>
                                      list.map((f) => {
                                        if (f.id !== selectedField.id) return f;
                                        const next: NewAcroFormFieldSpec = { ...f, omrQuestionLabel: lbl };
                                        const dims = computeOmrBoundingBox(next);
                                        return { ...next, width: dims.width, height: dims.height };
                                      }),
                                    );
                                  }}
                                  placeholder="Q1."
                                  className="flex-1 px-2 py-0.5 text-xs rounded border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-900"
                                />
                              )}
                            </div>

                            {/* Interactive Pre-fill / Answer Key Bubbles */}
                            <div className="space-y-1 pt-1 border-t border-violet-200/70 dark:border-violet-800/60">
                              <div className="text-[10px] font-medium text-violet-800/80 dark:text-violet-300">
                                Pre-fill / Test Answer (optional):
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {(selectedField.options || ['A', 'B', 'C', 'D']).map((opt, idx) => {
                                  const code = getOmrBubbleCode(opt, idx);
                                  const active = selectedField.omrMultiSelect
                                    ? (selectedField.omrSelectedOptions || []).includes(opt)
                                    : selectedField.defaultValue === opt || selectedField.defaultValue === code;
                                  const ink = selectedField.omrColorHex || '#0f172a';
                                  return (
                                    <button
                                      key={`${opt}_${idx}`}
                                      type="button"
                                      onClick={() =>
                                        setNewFormFields((list) =>
                                          list.map((f) => {
                                            if (f.id !== selectedField.id) return f;
                                            if (f.omrMultiSelect) {
                                              const cur = new Set(f.omrSelectedOptions || []);
                                              if (cur.has(opt)) cur.delete(opt);
                                              else cur.add(opt);
                                              return { ...f, omrSelectedOptions: Array.from(cur) };
                                            }
                                            return { ...f, defaultValue: f.defaultValue === opt ? '' : opt };
                                          }),
                                        )
                                      }
                                      className="w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center border-2 transition-transform hover:scale-105"
                                      style={{
                                        borderColor: ink,
                                        backgroundColor: active ? ink : '#ffffff',
                                        color: active ? '#ffffff' : ink,
                                      }}
                                    >
                                      {code}
                                    </button>
                                  );
                                })}
                                {(selectedField.defaultValue || (selectedField.omrSelectedOptions?.length || 0) > 0) && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setNewFormFields((list) =>
                                        list.map((f) =>
                                          f.id === selectedField.id
                                            ? { ...f, defaultValue: '', omrSelectedOptions: [] }
                                            : f,
                                        ),
                                      )
                                    }
                                    className="text-[10px] text-slate-500 underline ml-1"
                                  >
                                    Clear
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Descriptive Text Box Word Limit Controls */}
                        {selectedField.kind === 'textarea' && (
                          <div className="p-2.5 rounded-lg bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/60 space-y-2">
                            <div className="flex items-center justify-between">
                              <label className="text-[11px] font-semibold text-indigo-900 dark:text-indigo-200">
                                Word Limit (Descriptive Box)
                              </label>
                              <input
                                type="number"
                                min={1}
                                max={10000}
                                value={selectedField.maxWords ?? defaultMaxWords}
                                onChange={(e) => {
                                  const w = Math.max(1, parseInt(e.target.value || '100', 10));
                                  setNewFormFields((list) =>
                                    list.map((f) => (f.id === selectedField.id ? { ...f, maxWords: w } : f)),
                                  );
                                }}
                                className="w-20 px-2 py-1 text-xs rounded border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 tabular-nums font-semibold"
                              />
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {[25, 50, 100, 200, 500].map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() =>
                                    setNewFormFields((list) =>
                                      list.map((f) => (f.id === selectedField.id ? { ...f, maxWords: preset } : f)),
                                    )
                                  }
                                  className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                                    selectedField.maxWords === preset
                                      ? 'bg-indigo-600 border-indigo-600 text-white'
                                      : 'bg-white dark:bg-slate-900 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300'
                                  }`}
                                >
                                  {preset}w
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Dropdown Options Editor */}
                        {selectedField.kind === 'dropdown' && (
                          <div className="space-y-1.5">
                            <label className="block text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                              Dropdown Options (one per line)
                            </label>
                            <textarea
                              rows={4}
                              value={(selectedField.options || []).join('\n')}
                              onChange={(e) => {
                                const opts = e.target.value
                                  .split(/\r?\n/)
                                  .map((s) => s.trim())
                                  .filter(Boolean);
                                setNewFormFields((list) =>
                                  list.map((f) =>
                                    f.id === selectedField.id
                                      ? { ...f, options: opts.length ? opts : ['Option 1'], defaultValue: opts[0] || '' }
                                      : f,
                                  ),
                                );
                              }}
                              className="w-full p-2 text-xs rounded-lg border border-emerald-200 dark:border-emerald-800 bg-slate-50 dark:bg-slate-900 font-mono"
                            />
                            {selectedField.coverRects && selectedField.coverRects.length > 0 && (
                              <div className="flex items-center justify-between text-[11px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-1 rounded">
                                <span>Replaces {selectedField.coverRects.length} original PDF line(s)</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setNewFormFields((list) =>
                                      list.map((f) => (f.id === selectedField.id ? { ...f, coverRects: [] } : f)),
                                    )
                                  }
                                  className="underline font-medium"
                                >
                                  Keep lines
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Signature Field Mode Selector */}
                        {selectedField.kind === 'signature' && (
                          <div className="p-2.5 rounded-lg bg-amber-50/85 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 space-y-2">
                            <div className="text-[11px] font-semibold text-amber-950 dark:text-amber-200">
                              Signature Behavior
                            </div>
                            <select
                              value={selectedField.signatureMode || 'native-sig'}
                              onChange={(e) => {
                                const mode = e.target.value as 'native-sig' | 'text-box';
                                setNewFormFields((list) =>
                                  list.map((f) =>
                                    f.id === selectedField.id ? { ...f, signatureMode: mode } : f,
                                  ),
                                );
                              }}
                              className="w-full px-2 py-1.5 text-xs rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900"
                            >
                              <option value="native-sig">
                                Native Digital Signature (e-Sign Draw/Type/Upload/Cert + Acrobat/Foxit)
                              </option>
                              <option value="text-box">
                                Signature Box (e-Sign in DocFlow Readers + Typed in Browser)
                              </option>
                            </select>
                            <p className="text-[10px] text-amber-900/80 dark:text-amber-300/85 leading-snug">
                              In DocFlow Web &amp; Standalone Readers, clicking this field opens Draw, Type Full Name, Upload Image, and Digital Certificate signing. Native mode also triggers built-in signing in Adobe Acrobat, Foxit, and Preview.
                            </p>
                          </div>
                        )}

                        {/* Text Formatting Controls for Text Boxes, Descriptive Boxes, Dropdowns, Dates & Signatures */}
                        {(selectedField.kind === 'text' ||
                          selectedField.kind === 'textarea' ||
                          selectedField.kind === 'dropdown' ||
                          selectedField.kind === 'date' ||
                          selectedField.kind === 'signature') && (
                          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 space-y-2">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                                Text Format (Font, Size & Color)
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const fmtPatch = {
                                    fontFamily: selectedField.fontFamily || ('Helvetica' as AcroFormFontFamily),
                                    fontSize: selectedField.fontSize ?? 10,
                                    textColorHex: selectedField.textColorHex || '#0f172a',
                                    textAlign: selectedField.textAlign || ('left' as AcroFormTextAlign),
                                  };
                                  setNewFormFields((list) =>
                                    list.map((f) =>
                                      f.kind === 'text' ||
                                      f.kind === 'textarea' ||
                                      f.kind === 'dropdown' ||
                                      f.kind === 'date' ||
                                      f.kind === 'signature'
                                        ? { ...f, ...fmtPatch }
                                        : f,
                                    ),
                                  );
                                }}
                                title="Apply this font family, size, color & alignment to all text, descriptive, and dropdown boxes in the form"
                                className="px-1.5 py-0.5 rounded text-[10px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 border border-blue-200 dark:border-blue-800 whitespace-nowrap"
                              >
                                Apply to All Boxes
                              </button>
                            </div>

                            <div className="grid grid-cols-3 gap-1.5">
                              <div className="col-span-2">
                                <label className="block text-[10px] text-slate-500 mb-0.5">Font Family</label>
                                <select
                                  value={selectedField.fontFamily || 'Helvetica'}
                                  onChange={(e) => {
                                    const ff = e.target.value as AcroFormFontFamily;
                                    setNewFormFields((list) =>
                                      list.map((f) => (f.id === selectedField.id ? { ...f, fontFamily: ff } : f)),
                                    );
                                  }}
                                  className="w-full px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                                >
                                  <option value="Helvetica">Helvetica (Sans)</option>
                                  <option value="Helvetica-Bold">Helvetica Bold</option>
                                  <option value="Times-Roman">Times New Roman</option>
                                  <option value="Times-Bold">Times Bold</option>
                                  <option value="Courier">Courier (Mono)</option>
                                  <option value="Courier-Bold">Courier Bold</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[10px] text-slate-500 mb-0.5">Size (pt)</label>
                                <input
                                  type="number"
                                  min={6}
                                  max={36}
                                  value={selectedField.fontSize ?? 10}
                                  onChange={(e) => {
                                    const sz = Math.max(6, Math.min(36, parseFloat(e.target.value || '10')));
                                    setNewFormFields((list) =>
                                      list.map((f) => (f.id === selectedField.id ? { ...f, fontSize: sz } : f)),
                                    );
                                  }}
                                  className="w-full px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums font-semibold"
                                />
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1">
                              {[8, 9, 10, 11, 12, 14].map((sz) => (
                                <button
                                  key={sz}
                                  type="button"
                                  onClick={() =>
                                    setNewFormFields((list) =>
                                      list.map((f) => (f.id === selectedField.id ? { ...f, fontSize: sz } : f)),
                                    )
                                  }
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border tabular-nums ${
                                    (selectedField.fontSize ?? 10) === sz
                                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                                  }`}
                                >
                                  {sz}pt
                                </button>
                              ))}
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <div className="flex items-center gap-1.5">
                                <label className="text-[10px] text-slate-500">Color:</label>
                                <input
                                  type="color"
                                  value={selectedField.textColorHex || '#0f172a'}
                                  onChange={(e) =>
                                    setNewFormFields((list) =>
                                      list.map((f) =>
                                        f.id === selectedField.id ? { ...f, textColorHex: e.target.value } : f,
                                      ),
                                    )
                                  }
                                  className="w-6 h-6 rounded border border-slate-200 dark:border-slate-700 cursor-pointer p-0.5 bg-white"
                                />
                                {['#0f172a', '#1e3a8a', '#1d4ed8', '#b91c1c', '#047857'].map((hex) => (
                                  <button
                                    key={hex}
                                    type="button"
                                    title={hex}
                                    onClick={() =>
                                      setNewFormFields((list) =>
                                        list.map((f) =>
                                          f.id === selectedField.id ? { ...f, textColorHex: hex } : f,
                                        ),
                                      )
                                    }
                                    className={`w-4 h-4 rounded-full border ${
                                      (selectedField.textColorHex || '#0f172a') === hex
                                        ? 'ring-2 ring-blue-600 border-white scale-110'
                                        : 'border-slate-300'
                                    }`}
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </div>

                              <div className="flex items-center rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
                                {(['left', 'center', 'right'] as AcroFormTextAlign[]).map((al) => (
                                  <button
                                    key={al}
                                    type="button"
                                    onClick={() =>
                                      setNewFormFields((list) =>
                                        list.map((f) => (f.id === selectedField.id ? { ...f, textAlign: al } : f)),
                                      )
                                    }
                                    className={`px-1.5 py-0.5 text-[10px] font-semibold capitalize ${
                                      (selectedField.textAlign || 'left') === al
                                        ? 'bg-blue-600 text-white'
                                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                    }`}
                                  >
                                    {al[0].toUpperCase()}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Default Value / Checkbox state */}
                        {selectedField.kind === 'omr' ? null : selectedField.kind === 'checkbox' ? (
                          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(selectedField.checked)}
                              onChange={(e) =>
                                setNewFormFields((list) =>
                                  list.map((f) => (f.id === selectedField.id ? { ...f, checked: e.target.checked } : f)),
                                )
                              }
                            />
                            Checked by default
                          </label>
                        ) : (
                          <div>
                            <label className="block text-[11px] font-medium text-slate-500 mb-1">
                              Default Text / Placeholder
                            </label>
                            <input
                              type="text"
                              value={selectedField.defaultValue || ''}
                              onChange={(e) =>
                                setNewFormFields((list) =>
                                  list.map((f) => (f.id === selectedField.id ? { ...f, defaultValue: e.target.value } : f)),
                                )
                              }
                              placeholder={selectedField.kind === 'date' ? 'YYYY-MM-DD' : 'Optional initial value'}
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                            />
                          </div>
                        )}

                        {/* Exact Position & Size */}
                        <div className="grid grid-cols-4 gap-1.5">
                          {(
                            [
                              { key: 'x', label: 'X' },
                              { key: 'y', label: 'Y' },
                              { key: 'width', label: 'W' },
                              { key: 'height', label: 'H' },
                            ] as const
                          ).map((dim) => (
                            <div key={dim.key}>
                              <label className="block text-[10px] text-slate-400 mb-0.5">{dim.label} (pt)</label>
                              <input
                                type="number"
                                value={Math.round(selectedField[dim.key])}
                                onChange={(e) => {
                                  const val = parseInt(e.target.value || '0', 10);
                                  setNewFormFields((list) =>
                                    list.map((f) => (f.id === selectedField.id ? { ...f, [dim.key]: val } : f)),
                                  );
                                }}
                                className="w-full px-1.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 tabular-nums"
                              />
                            </div>
                          ))}
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(selectedField.required)}
                              onChange={(e) =>
                                setNewFormFields((list) =>
                                  list.map((f) => (f.id === selectedField.id ? { ...f, required: e.target.checked } : f)),
                                )
                              }
                            />
                            Required field
                          </label>
                          {(selectedField.kind === 'text' ||
                            selectedField.kind === 'textarea' ||
                            selectedField.kind === 'date' ||
                            selectedField.kind === 'signature') && (
                            <label className="inline-flex items-center gap-2 text-xs text-rose-800 dark:text-rose-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(selectedField.disablePaste || formDisablePaste)}
                                disabled={formDisablePaste}
                                onChange={(e) =>
                                  setNewFormFields((list) =>
                                    list.map((f) =>
                                      f.id === selectedField.id ? { ...f, disablePaste: e.target.checked } : f,
                                    ),
                                  )
                                }
                              />
                                <span>
                                  Disable text pasting (manual typing only)
                                  {formDisablePaste ? ' — enabled for all boxes' : ''}
                                </span>
                              </label>
                            )}
                          {formRequireStart && (
                            <label className="inline-flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={formNonCoreNames.includes(selectedField.name)}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  setFormNonCoreNames((prev) =>
                                    checked
                                      ? Array.from(new Set([...prev, selectedField.name]))
                                      : prev.filter((n) => n !== selectedField.name),
                                  );
                                }}
                              />
                              <span>
                                Non-Core field (stays editable before Start &amp; after time expires)
                              </span>
                            </label>
                          )}
                        </div>
                      </div>
                    ) : selectedTextEdit ? (
                      /* Selected Direct PDF Text Edit Inspector */
                      <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-white dark:bg-[#111827] p-3.5 space-y-3">
                        <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                          <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                            Direct PDF Text Edit
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setTextEdits((prev) => prev.filter((item) => item.id !== selectedTextEdit.id));
                              setSelectedTextEditId(null);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        </div>

                        {selectedTextEdit.originalText && (
                          <div className="text-[11px] text-slate-500 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-800 truncate">
                            Original: <span className="line-through">{selectedTextEdit.originalText}</span>
                          </div>
                        )}

                        <div>
                          <label className="block text-[11px] font-medium text-slate-500 mb-1">
                            Edited / Replacement Text (leave blank to erase)
                          </label>
                          <textarea
                            rows={3}
                            value={selectedTextEdit.newText}
                            onChange={(e) =>
                              setTextEdits((list) =>
                                list.map((item) =>
                                  item.id === selectedTextEdit.id ? { ...item, newText: e.target.value } : item,
                                ),
                              )
                            }
                            className="w-full p-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                          />
                        </div>

                        <div className="grid grid-cols-3 gap-2 items-end">
                          <div>
                            <label className="block text-[11px] text-slate-500 mb-1">Size (pt)</label>
                            <input
                              type="number"
                              min={7}
                              max={40}
                              value={selectedTextEdit.fontSize}
                              onChange={(e) =>
                                setTextEdits((list) =>
                                  list.map((item) =>
                                    item.id === selectedTextEdit.id
                                      ? { ...item, fontSize: Math.max(7, parseInt(e.target.value || '11', 10)) }
                                      : item,
                                  ),
                                )
                              }
                              className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-500 mb-1">Color</label>
                            <input
                              type="color"
                              value={selectedTextEdit.colorHex}
                              onChange={(e) =>
                                setTextEdits((list) =>
                                  list.map((item) =>
                                    item.id === selectedTextEdit.id ? { ...item, colorHex: e.target.value } : item,
                                  ),
                                )
                              }
                              className="w-full h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent cursor-pointer"
                            />
                          </div>
                          <label className="inline-flex items-center gap-1.5 text-xs pb-1.5 cursor-pointer font-semibold">
                            <input
                              type="checkbox"
                              checked={Boolean(selectedTextEdit.bold)}
                              onChange={(e) =>
                                setTextEdits((list) =>
                                  list.map((item) =>
                                    item.id === selectedTextEdit.id ? { ...item, bold: e.target.checked } : item,
                                  ),
                                )
                              }
                            />
                            Bold
                          </label>
                        </div>

                        <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedTextEdit.coverBackground}
                            onChange={(e) =>
                              setTextEdits((list) =>
                                list.map((item) =>
                                  item.id === selectedTextEdit.id
                                    ? { ...item, coverBackground: e.target.checked }
                                    : item,
                                ),
                              )
                            }
                          />
                          Cover original PDF text cleanly behind edit
                        </label>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 text-xs text-slate-600 dark:text-slate-300 space-y-2">
                        <div className="font-semibold text-slate-800 dark:text-slate-100">
                          Quick Form Designer Guide
                        </div>
                        <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                          <li>
                            <strong>OMR MCQ Bubbles:</strong> Click <em>+ OMR Bubbles</em> to place circular A–D answer bubbles, <em>Lines → OMR</em> to attach bubbles beside existing MCQ options, or <em>+ OMR Answer Sheet Block</em> to insert a full grid.
                          </li>
                          <li>
                            <strong>Edit PDF Text:</strong> Click any text line on the PDF to replace or erase it directly, or click blank space to add labels.
                          </li>
                          <li>
                            <strong>Place Fillable Fields:</strong> Pick Text, Descriptive Box, Dropdown, Checkbox, Date, or Signature and click your exact spot on the page.
                          </li>
                          <li>
                            <strong>Lines → Dropdown:</strong> Click existing option lines on the PDF to turn them into a single fillable dropdown menu.
                          </li>
                          <li>
                            <strong>Word / Excel Ready:</strong> Upload a <code>.docx</code>, <code>.xlsx</code>, or <code>.csv</code> file above to build a fillable PDF directly!
                          </li>
                        </ul>
                      </div>
                    )}

                    {/* Warning if uploaded PDF was previously flattened */}
                    {formWasFlattenedHint && (
                      <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 text-[11px] text-amber-950 dark:text-amber-200 leading-snug">
                        <strong className="font-semibold block mb-0.5">
                          Previously Flattened PDF Detected
                        </strong>
                        This PDF has no live editable fields because its previous fields were flattened into static graphics. Re-upload the original unflattened fillable PDF to edit existing fields, or place new fields on top now (keep <em>Flatten</em> unchecked when saving!).
                      </div>
                    )}

                    {/* Placed & Detected Fields Overview List */}
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                          Form Fields ({newFormFields.length}) &amp; Text Edits ({textEdits.length})
                        </span>
                        {(newFormFields.some((f) => !f.isExisting) || textEdits.length > 0) && (
                          <button
                            type="button"
                            onClick={() => {
                              setNewFormFields((prev) => prev.filter((f) => f.isExisting));
                              setTextEdits([]);
                              setSelectedFieldId(null);
                              setSelectedTextEditId(null);
                            }}
                            className="text-[11px] text-rose-600 hover:underline whitespace-nowrap"
                          >
                            Clear New
                          </button>
                        )}
                      </div>

                      {newFormFields.length === 0 && textEdits.length === 0 ? (
                        <div className="text-[11px] text-slate-400">
                          Nothing placed yet. Pick a tool above and click on the PDF preview.
                        </div>
                      ) : (
                        <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
                          {newFormFields.map((nf) => (
                            <button
                              key={nf.id}
                              type="button"
                              onClick={() => {
                                setPreviewPage(nf.pageNumber);
                                setPreviewSource('input');
                                setSelectedTextEditId(null);
                                setSelectedFieldId(nf.id);
                              }}
                              className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs border transition-colors ${
                                selectedFieldId === nf.id
                                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200'
                                  : 'border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900'
                              }`}
                            >
                              <span className="truncate font-medium flex items-center gap-1.5">
                                {nf.isExisting && (
                                  <span className="px-1 py-0.2 rounded bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-200 text-[9px] font-semibold shrink-0">
                                    Existing
                                  </span>
                                )}
                                <span className="truncate">{nf.name}</span>
                                <span className="text-[10px] text-slate-400 shrink-0">
                                  {nf.kind === 'omr'
                                    ? `OMR · ${(nf.options || ['A', 'B', 'C', 'D']).length}${nf.omrMultiSelect ? 'M' : ''}`
                                    : nf.kind === 'textarea'
                                      ? `Desc${nf.maxWords ? ` · ${nf.maxWords}w` : ''}`
                                      : nf.kind === 'signature'
                                        ? 'e-Sign'
                                        : nf.kind}
                                </span>
                              </span>
                              <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">P{nf.pageNumber}</span>
                            </button>
                          ))}
                          {textEdits.map((ed) => (
                            <button
                              key={ed.id}
                              type="button"
                              onClick={() => {
                                setPreviewPage(ed.pageNumber);
                                setPreviewSource('input');
                                setSelectedFieldId(null);
                                setSelectedTextEditId(ed.id);
                              }}
                              className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs border transition-colors ${
                                selectedTextEditId === ed.id
                                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200'
                                  : 'border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900'
                              }`}
                            >
                              <span className="truncate font-medium">
                                Text: {ed.newText || '(blank mask)'}
                              </span>
                              <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">P{ed.pageNumber}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                        {/* Optional Start Button Gate & Timed Auto-Lock Configuration */}
                        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-2.5 space-y-2">
                          <label className="flex items-start gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={formRequireStart}
                              onChange={(e) => {
                                const on = e.target.checked;
                                setFormRequireStart(on);
                                if (on && formNonCoreNames.length === 0 && newFormFields.length > 0) {
                                  setFormNonCoreNames(
                                    newFormFields
                                      .filter((f) => isLikelyNonCoreFieldName(f.name, f.kind))
                                      .map((f) => f.name),
                                  );
                                }
                              }}
                              className="mt-0.5 rounded border-emerald-400 text-emerald-600"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-900 dark:text-emerald-200">
                                <Play className="w-3 h-3" />
                                Require &quot;Start&quot; button before filling (optional)
                              </span>
                              <span className="block text-[10px] text-slate-600 dark:text-slate-400">
                                Blocks core fillable fields until the user clicks Start. Works in DocFlow Web, Standalone Readers &amp; Acrobat.
                              </span>
                            </span>
                          </label>

                          {formRequireStart && (
                            <div className="pl-5 space-y-2.5 pt-1 border-t border-emerald-200/70 dark:border-emerald-900/40">
                              <div className="flex items-center gap-2">
                                <label className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 shrink-0">
                                  Button text:
                                </label>
                                <input
                                  type="text"
                                  value={formStartButtonLabel}
                                  onChange={(e) => setFormStartButtonLabel(e.target.value)}
                                  placeholder="Start Test / Form"
                                  className="flex-1 min-w-0 px-2 py-1 text-[11px] rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                                />
                              </div>

                              <label className="flex items-start gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={formEnableTimer}
                                  onChange={(e) => setFormEnableTimer(e.target.checked)}
                                  className="mt-0.5 rounded border-indigo-400 text-indigo-600"
                                />
                                <span>
                                  <span className="inline-flex items-center gap-1 font-semibold text-indigo-900 dark:text-indigo-200">
                                    <Clock className="w-3 h-3" />
                                    Start timer on clicking Start (optional)
                                  </span>
                                  <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                                    Tracks time or enforces a fixed completion time limit.
                                  </span>
                                </span>
                              </label>

                              {formEnableTimer && (
                                <div className="pl-4 space-y-2 rounded-lg bg-white/80 dark:bg-slate-900/60 border border-indigo-200/70 dark:border-indigo-900/40 p-2">
                                  <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={formUseFixedTime}
                                      onChange={(e) => setFormUseFixedTime(e.target.checked)}
                                      className="rounded border-indigo-400 text-indigo-600"
                                    />
                                    <span>Fixed completion time limit</span>
                                  </label>

                                  {formUseFixedTime ? (
                                    <div className="space-y-1.5">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <input
                                          type="number"
                                          min={1}
                                          max={1440}
                                          value={formDurationMinutes}
                                          onChange={(e) =>
                                            setFormDurationMinutes(
                                              Math.max(1, Math.min(1440, parseInt(e.target.value, 10) || 1)),
                                            )
                                          }
                                          className="w-16 px-2 py-1 text-xs font-mono font-bold rounded border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 text-indigo-900 dark:text-indigo-200"
                                        />
                                        <span className="text-[11px] text-slate-600 dark:text-slate-400">minutes</span>
                                        <div className="flex items-center gap-1 ml-auto">
                                          {[15, 30, 60, 90, 120].map((m) => (
                                            <button
                                              key={m}
                                              type="button"
                                              onClick={() => setFormDurationMinutes(m)}
                                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border transition ${
                                                formDurationMinutes === m
                                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-indigo-50'
                                              }`}
                                            >
                                              {m}m
                                            </button>
                                          ))}
                                        </div>
                                      </div>

                                      <label className="flex items-start gap-2 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer pt-0.5">
                                        <input
                                          type="checkbox"
                                          checked={formAutoSaveAndLock}
                                          onChange={(e) => setFormAutoSaveAndLock(e.target.checked)}
                                          className="mt-0.5 rounded border-rose-400 text-rose-600"
                                        />
                                        <span>
                                          <span className="font-semibold text-rose-800 dark:text-rose-300">
                                            Auto-save &amp; lock core fields if not saved in time
                                          </span>
                                          <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                                            Locks core answers when countdown hits 00:00 while keeping chosen non-core fields editable.
                                          </span>
                                        </span>
                                      </label>
                                    </div>
                                  ) : (
                                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                      Open stopwatch mode: counts elapsed time after clicking Start without auto-locking.
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* Non-Core Fields Chooser (PDF Generator decides which fields stay editable) */}
                              <div className="rounded-lg bg-white/80 dark:bg-slate-900/60 border border-emerald-200/80 dark:border-emerald-900/40 p-2 space-y-1.5">
                                <div className="flex items-center justify-between gap-1.5 flex-wrap">
                                  <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1">
                                    <Unlock className="w-3 h-3 text-emerald-600" />
                                    Non-Core Fields (always editable)
                                  </span>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setFormNonCoreNames(
                                          newFormFields
                                            .filter((f) => isLikelyNonCoreFieldName(f.name, f.kind))
                                            .map((f) => f.name),
                                        )
                                      }
                                      className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-200"
                                    >
                                      Auto-pick Name/Date/Sign
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setFormNonCoreNames([])}
                                      className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                                    >
                                      All Core
                                    </button>
                                  </div>
                                </div>
                                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                  Checked fields stay editable before Start &amp; after Time Up; unchecked fields are Core (locked).
                                </div>
                                {newFormFields.length === 0 ? (
                                  <div className="text-[10px] italic text-slate-400">
                                    Add or load form fields above to choose non-core exceptions.
                                  </div>
                                ) : (
                                  <div className="flex flex-wrap gap-1 max-h-28 overflow-y-auto pt-0.5">
                                    {newFormFields.map((fld) => {
                                      const isNonCore = formNonCoreNames.includes(fld.name);
                                      return (
                                        <button
                                          key={fld.id}
                                          type="button"
                                          onClick={() =>
                                            setFormNonCoreNames((prev) =>
                                              prev.includes(fld.name)
                                                ? prev.filter((n) => n !== fld.name)
                                                : [...prev, fld.name],
                                            )
                                          }
                                          title={
                                            isNonCore
                                              ? `${fld.name}: Non-Core (always editable). Click to make Core.`
                                              : `${fld.name}: Core (locked before Start & after Time Up). Click to make Non-Core.`
                                          }
                                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium border transition max-w-[165px] ${
                                            isNonCore
                                              ? 'bg-emerald-600 text-white border-emerald-600'
                                              : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                                          }`}
                                        >
                                          {isNonCore ? (
                                            <Unlock className="w-2.5 h-2.5 shrink-0" />
                                          ) : (
                                            <Lock className="w-2.5 h-2.5 shrink-0 opacity-60" />
                                          )}
                                          <span className="truncate">{fld.name}</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>

                        <label className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formDisablePaste}
                            onChange={(e) => setFormDisablePaste(e.target.checked)}
                            className="mt-0.5 rounded border-slate-300 text-rose-600"
                          />
                          <span>
                            <span className="font-semibold text-rose-800 dark:text-rose-300">
                              Disable text pasting (manual typing only)
                            </span>
                            <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                              Blocks copy-paste &amp; drag-drop in text and descriptive boxes (Indic phonetic IME typing remains allowed).
                            </span>
                          </span>
                        </label>
                        {/* Optional Hidden Prefilled OMR Answer Key for Fillable Forms with OMR Questions */}
                        <div className="rounded-lg border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 p-2.5 space-y-2">
                          <label className="flex items-start gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={formOmrEnableKey}
                              onChange={(e) => setFormOmrEnableKey(e.target.checked)}
                              className="mt-0.5 rounded border-emerald-400 text-emerald-600"
                            />
                            <span>
                              <span className="font-semibold text-emerald-900 dark:text-emerald-200">
                                Embed Hidden Prefilled OMR Answer Key
                              </span>
                              <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                                Auto-grade OMR questions immediately on candidate submit or unlock with a password-protected Evaluate button after submission.
                              </span>
                            </span>
                          </label>
                          {formOmrEnableKey && (
                            <div className="space-y-2 pt-1">
                              <textarea
                                rows={2}
                                value={formOmrKeyText}
                                onChange={(e) => setFormOmrKeyText(e.target.value)}
                                placeholder="e.g. 1:A, 2:B, 3:C, 4:A+D or Q1=B, Q2=C"
                                className="w-full px-2.5 py-1.5 text-[11px] font-mono rounded-lg border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900"
                              />
                              <div className="text-[10px] font-semibold text-emerald-800 dark:text-emerald-300">
                                Parsed answer key: {formOmrParsedKeyCount} question(s)
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label className="block text-[10px] text-slate-600 dark:text-slate-400">+Marks / Correct</label>
                                  <input
                                    type="number"
                                    step="0.25"
                                    min="0.25"
                                    value={formOmrMarksCorrect}
                                    onChange={(e) => setFormOmrMarksCorrect(parseFloat(e.target.value) || 1)}
                                    className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] text-slate-600 dark:text-slate-400">-Negative / Wrong</label>
                                  <input
                                    type="number"
                                    step="0.25"
                                    min="0"
                                    value={formOmrNegativeMarks}
                                    onChange={(e) => setFormOmrNegativeMarks(Math.max(0, parseFloat(e.target.value) || 0))}
                                    className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                                  />
                                </div>
                              </div>
                              <select
                                value={formOmrKeyMode}
                                onChange={(e) => setFormOmrKeyMode(e.target.value as OmrEvaluationMode)}
                                className="w-full px-2 py-1.5 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                              >
                                <option value="evaluator-password">Password-Protected Evaluate Button (Hidden until submit)</option>
                                <option value="immediate">Immediate Score After Candidate Save / Submit</option>
                              </select>
                              {formOmrKeyMode === 'evaluator-password' && (
                                <input
                                  type="password"
                                  value={formOmrKeyPassword}
                                  onChange={(e) => setFormOmrKeyPassword(e.target.value)}
                                  placeholder="Evaluator Password (AES-256-GCM)"
                                  className="w-full px-2.5 py-1.5 text-xs rounded border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900"
                                />
                              )}
                            </div>
                          )}
                        </div>

                        <div className="rounded-lg border border-blue-200/80 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-950/20 px-2.5 py-1.5 text-[10px] text-blue-900 dark:text-blue-200 leading-relaxed">
                          All generated fields remain <strong>live &amp; fillable</strong> (never flattened) with full Indic Unicode support and an embedded 123PDFWorld footer.
                        </div>
                      </div>
                    </div>

                    {/* Existing AcroForm Fields Inspector inside scrollable right panel */}
                    {formFields.length > 0 && (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-3.5 space-y-2">
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                          Existing AcroForm Fields ({formFields.length})
                        </div>
                        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                          {formFields.map((field) => (
                            <div
                              key={field.name}
                              className="space-y-1 py-1.5 border-b border-slate-100 dark:border-slate-800"
                            >
                              <div className="text-[11px] font-medium text-slate-700 dark:text-slate-200 truncate">
                                {field.name}
                                <span className="text-[10px] text-slate-400 ml-1">({field.kind})</span>
                              </div>
                              <div>
                                {field.kind === 'checkbox' ? (
                                  <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(formValues[field.name])}
                                      onChange={(e) =>
                                        setFormValues((prev) => ({ ...prev, [field.name]: e.target.checked }))
                                      }
                                    />
                                    Checked
                                  </label>
                                ) : field.kind === 'dropdown' || field.kind === 'radio' || field.kind === 'optionList' ? (
                                  <select
                                    value={String(formValues[field.name] ?? '')}
                                    onChange={(e) =>
                                      setFormValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                                    }
                                    className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                                  >
                                    <option value="">-- Select --</option>
                                    {(field.options || []).map((opt) => (
                                      <option key={opt} value={opt}>
                                        {opt}
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  <input
                                    type="text"
                                    value={String(formValues[field.name] ?? '')}
                                    onChange={(e) =>
                                      setFormValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                                    }
                                    className="w-full px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                                  />
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  )}
                </div>
                  </>
                )}
              </div>
            )}

            {selectedTool === 'omr-generator' && (
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                    <div>
                      <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Grid2x2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        Fillable OMR Answer Sheet Generator &amp; 1-Click Evaluator
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Create fillable OMR sheets with optional hidden prefilled answer keys, or evaluate submitted sheets in 1 click.
                      </p>
                    </div>
                    <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-900 shrink-0">
                      <button
                        type="button"
                        onClick={() => setOmrSubTab('create')}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                          omrSubTab === 'create'
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        Create OMR Sheet
                      </button>
                      <button
                        type="button"
                        onClick={() => setOmrSubTab('evaluate')}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                          omrSubTab === 'evaluate'
                            ? 'bg-emerald-700 text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <Award className="w-3.5 h-3.5" />
                        1-Click Evaluator
                      </button>
                    </div>
                  </div>

                  {omrSubTab === 'evaluate' ? (
                    <div className="space-y-4">
                      <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 space-y-3">
                        <div className="text-xs font-bold text-emerald-950 dark:text-emerald-200">
                          Evaluate Candidate OMR Sheets Against Embedded Hidden Answer Keys
                        </div>
                        <p className="text-[11px] text-emerald-900/80 dark:text-emerald-300/80">
                          Upload one or multiple submitted OMR PDFs (created with a hidden answer key). Enter the Evaluator Password if encrypted, then click Evaluate to generate instant scorecards and a consolidated CSV marklist.
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                              Submitted Candidate PDF(s)
                            </label>
                            <label className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border-2 border-dashed border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 text-xs font-semibold text-emerald-800 dark:text-emerald-300 cursor-pointer hover:bg-emerald-50/60">
                              <Upload className="w-4 h-4" />
                              {evalFiles.length > 0
                                ? `${evalFiles.length} PDF(s) selected — click to add/replace`
                                : 'Upload 1 or More Submitted OMR PDFs'}
                              <input
                                type="file"
                                accept="application/pdf,.pdf"
                                multiple
                                className="hidden"
                                onChange={async (e) => {
                                  const files = Array.from(e.target.files || []);
                                  if (files.length === 0) return;
                                  const loaded = await Promise.all(
                                    files.map(async (f) => ({
                                      name: f.name,
                                      bytes: new Uint8Array(await f.arrayBuffer()),
                                    })),
                                  );
                                  setEvalFiles(loaded);
                                  setEvalReports([]);
                                  setEvalError(null);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                              Evaluator Password (Required for Encrypted Keys)
                            </label>
                            <input
                              type="password"
                              value={evalPassword}
                              onChange={(e) => setEvalPassword(e.target.value)}
                              placeholder="Leave blank if sheet uses immediate/unencrypted key"
                              className="w-full px-3 py-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                          <button
                            type="button"
                            disabled={evalBusy || evalFiles.length === 0}
                            onClick={async () => {
                              setEvalBusy(true);
                              setEvalError(null);
                              try {
                                const results: Array<{
                                  fileName: string;
                                  report?: OmrEvaluationReport;
                                  error?: string;
                                }> = [];
                                for (const ef of evalFiles) {
                                  try {
                                    const rep = await evaluateSubmittedOmrPdfBytes(
                                      ef.bytes,
                                      evalPassword.trim() || undefined,
                                      ef.name,
                                    );
                                    results.push({ fileName: ef.name, report: rep });
                                  } catch (err) {
                                    results.push({
                                      fileName: ef.name,
                                      error: err instanceof Error ? err.message : 'Unable to evaluate PDF.',
                                    });
                                  }
                                }
                                setEvalReports(results);
                              } catch (err) {
                                setEvalError(err instanceof Error ? err.message : 'Evaluation failed.');
                              } finally {
                                setEvalBusy(false);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold shadow-xs"
                          >
                            {evalBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Award className="w-3.5 h-3.5" />}
                            Evaluate Selected Answers ({evalFiles.length})
                          </button>
                          {evalReports.some((r) => r.report) && (
                            <button
                              type="button"
                              onClick={() => {
                                const validReports = evalReports
                                  .map((r) => r.report)
                                  .filter((r): r is OmrEvaluationReport => Boolean(r));
                                const csv = exportOmrReportsToCsv(validReports);
                                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = 'omr_evaluation_scores.csv';
                                a.click();
                                URL.revokeObjectURL(url);
                              }}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-200 text-xs font-semibold hover:bg-emerald-50"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Export All Scores (CSV)
                            </button>
                          )}
                        </div>
                        {evalError && (
                          <div className="text-xs text-rose-700 dark:text-rose-300 font-medium">{evalError}</div>
                        )}
                      </div>

                      {evalReports.length > 0 && (
                        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300">
                              <tr>
                                <th className="px-3 py-2 font-semibold">Candidate / File</th>
                                <th className="px-3 py-2 font-semibold">Score</th>
                                <th className="px-3 py-2 font-semibold">Accuracy</th>
                                <th className="px-3 py-2 font-semibold">Correct / Wrong / Blank</th>
                                <th className="px-3 py-2 font-semibold text-right">Details</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                              {evalReports.map((item, idx) => (
                                <tr key={`${item.fileName}_${idx}`} className="bg-white dark:bg-[#111827]">
                                  <td className="px-3 py-2 font-medium text-slate-900 dark:text-slate-100">
                                    <div>{item.report?.candidateName || item.fileName}</div>
                                    {item.report?.rollNumber && (
                                      <div className="text-[10px] text-slate-500">Roll/ID: {item.report.rollNumber}</div>
                                    )}
                                  </td>
                                  {item.report ? (
                                    <>
                                      <td className="px-3 py-2 font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                                        {item.report.finalScore} / {item.report.maxScore}
                                      </td>
                                      <td className="px-3 py-2 font-semibold tabular-nums">
                                        {item.report.percentage.toFixed(1)}%
                                      </td>
                                      <td className="px-3 py-2 tabular-nums text-slate-600 dark:text-slate-300">
                                        <span className="text-emerald-700 font-semibold">{item.report.correct}</span>
                                        {' / '}
                                        <span className="text-rose-600 font-semibold">{item.report.wrong}</span>
                                        {' / '}
                                        <span>{item.report.unattempted}</span>
                                      </td>
                                      <td className="px-3 py-2 text-right">
                                        <button
                                          type="button"
                                          onClick={() => setActiveEvalModalReport(item.report || null)}
                                          className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold"
                                        >
                                          View Scorecard
                                        </button>
                                      </td>
                                    </>
                                  ) : (
                                    <td colSpan={4} className="px-3 py-2 text-rose-600 dark:text-rose-400 font-medium">
                                      {item.error}
                                    </td>
                                  )}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ) : (
                  <>
                  <div className="flex justify-end text-xs font-semibold text-blue-700 dark:text-blue-300 tabular-nums">
                    {omrQuestionCount} Qs × {omrPreviewOptions.length} options = {(omrQuestionCount * omrPreviewOptions.length).toLocaleString()} fillable bubbles
                  </div>

                  {/* Sheet Title & Subtitle */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        Sheet / Exam Title
                      </label>
                      <input
                        type="text"
                        value={omrTitle}
                        onChange={(e) => setOmrTitle(e.target.value)}
                        placeholder="e.g. Semester Exam OMR Answer Sheet"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        Subtitle / Instructions (Optional)
                      </label>
                      <input
                        type="text"
                        value={omrSubtitle}
                        onChange={(e) => setOmrSubtitle(e.target.value)}
                        placeholder="Auto-filled if left blank (e.g. Select one bubble per question)"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>

                  {/* Question Count & Start Number */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        Number of Questions (1 – 500)
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          max={500}
                          value={omrQuestionCount}
                          onChange={(e) => {
                            const v = parseInt(e.target.value, 10);
                            setOmrQuestionCount(Number.isFinite(v) ? Math.max(1, Math.min(500, v)) : 1);
                          }}
                          className="w-28 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 tabular-nums"
                        />
                        {[20, 50, 100, 150, 200].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setOmrQuestionCount(preset)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors tabular-nums ${
                              omrQuestionCount === preset
                                ? 'border-blue-600 bg-blue-600 text-white'
                                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            {preset} Qs
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        Starting Question #
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={9999}
                        value={omrStartNumber}
                        onChange={(e) => {
                          const v = parseInt(e.target.value, 10);
                          setOmrStartNumber(Number.isFinite(v) ? Math.max(1, Math.min(9999, v)) : 1);
                        }}
                        className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 tabular-nums"
                      />
                    </div>
                  </div>

                  {/* Option Type & Number of Options */}
                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                          Option Labels Format
                        </label>
                        <select
                          value={omrOptionMode}
                          onChange={(e) => {
                            const nextMode = e.target.value as OmrOptionMode;
                            setOmrOptionMode(nextMode);
                            if (nextMode === 'letters' && omrOptionCount > 26) setOmrOptionCount(26);
                            if (nextMode === 'numbers' && omrOptionCount > 99) setOmrOptionCount(99);
                            if (nextMode === 'numbers-zero' && omrOptionCount < 2) setOmrOptionCount(10);
                          }}
                          className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                        >
                          <option value="letters">Letters (A – Z, up to 26 options)</option>
                          <option value="numbers">Numbers (1 – 99, up to 99 options)</option>
                          <option value="numbers-zero">Zero-Indexed Numbers (0 – 99, up to 100 options)</option>
                          <option value="tf">True / False (T, F)</option>
                          <option value="custom">Custom Labels (comma-separated)</option>
                        </select>
                      </div>

                      {omrOptionMode === 'custom' ? (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                            Custom Option Labels (comma-separated, up to 99)
                          </label>
                          <input
                            type="text"
                            value={omrCustomOptions}
                            onChange={(e) => setOmrCustomOptions(e.target.value)}
                            placeholder="e.g. A, B, C, D, E or 1, 2, 3, 4, 5"
                            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                          />
                        </div>
                      ) : omrOptionMode === 'tf' ? (
                        <div className="flex items-end pb-1.5 text-xs text-slate-500 dark:text-slate-400">
                          Fixed 2 options per question: <strong className="ml-1 text-slate-800 dark:text-slate-200">T, F</strong>
                        </div>
                      ) : (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                            Number of Options per Question (
                            {omrOptionMode === 'letters'
                              ? '2 – 26'
                              : omrOptionMode === 'numbers'
                                ? '2 – 99'
                                : '2 – 100'}
                            )
                          </label>
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="number"
                              min={2}
                              max={omrOptionMode === 'letters' ? 26 : omrOptionMode === 'numbers' ? 99 : 100}
                              value={omrOptionCount}
                              onChange={(e) => {
                                const maxOpt =
                                  omrOptionMode === 'letters' ? 26 : omrOptionMode === 'numbers' ? 99 : 100;
                                const v = parseInt(e.target.value, 10);
                                setOmrOptionCount(Number.isFinite(v) ? Math.max(2, Math.min(maxOpt, v)) : 4);
                              }}
                              className="w-24 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 tabular-nums"
                            />
                            {(omrOptionMode === 'letters' ? [4, 5, 6, 10, 26] : [4, 5, 10, 25, 50, 99]).map(
                              (preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => setOmrOptionCount(preset)}
                                  className={`px-2 py-1.5 rounded-lg text-xs font-semibold border transition-colors tabular-nums ${
                                    omrOptionCount === preset
                                      ? 'border-blue-600 bg-blue-600 text-white'
                                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                  }`}
                                >
                                  {omrOptionMode === 'letters' && preset === 26
                                    ? 'A–Z (26)'
                                    : omrOptionMode === 'numbers' && preset === 99
                                      ? '1–99'
                                      : preset}
                                </button>
                              ),
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Live Bubble Sample Row */}
                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 px-3 py-2.5 flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1 tabular-nums">
                        Q{omrStartNumber}.
                      </span>
                      {omrPreviewOptions.slice(0, 26).map((opt, idx) => (
                        <span
                          key={`${opt}_${idx}`}
                          style={{ borderColor: omrInkColor, color: omrInkColor }}
                          className="inline-flex items-center justify-center w-6 h-6 rounded-full border-[1.5px] bg-white dark:bg-slate-950 text-[10px] font-bold tabular-nums"
                        >
                          {getOmrBubbleCode(opt, idx)}
                        </span>
                      ))}
                      {omrPreviewOptions.length > 26 && (
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                          … +{omrPreviewOptions.length - 26} more bubbles (up to {omrPreviewOptions[omrPreviewOptions.length - 1]}) — auto-wrapped cleanly across rows
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Layout, Selection Mode & Appearance */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        Answer Selection Mode
                      </label>
                      <select
                        value={omrMultiSelect ? 'multi' : 'single'}
                        onChange={(e) => setOmrMultiSelect(e.target.value === 'multi')}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      >
                        <option value="single">Single Choice (Radio Bubbles)</option>
                        <option value="multi">Multi-Select (Checkboxes)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        Columns per Page
                      </label>
                      <select
                        value={omrColumns}
                        onChange={(e) => setOmrColumns(parseInt(e.target.value, 10) || 0)}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      >
                        <option value={0}>Auto-Fit (Recommended)</option>
                        <option value={1}>1 Column</option>
                        <option value={2}>2 Columns</option>
                        <option value={3}>3 Columns</option>
                        <option value={4}>4 Columns</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        Page Size &amp; Bubble Size
                      </label>
                      <div className="flex items-center gap-2">
                        <select
                          value={omrPageSize}
                          onChange={(e) => setOmrPageSize(e.target.value as 'A4' | 'Letter')}
                          className="flex-1 px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                        >
                          <option value="A4">A4</option>
                          <option value="Letter">Letter</option>
                        </select>
                        <select
                          value={omrBubbleSize}
                          onChange={(e) => setOmrBubbleSize(parseInt(e.target.value, 10) || 15)}
                          className="w-24 px-2 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 tabular-nums"
                        >
                          <option value={13}>13 pt</option>
                          <option value={15}>15 pt</option>
                          <option value={17}>17 pt</option>
                          <option value={19}>19 pt</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        Bubble Ink Color
                      </label>
                      <div className="flex items-center gap-2">
                        {[
                          { hex: '#0f172a', label: 'Ink Slate' },
                          { hex: '#1d4ed8', label: 'Exam Blue' },
                          { hex: '#be123c', label: 'OMR Crimson' },
                          { hex: '#047857', label: 'Forest Green' },
                        ].map((swatch) => (
                          <button
                            key={swatch.hex}
                            type="button"
                            title={swatch.label}
                            onClick={() => setOmrInkColor(swatch.hex)}
                            style={{ backgroundColor: swatch.hex }}
                            className={`w-7 h-7 rounded-full border-2 transition-transform ${
                              omrInkColor === swatch.hex
                                ? 'border-blue-500 scale-110 ring-2 ring-blue-300 dark:ring-blue-700'
                                : 'border-white dark:border-slate-800'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Header & Registration Toggles */}
                  <div className="flex flex-wrap items-center gap-5 pt-1 text-xs text-slate-700 dark:text-slate-200">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={omrIncludeStudentHeader}
                        onChange={(e) => setOmrIncludeStudentHeader(e.target.checked)}
                        className="rounded border-slate-300 text-blue-600"
                      />
                      <span>Include Fillable Candidate Info Header (Name, Roll/ID, Date, Set Code)</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={omrShowRegMarks}
                        onChange={(e) => setOmrShowRegMarks(e.target.checked)}
                        className="rounded border-slate-300 text-blue-600"
                      />
                      <span>Corner OMR Alignment Marks</span>
                    </label>
                  </div>

                  {/* Optional Hidden Prefilled Answer Key & Auto-Evaluation */}
                  <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5 space-y-3">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={omrEnableKey}
                        onChange={(e) => setOmrEnableKey(e.target.checked)}
                        className="mt-0.5 rounded border-emerald-400 text-emerald-600"
                      />
                      <div className="text-xs">
                        <div className="font-bold text-emerald-950 dark:text-emerald-200 flex items-center gap-1.5">
                          <Award className="w-3.5 h-3.5 text-emerald-600" />
                          Enable Optional Hidden Prefilled Answer Key (Auto-Score / Password-Protected Evaluate)
                        </div>
                        <p className="text-[11px] text-emerald-900/80 dark:text-emerald-300/80 mt-0.5">
                          Answers stay completely hidden from the candidate inside the PDF. Choose instant post-submission scoring or AES-256-GCM password-protected evaluation (Evaluate button appears ONLY after save/submit).
                        </p>
                      </div>
                    </label>

                    {omrEnableKey && (
                      <div className="space-y-3 pt-1">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                              Prefilled Answer Key (formats: <code className="font-mono">1:A, 2:B, 3:A+C</code> or <code className="font-mono">ABCDABCD...</code>)
                            </label>
                            <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                              {omrParsedKeyCount} / {omrQuestionCount} keyed
                            </span>
                          </div>
                          <textarea
                            rows={3}
                            value={omrKeyText}
                            onChange={(e) => setOmrKeyText(e.target.value)}
                            placeholder="Example: 1:A, 2:C, 3:B, 4:D, 5:A  (or simply paste ABCDAB...)"
                            className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                              Marks per Correct Answer
                            </label>
                            <input
                              type="number"
                              min="0.25"
                              step="0.25"
                              value={omrMarksCorrect}
                              onChange={(e) => setOmrMarksCorrect(parseFloat(e.target.value) || 1)}
                              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                              Negative Marks per Wrong
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="0.25"
                              value={omrNegativeMarks}
                              onChange={(e) => setOmrNegativeMarks(Math.max(0, parseFloat(e.target.value) || 0))}
                              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                              Evaluation Mode
                            </label>
                            <select
                              value={omrKeyMode}
                              onChange={(e) => setOmrKeyMode(e.target.value as OmrEvaluationMode)}
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                            >
                              <option value="evaluator-password">Password-Protected Evaluate (After Submit)</option>
                              <option value="immediate">Immediate Score on Candidate Save / Submit</option>
                            </select>
                          </div>
                        </div>

                        {omrKeyMode === 'evaluator-password' && (
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">
                              Evaluator Password (Encrypts Hidden Key with AES-256-GCM)
                            </label>
                            <input
                              type="password"
                              value={omrKeyPassword}
                              onChange={(e) => setOmrKeyPassword(e.target.value)}
                              placeholder="Enter secret password for evaluator unlocking"
                              className="w-full max-w-md px-3 py-1.5 text-xs rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  </>
                  )}
                </div>
              </div>
            )}

            {selectedTool === 'compare' && (
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(['A', 'B'] as const).map((slot) => {
                    const current = slot === 'A' ? cmpFileA : cmpFileB;
                    return (
                      <div key={slot} className="space-y-2">
                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {slot === 'A' ? 'Original Document (A)' : 'Revised Document (B)'}
                        </div>
                        <select
                          value=""
                          onChange={(e) => {
                            if (e.target.value) void handleLoadLibraryDocForCompare(e.target.value, slot);
                          }}
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                        >
                          <option value="">Pick from Library...</option>
                          {documents.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.title} ({d.pageCount} pages)
                            </option>
                          ))}
                        </select>
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          Upload PDF {slot}
                          <input
                            type="file"
                            accept="application/pdf"
                            className="hidden"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const check = validateUploadFileSize(f);
                              if (!check.ok) {
                                setErrorMsg(check.error || 'File exceeds the browser size limit.');
                                e.target.value = '';
                                return;
                              }
                              const bytes = new Uint8Array(await f.arrayBuffer());
                              if (slot === 'A') setCmpFileA({ name: f.name, bytes });
                              else setCmpFileB({ name: f.name, bytes });
                              setCmpReport(null);
                              setErrorMsg(null);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {current && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                            Selected: <span className="font-semibold text-slate-800 dark:text-slate-200">{current.name}</span> · {formatBytes(current.bytes.byteLength)}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {cmpReport && activeComparePage && (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <select
                          value={cmpSelectedPage}
                          onChange={(e) => setCmpSelectedPage(parseInt(e.target.value, 10))}
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 tabular-nums"
                        >
                          {cmpReport.pages.map((p) => (
                            <option key={p.pageNumber} value={p.pageNumber}>
                              Page {p.pageNumber} — {p.status === 'identical' ? 'Identical' : 'Modified'}
                            </option>
                          ))}
                        </select>
                        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden text-xs">
                          {(['overlay', 'side-by-side', 'text'] as const).map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setCmpViewMode(m)}
                              className={`px-2.5 py-1 font-medium capitalize ${
                                cmpViewMode === m
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {m.replace('-', ' ')}
                            </button>
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!cmpReport || !cmpFileA || !cmpFileB) return;
                          const pdfBytes = await buildComparisonReportPdf(cmpReport, cmpFileA.name, cmpFileB.name);
                          triggerDownload(pdfBytes, 'PDF_Comparison_Report.pdf');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download Report PDF
                      </button>
                    </div>

                    <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      Page {activeComparePage.pageNumber}: +{activeComparePage.addedLines} added · -{activeComparePage.removedLines} removed
                      {activeComparePage.pixelDiffPercent !== undefined && ` · ${activeComparePage.pixelDiffPercent}% visual pixel delta`}
                    </div>

                    {cmpViewMode === 'overlay' && activeComparePage.diffOverlayDataUrl && (
                      <div className="flex justify-center bg-slate-100 dark:bg-slate-950 p-3 rounded-lg">
                        <img
                          src={activeComparePage.diffOverlayDataUrl}
                          alt={`Visual diff page ${activeComparePage.pageNumber}`}
                          className="max-h-[520px] w-auto border border-slate-300 dark:border-slate-700"
                        />
                      </div>
                    )}

                    {cmpViewMode === 'side-by-side' &&
                      activeComparePage.previewADataUrl &&
                      activeComparePage.previewBDataUrl && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="bg-slate-100 dark:bg-slate-950 p-2 rounded-lg">
                            <div className="text-[11px] font-semibold mb-1 text-slate-500">Original (A)</div>
                            <img src={activeComparePage.previewADataUrl} alt="Document A" className="w-full h-auto border border-slate-300 dark:border-slate-700" />
                          </div>
                          <div className="bg-slate-100 dark:bg-slate-950 p-2 rounded-lg">
                            <div className="text-[11px] font-semibold mb-1 text-slate-500">Revised (B)</div>
                            <img src={activeComparePage.previewBDataUrl} alt="Document B" className="w-full h-auto border border-slate-300 dark:border-slate-700" />
                          </div>
                        </div>
                      )}

                    {cmpViewMode === 'text' && (
                      <div className="max-h-96 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 font-mono text-xs divide-y divide-slate-100 dark:divide-slate-800/60">
                        {activeComparePage.diffLines.length === 0 ? (
                          <div className="p-4 text-slate-500">No selectable text on this page.</div>
                        ) : (
                          activeComparePage.diffLines.map((line, i) => (
                            <div
                              key={i}
                              className={`px-3 py-1 whitespace-pre-wrap ${
                                line.kind === 'added'
                                  ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                                  : line.kind === 'removed'
                                    ? 'bg-rose-50 text-rose-900 dark:bg-rose-950/50 dark:text-rose-200'
                                    : 'text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {line.kind === 'added' ? '+ ' : line.kind === 'removed' ? '- ' : '  '}
                              {line.text}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {selectedTool === 'redact' && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-4">
                <div className="flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-lg p-3">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    True irreversible redaction permanently burns matching regions into flat pixels on affected pages so hidden text cannot be copied or extracted.
                  </span>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Sensitive Words or Phrases to Permanently Scrub (comma or newline separated)
                  </label>
                  <textarea
                    value={redactKeywords}
                    onChange={(e) => setRedactKeywords(e.target.value)}
                    rows={3}
                    placeholder="e.g. Account No, Confidential, John Doe"
                    className="w-full p-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                </div>
                <div className="flex flex-wrap gap-4 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={redactEmails} onChange={(e) => setRedactEmails(e.target.checked)} />
                    Auto-redact Email addresses
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={redactPhones} onChange={(e) => setRedactPhones(e.target.checked)} />
                    Auto-redact Phone numbers
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={redactSsn} onChange={(e) => setRedactSsn(e.target.checked)} />
                    Auto-redact SSN / Card numbers
                  </label>
                </div>
                <div className="max-w-xs">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Overlay Label (optional)
                  </label>
                  <input
                    type="text"
                    value={redactLabel}
                    onChange={(e) => setRedactLabel(e.target.value)}
                    placeholder="REDACTED"
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                </div>
              </div>
            )}

            {selectedTool === 'print-ready' && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                      Print Color Profile
                    </label>
                    <div className="grid grid-cols-1 gap-2">
                      {(
                        [
                          {
                            id: 'color',
                            title: 'Full Color (sRGB Print)',
                            desc: 'Flattens all fonts & vectors so office/shop printers never substitute missing fonts.',
                          },
                          {
                            id: 'grayscale',
                            title: 'True Grayscale (Laser / Mono)',
                            desc: 'Converts all pages to clean 256-shade monochrome for B&W printers & lower toner cost.',
                          },
                          {
                            id: 'bw',
                            title: 'High-Contrast B&W (Ink-Saver)',
                            desc: 'Crisp black text on pure white background — removes gray scan backgrounds.',
                          },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPrintColorMode(opt.id)}
                          className={`p-3 rounded-lg border text-left transition-colors ${
                            printColorMode === opt.id
                              ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                              : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">{opt.title}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{opt.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                        Print Resolution (DPI)
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            { dpi: 150 as const, title: '150 DPI', desc: 'Fast · Office Print' },
                            { dpi: 300 as const, title: '300 DPI', desc: 'Sharp · Print Shop' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.dpi}
                            type="button"
                            onClick={() => setPrintDpi(opt.dpi)}
                            className={`p-3 rounded-lg border text-left transition-colors ${
                              printDpi === opt.dpi
                                ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                                : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                            }`}
                          >
                            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">{opt.title}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{opt.desc}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {printPreflight && (
                      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 p-3 space-y-1.5 text-[11px]">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          Print Preflight Check
                        </div>
                        <div className="text-slate-600 dark:text-slate-300">
                          Color space:{' '}
                          <span className="font-semibold">
                            {printPreflight.hasCmykColors
                              ? 'CMYK detected (soft-proofed in browser sRGB)'
                              : 'Standard RGB / Grayscale'}
                          </span>
                        </div>
                        <div className="text-slate-600 dark:text-slate-300">
                          Fonts:{' '}
                          <span className="font-semibold">
                            {printPreflight.embeddedFonts.length} embedded
                            {printPreflight.unembeddedFonts.length > 0
                              ? ` · ${printPreflight.unembeddedFonts.length} unembedded (will be flattened safely)`
                              : ' · all safe'}
                          </span>
                        </div>
                        {printPreflight.hasSpotOrOverprint && (
                          <div className="text-amber-700 dark:text-amber-300">
                            Spot inks / overprint flags detected — use desktop prepress for commercial offset plates.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                {printProgress && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      <span>Rendering page {printProgress.done} of {printProgress.total}...</span>
                      <span>{Math.round((printProgress.done / Math.max(1, printProgress.total)) * 100)}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-blue-600 transition-all"
                        style={{ width: `${Math.round((printProgress.done / Math.max(1, printProgress.total)) * 100)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {selectedTool === 'batch-process' && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-4">
                <input
                  ref={batchUploadRef}
                  type="file"
                  accept="application/pdf"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    void handleBatchFilesSelect(e.target.files);
                    e.target.value = '';
                  }}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                      Batch Queue ({batchFiles.length} PDF{batchFiles.length === 1 ? '' : 's'} ·{' '}
                      {formatFileSizeMb(batchFiles.reduce((acc, f) => acc + f.size, 0))} / {getUploadSizePolicy().maxBatchTotalMb} MB cap)
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {getNonServerFileSizeNotice()} Files are processed one by one with memory cleanup between files and packed into a single ZIP.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => batchUploadRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Add PDFs
                    </button>
                    {documents.length > 0 && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleAddLibraryToBatch()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-50"
                      >
                        <FolderPlus className="w-3.5 h-3.5" />
                        Add from Library
                      </button>
                    )}
                    {batchFiles.length > 0 && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setBatchFiles([]);
                          setBatchZipOutput(null);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Batch Operation
                    </label>
                    <select
                      value={batchOp}
                      onChange={(e) => setBatchOp(e.target.value as typeof batchOp)}
                      disabled={busy}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      <option value="compress-recommended">Compress PDFs (Recommended · 144 DPI)</option>
                      <option value="compress-extreme">Compress PDFs (Extreme Small · 96 DPI)</option>
                      <option value="watermark">Add Diagonal Text Watermark</option>
                      <option value="page-numbers">Add Page Numbers (1 / N bottom center)</option>
                      <option value="rotate">Rotate All Pages (90° / 180° / 270°)</option>
                      <option value="unlock">Unlock Restricted PDFs</option>
                      <option value="print-grayscale">Convert to Print-Ready Grayscale (150 DPI)</option>
                    </select>
                  </div>

                  {batchOp === 'watermark' && (
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Watermark Text
                      </label>
                      <input
                        type="text"
                        value={batchWatermarkText}
                        onChange={(e) => setBatchWatermarkText(e.target.value)}
                        placeholder="CONFIDENTIAL"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                      />
                    </div>
                  )}

                  {batchOp === 'rotate' && (
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Rotation Angle
                      </label>
                      <select
                        value={batchRotateDeg}
                        onChange={(e) => setBatchRotateDeg(Number(e.target.value) as 90 | 180 | 270)}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                      >
                        <option value={90}>90° Clockwise</option>
                        <option value={180}>180° Upside Down</option>
                        <option value={270}>270° (90° Counter-Clockwise)</option>
                      </select>
                    </div>
                  )}

                  {batchOp === 'unlock' && (
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Shared Password (if required)
                      </label>
                      <input
                        type="password"
                        value={batchPassword}
                        onChange={(e) => setBatchPassword(e.target.value)}
                        placeholder="Leave blank for owner-locked PDFs"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                      />
                    </div>
                  )}
                </div>

                {batchFiles.length > 0 && (
                  <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                    {batchFiles.map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                        <div className="min-w-0 flex-1">
                          <div className="font-medium text-slate-800 dark:text-slate-100 truncate">{item.name}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {formatBytes(item.size)}
                            {item.note ? ` · ${item.note}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              item.status === 'done'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : item.status === 'running'
                                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                                  : item.status === 'error'
                                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {item.status === 'done'
                              ? 'Done'
                              : item.status === 'running'
                                ? 'Running'
                                : item.status === 'error'
                                  ? 'Error'
                                  : 'Queued'}
                          </span>
                          {!busy && (
                            <button
                              type="button"
                              onClick={() => setBatchFiles((prev) => prev.filter((f) => f.id !== item.id))}
                              className="p-1 text-slate-400 hover:text-rose-600"
                              title="Remove from queue"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {batchProgress && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      <span className="truncate">
                        Processing {batchProgress.done}/{batchProgress.total}: {batchProgress.currentName}
                      </span>
                      <span>{Math.round((batchProgress.done / Math.max(1, batchProgress.total)) * 100)}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-blue-600 transition-all"
                        style={{
                          width: `${Math.round((batchProgress.done / Math.max(1, batchProgress.total)) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                {batchZipOutput && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-3 py-2">
                    <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                      ZIP ready ({batchZipOutput.count} file{batchZipOutput.count === 1 ? '' : 's'} ·{' '}
                      {formatBytes(batchZipOutput.bytes.byteLength)})
                    </span>
                    <button
                      type="button"
                      onClick={() => triggerDownload(batchZipOutput.bytes, batchZipOutput.filename)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download ZIP
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Primary Action Button (hidden in PDF Forms fixed-viewport mode, Protect Verify tab, or OMR Evaluate tab) */}
            {!(selectedTool === 'forms' && (showOfficeDraftEditor || isFormsFixedViewport)) &&
              !(selectedTool === 'protect' && protectTab === 'verify') &&
              !(selectedTool === 'omr-generator' && omrSubTab === 'evaluate') && (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void runSelectedTool()}
                disabled={busy}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white shadow-xs"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                {busy
                  ? t('tools.processing')
                  : selectedTool === 'forms'
                    ? 'Generate Fillable PDF'
                    : selectedTool === 'omr-generator'
                      ? 'Generate Fillable OMR Answer Sheet'
                      : selectedTool === 'protect'
                        ? protectEnableBlockchain && protectEnablePassword
                          ? 'Encrypt & Seal on Blockchain'
                          : protectEnableBlockchain
                            ? 'Seal PDF on Blockchain'
                            : 'Protect PDF with Password'
                        : selectedTool === 'batch-process'
                          ? `Process ${batchFiles.length || ''} PDFs & Download ZIP`
                          : `${t('tools.run')} ${t(currentToolMeta.labelKey)}`}
              </button>

              {busy && (selectedTool === 'print-ready' || selectedTool === 'batch-process') && (
                <button
                  type="button"
                  onClick={() => activeAbortRef.current?.abort()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-200 hover:bg-rose-100"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Cancel
                </button>
              )}

              {selectedTool !== 'forms' && resultInfo?.pdfBytes && (
                <button
                  type="button"
                  onClick={handleOpenResultInForms}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  Add Fillable Form Fields →
                </button>
              )}
            </div>
            )}

            {/* Error Feedback */}
            {errorMsg && (
              <div className="shrink-0 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2 text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between gap-2">
                <span>{errorMsg}</span>
                <button
                  type="button"
                  onClick={() => setErrorMsg(null)}
                  className="text-[11px] font-semibold underline shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Result Summary */}
            {resultInfo && (
              <div className="shrink-0 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-3.5 py-2 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                    {resultInfo.summary}
                  </div>
                  <div className="flex items-center gap-2">
                    {resultInfo.pdfBytes && resultInfo.suggestedFilename && (
                      <button
                        type="button"
                        onClick={() => triggerDownload(resultInfo.pdfBytes!, resultInfo.suggestedFilename!)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download PDF
                      </button>
                    )}
                    {isFormsFixedViewport && (
                      <button
                        type="button"
                        onClick={() => setResultInfo(null)}
                        className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 underline"
                      >
                        Hide
                      </button>
                    )}
                  </div>
                </div>
                {resultInfo.details && resultInfo.details.length > 0 && (
                  <ul className="list-disc pl-5 text-xs text-emerald-800 dark:text-emerald-300 space-y-1">
                    {resultInfo.details.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Shared Live PDF Preview for ALL other tools (Page Numbers, Watermark, Crop, Unlock, Repair, PDF/A, Markdown, Redact, Print-Ready, Word/Excel/PPT/HTML -> PDF) */}
            {selectedTool !== 'forms' && selectedTool !== 'compare' && selectedTool !== 'batch-process' && (
              <PdfToolLivePreview
                toolId={selectedTool}
                inputBytes={currentToolMeta.needsPdfInput ? effectivePdfBytes : null}
                outputBytes={resultInfo?.pdfBytes || null}
                password={pdfPassword}
                previewSource={previewSource}
                onPreviewSourceChange={setPreviewSource}
                currentPage={previewPage}
                onPageChange={setPreviewPage}
                pageNumberConfig={
                  selectedTool === 'page-numbers'
                    ? {
                        position: pnPosition,
                        format: pnFormat,
                        startPage: pnStartPage,
                        startNumber: pnStartNumber,
                        fontSize: pnFontSize,
                        marginPt: pnMarginPt,
                        colorHex: pnColorHex,
                        pageRange: pnPageRange,
                      }
                    : undefined
                }
                watermarkConfig={
                  selectedTool === 'watermark'
                    ? {
                        mode: wmMode,
                        text: wmText,
                        imageDataUrl: wmImageUrl,
                        opacity: wmOpacity,
                        angle: wmAngle,
                        fontSize: wmFontSize,
                        colorHex: wmColorHex,
                        tiled: wmTiled,
                        pageRange: wmPageRange,
                      }
                    : undefined
                }
                cropConfig={
                  selectedTool === 'crop'
                    ? {
                        top: cropTop,
                        right: cropRight,
                        bottom: cropBottom,
                        left: cropLeft,
                        unit: cropUnit,
                        pageRange: cropPageRange,
                      }
                    : undefined
                }
                redactConfig={
                  selectedTool === 'redact'
                    ? {
                        keywords: parsedRedactKeywords,
                        redactEmails,
                        redactPhones,
                        redactSsn,
                        label: redactLabel,
                      }
                    : undefined
                }
              />
            )}
          </div>
        </section>
      </div>

      <OmrScorecardModal
        open={Boolean(activeEvalModalReport)}
        title={activeEvalModalReport?.fileName || 'OMR Scorecard'}
        requiresPassword={false}
        report={activeEvalModalReport}
        onClose={() => setActiveEvalModalReport(null)}
      />
    </div>
  );
};

export default PdfToolsSuite;
