// scene/components/Galaxy.tsx — the T5 galaxy, turning.
//
// The picture is components/galaxy/*. One of its arms is the one built in T4.
// Bar Structure draws the round bulge out into a bar; the nuclear ring lights once
// the bar is there to feed it. The Active Nucleus of T4 goes on shining until Sagittarius A*
// is bought. Then it goes quiet, and what is left is stars circling nothing. The other eight
// upgrades and the taps: galaxy/parts.ts.

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type * as THREE from 'three';
import { GALAXY_SPIN_RATE, GALAXY_VIEW_TILT } from '../sceneParams';
import { consumePulls } from '../feedback/pullEvents';
import { useTapOwnership } from '../feedback/tapOwner';
import { prefersReducedMotion } from '../stage/reducedMotion';
import { ARM_IN_GALAXY } from './arm/armMath';
import { BODY_NAME } from '../stage/nested';
import { useStore } from '../../store';
import { useSceneLevels } from '../hooks/useEngineScene';
import { smootherstep } from '../transitions/nestedMove';
import { createGalaxy } from './galaxy/createGalaxy';
import { createParts } from './galaxy/parts';
import { T5Shown } from './galaxy/t5Look';
import { atTheCenter } from '../flight/flightState';

// Turned so that T4's camera, riding on arm 0, comes out on the side of the disc
// this tier is seen from. The disc looks the same from any other angle.
const START_SPIN = Math.PI - ARM_IN_GALAXY.angle - 0.2;
// A long frame (a hidden tab) must not swing the disc: during T4→T5 the camera is
// riding on it.
const MAX_DT = 0.1;

// Seconds for each to arrive once bought.
const ARRIVE = { bar: 10, ring: 4, sgrA: 9, sgrAFlownTo: 1.6 };
const RING_AT = 0.9;
// How far into that of Sagittarius A* the center is quiet, and from where on the stars show.
const QUIET_AT = 0.7, STARS_FROM = 0.4;

export function Galaxy() {
  const levels = useSceneLevels();
  // Until the first engine snapshot nothing is known to be owned, which is not the
  // same as owning nothing: easing from there would replay every purchase.
  const hydrated = useStore((s) => s.snapshot !== null);
  const here = useRef<{ bar: number; ring: number; sgrA: number } | null>(null);
  const body = useRef<THREE.Group>(null);
  const { gl, size, camera } = useThree();
  const taps = useTapOwnership();
  const galaxy = useMemo(() => createGalaxy(), []);
  const parts = useMemo(() => createParts(), []), shown = useMemo(() => new T5Shown(), []);
  useEffect(() => {
    atTheCenter.galaxy = galaxy;
    return () => {
      atTheCenter.galaxy = null;
    };
  }, [galaxy]);
  // Disposed a beat after unmounting, as in T4GalacticArm: React's development
  // double-mount unmounts for an instant, while the shaders may be compiling.
  const pendingDispose = useRef<number | undefined>(undefined);
  useEffect(() => {
    window.clearTimeout(pendingDispose.current);
    return () => {
      pendingDispose.current = window.setTimeout(() => {
        galaxy.dispose();
        parts.dispose();
      }, 0);
    };
  }, [galaxy, parts]);

  useFrame(({ clock }, delta) => {
    const { pace, flying, outside } = atTheCenter;
    const dt = Math.min(delta, MAX_DT) * pace;
    if (body.current) body.current.rotation.y += dt * GALAXY_SPIN_RATE;
    if (!hydrated) return;
    const bar = levels['Bar Structure'] ? 1 : 0, sgrA = levels['Sagittarius A*'] || flying ? 1 : 0;
    // Restored from a save, they are simply there.
    const now = (here.current ??= { bar, ring: bar, sgrA });
    now.bar = Math.min(bar, now.bar + dt / ARRIVE.bar);
    now.ring = Math.min(bar, now.ring + (now.bar >= RING_AT ? dt / ARRIVE.ring : 0));
    // Flown to without being owned (the dev panel can), it goes again.
    now.sgrA = sgrA ? Math.min(1, now.sgrA + dt / (flying ? ARRIVE.sgrAFlownTo : ARRIVE.sgrA)) : Math.max(0, now.sgrA - dt / ARRIVE.sgrA);
    galaxy.update({
      dt,
      sceneClock: clock.elapsedTime,
      look: {
        globular: levels['Globular Cluster'] ? 1 : 0,
        sgrB2: levels['Sagittarius B2'] ? 1 : 0,
        bar: smootherstep(now.bar), ring: smootherstep(now.ring), sgrA: smootherstep((now.sgrA - STARS_FROM) / (1 - STARS_FROM)),
        nucleus: levels['Active Nucleus'] ? 1 - smootherstep(now.sgrA / QUIET_AT) : 0,
      },
      bufferHeight: gl.domElement.height,
    });
    shown.step(levels, dt);
    if (taps.owned) for (const e of consumePulls()) parts.touch(e, taps.view ?? (camera as THREE.PerspectiveCamera), size.width, size.height);
    parts.update({
      dt, look: shown.look, still: prefersReducedMotion(), outside, turn: body.current?.rotation.y ?? 0,
      bufferHeight: gl.domElement.height, pixelRatio: gl.getPixelRatio(),
    });
  });
  const hang = (goesWith: Parameters<typeof parts.those>[0]) => parts.those(goesWith).map((object) => <primitive key={object.name} object={object} />);

  return (
    <>
      {hang('sky')}
      {/* tilted, so we view it three-quarters from above */}
      <group rotation={GALAXY_VIEW_TILT}>
        {hang('axis')}
        <group ref={body} name={BODY_NAME} rotation-y={START_SPIN}>
          <primitive object={galaxy.group} />
          {hang('disc')}
        </group>
      </group>
    </>
  );
}
