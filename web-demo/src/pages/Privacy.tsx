import { Database, Eye, HardDrive, Lock, ShieldCheck, Trash2 } from 'lucide-react';
import { BRAND } from '../config/branding';

const STORES = [
  {
    name: 'IndexedDB · astra-os-vfs',
    what: 'Your virtual files: notes, folders, imported text or images, artworks you keep and items in Trash.',
    why: 'So Files, Notes, Media, Terminal and Education can work together without a server.',
  },
  {
    name: 'localStorage · preferences',
    what: 'Theme, accent, wallpaper, dock size, language, motion, privacy switches, dock pins, window positions, planner tasks, simulated installs and lesson progress.',
    why: 'So the demo remembers how you left it when you come back in the same browser.',
  },
];

const NOT_DONE = [
  'No analytics, advertising pixels, fingerprinting or session recording.',
  'No account, email address or phone number is requested.',
  'No question typed into the optional Assistant is sent anywhere.',
  'No access to your real files, clipboard history, camera, microphone or device settings.',
];

export default function Privacy() {
  return (
    <div className="page">
      <header className="page-hero">
        <span className="eyebrow">
          <ShieldCheck size={13} aria-hidden="true" /> Privacy &amp; local data
        </span>
        <h1>
          Everything in this demo <span className="hero-gradient">stays in your browser.</span>
        </h1>
        <p>
          The Astra OS web demo is a static front end with no backend of its own. It does not have an account system,
          analytics or server-side storage. What you create lives in this browser profile on this device — and you can
          erase it at any time.
        </p>
      </header>

      <section className="page-section" aria-labelledby="stored-heading">
        <div className="page-section-head">
          <span className="eyebrow">What is stored</span>
          <h2 id="stored-heading">Local browser storage only</h2>
          <p>
            The demo uses two standard browser storage areas so that the desktop can function like a real one. Both are
            scoped to this site&apos;s origin in this browser.
          </p>
        </div>
        <div className="page-grid-2">
          {STORES.map((store) => (
            <article key={store.name} className="page-card">
              <div className="page-card-top">
                <span className="page-card-icon">
                  {store.name.includes('IndexedDB') ? (
                    <HardDrive size={19} aria-hidden="true" />
                  ) : (
                    <Database size={19} aria-hidden="true" />
                  )}
                </span>
              </div>
              <h3>{store.name}</h3>
              <p>{store.what}</p>
              <p className="page-card-note">{store.why}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="page-section page-two-col" aria-labelledby="never-heading">
        <div>
          <div className="page-section-head">
            <span className="eyebrow">What never happens</span>
            <h2 id="never-heading">No tracking, no accounts</h2>
          </div>
          <div className="page-card">
            <ul className="page-list page-list--check">
              {NOT_DONE.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
        <div>
          <div className="page-section-head">
            <span className="eyebrow">Your control</span>
            <h2>Erase it whenever you like</h2>
          </div>
          <div className="page-card">
            <ul className="page-list">
              <li>
                <Lock size={15} aria-hidden="true" /> <strong>Reset preferences</strong> restores appearance, dock and
                assistant switches.
              </li>
              <li>
                <Trash2 size={15} aria-hidden="true" /> <strong>Reset files</strong> deletes the virtual filesystem
                database and reseeds the sample workspace.
              </li>
              <li>
                <Eye size={15} aria-hidden="true" /> <strong>Reset everything</strong> clears all Astra local storage
                and reloads the desktop.
              </li>
              <li>
                You can also clear site data for this origin from your browser&apos;s settings; that removes every
                trace of the demo.
              </li>
            </ul>
            <p className="page-card-note">
              These controls are inside the demo: open Settings → Privacy &amp; data after unlocking the desktop.
            </p>
          </div>
        </div>
      </section>

      <section className="page-section">
        <div className="page-callout">
          <p>
            <strong>External links.</strong> Links to GitHub open in a new tab with <code>noopener noreferrer</code>.
            Third-party sites have their own privacy policies. The Browser app never embeds remote pages in frames; it
            only shows a confirmation card with a normal external link. {BRAND.demoDisclaimer}
          </p>
        </div>
      </section>
    </div>
  );
}
