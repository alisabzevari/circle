import type { KeyId } from '../domain/types';

export type ThemeMode = 'system' | 'light' | 'dark';

/** The slice of state persisted to local storage. */
export interface Preferences {
  readonly selectedKey: KeyId;
  readonly theme: ThemeMode;
}

export interface AppState extends Preferences {
  /** A new service worker is waiting for the user to accept it. */
  readonly updateReady: boolean;
}

export const DEFAULT_PREFERENCES: Preferences = {
  selectedKey: 'C',
  theme: 'system',
};
