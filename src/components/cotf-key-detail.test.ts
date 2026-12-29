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
      expect(chord.querySelectorAll('.piano-key')).toHaveLength(12);
      expect(chord.querySelectorAll('.piano-key.active')).toHaveLength(3);
      expect(chord.querySelectorAll('.piano-key.root')).toHaveLength(1);
      expect(chord.querySelectorAll('figcaption')).toHaveLength(3);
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
});
