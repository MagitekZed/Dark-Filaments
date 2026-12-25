// galaxy/stellarHalo.ts — Stellar Halo: old stars, few and far, in a wide cloud around the disc.
//
// As measured (Han 2022): an ellipsoid of 10 to 8 to 7 that leans 25 degrees against the disc,
// because most of its stars came with one small galaxy about ten billion years ago. Per volume
// they thin out as r^-1.7 as far as 12 kpc, then as r^-3.1. The cloud as a whole hardly turns:
// the disc turns inside it. More levels, more stars.

import * as THREE from 'three';
import { gaussian, seeded } from '../seeded';
import { dots, firstOnes, light, linear, ORDER, setShown, SHARED, shownUniform, Workshop, type Part, type Shared } from './part';

const STARS = 1100;
const BREAK = 7.4, NEAREST = 1.6, FARTHEST = 19;
const SHAPE = new THREE.Vector3(1.15, 0.8, 0.92);
const LEAN = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.9, 25 * THREE.MathUtils.DEG2RAD, 'YZX'));

const VERTEX = /* glsl */ `
${SHARED}
attribute vec4 aLight;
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
  const shop = new Workshop('stellar-halo'), rand = seeded(419), uShown = shownUniform(), p = new THREE.Vector3();
  const sides = [0, 1].map(() => ({ position: [] as number[], aLight: [] as number[], aSize: [] as number[] }));
  for (let i = 0; i < STARS; i++) {
    p.set(gaussian(rand), gaussian(rand), gaussian(rand)).normalize().multiplyScalar(howFar(rand)).multiply(SHAPE).applyQuaternion(LEAN);
    const side = sides[p.y > 0 ? 1 : 0], giant = Math.max(rand() ** 7, rand() * firstOnes(i, 90)), u = rand();
    side.position.push(p.x, p.y, p.z);
    side.aLight.push(...linear(u < 0.45 ? '#ffb163' : u < 0.8 ? '#ff8d4a' : '#ffd9a6', 0.5 + 0.9 * giant), i / STARS);
    side.aSize.push(0.05 + 0.04 * giant);
  }
  const m = light(VERTEX, FRAGMENT, { ...shared, uShown });
  sides.forEach(({ position, aLight, aSize }, above) => {
    shop.add(new THREE.Points(dots({ position: { size: 3, values: position }, aLight: { size: 4, values: aLight }, aSize: { size: 1, values: aSize } }), m), above ? ORDER.haloAbove : ORDER.haloBelow);
  });
  return { object: shop.group, goesWith: 'axis', dispose: shop.dispose, update: ({ look }) => setShown(uShown, look.halo) };
}
