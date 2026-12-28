import { html, nothing, svg, type TemplateResult } from 'lit';
import { accidentalSymbol } from '../domain/pitch';
import type { Pitch } from '../domain/types';

/**
 * Spelled pitch for HTML templates. Accidentals are wrapped in `.acc` so they render
 * with the self-hosted music font at a size that matches the letter glyphs.
 */
export function pitchHtml(pitch: Pitch): TemplateResult {
  return html`${pitch.letter}${
    pitch.accidental === 0
      ? nothing
      : html`<span class="acc">${accidentalSymbol(pitch.accidental)}</span>`
  }`;
}

/** Spelled pitch for SVG templates (use inside `<text>`). */
export function pitchSvg(pitch: Pitch): TemplateResult {
  return svg`${pitch.letter}${
    pitch.accidental === 0
      ? nothing
      : svg`<tspan class="acc">${accidentalSymbol(pitch.accidental)}</tspan>`
  }`;
}
