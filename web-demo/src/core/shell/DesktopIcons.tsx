import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import { AppGlyph } from '../../components/AppGlyph';
import { cx } from '../../core/format';
import { useI18n } from '../../core/i18n';
import { launchApp } from '../../core/windowStore';
import type { AppId, AppPayload } from '../../types';

interface DesktopIconDef {
  key: string;
  label: string;
  labelHi: string;
  appId: AppId;
  payload?: AppPayload;
}

const DESKTOP_ICONS: DesktopIconDef[] = [
  { key: 'files', label: 'Files', labelHi: 'फ़ाइलें', appId: 'files', payload: { path: '/home/student' } },
  { key: 'projects', label: 'Projects', labelHi: 'परियोजनाएँ', appId: 'files', payload: { path: '/home/student/Projects' } },
  { key: 'notes', label: 'Notes', labelHi: 'नोट्स', appId: 'notes' },
  { key: 'education', label: 'Education', labelHi: 'शिक्षा', appId: 'education' },
  { key: 'about', label: 'About Astra', labelHi: 'आस्ट्रा के बारे में', appId: 'about' },
];

export function DesktopIcons() {
  const { locale } = useI18n();
  const [selected, setSelected] = useState<string | null>(null);

  const labelFor = (icon: DesktopIconDef) => (locale === 'hi' ? icon.labelHi : icon.label);

  // Repeated clicks open: first selects, second opens (works for touch and mouse).
  const handleActivate = (icon: DesktopIconDef) => {
    if (selected === icon.key) {
      launchApp(icon.appId, icon.payload);
    } else {
      setSelected(icon.key);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, icon: DesktopIconDef) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      launchApp(icon.appId, icon.payload);
    }
  };

  return (
    <div
      className="desktop-icons"
      role="group"
      aria-label="Desktop shortcuts"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) setSelected(null);
      }}
    >
      {DESKTOP_ICONS.map((icon) => (
        <button
          key={icon.key}
          type="button"
          className={cx('desk-icon', selected === icon.key && 'is-selected')}
          onClick={() => handleActivate(icon)}
          onKeyDown={(event) => handleKeyDown(event, icon)}
          onBlur={() => setSelected((current) => (current === icon.key ? null : current))}
          aria-label={`${labelFor(icon)} — click again or press Enter to open`}
        >
          <span className="desk-icon-glyph">
            <AppGlyph appId={icon.appId} size={48} />
            {icon.key === 'projects' && <span className="desk-icon-badge" aria-hidden="true" />}
          </span>
          <span className="desk-icon-label">{labelFor(icon)}</span>
        </button>
      ))}
    </div>
  );
}
