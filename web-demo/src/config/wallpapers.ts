export type WallpaperId = 'dusk' | 'aurora' | 'ember' | 'daybreak';

export interface WallpaperPalette {
  skyTop: string;
  skyMid: string;
  skyLow: string;
  horizon: string;
  sun: string;
  sunGlow: string;
  star: string;
  ridgeFar: string;
  ridgeMid: string;
  ridgeNear: string;
  foreground: string;
  tree: string;
  haze: string;
  coral: string;
}

export interface WallpaperDefinition {
  id: WallpaperId;
  name: string;
  nameHi: string;
  description: string;
  light: boolean;
  palette: WallpaperPalette;
}

export const WALLPAPERS: Record<WallpaperId, WallpaperDefinition> = {
  dusk: {
    id: 'dusk',
    name: 'Mokka Dusk',
    nameHi: 'मोक्का गोधूलि',
    description: 'A quiet ridge, a low sun, and the first stars.',
    light: false,
    palette: {
      skyTop: '#0a0c16',
      skyMid: '#191a30',
      skyLow: '#4a3148',
      horizon: '#b56f7d',
      sun: '#ffd9c2',
      sunGlow: '#f7a08f',
      star: '#f4f0ff',
      ridgeFar: '#2b2138',
      ridgeMid: '#1c1727',
      ridgeNear: '#12101c',
      foreground: '#0a0910',
      tree: '#08070d',
      haze: '#a89bce',
      coral: '#fa9c9c',
    },
  },
  aurora: {
    id: 'aurora',
    name: 'Polar Study',
    nameHi: 'ध्रुवीय अध्ययन',
    description: 'Teal light above a frozen, silent valley.',
    light: false,
    palette: {
      skyTop: '#060d14',
      skyMid: '#0c1d2a',
      skyLow: '#12333d',
      horizon: '#2d6f78',
      sun: '#c8fff1',
      sunGlow: '#59d6c4',
      star: '#e9fffb',
      ridgeFar: '#123039',
      ridgeMid: '#0c2128',
      ridgeNear: '#071317',
      foreground: '#040b0e',
      tree: '#03080a',
      haze: '#8fe3d6',
      coral: '#b9a8ff',
    },
  },
  ember: {
    id: 'ember',
    name: 'Last Light',
    nameHi: 'अंतिम प्रकाश',
    description: 'Warm embers over a sleeping desert.',
    light: false,
    palette: {
      skyTop: '#120b12',
      skyMid: '#2a1420',
      skyLow: '#5c2430',
      horizon: '#d66b4f',
      sun: '#ffe0ad',
      sunGlow: '#ff9b5c',
      star: '#fff1dc',
      ridgeFar: '#3a1d26',
      ridgeMid: '#26121b',
      ridgeNear: '#170b11',
      foreground: '#0c0609',
      tree: '#090407',
      haze: '#f0b184',
      coral: '#ff9b6b',
    },
  },
  daybreak: {
    id: 'daybreak',
    name: 'First Light',
    nameHi: 'प्रथम प्रकाश',
    description: 'A pale morning for brighter rooms.',
    light: true,
    palette: {
      skyTop: '#8fa6cf',
      skyMid: '#c6b9d6',
      skyLow: '#f0c7c0',
      horizon: '#ffe2cd',
      sun: '#fff6e8',
      sunGlow: '#ffd8ba',
      star: '#ffffff',
      ridgeFar: '#7c7290',
      ridgeMid: '#57536b',
      ridgeNear: '#363446',
      foreground: '#252331',
      tree: '#1b1a24',
      haze: '#e7d9e6',
      coral: '#ffc9c0',
    },
  },
};

export const WALLPAPER_LIST = Object.values(WALLPAPERS);

export const ACCENTS = {
  lilac: { name: 'Lilac', color: '#c8b6ff', soft: '200, 182, 255' },
  coral: { name: 'Coral', color: '#fa9c9c', soft: '250, 156, 156' },
  mint: { name: 'Mint', color: '#9ee6c4', soft: '158, 230, 196' },
  sky: { name: 'Sky', color: '#9ecbff', soft: '158, 203, 255' },
  amber: { name: 'Amber', color: '#ffd18a', soft: '255, 209, 138' },
} as const;

export type AccentId = keyof typeof ACCENTS;
