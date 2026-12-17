import type { CSSProperties } from 'react';
import { APP_ICONS, APP_MANIFEST_MAP } from '../config/appRegistry';
import { cx } from '../core/format';
import type { AppId } from '../types';

const INK_APPS = new Set<AppId>(['notes', 'media', 'planner', 'about']);

interface AppGlyphProps {
  appId: AppId;
  size?: number;
  className?: string;
  muted?: boolean;
}

export function AppGlyph({ appId, size = 44, className, muted }: AppGlyphProps) {
  const manifest = APP_MANIFEST_MAP[appId];
  const Icon = APP_ICONS[appId];
  if (!manifest || !Icon) return null;
  return (
    <span
      className={cx('app-glyph', muted && 'is-muted', className)}
      style={
        {
          '--glyph-size': `${size}px`,
          '--glyph-from': manifest.gradient[0],
          '--glyph-to': manifest.gradient[1],
          '--glyph-ink': INK_APPS.has(appId) ? '#221536' : '#ffffff',
        } as CSSProperties
      }
      aria-hidden="true"
    >
      <Icon size={Math.round(size * 0.48)} strokeWidth={1.9} />
    </span>
  );
}
