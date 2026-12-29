import { describe, expect, it } from 'vitest';
import { KEY_IDS, majorKey, relativeMinor } from '../domain/keys';
import { formatPitch } from '../domain/pitch';
import type { Chord, ChordQuality } from '../domain/types';
import {
  FLAT_SIGNATURE_STEPS,
  GUITAR_FRET_YS,
  GUITAR_STRING_XS,
  PIANO_WIDTH,
  SCALE_PIANO_HEIGHT,
  SHARP_SIGNATURE_STEPS,
  chordStaffLayout,
  guitarDiagramLayout,
  keySignatureStaffMarks,
  pianoKeyboardLayout,
  scalePianoKeyboardLayout,
  staffStepY,
} from './notation';

const CHORD_QUALITIES: readonly ChordQuality[] = ['major', 'minor', 'diminished'];

function chordFor(keyId: Parameters<typeof majorKey>[0], degree: number): Chord {
  return majorKey(keyId).chords[degree]!;
}

describe('staff geometry', () => {
  it('maps treble staff steps to vertical positions', () => {
    expect(staffStepY(0)).toBe(44);
    expect(staffStepY(4)).toBe(32);
    expect(staffStepY(8)).toBe(20);
    expect(staffStepY(-2)).toBe(50);
    expect(SHARP_SIGNATURE_STEPS).toEqual([8, 5, 9, 6, 3, 7, 4]);
    expect(FLAT_SIGNATURE_STEPS).toEqual([4, 7, 3, 6, 2, 5, 1]);
  });

  it('lays out key-signature accidentals for no, sharp and flat signatures', () => {
    expect(keySignatureStaffMarks(majorKey('C').signature)).toEqual([]);

    const dMajor = keySignatureStaffMarks(majorKey('D').signature);
    expect(dMajor).toEqual([
      { accidental: 1, step: 8, x: 27, y: 22.6 },
      { accidental: 1, step: 5, x: 36.5, y: 31.6 },
    ]);

    const ebMajor = keySignatureStaffMarks(majorKey('Eb').signature);
    expect(ebMajor.map(({ accidental, step, x }) => ({ accidental, step, x }))).toEqual([
      { accidental: -1, step: 4, x: 27 },
      { accidental: -1, step: 7, x: 36.5 },
      { accidental: -1, step: 3, x: 46 },
    ]);
    expect(ebMajor[0]!.y).toBeCloseTo(37.6, 5);
    expect(ebMajor[1]!.y).toBeCloseTo(28.6, 5);
    expect(ebMajor[2]!.y).toBeCloseTo(40.6, 5);

    // Six-accidental signatures use the first six standard positions.
    const fSharp = keySignatureStaffMarks(majorKey('F#').signature);
    expect(fSharp.map((mark) => mark.step)).toEqual([8, 5, 9, 6, 3, 7]);
    expect(fSharp.map((mark) => mark.x)).toEqual([27, 36.5, 46, 55.5, 65, 74.5]);
    const gb = keySignatureStaffMarks(majorKey('Gb').signature);
    expect(gb.map((mark) => mark.step)).toEqual([4, 7, 3, 6, 2, 5]);
    expect(gb.every((mark) => mark.accidental === -1)).toBe(true);
  });

  it('lays out an up-stem C major triad on a ledger line', () => {
    const layout = chordStaffLayout(chordFor('C', 0));
    expect(layout.noteheads).toEqual([
      { step: -2, x: 64, y: 50 },
      { step: 0, x: 64, y: 44 },
      { step: 2, x: 64, y: 38 },
    ]);
    expect(layout.stem).toEqual({ direction: 'up', x: 68, y1: 28, y2: 50 });
    expect(layout.accidentals).toEqual([]);
    expect(layout.ledgerLines).toEqual([{ x1: 55.5, x2: 72.5, y: 50 }]);
  });

  it('lays out a down-stem sharp triad with accidentals placed right-to-left', () => {
    const fSharpMajor = chordStaffLayout(chordFor('F#', 0));
    expect(fSharpMajor.noteheads.map(({ step, y }) => ({ step, y }))).toEqual([
      { step: 1, y: 41 },
      { step: 3, y: 35 },
      { step: 5, y: 29 },
    ]);
    expect(fSharpMajor.stem).toEqual({ direction: 'up', x: 68, y1: 19, y2: 41 });
    expect(fSharpMajor.accidentals).toEqual([
      { accidental: 1, step: 1, x: 36, y: 43.6 },
      { accidental: 1, step: 3, x: 44, y: 37.6 },
      { accidental: 1, step: 5, x: 52, y: 31.6 },
    ]);
    expect(fSharpMajor.ledgerLines).toEqual([]);

    const aMajor = chordStaffLayout(chordFor('A', 0));
    expect(aMajor.noteheads.map(({ step, y }) => ({ step, y }))).toEqual([
      { step: 3, y: 35 },
      { step: 5, y: 29 },
      { step: 7, y: 23 },
    ]);
    expect(aMajor.stem).toEqual({ direction: 'down', x: 60, y1: 23, y2: 45 });
    expect(aMajor.accidentals).toEqual([{ accidental: 1, step: 5, x: 52, y: 31.6 }]);
  });

  it('centres flat accidentals below the note and handles diminished triads', () => {
    const bbMajor = chordStaffLayout(chordFor('F', 3));
    expect(bbMajor.accidentals).toEqual([{ accidental: -1, step: 4, x: 52, y: 37.6 }]);
    expect(bbMajor.stem.direction).toBe('down');

    const cSharpDim = chordStaffLayout(chordFor('D', 6));
    expect(cSharpDim.ledgerLines).toHaveLength(1);
    expect(cSharpDim.accidentals).toEqual([{ accidental: 1, step: -2, x: 52, y: 52.6 }]);
    expect(cSharpDim.stem.direction).toBe('up');
  });
});

describe('guitar chord diagrams', () => {
  it('has a valid root-position triad shape for every key, degree and quality', () => {
    const seenQualities = new Set<ChordQuality>();
    for (const keyId of KEY_IDS) {
      for (const chord of majorKey(keyId).chords) {
        seenQualities.add(chord.quality);
        const layout = guitarDiagramLayout(chord);
        const frets = layout.frets;
        const chordPitchClasses = new Set(chord.notes.map((note) => note.pitchClass));
        expect(frets).toHaveLength(6);
        expect(layout.stringXs).toEqual(GUITAR_STRING_XS);
        expect(layout.fretYs).toEqual(GUITAR_FRET_YS);

        const sounding = frets
          .map((fret, stringIndex) => ({ fret, stringIndex }))
          .filter(({ fret }) => fret >= 0);
        expect(sounding.length).toBeGreaterThanOrEqual(3);
        const soundingPitchClasses = new Set(
          sounding.map(({ fret, stringIndex }) =>
            stringIndex === 0
              ? (4 + fret) % 12
              : stringIndex === 1
                ? (9 + fret) % 12
                : stringIndex === 2
                  ? (2 + fret) % 12
                  : stringIndex === 3
                    ? (7 + fret) % 12
                    : stringIndex === 4
                      ? (11 + fret) % 12
                      : (4 + fret) % 12,
          ),
        );
        expect(soundingPitchClasses).toEqual(chordPitchClasses);
        const bass = sounding[0]!;
        const bassPitchClass = [4, 9, 2, 7, 11, 4][bass.stringIndex]! + bass.fret;
        expect(bassPitchClass % 12).toBe(chord.root.pitchClass);

        expect(layout.dots.length + layout.openStrings.length + layout.mutedStrings.length).toBe(6);
        for (const dot of layout.dots) {
          expect(dot.relativeFret).toBeGreaterThanOrEqual(1);
          expect(dot.relativeFret).toBeLessThanOrEqual(4);
          expect(dot.y).toBeCloseTo(GUITAR_FRET_YS[dot.relativeFret - 1]! + 5.75, 5);
        }
      }
    }
    expect(seenQualities).toEqual(new Set(CHORD_QUALITIES));
  });

  it('uses the familiar open C shape and marks root notes', () => {
    const layout = guitarDiagramLayout(chordFor('C', 0));
    expect(layout.frets).toEqual([-1, 3, 2, 0, 1, 0]);
    expect(layout.baseFret).toBe(1);
    expect(layout.mutedStrings.map((marker) => marker.stringIndex)).toEqual([0]);
    expect(layout.openStrings.map(({ stringIndex, root }) => ({ stringIndex, root }))).toEqual([
      { stringIndex: 3, root: false },
      { stringIndex: 5, root: false },
    ]);
    expect(layout.dots).toEqual([
      { stringIndex: 1, x: 20.5, y: 46.75, root: true, relativeFret: 3 },
      { stringIndex: 2, x: 28, y: 35.25, root: false, relativeFret: 2 },
      { stringIndex: 4, x: 43, y: 23.75, root: true, relativeFret: 1 },
    ]);
  });

  it('uses the open D shape with a root open string', () => {
    const layout = guitarDiagramLayout(chordFor('D', 0));
    expect(layout.frets).toEqual([-1, -1, 0, 2, 3, 2]);
    expect(layout.baseFret).toBe(1);
    expect(layout.mutedStrings).toHaveLength(2);
    expect(layout.openStrings).toEqual([{ stringIndex: 2, x: 28, y: 10, root: true }]);
    expect(layout.dots.map(({ root, relativeFret }) => ({ root, relativeFret }))).toEqual([
      { root: false, relativeFret: 2 },
      { root: true, relativeFret: 3 },
      { root: false, relativeFret: 2 },
    ]);
  });

  it('anchors barre shapes above the nut and computes relative frets', () => {
    const layout = guitarDiagramLayout(chordFor('Ab', 0));
    expect(layout.frets).toEqual([4, 6, 6, 5, 4, 4]);
    expect(layout.baseFret).toBe(4);
    expect(layout.openStrings).toEqual([]);
    expect(layout.mutedStrings).toEqual([]);
    expect(layout.dots.map(({ relativeFret }) => relativeFret)).toEqual([1, 3, 3, 2, 1, 1]);
    expect(layout.dots.map(({ root }) => root)).toEqual([true, false, true, false, false, true]);
    expect(layout.dots.map(({ y }) => y)).toEqual([23.75, 46.75, 46.75, 35.25, 23.75, 23.75]);
  });

  it('handles diminished triad shapes and higher base frets', () => {
    const cDim = guitarDiagramLayout(chordFor('Db', 6));
    expect(cDim.frets).toEqual([-1, 3, 4, 5, 4, -1]);
    expect(cDim.baseFret).toBe(3);
    expect(cDim.dots.map(({ relativeFret }) => relativeFret)).toEqual([1, 2, 3, 2]);
    expect(cDim.mutedStrings).toHaveLength(2);

    const dSharpDim = guitarDiagramLayout(chordFor('E', 6));
    expect(dSharpDim.frets).toEqual([-1, 6, 7, 8, 7, -1]);
    expect(dSharpDim.baseFret).toBe(6);
    expect(dSharpDim.dots.map(({ relativeFret }) => relativeFret)).toEqual([1, 2, 3, 2]);
  });
});

describe('piano keyboard diagrams', () => {
  it('lays out two octaves from C to C and highlights the three C major chord tones', () => {
    const chord = chordFor('C', 0);
    const keys = pianoKeyboardLayout(chord);
    expect(PIANO_WIDTH).toBe(240);
    expect(keys).toHaveLength(25);
    const whites = keys.filter((key) => !key.black);
    const blacks = keys.filter((key) => key.black);
    expect(whites.map((key) => key.name)).toEqual([
      'C',
      'D',
      'E',
      'F',
      'G',
      'A',
      'B',
      'C',
      'D',
      'E',
      'F',
      'G',
      'A',
      'B',
      'C',
    ]);
    expect(blacks.map((key) => key.name)).toEqual([
      'C♯',
      'D♯',
      'F♯',
      'G♯',
      'A♯',
      'C♯',
      'D♯',
      'F♯',
      'G♯',
      'A♯',
    ]);
    expect(whites.map((key) => key.x)).toEqual([
      0, 16, 32, 48, 64, 80, 96, 112, 128, 144, 160, 176, 192, 208, 224,
    ]);
    expect(whites.every((key) => key.y === 6 && key.width === 16 && key.height === 44)).toBe(true);
    expect(blacks.map((key) => key.x)).toEqual([11, 27, 59, 75, 91, 123, 139, 171, 187, 203]);
    expect(blacks.every((key) => key.y === 6 && key.width === 10 && key.height === 28)).toBe(true);
    expect(whites.filter((key) => key.active).map((key) => key.name)).toEqual(['C', 'E', 'G']);
    expect(keys.filter((key) => key.root).map((key) => key.name)).toEqual(['C']);
    expect(blacks.every((key) => !key.active && !key.root)).toBe(true);
  });

  it('keeps the fixed C-to-C keyboard and highlights only three chord tones from the root', () => {
    const dMinor = pianoKeyboardLayout(chordFor('C', 1));
    expect(dMinor).toHaveLength(25);
    expect(dMinor.filter((key) => !key.black).map((key) => key.name)).toEqual([
      'C',
      'D',
      'E',
      'F',
      'G',
      'A',
      'B',
      'C',
      'D',
      'E',
      'F',
      'G',
      'A',
      'B',
      'C',
    ]);
    expect(dMinor.filter((key) => key.active).map((key) => key.name)).toEqual(['D', 'F', 'A']);
    expect(dMinor.filter((key) => key.root).map((key) => key.name)).toEqual(['D']);
    expect(dMinor.find((key) => key.x === 0)).toMatchObject({ name: 'C', active: false });
    const dLeftmostActive = dMinor
      .filter((key) => key.active)
      .reduce((left, key) => (key.x < left.x ? key : left));
    expect(dLeftmostActive).toMatchObject({ name: 'D', x: 16, root: true });

    const fSharpMajor = pianoKeyboardLayout(chordFor('F#', 0));
    expect(fSharpMajor).toHaveLength(25);
    expect(fSharpMajor.filter((key) => !key.black)).toHaveLength(15);
    expect(fSharpMajor.filter((key) => key.black)).toHaveLength(10);
    expect(fSharpMajor.filter((key) => key.active).map((key) => key.name)).toEqual([
      'F♯',
      'A♯',
      'C♯',
    ]);
    expect(fSharpMajor.filter((key) => key.root).map((key) => key.name)).toEqual(['F♯']);
    const fSharpLeftmostActive = fSharpMajor
      .filter((key) => key.active)
      .reduce((left, key) => (key.x < left.x ? key : left));
    expect(fSharpLeftmostActive).toMatchObject({ name: 'F♯', black: true, x: 59, root: true });
    expect(fSharpMajor.filter((key) => key.active).map((key) => key.x)).toEqual([59, 91, 123]);

    const bFlatMajor = pianoKeyboardLayout(chordFor('F', 3));
    expect(bFlatMajor).toHaveLength(25);
    expect(bFlatMajor.filter((key) => key.active).map((key) => key.name)).toEqual(['D', 'F', 'A♯']);
    expect(bFlatMajor.filter((key) => key.root).map((key) => key.name)).toEqual(['A♯']);
    const bFlatLeftmostActive = bFlatMajor
      .filter((key) => key.active)
      .reduce((left, key) => (key.x < left.x ? key : left));
    expect(bFlatLeftmostActive).toMatchObject({ name: 'A♯', black: true, x: 91, root: true });
  });

  it('uses the fixed C-to-C keyboard and marks three notes for every diatonic triad', () => {
    for (const keyId of KEY_IDS) {
      for (const chord of majorKey(keyId).chords) {
        const keys = pianoKeyboardLayout(chord);
        const roots = keys.filter((key) => key.root);
        expect(keys).toHaveLength(25);
        expect(keys.filter((key) => !key.black)).toHaveLength(15);
        expect(keys.filter((key) => key.black)).toHaveLength(10);
        expect(roots).toHaveLength(1);
        expect(keys.filter((key) => key.active)).toHaveLength(3);
        const leftmostActive = keys
          .filter((key) => key.active)
          .reduce((left, key) => (key.x < left.x ? key : left));
        expect(leftmostActive).toBe(roots[0]!);
        expect(leftmostActive.root).toBe(true);
        expect(leftmostActive.pitchClass).toBe(chord.root.pitchClass);
        expect(leftmostActive.x).toBeLessThanOrEqual(96);
        expect(
          keys
            .filter((key) => key.active)
            .every((key) => key === leftmostActive || key.x > leftmostActive.x),
        ).toBe(true);
        expect(
          keys
            .filter((key) => key.active)
            .map((key) => key.pitchClass)
            .sort((a, b) => a - b),
        ).toEqual(chord.notes.map((note) => note.pitchClass).sort((a, b) => a - b));
      }
    }
  });
});

describe('scale piano keyboard and fingering layout', () => {
  it('lays out a fixed C-to-B keyboard with grouped start and octave fingers on the tonic', () => {
    const layout = scalePianoKeyboardLayout(majorKey('C'));
    expect(layout.width).toBe(224);
    expect(layout.height).toBe(SCALE_PIANO_HEIGHT);
    expect(layout.keys).toHaveLength(12);
    const whites = layout.keys.filter((key) => !key.black);
    const blacks = layout.keys.filter((key) => key.black);
    expect(whites.map((key) => key.pitchClass)).toEqual([0, 2, 4, 5, 7, 9, 11]);
    expect(whites.map((key) => key.x)).toEqual([0, 32, 64, 96, 128, 160, 192]);
    expect(whites.every((key) => key.y === 26 && key.width === 32 && key.height === 48)).toBe(true);
    expect(blacks.map((key) => key.pitchClass)).toEqual([1, 3, 6, 8, 10]);
    expect(blacks.map((key) => key.x)).toEqual([22, 54, 118, 150, 182]);
    expect(blacks.every((key) => key.y === 26 && key.width === 20 && key.height === 30)).toBe(true);
    expect(layout.keys.filter((key) => key.active).map((key) => key.pitchClass)).toEqual([
      0, 2, 4, 5, 7, 9, 11,
    ]);
    expect(layout.keys.filter((key) => key.root).map((key) => key.pitchClass)).toEqual([0]);

    expect(layout.rightHand).toHaveLength(7);
    expect(layout.rightHand.map((marker) => marker.x)).toEqual([16, 48, 80, 112, 144, 176, 208]);
    expect(layout.rightHand.map((marker) => marker.fingers)).toEqual([
      [1, 5],
      [2],
      [3],
      [1],
      [2],
      [3],
      [4],
    ]);
    expect(layout.rightHand.map((marker) => formatPitch(marker.pitch))).toEqual([
      'C',
      'D',
      'E',
      'F',
      'G',
      'A',
      'B',
    ]);
    expect(layout.rightHand.every((marker) => marker.y === 13 && !marker.black)).toBe(true);
    expect(layout.leftHand.map((marker) => marker.fingers)).toEqual([
      [5, 1],
      [4],
      [3],
      [2],
      [1],
      [3],
      [2],
    ]);
    expect(layout.leftHand.every((marker) => marker.y === 87)).toBe(true);
  });

  it('keeps the same keyboard range for black-key tonics and mirrors enharmonic geometry', () => {
    const fSharpMajor = scalePianoKeyboardLayout(majorKey('F#'));
    expect(fSharpMajor.width).toBe(224);
    expect(fSharpMajor.keys).toHaveLength(12);
    expect(
      fSharpMajor.keys
        .filter((key) => key.active)
        .map((key) => key.pitchClass)
        .sort((a, b) => a - b),
    ).toEqual([1, 3, 5, 6, 8, 10, 11]);
    expect(fSharpMajor.keys.filter((key) => key.root).map((key) => key.pitchClass)).toEqual([6]);
    expect(fSharpMajor.rightHand.map((marker) => marker.x)).toEqual([
      128, 160, 192, 208, 32, 64, 112,
    ]);
    expect(fSharpMajor.rightHand.map((marker) => marker.fingers)).toEqual([
      [2, 2],
      [3],
      [4],
      [1],
      [2],
      [3],
      [1],
    ]);
    expect(fSharpMajor.rightHand.map((marker) => marker.black)).toEqual([
      true,
      true,
      true,
      false,
      true,
      true,
      false,
    ]);
    expect(fSharpMajor.rightHand.map((marker) => formatPitch(marker.pitch))).toEqual([
      'F♯',
      'G♯',
      'A♯',
      'B',
      'C♯',
      'D♯',
      'E♯',
    ]);

    const gFlatMajor = scalePianoKeyboardLayout(majorKey('Gb'));
    expect(gFlatMajor.keys.map((key) => key.x)).toEqual(fSharpMajor.keys.map((key) => key.x));
    expect(gFlatMajor.rightHand.map((marker) => marker.x)).toEqual(
      fSharpMajor.rightHand.map((marker) => marker.x),
    );
    expect(gFlatMajor.rightHand.map((marker) => formatPitch(marker.pitch))).toEqual([
      'G♭',
      'A♭',
      'B♭',
      'C♭',
      'D♭',
      'E♭',
      'F',
    ]);
  });

  it('uses minor fingerings and supports every key mode', () => {
    const aMinor = scalePianoKeyboardLayout(relativeMinor('C'));
    expect(aMinor.rightHand.map((marker) => marker.fingers)).toEqual([
      [1, 5],
      [2],
      [3],
      [1],
      [2],
      [3],
      [4],
    ]);
    expect(aMinor.leftHand.map((marker) => marker.fingers)).toEqual([
      [5, 1],
      [4],
      [3],
      [2],
      [1],
      [3],
      [2],
    ]);
    expect(aMinor.width).toBe(224);

    for (const id of KEY_IDS) {
      for (const key of [majorKey(id), relativeMinor(id)]) {
        const layout = scalePianoKeyboardLayout(key);
        expect(layout.keys).toHaveLength(12);
        expect(layout.width).toBe(224);
        expect(layout.rightHand).toHaveLength(7);
        expect(layout.leftHand).toHaveLength(7);
        expect(layout.rightHand.flatMap((marker) => marker.fingers)).toHaveLength(8);
        expect(layout.leftHand.flatMap((marker) => marker.fingers)).toHaveLength(8);
        expect(layout.keys.filter((key) => key.active)).toHaveLength(7);
      }
    }
  });
});
