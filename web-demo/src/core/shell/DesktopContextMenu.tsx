import { useEffect, useRef } from 'react';
import { FolderOpen, Image, Info, Settings2, SquareTerminal, StickyNote } from 'lucide-react';
import { WALLPAPER_LIST } from '../../config/wallpapers';
import { useSettingsStore } from '../../core/settingsStore';
import { useUiStore } from '../../core/uiStore';
import { launchApp } from '../../core/windowStore';

export function DesktopContextMenu() {
  const menu = useUiStore((s) => s.contextMenu);
  const close = useUiStore((s) => s.closeContextMenu);
  const wallpaper = useSettingsStore((s) => s.wallpaper);
  const setSetting = useSettingsStore((s) => s.setSetting);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const onPointerDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menu, close]);

  if (!menu) return null;

  const launch = (action: () => void) => {
    close();
    action();
  };

  const nextWallpaper = () => {
    const index = WALLPAPER_LIST.findIndex((w) => w.id === wallpaper);
    const next = WALLPAPER_LIST[(index + 1) % WALLPAPER_LIST.length];
    setSetting('wallpaper', next.id);
  };

  const left = Math.min(menu.x, Math.max(8, window.innerWidth - 236));
  const top = Math.min(menu.y, Math.max(40, window.innerHeight - 330));

  return (
    <div
      ref={ref}
      className="context-menu"
      role="menu"
      aria-label="Desktop menu"
      style={{ left, top }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className="context-title">Desktop</div>
      <button
        type="button"
        role="menuitem"
        onClick={() => launch(() => launchApp('files', { path: '/home/student' }))}
      >
        <FolderOpen size={15} aria-hidden="true" /> Open Files
      </button>
      <button type="button" role="menuitem" onClick={() => launch(() => launchApp('terminal'))}>
        <SquareTerminal size={15} aria-hidden="true" /> Open Terminal
      </button>
      <button type="button" role="menuitem" onClick={() => launch(() => launchApp('notes'))}>
        <StickyNote size={15} aria-hidden="true" /> Open Notes
      </button>
      <div className="context-sep" role="separator" />
      <button type="button" role="menuitem" onClick={() => launch(nextWallpaper)}>
        <Image size={15} aria-hidden="true" /> Next wallpaper
      </button>
      <button
        type="button"
        role="menuitem"
        onClick={() => launch(() => launchApp('settings', { view: 'appearance' }))}
      >
        <Settings2 size={15} aria-hidden="true" /> Wallpaper &amp; appearance
      </button>
      <div className="context-sep" role="separator" />
      <button type="button" role="menuitem" onClick={() => launch(() => launchApp('about'))}>
        <Info size={15} aria-hidden="true" /> About Astra
      </button>
      <div className="context-foot">Browser simulation · nothing here changes your device</div>
    </div>
  );
}
