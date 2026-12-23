// scene/stage/reducedMotion.ts — the system "reduce motion" setting. Tier-ups
// become a short dissolve with nothing moving, including T1→T2.

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}
