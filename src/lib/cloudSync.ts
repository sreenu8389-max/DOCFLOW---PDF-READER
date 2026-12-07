import type { User } from 'firebase/auth';
import {
  createWorkspaceIndexInDrive,
  deleteFileFromGoogleDrive,
  downloadPdfFromGoogleDrive,
  ensureDocFlowFolder,
  getCachedWorkspaceFileId,
  listDocFlowDriveFiles,
  overwritePdfInGoogleDrive,
  readWorkspaceIndexFromDrive,
  updateWorkspaceIndexInDrive,
  uploadNewPdfToGoogleDrive,
  type DriveFileMeta,
  type DriveWorkspacePayload,
} from './googleDrive';
import {
  idbDeleteDocument,
  idbGetAllDocuments,
  idbGetAllFolders,
  idbGetAnnotationsForDoc,
  idbGetCachedPdfIds,
  idbGetPdfBytes,
  idbPutDocument,
  idbPutDocumentsBatch,
  idbPutFoldersBatch,
  idbReplaceAnnotationsForDoc,
  idbSavePdfBytes,
} from './indexedDb';
import type {
  ConnectedDevice,
  DocFlowDocument,
  DocFlowFolder,
  PdfAnnotation,
  PlatformOrigin,
  SourceType,
} from '../types/docflow';

export const MAX_CLOUD_PDF_BYTES = 100 * 1024 * 1024; // 100 MB per PDF in Google Drive

const activeDriveUploads = new Set<string>();

export function getWebDeviceId(): string {
  const key = 'docflow_web_device_id';
  try {
    let existing = localStorage.getItem(key);
    if (!existing || !/^[a-zA-Z0-9_\-]+$/.test(existing)) {
      existing = `web_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(key, existing);
    }
    return existing;
  } catch {
    return 'web_browser_default';
  }
}

function detectWebDeviceName(): string {
  if (typeof navigator === 'undefined') return 'DocFlow Web Browser';
  const ua = navigator.userAgent;
  const browser = ua.includes('Edg')
    ? 'Edge'
    : ua.includes('Chrome')
      ? 'Chrome'
      : ua.includes('Firefox')
        ? 'Firefox'
        : ua.includes('Safari')
          ? 'Safari'
          : 'Browser';
  const os = ua.includes('Android')
    ? 'Android Web'
    : ua.includes('iPhone') || ua.includes('iPad')
      ? 'iOS'
      : ua.includes('Mac')
        ? 'macOS'
        : ua.includes('Windows')
          ? 'Windows'
          : 'Linux';
  return `${browser} on ${os}`.slice(0, 120);
}

export function buildCurrentWebDevice(user: User): ConnectedDevice {
  const now = Date.now();
  return {
    id: getWebDeviceId(),
    ownerId: user.uid,
    platform: 'web',
    deviceName: detectWebDeviceName(),
    email: (user.email || 'user@docflow.app').slice(0, 256),
    appVersion: '2.0.0-drive',
    lastActiveAtMs: now,
    createdAtMs: now,
  };
}

function parseDriveModifiedMs(file: DriveFileMeta): number {
  if (file.modifiedTime) {
    const parsed = Date.parse(file.modifiedTime);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return Date.now();
}

export interface PullDriveWorkspaceResult {
  folders: DocFlowFolder[];
  documents: DocFlowDocument[];
  devices: ConnectedDevice[];
  driveFolderId: string;
  workspaceFileId: string | null;
  hasUnuploadedLocalPdfs: boolean;
}

/**
 * Pulls PDF files and shared workspace metadata directly from the user's Google Drive "DocFlow" folder.
 * Pure read-only Google Drive operation (plus folder discovery/creation on first run).
 */
export async function pullDriveWorkspace(
  user: User,
  accessToken: string,
): Promise<PullDriveWorkspaceResult> {
  const folderId = await ensureDocFlowFolder(accessToken);
  const { pdfFiles, workspaceFile } = await listDocFlowDriveFiles(accessToken, folderId);

  const [remoteWorkspace, existingLocalDocs, existingLocalFolders, cachedPdfIds] = await Promise.all([
    workspaceFile ? readWorkspaceIndexFromDrive(accessToken, workspaceFile.id) : Promise.resolve(null),
    idbGetAllDocuments(),
    idbGetAllFolders(),
    idbGetCachedPdfIds(),
  ]);

  // 1. Merge folders (remote + local)
  const folderMap = new Map<string, DocFlowFolder>();
  for (const lf of existingLocalFolders) {
    folderMap.set(lf.id, lf);
  }
  if (remoteWorkspace?.folders) {
    for (const rf of remoteWorkspace.folders) {
      const prev = folderMap.get(rf.id);
      if (!prev || rf.updatedAtMs >= prev.updatedAtMs) {
        folderMap.set(rf.id, rf);
      }
    }
  }
  const mergedFolders = Array.from(folderMap.values()).sort((a, b) => a.name.localeCompare(b.name));
  await idbPutFoldersBatch(mergedFolders);

  // 2. Index remote workspace document metadata by docId & driveFileId
  const remoteMetaByDocId = new Map<string, DriveWorkspacePayload['documents'][number]>();
  const remoteMetaByDriveId = new Map<string, DriveWorkspacePayload['documents'][number]>();
  if (remoteWorkspace?.documents) {
    for (const rdoc of remoteWorkspace.documents) {
      remoteMetaByDocId.set(rdoc.id, rdoc);
      if (rdoc.driveFileId) {
        remoteMetaByDriveId.set(rdoc.driveFileId, rdoc);
      }
    }
  }

  const localById = new Map(existingLocalDocs.map((d) => [d.id, d]));
  const localByDriveId = new Map(
    existingLocalDocs.filter((d) => Boolean(d.driveFileId)).map((d) => [d.driveFileId as string, d]),
  );

  const mergedDocsMap = new Map<string, DocFlowDocument>();

  // 3. Register every real PDF currently stored in My Drive / DocFlow
  for (const driveFile of pdfFiles) {
    const appDocId = driveFile.appProperties?.docflowId;
    const matchedMeta =
      (appDocId ? remoteMetaByDocId.get(appDocId) : undefined) ||
      remoteMetaByDriveId.get(driveFile.id);
    const matchedLocal =
      (appDocId ? localById.get(appDocId) : undefined) ||
      (matchedMeta ? localById.get(matchedMeta.id) : undefined) ||
      localByDriveId.get(driveFile.id);

    const docId = matchedMeta?.id || appDocId || matchedLocal?.id || `drive_${driveFile.id}`;
    const hasLocalBytes = cachedPdfIds.has(docId);
    const driveModifiedMs = parseDriveModifiedMs(driveFile);
    const fileSize = Number(driveFile.size || matchedMeta?.fileSize || matchedLocal?.fileSize || 0);
    const cleanTitle = (
      matchedMeta?.title ||
      driveFile.appProperties?.title ||
      driveFile.name.replace(/\.pdf$/i, '') ||
      matchedLocal?.title ||
      'Untitled PDF'
    ).slice(0, 200);

    const isLocalNewer = Boolean(matchedLocal && matchedLocal.updatedAtMs > Math.max(driveModifiedMs, matchedMeta?.updatedAtMs || 0));

    const merged: DocFlowDocument = {
      id: docId,
      title: isLocalNewer && matchedLocal ? matchedLocal.title : cleanTitle,
      folderId:
        (isLocalNewer && matchedLocal ? matchedLocal.folderId : matchedMeta?.folderId) ??
        driveFile.appProperties?.folderId ??
        matchedLocal?.folderId ??
        '',
      starred:
        isLocalNewer && matchedLocal
          ? matchedLocal.starred
          : matchedMeta?.starred ??
            (driveFile.appProperties?.starred === '1' || Boolean(matchedLocal?.starred)),
      pageCount: Math.max(
        1,
        Number(
          matchedMeta?.pageCount ||
            driveFile.appProperties?.pageCount ||
            matchedLocal?.pageCount ||
            1,
        ),
      ),
      fileSize,
      ocrText:
        (isLocalNewer && matchedLocal?.ocrText) ||
        matchedMeta?.ocrText ||
        matchedLocal?.ocrText ||
        '',
      summary:
        (isLocalNewer && matchedLocal?.summary) ||
        matchedMeta?.summary ||
        matchedLocal?.summary ||
        '',
      sourceType:
        (matchedMeta?.sourceType ||
          (driveFile.appProperties?.sourceType as SourceType | undefined) ||
          matchedLocal?.sourceType ||
          'upload') as SourceType,
      lastPlatform:
        (matchedMeta?.lastPlatform ||
          (driveFile.appProperties?.lastPlatform as PlatformOrigin | undefined) ||
          matchedLocal?.lastPlatform ||
          'web') as PlatformOrigin,
      thumbnailDataUrl: matchedLocal?.thumbnailDataUrl,
      driveFileId: driveFile.id,
      driveWebViewLink: driveFile.webViewLink || matchedLocal?.driveWebViewLink,
      hasCloudBlob: true,
      chunkCount: 0,
      cachedOffline: hasLocalBytes,
      syncState: activeDriveUploads.has(docId)
        ? 'syncing'
        : isLocalNewer && matchedLocal?.syncState === 'pending'
          ? 'pending'
          : 'synced',
      createdAtMs: matchedMeta?.createdAtMs || matchedLocal?.createdAtMs || driveModifiedMs,
      updatedAtMs: Math.max(driveModifiedMs, matchedMeta?.updatedAtMs || 0, matchedLocal?.updatedAtMs || 0),
    };
    mergedDocsMap.set(docId, merged);
  }

  // 4. Retain local-only / pending PDFs that haven't been uploaded to Google Drive yet
  let hasUnuploadedLocalPdfs = false;
  for (const localDoc of existingLocalDocs) {
    if (mergedDocsMap.has(localDoc.id)) continue;
    const hasLocalBytes = cachedPdfIds.has(localDoc.id);
    if (hasLocalBytes && !localDoc.driveFileId) {
      hasUnuploadedLocalPdfs = true;
      mergedDocsMap.set(localDoc.id, {
        ...localDoc,
        cachedOffline: true,
        hasCloudBlob: false,
        syncState: activeDriveUploads.has(localDoc.id) ? 'syncing' : 'pending',
      });
    } else if (localDoc.driveFileId) {
      // File was previously linked to Drive but is no longer in My Drive / DocFlow (deleted on another device)
      await idbDeleteDocument(localDoc.id);
    }
  }

  const mergedDocs = Array.from(mergedDocsMap.values()).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  await idbPutDocumentsBatch(mergedDocs);

  // 5. Merge per-document draft annotations from Drive workspace index
  if (remoteWorkspace?.annotationsByDoc) {
    for (const [docId, remoteAnns] of Object.entries(remoteWorkspace.annotationsByDoc)) {
      if (!mergedDocsMap.has(docId)) continue;
      const localAnns = await idbGetAnnotationsForDoc(docId);
      const localMax = localAnns.reduce((max, a) => Math.max(max, a.updatedAtMs || 0), 0);
      const remoteMax = remoteAnns.reduce((max, a) => Math.max(max, a.updatedAtMs || 0), 0);
      if (remoteAnns.length > 0 && (localAnns.length === 0 || remoteMax > localMax)) {
        await idbReplaceAnnotationsForDoc(docId, remoteAnns);
      }
    }
  }

  // 6. Merge connected devices (include this web browser session)
  const currentDevice = buildCurrentWebDevice(user);
  const deviceMap = new Map<string, ConnectedDevice>();
  for (const dev of remoteWorkspace?.devices || []) {
    deviceMap.set(dev.id, dev);
  }
  const prevSelf = deviceMap.get(currentDevice.id);
  deviceMap.set(currentDevice.id, {
    ...currentDevice,
    createdAtMs: prevSelf?.createdAtMs || currentDevice.createdAtMs,
  });
  const devices = Array.from(deviceMap.values()).sort((a, b) => b.lastActiveAtMs - a.lastActiveAtMs);

  return {
    folders: mergedFolders,
    documents: mergedDocs,
    devices,
    driveFolderId: folderId,
    workspaceFileId: workspaceFile?.id || null,
    hasUnuploadedLocalPdfs,
  };
}

/**
 * Uploads a brand-new PDF document directly to the user's Google Drive "DocFlow" folder (non-destructive POST).
 */
export async function uploadNewDocumentToDrive(
  accessToken: string,
  docItem: DocFlowDocument,
  bytes: Uint8Array,
): Promise<DocFlowDocument> {
  if (bytes.byteLength > MAX_CLOUD_PDF_BYTES) {
    const localOnly: DocFlowDocument = {
      ...docItem,
      hasCloudBlob: false,
      syncState: 'local-only',
    };
    await idbPutDocument(localOnly);
    return localOnly;
  }

  activeDriveUploads.add(docItem.id);
  try {
    const folderId = await ensureDocFlowFolder(accessToken);
    const uploaded = await uploadNewPdfToGoogleDrive(accessToken, folderId, docItem, bytes);
    const synced: DocFlowDocument = {
      ...docItem,
      driveFileId: uploaded.id,
      driveWebViewLink: uploaded.webViewLink,
      hasCloudBlob: true,
      chunkCount: 0,
      cachedOffline: true,
      lastPlatform: 'web',
      syncState: 'synced',
      updatedAtMs: Date.now(),
    };
    await idbPutDocument(synced);
    return synced;
  } finally {
    activeDriveUploads.delete(docItem.id);
  }
}

/**
 * Overwrites an existing PDF file in Google Drive with updated bytes.
 * MUST ONLY be called after the user explicitly confirms the update in ConfirmActionModal.
 */
export async function overwriteDocumentInDrive(
  accessToken: string,
  docItem: DocFlowDocument,
  bytes: Uint8Array,
): Promise<DocFlowDocument> {
  activeDriveUploads.add(docItem.id);
  try {
    const folderId = await ensureDocFlowFolder(accessToken);
    const result = docItem.driveFileId
      ? await overwritePdfInGoogleDrive(accessToken, docItem.driveFileId, docItem, bytes)
      : await uploadNewPdfToGoogleDrive(accessToken, folderId, docItem, bytes);

    const synced: DocFlowDocument = {
      ...docItem,
      driveFileId: result.id,
      driveWebViewLink: result.webViewLink || docItem.driveWebViewLink,
      hasCloudBlob: true,
      chunkCount: 0,
      cachedOffline: true,
      lastPlatform: 'web',
      syncState: 'synced',
      updatedAtMs: Date.now(),
    };
    await idbPutDocument(synced);
    return synced;
  } finally {
    activeDriveUploads.delete(docItem.id);
  }
}

/**
 * Downloads raw PDF bytes directly from the user's Google Drive and caches them in IndexedDB for offline use.
 */
export async function downloadDocumentBlobFromDrive(
  accessToken: string,
  docItem: DocFlowDocument,
): Promise<{ bytes: Uint8Array; driveFileId: string; driveWebViewLink?: string } | null> {
  let targetDriveFileId = docItem.driveFileId;
  let webViewLink = docItem.driveWebViewLink;

  if (!targetDriveFileId) {
    const folderId = await ensureDocFlowFolder(accessToken);
    const { pdfFiles } = await listDocFlowDriveFiles(accessToken, folderId);
    const match = pdfFiles.find(
      (f) =>
        f.appProperties?.docflowId === docItem.id ||
        f.name.replace(/\.pdf$/i, '').toLowerCase() === docItem.title.toLowerCase(),
    );
    if (!match) return null;
    targetDriveFileId = match.id;
    webViewLink = match.webViewLink;
  }

  const bytes = await downloadPdfFromGoogleDrive(accessToken, targetDriveFileId);
  if (bytes.byteLength < 10) return null;

  await idbSavePdfBytes(docItem.id, bytes);
  return { bytes, driveFileId: targetDriveFileId, driveWebViewLink: webViewLink };
}

/**
 * Deletes a PDF file from Google Drive and removes its local cache.
 * MUST ONLY be called after the user explicitly confirms deletion in ConfirmActionModal.
 */
export async function deleteDocumentFromDrive(
  accessToken: string,
  docItem: DocFlowDocument,
): Promise<void> {
  if (docItem.driveFileId) {
    await deleteFileFromGoogleDrive(accessToken, docItem.driveFileId);
  }
  await idbDeleteDocument(docItem.id);
}

/**
 * Uploads any locally-cached PDFs that do not yet exist in Google Drive as brand-new files (POST).
 */
export async function backfillLocalPdfsToDrive(accessToken: string): Promise<number> {
  if (!navigator.onLine) return 0;
  const [localDocs, cachedIds] = await Promise.all([
    idbGetAllDocuments(),
    idbGetCachedPdfIds(),
  ]);

  const candidates = localDocs.filter(
    (d) =>
      cachedIds.has(d.id) &&
      !d.driveFileId &&
      !activeDriveUploads.has(d.id) &&
      d.fileSize <= MAX_CLOUD_PDF_BYTES,
  );

  let uploaded = 0;
  for (const docItem of candidates) {
    const bytes = await idbGetPdfBytes(docItem.id);
    if (!bytes || bytes.byteLength > MAX_CLOUD_PDF_BYTES) continue;
    await uploadNewDocumentToDrive(accessToken, docItem, bytes);
    uploaded++;
  }
  return uploaded;
}

/**
 * Saves the shared workspace index (folders, metadata, OCR text, summaries, annotations, connected devices)
 * to docflow-workspace.json inside My Drive / DocFlow.
 * Creating a brand-new index uses POST; updating an existing index requires explicit allowOverwriteExisting = true
 * (after the user has confirmed via ConfirmActionModal).
 */
export async function saveWorkspaceIndexToDrive(
  user: User,
  accessToken: string,
  options: {
    allowOverwriteExisting: boolean;
    devices?: ConnectedDevice[];
    workspaceFileId?: string | null;
  },
): Promise<{ saved: boolean; workspaceFileId: string | null; needsOverwriteConfirmation?: boolean }> {
  const folderId = await ensureDocFlowFolder(accessToken);
  let targetFileId = options.workspaceFileId ?? getCachedWorkspaceFileId();

  if (!targetFileId) {
    const { workspaceFile } = await listDocFlowDriveFiles(accessToken, folderId);
    targetFileId = workspaceFile?.id || null;
  }

  if (targetFileId && !options.allowOverwriteExisting) {
    return {
      saved: false,
      workspaceFileId: targetFileId,
      needsOverwriteConfirmation: true,
    };
  }

  const [folders, documents] = await Promise.all([idbGetAllFolders(), idbGetAllDocuments()]);
  const annotationsByDoc: Record<string, PdfAnnotation[]> = {};
  for (const d of documents) {
    const anns = await idbGetAnnotationsForDoc(d.id);
    if (anns.length > 0) {
      annotationsByDoc[d.id] = anns;
    }
  }

  const currentDevice = buildCurrentWebDevice(user);
  const baseDevices = options.devices || [currentDevice];
  const hasSelf = baseDevices.some((d) => d.id === currentDevice.id);
  const devices = hasSelf
    ? baseDevices.map((d) => (d.id === currentDevice.id ? { ...d, lastActiveAtMs: Date.now() } : d))
    : [currentDevice, ...baseDevices];

  const payload: DriveWorkspacePayload = {
    version: 1,
    updatedAtMs: Date.now(),
    folders,
    documents: documents.map(
      ({ thumbnailDataUrl: _thumb, cachedOffline: _cached, syncState: _state, ...rest }) => rest,
    ),
    annotationsByDoc,
    devices,
  };

  if (targetFileId) {
    const id = await updateWorkspaceIndexInDrive(accessToken, targetFileId, payload);
    return { saved: true, workspaceFileId: id };
  }

  const id = await createWorkspaceIndexInDrive(accessToken, folderId, payload);
  return { saved: true, workspaceFileId: id };
}
