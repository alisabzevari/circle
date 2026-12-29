import type { KeyInfo, KeySignature } from '../domain/types';

/** Human summary of a key signature: `No sharps or flats`, `1 sharp`, `5 flats`, … */
export function signatureSummary(signature: KeySignature): string {
  if (signature.type === 'none') return 'No sharps or flats';
  const noun = signature.type === 'sharp' ? 'sharp' : 'flat';
  return `${signature.count} ${noun}${signature.count === 1 ? '' : 's'}`;
}

/**
 * Accessible label for a wheel segment, e.g. `D major, 2 sharps, relative B minor`.
 * Minor labels include their short wheel form (`Bm`) so visible text matches the accessible name.
 */
export function keyAriaLabel(key: KeyInfo): string {
  const name = key.mode === 'minor' ? `${key.id} (${key.name})` : key.name;
  return `${name}, ${signatureSummary(key.signature).toLowerCase()}, relative ${key.relativeKeyName}`;
}
