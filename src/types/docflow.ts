export type SourceType = 'upload' | 'url' | 'scan' | 'merged' | 'split' | 'compressed';

export type SyncState = 'synced' | 'pending' | 'local-only' | 'syncing' | 'error';

export type ReadingTint = 'paper' | 'sepia' | 'night';

export type EditorTool =
  | 'select'
  | 'editText'
  | 'translate'
  | 'addText'
  | 'whiteout'
  | 'redact'
  | 'highlight'
  | 'note'
  | 'draw'
  | 'shape'
  | 'stamp'
  | 'image'
  | 'signature';

export type AnnotationKind =
  | 'text'
  | 'editText'
  | 'whiteout'
  | 'highlight'
  | 'note'
  | 'draw'
  | 'shape'
  | 'stamp'
  | 'image'
  | 'signature';

export type ShapeType = 'box' | 'line' | 'check' | 'cross';
export type StampLabel = 'APPROVED' | 'CONFIDENTIAL' | 'DRAFT' | 'SIGNED';

export interface Point2D {
  x: number; // normalized 0..1 of page width
  y: number; // normalized 0..1 of page height
}

export interface PdfAnnotation {
  id: string;
  docId: string;
  pageNumber: number; // 1-indexed
  kind: AnnotationKind;
  // All geometric coordinates normalized 0..1 relative to PDF page dimensions
  x: number;
  y: number;
  width: number;
  height: number;
  text?: string;
  fontFamily?: 'Helvetica' | 'Times' | 'Courier';
  fontSize?: number; // in PDF points (at 100% zoom)
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  color?: string;
  bgColor?: string;
  shapeType?: ShapeType;
  stampLabel?: StampLabel;
  points?: Point2D[];
  imageDataUrl?: string;
  // Optional in-place Sejda editing metadata (kept local/IDB; reconstructed on cloud reload)
  sourceRegionId?: string;
  origText?: string;
  origX?: number;
  origY?: number;
  origWidth?: number;
  origHeight?: number;
  baselineY?: number;
  maxWidth?: number;
  charEnds?: number[];
  cssFont?: string;
  origFontFamily?: 'Helvetica' | 'Times' | 'Courier';
  origFontSize?: number;
  origBold?: boolean;
  origItalic?: boolean;
  origUnderline?: boolean;
  origColor?: string;
  updatedAtMs: number;
}

export interface DetectedTextRegion {
  id: string;
  pageNumber: number;
  text: string;
  x: number; // 0..1 tight left
  y: number; // 0..1 tight top
  width: number; // 0..1 tight width
  height: number; // 0..1 tight height
  baselineY: number; // 0..1 exact PDF baseline
  maxWidth: number; // 0..1 max available width before next text run or page margin
  charEnds?: number[]; // length text.length + 1 normalized X edges for differential editing
  cssFont?: string; // resolved CSS font stack matching PDF font
  hasExactColor?: boolean; // true when extracted directly from PDF operator list
  fontSizePt: number;
  colorHex: string;
  bgHex: string;
  fontFamily: 'Helvetica' | 'Times' | 'Courier';
  bold: boolean;
  italic: boolean;
  underline?: boolean;
}

export interface DetectedImageRegion {
  id: string;
  pageNumber: number;
  x: number; // 0..1 left
  y: number; // 0..1 top
  width: number; // 0..1 width
  height: number; // 0..1 height
  bgHex: string; // sampled surrounding background color for seamless replace/delete
  kind?: 'image' | 'signature'; // distinguishes handwritten/vector signatures while sharing all image features
}

export interface DocFlowFolder {
  id: string;
  name: string;
  color: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export type PlatformOrigin = 'web' | 'android';

export interface ConnectedDevice {
  id: string;
  ownerId: string;
  platform: PlatformOrigin;
  deviceName: string;
  email: string;
  appVersion?: string;
  lastActiveAtMs: number;
  createdAtMs: number;
}

export interface DocFlowDocument {
  id: string;
  title: string;
  folderId: string;
  starred: boolean;
  pageCount: number;
  fileSize: number;
  ocrText: string;
  summary: string;
  sourceType: SourceType;
  lastPlatform?: PlatformOrigin;
  thumbnailDataUrl?: string;
  driveFileId?: string;
  driveWebViewLink?: string;
  hasCloudBlob: boolean;
  chunkCount: number;
  cachedOffline: boolean;
  syncState: SyncState;
  createdAtMs: number;
  updatedAtMs: number;
}

export type WorkspaceSection =
  | 'library'
  | 'viewer'
  | 'scanner'
  | 'organizer'
  | 'tools'
  | 'exam'
  | 'ai-studio'
  | 'downloads';

export type CompressionPreset = 'extreme' | 'recommended' | 'high';
export type ScanFilter = 'original' | 'flat' | 'color' | 'bw';

export interface LayoutBlock {
  type: 'heading' | 'paragraph' | 'table' | 'image_region' | 'callout';
  xPct: number;
  yPct: number;
  widthPct: number;
  heightPct: number;
  columnIndex?: number;
  text?: string;
  fontFamily?: 'Helvetica' | 'Times' | 'Courier';
  fontSizePt?: number;
  bold?: boolean;
  italic?: boolean;
  colorHex?: string;
  bgColorHex?: string;
  align?: 'left' | 'center' | 'right';
  caption?: string;
  headerBgHex?: string;
  rows?: string[][];
}

export interface LayoutPage {
  pageNumber: number;
  backgroundColor?: string;
  columnCount?: number;
  widthPt: number;
  heightPt: number;
  pageCanvasDataUrl: string;
  blocks: LayoutBlock[];
}
