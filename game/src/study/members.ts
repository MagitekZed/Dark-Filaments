// study/members.ts — what each of the large ones looks like, as numbers for disc.ts. `reach` is
// the true radius in kpc at which its light is drawn to end.

import * as THREE from 'three';
import type { DiscSpec } from './disc';
import { inDiscOf, lieOf, type Sky } from './places';

export interface Member { spec: DiscSpec; sky: Sky; l: number; b: number; d: number; reach: number; lie: THREE.Quaternion; host?: 'MW' }

const at = (sky: Sky, lie: THREE.Quaternion, d: number, reach: number, east: number, north: number) => { const [x, z] = inDiscOf(sky, lie, east, north, d); return { x: (x / reach) * 7, z: (z / reach) * 7 }; };

// ── Andromeda: a large warm bulge, tight arms, and the ring 10 kpc out where most of its new
// stars are born, dust along it. Long axis 38 degrees, tipped 77, the north-west side nearer, the
// south-west end coming toward us.
const m31: Sky = { ra: 10.6847, dec: 41.269 }, m31Lie = lieOf(m31, 37.7, 77, 307.7, true);
export const ANDROMEDA: Member = {
  sky: m31, l: 121.17, b: -21.57, d: 776, reach: 23, lie: m31Lie,
  spec: {
    name: 'andromeda', seed: 31, loose: 0, fall: 0.36, ragged: 0.2, inner: '#e2a868', outer: '#6f86cc', young: '#6f97f2', split: [0.2, 0.56], disc: 0.66,
    arms: { many: 2, pitch: 8.5, phase: 0.6, narrow: 2.2, from: 0.2, to: 1.0, light: 0.42, stray: 0.9 },
    floc: { light: 0.3, cot: 6.2, turns: 3, from: 0.2 },
    rings: [{ at: 0.44, wide: 0.05, light: 1.75, even: 0 }, { at: 0.64, wide: 0.05, light: 0.7, even: 0 }, { at: 0.22, wide: 0.025, light: 0.3, even: 0.2 }],
    dust: { arm: 0.9, ring: 1.6, web: 1.25 }, lop: [0.04, 2],
    blobs: [
      { size: [0.06, 0.055, 0.06], light: 0.42, color: '#ffe6bc' }, { size: [0.24, 0.2, 0.24], light: 0.17, color: '#ffc880' },
      { size: [0.75, 0.48, 0.6], turn: 0.5, light: 0.17, color: '#f4ac5c' }, { size: [1.55, 0.62, 1.3], turn: 0.3, light: 0.11, color: '#e6984e' },
      { size: [3.1, 0.22, 3.1], light: 0.05, color: '#d8a878' },
    ],
    stars: { old: 26000, young: 17000, clouds: 330, pink: 210, bright: 1, warm: 0.75, pinkSize: 0.55, bulge: 7000 },
    // NGC 206, the brightest star cloud, in its south-western arm.
    named: [{ ...at(m31, m31Lie, 776, 23, -24.6, -31.8), size: 1.7, kind: 'blue' }],
  },
};

// ── Triangulum: blue and ragged, hardly any bulge, two short arms and many pieces of others,
// pink regions all over, the largest NGC 604. Long axis 23 degrees, tipped 54.
const m33: Sky = { ra: 23.4621, dec: 30.6599 }, m33Lie = lieOf(m33, 22.5, 54, 292.5, false);
export const TRIANGULUM: Member = {
  sky: m33, l: 133.61, b: -31.33, d: 859, reach: 9.5, lie: m33Lie,
  spec: {
    name: 'triangulum', seed: 33, loose: 0.35, fall: 0.4, ragged: 0.5, inner: '#d8c0a8', outer: '#7f98d6', young: '#6f98f2', split: [0.04, 0.4], disc: 0.42,
    arms: { many: 2, pitch: 28, phase: 1.9, narrow: 1.5, from: 0.04, to: 0.8, light: 0.8, stray: 1.4 },
    floc: { light: 0.62, cot: 1.9, turns: 3, from: 0.05 }, rings: [],
    dust: { arm: 0.55, ring: 0, web: 0.75 }, lop: [0.07, 0.8],
    blobs: [{ size: [0.05, 0.05, 0.05], light: 0.55, color: '#fff0dc' }, { size: [0.5, 0.25, 0.5], light: 0.12, color: '#f0d0a8' }, { size: [2.4, 0.25, 2.4], light: 0.035, color: '#a8b4dc' }],
    stars: { old: 11000, young: 13000, clouds: 260, pink: 150, bright: 1.15, warm: 0.4, pinkSize: 0.85 },
    named: [
      { ...at(m33, m33Lie, 859, 9.5, 9.1, 7.5), size: 2.1, kind: 'pink' }, { ...at(m33, m33Lie, 859, 9.5, -1.1, 8.7), size: 1.1, kind: 'pink' },
      { ...at(m33, m33Lie, 859, 9.5, -9.5, 0.6), size: 1.2, kind: 'pink' }, { ...at(m33, m33Lie, 859, 9.5, -7.4, -11.5), size: 1.1, kind: 'pink' },
    ],
  },
};

// ── The Large Cloud: one bar, off its middle, one arm, and 30 Doradus, the largest region of new
// stars near us. Tipped about 34 degrees.
const lmc: Sky = { ra: 80.05, dec: -69.3 }, lmcLie = lieOf(lmc, 148, 34, 58, false);
export const LARGE_CLOUD: Member = {
  sky: lmc, l: 279.98, b: -33.73, d: 49.6, reach: 5.6, lie: lmcLie, host: 'MW',
  spec: {
    name: 'large-cloud', seed: 87, loose: 0.92, fall: 0.42, ragged: 0.75, inner: '#e0c8a8', outer: '#9aa8d0', young: '#7fa2f2', split: [0.1, 0.55], disc: 0.34,
    arms: { many: 1, pitch: 20, phase: 0.4, narrow: 1.2, from: 0.3, to: 0.85, light: 0.35, stray: 2.6 },
    floc: { light: 0.42, cot: 2.4, turns: 2, from: 0.15 }, rings: [],
    dust: { arm: 0.2, ring: 0, web: 0.35 }, lop: [0.14, 2.2],
    blobs: [{ at: [-0.3, 0, 0.25], size: [1.9, 0.26, 0.42], turn: 0.38, light: 0.13, color: '#f0c88e' }, { at: [-0.3, 0, 0.25], size: [1.1, 0.2, 0.26], turn: 0.38, light: 0.09, color: '#ffd8a0' }, { size: [2.6, 0.35, 2.6], light: 0.022, color: '#c8b8b0' }],
    stars: { old: 6500, young: 5200, clouds: 105, pink: 60, bright: 1.1, warm: 0.6 },
    named: [{ ...at(lmc, lmcLie, 49.6, 5.6, 98, 14), size: 2.6, kind: 'pink' }, { ...at(lmc, lmcLie, 49.6, 5.6, 104, -2), size: 1.4, kind: 'pink' }, { ...at(lmc, lmcLie, 49.6, 5.6, -150, 120), size: 1.2, kind: 'pink' }],
  },
};

// ── The Small Cloud: drawn out and torn, blue, NGC 346 its brightest region.
const smc: Sky = { ra: 13.16, dec: -72.8 };
export const SMALL_CLOUD: Member = {
  sky: smc, l: 301.49, b: -44.67, d: 62.1, reach: 3.6, lie: lieOf(smc, 45, 64, 135, true), host: 'MW',
  spec: {
    name: 'small-cloud', seed: 46, loose: 1, fall: 0.36, ragged: 1.0, inner: '#d8c8c0', outer: '#98a8d8', young: '#7fa2f2', split: [0.05, 0.5], disc: 0.3,
    arms: { many: 1, pitch: 35, phase: 2.4, narrow: 0.9, from: 0.1, to: 0.8, light: 0.2, stray: 2 },
    floc: { light: 0.45, cot: 1.4, turns: 2, from: 0.05 }, rings: [], dust: { arm: 0, ring: 0, web: 0.25 }, lop: [0.22, 0.4],
    blobs: [{ size: [1.9, 0.7, 0.8], turn: 0.2, light: 0.08, color: '#e8c8a0' }, { size: [2.8, 0.8, 1.3], turn: 0.1, light: 0.03, color: '#a8b4e0' }],
    stars: { old: 3200, young: 2900, clouds: 62, pink: 30, bright: 1.1, warm: 0.4 }, named: [{ x: 2.0, z: -0.5, size: 1.6, kind: 'pink' }],
  },
};

const ic10: Sky = { ra: 5.072, dec: 59.304 };
export const IC10: Member = {
  sky: ic10, l: 118.97, b: -3.34, d: 769, reach: 2.1, lie: lieOf(ic10, 125, 40, 35, true),
  spec: {
    name: 'ic-10', seed: 10, loose: 1, fall: 0.36, ragged: 1.0, inner: '#d8c0b0', outer: '#94a8dc', young: '#7fa2f6', split: [0.05, 0.5], disc: 0.32,
    arms: { many: 1, pitch: 30, phase: 0.4, narrow: 0.8, from: 0.05, to: 0.7, light: 0.3, stray: 2 }, floc: { light: 0.7, cot: 1.2, turns: 2, from: 0.02 }, rings: [], dust: { arm: 0.2, ring: 0, web: 0.6 }, lop: [0.2, 1.4],
    blobs: [{ size: [1.4, 0.7, 1.0], light: 0.16, color: '#ecd0b0' }], stars: { old: 1500, young: 2000, clouds: 48, pink: 46, bright: 1.1, warm: 0.4 },
  },
};
const n6822: Sky = { ra: 296.241, dec: -14.803 };
export const NGC6822: Member = {
  sky: n6822, l: 25.35, b: -18.39, d: 570, reach: 2.3, lie: lieOf(n6822, 10, 50, 100, true),
  spec: {
    name: 'ngc-6822', seed: 68, loose: 1, fall: 0.36, ragged: 0.9, inner: '#dcc4a8', outer: '#98a8d8', young: '#7fa2f2', split: [0.1, 0.6], disc: 0.3,
    arms: { many: 1, pitch: 30, phase: 1.4, narrow: 0.8, from: 0.1, to: 0.8, light: 0.2, stray: 2 }, floc: { light: 0.45, cot: 1.2, turns: 2, from: 0.05 }, rings: [], dust: { arm: 0, ring: 0, web: 0.25 }, lop: [0.12, 2.4],
    blobs: [{ size: [2.0, 0.5, 0.6], turn: 1.4, light: 0.2, color: '#f0d4a8' }], stars: { old: 1700, young: 1400, clouds: 34, pink: 24, bright: 1.1, warm: 0.5 },
  },
};
export const LARGE: readonly Member[] = [ANDROMEDA, TRIANGULUM, LARGE_CLOUD, SMALL_CLOUD, IC10, NGC6822];
