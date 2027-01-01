// sound/ground/course.ts — where the ground stands in the course of the game, and which music belongs to this universe and this
// visit. PURE. All of it can be read from any save, and nothing is kept for it.
//
//   Course  0 the sun, 6 the high point (ways.ts). A tier begins at its first number and is at its last one when its progress line is
//           full. So the ground moves only when the line does: with a purchase that fills it.
//
// Unit-tested in src/test/engine/ground_course.test.ts.

import { UPGRADES, type EngineState } from '../../engine';

/** Where each tier begins, and where it is with its line full. */
const TIERS: readonly (readonly [begins: number, full: number])[] = [[0, 0.8], [1, 1.8], [2, 2.8], [3, 3.8], [4, 4.9], [5.5, 5.9]];
/** From Andromeda on. Nothing cools before the first loss in T7, or one would hear that something is coming. */
const HIGH_POINT = 6;
const THE_HIGHEST = TIERS.length, ANDROMEDA = 'Andromeda';

const upgrade = (name: string) => UPGRADES.find((u) => u.name === name)!;
/** What fills the line of T6 before Andromeda can be bought: the cards that hers waits for. */
const BEFORE_ANDROMEDA = upgrade(ANDROMEDA).after!.map(upgrade).reduce((sum, u) => sum + u.consolidation * u.maxLevels, 0);

/** What is needed of a universe. A save has it, and so has what the engine sends. */
export type Standing = Pick<EngineState, 'currentTier' | 'consolidation' | 'consolidationThreshold' | 'levels'>;

/** The place on the course, for score.ts. `consolidation` counts from 0 in every tier. That the line on the screen begins a third full
 *  is only how it is drawn (ui/progressLine.ts), and does not count here. */
export function courseOf({ currentTier, consolidation, consolidationThreshold, levels }: Standing): number {
  if (currentTier > THE_HIGHEST || levels[ANDROMEDA] > 0) return HIGH_POINT;
  const [begins, full] = TIERS[currentTier - 1], whole = currentTier === THE_HIGHEST ? BEFORE_ANDROMEDA : consolidationThreshold;
  const share = whole > 0 ? consolidation / whole : 0;
  // In a save that was changed by hand it may be no number, and the score would look for its first tone for ever.
  return begins + (full - begins) * Math.min(1, share || 0);
}

/** The other way round, for the dev panel: in which tier it sounds as it does at this place on the course, and how far on that is to the
 *  tier's end, 0 to 1. T6 ends at the high point. */
export function colorOf(course: number): { tier: number; share: number } {
  const tier = Math.max(1, TIERS.filter(([begins]) => begins <= course).length), [begins, full] = TIERS[tier - 1], end = tier === THE_HIGHEST ? HIGH_POINT : full;
  return { tier, share: Math.min(1, (course - begins) / (end - begins)) };
}

/** Which music. `seed`: the moment in which the universe was born. It is in every save and goes along in a save code, so a universe keeps its
 *  melody wherever it is played. `visit`: how old the universe is, in seconds, when the visit begins. That counts the time away, too, so it is
 *  another number each time, and not by chance. To be asked once, when the ground begins, for the universe goes on growing older. */
export const musicOf = ({ sessionStart, tickCount }: Pick<EngineState, 'sessionStart' | 'tickCount'>): { seed: string; visit: number } =>
  ({ seed: `${sessionStart}`, visit: tickCount });
