import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  HardDrive,
  PackageOpen,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { cx } from '../../core/format';
import { notify } from '../../core/notificationStore';
import { useUiStore } from '../../core/uiStore';
import type { AppProps } from '../../types';
import {
  SOFTWARE_CATALOG,
  SOFTWARE_CATEGORIES,
  type CatalogItem,
  type SoftwareCategory,
} from './catalog';
import { useSoftwareStore } from './softwareStore';

const CATEGORY_TONE: Record<SoftwareCategory, string> = {
  Study: 'is-study',
  Science: 'is-science',
  Creative: 'is-creative',
  Essentials: 'is-essentials',
};

export default function SoftwareApp(_props: AppProps) {
  const installed = useSoftwareStore((s) => s.installed);
  const install = useSoftwareStore((s) => s.install);
  const uninstall = useSoftwareStore((s) => s.uninstall);
  const pushToast = useUiStore((s) => s.pushToast);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | SoftwareCategory>('All');
  const [tab, setTab] = useState<'discover' | 'installed'>('discover');
  const [progress, setProgress] = useState<Record<string, number>>({});
  const progressRef = useRef<Record<string, number>>({});
  const timersRef = useRef<Record<string, number>>({});

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      Object.values(timers).forEach((timer) => window.clearInterval(timer));
    };
  }, []);

  const startInstall = (item: CatalogItem) => {
    if (installed.includes(item.id) || progressRef.current[item.id] !== undefined) return;
    progressRef.current[item.id] = 0;
    setProgress((prev) => ({ ...prev, [item.id]: 0 }));

    const timer = window.setInterval(() => {
      const current = progressRef.current[item.id];
      if (current === undefined) {
        window.clearInterval(timer);
        return;
      }
      const next = Math.min(100, current + 9 + Math.random() * 14);
      progressRef.current[item.id] = next;
      setProgress((prev) => ({ ...prev, [item.id]: Math.round(next) }));

      if (next >= 100) {
        window.clearInterval(timer);
        delete timersRef.current[item.id];
        delete progressRef.current[item.id];
        setProgress((prev) => {
          const copy = { ...prev };
          delete copy[item.id];
          return copy;
        });
        install(item.id);
        pushToast({
          title: `${item.name} installed (simulated)`,
          body: 'No package was downloaded. This is a browser demonstration of the Software Center.',
          tone: 'success',
        });
        notify({
          title: `${item.name} added to your demo`,
          body: 'Simulated install complete. Nothing was downloaded or changed on your device.',
          appId: 'software',
          tone: 'success',
        });
      }
    }, 170);
    timersRef.current[item.id] = timer;
  };

  const removeItem = (item: CatalogItem) => {
    uninstall(item.id);
    pushToast({
      title: `${item.name} removed (simulated)`,
      body: 'The demo catalogue state was updated in this browser only.',
      tone: 'info',
    });
  };

  const installedItems = useMemo(
    () => SOFTWARE_CATALOG.filter((item) => installed.includes(item.id)),
    [installed],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const pool = tab === 'installed' ? installedItems : SOFTWARE_CATALOG;
    return pool.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!needle) return true;
      return `${item.name} ${item.tagline} ${item.description} ${item.tags.join(' ')} ${item.category}`
        .toLowerCase()
        .includes(needle);
    });
  }, [tab, installedItems, category, query]);

  const installedSize = installedItems.reduce((sum, item) => sum + item.sizeMb, 0);
  const installingCount = Object.keys(progress).length;

  return (
    <div className="app sw-app">
      <div className="sw-head">
        <div className="sw-head-text">
          <span className="eyebrow">
            <PackageOpen size={13} aria-hidden="true" /> Software Center
          </span>
          <h2>Tools for studying, made simple.</h2>
          <p>
            A curated catalogue for the Astra concept. Every install here is <strong>simulated</strong> — no
            package is downloaded and nothing on your computer changes.
          </p>
        </div>
        <div className="sw-head-stats" aria-label="Catalogue summary">
          <div>
            <span className="sw-stat-value">{SOFTWARE_CATALOG.length}</span>
            <span className="sw-stat-label">Packages</span>
          </div>
          <div>
            <span className="sw-stat-value">{installedItems.length}</span>
            <span className="sw-stat-label">Installed (demo)</span>
          </div>
          <div>
            <span className="sw-stat-value">{installedSize >= 1024 ? `${(installedSize / 1024).toFixed(1)} GB` : `${installedSize} MB`}</span>
            <span className="sw-stat-label">Simulated size</span>
          </div>
        </div>
      </div>

      <div className="sw-sim-banner" role="note">
        <ShieldCheck size={15} aria-hidden="true" />
        <span>
          Simulation only: installing an item updates this demo’s catalogue and nothing else. Real Astra packages do
          not exist yet.
        </span>
        {installingCount > 0 && <em>{installingCount} installing…</em>}
      </div>

      <div className="app-toolbar sw-toolbar">
        <div className="segmented" role="tablist" aria-label="Software Center views">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'discover'}
            className={tab === 'discover' ? 'is-active' : ''}
            onClick={() => setTab('discover')}
          >
            <Sparkles size={13} aria-hidden="true" /> Discover
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'installed'}
            className={tab === 'installed' ? 'is-active' : ''}
            onClick={() => setTab('installed')}
          >
            <HardDrive size={13} aria-hidden="true" /> Installed ({installedItems.length})
          </button>
        </div>

        <div className="sw-cats" role="group" aria-label="Categories">
          {SOFTWARE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={cx('sw-cat', category === cat && 'is-active')}
              onClick={() => setCategory(cat)}
              aria-pressed={category === cat}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="sw-search">
          <Search size={14} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search packages…"
            aria-label="Search packages"
            spellCheck={false}
          />
          {query && (
            <button type="button" className="icon-btn" onClick={() => setQuery('')} aria-label="Clear search">
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      <div className="sw-body">
        {filtered.length === 0 ? (
          <div className="sw-empty">
            <span className="sw-empty-icon">
              <PackageOpen size={28} aria-hidden="true" />
            </span>
            <h3>{tab === 'installed' && !query && category === 'All' ? 'Nothing installed yet' : 'No packages match'}</h3>
            <p>
              {tab === 'installed' && !query && category === 'All'
                ? 'Browse the curated catalogue and try a simulated install.'
                : 'Try a different category or clear your search.'}
            </p>
            {tab === 'installed' && !query && category === 'All' ? (
              <button type="button" className="btn-soft btn-accent" onClick={() => setTab('discover')}>
                Browse catalogue
              </button>
            ) : (
              <button
                type="button"
                className="btn-soft"
                onClick={() => {
                  setQuery('');
                  setCategory('All');
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="sw-grid">
            {filtered.map((item) => {
              const isInstalled = installed.includes(item.id);
              const pct = progress[item.id];
              const isInstalling = pct !== undefined;
              const Icon = item.icon;
              return (
                <article key={item.id} className={cx('sw-card', isInstalled && 'is-installed', isInstalling && 'is-installing')}>
                  <div className="sw-card-top">
                    <span className="sw-icon" style={{ background: item.tint }}>
                      <Icon size={24} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <div className="sw-card-title">
                      <h3>{item.name}</h3>
                      <span className="sw-card-version">
                        {item.version} · {item.sizeMb} MB
                      </span>
                    </div>
                    <span className={cx('sw-cat-badge', CATEGORY_TONE[item.category])}>{item.category}</span>
                  </div>

                  <p className="sw-card-tagline">{item.tagline}</p>
                  <p className="sw-card-desc">{item.description}</p>

                  <div className="sw-tags">
                    {item.tags.map((tag) => (
                      <span key={tag} className="sw-tag">{tag}</span>
                    ))}
                  </div>

                  {isInstalling ? (
                    <div className="sw-progress-wrap" role="status" aria-live="polite">
                      <div className="sw-progress-head">
                        <span>Installing (simulated)…</span>
                        <strong>{pct}%</strong>
                      </div>
                      <div className="sw-progress" role="progressbar" aria-label={`Simulated install progress for ${item.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
                        <span style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  ) : isInstalled ? (
                    <div className="sw-card-actions">
                      <span className="sw-installed-chip">
                        <Check size={14} aria-hidden="true" /> Installed in demo
                      </span>
                      <button type="button" className="btn-soft btn-sm btn-danger" onClick={() => removeItem(item)}>
                        <Trash2 size={13} aria-hidden="true" /> Remove
                      </button>
                    </div>
                  ) : (
                    <div className="sw-card-actions">
                      <button type="button" className="btn-soft btn-sm btn-accent" onClick={() => startInstall(item)}>
                        <Download size={14} aria-hidden="true" /> Install (simulated)
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
