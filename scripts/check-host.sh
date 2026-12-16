#!/usr/bin/env bash
set -u
fail=0
check() {
  if command -v "$1" >/dev/null 2>&1; then printf "PASS tool: %s\n" "$1"; else printf "MISSING optional tool: %s\n" "$1"; fi
}
echo "Astra OS Phase 1A host readiness (read-only)"
uname -srm
for tool in git docker qemu-system-x86_64 xorriso mksquashfs; do check "$tool"; done
if [[ -e /dev/kvm ]]; then echo "PRESENT: /dev/kvm"; else echo "ABSENT: /dev/kvm (software emulation possible)"; fi
if docker info >/dev/null 2>&1; then echo "PASS: Docker daemon accessible"; else echo "WARN: Docker daemon unavailable"; fi
echo "No packages installed, host settings changed, or ISO built."
exit "$fail"
