// galaxy/fountain.ts — Galactic Fountain: gas that rises from where stars are born and falls
// back into the disc.
//
// Many supernovae together blow it out at about 70 km/s. Around the Milky Way up to a tenth
// of its hydrogen is on that way, spread some 1.6 kpc up (Marasco & Fraternali 2011), which is one
// unit here: the largest fountains go about as high, most are lower. The gas leaves hot, cools, and
// comes down farther out and behind, which is outward along the arm, over about a hundred million
// years.
//
// The first level brings four fountains, every other one more, each over another pink region. Each
// is a handful of strands from one narrow, bright foot. They part on the way up, fray into threads,
// turn pale and blue-grey, and give out torn, most of them before they are down again: finished
// arches would look like hooks. The unevenness moves slowly along them, and with it one sees the
// gas go.

import * as THREE from 'three';
import { gaussian, seeded } from '../seeded';
import { pinkRegions } from './galaxyBuffers';
import { light, linear, ORDER, ribbons, setShown, SHARED, shownUniform, Workshop, type Part, type Shared } from './part';
import { comesWith, TOP } from './t5Look';

/** Of the strands of each, the veils are wide and thin, the others narrow. */
const FIRST = 4, FOUNTAINS = FIRST + TOP.fountain - 1, STRANDS = 13, VEILS = 3, PIECES = 24;
/** Of the noise texture, along a strand: how much of it one sees at once. */
const REACH = 0.28;
/** Seconds for the gas to go all the way. It moves, and never races. */
const SLOWEST = 80, FASTEST = 55;
/** Seconds after which all of them are back where they began (as in rotation.ts). */
const ROUND = 3600;

const VERTEX = /* glsl */ `
${SHARED}
attribute vec4 aFoot; // where it rises, and the level it comes with
attribute vec4 aOver; // how far it goes along x and z, how high, how bright
attribute vec4 aStrand; // half its width at the top, where it gives out, its row of the noise, its bend
attribute vec3 aClock; // rounds of the noise in ROUND seconds, where it begins, how much brighter while new
uniform float uRound, uStill;
varying vec4 vAt; // along, across, how far the gas has gone, half its width
varying vec4 vLight; // its light, its row, where it gives out, how far it has risen
vec3 onArch(float u) {
  // Steep at first, then carried away along the arm.
  float over = u * (0.3 + 0.7 * u), side = aStrand.w * u * sin(4.0 * u + aStrand.z * 40.0);
  return aFoot.xyz + vec3(aOver.x * over - aOver.y * side, 4.0 * aOver.z * u * (1.0 - u), aOver.y * over + aOver.x * side);
}
/** Where that is on the screen, in device pixels. */
vec2 onScreen(float u) {
  vec4 at = projectionMatrix * modelViewMatrix * vec4(onArch(u), 1.0);
  return at.xy / at.w * vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.0) * uHalfH;
}
void main() {
  float there = comes(aFoot.w) * mix(stirred(0.8), 1.0 + aClock.z, isNew(aFoot.w)) * uOutside, u = position.x;
  gl_Position = NOWHERE;
  if (there <= 0.0) return;
  vec3 p = onArch(u), way = onArch(u + 0.01) - p;
  vec4 mv = modelViewMatrix * vec4(p, 1.0), at = projectionMatrix * mv, on = projectionMatrix * modelViewMatrix * vec4(p + way, 1.0);
  float wide = (0.022 + aStrand.x * smoothstep(0.02, 0.6, u) + 0.06 * smoothstep(0.3, 0.9, u)) * unitAt(max(-mv.z, 11.0));
  // Never wider than its own bend, or it would fold where it turns toward the eye.
  vec2 before = onScreen(u) - onScreen(u - 0.03), after = onScreen(u + 0.03) - onScreen(u);
  float bend = length(before) * length(after) * length(before + after) / max(2.0 * abs(before.x * after.y - before.y * after.x), 1e-3);
  float drawn = max(min(wide, 0.5 * bend), 0.8 * uDensity);
  // Seen from its end a strand lies over itself: as much light to a pixel as from the side.
  float turned = clamp(1.25 * length((modelViewMatrix * vec4(way, 0.0)).xy) / length(way), 0.15, 1.0);
  float clock = fract(uRound * aClock.x + aClock.y);
  vLight = vec4(aOver.w * there * turned * min(1.0, wide / drawn) * (1.0 + 1.5 * waveAt(p)), aStrand.z, aStrand.y, 0.0);
  // With less movement nothing goes along it: it brightens and dims.
  vLight.x *= mix(1.0, 0.85 + 0.25 * sin(6.283 * 3.0 * clock), uStill);
  // A new one rises from its foot, the beginning of it at once.
  vLight.w = mix(0.45 * comes(aFoot.w) + 0.75 * smoothstep(aFoot.w - 1.0, aFoot.w, uShown.y), 1.2, uStill);
  vAt = vec4(position.xy, mix(clock, aClock.y, uStill), aStrand.x);
  gl_Position = beside(at, on, position.y * 1.5 * drawn);
}`;
const FRAGMENT = /* glsl */ `
uniform sampler2D uNoise;
uniform vec3 uHot, uTop, uCold;
varying vec4 vAt, vLight;
void main() {
  float u = clamp(vAt.x, 0.0, 1.0), across = clamp(vAt.y, -1.0, 1.0);
  vec4 n = texture2D(uNoise, vec2(${REACH} * u - vAt.z, vLight.y + 0.5 * vAt.w * across));
  vec4 slow = texture2D(uNoise, vec2(${REACH} * u - vAt.z, vLight.y + 0.37 + 0.2 * vAt.w * across));
  // Whole at the foot, threads higher up, torn where it comes down.
  float frayed = smoothstep(0.08, 0.5, u);
  float threads = mix(1.0, 0.1 + 1.9 * smoothstep(0.4, 1.0, n.g), frayed);
  float torn = smoothstep(mix(-0.5, 0.2, u), mix(0.35, 0.95, u), slow.r);
  float light = (exp(-3.2 * across * across) - 0.04) * threads * torn;
  light *= smoothstep(0.0, 0.03, u) * (1.0 - smoothstep(vLight.z - 0.65, vLight.z - 0.12, u)) * (1.0 - smoothstep(vLight.w - 0.2, vLight.w, u));
  // All strands lie over each other at the foot. Coming down it thins.
  light *= mix(mix(0.26, 0.8, smoothstep(0.05, 0.4, u)), 0.42, smoothstep(0.45, 0.85, u));
  vec3 c = mix(mix(uHot, uTop, smoothstep(0.0, 0.26, u + 0.25 * (n.b - 0.5))), uCold, smoothstep(0.35, 0.8, u + 0.4 * (slow.b - 0.5)));
  gl_FragColor = vec4(c * light * vLight.x, 1.0);
}`;

/** Where they stand: over the largest regions, none close beside another. The first ones are large,
 *  far apart and far out, where the arms are dimmer and a fountain stands out. */
export function fountainFeet(): Array<{ x: number; z: number; size: number }> {
  const feet: Array<{ x: number; z: number; size: number }> = [];
  for (let apart = 0.8; feet.length < FOUNTAINS && apart > 0.05; apart *= 0.7) {
    for (const p of pinkRegions()) {
      if (feet.length < FOUNTAINS && feet.every((f) => Math.hypot(f.x - p.x, f.z - p.z) > apart)) feet.push(p);
    }
  }
  const distance = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
  const weight = (p: { x: number; z: number; size: number }) => p.size * Math.hypot(p.x, p.z);
  const left = feet.sort((a, b) => weight(b) - weight(a)), first = left.splice(0, 1);
  while (left.length) {
    const apart = left.slice(0, 7).map((p) => Math.min(...first.map((f) => distance(f, p))));
    first.push(...left.splice(apart.indexOf(Math.max(...apart)), 1));
  }
  return first;
}

export function createFountain(shared: Shared): Part {
  const shop = new Workshop('galactic-fountain'), rand = seeded(409), uShown = shownUniform(), uStill = { value: 0 }, uRound = { value: 0 };
  const foot: number[] = [], over: number[] = [], strand: number[] = [], clock: number[] = [], feet = fountainFeet();
  comesWith('fountain', FIRST, FOUNTAINS).forEach((level, i) => {
    const { x, z, size } = feet[i % feet.length], r = Math.hypot(x, z);
    // The more stars are born below, the larger, and the first ones largest. Far out the disc
    // pulls the gas back less, and it goes higher.
    const large = (0.5 + 0.55 * size) * (0.8 + 0.3 * rand()) * (2.0 - 1.05 * Math.min(1, i / 12));
    const long = (1.5 + 0.7 * rand()) * large, high = (0.44 + 0.14 * rand()) * large * (0.2 + 0.2 * r);
    // A small one is a wisp. As bright as a large one it would be a little hook. All begin
    // equally clear.
    const wisp = Math.min(1, Math.max(0.5, large * 0.95 - 0.1));
    const rounds = Math.max(1, Math.round((ROUND * REACH) / (FASTEST + (SLOWEST - FASTEST) * rand())));
    for (let k = 0; k < STRANDS; k++) {
      // Outward along the arm, which is back: the disc turns toward decreasing angle. Some of it
      // is blown other ways, and not as far.
      const veil = k < VEILS, stray = gaussian(rand), turn = 0.36 + 0.28 * stray, far = long * (0.45 + 0.6 * rand()) / (1 + 0.3 * Math.abs(stray));
      const out = Math.sin(turn) * far, back = Math.cos(turn) * far;
      foot.push(x + 0.014 * gaussian(rand), 0.02, z + 0.014 * gaussian(rand), level);
      over.push((x / r) * out - (z / r) * back, (z / r) * out + (x / r) * back, high * (0.55 + 0.5 * rand()), wisp * (veil ? 0.5 : 0.1 + 0.5 * rand() ** 3));
      strand.push(veil ? (0.17 + 0.13 * rand()) * Math.min(large, 1.2) : 0.018 + 0.07 * rand() ** 2, 0.8 + 0.4 * rand(), rand(), 0.16 * gaussian(rand));
      clock.push(rounds, rand(), 3.2 / wisp - 1);
    }
  });
  const m = light(VERTEX, FRAGMENT, {
    ...shared, uShown, uStill, uRound,
    uHot: { value: new THREE.Color(...linear('#ff7ba2', 0.3)) }, uTop: { value: new THREE.Color(...linear('#d2b6c8', 0.3)) }, uCold: { value: new THREE.Color(...linear('#a2b0d0', 0.28)) },
  });
  shop.add(new THREE.Mesh(ribbons(foot.length / 4, PIECES, {
    aFoot: { size: 4, values: foot }, aOver: { size: 4, values: over }, aStrand: { size: 4, values: strand }, aClock: { size: 3, values: clock },
  }), m), ORDER.fountain);
  return {
    object: shop.group, goesWith: 'disc', round: uRound, dispose: shop.dispose,
    update({ dt, look, still }) {
      setShown(uShown, look.fountain);
      uStill.value = still ? 1 : 0;
      uRound.value = (uRound.value + dt / ROUND) % 1;
    },
  };
}
