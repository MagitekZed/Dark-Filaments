// galaxy/galaxyBuffers.ts — the galaxy's star and nebula tables. Built once per
// session from fixed seeds: the galaxy is the same galaxy in every universe.

import * as THREE from 'three';
import { ARM, armDensity } from '../arm/armMath';
import { HII } from '../arm/armBuffers';
import { gaussian, seeded } from '../seeded';
import {
  alongT4, ARM_ENDS, ARM_THINS, DISC, discLight, farDensity, mainArmPoint, MINOR, minorArmPoint, minorDensity, radiusFromT4, smoothstep, spurRadius, type Spot,
} from './galaxyMath';

const TAU = Math.PI * 2;
type Rand = () => number;

const parsed = new Map<string, THREE.Color>();
function linear(color: string): THREE.Color {
  let c = parsed.get(color);
  if (!c) parsed.set(color, (c = new THREE.Color(color)));
  return c;
}

/** Collects points, then becomes a geometry. */
class Table {
  private readonly at: number[] = [];
  private readonly col: number[] = [];
  private readonly size: number[] = [];
  add(p: Spot, color: string, bright: number, size: number): void {
    const c = linear(color);
    this.at.push(p.x, p.y, p.z);
    this.col.push(c.r * bright, c.g * bright, c.b * bright);
    this.size.push(size);
  }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.at), 3));
    g.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(this.col), 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(this.size), 1));
    return g;
  }
}

const picker = (rand: Rand) => (table: ReadonlyArray<readonly [number, string]>): string => {
  let r = rand();
  for (const [share, color] of table) {
    if (r < share) return color;
    r -= share;
  }
  return table[table.length - 1][1];
};

/** A radius drawn so that light per area follows `weight`. */
function radius(rand: Rand, from: number, to: number, weight: (r: number) => number, top: number): number {
  for (let k = 0; k < 60; k++) {
    const r = from + rand() * (to - from);
    if (rand() * top < r * weight(r)) return r;
  }
  return from + rand() * (to - from);
}

/** How rich a main arm is at a radius, its fading ends included. */
function armWeight(arm: number, r: number): number {
  const dense = arm === 0 ? armDensity((alongT4(r) - ARM.sOuter) / (ARM.sInner - ARM.sOuter)) : farDensity(r);
  return Math.max(0, dense) * discLight(r) * smoothstep(2.0, 2.45, r) * (1 - smoothstep(ARM_THINS, ARM_ENDS[arm], r));
}

/** Fine old stars over the whole disc, following its light. */
function discStars(count: number): THREE.BufferGeometry {
  const rand = seeded(301), pick = picker(rand), t = new Table();
  for (let i = 0; i < count; i++) {
    const r = radius(rand, 0.2, DISC.end, discLight, 1.0), a = rand() * TAU;
    const color = r < 2.4
      ? pick([[0.6, '#e8c49a'], [0.4, '#ffdcb0']])
      : pick([[0.4, '#d8c4b4'], [0.35, '#b9bfd6'], [0.25, '#9fb4e0']]);
    t.add({ x: r * Math.cos(a), y: gaussian(rand) * 0.09, z: r * Math.sin(a) }, color, 0.09 + Math.pow(rand(), 10) * 0.8, 0.032 + Math.pow(rand(), 10) * 0.028);
  }
  return t.geometry();
}

/** The arms' stars on one side of the dust: mostly young and pale blue, crowded
 *  toward the outer side, with older ones spread wider. */
function armStars(count: number, above: boolean): THREE.BufferGeometry {
  const rand = seeded(above ? 311 : 313), pick = picker(rand), t = new Table();
  for (let i = 0; i < count; i++) {
    const arm = rand() < 0.54 ? 0 : 1;
    const r = radius(rand, 2, ARM_ENDS[arm], (x) => armWeight(arm, x), 1.05);
    const old = rand() < 0.35;
    const n = old ? gaussian(rand) * 1.1 : 0.32 + gaussian(rand) * (rand() < 0.25 ? 0.9 : 0.42);
    const y = Math.abs(gaussian(rand)) * (old ? 0.18 : 0.07) * (above ? 1 : -1);
    const color = old
      ? pick([[0.5, '#ffe6c8'], [0.5, '#f3cfa6']])
      : pick([[0.45, '#cfe0ff'], [0.3, '#9fc0ff'], [0.25, '#ffffff']]);
    t.add(mainArmPoint(arm, r, n, y), color, old ? 0.09 + Math.pow(rand(), 9) * 0.5 : 0.11 + Math.pow(rand(), 9) * 1.5, 0.034 + Math.pow(rand(), 9) * 0.03);
  }
  return t.geometry();
}

/** Young stars of the two broken arms. */
function minorStars(count: number): THREE.BufferGeometry {
  const rand = seeded(315), pick = picker(rand), t = new Table();
  for (let i = 0; i < count; i++) {
    const which = rand() < 0.62 ? 0 : 1, { from, to } = MINOR[which];
    const r = radius(rand, from, to, (x) => 0.12 + minorDensity(which, x), 5.8);
    t.add(minorArmPoint(which, r, gaussian(rand) * 0.95, gaussian(rand) * 0.15), pick([[0.5, '#cfe0ff'], [0.3, '#9fc0ff'], [0.2, '#ffffff']]),
      0.1 + Math.pow(rand(), 9) * 1.3, 0.034 + Math.pow(rand(), 9) * 0.028);
  }
  return t.geometry();
}

/** Where a pink nebula is, and how large and bright. */
export interface PinkRegion { x: number; z: number; size: number }

/** Star clouds and pink nebulae, in the two arms, the broken arms and stray spots
 *  between. All lie downstream of the dust, so they are drawn over it. */
function youngClusters(): { stars: THREE.BufferGeometry; glows: THREE.BufferGeometry; pink: PinkRegion[] } {
  const rand = seeded(317), pick = picker(rand), stars = new Table(), glows = new Table(), pink: PinkRegion[] = [];

  // Very uneven: a few great star clouds, many small knots.
  const knot = (p: Spot, size: number, dim: number) => {
    const n = Math.round(5 + size * size * 26);
    for (let k = 0; k < n; k++) {
      // Crowded in the middle, a few far out: a cluster, not a ball.
      const q = 0.085 * size * Math.pow(rand(), 1.4);
      stars.add(
        { x: p.x + gaussian(rand) * q, y: p.y + gaussian(rand) * q * 0.4, z: p.z + gaussian(rand) * q },
        pick([[0.5, '#cfe0ff'], [0.35, '#9fc0ff'], [0.15, '#ffffff']]), (0.22 + Math.pow(rand(), 6) * 2.2) * dim, 0.034 + Math.pow(rand(), 6) * 0.034);
    }
    glows.add(p, '#9dbcff', 0.29 * dim * Math.min(1, size), 0.17 * size);
    glows.add(p, '#86a8f0', 0.12 * dim, 0.42 * size);
  };
  const howLarge = () => 0.45 + 0.35 * rand() + 0.75 * Math.pow(rand(), 5);
  for (let i = 0; i < 230; i++) {
    const arm = i % 9 < 5 ? 0 : 1;
    const r = radius(rand, 2.3, ARM_ENDS[arm] - 0.05, (x) => armWeight(arm, x) + 0.012 * smoothstep(5, 5.4, x), 1.05);
    knot(mainArmPoint(arm, r, 0.35 + gaussian(rand) * 0.42 + (rand() < 0.2 ? 0.9 * rand() : 0), 0.04), howLarge() * (1 - 0.45 * smoothstep(5, 6, r)), 0.3 + 0.7 * Math.min(1, discLight(r) / 0.3));
  }
  for (let i = 0; i < 46; i++) {
    const which = i % 5 < 3 ? 0 : 1, { from, to } = MINOR[which];
    const r = radius(rand, from, to, (x) => minorDensity(which, x), 5.2);
    knot(minorArmPoint(which, r, gaussian(rand) * 0.9, 0.04), 0.4 + 0.5 * rand(), 0.6);
  }
  // Strings of small knots out along the spurs.
  for (let i = 0; i < 34; i++) {
    const arm = i % 2, n = (arm ? 18 : 3) + Math.floor(rand() * (arm ? 18 : 21)) + 0.5, reach = 1.3 + 1.6 * rand();
    for (let m = 0.7; m < reach; m += 0.35 + 0.3 * rand()) {
      const r = spurRadius(arm, n + gaussian(rand) * 0.16, m);
      if (r < 2.5 || r > ARM_ENDS[arm] - 0.2) continue;
      const at = mainArmPoint(arm, r, m + 0.32 + gaussian(rand) * 0.12, 0.03);
      if (Math.hypot(at.x, at.z) > 6.4) continue;
      knot(at, 0.28 + 0.4 * rand(), 0.62 * Math.min(1, discLight(r) / 0.3) * (1 - 0.12 * m));
    }
  }
  for (let i = 0; i < 80; i++) {
    const r = 2.6 + rand() * 4, a = rand() * TAU;
    knot({ x: r * Math.cos(a), y: 0, z: r * Math.sin(a) }, 0.25 + 0.35 * rand(), 0.45);
  }

  // Hydrogen lit from inside: a soft pink glow, brighter lumps, a pale heart.
  const nebula = (p: Spot, size: number, dim: number) => {
    pink.push({ x: p.x, z: p.z, size: size * dim });
    glows.add(p, '#ff4f86', 0.30 * dim, 0.26 * size);
    const lumps = 2 + Math.round(size * 4);
    for (let k = 0; k < lumps; k++) {
      const q = 0.05 * size;
      glows.add(
        { x: p.x + gaussian(rand) * q, y: p.y + gaussian(rand) * q * 0.4, z: p.z + gaussian(rand) * q },
        pick([[0.6, '#ff4f86'], [0.4, '#ff7fa6']]), (0.45 + rand() * 0.6) * dim, (0.06 + rand() * 0.06) * (0.6 + 0.5 * size));
    }
    stars.add(p, '#ffe0ea', 0.9 * dim, 0.045);
  };
  // The outermost thin out with the arm, so that none sits alone past its end.
  const fade = (r: number, end: number) => (1 - smoothstep(ARM_THINS + 0.2, end - 0.3, r)) * (0.55 + 0.45 * Math.min(1, discLight(r) / 0.35));
  for (const h of HII) {
    const r = radiusFromT4(h.s), dim = fade(r, ARM_ENDS[0]);
    if (r < 2.2 || dim < 0.04) continue;
    nebula(mainArmPoint(0, r, h.n, 0.02), h.size, dim * (h.size > 0.88 ? 1 : 0.35 + 0.5 * rand()));
  }
  for (let i = 0; i < 40; i++) {
    const r = radius(rand, 2.3, ARM_ENDS[1], (x) => armWeight(1, x), 1.05), dim = fade(r, ARM_ENDS[1]);
    if (dim < 0.04) continue;
    nebula(mainArmPoint(1, r, 0.06 + gaussian(rand) * 0.12, 0.02), i % 5 === 0 ? 0.85 + rand() * 0.25 : 0.35 + rand() * 0.35, i % 5 === 0 ? dim : dim * (0.35 + 0.5 * rand()));
  }
  for (let i = 0; i < 16; i++) {
    const which = i % 5 < 3 ? 0 : 1, { from, to } = MINOR[which];
    const r = radius(rand, from, to, (x) => minorDensity(which, x), 5.2);
    nebula(minorArmPoint(which, r, gaussian(rand) * 0.5, 0.02), 0.3 + rand() * 0.25, 0.55);
  }
  return { stars: stars.geometry(), glows: glows.geometry(), pink: pink.sort((a, b) => b.size - a.size) };
}

/** Star formation picks up again where the bar ends: a small bright cluster at each
 *  tip. Arrives with the bar. */
function barTips(): THREE.BufferGeometry {
  const rand = seeded(331), t = new Table();
  for (const arm of [0, 1]) {
    for (let i = 0; i < 8; i++) {
      const p = mainArmPoint(arm, 2.06 + rand() * 0.42, 0.05 + gaussian(rand) * 0.45, 0.03);
      const pink = i % 2 === 0, size = 0.5 + rand() * 0.6;
      t.add(p, pink ? '#ff5a8c' : '#a9c6ff', pink ? 0.3 : 0.22, 0.2 * size);
      for (let k = 0; k < 7; k++) {
        t.add({ x: p.x + gaussian(rand) * 0.04, y: p.y, z: p.z + gaussian(rand) * 0.04 }, pink && k < 4 ? '#ff7fa6' : '#dce8ff', 0.25 + rand() * 0.45, 0.036 + rand() * 0.022);
      }
    }
  }
  return t.geometry();
}

/** Pink beads strung on the nuclear ring. */
function ringBeads(): THREE.BufferGeometry {
  const rand = seeded(337), t = new Table();
  for (let i = 0; i < 9; i++) {
    const a = ((i + rand() * 0.6) / 9) * TAU, r = 0.3 + gaussian(rand) * 0.012;
    t.add({ x: r * Math.cos(a), y: 0.01, z: r * Math.sin(a) }, '#ff7fa6', 0.55 + rand() * 0.4, 0.05 + rand() * 0.02);
  }
  return t.geometry();
}

/** Stars of the bulge and bar on one side of the dust, in blob coordinates (see
 *  VS_CORE_POINT). `share` is each blob's share of the light. */
export function coreStars(count: number, above: boolean, share: readonly number[]): THREE.BufferGeometry {
  const rand = seeded(above ? 347 : 349), pick = picker(rand), t = new Table(), blob = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    let left = rand(), b = 0;
    while (b < share.length - 1 && left > share[b]) left -= share[b++];
    blob[i] = b;
    t.add(
      { x: gaussian(rand), y: Math.abs(gaussian(rand)) * (above ? 1 : -1), z: gaussian(rand) },
      pick([[0.5, '#ffdcae'], [0.35, '#f0b878'], [0.15, '#fff0dc']]), 0.12 + Math.pow(rand(), 6) * 0.8, 0.034 + Math.pow(rand(), 8) * 0.02);
  }
  const g = t.geometry();
  g.setAttribute('aBlob', new THREE.BufferAttribute(blob, 1));
  return g;
}

/** The Globular Cluster of T4, seen from here: a soft ball, crowded in its middle, and the few of
 *  its stars that stand clear of it. Around the origin: it drifts. */
export function globularCluster(): { stars: THREE.BufferGeometry; glow: THREE.BufferGeometry } {
  const rand = seeded(367), pick = picker(rand), stars = new Table(), glow = new Table(), middle = { x: 0, y: 0, z: 0 };
  glow.add(middle, '#ffe2b8', 0.75, 0.17);
  glow.add(middle, '#fff0d8', 1.5, 0.08);
  for (let i = 0; i < 60; i++) {
    const out = 0.026 + 0.05 * Math.pow(rand(), 2);
    stars.add({ x: gaussian(rand) * out, y: gaussian(rand) * out, z: gaussian(rand) * out }, pick([[0.5, '#ffdcae'], [0.3, '#fff0dc'], [0.2, '#f0b878']]), 0.35 + 0.9 * Math.pow(rand(), 3), 0.03);
  }
  return { stars: stars.geometry(), glow: glow.geometry() };
}

/** Sagittarius B2 as T4 left it: a dark cloud, or it would be lost against the bulge, and in it
 *  a pink region like the others, a little redder. */
export function sagittariusB2(at: Spot): { cloud: THREE.BufferGeometry; fires: THREE.BufferGeometry } {
  const rand = seeded(373), cloud = new Table(), fires = new Table();
  const around = (far: number): Spot => ({ x: at.x + gaussian(rand) * far, y: at.y + gaussian(rand) * far * 0.4, z: at.z + gaussian(rand) * far });
  for (let i = 0; i < 6; i++) cloud.add(around(0.06), '#aebfcd', 0.36, 0.18 + 0.14 * rand());
  fires.add(at, '#ff4070', 0.2, 0.26);
  for (let i = 0; i < 7; i++) fires.add(around(0.05), i % 3 ? '#ff3a62' : '#ff6f8e', 0.26 + 0.34 * rand(), 0.05 + 0.055 * rand());
  return { cloud: cloud.geometry(), fires: fires.geometry() };
}

const once = <T>(build: () => T): (() => T) => {
  let made: T | undefined;
  return () => (made ??= build());
};

export const TABLES = {
  discStars: once(() => discStars(22000)),
  armsBelow: once(() => armStars(18000, false)),
  armsAbove: once(() => armStars(18000, true)),
  minorStars: once(() => minorStars(5000)),
  young: once(youngClusters),
  barTips: once(barTips),
  ringBeads: once(ringBeads),
};

/** All of them, the largest first. */
export const pinkRegions = (): readonly PinkRegion[] => TABLES.young().pink;

/** Everything slow about building the galaxy, in steps small enough to run between
 *  frames of the tier before it. */
export const galaxyPrewarm: ReadonlyArray<() => unknown> = Object.values(TABLES);
