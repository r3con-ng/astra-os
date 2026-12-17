import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { VfsNode } from '../types';

interface AstraVfsDB extends DBSchema {
  files: {
    key: string;
    value: VfsNode;
  };
  meta: {
    key: string;
    value: { key: string; value: string };
  };
}

const DB_NAME = 'astra-os-vfs';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<AstraVfsDB>> | null = null;

/**
 * In-memory fallback for environments without IndexedDB (for example some
 * private browsing modes). The UI states clearly when storage is unavailable.
 */
const memoryFiles = new Map<string, VfsNode>();
const memoryMeta = new Map<string, string>();
let usingMemory = typeof indexedDB === 'undefined';

export function isUsingMemoryFallback(): boolean {
  return usingMemory;
}

function getDb(): Promise<IDBPDatabase<AstraVfsDB>> {
  if (!dbPromise) {
    dbPromise = openDB<AstraVfsDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('files')) db.createObjectStore('files', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
      },
    });
  }
  return dbPromise;
}

export function describeStorageError(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === 'QuotaExceededError') {
      return 'Browser storage is full. Remove some files or reset the demo in Settings → Privacy.';
    }
    if (error.name === 'SecurityError' || error.name === 'InvalidStateError') {
      return 'Browser storage is unavailable in this context. Changes will last only until the tab closes.';
    }
  }
  return 'Could not save to browser storage. Please try again.';
}

export function classifyError(error: unknown): Error & { friendly?: string } {
  const friendly = describeStorageError(error);
  const wrapped = new Error(friendly) as Error & { friendly?: string };
  wrapped.friendly = friendly;
  return wrapped;
}

export async function readAllNodes(): Promise<VfsNode[]> {
  if (usingMemory) return Array.from(memoryFiles.values());
  try {
    const db = await getDb();
    return await db.getAll('files');
  } catch {
    usingMemory = true;
    return Array.from(memoryFiles.values());
  }
}

export async function replaceAllNodes(nodes: VfsNode[]): Promise<void> {
  if (usingMemory) {
    memoryFiles.clear();
    nodes.forEach((node) => memoryFiles.set(node.id, node));
    return;
  }
  try {
    const db = await getDb();
    const tx = db.transaction(['files'], 'readwrite');
    const store = tx.objectStore('files');
    await store.clear();
    for (const node of nodes) {
      await store.put(node);
    }
    await tx.done;
  } catch (error) {
    throw classifyError(error);
  }
}

export async function putNodes(nodes: VfsNode[]): Promise<void> {
  if (nodes.length === 0) return;
  if (usingMemory) {
    nodes.forEach((node) => memoryFiles.set(node.id, node));
    return;
  }
  try {
    const db = await getDb();
    const tx = db.transaction(['files'], 'readwrite');
    const store = tx.objectStore('files');
    for (const node of nodes) {
      await store.put(node);
    }
    await tx.done;
  } catch (error) {
    throw classifyError(error);
  }
}

export async function deleteNodesByIds(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  if (usingMemory) {
    ids.forEach((id) => memoryFiles.delete(id));
    return;
  }
  try {
    const db = await getDb();
    const tx = db.transaction(['files'], 'readwrite');
    const store = tx.objectStore('files');
    for (const id of ids) {
      await store.delete(id);
    }
    await tx.done;
  } catch (error) {
    throw classifyError(error);
  }
}

export async function readMeta(key: string): Promise<string | null> {
  if (usingMemory) return memoryMeta.get(key) ?? null;
  try {
    const db = await getDb();
    const entry = await db.get('meta', key);
    return entry?.value ?? null;
  } catch {
    usingMemory = true;
    return memoryMeta.get(key) ?? null;
  }
}

export async function writeMeta(key: string, value: string): Promise<void> {
  if (usingMemory) {
    memoryMeta.set(key, value);
    return;
  }
  try {
    const db = await getDb();
    await db.put('meta', { key, value });
  } catch {
    // Non-critical metadata: keep going in memory.
    memoryMeta.set(key, value);
  }
}

export async function clearVfsDatabase(): Promise<void> {
  memoryFiles.clear();
  memoryMeta.clear();
  if (usingMemory) return;
  try {
    const db = await getDb();
    const tx = db.transaction(['files', 'meta'], 'readwrite');
    await tx.objectStore('files').clear();
    await tx.objectStore('meta').clear();
    await tx.done;
  } catch {
    // Already unavailable; memory fallback is authoritative.
  }
}
