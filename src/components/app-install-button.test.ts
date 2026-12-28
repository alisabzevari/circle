import { afterEach, describe, expect, it, vi } from 'vitest';
import { html } from 'lit';
import { mountWithStore, settle, type Mounted } from '../test-utils/store-provider';
import './app-install-button';

let mounted: Mounted | undefined;

afterEach(() => {
  mounted?.cleanup();
  mounted = undefined;
});

type InstallButton = HTMLElement & { renderRoot: ShadowRoot; updateComplete: Promise<boolean> };

async function mountButton(): Promise<InstallButton> {
  mounted = await mountWithStore(html`<app-install-button></app-install-button>`);
  return mounted.element as InstallButton;
}

function fireBeforeInstallPrompt() {
  const prompt = vi.fn<() => Promise<void>>(() => Promise.resolve());
  const event = new Event('beforeinstallprompt', { cancelable: true });
  Object.assign(event, {
    prompt,
    userChoice: Promise.resolve({ outcome: 'accepted', platform: 'web' }),
  });
  window.dispatchEvent(event);
  return { event, prompt };
}

describe('app-install-button', () => {
  it('is hidden until the browser signals installability', async () => {
    const button = await mountButton();
    expect(button.renderRoot.querySelector('.install')).toBeNull();

    const { event } = fireBeforeInstallPrompt();
    await settle(button);

    expect(event.defaultPrevented).toBe(true);
    const install = button.renderRoot.querySelector<HTMLButtonElement>('.install');
    expect(install).not.toBeNull();
    expect(install?.textContent?.trim()).toBe('Install');
  });

  it('triggers the deferred prompt and hides itself afterwards', async () => {
    const button = await mountButton();
    const { prompt } = fireBeforeInstallPrompt();
    await settle(button);

    button.renderRoot.querySelector<HTMLButtonElement>('.install')!.click();
    await settle(button);

    expect(prompt).toHaveBeenCalledTimes(1);
    expect(button.renderRoot.querySelector('.install')).toBeNull();
  });

  it('hides again when the app is installed elsewhere', async () => {
    const button = await mountButton();
    fireBeforeInstallPrompt();
    await settle(button);
    expect(button.renderRoot.querySelector('.install')).not.toBeNull();

    window.dispatchEvent(new Event('appinstalled'));
    await settle(button);
    expect(button.renderRoot.querySelector('.install')).toBeNull();
  });
});
