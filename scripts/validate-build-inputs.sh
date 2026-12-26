#!/usr/bin/env bash
# Offline validation of the Phase 1B build input pinning (issue #4).
# Read-only: no network access, no containers, no builds.
set -euo pipefail
repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
python3 "$repo_root/tests/check_build_inputs.py" "$repo_root"
echo "Phase 1B build input pinning validated (offline)"
