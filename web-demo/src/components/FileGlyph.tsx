import {
  FileCode2,
  FileImage,
  FileJson,
  FileQuestion,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderOpen,
} from 'lucide-react';
import type { VfsNode } from '../types';

interface FileGlyphProps {
  node: Pick<VfsNode, 'name' | 'kind' | 'mime'>;
  size?: number;
  open?: boolean;
}

type Tone = 'folder' | 'doc' | 'code' | 'data' | 'image' | 'other';

function toneFor(node: Pick<VfsNode, 'name' | 'kind' | 'mime'>): Tone {
  if (node.kind === 'folder') return 'folder';
  const name = node.name.toLowerCase();
  if (node.mime.startsWith('image/') || /\.(svg|png|jpe?g|webp|gif)$/.test(name)) return 'image';
  if (/\.(json|ya?ml)$/.test(name) || node.mime === 'application/json') return 'data';
  if (/\.(csv)$/.test(name) || node.mime === 'text/csv') return 'data';
  if (/\.(py|js|ts|tsx|css|html?|sh)$/.test(name)) return 'code';
  if (/\.(md|txt)$/.test(name) || node.mime.startsWith('text/')) return 'doc';
  return 'other';
}

export function FileGlyph({ node, size = 28, open }: FileGlyphProps) {
  const tone = toneFor(node);
  const iconSize = Math.round(size * 0.62);
  let Icon = FileQuestion;
  if (tone === 'folder') Icon = open ? FolderOpen : Folder;
  else if (tone === 'image') Icon = FileImage;
  else if (tone === 'data') Icon = /\.json$|json/.test(`${node.name}${node.mime}`) && !/csv/.test(node.name) ? FileJson : FileSpreadsheet;
  else if (tone === 'code') Icon = FileCode2;
  else if (tone === 'doc') Icon = FileText;

  return (
    <span className={`fileglyph fileglyph-${tone}`} style={{ width: size, height: size }} aria-hidden="true">
      <Icon size={iconSize} strokeWidth={1.8} />
    </span>
  );
}
