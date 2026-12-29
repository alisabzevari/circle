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
    expect(parsePreferences('{"selectedKey":"D"}')).toEqual({
      selectedKey: 'D',
      mode: 'major',
    });
    expect(parsePreferences('{"selectedKey":"Gb","theme":"light"}')).toEqual({
      selectedKey: 'Gb',
      mode: 'major',
    });
    expect(parsePreferences('{"selectedKey":"F#","mode":"minor","extra":true}')).toEqual({
      selectedKey: 'F#',
      mode: 'minor',
    });
    expect(parsePreferences('{"theme":"dark"}')).toEqual(DEFAULT_PREFERENCES);
  });

  it('falls back when the key or mode is invalid', () => {
    expect(parsePreferences('{"selectedKey":"H"}')).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences('{"selectedKey":12}')).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences('{"selectedKey":null}')).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences('{"selectedKey":"D","mode":"dorian"}')).toEqual({
      selectedKey: 'D',
      mode: 'major',
    });
    expect(parsePreferences('{"mode":"minor"}')).toEqual({
      selectedKey: 'C',
      mode: 'minor',
    });
  });
});

describe('loadPreferences / savePreferences', () => {
  it('round-trips preferences through a storage', () => {
    const storage = memoryStorage();
    savePreferences({ selectedKey: 'Eb', mode: 'minor' }, storage);
    expect(storage.data.get(PREFS_STORAGE_KEY)).toBe('{"selectedKey":"Eb","mode":"minor"}');
    expect(loadPreferences(storage)).toEqual({ selectedKey: 'Eb', mode: 'minor' });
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
    expect(() => savePreferences({ selectedKey: 'D', mode: 'major' }, failing)).not.toThrow();
    expect(() => savePreferences({ selectedKey: 'D', mode: 'major' }, null)).not.toThrow();
    expect(() => savePreferences({ selectedKey: 'D', mode: 'major' })).not.toThrow();
  });
});
