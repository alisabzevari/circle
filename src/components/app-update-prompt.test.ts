import { afterEach, describe, expect, it, vi } from 'vitest';
import { html } from 'lit';
import { mountWithStore, settle, type Mounted } from '../test-utils/store-provider';
import './app-update-prompt';

let mounted: Mounted | undefined;

afterEach(() => {
  mounted?.cleanup();
  mounted = undefined;
});

type Prompt = HTMLElement & { renderRoot: ShadowRoot; updateComplete: Promise<boolean> };

async function mountPrompt(state: Parameters<typeof mountWithStore>[1] = {}): Promise<Prompt> {
  mounted = await mountWithStore(html`<app-update-prompt></app-update-prompt>`, state);
  return mounted.element as Prompt;
}

describe('app-update-prompt', () => {
  it('renders nothing until an update is ready', async () => {
    const prompt = await mountPrompt();
    expect(prompt.renderRoot.querySelector('.prompt')).toBeNull();

    mounted!.store.setUpdateReady(true);
    await settle(prompt);
    expect(prompt.renderRoot.querySelector('.prompt')).not.toBeNull();
    expect(prompt.renderRoot.querySelector('.prompt')?.getAttribute('role')).toBe('status');
    expect(prompt.renderRoot.querySelector('.message')?.textContent?.trim()).toBe(
      'A new version of Circle is ready.',
    );
  });

  it('reloads through the registered update handler and then hides', async () => {
    const prompt = await mountPrompt({ state: { updateReady: true } });
    const handler = vi.fn();
    mounted!.store.setUpdateHandler(handler);

    const reload = prompt.renderRoot.querySelector<HTMLButtonElement>('.reload')!;
    expect(reload.textContent?.trim()).toBe('Reload');

    reload.click();
    await settle(prompt);

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith(true);
    expect(mounted!.store.getState().updateReady).toBe(false);
    expect(prompt.renderRoot.querySelector('.prompt')).toBeNull();
  });

  it('can be dismissed without applying the update', async () => {
    const prompt = await mountPrompt();
    const handler = vi.fn();
    mounted!.store.setUpdateHandler(handler);
    mounted!.store.setUpdateReady(true);
    await settle(prompt);

    const dismiss = prompt.renderRoot.querySelector<HTMLButtonElement>('.dismiss')!;
    expect(dismiss.getAttribute('aria-label')).toBe('Dismiss update notice');

    dismiss.click();
    await settle(prompt);

    expect(handler).not.toHaveBeenCalled();
    expect(mounted!.store.getState().updateReady).toBe(false);
    expect(prompt.renderRoot.querySelector('.prompt')).toBeNull();
  });
});
