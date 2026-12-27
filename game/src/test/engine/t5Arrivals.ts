// Two players at the moment they enter T5, taken from the middle of a hundred simulated
// ones each. Since then T4 has other numbers for HII Region (2026-12-26); with them both still
// lie among the simulated players. Not a test file itself.

import { applyTierUp, freshEngineState } from '../../workers/engineCore';
import type { EngineState } from '../../engine';

const NEEDED = {
  'Solar Wind': 12, 'Asteroid Belt': 11, 'Stellar Coupling': 7, 'Orbital Resonance': 1, Heliopause: 1,
  'Stellar Kinematics': 58, 'Local Bubble': 19, Microlensing: 12, 'Roche Lobe Overflow': 5, 'Binary Partner': 1,
  'Peculiar Velocity': 1, 'Open Cluster': 1, 'Population II': 19, Subhalo: 10, 'RR Lyrae': 7, 'Orphan Stream': 1,
  'Sculptor Dwarf': 1, 'Sagittarius Stream': 1, 'Dust Lane Density': 8, 'HII Region': 66, 'Proper Motion': 18,
  'Spiral Density Wave': 15, 'Galactic Bulge': 7, 'Sagittarius B2': 1, 'Active Nucleus': 1,
};

export type Arrival = { mass: number; levels: Record<string, number> };

/** Bought only what each next tier needed. */
export const LITTLE: Arrival = { mass: 1e10, levels: NEEDED };

/** Bought everything. */
export const MUCH: Arrival = {
  mass: 2.6e11,
  levels: {
    ...NEEDED, 'Solar Wind': 13, 'Asteroid Belt': 13, 'Stellar Coupling': 8, Magnetosphere: 5, 'First Photons': 1,
    'Local Bubble': 26, Microlensing: 16, 'Roche Lobe Overflow': 9, 'Brown Dwarf': 5, 'Moving Group': 1,
    'Wolf-Rayet Star': 3, 'RR Lyrae': 8, 'Velocity Dispersion': 5, 'Draco Dwarf': 1, 'Dust Lane Density': 30,
    'Proper Motion': 21, 'Spiral Density Wave': 17, 'High-Velocity Cloud': 5, 'Globular Cluster': 1,
  },
};

/** The state on arrival, or the same player in an earlier tier with what he owned at its end. */
export function inT5({ mass, levels }: Arrival, tier = 5): EngineState {
  const s = freshEngineState(0);
  s.mass = mass;
  Object.assign(s.levels, levels);
  while (s.currentTier < tier) {
    s.consolidation = s.consolidationThreshold;
    applyTierUp(s);
  }
  return s;
}
