import { describe, expect, it } from 'vitest';
import {
  EDGE_GAP,
  MOBILE_BREAKPOINT,
  TOP_PANEL_HEIGHT,
  clamp,
  clampAllWindows,
  defaultRect,
  fitRect,
  isMobileViewport,
  maximizedRect,
  nextWorkspace,
  resizeRect,
  snapZoneAt,
  snappedRect,
  workArea,
} from '../core/geometry';
import type { AppManifest, Rect } from '../types';

const desktop = { width: 1440, height: 900 };
const mobile = { width: 390, height: 780 };

describe('geometry: work area', () => {
  it('reserves the top panel, dock strip and edge gaps on desktop', () => {
    const area = workArea(desktop);
    expect(area.x).toBe(EDGE_GAP);
    expect(area.y).toBe(TOP_PANEL_HEIGHT + EDGE_GAP);
    expect(area.width).toBe(desktop.width - EDGE_GAP * 2);
    expect(area.height).toBe(desktop.height - area.y - (86 + EDGE_GAP));
  });

  it('uses a compact chrome model below the mobile breakpoint', () => {
    expect(isMobileViewport(mobile)).toBe(true);
    expect(isMobileViewport({ width: MOBILE_BREAKPOINT, height: 800 })).toBe(false);
    const area = workArea(mobile);
    expect(area.x).toBe(0);
    expect(area.y).toBe(TOP_PANEL_HEIGHT);
    expect(area.width).toBe(mobile.width);
    expect(area.height).toBe(mobile.height - TOP_PANEL_HEIGHT - 74);
  });
});

describe('geometry: clamp and fitRect', () => {
  it('clamps values and handles inverted ranges', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(50, 0, 10)).toBe(10);
    expect(clamp(1, 10, 5)).toBe(10);
  });

  it('keeps a window reachable inside the work area', () => {
    const area = workArea(desktop);
    const fitted = fitRect({ x: -400, y: 2000, width: 500, height: 400 }, desktop);
    expect(fitted.x).toBe(area.x);
    expect(fitted.y).toBe(area.y + area.height - fitted.height);
    expect(fitted.width).toBe(500);
    expect(fitted.height).toBe(400);
  });

  it('shrinks windows larger than the work area', () => {
    const area = workArea(desktop);
    const fitted = fitRect({ x: 0, y: 0, width: 5000, height: 5000 }, desktop);
    expect(fitted).toEqual({ x: area.x, y: area.y, width: area.width, height: area.height });
  });
});

describe('geometry: default placement and snapping', () => {
  const manifest = {
    id: 'files',
    defaultSize: { width: 920, height: 600 },
    minSize: { width: 360, height: 280 },
  } as unknown as AppManifest;

  it('places default windows within the work area and cascades them', () => {
    const first = defaultRect(manifest, desktop, 0);
    const second = defaultRect(manifest, desktop, 1);
    const area = workArea(desktop);
    for (const rect of [first, second]) {
      expect(rect.x).toBeGreaterThanOrEqual(area.x);
      expect(rect.y).toBeGreaterThanOrEqual(area.y);
      expect(rect.x + rect.width).toBeLessThanOrEqual(area.x + area.width);
      expect(rect.y + rect.height).toBeLessThanOrEqual(area.y + area.height);
    }
    expect(second.x).not.toBe(first.x);
  });

  it('maximised windows fill the work area', () => {
    expect(maximizedRect(desktop)).toEqual(workArea(desktop));
  });

  it('left and right snaps split the desktop with a gap', () => {
    const area = workArea(desktop);
    const left = snappedRect('left', desktop);
    const right = snappedRect('right', desktop);
    expect(left.x).toBe(area.x);
    expect(right.x + right.width).toBe(area.x + area.width);
    expect(left.width).toBeGreaterThan(0);
    expect(right.width).toBeGreaterThan(0);
    expect(left.x + left.width).toBeLessThanOrEqual(right.x);
    expect(left.height).toBe(area.height);
  });

  it('snapping falls back to full width on mobile', () => {
    expect(snappedRect('left', mobile)).toEqual(workArea(mobile));
  });

  it('cycles workspaces in both directions', () => {
    expect(nextWorkspace(0, 3, 1)).toBe(1);
    expect(nextWorkspace(2, 3, 1)).toBe(0);
    expect(nextWorkspace(0, 3, -1)).toBe(2);
  });
});

describe('geometry: resizing', () => {
  const start: Rect = { x: 100, y: 100, width: 400, height: 300 };
  const min = { width: 200, height: 150 };

  it('resizes from the south-east corner', () => {
    const next = resizeRect(start, 'se', 80, 40, min, desktop);
    expect(next).toEqual({ x: 100, y: 100, width: 480, height: 340 });
  });

  it('resizes from the north-west corner while respecting minimum size', () => {
    const next = resizeRect(start, 'nw', 500, 500, min, desktop);
    expect(next.x).toBe(start.x + start.width - min.width);
    expect(next.y).toBe(start.y + start.height - min.height);
    expect(next.width).toBe(min.width);
    expect(next.height).toBe(min.height);
  });

  it('never escapes the work area on the right or top', () => {
    const area = workArea(desktop);
    const huge = resizeRect(start, 'se', 5000, 5000, min, desktop);
    expect(huge.x + huge.width).toBeLessThanOrEqual(area.x + area.width);
    expect(huge.y + huge.height).toBeLessThanOrEqual(area.y + area.height);

    const up = resizeRect(start, 'n', 0, -5000, min, desktop);
    expect(up.y).toBeGreaterThanOrEqual(area.y);
  });
});

describe('geometry: snap zones and viewport changes', () => {
  it('detects the top maximise edge and left/right edges', () => {
    expect(snapZoneAt(700, TOP_PANEL_HEIGHT + 2, desktop)).toBe('maximized');
    expect(snapZoneAt(12, 400, desktop)).toBe('left');
    expect(snapZoneAt(1432, 400, desktop)).toBe('right');
    expect(snapZoneAt(700, 400, desktop)).toBeNull();
    expect(snapZoneAt(5, 30, mobile)).toBeNull();
  });

  it('re-clamps every kind of window after a viewport change', () => {
    type Win = {
      id: string;
      rect: Rect;
      restoreRect?: Rect;
      maximized: boolean;
      snap: 'left' | 'right' | null;
      minimized: boolean;
    };
    const windows: Win[] = [
      { id: 'free', rect: { x: 1200, y: 700, width: 500, height: 400 }, maximized: false, snap: null, minimized: false },
      { id: 'max', rect: { x: 0, y: 0, width: 800, height: 500 }, restoreRect: { x: 1200, y: 700, width: 500, height: 400 }, maximized: true, snap: null, minimized: false },
      { id: 'snap', rect: { x: 0, y: 0, width: 400, height: 300 }, maximized: false, snap: 'right', minimized: false },
    ];
    const small = { width: 800, height: 600 };
    const area = workArea(small);
    const clamped = clampAllWindows(windows, small);
    expect(clamped[0].rect.x + clamped[0].rect.width).toBeLessThanOrEqual(area.x + area.width);
    expect(clamped[1].rect).toEqual(area);
    expect(clamped[1].restoreRect).toBeDefined();
    expect(clamped[2].rect.x + clamped[2].rect.width).toBe(area.x + area.width);
  });
});
