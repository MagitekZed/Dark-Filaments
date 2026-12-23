// solar/solarNow.ts — the solar system as it is this frame, for every part that draws
// it and for both scenes that show it. T1 and T2 read the one state here, so a purchase
// still arriving when the tier is left goes on arriving in the next.

import * as THREE from 'three';
import { useStore } from '../../../store';
import { prefersReducedMotion } from '../../stage/reducedMotion';
import { smootherstep } from '../../transitions/nestedMove';
import { stepProgress, type SolarProgress } from './progress';
import { orbitAngle } from './planets';
import { SHELLS } from './shells';

/** Slower frames than this do not carry an arrival further (a hitch, a hidden tab). */
const MAX_DT = 0.1;
/** Seconds after the sheet has closed before anything starts. */
const AFTER_SHEET = 0.25;
/** Nobody has looked for this long: whatever is owned is simply there. */
const UNSEEN_SECONDS = 5;

/** x: how far out the light of First Photons has got. y: how much of it there is. */
const light = new THREE.Vector2(0, 0);

/** Uniforms every part shares, by reference: written here once a frame. */
export const FRAME = {
  uTime: { value: 0 },
  /** Half the drawing buffer, in pixels. */
  uHalf: { value: new THREE.Vector2(1, 1) },
  uLight: { value: light },
  /** x: how far out the heliopause has been carried, 1 = all the way. y: how much of it
   *  is there. z: how bright its arrival still is. */
  uShell: { value: new THREE.Vector3(0, 0, 0) },
  /** How far out the first of the wind, and its latest gust, have got. */
  uWindFront: { value: new THREE.Vector2() },
  /** xyz: a planet the wind goes around. w: how far in front of it. */
  uHollows: { value: SHELLS.map(() => new THREE.Vector4()) },
};

/** Seconds into its arrival when the new light leaves the sun, out of 9, and its speed. */
const LEAVES_AT = 2.2 / 9, LIGHT_SPEED = 4.2;

/** Whether the Earth is in the picture, by whoever draws it. */
export const earth = { inView: true };

let progress: SolarProgress | null = null;
let time = -Infinity;
let sinceCovered = Infinity;

/** null until the engine has said what is owned. */
export function solarNow(clock: THREE.Clock, gl: THREE.WebGLRenderer): SolarProgress | null {
  const now = clock.elapsedTime;
  if (now === time) return progress;
  const { snapshot, sheetOpen } = useStore.getState();
  if (!snapshot) return null;
  const since = now - time, dt = THREE.MathUtils.clamp(since, 0, MAX_DT);
  time = now;
  sinceCovered = sheetOpen ? 0 : sinceCovered + dt;
  const seen = since >= 0 && since < UNSEEN_SECONDS;
  progress = stepProgress(seen ? progress : null, snapshot.levels, { covered: sinceCovered < AFTER_SHEET, earth: !earth.inView }, dt);

  FRAME.uTime.value = now;
  FRAME.uHalf.value.set(gl.domElement.width / 2, gl.domElement.height / 2);
  FRAME.uWindFront.value.set(progress.windFront, progress.gust);
  for (const [i, { planet, size, strength }] of SHELLS.entries()) {
    const a = orbitAngle(planet)(now);
    FRAME.uHollows.value[i].set(Math.cos(a) * planet.orbitRadius, 0, Math.sin(a) * planet.orbitRadius, size * Math.min(1, 4 * strength(progress)));
  }
  const still = prefersReducedMotion();
  const { photons, heliopause } = progress;
  light.set(photons >= 1 || still ? 1e3 : Math.max(0, photons - LEAVES_AT) * 9 * LIGHT_SPEED, still ? smootherstep(photons) : photons > LEAVES_AT ? 1 : 0);
  // Out fast, then settling back a little from where it overshot.
  const out = 1 - (1 - heliopause) ** 3 * Math.cos(heliopause * 3.6);
  FRAME.uShell.value.set(still ? 1 : out, still ? smootherstep(heliopause) : Math.min(1, heliopause * 8), (1 - heliopause) ** 1.5);
  return progress;
}
