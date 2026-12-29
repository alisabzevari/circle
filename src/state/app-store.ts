import { enharmonicPartner } from '../domain/circle';
import { isKeyId } from '../domain/keys';
import type { KeyId, Mode } from '../domain/types';
import { loadPreferences, savePreferences } from './persistence';
import type { AppState, Preferences } from './types';
import { readKeyFromSearch, readModeFromSearch, writeStateToUrl } from './url-state';

export interface StoreDependencies {
  persist: (prefs: Preferences) => void;
  writeUrl: (key: KeyId, mode: Mode) => void;
}

const DEFAULT_DEPENDENCIES: StoreDependencies = {
  persist: (prefs) => savePreferences(prefs),
  writeUrl: (key, mode) => {
    if (typeof window === 'undefined') return;
    writeStateToUrl(key, mode);
  },
};

/** Resolve the boot state: URL key/mode first, then stored preferences, then defaults. */
export function loadInitialState(
  search: string = typeof location === 'undefined' ? '' : location.search,
  prefs: Preferences = loadPreferences(),
): AppState {
  return {
    selectedKey: readKeyFromSearch(search) ?? prefs.selectedKey,
    mode: readModeFromSearch(search) ?? prefs.mode,
    updateReady: false,
  };
}

/**
 * Tiny synchronous store. State is immutable; every intent replaces it and notifies
 * subscribers. Components read it through `StoreController`.
 */
export class AppStore {
  private state: AppState;
  private readonly listeners = new Set<() => void>();
  private readonly deps: StoreDependencies;
  private updateHandler?: (reload: boolean) => void;

  constructor(initial: AppState, deps: Partial<StoreDependencies> = {}) {
    this.state = { ...initial };
    this.deps = { ...DEFAULT_DEPENDENCIES, ...deps };
  }

  getState(): AppState {
    return this.state;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  selectKey(key: KeyId): void {
    if (!isKeyId(key) || key === this.state.selectedKey) return;
    this.state = { ...this.state, selectedKey: key };
    this.deps.persist(this.preferences());
    this.deps.writeUrl(key, this.state.mode);
    this.emit();
  }

  /** Switch between showing major keys/scales and their relative natural minors. */
  setMode(mode: Mode): void {
    if (mode === this.state.mode) return;
    this.state = { ...this.state, mode };
    this.deps.persist(this.preferences());
    this.deps.writeUrl(this.state.selectedKey, mode);
    this.emit();
  }

  /** Switch between F♯ and G♭ when the enharmonic slot is selected; no-op otherwise. */
  toggleEnharmonic(): void {
    const partner = enharmonicPartner(this.state.selectedKey);
    if (partner !== null) this.selectKey(partner);
  }

  setUpdateReady(ready: boolean): void {
    if (ready === this.state.updateReady) return;
    this.state = { ...this.state, updateReady: ready };
    this.emit();
  }

  dismissUpdate(): void {
    this.setUpdateReady(false);
  }

  setUpdateHandler(handler: (reload: boolean) => void): void {
    this.updateHandler = handler;
  }

  /** Ask the service worker to activate the waiting version and reload the page. */
  applyUpdate(): void {
    const handler = this.updateHandler;
    if (!handler) return;
    this.setUpdateReady(false);
    handler(true);
  }

  private preferences(): Preferences {
    return { selectedKey: this.state.selectedKey, mode: this.state.mode };
  }

  private emit(): void {
    for (const listener of [...this.listeners]) listener();
  }
}
