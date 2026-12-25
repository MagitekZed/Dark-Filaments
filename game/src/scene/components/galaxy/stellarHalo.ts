// galaxy/stellarHalo.ts — Stellar Halo: old stars, few and far, in a wide cloud around the disc.
//
// As measured (Han 2022): an ellipsoid of 10 to 8 to 7 that leans 25 degrees against the disc,
// because most of its stars came with one small galaxy about ten billion years ago. Per volume
// they thin out as r^-1.7 as far as 12 kpc, then as r^-3.1. They are not spread evenly: where
// the stars of that galaxy turn back on their long paths they still stand together, in loose
// clouds and pieces of shells. The cloud as a whole hardly turns: the disc turns inside it.
//
// The first level brings the cloud, every other one group of stars more.

import * as THREE from 'three';
import { GALAXY_VIEW_TILT } from '../../sceneParams';
import { gaussian, seeded } from '../seeded';
import { dots, light, linear, ORDER, setShown, SHARED, shownUniform, Workshop, type Part, type Shared } from './part';
import { comesWith } from './t5Look';

const STARS = 1100, FIRST = 190;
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
/** Where the groups of the next levels stand, in the same way. Two for a level where a phone and
 *  a wide window would each show only one. The rest come from the seed. */
const GROUPS: ReadonlyArray<readonly Place[]> = [
  [[5.2, 5.2, 1]], [[-4.6, -5.0, 1]], [[-5.0, 5.6, 1]], [[4.4, -5.3, 1]], [[1.7, 6.8, 1]], [[-8.4, 0.6, 2], [-2.4, 8.6, 1]], [[8.8, 1.7, 1], [3.4, 9.7, 1]], [[0.3, -6.3, 1]],
  [[7.9, -4.4, 1], [-3.4, -8.3, 1]], [[-9.0, 4.4, 2], [-4.1, 10.9, 1]], [[-2.2, 6.6, 2]], [[9.4, 5.9, 1], [2.6, -8.6, 1]],
];

const VERTEX = /* glsl */ `
${SHARED}
attribute vec4 aLight; // color, and the level it comes with
attribute float aSize;
varying vec3 vC;
void main() {
  float there = shown(aLight.w) * uOutside;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float px = min(aSize * unitAt(-mv.z), 3.8 * uDensity), least = 2.0 * uDensity;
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
  const seen = ([x, y, z]: Place) => new THREE.Vector3(x, y, z).applyQuaternion(upright);
  /** In every window, and beside the disc. */
  const free = (p: THREE.Vector3) => {
    const { x, y } = p.clone().applyEuler(tilt);
    return Math.abs(x) < 5.4 && y > -6 && y < 7 && Math.hypot(x / 7.4, y / 4.6) > 1;
  };
  const somewhere = () => new THREE.Vector3(gaussian(rand), gaussian(rand), gaussian(rand)).normalize().multiplyScalar(howFar(rand)).multiply(SHAPE).applyQuaternion(LEAN);
  const add = (p: THREE.Vector3, giant: number, level: number) => {
    const side = sides[p.y > 0 ? 1 : 0], u = rand();
    side.position.push(p.x, p.y, p.z);
    side.aLight.push(...linear(u < 0.45 ? '#ffb163' : u < 0.8 ? '#ff9a5a' : '#ffd9a6', 0.3 + 1.1 * giant), level);
    side.aSize.push(0.05 + 0.045 * giant);
  };
  /** A group is drawn out along a shell around our middle. */
  const group = (middle: THREE.Vector3) => {
    const round = new THREE.Vector3(gaussian(rand), gaussian(rand), gaussian(rand)).cross(middle).normalize();
    return { middle, round, up: middle.clone().cross(round).normalize() };
  };
  let groups: Array<ReturnType<typeof group>> = [];
  const levels = comesWith('halo', FIRST, STARS);
  levels.forEach((level, i) => {
    if (level === 1) return i < GIANTS.length ? add(seen(GIANTS[i]), 0.75 + 0.25 * rand(), 1) : add(somewhere(), rand() ** 7, 1);
    const nth = i - levels.indexOf(level), placed = GROUPS[level - 2];
    if (!nth) {
      let middle = somewhere();
      while (!placed && !free(middle)) middle = somewhere();
      groups = (placed ? placed.map(seen) : [middle]).map(group);
    }
    // Later on every other star stands by itself.
    if (!placed && nth % 2) return add(somewhere(), rand() ** 7, level);
    const { middle, round, up } = groups[nth % groups.length], far = middle.length();
    const p = middle.clone().addScaledVector(round, gaussian(rand) * 0.2 * far).addScaledVector(up, gaussian(rand) * 0.06 * far);
    add(p.setLength(far * (1 + 0.03 * gaussian(rand))), nth < groups.length ? 0.8 : 0.55 * rand() ** 2, level);
  });
  const m = light(VERTEX, FRAGMENT, { ...shared, uShown });
  sides.forEach(({ position, aLight, aSize }, above) => {
    shop.add(new THREE.Points(dots({ position: { size: 3, values: position }, aLight: { size: 4, values: aLight }, aSize: { size: 1, values: aSize } }), m), above ? ORDER.haloAbove : ORDER.haloBelow);
  });
  return { object: shop.group, goesWith: 'axis', dispose: shop.dispose, update: ({ look }) => setShown(uShown, look.halo) };
}
