# Phase 1B — isolated Debian build prerequisites

**Status: planned; not a validated build environment or an OS release.** This checklist covers issue #2 and prepares the implementation in issue #4. No image or ISO is built by following the read-only checks below.

## Progress notes (2026-12-26, AST-001)

The input-freezing portion of issue #4 now has concrete artifacts, validated statically: `build/inputs.lock.json` (verified base-image digest, snapshot-pinned apt archive and exact live-build version with provenance), `build/Containerfile` (the versioned environment recipe), `scripts/validate-build-inputs.sh` (offline validator, wired into `scripts/validate.sh` and CI) and `scripts/build-env.sh` (guarded build runner that dry-runs by default). Full details and the remaining unverified items are in [Phase 1B build inputs](phase-1b-inputs.md). All runtime checkboxes below stay open until an approved build actually runs.

## 1. Check the development host

- [ ] Use a trusted Linux workstation with Git, Bash and an available container or VM runtime.
- [ ] Confirm a dedicated non-privileged workspace with enough space for sources, package cache and logs; establish the actual storage and memory budget before running builds.
- [ ] Confirm the intended architecture (amd64 is the initial reference target); record architecture and runtime versions.
- [ ] Verify that the selected runtime supports a rootless workflow and isolated storage. Merely having access to a Docker daemon is not proof of rootless isolation.
- [ ] If using a VM, confirm virtualization availability and a disposable virtual disk only. KVM presence is not proof of successful boot or installation.

Run from the repository; these commands only inspect state:

```sh
bash scripts/check-host.sh
git --version
uname -m
df -h .
free -h
```

Where Docker is already installed and accessible, inspect its context and security options without starting a container:

```sh
docker context show
docker version
docker info --format '{{json .SecurityOptions}}'
```

Record the output privately and redact machine names, user names and paths before sharing. Missing tools or rootless support are blockers for the intended build, not permission to install packages or change host settings.

## 2. Freeze and review build inputs

- [ ] Use the Debian 13 (Trixie) codename selected in Phase 0; do not rely on a moving stable/latest tag.
- [ ] Select an official Debian image for the target architecture, verify its provenance against the upstream registry and record the immutable digest (not a placeholder or an unverified value).
- [ ] Record Debian repository/snapshot identities, signed metadata verification, and exact direct and transitive package versions (including live-build and its dependencies). Record the lock date and update policy so security updates can be reviewed deliberately.
- [ ] Record the build recipe, architecture, runtime version and input manifest in version control; keep credentials, signing keys, package caches and local logs out of Git.
- [ ] Verify that build directories inside the isolated environment use a space-free path as required by the reviewed live-build source.

Expected inputs: a reviewed base digest, dependency lock/manifest, repository metadata verification record, and a versioned build recipe. Actual values and a tested recipe are still pending issue #4.

## 3. Expected verification after implementation approval

- [ ] Run the recipe in a fresh rootless environment with a narrow workspace; no privileged containers, host device mounts, host root mounts, or physical disks.
- [ ] Record effective identity, selected image digest and installed package versions from inside the isolated environment. Verify those values against the approved lock.
- [ ] Repeat the bootstrap in a second fresh environment using the same reviewed inputs; compare normalized package manifests and report differences. Repeatability of environment setup does not establish bit-for-bit ISO reproducibility.
- [ ] Demonstrate clean teardown of only the disposable environment; confirm the original checkout and host settings were preserved.
- [ ] Record command versions, exit status, sanitized logs, manifest comparison and any unresolved security/provenance gaps.

Expected outputs: a reproducible environment setup record, verified input and package manifests, and fresh-environment validation evidence. No actual results are claimed here. ISO generation, checksums of an ISO, BIOS/UEFI boot and offline installation belong to the later test-ISO gate.

## 4. Review before advancing

- [ ] Run the current repository baseline: `bash scripts/validate.sh`.
- [ ] Obtain maintainer review of isolation, version pinning and provenance.
- [ ] Keep all unmet criteria visible in issue #4; do not claim Phase 1B complete on the strength of documentation or CI alone.

References: [Phase 0](phase-0.md), [Phase 1A](phase-1a.md), [roadmap](../ROADMAP.md), [Debian official image](https://hub.docker.com/_/debian), [Debian snapshot archive](https://snapshot.debian.org/).
