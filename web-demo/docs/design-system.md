# Design system

Astra OS Web Demo 2.0 has an original **dark-dusk** identity built around the written Garuda Mokka art direction in the brief. Because the reference screenshots were unavailable (see `docs/reference-analysis.md`), the system was designed from the brief’s palette and mood words, not traced from any screenshot or product.

All tokens live in `src/styles/tokens.css`; desktop-scope values (glass, borders, window surfaces, status colours, light-theme overrides) live at the top of `src/styles/shell.css` under `.desktop-root`, keyed by `data-theme`, accent and locale attributes set by `Desktop.tsx`.

## 1. Brand

- **Name:** Astra OS (working name; “Astra” as the short wordmark and panel label).
- **Tagline:** “A calmer computer for learning.”
- **Subline:** “An India-first, student-focused Linux distribution concept built on Debian Stable and KDE Plasma.”
- **Status line:** “Phase 1A · Infrastructure alpha” / “No bootable ISO exists yet. This site is a browser simulation.”
- **Mark:** `public/brand/astra-mark.svg`, an original four-point star/A glyph in lavender and coral; rendered by `Brand.tsx` with an accompanying wordmark. The mark is decorative next to the text wordmark; when rendered alone it receives an accessible label.
- **Tone of voice:** calm, plain, candid. No hype, no fake release dates, no “revolutionary”. Empty states and errors explain what happened and what to do next. Simulated things say “simulated” or “in this demo”.

## 2. Colour

### Core palette tokens

| Token | Value | Role |
| --- | --- | --- |
| `--midnight` | `#10121e` | Base desktop night |
| `--midnight-deep` | `#0a0b14` | Deepest background / demo backdrop |
| `--graphite` | `#1a1b2a` | Raised dark surface |
| `--graphite-soft` | `#22233a` | Softer raised surface |
| `--mauve` | `#a89bce` | Secondary accent, muted illustration tone |
| `--lavender` | `#c8b6ff` | Primary accent (default), focus and active rings |
| `--coral` | `#fa9c9c` | Warm secondary accent, highlights, gradients |
| `--text` | `#f4f0ff` | Primary pale text |
| `--text-soft` | `#d7d2e8` | Secondary text |
| `--text-muted` | `#a39dba` | Muted labels on dark surfaces |
| `--text-faint` | `#766f93` | Decorative/disabled on dark surfaces (not for essential body text) |
| `--mint` | `#9ee6c4` | Success/positive |
| `--amber` | `#ffd18a` | Warning, highlights |
| `--sky` | `#9ecbff` | Info |
| `--rose` | `#f78fb3` | Decorative |

### Accent system

Five accent presets in `src/config/wallpapers.ts` expose `{ name, color, soft }` and override `--accent` / `--accent-rgb` on the desktop root:

- **Lilac** `#c8b6ff` (default)
- **Coral** `#fa9c9c`
- **Mint** `#9ee6c4`
- **Sky** `#9ecbff`
- **Amber** `#ffd18a`

### Desktop theme tokens (`--desk-*`)

Dark defaults: text `#f4f0ff`, soft `#d7d2e8`, muted `#aaa3c2`, faint `#948db4`; glass `rgba(19,20,36,0.74)`; panel `rgba(9,10,20,0.66)`; launcher `rgba(17,18,34,0.9)`; window background `rgba(21,22,40,0.94)`; chrome `rgba(27,28,49,0.94)`; body `#141524`; borders `rgba(200,182,255,0.16)` / `0.34`; status tokens `--good #9ee6c4`, `--warn #ffd18a`, `--danger #ff8f9f`, `--info #9ecbff` with soft variants. Opaque fallbacks are provided for every translucent surface so text never depends on blur (`backdrop-filter` is progressive enhancement only).

### Light theme

`data-theme="light"` on `.desktop-root` redefines the `--desk-*`/`--win-*`/`--glass*`/surface variables for daylight contrast; the chosen accent and wallpaper stay. Light mode applies to the **desktop simulation**; the public site is dark-only by design (documented in `docs/known-limitations.md`).

### Contrast

- Body and control text pairs are chosen to meet WCAG AA (4.5:1 body, 3:1 large/UI). `--desk-faint` was raised from its initial value to `#948db4` specifically so small helper text on desktop surfaces passes; primary text on glass uses opaque-enough backing or text shadows.
- Automated axe-core scans (WCAG 2 A/AA, 2.1 A/AA and best-practice) report **0 violations** across public pages, the lock screen, welcome card, desktop, launcher, panels, every app in dark mode, all Settings sections in light mode, and dialogs. Contrast in axe covers what is rendered at scan time; unvisited dynamic states are not exhaustively colour-checked (see `docs/accessibility.md`).

## 3. Typography

| Role | Family | Source | Usage |
| --- | --- | --- | --- |
| Display | **Outfit Variable** | `@fontsource-variable/outfit` (OFL-1.1) | Headlines, hero, phase titles, brand |
| UI | **Manrope Variable** | `@fontsource-variable/manrope` (OFL-1.1) | Body copy, controls, window chrome, settings |
| Mono | **JetBrains Mono Variable** | `@fontsource-variable/jetbrains-mono` (OFL-1.1) | Terminal, paths, code, eyebrow chips |
| Devanagari fallback | `'Noto Sans Devanagari', system-ui` | System fonts only | Hindi shell strings |

Type rules: headings use `text-wrap: balance`, tight tracking (`-0.02em`) and a 1.12 line-height; body is 15px/1.6 on the site and 13–14px inside desktop chrome; mono labels use uppercase, letter-spaced eyebrow styling. Fonts are self-hosted; no Google Fonts or CDN requests. Devanagari glyphs rely on the system’s Devanagari font (no Devanagari webfont is bundled) — see `docs/known-limitations.md`.

## 4. Shape, depth and spacing

- Radii: `--radius-sm 10px`, `--radius-md 16px`, `--radius-lg 22px`, `--radius-xl 30px`; pills for chips and toggles. Windows use a rounded frame (≈18px outer radius) with a 1px lilac-tinted border; the terminal window keeps the brief’s thin lilac border.
- Shadows: `--shadow-soft`, `--shadow-panel` (deep float plus inset hairline), `--shadow-glow` (accent glow for focus/CTA).
- Glass surfaces always have an opaque-enough background colour and a 1px border so they remain legible without `backdrop-filter`.
- Spacing follows a 4/8px rhythm; site container `--site-max: 1180px`, gutter `clamp(20px, 4vw, 44px)`.

## 5. Iconography and app glyphs

- Icons are Lucide line icons at 14–20px, `aria-hidden` when decorative, with text labels or `aria-label` on icon-only buttons.
- Each app has an `AppGlyph`: a rounded gradient tile (gradient pair from its manifest, e.g. Files `#5b8def → #7c6cf6`) with the Lucide icon in white, original compositions distinct from any OS icon set. Dock glyphs are circular; launcher/list glyphs are rounded tiles.
- File types use `FileGlyph` with Lucide icons (folder, note, image, code, archive-like, trash).

## 6. Wallpapers and artwork

Four original wallpapers are generated from CSS/SVG layers in `src/components/Wallpaper.tsx` + `src/styles/wallpaper.css` using palettes from `src/config/wallpapers.ts`:

| id | Name | Mood | Light? |
| --- | --- | --- | --- |
| `dusk` | **Mokka Dusk** | Quiet ridge, low sun, first stars (default) | No |
| `aurora` | **Polar Study** | Teal light over a frozen valley | No |
| `ember` | **Last Light** | Warm embers over a sleeping desert | No |
| `daybreak` | **First Light** | Pale morning for brighter rooms | Yes |

Each renders a layered dusk sky, glow, stars, silhouetted ridge layers, a foreground tree and an optional drifting petal/particle layer. Layers are low-density transforms/opacity; the animation pauses under `prefers-reduced-motion` or the Reduce motion setting (`wallpaper.css` `@media (prefers-reduced-motion: reduce)` plus the desktop `data-reduce-motion` attribute). `data-variant="<id>"` is set on the wallpaper root for tests and theming.

Gallery art in `src/core/artwork.ts` provides four original SVG pieces (`dusk-ridge.svg`, `polar-study.svg`, `ember-valley.svg`, `learning-orbit.svg`) used by Media. Imported images in `Pictures` join the gallery. Nothing is fetched from the network.

## 7. Motion

CSS transitions/keyframes only (no Motion library). Tokens: `--ease-out cubic-bezier(0.22, 0.9, 0.24, 1)`, `--ease-spring cubic-bezier(0.34, 1.4, 0.64, 1)`, `--dur-fast 140ms`, `--dur-base 200ms`, `--dur-slow 280ms`.

- **Window open:** opacity 0→1, scale .97→1, translateY 8px→0 over ~220ms.
- **Window close:** quick fade/scale; **maximise/snap:** 180–240ms rect transition.
- **Launcher:** fades and slides 8px over 180ms.
- **Dock glyphs:** lift 3–5px on hover; active ring/dot indicator; no magnification that shifts layout.
- **Notifications/popovers:** slide 12px and fade; quick settings crossfade.
- **Workspace overview:** ~240ms fade/scale.
- **Wallpaper:** slow star shimmer/petal drift, paused with reduced motion.
- **Reduced motion:** `prefers-reduced-motion: reduce` in `base.css` collapses transition/animation durations; in-app **Reduce motion** sets `data-reduce-motion="true"` on `.desktop-root`; `usePrefersReducedMotion` lets components respect the OS setting.
- Performance was targeted at transform/opacity-only animations; **no 60fps measurement has been performed** (stated in `docs/known-limitations.md`).

## 8. Desktop furniture

- **Top panel:** 32px tall, translucent dark strip with a hairline bottom border. Left: Astra menu button (mark + “Astra” + Apps grid icon), Workspaces button, focused app title. Centre: clock/date button (localised, 12/24h and seconds aware) that opens the calendar popover. Right: “Browser simulation” chip (hidden on narrow widths), quick-settings button showing Wi-Fi/battery/volume indicators, notification bell with unread badge.
- **Dock:** centred floating pill with glass background, rounded 22–26px outer radius, circular 40–48px app glyphs (36px visual glyph inside ≥44px buttons on small screens), active ring + running dot, tooltip bubbles above hovered/focused glyphs, divider, launcher button and Show desktop button. Drag-to-reorder only for pinned apps; context menu via right-click or `Shift+F10`/menu key or secondary activation.
- **Launcher:** centred glass panel over a dimmed scrim with search field, category chips (All, Education, Productivity, System, Utilities), Recently used row, app grid with name + one-line description, keyboard hint, and footer actions (Lock demo, Restart demo, Back to site).
- **Windows:** rounded glass frame, 36px chrome with three soft dot controls (close, minimise, maximise/restore) plus an overflow menu button (maximise, snap left/right, minimise, close, “New window” when multi-instance). Focused windows have a brighter border and stronger shadow; unfocused windows dim slightly.
- **Popovers:** anchored panels with 16px radius, hairline border, deep shadow, Escape to close, click-outside dismissal.
- **Toasts:** bottom-right stack above the dock area, tone-coloured left border (info/success/warn/danger), dismiss button, auto-timeout.
- **Public site:** sticky translucent header with brand, nav links (Home, About, Roadmap, Contribute, Privacy), GitHub link and “Open demo” CTA; mobile hamburger menu; hero with live CSS desktop preview; section dividers with mono eyebrows; cards with hairline lavender borders; footer with status, disclaimers and links.

## 9. Responsive rules

Breakpoints in CSS: `1100px`, `940px`, `720px`, `560px` (site/landing) and `860px`, `640px`, plus `max-height: 520px` (shell). JS geometry uses `MOBILE_BREAKPOINT = 640`.

- **≥1280px:** full multi-window desktop with the full floating dock.
- **768–1279px:** compact panel, windows clamp to the work area, dock stays centred.
- **<640px (mobile, tested at 390×780):** top panel hides the app-title and simulation chip; dock buttons keep 44px minimum hit targets; windows open maximised, are clamped and can be closed; launcher and popovers fit the viewport; site header collapses to a menu button; no horizontal overflow on tested pages and apps.
- **Short viewports (`max-height: 520px`):** launcher height is reduced to stay usable.

## 10. Localisation and script

- Language switch in Settings → Language & clock (English / हिन्दी) persists in `astra-settings-v1` and sets `data-locale` on `.desktop-root` and `lang` on `<html>` while on `/demo`.
- 62 shell dictionary keys are translated (lock, panel, launcher, dock, quick settings, notifications, overview, switcher, calendar, Settings shell labels, action toasts for lock/restart/reset).
- App content, Settings section bodies and public site pages remain English-first; Settings states this openly. The top-panel wordmark remains the Latin “Astra”, while its accessible label is localised.
- The brand name in Hindi UI copy is transliterated as “आस्ट्रा”.

## 11. Originality checklist

- Wallpapers: CSS/SVG composed in this repo; palettes original. Not traced from Garuda, KDE or any screenshot (none was available).
- Brand mark: original SVG; no Debian swirl, KDE gear, Garuda bird or Astra Linux marks.
- Icons: Lucide (ISC) with original gradient tiles.
- Fonts: OFL-1.1 via Fontsource.
- No external images, audio, video or CDN assets. Everything ships in `dist/` from this repository.
