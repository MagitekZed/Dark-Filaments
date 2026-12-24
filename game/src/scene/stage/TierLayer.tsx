// scene/stage/TierLayer.tsx — one tier's scene, in its own THREE.Scene with its
// own camera.
//
// Keeping each tier's world separate is what lets two of them be alive at once
// during a tier-up: each keeps its own coordinates, its own camera rig, and its
// own state, and the SceneCompositor adds the two pictures together. Inside a
// layer, useThree().camera is the layer's camera, so rigs and components are
// written exactly as if they had the canvas to themselves.

import { useLayoutEffect, useMemo } from 'react';
import { createPortal, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CameraDrift, CameraSway, StaticCamera, DevOrbitControls } from '../cameraRig';
import { sceneForTier } from '../tiers/registry';
import { neighbourhoodFraming, sceneParamsForTier } from '../sceneParams';
import { TapOwnershipProvider, type TapOwnership } from '../feedback/tapOwner';
import { lookThrough } from '../whereabouts';
import { useStore } from '../../store';

export interface LayerHandle {
  tier: number;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  taps: TapOwnership;
}

/** Live layers by id. Owned by CosmicCanvas, filled by TierLayer, read by the
 *  compositor inside the frame loop (so a ref, not state). */
export type LayerHandles = Map<number, LayerHandle>;

interface TierLayerProps {
  id: number;
  tier: number;
  handles: LayerHandles;
  /** True for the newest layer: the one dev free-orbit drives. */
  newest: boolean;
}

export function TierLayer({ id, tier, handles, newest }: TierLayerProps) {
  const params = sceneParamsForTier(tier);
  const freeOrbit = useStore((s) => s.freeOrbit) && newest;

  const handle = useMemo<LayerHandle>(() => {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    // Same near/far as the R3F default camera the tiers were composed with.
    const camera = new THREE.PerspectiveCamera(params.cameraFov, 1, 0.1, 1000);
    camera.position.set(...params.cameraPosition);
    camera.lookAt(0, 0, 0);
    return { tier, scene, camera, taps: { owned: false, view: null } };
  }, [tier, params]);

  useLayoutEffect(() => {
    handles.set(id, handle);
    return () => {
      if (handles.get(id) === handle) handles.delete(id);
    };
  }, [handles, id, handle]);

  const clock = useThree((s) => s.clock);
  useLayoutEffect(() => {
    if (newest) lookThrough({ tier, camera: handle.camera, clock });
  }, [newest, tier, handle, clock]);

  const SceneComponent = sceneForTier(tier);

  return createPortal(
    <TapOwnershipProvider value={handle.taps}>
      <SceneComponent />
      {/* Per-tier camera: a bounded sway (cameraSway) > a captured inclined
          orbit (cameraDrift) > a static hold (cameraTarget) > the generic
          viewport-aware drift. All stand down while dev free-orbit has the
          camera. */}
      {params.cameraSway ? (
        <CameraSway active={!freeOrbit} framing={params.cameraSway} />
      ) : params.cameraDrift ? (
        <CameraDrift
          active={!freeOrbit}
          framing={params.cameraDrift}
          initialAzimuth={params.cameraDrift.initialAzimuth}
        />
      ) : params.cameraTarget ? (
        <StaticCamera
          active={!freeOrbit}
          position={params.cameraPosition}
          target={params.cameraTarget}
          fov={params.cameraFov}
        />
      ) : (
        <CameraDrift active={!freeOrbit} framing={tier === 2 ? neighbourhoodFraming : undefined} />
      )}
      {newest && <DevOrbitControls />}
    </TapOwnershipProvider>,
    handle.scene,
    { camera: handle.camera },
  );
}
