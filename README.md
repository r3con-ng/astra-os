# Astra OS — research preview

An independent open-source operating system proposal for students, educators and low-resource learning environments. Built in public, one verified milestone at a time.

**Status: Phase 1A infrastructure alpha. No bootable ISO or production release exists.** Astra OS is a working project name pending formal trademark clearance. This independent educational Linux initiative is unrelated to the existing Astra Linux distribution and is not affiliated with Debian, KDE, C-DAC or the Government of India.

## Interactive Web Demo 2.0

![Astra OS Web Demo 2.0 milestone graphic](web-demo/public/brand/web-demo-2-announcement.png)

**[Launch Astra OS Web Demo 2.0](https://astra-os-web-demo.vercel.app/)** | [Open the simulated desktop](https://astra-os-web-demo.vercel.app/demo) | [Web demo source and documentation](web-demo/README.md)

Explore the student-focused Astra desktop concept directly in your browser, including a simulated launcher, windows, Files, Terminal, Notes, Education, Settings and more. **This is a browser simulation, not a bootable operating system, installer, or downloadable ISO.** The real Debian/KDE distribution is still in development.

## Goals
- Debian Stable and KDE Plasma foundation; small, maintainable distribution-specific layer.
- Offline-first student productivity and educational packs.
- English and Hindi initially; goal of expanding Indian language support.
- Simple graphical system management and accessibility.
- Secure defaults, transparent recovery, signed software and no mandatory telemetry.
- Optional, removable AI assistance with user consent and no unrestricted privileged actions.

## Progress
- [x] Phase 0: feasibility, initial upstream source review, threat modelling, ISO architecture.
- [x] Phase 1A: versioned infrastructure checks, CI and host prerequisites (isolated Debian build container deferred to Phase 1B).
- [ ] v0.1: first privately tested live ISO.
- [ ] v0.2: installation, onboarding and desktop defaults.
- [ ] v0.3: security and recovery validation.
- [ ] v0.4: education and localization.
- [ ] v0.5: optional AI and diagnostics.
- [ ] v0.6+: compatibility and performance.
- [ ] v0.9: public beta.
- [ ] v1.0: stable release.

See [Phase 0 report](docs/phase-0.md) and [roadmap](ROADMAP.md). No download is available yet. Plans may change as tests reveal problems. Contributions and feedback are welcome once repository governance is established.

Licensing intent: preserve upstream licences and publish original code under an appropriate open-source licence. Final licence and branding policies will be confirmed before distribution.

## Phase 1A development

Run `bash scripts/check-host.sh` for a read-only local readiness report and `bash scripts/validate.sh` for repository tests. See [Phase 1A findings](docs/phase-1a.md), [AI development policy](docs/AI-DEVELOPMENT.md) and [contribution guide](CONTRIBUTING.md). AI models assist engineering under human review; collaboration and feedback are welcome.

## Phase 1B progress

The isolated Debian build environment inputs are now pinned in `build/inputs.lock.json` with a versioned container recipe (`build/Containerfile`) and offline validation wired into the repository checks. The environment itself has not been built yet and no ISO exists. See [Phase 1B build inputs](docs/phase-1b-inputs.md) for the verified values and the remaining unverified runtime steps.
