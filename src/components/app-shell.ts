import { LitElement, css, html, type TemplateResult } from 'lit';
import { ContextProvider } from '@lit/context';
import { AppStore, loadInitialState } from '../state/app-store';
import { appStateContext } from '../state/context';
import { shadowBase } from '../styles/shadow';
import './app-header';
import './cotf-wheel';
import './cotf-key-detail';
import './app-update-prompt';

export class AppShell extends LitElement {
  readonly store: AppStore;

  constructor() {
    super();
    this.store = new AppStore(loadInitialState());
    new ContextProvider(this, { context: appStateContext, initialValue: this.store });
  }

  override render(): TemplateResult {
    return html`
      <div class="backdrop" aria-hidden="true"></div>
      <app-header></app-header>
      <main class="layout" id="main">
        <section class="stage" aria-label="Circle of fifths">
          <cotf-wheel></cotf-wheel>
        </section>
        <cotf-key-detail></cotf-key-detail>
      </main>
      <app-update-prompt></app-update-prompt>
    `;
  }

  static override styles = [
    shadowBase,
    css`
      :host {
        display: block;
        position: relative;
        isolation: isolate;
        min-height: 100dvh;
      }

      .backdrop {
        position: fixed;
        inset: 0;
        z-index: -1;
        pointer-events: none;
        background:
          radial-gradient(48rem 34rem at 8% -12%, var(--glow-warm), transparent 62%),
          radial-gradient(44rem 36rem at 106% 110%, var(--glow-cool), transparent 60%);
      }

      .layout {
        display: grid;
        gap: clamp(20px, 4vw, 44px);
        align-items: start;
        justify-items: center;
        max-width: 1180px;
        margin-inline: auto;
        padding: clamp(18px, 3.5vw, 40px) clamp(14px, 3vw, 32px) clamp(32px, 6vw, 64px);
      }

      .stage {
        display: flex;
        justify-content: center;
        width: 100%;
        min-width: 0;
      }

      cotf-key-detail {
        display: flex;
        justify-content: center;
      }

      @media (min-width: 980px) {
        .layout {
          grid-template-columns: minmax(0, 1.1fr) minmax(360px, 0.9fr);
          min-height: calc(100dvh - var(--header-height));
          padding-top: 24px;
          padding-bottom: 48px;
        }

        .stage {
          position: sticky;
          top: calc(var(--header-height) + 16px);
          align-self: start;
        }
      }
    `,
  ];
}

customElements.define('app-shell', AppShell);

declare global {
  interface HTMLElementTagNameMap {
    'app-shell': AppShell;
  }
}
