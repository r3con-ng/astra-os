import type { AppManifest, Rect, Size, SnapPosition } from '../types';

export const TOP_PANEL_HEIGHT = 32;
export const DOCK_SPACE = 86;
export const EDGE_GAP = 10;
export const MOBILE_BREAKPOINT = 640;

export interface Viewport {
  width: number;
  height: number;
}

export function isMobileViewport(vp: Viewport): boolean {
  return vp.width < MOBILE_BREAKPOINT;
}

/** The usable desktop region, excluding the top panel and the dock strip. */
export function workArea(vp: Viewport): Rect {
  if (isMobileViewport(vp)) {
    const top = TOP_PANEL_HEIGHT;
    const bottom = 74;
    return {
      x: 0,
      y: top,
      width: Math.max(240, vp.width),
      height: Math.max(220, vp.height - top - bottom),
    };
  }
  const top = TOP_PANEL_HEIGHT + EDGE_GAP;
  const bottom = DOCK_SPACE + EDGE_GAP;
  return {
    x: EDGE_GAP,
    y: top,
    width: Math.max(320, vp.width - EDGE_GAP * 2),
    height: Math.max(240, vp.height - top - bottom),
  };
}

export function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

function clampSize(size: Size, min: Size, area: Rect): Size {
  const width = clamp(size.width, Math.min(min.width, area.width), area.width);
  const height = clamp(size.height, Math.min(min.height, area.height), area.height);
  return { width, height };
}

/** Keep a free-floating window fully reachable inside the work area. */
export function fitRect(rect: Rect, vp: Viewport): Rect {
  const area = workArea(vp);
  const width = Math.min(rect.width, area.width);
  const height = Math.min(rect.height, area.height);
  const x = clamp(rect.x, area.x, area.x + area.width - width);
  const y = clamp(rect.y, area.y, area.y + area.height - height);
  return { x, y, width, height };
}

export function defaultRect(manifest: AppManifest, vp: Viewport, cascadeIndex = 0): Rect {
  const area = workArea(vp);
  const size = clampSize(manifest.defaultSize, manifest.minSize, area);
  const offset = (cascadeIndex % 6) * 22;
  const x = area.x + Math.round((area.width - size.width) / 2) + offset - 30;
  const y = area.y + Math.round((area.height - size.height) / 2) + offset - 30;
  return fitRect({ x, y, ...size }, vp);
}

export function maximizedRect(vp: Viewport): Rect {
  return workArea(vp);
}

export function snappedRect(position: Exclude<SnapPosition, 'maximized'>, vp: Viewport): Rect {
  const area = workArea(vp);
  if (isMobileViewport(vp)) return area;
  const gap = 8;
  const width = Math.floor((area.width - gap) / 2);
  if (position === 'left') return { x: area.x, y: area.y, width, height: area.height };
  return { x: area.x + area.width - width, y: area.y, width, height: area.height };
}

export function nextWorkspace(index: number, count: number, direction: 1 | -1): number {
  return (index + direction + count) % count;
}

export const RESIZE_HANDLES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const;
export type ResizeHandle = (typeof RESIZE_HANDLES)[number];

/** Pure resize computation for pointer and keyboard resize interactions. */
export function resizeRect(
  start: Rect,
  handle: ResizeHandle,
  dx: number,
  dy: number,
  min: Size,
  vp: Viewport,
): Rect {
  const area = workArea(vp);
  const minW = Math.min(min.width, area.width);
  const minH = Math.min(min.height, area.height);
  let { x, y, width, height } = start;
  let right = start.x + start.width;
  let bottom = start.y + start.height;

  if (handle.includes('e')) {
    right = clamp(right + dx, x + minW, area.x + area.width);
    width = right - x;
  }
  if (handle.includes('s')) {
    bottom = clamp(bottom + dy, y + minH, area.y + area.height);
    height = bottom - y;
  }
  if (handle.includes('w')) {
    const newX = clamp(x + dx, area.x, right - minW);
    width = right - newX;
    x = newX;
  }
  if (handle.includes('n')) {
    const newY = clamp(y + dy, area.y, bottom - minH);
    height = bottom - newY;
    y = newY;
  }
  return { x, y, width, height };
}

export type SnapZone = 'left' | 'right' | 'maximized' | null;

/**
 * Determine the snap zone for a pointer dragged near a viewport edge.
 * A small threshold keeps normal window movement comfortable.
 */
export function snapZoneAt(pointerX: number, pointerY: number, vp: Viewport): SnapZone {
  if (isMobileViewport(vp)) return null;
  if (pointerY <= TOP_PANEL_HEIGHT + 4) return 'maximized';
  if (pointerX <= 28) return 'left';
  if (pointerX >= vp.width - 28) return 'right';
  return null;
}

export function clampAllWindows<T extends { rect: Rect; restoreRect?: Rect; maximized: boolean; snap: SnapPosition | null; minimized: boolean }>(
  windows: T[],
  vp: Viewport,
): T[] {
  return windows.map((win) => {
    if (win.maximized) {
      const rect = maximizedRect(vp);
      const restoreRect = win.restoreRect ? fitRect(win.restoreRect, vp) : fitRect(rect, vp);
      return { ...win, rect, restoreRect };
    }
    if (win.snap) {
      return { ...win, rect: win.snap === 'maximized' ? maximizedRect(vp) : snappedRect(win.snap, vp) };
    }
    return { ...win, rect: fitRect(win.rect, vp) };
  });
}

export function currentViewport(): Viewport {
  return {
    width: typeof window === 'undefined' ? 1440 : window.innerWidth,
    height: typeof window === 'undefined' ? 900 : window.innerHeight,
  };
}
