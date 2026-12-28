import { describe, expect, it } from 'vitest';
import { LETTERS, accidentalSymbol, formatPitch, mod, pitchFromFifths } from './pitch';

describe('mod', () => {
  it('returns a non-negative remainder', () => {
    expect(mod(7, 12)).toBe(7);
    expect(mod(-1, 12)).toBe(11);
    expect(mod(-13, 12)).toBe(11);
    expect(mod(12, 12)).toBe(0);
  });
});

describe('pitchFromFifths', () => {
  const table: readonly [number, string, number, number][] = [
    // fifths, expected name, accidental, pitch class
    [-8, 'F♭', -1, 4],
    [-7, 'C♭', -1, 11],
    [-6, 'G♭', -1, 6],
    [-5, 'D♭', -1, 1],
    [-4, 'A♭', -1, 8],
    [-3, 'E♭', -1, 3],
    [-2, 'B♭', -1, 10],
    [-1, 'F', 0, 5],
    [0, 'C', 0, 0],
    [1, 'G', 0, 7],
    [2, 'D', 0, 2],
    [3, 'A', 0, 9],
    [4, 'E', 0, 4],
    [5, 'B', 0, 11],
    [6, 'F♯', 1, 6],
    [7, 'C♯', 1, 1],
    [8, 'G♯', 1, 8],
    [9, 'D♯', 1, 3],
    [10, 'A♯', 1, 10],
    [11, 'E♯', 1, 5],
    [12, 'B♯', 1, 0],
    [13, 'F♯♯', 2, 7],
    [14, 'C♯♯', 2, 2],
    [20, 'F♯♯♯', 3, 8],
  ];

  it.each(table)('fifths %i is spelled %s', (fifths, name, accidental, pitchClass) => {
    const pitch = pitchFromFifths(fifths);
    expect(formatPitch(pitch)).toBe(name);
    expect(pitch.accidental).toBe(accidental);
    expect(pitch.pitchClass).toBe(pitchClass);
    expect(pitch.fifths).toBe(fifths);
    expect(pitch.letter).toBe(name[0]);
  });

  it('uses the letters C D E F G A B in order', () => {
    expect(LETTERS).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
  });

  it('rejects non-integer positions', () => {
    expect(() => pitchFromFifths(1.5)).toThrow(RangeError);
    expect(() => pitchFromFifths(Number.NaN)).toThrow(RangeError);
  });
});

describe('accidentalSymbol', () => {
  it('renders sharps, flats and naturals', () => {
    expect(accidentalSymbol(0)).toBe('');
    expect(accidentalSymbol(1)).toBe('♯');
    expect(accidentalSymbol(2)).toBe('♯♯');
    expect(accidentalSymbol(3)).toBe('♯♯♯');
    expect(accidentalSymbol(-1)).toBe('♭');
    expect(accidentalSymbol(-2)).toBe('♭♭');
    expect(accidentalSymbol(-3)).toBe('♭♭♭');
  });
});
