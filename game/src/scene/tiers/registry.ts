// scene/tiers/registry.ts — tier number → scene component map (scaffold §3).
//
// This is the attach point for T6–T11: as each tier's scene is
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
import { DefaultTierScene } from './DefaultTierScene';
import { armPrewarm } from '../components/arm/armBuffers';
import { galaxyPrewarm } from '../components/galaxy/galaxyBuffers';

// A tier scene is a component that returns INNER Canvas content (no Canvas of
// its own). It takes no props in v0.1 — it reads engine state via the scene
// hooks (useEngineScene / useNamedOneShots / useStackableDensity).
export type TierScene = ComponentType;

export const TIER_SCENES: Record<number, TierScene> = {
  1: T1SolarSystem,
  2: T2StellarNeighborhood,
  3: T3DwarfSpheroidal,
  4: T4GalacticArm,
  5: T5Galaxy,
  // 6–11 attach here as authored.
};

// Slow one-time setup for a tier's scene, in small steps. CosmicCanvas runs a
// tier's steps in idle moments while the player is still in the tier before, so
// the tier-up itself has nothing left to build.
const PREWARM: Record<number, ReadonlyArray<() => unknown>> = {
  4: armPrewarm,
  5: galaxyPrewarm,
};

export function prewarmForTier(tier: number): ReadonlyArray<() => unknown> {
  return PREWARM[tier] ?? [];
}

export function sceneForTier(tier: number): TierScene {
  return TIER_SCENES[tier] ?? DefaultTierScene;
}
