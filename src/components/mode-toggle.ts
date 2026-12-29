import { LitElement, css, html, type TemplateResult } from 'lit';
import type { Mode } from '../domain/types';
import { StoreController } from '../state/store-controller';
import { shadowBase } from '../styles/shadow';

const MODES: readonly { readonly value: Mode; readonly label: string }[] = [
  { value: 'major', label: 'Major' },
  { value: 'minor', label: 'Minor' },
];

/** Header control that switches the wheel and detail panel between major and relative minor. */
export class ModeToggle extends LitElement {
  private readonly store = new StoreController(this);

  override render(): TemplateResult {
    const mode = this.store.state.mode;
    return html`
      <div class="modes" role="group" aria-label="Scale mode">
        ${MODES.map((option) => {
          const active = mode === option.value;
          return html`
            <button
              type="button"
              class="mode-option ${active ? 'active' : ''}"
              aria-pressed=${active ? 'true' : 'false'}
              @click=${() => this.store.setMode(option.value)}
            >
              ${option.label}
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

      .modes {
        display: inline-flex;
        gap: 2px;
        padding: 3px;
        border-radius: var(--radius-pill);
        border: 1px solid var(--border);
        background: color-mix(in srgb, var(--text) 6%, transparent);
      }

      .mode-option {
        height: 34px;
        padding: 0 13px;
        border-radius: var(--radius-pill);
        color: var(--text-muted);
        font-size: 13px;
        font-weight: 620;
        white-space: nowrap;
      }

      .mode-option:hover {
        color: var(--text);
      }

      .mode-option.active {
        color: var(--text);
        background: var(--surface-raised);
        box-shadow:
          0 1px 2px rgba(0, 0, 0, 0.14),
          0 0 0 1px var(--border);
      }

      @media (prefers-reduced-motion: no-preference) {
        .mode-option {
          transition:
            color var(--duration-fast) ease,
            background-color var(--duration-fast) ease;
        }
      }

      @media (max-width: 380px) {
        .mode-option {
          padding: 0 10px;
          font-size: 12.5px;
        }
      }
    `,
  ];
}

customElements.define('mode-toggle', ModeToggle);

declare global {
  interface HTMLElementTagNameMap {
    'mode-toggle': ModeToggle;
  }
}
