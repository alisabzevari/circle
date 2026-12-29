import { describe, expect, it } from 'vitest';
import { KEY_IDS, keyForMode, majorKey, relativeMinor } from './keys';
import { scaleDegreeNames, scaleFingering, scaleSteps } from './scale';

describe('scaleDegreeNames', () => {
  it('names the degrees of major and natural minor scales', () => {
    expect(scaleDegreeNames('major')).toEqual([
      'Tonic',
      'Supertonic',
      'Mediant',
      'Subdominant',
      'Dominant',
      'Submediant',
      'Leading tone',
    ]);
    expect(scaleDegreeNames('minor')).toEqual([
      'Tonic',
      'Supertonic',
      'Mediant',
      'Subdominant',
      'Dominant',
      'Submediant',
      'Subtonic',
    ]);
  });
});

describe('scaleSteps', () => {
  it('describes the whole and half step pattern of major and natural minor scales', () => {
    expect(scaleSteps(majorKey('C'))).toEqual([
      'whole',
      'whole',
      'half',
      'whole',
      'whole',
      'whole',
      'half',
    ]);
    expect(scaleSteps(relativeMinor('C'))).toEqual([
      'whole',
      'half',
      'whole',
      'whole',
      'half',
      'whole',
      'whole',
    ]);
    expect(scaleSteps(majorKey('F#'))).toEqual([
      'whole',
      'whole',
      'half',
      'whole',
      'whole',
      'whole',
      'half',
    ]);
    expect(scaleSteps(relativeMinor('F#'))).toEqual([
      'whole',
      'half',
      'whole',
      'whole',
      'half',
      'whole',
      'whole',
    ]);
  });
});

describe('scaleFingering', () => {
  it('returns standard major-scale fingerings for every tonic', () => {
    const expected: Readonly<Record<number, [string, string]>> = {
      0: ['1 2 3 1 2 3 4 5', '5 4 3 2 1 3 2 1'],
      1: ['2 3 1 2 3 4 1 2', '3 2 1 4 3 2 1 3'],
      2: ['1 2 3 1 2 3 4 5', '5 4 3 2 1 3 2 1'],
      3: ['3 1 2 3 4 1 2 3', '3 2 1 4 3 2 1 3'],
      4: ['1 2 3 1 2 3 4 5', '5 4 3 2 1 3 2 1'],
      5: ['1 2 3 4 1 2 3 4', '5 4 3 2 1 3 2 1'],
      6: ['2 3 4 1 2 3 1 2', '4 3 2 1 3 2 1 4'],
      7: ['1 2 3 1 2 3 4 5', '5 4 3 2 1 3 2 1'],
      8: ['3 4 1 2 3 1 2 3', '3 2 1 4 3 2 1 3'],
      9: ['1 2 3 1 2 3 4 5', '5 4 3 2 1 3 2 1'],
      10: ['4 1 2 3 1 2 3 4', '3 2 1 4 3 2 1 3'],
      11: ['1 2 3 1 2 3 4 5', '4 3 2 1 4 3 2 1'],
    };
    for (const id of KEY_IDS) {
      const key = majorKey(id);
      const fingering = scaleFingering(key);
      const [right, left] = expected[key.tonic.pitchClass]!;
      expect(fingering.rightHand.join(' ')).toBe(right);
      expect(fingering.leftHand.join(' ')).toBe(left);
    }
  });

  it('returns standard natural-minor fingerings for every tonic', () => {
    const expected: Readonly<Record<number, [string, string]>> = {
      0: ['1 2 3 1 2 3 4 5', '5 4 3 2 1 3 2 1'],
      1: ['3 4 1 2 3 1 2 3', '3 2 1 4 3 2 1 3'],
      2: ['1 2 3 1 2 3 4 5', '5 4 3 2 1 3 2 1'],
      3: ['3 1 2 3 4 1 2 3', '2 1 4 3 2 1 3 2'],
      4: ['1 2 3 1 2 3 4 5', '5 4 3 2 1 3 2 1'],
      5: ['1 2 3 4 1 2 3 4', '5 4 3 2 1 3 2 1'],
      6: ['2 3 1 2 3 1 2 3', '4 3 2 1 3 2 1 4'],
      7: ['1 2 3 1 2 3 4 5', '5 4 3 2 1 3 2 1'],
      8: ['3 4 1 2 3 1 2 3', '3 2 1 3 2 1 4 3'],
      9: ['1 2 3 1 2 3 4 5', '5 4 3 2 1 3 2 1'],
      10: ['2 1 2 3 1 2 3 4', '2 1 3 2 1 4 3 2'],
      11: ['1 2 3 1 2 3 4 5', '4 3 2 1 4 3 2 1'],
    };
    for (const id of KEY_IDS) {
      const key = relativeMinor(id);
      const fingering = scaleFingering(key);
      const [right, left] = expected[key.tonic.pitchClass]!;
      expect(fingering.rightHand.join(' ')).toBe(right);
      expect(fingering.leftHand.join(' ')).toBe(left);
    }
  });

  it('uses one physical fingering for enharmonic spellings and valid finger numbers', () => {
    expect(scaleFingering(majorKey('F#'))).toEqual(scaleFingering(majorKey('Gb')));
    expect(scaleFingering(relativeMinor('F#'))).toEqual(scaleFingering(relativeMinor('Gb')));
    expect(scaleFingering(majorKey('C'))).toEqual({
      rightHand: [1, 2, 3, 1, 2, 3, 4, 5],
      leftHand: [5, 4, 3, 2, 1, 3, 2, 1],
    });
    for (const id of KEY_IDS) {
      for (const mode of ['major', 'minor'] as const) {
        const fingering = scaleFingering(keyForMode(id, mode));
        for (const hand of [fingering.rightHand, fingering.leftHand]) {
          expect(hand).toHaveLength(8);
          expect(hand.every((finger) => finger >= 1 && finger <= 5)).toBe(true);
        }
      }
    }
  });
});
