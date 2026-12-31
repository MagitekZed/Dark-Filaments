// store/selectors.ts — narrow selectors (§4.5).
//
// Components subscribe with useStore(selectMass) etc. — narrow slices, no
// whole-snapshot subscriptions, so an engine tick that changes mass does not
// re-render the upgrade menu.

import { UPGRADES } from '../engine';
import type { GameStore } from './index';

// Mass: the engine's own figure plus any taps it has not counted yet (§12.2). A tap
// shows at once, and a purchase brings the counter down as soon as it is made. The first of
// them get what only the hand gives, as many as the engine says.
export const selectMass = (s: GameStore): number => {
  if (!s.snapshot) return 0;
  const { mass, mpc, hand, handFree, tapsCounted } = s.snapshot;
  const uncounted = Math.max(0, s.tapsSent - tapsCounted);
  return mass + uncounted * mpc + Math.min(uncounted, handFree) * hand;
};

// ZUSTAND v5 GOTCHA (load-bearing for every consumer): selectors that BUILD a
// new object/array each call (selectRates, selectConsolidation) — and the
// null-fallback ones that mint a fresh {} / [] when snapshot is null
// (selectLevels, selectAffordable) — MUST be consumed via useShallow:
//   const rates = useStore(useShallow(selectRates));
// A bare useStore(selectRates) returns an unstable reference each render and
// trips React's "getSnapshot should be cached to avoid an infinite loop", which
// crashes the render. Primitive selectors (selectMass/Tier/CausalConnections/
// Paused) are safe bare. This applies to the G5 chrome too.
// `hand` is what a tap of the hand brings on top of `mpc`, once a second.
export const selectRates = (s: GameStore): { mps: number; mpc: number; aps: number; hand: number } => ({
  mps: s.snapshot?.mps ?? 0,
  mpc: s.snapshot?.mpc ?? 0,
  aps: s.snapshot?.aps ?? 0,
  hand: s.snapshot?.hand ?? 0,
});

/** What comes by itself in a second, the automatic taps too. They never get what only the hand gives. */
export const byItself = ({ mps, mpc, aps }: ReturnType<typeof selectRates>): number => mps + aps * mpc;

export const selectTier = (s: GameStore): number => s.snapshot?.currentTier ?? 1;

export const selectLevels = (s: GameStore): Record<string, number> => s.snapshot?.levels ?? {};

// Ready is the gate only once the next tier's scene has come (scene/tiers/registry.ts), or the engine would go on
// and the picture could not follow. Until then the line is full and there is no button, as at the end of the last
// finished tier. (While the dev panel shows another tier, the picture does not follow the engine anyway.)
export const selectConsolidation = (s: GameStore): { value: number; threshold: number; ready: boolean } => ({
  value: s.snapshot?.consolidation ?? 0,
  threshold: s.snapshot?.consolidationThreshold ?? 0,
  ready: !!s.snapshot?.consolidationReady && (s.forcedTier !== null || s.tiersHere.includes(s.snapshot.currentTier + 1)),
});

export const selectAffordable = (s: GameStore): string[] => s.snapshot?.affordable ?? [];

/** Something in the list (ui/useCards.ts) is within reach that has never been bought. */
export const selectSomethingNew = (s: GameStore, cards: readonly string[]): boolean =>
  !!s.snapshot?.affordable.some((name) => !s.snapshot!.levels[name] && cards.includes(name));

/** Going on from T1 now would leave something there that could still be bought. */
export const selectLeavesSomethingInT1 = (s: GameStore): boolean =>
  selectTier(s) === 1 && UPGRADES.some((u) => u.tier === 1 && (s.snapshot?.levels[u.name] ?? 0) < u.maxLevels);

export const selectCausalConnections = (s: GameStore): number => s.snapshot?.causalConnections ?? 0;

export const selectRecentTierUp = (s: GameStore) => s.snapshot?.recentTierUp ?? null;

export const selectPaused = (s: GameStore): boolean => s.snapshot?.paused ?? false;

// Total simulated in-game seconds (1 tick = 1 s). Primitive — safe bare.
export const selectSimSeconds = (s: GameStore): number => s.snapshot?.tickCount ?? 0;

// Sim second the current tier began (for the per-tier elapsed timer). Primitive.
export const selectTierStartSec = (s: GameStore): number => s.snapshot?.tierStartSec ?? 0;

// Dev: the SceneSwitcher force-mount tier. null → CosmicCanvas falls back to the
// live engine tier (selectTier). Non-null → CosmicCanvas mounts that tier's
// scene for authoring/inspection without progressing the game. The dev slice is
// only ever set from the dev panel, which the normal build does not have: there
// this stays null (the slice still exists in the store shape, harmlessly).
export const selectForcedTier = (s: GameStore): number | null => s.forcedTier;
