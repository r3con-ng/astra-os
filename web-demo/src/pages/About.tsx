import {
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  ExternalLink,
  Github,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { BRAND, REPO_STATS } from '../config/branding';

export default function About() {
  return (
    <div className="page">
      <header className="page-hero">
        <span className="eyebrow">
          <ShieldCheck size={13} aria-hidden="true" /> About the project
        </span>
        <h1>
          What Astra OS is — <span className="hero-gradient">and what it is not.</span>
        </h1>
        <p>
          Astra OS is an independent, India-first, student-focused Linux distribution concept. The plan is to build on
          Debian Stable with KDE Plasma and add a small, reviewable layer that makes a computer calm and useful for
          studying — in English and हिन्दी, online or offline.
        </p>
      </header>

      <section className="page-section">
        <div className="page-stats">
          {REPO_STATS.map((stat) => (
            <div key={stat.label} className="page-stat">
              <span>{stat.label}</span>
              <strong>{stat.value}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="page-section" aria-labelledby="status-heading">
        <div className="page-section-head">
          <span className="eyebrow">Status</span>
          <h2 id="status-heading">Real status, not marketing</h2>
          <p>
            The project is deliberately small and verifiable. Here is the honest split between what exists today and
            what is still only planned.
          </p>
        </div>

        <div className="page-status-grid">
          <div className="page-card page-card--real">
            <h3>
              <CheckCircle2 size={18} aria-hidden="true" /> Real today
            </h3>
            <ul className="page-list">
              <li>Phase 0 research, upstream review, licensing audit and feasibility notes.</li>
              <li>Phase 1A infrastructure alpha: host checks, CI and a reproducible development foundation.</li>
              <li>This original browser simulation of the intended desktop and eleven study apps.</li>
              <li>Public design, security, accessibility and known-limitations documentation.</li>
            </ul>
          </div>
          <div className="page-card page-card--notyet">
            <h3>
              <CircleAlert size={18} aria-hidden="true" /> Not built yet
            </h3>
            <ul className="page-list">
              <li>No bootable ISO, installer, partitioner or bootloader.</li>
              <li>No Linux kernel, Debian packages, updates or hardware drivers.</li>
              <li>Wi-Fi, Bluetooth, volume, app installs and battery here are simulated.</li>
              <li>No stable release date or support promise has been made.</li>
            </ul>
          </div>
        </div>

        <div className="page-callout">
          <CircleAlert size={17} aria-hidden="true" />
          <p>
            <strong>{BRAND.status}.</strong> {BRAND.statusDetail} {BRAND.demoDisclaimer}
          </p>
        </div>
      </section>

      <section className="page-section" aria-labelledby="not-heading">
        <div className="page-section-head">
          <span className="eyebrow">Independence</span>
          <h2 id="not-heading">An independent educational project</h2>
        </div>
        <div className="page-prose">
          <p>{BRAND.independence}</p>
          <p>
            References to other desktops and open-source projects are for study and inspiration only. All artwork,
            naming, interface layouts and code in this web demo are original unless explicitly attributed in the
            repository.
          </p>
        </div>
      </section>

      <section className="page-section" aria-labelledby="next-heading">
        <div className="page-section-head">
          <span className="eyebrow">Keep exploring</span>
          <h2 id="next-heading">Where to go next</h2>
        </div>
        <div className="page-links">
          <Link to="/demo" className="page-link-card">
            <span>
              <strong>Try the interactive demo</strong>
              <em>Explore the simulated desktop, apps and settings in your browser.</em>
            </span>
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
          <Link to="/roadmap" className="page-link-card">
            <span>
              <strong>Read the roadmap</strong>
              <em>Phases, honest exit criteria and what is explicitly out of scope.</em>
            </span>
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
          <a
            className="page-link-card"
            href={BRAND.github}
            target="_blank"
            rel="noopener noreferrer nofollow"
          >
            <span>
              <strong>
                <Github size={15} aria-hidden="true" /> GitHub repository
              </strong>
              <em>Source, issues and documentation live in the open.</em>
            </span>
            <ExternalLink size={17} aria-hidden="true" />
          </a>
        </div>
      </section>
    </div>
  );
}
