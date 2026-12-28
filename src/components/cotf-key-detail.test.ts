import { afterEach, describe, expect, it, vi } from 'vitest';
import { html } from 'lit';
import { mountWithStore, settle, type Mounted } from '../test-utils/store-provider';
import './cotf-key-detail';

let mounted: Mounted | undefined;

afterEach(() => {
  mounted?.cleanup();
  mounted = undefined;
});

async function mountDetail(state: Parameters<typeof mountWithStore>[1] = {}) {
  mounted = await mountWithStore(html`<cotf-key-detail></cotf-key-detail>`, state);
  const detail = mounted.element as HTMLElement & {
    renderRoot: ShadowRoot;
    updateComplete: Promise<boolean>;
  };
  return detail;
}

type Detail = Awaited<ReturnType<typeof mountDetail>>;

function texts(detail: Detail, selector: string): string[] {
  return [...detail.renderRoot.querySelectorAll(selector)].map(
    (node) => node.textContent?.trim() ?? '',
  );
}

function rowTexts(detail: Detail, selector: string): string[] {
  return [...detail.renderRoot.querySelectorAll(selector)].map((row) =>
    [...row.children]
      .map((cell) => cell.textContent?.replace(/\s+/g, ' ').trim() ?? '')
      .join(' | '),
  );
}

describe('cotf-key-detail', () => {
  it('shows the signature, scale and diatonic chords of C major by default', async () => {
    const detail = await mountDetail();

    expect(
      detail.renderRoot.querySelector('.title')?.textContent?.replace(/\s+/g, ' ').trim(),
    ).toBe('C major');
    expect(
      detail.renderRoot.querySelector('.relative-chip')?.textContent?.replace(/\s+/g, ' ').trim(),
    ).toBe('relative A minor');
    expect(texts(detail, '.signature-summary')).toEqual(['No sharps or flats']);
    expect(texts(detail, '.chip')).toEqual([]);
    expect(texts(detail, '.note-name')).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
    expect(texts(detail, '.note-degree')).toEqual(['1', '2', '3', '4', '5', '6', '7']);
    expect(texts(detail, '.roman')).toEqual(['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']);
    expect(rowTexts(detail, '.chord')).toEqual([
      'I | C major | C E G',
      'ii | D minor | D F A',
      'iii | E minor | E G B',
      'IV | F major | F A C',
      'V | G major | G B D',
      'vi | A minor | A C E',
      'vii° | B diminished | B D F',
    ]);
    expect(texts(detail, '.spelling')).toEqual([]);
    expect(detail.renderRoot.querySelector('.title-row')?.getAttribute('aria-live')).toBe('polite');
  });

  it('renders D major with correctly spelled accidentals', async () => {
    const detail = await mountDetail({ state: { selectedKey: 'D' } });

    expect(
      detail.renderRoot.querySelector('.title')?.textContent?.replace(/\s+/g, ' ').trim(),
    ).toBe('D major');
    expect(texts(detail, '.signature-summary')).toEqual(['2 sharps']);
    expect(texts(detail, '.chip')).toEqual(['F♯', 'C♯']);
    expect(texts(detail, '.note-name')).toEqual(['D', 'E', 'F♯', 'G', 'A', 'B', 'C♯']);
    expect(rowTexts(detail, '.chord')).toEqual([
      'I | D major | D F♯ A',
      'ii | E minor | E G B',
      'iii | F♯ minor | F♯ A C♯',
      'IV | G major | G B D',
      'V | A major | A C♯ E',
      'vi | B minor | B D F♯',
      'vii° | C♯ diminished | C♯ E G',
    ]);
    expect(detail.renderRoot.querySelector('.chord')?.classList.contains('quality-major')).toBe(
      true,
    );
    expect(detail.renderRoot.querySelectorAll('.chord.quality-minor')).toHaveLength(3);
    expect(detail.renderRoot.querySelectorAll('.chord.quality-diminished')).toHaveLength(1);
    // Accidentals are wrapped so they use the music font.
    expect(detail.renderRoot.querySelector('.chip .acc')?.textContent).toBe('♯');
  });

  it('offers the enharmonic toggle only on slot 6 and switches spelling everywhere', async () => {
    const detail = await mountDetail({ state: { selectedKey: 'F#' } });

    const group = detail.renderRoot.querySelector('.spelling')!;
    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-label')).toBe('Enharmonic spelling');
    const buttons = (): HTMLButtonElement[] => [
      ...detail.renderRoot.querySelectorAll<HTMLButtonElement>('.spelling-option'),
    ];
    expect(buttons().map((button) => button.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      'F♯ major',
      'G♭ major',
    ]);
    expect(buttons()[0]!.getAttribute('aria-pressed')).toBe('true');
    expect(buttons()[1]!.getAttribute('aria-pressed')).toBe('false');
    expect(texts(detail, '.chip')).toEqual(['F♯', 'C♯', 'G♯', 'D♯', 'A♯', 'E♯']);
    expect(rowTexts(detail, '.chord')[6]).toBe('vii° | E♯ diminished | E♯ G♯ B');

    buttons()[1]!.click();
    await settle(detail);

    expect(mounted!.store.getState().selectedKey).toBe('Gb');
    expect(
      detail.renderRoot.querySelector('.title')?.textContent?.replace(/\s+/g, ' ').trim(),
    ).toBe('G♭ major');
    expect(
      detail.renderRoot.querySelector('.relative-chip')?.textContent?.replace(/\s+/g, ' ').trim(),
    ).toBe('relative E♭ minor');
    expect(buttons()[0]!.getAttribute('aria-pressed')).toBe('false');
    expect(buttons()[1]!.getAttribute('aria-pressed')).toBe('true');
    expect(texts(detail, '.signature-summary')).toEqual(['6 flats']);
    expect(texts(detail, '.chip')).toEqual(['B♭', 'E♭', 'A♭', 'D♭', 'G♭', 'C♭']);
    expect(texts(detail, '.note-name')).toEqual(['G♭', 'A♭', 'B♭', 'C♭', 'D♭', 'E♭', 'F']);
    expect(rowTexts(detail, '.chord')[6]).toBe('vii° | F diminished | F A♭ C♭');

    // Clicking the already active spelling is a no-op.
    const notify = vi.fn();
    mounted!.store.subscribe(notify);
    buttons()[1]!.click();
    await settle(detail);
    expect(notify).not.toHaveBeenCalled();

    buttons()[0]!.click();
    await settle(detail);
    expect(mounted!.store.getState().selectedKey).toBe('F#');
    expect(texts(detail, '.signature-summary')).toEqual(['6 sharps']);
  });

  it('hides the enharmonic toggle for other keys', async () => {
    const detail = await mountDetail({ state: { selectedKey: 'Eb' } });
    expect(detail.renderRoot.querySelector('.spelling')).toBeNull();
    expect(texts(detail, '.signature-summary')).toEqual(['3 flats']);
    expect(rowTexts(detail, '.chord')[0]).toBe('I | E♭ major | E♭ G B♭');
  });
});
