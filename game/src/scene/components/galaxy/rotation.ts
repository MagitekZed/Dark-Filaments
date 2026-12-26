// galaxy/rotation.ts — Galactic Rotation: stars that have begun to trail, as in a long exposure.
//
// From about 5 to 20 kpc from the center everything in the disc moves at nearly the same
// speed, about 229 km/s at the sun's distance (Eilers 2019). So all trails are equally long,
// and the farther in, the more of its circle one covers. Each is what the star has gone in
// the last few seconds: the stars really move, those far in a little ahead of the arms,
// those far out a little behind. More levels, more trails. Nothing goes faster.
//
// Most are hardly there, and together they comb the disc the way it turns. Inside the ends of
// the bar there are none: stars there do not go in circles.

import * as THREE from 'three';
import { GALAXY_SPIN_RATE } from '../../sceneParams';
import { gaussian, seeded } from '../seeded';
import { BAR_TIP, discLight } from './galaxyMath';
import { light, linear, ORDER, ribbons, setShown, SHARED, shownUniform, Workshop, type Part, type Shared } from './part';
import { comesWith, TOP } from './t5Look';

const FIRST = 26, TRAILS = 8 * TOP.rotation + FIRST, PIECES = 16;
const INNER = BAR_TIP + 0.15, OUTER = 6.4;
/** Where the arms and the stars go round together, in units: about 8.5 kpc. */
const COROTATION = 5.2;
const SPEED = GALAXY_SPIN_RATE * COROTATION;
/** So many seconds of its way are to be seen. */
const TRAIL = 11;
/** The light of a level's own trail while it is new. */
const NEW = 0.27;
/** Seconds after which every star is back where it began, against the disc. Each goes round a
 *  whole number of times until then, so that its phase can start over without a jump. */
const ROUND = 3600;

const VERTEX = /* glsl */ `
${SHARED}
attribute vec4 aOrbit; // radius, angle, height, rounds in ROUND seconds
attribute vec4 aLight; // color, and the level it comes with
attribute vec3 aTrail; // half its width, how much brighter while new, where its light is uneven
uniform float uRound, uLength;
varying vec3 vC;
varying vec2 vAt;
vec3 onCircle(float a) { return vec3(aOrbit.x * cos(a), aOrbit.z, aOrbit.x * sin(a)); }
void main() {
  float there = comes(aLight.w) * mix(stirred(1.0), 1.0 + aTrail.y, sqrt(isNew(aLight.w))) * uOutside;
  gl_Position = NOWHERE;
  if (there <= 0.0) return;
  float head = aOrbit.y - fract(uRound * aOrbit.w) * 6.283185, a = head + (1.0 - position.x) * uLength / aOrbit.x;
  vec4 at = projectionMatrix * modelViewMatrix * vec4(onCircle(a), 1.0);
  vec4 on = projectionMatrix * modelViewMatrix * vec4(onCircle(a - 0.01), 1.0);
  float uneven = 1.0 + 0.3 * sin(7.0 * position.x + aTrail.z) + 0.15 * sin(17.0 * position.x + 2.3 * aTrail.z);
  // Never thinner than a pixel and a half: what is thinner keeps that and is dimmer.
  float wide = aTrail.x * unitAt(at.w), drawn = max(wide, 0.75 * uDensity);
  vC = aLight.rgb * there * uneven * min(1.0, wide / drawn) * (1.0 + 2.0 * waveAt(onCircle(a)));
  vAt = position.xy;
  gl_Position = beside(at, on, position.y * 1.6 * drawn);
}`;
const FRAGMENT = /* glsl */ `
varying vec3 vC;
varying vec2 vAt;
void main() {
  float along = clamp(vAt.x, 0.0, 1.0), across = clamp(vAt.y, -1.0, 1.0);
  // Soft at both ends. A bright head would make it a comet.
  gl_FragColor = vec4(vC * (exp(-3.5 * across * across) - 0.03) * smoothstep(0.0, 0.55, along) * (1.0 - smoothstep(0.62, 1.0, along)), 1.0);
}`;

export function createRotation(shared: Shared): Part {
  const shop = new Workshop('galactic-rotation'), rand = seeded(401), uShown = shownUniform(), uRound = { value: 0 };
  const sides = [0, 1].map(() => ({ orbits: [] as number[], lights: [] as number[], trails: [] as number[] }));
  const levels = comesWith('rotation', FIRST, TRAILS);
  levels.forEach((level, i) => {
    // One clearer one with every level, all of the first; the rest are hardly there, and some of
    // those are not a line but a soft band.
    const own = level > 1 && levels[i - 1] !== level, clear = own || level === 1, band = !clear && rand() < 0.3;
    const r = own ? 2.9 + 2.7 * rand() : Math.sqrt(INNER ** 2 + rand() * (OUTER ** 2 - INNER ** 2)), against = SPEED / r - GALAXY_SPIN_RATE;
    const high = gaussian(rand) * 0.05, { orbits, lights, trails } = sides[own || high > 0 ? 1 : 0];
    orbits.push(r, rand() * Math.PI * 2, own ? Math.abs(high) : high, Math.round((against * ROUND) / (2 * Math.PI)));
    const bright = (level === 1 ? 0.054 + 0.12 * rand() ** 2 : own ? 0.042 + 0.1 * rand() ** 2.5 : band ? 0.007 + 0.007 * rand() : 0.01 + 0.03 * rand() ** 4) * Math.min(1, discLight(r) / 0.3);
    const old = rand() < (r < 3.2 ? 0.8 : 0.4), kept = (old ? 0.75 : 1) * bright;
    lights.push(...linear(old ? (rand() < 0.5 ? '#ecceaa' : '#dfb896') : rand() < 0.6 ? '#8aabff' : '#a9bff5', kept), level);
    // Every level's own one begins equally clear, whatever it keeps.
    trails.push(band ? 0.076 + 0.095 * rand() : clear ? 0.028 + 0.017 * rand() : 0.017 + 0.019 * rand() ** 2, own ? NEW / kept - 1 : clear ? 3 : 1.5, rand() * 6.28);
  });
  const m = light(VERTEX, FRAGMENT, { ...shared, uShown, uRound, uLength: { value: SPEED * TRAIL } });
  // Those below the middle of the disc shine through its dust.
  sides.forEach(({ orbits, lights, trails }, above) =>
    shop.add(new THREE.Mesh(ribbons(orbits.length / 4, PIECES, {
      aOrbit: { size: 4, values: orbits }, aLight: { size: 4, values: lights }, aTrail: { size: 3, values: trails },
    }), m), above ? ORDER.rotationAbove : ORDER.rotationBelow));
  return {
    object: shop.group, goesWith: 'disc', round: uRound, dispose: shop.dispose,
    update({ dt, look, still }) {
      setShown(uShown, look.rotation);
      if (!still) uRound.value = (uRound.value + dt / ROUND) % 1;
    },
  };
}
