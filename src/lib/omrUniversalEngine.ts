import { PDFDocument, PDFCheckBox, PDFRadioGroup, PDFTextField } from 'pdf-lib';
import * as XLSX from 'xlsx';
import {
  DOCFLOW_OMR_ANSWER_KEY_FIELD,
  evaluateOmrCandidateValues,
  parseQuickAnswerKeyText,
  type OmrEvaluationReport,
  type OmrQuestionEvalRow,
} from './omrAnswerKey';
import {
  buildOmrOptionLabels,
  type OmrOptionMode,
  type StandaloneOmrSheetConfig,
} from './pdfFormsAndCompare';

export type UniversalOmrMode = 'digital-pdf' | 'paper-scan' | 'online-exam';
export type MultipleMarkPolicy = 'invalid' | 'negative' | 'review';

export interface OmrBubbleGeometry {
  pageNumber: number; // 1-based
  questionNumber: number;
  questionKey: string; // e.g. "Q1"
  optionLabel: string; // e.g. "A"
  /** Center X in top-down PDF points */
  cx: number;
  /** Center Y in top-down PDF points */
  cy: number;
  /** Bubble radius in PDF points */
  r: number;
}

export interface OmrPageLayoutGeometry {
  pageNumber: number;
  pageW: number;
  pageH: number;
  /** Expected centers of the 4 corner registration squares in top-down PDF points */
  regMarks: {
    tl: { x: number; y: number };
    tr: { x: number; y: number };
    bl: { x: number; y: number };
    br: { x: number; y: number };
  };
  bubbles: OmrBubbleGeometry[];
}

export interface OmrSheetLayoutBlueprint {
  pageSize: 'A4' | 'Letter';
  pageW: number;
  pageH: number;
  totalPages: number;
  questionCount: number;
  startQuestionNumber: number;
  options: string[];
  multiSelect: boolean;
  columns: number;
  bubbleSize: number;
  pages: OmrPageLayoutGeometry[];
}

export interface SavedOmrAnswerKey {
  id: string;
  name: string;
  setCode: string;
  createdAt: number;
  updatedAt: number;
  sheetConfig: {
    questionCount: number;
    startQuestionNumber: number;
    optionMode: OmrOptionMode;
    optionCount: number;
    customOptions?: string;
    columns: number;
    bubbleSize: number;
    pageSize: 'A4' | 'Letter';
    includeStudentHeader: boolean;
    multiSelect: boolean;
  };
  answers: Record<string, string[]>;
  marksPerCorrect: number;
  negativeMarks: number;
  partialMarking: boolean;
  multipleMarkPolicy: MultipleMarkPolicy;
}

export interface OpticalBubbleReading {
  optionLabel: string;
  fillRatio: number; // 0..1 darkness relative to local background
  isMarked: boolean;
  isBorderline: boolean;
}

export interface OpticalQuestionReading {
  questionKey: string;
  pageNumber: number;
  selected: string[];
  bubbles: OpticalBubbleReading[];
  confidence: number; // 0..100
  multipleMarked: boolean;
  needsReview: boolean;
  reviewReason?: string;
}

export interface OmrCorrectionAuditEntry {
  timestamp: string;
  questionKey: string;
  previousSelected: string[];
  newSelected: string[];
  reason: string;
}

export interface UniversalOmrQuestionRow extends OmrQuestionEvalRow {
  confidence: number; // 0..100 (100 for digital/online)
  multipleMarked: boolean;
  needsReview: boolean;
  reviewReason?: string;
  overridden?: boolean;
  partialCredit?: boolean;
  bubbles?: OpticalBubbleReading[];
}

export interface UniversalOmrSubmission {
  id: string;
  mode: UniversalOmrMode;
  fileName: string;
  candidateName: string;
  rollNumber: string;
  setCode: string;
  evaluatedAt: number;
  totalQuestions: number;
  attempted: number;
  correct: number;
  wrong: number;
  partial: number;
  unattempted: number;
  multipleMarkedCount: number;
  needsReviewCount: number;
  averageConfidence: number; // 0..100
  marksPerCorrect: number;
  negativeMarks: number;
  partialMarking: boolean;
  multipleMarkPolicy: MultipleMarkPolicy;
  positiveMarks: number;
  negativeDeduction: number;
  finalScore: number;
  maxScore: number;
  percentage: number;
  rank?: number;
  percentile?: number;
  rows: UniversalOmrQuestionRow[];
  auditLog: OmrCorrectionAuditEntry[];
  /** Visual annotated scan thumbnails (1 per scanned page) for Paper OMR verification */
  annotatedPagePreviews?: string[];
  alignmentQuality?: 'locked' | 'estimated';
}

export interface QuestionDifficultyMetric {
  questionKey: string;
  expected: string[];
  totalResponses: number;
  correctCount: number;
  wrongCount: number;
  partialCount: number;
  blankCount: number;
  multipleMarkedCount: number;
  correctRate: number; // 0..100
  difficulty: 'Easy' | 'Moderate' | 'Hard';
  optionCounts: Record<string, number>;
}

export interface UniversalExamAnalytics {
  totalCandidates: number;
  meanScore: number;
  medianScore: number;
  highestScore: number;
  lowestScore: number;
  maxPossibleScore: number;
  averagePercentage: number;
  passCount: number;
  passRate: number;
  totalReviewFlags: number;
  rankedSubmissions: UniversalOmrSubmission[];
  questionMetrics: QuestionDifficultyMetric[];
}

const SAVED_KEYS_STORAGE_KEY = '123pdfworld_omr_saved_keys_v1';

function normalizeChoiceToken(token: string): string {
  return token.trim().replace(/^\/+/, '').toUpperCase();
}

/**
 * Deterministic 1:1 mirror of `generateStandaloneOmrSheetPdf` geometry so both
 * printed paper OMR scans and digital PDFs map to exact bubble centers in PDF points.
 */
export function computeStandaloneOmrLayout(
  config: Pick<
    StandaloneOmrSheetConfig,
    | 'questionCount'
    | 'startQuestionNumber'
    | 'optionMode'
    | 'optionCount'
    | 'customOptions'
    | 'multiSelect'
    | 'columns'
    | 'bubbleSize'
    | 'pageSize'
    | 'includeStudentHeader'
  >,
): OmrSheetLayoutBlueprint {
  const questionCount = Math.max(1, Math.min(500, Math.round(config.questionCount || 20)));
  const startNum = Math.max(1, Math.min(9999, Math.round(config.startQuestionNumber || 1)));
  const options = buildOmrOptionLabels(config.optionMode, config.optionCount, config.customOptions);
  const optionCount = options.length;
  const multiSelect = Boolean(config.multiSelect);
  const includeStudentHeader = config.includeStudentHeader !== false;

  const pageSize: 'A4' | 'Letter' = config.pageSize === 'Letter' ? 'Letter' : 'A4';
  const pageW = pageSize === 'Letter' ? 612 : 595.28;
  const pageH = pageSize === 'Letter' ? 792 : 841.89;
  const marginX = 36;
  const marginTop = 34;
  const marginBottom = 40;
  const usableW = pageW - marginX * 2;

  const requestedBubble = Math.max(12, Math.min(22, Math.round(config.bubbleSize || 15)));
  const bubbleSize = optionCount >= 20 && requestedBubble > 15 ? 14 : requestedBubble;
  const bubbleGap = optionCount > 14 ? 4.5 : optionCount > 6 ? 6 : 8;
  const subRowGap = 4.5;

  const maxQuestionNumber = startNum + questionCount - 1;
  const labelW = maxQuestionNumber >= 1000 ? 38 : maxQuestionNumber >= 100 ? 33 : 27;

  const singleRowContentW =
    labelW + optionCount * bubbleSize + Math.max(0, optionCount - 1) * bubbleGap + 12;

  const colGap = 14;
  let columns = Math.max(0, Math.min(4, Math.round(config.columns ?? 0)));
  if (columns === 0) {
    let best = 1;
    for (let c = 4; c >= 1; c--) {
      const cw = (usableW - colGap * (c - 1)) / c;
      if (singleRowContentW <= cw) {
        best = c;
        break;
      }
    }
    if (questionCount <= 10) best = Math.min(best, 1);
    else if (questionCount <= 25) best = Math.min(best, 2);
    columns = best;
  } else {
    while (columns > 1) {
      const cw = (usableW - colGap * (columns - 1)) / columns;
      if (cw - labelW - 10 >= bubbleSize * 2 + bubbleGap) break;
      columns--;
    }
  }

  const colW = (usableW - colGap * (columns - 1)) / columns;
  const bubbleAreaW = Math.max(bubbleSize, colW - labelW - 10);
  const bubblesPerSubRow = Math.max(
    1,
    Math.floor((bubbleAreaW + bubbleGap) / (bubbleSize + bubbleGap)),
  );
  const subRowsPerQuestion = Math.max(1, Math.ceil(optionCount / bubblesPerSubRow));
  const questionBlockH =
    subRowsPerQuestion === 1
      ? Math.max(21, bubbleSize + 7)
      : subRowsPerQuestion * bubbleSize + (subRowsPerQuestion - 1) * subRowGap + 10;

  const titleBlockH = 44;
  const studentHeaderH = includeStudentHeader ? 68 : 0;
  const page1TopY = marginTop + titleBlockH + studentHeaderH + 10;
  const contTopY = marginTop + 34;

  const rowsOnPage1 = Math.max(1, Math.floor((pageH - marginBottom - page1TopY) / questionBlockH));
  const rowsOnContPage = Math.max(1, Math.floor((pageH - marginBottom - contTopY) / questionBlockH));
  const capacityPage1 = rowsOnPage1 * columns;
  const capacityContPage = rowsOnContPage * columns;

  const totalPages =
    questionCount <= capacityPage1
      ? 1
      : 1 + Math.ceil((questionCount - capacityPage1) / capacityContPage);

  // Corner registration square centers (mSize = 10, mInset = 14 -> center at 19pt from edges)
  const mCenter = 19;
  const regMarks = {
    tl: { x: mCenter, y: mCenter },
    tr: { x: pageW - mCenter, y: mCenter },
    bl: { x: mCenter, y: pageH - mCenter },
    br: { x: pageW - mCenter, y: pageH - mCenter },
  };

  const pages: OmrPageLayoutGeometry[] = [];
  let placed = 0;

  for (let pIdx = 0; pIdx < totalPages && placed < questionCount; pIdx++) {
    const pageNumber = pIdx + 1;
    const gridTopY = pIdx === 0 ? page1TopY : contTopY;
    const maxRowsThisPage = pIdx === 0 ? rowsOnPage1 : rowsOnContPage;
    const remaining = questionCount - placed;
    const countThisPage = Math.min(remaining, maxRowsThisPage * columns);
    const colsUsedThisPage = Math.min(columns, Math.ceil(countThisPage / maxRowsThisPage));
    const rowsPerCol =
      countThisPage <= maxRowsThisPage
        ? countThisPage
        : Math.min(maxRowsThisPage, Math.ceil(countThisPage / colsUsedThisPage));

    const bubbles: OmrBubbleGeometry[] = [];

    for (let localIdx = 0; localIdx < countThisPage; localIdx++) {
      const qNum = startNum + placed;
      placed++;

      const colIdx = Math.floor(localIdx / rowsPerCol);
      const rowIdx = localIdx % rowsPerCol;
      const cellX = marginX + colIdx * (colW + colGap);
      const cellTopY = gridTopY + rowIdx * questionBlockH;
      const firstRowOffsetY =
        subRowsPerQuestion === 1 ? (questionBlockH - bubbleSize) / 2 : 5;
      const startBubblesX = cellX + labelW + 3;
      const startBubblesTopY = cellTopY + firstRowOffsetY;
      const r = bubbleSize / 2;

      options.forEach((opt, optIdx) => {
        const subRow = Math.floor(optIdx / bubblesPerSubRow);
        const subCol = optIdx % bubblesPerSubRow;
        const bx = startBubblesX + subCol * (bubbleSize + bubbleGap);
        const by = startBubblesTopY + subRow * (bubbleSize + subRowGap);
        bubbles.push({
          pageNumber,
          questionNumber: qNum,
          questionKey: `Q${qNum}`,
          optionLabel: normalizeChoiceToken(opt),
          cx: bx + r,
          cy: by + r,
          r,
        });
      });
    }

    pages.push({ pageNumber, pageW, pageH, regMarks, bubbles });
  }

  return {
    pageSize,
    pageW,
    pageH,
    totalPages,
    questionCount,
    startQuestionNumber: startNum,
    options: options.map(normalizeChoiceToken),
    multiSelect,
    columns,
    bubbleSize,
    pages,
  };
}

// ---------------------------------------------------------------------------
// Saved Answer Key & Exam Blueprint Store (localStorage)
// ---------------------------------------------------------------------------

export function loadSavedOmrKeys(): SavedOmrAnswerKey[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_KEYS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as SavedOmrAnswerKey[];
  } catch {
    return [];
  }
}

export function saveOmrAnswerKey(key: SavedOmrAnswerKey): SavedOmrAnswerKey[] {
  const existing = loadSavedOmrKeys();
  const idx = existing.findIndex((k) => k.id === key.id);
  const next = [...existing];
  if (idx >= 0) {
    next[idx] = { ...key, updatedAt: Date.now() };
  } else {
    next.unshift({ ...key, createdAt: key.createdAt || Date.now(), updatedAt: Date.now() });
  }
  try {
    window.localStorage.setItem(SAVED_KEYS_STORAGE_KEY, JSON.stringify(next.slice(0, 50)));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function deleteOmrAnswerKey(id: string): SavedOmrAnswerKey[] {
  const next = loadSavedOmrKeys().filter((k) => k.id !== id);
  try {
    window.localStorage.setItem(SAVED_KEYS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function formatAnswerMapToQuickText(answers: Record<string, string[]>): string {
  const keys = Object.keys(answers).sort((a, b) => {
    const na = parseInt(a.replace(/\D+/g, ''), 10);
    const nb = parseInt(b.replace(/\D+/g, ''), 10);
    if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return na - nb;
    return a.localeCompare(b);
  });
  return keys.map((k) => `${k.replace(/^Q/i, '')}:${(answers[k] || []).join('+')}`).join(', ');
}

// ---------------------------------------------------------------------------
// Paper OMR Optical Recognition Engine (Canvas Pixel & Registration Alignment)
// ---------------------------------------------------------------------------

interface CornerQuad {
  tl: { x: number; y: number };
  tr: { x: number; y: number };
  bl: { x: number; y: number };
  br: { x: number; y: number };
  locked: boolean;
}

function getPixelLuminance(data: Uint8ClampedArray, width: number, x: number, y: number): number {
  const ix = Math.max(0, Math.min(width - 1, Math.round(x)));
  const iy = Math.max(0, y | 0);
  const idx = (iy * width + ix) * 4;
  return 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
}

/**
 * Locates a solid dark square registration mark inside a corner search window.
 * Uses connected-dark-block centroid with minimum density verification.
 */
function findCornerRegistrationMark(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  expectedX: number,
  expectedY: number,
): { x: number; y: number; found: boolean } {
  const sx0 = Math.max(0, Math.floor(x0));
  const sy0 = Math.max(0, Math.floor(y0));
  const sx1 = Math.min(width - 1, Math.ceil(x1));
  const sy1 = Math.min(height - 1, Math.ceil(y1));

  // Sample background luminance in this quadrant (85th percentile approximation)
  const samples: number[] = [];
  for (let y = sy0; y <= sy1; y += 3) {
    for (let x = sx0; x <= sx1; x += 3) {
      samples.push(getPixelLuminance(data, width, x, y));
    }
  }
  if (samples.length < 12) return { x: expectedX, y: expectedY, found: false };
  samples.sort((a, b) => a - b);
  const bgLum = samples[Math.floor(samples.length * 0.85)];
  const darkThresh = Math.min(135, bgLum * 0.58);

  // Expected registration mark size in pixels (~10pt / 595pt ≈ 1.68% of width)
  const expectedMarkPx = Math.max(6, Math.round(width * 0.0168));
  const halfBox = Math.max(3, Math.round(expectedMarkPx * 0.5));
  const step = Math.max(2, Math.round(expectedMarkPx * 0.25));

  let bestScore = 0;
  let bestX = expectedX;
  let bestY = expectedY;

  for (let y = sy0 + halfBox; y <= sy1 - halfBox; y += step) {
    for (let x = sx0 + halfBox; x <= sx1 - halfBox; x += step) {
      let darkInside = 0;
      let totalInside = 0;
      for (let dy = -halfBox; dy <= halfBox; dy += 2) {
        for (let dx = -halfBox; dx <= halfBox; dx += 2) {
          totalInside++;
          if (getPixelLuminance(data, width, x + dx, y + dy) < darkThresh) {
            darkInside++;
          }
        }
      }
      const insideRatio = totalInside > 0 ? darkInside / totalInside : 0;
      if (insideRatio < 0.62) continue;

      // Verify clean white border ring around the square mark (rejects solid dark scan edges)
      const ring = halfBox + Math.max(3, Math.round(expectedMarkPx * 0.4));
      let brightRing = 0;
      let totalRing = 0;
      const ringPts = [
        [x - ring, y],
        [x + ring, y],
        [x, y - ring],
        [x, y + ring],
        [x - ring, y - ring],
        [x + ring, y - ring],
        [x - ring, y + ring],
        [x + ring, y + ring],
      ];
      for (const [rx, ry] of ringPts) {
        if (rx < 0 || ry < 0 || rx >= width || ry >= height) continue;
        totalRing++;
        if (getPixelLuminance(data, width, rx, ry) > bgLum * 0.78) {
          brightRing++;
        }
      }
      const ringRatio = totalRing > 0 ? brightRing / totalRing : 0;
      if (ringRatio < 0.55) continue;

      const distPenalty =
        Math.hypot(x - expectedX, y - expectedY) / Math.max(width, height);
      const score = insideRatio * 0.7 + ringRatio * 0.35 - distPenalty * 0.4;
      if (score > bestScore) {
        bestScore = score;
        bestX = x;
        bestY = y;
      }
    }
  }

  if (bestScore < 0.55) {
    return { x: expectedX, y: expectedY, found: false };
  }

  // Refine centroid around best candidate
  let sumX = 0;
  let sumY = 0;
  let count = 0;
  const r2 = Math.round(expectedMarkPx * 0.75);
  for (let y = Math.max(0, bestY - r2); y <= Math.min(height - 1, bestY + r2); y++) {
    for (let x = Math.max(0, bestX - r2); x <= Math.min(width - 1, bestX + r2); x++) {
      if (getPixelLuminance(data, width, x, y) < darkThresh) {
        sumX += x;
        sumY += y;
        count++;
      }
    }
  }
  if (count > 8) {
    return { x: sumX / count, y: sumY / count, found: true };
  }
  return { x: bestX, y: bestY, found: true };
}

function detectPageRegistrationQuad(
  imageData: ImageData,
  pageLayout: OmrPageLayoutGeometry,
): CornerQuad {
  const { width, height, data } = imageData;
  const scaleX = width / pageLayout.pageW;
  const scaleY = height / pageLayout.pageH;
  const winW = width * 0.14;
  const winH = height * 0.12;

  const expTL = { x: pageLayout.regMarks.tl.x * scaleX, y: pageLayout.regMarks.tl.y * scaleY };
  const expTR = { x: pageLayout.regMarks.tr.x * scaleX, y: pageLayout.regMarks.tr.y * scaleY };
  const expBL = { x: pageLayout.regMarks.bl.x * scaleX, y: pageLayout.regMarks.bl.y * scaleY };
  const expBR = { x: pageLayout.regMarks.br.x * scaleX, y: pageLayout.regMarks.br.y * scaleY };

  const tl = findCornerRegistrationMark(data, width, height, 0, 0, winW, winH, expTL.x, expTL.y);
  const tr = findCornerRegistrationMark(data, width, height, width - winW, 0, width, winH, expTR.x, expTR.y);
  const bl = findCornerRegistrationMark(data, width, height, 0, height - winH, winW, height, expBL.x, expBL.y);
  const br = findCornerRegistrationMark(data, width, height, width - winW, height - winH, width, height, expBR.x, expBR.y);

  const foundCount = [tl.found, tr.found, bl.found, br.found].filter(Boolean).length;
  if (foundCount >= 3) {
    // If 1 corner is missing (e.g., finger/staple), infer parallelogram 4th corner cleanly!
    const pTL = tl.found ? tl : { x: tr.x + bl.x - br.x, y: tr.y + bl.y - br.y };
    const pTR = tr.found ? tr : { x: tl.x + br.x - bl.x, y: tl.y + br.y - bl.y };
    const pBL = bl.found ? bl : { x: tl.x + br.x - tr.x, y: tl.y + br.y - tr.y };
    const pBR = br.found ? br : { x: tr.x + bl.x - tl.x, y: tr.y + bl.y - tl.y };
    return { tl: pTL, tr: pTR, bl: pBL, br: pBR, locked: true };
  }

  return { tl: expTL, tr: expTR, bl: expBL, br: expBR, locked: false };
}

function mapPdfPtToCanvasPx(
  xPt: number,
  yPt: number,
  pageLayout: OmrPageLayoutGeometry,
  quad: CornerQuad,
): { x: number; y: number } {
  const { tl, tr, bl } = pageLayout.regMarks;
  const u = (xPt - tl.x) / Math.max(1, tr.x - tl.x);
  const v = (yPt - tl.y) / Math.max(1, bl.y - tl.y);

  // Bilinear interpolation across the 4 detected registration corners handles skew, rotation & perspective
  const topX = quad.tl.x + u * (quad.tr.x - quad.tl.x);
  const topY = quad.tl.y + u * (quad.tr.y - quad.tl.y);
  const botX = quad.bl.x + u * (quad.br.x - quad.bl.x);
  const botY = quad.bl.y + u * (quad.br.y - quad.bl.y);

  return {
    x: topX + v * (botX - topX),
    y: topY + v * (botY - topY),
  };
}

/**
 * Measures how darkly a bubble interior is shaded compared to local paper brightness.
 * Ignores the bubble outline border and compensates for the printed option letter inside the circle.
 */
function measureBubbleFillRatio(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  cx: number,
  cy: number,
  rPx: number,
): number {
  // Sample local paper brightness slightly outside the bubble rim
  const outerR1 = rPx * 1.18;
  const outerR2 = rPx * 1.55;
  const bgLums: number[] = [];
  const step = Math.max(1, Math.round(rPx * 0.25));
  for (let dy = -Math.ceil(outerR2); dy <= Math.ceil(outerR2); dy += step) {
    for (let dx = -Math.ceil(outerR2); dx <= Math.ceil(outerR2); dx += step) {
      const dist = Math.hypot(dx, dy);
      if (dist < outerR1 || dist > outerR2) continue;
      const px = Math.round(cx + dx);
      const py = Math.round(cy + dy);
      if (px < 0 || py < 0 || px >= width || py >= height) continue;
      bgLums.push(getPixelLuminance(data, width, px, py));
    }
  }
  bgLums.sort((a, b) => a - b);
  const localPaperLum = bgLums.length > 4 ? bgLums[Math.floor(bgLums.length * 0.8)] : 240;
  const darkCutoff = Math.max(55, localPaperLum * 0.68);

  // Measure interior core (radius 0.72 * rPx avoids the printed circular outline!)
  const innerR = Math.max(2, rPx * 0.72);
  let darkCount = 0;
  let totalCount = 0;
  let lumDeficitSum = 0;

  for (let dy = -Math.ceil(innerR); dy <= Math.ceil(innerR); dy++) {
    for (let dx = -Math.ceil(innerR); dx <= Math.ceil(innerR); dx++) {
      if (dx * dx + dy * dy > innerR * innerR) continue;
      const px = Math.round(cx + dx);
      const py = Math.round(cy + dy);
      if (px < 0 || py < 0 || px >= width || py >= height) continue;
      totalCount++;
      const lum = getPixelLuminance(data, width, px, py);
      if (lum < darkCutoff) darkCount++;
      const deficit = Math.max(0, (localPaperLum - lum) / Math.max(40, localPaperLum));
      lumDeficitSum += deficit;
    }
  }

  if (totalCount === 0) return 0;
  const darkFraction = darkCount / totalCount;
  const meanDeficit = lumDeficitSum / totalCount;
  // Combine thresholded dark-pixel coverage + continuous ink density (smooths faint pencil vs solid pen)
  return Math.min(1, darkFraction * 0.65 + meanDeficit * 0.55);
}

async function renderInputFileToCanvases(
  bytes: Uint8Array,
  mimeType: string,
  fileName: string,
  maxPages: number,
): Promise<HTMLCanvasElement[]> {
  const isPdf =
    mimeType === 'application/pdf' ||
    fileName.toLowerCase().endsWith('.pdf') ||
    (bytes.length > 4 &&
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46);

  if (isPdf) {
    const pdfjsLib = await import('pdfjs-dist');
    const loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
    const pdf = await loadingTask.promise;
    const pageTotal = Math.min(pdf.numPages, Math.max(1, maxPages));
    const canvases: HTMLCanvasElement[] = [];

    for (let p = 1; p <= pageTotal; p++) {
      const page = await pdf.getPage(p);
      const baseVp = page.getViewport({ scale: 1 });
      const targetScale = Math.min(2.4, Math.max(1.5, 1300 / Math.max(1, baseVp.width)));
      const vp = page.getViewport({ scale: targetScale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(vp.width);
      canvas.height = Math.round(vp.height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) continue;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
      canvases.push(canvas);
    }
    await loadingTask.destroy();
    return canvases;
  }

  // Image file (JPG / PNG / WebP)
  const blob = new Blob([bytes.slice()], { type: mimeType || 'image/jpeg' });
  const imgUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Unable to decode image "${fileName}".`));
      el.src = imgUrl;
    });
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return [];
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return [canvas];
  } finally {
    URL.revokeObjectURL(imgUrl);
  }
}

export interface PaperOmrScanResult {
  readings: Record<string, OpticalQuestionReading>;
  annotatedPagePreviews: string[];
  alignmentQuality: 'locked' | 'estimated';
}

export async function scanPaperOmrFile(params: {
  bytes: Uint8Array;
  mimeType: string;
  fileName: string;
  layout: OmrSheetLayoutBlueprint;
  /** Optional fill threshold (default 0.36; lower = more sensitive for light pencil) */
  fillThreshold?: number;
}): Promise<PaperOmrScanResult> {
  const threshold = Math.max(0.22, Math.min(0.65, params.fillThreshold ?? 0.36));
  const borderlineFloor = Math.max(0.16, threshold - 0.12);

  const canvases = await renderInputFileToCanvases(
    params.bytes,
    params.mimeType,
    params.fileName,
    params.layout.totalPages,
  );
  if (canvases.length === 0) {
    throw new Error(`Could not render any pages from "${params.fileName}".`);
  }

  const readings: Record<string, OpticalQuestionReading> = {};
  const annotatedPagePreviews: string[] = [];
  let anyLocked = false;

  for (let pIdx = 0; pIdx < Math.min(canvases.length, params.layout.pages.length); pIdx++) {
    const canvas = canvases[pIdx];
    const pageLayout = params.layout.pages[pIdx];
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) continue;

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const quad = detectPageRegistrationQuad(imageData, pageLayout);
    if (quad.locked) anyLocked = true;

    const scaleX = Math.hypot(quad.tr.x - quad.tl.x, quad.tr.y - quad.tl.y) /
      Math.max(1, pageLayout.regMarks.tr.x - pageLayout.regMarks.tl.x);

    // Group bubbles by questionKey
    const byQuestion = new Map<string, OmrBubbleGeometry[]>();
    for (const b of pageLayout.bubbles) {
      const list = byQuestion.get(b.questionKey) || [];
      list.push(b);
      byQuestion.set(b.questionKey, list);
    }

    // Create annotated overlay canvas for examiner visual verification
    const previewScale = Math.min(1, 900 / Math.max(1, canvas.width));
    const overlayCanvas = document.createElement('canvas');
    overlayCanvas.width = Math.round(canvas.width * previewScale);
    overlayCanvas.height = Math.round(canvas.height * previewScale);
    const octx = overlayCanvas.getContext('2d');
    if (octx) {
      octx.drawImage(canvas, 0, 0, overlayCanvas.width, overlayCanvas.height);
      // Highlight detected 4 registration corners
      octx.strokeStyle = quad.locked ? '#10b981' : '#f59e0b';
      octx.lineWidth = 2;
      for (const corner of [quad.tl, quad.tr, quad.bl, quad.br]) {
        octx.strokeRect(
          corner.x * previewScale - 8,
          corner.y * previewScale - 8,
          16,
          16,
        );
      }
    }

    for (const [qKey, qBubbles] of byQuestion.entries()) {
      const rawMeasurements = qBubbles.map((b) => {
        const pt = mapPdfPtToCanvasPx(b.cx, b.cy, pageLayout, quad);
        const rPx = Math.max(4, b.r * scaleX);
        const fill = measureBubbleFillRatio(
          imageData.data,
          canvas.width,
          canvas.height,
          pt.x,
          pt.y,
          rPx,
        );
        return { b, pt, rPx, fill };
      });

      // Baseline noise from the lightest bubbles in this question row (compensates for printed letters)
      const sortedFills = rawMeasurements.map((m) => m.fill).sort((a, b) => a - b);
      const baseline =
        sortedFills.length >= 3
          ? sortedFills[Math.floor(sortedFills.length * 0.35)]
          : sortedFills[0] || 0;

      const bubbleReadings: OpticalBubbleReading[] = [];
      const selected: string[] = [];
      let hasBorderline = false;
      let maxAdjusted = 0;
      let secondAdjusted = 0;

      for (const m of rawMeasurements) {
        const adjusted = Math.max(0, m.fill - baseline * 0.72);
        if (adjusted > maxAdjusted) {
          secondAdjusted = maxAdjusted;
          maxAdjusted = adjusted;
        } else if (adjusted > secondAdjusted) {
          secondAdjusted = adjusted;
        }
        const isMarked = adjusted >= threshold || m.fill >= threshold + 0.14;
        const isBorderline = !isMarked && adjusted >= borderlineFloor;
        if (isMarked) selected.push(m.b.optionLabel);
        if (isBorderline) hasBorderline = true;

        bubbleReadings.push({
          optionLabel: m.b.optionLabel,
          fillRatio: Number(adjusted.toFixed(3)),
          isMarked,
          isBorderline,
        });

        // Draw visual detection ring onto preview overlay
        if (octx) {
          if (isMarked) {
            octx.strokeStyle = '#10b981';
            octx.lineWidth = 2.2;
            octx.beginPath();
            octx.arc(m.pt.x * previewScale, m.pt.y * previewScale, m.rPx * previewScale + 1.5, 0, Math.PI * 2);
            octx.stroke();
          } else if (isBorderline) {
            octx.strokeStyle = '#f59e0b';
            octx.lineWidth = 1.8;
            octx.beginPath();
            octx.arc(m.pt.x * previewScale, m.pt.y * previewScale, m.rPx * previewScale + 1.5, 0, Math.PI * 2);
            octx.stroke();
          }
        }
      }

      const multipleMarked = !params.layout.multiSelect && selected.length > 1;
      let needsReview = false;
      let reviewReason: string | undefined;

      if (multipleMarked) {
        needsReview = true;
        reviewReason = `Multiple bubbles marked (${selected.join(', ')})`;
        if (octx) {
          for (const m of rawMeasurements) {
            if (selected.includes(m.b.optionLabel)) {
              octx.strokeStyle = '#e11d48';
              octx.lineWidth = 2.4;
              octx.beginPath();
              octx.arc(m.pt.x * previewScale, m.pt.y * previewScale, m.rPx * previewScale + 2, 0, Math.PI * 2);
              octx.stroke();
            }
          }
        }
      } else if (hasBorderline && selected.length === 0) {
        needsReview = true;
        reviewReason = 'Faint / partially filled bubble detected';
      } else if (!params.layout.multiSelect && selected.length === 1 && maxAdjusted - secondAdjusted < 0.09) {
        needsReview = true;
        reviewReason = 'Low contrast separation between bubbles';
      }

      // Compute confidence 0..100
      let confidence = 98;
      if (multipleMarked) {
        confidence = 52;
      } else if (selected.length === 0) {
        confidence = hasBorderline ? 64 : 96;
      } else {
        const margin = Math.max(0, maxAdjusted - secondAdjusted);
        confidence = Math.round(Math.min(99, Math.max(58, 72 + margin * 90)));
      }
      if (!quad.locked) confidence = Math.max(45, confidence - 8);

      readings[qKey] = {
        questionKey: qKey,
        pageNumber: pageLayout.pageNumber,
        selected: Array.from(new Set(selected)).sort(),
        bubbles: bubbleReadings,
        confidence,
        multipleMarked,
        needsReview,
        reviewReason,
      };
    }

    annotatedPagePreviews.push(overlayCanvas.toDataURL('image/jpeg', 0.78));
  }

  return {
    readings,
    annotatedPagePreviews,
    alignmentQuality: anyLocked ? 'locked' : 'estimated',
  };
}

// ---------------------------------------------------------------------------
// Unified Scoring Engine (Digital PDF + Paper Scan + Online Exam)
// ---------------------------------------------------------------------------

export function scoreRowsWithPolicy(params: {
  questionKeys: string[];
  answerMap: Record<string, string[]>;
  selectionsByQuestion: Record<string, string[]>;
  opticalReadings?: Record<string, OpticalQuestionReading>;
  marksPerCorrect: number;
  negativeMarks: number;
  partialMarking: boolean;
  multipleMarkPolicy: MultipleMarkPolicy;
  multiSelect: boolean;
  overriddenQuestions?: Set<string>;
}): {
  rows: UniversalOmrQuestionRow[];
  correct: number;
  wrong: number;
  partial: number;
  unattempted: number;
  multipleMarkedCount: number;
  needsReviewCount: number;
  averageConfidence: number;
  positiveMarks: number;
  negativeDeduction: number;
  finalScore: number;
  maxScore: number;
  percentage: number;
} {
  const rows: UniversalOmrQuestionRow[] = [];
  let correct = 0;
  let wrong = 0;
  let partial = 0;
  let unattempted = 0;
  let multipleMarkedCount = 0;
  let needsReviewCount = 0;
  let confidenceSum = 0;
  let positiveMarks = 0;
  let negativeDeduction = 0;

  for (const qKey of params.questionKeys) {
    const expected = Array.from(new Set((params.answerMap[qKey] || []).map(normalizeChoiceToken))).sort();
    const selected = Array.from(new Set((params.selectionsByQuestion[qKey] || []).map(normalizeChoiceToken))).sort();
    const opt = params.opticalReadings?.[qKey];
    const overridden = Boolean(params.overriddenQuestions?.has(qKey));
    const multipleMarked = !params.multiSelect && selected.length > 1;
    const confidence = overridden ? 100 : (opt?.confidence ?? 100);
    const needsReview = overridden ? false : Boolean(opt?.needsReview || (multipleMarked && params.multipleMarkPolicy === 'review'));
    const reviewReason = overridden
      ? undefined
      : opt?.reviewReason || (multipleMarked ? `Multiple bubbles marked (${selected.join(', ')})` : undefined);

    if (multipleMarked) multipleMarkedCount++;
    if (needsReview) needsReviewCount++;
    confidenceSum += confidence;

    let status: OmrQuestionEvalRow['status'] = 'unattempted';
    let marksAwarded = 0;
    let partialCredit = false;

    if (selected.length === 0) {
      unattempted++;
      status = 'unattempted';
      marksAwarded = 0;
    } else if (multipleMarked) {
      wrong++;
      status = 'wrong';
      if (params.multipleMarkPolicy === 'negative') {
        marksAwarded = -params.negativeMarks;
        negativeDeduction += params.negativeMarks;
      } else {
        // 'invalid' or 'review' awards 0 marks by default until overridden
        marksAwarded = 0;
      }
    } else if (
      selected.length === expected.length &&
      selected.every((v, idx) => v === expected[idx])
    ) {
      correct++;
      status = 'correct';
      marksAwarded = params.marksPerCorrect;
      positiveMarks += params.marksPerCorrect;
    } else if (
      params.partialMarking &&
      expected.length > 1 &&
      selected.every((v) => expected.includes(v))
    ) {
      // Partial marking: candidate selected a strict subset of correct answers with zero wrong choices
      partial++;
      partialCredit = true;
      status = 'correct';
      const frac = selected.length / expected.length;
      marksAwarded = Number((params.marksPerCorrect * frac).toFixed(2));
      positiveMarks += marksAwarded;
    } else {
      wrong++;
      status = 'wrong';
      marksAwarded = -params.negativeMarks;
      negativeDeduction += params.negativeMarks;
    }

    rows.push({
      questionKey: qKey,
      expected,
      selected,
      status,
      marksAwarded: Number(marksAwarded.toFixed(2)),
      confidence,
      multipleMarked,
      needsReview,
      reviewReason,
      overridden,
      partialCredit,
      bubbles: opt?.bubbles,
    });
  }

  const totalQuestions = params.questionKeys.length;
  const maxScore = Number((totalQuestions * params.marksPerCorrect).toFixed(2));
  const finalScore = Number((positiveMarks - negativeDeduction).toFixed(2));
  const percentage = maxScore > 0 ? Number(((finalScore / maxScore) * 100).toFixed(2)) : 0;
  const averageConfidence =
    totalQuestions > 0 ? Math.round(confidenceSum / totalQuestions) : 100;

  return {
    rows,
    correct,
    wrong,
    partial,
    unattempted,
    multipleMarkedCount,
    needsReviewCount,
    averageConfidence,
    positiveMarks: Number(positiveMarks.toFixed(2)),
    negativeDeduction: Number(negativeDeduction.toFixed(2)),
    finalScore,
    maxScore,
    percentage,
  };
}

function sortQuestionKeys(keys: string[]): string[] {
  return [...keys].sort((a, b) => {
    const na = parseInt(a.replace(/\D+/g, ''), 10);
    const nb = parseInt(b.replace(/\D+/g, ''), 10);
    if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return na - nb;
    return a.localeCompare(b);
  });
}

/**
 * Universal Auto-Detecting File Evaluator:
 * - If PDF contains filled AcroForm OMR bubbles -> Mode 1 Digital OMR (100% exact)
 * - Otherwise (image JPG/PNG/WebP OR scanned image-only PDF) -> Mode 2 Paper OMR Optical Scanner!
 * Works with EITHER an embedded hidden answer key OR a teacher-supplied external answer key.
 */
export async function evaluateUniversalFile(params: {
  bytes: Uint8Array;
  mimeType: string;
  fileName: string;
  evaluatorPassword?: string;
  externalAnswerKey?: {
    answers: Record<string, string[]>;
    marksPerCorrect: number;
    negativeMarks: number;
    partialMarking: boolean;
    multipleMarkPolicy: MultipleMarkPolicy;
    setCode?: string;
  };
  layout?: OmrSheetLayoutBlueprint;
  fillThreshold?: number;
  forcePaperScan?: boolean;
}): Promise<UniversalOmrSubmission> {
  const isPdf =
    params.mimeType === 'application/pdf' ||
    params.fileName.toLowerCase().endsWith('.pdf') ||
    (params.bytes.length > 4 &&
      params.bytes[0] === 0x25 &&
      params.bytes[1] === 0x50 &&
      params.bytes[2] === 0x44 &&
      params.bytes[3] === 0x46);

  // Try Mode 1 Digital AcroForm OMR first when input is a PDF (unless forcePaperScan is requested)
  if (isPdf && !params.forcePaperScan) {
    try {
      const doc = await PDFDocument.load(params.bytes, { ignoreEncryption: true, updateMetadata: false });
      const form = doc.getForm();
      const fields = form.getFields();
      const candidateValues: Record<string, string | boolean> = {};
      let rawEnvelope = '';
      let candidateName = '';
      let rollNumber = '';
      let setCode = '';
      let hasAnyBubbleField = false;

      for (const field of fields) {
        const name = field.getName();
        if (field instanceof PDFTextField) {
          const txt = (field.getText() || '').trim();
          if (name === DOCFLOW_OMR_ANSWER_KEY_FIELD) {
            rawEnvelope = txt;
          } else if (name === 'Candidate_Name' || /^name$/i.test(name)) {
            candidateName = txt;
          } else if (name === 'Roll_ID_Number' || /roll|reg|id/i.test(name)) {
            if (!rollNumber) rollNumber = txt;
          } else if (name === 'Paper_Set_Code' || /set/i.test(name)) {
            if (!setCode) setCode = txt;
          } else if (txt) {
            candidateValues[name] = txt;
          }
        } else if (field instanceof PDFRadioGroup) {
          hasAnyBubbleField = true;
          const sel = field.getSelected();
          if (sel) candidateValues[name] = sel;
        } else if (field instanceof PDFCheckBox) {
          hasAnyBubbleField = true;
          candidateValues[name] = field.isChecked();
        }
      }

      if (hasAnyBubbleField) {
        // Case 1A: PDF has an embedded hidden answer key AND no override external key forced
        if (rawEnvelope && !params.externalAnswerKey) {
          const baseReport: OmrEvaluationReport = await evaluateOmrCandidateValues({
            candidateValues,
            rawEnvelope,
            evaluatorPassword: params.evaluatorPassword,
            candidateName: candidateName || undefined,
            rollNumber: rollNumber || undefined,
            fileName: params.fileName,
          });
          return {
            id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            mode: 'digital-pdf',
            fileName: params.fileName,
            candidateName: baseReport.candidateName || params.fileName.replace(/\.[^.]+$/, ''),
            rollNumber: baseReport.rollNumber || '',
            setCode: setCode || 'A',
            evaluatedAt: Date.now(),
            totalQuestions: baseReport.totalQuestions,
            attempted: baseReport.attempted,
            correct: baseReport.correct,
            wrong: baseReport.wrong,
            partial: 0,
            unattempted: baseReport.unattempted,
            multipleMarkedCount: 0,
            needsReviewCount: 0,
            averageConfidence: 100,
            marksPerCorrect: baseReport.marksPerCorrect,
            negativeMarks: baseReport.negativeMarks,
            partialMarking: false,
            multipleMarkPolicy: 'invalid',
            positiveMarks: baseReport.positiveMarks,
            negativeDeduction: baseReport.negativeDeduction,
            finalScore: baseReport.finalScore,
            maxScore: baseReport.maxScore,
            percentage: baseReport.percentage,
            rows: baseReport.rows.map((r) => ({
              ...r,
              confidence: 100,
              multipleMarked: false,
              needsReview: false,
            })),
            auditLog: [],
          };
        }

        // Case 1B: Digital OMR PDF graded against Teacher's External Answer Key
        if (params.externalAnswerKey && Object.keys(params.externalAnswerKey.answers).length > 0) {
          const answerMap = params.externalAnswerKey.answers;
          const questionKeys = sortQuestionKeys(Object.keys(answerMap));
          const selectionsByQuestion: Record<string, string[]> = {};

          for (const qKey of questionKeys) {
            const qNum = qKey.replace(/^Q/i, '');
            const selected: string[] = [];
            // Radio direct match
            const directVal = candidateValues[qKey] ?? candidateValues[`OMR_${qKey}`] ?? candidateValues[`Q${qNum}`];
            if (typeof directVal === 'string' && directVal.trim() && directVal.toLowerCase() !== 'off') {
              selected.push(normalizeChoiceToken(directVal));
            }
            // Checkbox multi-select match
            for (const [fn, val] of Object.entries(candidateValues)) {
              if (val !== true) continue;
              const m = fn.match(new RegExp(`^(?:omr_)?q(?:uestion)?_?0*${qNum}_(?:opt_)?([A-Za-z0-9]+)$`, 'i'));
              if (m) selected.push(normalizeChoiceToken(m[1]));
            }
            selectionsByQuestion[qKey] = Array.from(new Set(selected)).sort();
          }

          const scored = scoreRowsWithPolicy({
            questionKeys,
            answerMap,
            selectionsByQuestion,
            marksPerCorrect: params.externalAnswerKey.marksPerCorrect,
            negativeMarks: params.externalAnswerKey.negativeMarks,
            partialMarking: params.externalAnswerKey.partialMarking,
            multipleMarkPolicy: params.externalAnswerKey.multipleMarkPolicy,
            multiSelect: Boolean(params.layout?.multiSelect),
          });

          return {
            id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            mode: 'digital-pdf',
            fileName: params.fileName,
            candidateName: candidateName || params.fileName.replace(/\.[^.]+$/, ''),
            rollNumber: rollNumber || '',
            setCode: setCode || params.externalAnswerKey.setCode || 'A',
            evaluatedAt: Date.now(),
            totalQuestions: questionKeys.length,
            attempted: scored.correct + scored.partial + scored.wrong,
            ...scored,
            marksPerCorrect: params.externalAnswerKey.marksPerCorrect,
            negativeMarks: params.externalAnswerKey.negativeMarks,
            partialMarking: params.externalAnswerKey.partialMarking,
            multipleMarkPolicy: params.externalAnswerKey.multipleMarkPolicy,
            auditLog: [],
          };
        }
      }
    } catch {
      // Fall through to Mode 2 Optical Paper Scan if PDF has no AcroForm or is image-only
    }
  }

  // Mode 2: Paper OMR Optical Recognition (scanned PDF or mobile camera photo JPG/PNG)
  if (!params.externalAnswerKey || Object.keys(params.externalAnswerKey.answers).length === 0) {
    throw new Error(
      `"${params.fileName}" is a scanned paper sheet (no embedded digital answer key). Select or enter an Answer Key first to optically grade paper OMR sheets.`,
    );
  }
  if (!params.layout) {
    throw new Error('Sheet layout configuration is required for Paper OMR optical scanning.');
  }

  const scan = await scanPaperOmrFile({
    bytes: params.bytes,
    mimeType: params.mimeType,
    fileName: params.fileName,
    layout: params.layout,
    fillThreshold: params.fillThreshold,
  });

  const answerMap = params.externalAnswerKey.answers;
  const questionKeys = sortQuestionKeys(Object.keys(answerMap));
  const selectionsByQuestion: Record<string, string[]> = {};
  for (const qKey of questionKeys) {
    selectionsByQuestion[qKey] = scan.readings[qKey]?.selected || [];
  }

  const scored = scoreRowsWithPolicy({
    questionKeys,
    answerMap,
    selectionsByQuestion,
    opticalReadings: scan.readings,
    marksPerCorrect: params.externalAnswerKey.marksPerCorrect,
    negativeMarks: params.externalAnswerKey.negativeMarks,
    partialMarking: params.externalAnswerKey.partialMarking,
    multipleMarkPolicy: params.externalAnswerKey.multipleMarkPolicy,
    multiSelect: params.layout.multiSelect,
  });

  return {
    id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    mode: 'paper-scan',
    fileName: params.fileName,
    candidateName: params.fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
    rollNumber: '',
    setCode: params.externalAnswerKey.setCode || 'A',
    evaluatedAt: Date.now(),
    totalQuestions: questionKeys.length,
    attempted: scored.correct + scored.partial + scored.wrong,
    ...scored,
    marksPerCorrect: params.externalAnswerKey.marksPerCorrect,
    negativeMarks: params.externalAnswerKey.negativeMarks,
    partialMarking: params.externalAnswerKey.partialMarking,
    multipleMarkPolicy: params.externalAnswerKey.multipleMarkPolicy,
    auditLog: [],
    annotatedPagePreviews: scan.annotatedPagePreviews,
    alignmentQuality: scan.alignmentQuality,
  };
}

/**
 * Mode 3 Online Examination submission grader (feeds directly into the same Universal Engine).
 */
export function evaluateOnlineExamSubmission(params: {
  candidateName: string;
  rollNumber: string;
  setCode: string;
  examTitle: string;
  selectionsByQuestion: Record<string, string[]>;
  answerMap: Record<string, string[]>;
  marksPerCorrect: number;
  negativeMarks: number;
  partialMarking: boolean;
  multiSelect: boolean;
}): UniversalOmrSubmission {
  const questionKeys = sortQuestionKeys(Object.keys(params.answerMap));
  const scored = scoreRowsWithPolicy({
    questionKeys,
    answerMap: params.answerMap,
    selectionsByQuestion: params.selectionsByQuestion,
    marksPerCorrect: params.marksPerCorrect,
    negativeMarks: params.negativeMarks,
    partialMarking: params.partialMarking,
    multipleMarkPolicy: 'invalid',
    multiSelect: params.multiSelect,
  });

  return {
    id: `online_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    mode: 'online-exam',
    fileName: `${params.examTitle || 'Online Exam'} (Browser)`,
    candidateName: params.candidateName.trim() || 'Online Candidate',
    rollNumber: params.rollNumber.trim(),
    setCode: params.setCode || 'A',
    evaluatedAt: Date.now(),
    totalQuestions: questionKeys.length,
    attempted: scored.correct + scored.partial + scored.wrong,
    ...scored,
    marksPerCorrect: params.marksPerCorrect,
    negativeMarks: params.negativeMarks,
    partialMarking: params.partialMarking,
    multipleMarkPolicy: 'invalid',
    auditLog: [],
  };
}

/**
 * Applies a human examiner override to one question in a submission, recalculates score,
 * and appends an immutable entry to the submission's auditLog.
 */
export function applyHumanReviewOverride(
  submission: UniversalOmrSubmission,
  questionKey: string,
  newSelected: string[],
  reason = 'Manual examiner review override',
): UniversalOmrSubmission {
  const answerMap: Record<string, string[]> = {};
  const selectionsByQuestion: Record<string, string[]> = {};
  const opticalReadings: Record<string, OpticalQuestionReading> = {};
  const overriddenQuestions = new Set<string>();
  let previousSelected: string[] = [];

  for (const row of submission.rows) {
    answerMap[row.questionKey] = row.expected;
    if (row.overridden) overriddenQuestions.add(row.questionKey);
    if (row.questionKey === questionKey) {
      previousSelected = row.selected;
      selectionsByQuestion[row.questionKey] = Array.from(
        new Set(newSelected.map(normalizeChoiceToken).filter(Boolean)),
      ).sort();
      overriddenQuestions.add(questionKey);
    } else {
      selectionsByQuestion[row.questionKey] = row.selected;
    }
    opticalReadings[row.questionKey] = {
      questionKey: row.questionKey,
      pageNumber: 1,
      selected: selectionsByQuestion[row.questionKey],
      bubbles: row.bubbles || [],
      confidence: row.confidence,
      multipleMarked: row.multipleMarked,
      needsReview: row.needsReview,
      reviewReason: row.reviewReason,
    };
  }

  const questionKeys = submission.rows.map((r) => r.questionKey);
  const scored = scoreRowsWithPolicy({
    questionKeys,
    answerMap,
    selectionsByQuestion,
    opticalReadings,
    marksPerCorrect: submission.marksPerCorrect,
    negativeMarks: submission.negativeMarks,
    partialMarking: submission.partialMarking,
    multipleMarkPolicy: submission.multipleMarkPolicy,
    multiSelect: submission.partialMarking,
    overriddenQuestions,
  });

  const auditEntry: OmrCorrectionAuditEntry = {
    timestamp: new Date().toISOString(),
    questionKey,
    previousSelected,
    newSelected: selectionsByQuestion[questionKey],
    reason,
  };

  return {
    ...submission,
    attempted: scored.correct + scored.partial + scored.wrong,
    ...scored,
    auditLog: [...submission.auditLog, auditEntry],
  };
}

// ---------------------------------------------------------------------------
// Batch Rank List & Question-Wise Difficulty / Item Analysis
// ---------------------------------------------------------------------------

export function computeExamAnalytics(
  submissions: UniversalOmrSubmission[],
  passThresholdPct = 40,
): UniversalExamAnalytics {
  if (submissions.length === 0) {
    return {
      totalCandidates: 0,
      meanScore: 0,
      medianScore: 0,
      highestScore: 0,
      lowestScore: 0,
      maxPossibleScore: 0,
      averagePercentage: 0,
      passCount: 0,
      passRate: 0,
      totalReviewFlags: 0,
      rankedSubmissions: [],
      questionMetrics: [],
    };
  }

  // Sort for Rank List: higher score -> more correct -> fewer wrong -> name
  const sorted = [...submissions].sort((a, b) => {
    if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore;
    if (b.correct !== a.correct) return b.correct - a.correct;
    if (a.wrong !== b.wrong) return a.wrong - b.wrong;
    return a.candidateName.localeCompare(b.candidateName);
  });

  const n = sorted.length;
  const rankedSubmissions = sorted.map((sub, idx) => {
    // Competition ranking (1, 1, 3...) when scores tie
    let rank = idx + 1;
    if (idx > 0 && sorted[idx - 1].finalScore === sub.finalScore) {
      let k = idx - 1;
      while (k > 0 && sorted[k - 1].finalScore === sub.finalScore) k--;
      rank = k + 1;
    }
    const belowOrEqual = sorted.filter((s) => s.finalScore <= sub.finalScore).length;
    const percentile = Number(((belowOrEqual / n) * 100).toFixed(1));
    return { ...sub, rank, percentile };
  });

  const scores = rankedSubmissions.map((s) => s.finalScore);
  const meanScore = Number((scores.reduce((a, b) => a + b, 0) / n).toFixed(2));
  const mid = Math.floor(n / 2);
  const medianScore =
    n % 2 === 1
      ? scores[mid]
      : Number(((scores[mid - 1] + scores[mid]) / 2).toFixed(2));
  const highestScore = scores[0];
  const lowestScore = scores[n - 1];
  const maxPossibleScore = Math.max(...rankedSubmissions.map((s) => s.maxScore));
  const averagePercentage = Number(
    (rankedSubmissions.reduce((a, s) => a + s.percentage, 0) / n).toFixed(1),
  );
  const passCount = rankedSubmissions.filter((s) => s.percentage >= passThresholdPct).length;
  const passRate = Number(((passCount / n) * 100).toFixed(1));
  const totalReviewFlags = rankedSubmissions.reduce((a, s) => a + s.needsReviewCount, 0);

  // Question-wise difficulty & distractor analysis
  const metricMap = new Map<string, QuestionDifficultyMetric>();
  for (const sub of rankedSubmissions) {
    for (const row of sub.rows) {
      let m = metricMap.get(row.questionKey);
      if (!m) {
        m = {
          questionKey: row.questionKey,
          expected: row.expected,
          totalResponses: 0,
          correctCount: 0,
          wrongCount: 0,
          partialCount: 0,
          blankCount: 0,
          multipleMarkedCount: 0,
          correctRate: 0,
          difficulty: 'Moderate',
          optionCounts: {},
        };
        metricMap.set(row.questionKey, m);
      }
      m.totalResponses++;
      if (row.partialCredit) {
        m.partialCount++;
      } else if (row.status === 'correct') {
        m.correctCount++;
      } else if (row.status === 'wrong') {
        m.wrongCount++;
      } else {
        m.blankCount++;
      }
      if (row.multipleMarked) m.multipleMarkedCount++;
      for (const opt of row.selected) {
        m.optionCounts[opt] = (m.optionCounts[opt] || 0) + 1;
      }
    }
  }

  const questionMetrics = sortQuestionKeys(Array.from(metricMap.keys())).map((qKey) => {
    const m = metricMap.get(qKey)!;
    const rate =
      m.totalResponses > 0
        ? Number((((m.correctCount + m.partialCount * 0.5) / m.totalResponses) * 100).toFixed(1))
        : 0;
    const difficulty: QuestionDifficultyMetric['difficulty'] =
      rate >= 75 ? 'Easy' : rate >= 40 ? 'Moderate' : 'Hard';
    return { ...m, correctRate: rate, difficulty };
  });

  return {
    totalCandidates: n,
    meanScore,
    medianScore,
    highestScore,
    lowestScore,
    maxPossibleScore,
    averagePercentage,
    passCount,
    passRate,
    totalReviewFlags,
    rankedSubmissions,
    questionMetrics,
  };
}

// ---------------------------------------------------------------------------
// Export Rank List, Difficulty Analytics & Audit Trail to CSV and Excel (.xlsx)
// ---------------------------------------------------------------------------

export function exportUniversalRankListToCsv(analytics: UniversalExamAnalytics): string {
  const header = [
    'Rank',
    'Candidate Name',
    'Roll / ID',
    'Set',
    'Mode',
    'Score',
    'Max Score',
    'Percentage (%)',
    'Percentile',
    'Correct',
    'Partial',
    'Wrong',
    'Unattempted',
    'Multiple Marked',
    'Needs Review',
    'Confidence (%)',
    'File Name',
  ];
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [header.map(esc).join(',')];
  for (const s of analytics.rankedSubmissions) {
    lines.push(
      [
        s.rank ?? '',
        s.candidateName,
        s.rollNumber,
        s.setCode,
        s.mode,
        s.finalScore,
        s.maxScore,
        s.percentage,
        s.percentile ?? '',
        s.correct,
        s.partial,
        s.wrong,
        s.unattempted,
        s.multipleMarkedCount,
        s.needsReviewCount,
        s.averageConfidence,
        s.fileName,
      ]
        .map(esc)
        .join(','),
    );
  }
  return lines.join('\n');
}

export function downloadUniversalAnalyticsExcel(
  analytics: UniversalExamAnalytics,
  examTitle = '123PDFWORLD_OMR_Results',
): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Rank List
  const rankRows = analytics.rankedSubmissions.map((s) => ({
    Rank: s.rank ?? '',
    'Candidate Name': s.candidateName,
    'Roll / ID': s.rollNumber,
    Set: s.setCode,
    Mode: s.mode,
    'Final Score': s.finalScore,
    'Max Score': s.maxScore,
    'Percentage (%)': s.percentage,
    Percentile: s.percentile ?? '',
    Correct: s.correct,
    Partial: s.partial,
    Wrong: s.wrong,
    Unattempted: s.unattempted,
    'Multiple Marked': s.multipleMarkedCount,
    'Review Flags': s.needsReviewCount,
    'Confidence (%)': s.averageConfidence,
    'Source File': s.fileName,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rankRows), 'Rank List');

  // Sheet 2: Question-Wise Difficulty Analysis
  const qRows = analytics.questionMetrics.map((m) => ({
    Question: m.questionKey,
    'Correct Key': m.expected.join('+'),
    Difficulty: m.difficulty,
    'Correct (%)': m.correctRate,
    Correct: m.correctCount,
    Partial: m.partialCount,
    Wrong: m.wrongCount,
    Blank: m.blankCount,
    'Multi-Marked': m.multipleMarkedCount,
    'Option Breakdown': Object.entries(m.optionCounts)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}:${v}`)
      .join(' | '),
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(qRows), 'Question Analytics');

  // Sheet 3: Audit Trail (Human Overrides)
  const auditRows: Array<Record<string, unknown>> = [];
  for (const s of analytics.rankedSubmissions) {
    for (const a of s.auditLog) {
      auditRows.push({
        Timestamp: a.timestamp,
        Candidate: s.candidateName,
        'Roll / ID': s.rollNumber,
        Question: a.questionKey,
        'Previous Selection': a.previousSelected.join('+') || 'Blank',
        'Override Selection': a.newSelected.join('+') || 'Blank',
        Reason: a.reason,
      });
    }
  }
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      auditRows.length > 0
        ? auditRows
        : [{ Status: 'No manual examiner overrides were needed.' }],
    ),
    'Audit Trail',
  );

  const safeName = examTitle.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 60) || 'omr_results';
  XLSX.writeFile(wb, `${safeName}_Analytics.xlsx`);
}

export { parseQuickAnswerKeyText };
