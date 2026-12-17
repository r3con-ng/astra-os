import { X } from 'lucide-react';
import { AppGlyph } from '../../components/AppGlyph';
import { Wallpaper } from '../../components/Wallpaper';
import { APP_MANIFEST_MAP } from '../../config/appRegistry';
import { cx } from '../../core/format';
import { useI18n } from '../../core/i18n';
import { useSettingsStore } from '../../core/settingsStore';
import { useUiStore } from '../../core/uiStore';
import { useWindowStore, WORKSPACE_COUNT } from '../../core/windowStore';

const WORKSPACE_LABELS = ['Main', 'Study', 'Projects'];

export function WorkspaceOverview() {
  const { t, locale } = useI18n();
  const closePanel = useUiStore((s) => s.closePanel);
  const windows = useWindowStore((s) => s.windows);
  const current = useWindowStore((s) => s.currentWorkspace);
  const switchWorkspace = useWindowStore((s) => s.switchWorkspace);
  const wallpaper = useSettingsStore((s) => s.wallpaper);

  return (
    <div className="overview-backdrop" onPointerDown={closePanel}>
      <section
        className="overview"
        role="dialog"
        aria-modal="true"
        aria-label={t('overview.title')}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <header className="overview-head">
          <div>
            <span className="eyebrow">Activities</span>
            <h2>{t('overview.title')}</h2>
            <p>{t('overview.hint')}</p>
          </div>
          <button type="button" className="icon-btn" onClick={closePanel} aria-label={t('common.close')}>
            <X size={18} />
          </button>
        </header>

        <div className="overview-grid">
          {Array.from({ length: WORKSPACE_COUNT }, (_value, index) => {
            const wins = windows.filter((w) => w.workspace === index).sort((a, b) => b.z - a.z);
            return (
              <button
                key={index}
                type="button"
                className={cx('workspace-card', current === index && 'is-current')}
                onClick={() => {
                  switchWorkspace(index);
                  closePanel();
                }}
                aria-current={current === index ? 'true' : undefined}
              >
                {/* Meta comes first in the DOM so the button's accessible name (its
                    visible content) starts with the workspace name and window count. */}
                <span className="workspace-meta">
                  <span className="workspace-name">
                    {WORKSPACE_LABELS[index]}{' '}
                    <span className="workspace-index" aria-hidden="true">
                      · {index + 1}
                    </span>
                  </span>
                  <span className="workspace-count">
                    {wins.length} {wins.length === 1 ? 'window' : 'windows'}
                  </span>
                </span>
                <span className="workspace-thumb">
                  <Wallpaper variant={wallpaper} animated={false} />
                  <span className="workspace-thumb-dim" />
                  <span className="workspace-minis">
                    {wins.slice(0, 4).map((win) => {
                      const manifest = APP_MANIFEST_MAP[win.appId];
                      return (
                        <span key={win.id} className={cx('workspace-mini', win.minimized && 'is-minimized')}>
                          <AppGlyph appId={win.appId} size={18} />
                          <span className="workspace-mini-text">
                            {locale === 'hi' ? manifest.nameHi : manifest.name}
                          </span>
                        </span>
                      );
                    })}
                    {wins.length === 0 && <span className="workspace-empty">Empty workspace</span>}
                    {wins.length > 4 && <span className="workspace-more">+{wins.length - 4} more</span>}
                  </span>
                  {current === index && <span className="workspace-current">Current</span>}
                </span>
              </button>
            );
          })}
        </div>

        <footer className="overview-foot">
          <span>
            <kbd className="kbd">Ctrl</kbd> <kbd className="kbd">Alt</kbd> <kbd className="kbd">←</kbd>{' '}
            <kbd className="kbd">→</kbd> switch workspaces
          </span>
          <span>
            <kbd className="kbd">Shift</kbd> <kbd className="kbd">Esc</kbd> applications
          </span>
          <span>
            <kbd className="kbd">Esc</kbd> close
          </span>
        </footer>
      </section>
    </div>
  );
}
