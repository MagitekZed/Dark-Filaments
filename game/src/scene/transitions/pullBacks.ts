// scene/transitions/pullBacks.ts — what each tier-up pulls back from and into.
//
// T1→T2 is not here: it has its own authored cinematic (T1ToT2.tsx).

import type { PullBack } from './pullBackMath';
import { ARM_HOME } from '../components/arm/armMath';

const DEFAULT_PULL_BACK: PullBack = { focusOut: [0, 0, 0], home: [0, 0, 0], zoom: 10, seconds: 8 };

const PULL_BACKS: Record<string, Partial<PullBack>> = {
  // The stellar neighbourhood closes to a point among the old stars of the dwarf.
  // Off to one side on purpose: we are among its stars, not the middle of it.
  '2->3': { home: [5.6, -4, -2.1], zoom: 14, seconds: 9 },
  // The dwarf closes to a knot of old stars just above the arm (homeStars). The
  // knot is really there, so what we were is still in the picture.
  '3->4': { home: ARM_HOME, zoom: 14, seconds: 9 },
};

export function pullBackFor(fromTier: number, toTier: number): PullBack {
  return { ...DEFAULT_PULL_BACK, ...PULL_BACKS[`${fromTier}->${toTier}`] };
}
