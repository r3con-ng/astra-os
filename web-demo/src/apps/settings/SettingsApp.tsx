import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Accessibility,
  Check,
  Clock3,
  Contrast,
  Database,
  ExternalLink,
  Github,
  Globe2,
  Info,
  Languages,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Waves,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { BrandMark } from '../../components/Brand';
import { ConfirmDialog } from '../../components/Modal';
import { BRAND } from '../../config/branding';
import { ACCENTS, WALLPAPER_LIST, type AccentId, type WallpaperId } from '../../config/wallpapers';
import { useDockStore } from '../../core/dockStore';
import { useFilesStore } from '../../core/filesStore';
import { cx, formatBytes, formatClock, formatLongDate } from '../../core/format';
import { useNow, usePrefersReducedMotion } from '../../core/hooks';
import { useI18n } from '../../core/i18n';
import { useNotificationStore } from '../../core/notificationStore';
import { useSettingsStore, type DockSize, type Locale, type ThemeMode } from '../../core/settingsStore';
import { useUiStore } from '../../core/uiStore';
import { launchApp, useWindowStore } from '../../core/windowStore';
import { useProgressStore } from '../education/progressStore';
import { usePlannerStore } from '../planner/plannerStore';
import { useSoftwareStore } from '../software/softwareStore';
import type { AppProps } from '../../types';

const SECTIONS = [
  { id: 'appearance', label: 'Appearance', icon: Palette, blurb: 'Theme, accent and wallpaper' },
  { id: 'desktop', label: 'Desktop & dock', icon: Monitor, blurb: 'Dock size and welcome card' },
  { id: 'language', label: 'Language & clock', icon: Languages, blurb: 'English · हिन्दी and time format' },
  { id: 'accessibility', label: 'Accessibility', icon: Accessibility, blurb: 'Motion, contrast and targets' },
  { id: 'privacy', label: 'Privacy & data', icon: ShieldCheck, blurb: 'Local storage and resets' },
  { id: 'about', label: 'About demo', icon: Info, blurb: 'What this simulation is' },
] as const;

type SectionId = (typeof SECTIONS)[number]['id'];

const SECTION_IDS = SECTIONS.map((section) => section.id);

type ResetKind = 'appearance' | 'files' | 'preferences' | 'everything' | null;

const KEYBOARD_SHORTCUTS: Array<[string, string]> = [
  ['Shift + Esc', 'Open or close the application launcher'],
  ['Alt + Tab', 'Switch between open windows (hold Alt, release to choose)'],
  ['Ctrl + Alt + T', 'Open a new Terminal window'],
  ['Ctrl + Alt + ← / →', 'Switch workspace'],
  ['Ctrl + Alt + ↑', 'Open the workspace overview'],
  ['Ctrl + Alt + D', 'Show the desktop (minimise windows)'],
  ['Ctrl + Alt + L', 'Lock the demo desktop'],
  ['Esc', 'Close menus, popovers and the launcher'],
  ['Tab', 'Complete commands and paths in Terminal'],
];

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (next: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={cx('switch', checked && 'is-on')}
      onClick={() => onChange(!checked)}
    >
      <span className="switch-thumb" aria-hidden="true" />
    </button>
  );
}

function Row({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <div className="set-row">
      <div className="set-row-text">
        <div className="set-row-title">{title}</div>
        {description && <p className="set-row-desc">{description}</p>}
      </div>
      <div className="set-row-control">{children}</div>
    </div>
  );
}

function SectionHead({ icon: Icon, title, blurb }: { icon: LucideIcon; title: string; blurb: string }) {
  return (
    <div className="set-section-head">
      <span className="set-section-icon">
        <Icon size={19} aria-hidden="true" />
      </span>
      <div>
        <h2>{title}</h2>
        <p>{blurb}</p>
      </div>
    </div>
  );
}

export default function SettingsApp({ payload }: AppProps) {
  const { locale, t } = useI18n();
  const settings = useSettingsStore();
  const now = useNow(1000);
  const prefersReduced = usePrefersReducedMotion();
  const pushToast = useUiStore((s) => s.pushToast);

  const nodeCount = useFilesStore((s) => Object.keys(s.nodes).length);
  const storageWarning = useFilesStore((s) => s.storageWarning);
  const completedLessons = useProgressStore((s) => s.completed.length);
  const installedApps = useSoftwareStore((s) => s.installed.length);

  const [section, setSection] = useState<SectionId>('appearance');
  const [resetKind, setResetKind] = useState<ResetKind>(null);

  useEffect(() => {
    if (payload?.view && (SECTION_IDS as readonly string[]).includes(payload.view)) {
      setSection(payload.view as SectionId);
    }
  }, [payload?.view, payload?.nonce]);

  const toast = (title: string, tone: 'info' | 'success' | 'warning' = 'success', body?: string) => {
    pushToast({ title, tone, body });
  };

  const confirmReset = async () => {
    const kind = resetKind;
    if (!kind) return;
    const store = useSettingsStore.getState();
    if (kind === 'appearance') {
      store.resetAppearance();
      toast(locale === 'hi' ? 'दिखावट रीसेट हो गई' : 'Appearance reset', 'success');
    } else if (kind === 'files') {
      await useFilesStore.getState().resetFiles();
      toast(locale === 'hi' ? 'आभासी फ़ाइलें रीसेट हो गईं' : 'Virtual files reset', 'success', 'Seed folders and sample notes were restored.');
    } else if (kind === 'preferences') {
      store.resetAllSettings();
      useDockStore.getState().resetDock();
      useNotificationStore.getState().reset();
      toast('Preferences reset', 'success', 'Settings, dock and notifications are back to defaults. Files were kept.');
    } else if (kind === 'everything') {
      await useFilesStore.getState().resetFiles();
      store.resetAllSettings();
      useDockStore.getState().resetDock();
      useNotificationStore.getState().reset();
      useProgressStore.getState().resetProgress();
      usePlannerStore.getState().resetTasks();
      useSoftwareStore.getState().resetSoftware();
      useUiStore.getState().closePanel();
      useUiStore.getState().closeContextMenu();
      useWindowStore.getState().closeAll();
      toast('Demo reset to a fresh start', 'success', 'Sample files are back and all demo preferences were cleared.');
    }
    setResetKind(null);
  };

  const resetCopy: Record<Exclude<ResetKind, null>, { title: string; body: string; confirm: string }> = {
    appearance: {
      title: 'Reset appearance?',
      body: 'Theme, accent colour, wallpaper, night light, contrast and motion return to their defaults.',
      confirm: 'Reset appearance',
    },
    files: {
      title: 'Reset virtual files?',
      body: 'Every file you created, imported or deleted in this browser is replaced by the original sample workspace. Notes, planner tasks and learning progress are not affected.',
      confirm: 'Reset virtual files',
    },
    preferences: {
      title: 'Reset preferences?',
      body: 'All settings, dock customisations and notifications return to defaults. Your virtual files, planner tasks, learning progress and installed demo packages are kept.',
      confirm: 'Reset preferences',
    },
    everything: {
      title: 'Reset the entire demo?',
      body: 'This clears virtual files, preferences, dock layout, notifications, learning progress, planner tasks and simulated installs in this browser. Open windows will close. It cannot be undone.',
      confirm: 'Reset everything',
    },
  };

  const clockPreview = formatClock(now, locale, { hour24: settings.clock24, seconds: settings.showSeconds });
  const datePreview = formatLongDate(now, locale);

  return (
    <div className="app settings-app">
      <div className="settings-layout">
        <aside className="set-sidebar" aria-label="Settings sections">
          <div className="set-side-brand">
            <span className="set-side-icon">
              <BrandMark size={22} />
            </span>
            <div>
              <div className="set-side-title">{t('settings.title')}</div>
              <div className="set-side-sub">Astra OS demo</div>
            </div>
          </div>
          <nav className="set-nav">
            {SECTIONS.map(({ id, label, icon: Icon, blurb }) => (
              <button
                key={id}
                type="button"
                className={cx('set-nav-item', section === id && 'is-active')}
                onClick={() => setSection(id)}
                aria-current={section === id ? 'page' : undefined}
              >
                <span className="set-nav-icon">
                  <Icon size={16} aria-hidden="true" />
                </span>
                <span className="set-nav-text">
                  <span className="set-nav-label">{label}</span>
                  <span className="set-nav-blurb">{blurb}</span>
                </span>
              </button>
            ))}
          </nav>
          <div className="set-side-foot">
            <ShieldCheck size={14} aria-hidden="true" />
            <p>Preferences are saved in this browser only. No account, no cloud sync.</p>
          </div>
        </aside>

        <div className="set-content">
          {section === 'appearance' && (
            <div className="set-section">
              <SectionHead icon={Palette} title="Appearance" blurb="Make the desktop feel calm and yours. Changes apply instantly." />

              <div className="set-card">
                <h3>Theme</h3>
                <div className="set-theme-grid" role="group" aria-label="Theme">
                  {(['dark', 'light'] as ThemeMode[]).map((mode) => {
                    const active = settings.theme === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        className={cx('set-theme-card', `is-${mode}`, active && 'is-active')}
                        onClick={() => settings.setSetting('theme', mode)}
                        aria-pressed={active}
                      >
                        <span className="set-theme-preview" aria-hidden="true">
                          <span className="set-theme-wall" />
                          <span className="set-theme-win">
                            <i />
                            <i />
                          </span>
                          <span className="set-theme-bar" />
                        </span>
                        <span className="set-theme-label">
                          {mode === 'dark' ? <Moon size={15} aria-hidden="true" /> : <Sun size={15} aria-hidden="true" />}
                          <span>
                            <strong>{mode === 'dark' ? 'Midnight' : 'Morning paper'}</strong>
                            <em>{mode === 'dark' ? 'Dark surfaces, soft glow' : 'Light panels for bright rooms'}</em>
                          </span>
                          {active && <Check size={15} className="set-check" aria-hidden="true" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="set-card">
                <h3>Accent colour</h3>
                <p className="set-card-note">Used for highlights, switches and focus rings across the desktop.</p>
                <div className="set-accents" role="group" aria-label="Accent colour">
                  {(Object.keys(ACCENTS) as AccentId[]).map((key) => {
                    const accent = ACCENTS[key];
                    const active = settings.accent === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        className={cx('set-accent', active && 'is-active')}
                        onClick={() => settings.setSetting('accent', key)}
                        aria-pressed={active}
                        aria-label={`Accent: ${accent.name}`}
                      >
                        <span className="set-accent-dot" style={{ background: accent.color }}>
                          {active && <Check size={15} strokeWidth={3} aria-hidden="true" />}
                        </span>
                        <span>{accent.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="set-card">
                <h3>Wallpaper</h3>
                <div className="set-wallpapers" role="group" aria-label="Wallpaper">
                  {WALLPAPER_LIST.map((wp) => {
                    const active = settings.wallpaper === wp.id;
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        className={cx('set-wall-card', active && 'is-active')}
                        onClick={() => settings.setSetting('wallpaper', wp.id as WallpaperId)}
                        aria-pressed={active}
                        title={wp.description}
                      >
                        <span
                          className="set-wall-preview"
                          style={{
                            background: `linear-gradient(180deg, ${wp.palette.skyTop} 0%, ${wp.palette.skyMid} 35%, ${wp.palette.skyLow} 62%, ${wp.palette.horizon} 82%, ${wp.palette.sunGlow} 100%)`,
                          }}
                          aria-hidden="true"
                        >
                          <i style={{ background: wp.palette.sun }} />
                          <b style={{ background: wp.palette.ridgeMid }} />
                          <u style={{ background: wp.palette.foreground }} />
                        </span>
                        <span className="set-wall-name">
                          {locale === 'hi' ? wp.nameHi : wp.name}
                          {active && <Check size={14} className="set-check" aria-hidden="true" />}
                        </span>
                        <span className="set-wall-desc">{wp.description}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="set-card">
                <Row title="Night light" description="Adds a warm tint to reduce blue light in the evening. Purely visual in this demo.">
                  <Switch checked={settings.nightLight} onChange={(next) => settings.setSetting('nightLight', next)} label="Night light" />
                </Row>
                <Row title="Reduce motion" description="Pauses drifting petals, twinkling stars and interface animations.">
                  <Switch checked={settings.reduceMotion} onChange={(next) => settings.setSetting('reduceMotion', next)} label="Reduce motion" />
                </Row>
              </div>

              <div className="set-card set-card-row">
                <div>
                  <h3>Start over with appearance</h3>
                  <p className="set-card-note">Return theme, accent, wallpaper, night light, contrast and motion to defaults.</p>
                </div>
                <button type="button" className="btn-soft btn-sm" onClick={() => setResetKind('appearance')}>
                  <RotateCcw size={14} aria-hidden="true" /> Reset appearance
                </button>
              </div>
            </div>
          )}

          {section === 'desktop' && (
            <div className="set-section">
              <SectionHead icon={Monitor} title="Desktop & dock" blurb="Choose how much room the desktop furniture takes." />

              <div className="set-card">
                <h3>Dock icon size</h3>
                <p className="set-card-note">The centred dock scales its icons and hover magnification.</p>
                <div className="segmented segmented-lg" role="group" aria-label="Dock size">
                  {(
                    [
                      { id: 'sm', label: 'Compact' },
                      { id: 'md', label: 'Cozy' },
                      { id: 'lg', label: 'Large' },
                    ] as Array<{ id: DockSize; label: string }>
                  ).map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className={settings.dockSize === option.id ? 'is-active' : ''}
                      onClick={() => settings.setSetting('dockSize', option.id)}
                      aria-pressed={settings.dockSize === option.id}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="set-card">
                <Row
                  title="Show the welcome card again"
                  description="Brings back the first-run tour with a shortcut to the welcome note in Files."
                >
                  <button
                    type="button"
                    className="btn-soft btn-sm"
                    onClick={() => {
                      settings.setSetting('welcomeDismissed', false);
                      toast('Welcome card restored', 'info', 'It will appear on the desktop behind this window.');
                    }}
                  >
                    <Sparkles size={14} aria-hidden="true" /> Show welcome card
                  </button>
                </Row>
                <Row title="Simulated hardware toggles" description="Wi-Fi, Bluetooth, brightness and volume live in Quick Settings from the top panel. They only affect this demo.">
                  <span className="set-pill">Top panel → status area</span>
                </Row>
              </div>

              <div className="set-card">
                <h3>Desktop tips</h3>
                <ul className="set-tips">
                  <li>Drag a window to the top edge to maximise it, or to the left/right edge to snap it.</li>
                  <li>Right-click an empty part of the desktop for wallpaper and shortcut actions.</li>
                  <li>Right-click any dock icon to pin, unpin or reorder it.</li>
                  <li>Open the workspace overview from the top-left grid button or Ctrl + Alt + ↑.</li>
                </ul>
              </div>

              <div className="set-card">
                <h3>Keyboard shortcuts</h3>
                <p className="set-card-note">
                  The demo desktop works from the keyboard. These shortcuts are active once the welcome card is closed and
                  the desktop is unlocked. The full guide also lives in the simulated Browser at astra://guide.
                </p>
                <dl className="set-shortcuts">
                  {KEYBOARD_SHORTCUTS.map(([keys, action]) => (
                    <div key={keys} className="set-shortcut">
                      <dt>
                        <kbd className="kbd">{keys}</kbd>
                      </dt>
                      <dd>{action}</dd>
                    </div>
                  ))}
                </dl>
                <div>
                  <button
                    type="button"
                    className="btn-soft btn-sm"
                    onClick={() => launchApp('browser', { url: 'astra://guide' })}
                  >
                    <Globe2 size={14} aria-hidden="true" /> Open the full guide in Browser
                  </button>
                </div>
              </div>
            </div>
          )}

          {section === 'language' && (
            <div className="set-section">
              <SectionHead icon={Languages} title="Language & clock" blurb="English and Hindi are the two interface languages planned for Astra OS." />

              <div className="set-card">
                <h3>Interface language</h3>
                <div className="set-lang-grid" role="group" aria-label="Interface language">
                  {(
                    [
                      { id: 'en', native: 'English', sub: 'English', sample: 'A calmer computer for learning.' },
                      { id: 'hi', native: 'हिन्दी', sub: 'Hindi', sample: 'सीखने के लिए एक शांत कंप्यूटर।' },
                    ] as Array<{ id: Locale; native: string; sub: string; sample: string }>
                  ).map((lang) => {
                    const active = settings.locale === lang.id;
                    return (
                      <button
                        key={lang.id}
                        type="button"
                        className={cx('set-lang-card', active && 'is-active')}
                        onClick={() => settings.setSetting('locale', lang.id)}
                        aria-pressed={active}
                      >
                        <span className="set-lang-badge">{lang.id === 'en' ? 'EN' : 'हि'}</span>
                        <span className="set-lang-text">
                          <strong>{lang.native} <em>{lang.sub}</em></strong>
                          <span>{lang.sample}</span>
                        </span>
                        {active && <Check size={16} className="set-check" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
                <p className="set-card-note set-inline-note">
                  <Globe2 size={13} aria-hidden="true" /> Shell labels, lock screen and the clock switch language now. App
                  content and lessons remain English-first in this early demo; Hindi coverage will grow milestone by milestone.
                </p>
              </div>

              <div className="set-card">
                <Row title="Use 24-hour clock" description="For example 18:42 instead of 6:42 pm.">
                  <Switch checked={settings.clock24} onChange={(next) => settings.setSetting('clock24', next)} label="Use 24-hour clock" />
                </Row>
                <Row title="Show seconds in the panel" description="Adds seconds to the clock in the top panel.">
                  <Switch checked={settings.showSeconds} onChange={(next) => settings.setSetting('showSeconds', next)} label="Show seconds" />
                </Row>
                <div className="set-clock-preview" aria-live="polite">
                  <Clock3 size={18} aria-hidden="true" />
                  <div>
                    <strong>{clockPreview}</strong>
                    <span>{datePreview}</span>
                  </div>
                  <em>Live preview · {locale === 'hi' ? 'भारतीय समय' : 'your local time'}</em>
                </div>
              </div>
            </div>
          )}

          {section === 'accessibility' && (
            <div className="set-section">
              <SectionHead icon={Accessibility} title="Accessibility" blurb="Calm defaults with clear focus, readable contrast and motion you control." />

              {prefersReduced && (
                <div className="set-notice" role="status">
                  <Waves size={15} aria-hidden="true" /> Your device requests reduced motion, so animations are already calmed
                  even if the switch below is off.
                </div>
              )}

              <div className="set-card">
                <Row title="Reduce motion" description="Turns off wallpaper petals, aurora drift and most transitions inside the desktop.">
                  <Switch checked={settings.reduceMotion} onChange={(next) => settings.setSetting('reduceMotion', next)} label="Reduce motion" />
                </Row>
                <Row title="High contrast" description="Strengthens panel borders, focus rings and surface opacity for clearer separation.">
                  <Switch checked={settings.highContrast} onChange={(next) => settings.setSetting('highContrast', next)} label="High contrast" />
                </Row>
                <Row title="Larger dock targets" description="Uses the largest dock icons to make pointer and touch targets easier to hit.">
                  <Switch
                    checked={settings.dockSize === 'lg'}
                    onChange={(next) => settings.setSetting('dockSize', next ? 'lg' : 'md')}
                    label="Larger dock targets"
                  />
                </Row>
              </div>

              <div className="set-card">
                <h3>Keyboard &amp; screen readers</h3>
                <ul className="set-tips">
                  <li>Every panel, dialog and window control can be reached with Tab and activated with Enter or Space.</li>
                  <li>Press Escape to close menus and popovers; focus returns to where you were.</li>
                  <li>The launcher is a searchable list: type to filter, use arrow keys and press Enter to open.</li>
                  <li>Decorative wallpaper, icons and glow effects are hidden from assistive technology.</li>
                  <li>Status changes such as saving a note or installing a demo app are announced politely.</li>
                </ul>
              </div>

              <div className="set-card set-card-row">
                <div className="set-contrast-sample">
                  <Contrast size={18} aria-hidden="true" />
                  <div>
                    <strong>Contrast preview</strong>
                    <span>Body text uses at least 4.5:1 against panels in both themes. High contrast goes further.</span>
                  </div>
                </div>
                <button type="button" className="btn-soft btn-sm" onClick={() => settings.setSetting('highContrast', !settings.highContrast)}>
                  {settings.highContrast ? 'Turn off high contrast' : 'Turn on high contrast'}
                </button>
              </div>
            </div>
          )}

          {section === 'privacy' && (
            <div className="set-section">
              <SectionHead icon={ShieldCheck} title="Privacy & data" blurb="This demo has no server, no account and no analytics. Everything stays in this browser." />

              {storageWarning && (
                <div className="set-notice is-warning" role="status">
                  <Database size={15} aria-hidden="true" /> {storageWarning}
                </div>
              )}

              <div className="set-card">
                <h3>What is stored on this device</h3>
                <div className="set-data-grid">
                  <div className="set-data-item">
                    <strong>{nodeCount}</strong>
                    <span>virtual files &amp; folders (IndexedDB)</span>
                  </div>
                  <div className="set-data-item">
                    <strong>{completedLessons}/6</strong>
                    <span>lessons passed (localStorage)</span>
                  </div>
                  <div className="set-data-item">
                    <strong>{installedApps}</strong>
                    <span>simulated installs in Software</span>
                  </div>
                  <div className="set-data-item">
                    <strong>{formatBytes(Object.values(useFilesStore.getState().nodes).reduce((sum, node) => sum + (node.kind === 'file' ? node.size : 0), 0))}</strong>
                    <span>virtual file content size</span>
                  </div>
                </div>
                <p className="set-card-note">
                  Preferences, open windows, dock layout, planner tasks, notifications, learning progress and simulated installs
                  use <code>localStorage</code> under <code>astra-*</code> keys. Virtual files use the IndexedDB database{' '}
                  <code>astra-os-vfs</code>. No demo data is sent anywhere.
                </p>
              </div>

              <div className="set-card">
                <Row
                  title="Offline study helper (opt-in)"
                  description="The Assistant app is scripted and works offline. It is off by default; enabling it does not connect to any AI service."
                >
                  <Switch
                    checked={settings.assistantEnabled}
                    onChange={(next) => {
                      settings.setSetting('assistantEnabled', next);
                      toast(next ? 'Offline helper enabled' : 'Offline helper disabled', 'info', next ? 'Open Assistant from the launcher.' : 'The Assistant app will ask for opt-in again.');
                    }}
                    label="Offline study helper"
                  />
                </Row>
              </div>

              <div className="set-card">
                <h3>Reset data</h3>
                <div className="set-reset-list">
                  <div className="set-reset-row">
                    <div>
                      <strong>Reset virtual files</strong>
                      <span>Restore the original sample folders, notes, artwork and Trash.</span>
                    </div>
                    <button type="button" className="btn-soft btn-sm" onClick={() => setResetKind('files')}>
                      <Trash2 size={14} aria-hidden="true" /> Reset files
                    </button>
                  </div>
                  <div className="set-reset-row">
                    <div>
                      <strong>Reset preferences</strong>
                      <span>Settings, dock layout and notifications return to defaults. Files stay.</span>
                    </div>
                    <button type="button" className="btn-soft btn-sm" onClick={() => setResetKind('preferences')}>
                      <RotateCcw size={14} aria-hidden="true" /> Reset preferences
                    </button>
                  </div>
                  <div className="set-reset-row is-danger">
                    <div>
                      <strong>Reset everything</strong>
                      <span>Wipe all demo data in this browser: files, preferences, progress, tasks and installs.</span>
                    </div>
                    <button type="button" className="btn-soft btn-sm btn-danger" onClick={() => setResetKind('everything')}>
                      <Trash2 size={14} aria-hidden="true" /> Reset everything
                    </button>
                  </div>
                </div>
                <p className="set-card-note">
                  Resetting only affects this demo’s browser storage. It never touches real files on your computer.
                </p>
              </div>
            </div>
          )}

          {section === 'about' && (
            <div className="set-section">
              <SectionHead icon={Info} title="About this demo" blurb="An honest look at what you are using." />

              <div className="set-about-hero">
                <span className="set-about-mark">
                  <BrandMark size={46} />
                </span>
                <div>
                  <h3>Astra OS — Web Demo 2.0</h3>
                  <p>{BRAND.subline}</p>
                  <div className="set-about-chips">
                    <span className="chip">{BRAND.status}</span>
                    <span className="chip">No ISO yet</span>
                    <span className="chip">Browser simulation</span>
                  </div>
                </div>
              </div>

              <div className="set-card">
                <h3>What is real here</h3>
                <ul className="set-tips">
                  <li>A working window manager with drag, resize, snap, three workspaces, launcher and app switcher.</li>
                  <li>A virtual filesystem stored in your browser with import/export, Trash and file previews.</li>
                  <li>Offline lessons and quizzes, Markdown notes, a planner and a safe allowlisted terminal.</li>
                  <li>Accessible controls, English/Hindi shell labels and preferences that persist locally.</li>
                </ul>
              </div>

              <div className="set-card">
                <h3>What is simulated</h3>
                <ul className="set-tips">
                  <li>No Linux kernel, Debian packages, real device settings or real network controls are involved.</li>
                  <li>Software installs, Wi-Fi, Bluetooth, brightness and volume only change demo state.</li>
                  <li>The Assistant is a scripted offline helper, not a live AI model.</li>
                  <li>{BRAND.statusDetail}</li>
                </ul>
              </div>

              <div className="set-card">
                <p className="set-card-note">{BRAND.independence}</p>
                <div className="set-about-links">
                  <a className="btn-soft btn-sm" href="/about" target="_blank" rel="noopener noreferrer">
                    Project page <ExternalLink size={13} aria-hidden="true" />
                  </a>
                  <a className="btn-soft btn-sm" href="/roadmap" target="_blank" rel="noopener noreferrer">
                    Roadmap <ExternalLink size={13} aria-hidden="true" />
                  </a>
                  <a className="btn-soft btn-sm" href="/contribute" target="_blank" rel="noopener noreferrer">
                    Contribute <ExternalLink size={13} aria-hidden="true" />
                  </a>
                  <a className="btn-soft btn-sm" href={BRAND.github} target="_blank" rel="noopener noreferrer nofollow">
                    <Github size={14} aria-hidden="true" /> GitHub <ExternalLink size={13} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>

      </div>
      <ConfirmDialog
        open={resetKind !== null}
        title={resetKind ? resetCopy[resetKind].title : ''}
        body={resetKind ? resetCopy[resetKind].body : ''}
        confirmLabel={resetKind ? resetCopy[resetKind].confirm : 'Confirm'}
        danger={resetKind === 'everything' || resetKind === 'files'}
        onConfirm={() => void confirmReset()}
        onClose={() => setResetKind(null)}
      />
    </div>
  );
}
