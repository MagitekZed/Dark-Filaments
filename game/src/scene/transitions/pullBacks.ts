// scene/transitions/pullBacks.ts — what each tier-up pulls back from and into.
//
// T1→T2 is not here: it has its own authored cinematic (T1ToT2.tsx).

import type { PullBack } from './pullBackMath';

const DEFAULT_PULL_BACK: PullBack = { focusOut: [0, 0, 0], home: [0, 0, 0], zoom: 10, seconds: 8 };

const PULL_BACKS: Record<string, Partial<PullBack>> = {
  // The stellar neighbourhood closes to a point among the old stars of the dwarf.
  '2->3': { focusOut: [0, 0, 0], home: [5, 1.5, 4], zoom: 14, seconds: 9 },
};

export function pullBackFor(fromTier: number, toTier: number): PullBack {
  return { ...DEFAULT_PULL_BACK, ...PULL_BACKS[`${fromTier}->${toTier}`] };
}
