// scene/stage/reducedMotion.ts — less movement, as chosen in Settings or, if nothing is
// chosen there, as the device is set. Then the view stands still in every tier, taps are
// answered with light alone, and tier-ups become a short dissolve with nothing moving.
// What the stylesheets have to know of it: ui/lessMovement.ts.

import { storeApi } from '../../store';

// The tests run without a window.
const device = (globalThis as { matchMedia?(query: string): { matches: boolean } }).matchMedia?.('(prefers-reduced-motion: reduce)');

/** Follows the setting as it changes; cheap enough to ask every frame. */
export function prefersReducedMotion(): boolean {
  const { lessMovement } = storeApi.getState();
  return lessMovement === 'device' ? !!device?.matches : lessMovement === 'on';
}
