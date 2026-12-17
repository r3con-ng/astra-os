# Test plan and results

## 1. Strategy

| Layer | Tool | Location | Purpose |
| --- | --- | --- | --- |
| Static checks | `tsc --noEmit` (strict) + ESLint 9 | whole project (`src`, `e2e`, configs) | Type safety and lint cleanliness |
| Unit tests | Vitest 5 + jsdom + Testing Library | `src/tests/*.test.ts` | Pure logic and stores: geometry, paths/tree helpers, Markdown safety, terminal interpreter + Tab completion, VFS operations, shell/app stores |
| Build verification | `tsc --noEmit && vite build` | `dist/` | Production bundle + build-time CSP meta tag |
| End-to-end | Playwright 1.66 (Chromium) | `e2e/*.spec.ts` | Real browser interactions against the production preview server |
| Automated accessibility | axe-core 4.14.1 inside Playwright | `e2e/accessibility.spec.ts` | WCAG 2 A/AA, 2.1 A/AA, best-practice rule sets across pages, shell, apps, dialogs, light theme |
| Responsive/mobile | Playwright with 390×780 viewport | `e2e/mobile.spec.ts` | Overflow, mobile menu, lock/dock/launcher, maximised apps, 44px dock targets |

### Environments and configuration

- Verified locally on Linux with Node 26, npm, Chromium at `/usr/bin/chromium`, headless. Playwright 1.66.0; Vitest 5.1.2; React 19.3.1; Vite 7.3.8.
- `playwright.config.ts`: `testDir ./e2e`, `fullyParallel`, `retries: 0`, `workers: 2`, `timeout: 30_000`, `expect.timeout: 7_000`, viewport 1440×900, Chromium args `--disable-dev-shm-usage`, `trace: retain-on-failure`, `screenshot: only-on-failure`, video off.
- `webServer`: `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`, `reuseExistingServer: true`. `npm run e2e` runs `npm run build` first.
- Each Playwright test gets a fresh browser context, so IndexedDB and localStorage start empty. **No init script clears storage on navigation** — that would wipe persisted state on reload and break the persistence tests. Tests are written to be order-independent; the persistence suite raises its timeout to 120s because it gathers state across several apps.

## 2. Commands

```bash
npm run typecheck      # tsc --noEmit
npm run lint           # eslint .
npm run test           # vitest run
npm run build          # tsc --noEmit && vite build
npm run e2e            # npm run build && playwright test
# narrower runs:
npx playwright test e2e/apps-core.spec.ts e2e/persistence.spec.ts --reporter=line --workers=2
npx playwright test e2e/accessibility.spec.ts --reporter=line --workers=2
```

## 3. Results (final local run)

| Gate | Command | Result |
| --- | --- | --- |
| Type check | `npm run typecheck` | **Pass** — exit 0 |
| Lint | `npm run lint` | **Pass** — exit 0 (no errors or warnings reported) |
| Unit tests | `npm run test` | **Pass — 92 tests across 6 files** (Vitest, ~0.9 s) |
| Build | `npm run build` | **Pass** — `dist/` generated; CSP meta tag injected; main JS ≈ 585.5 kB (≈ 181 kB gzip), CSS ≈ 201.2 kB (≈ 37.8 kB gzip); each app emitted as its own lazy chunk; fonts bundled as local woff2 assets |
| E2E | `npm run e2e` | **Pass — 42 tests across 7 spec files** (≈ 1.6 min, 2 workers, 0 retries) |
| Accessibility | included in E2E | **Pass — 0 axe-core violations** in every scanned state |

No test was skipped or marked as expected failure. `retries` is 0, so every pass is first-attempt.

## 4. Unit test inventory (92 tests, 6 files)

| File | Tests | Coverage |
| --- | --- | --- |
| `src/tests/geometry.test.ts` | 15 | Work area desktop vs mobile (reserves 32px panel, dock strip, gaps, mobile 74px dock inset), clamp/fitRect edge cases, default placement + cascade, maximised rect, left/right snap split, mobile snap fallback, workspace cycling, resize from SE/NW with min size and bounds, snap zone detection, re-clamping after viewport changes |
| `src/tests/paths.test.ts` | 8 | `normalizePath` (relative, `..`, `~`, never above root), parent/base/join, home compaction and containment, tree sort order, find-by-path/build-path, name sanitisation + collision suffixes, subtree ids + size totals |
| `src/tests/markdown.test.ts` | 12 | HTML escaping, headings/emphasis/lists/quotes/rules/fenced code, tables with scroll wrapper, paragraph line breaks, literal inline code, raw HTML escaped, `javascript:`/`data:`/`vbscript:` link refusal, safe external anchors, attribute escaping, fence language escaping, plain-text summary stripping/truncation |
| `src/tests/interpreter.test.ts` | 21 | Tokenizer quoting/blank; `help`, `whoami`, `pwd`, `echo`, `uname`; `ls`/`cat` with image refusal; `cd` through folders and refusal on files; bounded `tree`; Tab completion (unique commands, ambiguous prefixes left alone, unique children, directory paths, quoting spaces, never outside VFS); security boundaries (`sudo`/`su`/`exit`/unknown, `rm` protection of home/system folders, unknown `open`); mutations (`mkdir`, `touch`, `rm` to Trash, slash-name rejection and error reporting) |
| `src/tests/filesStore.test.ts` | 16 | Seed data (folders, files, one trashed item); create with collision avoidance; unsafe/empty name sanitisation; oversize file rejection and missing folder; content/size update; rename/collision/system-folder protection; move and refusal into own subtree; recursive copy with fresh ids; cut/copy/paste clipboard; trash/restore with rename-on-collision; protected folders from trash and permanent delete only of trashed subtrees; export + validated import round-trip; malformed/wrong-format/oversize/deep import rejection with state untouched; raw JSON cap; allowed upload + unsupported extension rejection; oversize upload rejection before read |
| `src/tests/stores.test.ts` | 20 | Settings defaults (Mokka dark dusk, assistant off), single-setting updates + persistence key, appearance vs all-settings reset; launch contract (registry open + recent, unknown id rejected, single-instance reuse/focus, multi-instance independent geometry, payload passing/update); focus/z-order/close focus return; minimise/maximise/snap with restore rect; move/resize clamped; mobile focus + viewport re-clamp; show desktop on current workspace, cycle focus; three-workspace cycling and restart close-all; dock pins/unpins/reorder/recent; notifications add/read/dismiss/cap 30; panels/toasts/context menu; quiz best score + completion threshold; planner add/toggle/trim/remove/reset; software idempotent install/uninstall |

## 5. E2E inventory (42 tests, 7 spec files)

### `e2e/site.spec.ts` (4)

Landing hero, honest status and CTA; primary navigation reaches every public page and footer keeps the GitHub link; unknown paths render the friendly 404 inside the site layout; header CTA opens `/demo` at the lock screen.

### `e2e/shell.spec.ts` (14)

Lock screen guards the desktop and `Enter` unlocks into the welcome card; dismissing the welcome card leaves the desktop usable and it does not return until reset; launcher searches apps, filters categories, supports keyboard navigation and closes with Escape; `Shift+Escape` and Astra panel button toggle the launcher; quick settings toggles simulated hardware, brightness and wallpaper; notification centre marks read, dismisses and reports unread count; calendar popover navigates months and closes with Escape; desktop context menu opens apps and desktop icons open on second activation; window drag/resize/maximise/restore/snap via menu/minimise to dock; dragging a window to the right edge snaps it to the right half (page-level `.snap-overlay`); multiple Terminal instances are independent and focus follows the last clicked window (z-index checked via computed style); `Alt+Tab` cycles visible windows and release focuses the highlighted one; three workspaces isolate windows, show desktop hides them and the overview switches workspaces; lock screen from launcher preserves windows while restart closes them and keeps files.

### `e2e/apps-core.spec.ts` (9)

- **Files (3):** navigates folders, creates, uploads, renames, trashes, restores and searches files; rejects a malformed JSON import without changing files; opens a text file with its associated app (Markdown in Notes).
- **Terminal (2):** runs allowlisted commands against the virtual filesystem and completes with Tab; blocks shell operators and privilege escalation without real execution.
- **Notes (1):** starts in preview, creates and autosaves a note, sanitises Markdown previews, and exports the draft as a real downloaded `physics-revision.md` containing the Markdown source.
- **Education (1):** opens a lesson, passes its quiz, records progress; reopening resets the attempt, a failed retry shows “Almost there” without undoing the saved pass, and the track shows “1 of 6 complete”.
- **Planner (1):** adds, completes, filters and deletes tasks on the calendar.
- **About (1):** states honest status, links to GitHub and opens the public pages.

### `e2e/apps-more.spec.ts` (5)

- **Browser:** internal pages, external-link interstitial, missing internal page/file headings, virtual `welcome.md` via `astra://file/...`, Back navigation, invalid address notice.
- **Software:** simulated install progress, “Installed in demo” chip, remove, empty installed tab, disclaimer text.
- **Media:** original artwork filters, modal preview, keyboard navigation, imports pointing to Files → Pictures.
- **Settings:** theme, accent, wallpaper, language (Hindi `data-locale`, labels), accessibility toggles, keyboard-shortcut help card + button opening the Browser guide, reset appearance.
- **Assistant:** opt-in by default, scripted local replies with “Offline scripted helper” source, honest fallback, Clear returns to greeting, turn off.

### `e2e/persistence.spec.ts` (2)

- Files, notes, settings, tasks, simulated installs and open windows survive a reload (VFS in IndexedDB, settings the 24-hour clock switch toggled to unchecked, tasks, Software install, Notes edit, open windows after unlock).
- “Reset everything” clears files, preferences, tasks, progress, installs and windows, returns seed defaults and shows the reset toast.

### `e2e/accessibility.spec.ts` (5)

Listed in `docs/accessibility.md` §2: public pages axe; demo shell/panels/all 11 apps + dialogs + Settings light sections axe; reduced-motion emulation; skip link/focus visibility; launcher keyboard drive + window control labels.

### `e2e/mobile.spec.ts` (3) — 390×780 viewport

Public pages fit the viewport and the mobile menu navigates; lock screen, dock and launcher fit with 44px dock targets; apps open maximised, stay inside the viewport and remain usable (Files, Notes, Terminal, Settings checked without horizontal overflow).

## 6. Issues found and fixed during QA

These were discovered by the gates above and fixed before the final run; they are recorded for honesty.

**Product fixes**

| Area | Problem found | Fix |
| --- | --- | --- |
| Shell shortcuts | Focused launcher search input and global keydown both handled Escape/chords | `Desktop.tsx` global keydown now returns early when `event.defaultPrevented`; Shift+Esc checked before plain Escape |
| Browser | `astra://file/home/student/Documents/welcome.md` failed because the whole URL was lower-cased | `normalizeUrl` lower-cases only the internal page segment and preserves path case; empty rest → `astra://home` |
| Terminal | `rm /` printed an empty folder name | Uses the label `/` → `rm: / is a protected folder`; `completeInput` exported and wired to Tab |
| Dock accessibility | axe `label-content-name-mismatch` on `.dock-launcher` (visible tooltip vs `aria-label`) | Button `aria-label` = localised “Applications”, tooltip = “Open launcher”; E2E updated |
| Workspace overview accessibility | axe `label-content-name-mismatch` on the three `.workspace-card` buttons: the `aria-label` (“Study workspace, 0 windows”) did not contain the visible thumbnail text (“Empty workspace”, app names, “Current”) | Dropped `aria-label` so each card's accessible name is its visible text; moved `.workspace-meta` first in the DOM (thumbnail placed above visually with CSS `order`) and hid the decorative index number from assistive tech |
| Prompt dialog focus | `PromptDialog`'s 30 ms autofocus timer could re-focus and re-select the default name after typing had started, so a fast-entered note name became `physics-revision.md.md` under parallel test load | The timer now only focuses/selects when the input still equals its initial value; otherwise it leaves the caret alone |
| Accessibility sweep | Heading/landmark misuse (`<header>`/`<h*>` as structure inside apps, missing `<main>` on demo), Settings section heading as `<h2>` outside hierarchy, Planner calendar group labels, Media card name mismatch, Notes preview not keyboard-scrollable | App headers changed to `<div>`, Demo wrapped in `<main>`, Settings `SectionHead` as `div`, calendar rows `role="group"` with full localised date aria-labels, Notes preview `tabIndex={0}`, Media card custom label removed |
| Contrast | Muted helper text on desktop surfaces too dim | `--desk-faint` raised to `#948db4` |
| Mobile | Dock buttons below the 44px touch target (36px visual) and maximised windows overlapped the dock strip | 44px `min-width/min-height` on mobile dock buttons; work-area bottom inset 66 → 74 with geometry test updated |
| Toast/message consistency | Various error copy tightened during app tests (import/upload errors, focus fallback) | See `filesStore.ts` and app tests |

**Test-side fixes (tests were wrong, product was right)**

- Files tests assumed `student` home loaded immediately and asserted stale item counts after searching/uploading in a different folder; tests now wait for breadcrumb/items and assert folder-specific results.
- Terminal test expected `help` to list `sudo`; it intentionally does not (forbidden command) — assertion now checks `astrafetch`.
- Notes test expected an exact 2-item list after clearing search; Notes lists all Markdown/text files across the VFS — assertion now checks specific notes.
- Education test expected a prior pass result to reappear on reopen; reopening intentionally starts a fresh attempt — test now asserts no result, fails a retry, then verifies saved progress survives.
- Persistence test was blocked by a helper init script that cleared `localStorage` on every navigation; removed. A toggle assertion now checks default checked → click → unchecked → survives reload.
- Skip-link test measured bounding box mid-transition; now polls for the settled position.
- Launcher/wallpaper/notification tests updated selectors/copy to match the implemented labels (“Nothing matched that search”, brightness `70`, “Mark all read”, “Clear”, page-level `.snap-overlay`).

## 7. What is not covered

- No real-device testing, no screen-reader testing, no Firefox/Safari/WebKit runs (Chromium only), no Lighthouse run, no visual regression snapshots, no performance/60fps profiling, no load/stress testing, no penetration test or `npm audit` gate, and no CI workflow execution. `docs/known-limitations.md` lists these alongside product limitations.
- Tests were run against `vite preview` (production build), not the dev server. The dev server was used only manually during development.
- The full suite depends on `/usr/bin/chromium` or an env override `PLAYWRIGHT_CHROMIUM_EXECUTABLE`; Playwright’s own browser download was not used in the verified environment.
