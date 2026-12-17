import { create } from 'zustand';
import { z } from 'zod';
import { MAX_IMPORT_BYTES, mimeForFileName } from '../config/fileAssociations';
import type { ClipboardState, VfsNode } from '../types';
import {
  clearVfsDatabase,
  deleteNodesByIds,
  describeStorageError,
  isUsingMemoryFallback,
  putNodes,
  readAllNodes,
  readMeta,
  replaceAllNodes,
  writeMeta,
} from './filesDb';
import { buildSeedNodes } from './seed';
import { uid } from './format';
import {
  PROTECTED_IDS,
  buildPath,
  childrenOf,
  findChild,
  makeNode,
  nodeSize,
  sanitizeName,
  subtreeIds,
  uniqueName,
} from './vfsUtils';

export interface OpResult {
  ok: boolean;
  error?: string;
  id?: string;
  name?: string;
  count?: number;
}

export interface ExportedNode {
  name: string;
  kind: 'folder' | 'file';
  mime?: string;
  content?: string;
  children?: ExportedNode[];
}

interface ExportFile {
  format: 'astra-vfs-export';
  version: 1;
  exportedAt: string;
  root: ExportedNode;
}

const exportedNodeSchema: z.ZodType<ExportedNode> = z.lazy(() =>
  z
    .object({
      name: z.string().min(1).max(120),
      kind: z.enum(['folder', 'file']),
      mime: z.string().max(120).optional(),
      content: z.string().optional(),
      children: z.array(exportedNodeSchema).max(400).optional(),
    })
    .strict(),
);

const exportFileSchema = z
  .object({
    format: z.literal('astra-vfs-export'),
    version: z.literal(1),
    exportedAt: z.string().max(80).optional(),
    root: exportedNodeSchema,
  })
  .strict();

const MAX_IMPORT_NODES = 400;
const MAX_IMPORT_TOTAL = 5_000_000;

function measureExport(root: ExportedNode): { count: number; bytes: number; depth: number; maxContent: number } {
  let count = 0;
  let bytes = 0;
  let depth = 0;
  let maxContent = 0;
  const walk = (node: ExportedNode, level: number) => {
    count += 1;
    depth = Math.max(depth, level);
    const len = node.content?.length ?? 0;
    bytes += len;
    maxContent = Math.max(maxContent, len);
    for (const child of node.children ?? []) walk(child, level + 1);
  };
  walk(root, 1);
  return { count, bytes, depth, maxContent };
}

function buildExportTree(nodes: Record<string, VfsNode>, id: string): ExportedNode | null {
  const node = nodes[id];
  if (!node) return null;
  if (node.kind === 'folder') {
    return {
      name: node.name || 'Astra Export',
      kind: 'folder',
      children: childrenOf(nodes, id).map((child) => buildExportTree(nodes, child.id)).filter(Boolean) as ExportedNode[],
    };
  }
  return {
    name: node.name,
    kind: 'file',
    mime: node.mime,
    content: node.content,
  };
}

function readAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.readAsText(file);
  });
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.readAsDataURL(file);
  });
}

interface FilesStore {
  nodes: Record<string, VfsNode>;
  ready: boolean;
  storageWarning: string | null;
  lastError: string | null;
  clipboard: ClipboardState | null;
  init: () => Promise<void>;
  setError: (message: string | null) => void;
  createFolder: (parentId: string, name: string) => Promise<OpResult>;
  createFile: (parentId: string, name: string, content?: string, mime?: string) => Promise<OpResult>;
  writeFileContent: (parentId: string, name: string, content: string, mime?: string) => Promise<OpResult>;
  updateContent: (id: string, content: string) => Promise<void>;
  rename: (id: string, name: string) => Promise<OpResult>;
  move: (ids: string[], targetParentId: string) => Promise<OpResult>;
  copy: (ids: string[], targetParentId: string) => Promise<OpResult>;
  trash: (ids: string[]) => Promise<OpResult>;
  restore: (ids: string[]) => Promise<OpResult>;
  deleteForever: (ids: string[]) => Promise<OpResult>;
  emptyTrash: () => Promise<OpResult>;
  setClipboard: (state: ClipboardState | null) => void;
  paste: (targetParentId: string) => Promise<OpResult>;
  importUpload: (parentId: string, file: File) => Promise<OpResult>;
  exportSubtree: (id: string) => string | null;
  importExportJson: (parentId: string, raw: string) => Promise<OpResult>;
  resetFiles: () => Promise<void>;
}

let initPromise: Promise<void> | null = null;

function indexNodes(list: VfsNode[]): Record<string, VfsNode> {
  return Object.fromEntries(list.map((node) => [node.id, node]));
}

export const useFilesStore = create<FilesStore>()((set, get) => ({
  nodes: {},
  ready: false,
  storageWarning: null,
  lastError: null,
  clipboard: null,

  init: async () => {
    if (initPromise) return initPromise;
    initPromise = (async () => {
      try {
        const seeded = await readMeta('seeded-v1');
        let all = await readAllNodes();
        if (seeded !== '1' || all.length === 0) {
          all = buildSeedNodes();
          await replaceAllNodes(all);
          await writeMeta('seeded-v1', '1');
        }
        set({
          nodes: indexNodes(all),
          ready: true,
          storageWarning: isUsingMemoryFallback()
            ? 'IndexedDB is unavailable here, so files live in memory for this tab only.'
            : null,
        });
      } catch (error) {
        // Keep the demo usable even if storage is blocked.
        set({
          nodes: indexNodes(buildSeedNodes()),
          ready: true,
          storageWarning: describeStorageError(error),
        });
      }
    })();
    return initPromise;
  },

  setError: (message) => set({ lastError: message }),

  createFolder: async (parentId, rawName) => {
    const state = get();
    const parent = state.nodes[parentId];
    if (!parent || parent.kind !== 'folder' || parent.trashedAt !== null) {
      return { ok: false, error: 'Choose a folder that still exists.' };
    }
    const name = uniqueName(state.nodes, parentId, rawName);
    const node = makeNode({ id: uid('dir'), parentId, name, kind: 'folder' });
    try {
      await putNodes([node]);
    } catch (error) {
      return { ok: false, error: describeStorageError(error) };
    }
    set({ nodes: { ...state.nodes, [node.id]: node }, lastError: null });
    return { ok: true, id: node.id, name: node.name };
  },

  createFile: async (parentId, rawName, content = '', mime) => {
    const state = get();
    const parent = state.nodes[parentId];
    if (!parent || parent.kind !== 'folder' || parent.trashedAt !== null) {
      return { ok: false, error: 'Choose a folder that still exists.' };
    }
    if (nodeSize(content) > MAX_IMPORT_BYTES) {
      return { ok: false, error: 'That file is larger than the 1.5 MB demo limit.' };
    }
    const desired = sanitizeName(rawName);
    const name = uniqueName(state.nodes, parentId, desired);
    const node = makeNode({
      id: uid('file'),
      parentId,
      name,
      kind: 'file',
      content,
      mime: mime ?? mimeForFileName(name),
    });
    try {
      await putNodes([node]);
    } catch (error) {
      return { ok: false, error: describeStorageError(error) };
    }
    set({ nodes: { ...state.nodes, [node.id]: node }, lastError: null });
    return { ok: true, id: node.id, name: node.name };
  },

  writeFileContent: async (parentId, rawName, content, mime) => {
    const state = get();
    if (nodeSize(content) > MAX_IMPORT_BYTES) {
      return { ok: false, error: 'That file is larger than the 1.5 MB demo limit.' };
    }
    const existing = findChild(state.nodes, parentId, rawName);
    if (existing && existing.kind === 'file') {
      const updated = { ...existing, content, size: nodeSize(content), updatedAt: Date.now() };
      try {
        await putNodes([updated]);
      } catch (error) {
        return { ok: false, error: describeStorageError(error) };
      }
      set({ nodes: { ...state.nodes, [existing.id]: updated }, lastError: null });
      return { ok: true, id: existing.id, name: existing.name };
    }
    return get().createFile(parentId, rawName, content, mime);
  },

  updateContent: async (id, content) => {
    const state = get();
    const previous = state.nodes[id];
    if (!previous || previous.kind !== 'file') return;
    const next: VfsNode = { ...previous, content, size: nodeSize(content), updatedAt: Date.now() };
    set({ nodes: { ...state.nodes, [id]: next }, lastError: null });
    try {
      await putNodes([next]);
    } catch (error) {
      set((current) => ({
        nodes: { ...current.nodes, [id]: previous },
        lastError: describeStorageError(error),
      }));
    }
  },

  rename: async (id, rawName) => {
    const state = get();
    const node = state.nodes[id];
    if (!node) return { ok: false, error: 'That item no longer exists.' };
    if (PROTECTED_IDS.has(id)) return { ok: false, error: 'System folders cannot be renamed.' };
    if (!node.parentId) return { ok: false, error: 'That item cannot be renamed.' };
    const name = uniqueName(state.nodes, node.parentId, rawName, id);
    if (name === node.name) return { ok: true, id, name };
    const updated: VfsNode = { ...node, name, updatedAt: Date.now() };
    try {
      await putNodes([updated]);
    } catch (error) {
      return { ok: false, error: describeStorageError(error) };
    }
    set({ nodes: { ...state.nodes, [id]: updated }, lastError: null });
    return { ok: true, id, name };
  },

  move: async (ids, targetParentId) => {
    const state = get();
    const target = state.nodes[targetParentId];
    if (!target || target.kind !== 'folder' || target.trashedAt !== null) {
      return { ok: false, error: 'The destination folder is not available.' };
    }
    const working = { ...state.nodes };
    const changed = new Map<string, VfsNode>();
    let moved = 0;

    for (const id of ids) {
      const node = working[id];
      if (!node || PROTECTED_IDS.has(id) || id === targetParentId) continue;
      if (node.parentId === targetParentId) continue;
      // Refuse to move a folder inside itself or its descendants.
      if (node.kind === 'folder' && subtreeIds(working, id).includes(targetParentId)) {
        return { ok: false, error: 'A folder cannot be moved inside itself.' };
      }
      const name = uniqueName(working, targetParentId, node.name);
      const updated: VfsNode = { ...node, parentId: targetParentId, name, updatedAt: Date.now() };
      working[id] = updated;
      changed.set(id, updated);
      moved += 1;
    }

    if (changed.size === 0) {
      return { ok: true, count: 0 };
    }
    try {
      await putNodes(Array.from(changed.values()));
    } catch (error) {
      return { ok: false, error: describeStorageError(error) };
    }
    set({ nodes: working, lastError: null });
    return { ok: true, count: moved };
  },

  copy: async (ids, targetParentId) => {
    const state = get();
    const target = state.nodes[targetParentId];
    if (!target || target.kind !== 'folder' || target.trashedAt !== null) {
      return { ok: false, error: 'The destination folder is not available.' };
    }
    const working = { ...state.nodes };
    const created: VfsNode[] = [];
    const now = Date.now();

    const cloneNode = (sourceId: string, parentId: string): void => {
      const source = working[sourceId];
      if (!source) return;
      const name = uniqueName(working, parentId, source.name);
      const clone: VfsNode = {
        ...source,
        id: uid(source.kind === 'folder' ? 'dir' : 'file'),
        parentId,
        name,
        createdAt: now,
        updatedAt: now,
        trashedAt: null,
      };
      working[clone.id] = clone;
      created.push(clone);
      if (source.kind === 'folder') {
        const children = Object.values(state.nodes)
          .filter((child) => child.parentId === sourceId && child.trashedAt === null)
          .sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === 'folder' ? -1 : 1));
        for (const child of children) cloneNode(child.id, clone.id);
      }
    };

    for (const id of ids) {
      if (PROTECTED_IDS.has(id)) continue;
      if (state.nodes[id]) cloneNode(id, targetParentId);
    }

    if (created.length === 0) return { ok: true, count: 0 };
    try {
      await putNodes(created);
    } catch (error) {
      return { ok: false, error: describeStorageError(error) };
    }
    set({ nodes: working, lastError: null });
    return { ok: true, count: created.length, id: created[0]?.id, name: created[0]?.name };
  },

  trash: async (ids) => {
    const state = get();
    const working = { ...state.nodes };
    const changed: VfsNode[] = [];
    const now = Date.now();
    for (const id of ids) {
      const node = working[id];
      if (!node || PROTECTED_IDS.has(id) || node.trashedAt !== null) continue;
      const updated: VfsNode = { ...node, trashedAt: now };
      working[id] = updated;
      changed.push(updated);
    }
    if (changed.length === 0) {
      return { ok: false, error: 'System folders cannot be moved to Trash.' };
    }
    try {
      await putNodes(changed);
    } catch (error) {
      return { ok: false, error: describeStorageError(error) };
    }
    const clipboard = state.clipboard;
    const nextClipboard = clipboard && clipboard.ids.some((id) => ids.includes(id)) ? null : clipboard;
    set({ nodes: working, clipboard: nextClipboard, lastError: null });
    return { ok: true, count: changed.length };
  },

  restore: async (ids) => {
    const state = get();
    const working = { ...state.nodes };
    const changed = new Map<string, VfsNode>();
    const now = Date.now();

    for (const id of ids) {
      const node = working[id];
      if (!node || node.trashedAt === null) continue;
      let parentId = node.parentId;
      while (parentId) {
        const parent = working[parentId];
        if (!parent) break;
        if (parent.trashedAt !== null) {
          const restoredParent: VfsNode = { ...parent, trashedAt: null, updatedAt: now };
          working[parentId] = restoredParent;
          changed.set(parentId, restoredParent);
        }
        parentId = parent.parentId;
      }
      const destination = node.parentId ?? 'student';
      const name = uniqueName(working, destination, node.name, node.id);
      const restored: VfsNode = { ...node, trashedAt: null, name, updatedAt: now };
      working[id] = restored;
      changed.set(id, restored);
    }

    if (changed.size === 0) return { ok: true, count: 0 };
    try {
      await putNodes(Array.from(changed.values()));
    } catch (error) {
      return { ok: false, error: describeStorageError(error) };
    }
    set({ nodes: working, lastError: null });
    return { ok: true, count: changed.size };
  },

  deleteForever: async (ids) => {
    const state = get();
    const toDelete = new Set<string>();
    for (const id of ids) {
      const node = state.nodes[id];
      if (!node || node.trashedAt === null) continue;
      subtreeIds(state.nodes, id).forEach((childId) => toDelete.add(childId));
    }
    if (toDelete.size === 0) return { ok: true, count: 0 };
    try {
      await deleteNodesByIds(Array.from(toDelete));
    } catch (error) {
      return { ok: false, error: describeStorageError(error) };
    }
    const nodes = { ...state.nodes };
    for (const id of toDelete) delete nodes[id];
    set({ nodes, lastError: null });
    return { ok: true, count: toDelete.size };
  },

  emptyTrash: async () => {
    const state = get();
    const toDelete = new Set<string>();
    Object.values(state.nodes).forEach((node) => {
      if (node.trashedAt !== null) subtreeIds(state.nodes, node.id).forEach((id) => toDelete.add(id));
    });
    if (toDelete.size === 0) return { ok: true, count: 0 };
    try {
      await deleteNodesByIds(Array.from(toDelete));
    } catch (error) {
      return { ok: false, error: describeStorageError(error) };
    }
    const nodes = { ...state.nodes };
    for (const id of toDelete) delete nodes[id];
    set({ nodes, lastError: null });
    return { ok: true, count: toDelete.size };
  },

  setClipboard: (clipboard) => set({ clipboard }),

  paste: async (targetParentId) => {
    const state = get();
    const clipboard = state.clipboard;
    if (!clipboard || clipboard.ids.length === 0) {
      return { ok: false, error: 'Nothing is copied or cut.' };
    }
    if (clipboard.mode === 'cut') {
      // Clear clipboard first so nested folders cannot be moved twice.
      set({ clipboard: null });
      return get().move(clipboard.ids, targetParentId);
    }
    return get().copy(clipboard.ids, targetParentId);
  },

  importUpload: async (parentId, file) => {
    const state = get();
    const parent = state.nodes[parentId];
    if (!parent || parent.kind !== 'folder' || parent.trashedAt !== null) {
      return { ok: false, error: 'Open a folder before importing.' };
    }
    if (file.size > MAX_IMPORT_BYTES) {
      return { ok: false, error: 'That file is larger than the 1.5 MB demo limit.' };
    }
    const extensionOk = /\.(md|txt|json|csv|py|js|ts|css|html?|ya?ml|sh|svg|png|jpe?g|webp|gif)$/i.test(file.name);
    if (!extensionOk) {
      return {
        ok: false,
        error: 'This demo imports text, Markdown, JSON, CSV, code, SVG and image files up to 1.5 MB.',
      };
    }
    try {
      const name = sanitizeName(file.name);
      const isSvg = /\.svg$/i.test(name);
      const isRasterImage = /\.(png|jpe?g|webp|gif)$/i.test(name);
      let content: string;
      let mime = mimeForFileName(name);
      if (isRasterImage) {
        content = await readAsDataUrl(file);
        if (file.type.startsWith('image/')) mime = file.type;
      } else {
        content = await readAsText(file);
        if (isSvg) mime = 'image/svg+xml';
        else if (file.type.startsWith('text/')) mime = file.type;
      }
      if (nodeSize(content) > MAX_IMPORT_BYTES) {
        return { ok: false, error: 'That file is larger than the 1.5 MB demo limit.' };
      }
      const finalName = uniqueName(state.nodes, parentId, name);
      const node = makeNode({ id: uid('file'), parentId, name: finalName, kind: 'file', mime, content });
      await putNodes([node]);
      set({ nodes: { ...state.nodes, [node.id]: node }, lastError: null });
      return { ok: true, id: node.id, name: node.name };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : 'Could not import that file.' };
    }
  },

  exportSubtree: (id) => {
    const state = get();
    const root = buildExportTree(state.nodes, id);
    if (!root) return null;
    const payload: ExportFile = {
      format: 'astra-vfs-export',
      version: 1,
      exportedAt: new Date().toISOString(),
      root,
    };
    return JSON.stringify(payload, null, 2);
  },

  importExportJson: async (parentId, raw) => {
    const state = get();
    const parent = state.nodes[parentId];
    if (!parent || parent.kind !== 'folder' || parent.trashedAt !== null) {
      return { ok: false, error: 'Open a folder before importing.' };
    }
    if (raw.length > MAX_IMPORT_TOTAL) {
      return { ok: false, error: 'That import is too large for the demo.' };
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { ok: false, error: 'That file is not valid JSON.' };
    }
    const validated = exportFileSchema.safeParse(parsed);
    if (!validated.success) {
      return {
        ok: false,
        error: 'This is not an Astra export (expected format “astra-vfs-export”, version 1).',
      };
    }
    const root = validated.data.root;
    const metrics = measureExport(root);
    if (metrics.count > MAX_IMPORT_NODES || metrics.bytes > MAX_IMPORT_TOTAL || metrics.depth > 10 || metrics.maxContent > MAX_IMPORT_BYTES) {
      return { ok: false, error: 'That export is too large or nested too deeply for this demo.' };
    }

    const working = { ...state.nodes };
    const created: VfsNode[] = [];
    const now = Date.now();
    const safeMime = (name: string, mime?: string): string => {
      if (mime && /^(text\/|image\/|application\/json$)/.test(mime) && mime.length <= 100) return mime;
      return mimeForFileName(name);
    };

    const createFrom = (source: ExportedNode, targetParent: string) => {
      const name = uniqueName(working, targetParent, sanitizeName(source.name));
      if (source.kind === 'folder') {
        const folder: VfsNode = makeNode({
          id: uid('dir'),
          parentId: targetParent,
          name,
          kind: 'folder',
          createdAt: now,
          updatedAt: now,
        });
        working[folder.id] = folder;
        created.push(folder);
        for (const child of source.children ?? []) createFrom(child, folder.id);
      } else {
        const content = source.content ?? '';
        const file: VfsNode = makeNode({
          id: uid('file'),
          parentId: targetParent,
          name,
          kind: 'file',
          mime: safeMime(name, source.mime),
          content,
          createdAt: now,
          updatedAt: now,
        });
        working[file.id] = file;
        created.push(file);
      }
    };

    createFrom(root, parentId);
    try {
      await putNodes(created);
    } catch (error) {
      return { ok: false, error: describeStorageError(error) };
    }
    set({ nodes: working, lastError: null });
    return { ok: true, count: created.length, id: created[0]?.id, name: created[0]?.name };
  },

  resetFiles: async () => {
    await clearVfsDatabase();
    const seed = buildSeedNodes();
    await replaceAllNodes(seed);
    await writeMeta('seeded-v1', '1');
    set({
      nodes: indexNodes(seed),
      clipboard: null,
      lastError: null,
      storageWarning: isUsingMemoryFallback()
        ? 'IndexedDB is unavailable here, so files live in memory for this tab only.'
        : null,
    });
  },
}));

/** Convenience selector used by Files, Terminal and file associations. */
export function pathOf(nodes: Record<string, VfsNode>, id: string): string {
  return buildPath(nodes, id);
}
