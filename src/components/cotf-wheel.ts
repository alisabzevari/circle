import { LitElement, css, html, svg, type TemplateResult } from 'lit';
import { CIRCLE_SLOTS, slotForKey } from '../domain/circle';
import { keyForMode } from '../domain/keys';
import type { CircleSlot, KeyId, KeyInfo, Mode } from '../domain/types';
import { keyAriaLabel } from '../presentation/format';
import {
  WHEEL,
  annularSectorPath,
  labelPlacement,
  wedgeAngles,
  type LabelPlacement,
} from '../presentation/wheel-geometry';
import { StoreController } from '../state/store-controller';
import { shadowBase } from '../styles/shadow';
import { pitchSvg } from './pitch-text';

interface SlotGeometry {
  readonly slot: CircleSlot;
  readonly majorPath: string;
  readonly minorPath: string;
  readonly majorLabel: LabelPlacement;
  readonly minorLabel: LabelPlacement;
}

/** Static geometry for all twelve slots; computed once per page load. */
const SLOT_GEOMETRY: readonly SlotGeometry[] = CIRCLE_SLOTS.map((slot) => {
  const { startAngle, endAngle } = wedgeAngles(slot.index);
  return {
    slot,
    majorPath: annularSectorPath(WHEEL.majorInnerRadius, WHEEL.outerRadius, startAngle, endAngle),
    minorPath: annularSectorPath(
      WHEEL.minorInnerRadius,
      WHEEL.minorOuterRadius,
      startAngle,
      endAngle,
    ),
    majorLabel: labelPlacement(slot.index, WHEEL.majorLabelRadius),
    minorLabel: labelPlacement(slot.index, WHEEL.minorLabelRadius),
  };
});

function labelTransform(placement: LabelPlacement): string {
  return `translate(${placement.x} ${placement.y}) rotate(${placement.rotation})`;
}

function hubSideClass(key: KeyInfo): string {
  return `side-${key.signature.type}`;
}

export class CotfWheel extends LitElement {
  private readonly store = new StoreController(this);
  /** Remembers the last chosen spelling of the enharmonic slot while navigating the wheel. */
  private preferredSixth: KeyId = 'F#';

  override willUpdate(): void {
    const selected = this.store.state.selectedKey;
    if (selected === 'F#' || selected === 'Gb') this.preferredSixth = selected;
  }

  private focusSlot(index: number): void {
    const segment = this.renderRoot.querySelector<SVGGElement>(`g[data-slot="${index}"]`);
    segment?.focus();
  }

  private selectSlot(index: number): void {
    const slot = CIRCLE_SLOTS[index];
    if (!slot) return;
    const key = slot.majorKeys.length > 1 ? this.preferredSixth : slot.defaultMajorKey;
    this.store.selectKey(key);
    this.focusSlot(index);
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    const current = slotForKey(this.store.state.selectedKey).index;
    let target: number;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        target = (current + 1) % WHEEL.slots;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        target = (current - 1 + WHEEL.slots) % WHEEL.slots;
        break;
      case 'Home':
        target = 0;
        break;
      case 'End':
        target = WHEEL.slots - 1;
        break;
      case 'Enter':
      case ' ':
        target = current;
        break;
      default:
        return;
    }
    event.preventDefault();
    this.selectSlot(target);
  };

  override render(): TemplateResult {
    const selectedKey = this.store.state.selectedKey;
    const mode = this.store.state.mode;
    const selectedSlot = slotForKey(selectedKey).index;
    const useFlatSpelling = selectedKey === 'Gb';
    const selected = keyForMode(selectedKey, mode);
    return html`
      <svg
        class="wheel mode-${mode}"
        viewBox="0 0 ${WHEEL.size} ${WHEEL.size}"
        role="group"
        aria-label="Circle of fifths"
        @keydown=${this.onKeyDown}
      >
        <circle class="orbit" cx=${WHEEL.center} cy=${WHEEL.center} r=${WHEEL.orbitRadius}></circle>
        <g class="inner-ring" aria-hidden="true">
          ${SLOT_GEOMETRY.map((geometry) =>
            this.renderInnerKey(
              geometry,
              geometry.slot.index === selectedSlot,
              useFlatSpelling && geometry.slot.majorKeys.length > 1,
              mode,
            ),
          )}
        </g>
        ${SLOT_GEOMETRY.map((geometry) =>
          this.renderOuterKey(
            geometry,
            geometry.slot.index === selectedSlot,
            useFlatSpelling && geometry.slot.majorKeys.length > 1,
            mode,
          ),
        )}
        ${this.renderHub(selected)}
      </svg>
    `;
  }

  private renderOuterKey(
    geometry: SlotGeometry,
    selected: boolean,
    flatSpelling: boolean,
    mode: Mode,
  ): TemplateResult {
    const keyId: KeyId = flatSpelling ? 'Gb' : geometry.slot.defaultMajorKey;
    const info = keyForMode(keyId, mode);
    return svg`
      <g
        class="outer-key ${selected ? 'selected' : ''}"
        role="button"
        tabindex=${selected ? '0' : '-1'}
        aria-pressed=${selected ? 'true' : 'false'}
        aria-label=${keyAriaLabel(info)}
        data-slot=${geometry.slot.index}
        data-key=${keyId}
        data-quality=${mode}
        @click=${() => this.selectSlot(geometry.slot.index)}
      >
        <path class="wedge" d=${geometry.majorPath}></path>
        <text
          class="label outer-label"
          transform=${labelTransform(geometry.majorLabel)}
          text-anchor="middle"
          dominant-baseline="central"
        >
          ${pitchSvg(info.tonic)}${mode === 'minor' ? 'm' : ''}
        </text>
      </g>
    `;
  }

  private renderInnerKey(
    geometry: SlotGeometry,
    related: boolean,
    flatSpelling: boolean,
    mode: Mode,
  ): TemplateResult {
    const keyId: KeyId = flatSpelling ? 'Gb' : geometry.slot.defaultMajorKey;
    const relativeMode: Mode = mode === 'major' ? 'minor' : 'major';
    const info = keyForMode(keyId, relativeMode);
    return svg`
      <g class="inner-key ${related ? 'related' : ''}">
        <path class="wedge" d=${geometry.minorPath}></path>
        <text
          class="label inner-label"
          transform=${labelTransform(geometry.minorLabel)}
          text-anchor="middle"
          dominant-baseline="central"
        >
          ${pitchSvg(info.tonic)}${relativeMode === 'minor' ? 'm' : ''}
        </text>
      </g>
    `;
  }

  private renderHub(key: KeyInfo): TemplateResult {
    return svg`
      <g class="hub ${hubSideClass(key)}" aria-hidden="true">
        <circle class="hub-ring" cx=${WHEEL.center} cy=${WHEEL.center} r=${WHEEL.hubRadius}></circle>
        <text class="hub-tonic" x=${WHEEL.center} y="292" text-anchor="middle">
          ${pitchSvg(key.tonic)}
        </text>
        <text class="hub-mode" x=${WHEEL.center} y="322" text-anchor="middle">${key.mode}</text>
        <text class="hub-relative" x=${WHEEL.center} y="344" text-anchor="middle">
          rel. ${key.relativeKeyName}
        </text>
      </g>
    `;
  }

  static override styles = [
    shadowBase,
    css`
      :host {
        display: block;
        width: 100%;
        max-width: 620px;
        margin-inline: auto;
      }

      .wheel {
        display: block;
        width: 100%;
        height: auto;
        overflow: visible;
        font-family: var(--font-sans);
        user-select: none;
        -webkit-user-select: none;
        touch-action: manipulation;
      }

      .label .acc,
      .hub-tonic .acc {
        font-family: 'Circle Music';
        font-size: 1.16em;
        letter-spacing: 0;
      }

      .orbit {
        fill: none;
        stroke: var(--border-strong);
        stroke-width: 1.5;
        stroke-linecap: round;
        stroke-dasharray: 1 12;
      }

      .wedge {
        stroke: var(--wedge-stroke);
        stroke-width: 2.5;
        stroke-linejoin: round;
      }

      .inner-ring {
        pointer-events: none;
      }

      .inner-key .wedge {
        fill: var(--wedge-minor);
      }

      .mode-minor .inner-key .wedge {
        fill: var(--wedge-major);
      }

      .inner-key .label {
        fill: var(--text-muted);
        font-size: 17px;
        font-weight: 560;
        letter-spacing: 0.01em;
      }

      .inner-key.related .wedge {
        fill: var(--cool);
        stroke: transparent;
      }

      .inner-key.related .label {
        fill: var(--on-cool);
        font-weight: 680;
      }

      .mode-minor .inner-key.related .wedge {
        fill: var(--accent);
      }

      .mode-minor .inner-key.related .label {
        fill: var(--on-accent);
      }

      .outer-key {
        cursor: pointer;
        outline: none;
      }

      .outer-key .wedge {
        fill: var(--wedge-major);
      }

      .outer-key:hover .wedge {
        fill: var(--wedge-major-hover);
      }

      .outer-key .label {
        fill: var(--text);
        font-size: 32px;
        font-weight: 660;
        letter-spacing: -0.01em;
      }

      .mode-minor .outer-key .wedge {
        fill: var(--wedge-minor);
      }

      .mode-minor .outer-key:hover .wedge {
        fill: color-mix(in srgb, var(--wedge-minor) 72%, var(--cool));
      }

      .mode-minor .outer-key .label {
        font-size: 29px;
      }

      .outer-key.selected .wedge {
        fill: var(--accent);
        stroke: transparent;
        filter: drop-shadow(0 6px 16px color-mix(in srgb, var(--accent) 40%, transparent));
      }

      .mode-minor .outer-key.selected .wedge {
        fill: var(--cool);
        filter: drop-shadow(0 6px 16px color-mix(in srgb, var(--cool) 40%, transparent));
      }

      .outer-key.selected:hover .wedge {
        fill: var(--accent);
      }

      .mode-minor .outer-key.selected:hover .wedge {
        fill: var(--cool);
      }

      .outer-key.selected .label {
        fill: var(--on-accent);
        font-weight: 750;
      }

      .mode-minor .outer-key.selected .label {
        fill: var(--on-cool);
      }

      .outer-key:focus-visible .wedge {
        stroke: var(--focus);
        stroke-width: 3.5;
      }

      .hub-ring {
        fill: var(--hub-fill);
        stroke: var(--border-strong);
        stroke-width: 1.5;
      }

      .hub.side-sharp .hub-ring {
        stroke: color-mix(in srgb, var(--accent) 60%, transparent);
      }

      .hub.side-flat .hub-ring {
        stroke: color-mix(in srgb, var(--cool) 60%, transparent);
      }

      .hub-tonic {
        fill: var(--text);
        font-size: 52px;
        font-weight: 740;
        letter-spacing: -0.03em;
      }

      .hub.side-sharp .hub-tonic {
        fill: var(--accent-strong);
      }

      .hub.side-flat .hub-tonic {
        fill: var(--cool-strong);
      }

      .hub-mode {
        fill: var(--text-muted);
        font-size: 12.5px;
        font-weight: 640;
        letter-spacing: 0.16em;
        text-transform: uppercase;
      }

      .hub-relative {
        fill: var(--text-muted);
        font-size: 13px;
        font-weight: 500;
      }

      @media (prefers-reduced-motion: no-preference) {
        .wedge,
        .label {
          transition:
            fill var(--duration-fast) var(--ease-out),
            stroke var(--duration-fast) var(--ease-out);
        }
      }
    `,
  ];
}

customElements.define('cotf-wheel', CotfWheel);

declare global {
  interface HTMLElementTagNameMap {
    'cotf-wheel': CotfWheel;
  }
}
