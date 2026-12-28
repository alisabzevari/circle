import { ContextProvider } from '@lit/context';
import { LitElement, html, nothing, render, type TemplateResult } from 'lit';
import { AppStore } from '../state/app-store';
import { appStateContext } from '../state/context';
import type { AppState } from '../state/types';

export const TEST_INITIAL_STATE: AppState = {
  selectedKey: 'C',
  theme: 'system',
  updateReady: false,
};

/** Minimal host that provides an `AppStore` to the elements rendered into its light DOM. */
export class TestStoreProvider extends LitElement {
  store!: AppStore;

  override connectedCallback(): void {
    super.connectedCallback();
    new ContextProvider(this, {
      context: appStateContext,
      initialValue: this.store,
    });
  }

  override render(): TemplateResult {
    return html`<slot></slot>`;
  }
}

if (!customElements.get('test-store-provider')) {
  customElements.define('test-store-provider', TestStoreProvider);
}

/** Create a store with no-op side effects so tests stay isolated from URL/storage/theme. */
export function createTestStore(
  state: Partial<AppState> = {},
  deps: Partial<ConstructorParameters<typeof AppStore>[1]> = {},
): AppStore {
  return new AppStore(
    { ...TEST_INITIAL_STATE, ...state },
    { persist: () => undefined, writeKey: () => undefined, applyTheme: () => undefined, ...deps },
  );
}

export interface Mounted {
  readonly element: HTMLElement;
  readonly store: AppStore;
  readonly cleanup: () => void;
}

/** Render a template inside a context-providing host attached to the document. */
export async function mountWithStore(
  template: TemplateResult,
  options: { state?: Partial<AppState>; store?: AppStore } = {},
): Promise<Mounted> {
  const store = options.store ?? createTestStore(options.state);
  const container = document.createElement('div');
  document.body.append(container);
  const provider = document.createElement('test-store-provider') as TestStoreProvider;
  provider.store = store;
  container.append(provider);
  render(template, provider);
  const element = provider.firstElementChild as HTMLElement & { updateComplete?: Promise<boolean> };
  await element.updateComplete;
  return {
    element,
    store,
    cleanup: () => {
      render(nothing, provider);
      container.remove();
    },
  };
}

/** Wait for a lit element (or any element exposing `updateComplete`) to finish rendering. */
export async function settle(element: HTMLElement): Promise<void> {
  const lit = element as HTMLElement & { updateComplete?: Promise<boolean> };
  if (lit.updateComplete) await lit.updateComplete;
}
