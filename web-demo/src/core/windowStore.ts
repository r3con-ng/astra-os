import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { APP_MANIFEST_MAP, isAppId } from '../config/appRegistry';
import { useDockStore } from './dockStore';
import type { AppId, AppPayload, Rect, SnapPosition, WindowInstance } from '../types';
import {
  currentViewport,
  defaultRect,
  fitRect,
  isMobileViewport,
  maximizedRect,
  resizeRect,
  snappedRect,
  clampAllWindows,
  type ResizeHandle,
  type Viewport,
} from './geometry';

export const WORKSPACE_COUNT = 3;

export interface OpenAppOptions {
  payload?: AppPayload;
  workspace?: number;
}

interface WindowStore {
  windows: WindowInstance[];
  focusedId: string | null;
  currentWorkspace: number;
  nextZ: number;
  openCounter: number;
  openApp: (appId: AppId, options?: OpenAppOptions) => string | null;
  focusWindow: (id: string) => void;
  closeWindow: (id: string) => void;
  minimizeWindow: (id: string) => void;
  restoreWindow: (id: string) => void;
  toggleMinimize: (id: string) => void;
  toggleMaximize: (id: string) => void;
  snapWindow: (id: string, position: SnapPosition) => void;
  moveWindow: (id: string, x: number, y: number) => void;
  resizeWindow: (id: string, handle: ResizeHandle, dx: number, dy: number, start?: Rect) => void;
  updateWindowRect: (id: string, rect: Rect) => void;
  clearSnap: (id: string) => void;
  restoreFreeWindow: (id: string) => void;
  switchWorkspace: (index: number) => void;
  stepWorkspace: (direction: 1 | -1) => void;
  focusApp: (appId: AppId) => void;
  showDesktop: () => void;
  cycleFocus: (direction: 1 | -1) => void;
  clampToViewport: (vp?: Viewport) => void;
  closeAll: () => void;
  updateFocusedPayload: (payload: AppPayload) => void;
}

function topVisible(windows: WindowInstance[], workspace: number, exclude?: string | null): WindowInstance | null {
  const candidates = windows
    .filter((w) => !w.minimized && w.workspace === workspace && w.id !== exclude)
    .sort((a, b) => b.z - a.z);
  return candidates[0] ?? null;
}

function newWindowId(): string {
  return `win-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export const useWindowStore = create<WindowStore>()(
  persist(
    (set, get) => ({
      windows: [],
      focusedId: null,
      currentWorkspace: 0,
      nextZ: 10,
      openCounter: 0,

      openApp: (appId, options = {}) => {
        if (!isAppId(appId)) {
          console.warn(`[Astra] Unknown app id rejected: ${String(appId)}`);
          return null;
        }
        const manifest = APP_MANIFEST_MAP[appId];
        const state = get();
        useDockStore.getState().markRecent(appId);

        if (manifest.singleInstance) {
          const existing = state.windows.find((w) => w.appId === appId);
          if (existing) {
            const nextZ = state.nextZ + 1;
            set({
              windows: state.windows.map((w) =>
                w.id === existing.id
                  ? {
                      ...w,
                      minimized: false,
                      z: nextZ,
                      payload: options.payload ? { ...options.payload, nonce: Date.now() } : w.payload,
                    }
                  : w,
              ),
              focusedId: existing.id,
              currentWorkspace: options.workspace ?? existing.workspace,
              nextZ,
            });
            return existing.id;
          }
        }

        const vp = currentViewport();
        const id = newWindowId();
        const workspace = options.workspace ?? state.currentWorkspace;
        const mobile = isMobileViewport(vp);
        const rect = mobile ? maximizedRect(vp) : defaultRect(manifest, vp, state.openCounter);
        const z = state.nextZ + 1;

        const win: WindowInstance = {
          id,
          appId,
          title: manifest.name,
          workspace,
          z,
          rect,
          minimized: false,
          maximized: mobile,
          snap: null,
          payload: options.payload ? { ...options.payload, nonce: Date.now() } : undefined,
          openedAt: Date.now(),
        };

        set({
          windows: [...state.windows, win],
          focusedId: id,
          nextZ: z,
          openCounter: state.openCounter + 1,
          currentWorkspace: workspace,
        });
        return id;
      },

      focusWindow: (id) => {
        const state = get();
        const win = state.windows.find((w) => w.id === id);
        if (!win) return;
        const z = state.nextZ + 1;
        set({
          windows: state.windows.map((w) => (w.id === id ? { ...w, z, minimized: false } : w)),
          focusedId: id,
          nextZ: z,
          currentWorkspace: win.workspace,
        });
      },

      closeWindow: (id) => {
        const state = get();
        const target = state.windows.find((w) => w.id === id);
        if (!target) return;
        const remaining = state.windows.filter((w) => w.id !== id);
        let focusedId = state.focusedId;
        if (focusedId === id) {
          focusedId = topVisible(remaining, target.workspace)?.id ?? null;
        }
        set({ windows: remaining, focusedId });
      },

      minimizeWindow: (id) => {
        const state = get();
        const target = state.windows.find((w) => w.id === id);
        if (!target) return;
        const windows = state.windows.map((w) => (w.id === id ? { ...w, minimized: true } : w));
        const focusedId = state.focusedId === id ? (topVisible(windows, target.workspace)?.id ?? null) : state.focusedId;
        set({ windows, focusedId });
      },

      restoreWindow: (id) => {
        get().focusWindow(id);
      },

      toggleMinimize: (id) => {
        const state = get();
        const win = state.windows.find((w) => w.id === id);
        if (!win) return;
        if (win.minimized) {
          get().focusWindow(id);
        } else if (state.focusedId === id) {
          get().minimizeWindow(id);
        } else {
          get().focusWindow(id);
        }
      },

      toggleMaximize: (id) => {
        const vp = currentViewport();
        const state = get();
        const z = state.nextZ + 1;
        set({
          windows: state.windows.map((w) => {
            if (w.id !== id) return w;
            if (w.maximized) {
              return {
                ...w,
                maximized: false,
                snap: null,
                rect: fitRect(w.restoreRect ?? defaultRect(APP_MANIFEST_MAP[w.appId], vp, 0), vp),
                z,
                minimized: false,
              };
            }
            return {
              ...w,
              restoreRect: w.snap ? (w.restoreRect ?? w.rect) : w.rect,
              maximized: true,
              snap: 'maximized',
              rect: maximizedRect(vp),
              z,
              minimized: false,
            };
          }),
          focusedId: id,
          nextZ: z,
          currentWorkspace: state.windows.find((w) => w.id === id)?.workspace ?? state.currentWorkspace,
        });
      },

      snapWindow: (id, position) => {
        const vp = currentViewport();
        const state = get();
        const z = state.nextZ + 1;
        set({
          windows: state.windows.map((w) => {
            if (w.id !== id) return w;
            if (position === 'maximized') {
              return {
                ...w,
                restoreRect: w.restoreRect ?? w.rect,
                snap: 'maximized',
                maximized: true,
                rect: maximizedRect(vp),
                z,
                minimized: false,
              };
            }
            return {
              ...w,
              restoreRect: w.restoreRect ?? w.rect,
              snap: position,
              maximized: false,
              rect: snappedRect(position, vp),
              z,
              minimized: false,
            };
          }),
          focusedId: id,
          nextZ: z,
        });
      },

      moveWindow: (id, x, y) => {
        const vp = currentViewport();
        set((state) => ({
          windows: state.windows.map((w) => {
            if (w.id !== id) return w;
            const area = maximizedRect(vp);
            const nextX = Math.min(Math.max(x, area.x - w.rect.width + 96), area.x + area.width - 96);
            const nextY = Math.min(Math.max(y, area.y), area.y + area.height - 48);
            return { ...w, snap: null, maximized: false, rect: { ...w.rect, x: nextX, y: nextY } };
          }),
        }));
      },

      resizeWindow: (id, handle, dx, dy, start) => {
        const vp = currentViewport();
        set((state) => ({
          windows: state.windows.map((w) => {
            if (w.id !== id) return w;
            const base = start ?? w.rect;
            const manifest = APP_MANIFEST_MAP[w.appId];
            return {
              ...w,
              snap: null,
              maximized: false,
              rect: resizeRect(base, handle, dx, dy, manifest.minSize, vp),
            };
          }),
        }));
      },

      updateWindowRect: (id, rect) => {
        set((state) => ({
          windows: state.windows.map((w) =>
            w.id === id ? { ...w, rect: fitRect(rect, currentViewport()) } : w,
          ),
        }));
      },

      clearSnap: (id) => {
        set((state) => ({
          windows: state.windows.map((w) => (w.id === id ? { ...w, snap: null } : w)),
        }));
      },

      restoreFreeWindow: (id) => {
        const vp = currentViewport();
        const state = get();
        const z = state.nextZ + 1;
        set({
          windows: state.windows.map((w) => {
            if (w.id !== id) return w;
            const manifest = APP_MANIFEST_MAP[w.appId];
            const fallback = defaultRect(manifest, vp, 0);
            return {
              ...w,
              snap: null,
              maximized: false,
              rect: fitRect(w.restoreRect ?? fallback, vp),
              restoreRect: undefined,
              z,
              minimized: false,
            };
          }),
          focusedId: id,
          nextZ: z,
        });
      },

      switchWorkspace: (index) => {
        const total = WORKSPACE_COUNT;
        const target = ((index % total) + total) % total;
        const state = get();
        const top = topVisible(state.windows, target);
        set({ currentWorkspace: target, focusedId: top?.id ?? null });
      },

      stepWorkspace: (direction) => {
        const state = get();
        const target = (state.currentWorkspace + direction + WORKSPACE_COUNT) % WORKSPACE_COUNT;
        const top = topVisible(state.windows, target);
        set({ currentWorkspace: target, focusedId: top?.id ?? null });
      },

      focusApp: (appId) => {
        const state = get();
        const matches = state.windows.filter((w) => w.appId === appId).sort((a, b) => b.z - a.z);
        const win = matches[0];
        if (win) {
          get().focusWindow(win.id);
        } else {
          get().openApp(appId);
        }
      },

      showDesktop: () => {
        set((state) => ({
          windows: state.windows.map((w) =>
            w.workspace === state.currentWorkspace && !w.minimized ? { ...w, minimized: true } : w,
          ),
          focusedId: null,
        }));
      },

      cycleFocus: (direction) => {
        const state = get();
        const ordered = state.windows
          .filter((w) => w.workspace === state.currentWorkspace && !w.minimized)
          .sort((a, b) => b.z - a.z);
        if (ordered.length === 0) return;
        const index = ordered.findIndex((w) => w.id === state.focusedId);
        const next = ordered[(index + direction + ordered.length) % ordered.length] ?? ordered[0];
        if (next) get().focusWindow(next.id);
      },

      clampToViewport: (vp = currentViewport()) => {
        const state = get();
        const windows = clampAllWindows(state.windows, vp).map((w) => {
          if (!w.restoreRect) return w;
          return w;
        });
        // On very narrow viewports, promote the focused window to a full-screen app.
        let focusedId = state.focusedId;
        if (isMobileViewport(vp)) {
          const visible = windows
            .filter((w) => w.workspace === state.currentWorkspace && !w.minimized)
            .sort((a, b) => b.z - a.z);
          const active = visible.find((w) => w.id === focusedId) ?? visible[0] ?? null;
          focusedId = active?.id ?? null;
        }
        set({ windows, focusedId });
      },

      closeAll: () => set({ windows: [], focusedId: null, currentWorkspace: 0 }),

      updateFocusedPayload: (payload) => {
        const state = get();
        if (!state.focusedId) return;
        set({
          windows: state.windows.map((w) => (w.id === state.focusedId ? { ...w, payload: { ...w.payload, ...payload } } : w)),
        });
      },
    }),
    {
      name: 'astra-windows-v1',
      version: 1,
      partialize: (state) => ({
        windows: state.windows,
        focusedId: state.focusedId,
        currentWorkspace: state.currentWorkspace,
        nextZ: state.nextZ,
        openCounter: state.openCounter,
      }),
    },
  ),
);

/** Launch an app through the one registry-backed entry point. */
export function launchApp(appId: AppId, payload?: AppPayload): string | null {
  if (!isAppId(appId)) return null;
  return useWindowStore.getState().openApp(appId, { payload });
}
