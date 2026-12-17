import { describe, expect, it } from 'vitest';
import {
  HOME_PATH,
  baseName,
  compactHome,
  isPathInside,
  joinPath,
  normalizePath,
  parentPath,
} from '../core/paths';
import {
  childrenOf,
  childrenTrashed,
  findByPath,
  makeNode,
  sanitizeName,
  subtreeIds,
  totalSize,
  uniqueName,
} from '../core/vfsUtils';
import type { VfsNode } from '../types';

describe('paths', () => {
  it('normalises relative segments, dot-dot and tilde', () => {
    expect(normalizePath('~/Documents/../Pictures')).toBe('/home/student/Pictures');
    expect(normalizePath('notes/today.md', '/home/student/Documents')).toBe('/home/student/Documents/notes/today.md');
    expect(normalizePath('../../..', '/home/student')).toBe('/');
    expect(normalizePath('')).toBe(HOME_PATH);
    expect(normalizePath('.', '/home/student/Desktop')).toBe('/home/student/Desktop');
  });

  it('never lets dot-dot climb above the virtual root', () => {
    expect(normalizePath('/../../../etc/passwd')).toBe('/etc/passwd');
  });

  it('computes parent, base and joined paths', () => {
    expect(parentPath('/home/student/Documents/a.md')).toBe('/home/student/Documents');
    expect(parentPath('/')).toBe('/');
    expect(baseName('/home/student/Documents/a.md')).toBe('a.md');
    expect(baseName('/')).toBe('/');
    expect(joinPath('/home/student', 'Pictures')).toBe('/home/student/Pictures');
  });

  it('compacts the home folder for display and checks containment', () => {
    expect(compactHome('/home/student')).toBe('~');
    expect(compactHome('/home/student/Desktop')).toBe('~/Desktop');
    expect(compactHome('/home/other')).toBe('/home/other');
    expect(isPathInside('/home/student/Desktop', '/home/student')).toBe(true);
    expect(isPathInside('/home/student', '/home/student')).toBe(true);
    expect(isPathInside('/home/student2', '/home/student')).toBe(false);
    expect(isPathInside('/home/student/Docs', '/')).toBe(true);
  });
});

describe('vfsUtils', () => {
  const root = makeNode({ id: 'root', parentId: null, name: '', kind: 'folder' });
  const home = makeNode({ id: 'home', parentId: 'root', name: 'home', kind: 'folder' });
  const student = makeNode({ id: 'student', parentId: 'home', name: 'student', kind: 'folder' });
  const docs = makeNode({ id: 'docs', parentId: 'student', name: 'Documents', kind: 'folder' });
  const pictures = makeNode({ id: 'pics', parentId: 'student', name: 'Pictures', kind: 'folder' });
  const bFile = makeNode({ id: 'b', parentId: 'docs', name: 'beta.md', kind: 'file', content: 'beta' });
  const aFile = makeNode({ id: 'a', parentId: 'docs', name: 'Alpha.md', kind: 'file', content: 'alpha' });
  const trashed = { ...makeNode({ id: 't', parentId: 'docs', name: 'old.txt', kind: 'file', content: 'old' }), trashedAt: 1000 };
  const nodes: Record<string, VfsNode> = Object.fromEntries(
    [root, home, student, docs, pictures, bFile, aFile, trashed].map((n) => [n.id, n]),
  );

  it('sorts children folders first, then by numeric name', () => {
    expect(childrenOf(nodes, 'student').map((n) => n.id)).toEqual(['docs', 'pics']);
    expect(childrenOf(nodes, 'docs').map((n) => n.name)).toEqual(['Alpha.md', 'beta.md']);
    expect(childrenTrashed(nodes).map((n) => n.id)).toEqual(['t']);
  });

  it('finds nodes by path and builds paths from ids', () => {
    expect(findByPath(nodes, '/home/student/Documents/beta.md')?.id).toBe('b');
    expect(findByPath(nodes, '/home/student/Documents/old.txt')).toBeNull();
    expect(findByPath(nodes, '/home/student/Missing')).toBeNull();
    expect(findByPath(nodes, '/home/student')).toMatchObject({ id: 'student', kind: 'folder' });
    expect(childrenOf(nodes, 'docs', { includeTrashed: true }).map((n) => n.id)).toEqual(['a', 'b', 't']);
  });

  it('sanitises unsafe file names and resolves collisions', () => {
    expect(sanitizeName('  my:bad/name?.md  ')).toBe('my bad name .md');
    expect(sanitizeName('....')).toBe('Untitled');
    expect(sanitizeName('a'.repeat(200))).toHaveLength(120);
    expect(uniqueName(nodes, 'docs', 'beta.md')).toBe('beta (2).md');
    expect(uniqueName(nodes, 'docs', 'beta.md', 'b')).toBe('beta.md');
    expect(uniqueName(nodes, 'student', 'Documents')).toBe('Documents (2)');
  });

  it('collects subtree ids and totals file sizes', () => {
    expect(subtreeIds(nodes, 'student').sort()).toEqual(['a', 'b', 'docs', 'pics', 'student', 't']);
    expect(subtreeIds(nodes, 't')).toEqual(['t']);
    expect(totalSize(nodes)).toBeGreaterThan(0);
  });
});
