import { APP_IDS, APP_MANIFEST_MAP, isAppId } from '../../config/appRegistry';
import { useFilesStore } from '../../core/filesStore';
import { formatBytes } from '../../core/format';
import { HOME_PATH, compactHome, normalizePath, parentPath } from '../../core/paths';
import { buildPath, childrenOf, findByPath } from '../../core/vfsUtils';
import { launchApp } from '../../core/windowStore';
import type { VfsNode } from '../../types';

export interface OutLine {
  text: string;
  tone?: 'out' | 'err' | 'ok' | 'muted' | 'accent';
}

export interface CommandResult {
  lines: OutLine[];
  cwd?: string;
  clear?: boolean;
}

/** Split a command line into tokens, respecting single and double quotes. */
export function tokenize(line: string): string[] {
  const tokens: string[] = [];
  const pattern = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(line)) !== null) {
    tokens.push(match[1] ?? match[2] ?? match[3] ?? '');
  }
  return tokens;
}

const FORBIDDEN_OPERATORS = /[|&;<>`]|\$\(/;

/**
 * Minimal, safe Tab completion: completes a unique command name in the first
 * token, or a unique child name in the current virtual folder for arguments.
 * Returns the original input unchanged when there is no single match.
 */
export function completeInput(input: string, cwd: string): string {
  if (!input || /^\s*$/.test(input)) return input;
  const trailingSpace = /\s$/.test(input);
  const parts = input.split(/\s+/).filter(Boolean);

  if (!trailingSpace && parts.length <= 1) {
    const prefix = parts[0] ?? '';
    const matches = COMMAND_HELP.map((entry) => entry.name).filter((name) => name.startsWith(prefix.toLowerCase()));
    return matches.length === 1 ? matches[0] : input;
  }

  const nodes = useFilesStore.getState().nodes;
  const cwdPath = buildPath(nodes, cwd) || HOME_PATH;
  const fragment = trailingSpace ? '' : (parts[parts.length - 1] ?? '');
  const slash = fragment.lastIndexOf('/');
  const dirFragment = slash >= 0 ? fragment.slice(0, slash + 1) : '';
  const nameFragment = slash >= 0 ? fragment.slice(slash + 1) : fragment;

  const dirNode = resolveNode(nodes, cwdPath, dirFragment || '.');
  if (!dirNode || dirNode.kind !== 'folder') return input;
  const matches = childrenOf(nodes, dirNode.id)
    .map((child) => child.name)
    .filter((name) => name.toLowerCase().startsWith(nameFragment.toLowerCase()));
  if (matches.length !== 1) return input;

  const match = matches[0];
  const completed = `${dirFragment}${match}`;
  const rendered = /\s/.test(completed) ? `"${completed}"` : completed;
  const head = trailingSpace ? input.replace(/\s+$/, '') : parts.slice(0, -1).join(' ');
  return `${head ? `${head} ` : ''}${rendered}`;
}

export const COMMAND_HELP: Array<{ name: string; usage: string; description: string }> = [
  { name: 'help', usage: 'help', description: 'Show this list of safe demo commands' },
  { name: 'ls', usage: 'ls [-l] [path]', description: 'List files in a folder' },
  { name: 'cd', usage: 'cd [path]', description: 'Change folder (supports ~, .. and relative paths)' },
  { name: 'pwd', usage: 'pwd', description: 'Print the current virtual path' },
  { name: 'cat', usage: 'cat <file>', description: 'Print a text file' },
  { name: 'mkdir', usage: 'mkdir <name>', description: 'Create a folder in the current folder' },
  { name: 'touch', usage: 'touch <name>', description: 'Create an empty file (or refresh it)' },
  { name: 'rm', usage: 'rm <name>', description: 'Move a file or folder to Trash' },
  { name: 'echo', usage: 'echo <words…>', description: 'Print words back' },
  { name: 'tree', usage: 'tree [path]', description: 'Show a small folder tree' },
  { name: 'open', usage: 'open <app>', description: `Open a desktop app: ${APP_IDS.join(', ')}` },
  { name: 'history', usage: 'history', description: 'Show commands you have typed this session' },
  { name: 'astrafetch', usage: 'astrafetch', description: 'Show a friendly demo system summary' },
  { name: 'whoami', usage: 'whoami', description: 'Print the demo user name' },
  { name: 'date', usage: 'date', description: 'Print the current date and time' },
  { name: 'uname', usage: 'uname [-a]', description: 'Show honest session details (not a real kernel)' },
  { name: 'clear', usage: 'clear', description: 'Clear the terminal screen' },
];

/** Resolve a user-supplied path against a real virtual path (not a node id). */
function resolveNode(nodes: Record<string, VfsNode>, basePath: string, input: string): VfsNode | null {
  return findByPath(nodes, normalizePath(input || '.', basePath));
}

function printTree(nodes: Record<string, VfsNode>, id: string, prefix: string, depth: number, budget: { left: number }, lines: OutLine[]) {
  if (depth > 3 || budget.left <= 0) return;
  const kids = childrenOf(nodes, id);
  for (let i = 0; i < kids.length; i += 1) {
    if (budget.left <= 0) {
      lines.push({ text: `${prefix}… (more items hidden)`, tone: 'muted' });
      return;
    }
    const kid = kids[i];
    const last = i === kids.length - 1;
    budget.left -= 1;
    lines.push({ text: `${prefix}${last ? '└── ' : '├── '}${kid.name}${kid.kind === 'folder' ? '/' : ''}`, tone: kid.kind === 'folder' ? 'accent' : 'out' });
    if (kid.kind === 'folder') printTree(nodes, kid.id, `${prefix}${last ? '    ' : '│   '}`, depth + 1, budget, lines);
  }
}

const ASH = [
  '        ✦        ',
  '      ╱   ╲      ',
  '  ───╱  ✦  ╲───  ',
  '      ╲   ╱      ',
  '        ✦        ',
];

/**
 * The Terminal interpreter. Every command is a hand-written handler that only
 * touches the virtual filesystem store or opens whitelisted apps. There is no
 * eval, no shell execution and no host access of any kind.
 */
export async function executeCommand(line: string, cwd: string, history: string[] = []): Promise<CommandResult> {
  const raw = line.trim();
  if (!raw) return { lines: [] };

  if (FORBIDDEN_OPERATORS.test(raw)) {
    return {
      lines: [
        {
          text: 'Shell operators (pipes, redirects, ;, &&, $(), backticks) are not supported in this learning sandbox.',
          tone: 'err',
        },
      ],
    };
  }

  const tokens = tokenize(raw);
  const command = (tokens[0] ?? '').toLowerCase();
  const args = tokens.slice(1);
  const store = useFilesStore.getState();
  const nodes = store.nodes;
  const cwdNode = nodes[cwd];

  if (!cwdNode) {
    return { lines: [{ text: 'Current folder is missing. Run “cd ~” to return home.', tone: 'err' }], cwd: 'student' };
  }
  // `cwd` is a VFS node id; relative paths need the matching path string.
  const cwdPath = buildPath(nodes, cwd) || HOME_PATH;

  switch (command) {
    case 'help':
    case '?': {
      const lines: OutLine[] = [
        { text: 'Astra learning terminal — allowlisted commands only', tone: 'accent' },
        { text: 'No real shell runs here. Nothing touches your computer.', tone: 'muted' },
        { text: '', tone: 'out' },
      ];
      for (const entry of COMMAND_HELP) {
        lines.push({ text: `  ${entry.usage.padEnd(24)} ${entry.description}`, tone: 'out' });
      }
      lines.push({ text: '', tone: 'out' });
      lines.push({ text: 'Tip: press Tab to complete a command or file name. Quotes keep spaces together — cd "My Folder".', tone: 'muted' });
      return { lines };
    }

    case 'pwd':
      return { lines: [{ text: buildPath(nodes, cwd) || '/' }] };

    case 'whoami':
      return { lines: [{ text: 'student', tone: 'out' }] };

    case 'date':
      return { lines: [{ text: new Date().toString(), tone: 'out' }] };

    case 'echo':
      return { lines: [{ text: args.join(' '), tone: 'out' }] };

    case 'uname': {
      const all = args.includes('-a');
      return {
        lines: [
          {
            text: all
              ? 'AstraOS-demo 2.0 student@astra (browser simulation — no real kernel)'
              : 'AstraOS-demo',
            tone: 'out',
          },
        ],
      };
    }

    case 'cd': {
      const target = args.join(' ').trim() || '~';
      if (FORBIDDEN_OPERATORS.test(target)) {
        return { lines: [{ text: 'That does not look like a folder name.', tone: 'err' }] };
      }
      const node = resolveNode(nodes, cwdPath, target);
      if (!node) return { lines: [{ text: `cd: no such folder: ${target}`, tone: 'err' }] };
      if (node.kind !== 'folder') return { lines: [{ text: `cd: not a folder: ${target}`, tone: 'err' }] };
      return { lines: [], cwd: node.id };
    }

    case 'ls':
    case 'll': {
      const long = command === 'll' || args.some((arg) => /^-\w*l/.test(arg));
      const pathArg = args.filter((arg) => !arg.startsWith('-')).join(' ').trim() || '.';
      const node = resolveNode(nodes, cwdPath, pathArg);
      if (!node) return { lines: [{ text: `ls: cannot access “${pathArg}”: no such file or folder`, tone: 'err' }] };
      if (node.kind === 'file') return { lines: [{ text: node.name, tone: 'out' }] };
      const kids = childrenOf(nodes, node.id);
      if (kids.length === 0) return { lines: [{ text: '(empty folder)', tone: 'muted' }] };
      const lines: OutLine[] = kids.map((kid) => ({
        text:
          kid.kind === 'folder'
            ? `${kid.name}/`
            : long
              ? `${kid.name.padEnd(26)} ${formatBytes(kid.size).padStart(8)}`
              : kid.name,
        tone: kid.kind === 'folder' ? 'accent' : 'out',
      }));
      return { lines };
    }

    case 'cat': {
      const target = args.join(' ').trim();
      if (!target) return { lines: [{ text: 'usage: cat <file>', tone: 'err' }] };
      const node = resolveNode(nodes, cwdPath, target);
      if (!node) return { lines: [{ text: `cat: ${target}: no such file`, tone: 'err' }] };
      if (node.kind === 'folder') return { lines: [{ text: `cat: ${target}: is a folder`, tone: 'err' }] };
      if (node.mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg)$/i.test(node.name)) {
        return { lines: [{ text: `cat: ${node.name} is an image — open it in Media to view it.`, tone: 'err' }] };
      }
      const content = node.content;
      if (!content) return { lines: [{ text: '(empty file)', tone: 'muted' }] };
      const chunks = content.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n').slice(0, 200);
      return { lines: chunks.map((text) => ({ text: text || ' ', tone: 'out' as const })) };
    }

    case 'mkdir': {
      const name = args.join(' ').trim();
      if (!name) return { lines: [{ text: 'usage: mkdir <name>', tone: 'err' }] };
      if (name.includes('/')) return { lines: [{ text: 'mkdir: create one folder at a time in the current folder.', tone: 'err' }] };
      const result = executeMutation(() => store.createFolder(cwd, name));
      return result;
    }

    case 'touch': {
      const name = args.join(' ').trim();
      if (!name) return { lines: [{ text: 'usage: touch <name>', tone: 'err' }] };
      if (name.includes('/')) return { lines: [{ text: 'touch: create one file at a time in the current folder.', tone: 'err' }] };
      const existing = resolveNode(nodes, cwdPath, name);
      if (existing) {
        return { lines: [{ text: `touch: ${existing.name} already exists — open Notes to edit files.`, tone: 'muted' }] };
      }
      return executeMutation(() => store.createFile(cwd, name, ''));
    }

    case 'rm': {
      const target = args.filter((arg) => !arg.startsWith('-')).join(' ').trim();
      if (!target) return { lines: [{ text: 'usage: rm <name>  (moves the item to Trash)', tone: 'err' }] };
      const node = resolveNode(nodes, cwdPath, target);
      if (!node) return { lines: [{ text: `rm: ${target}: no such file or folder`, tone: 'err' }] };
      if (node.id === 'root' || node.id === 'home' || node.id === 'student') {
        const label = node.id === 'root' ? '/' : node.name;
        return { lines: [{ text: `rm: ${label} is a protected folder`, tone: 'err' }] };
      }
      const path = normalizePath(target, cwdPath);
      if (path === '/' || path === HOME_PATH || path === '/home' || node.id === cwd) {
        return { lines: [{ text: `rm: cannot remove “${target}” from here`, tone: 'err' }] };
      }
      return executeMutation(() => store.trash([node.id]), `Moved “${node.name}” to Trash. Restore it from Files.`);
    }

    case 'tree': {
      const target = args.join(' ').trim() || '.';
      const node = resolveNode(nodes, cwdPath, target);
      if (!node) return { lines: [{ text: `tree: ${target}: no such folder`, tone: 'err' }] };
      if (node.kind !== 'folder') return { lines: [{ text: node.name, tone: 'out' }] };
      const lines: OutLine[] = [{ text: `${compactHome(buildPath(nodes, node.id)) || '~'}`, tone: 'accent' }];
      printTree(nodes, node.id, '', 0, { left: 70 }, lines);
      return { lines };
    }

    case 'open':
    case 'launch': {
      const appArg = (args[0] ?? '').toLowerCase();
      if (!appArg) {
        return {
          lines: [
            { text: 'usage: open <app>', tone: 'err' },
            { text: `apps: ${APP_IDS.join(', ')}`, tone: 'muted' },
          ],
        };
      }
      if (!isAppId(appArg)) {
        return {
          lines: [
            { text: `open: unknown app “${appArg}”`, tone: 'err' },
            { text: `try: ${APP_IDS.join(', ')}`, tone: 'muted' },
          ],
        };
      }
      const extra = args.slice(1).join(' ').trim();
      let payload: { path?: string } | undefined;
      if (extra) {
        const target = resolveNode(nodes, cwdPath, extra);
        if (!target) {
          return { lines: [{ text: `open: no such file or folder: ${extra}`, tone: 'err' }] };
        }
        payload = { path: buildPath(nodes, target.id) };
      }
      launchApp(appArg, payload);
      return { lines: [{ text: `Opening ${APP_MANIFEST_MAP[appArg].name}…`, tone: 'ok' }] };
    }

    case 'history': {
      if (history.length === 0) return { lines: [{ text: '(no commands yet)', tone: 'muted' }] };
      return { lines: history.slice(-40).map((item, index) => ({ text: `${String(history.length - Math.min(history.length, 40) + index + 1).padStart(3)}  ${item}`, tone: 'out' })) };
    }

    case 'clear':
      return { lines: [], clear: true };

    case 'astrafetch':
    case 'neofetch': {
      const fileCount = Object.values(nodes).filter((node) => node.kind === 'file' && node.trashedAt === null).length;
      const locale = typeof document !== 'undefined' ? document.documentElement.lang || 'en' : 'en';
      const info = [
        'student@astra',
        '──────────────',
        'OS: Astra OS concept · Web Demo 2.0',
        'Status: Phase 1A infrastructure alpha',
        'Base (planned): Debian Stable + KDE Plasma',
        'Host: Your browser — not a real kernel',
        `Files: ${fileCount} virtual files`,
        `Locale: ${locale}`,
        'Uptime: since this page loaded',
        'Tip: type help, ls or open education',
      ];
      const lines: OutLine[] = [];
      const rows = Math.max(ASH.length, info.length);
      for (let i = 0; i < rows; i += 1) {
        lines.push({ text: `${(ASH[i] ?? '                 ').padEnd(20)} ${info[i] ?? ''}`.trimEnd(), tone: i < ASH.length ? 'accent' : 'out' });
      }
      return { lines };
    }

    case 'sudo':
    case 'su':
      return {
        lines: [{ text: `Nice try! “${command}” is not available here — this sandbox has no real system permissions.`, tone: 'err' }],
      };

    case 'exit':
    case 'logout':
      return { lines: [{ text: 'This is a demo terminal — close the window with the × button instead.', tone: 'muted' }] };

    default:
      return {
        lines: [
          { text: `${command}: command not found`, tone: 'err' },
          { text: 'Type “help” to see the safe commands this learning terminal understands.', tone: 'muted' },
        ],
      };
  }
}

async function executeMutation(
  action: () => Promise<{ ok: boolean; error?: string; name?: string }>,
  successMessage?: string,
): Promise<CommandResult> {
  const result = await action();
  if (!result.ok) return { lines: [{ text: result.error ?? 'That did not work.', tone: 'err' }] };
  return { lines: successMessage ? [{ text: successMessage, tone: 'ok' }] : [] };
}

/** Resolve a payload path to a starting folder id for the Terminal. */
export function startingFolderFor(path: string | undefined): string {
  const nodes = useFilesStore.getState().nodes;
  if (!path) return 'student';
  const normalized = normalizePath(path, HOME_PATH);
  let node = findByPath(nodes, normalized);
  if (node && node.kind === 'file') node = findByPath(nodes, parentPath(normalized));
  if (node && node.kind === 'folder' && node.trashedAt === null) return node.id;
  return 'student';
}
