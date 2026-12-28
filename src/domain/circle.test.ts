import { describe, expect, it } from 'vitest';
import { CIRCLE_SLOTS, circleIndexForKey, enharmonicPartner, slotForKey } from './circle';
import { KEY_FIFTHS, KEY_IDS } from './keys';

const CLOCKWISE_MAJORS = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'];

describe('CIRCLE_SLOTS', () => {
  it('has twelve slots clockwise from C with the canonical fifths positions', () => {
    expect(CIRCLE_SLOTS).toHaveLength(12);
    expect(CIRCLE_SLOTS.map((slot) => slot.index)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(CIRCLE_SLOTS.map((slot) => slot.defaultMajorKey)).toEqual(CLOCKWISE_MAJORS);
    expect(CIRCLE_SLOTS.map((slot) => slot.fifths)).toEqual([
      0, 1, 2, 3, 4, 5, 6, -5, -4, -3, -2, -1,
    ]);
  });

  it('places both enharmonic spellings in slot 6 and nowhere else', () => {
    expect(CIRCLE_SLOTS[6]!.majorKeys).toEqual(['F#', 'Gb']);
    const singletons = CIRCLE_SLOTS.filter((slot) => slot.index !== 6);
    expect(singletons.every((slot) => slot.majorKeys.length === 1)).toBe(true);
    const allKeys = CIRCLE_SLOTS.flatMap((slot) => slot.majorKeys);
    expect(allKeys).toHaveLength(13);
    expect(new Set(allKeys)).toEqual(new Set(KEY_IDS));
  });

  it('gives every key id the slot of its own fifths position', () => {
    for (const id of KEY_IDS) {
      const expected = ((KEY_FIFTHS[id] % 12) + 12) % 12;
      expect(circleIndexForKey(id)).toBe(expected);
      expect(slotForKey(id).index).toBe(expected);
      expect(slotForKey(id).majorKeys).toContain(id);
    }
  });
});

describe('enharmonicPartner', () => {
  it('pairs F♯ with G♭', () => {
    expect(enharmonicPartner('F#')).toBe('Gb');
    expect(enharmonicPartner('Gb')).toBe('F#');
  });

  it('returns null for keys without an enharmonic twin on the circle', () => {
    expect(enharmonicPartner('C')).toBeNull();
    expect(enharmonicPartner('D')).toBeNull();
    expect(enharmonicPartner('Db')).toBeNull();
    expect(enharmonicPartner('B')).toBeNull();
  });
});
