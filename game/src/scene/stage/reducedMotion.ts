// scene/stage/reducedMotion.ts — the system "reduce motion" setting. Tier-ups
// become a short dissolve with nothing moving, including T1→T2.

const setting = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : undefined;

/** Follows the setting as it changes; cheap enough to ask every frame. */
export const prefersReducedMotion = (): boolean => !!setting?.matches;
