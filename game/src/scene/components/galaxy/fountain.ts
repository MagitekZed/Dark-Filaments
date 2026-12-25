// galaxy/fountain.ts — Galactic Fountain: gas that rises from where stars are born and falls
// back into the disc.
//
// Many supernovae together blow it out at about 70 km/s. Around the Milky Way up to a tenth
// of its hydrogen is on that way, spread some 1.6 kpc up (Marasco & Fraternali 2011), which is one
// unit here: the arches are lower than the real ones. The gas leaves hot, cools, and comes down
// farther out and behind, which is outward along the arm, over about a hundred million years.
//
// Low, soft arches over the largest pink regions. Gas is on all of the arch at any time, and a
// slow, brighter stretch goes along it, each on its own clock. Every level is one strand of gas:
// first an arch over another region, then beside those that are there.

import * as THREE from 'three';
import { gaussian, seeded } from '../seeded';
import { pinkRegions } from './galaxyBuffers';
import { dots, light, linear, ORDER, setShown, SHARED, shownUniform, Workshop, type Part, type Shared } from './part';
import { comesWith, TOP } from './t5Look';

const FEET = 22, FIRST = 5, STRANDS = Math.max(60, TOP.fountain + FIRST - 1), PUFFS = 36;
/** Seconds for the brighter stretch to go all the way. */
const SLOWEST = 38, FASTEST = 26;
/** Seconds after which all of them are back where they began (as in rotation.ts). */
const ROUND = 3600;

const VERTEX = /* glsl */ `
${SHARED}
attribute vec4 aFoot; // where it rises, and the level it comes with
attribute vec4 aOver; // how far it goes along x and z, how high, how bright
attribute vec4 aPuff; // where on the arch, how far off it, how thick
attribute vec2 aClock; // rounds in ROUND seconds, and where it begins
uniform float uRound, uStill;
uniform vec3 uHot, uTop, uCold;
varying vec3 vC;
void main() {
  float there = shown(aFoot.w) * uOutside, u = aPuff.x;
  // A new one rises from its foot, the beginning of it at once.
  float risen = mix(0.45 * comes(aFoot.w) + 0.75 * smoothstep(aFoot.w - 1.0, aFoot.w, uShown.y), 1.2, uStill);
  gl_Position = NOWHERE;
  there *= 1.0 - smoothstep(risen - 0.2, risen, u);
  if (there <= 0.0) return;
  vec3 p = aFoot.xyz + vec3(aOver.x * u, 4.0 * aOver.z * u * (1.0 - u), aOver.y * u);
  p += vec3(aPuff.y, 0.6 * aPuff.z, aPuff.z) * (0.3 + 0.7 * smoothstep(0.0, 0.6, u));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float size = (0.13 + 0.13 * smoothstep(0.0, 0.8, u)) * unitAt(max(-mv.z, 11.0));
  vec3 c = mix(mix(uHot, uTop, smoothstep(0.05, 0.45, u)), uCold, smoothstep(0.5, 0.95, u));
  float clock = fract(uRound * aClock.x + aClock.y), stretch = (u - (1.6 * clock - 0.3)) / 0.2;
  float light = smoothstep(0.0, 0.1, u) * (1.0 - smoothstep(0.7, 1.0, u));
  light *= mix(0.45 + 0.75 * exp(-stretch * stretch), 0.5 + 0.4 * sin(6.283 * clock), uStill);
  // Seen from its end an arch lies one puff over the other: as much light to a pixel as from the side.
  vec3 way = vec3(aOver.x, 4.0 * aOver.z * (1.0 - 2.0 * u), aOver.y);
  light *= clamp(1.25 * length((modelViewMatrix * vec4(way, 0.0)).xy) / length(way), 0.2, 1.0);
  vC = c * aPuff.w * aOver.w * light * there * (1.0 + 1.5 * waveAt(aFoot.xyz));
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

/** Where they stand: over the largest regions, none close beside another. The first ones are far
 *  out and far apart, where the arms are dimmer and an arch stands out. */
export function fountainFeet(): Array<{ x: number; z: number; size: number }> {
  const feet: Array<{ x: number; z: number; size: number }> = [];
  for (let apart = 0.8; feet.length < FEET && apart > 0.05; apart *= 0.7) {
    for (const p of pinkRegions()) {
      if (feet.length < FEET && feet.every((f) => Math.hypot(f.x - p.x, f.z - p.z) > apart)) feet.push(p);
    }
  }
  const distance = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
  const left = feet.sort((a, b) => Math.hypot(b.x, b.z) - Math.hypot(a.x, a.z)), first = left.splice(0, 1);
  while (left.length) {
    const apart = left.slice(0, 7).map((p) => Math.min(...first.map((f) => distance(f, p))));
    first.push(...left.splice(apart.indexOf(Math.max(...apart)), 1));
  }
  return first;
}

export function createFountain(shared: Shared): Part {
  const shop = new Workshop('galactic-fountain'), rand = seeded(409), uShown = shownUniform(), uStill = { value: 0 }, uRound = { value: 0 };
  const position: number[] = [], foot: number[] = [], over: number[] = [], puff: number[] = [], clock: number[] = [], feet = fountainFeet();
  comesWith('fountain', FIRST, STRANDS).forEach((level, i) => {
    const { x, z, size } = feet[i % FEET], beside = Math.floor(i / FEET), r = Math.hypot(x, z);
    // Outward along the arm, which is back: the disc turns toward decreasing angle.
    const long = (1.15 + 0.6 * rand()) * (1 - 0.1 * beside), turn = 0.36 + (beside ? 0.45 * (rand() - 0.5) : 0), out = Math.sin(turn) * long, back = Math.cos(turn) * long;
    const high = (0.3 + 0.12 * size + 0.1 * rand()) * (1 - 0.12 * beside), bright = beside ? 0.55 : i < 9 ? 1.2 : 1;
    const rounds = Math.round(ROUND / (FASTEST + (SLOWEST - FASTEST) * rand())), begins = (i * 0.618034 + 0.3) % 1;
    for (let k = 0; k < PUFFS; k++) {
      position.push(0, 0, 0);
      foot.push(x + beside * 0.05 * gaussian(rand), 0.02, z + beside * 0.05 * gaussian(rand), level);
      over.push((x / r) * out - (z / r) * back, (z / r) * out + (x / r) * back, high, bright);
      puff.push((k + rand()) / PUFFS, gaussian(rand) * 0.035, gaussian(rand) * 0.035, 0.45 + 0.7 * rand() ** 2);
      clock.push(rounds, begins);
    }
  });
  const m = light(VERTEX, FRAGMENT, {
    ...shared, uShown, uStill, uRound,
    uHot: { value: new THREE.Color(...linear('#ff86ac', 0.2)) }, uTop: { value: new THREE.Color(...linear('#e0b4c8', 0.13)) }, uCold: { value: new THREE.Color(...linear('#a3afd0', 0.11)) },
  });
  shop.add(new THREE.Points(dots({
    position: { size: 3, values: position }, aFoot: { size: 4, values: foot }, aOver: { size: 4, values: over }, aPuff: { size: 4, values: puff }, aClock: { size: 2, values: clock },
  }), m), ORDER.fountain);
  return {
    object: shop.group, goesWith: 'disc', dispose: shop.dispose,
    update({ dt, look, still }) {
      setShown(uShown, look.fountain);
      uStill.value = still ? 1 : 0;
      uRound.value = (uRound.value + dt / ROUND) % 1;
    },
  };
}
