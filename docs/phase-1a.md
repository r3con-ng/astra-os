# Phase 1A — reproducible development foundation

Status: infrastructure alpha, **not an OS release**.

## Verified on Garuda Linux (2026-12-16)
- Git repository connected to r3con-ng/astra-os, main.
- Docker engine accessible (29.10.1).
- /dev/kvm present. This does not prove that a guest boots.
- Debian live-build, ISO generation, UEFI firmware, VM install, hardware support, and artifact reproducibility remain **unverified**.

## Approach
Keep the host unchanged. Prefer a pinned Debian container with an isolated workspace for future live-build experiments; never use privileged containers or bind host devices without a separate security review. Record exact base image digest and Debian package versions when building. Phase 1B will define a Debian package manifest and build container, then test inside an isolated environment. Phase 2 will produce and verify a test ISO only after approval.

## Exit checks
- [x] Versioned scripts, documentation, and CI validation.
- [x] Non-mutating host readiness script.
- [ ] Isolated Debian build container and pinned dependencies (deferred to Phase 1B).
- [ ] BIOS/UEFI guest boot and ISO verification (deferred to Phase 2).
- [ ] Trademark/legal clearance (open).

Do not claim the operating system is ready, or publish downloadable ISO files, until those checks are met.
