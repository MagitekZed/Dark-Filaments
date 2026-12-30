// picture/strands.ts — the fine strands of which each thread is wound: eight on ours, two on every other. The fine lines
// (lines.ts) are drawn along them, and galaxies run along them (runners.ts).
//
// Gravity has said where a thread is (web.json). How it is wound is laid by hand, always the same: its strands wander about
// its middle and meet in the knots.

import * as THREE from 'three';
import { seeded } from '../../scene/components/seeded';
import { FRAMING } from '../scene';
import { ALL, CLUMPS, GAPS, knot, SHAPLEY, US, WOUND } from './web';

/** Places to a strand. Equally much matter lies between two of them, not equally much way. */
export const PLACES = 96;

export interface Strand {
  /** 0: ours. */
  thread: number;
  at: THREE.Vector3[];
  /** How far along our thread each is, 0 to 1. Of another thread: where it lies beside that part of ours that goes dark, and
   *  goes with it; -2 where it is hidden, else -1. */
  along: Float32Array;
  length: number;
  light: number;
  /** Which part of the galaxies of its thread runs on it. */
  share: number;
  /** They run toward its first place, or toward its last. */
  back: boolean;
}

const { PI, sin, cos, exp, abs, min, max } = Math;

/** A direction across `along`, and the one across both. */
function across(along: THREE.Vector3): [THREE.Vector3, THREE.Vector3] {
  const a = new THREE.Vector3().crossVectors(along, abs(along.z) < 0.8 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0)).normalize();
  return [a, new THREE.Vector3().crossVectors(along, a).normalize()];
}

/** A soft wander about nothing, always the same for the same numbers. */
function wander(chance: () => number, waves: readonly number[]): (s: number) => number {
  const all = waves.map((w, i) => [w * (0.8 + 0.4 * chance()), 2 * PI * chance(), 1 / (1 + 0.8 * i)]);
  return (s) => all.reduce((sum, [w, from, much]) => sum + much * sin(2 * PI * w * s + from), 0) / 1.6;
}

/** Sets PLACES places with equally much matter between them. */
function weighed(line: readonly THREE.Vector3[], dense: (along: number) => number): Pick<Strand, 'at' | 'along' | 'length'> {
  const far = [0], much = [0];
  for (let i = 1; i < line.length; i++) far.push(far[i - 1] + line[i].distanceTo(line[i - 1]));
  const length = far[far.length - 1];
  for (let i = 1; i < line.length; i++) much.push(much[i - 1] + (far[i] - far[i - 1]) * dense((far[i] + far[i - 1]) / 2 / length));
  const at: THREE.Vector3[] = [], along = new Float32Array(PLACES);
  for (let p = 0, i = 1; p < PLACES; p++) {
    const wanted = (p / (PLACES - 1)) * much[much.length - 1];
    while (i < line.length - 1 && much[i] < wanted) i++;
    const k = min(1, max(0, (wanted - much[i - 1]) / (much[i] - much[i - 1] || 1)));
    at.push(line[i - 1].clone().lerp(line[i], k));
    along[p] = (far[i - 1] + k * (far[i] - far[i - 1])) / length;
  }
  return { at, along, length };
}
/** How far along ours lies what is beside it for the eye, which looks along z, and goes dark with it: its hairs would hang in the
 *  black. -2: hidden behind it. -1: neither. */
export function besideOurs(p: THREE.Vector3): number {
  let best = 0, near = Infinity;
  ALL.path.forEach((q, i) => {
    const off = (p.x - q.x) ** 2 + (p.y - q.y) ** 2 + (0.35 * (p.z - q.z)) ** 2;
    if (off < near) [near, best] = [off, i];
  });
  // Far behind ours, but in one line with it for the eye of a phone or of a wide window: the lights there are told to end
  // where it is thin (make/web.mjs), so its lines would be hairs without a thread.
  for (const [x, y, z] of [FRAMING.tall.position, FRAMING.wide.position]) {
    const far = z - p.z, hides = (q: THREE.Vector3) => p.z < q.z - 5 && Math.hypot((p.x - x) / far - (q.x - x) / (z - q.z), (p.y - y) / far - (q.y - y) / (z - q.z)) < 1.6 / (z - q.z);
    if (ALL.path.some(hides)) return -2;
  }
  const s = best / (ALL.path.length - 1);
  return near < 1.9 ** 2 && s < GAPS.lower.at + 0.03 ? s : -1;
}

export function strands(): Strand[] {
  const chance = seeded(4711), out: Strand[] = [], shapley = SHAPLEY.at, us = US.at, near = knot('Centaurus Cluster').at;
  WOUND.forEach(({ path }, thread) => {
    const ours = thread === 0, curve = new THREE.CatmullRomCurve3([...path], false, 'centripetal'), length = curve.getLength(), steps = ours ? 260 : max(24, Math.round(length / 0.14));
    const middle = curve.getSpacedPoints(steps), ways = middle.map((_, i) => across(curve.getTangentAt(i / steps)));
    const many = ours ? 8 : 2, apart = ours ? 0.35 : 0.15, meet = ours ? CLUMPS : [];
    // Not at all apart where they meet.
    const open = (s: number) => meet.reduce((k, c) => k * (1 - 0.94 * exp(-(((s - c) / 0.05) ** 2))), min(1, 9 * s, 9 * (1 - s)) ** 0.8);
    const uneven = wander(chance, [2.3, 5.1, 9.7]), shares = Array.from({ length: many }, (_, i) => (i ? 0.35 + 0.6 * chance() : 1.1)), all = shares.reduce((a, b) => a + b, 0);
    // Toward the heavier end. Ours leads to Shapley, whatever lies on the way.
    const pull = (p: THREE.Vector3) => 6 / p.distanceTo(shapley) + 2 / p.distanceTo(near) + 1 / p.distanceTo(us), back = ours || pull(path[0]) > pull(path[path.length - 1]);
    for (let i = 0; i < many; i++) {
      const turn = 2 * PI * ((i - 1) / max(1, many - 1) + 0.12 * chance()), off = i ? apart * (0.6 + 0.7 * chance()) : 0;
      const own1 = wander(chance, [0.9, 2.1, 4.2]), own2 = wander(chance, [1, 2.3, 4.6]), clots = wander(chance, [4.1, 8.7, 17]);
      const line = middle.map((m, k) => {
        const s = k / steps, [a, b] = ways[k], wide = open(s), t = turn + 3 * s;
        return m.clone().addScaledVector(a, wide * (off * cos(t) + 0.45 * apart * own1(s))).addScaledVector(b, wide * (off * sin(t) + 0.45 * apart * own2(s)));
      });
      const lumps = (s: number) => meet.reduce((sum, c) => sum + 1.4 * exp(-(((s - c) / 0.03) ** 2)), 0);
      const placed = weighed(line, (s) => 0.5 * exp(0.8 * uneven(s) + 0.7 * clots(s)) + lumps(s));
      if (!ours) placed.along = Float32Array.from(placed.at, besideOurs);
      out.push({ thread, ...placed, light: i ? 0.45 + 0.35 * chance() : 1, share: shares[i] / all, back });
    }
  });
  return out;
}

/** A row for each strand: PLACES places, and in w how far along our thread each is. */
export function strandTexture(all: readonly Strand[]): THREE.DataTexture {
  const data = new Float32Array(PLACES * all.length * 4);
  all.forEach(({ at, along }, row) => at.forEach((p, i) => data.set([p.x, p.y, p.z, along[i]], (row * PLACES + i) * 4)));
  const t = new THREE.DataTexture(data, PLACES, all.length, THREE.RGBAFormat, THREE.FloatType);
  t.needsUpdate = true;
  return t;
}
/** For the shaders that go along them. */
export const STRANDS = /* glsl */ `
uniform highp sampler2D uStrands;
vec4 strand(float row, float u) {
  float x = clamp(u, 0.0, 1.0) * ${(PLACES - 1).toFixed(1)}, i = min(floor(x), ${(PLACES - 2).toFixed(1)});
  return mix(texelFetch(uStrands, ivec2(int(i), int(row)), 0), texelFetch(uStrands, ivec2(int(i) + 1, int(row)), 0), x - i);
}
vec3 wayOf(float row, float u) {
  float x = clamp(u, 0.0, 1.0) * ${(PLACES - 1).toFixed(1)}, i = min(floor(x), ${(PLACES - 2).toFixed(1)});
  return texelFetch(uStrands, ivec2(int(i) + 1, int(row)), 0).xyz - texelFetch(uStrands, ivec2(int(i), int(row)), 0).xyz;
}`;
