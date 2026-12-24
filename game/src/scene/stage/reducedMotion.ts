// scene/stage/reducedMotion.ts — the system "reduce motion" setting. Tier-ups
// become a short dissolve with nothing moving, including T1→T2.

// The tests run without a window.
const setting = (globalThis as { matchMedia?(query: string): { matches: boolean } }).matchMedia?.('(prefers-reduced-motion: reduce)');

/** Follows the setting as it changes; cheap enough to ask every frame. */
export const prefersReducedMotion = (): boolean => !!setting?.matches;
