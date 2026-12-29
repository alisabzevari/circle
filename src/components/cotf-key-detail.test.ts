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

function normalize(text: string | null | undefined): string {
  return (text ?? '').replace(/\s+/g, ' ').trim();
}

function texts(detail: Detail, selector: string): string[] {
  return [...detail.renderRoot.querySelectorAll(selector)].map((node) =>
    normalize(node.textContent),
  );
}

function chordRows(detail: Detail): string[] {
  return [...detail.renderRoot.querySelectorAll('.chord')].map((row) =>
    ['.roman', '.chord-name', '.chord-notes']
      .map((selector) => normalize(row.querySelector(selector)?.textContent))
      .join(' | '),
  );
}

function chordAt(detail: Detail, index: number): Element {
  return detail.renderRoot.querySelectorAll('.chord')[index]!;
}

describe('cotf-key-detail', () => {
  it('shows the signature, scale, diatonic chords and all three chord visuals for C major', async () => {
    const detail = await mountDetail();

    expect(normalize(detail.renderRoot.querySelector('.title')?.textContent)).toBe('C major');
    expect(normalize(detail.renderRoot.querySelector('.relative-chip')?.textContent)).toBe(
      'relative A minor',
    );
    expect(texts(detail, '.signature-summary')).toEqual(['No sharps or flats']);
    expect(texts(detail, '.chip')).toEqual([]);
    expect(texts(detail, '.note-name')).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
    expect(texts(detail, '.note-degree')).toEqual(['1', '2', '3', '4', '5', '6', '7']);
    expect(texts(detail, '.roman')).toEqual(['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']);
    expect(chordRows(detail)).toEqual([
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

    // Key signature staff: five lines and a treble clef, with no accidentals in C major.
    const signatureStaff = detail.renderRoot.querySelector('.signature-staff')!;
    expect(signatureStaff.getAttribute('role')).toBe('img');
    expect(signatureStaff.getAttribute('aria-label')).toBe(
      'Key signature on a treble staff: no sharps or flats',
    );
    expect(signatureStaff.querySelectorAll('.staff-line')).toHaveLength(5);
    expect(signatureStaff.querySelector('.staff-clef')?.textContent).toBe('𝄞');
    expect(signatureStaff.querySelectorAll('.staff-accidental')).toHaveLength(0);

    // Every chord has staff notation, a guitar diagram and a piano keyboard.
    expect(detail.renderRoot.querySelectorAll('.chord-staff')).toHaveLength(7);
    expect(detail.renderRoot.querySelectorAll('.guitar-svg')).toHaveLength(7);
    expect(detail.renderRoot.querySelectorAll('.piano-svg')).toHaveLength(7);
    for (const chord of detail.renderRoot.querySelectorAll('.chord')) {
      expect(chord.querySelectorAll('.staff-notehead')).toHaveLength(3);
      expect(chord.querySelectorAll('.piano-key')).toHaveLength(25);
      expect(chord.querySelectorAll('.piano-key.active')).toHaveLength(3);
      expect(chord.querySelectorAll('.piano-key.root')).toHaveLength(1);
      expect(chord.querySelectorAll('figcaption')).toHaveLength(3);
      expect(chord.querySelector('.piano-svg')?.getAttribute('viewBox')).toBe('0 0 240 54');
    }

    const tonic = chordAt(detail, 0);
    expect(tonic.querySelector('.chord-staff .staff-clef')?.textContent).toBe('𝄞');
    expect(tonic.querySelector('.chord-staff .staff-accidental')).toBeNull();
    expect(tonic.querySelector('.chord-staff .staff-ledger')).not.toBeNull();
    expect(tonic.querySelectorAll('.chord-staff .staff-notehead')).toHaveLength(3);
    expect(tonic.querySelectorAll('.guitar-dot')).toHaveLength(3);
    expect(tonic.querySelectorAll('.guitar-dot.root')).toHaveLength(2);
    expect(tonic.querySelectorAll('.guitar-open')).toHaveLength(2);
    expect(tonic.querySelectorAll('.guitar-muted')).toHaveLength(1);
    const activePianoKeys = [...tonic.querySelectorAll('.piano-key.active')];
    expect(activePianoKeys.map((key) => key.classList.contains('root'))).toEqual([
      true,
      false,
      false,
    ]);
    expect(activePianoKeys.every((key) => key.classList.contains('white'))).toBe(true);
    expect(tonic.querySelector('.chord-staff')?.getAttribute('aria-label')).toBe(
      'Notation for C major: C, E, G',
    );
  });

  it('renders D major with correctly spelled accidentals and notation', async () => {
    const detail = await mountDetail({ state: { selectedKey: 'D' } });

    expect(normalize(detail.renderRoot.querySelector('.title')?.textContent)).toBe('D major');
    expect(texts(detail, '.signature-summary')).toEqual(['2 sharps']);
    expect(texts(detail, '.chip')).toEqual(['F♯', 'C♯']);
    expect(texts(detail, '.note-name')).toEqual(['D', 'E', 'F♯', 'G', 'A', 'B', 'C♯']);
    expect(chordRows(detail)).toEqual([
      'I | D major | D F♯ A',
      'ii | E minor | E G B',
      'iii | F♯ minor | F♯ A C♯',
      'IV | G major | G B D',
      'V | A major | A C♯ E',
      'vi | B minor | B D F♯',
      'vii° | C♯ diminished | C♯ E G',
    ]);
    expect(chordAt(detail, 0).classList.contains('quality-major')).toBe(true);
    expect(detail.renderRoot.querySelectorAll('.chord.quality-minor')).toHaveLength(3);
    expect(detail.renderRoot.querySelectorAll('.chord.quality-diminished')).toHaveLength(1);
    // Accidentals are wrapped so they use the music font.
    expect(detail.renderRoot.querySelector('.chip .acc')?.textContent).toBe('♯');

    // Key signature notation mirrors the two sharps and their standard positions.
    const signatureStaff = detail.renderRoot.querySelector('.signature-staff')!;
    expect(signatureStaff.getAttribute('aria-label')).toBe(
      'Key signature on a treble staff: 2 sharps (F♯, C♯)',
    );
    const signatureMarks = [...signatureStaff.querySelectorAll('.staff-accidental')];
    expect(signatureMarks.map((mark) => mark.textContent)).toEqual(['♯', '♯']);
    expect(signatureMarks.map((mark) => mark.getAttribute('class'))).toEqual([
      'staff-accidental sharp',
      'staff-accidental sharp',
    ]);
    expect(signatureMarks.map((mark) => mark.getAttribute('y'))).toEqual(['22.6', '31.6']);

    // D major chord on the staff: D4, F♯4, A4 with an accidental on F♯ only.
    const tonic = chordAt(detail, 0);
    const chordAccidentals = [...tonic.querySelectorAll('.chord-staff .staff-accidental')];
    expect(chordAccidentals.map((mark) => mark.textContent)).toEqual(['♯']);
    expect(tonic.querySelectorAll('.chord-staff .staff-ledger')).toHaveLength(0);
    // Open D string is the root; the two bass strings are muted.
    expect(tonic.querySelectorAll('.guitar-dot')).toHaveLength(3);
    expect(tonic.querySelectorAll('.guitar-dot.root')).toHaveLength(1);
    expect(tonic.querySelectorAll('.guitar-open')).toHaveLength(1);
    expect(tonic.querySelector('.guitar-open.root')).not.toBeNull();
    expect(tonic.querySelectorAll('.guitar-muted')).toHaveLength(2);
    expect(tonic.querySelectorAll('.piano-key.active')).toHaveLength(3);
    expect(tonic.querySelectorAll('.piano-key.root')).toHaveLength(1);
    expect(tonic.querySelector('.piano-svg')?.getAttribute('viewBox')).toBe('0 0 240 54');
  });

  it('offers the enharmonic toggle only on slot 6 and switches spelling everywhere', async () => {
    const detail = await mountDetail({ state: { selectedKey: 'F#' } });

    const group = detail.renderRoot.querySelector('.spelling')!;
    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-label')).toBe('Enharmonic spelling');
    const buttons = (): HTMLButtonElement[] => [
      ...detail.renderRoot.querySelectorAll<HTMLButtonElement>('.spelling-option'),
    ];
    expect(buttons().map((button) => normalize(button.textContent))).toEqual([
      'F♯ major',
      'G♭ major',
    ]);
    expect(buttons()[0]!.getAttribute('aria-pressed')).toBe('true');
    expect(buttons()[1]!.getAttribute('aria-pressed')).toBe('false');
    expect(texts(detail, '.chip')).toEqual(['F♯', 'C♯', 'G♯', 'D♯', 'A♯', 'E♯']);
    expect(chordRows(detail)[6]).toBe('vii° | E♯ diminished | E♯ G♯ B');
    expect(
      [...detail.renderRoot.querySelectorAll('.signature-staff .staff-accidental')].map(
        (mark) => mark.textContent,
      ),
    ).toEqual(['♯', '♯', '♯', '♯', '♯', '♯']);

    buttons()[1]!.click();
    await settle(detail);

    expect(mounted!.store.getState().selectedKey).toBe('Gb');
    expect(normalize(detail.renderRoot.querySelector('.title')?.textContent)).toBe('G♭ major');
    expect(normalize(detail.renderRoot.querySelector('.relative-chip')?.textContent)).toBe(
      'relative E♭ minor',
    );
    expect(buttons()[0]!.getAttribute('aria-pressed')).toBe('false');
    expect(buttons()[1]!.getAttribute('aria-pressed')).toBe('true');
    expect(texts(detail, '.signature-summary')).toEqual(['6 flats']);
    expect(texts(detail, '.chip')).toEqual(['B♭', 'E♭', 'A♭', 'D♭', 'G♭', 'C♭']);
    expect(texts(detail, '.note-name')).toEqual(['G♭', 'A♭', 'B♭', 'C♭', 'D♭', 'E♭', 'F']);
    expect(chordRows(detail)[6]).toBe('vii° | F diminished | F A♭ C♭');

    const flatMarks = [...detail.renderRoot.querySelectorAll('.signature-staff .staff-accidental')];
    expect(flatMarks).toHaveLength(6);
    expect(flatMarks.every((mark) => mark.classList.contains('flat'))).toBe(true);
    expect(flatMarks.map((mark) => mark.textContent)).toEqual(['♭', '♭', '♭', '♭', '♭', '♭']);

    // C♭ major (IV) sits on a ledger line with three flat accidentals on the staff.
    const cFlatMajor = chordAt(detail, 3);
    expect(normalize(cFlatMajor.querySelector('.chord-name')?.textContent)).toBe('C♭ major');
    expect(cFlatMajor.querySelectorAll('.chord-staff .staff-ledger')).toHaveLength(1);
    expect(
      [...cFlatMajor.querySelectorAll('.chord-staff .staff-accidental')].map((mark) =>
        normalize(mark.textContent),
      ),
    ).toEqual(['♭', '♭', '♭']);
    expect(cFlatMajor.querySelectorAll('.piano-key.active').length).toBe(3);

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

  it('shows the relative natural minor scale, signature and chords in minor mode', async () => {
    const detail = await mountDetail({ state: { mode: 'minor' } });

    expect(normalize(detail.renderRoot.querySelector('.title')?.textContent)).toBe('A minor');
    expect(normalize(detail.renderRoot.querySelector('.relative-chip')?.textContent)).toBe(
      'relative C major',
    );
    expect(texts(detail, '.signature-summary')).toEqual(['No sharps or flats']);
    expect(texts(detail, '.note-name')).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G']);
    expect(texts(detail, '.roman')).toEqual(['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII']);
    expect(chordRows(detail)).toEqual([
      'i | A minor | A C E',
      'ii° | B diminished | B D F',
      'III | C major | C E G',
      'iv | D minor | D F A',
      'v | E minor | E G B',
      'VI | F major | F A C',
      'VII | G major | G B D',
    ]);
    expect(detail.renderRoot.querySelector('.signature-staff')?.getAttribute('aria-label')).toBe(
      'Key signature on a treble staff: no sharps or flats',
    );
  });

  it('updates the detail panel when switching major and minor modes', async () => {
    const detail = await mountDetail({ state: { selectedKey: 'D' } });

    mounted!.store.setMode('minor');
    await settle(detail);
    expect(normalize(detail.renderRoot.querySelector('.title')?.textContent)).toBe('B minor');
    expect(normalize(detail.renderRoot.querySelector('.relative-chip')?.textContent)).toBe(
      'relative D major',
    );
    expect(texts(detail, '.signature-summary')).toEqual(['2 sharps']);
    expect(texts(detail, '.chip')).toEqual(['F♯', 'C♯']);
    expect(texts(detail, '.note-name')).toEqual(['B', 'C♯', 'D', 'E', 'F♯', 'G', 'A']);
    expect(chordRows(detail)[0]).toBe('i | B minor | B D F♯');

    mounted!.store.setMode('major');
    await settle(detail);
    expect(normalize(detail.renderRoot.querySelector('.title')?.textContent)).toBe('D major');
    expect(texts(detail, '.note-name')).toEqual(['D', 'E', 'F♯', 'G', 'A', 'B', 'C♯']);
  });

  it('offers the enharmonic spelling of the relative minor in minor mode', async () => {
    const detail = await mountDetail({ state: { selectedKey: 'F#', mode: 'minor' } });

    expect(normalize(detail.renderRoot.querySelector('.title')?.textContent)).toBe('D♯ minor');
    expect(normalize(detail.renderRoot.querySelector('.relative-chip')?.textContent)).toBe(
      'relative F♯ major',
    );
    const buttons = (): HTMLButtonElement[] => [
      ...detail.renderRoot.querySelectorAll<HTMLButtonElement>('.spelling-option'),
    ];
    expect(buttons().map((button) => normalize(button.textContent))).toEqual([
      'D♯ minor',
      'E♭ minor',
    ]);
    expect(buttons()[0]!.getAttribute('aria-pressed')).toBe('true');
    expect(buttons()[1]!.getAttribute('aria-pressed')).toBe('false');
    expect(texts(detail, '.note-name')).toEqual(['D♯', 'E♯', 'F♯', 'G♯', 'A♯', 'B', 'C♯']);

    buttons()[1]!.click();
    await settle(detail);

    expect(mounted!.store.getState()).toMatchObject({ selectedKey: 'Gb', mode: 'minor' });
    expect(normalize(detail.renderRoot.querySelector('.title')?.textContent)).toBe('E♭ minor');
    expect(normalize(detail.renderRoot.querySelector('.relative-chip')?.textContent)).toBe(
      'relative G♭ major',
    );
    expect(buttons()[0]!.getAttribute('aria-pressed')).toBe('false');
    expect(buttons()[1]!.getAttribute('aria-pressed')).toBe('true');
    expect(texts(detail, '.signature-summary')).toEqual(['6 flats']);
    expect(texts(detail, '.note-name')).toEqual(['E♭', 'F', 'G♭', 'A♭', 'B♭', 'C♭', 'D♭']);
    expect(chordRows(detail)[0]).toBe('i | E♭ minor | E♭ G♭ B♭');
  });

  it('hides the enharmonic toggle for other keys and labels higher-fret guitar shapes', async () => {
    const detail = await mountDetail({ state: { selectedKey: 'Eb' } });
    expect(detail.renderRoot.querySelector('.spelling')).toBeNull();
    expect(texts(detail, '.signature-summary')).toEqual(['3 flats']);
    expect(chordRows(detail)[0]).toBe('I | E♭ major | E♭ G B♭');

    const signatureMarks = [
      ...detail.renderRoot.querySelectorAll('.signature-staff .staff-accidental'),
    ];
    expect(signatureMarks.map((mark) => mark.textContent)).toEqual(['♭', '♭', '♭']);
    expect(signatureMarks.every((mark) => mark.classList.contains('flat'))).toBe(true);

    // A♭ major (IV) is the 466544 barre shape, so the diagram is anchored at fret 4.
    const aFlatMajor = chordAt(detail, 3);
    expect(normalize(aFlatMajor.querySelector('.chord-name')?.textContent)).toBe('A♭ major');
    expect(normalize(aFlatMajor.querySelector('.guitar-fret-label')?.textContent)).toBe('4fr');
    const dots = [...aFlatMajor.querySelectorAll('.guitar-dot')];
    expect(dots).toHaveLength(6);
    expect(dots.filter((dot) => dot.classList.contains('root'))).toHaveLength(3);
    expect(dots.map((dot) => dot.getAttribute('cy'))).toEqual([
      '23.75',
      '46.75',
      '46.75',
      '35.25',
      '23.75',
      '23.75',
    ]);
  });

  it('separates the scale and chords into accessible tabs and keeps the active tab', async () => {
    const detail = await mountDetail();
    const tablist = detail.renderRoot.querySelector('[role="tablist"]')!;
    expect(tablist.getAttribute('aria-label')).toBe('Key details');

    const tabs = (): HTMLButtonElement[] => [
      ...detail.renderRoot.querySelectorAll<HTMLButtonElement>('[role="tab"]'),
    ];
    const scalePanel = detail.renderRoot.querySelector<HTMLElement>('#panel-scale')!;
    const chordsPanel = detail.renderRoot.querySelector<HTMLElement>('#panel-chords')!;

    expect(tabs().map((tab) => normalize(tab.textContent))).toEqual(['Scale', 'Chords']);
    expect(tabs()[0]!.id).toBe('tab-scale');
    expect(tabs()[0]!.getAttribute('aria-controls')).toBe('panel-scale');
    expect(tabs()[0]!.getAttribute('aria-selected')).toBe('true');
    expect(tabs()[0]!.tabIndex).toBe(0);
    expect(tabs()[1]!.getAttribute('aria-selected')).toBe('false');
    expect(tabs()[1]!.tabIndex).toBe(-1);
    expect(scalePanel.getAttribute('role')).toBe('tabpanel');
    expect(scalePanel.getAttribute('aria-labelledby')).toBe('tab-scale');
    expect(scalePanel.tabIndex).toBe(0);
    expect(scalePanel.hidden).toBe(false);
    expect(chordsPanel.hidden).toBe(true);
    expect(chordsPanel.getAttribute('aria-labelledby')).toBe('tab-chords');

    tabs()[1]!.click();
    await settle(detail);
    expect(tabs()[0]!.getAttribute('aria-selected')).toBe('false');
    expect(tabs()[0]!.tabIndex).toBe(-1);
    expect(tabs()[1]!.getAttribute('aria-selected')).toBe('true');
    expect(tabs()[1]!.tabIndex).toBe(0);
    expect(scalePanel.hidden).toBe(true);
    expect(chordsPanel.hidden).toBe(false);

    // Changing key or mode keeps the user on the chords tab.
    mounted!.store.setMode('minor');
    await settle(detail);
    expect(chordsPanel.hidden).toBe(false);
    expect(texts(detail, '.roman')[0]).toBe('i');

    // Clicking the active tab again is a no-op.
    const notify = vi.fn();
    mounted!.store.subscribe(notify);
    tabs()[1]!.click();
    await settle(detail);
    expect(notify).not.toHaveBeenCalled();
  });

  it('supports arrow, Home and End keyboard navigation between tabs', async () => {
    const detail = await mountDetail();
    const tabs = (): HTMLButtonElement[] => [
      ...detail.renderRoot.querySelectorAll<HTMLButtonElement>('[role="tab"]'),
    ];

    tabs()[0]!.focus();
    tabs()[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await settle(detail);
    expect(tabs()[1]!.getAttribute('aria-selected')).toBe('true');
    expect(detail.renderRoot.activeElement).toBe(tabs()[1]);

    tabs()[1]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    await settle(detail);
    expect(tabs()[0]!.getAttribute('aria-selected')).toBe('true');
    expect(detail.renderRoot.activeElement).toBe(tabs()[0]);

    tabs()[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    await settle(detail);
    expect(tabs()[1]!.getAttribute('aria-selected')).toBe('true');
    expect(detail.renderRoot.activeElement).toBe(tabs()[1]);

    tabs()[1]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    await settle(detail);
    expect(tabs()[0]!.getAttribute('aria-selected')).toBe('true');
    expect(detail.renderRoot.activeElement).toBe(tabs()[0]);

    // Unrelated keys do not change tabs.
    tabs()[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    await settle(detail);
    expect(tabs()[0]!.getAttribute('aria-selected')).toBe('true');
    expect(tabs()[1]!.getAttribute('aria-selected')).toBe('false');
  });

  it('shows scale intervals, degree names and piano fingering for C major', async () => {
    const detail = await mountDetail();

    expect(texts(detail, '.interval')).toEqual(['W', 'W', 'H', 'W', 'W', 'W', 'H']);
    expect(
      [...detail.renderRoot.querySelectorAll('.interval')].map((item) =>
        item.getAttribute('aria-label'),
      ),
    ).toEqual([
      'Whole step',
      'Whole step',
      'Half step',
      'Whole step',
      'Whole step',
      'Whole step',
      'Half step',
    ]);
    expect(texts(detail, '.interval-legend')).toEqual(['W whole · H half']);
    expect(texts(detail, '.degree-names')).toEqual([
      'Tonic · Supertonic · Mediant · Subdominant · Dominant · Submediant · Leading tone',
    ]);

    const scalePiano = detail.renderRoot.querySelector('.scale-piano-svg')!;
    expect(scalePiano.getAttribute('role')).toBe('img');
    expect(scalePiano.getAttribute('viewBox')).toBe('0 0 224 100');
    expect(scalePiano.getAttribute('aria-label')).toBe(
      'Piano keyboard from C to B for the C major scale with fingerings. Right hand: C with fingers 1 and 5, D with finger 2, E with finger 3, F with finger 1, G with finger 2, A with finger 3, B with finger 4. Left hand: C with fingers 5 and 1, D with finger 4, E with finger 3, F with finger 2, G with finger 1, A with finger 3, B with finger 2.',
    );
    expect(scalePiano.querySelectorAll('.piano-key')).toHaveLength(12);
    expect(scalePiano.querySelectorAll('.piano-key.white')).toHaveLength(7);
    expect(scalePiano.querySelectorAll('.piano-key.black')).toHaveLength(5);
    expect(scalePiano.querySelectorAll('.piano-key.active')).toHaveLength(7);
    expect(scalePiano.querySelectorAll('.piano-key.root')).toHaveLength(1);
    expect(scalePiano.querySelectorAll('.scale-finger-marker.right-hand')).toHaveLength(7);
    expect(scalePiano.querySelectorAll('.scale-finger-marker.left-hand')).toHaveLength(7);
    expect(
      [...scalePiano.querySelectorAll('.scale-finger-marker.right-hand .scale-finger-number')].map(
        (node) => node.textContent,
      ),
    ).toEqual(['1·5', '2', '3', '1', '2', '3', '4']);
    expect(
      [...scalePiano.querySelectorAll('.scale-finger-marker.left-hand .scale-finger-number')].map(
        (node) => node.textContent,
      ),
    ).toEqual(['5·1', '4', '3', '2', '1', '3', '2']);
    expect(
      scalePiano.querySelectorAll('.scale-finger-marker.right-hand .scale-finger-badge'),
    ).toHaveLength(7);
    expect(
      scalePiano.querySelectorAll('.scale-finger-marker.left-hand .scale-finger-badge'),
    ).toHaveLength(7);

    const rightRow = detail.renderRoot.querySelector('.fingering-row.right-hand')!;
    const leftRow = detail.renderRoot.querySelector('.fingering-row.left-hand')!;
    expect(rightRow.getAttribute('role')).toBe('group');
    expect(rightRow.getAttribute('aria-label')).toBe('Right hand fingering');
    expect(leftRow.getAttribute('aria-label')).toBe('Left hand fingering');
    expect(texts(detail, '.fingering-row.right-hand .finger-note')).toEqual([
      'C',
      'D',
      'E',
      'F',
      'G',
      'A',
      'B',
      'C',
    ]);
    expect(texts(detail, '.fingering-row.right-hand .finger-value')).toEqual([
      '1',
      '2',
      '3',
      '1',
      '2',
      '3',
      '4',
      '5',
    ]);
    expect(texts(detail, '.fingering-row.left-hand .finger-value')).toEqual([
      '5',
      '4',
      '3',
      '2',
      '1',
      '3',
      '2',
      '1',
    ]);
    expect(
      [...rightRow.querySelectorAll('.finger-cell')].map((cell) => cell.getAttribute('aria-label')),
    ).toEqual([
      'C, finger 1',
      'D, finger 2',
      'E, finger 3',
      'F, finger 1',
      'G, finger 2',
      'A, finger 3',
      'B, finger 4',
      'C octave, finger 5',
    ]);
    expect(detail.renderRoot.querySelector('.scale-piano-figure figcaption')).toBeNull();
    expect(detail.renderRoot.querySelector('.fingering-legend')).toBeNull();
    expect(detail.renderRoot.textContent).not.toContain('thumb');
    expect(detail.renderRoot.textContent).not.toContain('Reverse the numbers');
  });

  it('updates scale intervals, degree names and fingerings for sharp and minor keys', async () => {
    const detail = await mountDetail({ state: { selectedKey: 'F#' } });

    expect(texts(detail, '.interval')).toEqual(['W', 'W', 'H', 'W', 'W', 'W', 'H']);
    expect(
      [...detail.renderRoot.querySelectorAll('.scale-piano-svg .piano-key.active')].length,
    ).toBe(7);
    expect(detail.renderRoot.querySelector('.scale-piano-svg')?.getAttribute('viewBox')).toBe(
      '0 0 224 100',
    );
    expect(
      [
        ...detail.renderRoot.querySelectorAll(
          '.scale-piano-svg .scale-finger-marker.right-hand .scale-finger-number',
        ),
      ].map((node) => node.textContent),
    ).toEqual(['2·2', '3', '4', '1', '2', '3', '1']);
    expect(
      [
        ...detail.renderRoot.querySelectorAll(
          '.scale-piano-svg .scale-finger-marker.left-hand .scale-finger-number',
        ),
      ].map((node) => node.textContent),
    ).toEqual(['4·4', '3', '2', '1', '3', '2', '1']);
    expect(texts(detail, '.fingering-row.right-hand .finger-value')).toEqual([
      '2',
      '3',
      '4',
      '1',
      '2',
      '3',
      '1',
      '2',
    ]);
    expect(texts(detail, '.fingering-row.left-hand .finger-value')).toEqual([
      '4',
      '3',
      '2',
      '1',
      '3',
      '2',
      '1',
      '4',
    ]);
    expect(texts(detail, '.fingering-row.right-hand .finger-note')).toEqual([
      'F♯',
      'G♯',
      'A♯',
      'B',
      'C♯',
      'D♯',
      'E♯',
      'F♯',
    ]);

    mounted!.store.setMode('minor');
    await settle(detail);
    expect(normalize(detail.renderRoot.querySelector('.title')?.textContent)).toBe('D♯ minor');
    expect(texts(detail, '.interval')).toEqual(['W', 'H', 'W', 'W', 'H', 'W', 'W']);
    expect(texts(detail, '.degree-names')[0]).toContain('Subtonic');
    expect(texts(detail, '.fingering-row.right-hand .finger-value')).toEqual([
      '3',
      '1',
      '2',
      '3',
      '4',
      '1',
      '2',
      '3',
    ]);
    expect(texts(detail, '.fingering-row.left-hand .finger-value')).toEqual([
      '2',
      '1',
      '4',
      '3',
      '2',
      '1',
      '3',
      '2',
    ]);

    // G♯ minor (relative to B major) uses the alternative natural-minor left hand.
    mounted!.store.selectKey('B');
    await settle(detail);
    expect(normalize(detail.renderRoot.querySelector('.title')?.textContent)).toBe('G♯ minor');
    expect(texts(detail, '.fingering-row.right-hand .finger-value')).toEqual([
      '3',
      '4',
      '1',
      '2',
      '3',
      '1',
      '2',
      '3',
    ]);
    expect(texts(detail, '.fingering-row.left-hand .finger-value')).toEqual([
      '3',
      '2',
      '1',
      '3',
      '2',
      '1',
      '4',
      '3',
    ]);
  });
});
