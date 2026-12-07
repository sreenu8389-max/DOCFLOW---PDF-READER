import { clearDriveAccessToken } from './firebase';
import type {
  ConnectedDevice,
  DocFlowDocument,
  DocFlowFolder,
  PdfAnnotation,
} from '../types/docflow';

export const DOCFLOW_DRIVE_FOLDER_NAME = 'DocFlow';
export const DOCFLOW_WORKSPACE_INDEX_FILE = 'docflow-workspace.json';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

export class DriveAuthError extends Error {
  constructor(message = 'Google Drive session expired. Please sign in with Google again.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

export interface DriveFileMeta {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
  appProperties?: Record<string, string>;
}

export interface DriveWorkspacePayload {
  version: number;
  updatedAtMs: number;
  folders: DocFlowFolder[];
  documents: Array<
    Omit<DocFlowDocument, 'thumbnailDataUrl' | 'cachedOffline' | 'syncState'>
  >;
  annotationsByDoc: Record<string, PdfAnnotation[]>;
  devices: ConnectedDevice[];
}

// In-memory folder & index ID cache cleared on sign-out / auth errors
let cachedFolderId: string | null = null;
let cachedWorkspaceFileId: string | null = null;

export function resetDriveSessionCache(): void {
  cachedFolderId = null;
  cachedWorkspaceFileId = null;
}

export function getCachedWorkspaceFileId(): string | null {
  return cachedWorkspaceFileId;
}

export function getCachedDocFlowFolderId(): string | null {
  return cachedFolderId;
}

export function getDriveFolderUrl(folderId: string | null): string | null {
  return folderId ? `https://drive.google.com/drive/folders/${encodeURIComponent(folderId)}` : null;
}

function escapeDriveQueryValue(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function sanitizePdfFilename(title: string): string {
  const cleaned = (title || 'Untitled')
    .replace(/[\\/:*?"<>|]/g, '_')
    .trim()
    .slice(0, 180);
  const base = cleaned || 'Untitled';
  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
}

async function driveFetch(
  url: string,
  accessToken: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${accessToken}`);
  const resp = await fetch(url, { ...init, headers });
  if (resp.status === 401) {
    clearDriveAccessToken();
    resetDriveSessionCache();
    throw new DriveAuthError();
  }
  return resp;
}

async function assertOk(resp: Response, context: string): Promise<void> {
  if (resp.ok) return;
  let detail = '';
  try {
    const json = (await resp.json()) as { error?: { message?: string } };
    detail = json?.error?.message || '';
  } catch {
    detail = await resp.text().catch(() => '');
  }
  if (resp.status === 403 && detail.toLowerCase().includes('insufficient')) {
    clearDriveAccessToken();
    resetDriveSessionCache();
    throw new DriveAuthError('Google Drive permission is required. Please sign in with Google again.');
  }
  throw new Error(`${context} failed (${resp.status})${detail ? `: ${detail}` : ''}`);
}

/**
 * Finds or creates the dedicated "DocFlow" folder in the user's Google Drive.
 */
export async function ensureDocFlowFolder(accessToken: string): Promise<string> {
  if (cachedFolderId) return cachedFolderId;

  const q = `name='${escapeDriveQueryValue(DOCFLOW_DRIVE_FOLDER_NAME)}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const listUrl = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}&fields=${encodeURIComponent(
    'files(id,name)',
  )}&spaces=drive&pageSize=10`;
  const listResp = await driveFetch(listUrl, accessToken);
  await assertOk(listResp, 'Lookup DocFlow folder in Google Drive');
  const listData = (await listResp.json()) as { files?: Array<{ id: string; name: string }> };

  if (listData.files && listData.files.length > 0) {
    cachedFolderId = listData.files[0].id;
    return cachedFolderId;
  }

  const createResp = await driveFetch(`${DRIVE_API_BASE}/files?fields=id,name`, accessToken, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: DOCFLOW_DRIVE_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  await assertOk(createResp, 'Create DocFlow folder in Google Drive');
  const created = (await createResp.json()) as { id: string };
  cachedFolderId = created.id;
  return cachedFolderId;
}

/**
 * Lists all non-trashed files inside the user's DocFlow folder on Google Drive.
 */
export async function listDocFlowDriveFiles(
  accessToken: string,
  folderId: string,
): Promise<{ pdfFiles: DriveFileMeta[]; workspaceFile: DriveFileMeta | null }> {
  const q = `'${escapeDriveQueryValue(folderId)}' in parents and trashed=false`;
  const fields = 'files(id,name,mimeType,size,modifiedTime,webViewLink,appProperties)';
  const url = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}&fields=${encodeURIComponent(
    fields,
  )}&orderBy=modifiedTime desc&pageSize=200&spaces=drive`;

  const resp = await driveFetch(url, accessToken);
  await assertOk(resp, 'List files in Google Drive');
  const data = (await resp.json()) as { files?: DriveFileMeta[] };
  const allFiles = data.files || [];

  let workspaceFile: DriveFileMeta | null = null;
  const pdfFiles: DriveFileMeta[] = [];

  for (const file of allFiles) {
    if (
      file.name === DOCFLOW_WORKSPACE_INDEX_FILE &&
      (file.mimeType === 'application/json' || file.appProperties?.docflowType === 'workspace')
    ) {
      if (!workspaceFile) {
        workspaceFile = file;
        cachedWorkspaceFileId = file.id;
      }
      continue;
    }
    if (
      file.mimeType === 'application/pdf' ||
      file.name.toLowerCase().endsWith('.pdf') ||
      file.appProperties?.docflowType === 'pdf'
    ) {
      pdfFiles.push(file);
    }
  }

  return { pdfFiles, workspaceFile };
}

function buildMultipartBody(
  metadata: Record<string, unknown>,
  contentType: string,
  content: Uint8Array | string,
): { body: Blob; boundary: string } {
  const boundary = `docflow_boundary_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const metaPart =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${contentType}\r\n\r\n`;
  const closingPart = `\r\n--${boundary}--`;

  const parts: BlobPart[] = [metaPart];
  if (typeof content === 'string') {
    parts.push(content);
  } else {
    const safeBytes = new Uint8Array(content.byteLength);
    safeBytes.set(content);
    parts.push(safeBytes.buffer);
  }
  parts.push(closingPart);

  return {
    body: new Blob(parts, { type: `multipart/related; boundary=${boundary}` }),
    boundary,
  };
}

/**
 * Uploads a brand-new PDF file into the user's My Drive / DocFlow folder.
 */
export async function uploadNewPdfToGoogleDrive(
  accessToken: string,
  folderId: string,
  docItem: DocFlowDocument,
  bytes: Uint8Array,
): Promise<DriveFileMeta> {
  const metadata = {
    name: sanitizePdfFilename(docItem.title),
    parents: [folderId],
    mimeType: 'application/pdf',
    appProperties: {
      docflowId: docItem.id,
      docflowType: 'pdf',
      title: docItem.title.slice(0, 100),
      folderId: docItem.folderId || '',
      starred: docItem.starred ? '1' : '0',
      pageCount: String(Math.max(1, docItem.pageCount || 1)),
      sourceType: docItem.sourceType,
      lastPlatform: 'web',
    },
  };

  const { body, boundary } = buildMultipartBody(metadata, 'application/pdf', bytes);
  const url = `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=${encodeURIComponent(
    'id,name,mimeType,size,modifiedTime,webViewLink,appProperties',
  )}`;

  const resp = await driveFetch(url, accessToken, {
    method: 'POST',
    headers: {
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });
  await assertOk(resp, 'Upload PDF to Google Drive');
  return (await resp.json()) as DriveFileMeta;
}

/**
 * Overwrites an existing PDF file in Google Drive.
 * Callers MUST present an explicit user confirmation dialog before invoking this function.
 */
export async function overwritePdfInGoogleDrive(
  accessToken: string,
  driveFileId: string,
  docItem: DocFlowDocument,
  bytes: Uint8Array,
): Promise<DriveFileMeta> {
  const metadata = {
    name: sanitizePdfFilename(docItem.title),
    mimeType: 'application/pdf',
    appProperties: {
      docflowId: docItem.id,
      docflowType: 'pdf',
      title: docItem.title.slice(0, 100),
      folderId: docItem.folderId || '',
      starred: docItem.starred ? '1' : '0',
      pageCount: String(Math.max(1, docItem.pageCount || 1)),
      sourceType: docItem.sourceType,
      lastPlatform: 'web',
    },
  };

  const { body, boundary } = buildMultipartBody(metadata, 'application/pdf', bytes);
  const url = `${DRIVE_UPLOAD_BASE}/files/${encodeURIComponent(
    driveFileId,
  )}?uploadType=multipart&fields=${encodeURIComponent(
    'id,name,mimeType,size,modifiedTime,webViewLink,appProperties',
  )}`;

  const resp = await driveFetch(url, accessToken, {
    method: 'PATCH',
    headers: {
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });
  await assertOk(resp, 'Update PDF in Google Drive');
  return (await resp.json()) as DriveFileMeta;
}

/**
 * Downloads raw PDF bytes directly from Google Drive.
 */
export async function downloadPdfFromGoogleDrive(
  accessToken: string,
  driveFileId: string,
): Promise<Uint8Array> {
  const url = `${DRIVE_API_BASE}/files/${encodeURIComponent(driveFileId)}?alt=media`;
  const resp = await driveFetch(url, accessToken);
  await assertOk(resp, 'Download PDF from Google Drive');
  const buf = await resp.arrayBuffer();
  return new Uint8Array(buf);
}

/**
 * Fetches metadata for a single Google Drive file by ID (used for ?driveFileId= handoff).
 */
export async function getDriveFileMeta(
  accessToken: string,
  driveFileId: string,
): Promise<DriveFileMeta> {
  const fields = 'id,name,mimeType,size,modifiedTime,webViewLink,appProperties';
  const url = `${DRIVE_API_BASE}/files/${encodeURIComponent(driveFileId)}?fields=${encodeURIComponent(fields)}`;
  const resp = await driveFetch(url, accessToken);
  await assertOk(resp, 'Fetch PDF metadata from Google Drive');
  return (await resp.json()) as DriveFileMeta;
}

/**
 * Permanently deletes a file from Google Drive.
 * Callers MUST present an explicit user confirmation dialog before invoking this function.
 */
export async function deleteFileFromGoogleDrive(
  accessToken: string,
  driveFileId: string,
): Promise<void> {
  const url = `${DRIVE_API_BASE}/files/${encodeURIComponent(driveFileId)}`;
  const resp = await driveFetch(url, accessToken, { method: 'DELETE' });
  if (resp.status === 404) return;
  await assertOk(resp, 'Delete file from Google Drive');
}

/**
 * Reads the shared workspace metadata index (folders, OCR, summaries, annotations, devices) from Google Drive.
 */
export async function readWorkspaceIndexFromDrive(
  accessToken: string,
  workspaceFileId: string,
): Promise<DriveWorkspacePayload | null> {
  const url = `${DRIVE_API_BASE}/files/${encodeURIComponent(workspaceFileId)}?alt=media`;
  const resp = await driveFetch(url, accessToken);
  if (resp.status === 404) {
    cachedWorkspaceFileId = null;
    return null;
  }
  await assertOk(resp, 'Read DocFlow workspace index from Google Drive');
  try {
    const parsed = (await resp.json()) as DriveWorkspacePayload;
    if (parsed && typeof parsed === 'object') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Creates a brand-new docflow-workspace.json inside the user's DocFlow folder.
 */
export async function createWorkspaceIndexInDrive(
  accessToken: string,
  folderId: string,
  payload: DriveWorkspacePayload,
): Promise<string> {
  const metadata = {
    name: DOCFLOW_WORKSPACE_INDEX_FILE,
    parents: [folderId],
    mimeType: 'application/json',
    appProperties: {
      docflowType: 'workspace',
      version: String(payload.version),
    },
  };
  const { body, boundary } = buildMultipartBody(
    metadata,
    'application/json',
    JSON.stringify(payload, null, 2),
  );
  const url = `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id`;
  const resp = await driveFetch(url, accessToken, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });
  await assertOk(resp, 'Create DocFlow workspace index in Google Drive');
  const created = (await resp.json()) as { id: string };
  cachedWorkspaceFileId = created.id;
  return created.id;
}

/**
 * Updates an existing docflow-workspace.json in Google Drive.
 * Callers MUST present an explicit user confirmation dialog before invoking this function.
 */
export async function updateWorkspaceIndexInDrive(
  accessToken: string,
  workspaceFileId: string,
  payload: DriveWorkspacePayload,
): Promise<string> {
  const metadata = {
    name: DOCFLOW_WORKSPACE_INDEX_FILE,
    mimeType: 'application/json',
    appProperties: {
      docflowType: 'workspace',
      version: String(payload.version),
    },
  };
  const { body, boundary } = buildMultipartBody(
    metadata,
    'application/json',
    JSON.stringify(payload, null, 2),
  );
  const url = `${DRIVE_UPLOAD_BASE}/files/${encodeURIComponent(
    workspaceFileId,
  )}?uploadType=multipart&fields=id`;
  const resp = await driveFetch(url, accessToken, {
    method: 'PATCH',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });
  await assertOk(resp, 'Update DocFlow workspace index in Google Drive');
  const updated = (await resp.json()) as { id: string };
  cachedWorkspaceFileId = updated.id;
  return updated.id;
}
