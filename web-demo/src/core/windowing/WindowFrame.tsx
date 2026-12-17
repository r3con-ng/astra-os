import { Suspense, useEffect, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import {
  Expand,
  Maximize2,
  Minimize2,
  Minus,
  MoreHorizontal,
  PanelLeft,
  PanelRight,
  RotateCcw,
  Shrink,
  X,
} from 'lucide-react';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import { APP_COMPONENTS, APP_MANIFEST_MAP } from '../../config/appRegistry';
import { cx } from '../format';
import {
  RESIZE_HANDLES,
  currentViewport,
  isMobileViewport,
  snapZoneAt,
  type ResizeHandle,
  type SnapZone,
} from '../geometry';
import { useI18n } from '../i18n';
import { useWindowStore } from '../windowStore';
import type { Rect, WindowInstance } from '../../types';
import { SnapOverlay } from './SnapOverlay';

interface WindowFrameProps {
  win: WindowInstance;
  active: boolean;
}

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  winX: number;
  winY: number;
  moved: boolean;
}

interface ResizeState {
  pointerId: number;
  handle: ResizeHandle;
  startX: number;
  startY: number;
  startRect: Rect;
}

export function WindowFrame({ win, active }: WindowFrameProps) {
  const { locale } = useI18n();
  const manifest = APP_MANIFEST_MAP[win.appId];
  const AppComponent = APP_COMPONENTS[win.appId];
  const focusedId = useWindowStore((s) => s.focusedId);
  const focusWindow = useWindowStore((s) => s.focusWindow);
  const isFocused = focusedId === win.id;

  const rootRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const resizeRef = useRef<ResizeState | null>(null);
  const zoneRef = useRef<SnapZone>(null);
  const [dragZone, setDragZone] = useState<SnapZone>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  // Move keyboard focus to the window when it becomes the focused app.
  useEffect(() => {
    if (!isFocused || !active) return;
    const root = rootRef.current;
    if (!root || root.contains(document.activeElement)) return;
    if (document.querySelector('.launcher, .popover, .overview, .lock-screen, .welcome-card, .switcher, .context-menu')) {
      return;
    }
    root.focus({ preventScroll: true });
  }, [isFocused, active]);

  // Close the window menu on outside interaction or Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current && !menuRef.current.contains(target)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    return () => {
      document.body.classList.remove('window-dragging');
    };
  }, []);

  const canDrag = !win.maximized && !win.snap && !isMobileViewport(currentViewport());

  const onHeaderPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement).closest('button')) return;
    if (!canDrag) return;
    const state = useWindowStore.getState();
    const live = state.windows.find((item) => item.id === win.id);
    if (!live) return;
    focusWindow(win.id);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      winX: live.rect.x,
      winY: live.rect.y,
      moved: false,
    };
    headerRef.current?.setPointerCapture(event.pointerId);
  };

  const onHeaderPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved) {
      if (Math.abs(dx) + Math.abs(dy) < 3) return;
      drag.moved = true;
      document.body.classList.add('window-dragging');
      setMenuOpen(false);
    }
    useWindowStore.getState().moveWindow(win.id, drag.winX + dx, drag.winY + dy);
    const zone = snapZoneAt(event.clientX, event.clientY, currentViewport());
    if (zone !== zoneRef.current) {
      zoneRef.current = zone;
      setDragZone(zone);
    }
  };

  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    headerRef.current?.releasePointerCapture?.(event.pointerId);
    document.body.classList.remove('window-dragging');
    const zone = zoneRef.current;
    zoneRef.current = null;
    setDragZone(null);
    if (drag.moved && zone) {
      useWindowStore.getState().snapWindow(win.id, zone);
    }
  };

  const onResizePointerDown = (event: ReactPointerEvent<HTMLDivElement>, handle: ResizeHandle) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    focusWindow(win.id);
    const live = useWindowStore.getState().windows.find((item) => item.id === win.id);
    if (!live) return;
    resizeRef.current = {
      pointerId: event.pointerId,
      handle,
      startX: event.clientX,
      startY: event.clientY,
      startRect: live.rect,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onResizePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const resize = resizeRef.current;
    if (!resize || resize.pointerId !== event.pointerId) return;
    useWindowStore
      .getState()
      .resizeWindow(
        win.id,
        resize.handle,
        event.clientX - resize.startX,
        event.clientY - resize.startY,
        resize.startRect,
      );
  };

  const onResizePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (resizeRef.current?.pointerId !== event.pointerId) return;
    resizeRef.current = null;
  };

  const onTitleDoubleClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button')) return;
    if (isMobileViewport(currentViewport())) return;
    useWindowStore.getState().toggleMaximize(win.id);
  };

  const grow = (delta: number) => {
    const live = useWindowStore.getState().windows.find((item) => item.id === win.id);
    if (!live) return;
    const width = Math.max(manifest.minSize.width, live.rect.width + delta);
    const height = Math.max(manifest.minSize.height, live.rect.height + delta * 0.75);
    useWindowStore.getState().updateWindowRect(win.id, {
      x: live.rect.x - (width - live.rect.width) / 2,
      y: live.rect.y - (height - live.rect.height) / 2,
      width,
      height,
    });
  };

  const title = locale === 'hi' ? manifest.nameHi : manifest.name;

  return (
    <div
      ref={rootRef}
      className={cx(
        'window',
        isFocused && 'is-focused',
        win.maximized && 'is-maximized',
        win.snap && win.snap !== 'maximized' && 'is-snapped',
        dragZone && 'is-dragging',
      )}
      style={{
        left: win.rect.x,
        top: win.rect.y,
        width: win.rect.width,
        height: win.rect.height,
        zIndex: win.z,
        display: active ? undefined : 'none',
      }}
      role="dialog"
      aria-label={`${manifest.name} window`}
      aria-hidden={!active}
      tabIndex={-1}
      data-app={win.appId}
      data-window-id={win.id}
      onPointerDownCapture={() => {
        if (!isFocused && active) focusWindow(win.id);
      }}
    >
      <div
        ref={headerRef}
        className={cx('window-chrome', canDrag ? 'is-draggable' : '')}
        onPointerDown={onHeaderPointerDown}
        onPointerMove={onHeaderPointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onDoubleClick={onTitleDoubleClick}
      >
        <div className="window-dots" role="group" aria-label="Window controls">
          <button
            type="button"
            className="win-dot win-dot-close"
            onClick={() => useWindowStore.getState().closeWindow(win.id)}
            aria-label={`Close ${manifest.name}`}
            title="Close"
          >
            <X size={8} strokeWidth={3} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="win-dot win-dot-min"
            onClick={() => useWindowStore.getState().minimizeWindow(win.id)}
            aria-label={`Minimize ${manifest.name}`}
            title="Minimize"
          >
            <Minus size={8} strokeWidth={3} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="win-dot win-dot-max"
            onClick={() => useWindowStore.getState().toggleMaximize(win.id)}
            aria-label={win.maximized ? `Restore ${manifest.name}` : `Maximize ${manifest.name}`}
            title={win.maximized ? 'Restore' : 'Maximize'}
          >
            {win.maximized ? (
              <Minimize2 size={8} strokeWidth={3} aria-hidden="true" />
            ) : (
              <Maximize2 size={8} strokeWidth={3} aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="window-title">
          <span className="window-title-mark" style={{ background: manifest.gradient[0] }} aria-hidden="true" />
          <span className="window-title-text">{title}</span>
        </div>

        <div className="window-menu-wrap">
          <button
            type="button"
            className={cx('window-menu-btn', menuOpen && 'is-open')}
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={`Window menu for ${manifest.name}`}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            title="Window menu"
          >
            <MoreHorizontal size={16} aria-hidden="true" />
          </button>
          {menuOpen && (
            <div
              ref={menuRef}
              className="window-menu"
              role="menu"
              aria-label={`${manifest.name} window actions`}
              onPointerDown={(event) => event.stopPropagation()}
            >
              {win.maximized || win.snap ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    useWindowStore.getState().restoreFreeWindow(win.id);
                    setMenuOpen(false);
                  }}
                >
                  <RotateCcw size={14} aria-hidden="true" /> Restore
                </button>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    useWindowStore.getState().toggleMaximize(win.id);
                    setMenuOpen(false);
                  }}
                >
                  <Maximize2 size={14} aria-hidden="true" /> Maximize
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  if (win.snap === 'left') useWindowStore.getState().restoreFreeWindow(win.id);
                  else useWindowStore.getState().snapWindow(win.id, 'left');
                  setMenuOpen(false);
                }}
              >
                <PanelLeft size={14} aria-hidden="true" /> Snap left half
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  if (win.snap === 'right') useWindowStore.getState().restoreFreeWindow(win.id);
                  else useWindowStore.getState().snapWindow(win.id, 'right');
                  setMenuOpen(false);
                }}
              >
                <PanelRight size={14} aria-hidden="true" /> Snap right half
              </button>
              <div className="window-menu-sep" role="separator" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  grow(56);
                  setMenuOpen(false);
                }}
              >
                <Expand size={14} aria-hidden="true" /> Grow window
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  grow(-56);
                  setMenuOpen(false);
                }}
              >
                <Shrink size={14} aria-hidden="true" /> Shrink window
              </button>
              <div className="window-menu-sep" role="separator" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  useWindowStore.getState().minimizeWindow(win.id);
                  setMenuOpen(false);
                }}
              >
                <Minus size={14} aria-hidden="true" /> Minimize
              </button>
              <button
                type="button"
                role="menuitem"
                className="is-danger"
                onClick={() => {
                  setMenuOpen(false);
                  useWindowStore.getState().closeWindow(win.id);
                }}
              >
                <X size={14} aria-hidden="true" /> Close window
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="window-body">
        <ErrorBoundary appName={manifest.name}>
          <Suspense
            fallback={
              <div className="win-loading" role="status">
                <span className="spinner" aria-hidden="true" />
                <span>Opening {manifest.name}…</span>
              </div>
            }
          >
            <AppComponent windowId={win.id} payload={win.payload} />
          </Suspense>
        </ErrorBoundary>
      </div>

      {!win.maximized &&
        !win.snap &&
        RESIZE_HANDLES.map((handle) => (
          <div
            key={handle}
            className={`win-resize win-resize-${handle}`}
            onPointerDown={(event) => onResizePointerDown(event, handle)}
            onPointerMove={onResizePointerMove}
            onPointerUp={onResizePointerUp}
            onPointerCancel={onResizePointerUp}
            aria-hidden="true"
          />
        ))}

      <SnapOverlay zone={dragZone} />
    </div>
  );
}
