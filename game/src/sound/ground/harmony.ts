// sound/ground/harmony.ts — the chords of the ground, whose tone is whose, and the harmony of the owner's two pieces. PURE.
// All of it is C natural minor, tuned to A = 440 Hz, as the pieces are.

import type { Note } from './pitches';
import type { Points } from './ways';

export interface Chord {
  root: Note;
  notes: readonly Note[];
  /** Without these it is not itself any more. */
  needs: readonly Note[];
  /** What may lie under it. What stands twice comes twice as often. */
  bass: readonly Note[];
  /** Only when the great places are lost, and nothing but C, G and D is left. */
  late?: true;
  /** How gladly it comes, by the course. */
  gladly: Points;
}
const CHORD_TABLE = {
  Cm9: { root: 'C', notes: ['C', 'Eb', 'G', 'D'], needs: ['C', 'Eb', 'G'], bass: ['C', 'C', 'G'], gladly: [[0, 1.3], [6, 1], [10, 0.7]] },
  'Cm7/G': { root: 'G', notes: ['G', 'C', 'Eb', 'Bb'], needs: ['G', 'Eb', 'Bb'], bass: ['G'], gladly: [[0, 0.4], [6, 0.9], [9, 0.8]] },
  Abmaj7: { root: 'Ab', notes: ['Ab', 'C', 'Eb', 'G'], needs: ['Ab', 'C', 'Eb'], bass: ['Ab', 'Ab', 'C'], gladly: [[0, 1], [6, 1.1], [8, 0.8], [10, 0.1]] },
  Eb9: { root: 'Eb', notes: ['Eb', 'G', 'Bb', 'F'], needs: ['Eb', 'G', 'Bb'], bass: ['Eb', 'Bb'], gladly: [[0, 0.6], [6, 1.2], [8, 0.6], [10, 0.2]] },
  Ebmaj7: { root: 'Eb', notes: ['Eb', 'G', 'Bb', 'D'], needs: ['Eb', 'G', 'D'], bass: ['Eb', 'G'], gladly: [[0, 0.7], [6, 1], [8, 0.6], [10, 0.1]] },
  Fm9: { root: 'F', notes: ['F', 'Ab', 'C', 'Eb', 'G'], needs: ['F', 'Ab', 'C'], bass: ['F', 'F', 'C'], gladly: [[0, 0.4], [6, 1], [8, 1], [10, 0.2]] },
  Bbsus: { root: 'Bb', notes: ['Bb', 'F', 'Eb', 'C'], needs: ['Bb', 'F'], bass: ['Bb', 'F'], gladly: [[0, 0], [2, 0.5], [6, 0.9], [8, 0.7]] },
  // Neither dark nor bright.
  'F open': { root: 'F', notes: ['F', 'C', 'G'], needs: ['F', 'C'], bass: ['F', 'C'], gladly: [[0, 0.3], [6, 0.7], [8, 0.9]] },
  'Eb open': { root: 'Eb', notes: ['Eb', 'Bb', 'F', 'C', 'G'], needs: ['Eb', 'Bb', 'F'], bass: ['Eb'], gladly: [[0, 0], [3, 0.3], [6, 1], [8, 0.4], [9, 0]] },
  'C open': { root: 'C', notes: ['C', 'G', 'D'], needs: ['C', 'G'], bass: ['C'], gladly: [[0, 0.7], [6, 0.4], [8, 0.9], [10, 1.6]] },
  'G open': { root: 'G', notes: ['G', 'D', 'C'], needs: ['G', 'D'], bass: ['G'], late: true, gladly: [[0, 1.1]] },
  'C five': { root: 'C', notes: ['C', 'G'], needs: ['C', 'G'], bass: ['C', 'G'], late: true, gladly: [[0, 0.9]] },
  // When everything else is gone.
  C: { root: 'C', notes: ['C'], needs: ['C'], bass: ['C'], gladly: [[0, 0]] },
} satisfies Record<string, Chord>;
export type ChordName = keyof typeof CHORD_TABLE;
export const CHORDS: Readonly<Record<ChordName, Chord>> = CHORD_TABLE;
export const CHORD_NAMES = Object.keys(CHORDS) as ChordName[];
export const isChord = (name: string): name is ChordName => Object.hasOwn(CHORDS, name);

/** Steps from root to root that sound like an ending. They come, but seldom. */
export const ENDINGS: Readonly<Record<string, number>> = { 'Bb Eb': 0.2, 'F Bb': 0.5, 'G C': 0.45, 'C F': 0.75 };

// ─── The places ───

export interface Place {
  pitch: string;
  /** Where on the course it is first heard. */
  from: number;
  /** Seconds from one of its turns to the next. */
  every: number;
  pan: number;
  /** What else goes with it for good. */
  takes: readonly string[];
  small?: true;
}
/** Whose tone is whose. The heavier, the deeper, as with the glass of the taps. */
const PLACE_TABLE = {
  Shapley: { pitch: 'Bb2', from: 7.4, every: 71.3, pan: 0.55, takes: ['Bb1'] },
  Coma: { pitch: 'F3', from: 7.4, every: 59.9, pan: -0.5, takes: ['F1', 'F2'] },
  Perseus: { pitch: 'Bb3', from: 7.4, every: 53.1, pan: -0.7, takes: [] },
  Centaurus: { pitch: 'F4', from: 7.4, every: 47.3, pan: 0.7, takes: ['F5'] },
  Fornax: { pitch: 'Bb4', from: 6.4, every: 43.7, pan: 0.3, takes: [] },
  Virgo: { pitch: 'Eb4', from: 6.4, every: 37.9, pan: -0.2, takes: ['Eb2', 'Eb3', 'Eb5'] },
  // The last thread, seen since T6.
  'Leo P': { pitch: 'F6', from: 5.4, every: 83.9, pan: 0.6, takes: [], small: true },
  'Antlia Dwarf': { pitch: 'Eb6', from: 5.4, every: 73.3, pan: 0.45, takes: [], small: true },
  'Sextans A': { pitch: 'Bb5', from: 5.4, every: 67.1, pan: -0.35, takes: [], small: true },
  'Sextans B': { pitch: 'C6', from: 5.4, every: 79.9, pan: -0.55, takes: [], small: true },
  'NGC 3109': { pitch: 'G5', from: 5.4, every: 61.7, pan: 0.15, takes: [], small: true },
} satisfies Record<string, Place>;
export type PlaceName = keyof typeof PLACE_TABLE;
export const PLACES: Readonly<Record<PlaceName, Place>> = PLACE_TABLE;
export const PLACE_NAMES = Object.keys(PLACES) as PlaceName[];

// ─── The owner's two pieces, as measured (experiments/ground/yardstick.md) ───

export type PieceName = 'space' | 'minor';
export interface Piece {
  length: number;
  /** From which second which notes stand. */
  chords: ReadonlyArray<{ at: number; notes: readonly Note[] }>;
  /** Good seconds to come in, each just before a chord, and in how many seconds it is all there. Space lies almost in silence at
   *  each, and its chord is struck a tenth of a second later. Minor has no silences: where it does not begin it has to swell. */
  ins: ReadonlyArray<readonly [at: number, seconds: number]>;
  /** Good seconds to be gone, and how long the way out takes. 0: it ends there by itself. */
  outs: ReadonlyArray<readonly [at: number, seconds: number]>;
  /** So much of the ground stays under it: voices of the chords, and dB. */
  under: { voices: number; db: number };
}
/** '0 C G | 9.4 Eb Bb' */
const measured = (text: string): Piece['chords'] => text.split(' | ').map((part) => {
  const [at, ...notes] = part.split(' ');
  return { at: Number(at), notes: notes as Note[] };
});
export const PIECES: Readonly<Record<PieceName, Piece>> = {
  space: {
    length: 299.5,
    chords: measured('0 C G D Eb | 9.4 Eb Bb G D | 19.4 Ab Eb C G | 29 Eb Bb D G | 37.8 F C Ab | 46.8 G Eb Bb C D | 57 F C Ab | 66.7 Eb G C | '
      + '77.4 C G D Eb | 87.3 G Eb C Bb D | 97.2 Ab C G Eb D | 106.7 Eb Bb C G D | 116 F C Ab | 126.7 G Eb C | 137.5 F Ab C | 148.1 G Eb C | '
      + '158.6 C G D Eb | 168.6 G Eb Bb D C | 178.4 Ab G Eb C D | 188.1 Eb Bb G D C | 197 F C Ab | 207.8 G Eb C | 217.9 F C Ab | 227.8 G Eb C | '
      + '237.8 C G D Eb | 247.3 G Bb Eb D C | 256.9 Ab G C Eb D | 266.6 Eb Bb G C D | 276.2 F Ab C | 285.8 G Eb C'),
    ins: [[0, 0.03], [77.3, 0.03], [158.5, 0.03], [237.7, 0.03]],
    outs: [[77.3, 10], [116, 10], [158.4, 10], [237.6, 10], [299.5, 0]],
    under: { voices: 1, db: -7 },
  },
  minor: {
    length: 300,
    chords: measured('0 C G Eb D | 7.6 Eb Bb D G C | 16 Ab C Eb G | 24.9 Eb Bb D G C | 33 F C G Ab | 41.2 Ab Eb C D Bb | 51.2 F C Ab Eb | 60.6 C G D | '
      + '90 Eb Bb G C D | 100.1 Ab C Eb G D | 110.4 F C Ab | 120.2 Db Ab F C | 130.3 C G | 140.9 F C Ab | 151.5 C G D | '
      + '240.2 F C Ab | 250 Ab C Eb | 260.2 C G D'),
    ins: [[0, 0.03], [89.7, 5], [239.9, 5]],
    outs: [[88, 14], [178, 14], [236, 14], [299.9, 0]],
    under: { voices: 2, db: -8 },
  },
};
