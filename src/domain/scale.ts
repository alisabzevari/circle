import type { KeyInfo, Mode } from './types';
import { mod } from './pitch';

export type ScaleStep = 'whole' | 'half';

export interface ScaleFingering {
  /** Finger numbers for one octave ascending, tonic to tonic (1 = thumb, 5 = little finger). */
  readonly rightHand: readonly number[];
  readonly leftHand: readonly number[];
}

const MAJOR_DEGREE_NAMES: readonly string[] = [
  'Tonic',
  'Supertonic',
  'Mediant',
  'Subdominant',
  'Dominant',
  'Submediant',
  'Leading tone',
];

const NATURAL_MINOR_DEGREE_NAMES: readonly string[] = [
  'Tonic',
  'Supertonic',
  'Mediant',
  'Subdominant',
  'Dominant',
  'Submediant',
  'Subtonic',
];

/**
 * Standard one-octave scale fingerings indexed by tonic pitch class (C = 0).
 * Ascending tonic to tonic; reverse the sequence to descend.
 */
const MAJOR_FINGERINGS: readonly ScaleFingering[] = [
  { rightHand: [1, 2, 3, 1, 2, 3, 4, 5], leftHand: [5, 4, 3, 2, 1, 3, 2, 1] }, // C
  { rightHand: [2, 3, 1, 2, 3, 4, 1, 2], leftHand: [3, 2, 1, 4, 3, 2, 1, 3] }, // C♯ / D♭
  { rightHand: [1, 2, 3, 1, 2, 3, 4, 5], leftHand: [5, 4, 3, 2, 1, 3, 2, 1] }, // D
  { rightHand: [3, 1, 2, 3, 4, 1, 2, 3], leftHand: [3, 2, 1, 4, 3, 2, 1, 3] }, // E♭
  { rightHand: [1, 2, 3, 1, 2, 3, 4, 5], leftHand: [5, 4, 3, 2, 1, 3, 2, 1] }, // E
  { rightHand: [1, 2, 3, 4, 1, 2, 3, 4], leftHand: [5, 4, 3, 2, 1, 3, 2, 1] }, // F
  { rightHand: [2, 3, 4, 1, 2, 3, 1, 2], leftHand: [4, 3, 2, 1, 3, 2, 1, 4] }, // F♯ / G♭
  { rightHand: [1, 2, 3, 1, 2, 3, 4, 5], leftHand: [5, 4, 3, 2, 1, 3, 2, 1] }, // G
  { rightHand: [3, 4, 1, 2, 3, 1, 2, 3], leftHand: [3, 2, 1, 4, 3, 2, 1, 3] }, // A♭
  { rightHand: [1, 2, 3, 1, 2, 3, 4, 5], leftHand: [5, 4, 3, 2, 1, 3, 2, 1] }, // A
  { rightHand: [4, 1, 2, 3, 1, 2, 3, 4], leftHand: [3, 2, 1, 4, 3, 2, 1, 3] }, // B♭
  { rightHand: [1, 2, 3, 1, 2, 3, 4, 5], leftHand: [4, 3, 2, 1, 4, 3, 2, 1] }, // B
];

const NATURAL_MINOR_FINGERINGS: readonly ScaleFingering[] = [
  { rightHand: [1, 2, 3, 1, 2, 3, 4, 5], leftHand: [5, 4, 3, 2, 1, 3, 2, 1] }, // C
  { rightHand: [3, 4, 1, 2, 3, 1, 2, 3], leftHand: [3, 2, 1, 4, 3, 2, 1, 3] }, // C♯
  { rightHand: [1, 2, 3, 1, 2, 3, 4, 5], leftHand: [5, 4, 3, 2, 1, 3, 2, 1] }, // D
  { rightHand: [3, 1, 2, 3, 4, 1, 2, 3], leftHand: [2, 1, 4, 3, 2, 1, 3, 2] }, // E♭ / D♯
  { rightHand: [1, 2, 3, 1, 2, 3, 4, 5], leftHand: [5, 4, 3, 2, 1, 3, 2, 1] }, // E
  { rightHand: [1, 2, 3, 4, 1, 2, 3, 4], leftHand: [5, 4, 3, 2, 1, 3, 2, 1] }, // F
  { rightHand: [2, 3, 1, 2, 3, 1, 2, 3], leftHand: [4, 3, 2, 1, 3, 2, 1, 4] }, // F♯ / G♭
  { rightHand: [1, 2, 3, 1, 2, 3, 4, 5], leftHand: [5, 4, 3, 2, 1, 3, 2, 1] }, // G
  { rightHand: [3, 4, 1, 2, 3, 1, 2, 3], leftHand: [3, 2, 1, 3, 2, 1, 4, 3] }, // G♯
  { rightHand: [1, 2, 3, 1, 2, 3, 4, 5], leftHand: [5, 4, 3, 2, 1, 3, 2, 1] }, // A
  { rightHand: [2, 1, 2, 3, 1, 2, 3, 4], leftHand: [2, 1, 3, 2, 1, 4, 3, 2] }, // B♭
  { rightHand: [1, 2, 3, 1, 2, 3, 4, 5], leftHand: [4, 3, 2, 1, 4, 3, 2, 1] }, // B
];

/** Step names for the seven notes of a scale, from tonic to seventh degree. */
export function scaleDegreeNames(mode: Mode): readonly string[] {
  return mode === 'major' ? MAJOR_DEGREE_NAMES : NATURAL_MINOR_DEGREE_NAMES;
}

/** Whole- and half-step pattern between consecutive notes, including the octave. */
export function scaleSteps(key: KeyInfo): readonly ScaleStep[] {
  return key.scale.map((pitch, index) => {
    const next = key.scale[(index + 1) % key.scale.length]!;
    const semitones = mod(next.pitchClass - pitch.pitchClass, 12);
    return semitones === 2 ? 'whole' : 'half';
  });
}

/** Standard piano fingering for the key's scale, one octave ascending. */
export function scaleFingering(key: KeyInfo): ScaleFingering {
  const table = key.mode === 'major' ? MAJOR_FINGERINGS : NATURAL_MINOR_FINGERINGS;
  return table[key.tonic.pitchClass]!;
}
