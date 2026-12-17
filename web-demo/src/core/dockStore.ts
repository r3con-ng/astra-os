import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { APP_MANIFESTS, isAppId } from '../config/appRegistry';
import type { AppId } from '../types';

export const DEFAULT_PINNED: AppId[] = APP_MANIFESTS.filter((m) => m.pinnedByDefault).map((m) => m.id);

interface DockStore {
  pinned: AppId[];
  recent: AppId[];
  togglePin: (appId: AppId) => boolean;
  movePinned: (appId: AppId, direction: -1 | 1) => void;
  reorderPinned: (sourceId: AppId, targetId: AppId) => void;
  markRecent: (appId: AppId) => void;
  resetDock: () => void;
}

export const useDockStore = create<DockStore>()(
  persist(
    (set, get) => ({
      pinned: DEFAULT_PINNED,
      recent: [],

      togglePin: (appId) => {
        if (!isAppId(appId)) return false;
        const state = get();
        if (state.pinned.includes(appId)) {
          set({ pinned: state.pinned.filter((id) => id !== appId) });
          return false;
        }
        set({ pinned: [...state.pinned, appId] });
        return true;
      },

      movePinned: (appId, direction) => {
        const state = get();
        const index = state.pinned.indexOf(appId);
        if (index === -1) return;
        const target = index + direction;
        if (target < 0 || target >= state.pinned.length) return;
        const next = [...state.pinned];
        const [item] = next.splice(index, 1);
        next.splice(target, 0, item);
        set({ pinned: next });
      },

      reorderPinned: (sourceId, targetId) => {
        if (sourceId === targetId) return;
        const state = get();
        const sourceIndex = state.pinned.indexOf(sourceId);
        const targetIndex = state.pinned.indexOf(targetId);
        if (sourceIndex === -1 || targetIndex === -1) return;
        const next = [...state.pinned];
        const [item] = next.splice(sourceIndex, 1);
        next.splice(targetIndex, 0, item);
        set({ pinned: next });
      },

      markRecent: (appId) => {
        if (!isAppId(appId)) return;
        set((state) => ({ recent: [appId, ...state.recent.filter((id) => id !== appId)].slice(0, 5) }));
      },

      resetDock: () => set({ pinned: DEFAULT_PINNED, recent: [] }),
    }),
    {
      name: 'astra-dock-v1',
      version: 1,
      partialize: (state) => ({ pinned: state.pinned, recent: state.recent }),
    },
  ),
);
