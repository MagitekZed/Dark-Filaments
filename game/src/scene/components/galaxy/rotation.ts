// galaxy/rotation.ts — Galactic Rotation: stars drawn out along the circles they go on.
//
// From about 5 to 20 kpc from the center everything in the disc moves at nearly the same
// speed, about 229 km/s at the sun's distance (Eilers 2019). So all streaks are equally long,
// and the farther in, the more of its circle one covers. Each is what the star has gone in
// the last few seconds: the stars really move, those far in a little ahead of the arms,
// those far out a little behind. More levels, more streaks. Nothing goes faster.

import * as THREE from 'three';
import { GALAXY_SPIN_RATE } from '../../sceneParams';
import { gaussian, seeded } from '../seeded';
import { light, linear, ORDER, ribbons, setShown, SHARED, shownUniform, Workshop, type Part, type Shared } from './part';
import { comesWith } from './t5Look';

const STREAKS = 170, FIRST = 24, PIECES = 8;
const INNER = 1.5, OUTER = 6.6;
/** Where the arms and the stars go round together, in units: about 8.5 kpc. */
const COROTATION = 5.2;
const SPEED = GALAXY_SPIN_RATE * COROTATION;
/** So many seconds of its way are to be seen. */
const TRAIL = 4.5;
/** Seconds after which every star is back where it began, against the disc. Each goes round a
 *  whole number of times until then, so that its phase can start over without a jump. */
const ROUND = 3600;

const VERTEX = /* glsl */ `
${SHARED}
attribute vec4 aOrbit; // radius, angle, height, rounds in ROUND seconds
attribute vec4 aLight; // color, and the level it comes with
uniform float uRound, uLength;
varying vec3 vC;
varying vec2 vAt;
vec3 onCircle(float a) { return vec3(aOrbit.x * cos(a), aOrbit.z, aOrbit.x * sin(a)); }
void main() {
  float there = shown(aLight.w) * uOutside;
  gl_Position = NOWHERE;
  if (there <= 0.0) return;
  float head = aOrbit.y - fract(uRound * aOrbit.w) * 6.283185, a = head + (1.0 - position.x) * uLength / aOrbit.x;
  vec4 at = projectionMatrix * modelViewMatrix * vec4(onCircle(a), 1.0);
  vec4 on = projectionMatrix * modelViewMatrix * vec4(onCircle(a - 0.01), 1.0);
  vC = aLight.rgb * there * (1.0 + 1.2 * waveAt(onCircle(head)));
  vAt = position.xy;
  gl_Position = beside(at, on, position.y * clamp(0.018 * unitAt(at.w), 0.8 * uDensity, 1.6 * uDensity));
}`;
const FRAGMENT = /* glsl */ `
varying vec3 vC;
varying vec2 vAt;
void main() {
  float along = clamp(vAt.x, 0.0, 1.0), across = clamp(vAt.y, -1.0, 1.0);
  // Soft at both ends. A bright head would make it a comet.
  gl_FragColor = vec4(vC * exp(-3.0 * across * across) * along * smoothstep(0.0, 0.8, along) * (1.0 - smoothstep(0.75, 1.0, along)), 1.0);
}`;

export function createRotation(shared: Shared): Part {
  const shop = new Workshop('galactic-rotation'), rand = seeded(401), uShown = shownUniform(), uRound = { value: 0 };
  const sides = [0, 1].map(() => ({ orbits: [] as number[], lights: [] as number[] }));
  const levels = comesWith('rotation', FIRST, STREAKS);
  levels.forEach((level, i) => {
    // Evenly over the disc.
    const r = Math.sqrt(INNER ** 2 + ((i * 0.618034) % 1) * (OUTER ** 2 - INNER ** 2)), against = SPEED / r - GALAXY_SPIN_RATE;
    const high = gaussian(rand) * 0.05, { orbits, lights } = sides[high > 0 ? 1 : 0];
    orbits.push(r, rand() * Math.PI * 2, high, Math.round((against * ROUND) / (2 * Math.PI)));
    // One clear one with every level, all of the first; the rest are hardly there.
    const clear = level === 1 || levels[i - 1] !== level, old = rand() < (r < 2.6 ? 1 : 0.45);
    const bright = clear ? (0.36 + 0.34 * rand()) * (1 - 0.4 * Math.min(1, level / 40)) : 0.1 + 0.3 * rand() ** 2;
    lights.push(...linear(old ? (rand() < 0.5 ? '#ffd29a' : '#ffb876') : rand() < 0.6 ? '#cfe0ff' : '#ffffff', bright), level);
  });
  const m = light(VERTEX, FRAGMENT, { ...shared, uShown, uRound, uLength: { value: SPEED * TRAIL } });
  // Those below the middle of the disc shine through its dust.
  sides.forEach(({ orbits, lights }, above) =>
    shop.add(new THREE.Mesh(ribbons(orbits.length / 4, PIECES, { aOrbit: { size: 4, values: orbits }, aLight: { size: 4, values: lights } }), m), above ? ORDER.rotationAbove : ORDER.rotationBelow));
  return {
    object: shop.group, goesWith: 'disc', dispose: shop.dispose,
    update({ dt, look, still }) {
      setShown(uShown, look.rotation);
      if (!still) uRound.value = (uRound.value + dt / ROUND) % 1;
    },
  };
}
