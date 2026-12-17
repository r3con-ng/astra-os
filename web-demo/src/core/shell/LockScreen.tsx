import { useEffect, useRef, useState } from 'react';
import { ChevronRight, ShieldCheck } from 'lucide-react';
import { BrandMark } from '../../components/Brand';
import { Wallpaper } from '../../components/Wallpaper';
import { formatClock, formatFullDate } from '../../core/format';
import { useNow } from '../../core/hooks';
import { useI18n } from '../../core/i18n';
import { useSettingsStore } from '../../core/settingsStore';

interface LockScreenProps {
  onUnlock: () => void;
}

export function LockScreen({ onUnlock }: LockScreenProps) {
  const { t, locale } = useI18n();
  const now = useNow(1000);
  const clock24 = useSettingsStore((s) => s.clock24);
  const [leaving, setLeaving] = useState(false);
  const triggered = useRef(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    buttonRef.current?.focus();
  }, []);

  const triggerUnlock = () => {
    if (triggered.current) return;
    triggered.current = true;
    setLeaving(true);
    window.setTimeout(() => onUnlock(), 220);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        triggerUnlock();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className={`lock-screen ${leaving ? 'is-leaving' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Astra OS lock screen"
      data-testid="lock-screen"
      onClick={triggerUnlock}
    >
      <div className="lock-bg">
        <Wallpaper variant="dusk" animated />
      </div>
      <div className="lock-scrim" aria-hidden="true" />
      <div className="lock-grain" aria-hidden="true" />

      <div className="lock-top">
        <span className="lock-brand">
          <BrandMark size={22} />
          <span>Astra OS</span>
        </span>
        <span className="lock-status">Phase 1A · Concept preview</span>
      </div>

      <div className="lock-main">
        <BrandMark size={58} className="lock-mark" />
        <div className="lock-time" aria-hidden="true">
          {formatClock(now, locale, { hour24: clock24 })}
        </div>
        <div className="lock-date">{formatFullDate(now, locale)}</div>

        <div className="lock-user">
          <span className="lock-avatar" aria-hidden="true">
            S
          </span>
          <span>{t('lock.welcome')}</span>
        </div>

        <button
          ref={buttonRef}
          type="button"
          className="lock-unlock"
          onClick={(event) => {
            event.stopPropagation();
            triggerUnlock();
          }}
        >
          <span>{t('lock.unlock')}</span>
          <kbd className="kbd">Enter</kbd>
          <ChevronRight size={15} aria-hidden="true" />
        </button>
        <p className="lock-hint">{t('lock.hint')}</p>
      </div>

      <div className="lock-foot">
        <ShieldCheck size={15} aria-hidden="true" />
        <span>{t('lock.demo')}</span>
      </div>
    </div>
  );
}
