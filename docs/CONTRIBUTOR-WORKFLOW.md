# Contributor workflow

1. Search existing issues, discuss major proposals, and choose a phase label.
2. Branch from main; make small, reviewed changes. Never commit secrets, VM images or ISO binaries.
3. Open a pull request describing scope, tests, licences, AI assistance and remaining risks.
4. Require passing repository validation and security baseline before merge. Maintainer review is required for privileged, build, security and release code.
5. Version tags follow verified milestones. Web demo code is kept local until explicitly approved for publication.

## Phase gates
- 1B: pinned isolated Debian build inputs and repeatability.
- 2: experimental ISO boot and installation tests in VM.
- 3: KDE defaults, accessibility and student UX.
- 4: offline education and localization.
- 5: opt-in AI privacy, isolation and security.
- Later: compatibility, beta and stable release gates.

CI checks are baseline checks, not proof of a secure or bootable OS.
