// dwarf/arcs.ts — where around the dark mass the light of what lies behind it is bent into
// arcs. PURE. Once for the taps and once for the picture: keep the two the same.

import { MathUtils } from 'three';

/** Where the bent light shows, 0..1, by the angle around the ring: one arc at the lower left,
 *  where a phone has it in view, and others where the sources behind line up less well. The
 *  higher the level of Subhalo, the farther around they all reach. They sway a little, as
 *  the line of sight does. */
export function arcsAt(a: number, t: number, level: number): number {
  const linedUp = 0.5 + 0.34 * Math.sin(a * 2 - 0.35 + 0.4 * Math.sin(t * 0.05)) + 0.24 * Math.sin(a * 3 + 1.83 + 0.4 * Math.sin(t * 0.037)) + 0.13 * Math.sin(a * 7 + 0.6);
  const least = 0.62 - 0.036 * level;
  return MathUtils.smoothstep(linedUp, least, least + 0.45);
}

export const ARCS_AT = /* glsl */ `
float arcsAt(float a, float t, float level) {
  float linedUp = 0.5 + 0.34 * sin(a * 2.0 - 0.35 + 0.4 * sin(t * 0.05)) + 0.24 * sin(a * 3.0 + 1.83 + 0.4 * sin(t * 0.037)) + 0.13 * sin(a * 7.0 + 0.6);
  float least = 0.62 - 0.036 * level;
  return smoothstep(least, least + 0.45, linedUp);
}
`;
