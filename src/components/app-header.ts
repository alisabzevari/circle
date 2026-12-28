import { LitElement, css, html, svg, type TemplateResult } from 'lit';
import { shadowBase } from '../styles/shadow';
import './theme-toggle';
import './app-install-button';

const BRAND_DOTS: readonly { cx: number; cy: number; tone: 'natural' | 'sharp' | 'flat' }[] = [
  { cx: 16, cy: 5, tone: 'natural' },
  { cx: 21.5, cy: 6.47, tone: 'sharp' },
  { cx: 25.53, cy: 10.5, tone: 'sharp' },
  { cx: 27, cy: 16, tone: 'sharp' },
  { cx: 25.53, cy: 21.5, tone: 'sharp' },
  { cx: 21.5, cy: 25.53, tone: 'sharp' },
  { cx: 16, cy: 27, tone: 'sharp' },
  { cx: 10.5, cy: 25.53, tone: 'flat' },
  { cx: 6.47, cy: 21.5, tone: 'flat' },
  { cx: 5, cy: 16, tone: 'flat' },
  { cx: 6.47, cy: 10.5, tone: 'flat' },
  { cx: 10.5, cy: 6.47, tone: 'flat' },
];

export class AppHeader extends LitElement {
  override render(): TemplateResult {
    return html`
      <header class="header">
        <div class="inner">
          <div class="brand">
            <span class="brand-mark" aria-hidden="true">
              ${svg`
                <svg viewBox="0 0 32 32">
                  ${BRAND_DOTS.map(
                    (dot) =>
                      svg`<circle class="dot ${dot.tone}" cx=${dot.cx} cy=${dot.cy}
                        r=${dot.tone === 'natural' ? 2.4 : 2}></circle>`,
                  )}
                </svg>`}
            </span>
            <span class="brand-text">
              <span class="brand-name">Circle</span>
              <span class="brand-tag">Circle of fifths</span>
            </span>
          </div>
          <div class="actions">
            <app-install-button></app-install-button>
            <theme-toggle></theme-toggle>
          </div>
        </div>
      </header>
    `;
  }

  static override styles = [
    shadowBase,
    css`
      :host {
        display: block;
        position: sticky;
        top: 0;
        z-index: 20;
      }

      .header {
        height: var(--header-height);
        border-bottom: 1px solid var(--border);
        background: color-mix(in srgb, var(--bg) 74%, transparent);
        backdrop-filter: blur(18px) saturate(1.3);
        -webkit-backdrop-filter: blur(18px) saturate(1.3);
      }

      .inner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        height: 100%;
        max-width: 1180px;
        margin-inline: auto;
        padding: 0 clamp(16px, 3vw, 32px);
      }

      .brand {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }

      .brand-mark {
        display: grid;
        place-items: center;
        width: 34px;
        height: 34px;
        flex: none;
      }

      .brand-mark svg {
        width: 30px;
        height: 30px;
        overflow: visible;
      }

      .dot.natural {
        fill: var(--text);
      }

      .dot.sharp {
        fill: var(--accent);
      }

      .dot.flat {
        fill: var(--cool);
      }

      .brand-text {
        display: flex;
        flex-direction: column;
        line-height: 1.15;
        min-width: 0;
      }

      .brand-name {
        font-size: 17px;
        font-weight: 720;
        letter-spacing: -0.01em;
      }

      .brand-tag {
        color: var(--text-muted);
        font-size: 11.5px;
        font-weight: 520;
        letter-spacing: 0.02em;
        white-space: nowrap;
      }

      .actions {
        display: flex;
        align-items: center;
        gap: 8px;
        flex: none;
      }

      @media (max-width: 420px) {
        .brand-tag {
          display: none;
        }
      }
    `,
  ];
}

customElements.define('app-header', AppHeader);

declare global {
  interface HTMLElementTagNameMap {
    'app-header': AppHeader;
  }
}
