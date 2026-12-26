// localGroup/discPoints.ts — a galaxy with a disc as a handful of numbers, and the points of light it
// is grained with: old stars, the bulge, young stars, star clouds and pink regions.
//
// Own frame as in T5: the disc in y = 0, turning about +y toward decreasing angle, arms winding
// outward toward increasing angle. EDGE units from the middle to where its light ends.

import * as THREE from 'three';
import { picker, PointTable, type Colors } from '../pointTable';
import { gaussian, seeded } from '../seeded';

export const EDGE = 7;
const { smoothstep } = THREE.MathUtils;

/** A soft ball of light, drawn out: the middle of a galaxy is made of a few. */
export interface Blob {
  size: [number, number, number];
  turn?: number;
  light: number;
  color: string;
}
export interface DiscSpec {
  name: string;
  seed: number;
  /** How fast its light falls outward, in edge radii, and how frayed the rim is. */
  fall: number;
  ragged: number;
  /** Colors of the old light inside and outside, and of the young; between which radii the one
   *  goes over into the other. */
  inner: string;
  outer: string;
  young: string;
  split: [number, number];
  /** How bright the old light is. */
  disc: number;
  /** pitch in degrees; narrow: how sharp; from and to: radii; stray: how far they wander. */
  arms: { many: number; pitch: number; phase: number; narrow: number; from: number; to: number; light: number; stray: number };
  /** Patches of young stars everywhere, drawn out the way it turns. */
  floc: { light: number; cot: number; turns: number; from: number };
  /** 0: its patches are drawn out the way it turns. 1: they lie anyhow. */
  loose: number;
  rings: ReadonlyArray<{ at: number; wide: number; light: number; even: number }>;
  dust: { arm: number; ring: number; web: number };
  /** It is a little larger toward one side. */
  lop: [much: number, angle: number];
  blobs: readonly Blob[];
  /** How many points of each kind. `warm`: how far out the old ones are golden. */
  stars: { old: number; young: number; clouds: number; pink: number; bright: number; warm: number; pinkSize?: number; bulge?: number };
  named?: ReadonlyArray<{ x: number; z: number; size: number; kind: 'pink' | 'blue' }>;
  /** Within this radius it is smooth: no lanes, no streaks. A real bulge has no grooves. */
  calm?: number;
  /** How strongly its light is drawn out the way it turns. */
  streaks?: number;
  /** Above this much light the color of the middle only deepens slowly and never runs to white: on a tall
   *  window and on a wide one. */
  most?: readonly [tall: number, wide: number];
  /** How much of the disc's light gives way under the bulge, and how far out: smaller is farther. */
  yields?: number;
  yieldsTo?: number;
  /** How firmly the brightest parts of the disc are held back from white. */
  keeps?: number;
  /** How much it hides of what stands behind it, 0 to 1 (veil.ts). */
  veil?: number;
}

/** Where in the noise its clouds are cut from. */
export const shiftOf = ({ seed }: DiscSpec): [number, number] => [(seed * 0.377) % 1, (seed * 0.613) % 1];
/** 1 / tan of how steeply its arms wind. */
export const cotOf = ({ arms }: DiscSpec): number => 1 / Math.tan(THREE.MathUtils.degToRad(arms.pitch));

const falls = (s: DiscSpec, r: number) => Math.exp(-r / s.fall) * (1 - smoothstep(r, 0.62, 1));
/** How much young light there is, without the noise (FS_LIGHT in discShaders.ts). */
function youngAt(s: DiscSpec, r: number, a: number): number {
  const L = Math.log(Math.max(r, 0.004)), up = (from: number, to: number) => smoothstep(r, from, to);
  const phase = s.arms.many * (a - L * cotOf(s) - s.arms.phase) + s.arms.stray * 0.6 * Math.sin(L * 5 + shiftOf(s)[0] * 40);
  let light = Math.exp(s.arms.narrow * (Math.cos(phase + 0.35) - 1)) * up(s.arms.from, s.arms.from + 0.12) * (1 - up(s.arms.to - 0.3, s.arms.to)) * s.arms.light;
  for (const ring of s.rings) {
    const q = (r - ring.at - 0.018 * Math.sin(a + 2)) / ring.wide;
    light += Math.exp(-q * q * (q > 0 ? 0.7 : 1.5)) * ring.light;
  }
  return light + 0.35 * s.floc.light * up(s.floc.from, s.floc.from + 0.2) * (1 - up(0.75, 1));
}

/** Where a pink region is, and how large. `card`: it is there only once that is bought. */
export interface Pink {
  x: number;
  z: number;
  size: number;
  card?: string;
}
export interface DiscPoints {
  /** Below the dust and above it. */
  old: [THREE.BufferGeometry, THREE.BufferGeometry];
  bulge: [THREE.BufferGeometry, THREE.BufferGeometry];
  young: THREE.BufferGeometry;
  clouds: THREE.BufferGeometry;
  glows: THREE.BufferGeometry;
  pinks: readonly Pink[];
}

const OLD: Colors = [[0.5, '#ffd9a8'], [0.3, '#f0b878'], [0.2, '#fff0dc']];
const PALE: Colors = [[0.4, '#d8c4b4'], [0.35, '#b9bfd6'], [0.25, '#9fb4e0']];
const BLUE: Colors = [[0.5, '#cfe0ff'], [0.32, '#9fc0ff'], [0.18, '#ffffff']];
/** So many points in one step of the work. */
const AT_A_TIME = 1500;

export function* discPoints(s: DiscSpec): Generator<void, DiscPoints> {
  const rand = seeded(s.seed), pick = picker(rand);
  /** A radius and an angle, more often where there is more light. */
  const somewhere = (weight: (r: number, a: number) => number, top: number): [r: number, a: number] => {
    for (let k = 0; k < 90; k++) {
      const r = rand(), a = rand() * 6.28318;
      if (rand() * top < r * weight(r, a)) return [r, a];
    }
    return [0.3 + 0.4 * rand(), rand() * 6.28318];
  };
  const inPlane = ([r, a]: readonly [number, number]) => {
    const far = EDGE * r * (1 + s.lop[0] * Math.cos(a - s.lop[1]));
    return [far * Math.cos(a), far * Math.sin(a)] as const;
  };

  const old: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const t = new PointTable();
    for (let i = 0; i < s.stars.old / 2; i++) {
      const at = somewhere((r) => falls(s, r), 0.16), [x, z] = inPlane(at);
      const p = { x, y: side * Math.abs(gaussian(rand)) * 0.12, z }, color = pick(at[0] < s.split[1] * s.stars.warm + rand() * 0.2 ? OLD : PALE);
      t.add(p, color, 0.09 + rand() ** 10 * 0.9, 0.032 + rand() ** 10 * 0.03);
      if (i % AT_A_TIME === AT_A_TIME - 1) yield;
    }
    old.push(t.geometry());
    yield;
  }

  const inner = s.blobs.filter((b) => b.size[0] < EDGE * 0.32), bulge: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const t = new PointTable();
    for (let i = 0; i < (s.stars.bulge ?? 2000) / 2 && inner.length; i++) {
      const b = inner[Math.floor(rand() * inner.length)], c = Math.cos(b.turn ?? 0), k = Math.sin(b.turn ?? 0);
      const x = gaussian(rand) * b.size[0], y = Math.abs(gaussian(rand)) * b.size[1] * side, z = gaussian(rand) * b.size[2];
      t.add({ x: c * x - k * z, y, z: k * x + c * z }, pick(OLD), 0.1 + rand() ** 6 * 0.7, 0.034 + rand() ** 8 * 0.02);
    }
    bulge.push(t.geometry());
    yield;
  }

  const weight = (r: number, a: number) => youngAt(s, r, a) * falls(s, r) ** 0.75;
  let top = 0;
  for (let i = 0; i < 4000; i++) {
    const r = rand();
    top = Math.max(top, r * weight(r, rand() * 6.28318));
  }
  const young = new PointTable(), clouds = new PointTable(), glows = new PointTable(), pinks: Pink[] = [];
  for (let i = 0; i < s.stars.young; i++) {
    const [x, z] = inPlane(somewhere(weight, top));
    const p = { x: x + gaussian(rand) * 0.06, y: gaussian(rand) * 0.06, z: z + gaussian(rand) * 0.06 };
    young.add(p, pick(BLUE), 0.11 + rand() ** 9 * 1.5, 0.034 + rand() ** 9 * 0.03);
    if (i % AT_A_TIME === AT_A_TIME - 1) yield;
  }
  /** A star cloud: crowded in its middle, in a soft blue glow. */
  const knot = (x: number, z: number, size: number, dim: number) => {
    for (let k = 0, many = Math.round(5 + size * size * 26); k < many; k++) {
      const q = 0.085 * size * rand() ** 1.4, p = { x: x + gaussian(rand) * q, y: gaussian(rand) * q * 0.4, z: z + gaussian(rand) * q };
      clouds.add(p, pick(BLUE), (0.22 + rand() ** 6 * 2.2) * dim, 0.034 + rand() ** 6 * 0.034);
    }
    glows.add({ x, y: 0, z }, '#9dbcff', 0.29 * dim * Math.min(1, size), 0.17 * size);
    glows.add({ x, y: 0, z }, '#86a8f0', 0.12 * dim, 0.42 * size);
  };
  /** Hydrogen lit from inside: a soft pink glow, brighter lumps, a pale heart. */
  const pink = (x: number, z: number, size: number, dim: number) => {
    pinks.push({ x, z, size });
    glows.add({ x, y: 0, z }, '#ff4f86', 0.3 * dim, 0.26 * size);
    for (let k = 0, many = 2 + Math.round(size * 4); k < many; k++) {
      const q = 0.05 * size, p = { x: x + gaussian(rand) * q, y: gaussian(rand) * q * 0.4, z: z + gaussian(rand) * q };
      glows.add(p, rand() < 0.6 ? '#ff4f86' : '#ff7fa6', (0.45 + rand() * 0.6) * dim, (0.06 + rand() * 0.06) * (0.6 + 0.5 * size));
    }
    clouds.add({ x, y: 0, z }, '#ffe0ea', 0.9 * dim, 0.045);
  };
  yield;
  for (let i = 0; i < s.stars.clouds; i++) {
    const at = somewhere(weight, top), [x, z] = inPlane(at);
    knot(x, z, 0.45 + 0.35 * rand() + 0.8 * rand() ** 5, 0.35 + 0.65 * Math.min(1, falls(s, at[0]) / 0.3));
  }
  yield;
  for (let i = 0; i < s.stars.pink; i++) {
    // Every fifth one is large.
    const at = somewhere(weight, top), [x, z] = inPlane(at), large = i % 5 === 0;
    pink(x, z, (s.stars.pinkSize ?? 1) * (large ? 0.8 + rand() * 0.5 : 0.3 + rand() * 0.4), (large ? 1 : 0.4 + 0.5 * rand()) * (0.55 + 0.45 * Math.min(1, falls(s, at[0]) / 0.3)));
  }
  for (const { kind, x, z, size } of s.named ?? []) {
    for (let k = 0, many = kind === 'pink' ? 5 : 4, q = 0.09 * size; k < many; k++) (kind === 'pink' ? pink : knot)(x + gaussian(rand) * q, z + gaussian(rand) * q, size * (k ? 0.6 : 1), 1.1);
  }
  return {
    old: old as DiscPoints['old'], bulge: bulge as DiscPoints['bulge'],
    young: young.geometry(), clouds: clouds.geometry(), glows: glows.geometry(), pinks,
  };
}
