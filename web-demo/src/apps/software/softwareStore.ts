import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SoftwareStore {
  installed: string[];
  install: (id: string) => void;
  uninstall: (id: string) => void;
  resetSoftware: () => void;
}

export const useSoftwareStore = create<SoftwareStore>()(
  persist(
    (set) => ({
      installed: [],
      install: (id) => set((state) => (state.installed.includes(id) ? state : { installed: [...state.installed, id] })),
      uninstall: (id) => set((state) => ({ installed: state.installed.filter((item) => item !== id) })),
      resetSoftware: () => set({ installed: [] }),
    }),
    {
      name: 'astra-software-v1',
      version: 1,
      partialize: (state) => ({ installed: state.installed }),
    },
  ),
);
