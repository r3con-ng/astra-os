import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CircleAlert,
  Compass,
  ExternalLink,
  FileText,
  Github,
  Globe2,
  Home,
  Info,
  LockKeyhole,
  Map,
  ShieldCheck,
} from 'lucide-react';
import { BRAND, PRINCIPLES, ROADMAP } from '../../config/branding';
import { useFilesStore } from '../../core/filesStore';
import { formatBytes } from '../../core/format';
import { renderMarkdown } from '../../core/markdown';
import { compactHome, normalizePath } from '../../core/paths';
import { findByPath } from '../../core/vfsUtils';
import { launchApp } from '../../core/windowStore';
import type { AppProps } from '../../types';

const HOME_URL = 'astra://home';

const BOOKMARKS: Array<{ url: string; label: string }> = [
  { url: 'astra://home', label: 'Start' },
  { url: 'astra://project', label: 'Project' },
  { url: 'astra://roadmap', label: 'Roadmap' },
  { url: 'astra://status', label: 'Status' },
  { url: 'astra://guide', label: 'Desktop guide' },
  { url: 'astra://privacy', label: 'Privacy' },
];

const EXTERNAL_LINKS: Array<{ url: string; label: string; note: string }> = [
  { url: BRAND.github, label: 'Astra OS on GitHub', note: 'Source, notes and issue tracker' },
  { url: BRAND.githubIssues, label: 'Project issues', note: 'Ideas and bug reports' },
  { url: 'https://www.debian.org/', label: 'Debian', note: 'Planned distribution base' },
  { url: 'https://kde.org/plasma-desktop/', label: 'KDE Plasma', note: 'Planned desktop environment' },
  { url: 'https://docs.python.org/3/tutorial/', label: 'Python tutorial', note: 'Official learning docs' },
];

function normalizeUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  if (/^astra:\/\//i.test(value)) {
    const rest = value.slice('astra://'.length).replace(/\/+$/, '');
    if (!rest) return 'astra://home';
    const [first, ...others] = rest.split('/');
    const page = first.toLowerCase();
    // Internal pages are case-insensitive, but virtual file paths are not:
    // keep the path exactly as typed so /home/student/Documents resolves.
    if (page === 'file') {
      const path = others.join('/').replace(/\/{2,}/g, '/');
      return path ? `astra://file/${path}` : 'astra://file';
    }
    return `astra://${page}`;
  }
  if (/^https?:\/\//i.test(value)) return value;
  if (/^[\w-]+(\.[\w-]+)+(\/[^\s]*)?$/.test(value)) return `https://${value}`;
  return null;
}

function prettyUrl(url: string): string {
  if (url.startsWith('astra://')) return url;
  return url;
}

type Resolved =
  | { kind: 'internal'; page: string; arg?: string }
  | { kind: 'external'; url: string; host: string }
  | { kind: 'invalid' };

function resolveUrl(url: string): Resolved {
  if (url.startsWith('astra://')) {
    const rest = url.slice('astra://'.length);
    const [first, ...others] = rest.split('/');
    const page = (first || 'home').toLowerCase();
    if (page === 'file') return { kind: 'internal', page: 'file', arg: `/${others.join('/')}` };
    return { kind: 'internal', page };
  }
  if (/^https?:\/\//i.test(url)) {
    try {
      const parsed = new URL(url);
      return { kind: 'external', url, host: parsed.hostname };
    } catch {
      return { kind: 'invalid' };
    }
  }
  return { kind: 'invalid' };
}

function InternalLink({ url, onNavigate, children }: { url: string; onNavigate: (url: string) => void; children: ReactNode }) {
  return (
    <button type="button" className="browser-inline-link" onClick={() => onNavigate(url)}>
      {children}
    </button>
  );
}

function ExternalAnchor({ url, children, className = 'browser-link' }: { url: string; children: ReactNode; className?: string }) {
  return (
    <a className={className} href={url} target="_blank" rel="noopener noreferrer nofollow">
      {children} <ExternalLink size={12} aria-hidden="true" />
    </a>
  );
}

function HomePage({ onNavigate }: { onNavigate: (url: string) => void }) {
  return (
    <div className="browser-page browser-home">
      <section className="browser-hero">
        <span className="eyebrow">
          <Compass size={13} aria-hidden="true" /> Astra Browser · internal start page
        </span>
        <h1>Where would you like to go?</h1>
        <p>
          This browser is a curated window into the Astra OS concept. Internal pages live inside the demo; external
          links always open in a real browser tab after you confirm.
        </p>
      </section>

      <section className="browser-section" aria-label="Internal pages">
        <h2>Inside this demo</h2>
        <div className="browser-cards">
          <button type="button" className="browser-card" onClick={() => onNavigate('astra://project')}>
            <span className="browser-card-icon is-lilac"><Info size={18} aria-hidden="true" /></span>
            <strong>The Astra project</strong>
            <span>What Astra OS is, what it is built on, and what it is not.</span>
          </button>
          <button type="button" className="browser-card" onClick={() => onNavigate('astra://roadmap')}>
            <span className="browser-card-icon is-mint"><Map size={18} aria-hidden="true" /></span>
            <strong>Roadmap</strong>
            <span>Honest milestones from Phase 0 to a future v1.0.</span>
          </button>
          <button type="button" className="browser-card" onClick={() => onNavigate('astra://status')}>
            <span className="browser-card-icon is-coral"><CheckCircle2 size={18} aria-hidden="true" /></span>
            <strong>Project status</strong>
            <span>Phase 1A infrastructure alpha — no bootable ISO yet.</span>
          </button>
          <button type="button" className="browser-card" onClick={() => onNavigate('astra://guide')}>
            <span className="browser-card-icon is-sky"><BookOpen size={18} aria-hidden="true" /></span>
            <strong>Desktop guide</strong>
            <span>Shortcuts and tips for getting around the demo desktop.</span>
          </button>
          <button type="button" className="browser-card" onClick={() => onNavigate('astra://privacy')}>
            <span className="browser-card-icon is-amber"><ShieldCheck size={18} aria-hidden="true" /></span>
            <strong>Privacy &amp; local data</strong>
            <span>Everything you create here stays in this browser.</span>
          </button>
          <button type="button" className="browser-card" onClick={() => onNavigate('astra://file/home/student/Documents/welcome.md')}>
            <span className="browser-card-icon is-lilac"><FileText size={18} aria-hidden="true" /></span>
            <strong>Open a virtual file</strong>
            <span>Try the internal viewer with welcome.md from Files.</span>
          </button>
        </div>
      </section>

      <section className="browser-section" aria-label="External links">
        <h2>Elsewhere on the real web</h2>
        <p className="browser-section-note">These links open in a new browser tab and leave the simulation.</p>
        <div className="browser-ext-grid">
          {EXTERNAL_LINKS.map((link) => (
            <a key={link.url} className="browser-ext-card" href={link.url} target="_blank" rel="noopener noreferrer nofollow">
              <span>
                <strong>{link.label}</strong>
                <em>{link.note}</em>
              </span>
              <ExternalLink size={15} aria-hidden="true" />
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}

function ProjectPage({ onNavigate }: { onNavigate: (url: string) => void }) {
  return (
    <div className="browser-page">
      <span className="eyebrow"><Info size={13} aria-hidden="true" /> Internal page · astra://project</span>
      <h1>A calmer computer for learning.</h1>
      <p className="browser-lead">
        Astra OS is a proposed <strong>India-first, student-focused Linux distribution concept</strong> built on Debian
        Stable and KDE Plasma. It is at Phase 1A infrastructure alpha — this browser desktop is a simulation of the
        experience being designed, not the operating system itself.
      </p>

      <div className="browser-cols">
        <div>
          <h2>What Astra is exploring</h2>
          <ul className="browser-list">
            <li>A considered default setup for study, writing, coding and research.</li>
            <li>Offline-ready lessons and tools that still help when hostel Wi-Fi does not.</li>
            <li>English and Hindi as first-class interface languages.</li>
            <li>Calm motion, readable contrast and no mandatory telemetry.</li>
            <li>An optional offline helper that can be switched off or removed.</li>
          </ul>
        </div>
        <div>
          <h2>What it is not</h2>
          <ul className="browser-list">
            <li>Not a finished operating system or a downloadable ISO.</li>
            <li>Not affiliated with Debian, KDE, C-DAC, the Government of India, or the existing Astra Linux distribution.</li>
            <li>Not connected to your real disk, kernel or packages.</li>
            <li>Not a live AI product — the demo Assistant is scripted and offline.</li>
          </ul>
        </div>
      </div>

      <h2>Design principles</h2>
      <div className="browser-principles">
        {PRINCIPLES.map((principle) => (
          <div key={principle.title} className="browser-principle">
            <strong>{principle.title}</strong>
            <span>{principle.body}</span>
          </div>
        ))}
      </div>

      <div className="browser-callout">
        <strong>Independent educational project</strong>
        <p>{BRAND.independence}</p>
      </div>

      <p className="browser-actions-row">
        <InternalLink url="astra://roadmap" onNavigate={onNavigate}>View the roadmap</InternalLink>
        <InternalLink url="astra://status" onNavigate={onNavigate}>Read the honest status</InternalLink>
        <ExternalAnchor url={BRAND.github}>Open the repository</ExternalAnchor>
      </p>
    </div>
  );
}

function RoadmapPage() {
  return (
    <div className="browser-page">
      <span className="eyebrow"><Map size={13} aria-hidden="true" /> Internal page · astra://roadmap</span>
      <h1>Roadmap, without fake dates.</h1>
      <p className="browser-lead">
        Milestones are earned one at a time. The project deliberately avoids promising release dates before the
        engineering behind them is verified.
      </p>
      <ol className="browser-roadmap">
        {ROADMAP.map((phase) => (
          <li key={phase.phase} className={`browser-phase is-${phase.status}`}>
            <div className="browser-phase-dot" aria-hidden="true" />
            <div>
              <span className="browser-phase-label">
                {phase.phase}
                <em>
                  {phase.status === 'done' ? 'Complete' : phase.status === 'current' ? 'We are here' : 'Planned'}
                </em>
              </span>
              <strong>{phase.title}</strong>
              <p>{phase.detail}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="browser-callout">
        <strong>Current status</strong>
        <p>{BRAND.status}. {BRAND.statusDetail}</p>
      </div>
    </div>
  );
}

function StatusPage() {
  return (
    <div className="browser-page">
      <span className="eyebrow"><CheckCircle2 size={13} aria-hidden="true" /> Internal page · astra://status</span>
      <h1>Honest status.</h1>
      <p className="browser-lead">
        Short version: Astra OS is an early-stage project. This web demo is a real, polished browser simulation — but it
        is not a bootable operating system.
      </p>
      <div className="browser-status-grid">
        <div className="browser-status-card is-yes">
          <h2><CheckCircle2 size={16} aria-hidden="true" /> What exists today</h2>
          <ul className="browser-list">
            <li>Phase 0 research and feasibility notes in the public repository.</li>
            <li>Phase 1A infrastructure alpha: read-only host checks, CI and reproducible development foundations.</li>
            <li>This interactive web concept, documenting the intended desktop experience.</li>
            <li>Public design, security and limitation documentation.</li>
          </ul>
        </div>
        <div className="browser-status-card is-no">
          <h2><CircleAlert size={16} aria-hidden="true" /> What does not exist yet</h2>
          <ul className="browser-list">
            <li>A bootable ISO or installable image.</li>
            <li>An installer, partitioner or boot experience.</li>
            <li>Real Astra packages, a repository or update pipeline.</li>
            <li>A signed stable release or long-term support promise.</li>
          </ul>
        </div>
      </div>
      <div className="browser-callout is-warning">
        <strong>About this demo</strong>
        <p>{BRAND.demoDisclaimer}</p>
      </div>
    </div>
  );
}

function GuidePage() {
  const shortcuts: Array<[string, string]> = [
    ['Click the Astra button (top-left) or use the dock', 'Open the application launcher'],
    ['Ctrl + Alt + T', 'Open a new Terminal window'],
    ['Ctrl + Alt + ← / →', 'Switch workspace'],
    ['Ctrl + Alt + ↑', 'Open the workspace overview'],
    ['Ctrl + Alt + D', 'Show the desktop (minimise windows)'],
    ['Ctrl + Alt + L', 'Lock the demo desktop'],
    ['Alt + Tab', 'Open the window switcher (hold Alt, release to switch)'],
    ['Escape', 'Close menus, popovers and the launcher'],
    ['Drag a title bar to the top, left or right edge', 'Maximise or snap the window'],
    ['Double-click a window title bar', 'Maximise or restore it'],
    ['Right-click the desktop', 'Open desktop actions'],
  ];
  return (
    <div className="browser-page">
      <span className="eyebrow"><BookOpen size={13} aria-hidden="true" /> Internal page · astra://guide</span>
      <h1>Getting around the demo desktop.</h1>
      <p className="browser-lead">
        The shell is designed like a calm KDE Plasma desktop. Everything responds to mouse, touch and keyboard. Use
        Settings to change theme, accent colour, wallpaper, language and motion.
      </p>
      <h2>Shell shortcuts</h2>
      <div className="browser-shortcuts">
        {shortcuts.map(([keys, action]) => (
          <div key={keys} className="browser-shortcut">
            <span>{keys}</span>
            <strong>{action}</strong>
          </div>
        ))}
      </div>
      <h2>Apps worth opening first</h2>
      <ul className="browser-list">
        <li><strong>Files</strong> — organise folders, import files, preview notes and artwork, restore from Trash.</li>
        <li><strong>Education</strong> — six short lessons with quizzes; progress saved in this browser.</li>
        <li><strong>Notes</strong> — Markdown notes that autosave into your virtual Files app.</li>
        <li><strong>Terminal</strong> — a safe, allowlisted learning sandbox. Try <code>help</code> or <code>astrafetch</code>.</li>
        <li><strong>Planner</strong> — a simple calendar and task list for the week.</li>
        <li><strong>Settings</strong> — appearance, Hindi/English, accessibility and data resets.</li>
      </ul>
      <div className="browser-callout">
        <strong>Try it right now</strong>
        <p>Open the launcher from the Astra button in the top panel and pick Education, or press Ctrl + Alt + T for the Terminal.</p>
      </div>
    </div>
  );
}

function PrivacyPage() {
  return (
    <div className="browser-page">
      <span className="eyebrow"><ShieldCheck size={13} aria-hidden="true" /> Internal page · astra://privacy</span>
      <h1>Your data stays in this browser.</h1>
      <p className="browser-lead">
        The Astra web demo has no backend, no analytics and no cookies. Files, preferences and progress are kept on this
        device using standard browser storage, and nothing is sent anywhere while you use the simulation.
      </p>
      <div className="browser-table-wrap">
        <table className="browser-table">
          <thead>
            <tr><th>What</th><th>Where it is stored</th><th>How to clear it</th></tr>
          </thead>
          <tbody>
            <tr><td>Virtual files and notes</td><td>IndexedDB database <code>astra-os-vfs</code></td><td>Settings → Privacy → Reset virtual files</td></tr>
            <tr><td>Desktop, dock, notifications, planner, progress</td><td>Browser localStorage (<code>astra-*</code> keys)</td><td>Settings → Privacy → Reset everything</td></tr>
            <tr><td>Open windows</td><td>Browser localStorage (<code>astra-windows-v1</code>)</td><td>Close windows, or reset the desktop</td></tr>
          </tbody>
        </table>
      </div>
      <h2>Network activity</h2>
      <ul className="browser-list">
        <li>Opening the site loads its own static assets. No third-party scripts, fonts or trackers are requested.</li>
        <li>External links on this page and in the Browser open in a normal new tab only when you click them.</li>
        <li>If IndexedDB is unavailable (for example in some private modes), files live in memory for this tab and the app tells you so.</li>
        <li>Email or GitHub links only contact their destination when you choose to follow them.</li>
      </ul>
      <p className="browser-actions-row">
        <ExternalAnchor url={BRAND.github}>Read the public code</ExternalAnchor>
      </p>
    </div>
  );
}

function NotFoundPage({ page, onNavigate }: { page: string; onNavigate: (url: string) => void }) {
  return (
    <div className="browser-page browser-notfound">
      <span className="browser-notfound-icon"><Globe2 size={26} aria-hidden="true" /></span>
      <h1>No internal page at “astra://{page}”</h1>
      <p>This demo browser only keeps a small set of curated Astra pages. Try one of the bookmarks in the bar above.</p>
      <button type="button" className="btn-soft btn-accent" onClick={() => onNavigate(HOME_URL)}>
        <Home size={15} aria-hidden="true" /> Go to the start page
      </button>
    </div>
  );
}

function ExternalPage({ url, host, onNavigate }: { url: string; host: string; onNavigate: (url: string) => void }) {
  return (
    <div className="browser-page browser-external">
      <span className="browser-external-icon"><LockKeyhole size={26} aria-hidden="true" /></span>
      <span className="eyebrow">External link</span>
      <h1>You are leaving the Astra demo browser</h1>
      <p className="browser-lead">
        This concept browser never loads third-party websites inside the demo. The link below points to the real
        internet and will open in a new browser tab.
      </p>
      <div className="browser-url-box">
        <span className="browser-url-host">{host}</span>
        <code>{url}</code>
      </div>
      <div className="browser-external-actions">
        <a className="browser-open-ext" href={url} target="_blank" rel="noopener noreferrer nofollow">
          <ExternalLink size={15} aria-hidden="true" /> Open {host} in a new tab
        </a>
        <button type="button" className="btn-soft" onClick={() => onNavigate(HOME_URL)}>
          Stay in the demo
        </button>
      </div>
      <p className="browser-fineprint">
        <ShieldCheck size={13} aria-hidden="true" /> Only open links you trust. Astra pages never ask for passwords or payment details.
      </p>
    </div>
  );
}

function FilePage({ rawPath, onNavigate }: { rawPath: string; onNavigate: (url: string) => void }) {
  const nodes = useFilesStore((s) => s.nodes);
  const ready = useFilesStore((s) => s.ready);
  const path = normalizePath(rawPath);
  const node = ready ? findByPath(nodes, path) : null;

  if (!ready) {
    return (
      <div className="browser-page browser-notfound">
        <span className="spinner" aria-hidden="true" />
      </div>
    );
  }

  if (!node) {
    return (
      <div className="browser-page browser-notfound">
        <span className="browser-notfound-icon"><FileText size={26} aria-hidden="true" /></span>
        <h1>File not found</h1>
        <p>There is no virtual file at <code>{compactHome(path)}</code>. It may have been renamed or moved.</p>
        <button type="button" className="btn-soft btn-accent" onClick={() => onNavigate(HOME_URL)}>
          <Home size={15} aria-hidden="true" /> Back to start page
        </button>
      </div>
    );
  }

  const isImage = node.kind === 'file' && node.mime.startsWith('image/');
  const isSvg = node.mime === 'image/svg+xml' || /\.svg$/i.test(node.name);

  return (
    <div className="browser-page browser-filepage">
      <span className="eyebrow"><FileText size={13} aria-hidden="true" /> Internal file · {compactHome(path)}</span>
      <h1>{node.name || 'Folder'}</h1>
      <p className="browser-filemeta">
        {node.kind === 'folder' ? 'Folder' : node.mime} · {node.kind === 'file' ? formatBytes(node.size) : 'virtual folder'}
      </p>
      {node.kind === 'folder' ? (
        <p>This is a folder in your virtual workspace. Open Files to browse its contents.</p>
      ) : isImage ? (
        isSvg ? (
          <img className="browser-fileimage" src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(node.content)}`} alt={node.name} />
        ) : /^data:image\//i.test(node.content) ? (
          <img className="browser-fileimage" src={node.content} alt={node.name} />
        ) : (
          <p>Image preview is unavailable for this file.</p>
        )
      ) : /\.(md|markdown)$/i.test(node.name) || node.mime === 'text/markdown' ? (
        <article className="md-preview browser-filedoc" dangerouslySetInnerHTML={{ __html: renderMarkdown(node.content) }} />
      ) : (
        <pre className="browser-filepre">{node.content.slice(0, 12000) || 'This file is empty.'}</pre>
      )}
      <div className="browser-actions-row">
        <button
          type="button"
          className="btn-soft btn-sm"
          onClick={() => {
            if (node.kind === 'folder') launchApp('files', { path });
            else launchApp('files', { path: path.slice(0, path.lastIndexOf('/')) || '/' });
          }}
        >
          Show in Files
        </button>
        {node.kind === 'file' && !isImage && (
          <button type="button" className="btn-soft btn-sm" onClick={() => launchApp('notes', { noteId: node.id, path })}>
            Open in Notes
          </button>
        )}
      </div>
    </div>
  );
}

export default function BrowserApp({ payload }: AppProps) {
  const initial = normalizeUrl(payload?.url ?? '') ?? HOME_URL;
  const [history, setHistory] = useState<string[]>([initial]);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState(initial);
  const [notice, setNotice] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const currentUrl = history[index] ?? HOME_URL;

  const navigate = useCallback(
    (raw: string) => {
      const next = normalizeUrl(raw);
      if (!next) {
        setNotice('That doesn’t look like an address. Try astra://status, astra://guide or a full https:// link.');
        return;
      }
      setNotice(null);
      if (history[index] === next) {
        setInput(next);
        return;
      }
      const updated = [...history.slice(0, index + 1), next].slice(-40);
      setHistory(updated);
      setIndex(updated.length - 1);
      setInput(next);
    },
    [history, index],
  );

  useEffect(() => {
    if (!payload?.url) return;
    const next = normalizeUrl(payload.url);
    if (!next) return;
    setHistory([next]);
    setIndex(0);
    setInput(next);
    setNotice(null);
  }, [payload?.url, payload?.nonce]);

  const goBack = () => {
    if (index <= 0) return;
    const nextIndex = index - 1;
    setIndex(nextIndex);
    setInput(history[nextIndex] ?? HOME_URL);
    setNotice(null);
  };

  const goForward = () => {
    if (index >= history.length - 1) return;
    const nextIndex = index + 1;
    setIndex(nextIndex);
    setInput(history[nextIndex] ?? HOME_URL);
    setNotice(null);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    navigate(input);
    inputRef.current?.blur();
  };

  const resolved = resolveUrl(currentUrl);

  let page: ReactNode;
  if (resolved.kind === 'invalid') {
    page = <NotFoundPage page="" onNavigate={navigate} />;
  } else if (resolved.kind === 'external') {
    page = <ExternalPage url={resolved.url} host={resolved.host} onNavigate={navigate} />;
  } else {
    switch (resolved.page) {
      case 'home':
        page = <HomePage onNavigate={navigate} />;
        break;
      case 'project':
        page = <ProjectPage onNavigate={navigate} />;
        break;
      case 'roadmap':
        page = <RoadmapPage />;
        break;
      case 'status':
        page = <StatusPage />;
        break;
      case 'guide':
        page = <GuidePage />;
        break;
      case 'privacy':
        page = <PrivacyPage />;
        break;
      case 'file':
        page = <FilePage rawPath={resolved.arg ?? '/'} onNavigate={navigate} />;
        break;
      default:
        page = <NotFoundPage page={resolved.page} onNavigate={navigate} />;
    }
  }

  return (
    <div className="app browser-app">
      <div className="browser-toolbar">
        <div className="browser-nav-btns">
          <button type="button" className="icon-btn" onClick={goBack} disabled={index <= 0} aria-label="Back" title="Back">
            <ArrowLeft size={16} />
          </button>
          <button type="button" className="icon-btn" onClick={goForward} disabled={index >= history.length - 1} aria-label="Forward" title="Forward">
            <ArrowRight size={16} />
          </button>
          <button type="button" className="icon-btn" onClick={() => navigate(HOME_URL)} aria-label="Start page" title="Start page">
            <Home size={16} />
          </button>
        </div>
        <form className="browser-address" onSubmit={onSubmit}>
          {currentUrl.startsWith('https://') || currentUrl.startsWith('http://') ? (
            <LockKeyhole size={14} aria-hidden="true" />
          ) : (
            <Globe2 size={14} aria-hidden="true" />
          )}
          <input
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onFocus={(event) => event.target.select()}
            placeholder="astra://home or paste an https:// link"
            aria-label="Address bar"
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
          />
          <button type="submit" className="btn-soft btn-sm">Go</button>
        </form>
        <span className="browser-sim-badge" title="No third-party pages load inside this app">
          <ShieldCheck size={13} aria-hidden="true" /> Curated demo browser
        </span>
      </div>

      <div className="browser-bookmarks" role="navigation" aria-label="Bookmarks">
        {BOOKMARKS.map((item) => (
          <button
            key={item.url}
            type="button"
            className={`browser-bookmark ${currentUrl === item.url ? 'is-active' : ''}`}
            onClick={() => navigate(item.url)}
          >
            {item.label}
          </button>
        ))}
        <span className="browser-bookmark-sep" aria-hidden="true" />
        <a className="browser-bookmark is-ext" href={BRAND.github} target="_blank" rel="noopener noreferrer nofollow">
          <Github size={13} aria-hidden="true" /> GitHub <ExternalLink size={11} aria-hidden="true" />
        </a>
      </div>

      {notice && (
        <div className="browser-notice" role="status">
          <CircleAlert size={14} aria-hidden="true" /> {notice}
          <button type="button" className="icon-btn" onClick={() => setNotice(null)} aria-label="Dismiss notice">×</button>
        </div>
      )}

      <div className="browser-view" key={`${currentUrl}-${index}`}>
        {page}
      </div>

      <footer className="browser-status">
        <span>{prettyUrl(currentUrl)}</span>
        <span>{resolved.kind === 'external' ? 'External link preview — opens outside the demo' : 'Internal page · stored locally · no real web content loaded'}</span>
      </footer>
    </div>
  );
}
