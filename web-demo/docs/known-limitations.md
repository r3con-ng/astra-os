# Known limitations and honest caveats

This page lists everything the Astra OS Web Demo 2.0 is **not**, what was not verified, and where the implementation departs from the brief. The short version: it is a browser simulation of a proposed desktop, built as a concept site — not an operating system.

## 1. Project status

- **Phase 1A infrastructure alpha. No bootable ISO, installer, kernel, package archive or live system exists.** Nothing in this folder can be booted, installed or flashed.
- The desktop at `/demo` is a React simulation. “Installing” software, toggling Wi-Fi/Bluetooth, changing brightness/volume, locking the screen or running Terminal commands do not touch the host device, its files, its settings or any real package manager.
- A real Astra OS built on Debian Stable + KDE Plasma is a future goal (Phase 1B onward in the roadmap); the web demo is a design and interaction prototype for that goal, not a preview build of it.
- Nothing has been committed, pushed or deployed. There is no git repository in this working copy. `public/_headers`, `public/_redirects` and the build-time CSP meta tag are prepared for static hosting but have not been tested on a live host.

## 2. Reference review gaps

- **The two Garuda Linux Mokka screenshots referenced by the brief were not available in the build environment.** Art direction was derived only from the written description. Visual fidelity to those screenshots is unverified; the wallpaper and shell were not compared against them.
- Reference projects were reviewed at the source/text level and via live-page HTTP checks, not by using every feature hands-on. No claim is made that reference apps behave exactly as described beyond what was read.
- **Web-OS licence ambiguity:** its README/`package.json` declare ISC, but no `LICENSE` file was found and GitHub’s licence API reported no detected licence at the inspected revision. It was treated as reference-only; nothing was copied. See `ATTRIBUTION.md` and `docs/reference-analysis.md`.
- **No project licence has been chosen yet.** Original code, copy and artwork are all-rights-reserved until the owner adds a licence. Third-party dependencies keep their own licences (MIT, ISC, Apache-2.0, MPL-2.0 for test-only axe-core, OFL-1.1 fonts).
- **Naming collision:** “Astra Linux” is an existing distribution. “Astra OS” is a working name pending clearance; this project is independent and unaffiliated with Astra Linux, Debian, KDE, C-DAC or the Government of India.

## 3. Localisation

- Hindi (हिन्दी) localisation covers **62 shell keys** — lock screen, top panel, launcher, dock, quick settings, notifications, workspace overview, switcher, calendar and Settings shell labels/actions. It is **partial**.
- App bodies (Files, Terminal, Notes, Education, Planner, Browser, Software, Media, Settings section content, Assistant, About Astra), lesson and catalogue content, and all public site pages are **English-first**. Settings → Language & clock says so openly.
- The top-panel wordmark stays visually “Astra” in both languages; only its accessible label is localised.
- No Devanagari webfont is bundled. Hindi text falls back to `Noto Sans Devanagari, system-ui`; on systems without a Devanagari font, Hindi glyphs may render with a fallback or boxes. This was not tested across platforms.
- No right-to-left language support, no pluralisation framework, no locale-aware number/date library (dates use `Intl.DateTimeFormat` with `en-IN`/`hi-IN` where implemented). Language matters of tone/terminology have not been reviewed by a native Hindi reviewer.

## 4. Browser storage, offline behaviour and data

- Data lives in this browser profile only: IndexedDB `astra-os-vfs` + seven `localStorage` keys. Clearing the browser’s site data erases everything.
- **No encryption.** Demo storage is plaintext; the lock screen is cosmetic and does not protect local data from anyone using the same browser profile. Session/device security is not a property of this demo.
- **No service worker, PWA manifest or offline cache.** The site is static and makes no network requests after loading, but a reload without network access will fail like any ordinary website. Earlier prompts mentioning a PWA were not carried into this edition.
- **Storage fallback:** if IndexedDB is blocked/unavailable, the VFS runs in memory only and a storage warning is shown; files/notes will be lost on reload in that mode.
- Persisted values have `version: 1` and no migration path. Changing shapes later requires a key bump or reset. Corrupt persisted state is recovered only by resetting (Settings → Privacy & data).
- The VFS keeps a full in-memory mirror of metadata and content (text/data URLs) for simplicity. Large workspaces are bounded by import/upload limits precisely because there is no paging or quota-management UI.

## 5. Virtual filesystem and Files app limits

- Not the real filesystem: cannot browse host folders, map drives or access native files. Host files enter only through an explicit file-picker upload, copied into the virtual workspace.
- Upload allowlist is text/Markdown/JSON/CSV/code/SVG/raster images up to **1.5 MB** per file. Archives, PDFs, audio, video, Office documents and executables are rejected with a message.
- Import limits: ≤ 5,000,000 raw JSON characters, ≤ 400 nodes, ≤ 5 MB total content, depth ≤ 10, ≤ 1.5 MB per file. Larger or malformed exports are rejected (state is untouched) — there is no partial import.
- Files are stored as text or data URLs; there is no binary blob store, no thumbnail generation for large images, no file versioning, no undo stack beyond Trash until emptied. “Delete forever” and “Empty Trash” are irreversible.
- Drag-and-drop of items within the Files grid is not implemented; move/cut/copy/paste is done with buttons, context actions or keyboard (every operation has a non-drag path). OS drag-and-drop from the host into the window is not supported.
- Search is a simple case-insensitive name (and Notes content) match; no fuzzy ranking or content indexing across all file types.
- `properties` are shown in the preview pane rather than a separate properties dialog.
- Export/import uses a custom `astra-vfs-export` JSON format; it is not a Linux archive and does not preserve live app state.

## 6. Terminal limits

- The Terminal is a typed learning interpreter, not a shell. No pipes, redirects, chaining, globbing, variables, command substitution, background jobs, scripting, package manager, network tools, compilers or interpreters run.
- Allowlist only: `help`, `ls`, `cd`, `pwd`, `cat`, `mkdir`, `touch`, `rm` (to Trash), `echo`, `tree`, `open`, `history`, `astrafetch`/`neofetch`, `whoami`, `date`, `uname`, `clear`. `sudo`/`su` and unknown commands are refused with fixed messages.
- Output formatting is simplified; there is no ANSI colour passthrough or PTY. Scrollback and history live per window in memory and reset on reload.
- `open` accepts known app ids only and passes virtual paths; it cannot open host files or URLs.

## 7. Shell and app-specific limits

- **Windows:** the window manager is hand-written. Dragging/resizing are pointer-only (no keyboard move/resize, no touch-drag of floating windows; mobile opens apps maximised). No window tiling layouts beyond left/right halves and maximise; no minimise-to-dock flying animation; no per-window “always on top”; workspaces are exactly three. Restored windows on reload re-create apps but not unpresisted app-local state (e.g. Terminal history).
- **Dock:** magnification is a small hover lift only; drag reordering is HTML5 drag-and-drop for pinned apps (no touch reorder; context-menu Move left/right is available). “Trash” in the brief is not a dock item — files go to the Files Trash place.
- **Fullscreen:** uses the browser Fullscreen API on user action; behaviour varies by browser/host embedding and was not tested outside headless/normal Chromium.
- **Desktop context menu:** pointer-only (its actions are reachable elsewhere).
- **Files** does not implement drag-to-move or a separate properties modal (see §5).
- **Notes:** delete moves the note to Files Trash (no separate notes archive). Autosave works on a debounce; edits made in the final milliseconds before a crash/reload could be lost. Markdown rendering covers a deliberate subset: no images, task lists, footnotes, raw HTML or nested tables styling.
- **Education:** six seeded lessons and three tracks only. Quizzes are fixed three-question multiple choice; progress is local and resets via Settings. No bookmarks, achievements, certificate export or teacher dashboard.
- **Planner:** single-user local month calendar with tasks attached to a day; no timetable-grid view, recurring tasks, reminders, notifications or drag-rescheduling. Seeded tasks demonstrate the UI.
- **Browser:** curated internal pages and virtual files only; external addresses show an interstitial and open in a new browser tab. There is no iframe engine, tab strip, bookmarks editor or arbitrary web rendering — “tabs, back/forward and bookmarks” from the brief are simplified to a single navigation history with back/forward, address bar and curated page cards/bookmarks.
- **Software:** 12-item catalogue with simulated installs only. No real downloads, dependencies, versions, repositories, update checks or disk usage.
- **Media:** four original artworks plus VFS images only. No audio player or video playback (the demo ships no audio/video assets); no camera/gallery access.
- **Settings:** the public site is dark-only; light mode applies to the desktop simulation. Language and clock formats cover the shell; app content stays English. High-contrast and “larger dock targets” adjust desktop visuals but are not a fully separate accessible theme.
- **Assistant:** opt-in and off by default; replies are **scripted keyword rules** with a 380 ms cosmetic delay. There is no AI model, no network call, no provider adapter wired in, and no conversation persistence beyond the open window. It cannot answer open-ended questions and says so.
- **About Astra:** static project information; external links open in a new tab. The real GitHub repository was not modified.

## 8. Accessibility and testing gaps

- Verified in **Chromium only** (Playwright 1.66 headless, 1440×900 desktop and 390×780 mobile). Firefox, Safari/WebKit, real mobile browsers and touch hardware were not tested.
- **No screen-reader testing** (NVDA, JAWS, VoiceOver, TalkBack, Orca). Axe-core reports 0 violations in scanned states, but automated scans are not a substitute for assistive-technology testing.
- No manual WCAG audit, no zoom/200% reflow testing, no colour-contrast audit of every dynamic state, no Lighthouse scores, no visual regression suite.
- Window drag/resize, the desktop right-click menu and Files drag-move are pointer-only in the current build (keyboard alternatives exist for all functions except moving/resizing a floating window).
- Motion timing (`60fps`) was not measured; the main JS bundle is large (~585 kB raw, ~181 kB gzip) because React, Router, icons and all shell logic are in the main chunk; apps are code-split.
- E2E tests run against the production preview build on `127.0.0.1:4173` with 2 workers and no retries. They were not run in CI; there is no `.github/workflows` configuration in this folder.
- `npm audit`/dependency vulnerability scanning, load testing, fuzzing and penetration testing were not performed and are not claimed.

## 9. Security caveats

- CSP is delivered as a `<meta>` tag in the built HTML (plus `public/_headers` for hosts that support headers). Meta-tag CSP cannot enforce `frame-ancestors`; clickjacking protection depends on host headers. `style-src 'unsafe-inline'` is required by inline geometry styles.
- Security headers were not verified against a deployed host because nothing was deployed.
- SVG uploads are shown via `<img>` data URLs (scripts do not execute), but they are still user-provided files; do not treat the demo as a sanitised document pipeline for untrusted content redistribution.
- No secrets, API keys or backend exist to protect. See `docs/security.md`.

## 10. Deviations from the brief (summary)

| Brief | Delivered |
| --- | --- |
| CSS Modules | Prefixed global CSS with CSS-variable theming |
| Motion for animations | CSS transitions/keyframes (`motion` package removed as unused) |
| Optional `react-rnd` | Hand-written pointer window manager on pure geometry helpers |
| 24–30px top panel | 32px top panel |
| Prescribed multi-file tree | Consolidated module layout (`docs/architecture.md` §3) |
| 40–48px dock icons / ≥44px mobile targets | 36px visual glyph inside 44px minimum mobile dock buttons; 74px mobile work-area dock inset |
| PWA / installable mentions in earlier prompt | No service worker/PWA; stated above |
| “Lazy routes”, CI workflow files | Lazy apps; site pages static; no workflow files added (local-only working copy) |
| Browser tabs/bookmarks | Curated internal pages, back/forward history, page cards and external interstitial |
| Education bookmarks/achievements | Six lessons, quizzes, per-track completion and best scores only |
| Planner timetable | Month calendar + per-day tasks + filters |

## 11. What is verified vs. not verified (quick reference)

**Verified locally**

- `npm run typecheck`, `npm run lint`, `npm run test` (92 unit tests / 6 files), `npm run build`, `npm run e2e` (42 Playwright tests / 7 spec files, including axe-core scans with 0 violations).
- Production build contains the CSP meta tag; apps are emitted as separate chunks.

**Not verified**

- Any real host or deployment, any non-Chromium browser, any screen reader, the two missing Garuda Mokka screenshots, real touch devices, performance targets, real offline reloads, or the future Debian/KDE distribution itself (it does not exist yet).
