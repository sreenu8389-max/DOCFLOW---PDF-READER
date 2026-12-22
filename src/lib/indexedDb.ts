import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { DocFlowDocument, DocFlowFolder, PdfAnnotation } from '../types/docflow';

export interface SyncQueueItem {
  id: string;
  kind: 'upsertDoc' | 'deleteDoc' | 'upsertFolder' | 'deleteFolder' | 'upsertAnnotation' | 'deleteAnnotation' | 'uploadBlob';
  targetId: string;
  parentDocId?: string;
  timestamp: number;
}

interface DocFlowDB extends DBSchema {
  documents: {
    key: string;
    value: DocFlowDocument;
  };
  pdfs: {
    key: string;
    value: {
      docId: string;
      bytes: ArrayBuffer;
      updatedAtMs: number;
    };
  };
  folders: {
    key: string;
    value: DocFlowFolder;
  };
  annotations: {
    key: string; // annId
    value: PdfAnnotation;
    indexes: { 'by-doc': string };
  };
  syncQueue: {
    key: string;
    value: SyncQueueItem;
  };
}

let dbPromise: Promise<IDBPDatabase<DocFlowDB>> | null = null;

function getDb(): Promise<IDBPDatabase<DocFlowDB>> {
  if (!dbPromise) {
    dbPromise = openDB<DocFlowDB>('docflow_offline_db', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('documents')) {
          db.createObjectStore('documents', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('pdfs')) {
          db.createObjectStore('pdfs', { keyPath: 'docId' });
        }
        if (!db.objectStoreNames.contains('folders')) {
          db.createObjectStore('folders', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('annotations')) {
          const annStore = db.createObjectStore('annotations', { keyPath: 'id' });
          annStore.createIndex('by-doc', 'docId');
        }
        if (!db.objectStoreNames.contains('syncQueue')) {
          db.createObjectStore('syncQueue', { keyPath: 'id' });
        }
      },
      terminated() {
        dbPromise = null;
      },
    }).catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

export async function idbGetAllDocuments(): Promise<DocFlowDocument[]> {
  const db = await getDb();
  const list = await db.getAll('documents');
  return list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
}

export async function idbGetDocument(id: string): Promise<DocFlowDocument | undefined> {
  const db = await getDb();
  return db.get('documents', id);
}

export async function idbPutDocument(docItem: DocFlowDocument): Promise<void> {
  const db = await getDb();
  await db.put('documents', docItem);
}

export async function idbPutDocumentsBatch(items: DocFlowDocument[]): Promise<void> {
  if (items.length === 0) return;
  const db = await getDb();
  const tx = db.transaction('documents', 'readwrite');
  for (const item of items) {
    tx.store.put(item);
  }
  await tx.done;
}

export async function idbDeleteDocument(id: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['documents', 'pdfs', 'annotations'], 'readwrite');
  await tx.objectStore('documents').delete(id);
  await tx.objectStore('pdfs').delete(id);
  const index = tx.objectStore('annotations').index('by-doc');
  let cursor = await index.openCursor(id);
  while (cursor) {
    await cursor.delete();
    cursor = await cursor.continue();
  }
  await tx.done;
}

export async function idbSavePdfBytes(docId: string, bytes: Uint8Array): Promise<void> {
  if (!bytes || bytes.byteLength === 0) {
    throw new Error('Cannot save an empty PDF document.');
  }
  const db = await getDb();
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  try {
    await db.put('pdfs', {
      docId,
      bytes: copy.buffer,
      updatedAtMs: Date.now(),
    });
  } catch (err) {
    const name = (err as { name?: string })?.name || '';
    if (name === 'QuotaExceededError' || /quota/i.test(String(err))) {
      throw new Error(
        'Browser storage is full. Delete unused documents from your Library or free up disk space and try again.',
      );
    }
    throw err;
  }
}

export async function idbGetPdfBytes(docId: string): Promise<Uint8Array | null> {
  const db = await getDb();
  const record = await db.get('pdfs', docId);
  if (!record || !(record.bytes instanceof ArrayBuffer) || record.bytes.byteLength === 0) {
    return null;
  }
  return new Uint8Array(record.bytes);
}

export async function idbGetCachedPdfIds(): Promise<Set<string>> {
  const db = await getDb();
  const keys = await db.getAllKeys('pdfs');
  return new Set(keys);
}

export async function idbGetAllFolders(): Promise<DocFlowFolder[]> {
  const db = await getDb();
  const list = await db.getAll('folders');
  return list.sort((a, b) => a.name.localeCompare(b.name));
}

export async function idbPutFolder(folder: DocFlowFolder): Promise<void> {
  const db = await getDb();
  await db.put('folders', folder);
}

export async function idbPutFoldersBatch(items: DocFlowFolder[]): Promise<void> {
  if (items.length === 0) return;
  const db = await getDb();
  const tx = db.transaction('folders', 'readwrite');
  for (const item of items) {
    tx.store.put(item);
  }
  await tx.done;
}

export async function idbDeleteFolder(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('folders', id);
}

export async function idbGetAnnotationsForDoc(docId: string): Promise<PdfAnnotation[]> {
  const db = await getDb();
  return db.getAllFromIndex('annotations', 'by-doc', docId);
}

export async function idbReplaceAnnotationsForDoc(docId: string, items: PdfAnnotation[]): Promise<void> {
  const db = await getDb();
  const tx = db.transaction('annotations', 'readwrite');
  const index = tx.store.index('by-doc');
  let cursor = await index.openCursor(docId);
  while (cursor) {
    await cursor.delete();
    cursor = await cursor.continue();
  }
  for (const item of items) {
    await tx.store.put(item);
  }
  await tx.done;
}

export async function idbEnqueueSync(item: SyncQueueItem): Promise<void> {
  const db = await getDb();
  await db.put('syncQueue', item);
}

export async function idbGetSyncQueue(): Promise<SyncQueueItem[]> {
  const db = await getDb();
  const list = await db.getAll('syncQueue');
  return list.sort((a, b) => a.timestamp - b.timestamp);
}

export async function idbRemoveSyncItem(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('syncQueue', id);
}
