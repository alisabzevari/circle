import { LitElement, css, html, nothing, svg, type TemplateResult } from 'lit';
import { StoreController } from '../state/store-controller';
import { shadowBase } from '../styles/shadow';

export class AppUpdatePrompt extends LitElement {
  private readonly store = new StoreController(this);

  override render(): TemplateResult | typeof nothing {
    if (!this.store.state.updateReady) return nothing;
    return html`
      <div class="prompt" role="status" aria-live="polite">
        <span class="pulse" aria-hidden="true"></span>
        <p class="message">A new version of Circle is ready.</p>
        <button type="button" class="reload" @click=${() => this.store.applyUpdate()}>
          Reload
        </button>
        <button
          type="button"
          class="dismiss"
          aria-label="Dismiss update notice"
          @click=${() => this.store.dismissUpdate()}
        >
          ${svg`
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>`}
        </button>
      </div>
    `;
  }

  static override styles = [
    shadowBase,
    css`
      :host {
        position: fixed;
        left: 50%;
        bottom: max(20px, env(safe-area-inset-bottom));
        transform: translateX(-50%);
        z-index: 60;
        width: min(calc(100vw - 28px), 470px);
        pointer-events: none;
      }

      .prompt {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 10px 10px 16px;
        border-radius: var(--radius-pill);
        border: 1px solid var(--border-strong);
        background: var(--surface-raised);
        box-shadow: var(--shadow-card);
        pointer-events: auto;
      }

      .pulse {
        width: 8px;
        height: 8px;
        flex: none;
        border-radius: 50%;
        background: var(--accent);
        box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent) 22%, transparent);
      }

      .message {
        flex: 1;
        margin: 0;
        font-size: 13.5px;
        font-weight: 560;
        line-height: 1.35;
      }

      .reload {
        height: 34px;
        padding: 0 15px;
        border-radius: var(--radius-pill);
        background: var(--accent);
        color: var(--on-accent);
        font-size: 13px;
        font-weight: 680;
        white-space: nowrap;
      }

      .reload:hover {
        background: var(--accent-strong);
      }

      .dismiss {
        display: grid;
        place-items: center;
        width: 34px;
        height: 34px;
        flex: none;
        border-radius: 50%;
        color: var(--text-muted);
      }

      .dismiss:hover {
        color: var(--text);
        background: color-mix(in srgb, var(--text) 8%, transparent);
      }

      .dismiss svg {
        width: 15px;
        height: 15px;
      }

      @media (prefers-reduced-motion: no-preference) {
        .prompt {
          animation: rise var(--duration-base) var(--ease-out);
        }

        @keyframes rise {
          from {
            opacity: 0;
            transform: translateY(12px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      }
    `,
  ];
}

customElements.define('app-update-prompt', AppUpdatePrompt);

declare global {
  interface HTMLElementTagNameMap {
    'app-update-prompt': AppUpdatePrompt;
  }
}
