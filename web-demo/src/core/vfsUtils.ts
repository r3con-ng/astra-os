import { mimeForFileName } from '../config/fileAssociations';
import type { VfsNode } from '../types';

export const PROTECTED_IDS = new Set(['root', 'home', 'student']);

export function childrenOf(
  nodes: Record<string, VfsNode>,
  parentId: string,
  opts: { includeTrashed?: boolean } = {},
): VfsNode[] {
  return Object.values(nodes)
    .filter((node) => node.parentId === parentId && (opts.includeTrashed || node.trashedAt === null))
    .sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
    });
}

export function childrenTrashed(nodes: Record<string, VfsNode>): VfsNode[] {
  return Object.values(nodes)
    .filter((node) => node.trashedAt !== null)
    .sort((a, b) => (b.trashedAt ?? 0) - (a.trashedAt ?? 0));
}

export function findChild(
  nodes: Record<string, VfsNode>,
  parentId: string,
  name: string,
  excludeId?: string,
): VfsNode | undefined {
  const needle = name.trim().toLowerCase();
  return Object.values(nodes).find(
    (node) =>
      node.parentId === parentId &&
      node.id !== excludeId &&
      node.trashedAt === null &&
      node.name.trim().toLowerCase() === needle,
  );
}

export function buildPath(nodes: Record<string, VfsNode>, id: string): string {
  const parts: string[] = [];
  let cursor: VfsNode | undefined = nodes[id];
  let guard = 0;
  while (cursor && cursor.id !== 'root' && guard < 64) {
    if (cursor.name) parts.unshift(cursor.name);
    cursor = cursor.parentId ? nodes[cursor.parentId] : undefined;
    guard += 1;
  }
  return `/${parts.join('/')}`;
}

export function findByPath(nodes: Record<string, VfsNode>, path: string): VfsNode | null {
  const segments = path.split('/').filter(Boolean);
  let current: VfsNode | undefined = nodes['root'];
  if (!current) return null;
  for (const segment of segments) {
    const next = Object.values(nodes).find(
      (node) => node.parentId === current!.id && node.trashedAt === null && node.name === segment,
    );
    if (!next) return null;
    current = next;
  }
  return current ?? null;
}

/** Collect a node plus all descendants regardless of trash state. */
export function subtreeIds(nodes: Record<string, VfsNode>, rootId: string): string[] {
  const result: string[] = [];
  const stack = [rootId];
  while (stack.length) {
    const id = stack.pop()!;
    if (result.includes(id)) continue;
    result.push(id);
    for (const node of Object.values(nodes)) {
      if (node.parentId === id) stack.push(node.id);
    }
  }
  return result;
}

export function isDescendant(nodes: Record<string, VfsNode>, candidateId: string, ancestorId: string): boolean {
  return subtreeIds(nodes, ancestorId).includes(candidateId);
}

/** Windows-style collision handling: “Notes.md” → “Notes (2).md”. */
export function uniqueName(
  nodes: Record<string, VfsNode>,
  parentId: string,
  desired: string,
  excludeId?: string,
): string {
  const clean = sanitizeName(desired);
  if (!findChild(nodes, parentId, clean, excludeId)) return clean;
  const dot = clean.lastIndexOf('.');
  const hasExt = dot > 0;
  const stem = hasExt ? clean.slice(0, dot) : clean;
  const ext = hasExt ? clean.slice(dot) : '';
  for (let i = 2; i < 500; i += 1) {
    const candidate = `${stem} (${i})${ext}`;
    if (!findChild(nodes, parentId, candidate, excludeId)) return candidate;
  }
  return `${stem} (${Date.now()})${ext}`;
}

export function sanitizeName(raw: string): string {
  // eslint-disable-next-line no-control-regex
  const stripped = (raw ?? '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim();
  const clean = stripped.replace(/^\.+$/, '');
  if (!clean) return 'Untitled';
  return clean.slice(0, 120);
}

export function textSize(content: string): number {
  return new TextEncoder().encode(content).length;
}

export function nodeSize(content: string): number {
  try {
    return new Blob([content]).size;
  } catch {
    return content.length;
  }
}

export function makeNode(input: Partial<VfsNode> & Pick<VfsNode, 'id' | 'name' | 'kind' | 'parentId'>): VfsNode {
  const now = input.createdAt ?? Date.now();
  const kind = input.kind;
  const mime = input.mime ?? (kind === 'folder' ? 'inode/directory' : mimeForFileName(input.name));
  const content = input.content ?? '';
  return {
    id: input.id,
    parentId: input.parentId,
    name: input.name,
    kind,
    mime,
    content,
    size: input.size ?? (kind === 'folder' ? 0 : nodeSize(content)),
    createdAt: now,
    updatedAt: input.updatedAt ?? now,
    trashedAt: input.trashedAt ?? null,
  };
}

export function totalSize(nodes: Record<string, VfsNode>): number {
  return Object.values(nodes).reduce((sum, node) => sum + (node.kind === 'file' ? node.size : 0), 0);
}

export function isTextPreviewable(node: VfsNode): boolean {
  if (node.kind !== 'file') return false;
  return (
    node.mime.startsWith('text/') ||
    node.mime === 'application/json' ||
    node.mime === 'text/markdown' ||
    node.mime === 'text/csv' ||
    /\.(md|txt|json|csv|py|js|ts|css|html|ya?ml|sh)$/i.test(node.name)
  );
}
