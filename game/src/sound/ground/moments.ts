// sound/ground/moments.ts — the great moments of T1 to T6 at which a passage out of the owner's two finished pieces comes: which one,
// how one tells that a moment has come, and which passage is wanted soon. PURE.
//
//   The first touch   Of a universe, not of a visit: nothing has been gathered yet. It is the first thing one hears.
//   An arrival        A tier-up before our eyes. The passage begins with the camera move. A jump of the dev panel over several tiers is none.
//   Two moves of T6   Once one has come to its end. Until then there are only the rubbed glasses (sound/cues.ts).
//
// Nothing of it is kept. Whoever closes the game during a passage has missed it: the next visit finds a universe that has gathered
// something, no tier-up, and no move, unless that begins again because its line could not be read (scene/moves/owed.ts). Then its
// passage comes again, too, and if that move was only watched, with the first touch after it (play.ts).
//
// How a passage is played: passage.ts. What the ground does meanwhile: piece() in score.ts. Unit-tested in
// src/test/engine/ground_moments.test.ts.

import type { EngineSnapshot } from '../../engine';
import type { MoveName } from '../../scene/moves/moveState';
import type { PieceName } from './harmony';

/** An arrival has the name of its tier. That in T6 is the end of its move, and Andromeda the end of the crossing. */
export type Moment = 'T1' | 'T2' | 'T3' | 'T4' | 'T5' | 'T6' | 'Andromeda';

/** From about which second of which piece to which. The score takes the good doors next to them (harmony.ts). */
export const PASSAGES: Readonly<Record<Moment, { piece: PieceName; from: number; to: number }>> = {
  T1: { piece: 'space', from: 0, to: 77 },
  T2: { piece: 'space', from: 77, to: 158 },
  T3: { piece: 'space', from: 158, to: 238 },
  T4: { piece: 'space', from: 238, to: 300 },
  T5: { piece: 'space', from: 77, to: 238 },
  T6: { piece: 'minor', from: 0, to: 88 },
  Andromeda: { piece: 'minor', from: 90, to: 300 },
};
/** The arrivals that are an ordinary tier-up. That in T6 is a move of its own. */
const ARRIVALS: Readonly<Record<number, Moment>> = { 2: 'T2', 3: 'T3', 4: 'T4', 5: 'T5' };
const AFTER: Readonly<Record<MoveName, Moment>> = { arrival: 'T6', crossing: 'Andromeda' };

/** What is needed of a universe. */
export type Seen = Pick<EngineSnapshot, 'sessionStart' | 'currentTier' | 'mass' | 'levels' | 'affordable' | 'consolidationReady' | 'recentTierUp'>;

/** Nobody has touched it yet: it has just opened on the title, or its first tap is this one. `then`: as it was at that tap, if the sound has
 *  come later. Some mass may have been gathered since, but if more has happened, or it is another one by now, the moment is over. */
const isNew = ({ currentTier, mass, levels, sessionStart }: Seen, then: Seen | null): boolean =>
  currentTier === 1 && !Object.values(levels).some(Boolean) && (mass === 0 || (then?.mass === 0 && then.sessionStart === sessionStart));

/** The moment that has come between two looks at the game. `before` null: this is the first touch of the visit, and `then` see isNew().
 *  Not for a tier that the dev panel only shows. */
export function momentOf(before: Seen | null, now: Seen, then: Seen | null = null): Moment | null {
  if (!before) return isNew(now, then) ? 'T1' : null;
  // The tier-up rides on one snapshot, the one the camera move hangs on, too (scene/layerState.ts).
  return now.recentTierUp && now.sessionStart === before.sessionStart && now.currentTier === before.currentTier + 1 ? (ARRIVALS[now.currentTier] ?? null) : null;
}
/** The moment that comes with the end of a move. `cut`: it was broken off, and may begin again. */
export const momentAfter = (move: MoveName, cut: boolean): Moment | null => (cut ? null : AFTER[move]);

/** The passage that may be needed within seconds, so that it is fetched now: the button or the card of its moment is within reach, or its
 *  move is under way. Not that of the first touch: before that nothing is fetched, and with it the passage is asked for at once. `ahead`: the
 *  one that was wanted until now. The two of T6 are kept: the button has gone and Andromeda cannot be afforded any more a moment before
 *  their moves begin. */
export function wantedSoon(now: Seen, move: MoveName | null, ahead: Moment | null): Moment | null {
  if (move) return AFTER[move];
  if (now.consolidationReady) return now.currentTier === 5 ? 'T6' : (ARRIVALS[now.currentTier + 1] ?? null);
  if (!now.levels.Andromeda && now.affordable.includes('Andromeda')) return 'Andromeda';
  return now.currentTier === 6 && (ahead === 'T6' || ahead === 'Andromeda') ? ahead : null;
}
