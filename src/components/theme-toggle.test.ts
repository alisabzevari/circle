import { afterEach, describe, expect, it, vi } from 'vitest';
import { html } from 'lit';
import {
  createTestStore,
  mountWithStore,
  settle,
  type Mounted,
} from '../test-utils/store-provider';
import './theme-toggle';

let mounted: Mounted | undefined;

afterEach(() => {
  mounted?.cleanup();
  mounted = undefined;
});

type Toggle = HTMLElement & { renderRoot: ShadowRoot; updateComplete: Promise<boolean> };

async function mountToggle(options: Parameters<typeof mountWithStore>[1] = {}): Promise<Toggle> {
  mounted = await mountWithStore(html`<theme-toggle></theme-toggle>`, options);
  return mounted.element as Toggle;
}

function options(toggle: Toggle): HTMLButtonElement[] {
  return [...toggle.renderRoot.querySelectorAll<HTMLButtonElement>('.option')];
}

describe('theme-toggle', () => {
  it('renders System, Light and Dark options and marks the active one', async () => {
    const toggle = await mountToggle();

    const group = toggle.renderRoot.querySelector('.toggle')!;
    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-label')).toBe('Color theme');

    expect(options(toggle).map((button) => button.getAttribute('aria-label'))).toEqual([
      'System theme',
      'Light theme',
      'Dark theme',
    ]);
    expect(options(toggle).map((button) => button.textContent?.trim())).toEqual([
      'System',
      'Light',
      'Dark',
    ]);
    expect(options(toggle).map((button) => button.getAttribute('aria-pressed'))).toEqual([
      'true',
      'false',
      'false',
    ]);
    expect(options(toggle)[0]!.classList.contains('active')).toBe(true);
    expect(toggle.renderRoot.querySelectorAll('.option svg')).toHaveLength(3);
  });

  it('changes the theme through the store, applying and persisting it', async () => {
    const applyTheme = vi.fn();
    const persist = vi.fn();
    const store = createTestStore({}, { applyTheme, persist });
    const toggle = await mountToggle({ store });

    options(toggle)[1]!.click();
    await settle(toggle);

    expect(store.getState().theme).toBe('light');
    expect(applyTheme).toHaveBeenLastCalledWith('light');
    expect(persist).toHaveBeenLastCalledWith({ selectedKey: 'C', theme: 'light' });
    expect(options(toggle).map((button) => button.getAttribute('aria-pressed'))).toEqual([
      'false',
      'true',
      'false',
    ]);

    options(toggle)[2]!.click();
    await settle(toggle);
    expect(store.getState().theme).toBe('dark');
    expect(applyTheme).toHaveBeenLastCalledWith('dark');
    expect(options(toggle)[2]!.getAttribute('aria-pressed')).toBe('true');

    options(toggle)[0]!.click();
    await settle(toggle);
    expect(store.getState().theme).toBe('system');
    expect(applyTheme).toHaveBeenLastCalledWith('system');
    expect(options(toggle)[0]!.getAttribute('aria-pressed')).toBe('true');
  });

  it('reflects theme changes made elsewhere in the store', async () => {
    const toggle = await mountToggle({ state: { theme: 'dark' } });
    expect(options(toggle)[2]!.getAttribute('aria-pressed')).toBe('true');

    mounted!.store.setTheme('light');
    await settle(toggle);
    expect(options(toggle)[1]!.getAttribute('aria-pressed')).toBe('true');
    expect(options(toggle)[2]!.getAttribute('aria-pressed')).toBe('false');
  });
});
