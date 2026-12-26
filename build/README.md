# Phase 1B build environment inputs

Immutable inputs and the versioned recipe for the Astra OS isolated Debian
build environment (issue #4). Everything here is validated statically;
**no container has been run, no image pulled and no ISO built** as part of
AST-001.

| File | Purpose |
|---|---|
| `inputs.lock.json` | Machine-checkable manifest of verified inputs |
| `Containerfile` | Versioned environment recipe with digest, snapshot and package pins |

Provenance of every value in `inputs.lock.json` is documented in
[docs/phase-1b-inputs.md](../docs/phase-1b-inputs.md).

## Validate (offline, no network)

```sh
bash scripts/validate-build-inputs.sh
```

## Build (requires maintainer approval — downloads pinned inputs)

```sh
bash scripts/build-env.sh           # dry run: validates inputs, prints the planned command
bash scripts/build-env.sh --execute # approved environments only
```

`--execute` refuses to run unless the Docker daemon reports rootless
security options, matching the Phase 1B checklist requirement for a
rootless workflow; it performs no downloads in any other case.

The recipe enforces a space-free `/build` workspace because live-build
rejects paths containing spaces. Do not edit pins in `Containerfile` without
updating the lock and re-running the validator.
