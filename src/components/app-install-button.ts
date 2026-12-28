import { LitElement, css, html, nothing, svg, type TemplateResult } from 'lit';
import { shadowBase } from '../styles/shadow';

/** Chromium's install prompt event (not yet in the standard DOM typings). */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export class AppInstallButton extends LitElement {
  private installEvent: BeforeInstallPromptEvent | null = null;

  private setInstallEvent(event: BeforeInstallPromptEvent | null): void {
    this.installEvent = event;
    this.requestUpdate();
  }

  private readonly onBeforeInstallPrompt = (event: Event): void => {
    event.preventDefault();
    this.setInstallEvent(event as BeforeInstallPromptEvent);
  };

  private readonly onInstalled = (): void => {
    this.setInstallEvent(null);
  };

  override connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener('beforeinstallprompt', this.onBeforeInstallPrompt);
    window.addEventListener('appinstalled', this.onInstalled);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener('beforeinstallprompt', this.onBeforeInstallPrompt);
    window.removeEventListener('appinstalled', this.onInstalled);
  }

  private readonly install = async (): Promise<void> => {
    const event = this.installEvent;
    if (!event) return;
    this.setInstallEvent(null);
    await event.prompt();
    await event.userChoice;
  };

  override render(): TemplateResult | typeof nothing {
    if (!this.installEvent) return nothing;
    return html`
      <button type="button" class="install" @click=${this.install}>
        ${svg`
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3v12M7 10l5 5 5-5M4 20h16" />
          </svg>`}
        <span class="caption">Install</span>
      </button>
    `;
  }

  static override styles = [
    shadowBase,
    css`
      :host {
        display: inline-block;
      }

      .install {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        height: 42px;
        padding: 0 16px;
        border-radius: var(--radius-pill);
        background: var(--text);
        color: var(--bg);
        font-size: 13.5px;
        font-weight: 620;
        white-space: nowrap;
      }

      .install:hover {
        opacity: 0.9;
      }

      .install svg {
        width: 15px;
        height: 15px;
      }

      @media (max-width: 600px) {
        .caption {
          display: none;
        }

        .install {
          padding: 0 11px;
        }
      }
    `,
  ];
}

customElements.define('app-install-button', AppInstallButton);

declare global {
  interface HTMLElementTagNameMap {
    'app-install-button': AppInstallButton;
  }
}
