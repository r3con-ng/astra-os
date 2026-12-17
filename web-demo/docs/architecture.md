# Architecture

Web Demo 2.0 is a static single-page React application. It has two faces that share one bundle and one set of design tokens:

1. **The public site** (`/`, `/about`, `/roadmap`, `/contribute`, `/privacy`, `*`) — a dark, editorial concept site inside `SiteLayout`.
2. **The desktop simulation** (`/demo`) — a fixed-viewport desktop shell (lock screen, panel, dock, launcher, windows, workspaces, 11 apps) rendered by `Desktop` inside `src/pages/Demo.tsx`.

There is no server, database, background process or external API. All “system” behaviour is simulated in the browser against local state and browser storage.

## 1. Technology

| Layer | Choice |
| --- | --- |
| Build | Vite 7 (`@vitejs/plugin-react`), target `es2022` |
| UI | React 19 function components and hooks |
| Language | TypeScript strict (`tsc --noEmit` covers `src`, `e2e`, `vite.config.ts`, `playwright.config.ts`) |
| Routing | React Router 7 (`createBrowserRouter`) |
| Shell/app state | Zustand 5, `persist` middleware for `localStorage` stores |
| Virtual filesystem | IndexedDB via `idb` 8, in-memory mirror + fallback |
| Validation | Zod 4 for JSON import/export |
| Icons | `lucide-react` |
| Fonts | `@fontsource-variable/{outfit,manrope,jetbrains-mono}`, bundled locally |
| Styling | Plain global CSS with tokens and strict prefixes (no CSS framework, no CSS Modules) |
| Unit tests | Vitest 5 + jsdom + Testing Library |
| E2E / a11y | Playwright 1.66 (Chromium) + axe-core 4.14 |
| Lint | ESLint 9 flat config, `typescript-eslint`, `react-hooks` |

## 2. Architecture decisions (ADRs)

### ADR-01 — Registry-driven app launch, one launch path

**Decision.** `src/config/appRegistry.ts` exports `APP_MANIFESTS` (typed `AppManifest[]`), `APP_MANIFEST_MAP`, `APP_ICONS` and `isAppId`. `useWindowStore.openApp(appId, options?)` is the only code that creates windows, wrapped by `launchApp(appId, payload?)`. The launcher, dock, desktop icons, file associations, Browser `astra://` links, Terminal `open`, Education and Settings all call `launchApp`.

**Why.** It removes duplicated app lists and guarantees consistent single-instance reuse, recent-app tracking, geometry, focus and persistence.

**Consequences.** Adding an app means adding one manifest with a lazy component; an unknown id is rejected with a console warning and `null` return.

### ADR-02 — Separate Zustand stores per concern

**Decision.** Shell stores live in `src/core/`: `windowStore` (windows/focus/workspaces), `settingsStore` (appearance, locale, simulated hardware, assistant opt-in), `dockStore` (pins/recent), `notificationStore`, `uiStore` (panels, launcher state, toasts, desktop selection, context menu). App-owned persisted stores live beside their app: `progressStore` (Education), `plannerStore`, `softwareStore`. Only persisted slices are written to `localStorage` via `partialize`.

**Why.** Persistence keys stay small and stable; UI-only state (open panel, toast queue, transient search text) is never written.

**Consequences.** Reset logic must touch several stores; Settings does this explicitly in one place (`SettingsApp.tsx`).

### ADR-03 — Hand-written window manager around pure geometry

**Decision.** `WindowFrame.tsx` attaches pointer handlers for dragging and eight resize handles, listens for `pointermove`/`pointerup` on the window, and commits through store actions (`moveWindow`, `resizeWindow`, `updateWindowRect`, `snapWindow`, `toggleMaximize`, …). All arithmetic lives in pure functions in `src/core/geometry.ts`: work area, default rect + cascade, maximise/snap rects, resize clamping, edge detection (`snapZoneAt`), `fitRect`, `clampAllWindows`, workspace cycling. A drag that starts from a maximised/snapped window restores to a proportional free rect before moving. `SnapOverlay` renders through a portal to `document.body` with a live preview.

**Why.** Snapping, clamping and viewport changes are deterministic and unit-testable in jsdom without a browser layout engine. The brief’s `react-rnd` was optional.

**Consequences.** Pointer capture and gesture edge cases are ours to maintain; they are covered by Playwright drag tests and geometry unit tests.

### ADR-04 — IndexedDB VFS with memory mirror and fallback

**Decision.** `filesDb.ts` opens `astra-os-vfs` (version 1, stores `files` keyPath `id` and `meta`). `filesStore.ts` holds `nodes: Record<string, VfsNode>` and keeps IndexedDB in sync after local mutations; on init it loads from IndexedDB or seeds the demo workspace once (guarded by `meta['seeded-v1']`). If IndexedDB fails (private modes, blocked storage), the store falls back to memory and surfaces a storage warning. The VFS does not use `localStorage`; that is reserved for the small Zustand-persisted stores in the table below.

**Why.** IndexedDB gives room for images and imported text; an in-memory mirror makes reads synchronous for rendering, search and terminal lookups, and lets unit tests run under jsdom.

**Consequences.** Writes are sequential and awaited; a failed IndexedDB write does not roll back the in-memory mirror (reload may lose that change). Content is capped (see `docs/security.md` and `docs/known-limitations.md`).

### ADR-05 — Persistence keys are versioned and never auto-migrated across incompatible shapes

**Decision.** Every persisted store uses a `-v1` key and `version: 1`:

| Key | Owner | Persisted fields |
| --- | --- | --- |
| `astra-settings-v1` | `settingsStore` | theme, accent, wallpaper, reduceMotion, locale, dockSize, nightLight, highContrast, volume, brightness, wifi, bluetooth, showSeconds, clock24, assistantEnabled, welcomeDismissed |
| `astra-windows-v1` | `windowStore` | windows, focusedId, currentWorkspace, nextZ, openCounter |
| `astra-notifications-v1` | `notificationStore` | notification items |
| `astra-dock-v1` | `dockStore` | pinned app ids, recent app ids |
| `astra-learning-v1` | `progressStore` | per-lesson best score/completion |
| `astra-planner-v1` | `plannerStore` | tasks |
| `astra-software-v1` | `softwareStore` | simulated installed ids |

**Why.** Resetting a single store is a key removal; a schema change bumps the key and naturally discards stale state.

**Consequences.** No migration layer exists yet (version 1 only). Unknown/corrupt persisted state is whatever Zustand’s default merge produces; reset is the recovery path.

### ADR-06 — Build-time CSP meta tag plus static-host headers

**Decision.** `vite.config.ts` exports `CONTENT_SECURITY_POLICY` and a `cspMetaPlugin` applied only at build time; it injects `<meta http-equiv="Content-Security-Policy">` into `dist/index.html`. `public/_headers` repeats the policy and adds supporting headers for hosts that support them, and `public/_redirects` provides SPA fallback.

**Why.** A static host with no header control still gets the CSP; dev mode keeps Vite’s inline HMR preamble working because the plugin has `apply: 'build'`.

**Consequences.** The exact policy is listed in `docs/security.md`. `style-src` still allows `'unsafe-inline'` because React sets inline `style` attributes for window geometry; scripts are `'self'` only.

### ADR-07 — Escaping-first Markdown renderer

**Decision.** `src/core/markdown.ts` escapes all HTML first, then applies a small Markdown subset, allowing only `http:`, `https:`, `mailto:` and fragment links. Code spans are protected with a private-use sentinel that is stripped from input. There is no raw-HTML mode. Notes previews use `dangerouslySetInnerHTML` only on this renderer’s output.

**Why.** Avoids an HTML sanitiser dependency and removes the usual XSS surface in notes, lessons and file previews.

### ADR-08 — Terminal is a typed interpreter, not a shell

**Decision.** `interpreter.ts` tokenises (quoted strings respected), rejects shell operators with a regex, splits allowed commands, and returns `{ lines, cwd?, clear? }`. No `eval`, `Function`, child process or dynamic import exists. `completeInput(input, cwd)` is a pure function used by the Terminal on `Tab`.

### ADR-09 — Plain global CSS with tokens and prefixes

**Decision.** `src/styles/` contains `tokens.css` (palette, type, shape, motion), `base.css` (reset, buttons, fields, modal/global primitives, reduced-motion rule), `wallpaper.css`, `landing.css` (site), `shell.css` (desktop chrome, windows, popovers, workspaces), `apps.css` (all apps). Component classes use prefixes by surface (`landing-`, `site-`, `page-`, `win-`, `dock-`, `launcher-`, `files-`, `edu-`, …). Theme-dependent values are CSS custom properties overridden on `.desktop-root[data-theme='light']` and by `data-locale`/accent attributes.

**Why.** No CSS Module plumbing is needed for the many state-dependent shell classes; theming is a single cascade boundary.

**Consequences.** Class-name discipline is manual, and `apps.css` and `shell.css` are large single files. This is a documented deviation from the brief’s CSS Modules request.

### ADR-10 — Lazy apps, error isolation

**Decision.** Each manifest’s `component` is `lazy(() => import(...))`. `WindowFrame` wraps the suspended app in `ErrorBoundary` with a “Try again” reset and shows a loading placeholder. The root app is also wrapped in an `ErrorBoundary`. Router errors use `RouterError`.

**Why.** The desktop shell loads without pulling all 11 apps; a crash in one app stays inside its window.

### ADR-11 — No service worker

**Decision.** No PWA manifest, no service worker and no offline caching were added, even though the site is fully static and needs no network once loaded.

**Why.** A service worker can serve stale builds after deployment and adds a caching failure mode that is hard to verify in a local-only build. The brief for this edition did not require installability. This limitation is stated on the site and in `docs/known-limitations.md`.

### ADR-12 — Shell localisation via a small dictionary

**Decision.** `src/core/i18n.ts` contains 62 keys (`en`/`hi`) covering the lock screen, top panel, launcher, dock, quick settings, notifications, overview, switcher, calendar and Settings shell labels. `useI18n()` reads `locale` from settings. App bodies remain English-first and Settings says so.

## 3. Module map

```
index.html                     # title, meta, root div
vite.config.ts                 # react plugin, cspMetaPlugin, Vitest config
playwright.config.ts           # chromium, 1440×900, 2 workers, preview :4173
public/
  brand/astra-mark.svg         # original mark
  _headers                     # CSP + security headers (static hosts)
  _redirects                   # SPA fallback
src/
  main.tsx                     # fonts + styles + React root
  app/{App.tsx,router.tsx}     # RouterProvider; routes + RouterError
  types/index.ts               # AppId, AppManifest, WindowInstance, VfsNode, …
  config/
    branding.ts                # BRAND, REPO_STATS, PRINCIPLES, ROADMAP, APP_COPY
    appRegistry.ts             # APP_MANIFESTS, APP_MANIFEST_MAP, APP_ICONS, isAppId
    fileAssociations.ts        # extension → app, MIME, MAX_IMPORT_BYTES, payloads
    wallpapers.ts              # WALLPAPERS palettes, ACCENTS
  core/
    geometry.ts                # work area, placement, snap, resize, clamp
    windowStore.ts             # windows/focus/workspaces + launchApp()
    settingsStore.ts           # persisted settings
    dockStore.ts               # pinned + recent apps
    notificationStore.ts       # notifications
    uiStore.ts                 # panels, toasts, context menu, desktop selection
    filesDb.ts                 # IndexedDB open/read/write helpers
    filesStore.ts              # VFS state + operations + reset
    vfsUtils.ts                # tree helpers (childrenOf, findByPath, buildPath…)
    seed.ts                    # demo workspace
    paths.ts                   # HOME_PATH, normalizePath, compactHome, parentPath
    markdown.ts                # escape-first renderer + plain-text summary
    format.ts, hooks.ts        # cx, formatBytes, useMediaQuery, usePrefersReducedMotion
    artwork.ts                 # four original gallery SVG artworks
    i18n.ts                    # en/hi dictionary + useI18n
    shell/                     # Desktop, LockScreen, WelcomeCard, TopPanel, Dock, Launcher,
                               # QuickSettings, NotificationCenter, CalendarPopover, TaskSwitcher,
                               # WorkspaceOverview, DesktopIcons, DesktopContextMenu, Toasts
    windowing/                 # WindowManager, WindowFrame, SnapOverlay
  apps/
    files/FilesApp.tsx
    terminal/{TerminalApp.tsx,interpreter.ts}
    notes/NotesApp.tsx
    education/{EducationApp.tsx,lessons.ts,progressStore.ts}
    planner/{PlannerApp.tsx,plannerStore.ts}
    browser/BrowserApp.tsx
    software/{SoftwareApp.tsx,catalog.ts,softwareStore.ts}
    media/MediaApp.tsx
    settings/SettingsApp.tsx
    assistant/{AssistantApp.tsx,script.ts}
    about/AboutApp.tsx
  components/                  # AppGlyph, Brand, ErrorBoundary, FileGlyph, Modal, Wallpaper
  site/SiteLayout.tsx          # public header/nav/footer, mobile menu, skip link
  pages/                       # Landing, About, Roadmap, Contribute, Privacy, NotFound, Demo
  styles/                      # tokens, base, wallpaper, landing, shell, apps
  tests/                       # 6 Vitest files + setup
e2e/                           # 7 Playwright specs + helpers.ts
docs/                          # this set of documents
```

## 4. Routing

`src/app/router.tsx` uses `createBrowserRouter` with `SiteLayout` wrapping `/`, `/about`, `/roadmap`, `/contribute`, `/privacy`, and a catch-all `*` rendering `NotFound`. `/404` can be visited directly (it matches the catch-all) and any unknown path renders the 404 page inside the site chrome. `/demo` is a standalone route (no site chrome) rendering `Demo` → `Desktop`.

`Demo.tsx` sets `document.documentElement.lang` from the selected locale while mounted and restores it on unmount; it also renders a small `.demo-exit` link back to `/` with an accessible title (“Back to site”). A skip link on the site jumps to `#main`.

## 5. Desktop boot sequence

1. `Demo` mounts `Desktop`; `locked` starts `true` on every page load (lock state is intentionally **not** persisted).
2. `Desktop` calls `useFilesStore.getState().init()` (opens IndexedDB or falls back, seeds if needed) and `useWindowStore.getState().clampToViewport()`.
3. `LockScreen` shows the clock/date and unlocks on click or `Enter`/`Space`; unlocking reveals the desktop (welcome card first on a fresh profile).
4. If `welcomeDismissed` is false, `WelcomeCard` is shown over the desktop with “Open a sample note” (launches Notes with the seeded note) and a dismiss button. Dismissing persists `welcomeDismissed: true`.
5. Global shell shortcuts are only active while unlocked **and** the welcome card has been dismissed (or the user is interacting inside the launcher, which handles its own keys and calls `preventDefault`).
6. The wallpaper `Wallpaper` component draws the active wallpaper from `wallpapers.ts` (CSS/SVG layers, `data-variant` attribute); stars/petals pause under reduced motion.

## 6. State and persistence flow

```
 user action ──► component handler ──► store action ──► Zustand set()
                                              │
                                              ├─► subscribed components re-render
                                              ├─► persist middleware → localStorage (partialized)
                                              └─► filesStore: memory mirror + IndexedDB write
```

- `windowStore` persists windows (with rects, restore rects, snap, workspace, payload) so open apps and positions survive a reload. Because windows are re-created lazily on reload, app-local React state (e.g. an unsaved Terminal scrollback) is not restored — only the window and its payload.
- `toast()` lives in `uiStore` and renders at desktop root (`.toasts`) so messages are visible above windows.
- Reset paths in Settings → Privacy & data (each requires confirmation in a modal, and each shows its own success toast):
  - **Reset appearance** → `settingsStore.resetAppearance()` (theme, accent, wallpaper, reduce motion, dock size, night light, high contrast) → toast “Appearance reset”. Files, tasks and progress are untouched.
  - **Reset virtual files** → `filesStore.resetFiles()` (deletes and reseeds the IndexedDB VFS) → toast “Virtual files reset”. Preferences, planner tasks and learning progress are untouched.
  - **Reset preferences** → `settingsStore.resetAllSettings()` + `dockStore.resetDock()` (pins back to defaults, recents cleared) + `notificationStore.reset()` (seed notifications restored) → toast “Preferences reset”. Files are kept.
  - **Reset everything** → `filesStore.resetFiles()` + `settingsStore.resetAllSettings()` + `dockStore.resetDock()` + `notificationStore.reset()` + `progressStore.resetProgress()` + `plannerStore.resetTasks()` (back to seed tasks) + `softwareStore.resetSoftware()` (no simulated installs) + close panels/context menu + `windowStore.closeAll()` → toast “Demo reset to a fresh start”.

## 7. Windowing model

`WindowInstance` fields: `id`, `appId`, `title`, `workspace` (0–2), `z`, `rect {x,y,width,height}`, optionally `restoreRect`, `snappedRect?`, `maximized`, `snap: 'left' | 'right' | 'maximized' | null`, `minimized`, `payload?`, `openedAt`.

- `WindowManager` renders **all** windows across workspaces so component state survives workspace switches and minimisation; only windows in the active workspace are visible (`WorkspaceOverview` shows per-workspace thumbnails).
- `geometry.ts` constants: `TOP_PANEL_HEIGHT = 32`, `DOCK_SPACE = 86`, `EDGE_GAP = 10`, `MOBILE_BREAKPOINT = 640`. The mobile work-area bottom inset is `74` (dock strip), reserving room for the 44px-target dock.
- `snapZoneAt(pointerX, pointerY, viewport)`: top edge (≤ 36px) → maximise; left 28px → left half; right 28px → right half; `null` below 640px width.
- Focus: clicking a window or calling `focusWindow` raises `z` to `nextZ + 1`, sets `focusedId` and switches to its workspace. Closing focuses the top-most remaining visible window. `cycleFocus` and the `Alt+Tab` switcher operate on non-minimised windows in the current workspace sorted by `z`.
- Resize: 8 handles (`n,s,e,w,ne,nw,se,sw`); `resizeWindow` clamps to manifest `minSize` and the work area.

## 8. VFS design

- Node shape: `{ id, parentId, name, kind: 'folder' | 'file', mime?, content?, size, createdAt, updatedAt, trashedAt? }`. System folders use fixed ids (`root`, `home`, `student`, `dir-documents`, …) so seed data and associations are stable.
- Seed tree: `Home (student)` with `Documents` (incl. `welcome.md`), `Downloads`, `Pictures`, `Projects`, `Education` (notes for lessons) and Trash (one pre-trashed item for demonstration), plus files such as notes, a Python starter, tasks CSV, etc. (see `src/core/seed.ts`).
- Name sanitisation strips path separators and unsafe characters, trims, caps length and substitutes empty names; collision resolution appends ` (2)`, ` (3)`, ….
- Trash is a `trashedAt` timestamp; restoring re-parents to the original parent if it still exists and renames on collision. System folders cannot be renamed, moved or trashed; emptying Trash permanently deletes only trashed subtrees.
- Copy duplicates a subtree with fresh ids; cut/copy/paste goes through an in-memory clipboard in the store (not persisted).
- Upload: hidden `<input type="file">` with explicit selection; extension allowlist (text, Markdown, JSON, CSV, code, SVG and raster images) and `MAX_IMPORT_BYTES = 1_500_000`; content read as text or data URL. Unsupported types and oversize files return typed errors and leave state untouched.
- Export: a selected folder/file downloads a JSON document `{ format: 'astra-vfs-export', version: 1, exportedAt, root }`. Import validates with Zod (lazy recursive schema, name ≤ 120 chars, children ≤ 400 per node), enforces limits (≤ 400 nodes, ≤ 5 MB total decoded content, depth ≤ 10, per-file ≤ 1.5 MB) and caps raw JSON at 5,000,000 characters before parsing. Malformed/wrong-format/oversize imports return errors and mutate nothing.

## 9. App architecture summary

| App | Component | State | Notes |
| --- | --- | --- | --- |
| Files | `apps/files/FilesApp.tsx` | `filesStore`, local UI state | Places sidebar, breadcrumbs, grid/list, preview pane, context actions, search, upload/export/import, trash mode. |
| Terminal | `apps/terminal/{TerminalApp,interpreter}.ts` | local scrollback/cwd (per window) | Pure `runCommand(input, cwd)` + `completeInput`; opens apps via `launchApp`. |
| Notes | `apps/notes/NotesApp.tsx` | `filesStore` | Lists `.md/.markdown/.txt` across VFS; default preview mode; Write mode autosaves on change (debounced); Export downloads the current draft; delete = move to Trash with confirmation. |
| Education | `apps/education/*` | `progressStore` | 6 lessons / 3 tracks; quiz requires all questions answered; pass threshold marks best score; reopening starts a fresh attempt. |
| Planner | `apps/planner/*` | `plannerStore` | Month navigation, day selection, tasks with subject/priority/done; seeded example tasks. |
| Browser | `apps/browser/BrowserApp.tsx` | local | Internal pages under `astra://` (`home`, `project`, `roadmap`, `status`, `guide`, `privacy`, `file/<vfs path>`); external links show an interstitial and open in a new tab with `noopener noreferrer nofollow`. |
| Software | `apps/software/*` | `softwareStore` | 12 simulated study packages across categories; “Install (simulated)” with progress; remove; installed tab. |
| Media | `apps/media/MediaApp.tsx` | local + `filesStore` | Four original SVG artworks plus images found in `Pictures`; filter chips; modal viewer with keyboard navigation. |
| Settings | `apps/settings/SettingsApp.tsx` | `settingsStore` + resets | Six sections: Appearance, Desktop & dock, Language & clock, Accessibility, Privacy & data, About demo. |
| Assistant | `apps/assistant/*` | `settingsStore.assistantEnabled` + local messages | Opt-in gate; scripted keyword replies; 380ms simulated thinking delay; honest fallback; no network. |
| About Astra | `apps/about/AboutApp.tsx` | static | Status, GitHub links, independence disclaimer, opens public pages via Browser. |

## 10. Build and test pipeline

- `npm run build` = `tsc --noEmit && vite build`. The CSP meta plugin injects the policy before `</head>` assets. Manual chunks are not configured; each app is its own lazy chunk; fonts are emitted as woff2 assets under `dist/assets`.
- `npm run e2e` = `npm run build && playwright test`. `playwright.config.ts` starts `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`, reuses an existing server on 4173, runs 2 workers, desktop viewport 1440×900, Chromium binary from `PLAYWRIGHT_CHROMIUM_EXECUTABLE` or `/usr/bin/chromium` when present, `--disable-dev-shm-usage`.
- `axe-core` is read from `node_modules/axe-core/axe.min.js` and injected with `page.evaluate(axeSource)` so the production CSP does not block the test harness.

## 11. Deviations from the reference brief

| Area | Brief | Delivered | Reason |
| --- | --- | --- | --- |
| Styling | CSS Modules | Prefixed global CSS | Simpler dynamic shell styling and theming; see ADR-09. |
| Animation | Motion | CSS transitions/keyframes | Smaller bundle; `motion` removed as unused. No spring physics library; the `--ease-spring` cubic-bezier is a CSS approximation. |
| Drag/resize | optional `react-rnd` | Hand-written pointer-event manager + pure geometry | Testability and snapping control. |
| Top panel | 24–30px | 32px | Comfortable targets while still slim. |
| File tree | Prescriptive multi-file tree | Consolidated tree (§3) | Same responsibilities, fewer tiny files. `TaskSwitcher` lives in `core/shell/` rather than `windowing/`; `geometry.ts` in `core/`. |
| Mobile dock | — | 44px button minimum with 36px visual glyph; work-area inset 74px | Meets the ≥44px touch-target rule. |
| Route loading | (earlier prompt) lazy routes | Lazy apps; static site pages | Site pages are small and share `SiteLayout`. |
| Installable/PWA | earlier prompt mentioned PWA-like | No service worker | Reliable static hosting without stale-cache risk; stated as a limitation. |
| `styles/` files | `global/theme/motion/responsive` | `base.css`, `wallpaper.css`, `landing.css`, `shell.css`, `apps.css` + shared tokens | Reflects the actual split between site, wallpaper, shell and apps. |
| `.github/workflows` | CI/a11y workflows | Not added | Local-only working copy; no repository operations were performed (no git repo present). |
