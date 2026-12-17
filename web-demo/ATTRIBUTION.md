# Attribution & licence review

This document records what inspired Astra OS Web Demo 2.0, what was inspected, what was reused (nothing from the reference projects), and the licence position of every third-party component.

## 1. Original work in this repository

Unless listed under “Third-party dependencies” below, everything in `src/`, `public/` and this documentation was written for Astra OS Web Demo 2.0:

- **Brand and UI**: the Astra wordmark and mark (`public/brand/astra-mark.svg`, `src/components/Brand.tsx`), window chrome, panels, popovers, launcher, dock, lock screen and all app interfaces.
- **Artwork and wallpapers**: the four CSS/SVG wallpapers (`Mokka Dusk`, `Polar Study`, `Last Light`, `First Light`) rendered by `src/components/Wallpaper.tsx` + `src/styles/wallpaper.css`, and the four gallery artworks in `src/core/artwork.ts` (`dusk-ridge.svg`, `polar-study.svg`, `ember-valley.svg`, `learning-orbit.svg`).
- **Icons in app glyphs**: built from Lucide icon primitives with original gradients and compositions (`src/components/AppGlyph.tsx`, `src/config/appRegistry.ts`).
- **Copy and data**: all site copy, seed files, six Education lessons and quizzes, 12-item Software catalogue, planner seed tasks, notification copy, Assistant scripted replies and sample data.

No code, styles, images, icons, wallpapers, logos or text were copied from daedalOS, Web-OS, Garuda Linux, KDE, Debian or any other project.

## 2. Reference projects (architecture and UX inspiration only)

### daedalOS

- Repository: <https://github.com/DustinBrett/daedalOS>
- Live site checked: <https://dustinbrett.com/> (HTTP 200 at review time)
- Revision inspected: `main` at `ed9c7a54cc50a6e9125333743164830ad56779a5`
- Licence: **MIT** — the repository `LICENSE` file names *Copyright 2025 Dustin Brett*.
- Paths inspected for architectural understanding:
  - `contexts/process/directory.ts`, `contexts/process/functions.ts`, `contexts/process/types.ts`
  - `contexts/session/index.ts`
  - `components/system/Window/RndWindow/*`
  - `components/apps/FileExplorer/*`, `components/apps/Terminal/*`
- Ideas taken (re-implemented from scratch in React 19 + TypeScript): a typed manifest-driven app registry with lazy-loaded components; a single launch path that validates the app id, decides reuse vs. new instance and allocates geometry/focus/z-index; persisted window geometry; an IndexedDB-backed file explorer with file associations; a taskbar/launcher that read the same process model.
- Not reused: no source files, components, hooks, CSS, assets, naming or exact layouts.

### Web-OS

- Repository: <https://github.com/ANURAG-PATHAK/Web-OS>
- Live site checked: <https://my-portfolio-rouge-ten.vercel.app/> (HTTP 200 at review time)
- Revision inspected: `main` at `030f02b7135462e634dacccb5bafab7cb62613f2`
- Licence note: the repository `README.md` and `package.json` declare **ISC**, but at the inspected revision the GitHub licence API reported no detected licence and no `LICENSE` file appeared in the root tree. Because that declaration could not be confirmed by a licence file, the project was treated as **reference-only** and nothing was copied or adapted from it.
- Paths inspected:
  - `apps.config.js`
  - `components/screen/{desktop,navbar,lock_screen,all-applications}.js`
  - `components/base/window.js`
  - `pages/index.js`
- Ideas taken (re-implemented from scratch): a central app registry (`id`, `title`, `icon`, `favourite`, `desktop_shortcut`, screen entry) feeding launcher and desktop; the lock-screen / top-bar / desktop shell structure; an “all applications” launcher pattern.
- Not reused: no code, styles, icons, assets or layouts.

### Garuda Linux “Mokka” art direction

- The task brief referenced two user-provided Garuda Linux Mokka screenshots. **Those image files were not present in the build environment**, so the visual direction was derived only from the written description in `REFERENCE_INSPIRED_MASTER_PROMPT.md`: dark dusk landscape, silhouetted ridge and tree, pink/orange glow, tiny stars, drifting petals, slim transparent top panel, centred clock, centred floating dock and thin lilac-bordered windows.
- No Garuda Linux code, logos, wallpapers, icons, themes or trademarks were downloaded, traced or reused. “Garuda Linux” and “Mokka” are mentioned only to describe the design brief; Astra OS is not affiliated with or endorsed by the Garuda project.
- Because the screenshots were unavailable, visual fidelity to them has not been verified — see `docs/reference-analysis.md` and `docs/known-limitations.md`.

### Others acknowledged

- **Debian** (<https://www.debian.org/>) and **KDE Plasma** (<https://kde.org/plasma-desktop/>): named only as the planned base and desktop environment of the future distribution. No Debian/KDE artwork or code is used; the demo desktop is not a KDE Plasma session.
- **Astra Linux** (the existing distribution): no affiliation; the Astra OS name is a working title pending trademark clearance.

## 3. Third-party dependencies

Versions below are those installed in `node_modules` at review time (see `package-lock.json` for the exact resolved tree). Licence identifiers are read from each package’s metadata.

### Runtime dependencies (shipped in the bundle)

| Package | Installed | Licence | Use |
| --- | --- | --- | --- |
| `react`, `react-dom` | 19.3.1 | MIT | UI runtime |
| `react-router-dom` | 7.18.7 | MIT | Routing |
| `zustand` | 5.1.0 | MIT | Shell/app state and persistence |
| `idb` | 8.0.4 | ISC | IndexedDB wrapper for the virtual filesystem |
| `zod` | 4.6.7 | MIT | Import/export schema validation |
| `lucide-react` | 0.468.0 | ISC | Icon set |
| `@fontsource-variable/outfit` | 5.3.1 | OFL-1.1 (fonts), MIT (package) | Display font, self-hosted |
| `@fontsource-variable/manrope` | 5.3.2 | OFL-1.1 (fonts), MIT (package) | UI font, self-hosted |
| `@fontsource-variable/jetbrains-mono` | 5.3.1 | OFL-1.1 (fonts), MIT (package) | Monospace font, self-hosted |

Fonts are bundled locally by Vite; the app makes no requests to Google Fonts or any font CDN.

### Development-only dependencies (not shipped)

| Package | Installed | Licence | Use |
| --- | --- | --- | --- |
| `vite` | 7.3.8 | MIT | Dev server and build |
| `@vitejs/plugin-react` | 4.7.0 | MIT | React fast refresh / JSX transform |
| `typescript` | 5.8.3 | Apache-2.0 | Type checking |
| `vitest` | 5.1.2 | MIT | Unit test runner |
| `jsdom` | 26.1.0 | MIT | DOM environment for unit tests |
| `@testing-library/react`, `@testing-library/jest-dom` | 16.3.3 / 6.9.1 | MIT | Component/store test helpers |
| `@playwright/test` | 1.66.0 | Apache-2.0 | End-to-end tests |
| `axe-core` | 4.14.1 | MPL-2.0 | Automated accessibility scans (injected in tests only) |
| `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `globals` | 9.39.5 / 9.39.5 / 8.76.0 / 5.2.0 / 16.5.0 | MIT | Linting |
| `@types/node`, `@types/react`, `@types/react-dom` | 26.6.12 / 19.3.4 / 19.3.0 | MIT | Type definitions |

- `axe-core` is MPL-2.0; it is used only by the Playwright test harness (`e2e/accessibility.spec.ts`) and is not imported by application code or included in `dist/`.
- Lucide is ISC-licensed and includes icons derived from Feather (MIT).
- No GPL/AGPL/SSPL libraries are used in this demo.

## 4. Assets and fonts summary

- **Wallpapers and gallery art**: original CSS/SVG authored in this repository; no external images, stock photos or traced references.
- **Icons**: Lucide via `lucide-react` (ISC), plus the original Astra brand SVG in `public/brand/astra-mark.svg`.
- **Fonts**: Outfit, Manrope and JetBrains Mono under the SIL Open Font License 1.1, bundled locally through `@fontsource-variable`.
- **Sounds/audio**: none included.

## 5. Licence of this project

No licence file has been added to this working copy yet. Until the project owner selects and adds a licence, treat the original Astra OS code, copy and artwork as **all rights reserved**; do not redistribute or deploy without the owner’s approval. Nothing in this folder has been committed, pushed or deployed.

If a licence is added later, the third-party notices above (especially MIT, ISC, Apache-2.0, MPL-2.0 and OFL-1.1 obligations for dependencies and fonts) still apply.
