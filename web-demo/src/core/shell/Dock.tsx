import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, MonitorDot, Pin, PinOff, Plus, Square, X } from 'lucide-react';
import type { KeyboardEvent as ReactKeyboardEvent, DragEvent as ReactDragEvent } from 'react';
import { AppGlyph } from '../../components/AppGlyph';
import { BrandMark } from '../../components/Brand';
import { APP_MANIFEST_MAP } from '../../config/appRegistry';
import { useDockStore } from '../../core/dockStore';
import { cx } from '../../core/format';
import { useI18n } from '../../core/i18n';
import { useSettingsStore } from '../../core/settingsStore';
import { useUiStore } from '../../core/uiStore';
import { useWindowStore } from '../../core/windowStore';
import type { AppId } from '../../types';

interface DockMenuState {
  x: number;
  y: number;
  appId: AppId;
}

const DOCK_ICON_SIZE = { sm: 40, md: 46, lg: 52 } as const;

export function Dock() {
  const { t, locale } = useI18n();
  const dockSize = useSettingsStore((s) => s.dockSize);
  const pinned = useDockStore((s) => s.pinned);
  const togglePin = useDockStore((s) => s.togglePin);
  const movePinned = useDockStore((s) => s.movePinned);
  const reorderPinned = useDockStore((s) => s.reorderPinned);
  const windows = useWindowStore((s) => s.windows);
  const focusedId = useWindowStore((s) => s.focusedId);
  const currentWorkspace = useWindowStore((s) => s.currentWorkspace);
  const panel = useUiStore((s) => s.panel);
  const togglePanel = useUiStore((s) => s.togglePanel);
  const pushToast = useUiStore((s) => s.pushToast);

  const [menu, setMenu] = useState<DockMenuState | null>(null);
  const [drag, setDrag] = useState<{ source: AppId; over: AppId | null } | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const iconSize = DOCK_ICON_SIZE[dockSize];

  const runningIds: AppId[] = [];
  windows.forEach((w) => {
    if (!runningIds.includes(w.appId)) runningIds.push(w.appId);
  });
  const dockApps: AppId[] = [...pinned, ...runningIds.filter((id) => !pinned.includes(id))];
  const focusedWindow = windows.find((w) => w.id === focusedId) ?? null;

  useEffect(() => {
    if (!menu) return;
    const onPointerDown = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenu(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenu(null);
    };
    const onBlur = () => setMenu(null);
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlur);
    };
  }, [menu]);

  const appName = (appId: AppId) => {
    const manifest = APP_MANIFEST_MAP[appId];
    return locale === 'hi' ? manifest.nameHi : manifest.name;
  };

  const handleAppClick = (appId: AppId) => {
    const state = useWindowStore.getState();
    const appWindows = state.windows.filter((w) => w.appId === appId).sort((a, b) => b.z - a.z);
    if (appWindows.length === 0) {
      state.openApp(appId);
      return;
    }
    const visibleHere = appWindows.filter((w) => w.workspace === state.currentWorkspace && !w.minimized);
    const focusedHere = visibleHere.find((w) => w.id === state.focusedId);
    if (focusedHere) {
      state.minimizeWindow(focusedHere.id);
      return;
    }
    const target =
      visibleHere[0] ??
      appWindows.find((w) => !w.minimized) ??
      appWindows.find((w) => w.workspace === state.currentWorkspace) ??
      appWindows[0];
    if (target) state.focusWindow(target.id);
  };

  const closeTopWindow = (appId: AppId) => {
    const state = useWindowStore.getState();
    const top = state.windows.filter((w) => w.appId === appId).sort((a, b) => b.z - a.z)[0];
    if (top) state.closeWindow(top.id);
  };

  const runningCount = runningIds.length;

  const onDragStart = (event: ReactDragEvent<HTMLDivElement>, appId: AppId) => {
    if (!pinned.includes(appId)) {
      event.preventDefault();
      return;
    }
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/astra-app', appId);
    setDrag({ source: appId, over: null });
  };

  const onDragOver = (event: ReactDragEvent<HTMLDivElement>, appId: AppId) => {
    if (!drag) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (drag.over !== appId && pinned.includes(appId)) setDrag({ ...drag, over: appId });
  };

  const onDrop = (event: ReactDragEvent<HTMLDivElement>, appId: AppId) => {
    event.preventDefault();
    if (drag && pinned.includes(appId)) {
      const pinnedSource = pinned.indexOf(drag.source);
      const pinnedTarget = pinned.indexOf(appId);
      if (pinnedSource !== -1 && pinnedTarget !== -1) {
        reorderPinned(drag.source, appId);
      }
    }
    setDrag(null);
  };

  const focusDockItem = (index: number) => {
    const nodes = document.querySelectorAll<HTMLElement>('.dock-app');
    nodes[index]?.focus();
  };

  const onDockKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (!target.classList.contains('dock-app')) return;
    const items = Array.from(document.querySelectorAll<HTMLElement>('.dock-app'));
    const index = items.indexOf(target);
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusDockItem((index + 1) % items.length);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusDockItem((index - 1 + items.length) % items.length);
    }
  };

  return (
    <>
      <div className="dock-wrap">
        <nav className="dock" aria-label="Application dock" onKeyDown={onDockKeyDown}>
          <button
            type="button"
            className={`dock-app dock-launcher ${panel === 'launcher' ? 'is-open' : ''}`}
            onClick={() => togglePanel('launcher')}
            aria-label={t('launcher.title')}
            title={t('dock.launcher')}
            aria-haspopup="dialog"
            aria-expanded={panel === 'launcher'}
          >
            <span className="dock-launcher-mark">
              <BrandMark size={Math.round(iconSize * 0.78)} />
            </span>
            <span className="dock-tip" role="tooltip">
              {t('launcher.title')}
            </span>
          </button>

          <span className="dock-sep" aria-hidden="true" />

          <div className="dock-apps">
            {dockApps.map((appId) => {
              const isRunning = runningIds.includes(appId);
              const isFocused = focusedWindow?.appId === appId && focusedWindow.workspace === currentWorkspace;
              const isPinned = pinned.includes(appId);
              const isDragging = drag?.source === appId;
              const isOver = drag?.over === appId && drag.source !== appId;
              return (
                <div
                  key={appId}
                  className={cx('dock-item', isDragging && 'is-dragging', isOver && 'is-dragover')}
                  draggable={isPinned}
                  onDragStart={(event) => onDragStart(event, appId)}
                  onDragOver={(event) => onDragOver(event, appId)}
                  onDragLeave={() => {
                    if (drag && drag.over === appId) setDrag({ ...drag, over: null });
                  }}
                  onDrop={(event) => onDrop(event, appId)}
                  onDragEnd={() => setDrag(null)}
                >
                  <button
                    type="button"
                    className={cx('dock-app', isRunning && 'is-running', isFocused && 'is-focused')}
                    onClick={() => handleAppClick(appId)}
                    onContextMenu={(event) => {
                      event.preventDefault();
                      setMenu({
                        x: Math.min(event.clientX, window.innerWidth - 230),
                        y: Math.max(48, event.clientY - 10),
                        appId,
                      });
                    }}
                    aria-label={`${appName(appId)}${isRunning ? ' — running' : ''}`}
                    aria-haspopup="menu"
                  >
                    <AppGlyph appId={appId} size={iconSize} className="dock-glyph" />
                    <span className="dock-tip" role="tooltip">
                      {appName(appId)}
                      {isRunning ? ' · running' : ''}
                    </span>
                  </button>
                  {isRunning && <span className={cx('dock-run', isFocused && 'is-focused')} aria-hidden="true" />}
                </div>
              );
            })}
          </div>

          <span className="dock-sep" aria-hidden="true" />

          <button
            type="button"
            className="dock-app dock-util"
            onClick={() => useWindowStore.getState().showDesktop()}
            aria-label={t('dock.showDesktop')}
            title={t('dock.showDesktop')}
          >
            <span className="dock-util-icon">
              <MonitorDot size={Math.round(iconSize * 0.42)} aria-hidden="true" />
            </span>
            <span className="dock-tip" role="tooltip">
              {t('dock.showDesktop')}
            </span>
          </button>
        </nav>
        <span className="sr-only" aria-live="polite">
          {runningCount > 0 ? `${runningCount} ${runningCount === 1 ? 'app' : 'apps'} running` : 'No apps running'}
        </span>
      </div>

      {menu && (
        <div
          ref={menuRef}
          className="popover dock-menu"
          role="menu"
          style={{ left: Math.max(8, menu.x), top: Math.min(menu.y, window.innerHeight - 250) }}
          aria-label={`${appName(menu.appId)} actions`}
        >
          <div className="dock-menu-head">
            <AppGlyph appId={menu.appId} size={26} />
            <span>{appName(menu.appId)}</span>
          </div>
          {!APP_MANIFEST_MAP[menu.appId].singleInstance && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                useWindowStore.getState().openApp(menu.appId);
                setMenu(null);
              }}
            >
              <Plus size={15} aria-hidden="true" /> New window
            </button>
          )}
          {windows.some((w) => w.appId === menu.appId) && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                useWindowStore.getState().focusApp(menu.appId);
                setMenu(null);
              }}
            >
              <Square size={15} aria-hidden="true" /> Restore window
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const nowPinned = togglePin(menu.appId);
              pushToast({
                title: nowPinned ? `${appName(menu.appId)} pinned to dock` : `${appName(menu.appId)} removed from dock`,
                tone: 'info',
              });
              setMenu(null);
            }}
          >
            {pinned.includes(menu.appId) ? (
              <>
                <PinOff size={15} aria-hidden="true" /> {t('dock.unpin')}
              </>
            ) : (
              <>
                <Pin size={15} aria-hidden="true" /> {t('dock.pin')}
              </>
            )}
          </button>
          {pinned.includes(menu.appId) && (
            <>
              <button
                type="button"
                role="menuitem"
                disabled={pinned.indexOf(menu.appId) === 0}
                onClick={() => {
                  movePinned(menu.appId, -1);
                  setMenu(null);
                }}
              >
                <ArrowLeft size={15} aria-hidden="true" /> Move left
              </button>
              <button
                type="button"
                role="menuitem"
                disabled={pinned.indexOf(menu.appId) === pinned.length - 1}
                onClick={() => {
                  movePinned(menu.appId, 1);
                  setMenu(null);
                }}
              >
                <ArrowRight size={15} aria-hidden="true" /> Move right
              </button>
            </>
          )}
          {windows.some((w) => w.appId === menu.appId) && (
            <button
              type="button"
              role="menuitem"
              className="is-danger"
              onClick={() => {
                closeTopWindow(menu.appId);
                setMenu(null);
              }}
            >
              <X size={15} aria-hidden="true" /> {t('dock.close')}
            </button>
          )}
        </div>
      )}
    </>
  );
}
