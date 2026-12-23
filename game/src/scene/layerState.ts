// scene/layerState.ts — which tier scenes are on screen, and what is moving.
// PURE (no React), unit-tested in src/test/engine/layer_state.test.ts.
//
// Normally one layer. During a tier-up the new tier's layer is ADDED beside the
// old one; when the move ends the old one goes and the new one stays mounted
// under the same id. Nothing remounts at the end, so nothing can pop.
//
// A tier-up with an authored cinematic (T1→T2) is the exception: the cinematic
// replaces the scene while it plays, then the new tier mounts.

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
  cinematic: TierUp | null;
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
  hasCinematic: (up: TierUp) => boolean;
}

export function initialLayers(tier: number): LayerState {
  return { current: { id: 1, tier }, incoming: null, cinematic: null, handled: null };
}

const isMoving = (s: LayerState) => s.incoming !== null || s.cinematic !== null;

const nextLayer = (s: LayerState, tier: number): Layer => ({
  id: Math.max(s.current.id, s.incoming?.id ?? 0) + 1,
  tier,
});

/** The transition finished (or a newer one needs the stage). */
export function settle(s: LayerState): LayerState {
  if (!isMoving(s)) return s;
  const current = s.incoming ?? nextLayer(s, s.cinematic!.toTier);
  return { ...s, current, incoming: null, cinematic: null };
}

function cutTo(s: LayerState, tier: number): LayerState {
  if (!isMoving(s) && s.current.tier === tier) return s;
  return { ...s, current: nextLayer(s, tier), incoming: null, cinematic: null };
}

/** Bring the layers in line with the engine. Returns `s` itself if unchanged. */
export function syncLayers(s: LayerState, input: LayerInput): LayerState {
  const { tier, forced, tierUp, hasCinematic } = input;
  const key = tierUp ? `${tierUp.fromTier}->${tierUp.toTier}` : null;
  const seen = s.handled === key ? s : { ...s, handled: key };

  if (forced) return cutTo(seen, tier);

  if (tierUp && key !== s.handled) {
    const base = settle(seen);
    return hasCinematic(tierUp)
      ? { ...base, cinematic: tierUp }
      : { ...base, incoming: nextLayer(base, tierUp.toTier) };
  }

  // No new tier-up, so a different tier means a cut: a restored save, a new
  // universe, or the dev view being released.
  const heading = seen.incoming?.tier ?? seen.cinematic?.toTier ?? seen.current.tier;
  return tier === heading ? seen : cutTo(seen, tier);
}
