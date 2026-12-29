import { describe, expect, it } from 'vitest';
import { majorKey, relativeMinor } from '../domain/keys';
import { keyAriaLabel, signatureSummary } from './format';

describe('signatureSummary', () => {
  it('describes signatures with correct pluralisation', () => {
    expect(signatureSummary(majorKey('C').signature)).toBe('No sharps or flats');
    expect(signatureSummary(majorKey('G').signature)).toBe('1 sharp');
    expect(signatureSummary(majorKey('D').signature)).toBe('2 sharps');
    expect(signatureSummary(majorKey('F#').signature)).toBe('6 sharps');
    expect(signatureSummary(majorKey('F').signature)).toBe('1 flat');
    expect(signatureSummary(majorKey('Bb').signature)).toBe('2 flats');
    expect(signatureSummary(majorKey('Gb').signature)).toBe('6 flats');
  });
});

describe('keyAriaLabel', () => {
  it('describes key, signature and relative minor', () => {
    expect(keyAriaLabel(majorKey('D'))).toBe('D major, 2 sharps, relative B minor');
    expect(keyAriaLabel(majorKey('C'))).toBe('C major, no sharps or flats, relative A minor');
    expect(keyAriaLabel(majorKey('F'))).toBe('F major, 1 flat, relative D minor');
    expect(keyAriaLabel(majorKey('Gb'))).toBe('G♭ major, 6 flats, relative E♭ minor');
    expect(keyAriaLabel(majorKey('F#'))).toBe('F♯ major, 6 sharps, relative D♯ minor');
  });

  it('includes the short minor label in minor-mode accessible names', () => {
    expect(keyAriaLabel(relativeMinor('C'))).toBe(
      'Am (A minor), no sharps or flats, relative C major',
    );
    expect(keyAriaLabel(relativeMinor('Gb'))).toBe('E♭m (E♭ minor), 6 flats, relative G♭ major');
  });
});
