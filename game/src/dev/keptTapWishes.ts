// dev/keptTapWishes.ts — the taps of T5 and T6 as the owner wants to try them, chosen in the dev panel
// (TapTool.tsx). Kept in this browser and not only until the tab closes, for a phone closes tabs by
// itself. Dev-only.

import { RECOMMENDED, tapWishes, type Wishes } from '../scene/feedback/tapWishes';

const KEPT = 'dev-tap-wishes';

/** Called when the dev route starts, and not by itself, or the built game would keep it. */
export function restoreTapWishes(): void {
  const kept = JSON.parse(localStorage.getItem(KEPT) ?? '{}') as Partial<typeof tapWishes>;
  for (const tier of [5, 6] as const) Object.assign(tapWishes[tier], kept[tier]);
}

export function wish(tier: 5 | 6, wishes: Partial<Wishes>): void {
  Object.assign(tapWishes[tier], wishes);
  localStorage.setItem(KEPT, JSON.stringify(tapWishes));
}

export const wishRecommended = (tier: 5 | 6): void => wish(tier, RECOMMENDED);
