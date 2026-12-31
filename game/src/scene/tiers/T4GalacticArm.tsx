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
// A tap answers to what it touches (arm/armTouches.ts) and sends motes into the arm
// (arm/armMotes.ts). The two upgrades that strengthen it show in them: Proper Motion gives
// more motes, with longer trails, carried farther; Sagittarius B2 makes those of the arm, the
// disc and Sagittarius B2 itself stars being born, deep pink until each lights up blue-white.
//
// Reads the STORE only (§12.7) — no engineClient import.

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { DeepStarfield } from '../components/DeepStarfield';
import { places } from '../places/arm';
import { drawing } from '../stage/drawing';
import { SkyBackdrop } from '../stage/SkyBackdrop';
import { armPrewarm } from '../components/arm/armBuffers';
import { createArm, ARM_SAMPLES } from '../components/arm/createArm';
import { consumePulls } from '../feedback/pullEvents';
import { useTapOwnership } from '../feedback/tapOwner';
import { useSceneLevels } from '../hooks/useEngineScene';
import { useStore } from '../../store';
import type { Tier } from './registry';

// The disc the arm lies in, and how near to the camera and how far from it a tap can
// glow: during a tier-up the camera is close, or looks past the disc.
const DISC = new THREE.Plane(new THREE.Vector3(0, 1, 0));
const NEAREST_TAP = 12;
const FARTHEST_TAP = 130;
// The sky turns because we ride with the arm. It follows the camera, not the
// galaxy: its shell is only 100-240 units wide and we sit 100 units out.
const SKY_TURN = 0.0012;
// A slow frame (tab switch, mount) should not fast-forward the scene.
const MAX_DT = 0.1;

function T4GalacticArm() {
  const levels = useSceneLevels();
  // Until the first engine snapshot nothing is known to be owned, which is not
  // the same as owning nothing: easing from there would replay every purchase.
  const hydrated = useStore((s) => s.snapshot !== null);
  const plain = useStore((s) => s.plainTaps);
  const taps = useTapOwnership();
  const { camera, size } = useThree();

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

  useFrame(({ clock }, delta) => {
    if (!hydrated) return;

    if (taps.owned) {
      const eye = taps.view ?? camera;
      for (const e of consumePulls()) {
        tmp.ndc.set((e.screenX / size.width) * 2 - 1, 1 - (e.screenY / size.height) * 2);
        tmp.ray.setFromCamera(tmp.ndc, eye);
        // The stretch of arm nearest the finger ON SCREEN is the one that takes the motes in.
        const aspect = size.width / size.height;
        let best = ARM_SAMPLES[0], bestD = Infinity;
        for (const sample of ARM_SAMPLES) {
          tmp.p.copy(sample.at).project(eye);
          if (tmp.p.z > 1) continue;
          const d = ((tmp.p.x - tmp.ndc.x) * aspect) ** 2 + (tmp.p.y - tmp.ndc.y) ** 2;
          if (d < bestD) { bestD = d; best = sample; }
        }
        const depth = tmp.ray.ray.distanceToPlane(DISC) ?? Infinity;
        const hit = tmp.ray.ray.at(THREE.MathUtils.clamp(depth, NEAREST_TAP, FARTHEST_TAP), tmp.hit);
        if (plain) arm.tap(hit, best.s);
        else arm.touch(e, eye as THREE.PerspectiveCamera, size.width, size.height, hit, best.s);
      }
    }

    const dt = Math.min(delta, MAX_DT);
    arm.update({ dt, sceneClock: clock.elapsedTime, levels, bufferHeight: drawing.height, pixelRatio: drawing.ratio });
  });

  return (
    <>
      <SkyBackdrop follow turning={-SKY_TURN}>
        <DeepStarfield opacity={0.6} />
      </SkyBackdrop>
      <primitive object={arm.group} />
    </>
  );
}

export const tier: Tier = {
  Scene: T4GalacticArm,
  *prewarm() {
    for (const step of armPrewarm) yield step();
  },
  places,
};
