// ui/progressLine.ts — how full the line at the top edge is. PURE; tested in
// src/test/engine/progress_line.test.ts.
//
// The line stands for the whole way so far: what the gates of all earlier tiers asked
// for, then this tier's. So it never empties. At a tier-up everything on it stays, and
// new room opens at its right end. Each gate asks for the same factor more than the one
// before, so a new tier begins at 29, 36, 38 and from then on about 40 percent.

import { DEFAULT_PARAMS } from '../engine';

/** 0..1, for this much consolidation towards this tier's threshold. */
export function filled(value: number, threshold: number): number {
  const { consolidationThreshold: first, consolidationGrowth: growth } = DEFAULT_PARAMS;
  const before = (threshold - first) / (growth - 1); // the sum of all earlier thresholds
  return (before + Math.min(value, threshold)) / (before + threshold);
}
