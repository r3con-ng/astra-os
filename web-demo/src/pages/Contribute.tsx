import {
  ArrowUpRight,
  Bug,
  Code2,
  ExternalLink,
  FileText,
  Github,
  Languages,
  MessageSquareHeart,
  ShieldCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { BRAND } from '../config/branding';

interface ContributionArea {
  icon: LucideIcon;
  title: string;
  body: string;
  tag: string;
}

const AREAS: ContributionArea[] = [
  {
    icon: Bug,
    title: 'Test and report honestly',
    body: 'Try the web demo on your phone, college lab machine or older laptop. Report what breaks, what is confusing or what feels inaccessible — with steps to reproduce.',
    tag: 'Testing',
  },
  {
    icon: Code2,
    title: 'Fix or improve small things',
    body: 'The demo is React, TypeScript and Vite. Good first issues are kept small and self-contained, from keyboard details to layout polish and unit tests.',
    tag: 'Code',
  },
  {
    icon: FileText,
    title: 'Sharpen the docs',
    body: 'Corrections to architecture notes, threat model, test plans and known limitations are genuinely valuable. If something reads as hype, flag it.',
    tag: 'Docs',
  },
  {
    icon: Languages,
    title: 'Translate with care',
    body: 'हिन्दी UI strings exist and need native-speaker review. Additional Indian languages will only be added with fluent contributors willing to maintain them.',
    tag: 'Translations',
  },
  {
    icon: ShieldCheck,
    title: 'Review security and privacy',
    body: 'Look for unsafe rendering, external-link leaks, hidden network calls or over-broad storage. Report concerns responsibly through the issue tracker.',
    tag: 'Security',
  },
  {
    icon: MessageSquareHeart,
    title: 'Share classroom needs',
    body: 'Teachers, students and lab admins: tell us what a study computer actually needs, and what would make it unusable on a shared or low-end machine.',
    tag: 'Research',
  },
];

const RULES = [
  'Be kind and specific. Critique ideas and code, never people.',
  'Do not claim features exist before they are verified and documented.',
  'Disclose AI-assisted work clearly in pull requests, as this project does.',
  'Keep the browser demo separate from build-infrastructure or ISO work.',
  'No telemetry, dark patterns or vendor lock-in in proposed features.',
];

export default function Contribute() {
  return (
    <div className="page">
      <header className="page-hero">
        <span className="eyebrow">Contribute</span>
        <h1>
          Help build it in the open — <span className="hero-gradient">starting small.</span>
        </h1>
        <p>
          Astra OS is an early-stage, independent project. You do not need to be a Linux kernel developer to be
          useful. Feedback, accessibility checks, native-language review and honest documentation go a long way.
        </p>
        <div className="page-hero-actions">
          <a
            className="btn btn-primary"
            href={BRAND.githubIssues}
            target="_blank"
            rel="noopener noreferrer nofollow"
          >
            <Github size={16} aria-hidden="true" /> Open an issue <ArrowUpRight size={14} aria-hidden="true" />
          </a>
          <a
            className="btn btn-ghost"
            href={BRAND.github}
            target="_blank"
            rel="noopener noreferrer nofollow"
          >
            Browse the repository <ExternalLink size={14} aria-hidden="true" />
          </a>
        </div>
      </header>

      <section className="page-section" aria-labelledby="areas-heading">
        <div className="page-section-head">
          <span className="eyebrow">Where help is useful</span>
          <h2 id="areas-heading">Six ways to make a difference right now</h2>
        </div>
        <div className="page-grid-3">
          {AREAS.map((area) => {
            const Icon = area.icon;
            return (
              <article key={area.title} className="page-card page-card--hover">
                <div className="page-card-top">
                  <span className="page-card-icon">
                    <Icon size={19} aria-hidden="true" />
                  </span>
                  <span className="page-badge">{area.tag}</span>
                </div>
                <h3>{area.title}</h3>
                <p>{area.body}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="page-section page-two-col" aria-labelledby="rules-heading">
        <div>
          <div className="page-section-head">
            <span className="eyebrow">Working together</span>
            <h2 id="rules-heading">How we work</h2>
          </div>
          <div className="page-card">
            <ul className="page-list">
              {RULES.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </div>
        </div>
        <div>
          <div className="page-section-head">
            <span className="eyebrow">Scope</span>
            <h2>What we are not asking for yet</h2>
          </div>
          <div className="page-card page-card--muted">
            <p>
              There is no bootable image to test. Building ISO tooling before Phase 1A/1B exit criteria are met would
              create a false impression of readiness. Right now, the highest-value work is the web concept, research
              and documentation.
            </p>
            <p className="page-card-note">
              Security concerns? Open a minimal issue asking for a private channel rather than posting exploit details
              publicly.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
