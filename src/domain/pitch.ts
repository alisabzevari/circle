import type { Letter, Pitch } from './types';

export const LETTERS: readonly Letter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

/** Pitch classes of the natural letters C D E F G A B. */
const NATURAL_PITCH_CLASSES: readonly number[] = [0, 2, 4, 5, 7, 9, 11];

export function mod(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}

/**
 * Build a pitch from its position on the line of fifths.
 *
 * The letter is `fifths * 4` letters away from C (because one fifth = four letter steps),
 * and the accidental is whatever is needed to make the pitch class match `fifths * 7 mod 12`.
 */
export function pitchFromFifths(fifths: number): Pitch {
  if (!Number.isInteger(fifths)) {
    throw new RangeError(`fifths must be an integer, got ${fifths}`);
  }
  const letterIndex = mod(4 * fifths, 7);
  const letter = LETTERS[letterIndex]!;
  const natural = NATURAL_PITCH_CLASSES[letterIndex]!;
  const pitchClass = mod(7 * fifths, 12);
  const accidental = mod(pitchClass - natural + 6, 12) - 6;
  return { fifths, letter, accidental, pitchClass };
}

/** `♯`, `♭`, `♯♯`, `♭♭`, … or an empty string for naturals. */
export function accidentalSymbol(accidental: number): string {
  if (accidental > 0) return '♯'.repeat(accidental);
  if (accidental < 0) return '♭'.repeat(-accidental);
  return '';
}

/** Spelled name of a pitch, e.g. `F♯`, `B♭`, `C♯♯`. */
export function formatPitch(pitch: Pitch): string {
  return `${pitch.letter}${accidentalSymbol(pitch.accidental)}`;
}
