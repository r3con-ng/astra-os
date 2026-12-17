# Interaction contracts

This document is the precise behavioural contract for the shell, apps and virtual filesystem in Web Demo 2.0. Where the UI and this document disagree, the UI wins and this document should be updated.

## 1. App launch contract

```ts
// src/core/windowStore.ts
launchApp(appId: AppId, payload?: AppPayload): string | null
openApp(appId: AppId, options?: { payload?: AppPayload; workspace?: number }): string | null
```

1. **Validate.** `isAppId(appId)` checks against `APP_MANIFEST_MAP`. Unknown ids are rejected: a console warning is logged, state is unchanged, `null` is returned.
2. **Record.** `useDockStore.markRecent(appId)` updates the recent list used by the launcher and dock ordering.
3. **Reuse or create.**
   - If the manifest has `singleInstance: true` and a window for that `appId` exists in **any** workspace, it is restored (un-minimised), raised to `nextZ + 1`, focused, optionally switched to `options.workspace ?? existing.workspace`, and its payload is **replaced** with `{ ...payload, nonce: Date.now() }` when a new payload is supplied (the changing `nonce` lets the app react to a re-open, e.g. “open note X” while Notes is already open). Its existing window id is returned.
   - Otherwise a new window is created: `id = win-<base36 time>-<random 5>`, `workspace = options.workspace ?? currentWorkspace`, `z = nextZ + 1`, `openedAt = Date.now()`, `minimized = false`, `snap = null`.
4. **Geometry.** On a mobile viewport (`width < 640`), the window is created maximised to the work area (`maximized: true`). On desktop, `defaultRect(manifest, viewport, openCounter)` places it inside the work area with a cascade offset based on `openCounter`.
5. **Focus and state.** `focusedId` becomes the window id, `nextZ` advances, `openCounter` increments for new windows, and `currentWorkspace` follows the opened window.
6. **Render.** `WindowManager` maps every window to `WindowFrame`, which lazy-loads the manifest’s `component`, wraps it in `ErrorBoundary`, and renders it only for the active workspace and when not minimised. Apps receive `{ windowId, payload }` props and live inside `.window[data-app="<id>"]`.

**Launchers using this contract:** `Launcher`, `Dock`, `DesktopIcons`, desktop context menu, `Files` (open/preview with association), `Terminal` (`open <app>`), `Browser` (internal cards and `astra://` links), `Education`/`About` (open public pages in Browser), Terminal/Planner cross-links, and `WelcomeCard` (“Open a sample note” → Notes with the seeded welcome note).

**Manifests.** Each `AppManifest` declares `id`, `name`, `nameHi`, `category` (`education | productivity | system | utilities`), `description`, `descriptionHi`, `gradient`, `defaultSize`, `minSize`, `singleInstance`, `pinnedByDefault`, `desktopShortcut`, `supportedExtensions`, `capabilities` and a lazy `component`.

- **Multi-instance apps (`singleInstance: false`):** Terminal, Notes, Browser, Media — each launch creates an independent window.
- **Single-instance apps:** Files, Education, Planner, Software, Settings, Assistant, About Astra — reused as above.
- **Pinned by default:** Files, Terminal, Notes, Education, Planner, Browser, Software, Media, Settings. Assistant and About Astra start unpinned.
- **Desktop shortcuts:** Files, Notes, Education, Settings.

**File associations.** `resolveAssociation(name)` maps: `.md/.txt` → Notes; `.svg/.png/.jpg/.jpeg/.webp/.gif` → Media; `.html/.htm` → Browser; `.py/.sh/.json/.csv/.yaml/.yml` → Terminal. `payloadForFile(nodeId, name, path)` produces `{ noteId, path }`, `{ path }`, or `{ path, url: 'astra://file' + path }`. Associations are virtual only and never touch host files.

## 2. Window management contract

### State

`WindowInstance`: `id, appId, title, workspace (0–2), z, rect {x,y,width,height}, restoreRect?, snappedRect?, maximized, snap ('left'|'right'|'maximized'|null), minimized, payload?, openedAt`.

### Store operations

| Operation | Contract |
| --- | --- |
| `focusWindow(id)` | Un-minimises, raises `z` to `nextZ + 1`, sets `focusedId`, switches to the window’s workspace if needed. Unknown id is a no-op. |
| `closeWindow(id)` | Removes the window; if it was focused, focuses the highest non-minimised window in the active workspace (or clears `focusedId`). |
| `minimizeWindow(id)` / `toggleMinimize(id)` | Sets `minimized`; focus moves to the top visible window in the workspace; minimised windows stay in the dock and keep state. |
| `toggleMaximize(id)` | Toggles maximised; stores `restoreRect` when going maximised; clears `snap`. Restoring returns to `restoreRect`. |
| `snapWindow(id, position)` | `'left'`/`'right'` → half of the work area with a gap; `'maximized'` → full work area; stores prior free rect; mobile falls back to full-width maximised. |
| `restoreFreeWindow(id)` | Clears maximise/snap and returns to `restoreRect` (used when dragging a snapped/maximised window). |
| `moveWindow(id, x, y)` / `updateWindowRect(id, rect)` | Sets a free rect clamped to the work area; `moveWindow` is used during drag; `updateWindowRect` on drop. |
| `resizeWindow(id, handle, dx, dy, start?)` | Pure helper clamps to `manifest.minSize` and the work area. Handles: `n, s, e, w, ne, nw, se, sw`. |
| `clearSnap(id)` | Drops snap flag without changing rect (used with edge drags). |
| `switchWorkspace(index)` / `stepWorkspace(±1)` | 0–2, wraps around; current workspace persists. |
| `showDesktop()` | Minimises all non-minimised windows in the **current workspace** only. |
| `cycleFocus(±1)` | Focuses next/previous visible window in current workspace ordered by descending `z`. |
| `clampToViewport()` | Re-clamps every window after mount/resize; maximised/snapped windows are recomputed from the new work area. |
| `closeAll()` | Closes all windows (Restart demo; Reset everything). |
| `updateFocusedPayload(payload)` | Replaces payload of the focused window (rarely used; primarily `openApp` handles payload updates). |

### Pointer and snapping rules

- **Drag** starts on the window chrome (`.window-chrome`, excluding buttons). Pointer events commit position through `moveWindow`. On release, `snapZoneAt(pointerX, pointerY, viewport)` decides:
  - `pointerY <= TOP_PANEL_HEIGHT + 4` (≤ 36px) → maximise;
  - `pointerX <= 28` → snap left;
  - `pointerX >= viewport.width - 28` → snap right;
  - otherwise → free position (clamped).
  - While dragging over a zone, `SnapOverlay` (portalled to `document.body`, `.snap-overlay`) previews the target.
- **Dragging a maximised or snapped window** first restores it to a free rect proportional to the pointer position, then continues the drag.
- **Resize** uses the eight `.win-resize` handles, only when not maximised/snapped; the result is clamped to `minSize` and the work area.
- **Mobile** (`< 640px`): snap zones return `null`; windows are created maximised; `fitRect` keeps them in the work area; the dock remains accessible via a 74px bottom inset.
- **Viewport changes:** a `resize` listener (rAF-throttled) calls `clampToViewport()`.
- **z-order:** focused window gets the highest `z`. Clicking anywhere in a window focuses it. E2E asserts z-index increases after clicking an unfocused window.
- **Keyboard:** `Alt+Tab` opens the switcher (`.switcher`) listing visible windows in the current workspace by descending `z`; pressing `Tab` while open advances; releasing `Alt` focuses the highlighted window and closes the switcher. `Escape` closes the switcher without changing focus. Tested via Playwright keyboard events.

### Window chrome details

- `.window-dots` (`role="group"`, `aria-label="Window controls"`): three buttons labelled `Close <App>`, `Minimize <App>`, `Maximize <App>` / `Restore <App>` (`.win-dot-close`, `.win-dot-min`, `.win-dot-max`).
- Window menu button (`aria-label="Window menu for <App>"`, `aria-haspopup="menu"`, `title="Window menu"`): `role="menu"` with items **Restore** (shown when maximised or snapped, calls `restoreFreeWindow`) or **Maximize**, **Snap left half**, **Snap right half** (clicking the active side restores to free), **Grow window** (+56px width/height within the work area), **Shrink window** (−56px, respecting min size), **Minimize**, and **Close window**. Closes on outside pointerdown or Escape.

## 3. Global keyboard map

Global shortcuts are attached in `Desktop.tsx` while unlocked; they are ignored until the welcome card is dismissed, and any event already handled by a focused control (`event.defaultPrevented`) is skipped.

| Keys | Action |
| --- | --- |
| `Shift+Esc` | Toggle launcher |
| `Esc` | Close open panel (switcher/overview/etc.) else close context menu if open; handled before other branches |
| `Alt+Tab` hold / tap / release `Alt` | Cycle window switcher; release focuses highlighted window |
| `Ctrl+Alt+T` | Open Terminal (via `openApp('terminal')`) and close panels |
| `Ctrl+Alt+ArrowRight` / `ArrowLeft` | Next / previous workspace (wraps 0→1→2→0) |
| `Ctrl+Alt+ArrowUp` | Toggle workspace overview |
| `Ctrl+Alt+D` | Show desktop (minimise current-workspace windows) |
| `Ctrl+Alt+L` | Lock demo (windows kept) |

Screen-scoped keys: LockScreen — `Enter`/`Space` unlock. Launcher search — `↑/↓` move active item, `Enter` open active item, `Escape` close launcher (calls `preventDefault`). Terminal — `Tab` complete, `↑/↓` history, `Ctrl+L` clear, `Enter` run. Dock — `←/→` move focus between dock buttons. Media viewer — `←/→` previous/next image, `Escape` closes (via `Modal`). Modal — `Tab`/`Shift+Tab` trapped, `Escape`/backdrop closes, focus restored.

## 4. Shell surfaces

### Lock screen (`LockScreen.tsx`)

- Blocks desktop interaction and global shortcuts until unlocked. Shows clock, full date, Astra mark, “Welcome back, Student” (localised), hint, and disclaimer “Browser simulation — nothing here changes your device.”
- Unlock: click the unlock button, click anywhere on the lock surface, or press `Enter`/`Space` while the unlock control is focused. On mount the unlock button receives focus.
- Locking from launcher/panel or `Ctrl+Alt+L` sets `locked = true` without closing windows. Reload always re-locks.

### Welcome card (`WelcomeCard.tsx`)

- Appears on first unlock while `welcomeDismissed === false`.
- Primary action opens the seeded `Documents/welcome.md` in Notes (through the launch contract); secondary action dismisses the card, persisting `welcomeDismissed: true` until **Reset preferences** or **Reset everything** (or the Settings “Show the welcome card again” action).
- Global shell shortcuts do not fire while it is visible (the card is the only interactive layer; the launcher can still be opened from the dock/panel if clicked, in which case the launcher handles its own keys).

### Top panel (`TopPanel.tsx`)

- **Astra button** (`.top-astra`): toggles the launcher; accessible label “Astra menu” / “आस्ट्रा मेनू”; small visible wordmark stays “Astra”.
- **Workspaces button**: opens the workspace overview (`aria-label` localised).
- **Active app title**: shows the focused non-minimised app name in the panel centre-left (live region).
- **Clock/date button** (`.top-clock`): localised date and time; toggles the calendar popover. Formatting follows 24-hour and seconds settings.
- **Simulation chip**: text “Browser simulation” (hidden on narrow screens).
- **Status button** (`.top-status`): indicators for simulated Wi-Fi, volume and battery whose `aria-label` includes all three states; toggles quick settings.
- **Bell** (`.top-bell`): unread badge and `aria-label` with unread count; toggles notifications.
- Popovers are mutually exclusive (one panel at a time) and close on outside click or Escape.

### Quick settings (`QuickSettings.tsx`)

- Simulated toggles: Wi-Fi, Bluetooth, night light, reduce motion.
- Sliders: brightness (`#qs-brightness`, 50–100) and volume (0–100) — display state only.
- Wallpaper swatch picker (4 wallpapers, labelled, selected state).
- Theme toggle (dark/light) and accent swatches (5).
- Fullscreen toggle (`.qs-full`) calling `requestFullscreen`/`exitFullscreen` on `document.documentElement`; labelled as **optional immersive fullscreen** affecting only the demo view.
- “All settings” opens Settings (Appearance), “Change wallpaper” points to wallpaper controls.

### Launcher (`Launcher.tsx`)

- Opens from dock launcher button, Astra panel button, or `Shift+Esc`. `role="dialog"`, labelled, focus moves to the search field on open.
- Search matches app name, Hindi name, description and keywords; category chips filter (`all`, `education`, `productivity`, `system`, `utilities`).
- Recently used row shows the last apps from `dockStore` recent list (excluding apps hidden by the active search/category as appropriate).
- Empty result text: “Nothing matched that search.”
- Keyboard: `↓/↑` change active item, `Enter` launches, `Escape` closes. Clicking backdrop closes.
- Footer: Lock demo, Restart demo (closes windows, keeps files/prefs, toast “Demo desktop restarted”), Back to site (navigates to `/`).
- Opening an app closes the launcher.

### Dock (`Dock.tsx`)

- Centred floating `<nav aria-label="Application dock">`: launcher button, divider, pinned + running apps (pinned order from `dockStore`, running non-pinned appended), divider, Show desktop button.
- Each app button shows AppGlyph, tooltip `.dock-tip` with app name, active/focused ring, running dot; `aria-label` = `<App>` or `<App> — running`. Launcher button `aria-label="Applications"` (localised) with tooltip text; tested for accessible-name/content consistency.
- Click (`handleAppClick`):
  - no window for the app → `openApp(appId)`;
  - a window of the app is focused and visible in the **current** workspace → minimise it;
  - otherwise focus the top-most visible window of that app in the current workspace, else the top-most non-minimised window of the app (which switches to its workspace), else the top-most window of the app in the current workspace, else the first window of the app.
  - Clicking a minimised single-instance app therefore restores and focuses it; clicking a focused window’s glyph minimises it.
- Right-click (contextmenu event): `.dock-menu` (`role="menu"`, labelled `<App> actions`) with **New window** (multi-instance apps only), **Restore window** (when the app has windows), **Pin to dock** / **Remove from dock**, **Move left** / **Move right** (only while pinned; disabled at the ends), and **Close window** (closes the top-most window of that app). Escape/outside click closes. Pin changes show a toast (“<App> pinned to dock” / “<App> removed from dock”).
- Drag-to-reorder pinned apps only (`draggable` on pinned glyphs; drop calls `reorderPinned`). Menu “Move left/right” is the keyboard-accessible equivalent.
- Keyboard: Tab reaches buttons; Left/Right arrows move focus between dock buttons; Enter/Space activate.

### Notifications (`NotificationCenter.tsx`)

- Seed notifications with read/unread state, unread count in the bell label and badge.
- “Mark all read” clears unread state; each item can be dismissed; “Clear” removes all; empty state “You are all caught up.”
- Notifications are capped at 30 in the store; persisted under `astra-notifications-v1`.

### Calendar (`CalendarPopover.tsx`)

- Month grid with previous/next month buttons, weekday headers, today highlighted, selected day; “Today” button returns to the current month.
- Day cells are buttons with full localised date `aria-label`s; closing via Escape or outside click.

### Workspace overview (`WorkspaceOverview.tsx`)

- Shows three workspace cards with thumbnails of windows in each, marking active workspace and per-workspace window count.
- Each card is a `<button>` whose accessible name comes from its visible content, in DOM order: workspace name, window count, mini window labels (“Empty workspace” when none), and “Current” for the active workspace; `aria-current="true"` is also set on the active card. There is no separate `aria-label`, so the name always matches the visible text (axe `label-content-name-mismatch`). The meta row is first in the DOM for this reading order and placed under the thumbnail visually with CSS `order`.
- Selecting a card switches workspace and closes the overview; Escape closes without switching.

### Desktop icons & context menu (`DesktopIcons.tsx`, `DesktopContextMenu.tsx`)

- Desktop icons are generated from manifests with `desktopShortcut: true`: **Files, Notes, Education, Settings**. First click/Enter/Space selects (selected state persists visually); second activation on the selected icon opens the app. `aria-label` explains the two-step activation (“<App> — click again or press Enter to open”).
- Right-clicking empty desktop opens `.desktop-menu` (`role="menu"`) with open-app shortcuts, launcher, workspace overview, Settings, Show desktop, Lock demo. Escape/outside click closes.

### Toasts (`Toasts.tsx`)

- Rendered at desktop root (`.toasts` → `.toast`), `aria-live="polite"`. Kinds: info, success, warning, danger; each has a dismiss button and auto-dismisses. Common titles: “Imported 1 file”, “Demo desktop restarted”, “Demo reset to a fresh start”, “<Name> moved to Trash”.

## 5. Virtual filesystem contract (`filesStore.ts`)

### Node model

`VfsNode { id, parentId (null for root), name, kind: 'folder' | 'file', mime?, content?, size, createdAt, updatedAt, trashedAt? }`.

Seeded fixed-id folders: `root`, `home` (name `home`), `student` (`Home`/`student` — displayed as `student` breadcrumb), `dir-documents`, `dir-downloads`, `dir-pictures`, `dir-projects`, plus an Education folder and seeded files (notes, welcome.md in Documents, Python starter, CSV, images/artwork, a pre-trashed item). `HOME_PATH` is `/home/student`. Breadcrumbs show `student` as the current crumb at home, with `Documents`, etc. after it.

`init()` loads IndexedDB; if empty or `meta['seeded-v1']` is not `'1'`, seeds and writes the flag. If IndexedDB is unavailable, operates in memory and sets a storage warning (`storageAvailable: false` / `lastError` surfaced in Settings).

### Operations and semantics

All mutating operations are async and return a result object (`{ ok: true, ... } | { ok: false, error }`), never throw for expected validation failures.

| Operation | Rules |
| --- | --- |
| `createFolder(parentId, name)` | Sanitises name; collision → ` (2)` suffix; invalid/missing parent → error. |
| `createFile(parentId, name, content?)` | Same naming/collision rules; MIME from extension; enforces `MAX_IMPORT_BYTES`. |
| `rename(id, name)` | Sanitises; collision avoided; system folders protected; returns error for invalid names. |
| `updateContent(id, content)` / `writeFileContent` | Updates content/size/`updatedAt`; rejects files over 1.5 MB without changing state. |
| `move(ids, targetParentId)` | Refuses moving a folder into itself/its subtree; collision resolution. |
| `copy(ids, targetParentId)` | Deep-copies subtree with fresh ids and collision-safe names. |
| `cut(ids)` / `copyToClipboard(ids)` / `paste(targetParentId)` | Store clipboard is in-memory; paste returns created names; cut clears after successful move. |
| `trash(ids)` | Sets `trashedAt`; protects root/home/student/system folders; items disappear from normal views. |
| `restore(ids)` | Clears `trashedAt`; restores into original parent if it still exists, else home; renames on collision. |
| `deleteForever(ids)` | Only operates on trashed nodes; removes trashed subtree. |
| `emptyTrash()` | Deletes all trashed nodes. |
| `resetFiles()` | Replaces all nodes with a fresh seed and rewrites `seeded-v1` (also IndexedDB). |
| `uploadFiles(parentId, files)` | Extension allowlist + ≤ 1.5 MB per file before reading; imports with collision-safe names; unsupported/oversize files reported via error text “This demo imports text, Markdown, JSON, CSV, code, SVG and image files up to 1.5 MB.”; toast “Imported N file(s)”. |
| `exportJson(ids)` | Produces the export payload and triggers a browser download of `astra-export.json` (or similar) in the app UI. |
| `importJson(parentId, raw)` | Raw JSON cap 5,000,000 chars; Zod validation (format `astra-vfs-export`, version `1`); metrics caps 400 nodes / 5 MB / depth 10 / 1.5 MB per content; errors: “not an Astra export”, malformed JSON, size/depth errors; state untouched on failure. Toast “Imported 1 file”. |

### Files app behaviour

- Places sidebar: Home, Documents, Downloads, Pictures, Projects, Education, Trash. Current place is highlighted; breadcrumbs are buttons ending in `.files-crumb.is-current`.
- Views: list/grid toggle (if present), sort folders first then by name; selection shows preview pane (`.files-preview`) with metadata and appropriate preview: Markdown/text rendered via `renderMarkdown` for Markdown, images via `<img>` (data URL), unsupported binary shows metadata only.
- Search field `aria-label="Search all files"`: when non-empty, searches **all non-trashed files by name across the VFS**; when empty, shows the current folder’s children (8 items at `student` home after seeding/upload/rename in tests; breadcrumb text `student`).
- Actions: New folder (prompt modal titled “New folder”, submit disabled for empty), New file, Rename, Copy, Cut, Paste, Move to Trash (confirm via modal for non-empty folders), Delete forever/Empty Trash in Trash mode (confirmation), Restore, Export JSON, Import JSON (file picker), Upload (file picker), “Open with Notes” for text previews or file association launch on double activation/Open.
- Modals confirm destructive actions; toasts report outcomes; errors appear inline/toast.

## 6. Terminal contract (`interpreter.ts`, `TerminalApp.tsx`)

### Input processing

1. `tokenize(line)` splits on whitespace respecting single and double quotes; unmatched quote consumes to end; blank input returns `[]`.
2. If the raw line matches `/[|&;<>`]|\$\(/` → forbidden-operator message: “Shell operators (pipes, redirects, ;, &&, $(), backticks) are not supported in this learning sandbox.” No state changes.
3. Empty command → no output (new prompt).
4. First token is lower-cased and looked up in the allowlist; `sudo`/`su` produce “Nice try! “sudo” is not available here — this sandbox has no real system permissions.” (and likewise for `su`); anything else → `command not found` style guidance.

### Allowlisted commands

`help` (lists allowlist + sandbox statement; never lists `sudo`), `ls [path]`, `cd [path]`, `pwd`, `cat <file>`, `mkdir <name>`, `touch <name>`, `rm <name|path>` (moves to Trash; protected folders refused, e.g. `rm /` → `rm: / is a protected folder`), `echo <text>`, `tree [path]` (bounded depth/node budget), `open <app>` (known ids only → `launchApp`; unknown → `open: unknown app “<name>”`), `history`, `astrafetch` / `neofetch` (ASCII system-info card stating “Phase 1A infrastructure alpha”, “not a real kernel”, browser-simulation disclaimer), `whoami`, `date`, `uname` (simulated), `clear`, `help`. Unknown commands never execute.

`cd` resolves relative paths, `..`, `~` and absolute virtual paths through `normalizePath`; refuses non-folders and paths outside root. `cat` reads only text-like files in the VFS and refuses images. `mkdir`/`touch` reject names containing `/` and report VFS errors cleanly. `rm` on home/root/system folders is refused. All mutations go through `filesStore` (persisted to IndexedDB).

### Tab completion (`completeInput(input, cwd)`)

- Single-token input: completes a unique command name prefix (e.g. `ast` → `astrafetch`); ambiguous prefixes are left unchanged.
- Argument completion: completes a unique child in the current folder; directory paths complete with trailing `/`; names containing spaces are quoted; ambiguous matches are left unchanged; never completes outside the virtual filesystem.
- Returns the original input unchanged when nothing matches or the match is ambiguous. Wired to the Terminal input `Tab` key.

### UI

- `.term-command` echoes each submitted command; `.term-output` blocks render lines with tones (out/err/ok/muted/accent) and `.term-line.term-*` classes.
- Output container is `role="log" aria-live="polite" aria-label="Terminal output"`.
- `help` header: “Astra learning terminal — allowlisted commands only” and “No real shell runs here”.
- History is per-window in memory (↑/↓), not persisted across reload.
- Each window has its own cwd and scrollback; multiple instances are independent and each starts at `/home/student` (or the passed virtual path payload).

## 7. Notes contract

- Lists all non-trashed `.md`, `.markdown`, `.txt` files across the VFS (seeded + user-created; test state counts e.g. 11 items), sorted by updated/name; search filters by title/content.
- Selecting a note loads it; default mode is **preview** (`renderMarkdown` output is sanitised; preview pane focusable to scroll). “Write” switches to a textarea editor; creating a new note switches to **edit** mode.
- Autosave: edits persist to the VFS after a short debounce; save status is announced via `role="status"` (“Saving…”, “Saved”).
- New note creates a Markdown file in the notes folder, opens editor; Rename opens a modal; Delete opens confirmation “Move note to Trash?” with confirm label “Move to Trash” and toast `“<name>” moved to Trash`. Notes can be restored from Files → Trash.
- **Export note** (icon button, aria-label “Export note”): flushes autosave and downloads the current draft as a real file named after the note (Markdown MIME for `.md`/`.markdown`, `text/plain` for `.txt`) to the host browser’s downloads folder, with toast `Exported “<name>”` / “The note downloaded to your real computer.” The virtual file is unchanged; no host file is read.
- Markdown links follow the renderer rules; raw HTML is shown escaped, not executed.

## 8. Education contract

- 6 lessons in 3 tracks: Python Foundations (`python-first-steps`, `python-decisions`), Linux & Your Computer (`linux-what-is`, `linux-files-paths`), Digital Life (`cyber-safety`, `study-systems`), 7–10 minutes each, with reading content, key points and a 3-question multiple-choice quiz.
- Quiz: options are radio-like buttons; “Check answers” enabled only when all questions are answered; result panel `.edu-result` gets `is-pass` (score ≥ 2/3) or `is-retry` with “Almost there” copy and explanation per question.
- Passing records best score and marks the lesson complete (`Passed · best N%`) in `astra-learning-v1`; each track header shows completion count (“1 of 6 complete” when one lesson is passed, etc.).
- Reopening a completed lesson starts a fresh attempt: **no result panel is shown until “Check answers” is pressed again**; failing a retry does not erase the saved best/pass.
- “Try again” clears answers and result; “All lessons” returns to the hub.
- Progress is local only; no gamified points or leaderboards.

## 9. Planner contract

- Month calendar view with month label (live region), previous/next month, day selection; tasks are attached to a date (`YYYY-MM-DD`) with title, subject, priority (normal/high) and done flag.
- Adding a task requires a non-empty title; tasks can be completed/uncompleted, filtered (all/open/done or by subject), and deleted; seeded tasks demonstrate the UI.
- Persists under `astra-planner-v1`; reset clears back to the seed. Calendar day buttons are grouped (`role="group"`) with full localised date labels.

## 10. Browser contract

- Address forms accepted: `astra://home`, `astra://project`, `astra://roadmap`, `astra://status`, `astra://guide`, `astra://privacy`, `astra://file/<virtual path>` (e.g. `astra://file/home/student/Documents/welcome.md`), `github`/`astra` shortcuts where present, and full `http(s)://` URLs; bare domains like `example.com` normalise to `https://example.com`.
- `normalizeUrl` lower-cases only the internal page segment and preserves case of virtual file paths. Empty input normalises to `astra://home`.
- Internal pages render curated JSX: Home cards for project/roadmap/status/guide/privacy and `welcome.md`; `astra://file/...` renders Markdown files via `renderMarkdown` (welcome file shows “Welcome to Astra OS”), text files as text, missing virtual file shows heading “File not found”, missing internal page shows “No internal page at “astra://<page>””.
- Back/Forward buttons operate on an in-app history stack; Back button aria-label “Back”. Reload/refresh page button if present re-renders.
- External `http(s)` URLs show `.browser-external` interstitial with the URL and an external link `.browser-open-ext` (`target="_blank" rel="noopener noreferrer nofollow"`); external bookmarks (Debian, KDE, Python tutorial) behave the same way. No iframes are used.
- Invalid addresses show a notice: “That doesn’t look like an address. Try astra://status, astra://guide or a full https:// link.”
- Address field placeholder: “astra://home or paste an https:// link”.

## 11. Software contract

- 12 simulated packages across categories (Study, Essentials, …), with name, description, size, category. Search and category filters.
- “Install (simulated)” shows a clearly labelled **simulated** progress state (`role="status"`, “Installing…” → installed). Install is idempotent; installed chip “Installed in demo”. Remove uninstalls; installed tab lists installed items or `.sw-empty` “Nothing installed yet”.
- No real packages, package manager or network; a visible disclaimer explains that nothing is installed on the device.
- Persists under `astra-software-v1`.

## 12. Media contract

- Gallery = four built-in original SVG artworks + raster/vector images found in the VFS (e.g. `Pictures`), each with title, source label, filter chips (All / Astra artwork / Your imports, or equivalent).
- Selecting a card opens a `Modal` viewer with image, title, caption, previous/next controls; global `←`/`→` navigate while open; Escape/close button closes and restores focus.
- Adding images is done through Files → Pictures; the empty “yours” state points users there. No host gallery access.

## 13. Assistant contract

- **Default off.** Gate screen explains it is an offline scripted helper and that it is optional; button “Enable offline helper” sets `assistantEnabled: true` and reveals the composer. “Turn off” returns to the gate.
- Messages are local component state; the greeting (`source: 'Offline scripted helper'`) is shown only while `messages.length === 0`.
- Sending text appends the user message and, after a 380ms simulated “thinking” delay, appends a helper reply with `source: 'Offline scripted helper'`. Replies come from `src/apps/assistant/script.ts` keyword matching (study tips, Python basics, Linux, cyber safety, etc.); unmatched input gets the honest fallback containing “I’m a scripted helper”.
- Composer supports Enter to send, suggested prompt chips, “Clear” (returns to greeting; 1 helper/0 user), thread is `role="log" aria-live="polite"`. No network calls, no storage of conversation beyond the window session.

## 14. Settings and reset contract

Six sections: Appearance, Desktop & dock, Language & clock, Accessibility, Privacy & data, About demo.

- **Appearance:** theme cards dark/light (`.set-theme-card.is-light` etc.), 5 accent swatches, 4 wallpaper cards (data-variant), night light, reduce motion. Changes apply immediately and persist.
- **Desktop & dock:** dock size (sm/md/lg), “Show the welcome card again” (sets `welcomeDismissed: false` so the card appears on the desktop), simulated hardware note, desktop tips, and a **Keyboard shortcuts** card (`<dl class="set-shortcuts">` with `<kbd>` keys: `Shift+Esc`, `Alt+Tab`, `Ctrl+Alt+T`, `Ctrl+Alt+←/→`, `Ctrl+Alt+↑`, `Ctrl+Alt+D`, `Ctrl+Alt+L`, `Esc`, `Tab`) plus a button “Open the full guide in Browser” that calls `launchApp('browser', { url: 'astra://guide' })` (Browser is multi-instance, so a new window opens on the guide page).
- **Language & clock:** English / हिन्दी cards (`aria-pressed`); switching sets `data-locale="hi"` on `.desktop-root`, updates top-panel labels (`आस्ट्रा मेनू` etc.), workspace label `कार्यक्षेत्र`, and `<html lang>` on `/demo`. 24-hour clock switch (default on → checked; persisted), show seconds toggle, live clock preview.
- **Accessibility:** reduce motion, high contrast, larger dock targets, night light. Motion preference from the OS is detected.
- **Privacy & data:** plain-language storage summary (includes “no server, no account and no analytics”); reset buttons: `Reset appearance`, `Reset virtual files`, `Reset preferences`, `Reset everything`; each opens a confirmation modal and shows its own success toast:
  - Appearance → `settingsStore.resetAppearance()` (theme, accent, wallpaper, reduceMotion, dockSize, nightLight, highContrast) → toast “Appearance reset”.
  - Virtual files → `filesStore.resetFiles()` (reseeds IndexedDB VFS; keeps preferences, tasks and progress) → toast “Virtual files reset”.
  - Preferences → `settingsStore.resetAllSettings()` (all settings incl. locale, assistantEnabled=false, welcomeDismissed=false) + `dockStore.resetDock()` + `notificationStore.reset()` (seed items restored) → toast “Preferences reset”. Files are kept.
  - Everything → files + settings + dock + notifications (seed) + planner (seed tasks) + learning progress (cleared) + software installs (cleared) + close panels/context menu and all windows → toast “Demo reset to a fresh start”.
- **About demo:** what the simulation is and is not, version/status, links to public docs/About.
- Privacy copy includes the phrase “no server, no account and no analytics”.

## 15. Persistence and reload contract

- Reloading `/demo` re-locks the screen.
- After unlock, the following survive a reload in the same browser profile: VFS files/notes/trash (IndexedDB), settings (theme, accent, wallpaper, locale, motion, dock size, simulated hardware values, assistant opt-in, welcome dismissal), tasks, lesson progress, simulated installs, open window list + positions + workspaces, dock pins/recents and notifications.
- App-local component state that is not in a persisted store (Terminal scrollback/history/cwd, Assistant conversation, Notes unsaved keystroke in flight, current Browser history, selected Settings section, open files selection) resets on reload; Notes edits that were autosaved are safe.
- “Reset everything” removes all of the above and returns the demo to first-run state (seed files, defaults, welcome card available again, no windows).

## 16. Error handling contract

- **App crash:** `ErrorBoundary` around each window app shows a friendly fallback with a retry button; the shell and other windows keep working. Root `ErrorBoundary` catches fatal shell errors; router errors render `RouterError` with a link home.
- **Storage failure:** VFS falls back to memory and reports reduced durability; nothing pretends to have saved.
- **Expected user errors** (invalid name, unsupported upload, bad import, unknown command, invalid URL) are shown as inline messages or toasts and never throw.

## 17. Verification map

| Contract | Unit tests | E2E tests |
| --- | --- | --- |
| Launch, focus, workspaces, window ops, stores | `stores.test.ts`, `geometry.test.ts` | `shell.spec.ts` |
| Geometry / snap / mobile | `geometry.test.ts` | `shell.spec.ts`, `mobile.spec.ts` |
| VFS CRUD / trash / import-export / uploads | `filesStore.test.ts`, `paths.test.ts` | `apps-core.spec.ts` (Files), `persistence.spec.ts` |
| Terminal allowlist / completion | `interpreter.test.ts` | `apps-core.spec.ts` (Terminal) |
| Markdown safety | `markdown.test.ts` | `apps-core.spec.ts` (Notes) |
| Education / Planner / Browser / Software / Media / Assistant / Settings / About | `stores.test.ts` (progress/planner/software) | `apps-core.spec.ts`, `apps-more.spec.ts` |
| Persistence and reset | — | `persistence.spec.ts` |
| Public site routes | — | `site.spec.ts` |
| Accessibility | — | `accessibility.spec.ts` |
