// scene/tiers/T4GalacticArm.tsx — the T4 Galactic Arm scene content.
//
// INNER Canvas content only — the stage owns renderer, bloom and camera.
//
// One stretch of one spiral arm, seen from just above it: a river of young blue
// stars split by a dark dust lane and beaded with pink nebulae, curving away
// around a quiet amber center. Where T3 was round, warm and still, T4 has
// direction. Where T5 will show the whole galaxy from outside, T4 only ever
// shows this one arm.
//
// Every upgrade is a change to that picture (armLook.ts maps what is owned to how
// it looks): stackables thicken the dust, light more nebulae, set stars drifting,
// send a wave down the arm, bring clouds in; Galactic Bulge grows through seven
// states; Sagittarius B2, the Globular Cluster and the Active Nucleus appear and
// stay (CD-7).
//
// Reads the STORE only (§12.7) — no engineClient import.

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { DeepStarfield } from '../components/DeepStarfield';
import { SkyBackdrop } from '../stage/SkyBackdrop';
import { createArm, ARM_SAMPLES } from '../components/arm/createArm';
import { consumePulls } from '../feedback/pullEvents';
import { useTapOwnership } from '../feedback/tapOwner';
import { useSceneLevels } from '../hooks/useEngineScene';
import { useStore } from '../../store';

// A tap's glow and motes start within reach of the arm, even from open sky.
const TAP_REACH = 12;
// The sky turns because we ride with the arm. Centered on the camera, not the
// galaxy: its shell is only 100-240 units wide and we sit 100 units out.
const SKY_CENTER: [number, number, number] = [-3, 37, 92];
const SKY_TURN = 0.0012;
// A slow frame (tab switch, mount) should not fast-forward the scene.
const MAX_DT = 0.1;

export function T4GalacticArm() {
  const levels = useSceneLevels();
  // Until the first engine snapshot nothing is known to be owned, which is not
  // the same as owning nothing: easing from there would replay every purchase.
  const hydrated = useStore((s) => s.snapshot !== null);
  const covered = useStore((s) => s.sheetOpen);
  const taps = useTapOwnership();
  const sky = useRef<THREE.Group>(null);
  const { camera, size, gl } = useThree();

  const arm = useMemo(() => createArm(), []);
  // Disposed a beat after unmounting. React's development double-mount unmounts
  // for an instant; disposing then would pull the shaders out from under the
  // compositor while it is still compiling them.
  const pendingDispose = useRef<number | undefined>(undefined);
  useEffect(() => {
    window.clearTimeout(pendingDispose.current);
    return () => {
      pendingDispose.current = window.setTimeout(() => arm.dispose(), 0);
    };
  }, [arm]);
  const tmp = useMemo(
    () => ({ ray: new THREE.Raycaster(), ndc: new THREE.Vector2(), hit: new THREE.Vector3(), p: new THREE.Vector3() }),
    [],
  );

  useFrame((_, delta) => {
    if (!hydrated) return;

    if (taps.owned) {
      const eye = taps.view ?? camera;
      for (const e of consumePulls()) {
        tmp.ndc.set((e.screenX / size.width) * 2 - 1, 1 - (e.screenY / size.height) * 2);
        tmp.ray.setFromCamera(tmp.ndc, eye);
        // The stretch of arm nearest the finger ON SCREEN is the one that answers.
        const aspect = size.width / size.height;
        let best = ARM_SAMPLES[0], bestD = Infinity;
        for (const sample of ARM_SAMPLES) {
          tmp.p.copy(sample.at).project(eye);
          if (tmp.p.z > 1) continue;
          const d = ((tmp.p.x - tmp.ndc.x) * aspect) ** 2 + (tmp.p.y - tmp.ndc.y) ** 2;
          if (d < bestD) { bestD = d; best = sample; }
        }
        // Under the finger, at the arm's own depth, but never far from it.
        const depth = tmp.p.copy(best.at).sub(eye.position).dot(tmp.ray.ray.direction);
        tmp.ray.ray.at(Math.max(12, depth), tmp.hit);
        const away = tmp.hit.sub(best.at).length();
        tmp.hit.setLength(Math.min(away, TAP_REACH)).add(best.at);
        arm.tap(tmp.hit, best.s);
      }
    }

    const dt = Math.min(delta, MAX_DT);
    arm.update({ dt, levels, covered, bufferHeight: gl.domElement.height, pixelRatio: gl.getPixelRatio() });
    if (sky.current) sky.current.rotation.y -= SKY_TURN * dt;
  });

  return (
    <>
      <SkyBackdrop>
        <group ref={sky} position={SKY_CENTER}>
          <DeepStarfield opacity={0.6} />
        </group>
      </SkyBackdrop>
      <primitive object={arm.group} />
    </>
  );
}
