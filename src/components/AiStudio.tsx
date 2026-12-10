import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Languages,
  MessageSquare,
  Presentation,
  Send,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { DocFlowDocument, LayoutPage } from '../types/docflow';
import { triggerDownload } from '../lib/pdfEngine';
import { PdfToImagePanel } from './PdfToImagePanel';
import {
  exportLayoutToDocx,
  exportLayoutToPptx,
  exportLayoutToXlsx,
  extractLayoutPagesFromPdf,
} from '../lib/officeConverter';
import { answerDocumentQuestionLocally, runFreeLocalOcr } from '../lib/localOcrQa';
import {
  detectDocumentLanguages,
  getVisibleOcrLanguages,
  isOcrLangBundledOffline,
  useOcrLanguage,
} from '../lib/ocrLanguages';
import { callOnlineGeminiQa } from '../lib/onlineAiClient';
import { getDriveAccessToken } from '../lib/firebase';
import {
  exportPdfToWordWithGoogleAccount,
  parseGoogleHtmlToLayoutPages,
  runGoogleAccountPdfOcr,
  tryBrowserOnDeviceAiText,
  useAiScannerEngine,
} from '../lib/userAiScanner';
import { AiScannerToggle } from './AiScannerToggle';

export type AiStudioMode = 'ocr-office' | 'pdf-to-image';

interface AiStudioProps {
  documents: DocFlowDocument[];
  activeDoc: DocFlowDocument | null;
  activeBytes: Uint8Array | null;
  initialMode?: AiStudioMode;
  onSelectDoc: (doc: DocFlowDocument) => void;
  onUploadFiles?: (files: FileList | File[]) => void;
  onUpdateOcrAndSummary: (docId: string, ocrText: string, summary: string) => Promise<void>;
  userEmail?: string | null;
  googleConnected?: boolean;
  isOnline?: boolean;
  onConnectGoogle?: () => void;
}

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export const AiStudio: React.FC<AiStudioProps> = ({
  documents,
  activeDoc,
  activeBytes,
  initialMode = 'ocr-office',
  onSelectDoc,
  onUploadFiles,
  onUpdateOcrAndSummary,
  userEmail = null,
  googleConnected = false,
  isOnline = true,
  onConnectGoogle,
}) => {
  const [studioMode, setStudioMode] = useState<AiStudioMode>(initialMode);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setStudioMode(initialMode);
  }, [initialMode]);

  const [ocrLang, setOcrLang] = useOcrLanguage();
  const [aiEngine, setAiEngine] = useAiScannerEngine();
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrProgress, setOcrProgress] = useState('');
  const [qaInput, setQaInput] = useState('');
  const [qaLoading, setQaLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [layoutPages, setLayoutPages] = useState<LayoutPage[] | null>(null);
  const [googleScanUrl, setGoogleScanUrl] = useState<string | null>(null);
  const [googleScanHtml, setGoogleScanHtml] = useState<string>('');
  const [convertingFormat, setConvertingFormat] = useState<string | null>(null);
  const [convertProgress, setConvertProgress] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [savedChangeDocId, setSavedChangeDocId] = useState<string | null>(null);

  const detectedLangs = useMemo(
    () => detectDocumentLanguages(activeDoc?.ocrText || ''),
    [activeDoc?.ocrText],
  );

  const visibleOcrLangs = useMemo(
    () => getVisibleOcrLanguages({ isOnline, offlineReaderOnly: false }),
    [isOnline],
  );

  useEffect(() => {
    if (!isOnline && !isOcrLangBundledOffline(ocrLang)) {
      setOcrLang('eng+hin+tel+tam');
    }
  }, [isOnline, ocrLang, setOcrLang]);

  const handleRunOcr = async () => {
    if (!activeDoc || !activeBytes) return;
    const token = getDriveAccessToken();
    const useGoogleAi = aiEngine === 'google-account' && isOnline;

    if (useGoogleAi && !token) {
      setErrorMsg('Sign in with Google above to run My Google AI under your account, or switch to Offline.');
      return;
    }

    setErrorMsg('');
    setOcrLoading(true);
    setOcrProgress(
      useGoogleAi
        ? `Starting Google Account AI scan (${userEmail || 'Google'})...`
        : isOnline
          ? 'Starting online AI & multilingual OCR...'
          : 'Starting free offline Indian OCR...',
    );
    try {
      if (useGoogleAi && token) {
        const result = await runGoogleAccountPdfOcr(
          token,
          activeBytes,
          ocrLang,
          activeDoc.title,
          activeDoc.pageCount || 1,
          (msg) => setOcrProgress(msg),
        );
        setLayoutPages(null);
        setGoogleScanUrl(result.googleDocUrl || null);
        setGoogleScanHtml(result.html || '');
        await onUpdateOcrAndSummary(activeDoc.id, result.fullText, result.summary);
        setSavedChangeDocId(activeDoc.id);
      } else {
        const result = await runFreeLocalOcr(
          activeBytes,
          (msg) => setOcrProgress(msg),
          50,
          ocrLang,
          { preferOnlineAi: isOnline, title: activeDoc.title },
        );
        setLayoutPages(null);
        await onUpdateOcrAndSummary(activeDoc.id, result.fullText, result.summary);
        setSavedChangeDocId(activeDoc.id);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'OCR failed.');
    } finally {
      setOcrLoading(false);
      setOcrProgress('');
    }
  };

  const handleAskQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDoc || !activeBytes || !qaInput.trim()) return;
    const question = qaInput.trim();
    setQaInput('');
    setErrorMsg('');
    const nextHistory: ChatMessage[] = [...chatHistory, { role: 'user', text: question }];
    setChatHistory(nextHistory);
    setQaLoading(true);

    try {
      let contextText = activeDoc.ocrText || '';
      const token = getDriveAccessToken();
      const useGoogleAi = aiEngine === 'google-account' && isOnline && Boolean(token);

      if (!contextText.trim()) {
        if (useGoogleAi && token) {
          const extracted = await runGoogleAccountPdfOcr(
            token,
            activeBytes,
            ocrLang,
            activeDoc.title,
            activeDoc.pageCount || 1,
          );
          contextText = extracted.fullText;
          setGoogleScanUrl(extracted.googleDocUrl || null);
          setGoogleScanHtml(extracted.html || '');
          if (contextText.trim()) {
            await onUpdateOcrAndSummary(activeDoc.id, extracted.fullText, extracted.summary);
          }
        } else {
          const extracted = await runFreeLocalOcr(activeBytes, undefined, 25, ocrLang, {
            preferOnlineAi: isOnline,
            title: activeDoc.title,
          });
          contextText = extracted.fullText;
          if (contextText.trim()) {
            await onUpdateOcrAndSummary(activeDoc.id, extracted.fullText, extracted.summary);
          }
        }
      }

      let answer: string | null = null;
      if (isOnline && contextText.trim()) {
        answer = await callOnlineGeminiQa({
          question,
          contextText,
          history: chatHistory.slice(-6),
        });
      }
      if (!answer && aiEngine === 'google-account' && contextText.trim()) {
        answer = await tryBrowserOnDeviceAiText(
          'You are a precise document assistant. Answer strictly based on the document text provided, in the same language as the user question when appropriate.',
          `Document ("${activeDoc.title}"):\n${contextText.slice(0, 14000)}\n\nQuestion: ${question}`,
        );
      }
      if (!answer) {
        answer = answerDocumentQuestionLocally(
          question,
          contextText,
          activeDoc.pageCount || 1,
        );
      }
      setChatHistory([...nextHistory, { role: 'model', text: answer }]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Document search failed.');
    } finally {
      setQaLoading(false);
    }
  };

  const handleConvertOffice = async (format: 'docx' | 'xlsx' | 'pptx') => {
    if (!activeDoc || !activeBytes) return;
    const token = getDriveAccessToken();
    const useGoogleAi = aiEngine === 'google-account' && isOnline;

    if (useGoogleAi && !token) {
      setErrorMsg('Sign in with Google above to convert with My Google AI, or switch to Offline.');
      return;
    }

    setErrorMsg('');
    setConvertingFormat(format);
    setConvertProgress(
      useGoogleAi
        ? `Preparing Google Account AI conversion (${userEmail || 'Google'})...`
        : 'Preparing free offline conversion...',
    );
    try {
      if (useGoogleAi && token) {
        if (format === 'docx' && activeBytes.byteLength <= 10 * 1024 * 1024) {
          const docRef = await exportPdfToWordWithGoogleAccount(
            token,
            activeBytes,
            ocrLang,
            activeDoc.title,
            (msg) => setConvertProgress(msg),
          );
          setGoogleScanUrl(docRef.googleDocUrl);
          return;
        }

        // For .xlsx, .pptx, or large >10MB PDFs: extract semantic HTML/text via user's Google AI
        let html = googleScanHtml;
        let plainText = activeDoc.ocrText || '';
        if (!html && !plainText.trim()) {
          const scanned = await runGoogleAccountPdfOcr(
            token,
            activeBytes,
            ocrLang,
            activeDoc.title,
            activeDoc.pageCount || 1,
            (msg) => setConvertProgress(msg),
          );
          html = scanned.html;
          plainText = scanned.fullText;
          setGoogleScanHtml(scanned.html);
          setGoogleScanUrl(scanned.googleDocUrl || null);
          await onUpdateOcrAndSummary(activeDoc.id, scanned.fullText, scanned.summary);
        }

        const googlePages = parseGoogleHtmlToLayoutPages(html, plainText);
        if (googlePages.length > 0) {
          setLayoutPages(googlePages);
          setConvertProgress(`Building editable .${format} from Google AI layout...`);
          if (format === 'docx') {
            await exportLayoutToDocx(googlePages, activeDoc.title);
          } else if (format === 'xlsx') {
            exportLayoutToXlsx(googlePages, activeDoc.title);
          } else {
            await exportLayoutToPptx(googlePages, activeDoc.title);
          }
          return;
        }
      }

      const pages =
        layoutPages ??
        (await extractLayoutPagesFromPdf(
          activeBytes,
          50,
          (msg) => setConvertProgress(msg),
          ocrLang,
        ));
      setLayoutPages(pages);
      setConvertProgress(`Building editable .${format}...`);
      if (format === 'docx') {
        await exportLayoutToDocx(pages, activeDoc.title);
      } else if (format === 'xlsx') {
        exportLayoutToXlsx(pages, activeDoc.title);
      } else {
        await exportLayoutToPptx(pages, activeDoc.title);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Office conversion failed.');
    } finally {
      setConvertingFormat(null);
      setConvertProgress('');
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-50 overflow-y-auto">
      <input
        ref={uploadInputRef}
        type="file"
        accept="application/pdf"
        aria-label="Upload PDF to OCR and Convert"
        onChange={(e) => {
          if (e.target.files?.length && onUploadFiles) {
            onUploadFiles(e.target.files);
            e.target.value = '';
          }
        }}
        className="hidden"
      />

      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900">
            OCR &amp; Converter (Office &amp; High-Res Images)
          </h2>
          <p className="text-xs text-slate-500">
            Run 100% free offline OCR, export editable Word, Excel &amp; PowerPoint, or convert PDF pages to high-resolution JPG, PNG, WebP &amp; SVG.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Mode Switcher */}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => setStudioMode('ocr-office')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                studioMode === 'ocr-office'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              OCR &amp; Office
            </button>
            <button
              type="button"
              onClick={() => setStudioMode('pdf-to-image')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                studioMode === 'pdf-to-image'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
              PDF to Image (JPG, PNG, SVG)
            </button>
          </div>

          {studioMode === 'ocr-office' && (
            <>
              <AiScannerToggle
                engine={aiEngine}
                onChangeEngine={(next) => {
                  setAiEngine(next);
                  setLayoutPages(null);
                }}
                userEmail={userEmail}
                googleConnected={googleConnected}
                isOnline={isOnline}
                onConnectGoogle={onConnectGoogle}
              />
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-blue-50/70 border border-blue-200 rounded-lg">
                <Languages className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <select
                  value={ocrLang}
                  onChange={(e) => {
                    setOcrLang(e.target.value as typeof ocrLang);
                    setLayoutPages(null);
                    setGoogleScanHtml('');
                  }}
                  aria-label="OCR Language Pack"
                  className="text-xs font-medium bg-transparent text-slate-800 outline-none max-w-[235px]"
                >
                  <optgroup label="Indian Languages (Offline & Online)">
                    {visibleOcrLangs.indian.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </optgroup>
                  {visibleOcrLangs.world.length > 0 && (
                    <optgroup label="World Languages (Online AI)">
                      {visibleOcrLangs.world.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
            </>
          )}

          <select
            value={activeDoc?.id || ''}
            onChange={(e) => {
              const found = documents.find((d) => d.id === e.target.value);
              if (found) {
                setLayoutPages(null);
                setGoogleScanUrl(null);
                setGoogleScanHtml('');
                setChatHistory([]);
                setSavedChangeDocId(null);
                onSelectDoc(found);
              }
            }}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg max-w-xs"
          >
            <option value="" disabled>
              Select a PDF document...
            </option>
            {documents.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title} ({d.pageCount}p)
              </option>
            ))}
          </select>

          {onUploadFiles && (
            <button
              type="button"
              onClick={() => uploadInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-blue-300 hover:text-blue-700 rounded-lg whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-blue-600" />
              Upload PDF
            </button>
          )}

          {activeDoc && activeBytes && savedChangeDocId === activeDoc.id && (
            <button
              type="button"
              onClick={() =>
                triggerDownload(
                  activeBytes,
                  `${activeDoc.title.replace(/\.pdf$/i, '')}.pdf`,
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg whitespace-nowrap shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              Download PDF
            </button>
          )}
        </div>
      </div>

      {!activeDoc || !activeBytes ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-md text-center space-y-4">
            {studioMode === 'pdf-to-image' ? (
              <ImageIcon className="w-8 h-8 text-blue-600 mx-auto" />
            ) : (
              <Sparkles className="w-8 h-8 text-blue-600 mx-auto" />
            )}
            <div className="space-y-1.5">
              <h3 className="text-base font-semibold text-slate-900">
                {studioMode === 'pdf-to-image'
                  ? 'Select or Upload a PDF to Convert to High-Res Images'
                  : 'Select or Upload a PDF Document'}
              </h3>
              <p className="text-sm text-slate-600">
                {studioMode === 'pdf-to-image'
                  ? 'Export any PDF page as crisp 150–600 DPI PNG, JPG, WebP, or scalable SVG directly in your browser.'
                  : 'Choose any PDF from the selector above or upload a local file to run free offline OCR, Q&A, Office conversion, or high-res image export.'}
              </p>
            </div>
            {onUploadFiles && (
              <button
                type="button"
                onClick={() => uploadInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
              >
                <Upload className="w-4 h-4" />
                Upload PDF File
              </button>
            )}
          </div>
        </div>
      ) : studioMode === 'pdf-to-image' ? (
        <div className="p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
          <PdfToImagePanel activeDoc={activeDoc} activeBytes={activeBytes} />
        </div>
      ) : (
        <div className="p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          {/* Layout-Preserving Office Converter */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Convert "{activeDoc.title}" to Editable Office Formats
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {aiEngine === 'google-account'
                    ? `Powered by your logged-in Google account (${userEmail || 'Sign in above'}) — fast cloud AI OCR for Telugu, Tamil, Hindi & English with direct native .docx export and zero developer fees.`
                    : 'Runs 100% free & offline in your browser — preserves page alignment, fonts, colors, multi-column tables, cropped figures/images, and automatic offline OCR on scanned pages.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleConvertOffice('docx')}
                  disabled={convertingFormat !== null}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5" />
                  {convertingFormat === 'docx' ? 'Generating .docx...' : 'Export Word (.docx)'}
                </button>
                <button
                  type="button"
                  onClick={() => handleConvertOffice('xlsx')}
                  disabled={convertingFormat !== null}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 rounded-lg whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  {convertingFormat === 'xlsx' ? 'Generating .xlsx...' : 'Export Excel (.xlsx)'}
                </button>
                <button
                  type="button"
                  onClick={() => handleConvertOffice('pptx')}
                  disabled={convertingFormat !== null}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 rounded-lg whitespace-nowrap"
                >
                  <Presentation className="w-3.5 h-3.5 text-amber-600" />
                  {convertingFormat === 'pptx' ? 'Generating .pptx...' : 'Export PowerPoint (.pptx)'}
                </button>
                <button
                  type="button"
                  onClick={() => setStudioMode('pdf-to-image')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-lg whitespace-nowrap"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                  High-Res Images (JPG, PNG, WebP, SVG)
                </button>
              </div>
            </div>

            {convertProgress && (
              <div className="text-xs text-blue-600 font-medium">{convertProgress}</div>
            )}

            {layoutPages && (
              <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 flex flex-wrap items-center gap-4 tabular-nums">
                <span>Analyzed pages: {layoutPages.length}</span>
                <span>·</span>
                <span>
                  Detected blocks: {layoutPages.reduce((acc, p) => acc + p.blocks.length, 0)}
                </span>
                <span>·</span>
                <span>
                  Tables: {layoutPages.reduce((acc, p) => acc + p.blocks.filter((b) => b.type === 'table').length, 0)}
                </span>
                <span>·</span>
                <span>
                  Preserved images: {layoutPages.reduce((acc, p) => acc + p.blocks.filter((b) => b.type === 'image_region').length, 0)}
                </span>
              </div>
            )}
          </section>

          {/* OCR + Local Q&A Split */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* OCR & Summary */}
            <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {isOnline ? 'Multilingual AI & Offline OCR Text & Summary' : 'Offline Indian OCR Text & Summary'}
                  </h3>
                  {detectedLangs.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-slate-600">
                      <span className="font-medium text-slate-500">Identified:</span>
                      {detectedLangs.map((dl) => (
                        <span
                          key={dl.code}
                          className="px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200 text-blue-700 font-medium"
                        >
                          {dl.nativeLabel}
                          {dl.nativeLabel !== dl.label ? ` (${dl.label})` : ''}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {googleScanUrl && (
                    <a
                      href={googleScanUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open in Google Docs
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleRunOcr}
                    disabled={ocrLoading}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50 rounded-lg whitespace-nowrap ${
                      aiEngine === 'google-account'
                        ? 'bg-indigo-600 hover:bg-indigo-700'
                        : 'bg-blue-600 hover:bg-blue-700'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {ocrLoading
                      ? ocrProgress || 'Running OCR...'
                      : aiEngine === 'google-account'
                        ? activeDoc.ocrText
                          ? 'Re-run Google AI OCR'
                          : 'Run Google AI OCR'
                        : isOnline
                          ? activeDoc.ocrText
                            ? 'Re-run AI OCR'
                            : 'Run AI & Multilingual OCR'
                          : activeDoc.ocrText
                            ? 'Re-run Offline OCR'
                            : 'Run Offline Indian OCR'}
                  </button>
                </div>
              </div>

              {activeDoc.summary && (
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                  <div className="text-xs font-semibold text-slate-800">Executive Summary</div>
                  <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {activeDoc.summary}
                  </p>
                </div>
              )}

              <div className="flex-1 min-h-[260px] max-h-[420px] overflow-y-auto p-3.5 rounded-lg bg-slate-50 border border-slate-200 font-mono text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                {activeDoc.ocrText ||
                  'No OCR text stored yet. Click "Run Free Offline OCR" to extract full searchable text (including scanned pages) and an executive summary.'}
              </div>
            </section>

            {/* Instant Offline Q&A */}
            <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col space-y-4">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-semibold text-slate-900">Ask About This Document</h3>
              </div>

              <div className="flex-1 min-h-[260px] max-h-[420px] overflow-y-auto space-y-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
                {chatHistory.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-12">
                    Ask any question about figures, dates, clauses, tables, or key takeaways in "{activeDoc.title}" — works 100% free &amp; offline.
                  </p>
                ) : (
                  chatHistory.map((m, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-lg text-xs leading-relaxed whitespace-pre-wrap ${
                        m.role === 'user'
                          ? 'bg-blue-600 text-white ml-8'
                          : 'bg-white border border-slate-200 text-slate-800 mr-8'
                      }`}
                    >
                      {m.text}
                    </div>
                  ))
                )}
                {qaLoading && (
                  <div className="p-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-500 mr-8">
                    Searching document...
                  </div>
                )}
              </div>

              <form onSubmit={handleAskQuestion} className="flex items-center gap-2">
                <input
                  type="text"
                  value={qaInput}
                  onChange={(e) => setQaInput(e.target.value)}
                  placeholder="Ask a question about this PDF..."
                  className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
                <button
                  type="submit"
                  disabled={qaLoading || !qaInput.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded-lg whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  Ask
                </button>
              </form>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
