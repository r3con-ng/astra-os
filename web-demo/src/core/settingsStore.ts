import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AccentId, WallpaperId } from '../config/wallpapers';

export type ThemeMode = 'dark' | 'light';
export type Locale = 'en' | 'hi';
export type DockSize = 'sm' | 'md' | 'lg';

export interface SettingsData {
  theme: ThemeMode;
  accent: AccentId;
  wallpaper: WallpaperId;
  reduceMotion: boolean;
  locale: Locale;
  dockSize: DockSize;
  nightLight: boolean;
  highContrast: boolean;
  volume: number;
  brightness: number;
  wifi: boolean;
  bluetooth: boolean;
  showSeconds: boolean;
  clock24: boolean;
  assistantEnabled: boolean;
  welcomeDismissed: boolean;
}

const DEFAULTS: SettingsData = {
  theme: 'dark',
  accent: 'lilac',
  wallpaper: 'dusk',
  reduceMotion: false,
  locale: 'en',
  dockSize: 'md',
  nightLight: false,
  highContrast: false,
  volume: 65,
  brightness: 100,
  wifi: true,
  bluetooth: false,
  showSeconds: false,
  clock24: true,
  assistantEnabled: false,
  welcomeDismissed: false,
};

interface SettingsStore extends SettingsData {
  setSetting: <K extends keyof SettingsData>(key: K, value: SettingsData[K]) => void;
  resetAppearance: () => void;
  resetAllSettings: () => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      setSetting: (key, value) => set({ [key]: value } as Pick<SettingsStore, typeof key>),
      resetAppearance: () =>
        set({
          theme: DEFAULTS.theme,
          accent: DEFAULTS.accent,
          wallpaper: DEFAULTS.wallpaper,
          reduceMotion: DEFAULTS.reduceMotion,
          dockSize: DEFAULTS.dockSize,
          nightLight: DEFAULTS.nightLight,
          highContrast: DEFAULTS.highContrast,
        }),
      resetAllSettings: () => set({ ...DEFAULTS }),
    }),
    {
      name: 'astra-settings-v1',
      version: 1,
      partialize: (state) => ({
        theme: state.theme,
        accent: state.accent,
        wallpaper: state.wallpaper,
        reduceMotion: state.reduceMotion,
        locale: state.locale,
        dockSize: state.dockSize,
        nightLight: state.nightLight,
        highContrast: state.highContrast,
        volume: state.volume,
        brightness: state.brightness,
        wifi: state.wifi,
        bluetooth: state.bluetooth,
        showSeconds: state.showSeconds,
        clock24: state.clock24,
        assistantEnabled: state.assistantEnabled,
        welcomeDismissed: state.welcomeDismissed,
      }),
    },
  ),
);
