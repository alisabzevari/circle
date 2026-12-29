import type { KeyId, Mode } from '../domain/types';

/** The slice of state persisted to local storage. */
export interface Preferences {
  readonly selectedKey: KeyId;
  readonly mode: Mode;
}

export interface AppState extends Preferences {
  /** A new service worker is waiting for the user to accept it. */
  readonly updateReady: boolean;
}

export const DEFAULT_PREFERENCES: Preferences = {
  selectedKey: 'C',
  mode: 'major',
};
