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

  it('keeps valid values', () => {
    expect(parsePreferences('{"selectedKey":"D","theme":"dark"}')).toEqual({
      selectedKey: 'D',
      theme: 'dark',
    });
    expect(parsePreferences('{"selectedKey":"Gb","theme":"light"}')).toEqual({
      selectedKey: 'Gb',
      theme: 'light',
    });
    expect(parsePreferences('{"theme":"system"}')).toEqual(DEFAULT_PREFERENCES);
  });

  it('falls back per field and ignores unknown keys', () => {
    expect(parsePreferences('{"selectedKey":"H","theme":"neon"}')).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferences('{"selectedKey":"A","theme":"neon","extra":true}')).toEqual({
      selectedKey: 'A',
      theme: 'system',
    });
    expect(parsePreferences('{"selectedKey":12,"theme":"light"}')).toEqual({
      selectedKey: 'C',
      theme: 'light',
    });
    expect(parsePreferences('{"selectedKey":"F#","theme":null}')).toEqual({
      selectedKey: 'F#',
      theme: 'system',
    });
  });
});

describe('loadPreferences / savePreferences', () => {
  it('round-trips preferences through a storage', () => {
    const storage = memoryStorage();
    savePreferences({ selectedKey: 'Eb', theme: 'light' }, storage);
    expect(storage.data.get(PREFS_STORAGE_KEY)).toBe('{"selectedKey":"Eb","theme":"light"}');
    expect(loadPreferences(storage)).toEqual({ selectedKey: 'Eb', theme: 'light' });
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
    expect(() => savePreferences({ selectedKey: 'D', theme: 'dark' }, failing)).not.toThrow();
    expect(() => savePreferences({ selectedKey: 'D', theme: 'dark' }, null)).not.toThrow();
    expect(() => savePreferences({ selectedKey: 'D', theme: 'dark' })).not.toThrow();
  });
});
