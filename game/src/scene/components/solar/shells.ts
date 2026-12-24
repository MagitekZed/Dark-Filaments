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
    strength: ({ magnetosphere: m }: SolarProgress) => Math.min(1, m) * (0.4 + 0.15 * Math.max(0, m - 1)),
    /** How far behind the planet its tail can be seen, in sizes of the shell. */
    tail: ({ magnetosphere: m }: SolarProgress) => 2.5 + 0.775 * Math.max(0, m - 1),
  },
  { planet: JUPITER, size: 1.15, strength: ({ magnetosphere: m }: SolarProgress) => 0.3 * Math.max(0, m - 4), tail: () => 5.6 },
];
