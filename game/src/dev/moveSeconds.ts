// dev/moveSeconds.ts — how long the two moves of T6 take, as chosen in the dev panel
// (MoveTool.tsx). Kept until the tab is closed. Dev-only.

import { LASTS, type MoveName } from '../scene/moves/moveState';

const KEPT = 'dev-move-times';

/** Called when the dev route starts, and not by itself, or the built game would keep it. */
export function restoreMoveSeconds(): void {
  const kept = sessionStorage.getItem(KEPT);
  if (kept) Object.assign(LASTS, JSON.parse(kept));
}

export function setMoveSeconds(move: MoveName, seconds: number): void {
  LASTS[move] = seconds;
  sessionStorage.setItem(KEPT, JSON.stringify(LASTS));
}
