// solar/solarNow.ts — the solar system as it is this frame, for every part that draws
// it and for both scenes that show it. T1 and T2 read the one state here, so a purchase
// still arriving when the tier is left goes on arriving in the next.

import * as THREE from 'three';
import { useStore } from '../../../store';
import { prefersReducedMotion } from '../../stage/reducedMotion';
import { smootherstep } from '../../transitions/nestedMove';
import { startProgress, stepProgress, type SolarProgress, type Unseen } from './progress';
import { orbitAngle } from './planets';
import { SHELLS } from './shells';
import { stepAnswers } from './touches';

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
  /** The light that brings new rock into the asteroid belt. x: the angle it starts from.
   *  y: how far around it has got. z: how bright the rock behind it still is, brightest
   *  the first time. w: how much of the new rock is there. */
  uSweep: { value: new THREE.Vector4() },
  /** xyz: a planet the wind goes around. w: how far in front of it. */
  uHollows: { value: SHELLS.map(() => new THREE.Vector4()) },
};

/** Once around, and a little more so that the last of it is lit too; and the share of the
 *  sweep that takes. The rest is the belt settling. */
const AROUND = Math.PI * 2 + 0.5, SWEPT_BY = 0.62;

/** Seconds into its arrival when the new light leaves the sun, out of 9, and its speed. */
const LEAVES_AT = 2.2 / 9, LIGHT_SPEED = 4.2;

/** What the camera sees, by whoever draws the system: whether the Earth is in the
 *  picture and about to stay there, and the angle that lies straight behind the sun. */
export const view = { earth: true, behindSun: 0 };

const unseen: Unseen = { covered: false, earth: false };
let progress: SolarProgress | null = null;
let time = -Infinity;
let sinceCovered = Infinity;

/** True while the shell around the Earth is owned but has yet to begin, because the Earth
 *  is out of the picture. The narrator's line about it waits as well. */
export const shellAwaited = () => progress?.magnetosphere === 0 && !!useStore.getState().snapshot?.levels.Magnetosphere;

/** null until the engine has said what is owned. */
export function solarNow(clock: THREE.Clock, gl: THREE.WebGLRenderer): SolarProgress | null {
  const now = clock.elapsedTime;
  if (now === time) return progress;
  const { snapshot, sheetOpen } = useStore.getState();
  if (!snapshot) return null;
  const since = now - time, dt = THREE.MathUtils.clamp(since, 0, MAX_DT);
  time = now;
  sinceCovered = sheetOpen ? 0 : sinceCovered + dt;
  if (!progress || since < 0 || since >= UNSEEN_SECONDS) progress = startProgress(snapshot.levels);
  const sweeping = progress.sweep < 1;
  unseen.covered = sinceCovered < AFTER_SHEET;
  unseen.earth = !view.earth;
  stepProgress(progress, snapshot.levels, unseen, dt);
  stepAnswers(dt);

  FRAME.uTime.value = now;
  FRAME.uHalf.value.set(gl.domElement.width / 2, gl.domElement.height / 2);
  FRAME.uWindFront.value.set(progress.windFront, progress.gust);
  for (let i = 0; i < SHELLS.length; i++) {
    const { planet, size, strength } = SHELLS[i], a = orbitAngle(planet, now);
    FRAME.uHollows.value[i].set(Math.cos(a) * planet.orbitRadius, 0, Math.sin(a) * planet.orbitRadius, size * Math.min(1, 4 * strength(progress)));
  }
  const still = prefersReducedMotion();
  const { photons, heliopause, sweep } = progress;
  light.set(photons >= 1 || still ? 1e3 : Math.max(0, photons - LEAVES_AT) * 9 * LIGHT_SPEED, still ? smootherstep(photons) : photons > LEAVES_AT ? 1 : 0);
  // An edge that comes out past the planets, fast, then settles back a little from where
  // it overshot.
  const out = 1 - 0.65 * (1 - heliopause) ** 3 * Math.cos(heliopause * 3.6);
  FRAME.uShell.value.set(still ? 1 : out, smootherstep(still ? heliopause : heliopause * 9), (1 - heliopause) ** 1.5);
  const swept = Math.min(1, sweep / SWEPT_BY), there = still ? smootherstep(swept) : 1;
  FRAME.uSweep.value.set(
    sweep < 1 && !sweeping ? view.behindSun : FRAME.uSweep.value.x,
    still ? AROUND : AROUND * swept,
    (progress.belt === 0 ? 1 : 0.4) * there * (1 - smootherstep((sweep - SWEPT_BY) / (1 - SWEPT_BY))),
    there,
  );
  return progress;
}
