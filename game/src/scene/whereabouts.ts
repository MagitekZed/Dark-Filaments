// scene/whereabouts.ts — where on the screen the things the narrator speaks of are, so that
// a line can stand beside its thing (ui/linePlace.ts). Asked once per line, not per frame.
// What is where in a tier stands in the file of that tier: scene/places.
//
// The camera of T1 to T3 goes on circling, and the planets and NGC 604 go on along their paths
// while a line stands still, so a thing is given with the places it will have in that time.

import * as THREE from 'three';
import { storeApi } from '../store';
import { eye as eyeOfT6, lookFrom, restingView } from './components/localGroup/onStage';
import { atTheHole } from './flight/flightState';
import { neighbourhoodFraming, orbitPlace, orbitSpeed, sceneParamsForTier } from './sceneParams';
import { prefersReducedMotion } from './stage/reducedMotion';
import { roomFor } from './stage/room';
import { LOW } from '../ui/linePlace';
import { ARRIVAL } from '../ui/narratorQueue';

/** In pixels of the window. */
export interface Circle {
  x: number;
  y: number;
  r: number;
}
/** Where a thing is, and how far around that it reaches, in units of its scene. */
export type Ball = readonly [at: THREE.Vector3, reach: number];
export type Things = (clock: number) => Ball[];
/** Of one tier. `of`: what the line speaks of. */
export interface Places {
  /** What the line of an upgrade speaks of. The rest have no one place in the picture. */
  things: Record<string, Things>;
  /** The brightest and fullest part of the picture. A line keeps off it if it can. */
  heart(clock: number, of: string): Ball[];
  /** What a line must not cover. */
  kept?(of: string): Ball[];
}

export const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const ball = (place: readonly [number, number, number], reach: number): Ball => [at(...place), reach];
export const ring = (radius: number, reach: number, count = 24): Ball[] =>
  Array.from({ length: count }, (_, i) => [at(Math.cos((i / count) * 2 * Math.PI) * radius, 0, Math.sin((i / count) * 2 * Math.PI) * radius), reach]);

export const levels = () => storeApi.getState().snapshot?.levels ?? {};
export const owned = (name: string): boolean => levels()[name] >= 1;

/** Set with each question: the window is wider than high, and as low as a phone held sideways. (The camera
 *  learns of a turned phone only a moment later.) And in how many seconds. */
export let wide = true, low = false, later = 0;

/** The newest layer's camera and clock, and what is where in it. */
let looking: { tier: number; camera: THREE.PerspectiveCamera; clock: THREE.Clock; places?: Places } | null = null;
export const lookThrough = (now: typeof looking): void => { looking = now; };

const eye = new THREE.PerspectiveCamera();
/** Stands where the camera will be in so many seconds, and shows the whole window. */
function lookAhead(seconds: number, aspect: number): void {
  const { tier, camera } = looking!;
  eye.copy(camera);
  eye.view = null;
  eye.aspect = aspect;
  eye.updateProjectionMatrix();
  if (sceneParamsForTier(tier).restingEye && !eyeOfT6.taken) return lookFrom(eye, restingView(aspect, seconds));
  const drift = tier === 2 ? neighbourhoodFraming(aspect) : sceneParamsForTier(tier).cameraDrift;
  if (drift && !prefersReducedMotion()) {
    const [x, z] = drift.center ?? [0, 0], azimuth = Math.atan2(eye.position.x - x, eye.position.z - z);
    eye.position.set(...orbitPlace(drift, azimuth + orbitSpeed(drift) * seconds));
    eye.lookAt(x, drift.lookAtY, z);
  }
  eye.updateMatrixWorld();
}

const LATER = [4, 8, 12];
/** The line about NGC 604 stands for twenty seconds, and in that time the cloud goes on by as much as it is wide. */
const LATER_604 = [...LATER, 16, 20];
/** As a share of the window's height: about what the sun of T1 has around it as the move to
 *  T2 begins. */
const LEFT_BEHIND = 0.06;
/** The ring around the hole is as high as a wide window, and so is Andromeda. A line about them would else
 *  hang up in the corner. */
const BESIDE_A_HIGH_ONE = 1 / 3;

/** Where the thing is that a line has to stand beside, where it will be while the line stands,
 *  and what the line should rather not cover in that time (`kept`: not at all). `narrow`: on a phone there
 *  may be only a narrow place for it. `of`: an upgrade, or anything else for a line about nothing in
 *  particular. `arriving`: the camera is on its way out, and what is left behind shrinks from the middle
 *  of the picture into its place. `level`: see ui/linePlace.ts. */
export function whereabouts(of: string, width: number, height: number, arriving = false): Record<'thing' | 'later' | 'heart', Circle[]> & { kept?: Circle[]; narrow?: boolean; level?: number } {
  if (!looking) return { thing: [], later: [], heart: [] };
  const there = atTheHole.places?.(width, height);
  if (there) return { thing: [there.ring], later: [], heart: [there.ring, ...there.stars], level: BESIDE_A_HIGH_ONE };
  wide = width > height;
  low = height <= LOW;
  const { tier, clock, places } = looking, { bottom } = storeApi.getState().menuCover;
  const room = bottom ? roomFor(tier, width, height, bottom) : { scale: 1, x: 0, y: 0 };
  const seen = (things: Things | undefined, when: readonly number[]): Circle[] => !things ? [] : when.flatMap((seconds) => {
    lookAhead((later = seconds), width / height);
    return things(clock.elapsedTime + seconds).flatMap(([p, reach]) => {
      const depth = -p.clone().applyMatrix4(eye.matrixWorldInverse).z;
      if (depth <= 0) return [];
      const { x, y } = p.clone().project(eye), unit = (eye.projectionMatrix.elements[5] * height) / 2 / depth;
      return { x: (x * 0.5 + 0.5) * width * room.scale + room.x, y: (0.5 - y * 0.5) * height * room.scale + room.y, r: reach * unit * room.scale };
    });
  });
  const inT6 = tier === 6 && owned('Andromeda') && of !== 'NGC 604', overTheList = tier === 2 && of === 'Open Cluster' && height - bottom <= LOW;
  const things = places?.things[of], heart = seen(places && ((t) => places.heart(t, of)), [0, ...LATER]);
  if (arriving) heart.push({ x: (width / 2) * room.scale + room.x, y: (height / 2) * room.scale + room.y, r: LEFT_BEHIND * height * room.scale });
  return { thing: seen(things, [0]), later: seen(things, of === 'NGC 604' ? LATER_604 : LATER), heart, kept: seen(places?.kept && (() => places.kept!(of)), [0]), narrow: inT6 || overTheList, ...(tier === 6 && of === ARRIVAL && wide && !low && { level: BESIDE_A_HIGH_ONE }) };
}
