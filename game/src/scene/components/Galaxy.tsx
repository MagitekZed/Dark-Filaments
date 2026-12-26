// scene/components/Galaxy.tsx — the T5 galaxy, turning.
//
// The picture is components/galaxy/*. One of its arms is the one built in T4. What of it is there:
// galaxy/home.ts.

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type * as THREE from 'three';
import { consumePulls } from '../feedback/pullEvents';
import { useTapOwnership } from '../feedback/tapOwner';
import { drawing } from '../stage/drawing';
import { prefersReducedMotion } from '../stage/reducedMotion';
import { useStore } from '../../store';
import { useSceneLevels } from '../hooks/useEngineScene';
import { HomeGalaxy, homeOfT5 } from './galaxy/home';
import { firstToCome } from '../flight/first';
import { useMove } from '../moves/moveState';
import { atTheCenter } from '../flight/flightState';

// A long frame (a hidden tab) must not swing the disc: during T4→T5 the camera is
// riding on it.
const MAX_DT = 0.1;
/** Back from the center, a tap is answered again from here on (`outside` in flightState.ts). */
const ALL_BUT_THERE = 0.8;

export function Galaxy() {
  const levels = useSceneLevels();
  // Until the first engine snapshot nothing is known to be owned, which is not the
  // same as owning nothing: easing from there would replay every purchase.
  const hydrated = useStore((s) => s.snapshot !== null);
  const { size, camera } = useThree();
  const taps = useTapOwnership();
  const home = useMemo(() => new HomeGalaxy(), []);
  useEffect(() => {
    atTheCenter.galaxy = home.disc;
    homeOfT5.now = home;
    return () => {
      atTheCenter.galaxy = homeOfT5.now = null;
    };
  }, [home]);
  // Disposed a beat after unmounting, as in T4GalacticArm: React's development
  // double-mount unmounts for an instant, while the shaders may be compiling.
  const pendingDispose = useRef<number | undefined>(undefined);
  useEffect(() => {
    window.clearTimeout(pendingDispose.current);
    return () => {
      pendingDispose.current = window.setTimeout(() => home.dispose(), 0);
    };
  }, [home]);

  useFrame(({ clock }, delta) => {
    const { pace, flying, outside, eye } = atTheCenter;
    const seconds = Math.min(delta, MAX_DT), dt = seconds * pace;
    home.turn(dt);
    if (!hydrated) return;
    // On the flight to the center a tap lights up nothing, but for its last moments, when the
    // whole galaxy is all but there again. On the way to T6 it lights up nothing either.
    const answers = useMove.getState().move === null && (!flying || (eye && outside > ALL_BUT_THERE));
    if (taps.owned) for (const e of consumePulls()) if (answers) home.parts.touch(e, eye ?? taps.view ?? (camera as THREE.PerspectiveCamera), size.width, size.height);
    home.update({
      levels, seconds, dt, sceneClock: clock.elapsedTime, still: prefersReducedMotion(), bufferHeight: drawing.height, pixelRatio: drawing.ratio,
      // Only Sagittarius A* comes as if just bought if the first flight to it was cut off, for
      // that begins again.
      outside, flying, sgrAAgain: firstToCome(),
    });
  });

  return <primitive object={home.group} />;
}
