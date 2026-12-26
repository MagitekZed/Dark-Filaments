// moves/moveState.ts — what the rest of the game may know of the two moves of T6, and how to
// ask for one. The way of the eye: ways.ts.
//
// The arrival goes from T5 across the dark to the place beside Andromeda. The crossing goes past
// Andromeda once it is bought, and the view stays on the other side. Neither can be cut short.
//
// Whoever draws them (the scene) sets `move` with the first frame, counts `onTheWay.t` on, and
// sets `move` back to null once the screen may come back. Everybody else only reads.

import { create } from 'zustand';
import { ARRIVE, CROSS } from './ways';

export type MoveName = 'arrival' | 'crossing';
export const ANDROMEDA_CARD = 'Andromeda';

/** null: the view rests, and the screen is there. While it is set everything on the screen dims,
 *  the open menu steps aside, and taps give mass but nothing answers them. */
export const useMove = create<{ move: MoveName | null }>(() => ({ move: null }));

/** `t`: seconds of the move, as ways.ts counts them. It goes on after the eye has come to rest,
 *  until the screen is back. Changes with every frame, so it is no state. */
export const onTheWay = { t: 0 };

/** How long each takes from the first frame until the eye rests. The dev panel can change it;
 *  then `t` runs faster or slower, and everything that hangs on it with it. */
export const LASTS: Record<MoveName, number> = { arrival: ARRIVE.seconds, crossing: CROSS.seconds };
export const paceOf = (move: MoveName): number => (move === 'arrival' ? ARRIVE.seconds : CROSS.seconds) / LASTS[move];

/** Asked for and not begun yet. `from`: at which second of it. The arrival that begins with a real
 *  tier-up from T5 needs no asking: the new scene coming in is enough. */
export const wanted: { move: MoveName | null; from: number } = { move: null, from: 0 };
export function askFor(move: MoveName, from = 0): void {
  if (!useMove.getState().move) Object.assign(wanted, { move, from });
}
