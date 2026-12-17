import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Clock3,
  GraduationCap,
  LayoutGrid,
  Lock,
  NotebookPen,
  RotateCcw,
  Search,
  SearchX,
  Settings2,
  Wrench,
} from 'lucide-react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { AppGlyph } from '../../components/AppGlyph';
import { APP_MANIFEST_MAP, APP_MANIFESTS } from '../../config/appRegistry';
import { useDockStore } from '../../core/dockStore';
import { cx } from '../../core/format';
import { useI18n } from '../../core/i18n';
import { useWindowWidth } from '../../core/hooks';
import { useUiStore } from '../../core/uiStore';
import { useWindowStore } from '../../core/windowStore';
import type { AppId } from '../../types';

const CATEGORIES = [
  { id: 'all', icon: LayoutGrid },
  { id: 'education', icon: GraduationCap },
  { id: 'productivity', icon: NotebookPen },
  { id: 'system', icon: Settings2 },
  { id: 'utilities', icon: Wrench },
] as const;

interface LauncherProps {
  onLock: () => void;
  onRestartDemo: () => void;
}

export function Launcher({ onLock, onRestartDemo }: LauncherProps) {
  const { t, locale } = useI18n();
  const closePanel = useUiStore((s) => s.closePanel);
  const category = useUiStore((s) => s.launcherCategory);
  const setCategory = useUiStore((s) => s.setLauncherCategory);
  const recent = useDockStore((s) => s.recent);
  const width = useWindowWidth();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const columns = width >= 1080 ? 4 : width >= 680 ? 3 : 2;

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return APP_MANIFESTS.filter((manifest) => {
      if (category !== 'all' && manifest.category !== category) return false;
      if (!needle) return true;
      const haystack = [
        manifest.name,
        manifest.nameHi,
        manifest.description,
        manifest.descriptionHi,
        manifest.id,
        manifest.category,
        ...manifest.capabilities,
      ]
        .join(' ')
        .toLowerCase();
      return needle.split(/\s+/).every((part) => haystack.includes(part));
    });
  }, [query, category]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, category]);

  useEffect(() => {
    if (activeIndex >= filtered.length) setActiveIndex(Math.max(0, filtered.length - 1));
  }, [filtered.length, activeIndex]);

  const openApp = (appId: AppId) => {
    useWindowStore.getState().openApp(appId);
    closePanel();
  };

  const openActive = () => {
    const item = filtered[activeIndex];
    if (item) openApp(item.id);
  };

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closePanel();
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setActiveIndex((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((i) => (filtered.length ? Math.min(filtered.length - 1, i + columns) : 0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((i) => (filtered.length ? Math.max(0, i - columns) : 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      openActive();
    } else if (event.key === 'Tab' && !event.shiftKey && filtered.length > 0) {
      // Keep keyboard movement inside the grid.
      event.preventDefault();
      setActiveIndex((i) => (i + 1) % filtered.length);
    }
  };

  const recentApps = recent.filter((id) => APP_MANIFEST_MAP[id]).slice(0, 4);
  const showRecent = query.trim() === '' && recentApps.length > 0;
  const activeLabel = t(`launcher.${category}`).toLowerCase();

  return (
    <div className="launcher-backdrop" onPointerDown={closePanel}>
      <section
        className="launcher"
        role="dialog"
        aria-modal="true"
        aria-label={t('launcher.title')}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <div className="launcher-top">
          <div className="launcher-search">
            <Search size={18} aria-hidden="true" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={onInputKeyDown}
              placeholder={t('launcher.search')}
              aria-label={t('launcher.search')}
              aria-controls="launcher-grid"
              autoComplete="off"
              spellCheck={false}
            />
            <kbd className="kbd">Esc</kbd>
          </div>
        </div>

        <div className="launcher-body">
          <aside className="launcher-side" aria-label="Categories">
            <div className="launcher-side-title">{t('launcher.title')}</div>
            <div className="launcher-cats" role="group" aria-label="App categories">
              {CATEGORIES.map(({ id, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  className={cx('launcher-cat', category === id && 'is-active')}
                  onClick={() => setCategory(id)}
                  aria-pressed={category === id}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{t(`launcher.${id}`)}</span>
                </button>
              ))}
            </div>
            <p className="launcher-side-note">
              {locale === 'hi'
                ? 'ब्राउज़र डेमो — कोई वास्तविक ऐप इंस्टॉल नहीं होता।'
                : 'Browser demo — launching an app never installs real software.'}
            </p>
          </aside>

          <div className="launcher-main">
            {showRecent && (
              <div className="launcher-recent">
                <div className="launcher-section-label">
                  <Clock3 size={13} aria-hidden="true" />
                  {t('launcher.recent')}
                </div>
                <div className="launcher-recent-row">
                  {recentApps.map((appId) => (
                    <button key={appId} type="button" className="launcher-recent-chip" onClick={() => openApp(appId)}>
                      <AppGlyph appId={appId} size={26} />
                      <span>{locale === 'hi' ? APP_MANIFEST_MAP[appId].nameHi : APP_MANIFEST_MAP[appId].name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="launcher-section-head">
              <span className="launcher-section-label">{activeLabel}</span>
              <span className="launcher-count">{filtered.length}</span>
            </div>

            {filtered.length === 0 ? (
              <div className="launcher-empty">
                <SearchX size={28} aria-hidden="true" />
                <p>{t('launcher.empty')}</p>
                <button
                  type="button"
                  className="btn-soft btn-sm"
                  onClick={() => {
                    setQuery('');
                    setCategory('all');
                    inputRef.current?.focus();
                  }}
                >
                  Show all apps
                </button>
              </div>
            ) : (
              <div
                id="launcher-grid"
                className="launcher-grid"
                role="group"
                aria-label={activeLabel}
                style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
              >
                {filtered.map((manifest, index) => (
                  <button
                    key={manifest.id}
                    id={`launcher-item-${manifest.id}`}
                    type="button"
                    tabIndex={index === activeIndex ? 0 : -1}
                    className={cx('launcher-item', index === activeIndex && 'is-active')}
                    onClick={() => openApp(manifest.id)}
                    onMouseEnter={() => setActiveIndex(index)}
                  >
                    <AppGlyph appId={manifest.id} size={54} />
                    <span className="launcher-item-text">
                      <span className="launcher-item-name">
                        {locale === 'hi' ? manifest.nameHi : manifest.name}
                      </span>
                      <span className="launcher-item-desc">
                        {locale === 'hi' ? manifest.descriptionHi : manifest.description}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <footer className="launcher-foot">
          <span className="launcher-hint">
            <kbd className="kbd">↑</kbd>
            <kbd className="kbd">↓</kbd>
            {locale === 'hi' ? 'चुनें' : 'browse'}
            <kbd className="kbd">Enter</kbd>
            {locale === 'hi' ? 'खोलें' : 'open'}
          </span>
          <div className="launcher-foot-actions">
            <a href="/" className="launcher-foot-btn launcher-site-link">
              <ArrowLeft size={14} aria-hidden="true" /> {t('launcher.site')}
            </a>
            <button
              type="button"
              className="launcher-foot-btn"
              onClick={() => {
                closePanel();
                onLock();
              }}
            >
              <Lock size={14} aria-hidden="true" /> {t('panel.lock')}
            </button>
            <button
              type="button"
              className="launcher-foot-btn"
              onClick={() => {
                closePanel();
                onRestartDemo();
              }}
            >
              <RotateCcw size={14} aria-hidden="true" /> {t('panel.restart')}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
