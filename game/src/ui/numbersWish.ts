// ui/numbersWish.ts — how the numbers under the mass are shown, for as long as the owner tries them out.
// Only the dev panel changes this (dev/NumbersTool.tsx). Once the owner has chosen, all of it goes: this
// file, OldRates.tsx, the dev tool, and where MassReadout.tsx asks for it. The seconds stay.

import { create } from 'zustand';

export interface NumbersWish {
  /** `living`: mass per second rises by what the taps of the hand bring. `still`: it does not.
   *  `old`: the three numbers of before. */
  row: 'living' | 'still' | 'old';
  /** `living`: how long a tap counts as one of the last. */
  seconds: number;
}

export const RECOMMENDED: Readonly<NumbersWish> = { row: 'living', seconds: 3 };
export const useNumbersWish = create<NumbersWish>(() => ({ ...RECOMMENDED }));
