# Phase 1B build inputs — pinned and statically validated

Status: **inputs pinned and statically validated; runtime build not executed.**
This implements the "freeze and review build inputs" portion of
[Phase 1B prerequisites](phase-1b-prerequisites.md) (issue #4). No container
was started, no image pulled and no ISO built; every value below was read
from its upstream source on 2026-12-26 and is recorded verbatim in
[`build/inputs.lock.json`](../build/inputs.lock.json).

## Verified input values

| Input | Recorded value | Provenance |
|---|---|---|
| Base image | `debian:trixie-slim`, platform manifest `sha256:110eb7328fd5fe79e6ffe98b9049db1d444f645f6978f5b3575aefdf998d4dea` (linux/amd64, pushed 2026-12-19) | Docker Hub v2 API, `library/debian`, tag `trixie-slim` |
| Base image index | `sha256:faa19aad47c2bab02ff384beff2e98af8a452d6a089015a639b502e123d48979` | Docker Hub v2 API (same response) |
| Apt archive | `https://snapshot.debian.org/archive/debian/20261226T000000Z` trixie main | Debian snapshot service |
| Apt release metadata | signed `InRelease` dated Sat, 21 Nov 2026 09:15:44 UTC, retrieved SHA-256 `sha256:bfacad4ca61899ce20d4a0d439f29339f66541561b67506364efb88e27dee870` | `dists/trixie/InRelease` over HTTPS |
| live-build | `1:20250505+deb13u1` (arch all), binary SHA-1 `4dd9682896f13d1824d3819773791c3595076436` | snapshot.d.o `mr` API and packages.debian.org/trixie |
| live-build dependencies | depends `cpio`, `debootstrap`; recommends and suggests recorded by name | packages.debian.org/trixie/live-build |

Exact versions of the transitive dependency closure are intentionally **not**
recorded here: they resolve deterministically against the pinned snapshot
archive at build time and must be captured from `dpkg -l` inside a fresh
container during the approved runtime verification.

## Design decisions

- **Digest pinning over tags.** The recipe pins the per-platform (amd64)
  manifest digest, so `trixie-slim` can move without changing the recipe.
- **Snapshot-pinned apt.** The rolling trixie sources inside the image are
  replaced with the timestamped snapshot archive. Content integrity comes
  from apt's embedded Release-signature verification (matching Debian's own
  image practice), not from TLS. The recorded `InRelease` SHA-256 is
  provenance metadata for human cross-checking only — the current tooling
  does not enforce it at runtime; apt's own signature check is the runtime
  integrity mechanism.
- **Exact package version.** `live-build` is installed with an explicit
  version qualifier against the snapshot source, so the lock and the recipe
  cannot drift silently — the offline validator enforces this.
- **Space-free workspace.** live-build rejects paths with spaces, so all
  container-internal paths use `/build` regardless of the host checkout
  location (which may itself contain spaces).
- **No privileges or host access.** The recipe uses no `--privileged`,
  no device or host mounts and no downloads beyond apt itself; the build
  context is only the small `build/` directory.
- **Rootless execution gate.** `scripts/build-env.sh` dry-runs by default
  and, with `--execute`, refuses to build unless the Docker daemon reports
  rootless security options — matching the checklist requirement for a
  rootless workflow. The offline validator's hygiene check is a lexical
  pattern scan over the recipe, not a security proof; isolation ultimately
  rests on human review of the recipe and the runtime verification below.

## What remains unverified (honest scope)

1. A fresh rootless build of the recipe with recorded identity, digest and
   `dpkg -l` manifest.
2. A second fresh-environment bootstrap with normalized manifest comparison.
3. Clean teardown leaving the host checkout untouched.
4. Byte-level re-verification of the recorded `InRelease` hash (apt performs
   the authoritative signature check during the first build).

These map to section 3 of the Phase 1B checklist and require maintainer
approval because they download the pinned image and packages.

## Commands

```sh
bash scripts/validate-build-inputs.sh   # offline static validation
bash scripts/build-env.sh               # dry run only
bash scripts/build-env.sh --execute     # approved environments only
```

See also: [Phase 1B prerequisites](phase-1b-prerequisites.md),
[build recipe README](../build/README.md), [roadmap](../ROADMAP.md).
