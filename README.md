# Circle — Circle of Fifths

An installable, offline-first circle-of-fifths PWA for learning music theory.

**Live app:** <https://alisabzevari.github.io/circle/>

Pick a major key on the wheel to see its key signature, scale and all seven diatonic chords. The
relative minor follows the selection, the enharmonic slot toggles between F♯ and G♭, and the whole
app keeps working without a network connection after the first visit.

## Highlights

- **Interactive SVG wheel** — 12 major keys outer ring, 12 relative minors inner ring, with the
  sharp side in warm amber and the flat side in cool blue.
- **Complete detail panel** — key name, relative minor, key signature and accidentals in order,
  seven-note scale, and seven diatonic triads with roman numerals, qualities and spelled notes.
- **Enharmonic toggle** — F♯ major / D♯ minor ↔ G♭ major / E♭ minor on slot 6, updating the wheel,
  panel, URL and hub colours together.
- **Keyboard and screen-reader friendly** — the wheel is a single tab stop with roving focus
  (arrows, Home, End, Enter/Space); selection follows focus; the panel announces key changes.
- **Deep links and persistence** — `?key=D` selects a key on load; otherwise the last selection and
  theme come from `localStorage`, falling back to C major and the system theme.
- **Installable PWA** — web manifest, icons, precached app shell and fonts via Workbox, an install
  button when the browser offers one, and an update prompt when a new version is waiting.
- **Light and dark themes** — follows `prefers-color-scheme` by default, with a System / Light /
  Dark switch and a no-flash inline bootstrap script.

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
  functions and lines.
- **Component tests** (`src/components/*.test.ts`) run in real Chromium via Vitest browser mode:
  wheel rendering and keyboard navigation, enharmonic toggle, detail panel, theme toggle, update
  prompt, install button and app shell wiring.
- **E2E tests** (`tests/e2e/`) drive the production build served by `vite preview`:
  - cold load and theory content for D major, A minor and other keys;
  - click, keyboard-only, deep-link and invalid-query flows;
  - F♯ ↔ G♭ spelling across wheel, panel and URL;
  - theme switching, persistence and live `prefers-color-scheme` emulation;
  - offline reload and interaction after service-worker activation (including a second offline
    reload);
  - manifest, icons and service-worker scope under `/circle/`;
  - `@axe-core/playwright` checks in both themes (no serious/critical violations);
  - no horizontal scrolling at 320 px.

## Project structure

```text
src/
├─ domain/          Pure music theory: line of fifths, spellings, signatures, scales, triads
├─ presentation/    Formatting helpers and SVG wheel geometry
├─ state/           Store, persistence, URL sync, theme application, Lit context bridge
├─ components/      Lit custom elements (app shell, header, wheel, detail panel, toggles, prompts)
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
- Workbox precaches the built HTML, JS, CSS, fonts, SVG and icons (about 185 KiB), with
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
- **Noto Music** (subset covering musical symbols/accidentals) — renders ♯/♭/♮ with the rest of the
  typography, licensed under the SIL Open Font License 1.1
  (`src/assets/fonts/OFL-NotoMusic.txt`).

Application code is provided as-is for this repository.
