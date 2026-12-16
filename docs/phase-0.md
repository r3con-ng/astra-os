# Phase 0 — feasibility research
16 December 2026. Initial source inspection and design; no OS built. A Debian derivative is feasible on a development workstation with virtualization support and suitable storage, subject to installing/validating hypervisor tooling.

## Verified source references
Five shallow upstream checkouts were inspected statically. These commits describe the research snapshot, not the versions selected for distribution.
| Project | Commit | Findings |
|---|---|---|
| [Debian live-build](https://salsa.debian.org/live-team/live-build) | 531cdb9854e04d08c3c3770463454d8a5e91b129 | Stage orchestration, build hooks and rejection of build directories with spaces. Build in isolated guest at a space-free path. |
| [Calamares](https://codeberg.org/Calamares/calamares) | 59d1833d1abde4971cf764b009e265b554409442 | Modular installer workflow; partitioning requires dedicated safety tests. Canonical forge moved from GitHub to Codeberg. |
| [Mint Update](https://github.com/linuxmint/mintupdate) | 226eabbdf30d6d388f369d2acc5ec7fe19e0fb02 | Snapshot and privileged update integration; distribution-specific dependencies should not be ported wholesale. |
| [KDE Discover](https://invent.kde.org/plasma/discover) | bb6302b4b5aa26003070b4a3073364ae8d43e1f3 | Modular package backends; reuse existing Debian KDE tools. |
| [Snapper](https://github.com/openSUSE/snapper) | ae85c55546754467e36a4a9ce3a0d92894f50762 | Snapshot management and client/service separation; recovery scope depends on filesystem layout. |

Competitor research: [EduBOSS](https://www.cdac.in/index.aspx?id=print_page&print=st_oss_free_open_source_software) for Indian language computing; [Edubuntu](https://www.edubuntu.org/) for educational software; [Endless OS](https://support.endlessos.org/en/apps/kolibri) for offline education; [Garuda](https://wiki.garudalinux.org/en/maintenance/restoring-snapshots/) for recovery. Product comparison is documentary, not a measured benchmark.

## Architecture decisions
- Debian 13 Trixie stable with supported security updates; pin codename and versions for reproducible build inputs.
- KDE Plasma, existing Discover and system services; original Qt/QML utilities only for unmet needs.
- Guest-isolated live-build; verify source and signed repository metadata, no untrusted host-level hooks.
- Calamares Debian package and disposable virtual disks for all initial installation tests.
- ext4 reference install, Btrfs/LUKS2 tested separately before declaring support.
- APT with scoped keys; optional Flatpak, explicit source selection and permissions.
- UI unprivileged, narrow typed D-Bus operations protected by Polkit.
- Core offline-first functionality; optional AI, no default model or privileged shell access.

## Threats and controls
Supply-chain compromise: signed metadata, isolated builders, reviewed source manifests, SBOM and independent release signing. Data loss: explicit installer disk selection, dual-virtual-disk tests and external backups. Privilege misuse: non-root user, typed requests and narrow authorization. Device theft: encryption testing. AI leakage: opt-in provider consent, document selection, no automatic upload or hidden telemetry. No security certification or absolute security claim.

## Next gate
Approve development environment setup, verify official reference ISO and tool versions, then design minimal build configuration. All performance, real-hardware, Secure Boot, installer and recovery validation remains pending. Public identity is subject to naming checks. No affiliation with existing distributions is implied.
