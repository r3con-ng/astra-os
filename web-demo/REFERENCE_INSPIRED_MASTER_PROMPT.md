# ASTRA OS WEB DEMO — MASTER IMPLEMENTATION PROMPT (GARUDA MOKKA EDITION)

Act as a principal React/TypeScript engineer, desktop-shell architect, interaction designer, accessibility engineer, security reviewer and QA lead. Build a fully interactive **original** browser desktop simulator for Astra OS, a proposed India-first student-focused Linux distribution based on Debian Stable + KDE Plasma. This is a **web concept only**: never pretend it runs a Linux kernel, changes device settings, installs actual packages or provides a real privileged terminal.

## Mandatory references: inspect before coding
1. https://github.com/DustinBrett/daedalOS — https://dustinbrett.com/
2. https://github.com/ANURAG-PATHAK/Web-OS — https://my-portfolio-rouge-ten.vercel.app/
3. The TWO user-provided Garuda Linux Mok(k)a screenshots attached to the project conversation (ask for copies if not accessible to your coding environment).
4. Existing local WEB_DEMO_MASTER_PROMPT.md, which this prompt extends and supersedes where conflicting.

Study the upstream READMEs, licenses, package manifests, component trees and actual code paths for app launching, window state, window rendering, app registry, file associations, desktop/taskbar, persistence, terminal and drag/resize. Document exact reference paths and findings in docs/reference-analysis.md; do not claim to have tested features you cannot inspect. The daedalOS README describes resizable/draggable windows, persistent geometry, IndexedDB-backed filesystem, file explorer, file associations, taskbar, launcher, shortcuts and extensive apps. Web-OS has a central apps.config.js registry with id/title/icon/favourite/desktop_shortcut/screen entries, plus components/apps, components/screen, components/base and context menus. Its deployed page shows lock/unlock, activities, top bar, settings and application launcher. Take architecture and UX *ideas*, not copyrighted source/assets or exact visual layouts. Verify MIT/ISC licenses and third-party asset terms before reuse.

## User screenshots: exact visual interpretation
Screenshot A: dark atmospheric dusk landscape with a silhouetted tree on a ridge, pink/orange sun glow, tiny stars and drifting petals/leaves, extremely slim transparent top panel, centered date/time, tiny right-side system indicators, centered floating bottom dock with colorful circular icons. Screenshot B: same dark blurred wallpaper, a centered dark translucent terminal window with thin lilac/purple rounded border, small traffic-light window controls, monospace system-information layout with colorful cat-like graphic, minimal centered dock and tiny top panel. These images are the **primary art direction** for Astra's desktop.

Recreate the mood using an ORIGINAL, licensable wallpaper (illustration/SVG/CSS or properly licensed asset), not a traced reproduction of the screenshot or copied Garuda wallpaper/logo. Palette: midnight #10121e, graphite #1a1b2a, mauve #a89bce, lavender #c8b6ff, warm sunset coral #fa9c9c, pale text #f4f0ff. Keep contrast WCAG AA, with opaque fallbacks for blur. Rounded terminal border 1px lilac; centered dock with soft 40–48px circular icons, subtle active rings; 24–30px top panel. Window controls and shell must be original Astra branding, not Garuda/Ubuntu/KDE trademarks. Offer alternate wallpapers and light mode, but default to **Mokka-inspired dark dusk**.

## Product experience
Public routes: / (landing), /demo (desktop), /about (real project status and transparent AI-assisted engineering), /roadmap, /contribute, /privacy, /404. Landing: hero with interactive preview, student-first features, architecture, roadmap, GitHub CTA, honest development status. /demo: optional immersive fullscreen with a first-run welcome/lock screen and clear "Browser simulation" label.

Desktop shell:
- Lock screen with date, time, click/keyboard unlock, original Astra logo and demo disclaimer.
- Top panel: Astra menu, active app title and menu, centered localized clock/date, simulated Wi-Fi/audio/battery icons, calendar popover, notification center, quick settings, power/logout/restart-demo. Never change real device settings.
- Desktop wallpaper, accessible desktop icons, keyboard selection, right-click menu and safe shortcuts.
- Centered floating dock: pinned and running apps, hover elevation/magnification capped to avoid layout jumps, active indicator, tooltips, keyboard activation, reorder/pin/unpin, minimize/restore, trash, show desktop.
- Searchable launcher: apps grouped by education, productivity, system, utilities; recent/pinned entries; keyboard arrows/Enter/Escape.
- Workspaces and overview; Alt+Tab-like app switcher; window snap guides; focus restoration.

## Architecture and file tree
Use Vite + React + TypeScript strict, React Router, Zustand for shell state, IndexedDB via idb or Dexie for a virtual filesystem, CSS variables and CSS Modules, Motion for animations, Lucide icons, Zod for imported data validation, optional react-rnd for window drag/resize, Vitest + Testing Library + Playwright + axe-core. No heavy UI framework, no backend required, no analytics or API keys. Lazy-load each app.

web demo/
  WEB_DEMO_MASTER_PROMPT.md
  REFERENCE_INSPIRED_MASTER_PROMPT.md
  README.md
  ATTRIBUTION.md
  package.json
  index.html
  public/{icons,wallpapers,samples}/
  docs/{reference-analysis,architecture,design-system,interaction-contracts,security,accessibility,test-plan,known-limitations}.md
  src/
    main.tsx
    app/{App,router,providers}.tsx
    styles/{tokens,global,theme,motion,responsive}.css
    config/{branding,appRegistry,fileAssociations,shortcuts}.ts
    types/{apps,windows,files,settings,events}.ts
    core/
      shell/{Desktop,TopPanel,BottomDock,Launcher,LockScreen,QuickSettings,NotificationCenter,WorkspaceOverview}.tsx
      windowing/{WindowManager,WindowFrame,WindowControls,SnapOverlay,TaskSwitcher}.tsx
      windowing/{geometry,focusManager,windowStore}.ts
      filesystem/{db,seed,service,search,clipboard,trash,importExport}.ts
      system/{eventBus,commands,permissions,notifications,settingsStore}.ts
      persistence/{migrations,storage}.ts
      i18n/{en,hi}.json
    apps/
      files/{FileManager,FileGrid,FileList,FilePreview}.tsx
      terminal/{Terminal,interpreter,commands}.tsx
      settings/{Settings,Appearance,Accessibility,Privacy}.tsx
      education/{EducationHub,Lesson,Quiz,Progress}.tsx
      notes/{Notes,NoteEditor}.tsx
      planner/{Calendar,Tasks}.tsx
      browser/{MockBrowser,InternalPages}.tsx
      software/{SoftwareCenter,AppDetails}.tsx
      media/{ImageViewer,MediaPlayer}.tsx
      about/{AboutAstra}.tsx
      assistant/{Assistant,MockProvider}.tsx
    components/{common,dialogs,menus,accessibility}/
    pages/{Home,Demo,About,Roadmap,Contribute,Privacy}.tsx
    tests/{unit,integration,e2e,a11y}/
  .github/workflows/{ci,accessibility}.yml

## App launch contract (critical: learn from BOTH repos)
Define typed AppManifest: {id, name, category, icon, description, component: lazy import, defaultSize, minSize, singleInstance, pinnedByDefault, desktopShortcut, supportedExtensions, capabilities}. Registry maps stable AppId to lazy React components. One function openApp(appId, options?) validates registry, decides reuse/new instance, allocates WindowId, assigns workspace/z-index, initial geometry and focus, then WindowManager renders WindowFrame around the loaded app. Taskbar and launcher use the SAME registry and store; no duplicated app logic. Implement focusApp, minimizeWindow, restoreWindow, maximizeWindow, snapWindow, moveWindow, resizeWindow, closeWindow, switchWorkspace. Preserve safe geometry across refresh and viewport changes. App processes are simulated component instances, not real OS processes. Error boundaries isolate crashes and display retry UI. File associations call openApp with a virtual file URI; no real host filesystem access. Explain these contracts and include tests.

## Virtual filesystem
Seed Home/Documents/Downloads/Pictures/Projects/Education/Trash with demo files. IndexedDB schema for file metadata, text content and small blobs; migrations and versioning. File manager: breadcrumbs, back/forward, grid/details, search, sort, rename, create, copy/cut/paste, drag/drop with keyboard alternatives, move, delete/restore, properties, mock previews, file associations and export/import with schema validation. Distinguish browser uploads from native disk mapping; require explicit selection. Never claim to access the real Linux filesystem. Quota/error handling, transaction integrity, filename collision rules, trash recovery and reset with confirmation.

## Applications: meaningful functionality, not fake buttons
- Astra Terminal: xterm-like UI but a restricted typed command interpreter for help, pwd, ls, cd, cat seeded-text, echo, clear, date, whoami, uname (marked simulated), astra --help, history and tab completion. Never execute shell, eval or arbitrary JS. Opening a file manager folder in terminal passes only virtual paths.
- Astra Files: full VFS CRUD, previews, search, folder navigation, file associations.
- Astra Settings: theme, accent, wallpaper, locale English/Hindi, keyboard help, accessibility, privacy, mock Wi-Fi/audio and reset. Persist harmless preferences.
- Astra Education Hub: offline seeded Python/Linux/math/digital-literacy/cybersecurity lessons, quizzes, progress, bookmarks, achievements without deceptive gamification.
- Astra Notes: editable searchable local notes, safe Markdown preview, autosave and export.
- Astra Planner: timetable, tasks, deadlines and calendar with local data.
- Astra Browser: internal curated pages, tabs, back/forward and bookmarks. External links open safely; do not promise unrestricted iframe browsing.
- Astra Software Center: searchable app catalog and simulated install/remove progress, clearly labeled no real package changes.
- Astra Media: local seeded image/audio previews with permission-conscious file imports.
- Astra Assistant: OFF by default; scripted local educational mock responses, opt-in UI and transparent "simulated assistant" label. Future provider adapter only, no live AI integration without separate approval.
- About Astra: real GitHub https://github.com/r3con-ng/astra-os, AI-assisted human-reviewed development, open collaboration/feedback, status "Phase 1A infrastructure alpha; no bootable ISO", independent project disclaimer and links to GitHub issues.

## Motion system — Garuda Mokka atmosphere
Window open: opacity 0->1, scale .97->1, translateY 8->0, 220–300ms spring/ease; close 140–200ms fade/scale; minimize visually toward dock only if feasible and non-janky; maximize/snap 180–250ms. Launcher glass panel slides 8px and fades 180ms; dock icons lift 3–5px on hover; notifications slide 12px; quick settings crossfade; workspace overview 240ms. Wallpaper: very slow optional subtle star shimmer/petal drift using lightweight CSS/canvas with visibility pause, low density, reduced-motion off switch, never overpowering readability. Avoid constant high-cost filters. Use GPU-friendly transforms/opacity. Respect prefers-reduced-motion and provide a persistent motion toggle. Maintain 60fps target and measure rather than claim.

## Responsiveness
>=1280: multi-window desktop and full dock. 768–1279: compact panel and windows. 480–767: mostly maximized windows, simplified dock. <480: single foreground fullscreen app, touch-friendly bottom navigation and >=44px targets. Prevent overflow, inaccessible menus and trapped dialogs. Touch drag alternatives and keyboard equivalents mandatory.

## Quality, privacy and security
CSP for static hosting, no secrets, no tracking, sanitize Markdown, escape file names, validate JSON imports, cap blob sizes, no eval or privileged APIs, no simulated control silently changing real browser/system state. WCAG AA contrast, focus management, accessible names, ARIA dialogs, live regions, screen-reader and reduced-motion tests. Browser storage is local and user-resettable; do not imply encryption or security guarantees that were not implemented. Include credits for architectural inspiration and license review.

## Milestones and release gates
M0: Inspect references and screenshot, write comparison and architecture ADRs, identify legal/asset boundaries.
M1: Vite setup, design tokens, Mokka-inspired landing, lock screen and shell skeleton.
M2: typed app registry, window manager, taskbar, launcher, workspaces and persistence.
M3: IndexedDB filesystem, Files, Terminal, Settings and Notes.
M4: Education, Planner, Browser, Software Center, media and opt-in mock Assistant.
M5: localization, responsive design, accessibility, animation polish and performance.
M6: unit/integration/E2E/security checks, screenshots, documentation and build verification.

For every milestone run lint, typecheck, unit tests and build; run Playwright for interactions, keyboard navigation and mobile. Test open/reopen/multiple instances, focus/z-index, minimize/restore, drag/resize/snap, viewport changes, VFS transactions, bad imports, settings persistence, mock terminal command allowlist, reset, reduced motion and offline behavior. Record failures and fixes. No feature is complete until it works, not merely looks functional.

## Final instruction
Start by inspecting the local directory and all four reference URLs and the two supplied screenshots. Produce docs/reference-analysis.md and docs/architecture.md, then implement M1 before continuing. Maintain an honest checklist and show actual test results. Keep the web demo entirely local until the owner explicitly says to push. Aim for the visual identity of the provided Garuda Mokka screenshots with the interaction depth of daedalOS and the clarity of Web-OS's app registry, while building an original, accessible and student-centered Astra OS experience.
