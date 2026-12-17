import {
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  CircleAlert,
  ExternalLink,
  GitBranch,
  Github,
  GraduationCap,
  Heart,
  MoonStar,
  ShieldCheck,
  Unplug,
  WifiOff,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { BrandMark } from '../../components/Brand';
import {
  BRAND,
  APP_COPY,
  PRINCIPLES,
  REPO_STATS,
  ROADMAP,
} from '../../config/branding';
import { cx } from '../../core/format';
import { useI18n } from '../../core/i18n';
import type { AppProps } from '../../types';

const PRINCIPLE_ICONS: Record<string, LucideIcon> = {
  GraduationCap,
  WifiOff,
  BadgeCheck,
  MoonStar,
  Unplug,
  GitBranch,
};

const SITE_LINKS = [
  { href: '/about', label: 'About the project', note: 'Why Astra exists and what it is not' },
  { href: '/roadmap', label: 'Roadmap', note: 'Phases and honest exit criteria' },
  { href: '/contribute', label: 'Contribute', note: 'Ways to help that are actually useful' },
  { href: '/privacy', label: 'Privacy', note: 'What this demo stores in your browser' },
];

export default function AboutApp(_props: AppProps) {
  const { locale } = useI18n();

  return (
    <div className="app about-app">
      <div className="about-scroll">
        <section className="about-hero">
          <span className="about-hero-mark">
            <BrandMark size={54} />
          </span>
          <span className="eyebrow">
            <ShieldCheck size={13} aria-hidden="true" /> {BRAND.version}
          </span>
          <h2>{BRAND.name}</h2>
          <p className="about-tagline">{BRAND.tagline}</p>
          <p className="about-sub">{BRAND.subline}</p>
          <div className="about-chips">
            <span className="chip about-chip-status">{BRAND.status}</span>
            <span className="chip">No bootable ISO yet</span>
            <span className="chip">{APP_COPY.simulation}</span>
          </div>
          <div className="about-links-top">
            <a className="btn-soft btn-accent btn-sm" href={BRAND.github} target="_blank" rel="noopener noreferrer nofollow">
              <Github size={14} aria-hidden="true" /> GitHub repository <ExternalLink size={12} aria-hidden="true" />
            </a>
            <a className="btn-soft btn-sm" href={BRAND.githubIssues} target="_blank" rel="noopener noreferrer nofollow">
              Issues &amp; ideas <ExternalLink size={12} aria-hidden="true" />
            </a>
          </div>
        </section>

        <section className="about-section" aria-labelledby="about-what">
          <h3 id="about-what">What Astra OS is</h3>
          <p className="about-lead">
            An independent, <strong>India-first, student-focused Linux distribution concept</strong>. The plan is to
            build on <strong>Debian Stable</strong> with the <strong>KDE Plasma</strong> desktop and add a small,
            reviewable layer that makes a computer calm and useful for studying — in English and हिन्दी, online or
            offline.
          </p>
          <div className="about-stats">
            {REPO_STATS.map((stat) => (
              <div key={stat.label} className="about-stat">
                <span>{stat.label}</span>
                <strong>{stat.value}</strong>
              </div>
            ))}
          </div>
          <p className="about-note">
            “Astra OS” is a working name pending trademark clearance. This project is not affiliated with Debian, KDE,
            C-DAC, the Government of India, or the existing Astra Linux distribution.
          </p>
        </section>

        <section className="about-section" aria-labelledby="about-status">
          <h3 id="about-status">Real status, not marketing</h3>
          <div className="about-status-grid">
            <div className="about-status-card is-real">
              <h4>
                <CheckCircle2 size={16} aria-hidden="true" /> Real today
              </h4>
              <ul>
                <li>Phase 0 research, source notes and feasibility documentation.</li>
                <li>Phase 1A infrastructure alpha: host checks, CI and a reproducible dev foundation.</li>
                <li>This browser simulation of the intended desktop and study apps.</li>
                <li>Public design, security, accessibility and limitation docs.</li>
              </ul>
            </div>
            <div className="about-status-card is-sim">
              <h4>
                <CircleAlert size={16} aria-hidden="true" /> Not built yet
              </h4>
              <ul>
                <li>No bootable ISO, installer or partitioner.</li>
                <li>No real Linux kernel, Debian packages or updates.</li>
                <li>Software installs, Wi-Fi, Bluetooth and volume here are simulated.</li>
                <li>No stable release date or support promise has been made.</li>
              </ul>
            </div>
          </div>
          <div className="about-callout">
            <CircleAlert size={16} aria-hidden="true" />
            <p>
              <strong>{BRAND.status}.</strong> {BRAND.statusDetail} {BRAND.demoDisclaimer}
            </p>
          </div>
        </section>

        <section className="about-section" aria-labelledby="about-principles">
          <h3 id="about-principles">Design principles</h3>
          <div className="about-principles">
            {PRINCIPLES.map((principle) => {
              const Icon = PRINCIPLE_ICONS[principle.icon] ?? BadgeCheck;
              return (
                <div key={principle.title} className="about-principle">
                  <span className="about-principle-icon">
                    <Icon size={17} aria-hidden="true" />
                  </span>
                  <div>
                    <strong>{principle.title}</strong>
                    <p>{principle.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="about-section" aria-labelledby="about-roadmap">
          <h3 id="about-roadmap">Roadmap</h3>
          <ol className="about-roadmap">
            {ROADMAP.map((phase) => (
              <li key={phase.phase} className={cx('about-phase', `is-${phase.status}`)}>
                <span className="about-phase-dot" aria-hidden="true" />
                <div className="about-phase-main">
                  <span className="about-phase-meta">
                    <span>{phase.phase}</span>
                    <em>{phase.status === 'done' ? 'Complete' : phase.status === 'current' ? 'Current' : 'Planned'}</em>
                  </span>
                  <strong>{phase.title}</strong>
                  <p>{phase.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="about-section" aria-labelledby="about-site">
          <h3 id="about-site">Explore the public site</h3>
          <p className="about-section-sub">
            These pages open in a new tab so this desktop stays exactly as you left it.
          </p>
          <div className="about-site-links">
            {SITE_LINKS.map((link) => (
              <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className="about-site-link">
                <span>
                  <strong>{link.label}</strong>
                  <em>{link.note}</em>
                </span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            ))}
          </div>
        </section>

        <footer className="about-foot">
          <p>
            <Heart size={13} aria-hidden="true" /> Built in the open, one verified milestone at a time.
            {locale === 'hi' && ' यह विवरण अंग्रेज़ी में है; हिन्दी अनुवाद आगे जुड़ेगा।'}
          </p>
          <p className="about-independence">{BRAND.independence}</p>
          <p className="about-version">
            <BookOpen size={12} aria-hidden="true" /> {BRAND.version} · {BRAND.status}
          </p>
        </footer>
      </div>
    </div>
  );
}
