import { describe, expect, it } from 'vitest';
import {
  PREFS_STORAGE_KEY,
  loadPreferences,
  parsePreferences,
  savePreferences,
  type StorageLike,
} from './persistence';
import { DEFAULT_PREFERENCES } from './types';

function memoryStorage(initial: Record<string, string> = {}): StorageLike & {
  data: Map<string, string>;
} {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

describe('parsePreferences', () => {
  it('returns defaults for missing or unusable data', () => {
    expect(parsePreferences(null)).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences('')).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences('not json')).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences('null')).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences('42')).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences('"text"')).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences('{}')).toEqual(DEFAULT_PREFERENCES);
  });

  it('keeps valid values and ignores legacy fields', () => {
    expect(parsePreferences('{"selectedKey":"D"}')).toEqual({ selectedKey: 'D' });
    expect(parsePreferences('{"selectedKey":"Gb","theme":"light"}')).toEqual({
      selectedKey: 'Gb',
    });
    expect(parsePreferences('{"selectedKey":"F#","extra":true}')).toEqual({ selectedKey: 'F#' });
    expect(parsePreferences('{"theme":"dark"}')).toEqual(DEFAULT_PREFERENCES);
  });

  it('falls back when the key is invalid or not a string', () => {
    expect(parsePreferences('{"selectedKey":"H"}')).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences('{"selectedKey":12}')).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences('{"selectedKey":null}')).toEqual(DEFAULT_PREFERENCES);
  });
});

describe('loadPreferences / savePreferences', () => {
  it('round-trips preferences through a storage', () => {
    const storage = memoryStorage();
    savePreferences({ selectedKey: 'Eb' }, storage);
    expect(storage.data.get(PREFS_STORAGE_KEY)).toBe('{"selectedKey":"Eb"}');
    expect(loadPreferences(storage)).toEqual({ selectedKey: 'Eb' });
  });

  it('returns defaults when there is no storage or it is empty', () => {
    expect(loadPreferences(null)).toEqual(DEFAULT_PREFERENCES);
    expect(loadPreferences(memoryStorage())).toEqual(DEFAULT_PREFERENCES);
    expect(loadPreferences()).toEqual(DEFAULT_PREFERENCES);
  });

  it('survives storage that throws', () => {
    const failing: StorageLike = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(loadPreferences(failing)).toEqual(DEFAULT_PREFERENCES);
    expect(() => savePreferences({ selectedKey: 'D' }, failing)).not.toThrow();
    expect(() => savePreferences({ selectedKey: 'D' }, null)).not.toThrow();
    expect(() => savePreferences({ selectedKey: 'D' })).not.toThrow();
  });
});
