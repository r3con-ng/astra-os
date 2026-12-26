#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
bash -n scripts/*.sh
bash scripts/validate-build-inputs.sh
python3 -m unittest discover -s tests -v
git diff --check
echo "Phase 1A validation passed"
