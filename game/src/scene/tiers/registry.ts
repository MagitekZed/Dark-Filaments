// scene/tiers/registry.ts — tier number → scene component map (scaffold §3).
//
// This is the attach point for T7–T11: as each tier's scene is
// authored, add its component here and the CosmicCanvas mounts it automatically
// when selectTier returns that number. Tiers without an authored scene fall
// back to DefaultTierScene (a quiet deep field) so the canvas always renders
// something rather than a black void.
//
// Pure mapping — no <Canvas>, no engine import. CosmicCanvas reads selectTier
// (store) and looks the component up here.

import type { ComponentType } from 'react';
import { T1SolarSystem } from './T1SolarSystem';
import { T2StellarNeighborhood } from './T2StellarNeighborhood';
import { T3DwarfSpheroidal } from './T3DwarfSpheroidal';
import { T4GalacticArm } from './T4GalacticArm';
import { T5Galaxy } from './T5Galaxy';
import { T6LocalGroup } from './T6LocalGroup';
import { DefaultTierScene } from './DefaultTierScene';
import { armPrewarm } from '../components/arm/armBuffers';
import { galaxyPrewarm } from '../components/galaxy/galaxyBuffers';
import { groupPrewarm } from '../components/localGroup/createGroup';

// A tier scene is a component that returns INNER Canvas content (no Canvas of
// its own). It takes no props: it reads engine state via the scene hooks
// (useSceneLevels, useNamedOneShots).
export type TierScene = ComponentType;

export const TIER_SCENES: Record<number, TierScene> = {
  1: T1SolarSystem,
  2: T2StellarNeighborhood,
  3: T3DwarfSpheroidal,
  4: T4GalacticArm,
  5: T5Galaxy,
  6: T6LocalGroup,
  // 7–11 attach here as authored.
};

// Slow one-time setup for a tier's scene, in small steps. CosmicCanvas runs a
// tier's steps in idle moments while the player is still in the tier before, so
// the tier-up itself has nothing left to build. A visit runs those of its first
// scene before it opens. What is there already costs nothing.
function* oneByOne(steps: ReadonlyArray<() => unknown>): Generator<void> {
  for (const step of steps) {
    step();
    yield;
  }
}
const PREWARM: Record<number, () => Generator<void>> = {
  4: () => oneByOne(armPrewarm),
  5: () => oneByOne(galaxyPrewarm),
  // Our galaxy is in it, as T5 left it.
  6: function* () {
    yield* oneByOne(galaxyPrewarm);
    yield* groupPrewarm();
  },
};

/** Each next() does one step. */
export function prewarmForTier(tier: number): Generator<void> {
  return (PREWARM[tier] ?? (() => oneByOne([])))();
}

export function sceneForTier(tier: number): TierScene {
  return TIER_SCENES[tier] ?? DefaultTierScene;
}
