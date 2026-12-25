// galaxy/rotation.ts — Galactic Rotation: stars drawn out along the circles they go on.
//
// From about 5 to 20 kpc from the center everything in the disc moves at nearly the same
// speed, about 229 km/s at the sun's distance (Eilers 2019). So all streaks are equally long,
// and the farther in, the more of its circle one covers. Each is what the star has gone in
// the last three seconds: the stars really move, those far in a little ahead of the arms,
// those far out a little behind. More levels, more streaks. Nothing goes faster.

import * as THREE from 'three';
import { GALAXY_SPIN_RATE } from '../../sceneParams';
import { gaussian, seeded } from '../seeded';
import { firstOnes, light, linear, ORDER, ribbons, setShown, SHARED, shownUniform, Workshop, type Part, type Shared } from './part';

const STREAKS = 240, PIECES = 8;
const INNER = 1.0, OUTER = 6.5;
/** Where the arms and the stars go round together, in units: about 8.5 kpc. */
const COROTATION = 5.2;
const SPEED = GALAXY_SPIN_RATE * COROTATION;
/** Seconds after which every star is back where it began, against the disc. Each goes round a
 *  whole number of times until then, so that its phase can start over without a jump. */
const ROUND = 3600;

const VERTEX = /* glsl */ `
${SHARED}
attribute vec4 aOrbit; // radius, angle, height, rounds in ROUND seconds
attribute vec4 aLight; // color, and its place among them
uniform float uRound, uLength;
varying vec3 vC;
varying vec4 vAt;
vec3 onCircle(float a) { return vec3(aOrbit.x * cos(a), aOrbit.z, aOrbit.x * sin(a)); }
void main() {
  float there = shown(aLight.w) * uOutside;
  gl_Position = NOWHERE;
  if (there <= 0.0) return;
  float turn = uLength / aOrbit.x, head = aOrbit.y - fract(uRound * aOrbit.w) * 6.283185;
  // It ends a little beyond its star, round.
  float along = position.x * 1.06, a = head + (1.0 - along) * turn;
  vec4 at = projectionMatrix * modelViewMatrix * vec4(onCircle(a), 1.0);
  vec4 on = projectionMatrix * modelViewMatrix * vec4(onCircle(a - 0.01), 1.0);
  float wide = clamp(0.018 * unitAt(at.w), 0.75 * uDensity, 1.7 * uDensity);
  vec3 star = onCircle(head);
  vC = aLight.rgb * there * (1.0 + 1.2 * waveAt(star));
  vAt = vec4(along, position.y, 0.06, 0.0);
  gl_Position = beside(at, on, position.y * wide);
}`;
const FRAGMENT = /* glsl */ `
varying vec3 vC;
varying vec4 vAt;
void main() {
  float along = clamp(vAt.x, 0.0, 1.06), across = clamp(vAt.y, -1.0, 1.0);
  float trail = min(along, 1.0);
  float end = 1.0 - smoothstep(1.0, 1.06, along), d = (along - 1.0) / 0.035;
  float soft = exp(-3.0 * across * across);
  gl_FragColor = vec4(vC * soft * (0.42 * trail * trail * end + 0.35 * exp(-d * d)), 1.0);
}`;

export function createRotation(shared: Shared): Part {
  const shop = new Workshop('galactic-rotation'), rand = seeded(401), uShown = shownUniform(), uRound = { value: 0 };
  const orbits: number[] = [], lights: number[] = [];
  for (let i = 0; i < STREAKS; i++) {
    // Evenly over the disc, a little closer together farther in.
    const r = Math.pow(Math.pow(INNER, 1.6) + ((i * 0.618034) % 1) * (Math.pow(OUTER, 1.6) - Math.pow(INNER, 1.6)), 1 / 1.6);
    const against = SPEED / r - GALAXY_SPIN_RATE;
    orbits.push(r, rand() * Math.PI * 2, 0.02 + Math.abs(gaussian(rand)) * 0.05, Math.round((against * ROUND) / (2 * Math.PI)));
    const old = rand() < (r < 2.6 ? 1 : 0.45);
    lights.push(...linear(old ? (rand() < 0.5 ? '#ffd29a' : '#ffb876') : rand() < 0.6 ? '#cfe0ff' : '#ffffff', (r < 2.6 ? 0.56 : 0.46) * (0.4 + 1.1 * rand() ** 3 + firstOnes(i, 40))), i / STREAKS);
  }
  const m = light(VERTEX, FRAGMENT, { ...shared, uShown, uRound, uLength: { value: SPEED * 3 } });
  shop.add(new THREE.Mesh(ribbons(STREAKS, PIECES, { aOrbit: { size: 4, values: orbits }, aLight: { size: 4, values: lights } }), m), ORDER.rotation);
  return {
    object: shop.group, goesWith: 'disc', dispose: shop.dispose,
    update({ dt, look, still }) {
      setShown(uShown, look.rotation);
      if (!still) uRound.value = (uRound.value + dt / ROUND) % 1;
    },
  };
}
