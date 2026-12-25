// galaxy/satellites.ts — Satellite Galaxies: five small galaxies that belong to ours, one for
// each level.
//
// Among the brightest there are, the nearest first. Which way each lies, how long and round it is
// and which way it is drawn out are true (Local Volume Database, 2025). All five are drawn nearer
// than they are, in their true order, or they would stand outside the window for a part or all
// of the time. The first four have about their true size there. Leo I is drawn larger.
// They do not turn with the disc: one round takes them billions of years.
//
// Not here: Andromeda, Triangulum and the Magellanic Clouds, which come in T6, and Sculptor and
// Draco, which are in T3.

import * as THREE from 'three';
import { gaussian, seeded } from '../seeded';
import { dots, light, linear, ORDER, SHARED, Workshop, type Part, type Shared } from './part';

interface Satellite {
  name: string;
  /** From the middle of our galaxy: which way, how far, and how far it is drawn, in units. */
  toward: readonly [number, number, number];
  kpc: number;
  drawn: number;
  /** Which way it is drawn out, and how far it reaches along that and across, in units. */
  long: readonly [number, number, number];
  size: readonly [number, number];
  /** The glow of the stars too faint to tell apart, and the light of those one can. */
  glow: number;
  star: number;
  stars: number;
  colors: readonly string[];
}

const OLD = ['#ffd2a4', '#ffb880', '#ffe2c0'] as const;
export const SATELLITES: readonly Satellite[] = [
  // Being pulled apart now: the largest, long and ragged. It stands on our side of the disc.
  { name: 'Sagittarius Dwarf', toward: [-0.375, -0.121, -0.919], kpc: 19, drawn: 7.3, long: [0.1, 0.95, -0.29], size: [0.62, 0.2], glow: 0.05, star: 0.6, stars: 260, colors: OLD },
  // The longest of the others, and all of its stars are old.
  { name: 'Ursa Minor', toward: [0.835, -0.518, 0.186], kpc: 72, drawn: 7.3, long: [0.53, 0.63, -0.57], size: [0.36, 0.16], glow: 0.05, star: 0.34, stars: 110, colors: OLD },
  // It made stars three times, with long pauses, so not all of them are old.
  { name: 'Carina', toward: [-0.736, 0.496, 0.461], kpc: 105, drawn: 7.5, long: [0.02, -0.64, 0.77], size: [0.28, 0.18], glow: 0.055, star: 0.34, stars: 100, colors: ['#ffd0a0', '#ffe6cc', '#e6e6ff'] },
  // Wide and thin.
  { name: 'Canes Venatici I', toward: [0.317, -0.889, 0.331], kpc: 211, drawn: 7.7, long: [0.29, -0.22, -0.93], size: [0.42, 0.24], glow: 0.026, star: 0.34, stars: 100, colors: OLD },
  // The faint smudge that was in the sky from the start. It made stars until about a billion years ago.
  { name: 'Leo I', toward: [-0.048, -0.41, 0.911], kpc: 262, drawn: 70, long: [0.08, -0.9, -0.43], size: [1.0, 0.7], glow: 0.075, star: 0.3, stars: 110, colors: ['#ffe6cc', '#dfe8ff', '#ffd6ac'] },
];
export const satelliteAt = ({ toward, drawn }: Satellite): THREE.Vector3 => new THREE.Vector3(...toward).setLength(drawn);

const VERTEX = /* glsl */ `
${SHARED}
attribute vec4 aLight; // color, and which one it belongs to
attribute vec2 aSize;  // across, and its place among the stars of that one
uniform float uHere[${SATELLITES.length}], uLit[${SATELLITES.length}];
varying vec3 vC;
void main() {
  int which = int(aLight.w + 0.5);
  float there = smoothstep(aSize.y * 0.8, aSize.y * 0.8 + 0.2, uHere[which]) * uOutside;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float px = aSize.x * unitAt(-mv.z), least = 1.7 * uDensity;
  vC = aLight.rgb * there * (1.0 + 1.6 * uLit[which]);
  gl_PointSize = max(px, least);
  gl_Position = there <= 0.0 ? NOWHERE : projectionMatrix * mv;
}`;
const FRAGMENT = /* glsl */ `
varying vec3 vC;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = dot(c, c) * 4.0;
  if (d > 1.0) discard;
  gl_FragColor = vec4(vC * (exp(-d * 4.0) - 0.0183), 1.0);
}`;

export function createSatellites(shared: Shared): Part {
  const shop = new Workshop('satellite-galaxies'), rand = seeded(431);
  const uHere = { value: new Array<number>(SATELLITES.length).fill(0) }, lit = { value: new Array<number>(SATELLITES.length).fill(0) };
  const m = light(VERTEX, FRAGMENT, { ...shared, uHere, uLit: lit });
  SATELLITES.forEach((s, which) => {
    const middle = satelliteAt(s), long = new THREE.Vector3(...s.long).normalize(), side = long.clone().cross(new THREE.Vector3(...s.toward)).normalize(), deep = long.clone().cross(side);
    const position: number[] = [], aLight: number[] = [], aSize: number[] = [];
    const add = (p: THREE.Vector3, color: number[], size: number, rank: number) => {
      position.push(p.x, p.y, p.z);
      aLight.push(...color, which);
      aSize.push(size, rank);
    };
    // A soft oval: lights as wide as it is across, along the way it is drawn out.
    const [reach, across] = s.size, ends = 1.2 * reach - 0.7 * across, lights = 9, step = (2 * ends) / lights;
    for (let i = 0; i < lights; i++) {
      const t = (i + 0.5) * step - ends;
      add(middle.clone().addScaledVector(long, t), linear(s.colors[0], (s.glow * 1.15 * Math.exp(-2.6 * (t / reach) ** 2)) * Math.min(1, step / (0.5 * across))), 4.6 * across, 0);
    }
    for (let i = 0; i < s.stars; i++) {
      // Most of them close to the middle, some of them far along the way it is drawn out.
      const wide = rand() < 0.25 ? 1.3 : 0.5, p = middle.clone().addScaledVector(long, gaussian(rand) * reach * wide * (which ? 1 : 1.5));
      p.addScaledVector(side, gaussian(rand) * across * wide).addScaledVector(deep, gaussian(rand) * across * wide);
      add(p, linear(s.colors[Math.floor(rand() * s.colors.length)], s.star * (0.2 + 1.8 * rand() ** 5)), 0.034, i / s.stars);
    }
    const near = middle.z < 0; // before the disc, as the view stands
    shop.add(new THREE.Points(dots({ position: { size: 3, values: position }, aLight: { size: 4, values: aLight }, aSize: { size: 2, values: aSize } }), m), near ? ORDER.nearSatellites : ORDER.farSatellites);
  });
  const spots = SATELLITES.map((s, i) => ({ at: satelliteAt(s), reach: 1.6 * s.size[0], light: i }));
  return {
    object: shop.group, goesWith: 'sky', dispose: shop.dispose, touch: { spots: () => spots, lit },
    update({ look }) {
      const { now } = look.satellites;
      for (let i = 0; i < SATELLITES.length; i++) uHere.value[i] = Math.min(1, Math.max(0, now - i));
    },
  };
}

