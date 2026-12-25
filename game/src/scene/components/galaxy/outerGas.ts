// galaxy/outerGas.ts — Galactic Coupling, in the picture: the disc goes on beyond its stars.
//
// Hydrogen reaches at least 25 kpc out, about twice as far as the stars drawn here, and the
// arms go on in it (Levine 2006). It shines only in radio light, at 21 cm. Its rim is bent up
// on one side and down on the other, by some 4 kpc at the far end: the pull of what is around
// the disc, and it is by the arms that the disc's parts pull on each other. No eye can see any
// of this, so it is thin and pale. More levels show more of it, farther out.
//
// What Galactic Coupling does to a tap is in tap.ts: its wave runs on out into this gas.

import * as THREE from 'three';
import { SPIRAL_NOISE } from '../arm/armShaders';
import { galaxyArmPoint } from '../arm/armMath';
import { farAngle } from './galaxyMath';
import { light, linear, ORDER, setShown, SHARED, shownUniform, Workshop, type Part, type Shared } from './part';

const FROM = 5.2, TO = 12.2, ACROSS = 14, AROUND = 128;
/** How the arms wind on out there, in radians per e-fold of radius: a little closer. */
const WIND = 1 / Math.tan((15 * Math.PI) / 180);
const LEAVES = 6;
const leaves = [galaxyArmPoint(LEAVES, 0, 0)].map((p) => Math.atan2(p.z, p.x))[0];
const f = (x: number) => x.toFixed(6);

const VERTEX = /* glsl */ `
${SHARED}
varying vec3 vX;
varying float vWave;
void main() {
  float r = length(position.xz), a = atan(position.z, position.x);
  // Its rim: up on one side, down on the other.
  vec3 p = vec3(position.x, 1.5 * pow(max(0.0, r - 6.5) / 5.5, 1.7) * sin(a - 0.6), position.z);
  vX = vec3(position.xz, smoothstep(0.0, 0.12, uShown.x) * mix(0.55, 1.0, uShown.x) * uOutside);
  vWave = waveAt(p);
  gl_Position = vX.z <= 0.0 ? NOWHERE : projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const FRAGMENT = /* glsl */ `
#define TAU 6.283185
uniform sampler2D uNoise;
uniform vec3 uColor, uShown;
varying vec3 vX;
varying float vWave;
${SPIRAL_NOISE}
float arm(float a, float middle, float wide) {
  float d = a - middle;
  d = (d - TAU * floor(d / TAU + 0.5)) / wide;
  return exp(-d * d);
}
void main() {
  float r = length(vX.xy), L = log(r / ${f(LEAVES)}), a = atan(vX.y, vX.x);
  vec4 cloud = texture2D(uNoise, vX.xy * 0.11);
  float bent = a - L * ${f(WIND)} + (cloud.b - 0.5) * 0.9;
  float arms = arm(bent, ${f(leaves)}, 0.42) + 0.8 * arm(bent, ${f(farAngle(Math.log(LEAVES)))}, 0.36)
             + 0.45 * arm(bent, ${f((leaves + farAngle(Math.log(LEAVES))) / 2)}, 0.3) + 0.35 * arm(bent, ${f((leaves + farAngle(Math.log(LEAVES))) / 2 + Math.PI)}, 0.3);
  float threads = spiralNoise(L + 1.8, a, 2.8, 4.0, 1.6, vec2(0.2, 0.6)).r;
  // As far out as the level has it, thinning.
  float reach = mix(7.9, 11.6, uShown.x);
  float there = smoothstep(${f(FROM)}, 6.6, r) * (1.0 - smoothstep(reach - 1.6, reach + 0.5, r)) * exp(-(r - 6.0) * 0.14);
  float gas = (0.06 + arms) * (0.12 + 1.6 * threads * threads) * (0.45 + 0.9 * cloud.r);
  gl_FragColor = vec4(uColor * gas * there * vX.z * (1.0 + 0.6 * uShown.z + 1.5 * vWave), 1.0);
}`;

export function createOuterGas(shared: Shared): Part {
  const shop = new Workshop('outer-gas'), uShown = shownUniform();
  const ring = new THREE.RingGeometry(FROM, TO, AROUND, ACROSS).rotateX(-Math.PI / 2);
  shop.add(new THREE.Mesh(ring, light(VERTEX, FRAGMENT, { ...shared, uShown, uColor: { value: new THREE.Color(...linear('#b8c4cc', 0.11)) } })), ORDER.gas);
  return { object: shop.group, goesWith: 'disc', dispose: shop.dispose, update: ({ look }) => setShown(uShown, look.gas) };
}
