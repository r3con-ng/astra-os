export const BRAND = {
  name: 'Astra OS',
  shortName: 'Astra',
  tagline: 'A calmer computer for learning.',
  subline:
    'An India-first, student-focused Linux distribution concept built on Debian Stable and KDE Plasma.',
  version: '2.0 web concept',
  status: 'Phase 1A · Infrastructure alpha',
  statusDetail: 'No bootable ISO exists yet. This site is a browser simulation.',
  github: 'https://github.com/r3con-ng/astra-os',
  githubIssues: 'https://github.com/r3con-ng/astra-os/issues',
  demoDisclaimer:
    'Browser simulation only. No Linux kernel, real packages, host files or device settings are touched.',
  independence:
    'Astra OS is an independent educational project. It is not affiliated with Debian, KDE, C-DAC, the Government of India, or the existing Astra Linux distribution. “Astra OS” is a working name pending clearance.',
} as const;

export const REPO_STATS = [
  { label: 'Base', value: 'Debian Stable' },
  { label: 'Desktop', value: 'KDE Plasma' },
  { label: 'Languages', value: 'English · हिन्दी' },
  { label: 'Approach', value: 'Offline-first' },
] as const;

export const PRINCIPLES = [
  {
    title: 'Students first',
    body: 'A considered default setup for study, writing, coding and research — not a pile of preinstalled software.',
    icon: 'GraduationCap',
  },
  {
    title: 'Works offline',
    body: 'Lessons, notes and tools are designed to remain useful when the hostel Wi-Fi is not.',
    icon: 'WifiOff',
  },
  {
    title: 'Honest engineering',
    body: 'Small verified milestones, public notes and clearly labelled AI-assisted work. No fake release dates.',
    icon: 'BadgeCheck',
  },
  {
    title: 'Calm by default',
    body: 'Quiet motion, readable contrast and a desktop that gets out of the way of the work.',
    icon: 'MoonStar',
  },
  {
    title: 'Open and removable',
    body: 'No mandatory telemetry. Optional assistance can be switched off or removed entirely.',
    icon: 'Unplug',
  },
  {
    title: 'Built in the open',
    body: 'Research, decisions and limitations are documented in public as the project earns trust.',
    icon: 'GitBranch',
  },
] as const;

export const ROADMAP = [
  {
    phase: 'Phase 0',
    title: 'Feasibility & source audit',
    detail: 'Upstream review, ISO architecture, licensing and threat model documented.',
    status: 'done',
  },
  {
    phase: 'Phase 1A',
    title: 'Infrastructure alpha',
    detail: 'Read-only host checks, CI and a reproducible development foundation.',
    status: 'current',
  },
  {
    phase: 'Phase 1B',
    title: 'Isolated build environment',
    detail: 'Pinned Debian build container and repeatable reference media.',
    status: 'next',
  },
  {
    phase: 'v0.1',
    title: 'First private test ISO',
    detail: 'Live boot and offline VM install. Not a public download.',
    status: 'planned',
  },
  {
    phase: 'v0.2',
    title: 'Onboarding & student profile',
    detail: 'Language selection, desktop defaults, education packs.',
    status: 'planned',
  },
  {
    phase: 'v1.0',
    title: 'Stable release',
    detail: 'Signing, maintenance, upgrade and support readiness verified.',
    status: 'planned',
  },
] as const;

export const APP_COPY = {
  welcomeTitle: 'Welcome to Astra',
  welcomeBody:
    'This is an interactive concept of the desktop we are designing. Everything runs locally in your browser — nothing here changes your real computer.',
  simulation: 'Browser simulation',
} as const;
