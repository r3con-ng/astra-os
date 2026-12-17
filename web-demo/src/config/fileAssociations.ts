import type { AppPayload } from '../types';

export interface FileAssociation {
  label: string;
  match: RegExp;
  target: 'notes' | 'media' | 'browser' | 'terminal' | 'education';
}

const ASSOCIATIONS: FileAssociation[] = [
  { label: 'Notes', match: /\.(md|txt)$/i, target: 'notes' },
  { label: 'Media', match: /\.(svg|png|jpe?g|webp|gif)$/i, target: 'media' },
  { label: 'Browser', match: /\.html?$/i, target: 'browser' },
  { label: 'Terminal', match: /\.(py|sh|json|csv|ya?ml)$/i, target: 'terminal' },
];

/**
 * File associations map a virtual file URI to an app launch request.
 * They never touch the host operating system.
 */
export function resolveAssociation(name: string): FileAssociation | null {
  return ASSOCIATIONS.find((association) => association.match.test(name)) ?? null;
}

const TEXT_MIMES: Record<string, string> = {
  md: 'text/markdown',
  txt: 'text/plain',
  json: 'application/json',
  csv: 'text/csv',
  py: 'text/x-python',
  js: 'text/javascript',
  ts: 'text/typescript',
  css: 'text/css',
  html: 'text/html',
  htm: 'text/html',
  svg: 'image/svg+xml',
  yml: 'text/yaml',
  yaml: 'text/yaml',
  sh: 'text/x-shellscript',
};

const IMAGE_MIMES: Record<string, string> = {
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
};

export function extensionOf(name: string): string {
  const index = name.lastIndexOf('.');
  if (index <= 0 || index === name.length - 1) return '';
  return name.slice(index + 1).toLowerCase();
}

export function mimeForFileName(name: string): string {
  const ext = extensionOf(name);
  return IMAGE_MIMES[ext] ?? TEXT_MIMES[ext] ?? 'text/plain';
}

export function isImageMime(mime: string): boolean {
  return mime.startsWith('image/');
}

export const MAX_IMPORT_BYTES = 1_500_000;

export function payloadForFile(nodeId: string, name: string, path: string): { app: FileAssociation['target']; payload: AppPayload } | null {
  const association = resolveAssociation(name);
  if (!association) return null;
  switch (association.target) {
    case 'notes':
      return { app: 'notes', payload: { noteId: nodeId, path } };
    case 'media':
      return { app: 'media', payload: { path } };
    case 'browser':
      return { app: 'browser', payload: { path, url: `astra://file${path}` } };
    case 'terminal':
      return { app: 'terminal', payload: { path } };
    default:
      return null;
  }
}
