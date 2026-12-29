# Spec 001 — Circle of Fifths PWA

| | |
|---|---|
| **Status** | Draft — awaiting review |
| **Date** | 2026-12-28 |
| **Repository** | `git@github.com:alisabzevari/circle.git` (default branch: `master`) |
| **Deployed URL** | https://alisabzevari.github.io/circle/ |

> **Revision (2026-12-28):** the interface is **dark-only** (the light theme and theme selector are
> removed). The key signature is shown as treble-staff notation, and every diatonic chord includes
> staff notation, a guitar chord diagram and highlighted piano keys.

---

## 1. Summary

**Circle** is an installable, offline-first Progressive Web App for learning music theory. The first
feature is an interactive **circle of fifths** drawn at the center of the screen: selecting a key
highlights its segment and shows the key's signature, scale, relative minor and diatonic chords.

This spec defines the product scope for v1, the technology choices, the code architecture, the
offline/PWA behaviour, the visual theming approach, and the CI/CD pipeline that deploys every merge
to `master` to GitHub Pages. The app itself is scaffolded in a follow-up step against this spec.

---

## 2. Goals and non-goals

### Goals (v1)

- A beautiful, responsive, installable PWA that works completely offline after the first visit.
- Interactive circle of fifths as the single, centered hero of the app.
- A solid, testable foundation: pure music-theory domain logic separated from the UI, so future
  features (ear training, progressions, other scales) can be added without rework.
- A single dark theme with a modern, polished look (no light theme or theme selector).
- Automatic deployment to GitHub Pages on every push/merge to `master`, gated by CI checks.

### Non-goals (v1)

- Audio playback or ear training (architecture must leave room for Web Audio later).
- User accounts, sync, or any backend. The app makes **zero network requests at runtime**.
- Chord progressions, MIDI/keyboard input, modes beyond major/relative minor.
- Localization (English only), though UI copy should live in one place so it can be extracted later.
- Custom domain (the default `*.github.io/circle/` URL is used).

---

## 3. v1 feature scope: the circle of fifths

### 3.1 The wheel

Twelve equal segments arranged in a circle, ordered clockwise from the top:

| Position | Major key | Relative minor | Accidentals |
|---|---|---|---|
| 0 (12 o'clock) | C | A | — |
| 1 | G | E | 1♯ (F♯) |
| 2 | D | B | 2♯ (F♯ C♯) |
| 3 | A | F♯ | 3♯ (F♯ C♯ G♯) |
| 4 | E | C♯ | 4♯ (F♯ C♯ G♯ D♯) |
| 5 | B | G♯ | 5♯ (F♯ C♯ G♯ D♯ A♯) |
| 6 | F♯ / G♭ (toggle) | D♯ / E♭ | 6♯ / 6♭ |
| 7 | D♭ | B♭ | 5♭ (B♭ E♭ A♭ D♭ G♭) |
| 8 | A♭ | F | 4♭ (B♭ E♭ A♭ D♭) |
| 9 | E♭ | C | 3♭ (B♭ E♭ A♭) |
| 10 | B♭ | G | 2♭ (B♭ E♭) |
| 11 | F | D | 1♭ (B♭) |

- Two concentric rings: **major keys** on the outer ring, **relative minors** on the inner ring.
- Position 6 is enharmonic. The spec's default spelling is **F♯ major / D♯ minor**, with an
  in-place toggle to switch the segment (and its detail panel) to **G♭ major / E♭ minor**.
- C is the neutral anchor at the top (no accidentals). A useful visual cue: colour the sharp side
  warm and the flat side cool (see §7).
- The wheel is drawn as **inline SVG** generated from pure geometry functions — crisp at any size,
  styled with CSS variables, accessible and testable.

### 3.2 Interaction

- **Select:** click/tap a major-key segment to select it. The selected segment is visually
  highlighted, the detail panel updates, the URL becomes `?key=<id>` (e.g. `?key=G`, `?key=F%23`),
  and the selection is persisted locally.
- **Keyboard:** the wheel is a single tab stop; arrow keys move between the 12 segments (clockwise
  / counter-clockwise), `Enter`/`Space` selects, `Home`/`End` jump to C / F. Focus is always
  visible. Selecting automatically follows focus (no separate "confirm" step needed).
- **Enharmonic toggle:** when position 6 is selected, the detail panel offers "Show as G♭" /
  "Show as F♯"; the wheel label and URL update accordingly.
- **Initial state:** restore selection from the URL, else from local storage, else default to **C**.
- **Pointer/touch:** 44 px minimum hit area per segment, no hover-only affordances, works in
  portrait and landscape without horizontal scrolling.

### 3.3 Detail panel

For the selected major key, show:

1. **Key name** (e.g. "D major") and its **relative minor** ("B minor").
2. **Key signature:** drawn on a treble staff with the clef and accidentals at their standard
   positions, alongside the number of sharps/flats and the list of affected notes, in order
   (e.g. `F♯ C♯`).
3. **Scale notes** in order (`D E F♯ G A B C♯`), spelled correctly for the key.
4. **Diatonic chords:** for each scale degree, the roman numeral (I–vii°), chord name and quality
   (e.g. `IV — G major`, `ii — E minor`, `vii° — C♯ diminished`) and spelled notes, correctly
   spelled for the key. Every chord card also shows three compact diagrams:
   - **Staff notation:** a root-position treble triad with the chord's accidentals, stem and any
     ledger line.
   - **Guitar chord diagram:** a six-string shape with nut or base-fret label, open/muted markers
     and root notes highlighted.
   - **Piano keys:** a fixed two-octave C–C keyboard with the three root-position chord tones
     highlighted from the root, so the root is always the leftmost highlighted key.

On wide screens the detail panel sits beside the wheel; on narrow screens it stacks below it.
Changing the selection updates the panel and diagrams immediately (no page navigation).

### 3.4 App shell

- **Header:** wordmark ("Circle" + small "Circle of Fifths" subtitle) and (when available) an
  "Install" button. On update, a non-blocking "New version available — Reload" notice appears.
- **Footer:** omitted or minimal (version/build info is not required in v1).
- **Install affordance:** on Chromium browsers, show a custom "Install" button only when the
  `beforeinstallprompt` event fires. On iOS Safari, the browser's own Share → Add to Home Screen
  flow is sufficient; no custom instructions needed in v1.

---

## 4. Technology stack

| Concern | Choice | Rationale |
|---|---|---|
| Language | **TypeScript** (strict) | Domain correctness matters; strict types catch theory/spelling bugs. |
| UI framework | **Lit 3** (`lit`) | Web Components, tiny runtime, no compiler lock-in, excellent SVG templating. |
| Build tool | **Vite** (current stable major) | Fast dev server, first-class Lit support, simple static output. |
| PWA / offline | **vite-plugin-pwa** (Workbox under the hood) | Generates the service worker, precache manifest and web app manifest; base-path aware. |
| PWA icons | **@vite-pwa/assets-generator** (dev) | Generates 192/512/maskable/apple-touch icons from one source SVG. |
| App state | **`@lit/context`** + a small typed store | No need for Redux/Zustand; one store, one context, reactive controllers. |
| Routing | None in v1 (URL query param) | Single view. If more views arrive, add a minimal hash router (see §5.7). |
| Styling | Native CSS: custom properties + `::part` | No CSS framework; design tokens give a consistent theme and keep the bundle tiny. |
| Fonts | Self-hosted variable UI font + small Noto Music subset (woff2) with system fallback | Offline-safe (no CDN), predictable rendering. Includes treble clef, ♯ ♭ ♮ and note glyphs. |
| Icons | Inline SVG (Lucide-style, hand-picked) | No icon dependency. |
| Unit tests | **Vitest** (node env) | Fast; covers `domain/` and geometry. |
| Component tests | **Vitest browser mode** + Playwright provider + `@open-wc/testing-helpers` | Real browser for Shadow DOM/SVG; replaces legacy `@web/test-runner`. |
| E2E / PWA tests | **Playwright** | Verifies offline reload, SW, manifest, keyboard flow, base path. |
| Lint / format | **ESLint** (flat config) + `typescript-eslint`, `eslint-plugin-lit`, `eslint-plugin-wc`, **Prettier** | Catches Lit-specific mistakes (missing decorators, unbound `this`). |
| CI/CD | **GitHub Actions** → **GitHub Pages** (official Pages artifact flow) | No `gh-pages` branch, no PAT; OIDC-based deploy. |
| Package manager | **npm** (lockfile committed) | Zero extra tooling. |

**Runtime dependencies are intentionally just `lit` and `@lit/context`.** Exact versions are pinned
at scaffold time in `package-lock.json` and kept current by Dependabot.

### Rejected / deferred alternatives

- *React/Vue/Svelte*: not needed for a single-screen SVG app; user requirement is Lit.
- *Canvas/WebGL wheel*: loses vector crispness, accessibility and CSS theming. SVG is the right tool.
- *Tonal.js for theory*: the v1 domain is small and spelling-sensitive; owning it via the
  line-of-fifths model (§5.2) is simpler and fully tested. Revisit if advanced harmony arrives.
- *Tailwind*: design tokens in plain CSS cover the need without a build-time dependency.
- *Tone.js / Web MIDI*: deferred to the audio milestone.
- *`idb` (IndexedDB)*: v1 persists only a few preferences → `localStorage` is enough.

---

## 5. Architecture

### 5.1 Principles

1. **Domain first, framework second.** `src/domain/` is pure TypeScript with no DOM or Lit imports.
2. **Unidirectional data flow.** UI dispatches intents → store updates → Lit re-renders the
   components that consume the store.
3. **Offline is the default.** The whole app shell is precached; there are no runtime network calls.
4. **Everything user-visible is keyboard-accessible and styled via tokens.**
5. **Small surface, tested hard.** Theory and geometry are 100% covered by unit tests.

### 5.2 Domain model — the line of fifths

Pitches are represented as an integer position on the **line of fifths** (`fifths: number`), which
encodes both letter and accidental unambiguously:

- `0 = C`, `+1 = G`, `+2 = D`, …, `-1 = F`, `-2 = B♭`, … `+6 = F♯`, `-6 = G♭`, `+7 = C♯`, `-7 = C♭`.
- The letter is derived by `(4 * fifths) mod 7` (C=0, D=1, …, B=6); the accidental falls out of the
  difference between that letter and the pitch class. No lookup tables for spelling.
- A **major key** is fully identified by its tonic position `t` (`0` for C major, `+1` for G major,
  `-1` for F major, `+6` for F♯ major, `-6` for G♭ major). Its **relative minor** tonic is `t + 3`
  (C major → A minor at `+3`; F♯ major → D♯ minor at `+9`).
- Its signature has `|t|` sharps (if `t > 0`) or flats (if `t < 0`), applied in standard order
  (F C G D A E B).
- The major scale degrees sit at fifths offsets `[0, +2, +4, -1, +1, +3, +5]` from `t`.
- A diatonic triad on degree `d` is built from the scale notes at degrees `d`, `d + 2` and
  `d + 4` (mod 7); their letter names determine the chord quality (major / minor / diminished).
  This produces correctly spelled chords in every key (e.g. E♭ major, `t = -3`: scale
  `E♭ F G A♭ B♭ C D`, triads `E♭ major (I)`, `F minor (ii)`, `G minor (iii)`, `A♭ major (IV)`,
  `B♭ major (V)`, `C minor (vi)`, `D diminished (vii°)`).

Key identifiers used in the URL and storage are the conventional key names (`C`, `G`, …, `F#`,
`Gb`, `Db`, …, `F`). The circle is just the ordered list of major-key tonics in fifths order, with
the enharmonic slot 6 represented by both ids (`F#` → `t = +6`, `Gb` → `t = -6`, same pitch class,
different spelling).

### 5.3 Layers

```
┌─────────────────────────────────────────────────────────────┐
│  PWA shell (index.html, manifest, service worker)           │
├─────────────────────────────────────────────────────────────┤
│  Components (Lit, Shadow DOM)   ← app-shell, cotf-wheel …   │
│      │ reads state via context       │ dispatches intents   │
├──────┴───────────────────────────────▼──────────────────────┤
│  State: AppStore + StoreController + persistence + URL sync │
├─────────────────────────────────────────────────────────────┤
│  Domain (pure TS): keys, circle, chords, scale spelling     │
│  Presentation helpers (pure TS): polar geometry → SVG paths │
├─────────────────────────────────────────────────────────────┤
│  Platform: localStorage adapter (later: Web Audio, IndexedDB)│
└─────────────────────────────────────────────────────────────┘
```

### 5.4 Repository structure

```
circle/
├─ .github/
│  ├─ workflows/ci-cd.yml          # verify on PRs; verify + deploy on master
│  └─ dependabot.yml               # npm + github-actions updates
├─ specs/                          # this and future specs (numbered)
├─ public/
│  ├─ favicon.svg
│  ├─ apple-touch-icon.png
│  ├─ icons/icon-192.png, icon-512.png, icon-maskable-512.png
│  └─ fonts/<ui-font>.woff2
├─ src/
│  ├─ main.ts                      # entry: import styles, define/attach <app-shell>, register SW
│  ├─ components/
│  │  ├─ app-shell.ts              # layout, context provider, bootstraps store
│  │  ├─ app-header.ts             # wordmark, install button
│  │  ├─ cotf-wheel.ts             # SVG wheel, keyboard nav, selection events
│  │  ├─ cotf-key-detail.ts        # detail panel: signature, scale, chords and diagrams
│  │  ├─ notation-svg.ts           # SVG rendering helpers for staff, guitar and piano
│  │  ├─ app-update-prompt.ts      # "new version available" toast
│  │  └─ app-install-button.ts     # beforeinstallprompt affordance
│  ├─ state/
│  │  ├─ app-store.ts              # AppState, intents, subscribe()
│  │  ├─ store-controller.ts       # ReactiveController bridging store → Lit
│  │  ├─ context.ts                # appStateContext + typed consumer helpers
│  │  ├─ persistence.ts            # versioned localStorage adapter
│  │  └─ url-state.ts              # read/write ?key=…
│  ├─ domain/
│  │  ├─ types.ts                  # Fifths, KeyId, KeyInfo, ScaleDegree, Chord…
│  │  ├─ pitch.ts                  # line-of-fifths ↔ letter/accidental/pitch class
│  │  ├─ keys.ts                   # key info: signature, scale, relative minor
│  │  ├─ circle.ts                 # ordered slots, enharmonic handling
│  │  └─ chords.ts                 # diatonic triads + roman numerals
│  ├─ presentation/
│  │  ├─ wheel-geometry.ts         # ring/wedge paths, label anchors (pure, tested)
│  │  ├─ notation.ts               # staff, guitar and piano layout (pure, tested)
│  │  └─ format.ts                 # chord/accidental display formatting
│  ├─ styles/
│  │  ├─ tokens.css                # dark design tokens: colour, type, spacing, motion, radii
│  │  └─ base.css                  # reset, typography, focus styles, reduced motion
│  ├─ pwa/
│  │  └─ register-sw.ts            # virtual:pwa-register wiring → update prompt
│  └─ assets/                      # source SVGs / icons
├─ tests/
│  └─ e2e/                         # Playwright specs (app.spec.ts, pwa.spec.ts, a11y.spec.ts)
├─ index.html                      # <html lang="en">, dark color-scheme and theme-color meta
├─ vite.config.ts                  # base '/circle/', VitePWA config
├─ vitest.config.ts                # projects: unit (node) + component (browser)
├─ playwright.config.ts            # webServer: vite preview
├─ pwa-assets.config.ts            # icon generation config
├─ tsconfig.json
├─ eslint.config.js
├─ .prettierrc.json
├─ .gitignore
└─ package.json
```

Colocated unit tests live next to their source (`*.test.ts`), e.g. `src/domain/keys.test.ts`.

### 5.5 Components

| Component | Responsibility | Notes |
|---|---|---|
| `app-shell` | Top-level grid/flex layout, provides the store via context. | Light DOM container; children use Shadow DOM. |
| `app-header` | Wordmark and `<app-install-button>`. | Sticky on scroll. |
| `cotf-wheel` | Renders the SVG from `circle.ts` + `wheel-geometry.ts`; roving-tabindex keyboard navigation; writes selections straight to the store via `StoreController` (no custom DOM events). | Presentational + interaction only; no theory logic inside. |
| `cotf-key-detail` | Renders the selected key's key-signature staff, scale, diatonic chords and their staff/guitar/piano diagrams; hosts the enharmonic toggle, which also writes to the store via `StoreController`. | Uses ARIA live region so screen readers announce key changes; diagrams are labelled `role="img"` SVGs. |
| `notation-svg` (helper) | Lit SVG fragments for staff lines, clef, accidentals, chord notation, guitar diagrams and piano keys, driven by pure layout from `presentation/notation.ts`. | Not a custom element. |
| `app-update-prompt` | Bottom toast when a new service worker is waiting; "Reload" calls `updateSW(true)`. | Dismissible; re-offered on next launch. |
| `app-install-button` | Appears only when `beforeinstallprompt` has fired; calls `prompt()`. | Hidden entirely on unsupported browsers. |

Each component is a standalone custom element registered with `customElements.define(...)` and
styled via its own Shadow DOM stylesheet composed from shared CSS (tokens inherited from `:root`, a
small `shadowBase` reset imported from `src/styles/shadow.ts`). Components share the store by
consuming the Lit context through `StoreController`; the service worker is registered from
`src/main.ts` after `<app-shell>` is attached.

### 5.6 State management

```ts
interface AppState {
  selectedKey: KeyId;          // e.g. 'C' | 'G' | … | 'F#' | 'Gb' | …
  updateReady: boolean;        // a new service worker is waiting
}
```

- `AppStore` is a tiny class with `getState()`, `selectKey(id)`, `toggleEnharmonic()`,
  `applyUpdate()`, `dismissUpdate()`, `subscribe(fn) → unsubscribe`. All mutation goes through
  intent methods; state objects are replaced immutably.
- `StoreController` (a Lit `ReactiveController`) subscribes on `hostConnected` and calls
  `host.requestUpdate()` on change; it is also the `@consume`/`@provide` bridge for `@lit/context`.
  Components therefore write plain Lit templates against state; no manual DOM syncing.
- **Persistence:** `localStorage` key `circle:prefs:v1` storing `{ selectedKey }`; reads are
  validated, legacy fields such as the removed `theme` key are ignored, and failures (private mode,
  quota) are swallowed. Schema is versioned for future migration.
- **URL sync:** on boot, `?key=<id>` overrides stored state; changes use `history.replaceState`
  (no navigation entries). Unknown ids fall back to the stored/default key.
- **Derived data** (key info, chords, geometry positions) is computed with pure functions and
  memoised per key — never stored in state.

### 5.7 Rendering approach (wheel)

- A single `<svg viewBox="0 0 600 600" role="group" aria-label="Circle of fifths">` that scales
  fluidly with its container (max ~560 px on desktop, full width on mobile).
- 12 wedges × 2 rings. Geometry in `wheel-geometry.ts`: for slot `i`, angles are centred on
  `-90° + i * 30°`; helpers produce SVG arc paths for an annular sector given inner/outer radii,
  and label anchor points (and a radial text rotation that keeps labels upright and readable).
- Outer ring = major keys (larger type, bolder), inner ring = relative minors (smaller, muted).
  The selected slot gets an accent fill/stroke and an elevated label; transitions are CSS-only
  (~180 ms) and disabled under `prefers-reduced-motion`.
- Text uses `♯`/`♭` glyphs from the self-hosted font (verified in tests/screenshots); avoid
  combining Unicode that may render inconsistently.
- Each wedge is an interactive element (`role="button"`, `aria-pressed`, `tabindex` managed via
  roving tabindex, `aria-label="G major, 1 sharp"`). The SVG is decorative-free: every option is
  reachable by keyboard and announced by screen readers.
- The whole wheel is one component; children are template-rendered `<path>`/`<text>` elements, not
  separate custom elements (no 24-component overhead for a static diagram).

### 5.8 Styling and appearance

- **Dark-only theme:** `color-scheme: dark` and one dark palette are declared directly on `:root`
  in `tokens.css`; there is no `theme.css`, no `data-theme` attribute, no theme bootstrap script and
  no theme selector. `<meta name="theme-color" content="#080c16">` and `<meta name="color-scheme"
  content="dark">` are the single static declarations.
- **Design tokens** are CSS custom properties defined on `:root` in `tokens.css`. Tokens include
  colour roles (`--bg`, `--surface`, `--surface-raised`, `--text`, `--text-muted`, `--border`,
  `--accent`, `--accent-strong`, `--cool`, `--cool-strong`, `--focus`, `--piano-white`,
  `--piano-black` and related strokes), typography (font families, a small type scale), spacing,
  radii (`--radius-sm/md/lg/pill`), shadows, and motion durations/easings. Components never
  reference raw colour values.
- **Look & feel:** neutral navy/ink background with a soft radial glow behind the wheel;
  translucent raised card for the detail panel (1 px hairline border, soft shadow, large radius);
  one variable sans UI font plus a Noto Music subset for the treble clef and accidentals; generous
  whitespace; amber accent for the sharp side, guitar roots and chord roots and a cool tone for
  the flat side and minor chords, with C as a neutral anchor.
- **Responsive:** mobile-first; breakpoints at ~640 px (stacked: wheel above, detail below) and
  ~980 px (side-by-side, wheel roughly 55% width). Uses `dvh`/`safe-area-inset` where relevant.
  Chord visualisations use three columns on wide cards and a two-column grid with the piano
  spanning both columns at narrow widths. Touch targets ≥ 44 px; no horizontal scroll from 320 px
  upward.
- **Motion:** CSS transitions only (selection highlight, hover/focus states); all animation wrapped
  in `prefers-reduced-motion: no-preference`.

### 5.9 Accessibility

- WCAG 2.2 AA contrast for text and interactive states in the dark theme.
- Full keyboard operation of the wheel (arrows, Home/End, Enter/Space) and all controls.
- Visible focus ring token on every focusable element; focus never trapped.
- Screen-reader labels for segments, the detail panel as a polite live region, semantic landmarks
  (`header`, `main`), and descriptive `role="img"` labels for the key-signature staff and every
  chord staff, guitar and piano diagram.
- `prefers-reduced-motion` respected; text zoom to 200% does not clip content.
- Automated checks: axe-core run inside the Playwright suite over the wheel, staff notation,
  guitar and piano diagrams; manual keyboard pass in the milestone checklist.

---

## 6. PWA and offline design

### 6.1 Manifest

Generated by `vite-plugin-pwa` from `vite.config.ts`:

- `name`: "Circle — Circle of Fifths", `short_name`: "Circle", `description`, `lang: "en"`.
- `display: "standalone"`, `orientation: "any"`, `theme_color` / `background_color` matching the
  dark background (`#080c16`, updated if the palette changes).
- `start_url` and `scope` resolve to the deployment base `/circle/`.
- Icons: `icon-192.png`, `icon-512.png` (`purpose: "any"`), `icon-maskable-512.png`
  (`purpose: "maskable"` with the glyph inside the 80% safe zone), plus `apple-touch-icon.png`
  (180×180) and `favicon.svg`. Source art is one SVG in `src/assets/`; generated via
  `@vite-pwa/assets-generator`.
- `index.html`: `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`,
  `<link rel="manifest">`, `<link rel="apple-touch-icon">`, single dark `theme-color` and
  `color-scheme` meta tags.

### 6.2 Service worker and caching

- Generated by Workbox (`generateSW` via `vite-plugin-pwa`), registered from `src/pwa/register-sw.ts`
  using `virtual:pwa-register` (`registerType: 'prompt'`, `injectRegister: null` — manual wiring so
  we control the UX).
- **Precache:** the entire app shell with revision hashes:
  `globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,woff2}']`. Expected precache size is
  well under 500 KB.
- **Fetch strategy:** precache-first for the app shell (served by the Workbox precache route).
  No runtime caching rules in v1 because there are no runtime network requests.
- **Navigation:** `navigateFallback: 'index.html'` + `cleanupOutdatedCaches: true`. Note that on
  GitHub Pages a *cold* deep-link load (e.g. `/circle/foo`) 404s before the SW controls the page;
  v1 only uses the query string (`/?key=G`), which always resolves to `/circle/` and is not
  affected. If path-based routes are added later, either use hash routing or ship a `404.html`
  copy of `index.html` (see §9.5).
- **Updates:** with `prompt`, a new SW installs in the background and waits. The app sets
  `updateReady: true` (via `onNeedRefresh`), showing `<app-update-prompt>`; "Reload" triggers
  `updateSW(true)` (skip waiting + reload). `onOfflineReady` may show a one-time "Ready to work
  offline" note. The app also calls `registration.update()` when the tab becomes visible again
  (throttled) so long-lived installed windows notice releases.
- **Dev behaviour:** `devOptions.enabled: false`; test the SW through `npm run build && npm run preview`
  (and in Playwright). Never rely on SW in `npm run dev`.

### 6.3 Offline behaviour

| Scenario | Behaviour |
|---|---|
| First visit online | App shell + fonts + icons precached during install. |
| Any later visit / installed launch, offline | Full functionality: wheel, detail panel with staff/guitar/piano diagrams, stored preferences, URL `?key=` selection. |
| Installed app after an update was fetched while offline | Not possible; updates require network. Prompt appears once online. |
| Runtime data | None. No API calls, no third-party requests, no analytics. |

### 6.4 Installability checklist (verified by tests)

- HTTPS served (GitHub Pages) with manifest and icons reachable under `/circle/`.
- Service worker registered with scope `/circle/` and controlling the page after first load.
- Lighthouse "installable" criteria satisfied; verified in CI with an optional Lighthouse run.

---

## 7. Testing strategy

| Level | Tool | Scope | Runs |
|---|---|---|---|
| Unit | Vitest (node) | `src/domain/**`, `src/presentation/**` (including staff/guitar/piano layout), `src/state/persistence.ts` logic | `npm test` locally; CI |
| Component | Vitest browser mode + Playwright + `@open-wc/testing-helpers` | `cotf-wheel` (rendering, events, keyboard), `cotf-key-detail` (signature and chord diagrams), `app-shell` | locally; CI |
| E2E / PWA | Playwright (`tests/e2e/`) against `vite preview` at `/circle/` | see below | CI |

Unit coverage for `src/domain/` and `src/presentation/` is enforced at **100 %** (these are small,
pure modules); component coverage is best-effort.

**Domain test cases (minimum):** every major key's signature count and accidentals; every scale's
7 notes with correct letters (no mixed sharps/flats, no double letters); relative minors; all 84
diatonic triads' quality and spelling; enharmonic slot 6 in both spellings; key-id ⇄ tonic parsing
and invalid ids.

**Presentation test cases (minimum):** key-signature accidental placement; chord staff noteheads,
stems, accidentals and ledger lines; a valid root-position guitar triad shape for every diatonic
chord (chord tones, bass root, markers, base fret); piano key geometry and active/root highlights.

**E2E cases (minimum):**
1. Cold load at `/circle/` renders the wheel with 12 majors and 12 minors; C is selected by default;
   the detail panel shows the key-signature staff and three diagrams (staff, guitar, piano) on every
   chord card.
2. Clicking a segment updates the detail panel, diagrams and URL, and the panel content matches
   expected theory (e.g. D major → `F♯ C♯`, `D E F♯ G A B C♯`, D/F♯/A diagrams).
3. Keyboard-only: Tab to the wheel, arrows move focus, Enter selects, detail updates.
4. Enharmonic toggle switches F♯ ↔ G♭ everywhere (segment label, panel, notation, chord diagrams,
   URL).
5. The app is dark-only: no `data-theme`, no theme selector, dark `color-scheme` and single
   `theme-color`, even when the OS prefers light; legacy stored `{ selectedKey, theme }` data is
   ignored safely.
6. Deep link `?key=A` selects A; an invalid `?key=H` falls back safely.
7. **Offline:** load, wait for SW control + precache, go offline, reload → app renders and is
   fully interactive (including notation, guitar and piano diagrams); a second offline reload
   still works.
8. **Manifest/PWA:** manifest link resolves under `/circle/`, fields and icon URLs are valid and
   return 200; SW scope is `/circle/`.
9. **Axe:** no serious/critical violations across the wheel, staff notation, guitar and piano
   diagrams for sharp and flat keys.
10. **Layout:** no horizontal scrolling at 320 px and chord diagrams remain visible without
    clipping.

Optional (non-blocking) Lighthouse CI budget on the built app: Performance ≥ 95, Accessibility 100,
Best Practices ≥ 95; initial JS ≤ 40 KB gzip; total precache ≤ 500 KB.

---

## 8. Deployment structure (GitHub Pages)

### 8.1 Target

- **Host:** GitHub Pages, project site → `https://alisabzevari.github.io/circle/`.
- **Base path:** `/circle/` (constant `base` in `vite.config.ts`; Vite serves dev at
  `http://localhost:5173/circle/`). Asset URLs use `import.meta.env.BASE_URL`; the PWA manifest
  and service worker inherit the base path from the plugin config. Never hardcode root-absolute
  asset paths.
- **Publishing model:** official GitHub Pages **Actions artifact** flow (`actions/configure-pages`
  → `actions/upload-pages-artifact` → `actions/deploy-pages`). The `dist/` folder is the artifact;
  no `gh-pages` branch and no long-lived PAT.
- **One-time repo setup (manual):** on GitHub, *Settings → Pages → Build and deployment → Source:
  **GitHub Actions***. Make sure Actions are enabled for the repository. The `github-pages`
  environment is created automatically on the first deploy.

### 8.2 Workflow — `.github/workflows/ci-cd.yml`

Triggers: `pull_request` → `master` (verify only); `push` → `master` (verify + deploy);
`workflow_dispatch` (verify + deploy). Concurrency group cancels superseded runs per ref.

```yaml
name: CI/CD

on:
  push:
    branches: [master]
  pull_request:
    branches: [master]
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: pages-${{ github.ref }}
  cancel-in-progress: true

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24        # Active LTS
          cache: npm
      - run: npm ci
      # Component tests and E2E both run in real Chromium.
      - run: npx playwright install --with-deps chromium
      - run: npm run lint
      - run: npm run typecheck
      - run: npm run test          # vitest run: unit + component (browser provider)
      - run: npm run build         # outputs dist/ with SW + manifest
      - run: npm run test:e2e      # against vite preview at /circle/
      - uses: actions/upload-artifact@v7
        with:
          name: dist
          path: dist
          retention-days: 7

  deploy:
    needs: verify
    if: github.event_name != 'pull_request' && github.ref == 'refs/heads/master'
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pages: write
      id-token: write
    environment:
      name: github-pages
      url: ${{ steps.deploy.outputs.page_url }}
    steps:
      - uses: actions/download-artifact@v8
        with:
          name: dist
          path: dist
      - uses: actions/configure-pages@v6
      - uses: actions/upload-pages-artifact@v5
        with:
          path: dist
      - id: deploy
        uses: actions/deploy-pages@v5
```

Notes:

- **The deployed artifact is exactly the `dist/` that passed all checks** in `verify` (downloaded,
  not rebuilt), so what ships is what was tested.
- Action versions above are the current majors at the time of writing; Dependabot keeps them
  fresh. `actions/configure-pages` is also used to confirm Pages is enabled with source "Actions".
- `deploy` runs only for the `master` branch, after `verify` succeeds. A failed check blocks the
  deploy; nothing is published from PRs.
- The first deploy needs no secrets — the job's `id-token: write` + `pages: write` permissions
  handle OIDC authentication with Pages.

### 8.3 Branching and day-to-day flow

1. Work on a feature branch → open a PR to `master` → `verify` runs (lint, types, unit, component,
   e2e, build). A green check is the merge gate.
2. Merge to `master` (squash or merge commit, either is fine) → the same pipeline runs → `deploy`
   publishes to https://alisabzevari.github.io/circle/ within a minute or two.
3. **Rollback:** revert the offending commit on `master` (redeploys previous state), or use
   *Actions → the last good run → Re-run jobs* to redeploy that build. Previous Pages deployments
   remain in the environment history.

Optional, later: PR previews are not natively supported by GitHub Pages; if previews are wanted,
add a separate Cloudflare Pages / Netlify preview job rather than changing the production flow.

### 8.4 Future routing / base-path caveats

- Query-param state (`?key=G`) works on GitHub Pages with no server config.
- If path-based routes are ever introduced, prefer **hash routing** (`/#/…`) — it needs no server
  support and works offline with the precached `index.html`. Otherwise, add a post-build step that
  copies `dist/index.html` to `dist/404.html`; combined with `navigateFallback` this serves deep
  links after the SW is active (cold deep links still work via GitHub's 404 page).
- A custom domain later: add `public/CNAME`, change `base` to `/`, update the URL in this spec.

### 8.5 Repository hygiene

- `.gitignore`: `node_modules/`, `dist/`, `dev-dist/`, `coverage/`, `playwright-report/`,
  `test-results/`, `.vitest/`, `.DS_Store`, `*.local`.
- `.github/dependabot.yml`: weekly updates for `npm` and `github-actions`, minor/patch grouped.
- Branch protection on `master` (recommended): require the `verify` check and PRs before merging.

---

## 9. Configuration sketches

### 9.1 `vite.config.ts`

```ts
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/circle/',
  build: { target: 'es2022', sourcemap: true },
  plugins: [
    VitePWA({
      registerType: 'prompt',
      injectRegister: null,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Circle — Circle of Fifths',
        short_name: 'Circle',
        description: 'An offline-first circle of fifths for learning music theory.',
        lang: 'en',
        display: 'standalone',
        orientation: 'any',
        theme_color: '#080c16',
        background_color: '#080c16',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,woff2}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
      devOptions: { enabled: false },
    }),
  ],
});
```

### 9.2 `package.json` scripts

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "typecheck": "tsc --noEmit",
    "lint": "eslint .",
    "format": "prettier --write .",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "generate-pwa-assets": "pwa-assets-generator"
  }
}
```

### 9.3 Dependency list

- **Runtime:** `lit`, `@lit/context`
- **Dev:** `typescript`, `vite`, `vite-plugin-pwa`, `@vite-pwa/assets-generator`, `vitest`,
  `@vitest/browser`, `playwright`, `@playwright/test`, `@open-wc/testing-helpers`, `eslint`,
  `@eslint/js`, `typescript-eslint`, `eslint-plugin-lit`, `eslint-plugin-wc`, `prettier`, `globals`

### 9.4 `tsconfig.json` highlights

`strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`,
`target: "ES2022"`, `module: "ESNext"`, `moduleResolution: "bundler"`, `lib: ["ES2022", "DOM", "DOM.Iterable"]`,
`experimentalDecorators: false` + `useDefineForClassFields: true` (standard decorators as supported
by Lit 3), `types: ["vite/client", "vite-plugin-pwa/client"]`, `noEmit: true`.

---

## 10. Quality bars (definition of done for v1)

- [ ] `npm run lint`, `typecheck`, `test`, `build`, `test:e2e` all pass locally and in CI.
- [ ] 100 % unit coverage on `src/domain/**` and `src/presentation/**`.
- [ ] Wheel, detail panel (key-signature staff and chord staff/guitar/piano diagrams), enharmonic
      toggle, keyboard flow and deep links work as in §3.
- [ ] Works offline after first load (verified by the Playwright offline tests) and is installable
      on Chromium desktop/Android and iOS Safari (manual smoke: Lighthouse installable check).
- [ ] Update prompt appears and reloads into the new version when a second build is deployed.
- [ ] Axe: no serious/critical violations; dark-only theme meets AA contrast; manual keyboard pass
      done.
- [ ] No layout shift on load (font preloaded/`font-display` handled), no horizontal scroll at 320 px.
- [ ] Initial JS ≤ 40 KB gzip; precache ≤ 500 KB; Lighthouse Performance ≥ 95.
- [ ] Merging to `master` deploys automatically to https://alisabzevari.github.io/circle/.
- [ ] README documents local dev, build/test commands, the live URL, and the one-time Pages setup.

---

## 11. Milestones

| # | Milestone | Outcome / acceptance |
|---|---|---|
| M0 | **Scaffold & pipeline** | Vite + Lit + TS project builds; PWA plugin emits manifest/SW; placeholder shell deploys to Pages via Actions on merge to `master`. |
| M1 | **Domain & theory tests** | `domain/` fully implemented and 100 % tested: keys, signatures, scales, relative minors, diatonic chords, enharmonic spelling. |
| M2 | **Wheel UI** | SVG wheel renders with 12 + 12 labels, dark tokens applied, responsive at 320 px–desktop, selection + keyboard + enharmonic toggle working, component tests green. |
| M3 | **Detail panel & state** | Store/context wiring, detail panel complete with key-signature staff, scale and chord staff/guitar/piano diagrams, URL `?key=` sync and persistence (dark-only, no theme selector). |
| M4 | **PWA polish** | Icons generated, SW precache + update prompt working in preview, offline E2E green, install button, Lighthouse pass, a11y pass. |
| M5 | **v1 release** | README, all §10 checks ticked, deployed build verified on the live URL (offline + installable). |

---

## 12. Open questions (resolved before implementation)

1. **Brand:** "Circle" as the short name with "Circle of Fifths" as the descriptor (manifest, header
   wordmark, icon).
2. **Enharmonic default:** F♯ major / D♯ minor is the default at slot 6, with an in-place toggle to
   G♭ major / E♭ minor.
3. **Visual direction:** dark-only ink/navy with amber (sharp) vs cool blue (flat) accents;
   self-hosted Inter for UI text plus a Noto Music subset for the treble clef and accidentals.
4. **Detail panel depth for v1:** key signature as staff notation and list, relative minor, all
   seven scale notes, and all seven diatonic chords with roman numerals, spelled notes, staff
   notation, guitar chord diagram and piano keyboard.
