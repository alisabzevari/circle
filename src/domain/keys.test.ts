import { describe, expect, it } from 'vitest';
import { KEY_FIFTHS, KEY_IDS, isKeyId, keyForMode, majorKey, relativeMinor } from './keys';
import { formatPitch } from './pitch';
import type { Pitch } from './types';

const MAJOR_SCALES: Readonly<Record<string, string[]>> = {
  C: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
  G: ['G', 'A', 'B', 'C', 'D', 'E', 'F♯'],
  D: ['D', 'E', 'F♯', 'G', 'A', 'B', 'C♯'],
  A: ['A', 'B', 'C♯', 'D', 'E', 'F♯', 'G♯'],
  E: ['E', 'F♯', 'G♯', 'A', 'B', 'C♯', 'D♯'],
  B: ['B', 'C♯', 'D♯', 'E', 'F♯', 'G♯', 'A♯'],
  'F#': ['F♯', 'G♯', 'A♯', 'B', 'C♯', 'D♯', 'E♯'],
  Gb: ['G♭', 'A♭', 'B♭', 'C♭', 'D♭', 'E♭', 'F'],
  Db: ['D♭', 'E♭', 'F', 'G♭', 'A♭', 'B♭', 'C'],
  Ab: ['A♭', 'B♭', 'C', 'D♭', 'E♭', 'F', 'G'],
  Eb: ['E♭', 'F', 'G', 'A♭', 'B♭', 'C', 'D'],
  Bb: ['B♭', 'C', 'D', 'E♭', 'F', 'G', 'A'],
  F: ['F', 'G', 'A', 'B♭', 'C', 'D', 'E'],
};

const SIGNATURES: Readonly<Record<string, { count: number; type: string; notes: string[] }>> = {
  C: { count: 0, type: 'none', notes: [] },
  G: { count: 1, type: 'sharp', notes: ['F♯'] },
  D: { count: 2, type: 'sharp', notes: ['F♯', 'C♯'] },
  A: { count: 3, type: 'sharp', notes: ['F♯', 'C♯', 'G♯'] },
  E: { count: 4, type: 'sharp', notes: ['F♯', 'C♯', 'G♯', 'D♯'] },
  B: { count: 5, type: 'sharp', notes: ['F♯', 'C♯', 'G♯', 'D♯', 'A♯'] },
  'F#': { count: 6, type: 'sharp', notes: ['F♯', 'C♯', 'G♯', 'D♯', 'A♯', 'E♯'] },
  Gb: { count: 6, type: 'flat', notes: ['B♭', 'E♭', 'A♭', 'D♭', 'G♭', 'C♭'] },
  Db: { count: 5, type: 'flat', notes: ['B♭', 'E♭', 'A♭', 'D♭', 'G♭'] },
  Ab: { count: 4, type: 'flat', notes: ['B♭', 'E♭', 'A♭', 'D♭'] },
  Eb: { count: 3, type: 'flat', notes: ['B♭', 'E♭', 'A♭'] },
  Bb: { count: 2, type: 'flat', notes: ['B♭', 'E♭'] },
  F: { count: 1, type: 'flat', notes: ['B♭'] },
};

const MINOR_SCALES: Readonly<Record<string, string[]>> = {
  C: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
  G: ['E', 'F♯', 'G', 'A', 'B', 'C', 'D'],
  D: ['B', 'C♯', 'D', 'E', 'F♯', 'G', 'A'],
  A: ['F♯', 'G♯', 'A', 'B', 'C♯', 'D', 'E'],
  E: ['C♯', 'D♯', 'E', 'F♯', 'G♯', 'A', 'B'],
  B: ['G♯', 'A♯', 'B', 'C♯', 'D♯', 'E', 'F♯'],
  'F#': ['D♯', 'E♯', 'F♯', 'G♯', 'A♯', 'B', 'C♯'],
  Gb: ['E♭', 'F', 'G♭', 'A♭', 'B♭', 'C♭', 'D♭'],
  Db: ['B♭', 'C', 'D♭', 'E♭', 'F', 'G♭', 'A♭'],
  Ab: ['F', 'G', 'A♭', 'B♭', 'C', 'D♭', 'E♭'],
  Eb: ['C', 'D', 'E♭', 'F', 'G', 'A♭', 'B♭'],
  Bb: ['G', 'A', 'B♭', 'C', 'D', 'E♭', 'F'],
  F: ['D', 'E', 'F', 'G', 'A', 'B♭', 'C'],
};

const MAJOR_NUMERALS = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
const MAJOR_QUALITIES = ['major', 'minor', 'minor', 'major', 'major', 'minor', 'diminished'];
const MINOR_NUMERALS = ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'];
const MINOR_QUALITIES = ['minor', 'diminished', 'major', 'minor', 'minor', 'major', 'major'];

function names(notes: readonly Pitch[]): string[] {
  return notes.map(formatPitch);
}

describe('isKeyId', () => {
  it('accepts every known key id and rejects anything else', () => {
    for (const id of KEY_IDS) expect(isKeyId(id)).toBe(true);
    expect(isKeyId('H')).toBe(false);
    expect(isKeyId('f#')).toBe(false);
    expect(isKeyId('Dm')).toBe(false);
    expect(isKeyId('toString')).toBe(false);
    expect(isKeyId('')).toBe(false);
  });
});

describe('KEY_IDS', () => {
  it('lists all 13 major spellings in circle order', () => {
    expect(KEY_IDS).toHaveLength(13);
    expect(new Set(KEY_IDS).size).toBe(13);
  });
});

describe('majorKey', () => {
  it('spells every major scale with the correct letters and accidentals', () => {
    for (const [id, expected] of Object.entries(MAJOR_SCALES)) {
      const key = majorKey(id as keyof typeof KEY_FIFTHS);
      expect(names(key.scale)).toEqual(expected);
      expect(key.scale).toHaveLength(7);
      // Each letter appears exactly once in a scale.
      expect(new Set(key.scale.map((pitch) => pitch.letter)).size).toBe(7);
    }
  });

  it('computes key signatures in the standard order of sharps and flats', () => {
    for (const [id, expected] of Object.entries(SIGNATURES)) {
      const key = majorKey(id as keyof typeof KEY_FIFTHS);
      expect(key.signature.count).toBe(expected.count);
      expect(key.signature.type).toBe(expected.type);
      expect(names(key.signature.accidentals)).toEqual(expected.notes);
    }
  });

  it.each(KEY_IDS)('exposes consistent metadata for %s major', (id) => {
    const key = majorKey(id);
    const fifths = KEY_FIFTHS[id];
    expect(key.id).toBe(id);
    expect(key.name).toBe(`${key.tonicName} major`);
    expect(key.mode).toBe('major');
    expect(key.fifths).toBe(fifths);
    expect(key.signature.count).toBe(Math.abs(fifths));
    expect(key.circleIndex).toBe(((fifths % 12) + 12) % 12);
    expect(key.scale[0]).toEqual(key.tonic);
    expect(key.chords).toHaveLength(7);
    expect(key.relativeKeyName).toBe(`${formatPitch(key.relativeTonic)} minor`);
    expect(key.relativeKeyId).toBe(`${formatPitch(key.relativeTonic)}m`);
    expect(key).toBe(majorKey(id));
  });

  it('derives the relative minor as the tonic three fifths up', () => {
    expect(majorKey('C').relativeKeyName).toBe('A minor');
    expect(majorKey('C').relativeTonic.pitchClass).toBe(9);
    expect(majorKey('G').relativeKeyName).toBe('E minor');
    expect(majorKey('D').relativeKeyId).toBe('Bm');
    expect(majorKey('F').relativeKeyName).toBe('D minor');
    expect(majorKey('F#').relativeKeyName).toBe('D♯ minor');
    expect(majorKey('Gb').relativeKeyName).toBe('E♭ minor');
    expect(majorKey('Db').relativeKeyName).toBe('B♭ minor');
  });

  it('builds all 84 major-key diatonic triads with correct quality, numerals and spelling', () => {
    for (const id of KEY_IDS) {
      const key = majorKey(id);
      expect(key.chords.map((chord) => chord.romanNumeral)).toEqual(MAJOR_NUMERALS);
      expect(key.chords.map((chord) => chord.quality)).toEqual(MAJOR_QUALITIES);
      key.chords.forEach((chord, degree) => {
        expect(chord.degree).toBe(degree);
        expect(chord.notes[0]).toEqual(chord.root);
        expect(chord.notes[1]).toEqual(key.scale[(degree + 2) % 7]);
        expect(chord.notes[2]).toEqual(key.scale[(degree + 4) % 7]);
        expect(chord.root).toEqual(key.scale[degree]);
        // A triad spells three different letters.
        expect(new Set(chord.notes.map((pitch) => pitch.letter)).size).toBe(3);
      });
    }
  });

  it('spells D major chords correctly', () => {
    const chords = majorKey('D').chords;
    expect(chords.map((chord) => `${chord.romanNumeral} ${formatPitch(chord.root)}`)).toEqual([
      'I D',
      'ii E',
      'iii F♯',
      'IV G',
      'V A',
      'vi B',
      'vii° C♯',
    ]);
    expect(chords.map((chord) => names(chord.notes).join(' '))).toEqual([
      'D F♯ A',
      'E G B',
      'F♯ A C♯',
      'G B D',
      'A C♯ E',
      'B D F♯',
      'C♯ E G',
    ]);
  });

  it('spells E♭ major chords correctly', () => {
    const chords = majorKey('Eb').chords;
    expect(chords.map((chord) => names(chord.notes).join(' '))).toEqual([
      'E♭ G B♭',
      'F A♭ C',
      'G B♭ D',
      'A♭ C E♭',
      'B♭ D F',
      'C E♭ G',
      'D F A♭',
    ]);
  });

  it('spells F♯ major chords correctly (with E♯)', () => {
    const chords = majorKey('F#').chords;
    expect(names(chords[4]!.notes)).toEqual(['C♯', 'E♯', 'G♯']);
    expect(names(chords[6]!.notes)).toEqual(['E♯', 'G♯', 'B']);
    expect(chords[6]!.romanNumeral).toBe('vii°');
  });
});

describe('keyForMode', () => {
  it('returns the major key or its relative minor for the requested mode', () => {
    for (const id of KEY_IDS) {
      expect(keyForMode(id, 'major')).toBe(majorKey(id));
      expect(keyForMode(id, 'minor')).toBe(relativeMinor(id));
    }
  });
});

describe('relativeMinor', () => {
  it('spells every natural minor scale correctly', () => {
    for (const [majorId, expected] of Object.entries(MINOR_SCALES)) {
      const minor = relativeMinor(majorId as keyof typeof KEY_FIFTHS);
      expect(names(minor.scale)).toEqual(expected);
    }
  });

  it.each(KEY_IDS)('exposes consistent metadata for the relative minor of %s', (id) => {
    const minor = relativeMinor(id);
    const major = majorKey(id);
    expect(minor.mode).toBe('minor');
    expect(minor.id).toBe(`${formatPitch(minor.tonic)}m`);
    expect(minor.name).toBe(`${formatPitch(minor.tonic)} minor`);
    expect(minor.fifths).toBe(KEY_FIFTHS[id] + 3);
    expect(minor.circleIndex).toBe(major.circleIndex);
    expect(minor.signature).toEqual(major.signature);
    expect(minor.relativeKeyId).toBe(id);
    expect(minor.relativeKeyName).toBe(`${major.tonicName} major`);
    expect(minor.relativeTonic).toEqual(major.tonic);
    expect(minor.chords).toHaveLength(7);
    expect(minor).toBe(relativeMinor(id));
  });

  it('builds natural-minor diatonic triads with correct quality and numerals', () => {
    for (const id of KEY_IDS) {
      const minor = relativeMinor(id);
      expect(minor.chords.map((chord) => chord.romanNumeral)).toEqual(MINOR_NUMERALS);
      expect(minor.chords.map((chord) => chord.quality)).toEqual(MINOR_QUALITIES);
    }
  });

  it('spells A minor and D♯ minor chords correctly', () => {
    const aMinor = relativeMinor('C');
    expect(names(aMinor.scale)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G']);
    expect(aMinor.chords.map((chord) => names(chord.notes).join(' '))).toEqual([
      'A C E',
      'B D F',
      'C E G',
      'D F A',
      'E G B',
      'F A C',
      'G B D',
    ]);

    const dSharpMinor = relativeMinor('F#');
    expect(names(dSharpMinor.scale)).toEqual(['D♯', 'E♯', 'F♯', 'G♯', 'A♯', 'B', 'C♯']);
    expect(names(dSharpMinor.chords[1]!.notes)).toEqual(['E♯', 'G♯', 'B']);
    expect(dSharpMinor.chords[1]!.romanNumeral).toBe('ii°');
    expect(names(dSharpMinor.chords[5]!.notes)).toEqual(['B', 'D♯', 'F♯']);
  });

  it('spells E♭ minor chords correctly', () => {
    const eFlatMinor = relativeMinor('Gb');
    expect(names(eFlatMinor.scale)).toEqual(['E♭', 'F', 'G♭', 'A♭', 'B♭', 'C♭', 'D♭']);
    expect(names(eFlatMinor.chords[5]!.notes)).toEqual(['C♭', 'E♭', 'G♭']);
    expect(eFlatMinor.chords[5]!.romanNumeral).toBe('VI');
  });
});
