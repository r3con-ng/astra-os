import { beforeAll, describe, expect, it } from 'vitest';
import { completeInput, executeCommand, startingFolderFor, tokenize } from '../apps/terminal/interpreter';
import { useFilesStore } from '../core/filesStore';

beforeAll(async () => {
  await useFilesStore.getState().init();
});

const text = (result: Awaited<ReturnType<typeof executeCommand>>) => result.lines.map((line) => line.text).join('\n');

describe('tokenize', () => {
  it('keeps quoted groups together and ignores extra whitespace', () => {
    expect(tokenize('  mkdir   "My Folder"  \'second one\' plain ')).toEqual(['mkdir', 'My Folder', 'second one', 'plain']);
  });

  it('returns an empty list for blank input', () => {
    expect(tokenize('   ')).toEqual([]);
  });
});

describe('terminal interpreter: safe read-only commands', () => {
  it('answers help, whoami, pwd, echo and uname', async () => {
    const help = await executeCommand('help', 'student');
    expect(text(help)).toContain('Astra learning terminal');
    expect(text(help)).toContain('mkdir');

    expect(text(await executeCommand('whoami', 'student'))).toBe('student');
    expect(text(await executeCommand('pwd', 'student'))).toBe('/home/student');
    expect(text(await executeCommand('pwd', 'dir-documents'))).toBe('/home/student/Documents');
    expect(text(await executeCommand('echo hello   there', 'student'))).toBe('hello there');
    expect(text(await executeCommand('uname -a', 'student'))).toContain('browser simulation');
  });

  it('lists folders and reads text files, refusing images', async () => {
    const home = text(await executeCommand('ls', 'student'));
    expect(home).toContain('Documents/');
    expect(home).toContain('Notes/');

    const docs = text(await executeCommand('ls Documents', 'student'));
    expect(docs).toContain('welcome.md');

    const cat = text(await executeCommand('cat Documents/welcome.md', 'student'));
    expect(cat.length).toBeGreaterThan(10);
    expect(text(await executeCommand('cat Documents', 'student'))).toContain('is a folder');
  });

  it('changes directory through cd and refuses files', async () => {
    const moved = await executeCommand('cd Documents', 'student');
    expect(moved.lines).toEqual([]);
    expect(moved.cwd).toBe('dir-documents');

    const up = await executeCommand('cd ..', 'dir-documents');
    expect(up.cwd).toBe('student');

    const tilde = await executeCommand('cd ~', 'dir-documents');
    expect(tilde.cwd).toBe('student');

    const file = await executeCommand('cd welcome.md', 'student');
    expect(text(file)).toContain('no such folder');
    expect(file.cwd).toBeUndefined();
  });

  it('shows a tree bounded by depth and node budget', async () => {
    const tree = await executeCommand('tree', 'student');
    const out = text(tree);
    expect(out).toContain('Documents/');
    expect(out).toContain('welcome.md');
    expect(tree.lines.length).toBeLessThan(80);
  });
});

describe('terminal interpreter: Tab completion', () => {
  it('completes unique command names and leaves ambiguous prefixes alone', () => {
    expect(completeInput('he', 'student')).toBe('help');
    expect(completeInput('pw', 'student')).toBe('pwd');
    expect(completeInput('c', 'student')).toBe('c');
    expect(completeInput('cat', 'student')).toBe('cat');
    expect(completeInput('', 'student')).toBe('');
  });

  it('completes a unique child name in the current virtual folder', async () => {
    const created = await useFilesStore.getState().createFile('dir-documents', 'unique-notes-file.md', 'hello');
    expect(created.ok).toBe(true);
    const cwd = startingFolderFor('/home/student/Documents');

    expect(completeInput('cat wel', cwd)).toBe('cat welcome.md');
    expect(completeInput('cat class-10', cwd)).toBe('cat class-10-results.csv');
    expect(completeInput('cat unique', cwd)).toBe('cat unique-notes-file.md');

    // Ambiguous prefixes and empty fragments with multiple matches stay untouched.
    const second = await useFilesStore.getState().createFile('dir-documents', 'unique-other-file.md', 'hello');
    expect(completeInput('cat unique', cwd)).toBe('cat unique');
    expect(completeInput('cat ', cwd)).toBe('cat ');

    const store = useFilesStore.getState();
    await store.trash([created.id!, second.id!]);
    await store.emptyTrash();
  });

  it('completes unique directory paths and quotes names containing spaces', async () => {
    const folder = await useFilesStore.getState().createFolder('dir-documents', 'My Folder');
    expect(folder.ok).toBe(true);
    await useFilesStore.getState().createFile(folder.id!, 'inside.txt', 'x');

    expect(completeInput('cd My', 'dir-documents')).toBe('cd "My Folder"');
    // A trailing space completes the only entry in the quoted folder.
    expect(completeInput('cat ', folder.id!)).toBe('cat inside.txt');

    const store = useFilesStore.getState();
    await store.trash([folder.id!]);
    await store.emptyTrash();
  });

  it('never completes outside the virtual filesystem', () => {
    expect(completeInput('cat ../../etc/pa', 'dir-documents')).toBe('cat ../../etc/pa');
    expect(completeInput('cat /etc/passwd', 'student')).toBe('cat /etc/passwd');
  });
});

describe('terminal interpreter: security boundaries', () => {
  it.each(['ls | cat /etc/passwd', 'cat a > b', 'echo $(whoami)', 'ls; rm -rf /', 'echo `id`', 'a && b'])(
    'rejects shell operator payload %s',
    async (payload) => {
      const result = await executeCommand(payload, 'student');
      expect(result.lines[0]?.tone).toBe('err');
      expect(text(result)).toContain('not supported');
    },
  );

  it('refuses sudo, su, exit and unknown commands with guidance', async () => {
    expect(text(await executeCommand('sudo apt install', 'student'))).toContain('not available');
    expect(text(await executeCommand('su', 'student'))).toContain('not available');
    expect(text(await executeCommand('exit', 'student'))).toContain('demo terminal');
    const unknown = await executeCommand('rm -rf /', 'student');
    // `rm` ignores flags, so it targets `/` and is refused as a protected path.
    expect(unknown.lines[0]?.tone).toBe('err');
    const missing = await executeCommand('definitelynotacommand', 'student');
    expect(text(missing)).toContain('command not found');
  });

  it('protects the home folder and system folders from rm', async () => {
    for (const target of ['~', '/', '/home', 'Documents/..']) {
      const result = await executeCommand(`rm ${target}`, 'student');
      expect(result.lines[0]?.tone).toBe('err');
    }
  });

  it('does not open unknown apps', async () => {
    const result = await executeCommand('open hacktool', 'student');
    expect(result.lines[0]?.tone).toBe('err');
    expect(text(result)).toContain('unknown app');
  });
});

describe('terminal interpreter: virtual filesystem mutations', () => {
  it('creates, writes and trashes items only inside the virtual store', async () => {
    const cwd = startingFolderFor('/home/student/Documents');
    expect(cwd).toBe('dir-documents');

    const before = useFilesStore.getState().nodes['dir-documents'];
    expect(before.kind).toBe('folder');

    const mkdir = await executeCommand('mkdir "Terminal Test"', 'dir-documents');
    expect(mkdir.lines).toEqual([]);
    const created = Object.values(useFilesStore.getState().nodes).find((node) => node.name === 'Terminal Test');
    expect(created && created.parentId).toBe('dir-documents');

    const touch = await executeCommand('touch terminal-file.txt', 'dir-documents');
    expect(touch.lines).toEqual([]);
    const touchAgain = await executeCommand('touch terminal-file.txt', 'dir-documents');
    expect(text(touchAgain)).toContain('already exists');

    const createdDir = Object.values(useFilesStore.getState().nodes).find((node) => node.name === 'Terminal Test');
    expect(createdDir).toBeDefined();
    const rm = await executeCommand('rm terminal-file.txt', 'dir-documents');
    expect(rm.lines[0]?.tone).toBe('ok');
    expect(text(rm)).toContain('Trash');

    const removed = Object.values(useFilesStore.getState().nodes).find((node) => node.name === 'terminal-file.txt');
    expect(removed?.trashedAt).not.toBeNull();

    // Clean up so the virtual store stays close to its seeded state.
    const trashIds = [created?.id, removed?.id].filter((id): id is string => Boolean(id));
    await useFilesStore.getState().deleteForever(trashIds);
  });

  it('rejects slash-containing mkdir and touch names and reports failures cleanly', async () => {
    expect(text(await executeCommand('mkdir a/b', 'student'))).toContain('one folder at a time');
    expect(text(await executeCommand('touch a/b', 'student'))).toContain('one file at a time');
    expect(text(await executeCommand('rm', 'student'))).toContain('usage: rm');
  });
});
