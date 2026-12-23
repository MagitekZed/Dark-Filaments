// components/seeded.ts — repeatable randomness. PURE.
//
// Scenery that appears in more than one scene (the star shells, the Milky Way,
// the belts and dust) must come out the same every time it is mounted, or the
// whole sky reshuffles whenever one scene hands over to another.

/** Small fast seeded generator, 0..1. */
export function seeded(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Approximately normal, clamped to 3 sigma. */
export function gaussian(rand: () => number): number {
  const a = Math.max(rand(), 1e-6);
  return Math.max(-3, Math.min(3, Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * rand())));
}
