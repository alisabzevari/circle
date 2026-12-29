import { LitElement, css, html, nothing, type TemplateResult } from 'lit';
import { slotForKey } from '../domain/circle';
import { keyForMode } from '../domain/keys';
import { formatPitch } from '../domain/pitch';
import type { Chord, KeyId, Mode } from '../domain/types';
import { signatureSummary } from '../presentation/format';
import {
  GUITAR_HEIGHT,
  GUITAR_WIDTH,
  PIANO_HEIGHT,
  PIANO_WIDTH,
  STAFF_HEIGHT,
  STAFF_WIDTH,
  guitarDiagramLayout,
} from '../presentation/notation';
import { StoreController } from '../state/store-controller';
import { shadowBase } from '../styles/shadow';
import {
  chordStaffSvg,
  clefSvg,
  guitarDiagramSvg,
  keySignatureMarksSvg,
  pianoKeyboardSvg,
  staffLinesSvg,
} from './notation-svg';
import { pitchHtml } from './pitch-text';

const SIXTH_SPELLINGS: readonly KeyId[] = ['F#', 'Gb'];

function relativeModeOf(mode: Mode): Mode {
  return mode === 'major' ? 'minor' : 'major';
}

export class CotfKeyDetail extends LitElement {
  private readonly store = new StoreController(this);

  override render(): TemplateResult {
    const selectedKey = this.store.state.selectedKey;
    const key = keyForMode(selectedKey, this.store.state.mode);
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
            <div class="signature-visual">
              <svg
                class="staff-svg signature-staff"
                viewBox="0 0 ${STAFF_WIDTH} ${STAFF_HEIGHT}"
                role="img"
                aria-label=${this.signatureAriaLabel()}
              >
                ${staffLinesSvg()} ${clefSvg()} ${keySignatureMarksSvg(key.signature)}
              </svg>
            </div>
            <div class="signature-copy">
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
            ${key.chords.map((chord) => this.renderChord(chord))}
          </ol>
        </section>
      </section>
    `;
  }

  private signatureAriaLabel(): string {
    const key = keyForMode(this.store.state.selectedKey, this.store.state.mode);
    const summary = signatureSummary(key.signature).toLowerCase();
    const names = key.signature.accidentals.map(formatPitch).join(', ');
    return names
      ? `Key signature on a treble staff: ${summary} (${names})`
      : 'Key signature on a treble staff: no sharps or flats';
  }

  private renderChord(chord: Chord): TemplateResult {
    const notesLabel = chord.notes.map(formatPitch).join(', ');
    const chordLabel = `${formatPitch(chord.root)} ${chord.quality}`;
    const guitarLayout = guitarDiagramLayout(chord);
    const fretsLabel = guitarLayout.frets.map((fret) => (fret < 0 ? 'x' : String(fret))).join(' ');
    return html`
      <li class="chord quality-${chord.quality}">
        <div class="chord-head">
          <span class="roman">${chord.romanNumeral}</span>
          <div class="chord-labels">
            <span class="chord-name">${pitchHtml(chord.root)} ${chord.quality}</span>
            <span class="chord-notes">
              ${chord.notes.map(
                (note, noteIndex) => html`${noteIndex > 0 ? ' ' : ''}${pitchHtml(note)}`,
              )}
            </span>
          </div>
        </div>
        <div class="chord-visuals">
          <figure class="visual visual-staff">
            <svg
              class="staff-svg chord-staff"
              viewBox="0 0 ${STAFF_WIDTH} ${STAFF_HEIGHT}"
              role="img"
              aria-label="Notation for ${chordLabel}: ${notesLabel}"
            >
              ${staffLinesSvg()} ${clefSvg()} ${chordStaffSvg(chord)}
            </svg>
            <figcaption>Notation</figcaption>
          </figure>
          <figure class="visual visual-guitar">
            <svg
              class="guitar-svg"
              viewBox="0 0 ${GUITAR_WIDTH} ${GUITAR_HEIGHT}"
              role="img"
              aria-label="Guitar chord diagram for ${chordLabel}, frets from low E: ${fretsLabel}"
            >
              ${guitarDiagramSvg(chord)}
            </svg>
            <figcaption>Guitar</figcaption>
          </figure>
          <figure class="visual visual-piano">
            <svg
              class="piano-svg"
              viewBox="0 0 ${PIANO_WIDTH} ${PIANO_HEIGHT}"
              role="img"
              aria-label="Piano keys highlighting ${notesLabel}"
            >
              ${pianoKeyboardSvg(chord)}
            </svg>
            <figcaption>Piano</figcaption>
          </figure>
        </div>
      </li>
    `;
  }

  private renderSpellingToggle(selectedKey: KeyId): TemplateResult {
    return html`
      <div class="spelling" role="group" aria-label="Enharmonic spelling">
        ${SIXTH_SPELLINGS.map((id) => {
          const active = selectedKey === id;
          const key = keyForMode(id, this.store.state.mode);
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
        max-width: 560px;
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
        gap: 12px 18px;
      }

      .signature-visual {
        flex: 0 1 150px;
        min-width: 124px;
        padding: 6px 8px;
        border-radius: 14px;
        border: 1px solid var(--border);
        background: color-mix(in srgb, var(--text) 3.5%, transparent);
      }

      .signature-copy {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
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

      .staff-svg {
        display: block;
        width: 100%;
        height: auto;
        overflow: visible;
      }

      .staff-line {
        stroke: color-mix(in srgb, var(--text) 27%, transparent);
        stroke-width: 0.9;
      }

      .staff-ledger {
        stroke: var(--text);
        stroke-width: 1.1;
      }

      .staff-stem {
        stroke: var(--text);
        stroke-width: 1.35;
        stroke-linecap: round;
      }

      .staff-notehead {
        fill: var(--text);
      }

      .staff-clef,
      .staff-accidental {
        font-family: 'Circle Music';
        font-weight: 400;
      }

      .staff-clef {
        fill: var(--text);
      }

      .staff-accidental.sharp {
        fill: var(--accent-strong);
      }

      .staff-accidental.flat {
        fill: var(--cool-strong);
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
        gap: 10px;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .chord {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 11px 11px 10px;
        border-radius: 16px;
        border: 1px solid color-mix(in srgb, var(--border) 82%, transparent);
        background: color-mix(in srgb, var(--text) 2.5%, transparent);
      }

      .chord-head {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }

      .chord-labels {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 3px 10px;
        min-width: 0;
      }

      .roman {
        display: grid;
        flex: none;
        place-items: center;
        min-width: 38px;
        height: 26px;
        padding: 0 6px;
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

      .chord-visuals {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
        align-items: stretch;
      }

      .visual {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        min-width: 0;
        margin: 0;
        padding: 7px 5px 5px;
        border-radius: 11px;
        border: 1px solid color-mix(in srgb, var(--border) 65%, transparent);
        background: color-mix(in srgb, var(--text) 3%, transparent);
      }

      .visual svg {
        display: block;
        width: 100%;
        height: auto;
        overflow: visible;
      }

      .visual-staff svg {
        max-width: 136px;
        margin-block: auto;
      }

      .visual-guitar svg {
        max-width: 62px;
        margin-block: auto;
      }

      .visual-piano svg {
        max-width: 118px;
        margin-block: auto;
      }

      .visual figcaption {
        color: var(--text-muted);
        font-size: 9px;
        font-weight: 660;
        letter-spacing: 0.12em;
        line-height: 1.25;
        text-transform: uppercase;
      }

      .guitar-string,
      .guitar-fret {
        stroke: color-mix(in srgb, var(--text) 37%, transparent);
        stroke-width: 1;
        stroke-linecap: round;
      }

      .guitar-nut {
        stroke: var(--text);
        stroke-width: 2.4;
        stroke-linecap: butt;
      }

      .guitar-fret-label {
        fill: var(--text-muted);
        font-size: 8px;
        font-weight: 650;
      }

      .guitar-open {
        fill: none;
        stroke: var(--text-muted);
        stroke-width: 1.25;
      }

      .guitar-open.root {
        stroke: var(--accent);
      }

      .guitar-muted {
        stroke: var(--text-muted);
        stroke-width: 1.25;
        stroke-linecap: round;
      }

      .guitar-dot {
        fill: var(--text);
      }

      .guitar-dot.root {
        fill: var(--accent);
      }

      .piano-key {
        stroke-width: 1;
      }

      .piano-key.white {
        fill: var(--piano-white);
        stroke: var(--piano-white-stroke);
      }

      .piano-key.black {
        fill: var(--piano-black);
        stroke: var(--piano-black-stroke);
      }

      .piano-key.white.active {
        fill: color-mix(in srgb, var(--accent) 55%, var(--piano-white));
      }

      .piano-key.black.active {
        fill: color-mix(in srgb, var(--accent) 64%, var(--piano-black));
      }

      .piano-key.active.root {
        fill: var(--accent);
      }

      @media (prefers-reduced-motion: no-preference) {
        .spelling-option {
          transition:
            color var(--duration-fast) ease,
            background-color var(--duration-fast) ease;
        }
      }

      @media (max-width: 480px) {
        .chord-visuals {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .visual-piano {
          grid-column: 1 / -1;
        }

        .visual-staff svg {
          max-width: 128px;
        }

        .visual-piano svg {
          max-width: 140px;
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
