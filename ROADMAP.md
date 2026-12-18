# Engineering roadmap

Progress is evidence-driven, not calendar-driven. Small logical commits, documented decisions, tests and issue discussions are preferred over artificially frequent commits.

| Milestone | Deliverable | Exit criteria |
|---|---|---|
| Phase 0 | Research preview | Initial audit, feasibility and threat model documented |
| Phase 1A | Development infrastructure alpha | Read-only host checks, validation tests, CI and documented readiness gaps |
| Phase 1B | [Isolated Debian build environment](docs/phase-1b-prerequisites.md) | Pinned dependencies, reference media and repeatable container build verified |
| v0.1 | Test ISO | Repeatable build, live boot and offline VM install; BIOS/UEFI verified where supported |
| v0.2 | Usability | KDE layout, onboarding, student profile and language selection verified |
| v0.3 | Security | Signed package flows, encryption and recovery tests; failure boundaries documented |
| v0.4 | Education | Offline material, regional input, curated application profiles |
| v0.5 | Optional AI | Consent, removal, provider isolation, prompt-injection and privilege tests |
| v0.6 | Performance and compatibility | Reference benchmarks, supported hardware and accessibility report |
| v0.9 | Public beta | Feedback, documented issues, licensing and independent security review plan |
| v1.0 | Stable | Release signing, maintenance, upgrade and support readiness |

No milestone is a release merely because its target date is reached. Announce only verified achievements; distinguish targets from measured values. Avoid physical disk tests without explicit authorisation. No unreviewed external code, raw VM images, secrets, host paths or upstream checkouts in Git.
