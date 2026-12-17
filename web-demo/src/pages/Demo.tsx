import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Desktop } from '../core/shell/Desktop';
import { useSettingsStore } from '../core/settingsStore';

/**
 * Standalone full-viewport demo route. The desktop renders its own wallpaper,
 * panel, dock, windows and lock screen; a small exit chip returns to the site.
 */
export default function Demo() {
  const locale = useSettingsStore((s) => s.locale);

  useEffect(() => {
    const previous = document.documentElement.lang;
    document.documentElement.lang = locale === 'hi' ? 'hi' : 'en';
    return () => {
      document.documentElement.lang = previous;
    };
  }, [locale]);

  return (
    <main className="demo-route">
      <Desktop />
      <Link to="/" className="demo-exit" title="Leave the demo and return to the Astra OS website">
        <ArrowLeft size={14} aria-hidden="true" />
        <span>Back to site</span>
      </Link>
    </main>
  );
}
