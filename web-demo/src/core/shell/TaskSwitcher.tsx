import { useEffect } from 'react';
import { AppGlyph } from '../../components/AppGlyph';
import { APP_MANIFEST_MAP } from '../../config/appRegistry';
import { cx } from '../../core/format';
import { useI18n } from '../../core/i18n';
import { useUiStore } from '../../core/uiStore';
import { useWindowStore } from '../../core/windowStore';

export function TaskSwitcher() {
  const { t, locale } = useI18n();
  const windows = useWindowStore((s) => s.windows);
  const currentWorkspace = useWindowStore((s) => s.currentWorkspace);
  const focusedId = useWindowStore((s) => s.focusedId);
  const focusWindow = useWindowStore((s) => s.focusWindow);
  const index = useUiStore((s) => s.switcherIndex);
  const setSwitcherIndex = useUiStore((s) => s.setSwitcherIndex);
  const closePanel = useUiStore((s) => s.closePanel);

  const ordered = windows
    .filter((w) => w.workspace === currentWorkspace && !w.minimized)
    .sort((a, b) => b.z - a.z);

  useEffect(() => {
    if (ordered.length === 0) {
      closePanel();
    } else if (index >= ordered.length) {
      setSwitcherIndex(0);
    }
  }, [ordered.length, index, closePanel, setSwitcherIndex]);

  if (ordered.length === 0) return null;

  return (
    <div className="switcher-backdrop" onPointerDown={closePanel}>
      <section
        className="switcher"
        role="dialog"
        aria-modal="true"
        aria-label={t('switcher.title')}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <div className="switcher-head">{t('switcher.title')}</div>
        <div className="switcher-row">
          {ordered.map((win, itemIndex) => {
            const manifest = APP_MANIFEST_MAP[win.appId];
            const selected = itemIndex === (index % ordered.length);
            return (
              <button
                key={win.id}
                type="button"
                className={cx('switcher-card', selected && 'is-selected', win.id === focusedId && 'is-current')}
                onMouseEnter={() => setSwitcherIndex(itemIndex)}
                onClick={() => {
                  focusWindow(win.id);
                  closePanel();
                }}
              >
                <AppGlyph appId={win.appId} size={42} />
                <span className="switcher-card-name">{locale === 'hi' ? manifest.nameHi : manifest.name}</span>
                <span className="switcher-card-sub">{win.maximized ? 'Maximized' : win.snap ? `Snapped ${win.snap === 'maximized' ? 'full' : win.snap}` : 'Window'}</span>
              </button>
            );
          })}
        </div>
        <div className="switcher-hint">
          Hold <kbd className="kbd">Alt</kbd> · tap <kbd className="kbd">Tab</kbd> to move · release to switch
        </div>
      </section>
    </div>
  );
}
