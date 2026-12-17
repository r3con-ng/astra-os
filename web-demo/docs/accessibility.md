# Accessibility

Accessibility is treated as a build requirement, not a polish pass. This document lists what was implemented, what was verified automatically, and what was **not** verified.

## 1. Implemented features

### Structure and semantics

- Public site: single `<header>`, `<nav aria-label="Primary">` (desktop) and mobile menu toggle with `aria-expanded`/`aria-controls`, `<main id="main">` target, `<footer>`; skip link (`.skip-link`) appears on first `Tab` and jumps to `#main`.
- Demo route: `Demo.tsx` renders the desktop inside a `<main>` root; the exit link has a descriptive title.
- Landmarks and headings are hierarchical on every page; window titles use rounded title bars with an accessible `aria-label` on the window dialog/region (`"<App> window"`).
- App chrome (`Modal`, popovers) uses `role="dialog"` with `aria-modal="true"`, labelled headings, accessible close buttons, Escape-to-close and backdrop click. `Modal` moves focus to `[data-autofocus]` or the first focusable, traps `Tab`/`Shift+Tab`, and restores focus to the previously focused element on close.
- Popovers (quick settings, notifications, calendar, dock context menu, desktop context menu) are labelled and support Escape; the dock menu and desktop context menu use `role="menu"`/`menuitem`.
- Every icon-only control has an `aria-label` (window controls name the app: “Close Files”, “Minimize Notes”, “Maximize Browser”); tooltips/titles never contradict accessible names (the dock launcher label matched to its content was fixed after axe flagged `label-content-name-mismatch`).
- State exposed with ARIA: `aria-pressed` on toggles/language cards, `role="switch"` + `aria-checked` for switches, `aria-expanded` on disclosure buttons, `aria-current` on active navigation/settings items, `aria-selected` where list selection applies.
- Live regions: focused-window title (`aria-live="polite"`), toasts container (`aria-live="polite"`), Terminal output (`role="log"`), Assistant thread (`role="log"`), Notes save state (`role="status"`), quiz progress, Planner month label, Software install progress, clock preview.
- Icons are `aria-hidden="true"` when decorative; the brand link has a single clear accessible name; the Notes preview pane is focusable (`tabIndex={0}`) so keyboard users can scroll long previews.

### Keyboard

| Context | Keys |
| --- | --- |
| Lock screen | `Enter` / `Space` / click unlocks |
| Global shell (unlocked, welcome dismissed) | `Shift+Esc` launcher toggle; `Ctrl+Alt+T` Terminal; `Ctrl+Alt+ArrowLeft/Right` previous/next workspace; `Ctrl+Alt+ArrowUp` workspace overview; `Ctrl+Alt+D` show desktop; `Ctrl+Alt+L` lock demo; `Alt+Tab` (hold `Alt`, tap `Tab`, release `Alt`) window switcher; `Esc` closes the open panel/menu |
| Launcher | `↑`/`↓` move selection, `Enter` open, `Esc` close; search field handles its own keys and calls `preventDefault` so global shortcuts don’t double-fire |
| Dock | Native buttons in tab order; `←`/`→` move focus between dock items; `Enter`/`Space` activate; context menu opens on right-click (also dispatched by the context-menu key on most browsers, positioned at the top-left edge) |
| Window chrome | Buttons reachable in tab order; window menu opens with Enter/Space; Escape closes it |
| Desktop icons | First `Enter`/`Space`/click selects an icon; second activation opens it |
| Files | Buttons and list items are focusable; keyboard alternatives exist for every drag/copy/trash action (no drag-only operation); breadcrumbs are buttons |
| Terminal | Input field; `Tab` completes commands/paths; `↑`/`↓` history; `Ctrl+L` clears; output is a polite log |
| Notes | Mode buttons, search, editor textarea, preview scrollable focus target; `Esc` cancels rename |
| Education / Planner / Settings / Software / Browser / Media | Standard buttons, radios, switches, sliders and links; calendar day cells are buttons with full localised date labels (`role="group"` rows); Media viewer closes on Escape and navigates with arrow keys; Settings language cards are pressed-state buttons; Settings → Desktop & dock includes a keyboard-shortcut reference (`<dl>` with `<kbd>` keys) and a button opening the full guide in Browser |
| Assistant | Opt-in gate button, composer textarea/input with Enter to send, suggested-prompt buttons, Clear, turn off |
| Dialogs | Focus enters the dialog, `Tab` is trapped, `Esc`/Cancel closes, focus returns to trigger |

The focused control’s own handling wins: `Desktop.tsx`’s global keydown handler starts with `if (event.defaultPrevented) return;`. Escape is ordered so an open panel/menu closes first before the lock/branch logic.

### Focus visibility

`:focus-visible` outlines use the accent/lavender ring (2px, offset 2–3px) across site and desktop controls. The skip link slides into view when focused (the E2E test waits for the 160ms transition). Focus states are never removed without replacement.

### Motion and sensory preferences

- `prefers-reduced-motion: reduce` collapses animation/transition durations in `base.css`; wallpaper animation is disabled in `wallpaper.css`.
- Settings → Accessibility exposes an in-app **Reduce motion** toggle (`data-reduce-motion="true"` on `.desktop-root`) plus **Night light** and **High contrast** options.
- `usePrefersReducedMotion` hook lets shell components respect the OS preference; the E2E suite emulates reduced motion and checks animated petal/star layers are calmed and the desktop remains functional.
- No flashing content, no auto-playing audio, no essential information conveyed by colour alone (icons + text labels accompany status colours).

### Touch targets and responsiveness

- Mobile dock buttons have `min-width: 44px; min-height: 44px` (36px visual glyph), and the mobile work-area bottom inset is 74px so maximised windows don’t cover the dock strip.
- Primary buttons/inputs have `min-height: 44px`; mobile launcher, popovers and lock screen fit a 390×780 viewport without horizontal overflow (E2E mobile tests).
- On mobile, apps open maximised so users never have to drag or resize a window.

### Contrast

Body text uses AA-checked pairs on both dark and light desktop themes; muted helper text tokens were darkened/lightened as needed (e.g. `--desk-faint: #948db4`). Glass surfaces have opaque fallbacks so text remains legible where `backdrop-filter` is unsupported. Axe-core reports no colour-contrast violations in the scanned states.

## 2. Automated axe-core results

`e2e/accessibility.spec.ts` injects `axe-core` 4.14.1 and runs with tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `best-practice`, asserting **zero violations**. Scanned surfaces:

1. **Public pages:** `/`, `/about`, `/roadmap`, `/contribute`, `/privacy`, `/not-a-real-page`.
2. **Demo shell:** lock screen, welcome card, desktop after dismissal, launcher, quick settings (dark), notifications, calendar, workspace overview.
3. **Every app in its default state:** Files, Terminal, Notes, Education, Planner, Browser, Software, Media, Settings, Assistant, About Astra.
4. **Additional states:** Education quiz/lesson view; Assistant after opt-in; Files “New folder” dialog; Settings confirm dialog; all six Settings sections in **light theme**; quick settings and calendar in light theme.
5. **Shell behaviours:** reduced-motion emulation; skip link visibility on focus; launcher keyboard drive and window-control labels.

**Last full run:** `npm run e2e` → **42 passed**, including all 5 accessibility tests, with **0 axe violations** in every scanned state. Earlier issues caught and fixed during these scans included the dock launcher accessible-name mismatch, heading/landmark misuse on demo pages, a Settings heading misuse, Calendar group labelling, and unlabeled Media cards.

## 3. Manual and automated keyboard checks

- Playwright tests drive the launcher by keyboard, the Alt+Tab switcher, Escape ordering, workspace chords, dialog focus trap/restore, skip link focus, terminal Tab completion and arrow-key Media navigation.
- Mobile tests verify dock target geometry (≥44px) via bounding boxes.

## 4. Honest gaps (not verified)

- **No screen-reader testing** was performed with NVDA, JAWS, VoiceOver, TalkBack or Orca. ARIA usage is best-practice based on WAI-ARIA patterns and axe results, not confirmed by a real assistive-technology user.
- **No manual accessibility audit** (e.g. WCAG-EM or an independent auditor) was done.
- **No cross-browser testing:** only Chromium via Playwright 1.66 was exercised. Firefox, Safari/WebKit, mobile browsers and touch hardware were not tested.
- **No browser zoom / 200% reflow testing** or OS text-scaling testing was performed.
- **axe-core is not exhaustive:** it scans rendered states at scan time; it cannot judge whether ARIA live announcements are meaningful, whether focus order is logical in every dynamic window state, or colour contrast of unvisited states (e.g. some error toasts, selected rows in dark browser views, drag ghosts).
- **Window drag/resize are pointer gestures** with no keyboard equivalent for moving/resizing a floating window (keyboard users can still maximise, snap via the window menu, minimise, close, switch windows and workspaces). Touch dragging of windows is not supported on mobile; windows open maximised.
- **The empty-desktop right-click menu is pointer-only**; every action it offers (open apps, launcher, settings, overview, lock) is reachable from the dock, launcher or top panel, so no function is pointer-exclusive, but the desktop-surface shortcut itself has no keyboard binding.
- **No reduced-motion visual regression measurement** beyond checking that animations are disabled/calmed.
- **No automated test asserts 44px targets across every desktop button** — only the mobile dock targets and general CSS rules.
- **Performance (60fps / frame timing) was not measured**, and no Lighthouse accessibility score was recorded.
