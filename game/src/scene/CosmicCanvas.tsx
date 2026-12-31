// scene/CosmicCanvas.tsx — the single canvas for the cosmic scene
// (scaffold §6.1 step 1 + §6.2 + §12.4).
//
// ONE canvas for every tier. It:
//   - keeps the live tier's scene mounted as a TierLayer (its own THREE.Scene,
//     its own camera rig),
//   - on a tier-up adds the new tier's layer beside the old one and lets the
//     SceneCompositor pull back from one into the other. The new layer is the
//     one that stays, so nothing remounts when the move ends. Which layers exist
//     is decided by the pure reducer in layerState.ts,
//   - hosts the tap surface: a pointer-up on the canvas wrapper fires the
//     click-feedback pull burst AND the engine CLICK.
//
// Depth buffer (revises Decision 8 / §12.4, 2026-05-23): logarithmicDepthBuffer
// is OFF. It had been enabled for forward-looking extreme-scale precision, but
// the absorbed scenes use custom ShaderMaterials (Star/Planet) that don't
// implement log-depth, while built-in materials (e.g. the prominence points) do
// — two incompatible depth encodings in one buffer, which broke depth tests
// (prominences drew over a transiting planet). The scenes are stylized and
// bounded per tier (the extreme span is handled across tiers via transitions,
// not in one frame), so standard depth is correct-by-default and needs no
// per-shader cooperation. Re-introduce log-depth scoped to a scene only if one
// ever genuinely needs single-frame extreme precision — and make its shaders
// log-depth-aware then.
//
// §12.7 — the scene reads the STORE, never the Worker. THE ONE EXCEPTION is the
// tap-handler wiring here: CosmicCanvas is the single sanctioned point that
// imports engineClient (sendClick). Tier/levels/transition all come from the
// store. No other scene module imports engineClient (an ESLint rule enforces this).

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { building, comingUp } from './stage/drawing';
import type { LayerHandles } from './stage/layerHandle';
import { TierLayer } from './stage/TierLayer';
import { SceneCompositor } from './stage/SceneCompositor';
import { Stage } from './stage/Stage';
import { hasScene, loadTier } from './tiers/registry';
import { initialLayers, onStage, settle, syncLayers, type LayerState } from './layerState';
import { sceneParamsForTier } from './sceneParams';
import { firePull } from './feedback/pullEvents';
import { centerFlight } from './flight/flightState';
import { useStore } from '../store';
import { useShallow } from 'zustand/react/shallow';
import { selectTier, selectRecentTierUp, selectForcedTier } from '../store/selectors';
// THE single sanctioned engineClient import in the scene layer (§6.2 tap wiring).
import { sendClick } from '../workers/engineClient';

const PREWARM_DELAY_MS = 3000;
/** So long at a time a scene is built before the page has its turn again. */
const BUILD_MS = 12;

/** Fetches a tier's scene and builds what takes long of it, a little at a time. Returns what stops it. */
function build(tier: number, then: () => void): () => void {
  let later: number | undefined, stopped = false;
  void loadTier(tier).then(({ prewarm }) => {
    const work = prewarm?.();
    const go = () => {
      if (stopped) return;
      for (const until = performance.now() + BUILD_MS; performance.now() < until; ) {
        if (!work || work.next().done) return then();
      }
      later = window.setTimeout(go);
    };
    go();
  });
  return () => {
    stopped = true;
    window.clearTimeout(later);
  };
}

export function CosmicCanvas() {
  const engineTier = useStore(selectTier);
  // The dev tier view (G6) can force any tier's scene for authoring. Only ever
  // set from the dev panel, which the normal build does not have, so shipped play always
  // follows the engine. A forced view is a cut and plays no transition.
  const forcedTier = useStore(selectForcedTier);
  const recentTierUp = useStore(useShallow(selectRecentTierUp));

  const tier = forcedTier ?? engineTier;
  const forced = forcedTier != null;
  const known = useStore((s) => s.snapshot !== null) || forced;

  const [stage, setStage] = useState<LayerState | null>(null);
  const handles = useRef<LayerHandles>(new Map()).current;

  // Nothing is planned until the engine has said where the universe is.
  // The tier-up and the new tier arrive in the same snapshot, so one reducer
  // sees both; two effects would each act on half of it.
  useEffect(() => {
    if (known) setStage((s) => syncLayers(s ?? initialLayers(tier), { tier, forced, tierUp: recentTierUp }));
  }, [known, tier, forced, recentTierUp]);

  const [built, setBuilt] = useState<readonly number[]>([]);
  const { layers, missing } = onStage(stage, built);
  useEffect(() => {
    if (missing) return build(missing, () => setBuilt((tiers) => [...tiers, missing]));
  }, [missing]);

  // From the start until the first scene is there, and again when another one is put on stage that has to come first.
  const dark = !layers.length;
  useLayoutEffect(() => {
    if (dark) comingUp.now = true;
  }, [dark]);
  useLayoutEffect(() => () => { comingUp.now = false; }, []);

  // Fetch the next tier's scene ahead of time, and build it between frames, once this one has settled in.
  const resting = stage && !stage.incoming ? layers[0]?.tier : undefined;
  useEffect(() => {
    if (!resting || !hasScene(resting + 1)) return;
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 60));
    let stopped = false;
    const start = window.setTimeout(() => void loadTier(resting + 1).then(({ prewarm }) => {
      const work = prewarm?.();
      const next = () => {
        if (stopped) return;
        building.now = !!work && !work.next().done;
        if (building.now) idle(next);
      };
      idle(next);
    }), PREWARM_DELAY_MS);
    // Consolidate waits for it. Whoever comes back to a full line may go on at once.
    if (useStore.getState().snapshot?.consolidationReady) void loadTier(resting + 1);
    return () => {
      stopped = true;
      building.now = false;
      window.clearTimeout(start);
    };
  }, [resting]);

  const handleArrived = useCallback(() => setStage((s) => s && settle(s)), []);

  // Tap surface — pointer-up on the canvas wrapper. Fires the click-feedback
  // pull burst at the tap point AND the engine CLICK (optimistic reflect +
  // worker post). The visual is independent of authoritative income so tap feel
  // is instant.
  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const { freeOrbit, appView } = useStore.getState();
    // Dev free-look: the pointer is turning the camera, not tapping. On the title
    // the universe has not begun, so a tap there earns nothing.
    if (freeOrbit || appView === 'title') return;
    firePull(e.clientX, e.clientY, e.pointerType === 'touch');
    sendClick(1);
    centerFlight.now?.tapped(e.clientX, e.clientY);
  }, []);

  const params = sceneParamsForTier(stage?.current.tier ?? tier);

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: '#000' }}
      onPointerUp={handlePointerUp}
    >
      <Stage camera={{ position: params.cameraPosition, fov: params.cameraFov }}>
        <color attach="background" args={['#000']} />

        {layers.map((l) => (
          <TierLayer key={l.id} id={l.id} tier={l.tier} handles={handles} newest={l === layers.at(-1)} />
        ))}
        <SceneCompositor
          handles={handles}
          currentId={layers[0]?.id ?? null}
          incomingId={stage?.incoming?.id ?? null}
          onArrived={handleArrived}
        />
      </Stage>
    </div>
  );
}
