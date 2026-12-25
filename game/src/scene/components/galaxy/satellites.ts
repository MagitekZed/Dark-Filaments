// galaxy/satellites.ts — Satellite Galaxies: five small galaxies that belong to ours, one for
// each level.
//
// Directions, and which way each is drawn out, are true (positions and shapes: Local Volume
// Database, 2025). All five are beyond the disc; except for Leo I they are drawn nearer
// than they are, the nearest still nearest, or they would stand outside the window. And they
// are drawn larger than life, apart from the Sagittarius Dwarf, which is really at least that long.
// They do not turn with the disc: one round takes them billions of years.
//
// Not here: Andromeda, Triangulum and the Magellanic Clouds. They come in T6.

import * as THREE from 'three';
import { gaussian, seeded } from '../seeded';
import { dots, light, linear, ORDER, SHARED, Workshop, type Part, type Shared } from './part';
import { SATELLITE_LEVELS } from './t5Look';

interface Satellite {
  name: string;
  /** From the middle of our galaxy: which way, how far, and how far it is drawn, in units. */
  toward: readonly [number, number, number];
  kpc: number;
  drawn: number;
  /** Which way it is drawn out, and how far it reaches along that and across, in units. */
  long: readonly [number, number, number];
  size: readonly [number, number];
  stars: number;
  /** Of one star, in units and in light, and of the glow of those too faint to tell apart. */
  star: readonly [size: number, light: number];
  glow: number;
  colors: readonly string[];
}

const OLD = ['#ffb978', '#ff9c5c', '#ffd9ac'] as const;
export const SATELLITES: readonly Satellite[] = [
  // Being pulled apart now: the largest, long and ragged.
  { name: 'Sagittarius Dwarf', toward: [-0.375, -0.121, -0.919], kpc: 19, drawn: 7.9, long: [0.1, 0.95, -0.29], size: [0.6, 0.17], stars: 230, star: [0.034, 0.75], glow: 0.045, colors: OLD },
  // A thin scatter, longer than wide.
  { name: 'Ursa Major I', toward: [0.586, -0.426, 0.69], kpc: 102, drawn: 10.6, long: [0.23, -0.68, -0.7], size: [0.46, 0.15], stars: 44, star: [0.085, 1.0], glow: 0, colors: OLD },
  // Round and close together; it still made stars a billion years ago.
  { name: 'Leo I', toward: [-0.048, -0.41, 0.911], kpc: 262, drawn: 160.8, long: [0.08, -0.9, -0.43], size: [1.7, 1.25], stars: 80, star: [0.42, 0.2], glow: 0.07, colors: ['#ffe6cc', '#dfe8ff', '#ffcf9e'] },
  // A handful of stars off the pole of the disc.
  { name: 'Coma Berenices', toward: [0.199, -0.74, 0.642], kpc: 43, drawn: 10.5, long: [0.5, 0.5, 0.71], size: [0.24, 0.15], stars: 24, star: [0.085, 1.1], glow: 0, colors: OLD },
  // Another, on the other side.
  { name: 'Carina II', toward: [-0.761, 0.415, 0.499], kpc: 38, drawn: 8.1, long: [-0.43, -0.24, -0.87], size: [0.22, 0.15], stars: 28, star: [0.07, 1.1], glow: 0, colors: OLD },
];
export const satelliteAt = ({ toward, drawn }: Satellite): THREE.Vector3 => new THREE.Vector3(...toward).setLength(drawn);

const VERTEX = /* glsl */ `
${SHARED}
attribute vec4 aLight; // color, and which one it belongs to
attribute vec2 aSize;  // across, and its place among the stars of that one
uniform float uHere[${SATELLITE_LEVELS}], uLit[${SATELLITE_LEVELS}];
varying vec3 vC;
void main() {
  int which = int(aLight.w + 0.5);
  float there = smoothstep(aSize.y * 0.8, aSize.y * 0.8 + 0.2, uHere[which]) * uOutside;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float px = aSize.x * unitAt(-mv.z), least = 2.0 * uDensity, k = min(1.0, px / least);
  vC = aLight.rgb * there * k * k * (1.0 + 1.6 * uLit[which]);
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
  const uHere = { value: new Array<number>(SATELLITE_LEVELS).fill(0) }, lit = { value: new Array<number>(SATELLITE_LEVELS).fill(0) };
  const m = light(VERTEX, FRAGMENT, { ...shared, uHere, uLit: lit });
  SATELLITES.forEach((s, which) => {
    const middle = satelliteAt(s), long = new THREE.Vector3(...s.long).normalize(), side = long.clone().cross(new THREE.Vector3(...s.toward)).normalize(), deep = long.clone().cross(side);
    const position: number[] = [], aLight: number[] = [], aSize: number[] = [];
    const add = (p: THREE.Vector3, color: number[], size: number, rank: number) => {
      position.push(p.x, p.y, p.z);
      aLight.push(...color, which);
      aSize.push(size, rank);
    };
    if (s.glow) {
      // A few soft lights along it, or it would look round.
      for (const t of [-0.8, 0, 0.8]) add(middle.clone().addScaledVector(long, t * (s.size[0] - s.size[1])), linear(s.colors[0], s.glow * (t ? 0.5 : 1)), 4.2 * s.size[1], 0.1);
    }
    for (let i = 0; i < s.stars; i++) {
      // Most of them close to the middle, some of them far along the way it is drawn out.
      const wide = rand() < 0.25 ? 1.9 : 0.85, p = middle.clone().addScaledVector(long, gaussian(rand) * s.size[0] * wide);
      p.addScaledVector(side, gaussian(rand) * s.size[1] * Math.sqrt(wide)).addScaledVector(deep, gaussian(rand) * s.size[1]);
      add(p, linear(s.colors[Math.floor(rand() * s.colors.length)], s.star[1] * (0.45 + 1.3 * rand() ** 5)), s.star[0] * (0.8 + 0.6 * rand() ** 4), i / s.stars);
    }
    const near = middle.z < 0; // before the disc, as the view stands
    shop.add(new THREE.Points(dots({ position: { size: 3, values: position }, aLight: { size: 4, values: aLight }, aSize: { size: 2, values: aSize } }), m), near ? ORDER.nearSatellites : ORDER.farSatellites);
  });
  const spots = SATELLITES.map((s, i) => ({ at: satelliteAt(s), reach: 1.4 * s.size[0], light: i }));
  return {
    object: shop.group, goesWith: 'sky', dispose: shop.dispose, touch: { spots: () => spots, lit },
    update({ look }) {
      const { now } = look.satellites;
      for (let i = 0; i < SATELLITE_LEVELS; i++) uHere.value[i] = Math.min(1, Math.max(0, now - i));
    },
  };
}

