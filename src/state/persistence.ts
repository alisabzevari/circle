import { isKeyId } from '../domain/keys';
import type { KeyId, Mode } from '../domain/types';
import { DEFAULT_PREFERENCES, type Preferences } from './types';

export const PREFS_STORAGE_KEY = 'circle:prefs:v1';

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
    const selectedKey =
      typeof record.selectedKey === 'string' && isKeyId(record.selectedKey)
        ? (record.selectedKey as KeyId)
        : DEFAULT_PREFERENCES.selectedKey;
    const mode: Mode =
      record.mode === 'major' || record.mode === 'minor' ? record.mode : DEFAULT_PREFERENCES.mode;
    return { selectedKey, mode };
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
