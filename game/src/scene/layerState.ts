// scene/layerState.ts — which tier scenes are on screen, and what is moving.
// PURE (no React), unit-tested in src/test/engine/layer_state.test.ts.
//
// Normally one layer. During a tier-up the new tier's layer is ADDED beside the
// old one; when the move ends the old one goes and the new one stays mounted
// under the same id. Nothing remounts at the end, so nothing can pop.

export interface Layer {
  id: number;
  tier: number;
}

export interface TierUp {
  fromTier: number;
  toTier: number;
}

export interface LayerState {
  current: Layer;
  incoming: Layer | null;
  /** The tier-up already acted on, so one that repeats plays once. */
  handled: string | null;
}

export interface LayerInput {
  /** The tier that should be on screen. */
  tier: number;
  /** Dev tier view: swap straight to it, no transition. */
  forced: boolean;
  /** The engine's tier-up rider. Present for one snapshot, then null. */
  tierUp: TierUp | null;
}

export function initialLayers(tier: number): LayerState {
  return { current: { id: 1, tier }, incoming: null, handled: null };
}

const nextLayer = (s: LayerState, tier: number): Layer => ({
  id: Math.max(s.current.id, s.incoming?.id ?? 0) + 1,
  tier,
});

/** The transition finished (or a newer one needs the stage). */
export function settle(s: LayerState): LayerState {
  return s.incoming ? { ...s, current: s.incoming, incoming: null } : s;
}

function cutTo(s: LayerState, tier: number): LayerState {
  if (!s.incoming && s.current.tier === tier) return s;
  return { ...s, current: nextLayer(s, tier), incoming: null };
}

/** Which layers have their scene on stage, and the tier that still has to be built for the next one to come.
 *  Every scene comes once its file is there (tiers/registry.ts) and what takes long to build of it. A tier-up can
 *  arrive before the first scene of a visit has: it loses nothing by that, because its layer waits, too. */
export function onStage(s: LayerState | null, built: readonly number[]): { layers: Layer[]; missing: number | undefined } {
  if (!s || !built.includes(s.current.tier)) return { layers: [], missing: s?.current.tier };
  if (!s.incoming) return { layers: [s.current], missing: undefined };
  if (!built.includes(s.incoming.tier)) return { layers: [s.current], missing: s.incoming.tier };
  return { layers: [s.current, s.incoming], missing: undefined };
}

/** Bring the layers in line with the engine. Returns `s` itself if unchanged. */
export function syncLayers(s: LayerState, input: LayerInput): LayerState {
  const { tier, forced, tierUp } = input;
  const key = tierUp ? `${tierUp.fromTier}->${tierUp.toTier}` : null;
  const seen = s.handled === key ? s : { ...s, handled: key };

  if (forced) return cutTo(seen, tier);

  if (tierUp && key !== s.handled) {
    const base = settle(seen);
    return { ...base, incoming: nextLayer(base, tierUp.toTier) };
  }

  // No new tier-up, so a different tier means a cut: a restored save, a new
  // universe, or the dev view being released.
  const heading = seen.incoming?.tier ?? seen.current.tier;
  return tier === heading ? seen : cutTo(seen, tier);
}
