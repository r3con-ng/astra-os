import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  Bluetooth,
  Check,
  Maximize2,
  Minimize2,
  MoonStar,
  Settings2,
  Sun,
  Volume2,
  Waves,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { ACCENTS, WALLPAPER_LIST, type AccentId } from '../../config/wallpapers';
import { useI18n } from '../../core/i18n';
import { useSettingsStore } from '../../core/settingsStore';
import { useUiStore } from '../../core/uiStore';
import { launchApp } from '../../core/windowStore';

function ToggleTile({
  on,
  label,
  icon,
  onClick,
}: {
  on: boolean;
  label: string;
  icon: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`qs-tile ${on ? 'is-on' : ''}`}
      onClick={onClick}
      aria-pressed={on}
    >
      <span className="qs-tile-icon">{icon}</span>
      <span className="qs-tile-label">{label}</span>
      <span className="qs-tile-state">{on ? 'On' : 'Off'}</span>
    </button>
  );
}

export function QuickSettings() {
  const { t } = useI18n();
  const closePanel = useUiStore((s) => s.closePanel);
  const pushToast = useUiStore((s) => s.pushToast);
  const settings = useSettingsStore();
  const [fullscreen, setFullscreen] = useState(() => Boolean(document.fullscreenElement));

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        setFullscreen(false);
      } else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
        setFullscreen(true);
      } else {
        pushToast({ title: 'Fullscreen is not available here', tone: 'warning' });
      }
    } catch {
      pushToast({
        title: 'Fullscreen was blocked',
        body: 'Your browser did not allow fullscreen. You can still use the demo in this tab.',
        tone: 'warning',
      });
    }
  };

  const openSettings = () => {
    launchApp('settings');
    closePanel();
  };

  return (
    <section className="popover quick-pop" role="dialog" aria-label={t('quick.title')}>
      <div className="pop-head">
        <h2>{t('quick.title')}</h2>
        <span className="pop-note">{t('panel.sim')}</span>
      </div>

      <div className="qs-grid">
        <ToggleTile
          on={settings.wifi}
          label={t('quick.wifi')}
          icon={settings.wifi ? <Wifi size={17} /> : <WifiOff size={17} />}
          onClick={() => settings.setSetting('wifi', !settings.wifi)}
        />
        <ToggleTile
          on={settings.bluetooth}
          label={t('quick.bluetooth')}
          icon={<Bluetooth size={17} />}
          onClick={() => settings.setSetting('bluetooth', !settings.bluetooth)}
        />
        <ToggleTile
          on={settings.nightLight}
          label={t('quick.nightLight')}
          icon={<MoonStar size={17} />}
          onClick={() => settings.setSetting('nightLight', !settings.nightLight)}
        />
        <ToggleTile
          on={settings.reduceMotion}
          label={t('quick.motion')}
          icon={<Waves size={17} />}
          onClick={() => settings.setSetting('reduceMotion', !settings.reduceMotion)}
        />
      </div>

      <div className="qs-slider-row">
        <Sun size={16} aria-hidden="true" />
        <label className="sr-only" htmlFor="qs-brightness">
          {t('quick.brightness')}
        </label>
        <input
          id="qs-brightness"
          type="range"
          min={50}
          max={100}
          value={settings.brightness}
          onChange={(e) => settings.setSetting('brightness', Number(e.target.value))}
        />
        <span className="qs-slider-value">{settings.brightness}%</span>
      </div>
      <div className="qs-slider-row">
        <Volume2 size={16} aria-hidden="true" />
        <label className="sr-only" htmlFor="qs-volume">
          {t('quick.volume')}
        </label>
        <input
          id="qs-volume"
          type="range"
          min={0}
          max={100}
          value={settings.volume}
          onChange={(e) => settings.setSetting('volume', Number(e.target.value))}
        />
        <span className="qs-slider-value">{settings.volume}%</span>
      </div>

      <div className="qs-section-label">{t('quick.editWallpaper')}</div>
      <div className="qs-wallpapers" role="group" aria-label={t('quick.editWallpaper')}>
        {WALLPAPER_LIST.map((wp) => (
          <button
            key={wp.id}
            type="button"
            className={`qs-wall ${settings.wallpaper === wp.id ? 'is-active' : ''}`}
            style={{
              background: `linear-gradient(180deg, ${wp.palette.skyTop} 0%, ${wp.palette.skyMid} 42%, ${wp.palette.skyLow} 72%, ${wp.palette.horizon} 100%)`,
            }}
            onClick={() => settings.setSetting('wallpaper', wp.id)}
            aria-label={`Wallpaper: ${wp.name}`}
            aria-pressed={settings.wallpaper === wp.id}
            title={wp.name}
          >
            {settings.wallpaper === wp.id && <Check size={14} aria-hidden="true" />}
          </button>
        ))}
        <div className="qs-theme-toggle" role="group" aria-label="Theme">
          <button
            type="button"
            className={settings.theme === 'dark' ? 'is-active' : ''}
            onClick={() => settings.setSetting('theme', 'dark')}
            aria-pressed={settings.theme === 'dark'}
          >
            Dark
          </button>
          <button
            type="button"
            className={settings.theme === 'light' ? 'is-active' : ''}
            onClick={() => settings.setSetting('theme', 'light')}
            aria-pressed={settings.theme === 'light'}
          >
            Light
          </button>
        </div>
      </div>

      <div className="qs-accents" role="group" aria-label="Accent colour">
        {(Object.keys(ACCENTS) as AccentId[]).map((key) => (
          <button
            key={key}
            type="button"
            className={`qs-accent ${settings.accent === key ? 'is-active' : ''}`}
            style={{ background: ACCENTS[key].color }}
            onClick={() => settings.setSetting('accent', key)}
            aria-label={`Accent: ${ACCENTS[key].name}`}
            aria-pressed={settings.accent === key}
            title={ACCENTS[key].name}
          />
        ))}
      </div>

      <p className="qs-note">{t('quick.simNote')}</p>

      <div className="qs-foot">
        <button type="button" className="btn-soft" onClick={openSettings}>
          <Settings2 size={15} aria-hidden="true" />
          {t('quick.openSettings')}
        </button>
        <button type="button" className="btn-soft" onClick={toggleFullscreen}>
          {fullscreen ? <Minimize2 size={15} aria-hidden="true" /> : <Maximize2 size={15} aria-hidden="true" />}
          {fullscreen ? 'Exit fullscreen' : t('panel.immersive')}
        </button>
      </div>
    </section>
  );
}
