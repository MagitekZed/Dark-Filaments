// galaxy/outerGas.ts — Galactic Coupling, in the picture: the arms go on beyond the stars.
//
// Hydrogen reaches at least 25 kpc out, about twice as far as the stars drawn here, and the
// arms go on in it (Levine 2006). It shines only in radio light, at 21 cm, so it is thin and
// pale. Its rim is bent, by more than 4 kpc at 25 kpc: toward the galaxy's north where one looks
// from the sun along the way it goes, the other way, and much less, on the far side. Here it is
// drawn flatter in the north. How fast the bend turns is argued, in any case far more slowly than
// the disc, so here it stands still and the arms go through it.
//
// It is by the arms that the parts of the disc pull on each other. Every level lights one piece
// more, on one of the four after the other, from where its stars end outward.
//
// What Galactic Coupling does to a tap is in tapSends.ts. (The wave there was before the motes, which the dev
// panel can still bring back, runs on out into this gas.)

import * as THREE from 'three';
import { ARM } from '../arm/armMath';
import { SPIRAL_NOISE } from '../arm/armShaders';
import { farAngle } from './galaxyMath';
import { light, linear, ORDER, setShown, SHARED, shownUniform, Workshop, type Part, type Shared } from './part';
import { WAVE_GLSL } from './tapShaders';
import { TOP } from './t5Look';

const FROM = 4.8, TO = 12.2, ACROSS = 14, AROUND = 128;
/** Which way the rim is bent north, in the frame that does not turn (atan2(z, x)). */
const NORTH_AT = -28.2 * THREE.MathUtils.DEG2RAD;
const f = (x: number) => x.toFixed(6);
const wind = 1 / Math.tan(ARM.pitch), START = Math.log(5.6), END = Math.log(TO);
/** The second arm is a straight line in (ln r, angle) out here. */
const farWind = (farAngle(END) - farAngle(START)) / (END - START);

const VERTEX = /* glsl */ `
${SHARED}
varying vec3 vX;
varying float vHigh;
void main() {
  float r = length(position.xz), side = cos(atan(position.z, position.x) - uTurn - ${f(NORTH_AT)});
  // The disc is seen from the south: north is down.
  vec3 p = vec3(position.x, -1.1 * pow(max(0.0, r - 6.5) / 5.5, 1.7) * side * (side > 0.0 ? 1.0 : 0.5), position.z);
  vX = vec3(position.xz, uOutside);
  vHigh = p.y;
  gl_Position = uShown.x * uOutside <= 0.0 ? NOWHERE : projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const FRAGMENT = /* glsl */ `
#define TAU 6.283185
uniform sampler2D uNoise;
uniform vec3 uColor;
varying vec3 vX;
varying float vHigh;
uniform vec2 uShown;
${WAVE_GLSL}
${SPIRAL_NOISE}
/** How far out each of the four arms has come with so many levels, 0 to 1: every level carries
 *  one of them a piece on. The first level carries two of them out of the stars. */
vec4 reached(float level) {
  vec4 turn = 0.25 * (level - vec4(0.0, 1.0, 2.0, 3.0)), pieces = max(vec4(0.0), floor(turn) + smoothstep(0.75, 1.0, fract(turn)) + 1.0);
  return sqrt((pieces + 1.0) / ${f((TOP.gas + 1) / 4 + 1)}) * min(pieces, 1.0) * min(level, 1.0);
}
void main() {
  float r = length(vX.xy), L = log(r), a = atan(vX.y, vX.x);
  vec4 cloud = texture2D(uNoise, vX.xy * 0.11);
  // The middles of the two main arms and of the two broken ones, as in galaxyMath.ts.
  float one = (L - ${f(Math.log(1.6))}) * ${f(wind)}, two = ${f(farAngle(START))} + (L - ${f(START)}) * ${f(farWind)};
  vec4 middle = vec4(one, two, vec2(0.5 * (one + two)) + vec2(0.0, 0.5 * TAU)), wide = vec4(0.34, 0.34, 0.24, 0.24) * mix(1.0, 1.35, smoothstep(6.0, 11.0, r));
  vec4 d = a + (cloud.b - 0.5) * 0.5 - middle;
  d -= TAU * floor(d / TAU + 0.5);
  // How far along its arm this is, square to the arm.
  vec4 along = (L + ${f(Math.sin(ARM.pitch) * Math.cos(ARM.pitch))} * d + 0.1 * (cloud.r - 0.5) - ${f(START)}) / ${f(END - START)};
  vec4 arms = exp(-d * d / (wide * wide)) * vec4(1.0, 0.95, 0.6, 0.55) + 0.02;
  // Every arm ends in a long soft tip. The one that has come farther is brighter for a while,
  // its new end most, but at the first level less so: that brings the most of all.
  vec4 end = reached(uShown.x), old = reached(uShown.y), there = 1.0 - smoothstep(end - 0.24, end, along);
  there *= there * (1.0 + smoothstep(0.0, 0.01, end - old) * (0.5 + smoothstep(old - 0.2, old, along)) * (1.0 + 0.7 * min(uShown.y, 1.0)) / (1.0 + 0.25 * max(0.0, uShown.x - uShown.y - 1.0)));
  // Broad threads, fine ones within them, and round lumps through both, or it would look brushed.
  // Outward more and more of the gas is torn away between them.
  vec4 lump = texture2D(uNoise, vX.xy * 0.29 + 0.4);
  float far_ = smoothstep(5.6, 9.5, r), bent = L + 0.05 * (cloud.r - 0.5);
  float threads = spiralNoise(bent, a, 2.8, 4.0, 1.6, vec2(0.2, 0.6)).r, fine = spiralNoise(bent, a, 2.8, 11.0, 5.0, vec2(0.7, 0.3)).r;
  float torn = 0.45 * spiralNoise(bent, a, 2.8, 6.0, 4.0, vec2(0.45, 0.15)).b + 0.55 * lump.b;
  threads = mix(threads, 0.35 * threads + 0.75 * fine, 0.45 + 0.45 * far_);
  float holes = mix(1.0, smoothstep(0.2, 0.8, 0.75 * torn + 0.25 * fine + 0.1), far_);
  // Brightest where the arm's stars end, and thinner and thinner outward.
  float thin = smoothstep(${f(FROM)}, 6.0, r) * exp(-(r - 6.0) * 0.2) * (1.0 - smoothstep(10.6, 12.0, r));
  float gas = dot(arms, there) * (0.45 + 0.75 * threads * threads) * (0.2 + 1.7 * cloud.r * cloud.r + 0.5 * lump.r) * holes;
  float wave = waveAt(vec3(vX.x, vHigh, vX.y), 0.9 * (threads - 0.5));
  gl_FragColor = vec4(uColor * gas * thin * vX.z * (1.0 + 1.5 * wave), 1.0);
}`;

export function createOuterGas(shared: Shared): Part {
  const shop = new Workshop('outer-gas'), uShown = shownUniform();
  const ring = new THREE.RingGeometry(FROM, TO, AROUND, ACROSS).rotateX(-Math.PI / 2);
  shop.add(new THREE.Mesh(ring, light(VERTEX, FRAGMENT, { ...shared, uShown, uColor: { value: new THREE.Color(...linear('#a8b7d3', 0.135)) } })), ORDER.gas);
  return { object: shop.group, goesWith: 'disc', dispose: shop.dispose, update: ({ look }) => setShown(uShown, look.gas) };
}
