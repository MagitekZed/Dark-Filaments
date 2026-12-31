// store/openAgainWhen.ts — when the page may open again by itself, because there is no other way to the scene of a tier
// (`tiersLost`, scene/tiers/bring.ts), and on what it has done so already. PURE: what does it is openAgain.ts.
// Unit-tested in src/test/engine/open_again.test.ts.
//
//   At once                if it is the scene of the tier one is in. There is only the dark to lose.
//   When nobody looks      if it is that of the next one: once the page is hidden.
//   When nobody touches    if in addition the line is full, and nothing but Consolidate is missing: then half a minute
//                          without a touch is enough, too. The picture goes dark and comes back, with the button. Not
//                          with the list open, which somebody may be reading.
//
// Not while Settings are open, a line is being spoken or the view is under way.

import type { GameStore } from './index';
import { selectTier } from './selectors';

/** As long as it takes until the screen dims (ui/useAtRest.ts). */
const UNTOUCHED_MS = 30_000;

/** `untouched`: for how many ms nobody has touched anything. `held`: a dev tool runs the clock, and would have to be set
 *  again after. */
export interface Around { hidden: boolean; untouched: number; held: boolean; underWay: boolean }

/** The tier for whose scene the page may open again now. null: for none. */
export function tierToOpenFor(state: GameStore, { hidden, untouched, held, underWay }: Around): number | null {
  const { tiersLost, activeModal, speaking, snapshot, forcedTier, menuOpen } = state;
  const here = forcedTier ?? selectTier(state), lost = [here, here + 1].find((tier) => tiersLost.includes(tier));
  if (!lost || activeModal || speaking || underWay) return null;
  if (lost === here) return lost;
  const may = snapshot?.consolidationReady ? hidden || (untouched >= UNTOUCHED_MS && !menuOpen) : hidden && !held;
  return may ? lost : null;
}

// What the tab remembers (sessionStorage): for each tier, the main files on which the page has opened again. The main
// file has another name in every version of the game. So the page opens once for a tier and a version, never in a loop.
// If that has helped, the tier is struck out: its file may fail once more, days later.

type Tried = Record<string, string[]>;
const read = (kept: string | null) => JSON.parse(kept ?? '{}') as Tried;

export const triedOn = (kept: string | null, tier: number, main: string): boolean => !!read(kept)[tier]?.includes(main);
export const withTry = (kept: string | null, tier: number, main: string): string => {
  const tried = read(kept);
  return JSON.stringify({ ...tried, [tier]: [...(tried[tier] ?? []), main] });
};
export const struckOut = (kept: string | null, tiers: readonly number[]): string =>
  JSON.stringify(Object.fromEntries(Object.entries(read(kept)).filter(([tier]) => !tiers.includes(Number(tier)))));
