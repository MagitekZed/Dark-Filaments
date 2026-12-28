// localGroup/members.ts — what each of the large ones in T6 looks like, as numbers for disc.ts and
// clouds.ts, and how it lies in space. `reach` is the true radius in kpc at which its light is drawn to
// end.

import * as THREE from 'three';
import type { CloudSpec } from './clouds';
import { EDGE, type DiscSpec } from './discPoints';
import { ANDROMEDA_FROM_SUN, inDiscOf, lieOf, TRIANGULUM_FROM_SUN, type FromTheSun, type Sky } from './places';

interface Member<Spec> {
  spec: Spec;
  from: FromTheSun;
  reach: number;
  /** Its own frame in the scene's. */
  lie: THREE.Quaternion;
}

/** Places seen on the sky, in arc minutes east and north of its middle, in its own frame. */
const placesIn = (sky: Sky, lie: THREE.Quaternion, d: number, reach: number) => (east: number, north: number): [x: number, z: number] => {
  const [x, z] = inDiscOf(sky, lie, east, north, d);
  return [(x / reach) * EDGE, (z / reach) * EDGE];
};
const named = ([x, z]: [number, number], size: number, kind: 'pink' | 'blue') => ({ x, z, size, kind });

// ── Andromeda ───────────────────────────────────────────────────────────────
//
// A large warm bulge, tight arms, and the ring 10 kpc out where most of its new stars are born, dust along
// it. Long axis 38 degrees, tipped 77, the north-west side nearer, the south-west end coming toward us.
// Its middle is held back (`most`), because the sun of T1 is the brightest single thing in the game: it is
// about as bright as that is on average, and darker than that is in its bright moments. Tapped, too.

export const ANDROMEDA_SKY: Sky = { ra: 10.6847, dec: 41.269 };
const inAndromeda = { lie: lieOf(ANDROMEDA_SKY, 37.7, 77, 307.7, true), reach: 23 };
export const ANDROMEDA: Member<DiscSpec> = {
  from: ANDROMEDA_FROM_SUN, ...inAndromeda,
  spec: {
    name: 'andromeda', seed: 31, loose: 0.12, fall: 0.58, ragged: 0.12,
    inner: '#cba079', outer: '#aea6a8', young: '#78adff', split: [0.08, 0.5], disc: 0.95,
    calm: 0.03, streaks: 0.5, most: [0.8, 0.4], yields: 0.9, yieldsTo: 7, keeps: 2.25, veil: 0.93,
    arms: { many: 2, pitch: 8.5, phase: 0.6, narrow: 2.2, from: 0.3, to: 0.9, light: 0.22, stray: 0.9 },
    floc: { light: 0.2, cot: 6.2, turns: 3, from: 0.3 },
    rings: [{ at: 0.45, wide: 0.06, light: 1.12, even: 0.12 }, { at: 0.66, wide: 0.055, light: 0.42, even: 0 }, { at: 0.31, wide: 0.05, light: 0.2, even: 0 }],
    dust: { arm: 0.9, ring: 1.7, web: 1.4 }, lop: [0.04, 2],
    blobs: [
      { size: [0.07, 0.065, 0.07], light: 0.36, color: '#ffeccb' }, { size: [0.3, 0.26, 0.3], light: 0.2, color: '#ffdba6' },
      { size: [0.7, 0.5, 0.6], turn: 0.5, light: 0.3, color: '#ffc684' }, { size: [1.4, 0.6, 1.2], turn: 0.3, light: 0.2, color: '#e8a968' },
      { size: [2.6, 0.36, 2.5], light: 0.06, color: '#c08c64' },
    ],
    stars: { old: 26000, young: 17000, clouds: 330, pink: 170, bright: 1, warm: 1.0, pinkSize: 0.55, bulge: 7000 },
    // NGC 206, the brightest star cloud, in its south-western arm.
    named: [named(placesIn(ANDROMEDA_SKY, inAndromeda.lie, ANDROMEDA_FROM_SUN.d, inAndromeda.reach)(-24.6, -31.8), 1.7, 'blue')],
  },
};

// ── Triangulum ──────────────────────────────────────────────────────────────
//
// Blue and ragged, hardly any bulge, two short arms and many pieces of others, pink regions all over, the
// largest NGC 604. Long axis 23 degrees, tipped 54.

const TRIANGULUM_SKY: Sky = { ra: 23.4621, dec: 30.6599 };
const inTriangulum = { lie: lieOf(TRIANGULUM_SKY, 22.5, 54, 292.5, false), reach: 9.5 };
const triangulum = placesIn(TRIANGULUM_SKY, inTriangulum.lie, TRIANGULUM_FROM_SUN.d, inTriangulum.reach), ngc604 = triangulum(9.1, 7.5);
export const TRIANGULUM: Member<DiscSpec> = {
  from: TRIANGULUM_FROM_SUN, ...inTriangulum,
  spec: {
    name: 'triangulum', seed: 33, loose: 0.35, fall: 0.46, ragged: 0.5,
    inner: '#cbbcc0', outer: '#7c9ae0', young: '#6a9cff', split: [0.02, 0.26], disc: 0.82, keeps: 1.3, veil: 0.6,
    arms: { many: 2, pitch: 28, phase: 1.9, narrow: 1.5, from: 0.04, to: 0.8, light: 0.8, stray: 1.4 },
    floc: { light: 0.62, cot: 1.9, turns: 3, from: 0.05 }, rings: [],
    dust: { arm: 0.55, ring: 0, web: 0.75 }, lop: [0.07, 0.8],
    blobs: [{ size: [0.05, 0.05, 0.05], light: 0.42, color: '#fff0dc' }, { size: [0.5, 0.25, 0.5], light: 0.085, color: '#f0cc9c' }, { size: [2.4, 0.25, 2.4], light: 0.035, color: '#a8b4dc' }],
    stars: { old: 11000, young: 13000, clouds: 260, pink: 185, bright: 1.2, warm: 0.4, pinkSize: 1.05 },
    named: [named(ngc604, 0.5, 'pink'), named(triangulum(-1.1, 8.7), 1.1, 'pink'), named(triangulum(-9.5, 0.6), 1.2, 'pink'), named(triangulum(-7.4, -11.5), 1.1, 'pink')],
  },
};
/** The great pink cloud of Triangulum, 11.8 arc minutes from its middle, on its northern arm. Drawn about
 *  four times larger still than its galaxy. */
export const NGC604 = { x: ngc604[0], z: ngc604[1], size: 1.05 };

// ── two smaller ones ────────────────────────────────────────────────────────
//
// They stay pale. No card opens them.

// Tipped so that its gas goes as it is measured: the south-western end comes toward us. Which side is nearer is not
// known.
const IC10_SKY: Sky = { ra: 5.072, dec: 59.304 };
const IC10: Member<DiscSpec> = {
  from: { l: 118.97, b: -3.34, d: 769 }, reach: 2.1, lie: lieOf(IC10_SKY, 60, 47, 330, true),
  spec: {
    name: 'ic-10', seed: 10, loose: 1, fall: 0.36, ragged: 1.0,
    inner: '#d8c0b0', outer: '#94a8dc', young: '#7fa2f6', split: [0.05, 0.5], disc: 0.32,
    arms: { many: 1, pitch: 30, phase: 0.4, narrow: 0.8, from: 0.05, to: 0.7, light: 0.3, stray: 2 },
    floc: { light: 0.7, cot: 1.2, turns: 2, from: 0.02 }, rings: [], dust: { arm: 0.2, ring: 0, web: 0.6 }, lop: [0.2, 1.4],
    blobs: [{ size: [1.4, 0.7, 1.0], light: 0.16, color: '#ecd0b0' }],
    stars: { old: 1500, young: 2000, clouds: 48, pink: 46, bright: 1.1, warm: 0.4 },
  },
};
// The same here, and its north-western end comes. With this side nearer its bar points almost north, as it does.
const NGC6822_SKY: Sky = { ra: 296.241, dec: -14.803 };
const NGC6822: Member<DiscSpec> = {
  from: { l: 25.35, b: -18.39, d: 570 }, reach: 2.3, lie: lieOf(NGC6822_SKY, 118, 62, 208, true),
  spec: {
    name: 'ngc-6822', seed: 68, loose: 1, fall: 0.36, ragged: 0.9,
    inner: '#dcc4a8', outer: '#98a8d8', young: '#7fa2f2', split: [0.1, 0.6], disc: 0.3,
    arms: { many: 1, pitch: 30, phase: 1.4, narrow: 0.8, from: 0.1, to: 0.8, light: 0.2, stray: 2 },
    floc: { light: 0.45, cot: 1.2, turns: 2, from: 0.05 }, rings: [], dust: { arm: 0, ring: 0, web: 0.25 }, lop: [0.12, 2.4],
    blobs: [{ size: [2.0, 0.5, 0.6], turn: 1.4, light: 0.2, color: '#f0d4a8' }],
    stars: { old: 1700, young: 1400, clouds: 34, pink: 24, bright: 1.1, warm: 0.5 },
  },
};
export const PALE_ONES: ReadonlyArray<Member<DiscSpec>> = [IC10, NGC6822];

// ── the two Clouds ──────────────────────────────────────────────────────────

interface CloudMember extends Member<CloudSpec> {
  /** So many units from the middle of ours at the least, and so much larger still than the large ones. */
  least: number;
  larger: number;
}
// Tipped about 34 degrees. The bar runs from just south-west of the Tarantula to the west and is not in the
// middle of the disc; its one arm leaves the western end and bends north. Constellation III, N11, N44 and
// N206 stand where they are.
const LARGE_SKY: Sky = { ra: 80.05, dec: -69.3 }, largeLie = lieOf(LARGE_SKY, 148, 34, 58, false), large = placesIn(LARGE_SKY, largeLie, 49.6, 5.6);
export const LARGE_CLOUD: CloudMember = {
  from: { l: 279.98, b: -33.73, d: 49.6 }, reach: 5.6, lie: largeLie, least: 13.7, larger: 1.6,
  spec: {
    name: 'large-cloud', seed: 87, body: { at: large(10, 25), long: 4.0, wide: 3.4, turn: 0.5, light: 0.44, color: '#aac2f0' },
    limbs: [
      { from: large(52, -30), to: large(-78, 8), wide: [1.0, 0.95], light: 0.25, color: '#ffe8cc' },
      { from: large(-100, 20), to: large(-120, 150), wide: [0.7, 0.9], light: 0.075, color: '#a8c4ff' },
    ],
    patches: [
      { at: large(98, 14), size: 0.95, light: 0.30, color: '#8fb4ff' }, { at: large(62, 145), size: 1.15, light: 0.20, color: '#86b0ff' },
      { at: large(-145, 175), size: 0.75, light: 0.22, color: '#90b6ff' }, { at: large(11, 81), size: 0.7, light: 0.17, color: '#9cbcff' },
      { at: large(45, -103), size: 0.7, light: 0.17, color: '#9cbcff' }, { at: large(-150, -20), size: 0.9, light: 0.12, color: '#9cbcff' },
    ],
    pinks: [
      { at: large(-145, 175), size: 1.0 }, { at: large(11, 81), size: 0.75 }, { at: large(45, -103), size: 0.7 },
      { at: large(104, -22), size: 0.8 }, { at: large(66, 130), size: 0.55 }, { at: large(-75, -40), size: 0.5 },
    ],
    great: { at: large(98, 14), size: 1.35 }, stars: 1500,
  },
};
// Drawn out and torn: broad in the south-west, narrow in the north-east, with a wing toward the Large
// Cloud. It stands as much farther out than that one as in truth.
const SMALL_SKY: Sky = { ra: 13.16, dec: -72.8 }, smallLie = lieOf(SMALL_SKY, 45, 50, 135, true), small = placesIn(SMALL_SKY, smallLie, 62.1, 3.6);
export const SMALL_CLOUD: CloudMember = {
  from: { l: 301.49, b: -44.67, d: 62.1 }, reach: 3.6, lie: smallLie, least: 17.05, larger: 1.8,
  spec: {
    name: 'small-cloud', seed: 46, body: { at: small(-8, -8), long: 3.0, wide: 1.9, turn: 0.1, light: 0.26, color: '#a9c0ee' },
    limbs: [
      { from: small(-34, -36), to: small(38, 44), wide: [1.55, 0.6], light: 0.30, color: '#e4e4ee' },
      { from: small(10, 5), to: small(105, -22), wide: [0.85, 0.45], light: 0.085, color: '#94b6ff' },
    ],
    patches: [
      { at: small(26, 36), size: 0.75, light: 0.24, color: '#8fb4ff' }, { at: small(-22, -20), size: 0.9, light: 0.10, color: '#ffe2c0' },
      { at: small(98, -20), size: 0.6, light: 0.16, color: '#8fb4ff' },
    ],
    // The brightest is NGC 346.
    pinks: [{ at: small(26, 36), size: 1.15 }, { at: small(98, -22), size: 0.6 }, { at: small(-26, -18), size: 0.45 }], stars: 700,
  },
};
