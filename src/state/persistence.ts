import { isKeyId } from '../domain/keys';
import type { KeyId } from '../domain/types';
import { DEFAULT_PREFERENCES, type Preferences, type ThemeMode } from './types';

export const PREFS_STORAGE_KEY = 'circle:prefs:v1';

const THEMES: readonly string[] = ['system', 'light', 'dark'];

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function defaultStorage(): StorageLike | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Parse and validate persisted preferences. Anything invalid falls back to defaults. */
export function parsePreferences(raw: string | null): Preferences {
  if (!raw) return { ...DEFAULT_PREFERENCES };
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return { ...DEFAULT_PREFERENCES };
    const record = data as Record<string, unknown>;
    const theme =
      typeof record.theme === 'string' && THEMES.includes(record.theme)
        ? (record.theme as ThemeMode)
        : DEFAULT_PREFERENCES.theme;
    const selectedKey =
      typeof record.selectedKey === 'string' && isKeyId(record.selectedKey)
        ? (record.selectedKey as KeyId)
        : DEFAULT_PREFERENCES.selectedKey;
    return { selectedKey, theme };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function loadPreferences(storage: StorageLike | null = defaultStorage()): Preferences {
  if (!storage) return { ...DEFAULT_PREFERENCES };
  try {
    return parsePreferences(storage.getItem(PREFS_STORAGE_KEY));
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(
  prefs: Preferences,
  storage: StorageLike | null = defaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Storage may be full or blocked (private mode); preferences are best-effort.
  }
}
