import { useCallback, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { Wallpaper } from '../../components/Wallpaper';
import { ACCENTS } from '../../config/wallpapers';
import { useFilesStore } from '../filesStore';
import { usePrefersReducedMotion } from '../hooks';
import { useSettingsStore } from '../settingsStore';
import { useUiStore } from '../uiStore';
import { useWindowStore } from '../windowStore';
import { WindowManager } from '../windowing/WindowManager';
import { CalendarPopover } from './CalendarPopover';
import { DesktopContextMenu } from './DesktopContextMenu';
import { DesktopIcons } from './DesktopIcons';
import { Dock } from './Dock';
import { Launcher } from './Launcher';
import { LockScreen } from './LockScreen';
import { NotificationCenter } from './NotificationCenter';
import { QuickSettings } from './QuickSettings';
import { TaskSwitcher } from './TaskSwitcher';
import { Toasts } from './Toasts';
import { TopPanel } from './TopPanel';
import { WelcomeCard } from './WelcomeCard';
import { WorkspaceOverview } from './WorkspaceOverview';

export function Desktop() {
  const [locked, setLocked] = useState(true);

  const theme = useSettingsStore((s) => s.theme);
  const accent = useSettingsStore((s) => s.accent);
  const wallpaper = useSettingsStore((s) => s.wallpaper);
  const reduceMotion = useSettingsStore((s) => s.reduceMotion);
  const highContrast = useSettingsStore((s) => s.highContrast);
  const nightLight = useSettingsStore((s) => s.nightLight);
  const brightness = useSettingsStore((s) => s.brightness);
  const locale = useSettingsStore((s) => s.locale);
  const welcomeDismissed = useSettingsStore((s) => s.welcomeDismissed);
  const prefersReduced = usePrefersReducedMotion();
  const motionReduced = reduceMotion || prefersReduced;

  const panel = useUiStore((s) => s.panel);

  const lockNow = useCallback(() => {
    const ui = useUiStore.getState();
    ui.closePanel();
    ui.closeContextMenu();
    setLocked(true);
  }, []);

  const restartDemo = useCallback(() => {
    const win = useWindowStore.getState();
    const ui = useUiStore.getState();
    win.closeAll();
    ui.clearToasts();
    ui.closePanel();
    ui.closeContextMenu();
    ui.pushToast({
      title: 'Demo desktop restarted',
      body: 'Windows were closed. Your files, notes and preferences are still here.',
      tone: 'info',
    });
  }, []);

  // Initialise the virtual filesystem once and keep windows safe on resize.
  useEffect(() => {
    void useFilesStore.getState().init();
    useWindowStore.getState().clampToViewport();

    let frame = 0;
    const onResize = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        useWindowStore.getState().clampToViewport();
      });
    };
    window.addEventListener('resize', onResize);
    document.body.classList.add('demo-mode');
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
      document.body.classList.remove('demo-mode');
    };
  }, []);

  // Global shell keyboard shortcuts.
  useEffect(() => {
    if (locked) return;

    const commitSwitcher = () => {
      const ui = useUiStore.getState();
      const win = useWindowStore.getState();
      const ordered = win.windows
        .filter((w) => w.workspace === win.currentWorkspace && !w.minimized)
        .sort((a, b) => b.z - a.z);
      const chosen = ordered[ui.switcherIndex % Math.max(1, ordered.length)];
      if (chosen) win.focusWindow(chosen.id);
      ui.closePanel();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      // If a focused control (for example the launcher search field) already
      // handled this key, do not run the global shortcut for it as well.
      if (event.defaultPrevented) return;
      const ui = useUiStore.getState();
      const win = useWindowStore.getState();
      const settings = useSettingsStore.getState();

      if (!settings.welcomeDismissed) return;

      // Alt+Tab app switcher (hold Alt, tap Tab, release Alt).
      if (event.altKey && event.key === 'Tab') {
        event.preventDefault();
        const ordered = win.windows
          .filter((w) => w.workspace === win.currentWorkspace && !w.minimized)
          .sort((a, b) => b.z - a.z);
        if (ordered.length === 0) return;
        if (ui.panel !== 'switcher') {
          ui.openPanel('switcher');
          ui.setSwitcherIndex(ordered.length > 1 ? 1 : 0);
        } else {
          ui.setSwitcherIndex((ui.switcherIndex + 1) % ordered.length);
        }
        return;
      }

      // Shift+Esc toggles the application launcher. Check it before the plain
      // Escape branch, otherwise Escape would swallow the Shift+Escape chord.
      if (event.shiftKey && event.key === 'Escape') {
        event.preventDefault();
        ui.togglePanel('launcher');
        return;
      }

      if (event.key === 'Escape') {
        if (ui.panel === 'switcher' || ui.panel) {
          event.preventDefault();
          ui.closePanel();
          return;
        }
        if (ui.contextMenu) {
          event.preventDefault();
          ui.closeContextMenu();
        }
        return;
      }

      if (event.ctrlKey && event.altKey) {
        const code = event.code;
        if (code === 'KeyT') {
          event.preventDefault();
          win.openApp('terminal');
          ui.closePanel();
        } else if (code === 'ArrowRight') {
          event.preventDefault();
          win.stepWorkspace(1);
          ui.closePanel();
        } else if (code === 'ArrowLeft') {
          event.preventDefault();
          win.stepWorkspace(-1);
          ui.closePanel();
        } else if (code === 'ArrowUp') {
          event.preventDefault();
          ui.togglePanel('overview');
        } else if (code === 'KeyD') {
          event.preventDefault();
          win.showDesktop();
          ui.closePanel();
        } else if (code === 'KeyL') {
          event.preventDefault();
          lockNow();
        }
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === 'Alt' && useUiStore.getState().panel === 'switcher') {
        commitSwitcher();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [locked, lockNow]);

  const accentDef = ACCENTS[accent];
  const rootStyle = {
    '--accent': accentDef.color,
    '--accent-rgb': accentDef.soft,
  } as CSSProperties;

  const dismissPopover = () => useUiStore.getState().closePanel();
  const showBackdrop = panel === 'quick' || panel === 'notifications' || panel === 'calendar';

  return (
    <div
      className="desktop-root"
      data-theme={theme}
      data-high-contrast={highContrast ? 'true' : 'false'}
      data-reduce-motion={motionReduced ? 'true' : 'false'}
      data-locale={locale}
      style={rootStyle}
    >
      <div className="wallpaper-layer">
        <Wallpaper variant={wallpaper} animated={!motionReduced} />
      </div>

      <div
        className="desktop-shell"
        aria-hidden={locked || undefined}
        inert={locked || undefined}
      >
        <DesktopIcons />
        <WindowManager />
        <TopPanel />
        <Dock />

        <div
          className="desktop-surface"
          aria-hidden="true"
          onContextMenu={(event) => {
            if ((event.target as HTMLElement).closest('.window, .top-panel, .dock, .dock-menu, .desktop-icons')) return;
            event.preventDefault();
            useUiStore.getState().openContextMenu(event.clientX, event.clientY);
          }}
        />

        {panel === 'overview' && <WorkspaceOverview />}
        {panel === 'launcher' && <Launcher onLock={lockNow} onRestartDemo={restartDemo} />}
        {panel === 'switcher' && <TaskSwitcher />}
      </div>

      {!locked && showBackdrop && (
        <div className="panel-backdrop" onPointerDown={dismissPopover} aria-hidden="true" />
      )}
      {!locked && panel === 'quick' && <QuickSettings />}
      {!locked && panel === 'notifications' && <NotificationCenter />}
      {!locked && panel === 'calendar' && <CalendarPopover />}

      {!locked && <DesktopContextMenu />}
      {!locked && !welcomeDismissed && <WelcomeCard />}

      <div
        className="screen-tint screen-tint-night"
        style={{ opacity: nightLight ? 1 : 0 }}
        aria-hidden="true"
      />
      <div
        className="screen-tint screen-tint-dim"
        style={{ opacity: nightLight ? 1 : 0 }}
        aria-hidden="true"
      />
      <div
        className="screen-dim"
        style={{ opacity: Math.min(0.5, (100 - brightness) / 180) }}
        aria-hidden="true"
      />

      <Toasts />

      {locked && <LockScreen onUnlock={() => setLocked(false)} />}
    </div>
  );
}
