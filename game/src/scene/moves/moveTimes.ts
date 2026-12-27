// moves/moveTimes.ts — when what happens on the two moves of T6, for whoever draws them, for the
// narrator and for the progress line. PURE. Unit-tested in src/test/engine/move_times.test.ts.
//
// All times are seconds of the move, as onTheWay.t counts them (moveState.ts). The way itself:
// ways.ts. With less movement nothing moves: a few still pictures, each of which goes dark and
// comes back as the next. These have times of their own.

import type { MoveName } from './moveState';
import { ARRIVE, CROSS, glide } from './ways';

export interface MoveTimes {
  /** When each breath of its line begins. */
  line: readonly number[];
  /** When the line goes, and in how many seconds. Without this it stands as long as any other. */
  goes?: { at: number; seconds: number };
  /** If the game was closed before the line could be read, the next visit begins here. */
  again: number;
  /** The view has come to rest. */
  rests: number;
}

const MOVING: Record<MoveName, MoveTimes> = {
  arrival: { line: [ARRIVE.line[0], ARRIVE.line[1]], goes: { at: ARRIVE.line[2], seconds: 4 }, again: ARRIVE.again, rests: ARRIVE.seconds },
  crossing: { line: [CROSS.line], again: 0, rests: CROSS.seconds },
};

/** With less movement. Arrival: T5, across the dark, beside Andromeda; the middle one stays until its
 *  line can have been read twice, and is black again only once the line has gone. */
const STILL: Record<MoveName, MoveTimes> = {
  arrival: { line: [3.4, 9.4], goes: { at: 18.5, seconds: 0.9 }, again: 2, rests: 21.5 },
  crossing: { line: [2.4], again: 0, rests: 2 },
};
export const timesOf = (move: MoveName, still: boolean): MoveTimes => (still ? STILL : MOVING)[move];

/** Seconds from one still picture to the next. Halfway it is black. */
const BLEND = 2;
/** When each of these begins, and which second of the way the picture after it shows. */
const BLENDS: Record<MoveName, ReadonlyArray<{ from: number; shows: number }>> = {
  arrival: [{ from: 1, shows: 26 }, { from: 19.5, shows: ARRIVE.seconds }],
  crossing: [{ from: 0, shows: CROSS.seconds }],
};

/** So many seconds after the view has set out one can see that it moves, or with less movement that the
 *  picture before has gone. From then on it counts as a try (owed.ts), in T5 as well (flight/flight.ts). */
export const SEEN_AFTER = { moving: 3, still: 1 } as const;
/** The second from which on a move that begins at second `from` counts. */
export const countsAt = (move: MoveName, still: boolean, from: number): number =>
  still ? Math.max(from, BLENDS[move][0].from) + SEEN_AFTER.still : from + SEEN_AFTER.moving;

/** The still picture at a second of a move with less movement: `shows` is the second of the way it is
 *  taken from (for arrive() and cross() in ways.ts), `light` how bright it is, 0 to 1. */
export function stillAt(move: MoveName, t: number): { shows: number; light: number } {
  let shows = 0, light = 1;
  for (const blend of BLENDS[move]) {
    const share = Math.min(1, Math.max(0, (t - blend.from) / BLEND));
    if (share >= 0.5) shows = blend.shows;
    if (share > 0 && share < 1) light = Math.abs(1 - 2 * glide(share, 0.5, 0.5));
  }
  return { shows, light };
}

/** While the view of the arrival goes on to Andromeda, the progress line draws together. */
export const LINE_DRAWS_TOGETHER = [32, 46] as const;
