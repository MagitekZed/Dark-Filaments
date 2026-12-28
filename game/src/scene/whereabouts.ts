// scene/whereabouts.ts — where on the screen the things the narrator speaks of are, so that
// a line can stand beside its thing (ui/linePlace.ts). Asked once per line, not per frame.
//
// The camera of T1 to T3 goes on circling, and the planets and NGC 604 go on along their paths
// while a line stands still, so a thing is given with the places it will have in that time.

import * as THREE from 'three';
import { storeApi } from '../store';
import { CLOUDS } from './components/arm/createArm';
import { armLook } from './components/arm/armLook';
import { armPoint, globularAt, SGR_B2 } from './components/arm/armMath';
import { alongStream, COMPANIONS, DSPH_RADIUS, STREAMS } from './components/dwarfStars';
import { LOBE, lobeRadius } from './components/galaxy/fermiBubbles';
import { DISC } from './components/galaxy/galaxyMath';
import { KPC, satelliteAt, SATELLITES } from './components/galaxy/satellites';
import { EDGE } from './components/localGroup/discPoints';
import { DWARFS, DWARFS_AT } from './components/localGroup/dwarfs';
import { GIANTS } from './components/localGroup/giants';
import { WISPS } from './components/localGroup/hydrogen';
import { LARGE_CLOUD_AT, SMALL_CLOUD_AT } from './components/localGroup/magellanicStream';
import { ANDROMEDA, LARGE_CLOUD, NGC604, SMALL_CLOUD, TRIANGULUM } from './components/localGroup/members';
import { eye as eyeOfT6, lookFrom, restingView } from './components/localGroup/onStage';
import { ANDROMEDA_AT, TRIANGULUM_AT } from './components/localGroup/places';
import { TIDAL_LINES } from './components/localGroup/tidalStreams';
import { lieAt, turnedIn } from './components/localGroup/turning';
import { BROWN_DWARFS, FIELD_STARS, PARTNER, ROCHE_LOBE_HOST, WOLF_RAYET_HOSTS } from './components/neighbours';
import { OPEN_CLUSTER } from './components/openClusterStars';
import { NEPTUNE, neptuneAngle, PLUTO_PATH, plutoAnomaly, pointOn, roundPath } from './components/solar/orbits';
import { EARTH, orbitAngle } from './components/solar/planets';
import { BELTS } from './components/solar/touches';
import { atTheHole } from './flight/flightState';
import { GALAXY_VIEW_TILT, neighbourhoodFraming, orbitPlace, orbitSpeed, sceneParamsForTier, SUN_IN_NEIGHBOURHOOD } from './sceneParams';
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
type Ball = readonly [at: THREE.Vector3, reach: number];
type Things = (clock: number) => Ball[];

const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ball = (place: readonly [number, number, number], reach: number): Ball => [at(...place), reach];
const ring = (radius: number, reach: number, count = 24): Ball[] =>
  Array.from({ length: count }, (_, i) => [at(Math.cos((i / count) * 2 * Math.PI) * radius, 0, Math.sin((i / count) * 2 * Math.PI) * radius), reach]);

const earth: Things = (t) => [[pointOn(roundPath(EARTH.orbitRadius), orbitAngle(EARTH, t), at(0, 0, 0)), 1.1]];
const sun: Things = () => [ball([0, 0, 0], 2.4)];
const cloud: Things = () => [ball([0, 0, 0], 0.72 * DSPH_RADIUS)];
const stream = (name: keyof typeof STREAMS): Things => () => Array.from({ length: 14 }, (_, i) => [alongStream(STREAMS[name], i / 13, at(0, 0, 0)), 0.5 * STREAMS[name].width]);
const companion = (name: keyof typeof COMPANIONS): Things => () => [[at(...COMPANIONS[name].center), COMPANIONS[name].radius]];
const OUR_SUN = SUN_IN_NEIGHBOURHOOD.position;
const cluster: Things = () => [ball(OPEN_CLUSTER.center, 0.6 * OPEN_CLUSTER.radius)];
const levels = () => storeApi.getState().snapshot?.levels ?? {};
const owned = (name: string): boolean => levels()[name] >= 1;
const bulge: Things = () => [ball([0, 0, 0], armLook(levels()).bulge.radius)];
const arm: Things = () => Array.from({ length: 24 }, (_, i): Ball => {
  const s = -30 + i * 5;
  return [at(...armPoint(s, 0.2)), 0.125 * (58 - s * 0.34)];
});
const TILT = new THREE.Euler(...GALAXY_VIEW_TILT);
const disc: Things = () => [ball([0, 0, 0], 2.2), ...ring(3.6, 1.1), ...ring(DISC.end - 1.4, 1)].map(([p, r]): Ball => [p.applyEuler(TILT), r]);

/** The upper one, and the far end of the one behind the disc. */
const lobes: Things = () => [0.25, 0.45, 0.65, 0.85, -0.85].map((t): Ball => [at(0, t * LOBE.high, 0).applyEuler(TILT), lobeRadius(Math.abs(t))]);
/** The line comes with the first level. */
const satellite: Things = () => [[satelliteAt(SATELLITES[0]), 1.2 * SATELLITES[0].size[0]]];

// ── T6 ──
/** A ring of balls in the disc of one of the large galaxies: how far out, how many, how large. */
const around = (middle: THREE.Vector3, lie: THREE.Quaternion, radius: number, count: number, reach: number): Ball[] =>
  ring(radius, reach, count).map(([p]) => [p.applyQuaternion(lie).add(middle), reach]);
const OURS_LIES = new THREE.Quaternion().setFromEuler(TILT);
const ours = (): Ball[] => [...around(at(0, 0, 0), OURS_LIES, 2.4, 10, 1.6), ...around(at(0, 0, 0), OURS_LIES, 4.2, 14, 0.9)];
/** Seen from beyond Andromeda it leans, so in a low window one ball would take twice the room it does. */
const triangulum = (): Ball[] => [[TRIANGULUM_AT, 3], ...around(TRIANGULUM_AT, TRIANGULUM.lie, 4.1, 12, 1.4)];
/** The small galaxies that were bought. */
const dwarfs = (): Ball[] => DWARFS_AT.slice(0, levels()['Dwarf Galaxies'] ?? 0).map((p, i) => [p, 0.9 * DWARFS[i].half]);
/** Set with each question: the window is wider than high, and as low as a phone held sideways. (The camera
 *  learns of a turned phone only a moment later.) And in how many seconds. */
let wide = true, low = false, later = 0;
/** `rim`: how far a line keeps off its outermost arms. */
const andromeda = (rim: number): Things => () => (wide && !low ? [[ANDROMEDA_AT, 6], ...around(ANDROMEDA_AT, ANDROMEDA.lie, 9.5, 14, rim)] : []);
/** The first three lines speak of Andromeda, or of its light. On a wide window there is room beside it. A
 *  phone has none. Held upright, the first one stands beside its cloud and the others hang where they can.
 *  Held sideways, all three do. */
const besideAndromeda = andromeda(3.2);
const firstWisp: Things = () => [[WISPS[0].at, 1.3 * WISPS[0].size]];
const bothClouds = (large: number, small: number): Things => () => [[LARGE_CLOUD_AT, large], [SMALL_CLOUD_AT, small]];
/** It goes round with Triangulum. */
const ngc604: Things = () => [[at(NGC604.x, 0, NGC604.z).multiplyScalar(TRIANGULUM.reach / KPC / EDGE).applyQuaternion(lieAt(TRIANGULUM.lie, turnedIn('triangulum', later))).add(TRIANGULUM_AT), 1.4]];

/** What the line of an upgrade speaks of, by the tier it is bought in. The rest have no one
 *  place in the picture. */
const THINGS: Record<number, Record<string, Things>> = {
  1: {
    'Solar Wind': sun, 'First Photons': sun,
    'Asteroid Belt': () => ring(BELTS[0].radius, 0.6),
    'Stellar Coupling': earth, Magnetosphere: earth,
    'Orbital Resonance': (t) => [
      [pointOn(roundPath(NEPTUNE.radius), neptuneAngle(t), at(0, 0, 0)), 0.6],
      [pointOn(PLUTO_PATH, plutoAnomaly(t), at(0, 0, 0)), 0.4],
    ],
  },
  2: {
    'Binary Partner': () => [ball(PARTNER.position, 0.5)],
    'Roche Lobe Overflow': () => [ball(FIELD_STARS[ROCHE_LOBE_HOST].position, 1.6)],
    'Brown Dwarf': () => [ball(BROWN_DWARFS[0], 0.35)],
    'Peculiar Velocity': () => [ball(OUR_SUN, 2.6)],
    'Open Cluster': cluster,
    'Wolf-Rayet Star': () => [ball(FIELD_STARS[WOLF_RAYET_HOSTS[0]].position, 0.55)],
  },
  3: {
    'Population II': cloud, 'RR Lyrae': cloud, 'Velocity Dispersion': cloud, Subhalo: cloud,
    'Orphan Stream': stream('Orphan Stream'), 'Sagittarius Stream': stream('Sagittarius Stream'),
    'Sculptor Dwarf': companion('Sculptor Dwarf'), 'Draco Dwarf': companion('Draco Dwarf'),
  },
  4: {
    'Dust Lane Density': arm, 'HII Region': arm, 'Proper Motion': arm, 'Spiral Density Wave': arm,
    'High-Velocity Cloud': () => [ball(CLOUDS[0].at, 3)],
    'Galactic Bulge': bulge, 'Active Nucleus': bulge,
    'Sagittarius B2': () => [ball(SGR_B2, 2.2)],
    'Globular Cluster': (t) => [ball(globularAt(t), 2.8)],
  },
  // The bent light is on every side: Dark Matter Halo has no one place.
  5: {
    'Bar Structure': disc, 'Sagittarius A*': disc, 'Galactic Rotation': disc, 'Galactic Fountain': disc,
    'Stellar Halo': disc, 'Galactic Coupling': disc, 'Hot Coronal Halo': disc,
    'Fermi Bubbles': lobes, 'Satellite Galaxies': satellite,
  },
  // Each line comes with the first level. That of Andromeda has a place of its own (spotFor in ui/linePlace.ts).
  6: {
    'Local Group Coupling': (t) => (wide ? besideAndromeda(t) : firstWisp(t)), 'Circumgalactic Medium': besideAndromeda, 'Classical Novae': besideAndromeda,
    // When the view rests already. In its larger letters it may come nearer.
    [ARRIVAL]: andromeda(2.2),
    'Magellanic Clouds': bothClouds(3.4, 2.4), 'Magellanic Stream': bothClouds(2.2, 2.2),
    'Dwarf Galaxies': () => [[DWARFS_AT[0], 1.2 * DWARFS[0].half]],
    Triangulum: triangulum, 'NGC 604': ngc604,
    // On a phone its faint end runs through the one dark place that has room for the line.
    'Tidal Streams': () => TIDAL_LINES[0].line.slice(0, wide ? 5 : 3).map((p) => [p, 0.9]),
    'Council of Giants': () => [[GIANTS[0].at, GIANTS[0].reach]],
  },
};
/** The brightest and fullest part of a tier's picture. A line keeps off it if it can. */
const HEART: Record<number, (clock: number, of: string) => Ball[]> = {
  1: sun,
  2: (t) => [
    ball(OUR_SUN, 1.6), ball(PARTNER.position, 1.1), ball(BROWN_DWARFS[0], 0.35), ...(owned('Open Cluster') ? cluster(t) : []),
    ...FIELD_STARS.map((s) => ball(s.position, 0.2 + 2 * s.radius)),
  ],
  // Every third part of a stream: it is thin, and a line may cross one if it has to.
  3: (t) => [
    ball([0, 0, 0], 0.5 * DSPH_RADIUS),
    ...[...Object.keys(STREAMS), ...Object.keys(COMPANIONS)].filter(owned).flatMap((name) => THINGS[3][name](t).filter((_, i) => i % 3 === 0)),
  ],
  4: (t) => [...bulge(t), ...arm(t), ...(owned('Globular Cluster') ? [ball(globularAt(t), 2.2)] : [])],
  5: disc,
  // A line about NGC 604 may lie over the galaxy that is in. That of the small galaxies says "like this
  // one", and on a phone there is room beside it only on Andromeda's dim rim.
  6: (_, of) => [
    ...(of === 'Dwarf Galaxies' && (!wide || low) ? [[ANDROMEDA_AT, 2.5] as const] : [[ANDROMEDA_AT, 4] as const, ...around(ANDROMEDA_AT, ANDROMEDA.lie, 5, 10, 3)]),
    // Still pale, it counts where there is room beside it.
    ...(owned('Triangulum') || wide ? [[TRIANGULUM_AT, 3] as const] : []),
    ...(owned('Triangulum') && of !== 'NGC 604' ? around(TRIANGULUM_AT, TRIANGULUM.lie, 4.4, 10, 1.6) : []),
    ...around(LARGE_CLOUD_AT, LARGE_CLOUD.lie, 1.6, 8, 1.8), ...around(SMALL_CLOUD_AT, SMALL_CLOUD.lie, 1.1, 6, 1.3), ...dwarfs(),
  ],
};
/** What a line must not cover: in T6 ours, which is so small that a line over it puts it out, and the
 *  bright middles of the two others. Only for the line of the small galaxies it is more to stand beside its
 *  own, and that of NGC 604 may lie over the galaxy that is in. The last words of the arrival's are "There is the
 *  other.": on a wide window it keeps well away from ours and from pale Triangulum, or they would seem to be
 *  meant. */
const KEPT: Record<number, (of: string) => Ball[]> = {
  6: (of) => [
    ...ours(), ...(of === 'Dwarf Galaxies' ? [] : [[ANDROMEDA_AT, 2] as const]),
    ...(owned('Triangulum') && of !== 'NGC 604' ? [[TRIANGULUM_AT, 2] as const] : []),
    ...(of === ARRIVAL && wide ? [ball([0, 0, 0], 9), [TRIANGULUM_AT, 5] as const] : []),
  ],
};

/** The newest layer's camera and clock. */
let looking: { tier: number; camera: THREE.PerspectiveCamera; clock: THREE.Clock } | null = null;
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
  const { tier, clock } = looking, { bottom } = storeApi.getState().menuCover;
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
  const things = THINGS[tier]?.[of], heart = seen(HEART[tier] && ((t) => HEART[tier](t, of)), [0, ...LATER]);
  if (arriving) heart.push({ x: (width / 2) * room.scale + room.x, y: (height / 2) * room.scale + room.y, r: LEFT_BEHIND * height * room.scale });
  return { thing: seen(things, [0]), later: seen(things, of === 'NGC 604' ? LATER_604 : LATER), heart, kept: seen(KEPT[tier] && (() => KEPT[tier](of)), [0]), narrow: tier === 6 && owned('Andromeda') && of !== 'NGC 604', ...(tier === 6 && of === ARRIVAL && wide && !low && { level: BESIDE_A_HIGH_ONE }) };
}
