import { CircleCheck, CircleDot, Circle, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BRAND, ROADMAP } from '../config/branding';

const STATUS_LABEL: Record<string, string> = {
  done: 'Complete',
  current: 'In progress',
  next: 'Next up',
  planned: 'Planned',
};

const STATUS_ICON = {
  done: CircleCheck,
  current: CircleDot,
  next: Circle,
  planned: Circle,
} as const;

const EXIT_CRITERIA: Array<{ phase: string; criteria: string[] }> = [
  {
    phase: 'Phase 0',
    criteria: [
      'Upstream licenses and package sources reviewed and documented.',
      'Threat model and non-goals written down before any image work.',
    ],
  },
  {
    phase: 'Phase 1A',
    criteria: [
      'Read-only host checks run without modifying the developer machine.',
      'CI builds and type-checks the project on every change.',
      'Web concept ships with accessibility, security and limitation docs.',
    ],
  },
  {
    phase: 'Phase 1B',
    criteria: [
      'Pinned, reproducible Debian build container in an isolated network.',
      'Reference media builds the same way twice and is verified.',
    ],
  },
  {
    phase: 'v0.1',
    criteria: [
      'First private test image boots in a VM and installs fully offline.',
      'Signed test artifacts and a published known-issues list.',
      'Still not a public download.',
    ],
  },
];

const OUT_OF_SCOPE = [
  'A public ISO download before v0.1 exit criteria are verified.',
  'Guaranteed hardware support or a stable release date.',
  'Any claim of affiliation with Debian, KDE, C-DAC, the Government of India or Astra Linux.',
  'Shipping telemetry or a cloud-dependent assistant.',
];

export default function Roadmap() {
  return (
    <div className="page">
      <header className="page-hero">
        <span className="eyebrow">Roadmap · Phase 1A current</span>
        <h1>
          Small verified milestones, <span className="hero-gradient">no fake release dates.</span>
        </h1>
        <p>
          Each phase only begins when the previous one has met its exit criteria. If a milestone slips, the roadmap
          says so — it does not quietly move the goalposts. {BRAND.statusDetail}
        </p>
      </header>

      <section className="page-section">
        <ol className="page-timeline">
          {ROADMAP.map((phase) => {
            const Icon = STATUS_ICON[phase.status as keyof typeof STATUS_ICON] ?? Circle;
            const criteria = EXIT_CRITERIA.find((item) => item.phase === phase.phase)?.criteria;
            return (
              <li key={phase.phase} className={`page-timeline-item is-${phase.status}`}>
                <span className="page-timeline-dot" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <div className="page-timeline-body">
                  <div className="page-timeline-meta">
                    <span className="page-timeline-phase">{phase.phase}</span>
                    <span className={`page-badge is-${phase.status}`}>{STATUS_LABEL[phase.status]}</span>
                  </div>
                  <h2>{phase.title}</h2>
                  <p>{phase.detail}</p>
                  {criteria && (
                    <ul className="page-timeline-criteria">
                      {criteria.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="page-section" aria-labelledby="scope-heading">
        <div className="page-section-head">
          <span className="eyebrow">Guardrails</span>
          <h2 id="scope-heading">Explicitly out of scope for now</h2>
        </div>
        <div className="page-card">
          <ul className="page-list">
            {OUT_OF_SCOPE.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="page-section">
        <div className="page-callout">
          <p>
            <strong>Want to help?</strong> The most useful contributions right now are documentation corrections,
            accessibility reviews, translations and test feedback — not promises of a finished operating system.
          </p>
          <Link to="/contribute" className="btn btn-primary btn-sm">
            How to contribute <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
