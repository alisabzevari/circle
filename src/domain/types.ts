/** Music-theory domain types. Pure data — no DOM, no framework imports. */

export type Letter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
export type Mode = 'major' | 'minor';

/** Conventional key names used in URLs and storage. Slot 6 has two ids (F# and Gb). */
export type KeyId =
  'C' | 'G' | 'D' | 'A' | 'E' | 'B' | 'F#' | 'Gb' | 'Db' | 'Ab' | 'Eb' | 'Bb' | 'F';

export type ChordQuality = 'major' | 'minor' | 'diminished';

/** A spelled pitch, located on the line of fifths (0 = C, +1 = G, -1 = F, …). */
export interface Pitch {
  readonly fifths: number;
  readonly letter: Letter;
  /** -2 = double flat, -1 = flat, 0 = natural, 1 = sharp, 2 = double sharp, … */
  readonly accidental: number;
  /** Pitch class 0–11 (C = 0). */
  readonly pitchClass: number;
}

export interface Chord {
  /** Scale degree 0–6 (0 = tonic). */
  readonly degree: number;
  /** Roman numeral, e.g. `I`, `ii`, `vii°`. */
  readonly romanNumeral: string;
  readonly root: Pitch;
  readonly notes: readonly [Pitch, Pitch, Pitch];
  readonly quality: ChordQuality;
}

export interface KeySignature {
  readonly count: number;
  readonly type: 'sharp' | 'flat' | 'none';
  /** The affected notes in standard order (F♯ C♯ G♯ … or B♭ E♭ A♭ …). */
  readonly accidentals: readonly Pitch[];
}

export interface KeyInfo {
  /** `D` for D major, `D#m` for D♯ minor. */
  readonly id: string;
  /** `D major`, `D# minor`. */
  readonly name: string;
  readonly tonic: Pitch;
  readonly tonicName: string;
  readonly mode: Mode;
  /** Tonic position on the line of fifths. */
  readonly fifths: number;
  /** Position around the circle, 0–11 (0 = C major / A minor). */
  readonly circleIndex: number;
  readonly signature: KeySignature;
  readonly scale: readonly Pitch[];
  readonly chords: readonly Chord[];
  readonly relativeKeyId: string;
  readonly relativeKeyName: string;
  /** Tonic of the relative key (e.g. A for C major, D♯ for F♯ minor). */
  readonly relativeTonic: Pitch;
}

export interface CircleSlot {
  /** 0–11, clockwise from C at the top. */
  readonly index: number;
  /** One id per spelling; two for the enharmonic slot 6 (`F#`, `Gb`). */
  readonly majorKeys: readonly KeyId[];
  readonly defaultMajorKey: KeyId;
  /** Fifths position of the default spelling's major tonic. */
  readonly fifths: number;
}
