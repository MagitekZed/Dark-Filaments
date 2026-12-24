// scene/stage/reducedMotion.ts — the system "reduce motion" setting. The view stands still
// in every tier, and tier-ups become a short dissolve with nothing moving.

// The tests run without a window.
const setting = (globalThis as { matchMedia?(query: string): { matches: boolean } }).matchMedia?.('(prefers-reduced-motion: reduce)');

/** Follows the setting as it changes; cheap enough to ask every frame. */
export const prefersReducedMotion = (): boolean => !!setting?.matches;
