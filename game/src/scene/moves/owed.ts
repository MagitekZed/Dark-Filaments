// moves/owed.ts — which of the two moves of T6 is still to come, and where the view rests until
// then. Unit-tested in src/test/engine/move_lines.test.ts.
//
// As with the first flight in T5, nothing is remembered but the line: it is owed from the
// purchase or the tier-up on until it has stood long enough to be read, and that is saved. So if
// the game was closed before, the next visit begins the move again.
//
// But not for ever. The line also says how often that was tried (`tries`). The narrator counts it as
// soon as one can see the view set out, and it is saved at once (store/persistence.ts), because nobody
// can tell how a visit will end. After three times the view simply rests where the move would have led,
// beside Andromeda or beyond it, and the line comes there. In T5 it is the same (flight/first.ts).
//
// The third try is given up from the moment it counts, while it still plays. So whoever asks whether a
// move is to come must not do so during one.

import { storeApi } from '../../store';
import type { DueLine } from '../../engine';
import { ARRIVAL, givenUp } from '../../ui/narratorQueue';
import { timesOf } from './moveTimes';
import { ANDROMEDA_CARD, askFor, TIER_OF_MOVES, useMove, wanted, type MoveName, type Place } from './moveState';

/** The move a line belongs to. */
export const moveOf = ({ of, level }: DueLine): MoveName | null =>
  of === ARRIVAL && level === TIER_OF_MOVES ? 'arrival' : of === ANDROMEDA_CARD ? 'crossing' : null;

/** Nobody can have read its line yet. */
export const owed = (move: MoveName): boolean => storeApi.getState().narrator.due.some((line) => moveOf(line) === move);
/** It is still to be seen: its line is owed, and it has not been tried three times for that. */
export const toCome = (move: MoveName): boolean => storeApi.getState().narrator.due.some((line) => moveOf(line) === move && !givenUp(line));

/** Where the universe is: beside Andromeda until it is bought and the view has crossed. */
export const placeOwned = (): Place => (storeApi.getState().snapshot?.levels[ANDROMEDA_CARD] ? 'P2' : 'P1');
/** Where the view of T6 rests now. */
export const restingPlace = (): Place => useMove.getState().left ?? (toCome('crossing') ? 'P1' : placeOwned());

/** Of the tier on stage, which the dev panel can choose. Also before the engine has said which one it is. */
export const inTierOfMoves = (): boolean => {
  const { forcedTier, snapshot } = storeApi.getState();
  return (forcedTier ?? snapshot?.currentTier ?? TIER_OF_MOVES) === TIER_OF_MOVES;
};

/** Asks for the crossing if it is still to come, and on a new visit for the arrival. True if one of
 *  them is to begin now. */
export function askForOwed(newVisit: boolean): boolean {
  if (useMove.getState().move || !inTierOfMoves()) return false;
  if (wanted.move) return true;
  if (newVisit && toCome('arrival')) askFor('arrival', timesOf('arrival', false).again);
  else if (toCome('crossing') && useMove.getState().left !== 'P2') askFor('crossing');
  return wanted.move !== null;
}

/** The view is where the universe is, on no move, and nothing is asked for. */
export function putRight(): void {
  wanted.move = null;
  useMove.setState({ move: null, left: null });
}
