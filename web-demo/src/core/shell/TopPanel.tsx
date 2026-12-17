import { Bell, BatteryMedium, LayoutGrid, Volume2, VolumeX, Wifi, WifiOff } from 'lucide-react';
import { BrandMark } from '../../components/Brand';
import { APP_MANIFEST_MAP } from '../../config/appRegistry';
import { formatClock, formatLongDate } from '../../core/format';
import { useNow } from '../../core/hooks';
import { useI18n } from '../../core/i18n';
import { useNotificationStore } from '../../core/notificationStore';
import { useSettingsStore } from '../../core/settingsStore';
import { useUiStore } from '../../core/uiStore';
import { useWindowStore } from '../../core/windowStore';

export function TopPanel() {
  const { t, locale } = useI18n();
  const now = useNow(1000);
  const panel = useUiStore((s) => s.panel);
  const togglePanel = useUiStore((s) => s.togglePanel);
  const focused = useWindowStore((s) => s.windows.find((w) => w.id === s.focusedId) ?? null);
  const unread = useNotificationStore((s) => s.items.filter((item) => !item.read).length);

  const wifi = useSettingsStore((s) => s.wifi);
  const bluetooth = useSettingsStore((s) => s.bluetooth);
  const volume = useSettingsStore((s) => s.volume);
  const clock24 = useSettingsStore((s) => s.clock24);
  const showSeconds = useSettingsStore((s) => s.showSeconds);

  const focusedManifest = focused ? APP_MANIFEST_MAP[focused.appId] : null;

  return (
    <header className="top-panel" aria-label="Desktop panel">
      <div className="top-left">
        <button
          type="button"
          className={`top-btn top-astra ${panel === 'launcher' ? 'is-active' : ''}`}
          onClick={() => togglePanel('launcher')}
          aria-haspopup="dialog"
          aria-expanded={panel === 'launcher'}
          aria-label={t('panel.astra')}
        >
          <BrandMark size={18} />
          <span className="top-astra-text">Astra</span>
        </button>
        <button
          type="button"
          className={`top-btn top-icon-btn ${panel === 'overview' ? 'is-active' : ''}`}
          onClick={() => togglePanel('overview')}
          aria-label={t('panel.activities')}
          title={t('panel.activities')}
        >
          <LayoutGrid size={15} aria-hidden="true" />
          <span className="top-btn-label">{t('panel.activities')}</span>
        </button>
        {focusedManifest && focused && (
          <span className="top-active" aria-live="polite">
            <span className="top-active-dot" style={{ background: focusedManifest.gradient[0] }} aria-hidden="true" />
            <span className="top-active-text">{locale === 'hi' ? focusedManifest.nameHi : focusedManifest.name}</span>
          </span>
        )}
      </div>

      <button
        type="button"
        className={`top-clock ${panel === 'calendar' ? 'is-active' : ''}`}
        onClick={() => togglePanel('calendar')}
        aria-haspopup="dialog"
        aria-expanded={panel === 'calendar'}
        aria-label={`${formatLongDate(now, locale)} ${formatClock(now, locale, { hour24: clock24, seconds: false })} — ${t('panel.calendar')}`}
      >
        <span className="top-clock-date">{formatLongDate(now, locale)}</span>
        <span className="top-clock-dot" aria-hidden="true">
          ·
        </span>
        <span className="top-clock-time">{formatClock(now, locale, { hour24: clock24, seconds: showSeconds })}</span>
      </button>

      <div className="top-right">
        <span className="top-sim" title={t('panel.sim')}>
          <span className="top-sim-dot" aria-hidden="true" />
          <span className="top-sim-text">{t('panel.sim')}</span>
        </span>
        <button
          type="button"
          className={`top-btn top-status ${panel === 'quick' ? 'is-active' : ''}`}
          onClick={() => togglePanel('quick')}
          aria-haspopup="dialog"
          aria-expanded={panel === 'quick'}
          aria-label={`${t('panel.quick')}, battery 87%, Wi-Fi ${wifi ? 'on' : 'off'}${bluetooth ? ', Bluetooth on' : ''}`}
          title={t('panel.quick')}
        >
          {wifi ? <Wifi size={15} aria-hidden="true" /> : <WifiOff size={15} aria-hidden="true" />}
          {volume === 0 ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
          <span className="top-battery">
            <BatteryMedium size={17} aria-hidden="true" />
            <span className="top-battery-text">87%</span>
          </span>
        </button>
        <button
          type="button"
          className={`top-btn top-icon-btn top-bell ${panel === 'notifications' ? 'is-active' : ''}`}
          onClick={() => togglePanel('notifications')}
          aria-haspopup="dialog"
          aria-expanded={panel === 'notifications'}
          aria-label={unread > 0 ? `${unread} unread — ${t('panel.notifications')}` : t('panel.notifications')}
          title={t('panel.notifications')}
        >
          <Bell size={15} aria-hidden="true" />
          {unread > 0 && <span className="top-badge" aria-hidden="true">{unread > 9 ? '9+' : unread}</span>}
        </button>
      </div>
    </header>
  );
}
