import { beforeEach, describe, expect, it } from 'vitest';
import { useDockStore } from '../core/dockStore';
import { useNotificationStore } from '../core/notificationStore';
import { useSettingsStore } from '../core/settingsStore';
import { useUiStore } from '../core/uiStore';
import { useWindowStore, WORKSPACE_COUNT, launchApp } from '../core/windowStore';
import { usePlannerStore } from '../apps/planner/plannerStore';
import { useProgressStore } from '../apps/education/progressStore';
import { useSoftwareStore } from '../apps/software/softwareStore';
import type { AppId } from '../types';

const setViewport = (width: number, height: number) => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
};

beforeEach(() => {
  setViewport(1440, 900);
  useSettingsStore.getState().resetAllSettings();
  useWindowStore.getState().closeAll();
  useWindowStore.setState({ nextZ: 10, openCounter: 0, focusedId: null, currentWorkspace: 0 });
  useDockStore.getState().resetDock();
  useNotificationStore.getState().reset();
  useProgressStore.getState().resetProgress();
  useSoftwareStore.getState().resetSoftware();
  usePlannerStore.getState().resetTasks();
  useUiStore.setState({ panel: null, launcherCategory: 'all', switcherIndex: 0, toasts: [], contextMenu: null });
});

describe('settings store', () => {
  it('starts from the Mokka-inspired dark dusk defaults with the assistant off', () => {
    const s = useSettingsStore.getState();
    expect(s.theme).toBe('dark');
    expect(s.accent).toBe('lilac');
    expect(s.wallpaper).toBe('dusk');
    expect(s.locale).toBe('en');
    expect(s.assistantEnabled).toBe(false);
    expect(s.reduceMotion).toBe(false);
  });

  it('updates single settings and persists them under astra-settings-v1', () => {
    useSettingsStore.getState().setSetting('theme', 'light');
    useSettingsStore.getState().setSetting('locale', 'hi');
    useSettingsStore.getState().setSetting('assistantEnabled', true);
    expect(useSettingsStore.getState().theme).toBe('light');

    const raw = localStorage.getItem('astra-settings-v1');
    expect(raw).not.toBeNull();
    const persisted = JSON.parse(raw!).state;
    expect(persisted.theme).toBe('light');
    expect(persisted.locale).toBe('hi');
    expect(persisted.assistantEnabled).toBe(true);
    // Actions are never serialised.
    expect(persisted.setSetting).toBeUndefined();
  });

  it('resets appearance separately from all settings', () => {
    const s = useSettingsStore.getState();
    s.setSetting('theme', 'light');
    s.setSetting('wallpaper', 'aurora');
    s.setSetting('accent', 'mint');
    s.setSetting('locale', 'hi');
    s.resetAppearance();
    expect(useSettingsStore.getState().theme).toBe('dark');
    expect(useSettingsStore.getState().wallpaper).toBe('dusk');
    expect(useSettingsStore.getState().accent).toBe('lilac');
    expect(useSettingsStore.getState().locale).toBe('hi');

    useSettingsStore.getState().resetAllSettings();
    expect(useSettingsStore.getState().locale).toBe('en');
    expect(useSettingsStore.getState().assistantEnabled).toBe(false);
  });
});

describe('window store: launch contract', () => {
  it('opens apps through the registry and marks them recent in the dock', () => {
    const id = launchApp('files');
    expect(id).toBeTruthy();
    const win = useWindowStore.getState().windows[0];
    expect(win.appId).toBe('files');
    expect(win.title).toBe('Files');
    expect(win.rect.width).toBeLessThanOrEqual(1440);
    expect(useDockStore.getState().recent[0]).toBe('files');
  });

  it('rejects unknown app ids without changing state', () => {
    expect(launchApp('not-an-app' as AppId)).toBeNull();
    expect(useWindowStore.getState().windows).toHaveLength(0);
  });

  it('reuses a single-instance app, restores it and focuses it', () => {
    const first = launchApp('settings')!;
    useWindowStore.getState().minimizeWindow(first);
    expect(useWindowStore.getState().windows[0].minimized).toBe(true);

    const second = launchApp('settings');
    expect(second).toBe(first);
    expect(useWindowStore.getState().windows).toHaveLength(1);
    expect(useWindowStore.getState().windows[0].minimized).toBe(false);
    expect(useWindowStore.getState().focusedId).toBe(first);
  });

  it('allows multiple instances for multi-instance apps with independent geometry', () => {
    const a = launchApp('terminal')!;
    const b = launchApp('terminal')!;
    expect(a).not.toBe(b);
    expect(useWindowStore.getState().windows).toHaveLength(2);
    expect(useWindowStore.getState().windows[0].rect.x).not.toBe(useWindowStore.getState().windows[1].rect.x);
  });

  it('passes payloads to openings and updates a running single-instance window', () => {
    const id = launchApp('notes', { noteId: 'f-welcome', path: '/home/student/Documents/welcome.md' })!;
    const win = useWindowStore.getState().windows[0];
    expect(win.payload?.noteId).toBe('f-welcome');
    expect(win.payload?.nonce).toBeTypeOf('number');
    useWindowStore.getState().updateFocusedPayload({ path: '/home/student/Notes/ideas.md' });
    expect(useWindowStore.getState().windows[0].payload?.path).toBe('/home/student/Notes/ideas.md');
    expect(useWindowStore.getState().focusedId).toBe(id);
  });
});

describe('window store: focus, z-order and lifecycle', () => {
  it('raises the focused window and restores focus to the top visible window on close', () => {
    const a = launchApp('terminal')!;
    const b = launchApp('terminal')!;
    useWindowStore.getState().focusWindow(a);
    let win = useWindowStore.getState();
    expect(win.focusedId).toBe(a);
    expect(win.windows.find((w) => w.id === a)!.z).toBeGreaterThan(win.windows.find((w) => w.id === b)!.z);
    win = useWindowStore.getState();

    win.closeWindow(a);
    expect(useWindowStore.getState().focusedId).toBe(b);
    useWindowStore.getState().closeWindow(b);
    expect(useWindowStore.getState().focusedId).toBeNull();
  });

  it('toggles minimize, maximize and snap states while keeping a restore rectangle', () => {
    const id = launchApp('files')!;
    const original = { ...useWindowStore.getState().windows[0].rect };

    useWindowStore.getState().toggleMaximize(id);
    let win = useWindowStore.getState().windows[0];
    expect(win.maximized).toBe(true);
    expect(win.rect.width).toBe(1440 - 20);

    useWindowStore.getState().toggleMaximize(id);
    win = useWindowStore.getState().windows[0];
    expect(win.maximized).toBe(false);
    expect(win.rect).toEqual(original);

    useWindowStore.getState().snapWindow(id, 'left');
    win = useWindowStore.getState().windows[0];
    expect(win.snap).toBe('left');
    expect(win.rect.x).toBe(10);
    expect(win.rect.width).toBeLessThan(1440 / 2);

    useWindowStore.getState().snapWindow(id, 'right');
    expect(useWindowStore.getState().windows[0].rect.x).toBeGreaterThan(720);

    useWindowStore.getState().minimizeWindow(id);
    expect(useWindowStore.getState().windows[0].minimized).toBe(true);
    expect(useWindowStore.getState().focusedId).toBeNull();
    useWindowStore.getState().restoreWindow(id);
    expect(useWindowStore.getState().focusedId).toBe(id);
  });

  it('moves and resizes windows within the work area', () => {
    const id = launchApp('files')!;
    useWindowStore.getState().moveWindow(id, 300, 200);
    let win = useWindowStore.getState().windows[0];
    expect(win.rect.x).toBe(300);
    expect(win.rect.y).toBe(200);

    useWindowStore.getState().resizeWindow(id, 'se', -120, -80, win.rect);
    win = useWindowStore.getState().windows[0];
    expect(win.rect.width).toBe(840);
    expect(win.rect.height).toBe(540);

    // Moving far off-screen is clamped so 96px stays reachable.
    useWindowStore.getState().moveWindow(id, -5000, -5000);
    win = useWindowStore.getState().windows[0];
    expect(win.rect.x).toBeGreaterThan(-2000);
    expect(win.rect.y).toBeGreaterThanOrEqual(42);
  });

  it('keeps the focused window on mobile viewports and re-clamps on viewport shrink', () => {
    setViewport(390, 780);
    const id = launchApp('files')!;
    const win = useWindowStore.getState().windows[0];
    expect(win.maximized).toBe(true);
    expect(win.rect.width).toBe(390);
    expect(win.rect.y).toBe(32);

    setViewport(1440, 900);
    useWindowStore.getState().clampToViewport();
    const after = useWindowStore.getState().windows[0];
    expect(after.rect.x).toBeGreaterThanOrEqual(10);
    expect(after.id).toBe(id);
  });

  it('hides the desktop on the current workspace only and cycle-focuses visible windows', () => {
    const a = launchApp('terminal')!;
    const b = launchApp('terminal')!;
    useWindowStore.getState().stepWorkspace(1);
    const c = launchApp('notes')!;
    expect(useWindowStore.getState().currentWorkspace).toBe(1);

    useWindowStore.getState().showDesktop();
    const win = useWindowStore.getState();
    expect(win.windows.find((w) => w.id === c)!.minimized).toBe(true);
    expect(win.windows.find((w) => w.id === a)!.minimized).toBe(false);
    expect(win.focusedId).toBeNull();

    // Switching back focuses the top window of that workspace.
    win.switchWorkspace(0);
    expect(useWindowStore.getState().focusedId).toBe(b);
    useWindowStore.getState().focusWindow(a);
    useWindowStore.getState().cycleFocus(1);
    expect(useWindowStore.getState().focusedId).toBe(b);
    expect(useWindowStore.getState().windows.filter((w) => w.workspace === 0)).toHaveLength(2);
  });

  it('cycles three workspaces in both directions and closes everything on restart', () => {
    expect(WORKSPACE_COUNT).toBe(3);
    useWindowStore.getState().stepWorkspace(-1);
    expect(useWindowStore.getState().currentWorkspace).toBe(2);
    useWindowStore.getState().switchWorkspace(7);
    expect(useWindowStore.getState().currentWorkspace).toBe(1);

    launchApp('terminal');
    launchApp('notes');
    useWindowStore.getState().closeAll();
    expect(useWindowStore.getState().windows).toHaveLength(0);
    expect(useWindowStore.getState().focusedId).toBeNull();
    expect(useWindowStore.getState().currentWorkspace).toBe(0);
  });
});

describe('dock, notifications and UI stores', () => {
  it('pins, unpins, reorders and tracks recent apps', () => {
    const dock = useDockStore.getState();
    expect(dock.pinned).toContain('files');
    expect(dock.pinned).not.toContain('assistant');

    expect(useDockStore.getState().togglePin('assistant')).toBe(true);
    expect(useDockStore.getState().pinned).toContain('assistant');
    expect(useDockStore.getState().togglePin('assistant')).toBe(false);
    expect(useDockStore.getState().pinned).not.toContain('assistant');

    const firstTwo = useDockStore.getState().pinned.slice(0, 2);
    useDockStore.getState().reorderPinned(firstTwo[0], firstTwo[1]);
    expect(useDockStore.getState().pinned.slice(0, 2)).toEqual([firstTwo[1], firstTwo[0]]);

    const beforeMove = [...useDockStore.getState().pinned];
    useDockStore.getState().movePinned(beforeMove[1], -1);
    expect(useDockStore.getState().pinned[0]).toBe(beforeMove[1]);

    useDockStore.getState().markRecent('files');
    useDockStore.getState().markRecent('notes');
    useDockStore.getState().markRecent('files');
    expect(useDockStore.getState().recent).toEqual(['files', 'notes']);
    useDockStore.getState().markRecent('files');
    useDockStore.getState().markRecent('notes');
    useDockStore.getState().markRecent('terminal');
    useDockStore.getState().markRecent('planner');
    useDockStore.getState().markRecent('media');
    useDockStore.getState().markRecent('browser');
    expect(useDockStore.getState().recent).toHaveLength(5);

    useDockStore.getState().resetDock();
    expect(useDockStore.getState().recent).toEqual([]);
    expect(useDockStore.getState().togglePin('files')).toBe(false);
  });

  it('adds, reads, dismisses and caps notifications at 30', () => {
    const initial = useNotificationStore.getState().items.length;
    expect(initial).toBeGreaterThan(0);

    const added = useNotificationStore.getState().add({ title: 'Saved', body: 'Notes autosaved', tone: 'success' });
    expect(added.read).toBe(false);
    expect(useNotificationStore.getState().items[0].id).toBe(added.id);

    useNotificationStore.getState().markRead(added.id);
    expect(useNotificationStore.getState().items[0].read).toBe(true);
    useNotificationStore.getState().markAllRead();
    expect(useNotificationStore.getState().items.every((item) => item.read)).toBe(true);
    useNotificationStore.getState().dismiss(added.id);
    expect(useNotificationStore.getState().items.some((item) => item.id === added.id)).toBe(false);

    for (let i = 0; i < 40; i += 1) {
      useNotificationStore.getState().add({ title: `Note ${i}`, body: 'body' });
    }
    expect(useNotificationStore.getState().items).toHaveLength(30);
    useNotificationStore.getState().clearAll();
    expect(useNotificationStore.getState().items).toHaveLength(0);
    useNotificationStore.getState().reset();
    expect(useNotificationStore.getState().items.length).toBe(initial);
  });

  it('manages panels, toasts and the desktop context menu', () => {
    useUiStore.getState().openPanel('launcher');
    expect(useUiStore.getState().panel).toBe('launcher');
    useUiStore.getState().togglePanel('launcher');
    expect(useUiStore.getState().panel).toBeNull();
    useUiStore.getState().openContextMenu(40, 50);
    expect(useUiStore.getState().contextMenu).toEqual({ x: 40, y: 50 });
    useUiStore.getState().openPanel('quick');
    expect(useUiStore.getState().contextMenu).toBeNull();

    for (let i = 0; i < 6; i += 1) useUiStore.getState().pushToast({ title: `Toast ${i}`, tone: 'info' });
    expect(useUiStore.getState().toasts).toHaveLength(4);
    expect(useUiStore.getState().toasts[0].title).toBe('Toast 2');
    useUiStore.getState().clearToasts();
    expect(useUiStore.getState().toasts).toHaveLength(0);
  });
});

describe('learning, planner and software stores', () => {
  it('records best quiz scores and only marks a lesson complete at two-thirds or higher', () => {
    useProgressStore.getState().recordAttempt('python-1', 2, 4);
    expect(useProgressStore.getState().completed).not.toContain('python-1');
    expect(useProgressStore.getState().scores['python-1']).toBe(50);

    useProgressStore.getState().recordAttempt('python-1', 3, 4);
    expect(useProgressStore.getState().completed).toContain('python-1');
    expect(useProgressStore.getState().scores['python-1']).toBe(75);

    // A worse retry never lowers the best score.
    useProgressStore.getState().recordAttempt('python-1', 0, 4);
    expect(useProgressStore.getState().scores['python-1']).toBe(75);
    expect(useProgressStore.getState().completed).toContain('python-1');

    useProgressStore.getState().resetProgress();
    expect(useProgressStore.getState().completed).toEqual([]);
    expect(useProgressStore.getState().scores).toEqual({});
  });

  it('adds, toggles, trims, removes and resets planner tasks', () => {
    const before = usePlannerStore.getState().tasks.length;
    const task = usePlannerStore.getState().addTask({
      title: `  ${'Long title '.repeat(20)}  `,
      subject: '  ',
      due: '2026-12-20',
      priority: 'high',
    });
    expect(task.title.length).toBeLessThanOrEqual(140);
    expect(task.subject).toBe('General');
    expect(usePlannerStore.getState().tasks[0].id).toBe(task.id);

    usePlannerStore.getState().toggleTask(task.id);
    expect(usePlannerStore.getState().tasks.find((t) => t.id === task.id)!.done).toBe(true);
    usePlannerStore.getState().removeTask(task.id);
    expect(usePlannerStore.getState().tasks).toHaveLength(before);

    usePlannerStore.getState().resetTasks();
    expect(usePlannerStore.getState().tasks.length).toBe(before);
  });

  it('simulates installs idempotently and uninstalls cleanly', () => {
    useSoftwareStore.getState().install('python-study-pack');
    useSoftwareStore.getState().install('python-study-pack');
    expect(useSoftwareStore.getState().installed).toEqual(['python-study-pack']);
    useSoftwareStore.getState().install('recall-cards');
    useSoftwareStore.getState().uninstall('python-study-pack');
    expect(useSoftwareStore.getState().installed).toEqual(['recall-cards']);
    useSoftwareStore.getState().resetSoftware();
    expect(useSoftwareStore.getState().installed).toEqual([]);
  });
});
