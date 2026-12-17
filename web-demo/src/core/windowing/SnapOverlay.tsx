import { createPortal } from 'react-dom';
import { currentViewport, maximizedRect, snappedRect, type SnapZone } from '../geometry';

export function SnapOverlay({ zone }: { zone: SnapZone }) {
  if (!zone || typeof document === 'undefined') return null;
  const vp = currentViewport();
  const rect = zone === 'maximized' ? maximizedRect(vp) : snappedRect(zone, vp);
  return createPortal(
    <div
      className="snap-overlay"
      style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }}
      aria-hidden="true"
    >
      <span>{zone === 'maximized' ? 'Maximize' : zone === 'left' ? 'Snap left' : 'Snap right'}</span>
    </div>,
    document.body,
  );
}
