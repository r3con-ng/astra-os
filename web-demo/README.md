# Astra OS — Web Demo 2.0

![Astra OS Web Demo 2.0 announcement](public/brand/web-demo-2-announcement.png)

A public concept site and a fully interactive **browser desktop simulation** for Astra OS, a proposed India-first, student-focused Linux distribution built on Debian Stable + KDE Plasma.

> **Honest status: Phase 1A infrastructure alpha.** There is **no bootable ISO, installer, real package archive or kernel** yet. Everything on `/demo` is a web simulation. Toggles do not change your device, “installs” do not install software, and the Terminal never starts a shell.

- Public repository: <https://github.com/r3con-ng/astra-os>
- **Live web demo:** <https://astra-os-web-demo.vercel.app/>
- **Interactive desktop:** <https://astra-os-web-demo.vercel.app/demo>
- Design direction: a dark dusk identity inspired by the Garuda Linux Mokka art direction described in the brief, rebuilt with original Astra colours, artwork and UI.
- Everything in this project runs locally in the browser. No backend, no accounts, no analytics, no API keys.

![status](https://img.shields.io/badge/status-Phase%201A%20infrastructure%20alpha-c8b6ff) ![simulation](https://img.shields.io/badge/desktop-browser%20simulation-fa9c9c)

---

## Routes

| Route | What it is |
| --- | --- |
| `/` | Landing page: honest status (“Real today” / “Not built yet”), desktop preview CTA, feature cards for the 11 demo apps, design idea, roadmap, GitHub CTA. |
| `/demo` | The interactive desktop: lock screen, welcome card, top panel, launcher, dock, three workspaces, window manager and 11 apps. |
| `/about` | Real project status, AI-assisted / human-reviewed engineering, independence and naming disclaimer, links to GitHub. |
| `/roadmap` | Phase 0 → Phase 1A (current) → 1B → v0.1 → v0.2 → v1.0 with exit criteria and explicit non-goals. |
| `/contribute` | Six concrete ways to help, how the team works, and what is not being asked for yet. |
| `/privacy` | Exactly what is stored in the browser and how to erase it. |
| `/404` (any unknown path) | Friendly not-found page inside the site layout. |

The repository root uses React Router with a catch-all `*` route; `public/_redirects` supplies the same SPA fallback for static hosts such as Netlify or Cloudflare Pages.

## What works in the demo

**Desktop shell**

- Lock screen with live clock/date, click or `Enter`/`Space` unlock, and “Browser simulation” disclosure.
- First-run welcome card linking to a sample note in Files.
- 32px top panel: Astra menu, Workspaces (overview), active app title, centred localised clock/date with calendar popover, “Browser simulation” chip, quick settings, notifications with unread count.
- Centred floating dock: pinned and running apps, active ring, hover tooltips, dock context menu (new window where multi-instance, restore, pin/unpin, move, close), drag-to-reorder, Show desktop, optional fullscreen from Quick settings.
- Searchable category launcher (`Shift+Esc` or dock/Dock/Astra buttons) with recent apps, category filters, arrow-key navigation, `Enter` to open, `Esc` to close, plus Lock / Restart demo / Back to site actions.
- Three isolated workspaces with a workspace overview (`Ctrl+Alt+ArrowUp` or Workspaces button), per-workspace windows, and `Ctrl+Alt+ArrowLeft/Right` switching.
- Window manager: lazy-loaded apps, drag to move, eight-direction resize, snap to left/right half or maximise by dragging to edges/top, maximise/restore via button or window menu, minimise to dock, focus/z-order, viewport clamping on resize, mobile launch as maximised windows.
- `Alt+Tab` task switcher (hold `Alt`, tap `Tab`, release to focus), `Ctrl+Alt+T` Terminal, `Ctrl+Alt+D` Show desktop, `Ctrl+Alt+L` Lock demo.
- Quick settings: simulated Wi-Fi/Bluetooth, night light tint, reduce motion, brightness/volume sliders, wallpaper picker, theme and accent pickers, fullscreen toggle — all labelled as simulation.
- Notification centre (seed notifications, mark all read, dismiss, clear), toasts, desktop right-click menu, desktop icons (select then open, or `Enter`), calendar month navigation.
- Settings: theme (dark/light), five accents, four original wallpapers, dock size, show-welcome-card-again, night light, reduce motion, high contrast, larger dock targets, language (English / हिन्दी), 24-hour clock and seconds, keyboard-shortcut help (with a button to open the full guide in Browser), Assistant opt-in, storage summary, scoped resets.

**Apps (all lazy-loaded through one typed registry)**

| App | Implemented behaviour |
| --- | --- |
| **Files** | Virtual workspace on IndexedDB (`astra-os-vfs`), seeded folders/files, breadcrumbs and places, list/grid view, preview pane (text, Markdown, images, metadata), create folder/file, rename, copy/cut/paste, trash/restore/delete forever/empty trash, search, upload from the device, validated JSON export/import. |
| **Terminal** | Safe learning sandbox with a typed allowlist: `help`, `ls`, `cd`, `pwd`, `cat`, `mkdir`, `touch`, `rm` (moves to Trash), `echo`, `tree`, `open`, `history`, `astrafetch`/`neofetch`, `whoami`, `date`, `uname`, `clear`, plus `Tab` completion. Rejects shell operators, `sudo`, `su` and unknown commands; never evaluates code. |
| **Notes** | Markdown notes stored in the shared VFS, preview by default, Write/Preview modes, autosave, search, new/rename/export/trash, sanitised Markdown rendering. **Export note** downloads the current draft as a real file. |
| **Education** | Six offline lessons across three tracks (Python Foundations, Linux & Your Computer, Digital Life) with quizzes, explanations, pass/fail feedback and locally persisted progress. |
| **Planner** | Month calendar with per-day tasks, add task (title, subject, due date, priority), complete/uncomplete, filters, delete, local persistence. |
| **Browser** | Clearly labelled simulation: curated internal `astra://` pages (home, project, roadmap, status, guide, privacy, virtual files), address bar with back/forward, external-link interstitial with `noopener noreferrer nofollow` link, invalid-address notice. |
| **Software** | 12-item study catalogue with search/category filters, clearly labelled “Install (simulated)” progress and remove, installed tab, local persistence. |
| **Media** | Gallery of four original Astra artworks plus imported images from Files → Pictures, filters, modal viewer with keyboard navigation, empty states. |
| **Settings** | See shell list above; plus scoped resets with confirmation dialogs. |
| **Assistant** | Off by default. Opt-in gate, scripted local replies matched by keywords, simulated thinking delay, suggested prompts, honest fallback, clear conversation, turn off again. No network calls. |
| **About Astra** | Honest status, GitHub links, independence and naming disclaimer, AI-assisted/human-reviewed note. |

**Persistence**

- IndexedDB database `astra-os-vfs` (stores `files` and `meta`), with an in-memory fallback and an explicit storage warning when IndexedDB is unavailable.
- `localStorage` keys (Zustand `persist`): `astra-settings-v1`, `astra-windows-v1`, `astra-notifications-v1`, `astra-dock-v1`, `astra-learning-v1`, `astra-planner-v1`, `astra-software-v1`.
- Reloading `/demo` re-locks the screen; unlocked windows, settings, files, notes, tasks, simulated installs and lesson progress are restored. **Reset everything** in Settings → Privacy & data clears all demo data in place with confirmation.

## Getting started

Requirements: Node.js 20.19+ (or 22.12+) and npm. The verified environment used Node 26 and Chromium at `/usr/bin/chromium`.

```bash
npm install
npm run dev        # Vite dev server, usually http://localhost:5173
npm run build      # typecheck + production build into dist/
npm run preview    # serve dist/ locally
```

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite dev server (the strict build-time CSP meta tag is not injected in dev). |
| `npm run build` | `tsc --noEmit` then `vite build` with the CSP meta plugin. |
| `npm run preview` | Serve the production build with `vite preview`. |
| `npm run typecheck` | Strict TypeScript check across `src`, `e2e` and config files. |
| `npm run lint` | ESLint 9 flat config over all `.ts`/`.tsx` files. |
| `npm run test` | Vitest unit/store tests (jsdom). |
| `npm run e2e` | Build, then run Playwright against `vite preview` on `127.0.0.1:4173`. |

Playwright uses `/usr/bin/chromium` when it exists (override with `PLAYWRIGHT_CHROMIUM_EXECUTABLE`); otherwise it falls back to Playwright’s own browser. The config starts `npm run preview` automatically (or reuses an existing server on port 4173).

### Verified results (last local run)

| Gate | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed (0 errors, 0 warnings) |
| `npm run test` | **92 passed** across 6 files (`geometry`, `paths`, `markdown`, `interpreter`, `filesStore`, `stores`) |
| `npm run build` | Passed (`tsc --noEmit && vite build`); main JS bundle ≈ 586 kB (≈ 181 kB gzip), CSS ≈ 201 kB (≈ 38 kB gzip) |
| `npm run e2e` | **42 passed** across 7 spec files (public site, shell, apps-core, apps-more, persistence, accessibility, mobile) — see `docs/test-plan.md` |

No real-device, screen-reader, Lighthouse or cross-browser browser testing has been performed; see `docs/known-limitations.md`.

## Project structure

```
Web Demo 2.0/
├─ index.html
├─ vite.config.ts              # React plugin, build-only CSP meta plugin, Vitest config
├─ playwright.config.ts        # chromium, preview web server on 4173, 2 workers
├─ public/
│  ├─ brand/astra-mark.svg     # original Astra mark
│  ├─ _headers                 # CSP + security headers for static hosts
│  └─ _redirects               # SPA fallback for static hosts
├─ e2e/                        # Playwright specs (site, shell, apps, persistence, a11y, mobile)
├─ src/
│  ├─ main.tsx                 # fonts + global CSS + React root
│  ├─ app/                     # App.tsx, router.tsx
│  ├─ config/                  # branding, appRegistry, fileAssociations, wallpapers
│  ├─ types/index.ts           # AppManifest, WindowInstance, VfsNode, AppPayload, …
│  ├─ core/
│  │  ├─ shell/                # Desktop, TopPanel, Dock, Launcher, LockScreen, popovers, overview, switcher…
│  │  ├─ windowing/            # WindowManager, WindowFrame, SnapOverlay
│  │  ├─ geometry.ts           # work area, default/snap/maximised rects, resize, clamp, snapZoneAt
│  │  ├─ windowStore.ts        # windows, focus, z-order, workspaces, persistence
│  │  ├─ filesStore.ts / filesDb.ts / vfsUtils.ts / seed.ts / paths.ts
│  │  ├─ settingsStore.ts / dockStore.ts / notificationStore.ts / uiStore.ts
│  │  ├─ markdown.ts / i18n.ts / format.ts / hooks.ts / artwork.ts
│  ├─ apps/                    # 11 apps + their local stores/scripts/lessons/catalogues
│  ├─ components/              # Brand, AppGlyph, FileGlyph, Wallpaper, Modal, ErrorBoundary
│  ├─ site/                    # SiteLayout (public site chrome)
│  ├─ pages/                   # Landing, About, Roadmap, Contribute, Privacy, NotFound, Demo
│  ├─ styles/                  # tokens, base, wallpaper, landing, shell, apps (plain global CSS, prefixed)
│  └─ tests/                   # Vitest unit tests
├─ docs/                       # reference analysis, architecture, design system, security, a11y, test plan, limitations, contracts
├─ ATTRIBUTION.md
├─ WEB_DEMO_MASTER_PROMPT.md
└─ REFERENCE_INSPIRED_MASTER_PROMPT.md
```

## Architecture in brief

- **Vite + React 19 + TypeScript strict**, React Router, Zustand and `idb`; Zod validates the import/export schema; Lucide supplies icons; fonts are self-hosted via `@fontsource-variable`.
- **One registry, one launcher path.** `src/config/appRegistry.ts` defines every `AppManifest` (id, names, category, description, gradient, default/min size, `singleInstance`, `pinnedByDefault`, `desktopShortcut`, extensions, capabilities, lazy component). Launcher, dock, desktop shortcuts, file associations and Core functions all go through `launchApp()` / `useWindowStore.openApp()`.
- **Windowing** is implemented in React/pointer events (`WindowFrame.tsx`) around pure geometry helpers in `src/core/geometry.ts`, so drag/resize/snap/clamp behaviour is unit-testable. Apps are wrapped in an app-level `ErrorBoundary`.
- **VFS** keeps metadata and small text/image content in IndexedDB; stores perform transactional updates and fall back to memory if IndexedDB is unavailable. Every operation returns a typed `{ ok, error?, … }` result consumed by the UI.
- **Security** relies on a strict CSP (build-time meta tag + `_headers`), no network calls, no `eval`/`new Function`, an escaping-first Markdown renderer, Zod-validated JSON imports, bounded uploads/imports, a terminal allowlist and safe external links. Details and caveats are in `docs/security.md`.
- **Deviations from the reference brief:** plain global CSS with strict prefixes instead of CSS Modules; CSS transitions/keyframes instead of the Motion library (not installed); some files are consolidated compared with the example tree in the brief (for example `geometry.ts` is in `src/core/`, not `src/core/windowing/`); global dialog styles live in `base.css`/`shell.css`. All deviations and their rationale are documented in `docs/architecture.md` and `docs/known-limitations.md`.

## Documentation

- [docs/reference-analysis.md](docs/reference-analysis.md) — upstream projects studied, licences, exact paths, what was and was not reused.
- [docs/architecture.md](docs/architecture.md) — ADRs, module map, state/persistence, app launch contract, VFS, routing.
- [docs/design-system.md](docs/design-system.md) — palette, typography, motion, wallpapers, responsive rules, originality.
- [docs/interaction-contracts.md](docs/interaction-contracts.md) — exact launch/window/input/VFS/terminal contracts and keyboard map.
- [docs/security.md](docs/security.md) — threat model, CSP, sanitisation, validation, terminal sandbox, privacy.
- [docs/accessibility.md](docs/accessibility.md) — implemented a11y features, axe-core results and honest gaps.
- [docs/test-plan.md](docs/test-plan.md) — test strategy, coverage, exact commands, results and regression fixes.
- [docs/known-limitations.md](docs/known-limitations.md) — everything this demo is not, plus legal/naming caveats.
- [ATTRIBUTION.md](ATTRIBUTION.md) — credits and licence review.
- [WEB_DEMO_MASTER_PROMPT.md](WEB_DEMO_MASTER_PROMPT.md) — the working engineering brief for this edition.

## Independence, privacy and licence

Astra OS is an **independent educational project**. It is not affiliated with Debian, KDE, C-DAC, the Government of India, or the existing Astra Linux distribution. “Astra OS” is a working name pending clearance.

The demo stores data only in this browser (IndexedDB + `localStorage`) and never sends it anywhere. Storage is not encrypted; see `docs/security.md`.

No project licence has been chosen yet. Third-party packages remain under their own permissive licences (MIT/ISC/OFL) — see `ATTRIBUTION.md`. Nothing has been committed, pushed or deployed from this working copy.
