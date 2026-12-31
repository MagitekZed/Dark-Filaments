// moves/moveState.ts — what the rest of the game may know of the two moves of T6, and how to
// ask for one. The way of the eye: ways.ts. When what happens: moveTimes.ts.
//
// The arrival goes from T5 across the dark to the place beside Andromeda. The crossing goes past
// Andromeda once it is bought, and the view stays on the other side. Neither can be cut short.
//
// Whoever draws them (moves.ts) calls begin() with the first frame, goOn() with every one, and
// end() if T6 leaves the stage on the way. Everybody else only reads. Which move is still to
// come, and where the view rests: owed.ts.

import { create } from 'zustand';
import { heardMs, wordsOf } from '../../ui/narratorQueue';
import { prefersReducedMotion } from '../stage/reducedMotion';
import { countsAt, timesOf } from './moveTimes';
import type { Moves } from './moves';
import { ARRIVE, CROSS } from './ways';

export type MoveName = 'arrival' | 'crossing';
/** The two resting views of T6, as ways.ts calls them: beside Andromeda, and beyond it. */
export type Place = 'P1' | 'P2';
export const TIER_OF_MOVES = 6;
export const ANDROMEDA_CARD = 'Andromeda';

/** What draws them, while T6 is on stage. It is in T6's own file (scene/tiers), and this one is not. */
export const movesOfT6: { now: Moves | null } = { now: null };

export interface MoveState {
  /** null: the view rests, and the screen is there. While it is set everything on the screen
   *  dims, the open menu steps aside, and taps give mass but nothing answers them. */
  move: MoveName | null;
  /** Where the last move of this visit has left the view. null: there was none, and it is where
   *  the universe is (restingPlace in owed.ts). */
  left: Place | null;
  /** The last one has come so far that it counts as a try (countsAt in moveTimes.ts). */
  tried: boolean;
}
export const useMove = create<MoveState>(() => ({ move: null, left: null, tried: false }));

/** `t`: seconds of the move, as ways.ts counts them. It goes on after the eye has come to rest,
 *  until the screen is back. `still`: it is one of still pictures (stillAt in moveTimes.ts), and
 *  `t` has their times. Changes with every frame, so it is no state. */
export const onTheWay = { t: 0, still: false };

/** How long each takes from the first frame until the eye rests. The dev panel can change it;
 *  then `t` runs faster or slower, and everything that hangs on it with it. */
export const LASTS: Record<MoveName, number> = { arrival: ARRIVE.seconds, crossing: CROSS.seconds };
/** Seconds of `t` in one real second. Still pictures keep their own times. */
export const paceOf = (move: MoveName, still = onTheWay.still): number => (still ? 1 : timesOf(move, false).rests / LASTS[move]);

/** Asked for and not begun yet. `from`: at which second of it. The arrival that begins with a real
 *  tier-up from T5 needs no asking: the new scene coming in is enough. */
export const wanted: { move: MoveName | null; from: number } = { move: null, from: 0 };
export function askFor(move: MoveName, from = 0): void {
  if (!useMove.getState().move) Object.assign(wanted, { move, from });
}
/** Whoever waits for a move gives up after this long: its scene may not be on stage. */
export const COMES_WITHIN_MS = 30_000;

let counts = 0;
export function begin(move: MoveName): void {
  const from = wanted.move === move ? wanted.from : 0, still = prefersReducedMotion();
  wanted.move = null;
  Object.assign(onTheWay, { t: from && still ? timesOf(move, true).again : from, still });
  counts = countsAt(move, still, onTheWay.t);
  useMove.setState({ move, tried: false });
}

/** The second at which the screen comes back: with the arrival's end, and after the crossing as
 *  soon as its line can have been read once. */
export function overAt(move: MoveName): number {
  const { line, rests } = timesOf(move, onTheWay.still);
  return move === 'arrival' ? rests : Math.max(rests, line[0] + (paceOf(move) * heardMs(wordsOf({ of: ANDROMEDA_CARD, level: 1 }))) / 1000);
}

/** `seconds` have passed. A slow frame should count as a short one, so that nothing is skipped. */
export function goOn(seconds: number): void {
  const { move, tried } = useMove.getState();
  if (!move) return;
  onTheWay.t += seconds * paceOf(move);
  if (!tried && onTheWay.t >= counts) useMove.setState({ tried: true });
  // Less movement has just been chosen, on the way: the rest is left out.
  if (onTheWay.t >= overAt(move) || (!onTheWay.still && prefersReducedMotion())) end();
}

export function end(): void {
  const { move } = useMove.getState();
  if (move) useMove.setState({ move: null, left: move === 'arrival' ? 'P1' : 'P2' });
}
