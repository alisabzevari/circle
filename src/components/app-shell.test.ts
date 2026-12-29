import { afterEach, describe, expect, it } from 'vitest';
import './app-shell';
import { PREFS_STORAGE_KEY } from '../state/persistence';

const START_URL = '/circle/';

let shell: HTMLElement | undefined;

afterEach(() => {
  shell?.remove();
  shell = undefined;
  localStorage.clear();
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
  it('boots with defaults: C major and all main regions, without a theme selector', async () => {
    const element = await mountShell();
    const root = element.shadowRoot!;

    const header = root.querySelector('app-header')!;
    const wheel = root.querySelector('cotf-wheel')!;
    const detail = root.querySelector('cotf-key-detail')!;
    expect(root.querySelector('app-update-prompt')).not.toBeNull();
    expect(root.querySelector('.backdrop')?.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('main')?.getAttribute('id')).toBe('main');

    await settleTree([wheel, detail, header]);

    expect(wheel.shadowRoot!.querySelectorAll('g.outer-key')).toHaveLength(12);
    expect(
      detail.shadowRoot!.querySelector('.title')?.textContent?.replace(/\s+/g, ' ').trim(),
    ).toBe('C major');
    const modeToggle = header.shadowRoot!.querySelector('mode-toggle')!;
    expect(modeToggle).not.toBeNull();
    expect(header.shadowRoot!.querySelector('theme-toggle')).toBeNull();
    expect(header.shadowRoot!.querySelector('app-install-button')).not.toBeNull();
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });

  it('lets a deep link win over stored preferences', async () => {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ selectedKey: 'Eb' }));
    const element = await mountShell(`${START_URL}?key=A`);

    const detail = element.shadowRoot!.querySelector('cotf-key-detail')!;
    await settleTree([detail]);
    expect(
      detail.shadowRoot!.querySelector('.title')?.textContent?.replace(/\s+/g, ' ').trim(),
    ).toBe('A major');
  });

  it('keeps the wheel, panel, URL and storage in sync during use', async () => {
    const element = await mountShell();
    const root = element.shadowRoot!;
    const wheel = root.querySelector('cotf-wheel')!;
    const detail = root.querySelector('cotf-key-detail')!;
    await settleTree([wheel, detail]);

    const g = wheel.shadowRoot!.querySelector<SVGGElement>('g[data-key="G"]')!;
    g.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
    await settleTree([wheel, detail]);

    expect(
      detail.shadowRoot!.querySelector('.title')?.textContent?.replace(/\s+/g, ' ').trim(),
    ).toBe('G major');
    expect(location.search).toBe('?key=G');
    expect(JSON.parse(localStorage.getItem(PREFS_STORAGE_KEY)!)).toEqual({
      selectedKey: 'G',
      mode: 'major',
    });
  });

  it('switches major and minor across the header toggle, wheel, panel, URL and storage', async () => {
    const element = await mountShell();
    const root = element.shadowRoot!;
    const header = root.querySelector('app-header')!;
    const wheel = root.querySelector('cotf-wheel')!;
    const detail = root.querySelector('cotf-key-detail')!;
    const modeToggle = header.shadowRoot!.querySelector('mode-toggle')!;
    await settleTree([wheel, detail, header, modeToggle]);

    const minorButton =
      modeToggle.shadowRoot!.querySelectorAll<HTMLButtonElement>('.mode-option')[1]!;
    minorButton.click();
    await settleTree([wheel, detail, header, modeToggle]);

    expect(
      detail.shadowRoot!.querySelector('.title')?.textContent?.replace(/\s+/g, ' ').trim(),
    ).toBe('A minor');
    expect(wheel.shadowRoot!.querySelector('svg')!.classList.contains('mode-minor')).toBe(true);
    expect(location.search).toBe('?key=C&mode=minor');
    expect(JSON.parse(localStorage.getItem(PREFS_STORAGE_KEY)!)).toEqual({
      selectedKey: 'C',
      mode: 'minor',
    });

    const majorButton =
      modeToggle.shadowRoot!.querySelectorAll<HTMLButtonElement>('.mode-option')[0]!;
    majorButton.click();
    await settleTree([wheel, detail, header, modeToggle]);

    expect(
      detail.shadowRoot!.querySelector('.title')?.textContent?.replace(/\s+/g, ' ').trim(),
    ).toBe('C major');
    expect(location.search).toBe('?key=C');
    expect(JSON.parse(localStorage.getItem(PREFS_STORAGE_KEY)!)).toEqual({
      selectedKey: 'C',
      mode: 'major',
    });
  });

  it('boots into minor mode from a deep link', async () => {
    const element = await mountShell(`${START_URL}?key=A&mode=minor`);
    const detail = element.shadowRoot!.querySelector('cotf-key-detail')!;
    await settleTree([detail]);
    expect(
      detail.shadowRoot!.querySelector('.title')?.textContent?.replace(/\s+/g, ' ').trim(),
    ).toBe('F♯ minor');
  });
});
