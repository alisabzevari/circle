import { ContextConsumer } from '@lit/context';
import type { ReactiveController, ReactiveControllerHost } from 'lit';
import type { KeyId } from '../domain/types';
import type { AppStore } from './app-store';
import { appStateContext } from './context';
import type { AppState, ThemeMode } from './types';

/**
 * Bridges the context-provided `AppStore` into a Lit component: subscribes to store
 * changes, triggers re-renders, and exposes the store's intents.
 */
export class StoreController implements ReactiveController {
  private readonly host: ReactiveControllerHost & HTMLElement;
  private store: AppStore | undefined;
  private unsubscribe: (() => void) | undefined;

  constructor(host: ReactiveControllerHost & HTMLElement) {
    this.host = host;
    new ContextConsumer(host, {
      context: appStateContext,
      subscribe: true,
      callback: (store) => {
        this.attach(store);
      },
    });
    host.addController(this);
  }

  private attach(store: AppStore): void {
    if (store === this.store) return;
    this.unsubscribe?.();
    this.store = store;
    this.unsubscribe = store.subscribe(() => this.host.requestUpdate());
  }

  private requireStore(): AppStore {
    if (!this.store) throw new Error('AppStore context is not available');
    return this.store;
  }

  get state(): AppState {
    return this.requireStore().getState();
  }

  selectKey(key: KeyId): void {
    this.requireStore().selectKey(key);
  }

  toggleEnharmonic(): void {
    this.requireStore().toggleEnharmonic();
  }

  setTheme(theme: ThemeMode): void {
    this.requireStore().setTheme(theme);
  }

  applyUpdate(): void {
    this.requireStore().applyUpdate();
  }

  dismissUpdate(): void {
    this.requireStore().dismissUpdate();
  }

  hostDisconnected(): void {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    this.store = undefined;
  }
}
