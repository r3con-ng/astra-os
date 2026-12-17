import { useEffect, useRef } from 'react';
import { FolderOpen, GraduationCap, MousePointer2, ShieldCheck, X } from 'lucide-react';
import { BrandMark } from '../../components/Brand';
import { useSettingsStore } from '../../core/settingsStore';
import { useWindowStore } from '../../core/windowStore';

export function WelcomeCard() {
  const setSetting = useSettingsStore((s) => s.setSetting);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const dismiss = () => setSetting('welcomeDismissed', true);

  const openGuide = () => {
    dismiss();
    useWindowStore.getState().openApp('files', { payload: { path: '/home/student/Documents' } });
  };

  useEffect(() => {
    buttonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSetting('welcomeDismissed', true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setSetting]);

  return (
    <div className="welcome-backdrop">
      <section
        className="welcome-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
        aria-describedby="welcome-desc"
      >
        <button type="button" className="welcome-close icon-btn" onClick={dismiss} aria-label="Close welcome">
          <X size={17} />
        </button>
        <div className="welcome-mark">
          <BrandMark size={50} />
        </div>
        <span className="welcome-badge">
          <ShieldCheck size={13} aria-hidden="true" /> Browser simulation
        </span>
        <h2 id="welcome-title">Welcome to Astra</h2>
        <p id="welcome-desc" className="welcome-desc">
          A first look at the desktop we are designing for students — calm, offline-ready and built in the
          open. Everything here runs locally in your browser.
        </p>

        <ul className="welcome-points">
          <li>
            <span className="welcome-point-icon">
              <MousePointer2 size={17} aria-hidden="true" />
            </span>
            <span>
              <strong>Find your way around</strong>
              Use the dock, the Astra menu or double-click a desktop icon. Right-click the desktop for quick
              actions.
            </span>
          </li>
          <li>
            <span className="welcome-point-icon">
              <FolderOpen size={17} aria-hidden="true" />
            </span>
            <span>
              <strong>Your demo workspace is local</strong>
              Files, notes and preferences live in this browser only and can be reset from Settings → Privacy.
            </span>
          </li>
          <li>
            <span className="welcome-point-icon">
              <GraduationCap size={17} aria-hidden="true" />
            </span>
            <span>
              <strong>Start with the Education app</strong>
              Short Python and Linux lessons work offline. The Terminal is a safe, allowlisted sandbox.
            </span>
          </li>
        </ul>

        <div className="welcome-actions">
          <button ref={buttonRef} type="button" className="btn btn-primary" onClick={openGuide}>
            <FolderOpen size={16} aria-hidden="true" />
            Open the welcome note
          </button>
          <button type="button" className="btn btn-ghost" onClick={dismiss}>
            Explore the desktop
          </button>
        </div>

        <p className="welcome-foot">No kernel, real packages or device settings are involved in this concept.</p>
      </section>
    </div>
  );
}
