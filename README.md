# Circle — Circle of Fifths

An installable, offline-first circle-of-fifths PWA for learning music theory.

**Live app:** <https://alisabzevari.github.io/circle/>

Pick a major or relative minor key on the wheel — switch between the two with the Major/Minor
toggle in the header — to see its key details split into Scale and Chords tabs. The Scale tab
covers the key signature on a treble staff, scale notes and intervals, degree names and one-octave
piano fingerings for both hands; the Chords tab shows all seven diatonic chords, each with staff
notation, a guitar chord diagram and highlighted piano keys. The relative key follows the
selection, the enharmonic slot toggles between F♯ and G♭, and the whole app keeps working without a
network connection after the first visit.

## Highlights

- **Interactive SVG wheel** — 12 major keys and 12 relative minors arranged on outer and inner
  rings, with the sharp side in warm amber and the flat side in cool blue.
- **Major / Minor toggle** — the segmented control in the header switches the outer ring, hub and
  detail panel between major keys and their relative natural minors (scales, key signatures and
  diatonic chords all follow).
- **Tabbed detail panel** — key name and relative key above accessible **Scale** and **Chords**
  tabs, with keyboard support (arrow keys, Home/End) and the chosen tab kept while changing keys.
- **Scale tab with piano fingering** — key signature drawn on a treble staff with the accidentals
  listed in order, the seven-note scale, whole/half-step interval pattern, scale-degree names and a
  fixed C-to-B piano keyboard with right-hand fingers above and left-hand fingers below (the tonic
  key shows both start and octave fingers), plus right- and left-hand finger sequences for
  one-octave scale practice.
- **Diatonic chords with three visual aids** — every triad shows roman numeral, quality and spelled
  notes plus compact treble-staff notation, a guitar chord diagram and a fixed C-to-C
  two-octave piano keyboard with the three root-position chord notes highlighted from the root.
- **Enharmonic toggle** — F♯ major / D♯ minor ↔ G♭ major / E♭ minor on slot 6, updating the wheel,
  panel, staff notation, chord diagrams, URL and hub colours together.
- **Keyboard and screen-reader friendly** — the wheel is a single tab stop with roving focus
  (arrows, Home, End, Enter/Space); selection follows focus; the panel announces key changes and
  every diagram has a descriptive label.
- **Deep links and persistence** — `?key=D` and `?mode=minor` select a key and mode on load;
  otherwise the last selection comes from `localStorage`, falling back to C major.
- **Installable PWA** — web manifest, icons, precached app shell and fonts via Workbox, an install
  button when the browser offers one, and an update prompt when a new version is waiting.
- **Dark-only interface** — one polished dark theme with `color-scheme: dark`; there is no light
  theme or theme selector.

## Tech stack

Lit 3 + `@lit/context`, TypeScript, Vite, `vite-plugin-pwa` (Workbox), Vitest (node unit tests and
browser component tests through Playwright), Playwright E2E with `@axe-core/playwright`, ESLint and
Prettier. Runtime dependencies are only `lit` and `@lit/context`.

## Getting started

Requirements: Node.js ≥ 22.12 (CI uses Node 24) and npm.

```bash
npm install
npm run dev
```

Open <http://localhost:5173/circle/>. The production base path is `/circle/`, so dev URLs include it
too.

The service worker is only registered in production builds:

```bash
npm run build
npm run preview   # http://localhost:4173/circle/
```

## Scripts

| Command                       | What it does                                                                      |
| ----------------------------- | --------------------------------------------------------------------------------- |
| `npm run dev`                 | Vite dev server at `/circle/` (service worker disabled)                           |
| `npm run build`               | Type-check, then build `dist/` with hashed assets, manifest and service worker    |
| `npm run preview`             | Serve `dist/` locally at `/circle/`                                               |
| `npm run typecheck`           | `tsc --noEmit`                                                                    |
| `npm run lint`                | ESLint (TypeScript, Lit, web components rules)                                    |
| `npm run format:check`        | Prettier check (`npm run format` writes changes)                                  |
| `npm run test`                | Vitest: unit tests + browser component tests, with coverage thresholds            |
| `npm run test:watch`          | Vitest in watch mode                                                              |
| `npm run test:e2e`            | Playwright E2E against a preview build at `/circle/`                              |
| `npm run generate-pwa-assets` | Regenerate PNG icons/favicon from `public/icon.svg` (uses `pwa-assets.config.ts`) |

Before running the browser tests for the first time, install Chromium:

```bash
npx playwright install chromium
```

## Testing

- **Unit tests** (`src/domain/*.test.ts`, `src/presentation/*.test.ts`, `src/state/*.test.ts`) run in
  Node. `src/domain/**` and `src/presentation/**` are enforced at 100% statements, branches,
  functions and lines, including scale intervals and fingerings for every key.
- **Component tests** (`src/components/*.test.ts`) run in real Chromium via Vitest browser mode:
  wheel rendering and keyboard navigation, major/minor and enharmonic toggles, detail panel tabs
  and keyboard navigation, scale intervals/degree names/piano fingering, key-signature staff and
  chord staff/guitar/piano visuals, update prompt, install button and app shell wiring.
- **E2E tests** (`tests/e2e/`) drive the production build served by `vite preview`:
  - cold load and theory content for C, D major and other keys, including scale intervals,
    degree names and piano fingerings plus staff notation, guitar diagrams and piano keys for
    every diatonic chord in the Chords tab;
  - click, keyboard-only, deep-link and invalid-query flows;
  - F♯ ↔ G♭ spelling across wheel, panel, URL and diagrams;
  - major ↔ minor switching across the header control, wheel, panel, URL, persistence and
    `?mode=minor` deep links;
  - dark-only rendering with persisted preferences and no theme selector, even when the OS prefers
    light;
  - offline reload and interaction after service-worker activation (including a second offline
    reload);
  - manifest, icons and service-worker scope under `/circle/`;
  - `@axe-core/playwright` checks for the wheel, notation, guitar and piano diagrams (no
    serious/critical violations);
  - no horizontal scrolling or clipped diagrams at 320 px.

## Project structure

```text
src/
├─ domain/          Pure music theory: line of fifths, spellings, signatures, scales, fingerings, triads
├─ presentation/    Formatting, SVG wheel geometry and staff/guitar/piano layout
├─ state/           Store, persistence, URL sync and Lit context bridge
├─ components/      Lit custom elements (app shell, header, wheel, detail panel, diagrams, prompts)
├─ pwa/             Service-worker registration and update lifecycle
├─ styles/          Design tokens, base styles, shared shadow-DOM styles
├─ assets/fonts/    Self-hosted Inter variable + Noto Music subset with OFL licences
├─ main.ts          Entry point: styles, <app-shell>, service-worker registration
└─ test-utils/      Context provider harness for component tests

public/             PWA icon sources and generated favicons/icons
tests/e2e/          Playwright end-to-end, offline, PWA and accessibility tests
specs/              Approved product/architecture spec (001-circle-of-fifths-pwa.md)
.github/            CI/CD workflow (verify + deploy to Pages) and Dependabot config
```

## PWA and offline behaviour

- The manifest is emitted at `/circle/manifest.webmanifest` with `start_url` and `scope` set to
  `/circle/`, `display: standalone`, and 192/512/maskable icons.
- Workbox precaches the built HTML, JS, CSS, fonts, SVG and icons (about 192 KiB), with
  `navigateFallback: index.html` for offline reloads and `clientsClaim: true`.
- `registerType: 'prompt'` means a newly deployed version waits; the app shows a bottom toast with
  **Reload**, which activates the waiting service worker and reloads. Registration is guarded to
  production builds only.
- Fonts are bundled and self-hosted, so no third-party requests are made at runtime.

## Deployment

Every push/PR to `master` runs the `verify` job in `.github/workflows/ci-cd.yml`: lint, typecheck,
unit + component tests, build, E2E tests. On `master` (push or manual `workflow_dispatch`) the
`deploy` job downloads the exact `dist/` artifact that passed verification and publishes it with the
official GitHub Pages Actions (`configure-pages` → `upload-pages-artifact` → `deploy-pages`). PRs
only verify and never deploy.

**One-time repository setup:** on GitHub open **Settings → Pages → Build and deployment → Source**
and choose **GitHub Actions**. Make sure Actions are enabled for the repository. The `github-pages`
environment is created automatically on the first deploy, and no secrets or long-lived tokens are
needed.

> **Private repositories:** GitHub Pages on a private repository requires a plan that includes it
> (for example GitHub Pro/Team). On a free plan, either make the repository public or upgrade before
> enabling Pages; otherwise `actions/configure-pages` fails and the `deploy` job cannot publish the
> site. The `verify` job (lint, typecheck, tests, build, E2E) works regardless of visibility.

The site is served from the project path `/circle/`, so `base: '/circle/'` in `vite.config.ts` must
stay in sync with the repository name (or a custom domain would require changing it).

## Branching and rollback

Work on a feature branch, open a PR to `master`, and merge once `verify` is green. `master` deploys
automatically. To roll back, revert the offending commit on `master` (redeploying the previous
state), or re-run the jobs of an earlier successful workflow run from the Actions tab.

## Fonts and licences

- **Inter** (variable) — UI text, licensed under the SIL Open Font License 1.1
  (`src/assets/fonts/OFL-Inter.txt`).
- **Noto Music** (subset covering the treble clef and musical symbols/accidentals) — renders 𝄞,
  ♯/♭/♮ and note symbols with the rest of the typography, licensed under the SIL Open Font License
  1.1 (`src/assets/fonts/OFL-NotoMusic.txt`).

Application code is provided as-is for this repository.
