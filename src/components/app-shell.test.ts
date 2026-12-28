import { afterEach, describe, expect, it } from 'vitest';
import './app-shell';
import { PREFS_STORAGE_KEY } from '../state/persistence';

const START_URL = '/circle/';

let shell: HTMLElement | undefined;

afterEach(() => {
  shell?.remove();
  shell = undefined;
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  history.replaceState(null, '', START_URL);
});

async function mountShell(url: string = START_URL) {
  history.replaceState(null, '', url);
  const element = document.createElement('app-shell');
  document.body.append(element);
  shell = element;
  await element.updateComplete;
  return element;
}

type Updatable = HTMLElement & { updateComplete: Promise<boolean> };

async function settleTree(chunks: readonly Updatable[]): Promise<void> {
  for (const chunk of chunks) await chunk.updateComplete;
}

describe('app-shell', () => {
  it('boots with defaults: C major, system theme and all main regions', async () => {
    const element = await mountShell();
    const root = element.shadowRoot!;

    expect(document.documentElement.dataset.theme).toBeUndefined();
    const header = root.querySelector('app-header')!;
    const wheel = root.querySelector('cotf-wheel')!;
    const detail = root.querySelector('cotf-key-detail')!;
    expect(root.querySelector('app-update-prompt')).not.toBeNull();
    expect(root.querySelector('.backdrop')?.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('main')?.getAttribute('id')).toBe('main');

    await settleTree([wheel, detail]);

    expect(wheel.shadowRoot!.querySelectorAll('g.major')).toHaveLength(12);
    expect(
      detail.shadowRoot!.querySelector('.title')?.textContent?.replace(/\s+/g, ' ').trim(),
    ).toBe('C major');
    expect(header.shadowRoot!.querySelector('theme-toggle')).not.toBeNull();
    expect(header.shadowRoot!.querySelector('app-install-button')).not.toBeNull();
  });

  it('lets a deep link win over stored preferences and applies the stored theme', async () => {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ selectedKey: 'Eb', theme: 'dark' }));
    const element = await mountShell(`${START_URL}?key=A`);

    expect(document.documentElement.dataset.theme).toBe('dark');
    const detail = element.shadowRoot!.querySelector('cotf-key-detail')!;
    await settleTree([detail]);
    expect(
      detail.shadowRoot!.querySelector('.title')?.textContent?.replace(/\s+/g, ' ').trim(),
    ).toBe('A major');
  });

  it('keeps the wheel, panel, URL, storage and theme in sync during use', async () => {
    const element = await mountShell();
    const root = element.shadowRoot!;
    const wheel = root.querySelector('cotf-wheel')!;
    const detail = root.querySelector('cotf-key-detail')!;
    const header = root.querySelector('app-header')!;
    const toggle = header.shadowRoot!.querySelector('theme-toggle')!;
    await settleTree([wheel, detail, toggle]);

    const g = wheel.shadowRoot!.querySelector<SVGGElement>('g[data-key="G"]')!;
    g.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
    await settleTree([wheel, detail]);

    expect(
      detail.shadowRoot!.querySelector('.title')?.textContent?.replace(/\s+/g, ' ').trim(),
    ).toBe('G major');
    expect(location.search).toBe('?key=G');
    expect(JSON.parse(localStorage.getItem(PREFS_STORAGE_KEY)!)).toEqual({
      selectedKey: 'G',
      theme: 'system',
    });

    const light = [...toggle.shadowRoot!.querySelectorAll<HTMLButtonElement>('.option')].find(
      (button) => button.getAttribute('aria-label') === 'Light theme',
    )!;
    light.click();
    await settleTree([toggle]);

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(JSON.parse(localStorage.getItem(PREFS_STORAGE_KEY)!)).toEqual({
      selectedKey: 'G',
      theme: 'light',
    });
  });
});
