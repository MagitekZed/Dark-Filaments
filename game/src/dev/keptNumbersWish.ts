// dev/keptNumbersWish.ts — the numbers under the mass as the owner wants to try them, chosen in the dev
// panel (NumbersTool.tsx). Kept in this browser, as those of the taps are. Dev-only.

import { useNumbersWish, type NumbersWish } from '../ui/numbersWish';

const KEPT = 'dev-numbers-wish';

/** Called when the dev route starts, and not by itself, or the built game would keep it. */
export function restoreNumbersWish(): void {
  useNumbersWish.setState(JSON.parse(localStorage.getItem(KEPT) ?? '{}') as Partial<NumbersWish>);
}

export function wishNumbers(wish: Partial<NumbersWish>): void {
  useNumbersWish.setState(wish);
  localStorage.setItem(KEPT, JSON.stringify(useNumbersWish.getState()));
}
