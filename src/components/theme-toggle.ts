import { LitElement, css, html, svg, type TemplateResult } from 'lit';
import type { ThemeMode } from '../state/types';
import { StoreController } from '../state/store-controller';
import { shadowBase } from '../styles/shadow';

interface ThemeOption {
  readonly value: ThemeMode;
  readonly caption: string;
  readonly label: string;
}

const OPTIONS: readonly ThemeOption[] = [
  { value: 'system', caption: 'System', label: 'System theme' },
  { value: 'light', caption: 'Light', label: 'Light theme' },
  { value: 'dark', caption: 'Dark', label: 'Dark theme' },
];

function iconFor(mode: ThemeMode): TemplateResult {
  if (mode === 'light') {
    return svg`
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
      </svg>`;
  }
  if (mode === 'dark') {
    return svg`
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
      </svg>`;
  }
  return svg`
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>`;
}

export class ThemeToggle extends LitElement {
  private readonly store = new StoreController(this);

  override render(): TemplateResult {
    const current = this.store.state.theme;
    return html`
      <div class="toggle" role="group" aria-label="Color theme">
        ${OPTIONS.map((option) => {
          const active = current === option.value;
          return html`
            <button
              type="button"
              class="option ${active ? 'active' : ''}"
              aria-pressed=${active ? 'true' : 'false'}
              aria-label=${option.label}
              title=${option.label}
              @click=${() => this.store.setTheme(option.value)}
            >
              ${iconFor(option.value)}
              <span class="caption">${option.caption}</span>
            </button>
          `;
        })}
      </div>
    `;
  }

  static override styles = [
    shadowBase,
    css`
      :host {
        display: inline-block;
      }

      .toggle {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        padding: 3px;
        border-radius: var(--radius-pill);
        background: color-mix(in srgb, var(--text) 7%, transparent);
        border: 1px solid var(--border);
      }

      .option {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 34px;
        padding: 0 11px;
        border-radius: var(--radius-pill);
        color: var(--text-muted);
        font-size: 13px;
        font-weight: 560;
        white-space: nowrap;
      }

      .option:hover {
        color: var(--text);
      }

      .option.active {
        color: var(--text);
        background: var(--surface-raised);
        box-shadow:
          0 1px 2px rgba(0, 0, 0, 0.14),
          0 0 0 1px var(--border);
      }

      .option svg {
        width: 15px;
        height: 15px;
        flex: none;
      }

      @media (prefers-reduced-motion: no-preference) {
        .option {
          transition:
            color var(--duration-fast) ease,
            background-color var(--duration-fast) ease;
        }
      }

      @media (max-width: 600px) {
        .caption {
          display: none;
        }

        .option {
          padding: 0 9px;
        }
      }
    `,
  ];
}

customElements.define('theme-toggle', ThemeToggle);

declare global {
  interface HTMLElementTagNameMap {
    'theme-toggle': ThemeToggle;
  }
}
