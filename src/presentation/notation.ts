import { mod } from '../domain/pitch';
import { scaleFingering } from '../domain/scale';
import type { Chord, ChordQuality, KeyInfo, KeySignature, Letter, Pitch } from '../domain/types';

/**
 * Pure layout for the musical diagrams in the detail panel:
 * staff notation (key signatures and root-position triads), guitar chord diagrams
 * and two-octave chord piano keyboards. SVG rendering lives in `components/notation-svg.ts`.
 */

// ---------------------------------------------------------------------------
// Staff notation
// ---------------------------------------------------------------------------

export const STAFF_WIDTH = 108;
export const STAFF_HEIGHT = 64;
/** Top to bottom (F5, D5, B4, G4, E4). */
export const STAFF_LINE_YS = [20, 26, 32, 38, 44] as const;
export const STAFF_BOTTOM_Y = 44;
export const CLEF_X = 2;
export const CLEF_FONT_SIZE = 24;
export const ACCIDENTAL_FONT_SIZE = 20;

const STAFF_NOTE_X = 64;
const STAFF_STEP_HEIGHT = 3;
const KEY_SIGNATURE_START_X = 27;
const KEY_SIGNATURE_STEP_X = 9.5;

/** Treble-clef steps above the bottom line (E4 = 0), keeping triad roots in C4–B4. */
const LETTER_STEPS: Readonly<Record<Letter, number>> = {
  C: -2,
  D: -1,
  E: 0,
  F: 1,
  G: 2,
  A: 3,
  B: 4,
};

/** Standard treble-clef key-signature positions, in the order sharps/flats are added. */
export const SHARP_SIGNATURE_STEPS = [8, 5, 9, 6, 3, 7, 4] as const;
export const FLAT_SIGNATURE_STEPS = [4, 7, 3, 6, 2, 5, 1] as const;

export interface StaffAccidentalMark {
  readonly accidental: number;
  readonly step: number;
  readonly x: number;
  readonly y: number;
}

export interface StaffNoteLayout {
  readonly step: number;
  readonly x: number;
  readonly y: number;
}

export interface StaffLedgerLine {
  readonly x1: number;
  readonly x2: number;
  readonly y: number;
}

export interface StaffStemLayout {
  readonly x: number;
  readonly y1: number;
  readonly y2: number;
  readonly direction: 'up' | 'down';
}

export interface ChordStaffLayout {
  readonly noteheads: readonly StaffNoteLayout[];
  readonly accidentals: readonly StaffAccidentalMark[];
  readonly stem: StaffStemLayout;
  readonly ledgerLines: readonly StaffLedgerLine[];
}

/** Vertical centre of a staff step relative to the bottom line E4. */
export function staffStepY(step: number): number {
  return STAFF_BOTTOM_Y - step * STAFF_STEP_HEIGHT;
}

/**
 * SVG text uses the alphabetic baseline, so shift the baseline by the glyph's vertical
 * centre. Noto Music's sharps/naturals are roughly centred on their origin; flats sit lower.
 */
function accidentalBaselineY(centerY: number, accidental: number, fontSize: number): number {
  const centerOffset = accidental < 0 ? 0.28 : 0.13;
  return centerY + centerOffset * fontSize;
}

export function keySignatureStaffMarks(signature: KeySignature): readonly StaffAccidentalMark[] {
  if (signature.type === 'none') return [];
  const steps = signature.type === 'sharp' ? SHARP_SIGNATURE_STEPS : FLAT_SIGNATURE_STEPS;
  const accidental = signature.type === 'sharp' ? 1 : -1;
  return signature.accidentals.map((_, index) => {
    const step = steps[index]!;
    return {
      accidental,
      step,
      x: KEY_SIGNATURE_START_X + index * KEY_SIGNATURE_STEP_X,
      y: accidentalBaselineY(staffStepY(step), accidental, ACCIDENTAL_FONT_SIZE),
    };
  });
}

/**
 * Root-position triad on a treble staff. Roots are placed in C4–B4 so every triad's
 * fifth lands between the staff and F5; only C-rooted chords need the C4 ledger line.
 */
export function chordStaffLayout(chord: Chord): ChordStaffLayout {
  const rootStep = LETTER_STEPS[chord.root.letter];
  const steps = [rootStep, rootStep + 2, rootStep + 4] as const;
  const noteheads = steps.map((step) => ({
    step,
    x: STAFF_NOTE_X,
    y: staffStepY(step),
  }));
  const ys = noteheads.map((note) => note.y);
  const topY = Math.min(...ys);
  const bottomY = Math.max(...ys);
  const direction = steps[1] >= 4 ? 'down' : 'up';
  const stem: StaffStemLayout =
    direction === 'up'
      ? { direction, x: STAFF_NOTE_X + 4, y1: topY - 10, y2: bottomY }
      : { direction, x: STAFF_NOTE_X - 4, y1: topY, y2: bottomY + 10 };

  const accidentals: StaffAccidentalMark[] = [];
  for (const [index, note] of chord.notes.entries()) {
    if (note.accidental === 0) continue;
    accidentals.push({
      accidental: note.accidental,
      step: steps[index]!,
      x: 0,
      y: accidentalBaselineY(staffStepY(steps[index]!), note.accidental, ACCIDENTAL_FONT_SIZE),
    });
  }
  const placedAccidentals = accidentals.map((mark, index) => ({
    ...mark,
    x: STAFF_NOTE_X - 12 - (accidentals.length - 1 - index) * 8,
  }));

  const ledgerLines: StaffLedgerLine[] =
    rootStep <= -2 ? [{ x1: STAFF_NOTE_X - 8.5, x2: STAFF_NOTE_X + 8.5, y: staffStepY(-2) }] : [];

  return { noteheads, accidentals: placedAccidentals, stem, ledgerLines };
}

// ---------------------------------------------------------------------------
// Guitar chord diagrams
// ---------------------------------------------------------------------------

export const GUITAR_WIDTH = 64;
export const GUITAR_HEIGHT = 76;
/** Low E, A, D, G, B, high E. */
export const GUITAR_STRING_XS = [13, 20.5, 28, 35.5, 43, 50.5] as const;
/** Top edge plus four fret wires. */
export const GUITAR_FRET_YS = [18, 29.5, 41, 52.5, 64] as const;
export const GUITAR_MARKER_Y = 10;
const GUITAR_FRET_HEIGHT = GUITAR_FRET_YS[1] - GUITAR_FRET_YS[0];

/** Open-string pitch classes in standard tuning (low E → high E). */
const GUITAR_OPEN_PITCH_CLASSES = [4, 9, 2, 7, 11, 4] as const;

type GuitarFrets = readonly [number, number, number, number, number, number];

/**
 * Curated playable triad shapes indexed by root pitch class (C = 0). Frets are absolute;
 * -1 mutes a string and 0 is open. Every shape has the root in the bass.
 */
const GUITAR_SHAPES: Readonly<Record<ChordQuality, readonly GuitarFrets[]>> = {
  major: [
    [-1, 3, 2, 0, 1, 0], // C
    [-1, 4, 3, 1, 2, 1], // C♯ / D♭
    [-1, -1, 0, 2, 3, 2], // D
    [-1, -1, 1, 3, 4, 3], // D♯ / E♭
    [0, 2, 2, 1, 0, 0], // E
    [1, 3, 3, 2, 1, 1], // F
    [2, 4, 4, 3, 2, 2], // F♯ / G♭
    [3, 2, 0, 0, 0, 3], // G
    [4, 6, 6, 5, 4, 4], // G♯ / A♭
    [-1, 0, 2, 2, 2, 0], // A
    [-1, 1, 3, 3, 3, 1], // A♯ / B♭
    [-1, 2, 4, 4, 4, 2], // B
  ],
  minor: [
    [-1, 3, 5, 5, 4, 3], // Cm
    [-1, 4, 6, 6, 5, 4], // C♯m / D♭m
    [-1, -1, 0, 2, 3, 1], // Dm
    [-1, -1, 1, 3, 4, 2], // D♯m / E♭m
    [0, 2, 2, 0, 0, 0], // Em
    [1, 3, 3, 1, 1, 1], // Fm
    [2, 4, 4, 2, 2, 2], // F♯m / G♭m
    [3, 5, 5, 3, 3, 3], // Gm
    [4, 6, 6, 4, 4, 4], // G♯m / A♭m
    [-1, 0, 2, 2, 1, 0], // Am
    [-1, 1, 3, 3, 2, 1], // A♯m / B♭m
    [-1, 2, 4, 4, 3, 2], // Bm
  ],
  diminished: [
    [-1, 3, 4, 5, 4, -1], // Cdim
    [-1, 4, 5, 6, 5, -1], // C♯dim / D♭dim
    [-1, 5, 6, 7, 6, -1], // Ddim
    [-1, 6, 7, 8, 7, -1], // D♯dim / E♭dim
    [0, 1, 2, 0, -1, -1], // Edim
    [1, 2, 3, 1, -1, -1], // Fdim
    [2, 3, 4, 2, -1, -1], // F♯dim / G♭dim
    [3, 4, 5, 3, -1, -1], // Gdim
    [4, 5, 6, 4, -1, -1], // G♯dim / A♭dim
    [-1, 0, 1, 2, 1, -1], // Adim
    [-1, 1, 2, 3, 2, -1], // A♯dim / B♭dim
    [-1, 2, 3, 4, 3, -1], // Bdim
  ],
};

export interface GuitarStringMarker {
  readonly stringIndex: number;
  readonly x: number;
  readonly y: number;
  readonly root: boolean;
}

export interface GuitarMutedMarker {
  readonly stringIndex: number;
  readonly x: number;
  readonly y: number;
}

export interface GuitarDot extends GuitarStringMarker {
  readonly relativeFret: number;
}

export interface GuitarDiagramLayout {
  readonly frets: GuitarFrets;
  readonly baseFret: number;
  readonly stringXs: readonly number[];
  readonly fretYs: readonly number[];
  readonly openStrings: readonly GuitarStringMarker[];
  readonly mutedStrings: readonly GuitarMutedMarker[];
  readonly dots: readonly GuitarDot[];
}

export function guitarDiagramLayout(chord: Chord): GuitarDiagramLayout {
  const frets = GUITAR_SHAPES[chord.quality][chord.root.pitchClass]!;
  const positiveFrets = frets.filter((fret) => fret > 0);
  const maxFret = Math.max(...positiveFrets);
  const minFret = Math.min(...positiveFrets);
  const baseFret = maxFret <= 4 ? 1 : minFret;

  const openStrings: GuitarStringMarker[] = [];
  const mutedStrings: GuitarMutedMarker[] = [];
  const dots: GuitarDot[] = [];

  for (const [stringIndex, fret] of frets.entries()) {
    const x = GUITAR_STRING_XS[stringIndex]!;
    if (fret < 0) {
      mutedStrings.push({ stringIndex, x, y: GUITAR_MARKER_Y });
      continue;
    }
    const notePitchClass = (GUITAR_OPEN_PITCH_CLASSES[stringIndex]! + fret) % 12;
    const root = notePitchClass === chord.root.pitchClass;
    if (fret === 0) {
      openStrings.push({ stringIndex, x, y: GUITAR_MARKER_Y, root });
      continue;
    }
    const relativeFret = fret - baseFret + 1;
    dots.push({
      stringIndex,
      x,
      y: GUITAR_FRET_YS[relativeFret - 1]! + GUITAR_FRET_HEIGHT / 2,
      root,
      relativeFret,
    });
  }

  return {
    frets,
    baseFret,
    stringXs: GUITAR_STRING_XS,
    fretYs: GUITAR_FRET_YS,
    openStrings,
    mutedStrings,
    dots,
  };
}

// ---------------------------------------------------------------------------
// Piano keyboard
// ---------------------------------------------------------------------------

export const PIANO_HEIGHT = 54;
const PIANO_TOP = 6;
const PIANO_WHITE_WIDTH = 16;
const PIANO_WHITE_HEIGHT = 44;
const PIANO_BLACK_WIDTH = 10;
const PIANO_BLACK_HEIGHT = 28;
const PIANO_WHITE_PITCH_CLASSES = [0, 2, 4, 5, 7, 9, 11] as const;
/** Fifteen white keys (two octaves, root to root) for a white-key root. */
export const PIANO_WIDTH = 15 * PIANO_WHITE_WIDTH;
const PIANO_KEY_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'] as const;
const PIANO_BLACK_PITCH_CLASSES: readonly boolean[] = [
  false,
  true,
  false,
  true,
  false,
  false,
  true,
  false,
  true,
  false,
  true,
  false,
];
const PIANO_BLACK_KEYS = [
  { pitchClass: 1, boundary: 1, name: 'C♯' },
  { pitchClass: 3, boundary: 2, name: 'D♯' },
  { pitchClass: 6, boundary: 4, name: 'F♯' },
  { pitchClass: 8, boundary: 5, name: 'G♯' },
  { pitchClass: 10, boundary: 6, name: 'A♯' },
] as const;

export interface PianoKeyLayout {
  readonly pitchClass: number;
  readonly name: string;
  readonly black: boolean;
  readonly active: boolean;
  readonly root: boolean;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Width of the chord keyboard: black-key roots include a leading neighbouring white key. */
export function pianoKeyboardWidth(chord: Chord): number {
  return PIANO_BLACK_PITCH_CLASSES[chord.root.pitchClass] ? 16 * PIANO_WHITE_WIDTH : PIANO_WIDTH;
}

/**
 * Two-octave keyboard starting at the chord's root. The range runs from the root to the
 * root two octaves higher; black-key roots add one neighbouring white key on each side
 * so every key is whole. Only the three chord tones in the first root-position octave
 * are highlighted. White keys come first, then black keys, for SVG paint order.
 */
export function pianoKeyboardLayout(chord: Chord): readonly PianoKeyLayout[] {
  const chordPitchClasses = new Set(chord.notes.map((note) => note.pitchClass));
  const rootPitchClass = chord.root.pitchClass;
  const state = (pitchClass: number, offset: number) => {
    const active = offset >= 0 && offset < 12 && chordPitchClasses.has(pitchClass);
    return { active, root: active && pitchClass === rootPitchClass };
  };
  const startsOnBlack = PIANO_BLACK_PITCH_CLASSES[rootPitchClass]!;
  const startOffset = startsOnBlack ? -1 : 0;
  const endOffset = startsOnBlack ? 25 : 24;
  const whites: PianoKeyLayout[] = [];
  const blacks: PianoKeyLayout[] = [];
  let whiteCount = 0;

  for (let offset = startOffset; offset <= endOffset; offset += 1) {
    const pitchClass = mod(rootPitchClass + offset, 12);
    const black = PIANO_BLACK_PITCH_CLASSES[pitchClass]!;
    if (black) {
      blacks.push({
        pitchClass,
        name: PIANO_KEY_NAMES[pitchClass]!,
        black: true,
        ...state(pitchClass, offset),
        x: whiteCount * PIANO_WHITE_WIDTH - PIANO_BLACK_WIDTH / 2,
        y: PIANO_TOP,
        width: PIANO_BLACK_WIDTH,
        height: PIANO_BLACK_HEIGHT,
      });
      continue;
    }
    whites.push({
      pitchClass,
      name: PIANO_KEY_NAMES[pitchClass]!,
      black: false,
      ...state(pitchClass, offset),
      x: whiteCount * PIANO_WHITE_WIDTH,
      y: PIANO_TOP,
      width: PIANO_WHITE_WIDTH,
      height: PIANO_WHITE_HEIGHT,
    });
    whiteCount += 1;
  }

  return [...whites, ...blacks];
}

// ---------------------------------------------------------------------------
// Scale piano keyboard with fingering
// ---------------------------------------------------------------------------

export const SCALE_PIANO_WHITE_WIDTH = 32;
export const SCALE_PIANO_BLACK_WIDTH = 20;
export const SCALE_PIANO_HEIGHT = 100;
const SCALE_PIANO_KEYBOARD_TOP = 26;
const SCALE_PIANO_WHITE_HEIGHT = 48;
const SCALE_PIANO_BLACK_HEIGHT = 30;
const SCALE_PIANO_RIGHT_HAND_Y = 13;
const SCALE_PIANO_LEFT_HAND_Y = 87;

export interface ScalePianoKeyLayout {
  readonly pitchClass: number;
  readonly black: boolean;
  readonly active: boolean;
  readonly root: boolean;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface ScaleFingerMarker {
  readonly pitch: Pitch;
  /** One finger, or start and octave fingers when the tonic appears once. */
  readonly fingers: readonly number[];
  readonly x: number;
  readonly y: number;
  readonly black: boolean;
}

export interface ScalePianoLayout {
  readonly width: number;
  readonly height: number;
  readonly keys: readonly ScalePianoKeyLayout[];
  readonly rightHand: readonly ScaleFingerMarker[];
  readonly leftHand: readonly ScaleFingerMarker[];
}

/**
 * One-octave C-to-B piano keyboard with the scale's pitch classes highlighted.
 * Finger markers sit above (right hand) and below (left hand) the keys; the tonic key
 * carries both the ascending start and octave fingers.
 */
export function scalePianoKeyboardLayout(key: KeyInfo): ScalePianoLayout {
  const scalePitchClasses = new Set(key.scale.map((pitch) => pitch.pitchClass));
  const tonicPitchClass = key.tonic.pitchClass;
  const state = (pitchClass: number) => {
    const active = scalePitchClasses.has(pitchClass);
    return { active, root: active && pitchClass === tonicPitchClass };
  };

  const whites: ScalePianoKeyLayout[] = PIANO_WHITE_PITCH_CLASSES.map((pitchClass, index) => ({
    pitchClass,
    black: false,
    ...state(pitchClass),
    x: index * SCALE_PIANO_WHITE_WIDTH,
    y: SCALE_PIANO_KEYBOARD_TOP,
    width: SCALE_PIANO_WHITE_WIDTH,
    height: SCALE_PIANO_WHITE_HEIGHT,
  }));
  const blacks: ScalePianoKeyLayout[] = PIANO_BLACK_KEYS.map((pianoKey) => ({
    pitchClass: pianoKey.pitchClass,
    black: true,
    ...state(pianoKey.pitchClass),
    x: pianoKey.boundary * SCALE_PIANO_WHITE_WIDTH - SCALE_PIANO_BLACK_WIDTH / 2,
    y: SCALE_PIANO_KEYBOARD_TOP,
    width: SCALE_PIANO_BLACK_WIDTH,
    height: SCALE_PIANO_BLACK_HEIGHT,
  }));
  const keys = [...whites, ...blacks];
  const keysByPitchClass = new Map(keys.map((pianoKey) => [pianoKey.pitchClass, pianoKey]));
  const fingering = scaleFingering(key);
  const entriesFor = (
    fingers: readonly number[],
  ): readonly { readonly pitch: Pitch; readonly fingers: readonly number[] }[] => [
    { pitch: key.scale[0]!, fingers: [fingers[0]!, fingers[7]!] },
    ...key.scale.slice(1).map((pitch, index) => ({
      pitch,
      fingers: [fingers[index + 1]!],
    })),
  ];
  const markersFor = (fingers: readonly number[], y: number): ScaleFingerMarker[] =>
    entriesFor(fingers).map((entry) => {
      const pianoKey = keysByPitchClass.get(entry.pitch.pitchClass)!;
      return {
        pitch: entry.pitch,
        fingers: entry.fingers,
        x: pianoKey.x + pianoKey.width / 2,
        y,
        black: pianoKey.black,
      };
    });

  return {
    width: PIANO_WHITE_PITCH_CLASSES.length * SCALE_PIANO_WHITE_WIDTH,
    height: SCALE_PIANO_HEIGHT,
    keys,
    rightHand: markersFor(fingering.rightHand, SCALE_PIANO_RIGHT_HAND_Y),
    leftHand: markersFor(fingering.leftHand, SCALE_PIANO_LEFT_HAND_Y),
  };
}
