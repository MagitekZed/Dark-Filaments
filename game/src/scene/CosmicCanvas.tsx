// scene/CosmicCanvas.tsx — the single <Canvas> for the cosmic scene
// (scaffold §6.1 step 1 + §6.2 + §12.4).
//
// ONE canvas for every tier. It:
//   - keeps the live tier's scene mounted as a TierLayer (its own THREE.Scene,
//     its own camera rig),
//   - on a tier-up adds the new tier's layer beside the old one and lets the
//     SceneCompositor pull back from one into the other. The new layer is the
//     one that stays, so nothing remounts when the move ends. Which layers exist
//     is decided by the pure reducer in layerState.ts,
//   - or, for a tier-up with an authored cinematic (T1→T2), hands the stage to
//     the cinematic and mounts the new tier when it completes,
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
// store via useEngineScene. No other scene module imports engineClient (an
// ESLint rule enforces this).

import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { TierLayer, type LayerHandles } from './stage/TierLayer';
import { SceneCompositor } from './stage/SceneCompositor';
import { prefersReducedMotion } from './stage/reducedMotion';
import { prewarmForTier } from './tiers/registry';
import { initialLayers, settle, syncLayers, type TierUp } from './layerState';
import { cinematicFor } from './transitions/transitionRegistry';
import { sceneParamsForTier } from './sceneParams';
import { firePull } from './feedback/pullEvents';
import { useStore } from '../store';
import { useShallow } from 'zustand/react/shallow';
import { selectTier, selectRecentTierUp, selectForcedTier } from '../store/selectors';
// THE single sanctioned engineClient import in the scene layer (§6.2 tap wiring).
import { sendClick } from '../workers/engineClient';

const PREWARM_DELAY_MS = 3000;

const hasCinematic = (up: TierUp) =>
  cinematicFor(up.fromTier, up.toTier) !== null && !prefersReducedMotion();

export function CosmicCanvas() {
  const engineTier = useStore(selectTier);
  // The dev tier view (G6) can force any tier's scene for authoring. Only ever
  // set from the import.meta.env.DEV-gated dev route, so shipped play always
  // follows the engine. A forced view is a cut and plays no transition.
  const forcedTier = useStore(selectForcedTier);
  const recentTierUp = useStore(useShallow(selectRecentTierUp));

  const tier = forcedTier ?? engineTier;
  const forced = forcedTier != null;

  const [stage, setStage] = useState(() => initialLayers(tier));
  const handles = useRef<LayerHandles>(new Map()).current;

  // The tier-up and the new tier arrive in the same snapshot, so one reducer
  // sees both; two effects would each act on half of it.
  useEffect(() => {
    setStage((s) => syncLayers(s, { tier, forced, tierUp: recentTierUp, hasCinematic }));
  }, [tier, forced, recentTierUp]);

  // Build the next tier's scene ahead of time, between frames, once this one has
  // settled in.
  const resting = !stage.incoming && !stage.cinematic ? stage.current.tier : null;
  useEffect(() => {
    if (resting === null) return;
    const steps = [...prewarmForTier(resting + 1)];
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 60));
    let stopped = false;
    const next = () => {
      if (stopped) return;
      steps.shift()?.();
      if (steps.length > 0) idle(next);
    };
    const start = window.setTimeout(() => idle(next), PREWARM_DELAY_MS);
    return () => {
      stopped = true;
      window.clearTimeout(start);
    };
  }, [resting]);

  const handleArrived = useCallback(() => setStage(settle), []);

  // Tap surface — pointer-up on the canvas wrapper. Fires the click-feedback
  // pull burst at the tap point AND the engine CLICK (optimistic reflect +
  // worker post). The visual is independent of authoritative income so tap feel
  // is instant.
  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    firePull(e.clientX, e.clientY);
    sendClick(1);
  }, []);

  const { current, incoming, cinematic } = stage;
  const Cinematic = cinematic ? cinematicFor(cinematic.fromTier, cinematic.toTier) : null;
  const params = sceneParamsForTier(current.tier);
  const layers = incoming ? [current, incoming] : [current];

  return (
    <div
      style={{ position: 'fixed', inset: 0 }}
      onPointerUp={handlePointerUp}
    >
      <Canvas
        camera={{ position: params.cameraPosition, fov: params.cameraFov }}
        dpr={[1, 2]}
        // logarithmicDepthBuffer intentionally OFF (see header note) — standard
        // depth is consistent across built-in + custom-shader materials.
        gl={{ antialias: true }}
      >
        <color attach="background" args={['#000']} />

        {Cinematic ? (
          // It carries its own Bloom and drives the canvas camera, which the
          // compositor has kept at the live pose.
          <Cinematic onComplete={handleArrived} />
        ) : (
          <>
            {layers.map((l) => (
              <TierLayer key={l.id} id={l.id} tier={l.tier} handles={handles} newest={l === layers.at(-1)} />
            ))}
            <SceneCompositor
              handles={handles}
              currentId={current.id}
              incomingId={incoming?.id ?? null}
              onArrived={handleArrived}
            />
          </>
        )}
      </Canvas>
    </div>
  );
}
