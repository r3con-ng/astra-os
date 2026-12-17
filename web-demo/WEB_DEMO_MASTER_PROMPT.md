# Astra OS Web Demo 2.0 — Master Engineering Brief

This is the working engineering brief for **Web Demo 2.0**, the edition in this folder.

**Precedence.** `REFERENCE_INSPIRED_MASTER_PROMPT.md` (the Garuda Mokka edition brief) is the primary task brief and wins over this document wherever they conflict. This document supersedes the earlier `../web demo/WEB_DEMO_MASTER_PROMPT.md` where the two disagree (for example, this edition does not promise a PWA / service worker, and it treats the desktop as a simulation rather than an installable OS-like app).

**Status of what this brief describes.** Phase 1A infrastructure alpha — there is no bootable ISO, kernel, package archive, installer or real Linux system. Everything under `/demo` is a browser simulation.

---

## 1. Mission

Build a public concept site and a genuinely interactive browser desktop for **Astra OS**, a proposed India-first, student-focused Linux distribution built on Debian Stable + KDE Plasma — with the interaction depth of daedalOS and the registry clarity of Web-OS, wrapped in an **original** dark-dusk visual identity.

Target audience: students, educators, and open-source contributors in India and beyond. The site must earn trust by being candid about what does not exist yet.

## 2. Non-negotiables

1. **Honesty first.** Status is always “Phase 1A infrastructure alpha; no bootable ISO”. The demo is always labelled “Browser simulation”. Simulated installs, simulated hardware toggles, simulated terminal, scripted Assistant.
2. **Local-only.** No backend, no accounts, no analytics, no API keys, no network calls from application code. Storage is this browser’s IndexedDB + `localStorage`. Nothing is pushed or deployed from the working copy.
3. **Original assets only.** No code, CSS, artwork, icons, wallpapers, logos or copy from daedalOS, Web-OS, Garuda Linux, KDE, Debian or Astra Linux. Garuda Mokka is art-direction reference text only.
4. **Every app works.** No dead buttons: each control either does something real in the simulation or is explicitly disabled and explained.
5. **Accessible by construction.** Semantic landmarks, labelled controls, keyboard paths for every shell surface, visible focus, reduced motion, WCAG AA contrast, ≥44px mobile dock targets, automated axe checks.
6. **Safe by construction.** Strict typed code, no `eval`, escaping-first Markdown, Zod-validated imports, bounded uploads/imports, terminal allowlist, strict CSP on the production build.
7. **No false claims.** Docs, UI and the final report distinguish what was run and verified from what was not.

## 3. Scope delivered

### Routes

| Route | Purpose |
| --- | --- |
| `/` | Landing: honest status (“Real today” / “Not built yet”), interactive CSS desktop preview, app showcase, design idea, roadmap, GitHub CTA. |
| `/demo` | Interactive desktop simulation (lock screen → welcome → shell → 11 apps). |
| `/about` | Real project status, AI-assisted/human-reviewed note, independence and naming disclaimer. |
| `/roadmap` | Phase 0 → v1.0 roadmap, current phase highlighted, explicit non-goals. |
| `/contribute` | Six concrete contribution areas, working norms, what is not requested yet. |
| `/privacy` | Exactly what is stored locally and how to erase it. |
| `*` | Friendly 404 inside the site layout. |

Static hosts get SPA fallback via `public/_redirects` and security headers via `public/_headers`.

### Desktop shell

- Lock screen (click or `Enter`/`Space` to unlock; live clock/date; disclaimer).
- First-run welcome card that links to a seeded note and does not return after dismissal until reset.
- 32px top panel: Astra menu, Workspaces, focused app title, localised clock/date with calendar popover, “Browser simulation” chip, quick settings, notifications with unread count.
- Centred floating dock: pinned + running apps, launcher button, Show desktop, tooltips, active ring, drag-to-reorder, dock context menu (Open / New window where allowed, Restore / Minimize, Pin / Unpin, Show desktop, Close window).
- Searchable, category-filtered launcher (`Shift+Esc` or dock/Astra button), arrow-key navigation, recent apps, section-level actions (Lock demo, Restart demo, Back to site).
- Three workspaces + overview, `Ctrl+Alt+ArrowLeft/Right`, `Ctrl+Alt+ArrowUp`.
- Window manager: drag, eight-direction resize, edge/top snapping with overlay, maximise/restore, minimise to dock, focus/z-order, viewport clamping, per-app error boundary, mobile launch maximised.
- `Alt+Tab` switcher, `Ctrl+Alt+T` Terminal, `Ctrl+Alt+D` Show desktop, `Ctrl+Alt+L` Lock demo, optional fullscreen from quick settings.
- Quick settings (simulated Wi-Fi/Bluetooth, night light, reduce motion, brightness, volume, wallpaper, theme, accent, fullscreen), notification centre (mark all read, dismiss, clear), calendar month navigation, desktop context menu, desktop icons (select + open / `Enter`), toasts.

### Apps (11, all lazy-loaded through one registry)

Files, Terminal, Notes, Education, Planner, Browser, Software, Media, Settings, Assistant (opt-in, scripted local replies only), About Astra. Behaviour is detailed in `docs/interaction-contracts.md` and summarised in `README.md`.

### Persistence

- IndexedDB `astra-os-vfs` (stores `files`, `meta`; seed flag `seeded-v1`) with in-memory fallback.
- `localStorage`: `astra-settings-v1`, `astra-windows-v1`, `astra-notifications-v1`, `astra-dock-v1`, `astra-learning-v1`, `astra-planner-v1`, `astra-software-v1`.
- Scoped resets in Settings → Privacy & data, all behind confirmation dialogs.

## 4. Stack and approved deviations

**Used:** Vite 7, React 19, TypeScript strict, React Router 7, Zustand 5, `idb` 8, Zod 4, Lucide React, self-hosted Fontsource variable fonts (Outfit, Manrope, JetBrains Mono), Vitest 5 + Testing Library, Playwright 1.66, axe-core 4.14.

**Deviations from the brief (all deliberate and documented in `docs/architecture.md` / `docs/known-limitations.md`):**

| Brief asked for | Delivered | Why |
| --- | --- | --- |
| CSS Modules | Plain global CSS files with strict prefixes (`landing-`, `win-`, `files-`, `edu-`, …) and shared tokens | Simpler theme scoping through CSS variables; avoids module plumbing for heavily state-driven shell classes. |
| Motion / Framer Motion | CSS transitions and keyframes | Keeps the bundle small; the `motion` package was installed during exploration and removed as unused. Several shell interactions need exact pointer geometry, which is CSS-based anyway. |
| Optional `react-rnd` | Hand-written pointer-event window manager around pure geometry helpers | Full control over snapping, clamping, workspaces and unit-testable geometry. |
| 24–30px top panel | 32px top panel | Practical hit-target size while staying visually slim. |
| Folder tree in the brief | Consolidated structure (e.g. `src/core/geometry.ts`, `src/config/appRegistry.ts`, `src/pages/`, nested stores next to their apps) | Fewer files to navigate; same module boundaries and responsibilities. |
| 40–48px dock icons | 44px mobile button targets with 36px visual glyphs on small screens | Meets the brief’s ≥44px touch-target rule without oversized dock chrome. |
| Lazy routes | Apps are lazy; site pages are statically imported | Site pages are tiny and shared-layout; app lazy loading is where the payload is. |

## 5. Contracts (summary)

- **App launch contract:** every launch goes through `launchApp(appId, payload?)` → `useWindowStore.openApp()`. It validates the id against `APP_MANIFESTS`, calls `useDockStore.markRecent`, reuses the existing window for single-instance apps (restoring, focusing, updating payload with a nonce), otherwise allocates a window id, work-area-clamped geometry (maximised on mobile), next z-index, workspace and focus. The registry owns the lazy component; `WindowManager` wraps it in `WindowFrame` + `ErrorBoundary`.
- **Windowing contract:** pure helpers in `src/core/geometry.ts` compute work area, default placement, snap/maximise rects, resize clamping, end-of-drag snap zones and viewport re-clamping. Store actions are the only mutation path.
- **VFS contract:** all reads/writes go through `useFilesStore`; IndexedDB transactions are persisted and mirrored in memory; operations return `{ ok, error?, … }`; collisions get deterministic suffixes; system folders (`root`, `home`, `student`) are protected; Trash is a flag; imports are schema-validated and bounded.
- **Terminal contract:** allowlisted commands only, rejecting shell operators, `sudo`, `su` and unknown commands; `rm` moves to Trash; `open` launches through the registry; Tab completion is exported and unit-tested.
- **Security contract:** see `docs/security.md`.
- **Accessibility contract:** see `docs/accessibility.md`.

Exact edge cases for each contract are in `docs/interaction-contracts.md`.

## 6. Build, quality gates and definition of done

```bash
npm install
npm run typecheck   # tsc --noEmit over src, e2e, configs
npm run lint        # eslint .
npm run test        # vitest run (unit/stores/terminal/markdown)
npm run build       # tsc --noEmit && vite build (injects CSP meta tag)
npm run e2e         # build, then Playwright against vite preview on 127.0.0.1:4173
```

Definition of done for this edition:

- [x] All routes render, navigate and are covered by Playwright.
- [x] All 11 apps open from launcher, dock and desktop shortcuts and perform their advertised behaviour.
- [x] Unit tests cover geometry, paths, Markdown safety, terminal interpreter/completion, VFS and stores (92 tests).
- [x] Playwright covers site, shell, apps, persistence, accessibility (axe) and mobile (42 tests).
- [x] Production build succeeds and carries the CSP meta tag; `dist/` is generated locally only.
- [x] Documentation set written: `README.md`, `ATTRIBUTION.md`, `WEB_DEMO_MASTER_PROMPT.md`, eight `docs/*.md` files.
- [x] Known limitations, licence position and reference-review gaps stated honestly.

## 7. Out of scope for this edition

- Bootable ISO, installer, packages, real Debian/KDE integration, real system settings, real terminal, real AI provider calls.
- Service worker / PWA offline caching (the site is static; once loaded it needs no network, but nothing is cached for offline reloads).
- User accounts, sync, cloud storage, telemetry.
- Speech/vision features, screen-reader certification, cross-browser certification, Lighthouse scores.
- Choosing or adding a project licence; committing, pushing or deploying anything.
