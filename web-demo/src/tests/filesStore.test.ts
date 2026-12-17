import { beforeEach, describe, expect, it } from 'vitest';
import { MAX_IMPORT_BYTES } from '../config/fileAssociations';
import { useFilesStore } from '../core/filesStore';
import { childrenOf, findByPath } from '../core/vfsUtils';

const store = () => useFilesStore.getState();

beforeEach(async () => {
  await store().init();
  await store().resetFiles();
});

describe('virtual filesystem: seed data', () => {
  it('seeds the student workspace with folders, files and one trashed item', () => {
    const { nodes } = store();
    expect(nodes.root.kind).toBe('folder');
    expect(nodes.student.name).toBe('student');

    const folders = childrenOf(nodes, 'student').map((node) => node.name);
    expect(folders).toEqual(['Documents', 'Downloads', 'Education', 'Notes', 'Pictures', 'Projects']);

    const homeFolder = findByPath(nodes, '/home/student/Documents');
    expect(homeFolder?.id).toBe('dir-documents');
    expect(findByPath(nodes, '/home/student/Documents/welcome.md')?.kind).toBe('file');
    expect(nodes['f-old-timetable'].trashedAt).not.toBeNull();
  });
});

describe('virtual filesystem: create, rename and update', () => {
  it('creates files and folders and resolves collisions instead of overwriting', async () => {
    const folder = await store().createFolder('dir-documents', 'Lab Reports');
    expect(folder.ok).toBe(true);
    const folderId = folder.id!;

    const first = await store().createFile(folderId, 'report.md', '# One');
    const second = await store().createFile(folderId, 'report.md', '# Two');
    expect(first.ok && second.ok).toBe(true);
    expect(first.name).toBe('report.md');
    expect(second.name).toBe('report (2).md');
    expect(store().nodes[second.id!].content).toBe('# Two');
  });

  it('sanitises unsafe characters and empty names', async () => {
    const bad = await store().createFile('dir-documents', 'a/b\\c:d*e?f"g<h>i|j.md', 'x');
    expect(bad.ok).toBe(true);
    const created = store().nodes[bad.id!];
    expect(created.name).not.toMatch(/[\\/:*?"<>|]/);

    const empty = await store().createFile('dir-documents', '...', 'x');
    expect(empty.name).toBe('Untitled');
  });

  it('rejects files above the demo size limit and writes into a missing folder', async () => {
    const tooBig = await store().createFile('dir-documents', 'big.txt', 'x'.repeat(MAX_IMPORT_BYTES + 10));
    expect(tooBig.ok).toBe(false);
    expect(tooBig.error).toContain('1.5 MB');

    const missing = await store().createFile('does-not-exist', 'a.txt', 'a');
    expect(missing.ok).toBe(false);
  });

  it('updates content and size for existing files and via writeFileContent', async () => {
    const created = await store().createFile('dir-documents', 'draft.md', 'short');
    await store().updateContent(created.id!, 'a much longer body');
    expect(store().nodes[created.id!].content).toBe('a much longer body');
    expect(store().nodes[created.id!].size).toBe('a much longer body'.length);

    await store().writeFileContent('dir-documents', 'draft.md', 'replaced');
    expect(store().nodes[created.id!].content).toBe('replaced');
  });

  it('renames items, avoids collisions and protects system folders', async () => {
    const created = await store().createFile('dir-documents', 'alpha.md', 'a');
    await store().createFile('dir-documents', 'beta.md', 'b');

    const renamed = await store().rename(created.id!, 'beta.md');
    expect(renamed.ok).toBe(true);
    expect(renamed.name).toBe('beta (2).md');

    const protectedRename = await store().rename('student', 'hacked');
    expect(protectedRename.ok).toBe(false);
    expect(protectedRename.error).toContain('System folders');
    expect(store().nodes.student.name).toBe('student');
  });
});

describe('virtual filesystem: move, copy and paste', () => {
  it('moves items between folders and refuses moving a folder into its own subtree', async () => {
    const target = await store().createFolder('dir-documents', 'Nested');
    const loop = await store().move(['dir-documents'], target.id!);
    expect(loop.ok).toBe(false);
    expect(loop.error).toContain('inside itself');

    const moved = await store().move(['f-welcome'], target.id!);
    expect(moved.ok).toBe(true);
    expect(store().nodes['f-welcome'].parentId).toBe(target.id);
  });

  it('copies a folder with all descendants using fresh ids', async () => {
    const before = Object.keys(store().nodes).length;
    const copied = await store().copy(['dir-documents'], 'dir-projects');
    expect(copied.ok).toBe(true);
    const copy = store().nodes[copied.id!];
    expect(copy.name).toBe('Documents');
    expect(copy.id).not.toBe('dir-documents');

    const copyChildren = childrenOf(store().nodes, copy.id).map((child) => child.name);
    expect(copyChildren).toContain('welcome.md');
    expect(copyChildren).toContain('class-10-results.csv');
    expect(Object.keys(store().nodes).length).toBeGreaterThan(before + 4);
    // Original stays untouched.
    expect(store().nodes['f-welcome'].parentId).toBe('dir-documents');
  });

  it('supports cut and copy through the clipboard', async () => {
    store().setClipboard({ ids: ['f-welcome'], mode: 'copy' });
    const pastedCopy = await store().paste('dir-notes');
    expect(pastedCopy.ok).toBe(true);
    expect(pastedCopy.name).toBe('welcome.md');
    expect(store().nodes['f-welcome'].parentId).toBe('dir-documents');

    store().setClipboard({ ids: ['f-welcome'], mode: 'cut' });
    const pastedCut = await store().paste('dir-notes');
    expect(pastedCut.ok).toBe(true);
    expect(store().nodes['f-welcome'].parentId).toBe('dir-notes');
    expect(store().clipboard).toBeNull();
  });
});

describe('virtual filesystem: trash and restore', () => {
  it('moves items to trash, restores them and renames when the original slot is taken', async () => {
    const trashed = await store().trash(['f-ideas']);
    expect(trashed.ok).toBe(true);
    expect(store().nodes['f-ideas'].trashedAt).not.toBeNull();
    expect(childrenOf(store().nodes, 'dir-notes').map((n) => n.id)).not.toContain('f-ideas');

    // A new file takes the freed-up name before restore.
    await store().createFile('dir-notes', 'ideas.md', 'new ideas');
    const restored = await store().restore(['f-ideas']);
    expect(restored.ok).toBe(true);
    expect(store().nodes['f-ideas'].trashedAt).toBeNull();
    expect(store().nodes['f-ideas'].name).toBe('ideas (2).md');
  });

  it('protects system folders from the trash and permanently deletes only trashed subtrees', async () => {
    expect((await store().trash(['student'])).ok).toBe(false);
    expect((await store().trash(['root'])).ok).toBe(false);

    // f-old-timetable is seeded as trashed; permanent delete removes it.
    const removed = await store().deleteForever(['f-old-timetable']);
    expect(removed.ok).toBe(true);
    expect(store().nodes['f-old-timetable']).toBeUndefined();

    // Non-trashed items are ignored by deleteForever.
    const ignored = await store().deleteForever(['f-ideas']);
    expect(ignored.count).toBe(0);
    expect(store().nodes['f-ideas']).toBeDefined();

    const emptied = await store().emptyTrash();
    expect(emptied.ok).toBe(true);
    expect(Object.values(store().nodes).some((node) => node.trashedAt !== null)).toBe(false);
  });
});

describe('virtual filesystem: export and validated import', () => {
  it('exports a subtree and re-imports it with schema validation', async () => {
    const json = store().exportSubtree('dir-notes');
    expect(json).not.toBeNull();
    const parsed = JSON.parse(json!);
    expect(parsed.format).toBe('astra-vfs-export');
    expect(parsed.version).toBe(1);

    const imported = await store().importExportJson('dir-projects', json!);
    expect(imported.ok).toBe(true);
    const importedFolder = store().nodes[imported.id!];
    expect(importedFolder.parentId).toBe('dir-projects');
    // "Notes" already exists in Projects only if this test ran twice; resetFiles keeps it unique.
    const names = childrenOf(store().nodes, importedFolder.id).map((node) => node.name);
    expect(names).toEqual(['ideas.md', 'lecture-notes.md']);
  });

  it('rejects malformed, wrong-format, oversized and deeply nested exports without mutating state', async () => {
    const before = Object.keys(store().nodes).length;

    const cases: Array<[string, string]> = [
      ['{not json', 'not valid JSON'],
      [JSON.stringify({ format: 'other', version: 1, root: { name: 'x', kind: 'folder' } }), 'not an Astra export'],
      [JSON.stringify({ format: 'astra-vfs-export', version: 2, root: { name: 'x', kind: 'folder' } }), 'not an Astra export'],
      [
        JSON.stringify({
          format: 'astra-vfs-export',
          version: 1,
          root: { name: 'x', kind: 'folder', extra: 'nope' },
        }),
        'not an Astra export',
      ],
      [
        JSON.stringify({
          format: 'astra-vfs-export',
          version: 1,
          root: { name: 'bad', kind: 'file', content: 'x'.repeat(MAX_IMPORT_BYTES + 5) },
        }),
        'too large',
      ],
    ];

    for (const [raw, expected] of cases) {
      const result = await store().importExportJson('dir-projects', raw);
      expect(result.ok).toBe(false);
      expect(result.error).toContain(expected);
    }

    // Deeply nested folder (>10 levels).
    let deep: Record<string, unknown> = { name: 'leaf', kind: 'file', content: 'x' };
    for (let i = 0; i < 12; i += 1) deep = { name: `level-${i}`, kind: 'folder', children: [deep] };
    const tooDeep = await store().importExportJson(
      'dir-projects',
      JSON.stringify({ format: 'astra-vfs-export', version: 1, root: deep }),
    );
    expect(tooDeep.ok).toBe(false);
    expect(tooDeep.error).toContain('too large or nested too deeply');

    expect(Object.keys(store().nodes).length).toBe(before);
  });

  it('caps oversized raw JSON before parsing', async () => {
    const huge = 'x'.repeat(5_000_001);
    const result = await store().importExportJson('dir-projects', huge);
    expect(result.ok).toBe(false);
    expect(result.error).toContain('too large');
  });
});

describe('virtual filesystem: browser uploads', () => {
  it('imports an allowed text file and rejects unsupported extensions', async () => {
    const txt = new File(['hello from a browser file'], 'upload.txt', { type: 'text/plain' });
    const imported = await store().importUpload('dir-downloads', txt);
    expect(imported.ok).toBe(true);
    expect(imported.name).toBe('upload.txt');
    expect(store().nodes[imported.id!].content).toBe('hello from a browser file');

    const exe = new File(['MZ'], 'tool.exe', { type: 'application/octet-stream' });
    const rejected = await store().importUpload('dir-downloads', exe);
    expect(rejected.ok).toBe(false);
    expect(rejected.error).toContain('This demo imports');
  });

  it('rejects uploads above the size limit before reading them', async () => {
    const big = new File(['x'], 'big.txt', { type: 'text/plain' });
    Object.defineProperty(big, 'size', { value: MAX_IMPORT_BYTES + 1 });
    const result = await store().importUpload('dir-downloads', big);
    expect(result.ok).toBe(false);
    expect(result.error).toContain('1.5 MB');
  });
});
