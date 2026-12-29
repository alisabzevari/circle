import { formatPitch, mod, pitchFromFifths } from './pitch';
import type { Chord, ChordQuality, KeyId, KeyInfo, KeySignature, Mode, Pitch } from './types';

/** Tonic position on the line of fifths for every major-key id. */
export const KEY_FIFTHS: Readonly<Record<KeyId, number>> = {
  C: 0,
  G: 1,
  D: 2,
  A: 3,
  E: 4,
  B: 5,
  'F#': 6,
  Gb: -6,
  Db: -5,
  Ab: -4,
  Eb: -3,
  Bb: -2,
  F: -1,
};

/** All major-key ids, in circle-of-fifths order (F# before its enharmonic twin Gb). */
export const KEY_IDS: readonly KeyId[] = [
  'C',
  'G',
  'D',
  'A',
  'E',
  'B',
  'F#',
  'Gb',
  'Db',
  'Ab',
  'Eb',
  'Bb',
  'F',
];

/** Scale-degree positions on the line of fifths, relative to the tonic. */
const MAJOR_SCALE_OFFSETS: readonly number[] = [0, 2, 4, -1, 1, 3, 5];
const NATURAL_MINOR_SCALE_OFFSETS: readonly number[] = [0, 2, -3, -1, 1, -4, -2];

/** Order of sharps (F♯ C♯ G♯ D♯ A♯ E♯ B♯) and flats (B♭ E♭ A♭ D♭ G♭ C♭ F♭). */
const SHARP_ORDER: readonly number[] = [6, 7, 8, 9, 10, 11, 12];
const FLAT_ORDER: readonly number[] = [-2, -3, -4, -5, -6, -7, -8];

const ROMAN_NUMERALS: readonly string[] = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

export function isKeyId(value: string): value is KeyId {
  return Object.prototype.hasOwnProperty.call(KEY_FIFTHS, value);
}

/** The key signature of the major key at `majorFifths` (shared by its relative minor). */
function keySignature(majorFifths: number): KeySignature {
  if (majorFifths === 0) {
    return { count: 0, type: 'none', accidentals: [] };
  }
  const count = Math.abs(majorFifths);
  const type = majorFifths > 0 ? 'sharp' : 'flat';
  const order = type === 'sharp' ? SHARP_ORDER : FLAT_ORDER;
  return { count, type, accidentals: order.slice(0, count).map(pitchFromFifths) };
}

function buildChord(scale: readonly Pitch[], degree: number): Chord {
  const root = scale[degree]!;
  const third = scale[(degree + 2) % 7]!;
  const fifth = scale[(degree + 4) % 7]!;
  const thirdInterval = mod(third.pitchClass - root.pitchClass, 12);
  const fifthInterval = mod(fifth.pitchClass - root.pitchClass, 12);
  const quality: ChordQuality =
    thirdInterval === 3 ? (fifthInterval === 6 ? 'diminished' : 'minor') : 'major';
  const numeral = ROMAN_NUMERALS[degree]!;
  const cased = quality === 'major' ? numeral : numeral.toLowerCase();
  const romanNumeral = quality === 'diminished' ? `${cased}°` : cased;
  return { degree, romanNumeral, root, notes: [root, third, fifth], quality };
}

function buildKey(majorId: KeyId, mode: Mode): KeyInfo {
  const majorFifths = KEY_FIFTHS[majorId];
  const majorTonic = pitchFromFifths(majorFifths);
  const tonic = mode === 'major' ? majorTonic : pitchFromFifths(majorFifths + 3);
  const tonicName = formatPitch(tonic);
  const offsets = mode === 'major' ? MAJOR_SCALE_OFFSETS : NATURAL_MINOR_SCALE_OFFSETS;
  const scale = offsets.map((offset) => pitchFromFifths(tonic.fifths + offset));
  const chords = scale.map((_, degree) => buildChord(scale, degree));

  const relativeTonic = mode === 'major' ? pitchFromFifths(majorFifths + 3) : majorTonic;
  const relativeName = formatPitch(relativeTonic);
  const relativeKeyId = mode === 'major' ? `${relativeName}m` : majorId;
  const relativeKeyName = mode === 'major' ? `${relativeName} minor` : `${relativeName} major`;

  return {
    id: mode === 'major' ? majorId : `${tonicName}m`,
    name: `${tonicName} ${mode}`,
    tonic,
    tonicName,
    mode,
    fifths: tonic.fifths,
    circleIndex: mod(majorFifths, 12),
    signature: keySignature(majorFifths),
    scale,
    chords,
    relativeKeyId,
    relativeKeyName,
    relativeTonic,
  };
}

const keyCache = new Map<string, KeyInfo>();

function cachedBuild(majorId: KeyId, mode: Mode): KeyInfo {
  const cacheKey = `${mode}:${majorId}`;
  const existing = keyCache.get(cacheKey);
  if (existing) return existing;
  const built = buildKey(majorId, mode);
  keyCache.set(cacheKey, built);
  return built;
}

/** Major key for a key id (e.g. `D` → D major, `Gb` → G♭ major). Memoised. */
export function majorKey(id: KeyId): KeyInfo {
  return cachedBuild(id, 'major');
}

/** The relative minor of a major key id (e.g. `D` → B minor, `F#` → D♯ minor). Memoised. */
export function relativeMinor(id: KeyId): KeyInfo {
  return cachedBuild(id, 'minor');
}

/** Key for a circle slot id in the requested mode (the major key or its relative minor). */
export function keyForMode(id: KeyId, mode: Mode): KeyInfo {
  return mode === 'major' ? majorKey(id) : relativeMinor(id);
}
