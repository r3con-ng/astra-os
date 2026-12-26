#!/usr/bin/env python3
"""Offline validation of the Phase 1B build input pinning.

Read-only by design: parses build/inputs.lock.json and cross-references
build/Containerfile. No network access, no containers, no builds.

Exits non-zero when any check fails; prints one PASS/FAIL line per check.
"""

import json
import pathlib
import re
import sys

SHA256_RE = re.compile(r"^sha256:[0-9a-f]{64}$")
SHA1_RE = re.compile(r"^[0-9a-f]{40}$")
SNAPSHOT_TS_RE = re.compile(r"^\d{8}T\d{6}Z$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def repo_root() -> pathlib.Path:
    if len(sys.argv) > 1:
        root = pathlib.Path(sys.argv[1])
    else:
        root = pathlib.Path(__file__).resolve().parents[1]
    return root


def main(root: pathlib.Path | None = None) -> int:
    if root is None:
        root = repo_root()
    lock_path = root / "build" / "inputs.lock.json"
    recipe_path = root / "build" / "Containerfile"
    failures: list[str] = []

    def check(name: str, ok: bool, detail: str = "") -> None:
        verdict = "PASS" if ok else "FAIL"
        print(f"{verdict} {name}" + (f": {detail}" if detail else ""))
        if not ok:
            failures.append(name)

    # --- Lock file is present and valid JSON -------------------------------
    if not lock_path.is_file():
        print("FAIL lock file present: build/inputs.lock.json missing")
        return 1
    check("lock file present", True)
    try:
        lock = json.loads(lock_path.read_text())
    except json.JSONDecodeError as exc:
        check("lock file is valid JSON", False, str(exc))
        return 1
    check("lock file is valid JSON", True)
    if not isinstance(lock, dict):
        check("lock root is a JSON object", False, f"got {type(lock).__name__}")
        return 1

    # --- Schema --------------------------------------------------------------
    check("lock schema version", lock.get("schema_version") == 1)
    check("lock retrieval date", bool(DATE_RE.match(str(lock.get("retrieved_on")))))
    check("lock target architecture", lock.get("target_architecture") == "amd64")

    image = lock.get("base_image")
    if not isinstance(image, dict):
        check("base image section is an object", False, "missing or wrong type")
        image = {}
    check("base image reference", image.get("reference") == "debian:trixie-slim")
    check(
        "base image index digest format",
        bool(SHA256_RE.match(str(image.get("index_digest")))),
        str(image.get("index_digest")),
    )
    check(
        "base image platform manifest digest format",
        bool(SHA256_RE.match(str(image.get("platform_manifest_digest")))),
        str(image.get("platform_manifest_digest")),
    )
    check("base image platform", image.get("platform") == "linux/amd64")
    check(
        "base image provenance URL",
        str(image.get("source", "")).startswith("https://hub.docker.com/"),
    )

    apt = lock.get("apt")
    if not isinstance(apt, dict):
        check("apt section is an object", False, "missing or wrong type")
        apt = {}
    check("apt codename", apt.get("codename") == "trixie")
    check(
        "apt snapshot timestamp format",
        bool(SNAPSHOT_TS_RE.match(str(apt.get("snapshot_timestamp")))),
        str(apt.get("snapshot_timestamp")),
    )
    check(
        "apt snapshot base URL",
        str(apt.get("snapshot_base", "")) == "https://snapshot.debian.org/archive/debian",
    )
    release = apt.get("release_metadata")
    if not isinstance(release, dict):
        check("apt release metadata section is an object", False, "missing or wrong type")
        release = {}
    check(
        "apt release metadata hash format",
        bool(SHA256_RE.match(str(release.get("sha256_of_retrieved_inrelease")))),
        str(release.get("sha256_of_retrieved_inrelease")),
    )

    packages = lock.get("packages")
    if not isinstance(packages, dict):
        check("packages section is an object", False, "missing or wrong type")
        packages = {}
    lb = packages.get("live-build")
    if not isinstance(lb, dict):
        check("live-build section is an object", False, "missing or wrong type")
        lb = {}
    check("live-build version", lb.get("version") == "1:20250505+deb13u1")
    check(
        "live-build binary SHA1 format",
        bool(SHA1_RE.match(str(lb.get("binary_sha1")))),
        str(lb.get("binary_sha1")),
    )
    check(
        "live-build depends recorded",
        isinstance(lb.get("depends"), list) and "debootstrap" in lb.get("depends", []),
    )
    check(
        "live-build provenance URLs",
        all(str(s).startswith("https://") for s in lb.get("sources", [])),
    )

    workspace = lock.get("build_workspace")
    if not isinstance(workspace, dict):
        check("build workspace section is an object", False, "missing or wrong type")
        workspace = {}
    check("workspace path space-free", " " not in str(workspace.get("container_path", "/build")))

    # --- Containerfile cross-references --------------------------------------
    if not recipe_path.is_file():
        check("container recipe present", False, "build/Containerfile missing")
        return 1
    check("container recipe present", True)
    recipe = recipe_path.read_text()
    digest = str(image.get("platform_manifest_digest"))
    check("recipe pins platform manifest digest", digest in recipe)
    check(
        "recipe pins snapshot timestamp",
        str(apt.get("snapshot_timestamp")) in recipe,
    )
    check(
        "recipe pins live-build version",
        f'live-build=${{LIVE_BUILD_VERSION}}' in recipe,
    )
    check("recipe default version matches lock", f"LIVE_BUILD_VERSION={lb.get('version')}" in recipe)
    check(
        "recipe workspace matches lock",
        f"WORKDIR {workspace.get('container_path')}" in recipe,
    )
    check("recipe workspace path is space-free", all(
        " " not in line.strip()[len("WORKDIR"):].strip()
        for line in recipe.splitlines()
        if line.strip().startswith("WORKDIR")
    ))

    # --- Isolation and hygiene constraints -----------------------------------
    forbidden = ("--privileged", "--device", "docker run", "-v ", "--volume ",
                 "/dev/", "passwd -", "chmod u+s", "curl ", "wget ", "| sh", "| bash")
    hits = [token for token in forbidden if token in recipe]
    check(
        "recipe contains no obvious privileged/host-mount/download patterns (heuristic)",
        not hits,
        f"unexpected tokens: {hits}" if hits else "",
    )

    print(f"\n{len(failures)} failure(s)")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
