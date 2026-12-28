import { LitElement, css, html, nothing, type TemplateResult } from 'lit';
import { slotForKey } from '../domain/circle';
import { majorKey } from '../domain/keys';
import type { KeyId, Mode } from '../domain/types';
import { signatureSummary } from '../presentation/format';
import { StoreController } from '../state/store-controller';
import { shadowBase } from '../styles/shadow';
import { pitchHtml } from './pitch-text';

const SIXTH_SPELLINGS: readonly KeyId[] = ['F#', 'Gb'];

function relativeModeOf(mode: Mode): Mode {
  return mode === 'major' ? 'minor' : 'major';
}

export class CotfKeyDetail extends LitElement {
  private readonly store = new StoreController(this);

  override render(): TemplateResult {
    const selectedKey = this.store.state.selectedKey;
    const key = majorKey(selectedKey);
    const isEnharmonic = slotForKey(selectedKey).majorKeys.length > 1;
    return html`
      <section class="panel" aria-labelledby="key-title">
        <header class="panel-head">
          <div class="heading">
            <p class="eyebrow">Selected key</p>
            <div class="title-row" aria-live="polite" aria-atomic="true">
              <h2 class="title" id="key-title">${pitchHtml(key.tonic)} ${key.mode}</h2>
              <span class="relative-chip">
                relative ${pitchHtml(key.relativeTonic)} ${relativeModeOf(key.mode)}
              </span>
            </div>
          </div>
          ${isEnharmonic ? this.renderSpellingToggle(selectedKey) : nothing}
        </header>

        <section class="block" aria-labelledby="signature-heading">
          <h3 class="block-title" id="signature-heading">Key signature</h3>
          <div class="signature-row">
            <span class="signature-summary">${signatureSummary(key.signature)}</span>
            ${
              key.signature.accidentals.length > 0
                ? html`
                    <ul class="chips" aria-label="Accidentals in order">
                      ${key.signature.accidentals.map(
                        (pitch) => html`<li class="chip">${pitchHtml(pitch)}</li>`,
                      )}
                    </ul>
                  `
                : nothing
            }
          </div>
        </section>

        <section class="block" aria-labelledby="scale-heading">
          <h3 class="block-title" id="scale-heading">Scale</h3>
          <ol class="scale" aria-label="Scale notes">
            ${key.scale.map(
              (pitch, index) => html`
                <li class="note">
                  <span class="note-degree" aria-hidden="true">${index + 1}</span>
                  <span class="note-name">${pitchHtml(pitch)}</span>
                </li>
              `,
            )}
          </ol>
        </section>

        <section class="block" aria-labelledby="chords-heading">
          <h3 class="block-title" id="chords-heading">Diatonic chords</h3>
          <ol class="chords" aria-label="Diatonic chords">
            ${key.chords.map(
              (chord) => html`
                <li class="chord quality-${chord.quality}">
                  <span class="roman">${chord.romanNumeral}</span>
                  <span class="chord-name">${pitchHtml(chord.root)} ${chord.quality}</span>
                  <span class="chord-notes">
                    ${chord.notes.map(
                      (note, noteIndex) => html`${noteIndex > 0 ? ' ' : ''}${pitchHtml(note)}`,
                    )}
                  </span>
                </li>
              `,
            )}
          </ol>
        </section>
      </section>
    `;
  }

  private renderSpellingToggle(selectedKey: KeyId): TemplateResult {
    return html`
      <div class="spelling" role="group" aria-label="Enharmonic spelling">
        ${SIXTH_SPELLINGS.map((id) => {
          const active = selectedKey === id;
          const key = majorKey(id);
          return html`
            <button
              type="button"
              class="spelling-option ${active ? 'active' : ''}"
              aria-pressed=${active ? 'true' : 'false'}
              @click=${() => this.store.selectKey(id)}
            >
              ${pitchHtml(key.tonic)} ${key.mode}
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
        display: block;
        width: 100%;
        max-width: 460px;
      }

      .acc {
        font-family: 'Circle Music';
        font-size: 1.16em;
        letter-spacing: 0;
      }

      .panel {
        display: flex;
        flex-direction: column;
        gap: 22px;
        padding: clamp(20px, 3vw, 30px);
        border-radius: var(--radius-lg);
        border: 1px solid var(--border);
        background: var(--surface);
        backdrop-filter: blur(22px) saturate(1.25);
        -webkit-backdrop-filter: blur(22px) saturate(1.25);
        box-shadow: var(--shadow-card);
      }

      .panel-head {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .eyebrow {
        margin: 0 0 6px;
        color: var(--text-muted);
        font-size: 11.5px;
        font-weight: 660;
        letter-spacing: 0.16em;
        text-transform: uppercase;
      }

      .title-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 12px;
      }

      .title {
        margin: 0;
        font-size: clamp(30px, 3.4vw, 38px);
        font-weight: 730;
        letter-spacing: -0.025em;
        line-height: 1.05;
      }

      .relative-chip {
        padding: 4px 12px;
        border-radius: var(--radius-pill);
        border: 1px solid var(--border);
        background: color-mix(in srgb, var(--text) 5%, transparent);
        color: var(--text-muted);
        font-size: 12.5px;
        font-weight: 580;
        white-space: nowrap;
      }

      .spelling {
        display: inline-flex;
        align-self: flex-start;
        gap: 2px;
        padding: 3px;
        border-radius: var(--radius-pill);
        border: 1px solid var(--border);
        background: color-mix(in srgb, var(--text) 6%, transparent);
      }

      .spelling-option {
        height: 32px;
        padding: 0 13px;
        border-radius: var(--radius-pill);
        color: var(--text-muted);
        font-size: 13px;
        font-weight: 600;
        white-space: nowrap;
      }

      .spelling-option:hover {
        color: var(--text);
      }

      .spelling-option.active {
        color: var(--text);
        background: var(--surface-raised);
        box-shadow:
          0 1px 2px rgba(0, 0, 0, 0.14),
          0 0 0 1px var(--border);
      }

      .block + .block {
        padding-top: 20px;
        border-top: 1px solid var(--border);
      }

      .block-title {
        margin: 0 0 12px;
        color: var(--text-muted);
        font-size: 11.5px;
        font-weight: 660;
        letter-spacing: 0.16em;
        text-transform: uppercase;
      }

      .signature-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
      }

      .signature-summary {
        font-size: 16px;
        font-weight: 620;
      }

      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .chip {
        padding: 3px 10px;
        border-radius: var(--radius-pill);
        border: 1px solid var(--border);
        background: color-mix(in srgb, var(--text) 6%, transparent);
        font-size: 13.5px;
        font-weight: 640;
        line-height: 1.45;
      }

      .scale {
        display: grid;
        grid-template-columns: repeat(7, minmax(0, 1fr));
        gap: 6px;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .note {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 3px;
        padding: 9px 2px 8px;
        border-radius: 12px;
        border: 1px solid var(--border);
        background: color-mix(in srgb, var(--text) 4%, transparent);
      }

      .note-degree {
        color: var(--text-muted);
        font-size: 10.5px;
        font-weight: 620;
        line-height: 1.2;
      }

      .note-name {
        font-size: 14.5px;
        font-weight: 650;
        line-height: 1.3;
        white-space: nowrap;
      }

      .chords {
        display: flex;
        flex-direction: column;
        gap: 2px;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .chord {
        display: grid;
        grid-template-columns: 38px minmax(0, 1fr) auto;
        align-items: center;
        gap: 10px;
        padding: 7px 4px;
      }

      .chord + .chord {
        border-top: 1px solid color-mix(in srgb, var(--border) 75%, transparent);
      }

      .roman {
        display: grid;
        place-items: center;
        height: 26px;
        border-radius: 8px;
        background: color-mix(in srgb, var(--text) 7%, transparent);
        color: var(--text-muted);
        font-size: 12px;
        font-weight: 720;
        line-height: 1;
        white-space: nowrap;
      }

      .quality-major .roman {
        color: var(--accent-strong);
        background: color-mix(in srgb, var(--accent) 20%, transparent);
      }

      .quality-minor .roman {
        color: var(--cool-strong);
        background: color-mix(in srgb, var(--cool) 16%, transparent);
      }

      .chord-name {
        font-size: 14.5px;
        font-weight: 610;
      }

      .chord-notes {
        color: var(--text-muted);
        font-size: 12.5px;
        font-weight: 500;
        letter-spacing: 0.02em;
        white-space: nowrap;
      }

      @media (prefers-reduced-motion: no-preference) {
        .spelling-option {
          transition:
            color var(--duration-fast) ease,
            background-color var(--duration-fast) ease;
        }
      }

      @media (max-width: 420px) {
        .note-name {
          font-size: 13.5px;
        }

        .chord-notes {
          font-size: 12px;
        }
      }
    `,
  ];
}

customElements.define('cotf-key-detail', CotfKeyDetail);

declare global {
  interface HTMLElementTagNameMap {
    'cotf-key-detail': CotfKeyDetail;
  }
}
