// Two players at the moment they enter T6 (with T5's quieter numbers), from the middle of sixty
// simulated ones each. Not a test file itself.

import { applyTierUp, freshEngineState } from '../../workers/engineCore';
import type { EngineState } from '../../engine';

export type Arrival6 = { mass: number; levels: Record<string, number> };

/** Bought only what each next tier needed. */
export const LITTLE6: Arrival6 = { mass: 4.98e11, levels: {"Solar Wind":15,"Asteroid Belt":15,"Stellar Coupling":9,"Orbital Resonance":1,"Heliopause":1,"Stellar Kinematics":55,"Local Bubble":26,"Microlensing":15,"Roche Lobe Overflow":8,"Binary Partner":1,"Peculiar Velocity":1,"Open Cluster":1,"Population II":13,"Subhalo":10,"RR Lyrae":7,"Orphan Stream":1,"Sculptor Dwarf":1,"Sagittarius Stream":1,"Dust Lane Density":17,"HII Region":66,"Proper Motion":19,"Spiral Density Wave":15,"Galactic Bulge":7,"Sagittarius B2":1,"Active Nucleus":1,"Galactic Rotation":35,"Stellar Halo":35,"Galactic Coupling":21,"Galactic Fountain":15,"Bar Structure":1,"Sagittarius A*":1,"Dark Matter Halo":1} };

/** Bought everything. */
export const MUCH6: Arrival6 = { mass: 5.15e12, levels: {"Solar Wind":13,"Asteroid Belt":13,"Stellar Coupling":8,"Magnetosphere":5,"Orbital Resonance":1,"Heliopause":1,"First Photons":1,"Stellar Kinematics":58,"Local Bubble":26,"Microlensing":16,"Roche Lobe Overflow":9,"Brown Dwarf":5,"Binary Partner":1,"Peculiar Velocity":1,"Open Cluster":1,"Moving Group":1,"Wolf-Rayet Star":3,"Population II":20,"Subhalo":10,"RR Lyrae":7,"Velocity Dispersion":5,"Orphan Stream":1,"Sculptor Dwarf":1,"Draco Dwarf":1,"Sagittarius Stream":1,"Dust Lane Density":30,"HII Region":75,"Proper Motion":28,"Spiral Density Wave":22,"High-Velocity Cloud":5,"Galactic Bulge":7,"Sagittarius B2":1,"Globular Cluster":1,"Active Nucleus":1,"Galactic Rotation":35,"Stellar Halo":35,"Galactic Coupling":21,"Galactic Fountain":16,"Satellite Galaxies":5,"Bar Structure":1,"Fermi Bubbles":1,"Sagittarius A*":1,"Hot Coronal Halo":1,"Dark Matter Halo":1} };

export function inT6({ mass, levels }: Arrival6, tier = 6): EngineState {
  const s = freshEngineState(0);
  s.mass = mass;
  Object.assign(s.levels, levels);
  while (s.currentTier < tier) {
    s.consolidation = s.consolidationThreshold;
    applyTierUp(s);
  }
  return s;
}
