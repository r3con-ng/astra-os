import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronRight,
  ClipboardPaste,
  Copy,
  Download,
  FileImage,
  FileJson,
  FilePlus2,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  HardDrive,
  Home,
  Info,
  LayoutGrid,
  List,
  Pencil,
  RotateCcw,
  Scissors,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { FileGlyph } from '../../components/FileGlyph';
import { ConfirmDialog, PromptDialog } from '../../components/Modal';
import { isImageMime, payloadForFile, resolveAssociation } from '../../config/fileAssociations';
import { cx, formatBytes, relativeTime } from '../../core/format';
import { renderMarkdown } from '../../core/markdown';
import { compactHome } from '../../core/paths';
import { useFilesStore } from '../../core/filesStore';
import { useUiStore } from '../../core/uiStore';
import { buildPath, childrenOf, childrenTrashed, findByPath, isTextPreviewable } from '../../core/vfsUtils';
import { launchApp } from '../../core/windowStore';
import type { AppProps, VfsNode } from '../../types';

interface Place {
  id: string;
  label: string;
  path?: string;
  trash?: boolean;
}

const PLACES: Place[] = [
  { id: 'home', label: 'Home', path: '/home/student' },
  { id: 'documents', label: 'Documents', path: '/home/student/Documents' },
  { id: 'downloads', label: 'Downloads', path: '/home/student/Downloads' },
  { id: 'pictures', label: 'Pictures', path: '/home/student/Pictures' },
  { id: 'projects', label: 'Projects', path: '/home/student/Projects' },
  { id: 'education', label: 'Education', path: '/home/student/Education' },
  { id: 'notes', label: 'Notes', path: '/home/student/Notes' },
];

type PromptState =
  | { kind: 'new-folder'; parentId: string }
  | { kind: 'new-file'; parentId: string }
  | { kind: 'rename'; nodeId: string; current: string }
  | null;

type ConfirmState = { kind: 'delete-forever' | 'empty-trash' } | null;

function downloadText(name: string, content: string, mime = 'application/json') {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export default function FilesApp({ payload }: AppProps) {
  const nodes = useFilesStore((s) => s.nodes);
  const ready = useFilesStore((s) => s.ready);
  const storageWarning = useFilesStore((s) => s.storageWarning);
  const clipboard = useFilesStore((s) => s.clipboard);
  const pushToast = useUiStore((s) => s.pushToast);

  const [cwdId, setCwdId] = useState('student');
  const [trashMode, setTrashMode] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'list' | 'grid'>('list');
  const [prompt, setPrompt] = useState<PromptState>(null);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const toast = useCallback(
    (title: string, tone: 'info' | 'success' | 'warning' = 'info', body?: string) => {
      pushToast({ title, tone, body });
      if (tone === 'warning') useFilesStore.getState().setError(title);
    },
    [pushToast],
  );

  const fail = (error?: string, fallback = 'That action could not be completed.') => {
    toast(error ?? fallback, 'warning');
  };

  const goToPath = useCallback(
    (path: string) => {
      const target = findByPath(useFilesStore.getState().nodes, path);
      if (target && target.kind === 'folder' && target.trashedAt === null) {
        setTrashMode(false);
        setCwdId(target.id);
        setSelectedId(null);
        setQuery('');
      }
    },
    [],
  );

  // Navigate when another app opens a folder through launchApp('files', { path }).
  useEffect(() => {
    if (payload?.path) goToPath(payload.path);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload?.nonce, payload?.path]);

  // Keep the current folder valid if files are reset or changed elsewhere.
  useEffect(() => {
    if (!ready) return;
    if (trashMode) return;
    const current = nodes[cwdId];
    if (!current || current.kind !== 'folder' || current.trashedAt !== null) {
      setCwdId('student');
      setSelectedId(null);
    }
  }, [nodes, ready, cwdId, trashMode]);

  useEffect(() => {
    if (selectedId && !nodes[selectedId]) setSelectedId(null);
  }, [nodes, selectedId]);

  const cwd = trashMode ? null : nodes[cwdId] ?? null;
  const cwdPath = cwd ? buildPath(nodes, cwd.id) : '/trash';
  const trimmedQuery = query.trim().toLowerCase();

  const visibleItems = useMemo(() => {
    if (trimmedQuery) {
      return Object.values(nodes)
        .filter((node) => {
          if (trashMode) return node.trashedAt !== null && node.name.toLowerCase().includes(trimmedQuery);
          return node.trashedAt === null && !isSystemHidden(node) && node.name.toLowerCase().includes(trimmedQuery);
        })
        .sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === 'folder' ? -1 : 1));
    }
    if (trashMode) return childrenTrashed(nodes);
    return childrenOf(nodes, cwdId);
  }, [nodes, cwdId, trashMode, trimmedQuery]);

  const selected = selectedId ? nodes[selectedId] ?? null : null;
  const selectedPath = selected ? buildPath(nodes, selected.id) : '';
  const folderCount = visibleItems.filter((item) => item.kind === 'folder').length;
  const fileCount = visibleItems.length - folderCount;
  const trashCount = useMemo(() => childrenTrashed(nodes).length, [nodes]);
  const totalBytes = useMemo(
    () => Object.values(nodes).reduce((sum, node) => sum + (node.kind === 'file' && node.trashedAt === null ? node.size : 0), 0),
    [nodes],
  );

  // ---------- actions ----------

  const openNode = (node: VfsNode, openWithAssociation = true) => {
    if (node.trashedAt !== null) return;
    if (node.kind === 'folder') {
      setTrashMode(false);
      setCwdId(node.id);
      setSelectedId(null);
      setQuery('');
      return;
    }
    setSelectedId(node.id);
    if (!openWithAssociation) return;
    const path = buildPath(nodes, node.id);
    const target = payloadForFile(node.id, node.name, path);
    if (target) {
      launchApp(target.app, target.payload);
      return;
    }
    if (isTextPreviewable(node)) {
      launchApp('notes', { noteId: node.id, path });
      return;
    }
    toast(`${node.name} opens in the preview pane only`, 'info', 'No associated app is registered for this file type in the demo.');
  };

  const goTrash = () => {
    setTrashMode(true);
    setSelectedId(null);
    setQuery('');
  };

  const goPlace = (place: Place) => {
    if (place.trash) {
      goTrash();
      return;
    }
    if (place.path) {
      goToPath(place.path);
      setSelectedId(null);
    }
  };

  const activePlaceId = trashMode
    ? 'trash'
    : PLACES.slice()
        .reverse()
        .find((place) => {
          if (!place.path) return false;
          const target = findByPath(nodes, place.path);
          return target?.id === cwdId;
        })?.id;

  const handlePromptSubmit = async (value: string) => {
    const store = useFilesStore.getState();
    if (!prompt) return;
    if (prompt.kind === 'new-folder') {
      const result = await store.createFolder(prompt.parentId, value);
      if (result.ok && result.id) {
        setSelectedId(result.id);
        toast(`Folder “${result.name}” created`, 'success');
      } else fail(result.error);
    } else if (prompt.kind === 'new-file') {
      const result = await store.createFile(prompt.parentId, value, '');
      if (result.ok && result.id) {
        setSelectedId(result.id);
        toast(`File “${result.name}” created`, 'success');
      } else fail(result.error);
    } else if (prompt.kind === 'rename') {
      const result = await store.rename(prompt.nodeId, value);
      if (result.ok) toast(`Renamed to “${result.name}”`, 'success');
      else fail(result.error);
    }
  };

  const trashSelected = async () => {
    if (!selected) return;
    const result = await useFilesStore.getState().trash([selected.id]);
    if (result.ok) {
      toast(`“${selected.name}” moved to Trash`, 'success', 'You can restore it from Trash.');
      setSelectedId(null);
    } else fail(result.error, 'System folders cannot be moved to Trash.');
  };

  const restoreSelected = async () => {
    if (!selected) return;
    const result = await useFilesStore.getState().restore([selected.id]);
    if (result.ok) {
      toast(`“${selected.name}” restored`, 'success');
      setSelectedId(null);
    } else fail(result.error);
  };

  const deleteForever = async () => {
    if (!selected) return;
    const result = await useFilesStore.getState().deleteForever([selected.id]);
    if (result.ok) {
      toast(`“${selected.name}” deleted permanently`, 'info');
      setSelectedId(null);
    } else fail(result.error);
  };

  const emptyTrash = async () => {
    const result = await useFilesStore.getState().emptyTrash();
    if (result.ok) {
      toast(`Trash emptied${result.count ? ` (${result.count} items)` : ''}`, 'info');
      setSelectedId(null);
    } else fail(result.error);
  };

  const copyOrCut = (mode: 'copy' | 'cut') => {
    if (!selected) return;
    if (selected.id === 'root' || selected.id === 'home' || selected.id === 'student') {
      toast('System folders cannot be copied or moved.', 'warning');
      return;
    }
    useFilesStore.getState().setClipboard({ ids: [selected.id], mode });
    toast(`“${selected.name}” ready to ${mode === 'copy' ? 'copy' : 'move'}`, 'info', 'Open a folder and press Paste.');
  };

  const pasteHere = async () => {
    if (trashMode) return;
    const result = await useFilesStore.getState().paste(cwdId);
    if (result.ok) {
      toast(result.count ? `Pasted ${result.count} item${result.count === 1 ? '' : 's'}` : 'Nothing to paste', 'success');
    } else fail(result.error);
  };

  const exportFolder = () => {
    if (!cwd) return;
    const json = useFilesStore.getState().exportSubtree(cwd.id);
    if (!json) {
      toast('Nothing to export here', 'warning');
      return;
    }
    const safe = (cwd.name || 'astra-workspace').replace(/[^a-z0-9-_]+/gi, '-').toLowerCase();
    downloadText(`astra-export-${safe}.json`, json);
    toast(`Exported “${cwd.name || 'workspace'}” as JSON`, 'success', 'The file downloaded to your real computer.');
  };

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const store = useFilesStore.getState();
    let imported = 0;
    let lastId: string | undefined;
    for (const file of Array.from(files).slice(0, 12)) {
      const result = await store.importUpload(cwdId, file);
      if (result.ok) {
        imported += 1;
        lastId = result.id;
      } else {
        fail(result.error, `Could not import ${file.name}.`);
      }
    }
    if (imported > 0) {
      if (lastId) setSelectedId(lastId);
      toast(`Imported ${imported} file${imported === 1 ? '' : 's'}`, 'success', 'Files are stored in this browser only.');
    }
    if (uploadRef.current) uploadRef.current.value = '';
  };

  const handleImportJson = async (file: File | null | undefined) => {
    if (!file) return;
    if (file.size > 5_000_000) {
      toast('That import is too large for the demo', 'warning');
      if (importRef.current) importRef.current.value = '';
      return;
    }
    try {
      const raw = await file.text();
      const result = await useFilesStore.getState().importExportJson(cwdId, raw);
      if (result.ok) {
        if (result.id) setSelectedId(result.id);
        toast(`Imported ${result.count ?? 0} item${result.count === 1 ? '' : 's'} from JSON`, 'success');
      } else fail(result.error);
    } catch {
      toast('Could not read that file', 'warning');
    }
    if (importRef.current) importRef.current.value = '';
  };

  const onRowKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, node: VfsNode) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      openNode(node, true);
    } else if (event.key === 'Delete') {
      event.preventDefault();
      if (trashMode) {
        setSelectedId(node.id);
        setConfirm({ kind: 'delete-forever' });
      } else {
        void useFilesStore.getState().trash([node.id]).then((result) => {
          if (result.ok) {
            toast(`“${node.name}” moved to Trash`, 'success');
            if (selectedId === node.id) setSelectedId(null);
          } else fail(result.error, 'System folders cannot be moved to Trash.');
        });
      }
    } else if (event.key === 'F2' && !trashMode) {
      event.preventDefault();
      setSelectedId(node.id);
      setPrompt({ kind: 'rename', nodeId: node.id, current: node.name });
    }
  };

  // Breadcrumb chain (root excluded, shown as "Astra").
  const crumbs = useMemo(() => {
    if (trashMode) return [];
    const chain: VfsNode[] = [];
    let cursor: VfsNode | undefined = cwd ?? undefined;
    let guard = 0;
    while (cursor && cursor.id !== 'root' && guard < 32) {
      chain.unshift(cursor);
      cursor = cursor.parentId ? nodes[cursor.parentId] : undefined;
      guard += 1;
    }
    return chain;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes, cwdId, trashMode, cwd]);

  if (!ready) {
    return (
      <div className="app files-app">
        <div className="app-loading">
          <span className="spinner" aria-hidden="true" />
          <span>Opening your virtual workspace…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="app files-app">
      <div className="app-toolbar files-toolbar">
        <div className="files-nav">
          <button
            type="button"
            className="icon-text-btn"
            onClick={() => {
              setTrashMode(false);
              setCwdId('student');
              setSelectedId(null);
              setQuery('');
            }}
            title="Go to Home"
          >
            <Home size={15} aria-hidden="true" /> Home
          </button>
        </div>

        <div className="files-search">
          <Search size={14} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={trashMode ? 'Search Trash…' : 'Search all files…'}
            aria-label={trashMode ? 'Search Trash' : 'Search all files'}
            spellCheck={false}
          />
          {query && (
            <button type="button" className="icon-btn" onClick={() => setQuery('')} aria-label="Clear search">
              <X size={13} />
            </button>
          )}
        </div>

        <div className="files-actions">
          {!trashMode && (
            <>
              <button
                type="button"
                className="icon-text-btn"
                onClick={() => setPrompt({ kind: 'new-folder', parentId: cwdId })}
                disabled={!cwd}
                title="New folder"
              >
                <FolderPlus size={15} aria-hidden="true" /> <span>New folder</span>
              </button>
              <button
                type="button"
                className="icon-text-btn"
                onClick={() => setPrompt({ kind: 'new-file', parentId: cwdId })}
                disabled={!cwd}
                title="New file"
              >
                <FilePlus2 size={15} aria-hidden="true" /> <span>New file</span>
              </button>
              <button
                type="button"
                className="icon-text-btn"
                onClick={() => uploadRef.current?.click()}
                disabled={!cwd}
                title="Import files from your computer (up to 1.5 MB each)"
              >
                <Upload size={15} aria-hidden="true" /> <span>Upload</span>
              </button>
              <button
                type="button"
                className="icon-text-btn"
                onClick={() => importRef.current?.click()}
                disabled={!cwd}
                title="Import an Astra JSON export"
              >
                <FileJson size={15} aria-hidden="true" /> <span>Import JSON</span>
              </button>
              <button
                type="button"
                className="icon-text-btn"
                onClick={exportFolder}
                disabled={!cwd}
                title="Export this folder as JSON"
              >
                <Download size={15} aria-hidden="true" /> <span>Export</span>
              </button>
            </>
          )}
          <div className="files-view-toggle" role="group" aria-label="View mode">
            <button
              type="button"
              className={view === 'list' ? 'is-active' : ''}
              onClick={() => setView('list')}
              aria-label="List view"
              aria-pressed={view === 'list'}
              title="List view"
            >
              <List size={15} />
            </button>
            <button
              type="button"
              className={view === 'grid' ? 'is-active' : ''}
              onClick={() => setView('grid')}
              aria-label="Grid view"
              aria-pressed={view === 'grid'}
              title="Grid view"
            >
              <LayoutGrid size={15} />
            </button>
          </div>
        </div>
        <input
          ref={uploadRef}
          type="file"
          className="sr-only"
          multiple
          accept=".md,.txt,.json,.csv,.py,.js,.ts,.css,.html,.htm,.svg,.png,.jpg,.jpeg,.webp,.gif,.yml,.yaml,.sh"
          onChange={(event) => void handleUpload(event.target.files)}
          tabIndex={-1}
          aria-hidden="true"
        />
        <input
          ref={importRef}
          type="file"
          className="sr-only"
          accept=".json,application/json"
          onChange={(event) => void handleImportJson(event.target.files?.[0])}
          tabIndex={-1}
          aria-hidden="true"
        />
      </div>

      {storageWarning && (
        <div className="files-warning" role="status">
          <AlertTriangle size={14} aria-hidden="true" /> {storageWarning}
        </div>
      )}

      <div className="files-body">
        <nav className="files-sidebar" aria-label="Places">
          <div className="files-side-label">Places</div>
          <ul className="files-places">
            {PLACES.map((place) => {
              const Icon = place.id === 'home' ? Home : place.id === 'pictures' ? FileImage : place.id === 'documents' ? FileText : place.id === 'education' ? FileText : Folder;
              return (
                <li key={place.id}>
                  <button
                    type="button"
                    className={cx('files-place', activePlaceId === place.id && !trimmedQuery && 'is-active')}
                    onClick={() => goPlace(place)}
                    aria-current={activePlaceId === place.id ? 'true' : undefined}
                  >
                    <Icon size={15} aria-hidden="true" />
                    <span>{place.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="files-side-label">System</div>
          <ul className="files-places">
            <li>
              <button
                type="button"
                className={cx('files-place', trashMode && 'is-active')}
                onClick={goTrash}
                aria-current={trashMode ? 'true' : undefined}
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>Trash</span>
                {trashCount > 0 && <span className="files-place-count">{trashCount}</span>}
              </button>
            </li>
          </ul>
          <div className="files-storage">
            <div className="files-storage-head">
              <HardDrive size={14} aria-hidden="true" />
              <span>Browser storage</span>
            </div>
            <div className="files-storage-bar" aria-hidden="true">
              <span style={{ width: `${Math.min(100, Math.max(2, (totalBytes / 5_000_000) * 100))}%` }} />
            </div>
            <p>{formatBytes(totalBytes)} of virtual files · max 1.5 MB per import</p>
          </div>
        </nav>

        <div className="files-main">
          <div className="files-crumbs" aria-label="Current folder">
            {trashMode ? (
              <span className="files-crumb-current">
                <Trash2 size={14} aria-hidden="true" /> Trash
              </span>
            ) : (
              <>
                <button type="button" className="files-crumb" onClick={() => goToPath('/')}>
                  Astra
                </button>
                {crumbs.map((node) => (
                  <span key={node.id} className="files-crumb-wrap">
                    <ChevronRight size={13} className="files-crumb-sep" aria-hidden="true" />
                    <button
                      type="button"
                      className={cx('files-crumb', node.id === cwdId && 'is-current')}
                      onClick={() => {
                        if (node.kind === 'folder') {
                          setCwdId(node.id);
                          setSelectedId(null);
                          setQuery('');
                        }
                      }}
                      aria-current={node.id === cwdId ? 'location' : undefined}
                    >
                      {node.name}
                    </button>
                  </span>
                ))}
              </>
            )}
            <span className="files-crumbs-path" title={compactHome(cwdPath)}>
              {trashMode ? `${visibleItems.length} in Trash` : compactHome(cwdPath)}
            </span>
          </div>

          <div className="files-content">
            <div className="files-list-pane">
              <div className="files-summary">
                <span>
                  {trimmedQuery
                    ? `${visibleItems.length} result${visibleItems.length === 1 ? '' : 's'} for “${query.trim()}”`
                    : trashMode
                      ? `${visibleItems.length} item${visibleItems.length === 1 ? '' : 's'} in Trash`
                      : `${folderCount} folder${folderCount === 1 ? '' : 's'} · ${fileCount} file${fileCount === 1 ? '' : 's'}`}
                </span>
                {trashMode && visibleItems.length > 0 && (
                  <button type="button" className="btn-soft btn-sm btn-danger" onClick={() => setConfirm({ kind: 'empty-trash' })}>
                    <Trash2 size={14} aria-hidden="true" /> Empty Trash
                  </button>
                )}
              </div>

              {visibleItems.length === 0 ? (
                <div className="files-empty">
                  {trimmedQuery ? <Search size={30} aria-hidden="true" /> : trashMode ? <Trash2 size={30} aria-hidden="true" /> : <FolderOpen size={30} aria-hidden="true" />}
                  <h3>{trimmedQuery ? 'No matching files' : trashMode ? 'Trash is empty' : 'This folder is empty'}</h3>
                  <p>
                    {trimmedQuery
                      ? 'Try a shorter name, or clear the search to browse this folder.'
                      : trashMode
                        ? 'Files you delete from folders appear here so you can restore them.'
                        : 'Create a folder, start a file, or upload something from your computer.'}
                  </p>
                  {trimmedQuery && (
                    <button type="button" className="btn-soft btn-sm" onClick={() => setQuery('')}>
                      Clear search
                    </button>
                  )}
                </div>
              ) : (
                <div
                  className={cx('files-items', view === 'grid' && 'is-grid')}
                  role="listbox"
                  aria-label={trashMode ? 'Items in Trash' : 'Files in current folder'}
                >
                  {visibleItems.map((node) => {
                    const isSelected = selectedId === node.id;
                    const location = trimmedQuery || trashMode ? compactHome(buildPath(nodes, node.id)) : '';
                    const association = !trashMode && node.kind === 'file' ? resolveAssociation(node.name) : null;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={cx('files-item', isSelected && 'is-selected')}
                        onClick={() => setSelectedId(node.id)}
                        onDoubleClick={() => openNode(node, true)}
                        onKeyDown={(event) => onRowKeyDown(event, node)}
                        title={location ? `${node.name} — ${location}` : node.name}
                      >
                        <span className="files-item-icon">
                          <FileGlyph node={node} size={view === 'grid' ? 46 : 28} />
                        </span>
                        <span className="files-item-name">{node.name}</span>
                        {view === 'list' && (
                          <>
                            <span className="files-item-meta files-item-where">{location || (association ? association.label : node.kind === 'folder' ? 'Folder' : 'File')}</span>
                            <span className="files-item-meta files-item-updated">
                              {trashMode && node.trashedAt ? `Deleted ${relativeTime(node.trashedAt, Date.now())}` : relativeTime(node.updatedAt, Date.now())}
                            </span>
                            <span className="files-item-meta files-item-size">{node.kind === 'file' ? formatBytes(node.size) : '—'}</span>
                          </>
                        )}
                        {view === 'grid' && <span className="files-item-grid-meta">{node.kind === 'folder' ? 'Folder' : formatBytes(node.size)}</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <aside className="files-preview" aria-label="Preview">
              {!selected ? (
                <div className="files-preview-empty">
                  <Info size={22} aria-hidden="true" />
                  <p>Select a file to preview it. Double-click a folder to open it, or a file to open it with its app.</p>
                </div>
              ) : (
                <FilePreview
                  node={selected}
                  path={selectedPath}
                  trashed={selected.trashedAt !== null}
                  trashMode={trashMode}
                  onOpen={() => openNode(selected, true)}
                  onRename={() => setPrompt({ kind: 'rename', nodeId: selected.id, current: selected.name })}
                  onTrash={() => void trashSelected()}
                  onRestore={() => void restoreSelected()}
                  onDeleteForever={() => setConfirm({ kind: 'delete-forever' })}
                  onCopy={() => copyOrCut('copy')}
                  onCut={() => copyOrCut('cut')}
                />
              )}
            </aside>
          </div>

          {!trashMode && (
            <div className="files-actionbar" role="toolbar" aria-label="Selected item actions">
              <button type="button" className="icon-text-btn" onClick={() => selected && openNode(selected, true)} disabled={!selected}>
                <FolderOpen size={15} aria-hidden="true" /> <span>Open</span>
              </button>
              <button
                type="button"
                className="icon-text-btn"
                onClick={() => selected && setPrompt({ kind: 'rename', nodeId: selected.id, current: selected.name })}
                disabled={!selected || selected.id === 'student'}
              >
                <Pencil size={15} aria-hidden="true" /> <span>Rename</span>
              </button>
              <button type="button" className="icon-text-btn" onClick={() => copyOrCut('copy')} disabled={!selected || selected.id === 'student'}>
                <Copy size={15} aria-hidden="true" /> <span>Copy</span>
              </button>
              <button type="button" className="icon-text-btn" onClick={() => copyOrCut('cut')} disabled={!selected || selected.id === 'student'}>
                <Scissors size={15} aria-hidden="true" /> <span>Cut</span>
              </button>
              <button type="button" className="icon-text-btn" onClick={() => void pasteHere()} disabled={!clipboard || !cwd}>
                <ClipboardPaste size={15} aria-hidden="true" /> <span>Paste</span>
              </button>
              {clipboard && (
                <span className="files-clip-note">
                  {clipboard.mode === 'cut' ? 'Moving' : 'Copied'} {clipboard.ids.length} item{clipboard.ids.length === 1 ? '' : 's'}
                </span>
              )}
              <span className="files-actionbar-spacer" />
              <button type="button" className="icon-text-btn is-danger" onClick={() => void trashSelected()} disabled={!selected || selected.id === 'student'}>
                <Trash2 size={15} aria-hidden="true" /> <span>Move to Trash</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <PromptDialog
        open={prompt !== null}
        title={prompt?.kind === 'rename' ? 'Rename item' : prompt?.kind === 'new-folder' ? 'New folder' : 'New file'}
        label={prompt?.kind === 'rename' ? 'New name' : prompt?.kind === 'new-folder' ? 'Folder name' : 'File name (include an extension, e.g. notes.md)'}
        initialValue={prompt?.kind === 'rename' ? prompt.current : prompt?.kind === 'new-file' ? 'untitled.md' : 'New folder'}
        confirmLabel={prompt?.kind === 'rename' ? 'Rename' : 'Create'}
        submit={(value) => void handlePromptSubmit(value)}
        onClose={() => setPrompt(null)}
      />

      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.kind === 'empty-trash' ? 'Empty Trash?' : 'Delete permanently?'}
        body={
          confirm?.kind === 'empty-trash'
            ? 'Every item in Trash will be removed from this browser permanently. This cannot be undone.'
            : `“${selected?.name ?? 'This item'}” will be removed from this browser permanently. This cannot be undone.`
        }
        confirmLabel={confirm?.kind === 'empty-trash' ? 'Empty Trash' : 'Delete forever'}
        danger
        onConfirm={() => {
          if (confirm?.kind === 'empty-trash') void emptyTrash();
          else void deleteForever();
        }}
        onClose={() => setConfirm(null)}
      />
    </div>
  );
}

/** Hide system container folders from global search results. */
function isSystemHidden(node: VfsNode): boolean {
  return node.id === 'root' || node.id === 'home' || node.id === 'student' || node.name === '';
}

interface FilePreviewProps {
  node: VfsNode;
  path: string;
  trashed: boolean;
  trashMode: boolean;
  onOpen: () => void;
  onRename: () => void;
  onTrash: () => void;
  onRestore: () => void;
  onDeleteForever: () => void;
  onCopy: () => void;
  onCut: () => void;
}

function FilePreview({
  node,
  path,
  trashed,
  trashMode,
  onOpen,
  onRename,
  onTrash,
  onRestore,
  onDeleteForever,
  onCopy,
  onCut,
}: FilePreviewProps) {
  const isImage = node.kind === 'file' && isImageMime(node.mime);
  const isSvg = node.mime === 'image/svg+xml' || /\.svg$/i.test(node.name);
  const isRaster = isImage && /^data:image\//i.test(node.content);
  const isMarkdown = /\.(md|markdown)$/i.test(node.name) || node.mime === 'text/markdown';
  const association = node.kind === 'file' ? resolveAssociation(node.name) : null;
  const canOpenWith = !trashed && (node.kind === 'folder' || Boolean(association) || isTextPreviewable(node));

  const previewImage = () => {
    if (!isImage) return null;
    if (isSvg) {
      // SVG files are shown through an <img> data URL so embedded scripts never run.
      return <img className="files-preview-img" src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(node.content)}`} alt={node.name} />;
    }
    if (isRaster) return <img className="files-preview-img" src={node.content} alt={node.name} />;
    return null;
  };

  return (
    <div className="files-preview-inner">
      <div className={cx('files-preview-hero', isImage && 'is-image')}>
        {isImage ? (
          previewImage() ?? <FileImage size={40} aria-hidden="true" />
        ) : (
          <FileGlyph node={node} size={56} />
        )}
      </div>
      <h3 className="files-preview-name">{node.name}</h3>
      <p className="files-preview-path">{compactHome(path)}</p>

      <dl className="files-meta">
        <div>
          <dt>Type</dt>
          <dd>{node.kind === 'folder' ? 'Folder' : node.mime}</dd>
        </div>
        {node.kind === 'file' && (
          <div>
            <dt>Size</dt>
            <dd>{formatBytes(node.size)}</dd>
          </div>
        )}
        <div>
          <dt>Updated</dt>
          <dd>{relativeTime(node.updatedAt, Date.now())}</dd>
        </div>
        {trashed && node.trashedAt && (
          <div>
            <dt>Trashed</dt>
            <dd>{relativeTime(node.trashedAt, Date.now())}</dd>
          </div>
        )}
      </dl>

      <div className="files-preview-actions">
        {canOpenWith && (
          <button type="button" className="btn-soft btn-sm btn-accent" onClick={onOpen}>
            {node.kind === 'folder' ? <FolderOpen size={14} aria-hidden="true" /> : <Info size={14} aria-hidden="true" />}
            {node.kind === 'folder' ? 'Open folder' : association ? `Open with ${association.label}` : 'Open in Notes'}
          </button>
        )}
        {trashMode ? (
          <>
            <button type="button" className="btn-soft btn-sm" onClick={onRestore}>
              <RotateCcw size={14} aria-hidden="true" /> Restore
            </button>
            <button type="button" className="btn-soft btn-sm btn-danger" onClick={onDeleteForever}>
              <Trash2 size={14} aria-hidden="true" /> Delete forever
            </button>
          </>
        ) : (
          !trashed && (
            <>
              <button type="button" className="btn-soft btn-sm" onClick={onRename} disabled={node.id === 'student'}>
                <Pencil size={14} aria-hidden="true" /> Rename
              </button>
              <button type="button" className="btn-soft btn-sm" onClick={onCopy} disabled={node.id === 'student'}>
                <Copy size={14} aria-hidden="true" /> Copy
              </button>
              <button type="button" className="btn-soft btn-sm" onClick={onCut} disabled={node.id === 'student'}>
                <Scissors size={14} aria-hidden="true" /> Cut
              </button>
              <button type="button" className="btn-soft btn-sm btn-danger" onClick={onTrash} disabled={node.id === 'student'}>
                <Trash2 size={14} aria-hidden="true" /> Move to Trash
              </button>
            </>
          )
        )}
      </div>

      {node.kind === 'file' && (
        <div className="files-preview-body">
          <div className="files-preview-label">Preview</div>
          {isImage ? (
            <p className="files-preview-note">Image preview — open Media to view it full size.</p>
          ) : isMarkdown ? (
            <div className="md-preview files-md-preview" dangerouslySetInnerHTML={{ __html: renderMarkdown(node.content) }} />
          ) : isTextPreviewable(node) ? (
            <pre className="files-text-preview">{node.content.slice(0, 6000) || 'This file is empty.'}</pre>
          ) : (
            <p className="files-preview-note">
              No inline preview for this file type. It is stored as virtual content in this browser.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
