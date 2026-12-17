import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  FolderOpen,
  Github,
  GraduationCap,
  Image as ImageIcon,
  LayoutGrid,
  MonitorPlay,
  PackageOpen,
  Settings2,
  ShieldCheck,
  Sparkles,
  SquareTerminal,
  StickyNote,
  WifiOff,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { BrandMark } from '../components/Brand';
import { Wallpaper } from '../components/Wallpaper';
import { APP_MANIFESTS } from '../config/appRegistry';
import { APP_COPY, BRAND, PRINCIPLES, ROADMAP } from '../config/branding';
import { cx } from '../core/format';

const APP_ICON_MAP: Record<string, LucideIcon> = {
  files: FolderOpen,
  terminal: SquareTerminal,
  notes: StickyNote,
  education: GraduationCap,
  planner: CalendarDays,
  browser: LayoutGrid,
  software: PackageOpen,
  media: ImageIcon,
  settings: Settings2,
  assistant: Sparkles,
  about: BrandMark as unknown as LucideIcon,
};

const PREVIEW_APPS = ['files', 'terminal', 'notes', 'education', 'planner', 'browser', 'software', 'media'] as const;

function HeroPreview() {
  return (
    <div className="hero-preview" aria-hidden="true">
      <div className="hero-preview-frame">
        <div className="hero-preview-screen">
          <Wallpaper variant="dusk" animated />
          <div className="hero-preview-tint" />

          <div className="hero-mock-panel">
            <span className="hero-mock-brand">
              <BrandMark size={14} /> Astra
            </span>
            <span className="hero-mock-active">
              <i style={{ background: '#f7b267' }} /> Notes
            </span>
            <span className="hero-mock-clock">18:42</span>
          </div>

          <div className="hero-mock-window hero-mock-window--notes">
            <div className="hero-mock-chrome">
              <span className="hero-mock-dots">
                <i />
                <i />
                <i />
              </span>
              <span className="hero-mock-title">
                <i style={{ background: '#f7b267' }} /> Notes
              </span>
            </div>
            <div className="hero-mock-notes">
              <div className="hero-mock-note-side">
                <b>Study notes</b>
                <span className="is-active">Physics — light</span>
                <span>Python loops</span>
                <span>Linux paths</span>
              </div>
              <div className="hero-mock-note-main">
                <strong>Physics — light</strong>
                <p>
                  Reflection follows the law: the angle of incidence equals the angle of reflection.
                </p>
                <div className="hero-mock-lines">
                  <i style={{ width: '92%' }} />
                  <i style={{ width: '78%' }} />
                  <i style={{ width: '86%' }} />
                </div>
                <div className="hero-mock-callout">
                  <CheckCircle2 size={13} /> Autosaved to Files → Notes
                </div>
              </div>
            </div>
          </div>

          <div className="hero-mock-window hero-mock-window--terminal">
            <div className="hero-mock-chrome">
              <span className="hero-mock-dots">
                <i />
                <i />
                <i />
              </span>
              <span className="hero-mock-title">
                <i style={{ background: '#7c5cff' }} /> Terminal
              </span>
              <span className="hero-mock-sim">Simulated</span>
            </div>
            <div className="hero-mock-term">
              <p>
                <b>student@astra</b>:~$ ls
              </p>
              <p>Documents Projects Notes Pictures</p>
              <p>
                <b>student@astra</b>:~$ cat Projects/hello-astra.py
              </p>
              <p className="is-dim">print(&quot;Namaste, Astra!&quot;)</p>
              <p>
                <b>student@astra</b>:~$ <i className="hero-mock-caret" />
              </p>
            </div>
          </div>

          <div className="hero-mock-dock">
            {PREVIEW_APPS.map((id, index) => {
              const manifest = APP_MANIFESTS.find((m) => m.id === id);
              if (!manifest) return null;
              const Icon = APP_ICON_MAP[id] ?? LayoutGrid;
              return (
                <span
                  key={id}
                  className={cx('hero-mock-dock-icon', index === 2 && 'is-active')}
                  style={{
                    background: `linear-gradient(145deg, ${manifest.gradient[0]}, ${manifest.gradient[1]})`,
                  }}
                >
                  <Icon size={17} />
                </span>
              );
            })}
          </div>
        </div>
      </div>

      <div className="hero-preview-tags">
        <span className="hero-preview-tag">
          <ShieldCheck size={13} /> Browser simulation
        </span>
        <span className="hero-preview-tag">
          <WifiOff size={13} /> Works offline after first load
        </span>
      </div>
    </div>
  );
}

export default function Landing() {
  const currentPhase = ROADMAP.find((phase) => phase.status === 'current');

  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-inner">
          <div className="hero-copy">
            <span className="eyebrow">
              <span className="hero-eyebrow-dot" aria-hidden="true" />
              India-first · Students first · Built in the open
            </span>
            <h1 className="hero-title">
              A calmer computer <span className="hero-gradient">for learning.</span>
            </h1>
            <p className="hero-lede">
              Astra OS is an independent, student-focused Linux distribution concept built on{' '}
              <strong>Debian Stable</strong> and <strong>KDE Plasma</strong> — designed for classrooms, hostel rooms
              and shared machines across India, online or off.
            </p>
            <div className="hero-actions">
              <Link to="/demo" className="btn btn-primary">
                <MonitorPlay size={17} aria-hidden="true" /> Open the interactive demo
              </Link>
              <Link to="/about" className="btn btn-ghost">
                Read the honest overview <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <div className="hero-status">
              <span className="hero-status-pill">
                <i aria-hidden="true" /> {BRAND.status}
              </span>
              <span>{BRAND.statusDetail}</span>
            </div>
          </div>

          <HeroPreview />
        </div>
      </section>

      <section className="landing-strip" aria-label="Project snapshot">
        <div className="landing-strip-inner">
          <div className="landing-strip-item">
            <span>Base</span>
            <strong>Debian Stable</strong>
          </div>
          <div className="landing-strip-item">
            <span>Desktop</span>
            <strong>KDE Plasma</strong>
          </div>
          <div className="landing-strip-item">
            <span>Languages</span>
            <strong>English · हिन्दी</strong>
          </div>
          <div className="landing-strip-item">
            <span>Design goal</span>
            <strong>Offline-first</strong>
          </div>
          <div className="landing-strip-item">
            <span>Current phase</span>
            <strong>{currentPhase?.title ?? 'Infrastructure alpha'}</strong>
          </div>
        </div>
      </section>

      <section className="landing-section" aria-labelledby="what-title">
        <div className="landing-section-head">
          <span className="eyebrow">What this is</span>
          <h2 id="what-title">
            A real project, shown honestly <span className="hero-gradient">as a working browser concept.</span>
          </h2>
          <p>
            Astra OS is being designed around one question: what should a computer feel like for a student who needs
            to write, revise, code and stay safe online? Until a real image exists, this site lets you try the
            intended desktop inside your browser — and clearly labels what is simulated.
          </p>
        </div>

        <div className="landing-status-grid">
          <article className="landing-status-card is-real">
            <span className="landing-status-icon">
              <CheckCircle2 size={18} aria-hidden="true" />
            </span>
            <h3>Real today</h3>
            <ul>
              <li>Phase 0 research notes, upstream review and licensing audit.</li>
              <li>Phase 1A infrastructure alpha: host checks, CI, reproducible dev setup.</li>
              <li>This open-source browser simulation of the desktop and study apps.</li>
              <li>Public design system, security, accessibility and limitations docs.</li>
            </ul>
          </article>
          <article className="landing-status-card is-notyet">
            <span className="landing-status-icon">
              <CircleAlert size={18} aria-hidden="true" />
            </span>
            <h3>Not built yet</h3>
            <ul>
              <li>No bootable ISO, installer, partitioner or bootloader.</li>
              <li>No Linux kernel, Debian packages, updates or real drivers.</li>
              <li>Wi-Fi, Bluetooth, volume, installs and battery here are simulated.</li>
              <li>No release date has been promised or implied.</li>
            </ul>
          </article>
        </div>
      </section>

      <section className="landing-section" aria-labelledby="desktop-title">
        <div className="landing-section-head landing-section-head--split">
          <div>
            <span className="eyebrow">Inside the demo</span>
            <h2 id="desktop-title">
              Eleven focused apps. <span className="hero-gradient">One calm desktop.</span>
            </h2>
          </div>
          <Link to="/demo" className="btn btn-ghost btn-sm landing-head-cta">
            Try it in your browser <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <div className="landing-features">
          {APP_MANIFESTS.map((manifest) => {
            const Icon = manifest.id === 'about' ? null : (APP_ICON_MAP[manifest.id] ?? LayoutGrid);
            return (
              <article key={manifest.id} className="landing-feature">
                <span
                  className="landing-feature-icon"
                  style={{
                    background: `linear-gradient(145deg, ${manifest.gradient[0]}, ${manifest.gradient[1]})`,
                  }}
                  aria-hidden="true"
                >
                  {Icon ? <Icon size={20} strokeWidth={1.9} /> : <BrandMark size={22} />}
                </span>
                <h3>{manifest.name}</h3>
                <p>{manifest.description}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="landing-section landing-section--how" aria-labelledby="how-title">
        <div className="landing-section-head">
          <span className="eyebrow">The idea</span>
          <h2 id="how-title">
            Built around how students <span className="hero-gradient">actually study.</span>
          </h2>
          <p>
            Not a pile of preinstalled software, not a clone of a corporate desktop. Every default is meant to make
            study a little easier on modest laptops and shared computers.
          </p>
        </div>

        <div className="landing-how">
          <div className="landing-how-steps">
            <div className="landing-how-step">
              <span>01</span>
              <div>
                <h3>A desktop that stays quiet</h3>
                <p>
                  Muted dusk palettes, gentle motion that respects reduced-motion settings, and a dock that gets out
                  of the way of your notes.
                </p>
              </div>
            </div>
            <div className="landing-how-step">
              <span>02</span>
              <div>
                <h3>Study tools that work offline</h3>
                <p>
                  Short lessons and quizzes, Markdown notes, a planner and a safe terminal sandbox — all usable
                  without a connection.
                </p>
              </div>
            </div>
            <div className="landing-how-step">
              <span>03</span>
              <div>
                <h3>Bilingual from the first screen</h3>
                <p>
                  English and हिन्दी are treated as first-class from the start, with more Indian languages planned
                  with native speakers.
                </p>
              </div>
            </div>
            <div className="landing-how-step">
              <span>04</span>
              <div>
                <h3>Nothing hidden, nothing forced</h3>
                <p>
                  No telemetry. The optional assistant is a scripted offline helper, clearly labelled and off by
                  default.
                </p>
              </div>
            </div>
          </div>

          <div className="landing-principles-card">
            <span className="eyebrow">Principles</span>
            <div className="landing-principles">
              {PRINCIPLES.map((principle) => (
                <div key={principle.title} className="landing-principle">
                  <ShieldCheck size={16} aria-hidden="true" />
                  <div>
                    <strong>{principle.title}</strong>
                    <p>{principle.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="landing-section" aria-labelledby="roadmap-title">
        <div className="landing-section-head landing-section-head--split">
          <div>
            <span className="eyebrow">Roadmap</span>
            <h2 id="roadmap-title">
              One verified milestone <span className="hero-gradient">at a time.</span>
            </h2>
          </div>
          <Link to="/roadmap" className="btn btn-ghost btn-sm landing-head-cta">
            See exit criteria <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <ol className="landing-roadmap">
          {ROADMAP.map((phase, index) => (
            <li key={phase.phase} className={cx('landing-roadmap-item', `is-${phase.status}`)}>
              <div className="landing-roadmap-top">
                <span className="landing-roadmap-index">{String(index + 1).padStart(2, '0')}</span>
                <span className="landing-roadmap-badge">
                  {phase.status === 'done' ? 'Complete' : phase.status === 'current' ? 'Current' : phase.status === 'next' ? 'Next' : 'Planned'}
                </span>
              </div>
              <span className="landing-roadmap-phase">{phase.phase}</span>
              <h3>{phase.title}</h3>
              <p>{phase.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="landing-cta" aria-labelledby="cta-title">
        <div className="landing-cta-glow" aria-hidden="true" />
        <div className="landing-cta-inner">
          <BrandMark size={46} />
          <span className="eyebrow">Browser simulation · no install</span>
          <h2 id="cta-title">Open the desktop and look around.</h2>
          <p>
            {APP_COPY.welcomeBody} Your notes, files and preferences stay inside this browser, and you can reset
            everything from Settings at any time.
          </p>
          <div className="landing-cta-actions">
            <Link to="/demo" className="btn btn-primary">
              <MonitorPlay size={17} aria-hidden="true" /> Launch the web demo
            </Link>
            <a
              className="btn btn-ghost"
              href={BRAND.github}
              target="_blank"
              rel="noopener noreferrer nofollow"
            >
              <Github size={16} aria-hidden="true" /> View the repository <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>
          <p className="landing-cta-foot">
            <ShieldCheck size={13} aria-hidden="true" /> {BRAND.demoDisclaimer}
          </p>
        </div>
      </section>
    </div>
  );
}
