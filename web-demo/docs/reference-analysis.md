# Reference analysis

This document records what was inspected before and during the build of Web Demo 2.0, at what revision, under which licence, and exactly what was (and was not) taken. It is a record of **text/source-level inspection and live-page checks**, not of a hands-on feature audit of the reference apps.

## 1. Method and limits

- References were inspected by reading repository trees, READMEs, licence files, package manifests and the specific source paths listed below, and by requesting the live sites over HTTP.
- **The two Garuda Linux Mokka screenshots named in the brief were not present in the coding environment.** No copy was available on disk or via the conversation at build time. The visual direction was therefore derived only from the written description in `REFERENCE_INSPIRED_MASTER_PROMPT.md`. Visual fidelity to those screenshots has **not been verified** by anyone. If the screenshots are supplied later, the wallpaper and shell should be reviewed against them.
- No reference repository was cloned into the project and no reference code was executed locally. Findings below are limited to what could be read and to HTTP responses from the live pages.

## 2. Reference summary

| Reference | Location | Revision inspected | Licence position | Used for |
| --- | --- | --- | --- | --- |
| daedalOS | <https://github.com/DustinBrett/daedalOS> · <https://dustinbrett.com/> | `main` @ `ed9c7a54cc50a6e9125333743164830ad56779a5` | **MIT** — `LICENSE` file: *Copyright 2025 Dustin Brett* | Architecture/UX ideas only |
| Web-OS | <https://github.com/ANURAG-PATHAK/Web-OS> · <https://my-portfolio-rouge-ten.vercel.app/> | `main` @ `030f02b7135462e634dacccb5bafab7cb62613f2` | **Ambiguous** — README and `package.json` declare ISC, but the GitHub licence API reported no detected licence and no `LICENSE` file appeared in the root tree at inspection time | Registry/UX ideas only; treated as reference-only |
| Garuda Linux “Mokka” | Referenced by the brief (two screenshots) | Screenshots **unavailable** | Garuda is a separate project; no assets or trademarks used | Written art-direction description only |
| Debian Stable / KDE Plasma | <https://www.debian.org/> · <https://kde.org/plasma-desktop/> | n/a | Separate projects | Named as the planned base and desktop of the future distribution; no code or art used |
| Astra Linux (existing distribution) | n/a | n/a | Separate project | Naming-collision note only |

Live pages returned HTTP 200 at review time.

## 3. daedalOS

### What was inspected

- `README.md`, `LICENSE`, `package.json`
- `contexts/process/directory.ts`, `contexts/process/functions.ts`, `contexts/process/types.ts`
- `contexts/session/index.ts`
- `components/system/Window/RndWindow/*`
- `components/apps/FileExplorer/*`, `components/apps/Terminal/*`

### What was learned

- A **typed process directory** maps stable process ids to metadata and lazily imported components. The launcher, taskbar and desktop shortcuts all read that single directory instead of keeping per-surface app lists.
- **Process functions** own the launch decision: validate the id, decide whether a singleton should be focused/reused or a new instance created, assign geometry and z-order, and keep session state persistent.
- Window geometry and session state are **persisted** and restored after a refresh.
- The **file explorer** is backed by IndexedDB with its own filesystem abstraction, and file associations route a virtual file to an app.
- The **terminal** looks like a real terminal but runs a constrained command layer.

### What was used in Astra OS Web Demo 2.0

Ideas only, re-implemented from scratch:

- `AppManifest` + `APP_MANIFESTS` + lazy components (`src/config/appRegistry.ts`).
- A single `launchApp()` / `openApp()` path shared by launcher, dock, desktop icons, file associations and terminal `open`.
- Persisted window geometry and workspace state (`astra-windows-v1`).
- IndexedDB-backed virtual filesystem (`astra-os-vfs`) with file associations (`src/config/fileAssociations.ts`).
- Allowlisted, non-executing terminal (`src/apps/terminal/interpreter.ts`).

### What was not used

No source files, components, hooks, styles, assets, naming conventions, exact layouts or copy.

## 4. Web-OS

### Licence nuance (recorded deliberately)

At the inspected revision, `README.md` and `package.json` in the repository state the **ISC** licence. However:

- GitHub’s licence API reported **no detected licence** for the repository, and
- no `LICENSE` file was present in the root tree at that revision.

Because the licence could not be confirmed by a licence file, the project was treated as **reference-only** and nothing was copied, adapted or closely paraphrased. The same position is recorded in `ATTRIBUTION.md`.

### What was inspected

- `README.md`, `package.json`
- `apps.config.js`
- `components/screen/desktop.js`, `components/screen/navbar.js`, `components/screen/lock_screen.js`, `components/screen/all-applications.js`
- `components/base/window.js`
- `pages/index.js`

### What was learned

- A **central app registry** (`apps.config.js`) with `id`, `title`, `icon`, `favourite`, `desktop_shortcut` and a screen entry feeds favourites/dock, desktop shortcuts and the all-applications launcher.
- The shell layers the **lock screen**, top bar, desktop and launcher as distinct screen components.
- An “all applications” grid with a shared registry is a clear, low-chrome launcher pattern.

### What was used in Astra OS Web Demo 2.0

Ideas only, re-implemented from scratch:

- Registry flags `pinnedByDefault` and `desktopShortcut` drive dock pins and desktop icons.
- The lock screen → desktop → launcher layering.
- A searchable all-apps launcher grouped by category.

### What was not used

No code, styles, icons, assets, layouts or text.

## 5. Garuda Linux “Mokka” art direction

### What the brief describes

Dark dusk landscape with a silhouetted tree on a ridge, pink/orange sun glow, tiny stars, drifting petals; an extremely slim transparent top panel with centred clock; a centred floating dock with circular icons; a centred dark translucent terminal window with a thin lilac/purple rounded border and small traffic-light controls; palette anchors midnight `#10121e`, graphite `#1a1b2a`, mauve `#a89bce`, lavender `#c8b6ff`, coral `#fa9c9c`, pale text `#f4f0ff`.

### What was done

- Built **four original wallpapers** in CSS/SVG (`Mokka Dusk`, `Polar Study`, `Last Light`, `First Light`) with the dusk mood as the default.
- Built an original Astra mark, window chrome, dock, panels, popovers and 11 app glyphs.
- No Garuda artwork, logo, wallpaper, theme, sound or code was downloaded, traced or imitated asset-for-asset.

### What remains unverified

- Fidelity to the two screenshots cannot be judged because they were not available. The wallpaper composition (ridge, tree, sun, stars, petals) follows the written brief, not a pixel comparison.

## 6. Naming and legal boundaries

- **Astra Linux** is an existing Linux distribution. “Astra OS” in this project is a working name pending clearance; the site, About page, About Astra app and README carry an explicit independence disclaimer. Nothing here is affiliated with Astra Linux, Debian, KDE, C-DAC or the Government of India.
- **Debian** and **KDE Plasma** are named as the planned base and desktop of the future distribution. The browser demo is **not** a KDE Plasma session and uses none of their artwork or code.
- **Project licence:** none chosen yet. Original code, copy and artwork are effectively all-rights-reserved until the owner adds a licence. Third-party packages keep their own licences (see `ATTRIBUTION.md`).

## 7. Brief-to-implementation traceability

| Brief area | Where it lives in Web Demo 2.0 |
| --- | --- |
| Public site + honest status | `src/pages/{Landing,About,Roadmap,Contribute,Privacy,NotFound}.tsx`, `src/config/branding.ts` |
| Typed app registry + single launch path | `src/config/appRegistry.ts`, `src/core/windowStore.ts` (`launchApp`) |
| Window manager, snapping, workspaces, Alt+Tab | `src/core/windowing/*`, `src/core/geometry.ts`, `src/core/shell/{TaskSwitcher,WorkspaceOverview}.tsx` |
| Top panel, dock, launcher, quick settings, notifications, calendar, lock | `src/core/shell/*` |
| Virtual filesystem + Files | `src/core/{filesDb,filesStore,seed,vfsUtils,paths}.ts`, `src/apps/files/FilesApp.tsx` |
| Terminal allowlist + completion | `src/apps/terminal/{interpreter.ts,TerminalApp.tsx}` |
| Notes / Education / Planner | `src/apps/notes/*`, `src/apps/education/*`, `src/apps/planner/*` |
| Browser / Software / Media / Assistant / About | `src/apps/{browser,software,media,assistant,about}/*` |
| Settings, resets, localisation | `src/apps/settings/SettingsApp.tsx`, `src/core/settingsStore.ts`, `src/core/i18n.ts` |
| Security (CSP, sanitisation, validation, bounds) | `vite.config.ts`, `public/_headers`, `src/core/markdown.ts`, `src/core/filesStore.ts`, `src/apps/terminal/interpreter.ts` |
| Accessibility | `src/styles/*`, shell/app markup, `e2e/accessibility.spec.ts`, `docs/accessibility.md` |
| Tests and documentation | `src/tests/*`, `e2e/*`, `README.md`, `docs/*`, `ATTRIBUTION.md` |
| Deviations from the brief | `docs/architecture.md` §Deviations, `docs/known-limitations.md` |
