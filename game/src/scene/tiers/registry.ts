// scene/tiers/registry.ts — the scenes of the tiers. In the built game each is a file of its own, with all that only
// it needs; what several of them need, the bundler puts into files they share. So the game opens with nothing but the
// tier one is in, and a tier far ahead costs nothing yet.
//
//   first.ts          asks for the tier of the save, before anything else is begun.
//   CosmicCanvas.tsx  asks for the next one soon after the present one has come to rest. In real play that is hours
//                     before it is needed.
//   bring.ts          asks again for one that does not come.
//   Consolidate       is there only once the next one has come (selectConsolidation in store/selectors.ts). Until then
//                     the line is full and there is no button, as at the end of the last finished tier.
//
// Nothing but this file may import a scene, or it is in the main file again. What the rest of the game has to know of a
// tier stands in small files beside it: sceneParams.ts, flight/flightState.ts, moves/moveState.ts.
//
// A new tier exports `tier` and gets its line in FILES. (engineering plan §3 and §11)

import type { ComponentType } from 'react';
import { storeApi } from '../../store';
import type { Places } from '../whereabouts';
import { bring } from './bring';

export interface Tier {
  /** INNER canvas content (no canvas of its own). It takes no props: it reads the engine's state from the store. */
  Scene: ComponentType;
  /** What takes long to build of it, in small steps, that of any tier whose things it shows included: a visit may
   *  begin with it. What is there already costs nothing. */
  prewarm?(): Iterator<unknown>;
  /** Where what the narrator speaks of is. */
  places?: Places;
}

const FILES: Record<number, () => Promise<{ tier: Tier }>> = {
  1: () => import('./T1SolarSystem'),
  2: () => import('./T2StellarNeighborhood'),
  3: () => import('./T3DwarfSpheroidal'),
  4: () => import('./T4GalacticArm'),
  5: () => import('./T5Galaxy'),
  6: () => import('./T6LocalGroup'),
  // T7 to T10 attach here as authored.
};
/** For a tier without a scene yet: a quiet deep field, never a black void. */
const NOT_YET = () => import('./DefaultTierScene');

export const hasScene = (tier: number): boolean => tier in FILES;

const here = new Map<number, Tier>();
const asked = new Map<number, Promise<Tier>>();

/** Asks for the scene of a tier. Never fails: one that cannot be had now comes as soon as it can. */
export function loadTier(tier: number): Promise<Tier> {
  const already = asked.get(tier);
  if (already) return already;
  const list = (which: 'tiersHere' | 'tiersLost', add: boolean) => storeApi.setState((s) => ({ [which]: [...s[which].filter((t) => t !== tier), ...(add ? [tier] : [])] }));
  // The first one of a visit is asked for a moment after the page itself has come.
  const coming = bring(FILES[tier] ?? NOT_YET, !asked.size, () => list('tiersLost', true)).then((file) => {
    here.set(tier, file.tier);
    list('tiersLost', false);
    list('tiersHere', true);
    return file.tier;
  });
  asked.set(tier, coming);
  return coming;
}

/** One that has come. */
export const tierHere = (tier: number): Tier => here.get(tier)!;
