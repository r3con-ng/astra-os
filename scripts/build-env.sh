#!/usr/bin/env bash
# Build the Astra OS Phase 1B isolated build environment image (issue #4).
#
# NOT executed during AST-001: executing this script downloads the pinned
# base image and Debian packages, which requires maintainer approval per
# docs/phase-1b-prerequisites.md. Without --execute it is a dry run that
# only validates inputs and prints the planned command.
set -euo pipefail
repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

image_tag="astra-os/build-env:phase-1b"
execute=0
if [[ "${1:-}" == "--execute" ]]; then
  execute=1
fi

bash "$repo_root/scripts/validate-build-inputs.sh"

if ! command -v docker >/dev/null 2>&1; then
  echo "MISSING: docker"
  rootless="unavailable"
else
  if docker info >/dev/null 2>&1; then
    if docker info --format '{{json .SecurityOptions}}' 2>/dev/null | grep -q rootless; then
      rootless="confirmed"
    else
      rootless="unconfirmed"
    fi
  else
    rootless="unknown"
  fi
fi

case "$rootless" in
  confirmed)
    echo "PASS: Docker daemon reports rootless security options"
    ;;
  unconfirmed)
    echo "WARN: rootless not confirmed; review docs/phase-1b-prerequisites.md before building"
    ;;
  unknown)
    echo "WARN: Docker daemon inaccessible; rootless status unknown"
    ;;
  unavailable)
    echo "WARN: docker CLI missing; rootless status unknown"
    ;;
esac

# Build arguments come from the input lock so the recipe and the runner
# cannot drift apart.
lock="$repo_root/build/inputs.lock.json"
snapshot_ts="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["apt"]["snapshot_timestamp"])' "$lock")"
lb_version="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["packages"]["live-build"]["version"])' "$lock")"

build_cmd=(
  docker build
  --platform linux/amd64
  --file "$repo_root/build/Containerfile"
  --build-arg "DEBIAN_SNAPSHOT=$snapshot_ts"
  --build-arg "LIVE_BUILD_VERSION=$lb_version"
  --tag "$image_tag"
  "$repo_root/build"
)

echo "Planned: ${build_cmd[*]}"
if [[ "$execute" -ne 1 ]]; then
  echo "Dry run only: re-run with --execute after maintainer approval to download and build."
  exit 0
fi

# Explicit execution gate: the project checklist requires a rootless
# workflow; refuse to download or build when that is not confirmed.
if [[ "$rootless" != "confirmed" ]]; then
  echo "REFUSED: --execute requires a rootless Docker daemon (got: $rootless)." >&2
  echo "Review docs/phase-1b-prerequisites.md; do not run builds on a rootful daemon." >&2
  exit 1
fi

"${build_cmd[@]}"
echo "Built $image_tag"
