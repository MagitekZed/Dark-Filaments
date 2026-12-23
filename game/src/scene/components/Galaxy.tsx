// scene/components/Galaxy.tsx — the T5 galaxy, turning.
//
// The picture is components/galaxy/*. One of its arms is the one built in T4.
// Bar Structure draws the round bulge out into a bar; the nuclear ring lights once
// the bar is there to feed it. Sagittarius A* shows as stars circling nothing. (The
// other T5 upgrades are not drawn yet.)

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type * as THREE from 'three';
import { GALAXY_SPIN_RATE } from '../sceneParams';
import { ARM_IN_GALAXY } from './arm/armMath';
import { BODY_NAME } from '../stage/nested';
import { useStore } from '../../store';
import { useSceneLevels } from '../hooks/useEngineScene';
import { smootherstep } from '../transitions/nestedMove';
import { createGalaxy } from './galaxy/createGalaxy';

// Turned so that T4's camera, riding on arm 0, comes out on the side of the disc
// this tier is seen from. The disc looks the same from any other angle.
const START_SPIN = Math.PI - ARM_IN_GALAXY.angle - 0.2;
// A long frame (a hidden tab) must not swing the disc: during T4→T5 the camera is
// riding on it.
const MAX_DT = 0.1;

// Seconds for each to arrive once bought.
const ARRIVE = { bar: 10, ring: 4, sgrA: 6 };
const RING_AT = 0.9;
// The open upgrade sheet hides the center, where all of this happens, so it waits
// until a moment after the sheet has closed.
const AFTER_SHEET = 0.25;

export function Galaxy() {
  const levels = useSceneLevels();
  // Until the first engine snapshot nothing is known to be owned, which is not the
  // same as owning nothing: easing from there would replay every purchase.
  const hydrated = useStore((s) => s.snapshot !== null);
  const covered = useStore((s) => s.sheetOpen);
  const uncovered = useRef(Infinity); // seconds since the sheet closed
  const here = useRef<{ bar: number; ring: number; sgrA: number } | null>(null);
  const body = useRef<THREE.Group>(null);
  const gl = useThree((s) => s.gl);
  const galaxy = useMemo(() => createGalaxy(), []);
  // Disposed a beat after unmounting, as in T4GalacticArm: React's development
  // double-mount unmounts for an instant, while the shaders may be compiling.
  const pendingDispose = useRef<number | undefined>(undefined);
  useEffect(() => {
    window.clearTimeout(pendingDispose.current);
    return () => {
      pendingDispose.current = window.setTimeout(() => galaxy.dispose(), 0);
    };
  }, [galaxy]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, MAX_DT);
    if (body.current) body.current.rotation.y += dt * GALAXY_SPIN_RATE;
    if (!hydrated) return;
    const bar = levels['Bar Structure'] ? 1 : 0, sgrA = levels['Sagittarius A*'] ? 1 : 0;
    // Restored from a save, they are simply there.
    const now = (here.current ??= { bar, ring: bar, sgrA });
    uncovered.current = covered ? 0 : uncovered.current + dt;
    const step = uncovered.current >= AFTER_SHEET ? dt : 0;
    now.bar = Math.min(bar, now.bar + step / ARRIVE.bar);
    now.ring = Math.min(bar, now.ring + (now.bar >= RING_AT ? step / ARRIVE.ring : 0));
    now.sgrA = Math.min(sgrA, now.sgrA + step / ARRIVE.sgrA);
    galaxy.update({
      dt,
      sceneClock: clock.elapsedTime,
      look: {
        globular: levels['Globular Cluster'] ? 1 : 0,
        sgrB2: levels['Sagittarius B2'] ? 1 : 0,
        bar: smootherstep(now.bar), ring: smootherstep(now.ring), sgrA: smootherstep(now.sgrA),
      },
      bufferHeight: gl.domElement.height,
    });
  });

  return (
    <group ref={body} name={BODY_NAME} rotation-y={START_SPIN}>
      <primitive object={galaxy.group} />
    </group>
  );
}
