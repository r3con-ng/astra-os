import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FolderOpen,
  Image as ImageIcon,
  Info,
  Maximize2,
  Trash2,
  X,
} from 'lucide-react';
import { Modal } from '../../components/Modal';
import { SEEDED_ARTWORKS } from '../../core/artwork';
import { useFilesStore } from '../../core/filesStore';
import { cx, formatBytes } from '../../core/format';
import { useUiStore } from '../../core/uiStore';
import { buildPath } from '../../core/vfsUtils';
import { launchApp } from '../../core/windowStore';
import type { AppProps, VfsNode } from '../../types';

interface GalleryItem {
  node: VfsNode;
  src: string;
  title: string;
  path: string;
  original: boolean;
}

const ORIGINAL_NAMES = new Set(SEEDED_ARTWORKS.map((art) => art.name));

function prettyTitle(name: string): string {
  const base = name.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ');
  return base.charAt(0).toUpperCase() + base.slice(1);
}

function sourceFor(node: VfsNode): string {
  const isSvg = node.mime === 'image/svg+xml' || /\.svg$/i.test(node.name);
  if (isSvg) return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(node.content)}`;
  return node.content;
}

function triggerDownload(src: string, name: string) {
  const link = document.createElement('a');
  link.href = src;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export default function MediaApp({ payload }: AppProps) {
  const nodes = useFilesStore((s) => s.nodes);
  const ready = useFilesStore((s) => s.ready);
  const pushToast = useUiStore((s) => s.pushToast);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'original' | 'yours'>('all');

  const items = useMemo<GalleryItem[]>(() => {
    return Object.values(nodes)
      .filter((node) => node.kind === 'file' && node.trashedAt === null && node.mime.startsWith('image/'))
      .map((node) => ({
        node,
        src: sourceFor(node),
        title: prettyTitle(node.name),
        path: buildPath(nodes, node.id),
        original: ORIGINAL_NAMES.has(node.name),
      }))
      .sort((a, b) => {
        if (a.original !== b.original) return a.original ? -1 : 1;
        return a.node.name.localeCompare(b.node.name);
      });
  }, [nodes]);

  const filtered = useMemo(() => {
    if (filter === 'original') return items.filter((item) => item.original);
    if (filter === 'yours') return items.filter((item) => !item.original);
    return items;
  }, [items, filter]);

  // Open a specific image when another app launches Media with { path }.
  useEffect(() => {
    if (!payload?.path || !ready) return;
    const match = items.find((item) => item.path === payload.path);
    if (match) {
      setFilter('all');
      setSelectedId(match.node.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload?.path, payload?.nonce, ready]);

  const selectedIndex = selectedId ? filtered.findIndex((item) => item.node.id === selectedId) : -1;
  const selected = selectedIndex >= 0 ? filtered[selectedIndex] : null;

  const step = useCallback(
    (direction: 1 | -1) => {
      if (filtered.length === 0) return;
      const base = selectedIndex >= 0 ? selectedIndex : 0;
      const next = (base + direction + filtered.length) % filtered.length;
      setSelectedId(filtered[next].node.id);
    },
    [filtered, selectedIndex],
  );

  useEffect(() => {
    if (!selectedId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') step(1);
      else if (event.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId, step]);

  const originalCount = items.filter((item) => item.original).length;
  const yoursCount = items.length - originalCount;

  if (!ready) {
    return (
      <div className="app media-app">
        <div className="app-loading">
          <span className="spinner" aria-hidden="true" />
          <span>Preparing gallery…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="app media-app">
      <div className="media-head">
        <div>
          <span className="eyebrow">
            <ImageIcon size={13} aria-hidden="true" /> Media
          </span>
          <h2>Wallpapers &amp; original artwork</h2>
          <p>
            Four original SVG pieces made for the Astra concept, plus any images you import into
            <code> ~/Pictures</code>. Everything stays in your virtual workspace.
          </p>
        </div>
        <div className="media-filters" role="group" aria-label="Gallery filter">
          <button type="button" className={cx('media-filter', filter === 'all' && 'is-active')} onClick={() => setFilter('all')} aria-pressed={filter === 'all'}>
            All <span>{items.length}</span>
          </button>
          <button type="button" className={cx('media-filter', filter === 'original' && 'is-active')} onClick={() => setFilter('original')} aria-pressed={filter === 'original'}>
            Astra originals <span>{originalCount}</span>
          </button>
          <button type="button" className={cx('media-filter', filter === 'yours' && 'is-active')} onClick={() => setFilter('yours')} aria-pressed={filter === 'yours'}>
            Your imports <span>{yoursCount}</span>
          </button>
        </div>
      </div>

      <div className="media-body">
        {filtered.length === 0 ? (
          <div className="media-empty">
            <span className="media-empty-icon">
              <ImageIcon size={28} aria-hidden="true" />
            </span>
            <h3>{filter === 'yours' ? 'No imported images yet' : 'The gallery is empty'}</h3>
            <p>
              Import SVG, PNG, JPG, WebP or GIF files (up to 1.5 MB each) into <code>~/Pictures</code> using the Files app
              and they will appear here.
            </p>
            <div className="media-empty-actions">
              <button
                type="button"
                className="btn-soft btn-accent"
                onClick={() => {
                  pushToast({
                    title: 'Tip: import from Files',
                    body: 'Open Files, go to Pictures and choose Upload. Images appear in this gallery.',
                    tone: 'info',
                  });
                  launchApp('files', { path: '/home/student/Pictures' });
                }}
              >
                <FolderOpen size={15} aria-hidden="true" /> Open Files → Pictures
              </button>
              {filter !== 'all' && (
                <button type="button" className="btn-soft" onClick={() => setFilter('all')}>
                  Show all
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="media-grid">
            {filtered.map((item) => (
              <button
                key={item.node.id}
                type="button"
                className="media-card"
                onClick={() => setSelectedId(item.node.id)}
              >
                <span className="media-thumb">
                  <img src={item.src} alt="" loading="lazy" />
                  <span className="media-thumb-overlay">
                    <span className="media-thumb-zoom">
                      <Maximize2 size={16} aria-hidden="true" /> View
                    </span>
                  </span>
                  {item.original && <span className="media-original-badge">Original</span>}
                </span>
                <span className="media-card-meta">
                  <span className="media-card-title">{item.title}</span>
                  <span className="media-card-sub">
                    {item.node.name} · {formatBytes(item.node.size)}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <footer className="media-foot">
        <Info size={13} aria-hidden="true" />
        <span>
          Original Astra artwork is released with the project for the concept demo. Images imported from your computer
          remain yours and never leave this browser.
        </span>
      </footer>

      <Modal
        open={Boolean(selected)}
        title={selected ? `${selected.title} preview` : 'Image preview'}
        onClose={() => setSelectedId(null)}
        size="lg"
        bare
      >
        {selected && (
          <div className="media-lightbox">
            <div className="media-lightbox-top">
              <div>
                <strong>{selected.title}</strong>
                <span>
                  {selected.node.name} · {formatBytes(selected.node.size)} · {selected.original ? 'Original Astra artwork' : 'Imported to Pictures'}
                </span>
              </div>
              <button type="button" className="icon-btn" onClick={() => setSelectedId(null)} aria-label="Close preview">
                <X size={18} />
              </button>
            </div>
            <div className="media-lightbox-stage">
              <button type="button" className="media-lightbox-nav is-prev" onClick={() => step(-1)} aria-label="Previous image" disabled={filtered.length < 2}>
                <ChevronLeft size={22} />
              </button>
              <img src={selected.src} alt={`${selected.title} — ${selected.original ? 'original Astra OS concept artwork' : 'imported image'}`} />
              <button type="button" className="media-lightbox-nav is-next" onClick={() => step(1)} aria-label="Next image" disabled={filtered.length < 2}>
                <ChevronRight size={22} />
              </button>
            </div>
            <div className="media-lightbox-foot">
              <span className="media-lightbox-count">
                {selectedIndex + 1} / {filtered.length} · saved in {selected.path.replace('/home/student', '~')}
              </span>
              <div className="media-lightbox-actions">
                <button
                  type="button"
                  className="btn-soft btn-sm"
                  onClick={() => {
                    triggerDownload(selected.src, selected.node.name);
                    pushToast({ title: `Downloaded ${selected.node.name}`, tone: 'success' });
                  }}
                >
                  <Download size={14} aria-hidden="true" /> Download
                </button>
                <button
                  type="button"
                  className="btn-soft btn-sm"
                  onClick={() => {
                    const folder = selected.path.slice(0, selected.path.lastIndexOf('/')) || '/home/student/Pictures';
                    setSelectedId(null);
                    launchApp('files', { path: folder });
                  }}
                >
                  <FolderOpen size={14} aria-hidden="true" /> Show in Files
                </button>
                <button
                  type="button"
                  className="btn-soft btn-sm btn-danger"
                  onClick={async () => {
                    const name = selected.node.name;
                    const result = await useFilesStore.getState().trash([selected.node.id]);
                    if (result.ok) {
                      pushToast({ title: `“${name}” moved to Trash`, tone: 'success' });
                      setSelectedId(null);
                    } else {
                      pushToast({ title: result.error ?? 'Could not move image to Trash', tone: 'warning' });
                    }
                  }}
                >
                  <Trash2 size={14} aria-hidden="true" /> Move to Trash
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
