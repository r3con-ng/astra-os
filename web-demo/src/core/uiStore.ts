import { create } from 'zustand';

export interface Toast {
  id: string;
  title: string;
  body?: string;
  tone: 'info' | 'success' | 'warning';
}

export type PanelId = 'launcher' | 'quick' | 'notifications' | 'calendar' | 'overview' | 'switcher';

interface UiStore {
  panel: PanelId | null;
  launcherCategory: string;
  switcherIndex: number;
  toasts: Toast[];
  contextMenu: { x: number; y: number } | null;
  openPanel: (panel: PanelId) => void;
  closePanel: () => void;
  togglePanel: (panel: PanelId) => void;
  setLauncherCategory: (category: string) => void;
  setSwitcherIndex: (index: number) => void;
  pushToast: (toast: Omit<Toast, 'id'>) => void;
  dismissToast: (id: string) => void;
  clearToasts: () => void;
  openContextMenu: (x: number, y: number) => void;
  closeContextMenu: () => void;
}

let toastCounter = 0;

export const useUiStore = create<UiStore>((set) => ({
  panel: null,
  launcherCategory: 'all',
  switcherIndex: 0,
  toasts: [],
  contextMenu: null,
  openPanel: (panel) => set({ panel, contextMenu: null }),
  closePanel: () => set({ panel: null }),
  togglePanel: (panel) => set((state) => ({ panel: state.panel === panel ? null : panel, contextMenu: null })),
  setLauncherCategory: (launcherCategory) => set({ launcherCategory }),
  setSwitcherIndex: (switcherIndex) => set({ switcherIndex }),
  pushToast: (toast) => {
    toastCounter += 1;
    const id = `toast-${Date.now().toString(36)}-${toastCounter}`;
    set((state) => ({ toasts: [...state.toasts.slice(-3), { ...toast, id }] }));
  },
  dismissToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
  clearToasts: () => set({ toasts: [] }),
  openContextMenu: (x, y) => set({ contextMenu: { x, y }, panel: null }),
  closeContextMenu: () => set({ contextMenu: null }),
}));
