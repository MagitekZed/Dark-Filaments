// ui/cards.ts — which cards of the tier are in the list. PURE. Unit-tested in
// src/test/engine/cards.test.ts.
//
// The engine says which cards have come (the snapshot's `open`). Around Andromeda the list also
// waits for the narrator, because "we" changes there: before it our galaxy, after it all of them.
//   Before: what is said of the first five cards is true only until Andromeda is bought. Its
//   card comes once those lines have been read.
//   After: what lies beyond comes when the view has crossed and the line of Andromeda can have
//   been read.
// Nobody may wait for ever because of this. A line that was cut off three times holds nothing back any more,
// so it also ends for one who only ever looks in for some seconds. And whatever a page still waits for
// after ten minutes comes all the same (useCards.ts).

import { UPGRADES, upgradesForTier } from '../engine';
import type { DueLine } from '../engine';
import { ANDROMEDA_CARD, type MoveName } from '../scene/moves/moveState';
import { givesWay } from './narratorQueue';

const T6 = upgradesForTier(UPGRADES, 6), at = T6.findIndex((u) => u.name === ANDROMEDA_CARD);
/** What Andromeda waits for in the engine: the first five cards. */
const BEFORE = [...T6[at].after!, ...T6[at].begun!];
const BEYOND = T6.slice(at + 1).map((u) => u.name);

type Levels = Readonly<Record<string, number>>;

/** Whether the line of a card may still be spoken. Andromeda can be bought while one of the first five
 *  is still due, if no card waited for that any more. Then it is not said: the owner allowed it, because
 *  it is very rare. */
export const stillTrue = (of: string, levels: Levels): boolean => !levels[ANDROMEDA_CARD] || !BEFORE.includes(of);

/** What the narrator is at: the lines not heard yet, and what the one on the screen is of, or '' if that
 *  one holds nothing back any more. */
export interface Telling {
  due: readonly DueLine[];
  speaking: string;
  move: MoveName | null;
}

/** How far the list has to slide up for the names and prices of new cards to be seen: just far enough,
 *  and never so far that the first of them leaves at the top. `fresh`: from the upper edge of each to
 *  under its price. `top`, `bottom`: what one sees of the list. */
export function slideToNew(fresh: ReadonlyArray<{ top: number; bottom: number }>, top: number, bottom: number): number {
  return fresh.length ? Math.min(fresh[0].top - top, Math.max(0, fresh[fresh.length - 1].bottom - bottom)) : 0;
}

/** Of the cards that have come, those the list shows, in the same order. */
export function cardsThere(open: readonly string[], levels: Levels, { due, speaking, move }: Telling): string[] {
  const unheard = (names: readonly string[]) => due.some((line) => names.includes(line.of) && !givesWay(line));
  const waits = (name: string): boolean => {
    if (levels[name]) return false;
    if (name === ANDROMEDA_CARD) return unheard(BEFORE) || BEFORE.includes(speaking);
    return BEYOND.includes(name) && (move !== null || unheard([ANDROMEDA_CARD]));
  };
  return open.filter((name) => !waits(name));
}
