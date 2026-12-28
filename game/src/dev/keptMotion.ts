// dev/keptMotion.ts — how fast all that flows goes in T5 and T6, as the owner wants to try it, chosen in the dev
// panel (MotionTool.tsx). Kept in this browser, as the taps are (keptTapWishes.ts). Dev-only.

import { pace } from '../scene/components/flow';

const KEPT = 'dev-motion-pace';

/** Called when the dev route starts, and not by itself, or the built game would keep it. */
export function restoreMotion(): void {
  Object.assign(pace, JSON.parse(localStorage.getItem(KEPT) ?? '{}'));
}

/** 1 is as meant. */
export function setMotion(wanted: Partial<typeof pace>): void {
  Object.assign(pace, wanted);
  localStorage.setItem(KEPT, JSON.stringify(pace));
}
