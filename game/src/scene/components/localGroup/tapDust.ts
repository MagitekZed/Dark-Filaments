// localGroup/tapDust.ts — where the dust of a disc is, for a finger: FS_DUST in discShaders.ts, on this
// side. PURE.

import { MathUtils } from 'three';
import { noiseTexture } from '../arm/armTextures';
import { cotOf, EDGE, shiftOf, type DiscSpec } from './discPoints';

const { smoothstep } = MathUtils;

/** The noise at a place, soft between its points, as the graphics card reads it. */
export function noiseAt(u: number, v: number, channel: number): number {
  const { data, width } = noiseTexture().image as { data: Uint8Array; width: number };
  const x = (u - Math.floor(u)) * width - 0.5, y = (v - Math.floor(v)) * width - 0.5, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j;
  const at = (a: number, b: number) => data[(((b + width) % width) * width + ((a + width) % width)) * 4 + channel] / 255;
  return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g;
}

/** How thick it is at a place in the disc. From about 1 on one sees it. */
export function dustAt(s: DiscSpec, x: number, z: number): number {
  const r = Math.hypot(x, z) / EDGE, a = Math.atan2(z, x), L = Math.log(Math.max(r, 0.004)), [sx, sy] = shiftOf(s), { arms, floc, dust } = s;
  const [R, G, B, A] = [0, 1, 2, 3], cloud = (channel: number) => noiseAt(x * 0.21 + sx, z * 0.21 + sy, channel), small = (channel: number) => noiseAt(x * 0.72 + sy, z * 0.72 + sx, channel);
  const spiral = (l: number, cot: number, turns: number, along: number, by: number, channel: number) => noiseAt(((a - l * cot) / 6.283185) * turns + sx + by, l * along + sy + by, channel);
  const cloudR = cloud(R), bent = L + (cloud(B) - 0.5) * 0.1, swirl = (channel: number) => spiral(bent, floc.cot, floc.turns + 1, 1, 0.6, channel);
  const thread = spiral(L + (cloudR - 0.5) * 0.14, floc.cot * 0.85, floc.turns * 2, 2.6, 0.11, A);
  const reach = smoothstep(r, arms.from, arms.from + 0.1) * (1 - smoothstep(r, arms.to - 0.35, arms.to));
  const phase = arms.many * (a - cotOf(s) * L - arms.phase) + arms.stray * ((cloudR - 0.5) * 2.6 + 0.6 * Math.sin(L * 5 + sx * 40));
  let thick = Math.exp(arms.narrow * 2.6 * (Math.cos(phase - 0.55 + (small(B) - 0.5) * 0.8) - 1)) * (0.25 + 1.2 * small(G)) * smoothstep(swirl(R) + 0.2, 0.15, 0.6) * reach * dust.arm * 1.7;
  for (const ring of s.rings) {
    const q = (r - ring.at + 0.55 * ring.wide - 0.018 * Math.sin(a + 2) - 0.03 * (small(B) - 0.5)) / (ring.wide * 0.55);
    thick += Math.exp(-q * q) * Math.min(1, ring.light) * dust.ring * (0.2 + 1.3 * smoothstep(swirl(G) * 0.6 + small(G) * 0.4, 0.3, 0.8));
  }
  const web = smoothstep(swirl(G), 0.55, 1) * (0.35 + 0.9 * cloudR) + smoothstep(thread, 0.5, 1.05) * smoothstep(swirl(R), 0.35, 0.8) * 0.7;
  return thick + web * dust.web * (0.45 + 0.55 * smoothstep(r, 0.18, 0.36)) * smoothstep(r, 0.05, 0.2) * (1 - smoothstep(r, 0.55, 0.95));
}
