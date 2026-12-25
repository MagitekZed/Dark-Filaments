// galaxy/fountain.ts — Galactic Fountain: gas that rises from where stars are born and falls
// back into the disc.
//
// Many supernovae together blow it out at about 70 km/s. Around the Milky Way up to a tenth
// of its hydrogen is on that way, spread some 1.6 kpc up (Marasco & Fraternali 2011), which is one
// unit here: the arches are lower than the real ones. The gas leaves hot, cools, and comes down
// farther out and behind, over about a hundred million years.
//
// One low, soft arch per pink region, each on its own clock: a train of puffs that rise, spread
// and come down. Puffs, because a ribbon folds over where an arch is seen from its end. More
// levels, more arches.

import * as THREE from 'three';
import { gaussian, seeded } from '../seeded';
import { pinkRegions } from './galaxyBuffers';
import { dots, firstOnes, light, linear, ORDER, setShown, SHARED, shownUniform, Workshop, type Part, type Shared } from './part';

const ARCHES = 28, PUFFS = 36;
/** Seconds for the gas to go up and come down, and rest. */
const SLOWEST = 38, FASTEST = 26;

const VERTEX = /* glsl */ `
${SHARED}
attribute vec4 aFoot; // where it rises, and its place among them
attribute vec4 aOver; // how far it goes along x and z, how high, its clock
attribute vec4 aPuff; // how far behind the front, how far off the arch, how thick
uniform float uClock[${ARCHES}];
uniform float uStill;
uniform vec3 uHot, uTop, uCold;
varying vec3 vC;
void main() {
  float there = shown(aFoot.w) * uOutside, clock = uClock[int(aOver.w + 0.5)];
  // Its place on the arch, 0 to 1. With less movement gas is all along it,
  // and brightens and dims.
  float u = mix(clock * 2.2 - aPuff.x * 1.1, aPuff.x, uStill);
  gl_Position = NOWHERE;
  if (there <= 0.0 || u <= 0.0 || u >= 1.0) return;
  vec3 p = aFoot.xyz + vec3(aOver.x * u, 4.0 * aOver.z * u * (1.0 - u), aOver.y * u);
  float spread = 0.25 + 0.75 * smoothstep(0.0, 0.7, u);
  p += vec3(aPuff.y, 0.5 * aPuff.z, aPuff.z) * spread;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float size = (0.11 + 0.17 * smoothstep(0.0, 0.9, u)) * unitAt(max(-mv.z, 11.0));
  vec3 c = mix(mix(uHot, uTop, smoothstep(0.05, 0.45, u)), uCold, smoothstep(0.5, 0.9, u));
  float light = smoothstep(0.0, 0.12, u) * (1.0 - smoothstep(0.72, 1.0, u)) * mix(1.0 - 0.7 * aPuff.x, 0.5 * pow(sin(3.14159 * clock), 2.0), uStill);
  vC = c * aPuff.w * light * there * (1.0 + 1.5 * waveAt(aFoot.xyz));
  gl_PointSize = max(size, 2.0 * uDensity);
  gl_Position = projectionMatrix * mv;
}`;
const FRAGMENT = /* glsl */ `
varying vec3 vC;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = dot(c, c) * 4.0;
  if (d > 1.0) discard;
  gl_FragColor = vec4(vC * (exp(-d * 3.2) - 0.0408), 1.0);
}`;

/** Where they stand: over the largest regions first, none close beside another. */
export function fountainFeet(): Array<{ x: number; z: number; size: number }> {
  const feet: Array<{ x: number; z: number; size: number }> = [];
  for (let apart = 0.6; feet.length < ARCHES && apart > 0.05; apart *= 0.7) {
    for (const p of pinkRegions()) {
      if (feet.length < ARCHES && feet.every((f) => Math.hypot(f.x - p.x, f.z - p.z) > apart)) feet.push(p);
    }
  }
  return feet;
}

export function createFountain(shared: Shared): Part {
  const shop = new Workshop('galactic-fountain'), rand = seeded(409), uShown = shownUniform(), uStill = { value: 0 };
  const clocks = Array.from({ length: ARCHES }, (_, i) => (i * 0.618034 + 0.3) % 1), seconds = clocks.map(() => FASTEST + (SLOWEST - FASTEST) * rand());
  const position: number[] = [], foot: number[] = [], over: number[] = [], puff: number[] = [];
  fountainFeet().forEach(({ x, z, size }, i) => {
    const r = Math.hypot(x, z), out = 0.7 + 0.45 * rand(), back = 0.35 + 0.5 * rand(), high = 0.3 + 0.12 * size + 0.12 * rand();
    for (let k = 0; k < PUFFS; k++) {
      position.push(0, 0, 0);
      foot.push(x, 0.02, z, i / ARCHES);
      // Out, and behind: the disc turns toward decreasing angle.
      over.push((x / r) * out - (z / r) * back, (z / r) * out + (x / r) * back, high, i);
      puff.push((k + rand() * 0.8) / PUFFS, gaussian(rand) * 0.04, gaussian(rand) * 0.04, 0.3 + 1.1 * rand() + 0.6 * firstOnes(i, 4));
    }
  });
  const m = light(VERTEX, FRAGMENT, {
    ...shared, uShown, uStill, uClock: { value: clocks },
    uHot: { value: new THREE.Color(...linear('#ff8fb2', 0.17)) }, uTop: { value: new THREE.Color(...linear('#ecd6e8', 0.12)) }, uCold: { value: new THREE.Color(...linear('#b4bfdc', 0.1)) },
  });
  shop.add(new THREE.Points(dots({ position: { size: 3, values: position }, aFoot: { size: 4, values: foot }, aOver: { size: 4, values: over }, aPuff: { size: 4, values: puff } }), m), ORDER.fountain);
  return {
    object: shop.group, goesWith: 'disc', dispose: shop.dispose,
    update({ dt, look, still }) {
      setShown(uShown, look.fountain);
      uStill.value = still ? 1 : 0;
      for (let i = 0; i < ARCHES; i++) clocks[i] = (clocks[i] + dt / seconds[i]) % 1;
    },
  };
}
