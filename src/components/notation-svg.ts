import { svg, type TemplateResult } from 'lit';
import { accidentalSymbol } from '../domain/pitch';
import type { Chord, KeyInfo, KeySignature } from '../domain/types';
import {
  ACCIDENTAL_FONT_SIZE,
  CLEF_FONT_SIZE,
  CLEF_X,
  GUITAR_FRET_YS,
  STAFF_BOTTOM_Y,
  STAFF_LINE_YS,
  STAFF_WIDTH,
  chordStaffLayout,
  guitarDiagramLayout,
  keySignatureStaffMarks,
  pianoKeyboardLayout,
  scalePianoKeyboardLayout,
} from '../presentation/notation';

/** SVG fragments for a five-line staff. Render inside an `<svg viewBox="0 0 108 64">`. */
export function staffLinesSvg(): TemplateResult {
  return svg`
    ${STAFF_LINE_YS.map(
      (y) => svg`<line class="staff-line" x1="0" x2=${STAFF_WIDTH} y1=${y} y2=${y}></line>`,
    )}
  `;
}

export function clefSvg(): TemplateResult {
  return svg`<text class="staff-clef" x=${CLEF_X} y=${STAFF_BOTTOM_Y}
    font-size=${CLEF_FONT_SIZE}>𝄞</text>`;
}

export function keySignatureMarksSvg(signature: KeySignature): TemplateResult {
  const marks = keySignatureStaffMarks(signature);
  return svg`
    ${marks.map(
      (mark) =>
        svg`<text class="staff-accidental ${mark.accidental > 0 ? 'sharp' : 'flat'}" x=${mark.x}
          y=${mark.y} font-size=${ACCIDENTAL_FONT_SIZE}>${accidentalSymbol(mark.accidental)}</text>`,
    )}
  `;
}

export function chordStaffSvg(chord: Chord): TemplateResult {
  const layout = chordStaffLayout(chord);
  return svg`
    ${layout.ledgerLines.map(
      (line) =>
        svg`<line class="staff-ledger" x1=${line.x1} x2=${line.x2} y1=${line.y}
          y2=${line.y}></line>`,
    )}
    <line class="staff-stem" x1=${layout.stem.x} x2=${layout.stem.x} y1=${layout.stem.y1}
      y2=${layout.stem.y2}></line>
    ${layout.noteheads.map(
      (note) =>
        svg`<ellipse class="staff-notehead" cx=${note.x} cy=${note.y} rx="4.2" ry="2.35"
          transform="rotate(-20 ${note.x} ${note.y})"></ellipse>`,
    )}
    ${layout.accidentals.map(
      (mark) =>
        svg`<text class="staff-accidental ${mark.accidental > 0 ? 'sharp' : 'flat'}" x=${mark.x}
          y=${mark.y} font-size=${ACCIDENTAL_FONT_SIZE}>${accidentalSymbol(mark.accidental)}</text>`,
    )}
  `;
}

export function guitarDiagramSvg(chord: Chord): TemplateResult {
  const layout = guitarDiagramLayout(chord);
  const topY = GUITAR_FRET_YS[0];
  const bottomY = GUITAR_FRET_YS[GUITAR_FRET_YS.length - 1];
  const leftX = layout.stringXs[0]!;
  const rightX = layout.stringXs[layout.stringXs.length - 1]!;
  return svg`
    ${layout.stringXs.map(
      (x) => svg`<line class="guitar-string" x1=${x} x2=${x} y1=${topY} y2=${bottomY}></line>`,
    )}
    ${layout.fretYs.map(
      (y, index) =>
        svg`<line
          class="guitar-fret ${index === 0 && layout.baseFret === 1 ? 'guitar-nut' : ''}"
          x1=${leftX}
          x2=${rightX}
          y1=${y}
          y2=${y}
        ></line>`,
    )}
    ${
      layout.baseFret > 1
        ? svg`<text class="guitar-fret-label" x="1" y=${topY + 9}>${layout.baseFret}fr</text>`
        : ''
    }
    ${layout.openStrings.map(
      (marker) =>
        svg`<circle class="guitar-open ${marker.root ? 'root' : ''}" cx=${marker.x}
          cy=${marker.y} r="2.7"></circle>`,
    )}
    ${layout.mutedStrings.map(
      (marker) =>
        svg`<path class="guitar-muted" d="M ${marker.x - 2.2} ${marker.y - 2.2} L ${marker.x + 2.2} ${marker.y + 2.2} M ${marker.x + 2.2} ${marker.y - 2.2} L ${marker.x - 2.2} ${marker.y + 2.2}"></path>`,
    )}
    ${layout.dots.map(
      (dot) =>
        svg`<circle class="guitar-dot ${dot.root ? 'root' : ''}" cx=${dot.x} cy=${dot.y}
          r="3.2"></circle>`,
    )}
  `;
}

export function pianoKeyboardSvg(chord: Chord): TemplateResult {
  const keys = pianoKeyboardLayout(chord);
  return svg`
    ${keys.map(
      (key) =>
        svg`<rect
          class="piano-key ${key.black ? 'black' : 'white'} ${key.active ? 'active' : ''} ${key.root ? 'root' : ''}"
          x=${key.x}
          y=${key.y}
          width=${key.width}
          height=${key.height}
          rx=${key.black ? 1.8 : 2.4}
        ></rect>`,
    )}
  `;
}

export function scalePianoKeyboardSvg(key: KeyInfo): TemplateResult {
  const layout = scalePianoKeyboardLayout(key);
  const renderMarkers = (
    markers: typeof layout.rightHand,
    hand: 'right-hand' | 'left-hand',
  ): TemplateResult => svg`
    ${markers.map((marker) => {
      const multiple = marker.fingers.length > 1;
      const width = multiple ? 17 : 10;
      const height = multiple ? 11 : 10;
      return svg`<g class="scale-finger-marker ${hand}">
        <rect
          class="scale-finger-badge"
          x=${marker.x - width / 2}
          y=${marker.y - height / 2}
          width=${width}
          height=${height}
          rx=${height / 2}
        ></rect>
        <text class="scale-finger-number ${multiple ? 'multiple' : ''}" x=${marker.x} y=${marker.y} dy="0.35em">${marker.fingers.join('·')}</text>
      </g>`;
    })}
  `;
  return svg`
    ${layout.keys.map(
      (pianoKey) =>
        svg`<rect
          class="piano-key ${pianoKey.black ? 'black' : 'white'} ${pianoKey.active ? 'active' : ''} ${pianoKey.root ? 'root' : ''}"
          x=${pianoKey.x}
          y=${pianoKey.y}
          width=${pianoKey.width}
          height=${pianoKey.height}
          rx=${pianoKey.black ? 1.8 : 2.4}
        ></rect>`,
    )}
    ${renderMarkers(layout.rightHand, 'right-hand')}
    ${renderMarkers(layout.leftHand, 'left-hand')}
  `;
}
