import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AppId, AppNotification } from '../types';

let counter = 0;
function nextId(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter.toString(36)}`;
}

interface NotificationStore {
  items: AppNotification[];
  add: (input: { title: string; body: string; appId?: AppId; tone?: AppNotification['tone'] }) => AppNotification;
  markRead: (id: string) => void;
  markAllRead: () => void;
  dismiss: (id: string) => void;
  clearAll: () => void;
  reset: () => void;
}

const now = Date.now();
const seed: AppNotification[] = [
  {
    id: 'seed-welcome',
    title: 'Welcome to the Astra OS demo',
    body: 'This is a browser simulation. Your virtual files and preferences stay in this browser only.',
    time: now - 1000 * 60 * 2,
    read: false,
    tone: 'info',
  },
  {
    id: 'seed-tour',
    title: 'Try the Education app',
    body: 'Short Python and Linux lessons work offline — progress is saved locally.',
    time: now - 1000 * 60 * 14,
    read: false,
    tone: 'success',
  },
  {
    id: 'seed-status',
    title: 'Project status: Phase 1A',
    body: 'Astra OS is at infrastructure alpha. No bootable ISO exists yet.',
    time: now - 1000 * 60 * 60,
    read: true,
    tone: 'info',
  },
];

export const useNotificationStore = create<NotificationStore>()(
  persist(
    (set) => ({
      items: seed,
      add: (input) => {
        const item: AppNotification = {
          id: nextId('n'),
          title: input.title,
          body: input.body,
          appId: input.appId,
          tone: input.tone ?? 'info',
          time: Date.now(),
          read: false,
        };
        set((state) => ({ items: [item, ...state.items].slice(0, 30) }));
        return item;
      },
      markRead: (id) =>
        set((state) => ({ items: state.items.map((item) => (item.id === id ? { ...item, read: true } : item)) })),
      markAllRead: () => set((state) => ({ items: state.items.map((item) => ({ ...item, read: true })) })),
      dismiss: (id) => set((state) => ({ items: state.items.filter((item) => item.id !== id) })),
      clearAll: () => set({ items: [] }),
      reset: () => set({ items: seed }),
    }),
    {
      name: 'astra-notifications-v1',
      version: 1,
      partialize: (state) => ({ items: state.items }),
    },
  ),
);

export function notify(input: { title: string; body: string; appId?: AppId; tone?: AppNotification['tone'] }): void {
  useNotificationStore.getState().add(input);
}
