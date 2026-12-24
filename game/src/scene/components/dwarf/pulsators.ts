// dwarf/pulsators.ts — the RR Lyrae stars of the T3 dwarf: where they are, and the curve
// their light follows. PURE.

export const MAX_PULSATORS = 14;

function hash01(x: number): number {
  const y = Math.sin(x) * 43758.5453;
  return y - Math.floor(y);
}

export interface Pulsator {
  pos: [number, number, number];
  /** Linear colour, and its brightness. */
  base: [number, number, number];
  baseB: number;
  /** Seconds, and share of it already gone at the start. */
  period: number;
  phase: number;
}

/** @param radius half-extent they are scattered within */
export function pulsatorStars(radius: number): Pulsator[] {
  return Array.from({ length: MAX_PULSATORS }, (_, i) => {
    // Concentrated toward the core (where the old population is densest).
    const r = radius * Math.pow(hash01(i * 4.7 + 0.9), 0.7);
    const phi = hash01(i * 2.3 + 3.1) * Math.PI * 2;
    const cosTheta = hash01(i * 6.1 + 1.4) * 2 - 1;
    const sinTheta = Math.sqrt(1 - cosTheta * cosTheta);
    // Pale blue-white instability-strip color, slight per-star variance.
    const warm = hash01(i * 8.9 + 2.7);
    return {
      pos: [r * sinTheta * Math.cos(phi), r * cosTheta * 0.72, r * sinTheta * Math.sin(phi) * 0.9],
      base: [0.78 + warm * 0.18, 0.84 + warm * 0.10, 1.0],
      baseB: 0.9 + hash01(i * 5.5 + 0.4) * 0.5,
      // 2.2–4.6 s (the ~0.2–1.0 day range, sped up to read).
      period: 2.2 + hash01(i * 3.3 + 5.5) * 2.4,
      phase: hash01(i * 1.9 + 7.2),
    };
  });
}

/** Visible pulsators at a level — sqrt curve (L1≈4, L25≈10, L99≈14). */
export function countForLevel(level: number): number {
  if (level <= 0) return 0;
  return Math.max(1, Math.min(MAX_PULSATORS, Math.round(2 + Math.sqrt(level) * 1.55)));
}

/** RRab light curve over p in [0,1): steep rise to a sharp peak, then a slow decline.
 *  A brightness multiplier in about [0.35, 1.7]. */
export function lightCurve(p: number): number {
  if (p < 0.13) {
    // fast rise
    const t = p / 0.13;
    return 0.35 + (1.7 - 0.35) * (t * t * (3 - 2 * t));
  }
  // slow decline with a faint shoulder
  const t = (p - 0.13) / 0.87;
  const decline = 1.7 - (1.7 - 0.35) * Math.pow(t, 0.85);
  const shoulder = 0.10 * Math.sin(t * Math.PI); // gentle hump mid-decline
  return Math.max(0.30, decline + shoulder);
}
