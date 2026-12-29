import { afterEach, describe, expect, it, vi } from 'vitest';
import { html } from 'lit';
import { mountWithStore, settle, type Mounted } from '../test-utils/store-provider';
import './mode-toggle';

let mounted: Mounted | undefined;

afterEach(() => {
  mounted?.cleanup();
  mounted = undefined;
});

type ModeToggleElement = HTMLElement & {
  renderRoot: ShadowRoot;
  updateComplete: Promise<boolean>;
};

async function mountToggle(
  state: Parameters<typeof mountWithStore>[1] = {},
): Promise<ModeToggleElement> {
  mounted = await mountWithStore(html`<mode-toggle></mode-toggle>`, state);
  return mounted.element as ModeToggleElement;
}

function buttons(toggle: ModeToggleElement): HTMLButtonElement[] {
  return [...toggle.renderRoot.querySelectorAll<HTMLButtonElement>('.mode-option')];
}

describe('mode-toggle', () => {
  it('renders a Major/Minor segmented control with Major active by default', async () => {
    const toggle = await mountToggle();

    const group = toggle.renderRoot.querySelector('.modes')!;
    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-label')).toBe('Scale mode');
    expect(buttons(toggle).map((button) => button.textContent?.trim())).toEqual(['Major', 'Minor']);
    expect(buttons(toggle)[0]!.getAttribute('aria-pressed')).toBe('true');
    expect(buttons(toggle)[1]!.getAttribute('aria-pressed')).toBe('false');
    expect(buttons(toggle)[0]!.classList.contains('active')).toBe(true);
  });

  it('switches to minor and back to major through the store', async () => {
    const toggle = await mountToggle();

    buttons(toggle)[1]!.click();
    await settle(toggle);

    expect(mounted!.store.getState().mode).toBe('minor');
    expect(buttons(toggle)[0]!.getAttribute('aria-pressed')).toBe('false');
    expect(buttons(toggle)[1]!.getAttribute('aria-pressed')).toBe('true');
    expect(buttons(toggle)[1]!.classList.contains('active')).toBe(true);

    buttons(toggle)[0]!.click();
    await settle(toggle);

    expect(mounted!.store.getState().mode).toBe('major');
    expect(buttons(toggle)[0]!.getAttribute('aria-pressed')).toBe('true');
    expect(buttons(toggle)[1]!.getAttribute('aria-pressed')).toBe('false');
  });

  it('reflects an initial minor state and ignores clicking the active mode', async () => {
    const toggle = await mountToggle({ state: { mode: 'minor' } });
    expect(buttons(toggle)[0]!.getAttribute('aria-pressed')).toBe('false');
    expect(buttons(toggle)[1]!.getAttribute('aria-pressed')).toBe('true');

    const listener = vi.fn();
    mounted!.store.subscribe(listener);
    buttons(toggle)[1]!.click();
    await settle(toggle);

    expect(listener).not.toHaveBeenCalled();
    expect(mounted!.store.getState().mode).toBe('minor');
  });
});
