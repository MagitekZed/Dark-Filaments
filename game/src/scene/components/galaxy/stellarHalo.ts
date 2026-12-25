// galaxy/stellarHalo.ts — Stellar Halo: old stars, few and far, in a wide cloud around the disc.
//
// As measured (Han 2022): an ellipsoid of 10 to 8 to 7 that leans 25 degrees against the disc,
// because most of its stars came with one small galaxy about ten billion years ago. Which way it
// leans is chosen for the view. Per volume they thin out as r^-1.7 as far as 12 kpc, then as
// r^-3.1. They are not spread evenly: what is left of the small galaxies they came with still
// stands together, in long thin streams, in pieces of shells where their stars turn back, and in
// wide clouds one can hardly make out. The cloud as a whole hardly turns: the disc turns inside it.
//
// The first level brings the cloud, every other one group of stars more. A few of them are clear,
// red giants most of the time, and the rest are faint and paler.

import * as THREE from 'three';
import { GALAXY_VIEW_TILT } from '../../sceneParams';
import { gaussian, seeded } from '../seeded';
import { dots, light, linear, ORDER, setShown, SHARED, shownUniform, Workshop, type Part, type Shared } from './part';
import { comesWith } from './t5Look';

const STARS = 1400, FIRST = 260;
const BREAK = 7.4, NEAREST = 1.6, FARTHEST = 19;
const SHAPE = new THREE.Vector3(1.15, 0.8, 0.92);
const LEAN = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.9, 25 * THREE.MathUtils.DEG2RAD, 'YZX'));

type Place = readonly [number, number, number];
/** The brightest of the first level, as they are seen: to the left, up, and away. By hand, over
 *  black sky: the first in every window, then those only a wide one shows, then a tall one's. */
const GIANTS: ReadonlyArray<Place> = [
  [5.1, 5.3, 1], [2.9, 6.4, -2], [-4.4, 5.6, 2], [-2.6, 6.9, 1], [5.9, 4.1, -1], [-5.8, 4.4, 0], [4.9, -4.6, 1], [-4.6, -5.0, -1], [2.2, -6.0, 2], [-1.4, -6.1, 0],
  [8.3, 3.1, 1], [9.9, -0.9, 0], [-8.6, 2.4, 1], [-9.7, -1.9, -1], [7.8, -4.3, 2], [-7.7, -4.4, 0], [10.4, 5.2, 3], [-10.6, 5.6, 2],
  [0.9, 8.8, 0], [-3.7, 9.9, 1], [4.0, 10.9, 2], [-0.8, 12.6, 0], [3.1, -8.4, 0], [-3.3, -9.3, 1], [0.6, -10.8, 0],
];
/** What a group is, as shares of its distance from our middle: how far it reaches along its path
 *  and across that, how thick it is, and how much light its faint stars have. */
interface Kind { along: number; across: number; thick: number; faint: number; clear: number }
const STREAM: Kind = { along: 0.36, across: 0.016, thick: 0.02, faint: 0.42, clear: 2 };
const SHELL: Kind = { along: 0.24, across: 0.075, thick: 0.05, faint: 0.27, clear: 3 };
const CLOUD: Kind = { along: 0.13, across: 0.1, thick: 0.1, faint: 0.17, clear: 4 };
const KINDS = [STREAM, CLOUD, SHELL] as const;
/** Where the groups of the next levels stand, as they are seen. Two for a level where a phone and
 *  a wide window would each show only one. The rest come from the seed. */
const GROUPS: ReadonlyArray<ReadonlyArray<readonly [Kind, Place]>> = [
  [[SHELL, [5.2, 5.2, 1]]], [[STREAM, [-4.6, -5.0, 1]]], [[CLOUD, [-5.0, 5.6, 1]]], [[SHELL, [4.4, -5.3, 1]]], [[STREAM, [1.7, 6.8, 1]]], [[CLOUD, [-8.4, 0.6, 2]], [SHELL, [-2.4, 8.6, 1]]],
  [[STREAM, [8.8, 1.7, 1]], [CLOUD, [3.4, 9.7, 1]]], [[CLOUD, [0.3, -6.3, 1]]], [[SHELL, [7.9, -4.4, 1]], [STREAM, [-3.4, -8.3, 1]]], [[STREAM, [-9.0, 4.4, 2]], [CLOUD, [-4.1, 10.9, 1]]], [[SHELL, [-2.2, 6.6, 2]]],
  [[CLOUD, [9.4, 5.9, 1]], [STREAM, [2.6, -8.6, 1]]],
];
/** From a red giant to the pale blue of the few old stars that burn helium. */
const CLEAR = ['#f7a878', '#ffb47c', '#ffca98', '#ea9669', '#ffdfb4'] as const, FAINT = ['#ffe2bc', '#ffd2a2', '#f3c6a0', '#e6a585', '#dfe4f2'] as const;

const VERTEX = /* glsl */ `
${SHARED}
attribute vec4 aLight; // color, and the level it comes with
attribute float aSize;
varying vec3 vC;
void main() {
  float there = comes(aLight.w) * mix(stirred(0.5), 3.5, isNew(aLight.w)) * uOutside;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float px = min(aSize * unitAt(-mv.z), 3.3 * uDensity), least = 1.6 * uDensity;
  // One close before the eye would be a ball of light.
  vC = aLight.rgb * there * min(1.0, px / least) * smoothstep(7.0, 13.0, -mv.z) * (1.0 + 1.5 * waveAt(inDisc(position)));
  gl_PointSize = max(px, least);
  gl_Position = there <= 0.0 ? NOWHERE : projectionMatrix * mv;
}`;
const FRAGMENT = /* glsl */ `
varying vec3 vC;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = dot(c, c) * 4.0;
  if (d > 1.0) discard;
  gl_FragColor = vec4(vC * (exp(-d * 4.5) - 0.011), 1.0);
}`;

/** How far out a star is: r^0.3 as far as the break, then r^-1.1. */
function howFar(rand: () => number): number {
  const inner = (BREAK ** 1.3 - NEAREST ** 1.3) / 1.3, k = BREAK ** 1.4, outer = (k * (BREAK ** -0.1 - FARTHEST ** -0.1)) / 0.1;
  const u = rand() * (inner + outer);
  return u < inner ? (NEAREST ** 1.3 + 1.3 * u) ** (1 / 1.3) : (BREAK ** -0.1 - (0.1 * (u - inner)) / k) ** -10;
}

export function createStellarHalo(shared: Shared): Part {
  const shop = new Workshop('stellar-halo'), rand = seeded(419), uShown = shownUniform();
  const sides = [0, 1].map(() => ({ position: [] as number[], aLight: [] as number[], aSize: [] as number[] }));
  // The part is tilted with the disc; what is placed by hand is not.
  const tilt = new THREE.Euler(...GALAXY_VIEW_TILT), upright = new THREE.Quaternion().setFromEuler(tilt).invert();
  /** From the eye into the picture. */
  const ahead = new THREE.Vector3(0, 0, 1).applyQuaternion(upright);
  const seen = ([x, y, z]: Place) => new THREE.Vector3(x, y, z).applyQuaternion(upright);
  /** In every window, and beside the disc. */
  const free = (p: THREE.Vector3) => {
    const { x, y } = p.clone().applyEuler(tilt);
    return Math.abs(x) < 5.4 && y > -6 && y < 7 && Math.hypot(x / 7.4, y / 4.6) > 1;
  };
  const somewhere = () => new THREE.Vector3(gaussian(rand), gaussian(rand), gaussian(rand)).normalize().multiplyScalar(howFar(rand)).multiply(SHAPE).applyQuaternion(LEAN);
  /** `bright`: about 1 for a clear one. */
  const add = (p: THREE.Vector3, bright: number, level: number) => {
    const side = sides[p.y > 0 ? 1 : 0], colors = bright > 0.45 ? CLEAR : FAINT;
    side.position.push(p.x, p.y, p.z);
    side.aLight.push(...linear(colors[Math.floor(rand() * colors.length)], 1.4 * bright), level);
    side.aSize.push(0.045 + 0.05 * Math.min(1, bright));
  };
  /** One by itself: most of them hardly there. */
  const alone = () => 0.1 + 0.16 * rand() + 0.9 * rand() ** 12;
  /** The first level has nothing else to be seen by: more of its stars are clear. */
  const early = () => 0.14 + 0.2 * rand() + 0.7 * rand() ** 5;
  /** Its path is a piece of a circle around our middle, more or less across the line of sight. */
  const group = (kind: Kind, middle: THREE.Vector3) => {
    const out = middle.clone().normalize(), path = out.clone().cross(ahead).normalize().applyAxisAngle(out, 1.4 * (rand() - 0.5) + (rand() < 0.5 ? Math.PI : 0));
    return { kind, far: middle.length(), out, path, up: out.clone().cross(path), swell: rand() * 6.3, size: 0.75 + 0.5 * rand() };
  };
  let groups: Array<ReturnType<typeof group>> = [];
  const levels = comesWith('halo', FIRST, STARS);
  levels.forEach((level, i) => {
    if (level === 1) return i < GIANTS.length ? add(seen(GIANTS[i]), 0.5 + 0.6 * rand() ** 2, 1) : add(somewhere(), early(), 1);
    const nth = i - levels.indexOf(level), placed = GROUPS[level - 2];
    if (!nth) {
      let middle = somewhere();
      while (!placed && !free(middle)) middle = somewhere();
      groups = placed ? placed.map(([kind, at]) => group(kind, seen(at))) : [group(KINDS[level % KINDS.length], middle)];
    }
    // Later on every third star stands by itself.
    if (!placed && nth % 3 === 2) return add(somewhere(), alone(), level);
    const { kind, far, out, path, up, swell, size } = groups[nth % groups.length], own = Math.floor(nth / groups.length);
    // With so many of them already there, the later groups have fewer clear ones.
    const clear = placed ? kind.clear : 1 + (level % 2);
    // Along a stream they stand closer together in some places than in others.
    let t = gaussian(rand) * 0.62;
    if (kind !== CLOUD) t += 0.1 * Math.sin(5.5 * t + swell);
    const turn = t * kind.along * size, thick = gaussian(rand) * kind.thick, side = gaussian(rand) * kind.across * size;
    // The stars of a shell turn back at its outer edge, and none are beyond it.
    const r = far * (1 + (kind === SHELL ? -1.6 * Math.abs(thick) : thick));
    const p = out.clone().multiplyScalar(Math.cos(turn)).addScaledVector(path, Math.sin(turn)).addScaledVector(up, side).setLength(r);
    add(p, own < clear ? 1 - 0.55 * (own / clear) * rand() : kind.faint * (0.15 + 2.6 * rand() ** 5), level);
  });
  const m = light(VERTEX, FRAGMENT, { ...shared, uShown });
  sides.forEach(({ position, aLight, aSize }, above) => {
    shop.add(new THREE.Points(dots({ position: { size: 3, values: position }, aLight: { size: 4, values: aLight }, aSize: { size: 1, values: aSize } }), m), above ? ORDER.haloAbove : ORDER.haloBelow);
  });
  return { object: shop.group, goesWith: 'axis', dispose: shop.dispose, update: ({ look }) => setShown(uShown, look.halo) };
}
