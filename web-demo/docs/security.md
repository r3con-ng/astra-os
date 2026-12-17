# Security and privacy

Web Demo 2.0 is a static, local-only browser application. There is no server-side component, authentication, database or outbound network call in application code. The realistic threats are therefore client-side: script injection through rendered content, unsafe file/import handling, unbounded storage, misleading “system” actions, link abuse and privacy leakage through third-party requests.

## 1. Assets and trust boundaries

| Asset | Where it lives | Boundary |
| --- | --- | --- |
| Virtual files, notes and imported images | IndexedDB `astra-os-vfs` + in-memory mirror | Same-origin browser storage; user-controlled content rendered only after escaping |
| Preferences, windows, tasks, progress, simulated installs | `localStorage` (`astra-*-v1`) | Same-origin, plaintext |
| Demo prototype artwork / scripts / fonts | Static bundle | Served from same origin only |
| Host device, real files, clipboard history, camera, microphone | Never accessed | No File System Access API, no `getDisplayMedia`/`getUserMedia`, no host-path helpers |
| External links (GitHub, Debian, KDE, Python docs) | Plain anchors to trusted destinations | Opened in a new tab with `rel="noopener noreferrer nofollow"`; never embedded |

## 2. Content Security Policy

Defined once in `vite.config.ts` (`CONTENT_SECURITY_POLICY`) and injected as a `<meta http-equiv="Content-Security-Policy">` tag **at build time only** (`cspMetaPlugin`, `apply: 'build'`), so the Vite dev server’s inline HMR preamble still works during development. The same policy is repeated as a real header in `public/_headers` for static hosts that honour it.

```
default-src 'self';
script-src 'self';
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:;
font-src 'self' data:;
media-src 'self' data: blob:;
connect-src 'self';
object-src 'none';
base-uri 'self';
form-action 'self';
frame-src 'none';
manifest-src 'self'
```

What this blocks and what it deliberately allows:

- **Scripts:** only same-origin bundle files. No inline scripts, no `eval`, no remote script origins. There is no `eval`, `new Function`, `setTimeout(string)` or dynamic code loading in `src/`.
- **Connections:** `connect-src 'self'` blocks `fetch`/XHR/WebSocket/beacon to any third party. The app makes no such calls anyway; this is defence in depth.
- **Styles:** `'unsafe-inline'` is required because React writes inline `style` attributes for window geometry, wallpaper custom properties and progress bars. No user-supplied HTML reaches `style` attributes.
- **Images/media:** `data:` and `blob:` are allowed because imported images and generated SVG artworks are kept as data URLs in the virtual filesystem.
- **Frames/objects:** `frame-src 'none'` and `object-src 'none'` — nothing is embedded; the simulated Browser never uses an iframe.
- **Forms/base:** `form-action 'self'`, `base-uri 'self'`.
- **CSP meta limitations:** a meta tag cannot enforce `frame-ancestors`, `report-uri` or sandbox semantics. Clickjacking protection depends on the host sending `X-Frame-Options: DENY` from `public/_headers`. `style-src 'unsafe-inline'` is weaker than a header-only CSP with nonces — an accepted trade-off documented here.

Additional headers in `public/_headers` (ignored by Vite preview, applied by hosts such as Netlify/Cloudflare Pages):

```
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
X-Frame-Options: DENY
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=()
Cross-Origin-Opener-Policy: same-origin
```

Immutable caching is set for `/assets/*`; `_redirects` provides the SPA fallback (`/* /index.html 200`). **No host-specific configuration has been deployed or verified on a real host.**

## 3. Script injection and rendering

- **Markdown (`src/core/markdown.ts`):** input is HTML-escaped first (`& < > " '`); raw HTML is never passed through. A Markdown subset is rendered (headings, paragraphs, emphasis, lists, quotes, rules, code spans/fences with escaped language labels, tables in a scroll wrapper, and links). Images are not rendered from Markdown. Link URLs must match `https?://`, `mailto:` or `#`; everything else is rendered as plain text. External links get `target="_blank" rel="noopener noreferrer nofollow"`. Code spans are protected with a private-use sentinel that is stripped from input on each inline pass so user text cannot forge a placeholder. Unit tests (`src/tests/markdown.test.ts`) cover raw `<script>`, `<img onerror>`, `javascript:` URLs, escaped entities and placeholder forgery.
- **File names and text:** rendered through React JSX (auto-escaped). No `innerHTML`/`dangerouslySetInnerHTML` with user content; the only `dangerouslySetInnerHTML` use is the Notes preview fed by `renderMarkdown()`.
- **Browser `astra://` pages:** fixed JSX content plus virtual file rendering through the same Markdown renderer for `.md`/text files.
- **Seed content and catalogue data:** static TypeScript constants in the bundle.

## 4. Virtual filesystem validation and limits

- **Uploads** require an explicit file picker selection. Allowed extensions: `md, txt, json, csv, py, js, ts, css, html, yml/yaml, sh, svg, png, jpg/jpeg, webp, gif`. Files larger than **1,500,000 bytes** are rejected before reading (`file.size` check); unsupported extensions are rejected with a clear message. Text files are read as UTF-8; images as data URLs. SVG uploads are stored as data URLs and rendered via `<img>`, not inline SVG, so scripts inside SVGs do not execute in the document.
- **JSON import/export:** export shape `{ format: 'astra-vfs-export', version: 1, exportedAt?, root }`. Import first rejects raw JSON over **5,000,000 characters**, then parses and validates with a lazy Zod schema (`name` 1–120 chars, `kind` folder/file, optional `mime` ≤ 120 chars, optional `content` string, children ≤ 400 per node). A post-validation metrics pass enforces **≤ 400 nodes**, **≤ 5,000,000 bytes** total content, **depth ≤ 10** and **≤ 1,500,000 bytes** per file, and accepts only `text/*`, `image/*` or `application/json` MIME hints. Any failure returns `{ ok: false, error }` **before** mutating state; unit tests cover malformed JSON, wrong format, oversize content, depth and node limits.
- **Names:** path separators and control/unsafe characters are stripped, length capped, empty names rejected; collisions get deterministic suffixes rather than overwriting.
- **Protected nodes:** `root`, `home`, `student` and seeded system folders cannot be renamed, moved, trashed or deleted through any surface (Files or Terminal `rm`).
- **Transactions:** IndexedDB writes are awaited and errors surface through the store; the in-memory mirror is the read model. Trash/delete only affects the selected subtree.
- **Reset:** explicit destructive actions (“Delete forever”, “Empty Trash”, “Reset …”) require confirmation; “Reset virtual files” deletes and reseeds `astra-os-vfs`.

## 5. Terminal sandbox

`src/apps/terminal/interpreter.ts` is a pure string-in/string-out interpreter:

- The whole input is rejected if it contains shell operators or substitution characters (`|`, `&`, `;`, `<`, `>`, backtick, `$(`) with a fixed explanatory message.
- The first token must be in the allowlist. Unknown commands produce `command not found`; `sudo` and `su` produce a fixed refusal (“Nice try! … this sandbox has no real system permissions.”).
- `rm` moves matching children to Trash (never permanently deletes, never touches protected/system folders; `rm /` reports `/ is a protected folder`). `open` only accepts known app ids and launches through the same registry as the UI. `cd` only accepts existing virtual folder paths. `cat` only reads text files in the virtual filesystem and refuses images.
- No command executes code, starts a process, spawns a worker or touches the host. Even `python` or `bash` are simply unknown commands.
- `history` and Tab completion operate only on in-memory input history/local folder names for that window.

## 6. Simulated “system” features

Every OS-like control is honest about being simulated:

- Wi-Fi/Bluetooth toggles, brightness, volume, battery indicator and night light only change visual state in this demo. No browser or OS API is called for them.
- “Install (simulated)” in Software only updates `astra-software-v1` after a cosmetic progress timer.
- Education progress, Planner tasks and Software installs are demo data in this browser, not cloud-synced.
- The lock screen is a visual lock — it does not encrypt or protect local browser data from anyone with access to the browser profile.
- Fullscreen uses the standard `requestFullscreen()`/`exitFullscreen()` on user action; the UI states it affects only the demo view.

## 7. Links, browsing and external resources

- The Browser app only renders built-in `astra://` pages and virtual files. Typing an `http(s)://` address shows an interstitial page with a plain external link, not an embedded page. External bookmarks (Debian, KDE, Python docs, GitHub) open in a new tab with `rel="noopener noreferrer nofollow"`.
- `normalizeUrl` lower-cases only the internal `astra://` page segment and preserves virtual path case so file paths resolve correctly.
- No third-party fonts, analytics, images, iframes, CDNs or cookies. Fonts and icons are bundled locally.
- Invalid addresses produce a notice; missing internal pages and missing virtual files have dedicated empty states.

## 8. Assistant

- Off by default (`assistantEnabled: false`). A visible opt-in gate explains that it is a scripted offline helper before any conversation is possible.
- No network code exists in the Assistant. Replies come from keyword rules in `src/apps/assistant/script.ts`; a 380ms timer only simulates thinking.
- Every reply is labelled with its source (“Offline scripted helper”); unmatched questions receive an honest fallback directing the student to the available topics or a teacher.
- Conversation state is per-window in memory; only the on/off preference persists. Clearing resets the thread to the greeting.

## 9. Privacy and data handling

- **No telemetry, analytics, advertising, fingerprinting, cookies or session recording.**
- **No accounts**, no email/phone asked for, no uploads to a server.
- **Data stays in this browser profile:** IndexedDB `astra-os-vfs` plus the seven `localStorage` keys listed in `docs/architecture.md`.
- **No encryption is implemented or implied.** Storage is readable by anyone with access to the browser profile; the lock screen is cosmetic. The Privacy page, Settings and docs state this.
- **Resets:** Settings → Privacy & data offers scoped resets (appearance, virtual files, preferences, everything), each confirmed. Clearing site data in the browser also erases everything.
- **Host isolation:** the demo never requests real files except through a user-selected file upload; never reads the clipboard history, camera, microphone, location or device settings; never writes outside its own origin storage.

## 10. Dependencies and supply chain

- Small dependency set pinned by `package-lock.json`: React, React Router, Zustand, `idb`, Zod, Lucide React, Fontsource fonts; dev-only Vite, TypeScript, Vitest, Testing Library, jsdom, Playwright, axe-core, ESLint.
- Licences are reviewed in `ATTRIBUTION.md`. `axe-core` (MPL-2.0) is test-only and not in `dist/`.
- No package with known critical advisories was intentionally added, but **no `npm audit` or supply-chain scan result is claimed here** because none was recorded as a gate.

## 11. What is explicitly not claimed

- Not penetration-tested, audited or certified.
- Not hardened for multi-user or shared-device privacy: local demo storage is plaintext and the lock screen is a visual simulation.
- The CSP meta tag does not cover `frame-ancestors`; rely on host headers (`public/_headers`) for clickjacking protection.
- Security headers were verified in the built `dist/index.html` (CSP meta present) and reviewed in source; they were not tested against a live hosting provider.
- No real OS, kernel, package manager or privilege boundary exists in this project.
