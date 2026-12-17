export const HOME_PATH = '/home/student';

/** Resolve '.', '..' and '~' against a virtual working directory. */
export function normalizePath(input: string, cwd: string = HOME_PATH): string {
  let raw = (input ?? '').trim();
  if (!raw) return normalizePath(cwd);
  if (raw === '~') raw = HOME_PATH;
  else if (raw.startsWith('~/')) raw = `${HOME_PATH}/${raw.slice(2)}`;
  if (!raw.startsWith('/')) raw = `${cwd}/${raw}`;

  const parts = raw.split('/');
  const stack: string[] = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') {
      stack.pop();
    } else {
      stack.push(part);
    }
  }
  return `/${stack.join('/')}`;
}

export function parentPath(path: string): string {
  const normalized = normalizePath(path);
  if (normalized === '/') return '/';
  const index = normalized.lastIndexOf('/');
  return index <= 0 ? '/' : normalized.slice(0, index);
}

export function baseName(path: string): string {
  const normalized = normalizePath(path);
  if (normalized === '/') return '/';
  return normalized.slice(normalized.lastIndexOf('/') + 1);
}

export function joinPath(dir: string, name: string): string {
  return normalizePath(`${normalizePath(dir)}/${name}`);
}

export function compactHome(path: string): string {
  if (path === HOME_PATH) return '~';
  if (path.startsWith(`${HOME_PATH}/`)) return `~${path.slice(HOME_PATH.length)}`;
  return path;
}

export function isPathInside(child: string, ancestor: string): boolean {
  const c = normalizePath(child);
  const a = normalizePath(ancestor);
  if (a === '/') return true;
  return c === a || c.startsWith(`${a}/`);
}
