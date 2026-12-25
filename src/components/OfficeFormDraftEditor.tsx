import React, { useMemo, useState } from 'react';
import {
  AlignLeft,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CircleDot,
  Columns3,
  FileSpreadsheet,
  FileText,
  Link2,
  Minus,
  Plus,
  Scissors,
  Sparkles,
  TextCursorInput,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  applyAutoAttachLineOmr,
  applyAutoGroupMcqs,
  estimateDocBlockPages,
  type EditableAnswerSlot,
  type EditableDocBlock,
  type EditableDocRenderOptions,
  type EditableSheetTab,
  type EditableSheetsRenderOptions,
} from '../lib/officeToPdfEngine';
import { getOmrBubbleCode } from '../lib/pdfFormsAndCompare';

export interface OfficeFormDraftState {
  kind: 'docx' | 'excel';
  sourceFileName: string;
  title: string;
  // Docs mode
  blocks?: EditableDocBlock[];
  docOptions?: EditableDocRenderOptions;
  // Sheets mode
  sheets?: EditableSheetTab[];
  sheetOptions?: EditableSheetsRenderOptions;
}

interface OfficeFormDraftEditorProps {
  draft: OfficeFormDraftState;
  onChangeDraft: (next: OfficeFormDraftState) => void;
  onConvertToFillablePdf: () => void;
  onUploadDifferentFile: () => void;
  onBackToPdfCanvas?: () => void;
  hasExistingPdf?: boolean;
  busy?: boolean;
  defaultMaxWords: number;
}

export const OfficeFormDraftEditor: React.FC<OfficeFormDraftEditorProps> = ({
  draft,
  onChangeDraft,
  onConvertToFillablePdf,
  onUploadDifferentFile,
  onBackToPdfCanvas,
  hasExistingPdf = false,
  busy = false,
  defaultMaxWords,
}) => {
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [lineOmrSelectMode, setLineOmrSelectMode] = useState(false);
  const [selectedOmrBlockIds, setSelectedOmrBlockIds] = useState<string[]>([]);
  const [omrStatusBanner, setOmrStatusBanner] = useState<string | null>(null);

  const blocks = draft.blocks || [];
  const docOptions: EditableDocRenderOptions = draft.docOptions || {
    pageSize: 'a4',
    landscape: false,
    marginPt: 44,
    baseFontSize: 10.5,
    lineSpacing: 1.46,
    paragraphGapPt: 6,
  };

  const sheets = draft.sheets || [];
  const sheetOptions: EditableSheetsRenderOptions = draft.sheetOptions || {
    orientation: 'auto',
    fontSize: 9,
  };

  const pageEstimate = useMemo(() => {
    if (draft.kind !== 'docx') return null;
    return estimateDocBlockPages(blocks, docOptions);
  }, [draft.kind, blocks, docOptions]);

  const autoBreakSet = useMemo(
    () => new Set(pageEstimate?.autoBreakBeforeIds || []),
    [pageEstimate],
  );

  const totalReservedBoxes = useMemo(() => {
    if (draft.kind === 'docx') {
      const slotCount = blocks.filter((b) => Boolean(b.answerSlot)).length;
      const lineOmrGroups = new Set(blocks.map((b) => b.omrGroupId).filter(Boolean)).size;
      return slotCount + lineOmrGroups;
    }
    return sheets.reduce(
      (sum, sh) => sum + sh.rows.filter((r) => Boolean(r.answerSlot)).length,
      0,
    );
  }, [draft.kind, blocks, sheets]);

  const totalLineOmrGroups = useMemo(() => {
    if (draft.kind !== 'docx') return 0;
    return new Set(blocks.map((b) => b.omrGroupId).filter(Boolean)).size;
  }, [draft.kind, blocks]);

  const updateBlocks = (updater: (prev: EditableDocBlock[]) => EditableDocBlock[]) => {
    onChangeDraft({
      ...draft,
      blocks: updater(blocks),
    });
  };

  const updateSingleBlock = (id: string, patch: Partial<EditableDocBlock>) => {
    updateBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const moveBlock = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= blocks.length) return;
    updateBlocks((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const insertBlockAfter = (index: number, newBlock: EditableDocBlock) => {
    updateBlocks((prev) => {
      const next = [...prev];
      next.splice(index + 1, 0, newBlock);
      return next;
    });
    setActiveBlockId(newBlock.id);
  };

  const deleteBlock = (id: string) => {
    updateBlocks((prev) => prev.filter((b) => b.id !== id));
    if (activeBlockId === id) setActiveBlockId(null);
  };

  const setAnswerSlotOnBlock = (id: string, slot: EditableAnswerSlot | undefined) => {
    updateSingleBlock(id, { answerSlot: slot });
  };

  // Smart helper: add descriptive answer boxes after non-MCQ questions (e.g. Section B, C, D)
  const handleAutoAddDescriptiveSpaces = () => {
    let added = 0;
    const isOptionTxt = (t: string) => /^\(?[a-eA-E][.):\]]\s+/.test(t.trim());
    const nextBlocks = blocks.map((b, idx) => {
      if (b.answerSlot) return b;
      const txt = (b.text || '').trim();
      if (!txt || b.kind === 'heading' || b.kind === 'table' || b.kind === 'spacer' || b.kind === 'hr') {
        return b;
      }
      if (isOptionTxt(txt)) return b;
      // Skip MCQ stems that are immediately followed by options
      const nextBlock = blocks[idx + 1];
      if (nextBlock && (isOptionTxt(nextBlock.text || '') || (b.keepWithNext && nextBlock.kind === 'list'))) {
        return b;
      }
      // Match descriptive / short-answer / scenario prompts (questions ending with ?, marks "(5 marks)", or "Write ..." / "List ..." / "Identify ..." / "Give ..." / "Calculate ..." / "Translate ...")
      const looksLikeLongQuestion =
        txt.length >= 30 &&
        (/\(\s*\d+\s*marks?\s*\)/i.test(txt) ||
          txt.endsWith('?') ||
          /^(?:list|how|what|why|which|name|write|identify|calculate|give|explain|describe|translate|draft|prepare|in a district)/i.test(
            txt,
          ));
      if (!looksLikeLongQuestion) return b;
      added++;
      return {
        ...b,
        answerSlot: {
          kind: 'textarea' as const,
          heightPt: 92,
          maxWords: defaultMaxWords || 100,
          label: `Answer_${added}`,
        },
      };
    });
    if (added > 0) {
      onChangeDraft({ ...draft, blocks: nextBlocks });
    }
  };

  // Toggle selection of an MCQ option block while in Line OMR selection mode
  const toggleSelectBlockForLineOmr = (blockId: string) => {
    setSelectedOmrBlockIds((prev) =>
      prev.includes(blockId) ? prev.filter((id) => id !== blockId) : [...prev, blockId],
    );
  };

  // Convert selected MCQ option blocks into an aligned Line OMR bubble group
  const handleAttachSelectedLineOmr = () => {
    if (selectedOmrBlockIds.length === 0) return;
    const orderedIds = blocks
      .filter((b) => selectedOmrBlockIds.includes(b.id))
      .map((b) => b.id);
    if (orderedIds.length === 0) return;

    const existingGroups = new Set(blocks.map((b) => b.omrGroupId).filter(Boolean)).size;
    const nextGroupNum = existingGroups + 1;
    const groupId = `doc_omr_sel_${Date.now()}_${nextGroupNum}`;
    const groupName = `MCQ_Q${nextGroupNum}`;
    const idToOrder = new Map(orderedIds.map((id, idx) => [id, idx]));
    const lastSelectedId = orderedIds[orderedIds.length - 1];

    const nextBlocks = blocks.map((b) => {
      const ord = idToOrder.get(b.id);
      if (ord === undefined) return b;
      return {
        ...b,
        omrGroupId: groupId,
        omrGroupName: groupName,
        omrBubbleCode: getOmrBubbleCode(b.text || '', ord),
        keepWithNext: b.id === lastSelectedId ? b.keepWithNext : true,
      };
    });

    onChangeDraft({ ...draft, blocks: nextBlocks });
    setSelectedOmrBlockIds([]);
    setOmrStatusBanner(
      `Attached Line OMR bubbles (${orderedIds.length} choices) for ${groupName}. Select next MCQ options or click Done.`,
    );
  };

  // Remove a Line OMR group from all blocks sharing that groupId
  const handleRemoveLineOmrGroup = (groupId: string) => {
    updateBlocks((prev) =>
      prev.map((b) =>
        b.omrGroupId === groupId
          ? { ...b, omrGroupId: undefined, omrBubbleCode: undefined, omrGroupName: undefined }
          : b,
      ),
    );
  };

  // Auto-attach Line OMR bubbles to every MCQ question in the document
  const handleAutoAttachAllLineOmr = () => {
    const res = applyAutoAttachLineOmr(blocks);
    onChangeDraft({ ...draft, blocks: res.blocks });
    setSelectedOmrBlockIds([]);
    setOmrStatusBanner(
      res.groupCount > 0
        ? `Attached aligned Line OMR bubbles to ${res.groupCount} MCQ question(s) automatically.`
        : 'No standard a)/b)/c)/d) MCQ sequences auto-detected — click "Lines → OMR" to pick options manually.',
    );
  };

  // Quick-insert a horizontal OMR (A–D) row below the active block (or first question block)
  const handleQuickInsertOmrRow = () => {
    const targetBlock =
      blocks.find((b) => b.id === activeBlockId) ||
      blocks.find((b) => b.kind !== 'heading' && b.kind !== 'spacer' && b.kind !== 'hr' && !b.answerSlot) ||
      blocks[0];
    if (!targetBlock) return;
    const nextNum = blocks.filter((b) => b.answerSlot?.kind === 'omr').length + 1;
    setAnswerSlotOnBlock(targetBlock.id, {
      kind: 'omr',
      heightPt: 26,
      options: ['A', 'B', 'C', 'D'],
      omrLayout: 'horizontal',
      label: `Q${nextNum}.`,
    });
    setActiveBlockId(targetBlock.id);
    setOmrStatusBanner(`Added OMR Bubbles (A–D) under "${(targetBlock.text || 'selected block').slice(0, 42)}".`);
  };

  // ======================== SHEETS HELPERS ========================
  const safeSheetIdx = Math.min(activeSheetIdx, Math.max(0, sheets.length - 1));
  const currentSheet = sheets[safeSheetIdx] || null;

  const updateCurrentSheetRows = (
    updater: (rows: EditableSheetTab['rows']) => EditableSheetTab['rows'],
  ) => {
    const nextSheets = sheets.map((sh, idx) =>
      idx === safeSheetIdx ? { ...sh, rows: updater(sh.rows) } : sh,
    );
    onChangeDraft({ ...draft, sheets: nextSheets });
  };

  return (
    <div className="flex flex-col min-h-0 flex-1 h-full bg-slate-100/80 dark:bg-[#0b1220] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
      {/* Frozen Docs / Sheets Layout Toolbar (never scrolls out of view) */}
      <div className="shrink-0 z-20 bg-white dark:bg-[#0f172a] border-b border-slate-200 dark:border-slate-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200 text-xs font-bold">
            {draft.kind === 'docx' ? (
              <FileText className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{draft.kind === 'docx' ? 'Docs Layout Editor' : 'Sheets Layout Editor'}</span>
          </div>
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[200px]">
            {draft.sourceFileName}
          </span>
          {draft.kind === 'docx' && pageEstimate && (
            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
              Est. {pageEstimate.pageCount} {pageEstimate.pageCount === 1 ? 'page' : 'pages'}
            </span>
          )}
          {totalReservedBoxes > 0 && (
            <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 tabular-nums">
              {totalReservedBoxes} answer {totalReservedBoxes === 1 ? 'box' : 'boxes'} reserved
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {draft.kind === 'docx' ? (
            <>
              <select
                aria-label="Base font size"
                value={docOptions.baseFontSize ?? 10.5}
                onChange={(e) =>
                  onChangeDraft({
                    ...draft,
                    docOptions: { ...docOptions, baseFontSize: parseFloat(e.target.value) },
                  })
                }
                className="px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                title="Document Font Size"
              >
                <option value={9}>9 pt</option>
                <option value={9.5}>9.5 pt</option>
                <option value={10}>10 pt</option>
                <option value={10.5}>10.5 pt</option>
                <option value={11}>11 pt</option>
                <option value={12}>12 pt</option>
              </select>

              <select
                aria-label="Line spacing"
                value={docOptions.lineSpacing ?? 1.46}
                onChange={(e) =>
                  onChangeDraft({
                    ...draft,
                    docOptions: { ...docOptions, lineSpacing: parseFloat(e.target.value) },
                  })
                }
                className="px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                title="Line Spacing"
              >
                <option value={1.32}>Compact Lines</option>
                <option value={1.46}>Normal Lines</option>
                <option value={1.64}>Relaxed Lines</option>
              </select>

              <select
                aria-label="Page margins"
                value={docOptions.marginPt ?? 44}
                onChange={(e) =>
                  onChangeDraft({
                    ...draft,
                    docOptions: { ...docOptions, marginPt: parseInt(e.target.value, 10) },
                  })
                }
                className="px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                title="Page Margins"
              >
                <option value={32}>Narrow Margin</option>
                <option value={44}>Normal Margin</option>
                <option value={56}>Wide Margin</option>
              </select>

              <button
                type="button"
                onClick={handleQuickInsertOmrRow}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/40 text-violet-800 dark:text-violet-200 hover:bg-violet-100 dark:hover:bg-violet-900/50"
                title="Insert a horizontal A–D OMR bubble row below the selected line"
              >
                <CircleDot className="w-3.5 h-3.5" />
                + OMR Bubbles
              </button>

              <button
                type="button"
                onClick={() => {
                  setLineOmrSelectMode((v) => !v);
                  setSelectedOmrBlockIds([]);
                  setOmrStatusBanner(null);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                  lineOmrSelectMode
                    ? 'bg-violet-600 border-violet-600 text-white shadow-xs'
                    : 'border-violet-300 dark:border-violet-700 bg-violet-50/80 dark:bg-violet-950/50 text-violet-900 dark:text-violet-200 hover:bg-violet-100'
                }`}
                title="Select MCQ option lines (a, b, c, d) to attach circular Line OMR bubbles directly beside each option"
              >
                <CircleDot className="w-3.5 h-3.5" />
                Lines → OMR
                {totalLineOmrGroups > 0 && (
                  <span className={`px-1 rounded text-[10px] font-bold tabular-nums ${lineOmrSelectMode ? 'bg-white/20 text-white' : 'bg-violet-600 text-white'}`}>
                    {totalLineOmrGroups}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => onChangeDraft({ ...draft, blocks: applyAutoGroupMcqs(blocks) })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                title="Keep every MCQ question together with all its options so options never split onto the next page"
              >
                <Link2 className="w-3.5 h-3.5" />
                Keep MCQs Together
              </button>

              <button
                type="button"
                onClick={handleAutoAddDescriptiveSpaces}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/50"
                title="Automatically add descriptive answer box spaces under short-answer & long questions (Section B–D)"
              >
                <Sparkles className="w-3.5 h-3.5" />
                + Space Long Qs
              </button>
            </>
          ) : (
            <>
              <select
                aria-label="Page orientation"
                value={sheetOptions.orientation || 'auto'}
                onChange={(e) =>
                  onChangeDraft({
                    ...draft,
                    sheetOptions: {
                      ...sheetOptions,
                      orientation: e.target.value as 'auto' | 'portrait' | 'landscape',
                    },
                  })
                }
                className="px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option value="auto">Auto Orientation</option>
                <option value="portrait">Portrait A4</option>
                <option value="landscape">Landscape A4</option>
              </select>
              <select
                aria-label="Spreadsheet font size"
                value={sheetOptions.fontSize ?? 9}
                onChange={(e) =>
                  onChangeDraft({
                    ...draft,
                    sheetOptions: { ...sheetOptions, fontSize: parseFloat(e.target.value) },
                  })
                }
                className="px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              >
                <option value={7.5}>7.5 pt</option>
                <option value={8.5}>8.5 pt</option>
                <option value={9}>9 pt</option>
                <option value={10}>10 pt</option>
              </select>
            </>
          )}

          <button
            type="button"
            onClick={onUploadDifferentFile}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <Upload className="w-3.5 h-3.5" />
            Change File
          </button>

          {hasExistingPdf && onBackToPdfCanvas && (
            <button
              type="button"
              onClick={onBackToPdfCanvas}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100"
            >
              Back to PDF Form
            </button>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={onConvertToFillablePdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white shadow-xs"
          >
            {busy ? 'Generating PDF Form...' : 'Convert to Fillable PDF Form'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Frozen Contextual Line-OMR Selection Bar OR 1-line guidance strip */}
      {draft.kind === 'docx' && lineOmrSelectMode ? (
        <div className="shrink-0 px-3 py-2 bg-violet-50 dark:bg-violet-950/50 border-b border-violet-200 dark:border-violet-800 text-xs text-violet-950 dark:text-violet-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <CircleDot className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
            <span className="font-semibold">
              Line OMR Mode: Click MCQ option lines (a, b, c, d) below, then click Attach Line OMR Bubbles.
            </span>
            <span className="font-mono text-[11px] font-bold text-violet-700 dark:text-violet-300 tabular-nums">
              {selectedOmrBlockIds.length} selected
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={selectedOmrBlockIds.length === 0}
              onClick={handleAttachSelectedLineOmr}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-violet-600 hover:bg-violet-700 disabled:opacity-45 text-white"
            >
              <CircleDot className="w-3.5 h-3.5" />
              Attach Line OMR Bubbles
            </button>
            <button
              type="button"
              onClick={handleAutoAttachAllLineOmr}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border border-violet-300 dark:border-violet-700 bg-white dark:bg-slate-900 text-violet-800 dark:text-violet-200 hover:bg-violet-100"
              title="Auto-detect all MCQ questions in this document and attach circular OMR bubbles beside every option line"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Auto All MCQs → OMR
            </button>
            {selectedOmrBlockIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedOmrBlockIds([])}
                className="px-2 py-1 rounded-md text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setLineOmrSelectMode(false);
                setSelectedOmrBlockIds([]);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold bg-slate-800 text-white hover:bg-slate-700"
            >
              <X className="w-3 h-3" />
              Done
            </button>
          </div>
        </div>
      ) : (
        <div className="shrink-0 px-3 py-1.5 bg-blue-50/70 dark:bg-blue-950/30 border-b border-blue-200/70 dark:border-blue-900/50 text-[11px] text-blue-900 dark:text-blue-200 flex flex-wrap items-center justify-between gap-2">
          <span>
            {omrStatusBanner
              ? omrStatusBanner
              : draft.kind === 'docx'
                ? 'Scroll the document freely while tools stay frozen above. Click "Lines → OMR" to select MCQ options for Line OMR bubbles, or use "+ OMR Bubbles", "+ Descriptive Box", and Page Breaks.'
                : 'Scroll rows freely while tools stay frozen above. Edit cells, add Page Breaks, or reserve OMR Bubbles / Text / Descriptive Answer Boxes below any row.'}
          </span>
          {omrStatusBanner && (
            <button
              type="button"
              onClick={() => setOmrStatusBanner(null)}
              className="text-[10px] font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* ======================== DOCS MODE CANVAS (INDEPENDENT PAGE SCROLL) ======================== */}
      {draft.kind === 'docx' && (
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5">
          <div className="max-w-[880px] mx-auto bg-white dark:bg-[#111827] rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-4 sm:p-7 space-y-1.5">
            {blocks.map((block, idx) => {
              const prevBlock = idx > 0 ? blocks[idx - 1] : null;
              const pageNum = pageEstimate?.blockPageMap[block.id] ?? 1;
              const prevPageNum = prevBlock ? (pageEstimate?.blockPageMap[prevBlock.id] ?? 1) : 1;
              const showManualBreak = Boolean(block.pageBreakBefore && idx > 0);
              const showAutoBreak =
                !showManualBreak && idx > 0 && (autoBreakSet.has(block.id) || pageNum > prevPageNum);
              const isActive = activeBlockId === block.id;

              return (
                <React.Fragment key={block.id}>
                  {/* Manual Page Break Banner */}
                  {showManualBreak && (
                    <div className="my-3 flex items-center gap-2">
                      <div className="flex-1 border-t-2 border-dashed border-amber-400 dark:border-amber-500/70" />
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-[11px] font-bold text-amber-900 dark:text-amber-200">
                        <Scissors className="w-3 h-3" />
                        Manual Page Break — Page {pageNum} starts here
                        <button
                          type="button"
                          onClick={() => updateSingleBlock(block.id, { pageBreakBefore: false })}
                          className="ml-1 text-amber-700 dark:text-amber-300 hover:underline font-semibold"
                        >
                          Remove
                        </button>
                      </span>
                      <div className="flex-1 border-t-2 border-dashed border-amber-400 dark:border-amber-500/70" />
                    </div>
                  )}

                  {/* Estimated Automatic Page Break Banner */}
                  {showAutoBreak && (
                    <div className="my-3 flex items-center gap-2">
                      <div className="flex-1 border-t border-dashed border-slate-300 dark:border-slate-700" />
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        Est. Page {pageNum} begins here
                      </span>
                      <div className="flex-1 border-t border-dashed border-slate-300 dark:border-slate-700" />
                    </div>
                  )}

                  {/* Editable Document Block */}
                  {(() => {
                    const omrPickIdx = selectedOmrBlockIds.indexOf(block.id);
                    const isOmrPicked = omrPickIdx >= 0;
                    const canPickForOmr =
                      lineOmrSelectMode &&
                      block.kind !== 'spacer' &&
                      block.kind !== 'hr' &&
                      block.kind !== 'image' &&
                      block.kind !== 'table';
                    return (
                  <div
                    onClick={() => {
                      if (canPickForOmr) {
                        toggleSelectBlockForLineOmr(block.id);
                        return;
                      }
                      setActiveBlockId(block.id);
                    }}
                    className={`group relative rounded-lg px-2.5 py-1.5 transition-colors border ${
                      isOmrPicked
                        ? 'border-violet-500 bg-violet-50/80 dark:bg-violet-950/40 ring-1 ring-violet-400 cursor-pointer'
                        : block.omrGroupId
                          ? 'border-violet-200 dark:border-violet-800/70 bg-violet-50/30 dark:bg-violet-950/15'
                          : isActive
                            ? 'border-blue-400 dark:border-blue-600 bg-blue-50/30 dark:bg-blue-950/20'
                            : canPickForOmr
                              ? 'border-transparent hover:border-violet-400 hover:bg-violet-50/40 dark:hover:bg-violet-950/25 cursor-pointer'
                              : 'border-transparent hover:border-slate-200 dark:hover:border-slate-700 hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                    }`}
                  >
                    {/* Tiny left badge for Page Number / Line OMR Bubble / Keep-With-Next */}
                    <div className="flex items-start gap-2">
                      <div className="w-8 shrink-0 pt-1 flex flex-col items-center gap-1 select-none">
                        <span className="text-[9px] font-mono text-slate-400 dark:text-slate-500 tabular-nums">
                          P{pageNum}
                        </span>
                        {isOmrPicked ? (
                          <span
                            title="Selected for Line OMR bubble"
                            className="w-5 h-5 rounded-full bg-violet-600 text-white text-[10px] font-bold flex items-center justify-center shadow-xs"
                          >
                            {getOmrBubbleCode(block.text || '', omrPickIdx)}
                          </span>
                        ) : block.omrGroupId ? (
                          <div className="flex flex-col items-center gap-0.5">
                            <span
                              title={`Line OMR Bubble (${block.omrBubbleCode || 'A'}) — converts to interactive circular OMR bubble`}
                              className="w-5 h-5 rounded-full border-2 border-violet-700 dark:border-violet-400 bg-white dark:bg-slate-900 text-violet-900 dark:text-violet-200 text-[10px] font-bold flex items-center justify-center"
                            >
                              {block.omrBubbleCode || 'A'}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveLineOmrGroup(block.omrGroupId!);
                              }}
                              title="Remove this Line OMR group"
                              className="opacity-0 group-hover:opacity-100 text-[9px] text-rose-500 hover:underline leading-none"
                            >
                              ×
                            </button>
                          </div>
                        ) : block.keepWithNext ? (
                          <span
                            title="Kept together with next line so MCQ options don't split across pages"
                            className="text-violet-500"
                          >
                            <Link2 className="w-3 h-3" />
                          </span>
                        ) : null}
                      </div>

                      <div className={`flex-1 min-w-0 ${canPickForOmr ? 'pointer-events-none' : ''}`}>
                        {block.kind === 'spacer' ? (
                          <div
                            className="w-full rounded border border-dashed border-slate-300 dark:border-slate-600 bg-slate-50/80 dark:bg-slate-900/50 flex items-center justify-between px-3 text-xs text-slate-500 dark:text-slate-400"
                            style={{ height: `${Math.max(28, Math.min(220, block.spacerHeightPt ?? 40))}px` }}
                          >
                            <span className="font-medium">Blank Vertical Space ({block.spacerHeightPt ?? 40} pt)</span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateSingleBlock(block.id, {
                                    spacerHeightPt: Math.max(12, (block.spacerHeightPt ?? 40) - 16),
                                  });
                                }}
                                className="p-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateSingleBlock(block.id, {
                                    spacerHeightPt: Math.min(400, (block.spacerHeightPt ?? 40) + 16),
                                  });
                                }}
                                className="p-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ) : block.kind === 'hr' ? (
                          <hr className="my-2 border-slate-300 dark:border-slate-700" />
                        ) : block.kind === 'image' ? (
                          <div className="px-3 py-2 rounded bg-slate-100 dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300">
                            Embedded Word Image ({block.imageMime?.toUpperCase() || 'IMG'})
                          </div>
                        ) : block.kind === 'table' && block.rows ? (
                          <div className="overflow-x-auto my-1">
                            <table className="w-full border-collapse text-xs">
                              <tbody>
                                {block.rows.map((row, rIdx) => (
                                  <tr
                                    key={rIdx}
                                    className={
                                      rIdx === 0
                                        ? 'bg-slate-100 dark:bg-slate-800 font-semibold'
                                        : 'bg-white dark:bg-slate-900'
                                    }
                                  >
                                    {row.map((cell, cIdx) => (
                                      <td
                                        key={cIdx}
                                        className="border border-slate-300 dark:border-slate-700 p-1"
                                      >
                                        <input
                                          type="text"
                                          value={cell}
                                          onChange={(e) => {
                                            const nextRows = block.rows!.map((r, ri) =>
                                              ri === rIdx
                                                ? r.map((c, ci) => (ci === cIdx ? e.target.value : c))
                                                : r,
                                            );
                                            updateSingleBlock(block.id, { rows: nextRows });
                                          }}
                                          className="w-full bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500 rounded px-1"
                                        />
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <div className="flex items-start gap-1.5">
                            {block.kind === 'list' && (
                              <span className="pt-0.5 text-slate-500 font-bold select-none">
                                {block.bulletPrefix || '•'}
                              </span>
                            )}
                            <textarea
                              rows={Math.max(1, Math.ceil((block.text || '').length / 92))}
                              value={block.text || ''}
                              onChange={(e) => updateSingleBlock(block.id, { text: e.target.value })}
                              className={`w-full resize-none bg-transparent focus:outline-none focus:bg-white dark:focus:bg-slate-900 rounded px-1 py-0.5 leading-snug ${
                                block.kind === 'heading'
                                  ? block.level === 1
                                    ? 'text-lg font-extrabold text-slate-900 dark:text-white'
                                    : block.level === 2
                                      ? 'text-base font-bold text-slate-900 dark:text-white'
                                      : 'text-sm font-bold text-slate-800 dark:text-slate-100'
                                  : block.bold
                                    ? 'text-sm font-bold text-slate-900 dark:text-white'
                                    : block.italic
                                      ? 'text-sm italic text-slate-700 dark:text-slate-300'
                                      : 'text-sm text-slate-800 dark:text-slate-200'
                              }`}
                            />
                          </div>
                        )}

                        {/* Reserved Fillable Answer Box Preview */}
                        {block.answerSlot && (
                          <div
                            className={`mt-1.5 rounded-lg border-2 border-dashed p-2 flex flex-col justify-between ${
                              block.answerSlot.kind === 'omr'
                                ? 'border-violet-400 bg-violet-50/70 dark:bg-violet-950/30'
                                : block.answerSlot.kind === 'textarea'
                                  ? 'border-indigo-400 bg-indigo-50/60 dark:bg-indigo-950/30'
                                  : 'border-blue-400 bg-blue-50/60 dark:bg-blue-950/30'
                            }`}
                            style={{
                              minHeight: `${Math.max(36, Math.min(240, block.answerSlot.heightPt))}px`,
                            }}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <span className="font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                                {block.answerSlot.kind === 'omr' ? (
                                  <>
                                    <CircleDot className="w-3.5 h-3.5 text-violet-600" />
                                    OMR Answer Bubbles: {(block.answerSlot.options || ['A', 'B', 'C', 'D']).join(' · ')}
                                  </>
                                ) : block.answerSlot.kind === 'textarea' ? (
                                  <>
                                    <AlignLeft className="w-3.5 h-3.5 text-indigo-600" />
                                    Reserved Descriptive Answer Box ({block.answerSlot.heightPt} pt)
                                  </>
                                ) : (
                                  <>
                                    <TextCursorInput className="w-3.5 h-3.5 text-blue-600" />
                                    Reserved Fillable Text Box ({block.answerSlot.heightPt} pt)
                                  </>
                                )}
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {block.answerSlot.kind === 'textarea' && (
                                  <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-800 dark:text-indigo-200">
                                    Max words:
                                    <input
                                      type="number"
                                      min={10}
                                      max={5000}
                                      value={block.answerSlot.maxWords ?? defaultMaxWords}
                                      onClick={(e) => e.stopPropagation()}
                                      onChange={(e) =>
                                        setAnswerSlotOnBlock(block.id, {
                                          ...block.answerSlot!,
                                          maxWords: Math.max(10, parseInt(e.target.value || '100', 10)),
                                        })
                                      }
                                      className="w-14 px-1.5 py-0.5 rounded border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 text-[11px] tabular-nums"
                                    />
                                  </label>
                                )}
                                {block.answerSlot.kind !== 'omr' && (
                                  <div className="inline-flex items-center gap-0.5">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setAnswerSlotOnBlock(block.id, {
                                          ...block.answerSlot!,
                                          heightPt: Math.max(24, block.answerSlot!.heightPt - 18),
                                        });
                                      }}
                                      className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[10px] font-bold hover:bg-slate-100"
                                      title="Reduce box height"
                                    >
                                      − Height
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setAnswerSlotOnBlock(block.id, {
                                          ...block.answerSlot!,
                                          heightPt: Math.min(360, block.answerSlot!.heightPt + 18),
                                        });
                                      }}
                                      className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[10px] font-bold hover:bg-slate-100"
                                      title="Increase box height"
                                    >
                                      + Height
                                    </button>
                                  </div>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setAnswerSlotOnBlock(block.id, undefined);
                                  }}
                                  className="px-1.5 py-0.5 rounded text-[10px] font-semibold text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-950/50"
                                >
                                  Remove Box
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Extra Custom Blank Space Below Block */}
                        {(block.spaceAfterPt || 0) > 0 && (
                          <div
                            className="mt-1 rounded border border-dashed border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 px-2.5 flex items-center justify-between text-[10px] text-emerald-800 dark:text-emerald-300"
                            style={{ height: `${Math.max(22, Math.min(180, block.spaceAfterPt!))}px` }}
                          >
                            <span>Extra Space Below: +{block.spaceAfterPt} pt</span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateSingleBlock(block.id, {
                                    spaceAfterPt: Math.max(0, (block.spaceAfterPt || 0) - 16),
                                  });
                                }}
                                className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 font-bold"
                              >
                                −
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateSingleBlock(block.id, {
                                    spaceAfterPt: Math.min(300, (block.spaceAfterPt || 0) + 16),
                                  });
                                }}
                                className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 font-bold"
                              >
                                +
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateSingleBlock(block.id, { spaceAfterPt: 0 });
                                }}
                                className="px-1.5 py-0.5 rounded text-rose-600 hover:underline"
                              >
                                Clear
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Per-Block Quick Action Strip (visible on active or hover) */}
                        <div
                          className={`mt-1.5 flex-wrap items-center gap-1 pt-1 border-t border-slate-100 dark:border-slate-800 ${
                            isActive ? 'flex' : 'hidden group-hover:flex'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setAnswerSlotOnBlock(
                                block.id,
                                block.answerSlot?.kind === 'textarea'
                                  ? undefined
                                  : {
                                      kind: 'textarea',
                                      heightPt: 96,
                                      maxWords: defaultMaxWords || 100,
                                      label: `Descriptive_${idx + 1}`,
                                    },
                              );
                            }}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border ${
                              block.answerSlot?.kind === 'textarea'
                                ? 'bg-indigo-600 border-indigo-600 text-white'
                                : 'border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100'
                            }`}
                          >
                            <AlignLeft className="w-3 h-3" />
                            + Descriptive Box
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setAnswerSlotOnBlock(
                                block.id,
                                block.answerSlot?.kind === 'text'
                                  ? undefined
                                  : {
                                      kind: 'text',
                                      heightPt: 26,
                                      label: `Field_${idx + 1}`,
                                    },
                              );
                            }}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border ${
                              block.answerSlot?.kind === 'text'
                                ? 'bg-blue-600 border-blue-600 text-white'
                                : 'border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 hover:bg-blue-100'
                            }`}
                          >
                            <TextCursorInput className="w-3 h-3" />
                            + Text Box
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setAnswerSlotOnBlock(
                                block.id,
                                block.answerSlot?.kind === 'omr'
                                  ? undefined
                                  : {
                                      kind: 'omr',
                                      heightPt: 24,
                                      options: ['A', 'B', 'C', 'D'],
                                      omrLayout: 'horizontal',
                                      label: `Q${idx + 1}.`,
                                    },
                              );
                            }}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border ${
                              block.answerSlot?.kind === 'omr'
                                ? 'bg-violet-600 border-violet-600 text-white'
                                : 'border-violet-200 dark:border-violet-800 bg-violet-50/70 dark:bg-violet-950/40 text-violet-800 dark:text-violet-200 hover:bg-violet-100'
                            }`}
                          >
                            <CircleDot className="w-3 h-3" />
                            + OMR (A-D)
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateSingleBlock(block.id, {
                                spaceAfterPt: Math.min(300, (block.spaceAfterPt || 0) + 28),
                              });
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100"
                          >
                            <Plus className="w-3 h-3" />
                            + Space
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateSingleBlock(block.id, { pageBreakBefore: !block.pageBreakBefore });
                            }}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border ${
                              block.pageBreakBefore
                                ? 'bg-amber-500 border-amber-500 text-white'
                                : 'border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 hover:bg-amber-100'
                            }`}
                            title="Push this block to the top of the next page (or remove page break)"
                          >
                            <Scissors className="w-3 h-3" />
                            {block.pageBreakBefore ? 'Break On' : 'Page Break'}
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateSingleBlock(block.id, { keepWithNext: !block.keepWithNext });
                            }}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border ${
                              block.keepWithNext
                                ? 'bg-violet-600 border-violet-600 text-white'
                                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                            }`}
                            title="Keep this line together on the same page as the line below it"
                          >
                            <Link2 className="w-3 h-3" />
                            Keep w/ Next
                          </button>

                          <div className="ml-auto flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                insertBlockAfter(idx, {
                                  id: `docblk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                                  kind: 'paragraph',
                                  text: '',
                                });
                              }}
                              className="px-1.5 py-0.5 rounded text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                              title="Insert new paragraph below"
                            >
                              + Line
                            </button>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={(e) => {
                                e.stopPropagation();
                                moveBlock(idx, -1);
                              }}
                              className="p-1 rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"
                              title="Move up"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === blocks.length - 1}
                              onClick={(e) => {
                                e.stopPropagation();
                                moveBlock(idx, 1);
                              }}
                              className="p-1 rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"
                              title="Move down"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteBlock(block.id);
                              }}
                              className="p-1 rounded text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-950/50"
                              title="Delete block"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                    );
                  })()}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}

      {/* ======================== SHEETS MODE CANVAS ======================== */}
      {draft.kind === 'excel' && currentSheet && (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* Sheet Tabs & Row/Col Actions */}
          <div className="px-3 py-2 bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {sheets.map((sh, idx) => (
                <button
                  key={sh.name + idx}
                  type="button"
                  onClick={() => setActiveSheetIdx(idx)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                    idx === safeSheetIdx
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {sh.name} ({sh.rows.length} rows)
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const colCount = Math.max(1, ...(currentSheet.rows.map((r) => r.cells.length)));
                  updateCurrentSheetRows((rows) => [
                    ...rows,
                    { id: `shrow_${Date.now()}`, cells: Array.from({ length: colCount }, () => '') },
                  ]);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Row
              </button>
              <button
                type="button"
                onClick={() => {
                  updateCurrentSheetRows((rows) =>
                    rows.map((r, rIdx) => ({
                      ...r,
                      cells: [...r.cells, rIdx === 0 ? `Col ${r.cells.length + 1}` : ''],
                    })),
                  );
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100"
              >
                <Columns3 className="w-3.5 h-3.5" />
                Add Column
              </button>
            </div>
          </div>

          {/* Interactive Spreadsheet Table */}
          <div className="flex-1 overflow-auto p-3 sm:p-4">
            <div className="bg-white dark:bg-[#111827] rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <tbody>
                  {currentSheet.rows.map((row, rIdx) => (
                    <React.Fragment key={row.id}>
                      {row.pageBreakBefore && rIdx > 0 && (
                        <tr>
                          <td colSpan={row.cells.length + 2} className="p-1.5 bg-amber-50 dark:bg-amber-950/40">
                            <div className="flex items-center justify-center gap-2 text-[11px] font-bold text-amber-800 dark:text-amber-200">
                              <Scissors className="w-3 h-3" />
                              Page Break Before Row {rIdx + 1}
                              <button
                                type="button"
                                onClick={() =>
                                  updateCurrentSheetRows((rows) =>
                                    rows.map((item) =>
                                      item.id === row.id ? { ...item, pageBreakBefore: false } : item,
                                    ),
                                  )
                                }
                                className="underline ml-1"
                              >
                                Remove
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                      <tr
                        className={
                          rIdx === 0
                            ? 'bg-slate-800 text-white font-semibold'
                            : rIdx % 2 === 0
                              ? 'bg-slate-50/70 dark:bg-slate-900/50'
                              : 'bg-white dark:bg-[#111827]'
                        }
                      >
                        <td className="border border-slate-200 dark:border-slate-700 px-2 py-1 text-[10px] font-mono text-slate-400 text-center w-8">
                          {rIdx + 1}
                        </td>
                        {row.cells.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className="border border-slate-200 dark:border-slate-700 p-1 min-w-[110px]"
                          >
                            <input
                              type="text"
                              value={cell}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateCurrentSheetRows((rows) =>
                                  rows.map((item) =>
                                    item.id === row.id
                                      ? {
                                          ...item,
                                          cells: item.cells.map((c, ci) => (ci === cIdx ? val : c)),
                                        }
                                      : item,
                                  ),
                                );
                              }}
                              className={`w-full bg-transparent px-1.5 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-400 rounded ${
                                rIdx === 0 ? 'text-white font-semibold' : 'text-slate-900 dark:text-slate-100'
                              }`}
                            />
                          </td>
                        ))}
                        <td className="border border-slate-200 dark:border-slate-700 px-1.5 py-1 whitespace-nowrap bg-slate-50 dark:bg-slate-900">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                updateCurrentSheetRows((rows) =>
                                  rows.map((item) =>
                                    item.id === row.id
                                      ? {
                                          ...item,
                                          answerSlot:
                                            item.answerSlot?.kind === 'textarea'
                                              ? undefined
                                              : {
                                                  kind: 'textarea',
                                                  heightPt: 84,
                                                  maxWords: defaultMaxWords || 100,
                                                  label: `Row_${rIdx + 1}_Answer`,
                                                },
                                        }
                                      : item,
                                  ),
                                )
                              }
                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                                row.answerSlot?.kind === 'textarea'
                                  ? 'bg-indigo-600 border-indigo-600 text-white'
                                  : 'border-indigo-200 bg-indigo-50 text-indigo-800'
                              }`}
                              title="Reserve a fillable Descriptive Box below this row"
                            >
                              + Desc
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateCurrentSheetRows((rows) =>
                                  rows.map((item) =>
                                    item.id === row.id
                                      ? {
                                          ...item,
                                          answerSlot:
                                            item.answerSlot?.kind === 'text'
                                              ? undefined
                                              : {
                                                  kind: 'text',
                                                  heightPt: 26,
                                                  label: `Row_${rIdx + 1}_Field`,
                                                },
                                        }
                                      : item,
                                  ),
                                )
                              }
                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                                row.answerSlot?.kind === 'text'
                                  ? 'bg-blue-600 border-blue-600 text-white'
                                  : 'border-blue-200 bg-blue-50 text-blue-800'
                              }`}
                              title="Reserve a fillable Text Box below this row"
                            >
                              + Text
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateCurrentSheetRows((rows) =>
                                  rows.map((item) =>
                                    item.id === row.id
                                      ? {
                                          ...item,
                                          answerSlot:
                                            item.answerSlot?.kind === 'omr'
                                              ? undefined
                                              : {
                                                  kind: 'omr',
                                                  heightPt: 26,
                                                  options: ['A', 'B', 'C', 'D'],
                                                  omrLayout: 'horizontal',
                                                  label: `Q${rIdx + 1}.`,
                                                },
                                        }
                                      : item,
                                  ),
                                )
                              }
                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                                row.answerSlot?.kind === 'omr'
                                  ? 'bg-violet-600 border-violet-600 text-white'
                                  : 'border-violet-200 bg-violet-50 text-violet-800'
                              }`}
                              title="Reserve circular OMR Bubbles (A–D) below this row"
                            >
                              + OMR
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateCurrentSheetRows((rows) =>
                                  rows.map((item) =>
                                    item.id === row.id
                                      ? { ...item, extraSpaceAfterPt: (item.extraSpaceAfterPt || 0) + 24 }
                                      : item,
                                  ),
                                )
                              }
                              className="px-1.5 py-0.5 rounded text-[10px] font-semibold border border-emerald-200 bg-emerald-50 text-emerald-800"
                              title="Add vertical space below this row"
                            >
                              + Spc
                            </button>
                            {rIdx > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateCurrentSheetRows((rows) =>
                                    rows.map((item) =>
                                      item.id === row.id
                                        ? { ...item, pageBreakBefore: !item.pageBreakBefore }
                                        : item,
                                    ),
                                  )
                                }
                                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                                  row.pageBreakBefore
                                    ? 'bg-amber-500 border-amber-500 text-white'
                                    : 'border-amber-200 bg-amber-50 text-amber-800'
                                }`}
                                title="Insert page break before this row"
                              >
                                Break
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                updateCurrentSheetRows((rows) => {
                                  const next = [...rows];
                                  next.splice(rIdx + 1, 0, {
                                    id: `shrow_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                                    cells: Array.from({ length: row.cells.length }, () => ''),
                                  });
                                  return next;
                                })
                              }
                              className="p-1 rounded text-slate-600 hover:bg-slate-200"
                              title="Insert blank row below"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                            {currentSheet.rows.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateCurrentSheetRows((rows) => rows.filter((item) => item.id !== row.id))
                                }
                                className="p-1 rounded text-rose-500 hover:bg-rose-100"
                                title="Delete row"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                      {(row.answerSlot || (row.extraSpaceAfterPt || 0) > 0) && (
                        <tr>
                          <td colSpan={row.cells.length + 2} className="p-2 bg-indigo-50/40 dark:bg-indigo-950/20">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-indigo-800 dark:text-indigo-200">
                              <div className="flex items-center gap-2">
                                {row.answerSlot && (
                                  <span className="font-semibold">
                                    Reserved{' '}
                                    {row.answerSlot.kind === 'omr'
                                      ? `OMR Bubbles (${(row.answerSlot.options || ['A', 'B', 'C', 'D']).join(' · ')})`
                                      : row.answerSlot.kind === 'textarea'
                                        ? 'Descriptive Box'
                                        : 'Text Box'}{' '}
                                    ({row.answerSlot.heightPt} pt
                                    {row.answerSlot.maxWords ? `, max ${row.answerSlot.maxWords} words` : ''})
                                  </span>
                                )}
                                {(row.extraSpaceAfterPt || 0) > 0 && (
                                  <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                                    + {row.extraSpaceAfterPt} pt blank space
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  updateCurrentSheetRows((rows) =>
                                    rows.map((item) =>
                                      item.id === row.id
                                        ? { ...item, answerSlot: undefined, extraSpaceAfterPt: 0 }
                                        : item,
                                    ),
                                  )
                                }
                                className="text-rose-600 hover:underline font-semibold"
                              >
                                Clear
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
