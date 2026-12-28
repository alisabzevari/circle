import { enharmonicPartner } from '../domain/circle';
import { isKeyId } from '../domain/keys';
import type { KeyId } from '../domain/types';
import { loadPreferences, savePreferences } from './persistence';
import { applyTheme } from './theme';
import type { AppState, Preferences, ThemeMode } from './types';
import { readKeyFromSearch, writeKeyToUrl } from './url-state';

export interface StoreDependencies {
  persist: (prefs: Preferences) => void;
  writeKey: (key: KeyId) => void;
  applyTheme: (theme: ThemeMode) => void;
}

const DEFAULT_DEPENDENCIES: StoreDependencies = {
  persist: (prefs) => savePreferences(prefs),
  writeKey: (key) => {
    if (typeof window === 'undefined') return;
    writeKeyToUrl(key);
  },
  applyTheme: (mode) => applyTheme(mode),
};

/** Resolve the boot state: URL key first, then stored preferences, then defaults. */
export function loadInitialState(
  search: string = typeof location === 'undefined' ? '' : location.search,
  prefs: Preferences = loadPreferences(),
): AppState {
  return {
    selectedKey: readKeyFromSearch(search) ?? prefs.selectedKey,
    theme: prefs.theme,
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
    this.deps.writeKey(key);
    this.emit();
  }

  /** Switch between F♯ and G♭ when the enharmonic slot is selected; no-op otherwise. */
  toggleEnharmonic(): void {
    const partner = enharmonicPartner(this.state.selectedKey);
    if (partner !== null) this.selectKey(partner);
  }

  setTheme(theme: ThemeMode): void {
    if (theme === this.state.theme) return;
    this.state = { ...this.state, theme };
    this.deps.applyTheme(theme);
    this.deps.persist(this.preferences());
    this.emit();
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
    return { selectedKey: this.state.selectedKey, theme: this.state.theme };
  }

  private emit(): void {
    for (const listener of [...this.listeners]) listener();
  }
}
