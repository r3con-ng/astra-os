import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  Eye,
  FilePlus2,
  FileText,
  Pencil,
  PenLine,
  Search,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmDialog, PromptDialog } from '../../components/Modal';
import { cx, relativeTime } from '../../core/format';
import { useFilesStore } from '../../core/filesStore';
import { plainTextSummary, renderMarkdown } from '../../core/markdown';
import { useUiStore } from '../../core/uiStore';
import { findByPath } from '../../core/vfsUtils';
import type { AppProps, VfsNode } from '../../types';

function isNote(node: VfsNode): boolean {
  if (node.kind !== 'file' || node.trashedAt !== null) return false;
  return /\.(md|markdown|txt)$/i.test(node.name) || node.mime === 'text/markdown';
}

function defaultTitle(name: string): string {
  return name.replace(/\.(md|markdown|txt)$/i, '').replace(/[-_]+/g, ' ');
}

type SaveStatus = 'idle' | 'saving' | 'saved';

export default function NotesApp({ payload }: AppProps) {
  const nodes = useFilesStore((s) => s.nodes);
  const ready = useFilesStore((s) => s.ready);
  const pushToast = useUiStore((s) => s.pushToast);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [mode, setMode] = useState<'edit' | 'preview'>('preview');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [promptOpen, setPromptOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const latest = useRef<{ id: string | null; draft: string }>({ id: null, draft: '' });
  latest.current = { id: selectedId, draft };

  const toast = useCallback(
    (title: string, tone: 'info' | 'success' | 'warning' = 'info', body?: string) => pushToast({ title, tone, body }),
    [pushToast],
  );

  const notes = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return Object.values(nodes)
      .filter((node) => {
        if (!isNote(node)) return false;
        // Don't list notes that are only visible because they are open via payload from another folder.
        if (!needle) return true;
        return `${node.name} ${node.content}`.toLowerCase().includes(needle);
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [nodes, query]);

  const selected = selectedId ? nodes[selectedId] ?? null : null;
  const isEditingExisting = Boolean(selected && isNote(selected));
  const dirty = Boolean(selected && draft !== selected.content);

  const flushCurrent = useCallback(() => {
    const { id, draft: value } = latest.current;
    if (!id) return;
    const store = useFilesStore.getState();
    const node = store.nodes[id];
    if (node && node.kind === 'file' && node.content !== value) {
      void store.updateContent(id, value);
    }
  }, []);

  // Initial selection: payload note, else the welcome note, else the newest note.
  useEffect(() => {
    if (!ready) return;
    const store = useFilesStore.getState();
    const fromPayload = payload?.noteId ? store.nodes[payload.noteId] : null;
    let target: VfsNode | null = null;
    if (fromPayload && fromPayload.kind === 'file' && fromPayload.trashedAt === null) {
      target = fromPayload;
    } else {
      const current = latest.current.id ? store.nodes[latest.current.id] : null;
      if (current && isNote(current)) return;
      target =
        store.nodes['f-welcome'] ??
        Object.values(store.nodes)
          .filter(isNote)
          .sort((a, b) => b.updatedAt - a.updatedAt)[0] ??
        null;
    }
    if (!target || target.id === latest.current.id) return;
    flushCurrent();
    setSelectedId(target.id);
    setDraft(target.content);
    setStatus('idle');
  }, [ready, payload?.noteId, payload?.nonce, flushCurrent]);

  // Save the open note when the app closes or the user leaves it.
  useEffect(() => {
    return () => flushCurrent();
  }, [flushCurrent]);

  // If the selected note disappears (trashed, reset), pick the next available note.
  useEffect(() => {
    if (!ready) return;
    if (selectedId && !nodes[selectedId]) {
      const next = Object.values(nodes)
        .filter(isNote)
        .sort((a, b) => b.updatedAt - a.updatedAt)[0];
      if (next) {
        setSelectedId(next.id);
        setDraft(next.content);
      } else {
        setSelectedId(null);
        setDraft('');
      }
      setStatus('idle');
    }
  }, [nodes, ready, selectedId]);

  // Debounced autosave (600 ms after the last keystroke).
  useEffect(() => {
    if (!selectedId) return;
    const node = nodes[selectedId];
    if (!node || node.kind !== 'file') return;
    if (draft === node.content) {
      if (status === 'saving') setStatus('saved');
      return;
    }
    setStatus('saving');
    const id = window.setTimeout(() => {
      const store = useFilesStore.getState();
      const live = store.nodes[selectedId];
      if (live && live.kind === 'file') {
        void store.updateContent(selectedId, draft).then(() => {
          if (latest.current.id === selectedId) setStatus('saved');
        });
      }
    }, 600);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, selectedId]);

  const selectNote = (id: string) => {
    if (id === selectedId) return;
    flushCurrent();
    const node = useFilesStore.getState().nodes[id];
    setSelectedId(id);
    setDraft(node?.kind === 'file' ? node.content : '');
    setStatus('idle');
    setQuery('');
  };

  const createNote = async (rawName: string) => {
    flushCurrent();
    const store = useFilesStore.getState();
    const folder = findByPath(store.nodes, '/home/student/Notes') ?? store.nodes['student'];
    const fileName = /\.(md|markdown|txt)$/i.test(rawName) ? rawName : `${rawName}.md`;
    const dateLabel = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date());
    const title = defaultTitle(fileName);
    const starter = `# ${title.charAt(0).toUpperCase()}${title.slice(1)}\n\n_${dateLabel}_\n\nStart writing here. Markdown works — try headings, **bold**, lists and code blocks.\n`;
    const result = await store.createFile(folder.id, fileName, starter);
    if (!result.ok || !result.id) {
      toast(result.error ?? 'Could not create the note', 'warning');
      return;
    }
    setSelectedId(result.id);
    setDraft(starter);
    setMode('edit');
    setStatus('saved');
    setQuery('');
    toast(`Note “${result.name}” created`, 'success', 'Saved in Files → Notes.');
    window.setTimeout(() => textareaRef.current?.focus(), 60);
  };

  const renameNote = async (rawName: string) => {
    if (!selected) return;
    flushCurrent();
    const store = useFilesStore.getState();
    const nextName = /\.[a-z0-9]+$/i.test(rawName) ? rawName : `${rawName}.md`;
    const result = await store.rename(selected.id, nextName);
    if (result.ok) toast(`Renamed to “${result.name}”`, 'success');
    else toast(result.error ?? 'Could not rename note', 'warning');
  };

  const deleteNote = async () => {
    if (!selected) return;
    const store = useFilesStore.getState();
    const targetName = selected.name;
    const result = await store.trash([selected.id]);
    if (!result.ok) {
      toast(result.error ?? 'Could not move note to Trash', 'warning');
      return;
    }
    latest.current = { id: null, draft: '' };
    const remaining = Object.values(useFilesStore.getState().nodes)
      .filter(isNote)
      .sort((a, b) => b.updatedAt - a.updatedAt);
    const next = remaining[0] ?? null;
    setSelectedId(next?.id ?? null);
    setDraft(next?.content ?? '');
    setStatus('idle');
    toast(`“${targetName}” moved to Trash`, 'success', 'Restore it any time from Files → Trash.');
  };

  const exportNote = () => {
    if (!selected) return;
    flushCurrent();
    const fileName = selected.name;
    const mime = /\.(md|markdown)$/i.test(fileName) ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8';
    const blob = new Blob([draft], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`Exported “${fileName}”`, 'success', 'The note downloaded to your real computer.');
  };

  const wordCount = draft.trim() ? draft.trim().split(/\s+/).length : 0;
  const lines = draft ? draft.split('\n').length : 0;

  if (!ready) {
    return (
      <div className="app notes-app">
        <div className="app-loading">
          <span className="spinner" aria-hidden="true" />
          <span>Opening notes…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="app notes-app">
      <div className="notes-layout">
        <aside className="notes-sidebar" aria-label="Notes list">
          <div className="notes-side-head">
            <div className="notes-side-title">
              <StickyNote size={16} aria-hidden="true" /> Notes
              <span className="notes-count">{notes.length}</span>
            </div>
            <button type="button" className="btn-soft btn-sm btn-accent" onClick={() => setPromptOpen(true)}>
              <FilePlus2 size={14} aria-hidden="true" /> New
            </button>
          </div>
          <div className="notes-search">
            <Search size={14} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search notes…"
              aria-label="Search notes"
              spellCheck={false}
            />
            {query && (
              <button type="button" className="icon-btn" onClick={() => setQuery('')} aria-label="Clear search">
                <X size={13} />
              </button>
            )}
          </div>

          {notes.length === 0 ? (
            <div className="notes-empty-list">
              <FileText size={24} aria-hidden="true" />
              <p>{query ? 'No notes match that search.' : 'No notes yet. Create your first one.'}</p>
            </div>
          ) : (
            <ul className="notes-list">
              {notes.map((note) => (
                <li key={note.id}>
                  <button
                    type="button"
                    className={cx('notes-list-item', note.id === selectedId && 'is-active')}
                    onClick={() => selectNote(note.id)}
                    aria-current={note.id === selectedId ? 'true' : undefined}
                  >
                    <span className="notes-list-title">{defaultTitle(note.name)}</span>
                    <span className="notes-list-summary">{plainTextSummary(note.content, 78) || 'Empty note'}</span>
                    <span className="notes-list-meta">
                      {relativeTime(note.updatedAt, Date.now())}
                      {note.id === selectedId && dirty && <span className="notes-dirty-dot" aria-label="Unsaved changes" />}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section className="notes-main" aria-label="Note editor">
          {!selected ? (
            <div className="notes-empty-main">
              <span className="notes-empty-icon">
                <PenLine size={28} aria-hidden="true" />
              </span>
              <h3>A quiet place to write</h3>
              <p>Notes are plain Markdown files saved in your virtual Files app. Pick a note or create a new one.</p>
              <button type="button" className="btn-soft btn-accent" onClick={() => setPromptOpen(true)}>
                <FilePlus2 size={15} aria-hidden="true" /> New note
              </button>
            </div>
          ) : (
            <>
              <header className="notes-toolbar">
                <div className="notes-title-wrap">
                  <h3 className="notes-title">{defaultTitle(selected.name)}</h3>
                  <span className="notes-filename" title="Stored in your virtual workspace">
                    {selected.name}
                  </span>
                </div>
                <div className="notes-tools">
                  <div className="segmented" role="group" aria-label="Editor mode">
                    <button
                      type="button"
                      className={mode === 'edit' ? 'is-active' : ''}
                      onClick={() => setMode('edit')}
                      aria-pressed={mode === 'edit'}
                    >
                      <Pencil size={13} aria-hidden="true" /> Write
                    </button>
                    <button
                      type="button"
                      className={mode === 'preview' ? 'is-active' : ''}
                      onClick={() => {
                        flushCurrent();
                        setMode('preview');
                      }}
                      aria-pressed={mode === 'preview'}
                    >
                      <Eye size={13} aria-hidden="true" /> Preview
                    </button>
                  </div>
                  <button type="button" className="icon-btn" onClick={exportNote} aria-label="Export note" title="Export note to a file">
                    <Download size={15} />
                  </button>
                  <button type="button" className="icon-btn" onClick={() => setRenameOpen(true)} aria-label="Rename note" title="Rename note">
                    <PenLine size={15} />
                  </button>
                  <button type="button" className="icon-btn icon-btn-danger" onClick={() => setDeleteOpen(true)} aria-label="Move note to Trash" title="Move to Trash">
                    <Trash2 size={15} />
                  </button>
                </div>
              </header>

              {!isEditingExisting && (
                <div className="notes-banner" role="status">
                  This file lives outside the Notes folder. Autosave still writes to your virtual workspace.
                </div>
              )}

              <div className="notes-editor-wrap">
                {mode === 'edit' ? (
                  <textarea
                    ref={textareaRef}
                    className="notes-textarea"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder="Write in Markdown…"
                    aria-label={`Editing ${selected.name}`}
                    spellCheck="true"
                  />
                ) : (
                  <article className="notes-preview md-preview" aria-label="Rendered preview" tabIndex={0}>
                    {draft.trim() ? (
                      <div dangerouslySetInnerHTML={{ __html: renderMarkdown(draft) }} />
                    ) : (
                      <p className="notes-preview-empty">Nothing to preview yet. Switch to Write and add some Markdown.</p>
                    )}
                  </article>
                )}
              </div>

              <footer className="notes-statusbar">
                <span className={cx('notes-save-state', status === 'saved' && 'is-saved', status === 'saving' && 'is-saving')} role="status" aria-live="polite">
                  {status === 'saving' ? (
                    <>
                      <span className="spinner spinner-sm" aria-hidden="true" /> Saving…
                    </>
                  ) : (
                    <>
                      <Check size={13} aria-hidden="true" /> {dirty ? 'Saving shortly…' : 'Saved to virtual workspace'}
                    </>
                  )}
                </span>
                <span className="notes-stats">
                  {wordCount} words · {lines} lines · Markdown · autosaves in this browser
                </span>
              </footer>
            </>
          )}
        </section>
      </div>

      <PromptDialog
        open={promptOpen}
        title="New note"
        label="File name (saved in Files → Notes)"
        initialValue="my-note.md"
        placeholder="e.g. physics-revision.md"
        confirmLabel="Create note"
        submit={(value) => void createNote(value)}
        onClose={() => setPromptOpen(false)}
      />
      <PromptDialog
        open={renameOpen}
        title="Rename note"
        label="File name"
        initialValue={selected?.name ?? ''}
        confirmLabel="Rename"
        submit={(value) => void renameNote(value)}
        onClose={() => setRenameOpen(false)}
      />
      <ConfirmDialog
        open={deleteOpen}
        title="Move note to Trash?"
        body={`“${selected?.name ?? 'This note'}” will be moved to Files → Trash. You can restore it later.`}
        confirmLabel="Move to Trash"
        danger
        onConfirm={() => void deleteNote()}
        onClose={() => setDeleteOpen(false)}
      />
    </div>
  );
}
