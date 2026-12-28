import { KEY_FIFTHS, KEY_IDS } from './keys';
import { mod } from './pitch';
import type { CircleSlot, KeyId } from './types';

/** Slot around the circle (0 = C at 12 o'clock, clockwise) for a major key id. */
export function circleIndexForKey(id: KeyId): number {
  return mod(KEY_FIFTHS[id], 12);
}

/** The twelve circle-of-fifths slots, clockwise from C. */
export const CIRCLE_SLOTS: readonly CircleSlot[] = Array.from({ length: 12 }, (_, index) => {
  const majorKeys = KEY_IDS.filter((id) => circleIndexForKey(id) === index);
  return {
    index,
    majorKeys,
    defaultMajorKey: majorKeys[0]!,
    fifths: index <= 6 ? index : index - 12,
  };
});

export function slotForKey(id: KeyId): CircleSlot {
  return CIRCLE_SLOTS[circleIndexForKey(id)]!;
}

/** The other spelling of an enharmonic key (`F#` ↔ `Gb`), or `null` for unambiguous keys. */
export function enharmonicPartner(id: KeyId): KeyId | null {
  const partner = slotForKey(id).majorKeys.find((candidate) => candidate !== id);
  return partner === undefined ? null : partner;
}
