import { afterEach, describe, expect, it, vi } from 'vitest';
import { html } from 'lit';
import { mountWithStore, settle, type Mounted } from '../test-utils/store-provider';
import './cotf-wheel';

const SVG_NS = 'http://www.w3.org/2000/svg';

let mounted: Mounted | undefined;

afterEach(() => {
  mounted?.cleanup();
  mounted = undefined;
});

async function mountWheel(state: Parameters<typeof mountWithStore>[1] = {}) {
  mounted = await mountWithStore(html`<cotf-wheel></cotf-wheel>`, state);
  const wheel = mounted.element as HTMLElement & {
    renderRoot: ShadowRoot;
    updateComplete: Promise<boolean>;
  };
  return wheel;
}

function segments(wheel: { renderRoot: ShadowRoot }): SVGGElement[] {
  return [...wheel.renderRoot.querySelectorAll<SVGGElement>('g.major')];
}

function labels(wheel: { renderRoot: ShadowRoot }, selector: string): string[] {
  return [...wheel.renderRoot.querySelectorAll(selector)].map(
    (node) => node.textContent?.trim() ?? '',
  );
}

describe('cotf-wheel', () => {
  it('draws twelve SVG major-key buttons and twelve minor-key labels', async () => {
    const wheel = await mountWheel();

    const svg = wheel.renderRoot.querySelector('svg')!;
    expect(svg.namespaceURI).toBe(SVG_NS);
    expect(svg.getAttribute('role')).toBe('group');
    expect(svg.getAttribute('aria-label')).toBe('Circle of fifths');

    const all = segments(wheel);
    expect(all).toHaveLength(12);
    for (const segment of all) {
      expect(segment.namespaceURI).toBe(SVG_NS);
      expect(segment.getAttribute('role')).toBe('button');
      expect(segment.querySelector('path.wedge')).not.toBeNull();
    }

    expect(all.map((segment) => segment.getAttribute('aria-label'))).toEqual([
      'C major, no sharps or flats, relative A minor',
      'G major, 1 sharp, relative E minor',
      'D major, 2 sharps, relative B minor',
      'A major, 3 sharps, relative F♯ minor',
      'E major, 4 sharps, relative C♯ minor',
      'B major, 5 sharps, relative G♯ minor',
      'F♯ major, 6 sharps, relative D♯ minor',
      'D♭ major, 5 flats, relative B♭ minor',
      'A♭ major, 4 flats, relative F minor',
      'E♭ major, 3 flats, relative C minor',
      'B♭ major, 2 flats, relative G minor',
      'F major, 1 flat, relative D minor',
    ]);

    expect(labels(wheel, '.major-label')).toEqual([
      'C',
      'G',
      'D',
      'A',
      'E',
      'B',
      'F♯',
      'D♭',
      'A♭',
      'E♭',
      'B♭',
      'F',
    ]);
    expect(labels(wheel, '.minor-label')).toEqual([
      'Am',
      'Em',
      'Bm',
      'F♯m',
      'C♯m',
      'G♯m',
      'D♯m',
      'B♭m',
      'Fm',
      'Cm',
      'Gm',
      'Dm',
    ]);
    expect(wheel.renderRoot.querySelector('.minor-ring')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('marks only the selected segment as pressed and puts it in the tab order', async () => {
    const wheel = await mountWheel();
    const [c, g] = segments(wheel);
    expect(c!.getAttribute('aria-pressed')).toBe('true');
    expect(c!.getAttribute('tabindex')).toBe('0');
    expect(g!.getAttribute('aria-pressed')).toBe('false');
    expect(g!.getAttribute('tabindex')).toBe('-1');

    const hub = wheel.renderRoot.querySelector('.hub')!;
    expect(hub.classList.contains('side-none')).toBe(true);
    expect(wheel.renderRoot.querySelector('.hub-tonic')?.textContent?.trim()).toBe('C');
    expect(wheel.renderRoot.querySelector('.hub-relative')?.textContent?.trim()).toBe(
      'rel. A minor',
    );
  });

  it('selects a key when a segment is clicked and highlights its relative minor', async () => {
    const wheel = await mountWheel();
    const d = segments(wheel).find((segment) => segment.dataset.key === 'D')!;

    d.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
    await settle(wheel);

    expect(mounted!.store.getState().selectedKey).toBe('D');
    const updated = segments(wheel);
    expect(
      updated.find((segment) => segment.dataset.key === 'D')!.getAttribute('aria-pressed'),
    ).toBe('true');
    expect(
      updated.find((segment) => segment.dataset.key === 'C')!.getAttribute('aria-pressed'),
    ).toBe('false');
    const minors = [...wheel.renderRoot.querySelectorAll('g.minor')];
    expect(minors[2]!.classList.contains('related')).toBe(true);
    expect(minors.filter((minor) => minor.classList.contains('related'))).toHaveLength(1);
    expect(wheel.renderRoot.querySelector('.hub')!.classList.contains('side-sharp')).toBe(true);
    expect(wheel.renderRoot.querySelector('.hub-tonic')?.textContent?.trim()).toBe('D');
  });

  it('moves selection and focus with the keyboard', async () => {
    const wheel = await mountWheel();
    const activeSegment = (): string | undefined =>
      (wheel.renderRoot.activeElement as SVGGElement | null)?.dataset.key;

    const press = async (key: string) => {
      const focused = wheel.renderRoot.activeElement ?? segments(wheel)[0]!;
      focused.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true }),
      );
      await settle(wheel);
    };

    segments(wheel)[0]!.focus();
    expect(activeSegment()).toBe('C');

    await press('ArrowRight');
    expect(mounted!.store.getState().selectedKey).toBe('G');
    expect(activeSegment()).toBe('G');

    await press('ArrowDown');
    expect(mounted!.store.getState().selectedKey).toBe('D');

    await press('ArrowLeft');
    expect(mounted!.store.getState().selectedKey).toBe('G');

    await press('ArrowUp');
    expect(mounted!.store.getState().selectedKey).toBe('C');

    await press('ArrowLeft');
    expect(mounted!.store.getState().selectedKey).toBe('F');
    expect(activeSegment()).toBe('F');

    await press('ArrowRight');
    expect(mounted!.store.getState().selectedKey).toBe('C');

    await press('End');
    expect(mounted!.store.getState().selectedKey).toBe('F');

    await press('Home');
    expect(mounted!.store.getState().selectedKey).toBe('C');

    const notify = vi.fn();
    mounted!.store.subscribe(notify);
    await press('Enter');
    await press(' ');
    expect(mounted!.store.getState().selectedKey).toBe('C');
    expect(notify).not.toHaveBeenCalled();
    expect(activeSegment()).toBe('C');

    await press('x');
    expect(mounted!.store.getState().selectedKey).toBe('C');
    expect(notify).not.toHaveBeenCalled();
  });

  it('shows the flat spelling of the enharmonic slot when G♭ is selected and remembers it', async () => {
    const wheel = await mountWheel();

    const fSharp = segments(wheel).find((segment) => segment.dataset.key === 'F#')!;
    fSharp.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
    await settle(wheel);
    expect(mounted!.store.getState().selectedKey).toBe('F#');

    mounted!.store.selectKey('Gb');
    await settle(wheel);

    const gb = segments(wheel).find((segment) => segment.dataset.key === 'Gb');
    expect(gb).toBeDefined();
    expect(gb!.getAttribute('aria-label')).toBe('G♭ major, 6 flats, relative E♭ minor');
    expect(wheel.renderRoot.querySelectorAll('g.major')).toHaveLength(12);
    expect(labels(wheel, '.major-label')[6]).toBe('G♭');
    expect(labels(wheel, '.minor-label')[6]).toBe('E♭m');
    expect(wheel.renderRoot.querySelector('.hub-tonic')?.textContent?.trim()).toBe('G♭');

    // Navigate away and back: the flat spelling is remembered for slot 6.
    gb!.focus();
    for (const key of ['ArrowRight', 'ArrowLeft']) {
      (wheel.renderRoot.activeElement ?? gb!).dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true }),
      );
      await settle(wheel);
    }
    expect(mounted!.store.getState().selectedKey).toBe('Gb');
    expect(wheel.renderRoot.querySelectorAll<SVGGElement>('g.major')[7]!.dataset.key).toBe('Db');
  });

  it('honours an initial G♭ selection and renders the flat hub side', async () => {
    const wheel = await mountWheel({ state: { selectedKey: 'Gb' } });
    expect(labels(wheel, '.major-label')[6]).toBe('G♭');
    expect(
      segments(wheel)
        .find((segment) => segment.dataset.key === 'Gb')!
        .getAttribute('tabindex'),
    ).toBe('0');
    expect(wheel.renderRoot.querySelector('.hub')!.classList.contains('side-flat')).toBe(true);
  });
});
