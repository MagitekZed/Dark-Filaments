// sound/cues.ts — what sounds at which second of the two moves of T6, and before the black hole in T5. PURE: a list, and what of it is due.
//
// The music has faded out by second 6 of a move and comes back after it. In between there are only rubbed glasses: each
// swells slowly and dies away long, there are few of them, and there is air between them. What is seen when:
// scene/moves/ways.ts and moveTimes.ts. How they sound: glass.ts.
//
// They swell again and again, and none stands for long. So nothing is missing or left over if the move waits (in Settings,
// or while the page is hidden), begins in the middle or runs at another pace.
//
// Unit-tested in src/test/engine/cues.test.ts.

import type { MoveName } from '../scene/moves/moveState';
import type { Pitch } from './tones';

export interface Cue {
  /** Second of the move at which it begins to swell. */
  at: number;
  pitch: Pitch;
  /** Against the others. */
  loud: number;
  /** Seconds until it is there, and seconds until about a third of it is left. */
  up: number;
  down: number;
  /** -1 to 1. */
  pan: number;
  /** Its tone without overtones, as something heard from far away or seen from its edge. */
  bare?: true;
}

const cue = (at: number, pitch: Pitch, loud: number, up: number, down: number, pan: number, bare?: true): Cue => ({ at, pitch, loud, up, down, pan, bare });

/** 0 to 10: our galaxy falls back, and its C thins out. 10 to 16, in the black: one deep C. From about 16 Andromeda's rim
 *  comes in, and an F below that C joins it. The narrator's line stands over these two until 34. Then the view goes on and
 *  it opens. The last is the E flat with which the music of T6 begins (sound/music). */
const ARRIVAL: readonly Cue[] = [
  cue(1.8, 'C4', 0.9, 2.6, 2.2, 0.1),
  cue(5.4, 'C4', 0.55, 2.2, 1.6, 0.05, true),
  cue(10.3, 'C3', 0.85, 2.6, 3.4, 0),
  cue(16.6, 'F2', 0.6, 3, 3.6, -0.15),
  cue(21.2, 'C3', 0.6, 3, 3.2, 0.1),
  cue(25.6, 'F2', 0.5, 3, 3.4, -0.1),
  cue(29.6, 'C3', 0.5, 2.8, 2.6, 0.1),
  cue(34.2, 'F3', 0.85, 2.4, 2.6, -0.4),
  cue(36.6, 'C4', 1.1, 2.2, 2.4, 0.3),
  cue(38.8, 'G4', 1.1, 2, 2.2, 0.6),
  cue(40.8, 'C5', 1, 2, 2, -0.6),
  cue(42.7, 'Bb4', 0.9, 1.8, 1.8, 0.45),
  cue(44.7, 'Eb5', 1.1, 1.9, 2.2, 0),
];
/** 0 to 14: Andromeda's disc narrows to a line, and the sound with it, from a broad low tone to one thin high one, which is
 *  there alone about 14.4. From 13.2 our galaxy is in view again: its C, and then the E flat that was in none of the tones
 *  before. From 23 nothing new comes, for the narrator speaks. */
const CROSSING: readonly Cue[] = [
  cue(1.6, 'F3', 1.1, 2.4, 2.4, -0.4),
  cue(4.4, 'C5', 1.2, 2, 1.8, 0.4),
  cue(6.8, 'F5', 1.2, 2, 1.5, -0.25),
  cue(9.2, 'C6', 1.5, 2, 1.1, 0.15, true),
  cue(12, 'F6', 1.7, 2.2, 0.8, 0, true),
  cue(14, 'C4', 1.2, 2.6, 2.8, 0.1),
  cue(17.2, 'Eb5', 1.1, 2.4, 2.8, -0.2),
  cue(19.6, 'F3', 1, 2.4, 2.8, 0.35),
];
/** With less movement each is a few still pictures (moveTimes.ts). The arrival is black at 2 and at 20.5, and the line stands
 *  from 3.4 to 19.4. The crossing is one blend of two seconds, and its line begins at 2.4. */
const ARRIVAL_STILL: readonly Cue[] = [
  cue(2, 'C3', 0.85, 2.4, 3.2, 0),
  cue(5.4, 'F2', 0.6, 2.8, 3.4, -0.15),
  cue(9.8, 'C3', 0.6, 3, 3.2, 0.1),
  cue(14, 'F2', 0.5, 2.8, 2.2, -0.1),
  cue(18.9, 'C4', 1.1, 1.8, 2.2, 0.3),
  cue(20.9, 'Eb5', 1.1, 1.8, 2.2, 0),
];
const CROSSING_STILL: readonly Cue[] = [
  cue(0, 'F6', 1.5, 1.5, 0.6, 0, true),
  cue(1, 'C4', 1.2, 1.8, 2.8, 0.1),
  cue(2.2, 'Eb5', 1.1, 2.2, 2.8, -0.2),
];
/** Once in each flight to the black hole in T5, when the view is all but there (scene/flight): the tone its place has under the finger,
 *  too. It is there as the view comes to rest, and has nearly gone when it leaves. */
export const AT_THE_HOLE: Cue = cue(0, 'C3', 0.85, 2.6, 3.4, 0);
export const cuesOf = (move: MoveName, still: boolean): readonly Cue[] =>
  move === 'arrival' ? (still ? ARRIVAL_STILL : ARRIVAL) : still ? CROSSING_STILL : CROSSING;

/** More seconds at once than this are a jump. */
export const JUMP = 1.5;
/** What begins between second `from` and second `to`, `to` not counted. Of what a jump has passed over only the last one
 *  comes, and only if it would still be swelling. */
export function due(move: MoveName, still: boolean, from: number, to: number): readonly Cue[] {
  const all = cuesOf(move, still).filter(({ at }) => at >= from && at < to);
  return to - from <= JUMP ? all : all.slice(-1).filter(({ at, up }) => to - at < up);
}
