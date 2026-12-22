import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Check,
  CheckSquare,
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
  Hash,
  Loader2,
  Plus,
  Presentation,
  ShieldAlert,
  Trash2,
  Unlock,
  Upload,
  Wrench,
} from 'lucide-react';
import type { DocFlowDocument, SourceType } from '../types/docflow';
import { triggerDownload } from '../lib/pdfEngine';
import { idbGetPdfBytes } from '../lib/indexedDb';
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
} from '../lib/officeToPdfEngine';
import {
  buildComparisonReportPdf,
  comparePdfDocuments,
  fillAndCreatePdfForm,
  inspectPdfFormFields,
  type InspectedFormField,
  type NewAcroFormFieldSpec,
  type PdfComparisonReport,
} from '../lib/pdfFormsAndCompare';
import { UI_LANGUAGES, useI18n, type TranslationKey } from '../lib/i18n';

export type PdfToolId =
  | 'page-numbers'
  | 'watermark'
  | 'crop'
  | 'unlock'
  | 'repair'
  | 'pdfa'
  | 'markdown'
  | 'word-to-pdf'
  | 'excel-to-pdf'
  | 'ppt-to-pdf'
  | 'html-to-pdf'
  | 'forms'
  | 'compare'
  | 'redact';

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
    shortDesc: 'Inspect, fill, flatten, or add fillable AcroForm fields in any script.',
    needsPdfInput: true,
    icon: CheckSquare,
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
];

interface PdfToolsSuiteProps {
  documents: DocFlowDocument[];
  activeDoc: DocFlowDocument | null;
  activeBytes: Uint8Array | null;
  onSelectDoc: (doc: DocFlowDocument) => Promise<void> | void;
  onSaveNewPdf: (bytes: Uint8Array, title: string, sourceType: SourceType) => Promise<void>;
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
  onSelectDoc,
  onSaveNewPdf,
}) => {
  const { t, meta: uiLangMeta } = useI18n();
  const [selectedTool, setSelectedTool] = useState<PdfToolId>('page-numbers');
  const [toolSearch, setToolSearch] = useState('');

  // Local uploaded PDF override (when user picks a PDF directly instead of from library)
  const [localPdfBytes, setLocalPdfBytes] = useState<Uint8Array | null>(null);
  const [localPdfName, setLocalPdfName] = useState<string>('');
  const [pdfPassword, setPdfPassword] = useState('');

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

  // 12. PDF Forms state
  const [formFields, setFormFields] = useState<InspectedFormField[]>([]);
  const [formValues, setFormValues] = useState<Record<string, string | boolean>>({});
  const [formPageCount, setFormPageCount] = useState(1);
  const [formLoadedForKey, setFormLoadedForKey] = useState<string>('');
  const [newFormFields, setNewFormFields] = useState<NewAcroFormFieldSpec[]>([]);
  const [formFlatten, setFormFlatten] = useState(false);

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

  const pdfUploadRef = useRef<HTMLInputElement | null>(null);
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

  // Reset transient feedback when switching tools
  useEffect(() => {
    setErrorMsg(null);
    setResultInfo(null);
  }, [selectedTool]);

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
        const initVals: Record<string, string | boolean> = {};
        res.fields.forEach((f) => {
          initVals[f.name] = f.value;
        });
        setFormValues(initVals);
        setFormLoadedForKey(effectiveKey);
      } catch {
        if (!cancelled) {
          setFormFields([]);
          setFormValues({});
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

  const handleLocalPdfSelect = async (file: File | undefined) => {
    if (!file) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    setLocalPdfBytes(bytes);
    setLocalPdfName(file.name.replace(/\.pdf$/i, ''));
    setFormLoadedForKey('');
    setErrorMsg(null);
    setResultInfo(null);
  };

  const handleOfficeFileSelect = async (file: File | undefined) => {
    if (!file) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    setOfficeFile({ name: file.name, bytes });
    setErrorMsg(null);
    setResultInfo(null);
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
        if (!effectivePdfBytes) throw new Error('Select or upload a PDF document first.');
        const res = await fillAndCreatePdfForm(effectivePdfBytes, {
          updates: formValues,
          newFields: newFormFields,
          flatten: formFlatten,
          password: pdfPassword,
        });
        setResultInfo({
          summary: formFlatten
            ? `Filled and flattened ${res.fieldCount} form field(s) (${formatBytes(res.bytes.byteLength)})`
            : `Saved interactive AcroForm PDF with ${res.fieldCount} field(s) (${formatBytes(res.bytes.byteLength)})`,
          pdfBytes: res.bytes,
          suggestedFilename: `${baseName}_form.pdf`,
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

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-50 dark:bg-[#0b1120] text-slate-900 dark:text-slate-100">
      {/* Top Bar */}
      <header className="shrink-0 border-b border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0f172a] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t('tools.suiteTitle')} · {t(CATEGORY_KEY_MAP[currentToolMeta.category])} · {t('tools.subtitle')}
          </div>
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate">
            {t(currentToolMeta.labelKey)}
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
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

      {/* Main 2-Pane Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* Left Tool Directory */}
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
                      return (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={() => setSelectedTool(tool.id)}
                          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-start text-xs font-medium transition-colors ${
                            active
                              ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05]'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{t(tool.labelKey)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Right Interactive Workbench */}
        <section className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="max-w-4xl mx-auto space-y-5">
            <p className="text-sm text-slate-600 dark:text-slate-300">{currentToolMeta.shortDesc}</p>

            {/* Shared PDF Source Selector for tools that operate on an existing PDF */}
            {currentToolMeta.needsPdfInput && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {t('tools.sourcePdf')}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={pdfUploadRef}
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        void handleLocalPdfSelect(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => pdfUploadRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {t('tools.chooseLocalPdf')}
                    </button>
                  </div>
                </div>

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
                        setFormLoadedForKey('');
                        const doc = documents.find((d) => d.id === id);
                        if (doc) void onSelectDoc(doc);
                      }}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      {localPdfBytes && <option value="__local__">Uploaded: {localPdfName}.pdf</option>}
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
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    Active file: <span className="font-semibold text-slate-800 dark:text-slate-200">{effectivePdfTitle}.pdf</span> · {formatBytes(effectivePdfBytes.byteLength)}
                  </div>
                ) : (
                  <div className="text-xs text-amber-700 dark:text-amber-400">
                    No PDF selected yet — choose one from your Library or upload a local file above.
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
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-4">
                <div>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 mb-2">
                    Existing AcroForm Fields ({formFields.length})
                  </div>
                  {formFields.length === 0 ? (
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      No interactive form fields detected in this PDF yet. Add fillable fields below.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {formFields.map((field) => (
                        <div
                          key={field.name}
                          className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center py-1.5 border-b border-slate-100 dark:border-slate-800"
                        >
                          <div className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                            {field.name}
                            <span className="text-[10px] text-slate-400 ml-1.5">({field.kind})</span>
                          </div>
                          <div className="sm:col-span-2">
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
                                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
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
                                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                              />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                      Add New Fillable Form Fields ({newFormFields.length})
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setNewFormFields((prev) => [
                          ...prev,
                          {
                            id: `nf_${Date.now()}_${prev.length}`,
                            name: `Field_${prev.length + 1}`,
                            kind: 'text',
                            pageNumber: 1,
                            x: 64,
                            y: 120 + prev.length * 42,
                            width: 180,
                            height: 24,
                            defaultValue: '',
                            options: ['Yes', 'No'],
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Field
                    </button>
                  </div>

                  {newFormFields.map((nf, idx) => (
                    <div
                      key={nf.id}
                      className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-end p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60"
                    >
                      <div className="col-span-2 sm:col-span-2">
                        <label className="block text-[10px] text-slate-500 mb-0.5">Field Name</label>
                        <input
                          type="text"
                          value={nf.name}
                          onChange={(e) =>
                            setNewFormFields((list) =>
                              list.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item)),
                            )
                          }
                          className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-0.5">Type</label>
                        <select
                          value={nf.kind}
                          onChange={(e) =>
                            setNewFormFields((list) =>
                              list.map((item, i) =>
                                i === idx
                                  ? { ...item, kind: e.target.value as NewAcroFormFieldSpec['kind'] }
                                  : item,
                              ),
                            )
                          }
                          className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value="text">Text</option>
                          <option value="checkbox">Checkbox</option>
                          <option value="dropdown">Dropdown</option>
                          <option value="signature">Signature</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-0.5">Page (1-{formPageCount})</label>
                        <input
                          type="number"
                          min={1}
                          max={formPageCount}
                          value={nf.pageNumber}
                          onChange={(e) =>
                            setNewFormFields((list) =>
                              list.map((item, i) =>
                                i === idx ? { ...item, pageNumber: Math.max(1, parseInt(e.target.value || '1', 10)) } : item,
                              ),
                            )
                          }
                          className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-0.5">X / Y (pt)</label>
                        <div className="flex gap-1">
                          <input
                            type="number"
                            value={nf.x}
                            onChange={(e) =>
                              setNewFormFields((list) =>
                                list.map((item, i) =>
                                  i === idx ? { ...item, x: parseInt(e.target.value || '0', 10) } : item,
                                ),
                              )
                            }
                            className="w-1/2 px-1.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                          />
                          <input
                            type="number"
                            value={nf.y}
                            onChange={(e) =>
                              setNewFormFields((list) =>
                                list.map((item, i) =>
                                  i === idx ? { ...item, y: parseInt(e.target.value || '0', 10) } : item,
                                ),
                              )
                            }
                            className="w-1/2 px-1.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setNewFormFields((list) => list.filter((_, i) => i !== idx))}
                          className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          title="Remove field"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formFlatten}
                      onChange={(e) => setFormFlatten(e.target.checked)}
                    />
                    Flatten filled form fields into non-editable PDF text on save
                  </label>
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
                              const bytes = new Uint8Array(await f.arrayBuffer());
                              if (slot === 'A') setCmpFileA({ name: f.name, bytes });
                              else setCmpFileB({ name: f.name, bytes });
                              setCmpReport(null);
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

            {/* Primary Action Button */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void runSelectedTool()}
                disabled={busy}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white shadow-xs"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                {busy ? t('tools.processing') : `${t('tools.run')} ${t(currentToolMeta.labelKey)}`}
              </button>
            </div>

            {/* Error Feedback */}
            {errorMsg && (
              <div className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-800 dark:text-rose-200">
                {errorMsg}
              </div>
            )}

            {/* Result Summary */}
            {resultInfo && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 space-y-2">
                <div className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                  {resultInfo.summary}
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
          </div>
        </section>
      </div>
    </div>
  );
};

export default PdfToolsSuite;
