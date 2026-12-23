// solar/shells.ts — the two planets whose magnetic field holds a hollow open in the
// wind, once Magnetosphere is owned. PURE.

import type { SolarProgress } from './progress';
import { EARTH, JUPITER } from './planets';

export const SHELLS = [
  {
    planet: EARTH,
    /** How far in front of the planet the shell stands. */
    size: 0.42,
    /** 0..1, how much of it there is. */
    strength: ({ magnetosphere: m }: SolarProgress) => Math.min(1, m) * (0.72 + 0.07 * Math.max(0, m - 1)),
  },
  { planet: JUPITER, size: 1.15, strength: ({ magnetosphere: m }: SolarProgress) => 0.3 * Math.max(0, m - 4) },
];
