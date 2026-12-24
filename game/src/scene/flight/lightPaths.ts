// flight/lightPaths.ts — how light runs past a black hole that does not turn. PURE.
// Unit-tested in src/test/engine/light_paths.test.ts.
//
// Lengths are in Schwarzschild radii: the hole's edge is at 1. One number tells one path from
// another: b, how far past the middle it would have gone had it run straight. Below CRITICAL
// it ends in the hole. So every path is worked out once (lightPaths), and what depends on
// where the eye is, a few hundred numbers, anew for each frame (EyeAt).
//
// Angles along a path are counted from where it comes in, infinitely far away. The shader
// follows light backwards, from the eye to what gave it off.

import { DataUtils } from 'three';

export const CRITICAL = 1.5 * Math.sqrt(3);
/** Beyond this there is no gas. */
export const GAS_ENDS = 26;
/** Paths in the table: half of them end in the hole, half pass it, both closest together
 *  around CRITICAL. The widest one kept passes at WIDEST. */
export const PATHS = 256, WIDEST = 25;
/** Points kept of a path, close together where the gas is bright. */
export const POINTS = 64;
/** Steps along a path are as long as distance to this power. */
export const STEP_POWER = 1.5;
/** Directions a star can lie in, seen from the eye. */
export const DIRECTIONS = 256;

/** b of a row of the table. rowOf in sightShaders.ts is the way back. */
export function pathAt(row: number): number {
  const t = Math.abs((row + 0.5) / PATHS - 0.5) * 2;
  return row < PATHS / 2 ? CRITICAL * (1 - t ** 3) : CRITICAL + (WIDEST - CRITICAL) * t ** 3;
}

// Gauss-Legendre, 8 points on 0..1.
const NODES = [0.0198550718, 0.1016667613, 0.2372337950, 0.4082826788, 0.5917173212, 0.7627662050, 0.8983332387, 0.9801449282];
const WEIGHTS = [0.0506142681, 0.1111905172, 0.1568533229, 0.1813418917, 0.1813418917, 0.1568533229, 0.1111905172, 0.0506142681];
const integral = (f: (x: number) => number): number => NODES.reduce((sum, x, i) => sum + WEIGHTS[i] * f(x), 0);

/** The angle a path sweeps from infinitely far to the distance 1 / u. */
export function sweptTo(b: number, u: number): number {
  // Spaced so that the end of the path may be its closest point.
  return integral((s) => {
    const v = u * (1 - s * s);
    return (2 * u * s) / Math.sqrt(Math.max(1e-12, 1 / (b * b) - v * v + v * v * v));
  });
}

/** What a path sweeps in all, if it passes the hole at a good distance. */
const sweptFar = (b: number): number => Math.PI + (2 + (0.9375 * Math.PI + 16 / 3 / b) / b) / b;

export interface LightPaths {
  /** POINTS x PATHS half floats: distance, angle, length of the whole path in steps, and how
   *  fast it comes nearer or goes away. */
  table: Uint16Array;
  /** For each path that passes: the angle it sweeps in all. */
  swept: Float64Array;
  steps: Float64Array;
}

/** @param rows for working it out in portions: a few rows at a time, then handed on. */
export function lightPaths(into?: LightPaths, rows: readonly [number, number] = [0, PATHS]): LightPaths {
  const paths = into ?? { table: new Uint16Array(POINTS * PATHS * 4), swept: new Float64Array(PATHS), steps: new Float64Array(PATHS) };
  for (let row = rows[0]; row < rows[1]; row++) {
    const b = pathAt(row), start = sweptTo(b, 1 / GAS_ENDS);
    let u = 1 / GAS_ENDS, w = Math.sqrt(1 / (b * b) - u * u + u * u * u), angle = start, along = 0;
    const kept = [[0, 1 / u, angle, -w * b]];
    const bend = (v: number) => 1.5 * v * v - v;
    while (u < 0.999 && (w > 0 || u > 1 / GAS_ENDS) && angle < 40) {
      const h = Math.min(0.012, (0.02 * u) / Math.max(1e-6, Math.abs(w)), w > 0 ? (0.9995 - u) / w + 1e-5 : 1);
      const k1 = bend(u), k2 = bend(u + (h / 2) * w), k3 = bend(u + (h / 2) * (w + (h / 2) * k1)), k4 = bend(u + h * (w + (h / 2) * k2));
      const before = u;
      u += h * w + ((h * h) / 6) * (k1 + k2 + k3);
      w += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
      angle += h;
      along += (h / b) * ((before + u) / 2) ** (STEP_POWER - 2);
      // Out again, it ends exactly where the gas does.
      if (w < 0 && u < 1 / GAS_ENDS) angle -= (1 / GAS_ENDS - u) / -w;
      kept.push([along, Math.min(1 / u, GAS_ENDS), angle, -w * b]);
    }
    paths.steps[row] = along;
    paths.swept[row] = u < 0.9 ? angle + start : Infinity;
    for (let i = 0, k = 1; i < POINTS; i++) {
      const at = (i / (POINTS - 1)) * along;
      while (k < kept.length - 1 && kept[k][0] < at) k++;
      const [from, to] = [kept[k - 1], kept[k]], t = Math.min(1, (at - from[0]) / (to[0] - from[0]));
      const mix = (j: number) => from[j] + (to[j] - from[j]) * t;
      [mix(1), mix(2), along, mix(3)].forEach((v, j) => (paths.table[(row * POINTS + i) * 4 + j] = DataUtils.toHalfFloat(v)));
    }
  }
  return paths;
}

const OUTER = 96;

/** What changes with the distance of the eye. */
export class EyeAt {
  /** For each path: the angle it has swept where it meets the eye, how far along its points
   *  that is (0 = all of them still lie ahead), and how much it is bent in all. */
  readonly paths = new Float32Array(PATHS * 4);
  /** For each direction a star lies in, the two in which it is seen: once on its own side
   *  of the hole, once on the other. And how much brighter each time. */
  readonly images = new Float32Array(DIRECTIONS * 4);
  // From the edge of the dark outward: the direction one looks in, and what the light sweeps.
  private readonly looked = new Float64Array(PATHS / 2 + OUTER);
  private readonly sweeps = new Float64Array(PATHS / 2 + OUTER);
  private readonly light: LightPaths;

  constructor(light: LightPaths) {
    this.light = light;
  }

  update(r: number): void {
    const { looked, sweeps, paths, images, light } = this;
    const u = 1 / r, lens = Math.sqrt(1 - u), sideways = r / lens;
    let n = 0;
    for (let row = 0; row < PATHS; row++) {
      const b = pathAt(row);
      if (b > 0.98 * sideways) {
        paths.copyWithin(row * 4, row * 4 - 4, row * 4);
        continue;
      }
      const met = sweptTo(b, u), look = Math.asin(b / sideways), sweep = light.swept[row] - met;
      const ahead = r >= GAS_ENDS ? 0 : (Math.log(GAS_ENDS / r) / light.steps[row]) * integral((s) => {
        const v = u * (r / GAS_ENDS) ** s;
        return v ** (STEP_POWER - 1) / Math.sqrt(1 - b * b * v * v * (1 - v));
      });
      const passes = row >= PATHS / 2;
      paths.set([met, ahead, passes ? ((sweep - Math.PI + look) * b) / (1 + Math.cos(look)) : 0, 0], row * 4);
      if (passes) [looked[n], sweeps[n++]] = [look, sweep];
    }
    // Farther out, up to straight behind the eye.
    const edge = looked[n - 1];
    for (let i = 1; i <= OUTER; i++) {
      const look = edge + (Math.PI - 1e-4 - edge) * (i / OUTER) ** 2, b = sideways * Math.sin(look), met = sweptTo(b, u);
      looked[n] = look;
      sweeps[n++] = look < Math.PI / 2 ? sweptFar(b) - met : met;
    }

    const seen = (sweep: number, k: number): [look: number, k: number] => {
      while (k > 1 && sweeps[k - 1] < sweep) k--;
      const t = (sweeps[k - 1] - sweep) / (sweeps[k - 1] - sweeps[k]);
      return [looked[k - 1] + (looked[k] - looked[k - 1]) * Math.min(1, Math.max(0, t)), k];
    };
    // From straight behind the eye to straight behind the hole; there both images meet in a ring.
    const at = (i: number) => Math.PI * (i / (DIRECTIONS - 1)) ** 2;
    let own = n - 1, other = 1;
    for (let i = DIRECTIONS - 1; i >= 0; i--) [images[i * 4], own] = seen(Math.PI - at(i), own);
    other = own;
    for (let i = 0; i < DIRECTIONS; i++) [images[i * 4 + 1], other] = seen(Math.PI + at(i), other);
    for (let i = 0; i < DIRECTIONS; i++) {
      const a = Math.max(0, i - 1), c = Math.min(DIRECTIONS - 1, i + 1), wide = (at(c) - at(a)) * Math.sin(Math.max(at(i), at(1) / 2));
      for (const j of [0, 1]) images[i * 4 + 2 + j] = Math.abs(((images[c * 4 + j] - images[a * 4 + j]) * Math.sin(images[i * 4 + j])) / Math.max(1e-9, wide));
    }
  }
}
