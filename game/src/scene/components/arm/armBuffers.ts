// arm/armBuffers.ts — the star, gas and dust tables. Built once, at full size,
// from fixed seeds: the arm is the same arm in every universe.

import * as THREE from 'three';
import { ARM, armDensity } from './armMath';
import { CLOUD_SLOTS, REGIONS, TAP_GLOW, TAP_SLOTS } from './armShaders';
import { noiseTexture, puffTexture } from './armTextures';
import { COMPANIONS, companionStars, DSPH_RADIUS, dwarfStars, STREAMS, streamStars } from '../dwarfStars';
import { gaussian, seeded } from '../seeded';

const TAU = Math.PI * 2;

interface PointSpec {
  /** Arm coordinates (s, n, y), or world xyz for layers off the arm. */
  at: [number, number, number];
  color: string;
  bright: number;
  size: number;
  /** Lit once the layer's uReveal passes this. */
  rank?: number;
  /** Two spare randoms: sprite rotation and choice, a crossing star's phase, an
   *  orbit's tilt, and so on. */
  a?: number;
  b?: number;
}

// Parsing a color string per star costs more than everything else about it.
const parsed = new Map<string, THREE.Color>();
function linear(color: string): THREE.Color {
  let c = parsed.get(color);
  if (!c) parsed.set(color, (c = new THREE.Color(color)));
  return c;
}

function table(count: number, spec: (i: number) => PointSpec) {
  const position = new Float32Array(count * 3);
  const aCol = new Float32Array(count * 3);
  const aD = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const p = spec(i);
    position.set(p.at, i * 3);
    const c = linear(p.color);
    aCol.set([c.r * p.bright, c.g * p.bright, c.b * p.bright], i * 3);
    aD.set([p.size, p.rank ?? 0, p.a ?? 0, p.b ?? 0], i * 4);
  }
  return { position, aCol, aD };
}

function buildPoints(count: number, spec: (i: number) => PointSpec): THREE.BufferGeometry {
  const { position, aCol, aD } = table(count, spec);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setAttribute('aCol', new THREE.BufferAttribute(aCol, 3));
  g.setAttribute('aD', new THREE.BufferAttribute(aD, 4));
  return g;
}

/** The same table as camera-facing quads, for sprites that can grow large. */
function buildQuads(count: number, spec: (i: number) => PointSpec): THREE.InstancedBufferGeometry {
  const { position, aCol, aD } = table(count, spec);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('corner', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5]), 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('position', new THREE.InstancedBufferAttribute(position, 3));
  g.setAttribute('aCol', new THREE.InstancedBufferAttribute(aCol, 3));
  g.setAttribute('aD', new THREE.InstancedBufferAttribute(aD, 4));
  g.instanceCount = count;
  return g;
}

const picker = (rand: () => number) => (table: Array<[number, string]>): string => {
  let r = rand();
  for (const [share, color] of table) {
    if (r < share) return color;
    r -= share;
  }
  return table[table.length - 1][1];
};

const ARM_LENGTH = ARM.sInner - ARM.sOuter;
/** Fraction of the arm's length → distance along it. */
const toS = (u: number) => ARM.sOuter + u * ARM_LENGTH;

// Uneven noise along the arm.
const along = (u: number, phase: number, cycles: number) =>
  Math.sin(TAU * cycles * u + phase) * 0.5 +
  Math.sin(TAU * (2 * cycles + 1) * u + phase * 2.1) * 0.3 +
  Math.sin(TAU * (5 * cycles + 2) * u + phase * 0.7) * 0.2;

function armPlacer(rand: () => number): () => number {
  return () => {
    for (let k = 0; k < 12; k++) {
      const u = rand();
      if (rand() < armDensity(u)) return u;
    }
    return rand();
  };
}

/** Young blue-white stars, with a third older ones, on one side of the dust. */
function armStars(count: number, above: boolean): THREE.BufferGeometry {
  const rand = seeded(above ? 31 : 37), pick = picker(rand), place = armPlacer(rand);
  return buildPoints(count, () => {
    const u = place();
    const old = rand() < 0.35;
    const n = gaussian(rand) * (old ? 0.8 : 0.4) + (old ? -0.05 : 0.22);
    const y = Math.abs(gaussian(rand)) * (old ? 0.22 : 0.1);
    return {
      at: [toS(u), n, above ? y : -y],
      color: old
        ? pick([[0.5, '#ffe2b8'], [0.5, '#ffcf9a']])
        : pick([[0.45, '#cfe0ff'], [0.35, '#9fc0ff'], [0.2, '#ffffff']]),
      bright: 0.16 + Math.pow(rand(), 6) * 2.2,
      size: 0.2 + Math.pow(rand(), 8) * 0.34,
      rank: rand(),
      a: rand(),
    };
  });
}

/** The old population: wider than the arm and only a little denser in it. */
function oldStars(count: number): THREE.BufferGeometry {
  const rand = seeded(41), pick = picker(rand);
  return buildPoints(count, () => ({
    at: [toS(rand()), gaussian(rand) * 1.15 - 0.25, gaussian(rand) * 0.2],
    color: pick([[0.6, '#ffdcb0'], [0.4, '#ffc890']]),
    bright: 0.14 + Math.pow(rand(), 5) * 0.8,
    size: 0.2 + Math.pow(rand(), 8) * 0.2,
  }));
}

/** The dwarf we were: its own stars, in their own places, at the size it has here
 *  (see transitions/nestings.ts). Positions are the T3 scene's; the layer is
 *  scaled and set down by createArm. A real dwarf's stars mostly end up scattered
 *  through the halo, a few in the thick disc; kept together here so that what we
 *  were is still in the picture. */
function dwarfKnot(count: number): THREE.BufferGeometry {
  // Dim: a dwarf galaxy is the faintest thing here, not another cluster.
  return smallStars(dwarfStars(count, DSPH_RADIUS), 0.7);
}

function smallStars({ pos, col }: { pos: Float32Array; col: Float32Array }, bright: number, size = 0.2): THREE.BufferGeometry {
  const count = pos.length / 3;
  const aD = new Float32Array(count * 4);
  const aCol = new Float32Array(col.length);
  for (let i = 0; i < count; i++) {
    aD[i * 4] = size + 0.16 * Math.min(1, col[i * 3]); // brighter stars a little larger
    for (let k = 0; k < 3; k++) aCol[i * 3 + k] = col[i * 3 + k] * bright;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aCol', new THREE.BufferAttribute(aCol, 3));
  g.setAttribute('aD', new THREE.BufferAttribute(aD, 4));
  return g;
}

function gasPuffs(count: number): THREE.BufferGeometry {
  const rand = seeded(43), pick = picker(rand), place = armPlacer(rand);
  return buildQuads(count, () => ({
    at: [toS(place()), gaussian(rand) * 0.5 + 0.04, gaussian(rand) * 0.1],
    color: pick([[0.5, '#4a68b8'], [0.32, '#3f5f9e'], [0.18, '#6fa0d8']]),
    bright: 0.4 + rand() * 0.7,
    size: 4 + rand() * 5.5,
    a: rand(),
    b: rand(),
  }));
}

/** OB associations: tight knots of the hottest, youngest stars. */
function clusterStars(count: number): THREE.BufferGeometry {
  const rand = seeded(47), pick = picker(rand), place = armPlacer(rand);
  const knots = Array.from({ length: 120 }, () => ({
    s: toS(place()),
    n: 0.3 + gaussian(rand) * 0.3,
    y: Math.abs(gaussian(rand)) * 0.05,
    rank: rand(),
    phase: rand(), // shared, so a cluster crosses the arm together
  }));
  return buildPoints(count, (i) => {
    const k = knots[i % knots.length], spread = 0.5 + k.rank;
    return {
      at: [
        k.s + gaussian(rand) * 0.57 * spread,
        k.n + gaussian(rand) * 0.075 * spread,
        k.y + gaussian(rand) * 0.06 * spread,
      ],
      color: pick([[0.6, '#a8c6ff'], [0.4, '#e4eeff']]),
      bright: 0.4 + Math.pow(rand(), 4) * 2.2,
      size: 0.24 + Math.pow(rand(), 5) * 0.3,
      rank: k.rank,
      a: k.phase,
    };
  });
}

// Star-forming regions sit just downstream of the dust lane, as separate beads.
// Golden-ratio spacing keeps any number of them evenly spread, so each level adds
// pink somewhere new. The first eight, there from the start, are the big ones.
const PUFFS_PER_SITE = 27;
const hiiRand = seeded(53);
export const HII = Array.from({ length: REGIONS }, (_, i) => ({
  s: toS(0.06 + 0.84 * ((0.13 + 0.61803 * i) % 1)),
  n: 0.08 + gaussian(hiiRand) * 0.1,
  size: i < 8 ? 0.9 + hiiRand() * 0.2 : 0.45 + hiiRand() * 0.4,
  rank: i / REGIONS,
}));

/** Regions past the nearest stretch glow from behind the dust; the closest few
 *  sit in front of it, so their pink stays clean. */
function hiiGas(behindDust: boolean): THREE.BufferGeometry {
  const rand = seeded(behindDust ? 59 : 58), pick = picker(rand);
  const sites = HII.filter((h) => h.s >= 0 === behindDust);
  return buildQuads(sites.length * PUFFS_PER_SITE, (i) => {
    const h = sites[i % sites.length];
    const angle = rand() * TAU, r = Math.pow(rand(), 0.45);
    return {
      at: [h.s + Math.cos(angle) * r * 1.87 * h.size, h.n + Math.sin(angle) * r * 0.3 * h.size, 0.02 + gaussian(rand) * 0.1 * h.size],
      color: pick([[0.62, '#ff4f86'], [0.28, '#ff7fa6'], [0.1, '#c65ad0']]),
      // Small regions pack the same puffs into less sky; without this they
      // burn through pink to white.
      bright: (0.5 + rand() * 0.8) * Math.min(1, h.size * h.size * 0.75),
      size: (1.3 + rand() * 2.2) * h.size,
      rank: h.rank,
      a: rand(),
      b: rand(),
    };
  });
}

/** The few massive stars that light each region. */
function hiiStars(count: number): THREE.BufferGeometry {
  const rand = seeded(61);
  return buildPoints(count, (i) => {
    const h = HII[i % REGIONS];
    return {
      at: [h.s + gaussian(rand) * 0.39, h.n + gaussian(rand) * 0.06, 0.08 + Math.abs(gaussian(rand)) * 0.05],
      color: '#d6e6ff',
      bright: 0.8 + rand() * 1.6,
      size: 0.28 + rand() * 0.22,
      rank: h.rank,
    };
  });
}

/** What a tapped region answers with: the shell of gas it sets glowing. */
const hiiShells = () => buildQuads(REGIONS, (i) => ({
  at: [HII[i].s, HII[i].n, 0.1], color: '#ff4f86', bright: 1, size: 7.5 * HII[i].size, rank: HII[i].rank, a: (i * 0.61803) % 1,
}));

/** Lumps of dust along the lane and the roots of its feathers. */
function dustPuffs(count: number): THREE.BufferGeometry {
  const rand = seeded(67);
  return buildQuads(count, (i) => {
    const kind = rand();
    let u: number, n: number, y: number, size: number, bright: number;
    if (kind < 0.62) {
      const strand = i % 3;
      u = rand();
      n = -0.26 + (strand - 1) * 0.12 + 0.13 * along(u, strand * 2.1 + 0.4, 7) + 0.07 * along(u, strand * 1.3 + 2, 19) + gaussian(rand) * 0.045;
      y = 0.01 + gaussian(rand) * 0.015;
      size = 1.5 + rand() * 2.6;
      bright = 0.8 + 0.45 * along(u, strand + 0.7, 9);
    } else if (kind < 0.9) {
      const spur = (i * 7) % 34, q = rand();
      u = ((spur / 34 + 0.004 * Math.sin(spur * 9) + 1) % 1) + q * 0.021;
      n = -0.28 + q * (1.1 + 0.35 * Math.sin(spur * 3.1)) + gaussian(rand) * 0.045;
      y = gaussian(rand) * 0.02;
      size = (1.1 + rand() * 1.5) * (1.2 - q * 0.65);
      bright = 1 - q * 0.65;
    } else {
      u = rand(); n = gaussian(rand) * 0.7; y = gaussian(rand) * 0.04;
      size = 1.2 + rand() * 1.6;
      bright = 0.3;
    }
    return { at: [toS(u), n, y], color: '#ffffff', bright: Math.max(0.05, Math.min(1, bright)), size, rank: rand(), a: rand(), b: rand() };
  });
}

function motionStars(count: number): THREE.BufferGeometry {
  const rand = seeded(71), pick = picker(rand), place = armPlacer(rand);
  return buildQuads(count, () => ({
    at: [toS(place()), 0.1 + gaussian(rand) * 0.42, 0.12 + Math.abs(gaussian(rand)) * 0.1],
    color: pick([[0.6, '#dfeaff'], [0.4, '#ffe6c4']]),
    bright: 0.9,
    size: 1,
    rank: rand(),
    a: rand(),
  }));
}

/** The old disc seen between the arms. */
function discStars(count: number): THREE.BufferGeometry {
  const rand = seeded(73), pick = picker(rand);
  return buildPoints(count, () => {
    // Thinned out at the center, which belongs to the bulge.
    let r = 0;
    do r = -Math.log(1 - rand() * 0.97) * 26; while (rand() > (r / 16) ** 2);
    const a = rand() * TAU;
    return {
      at: [r * Math.cos(a), gaussian(rand), r * Math.sin(a)],
      color: pick([[0.5, '#c9a27a'], [0.3, '#a98fa0'], [0.2, '#8fa0c8']]),
      bright: 0.35 + rand() * 0.5,
      size: 0.34,
    };
  });
}

// A point in a cluster whose density falls off the way real ones do (Plummer).
function plummer(rand: () => number, core: number, max: number): [number, number, number] {
  const r = Math.min(max, core / Math.sqrt(Math.pow(Math.max(0.02, rand() * 0.92), -2 / 3) - 1));
  const cos = rand() * 2 - 1, sin = Math.sqrt(1 - cos * cos), a = rand() * TAU;
  return [r * sin * Math.cos(a), r * cos, r * sin * Math.sin(a)];
}

function bulgeStars(count: number): THREE.BufferGeometry {
  const rand = seeded(79), pick = picker(rand);
  return buildPoints(count, () => ({
    at: plummer(rand, 0.34, 1.5),
    // Tints around the body color, which the level sets.
    color: pick([[0.45, '#fff2e6'], [0.35, '#ffffff'], [0.2, '#ffc9a8']]),
    bright: 0.35 + rand() * 0.5,
    size: 0.42,
    rank: rand(),
    a: rand(),
    b: rand(),
  }));
}

/** Three stacked glows. Flat-topped and warm: a calm center, not a lamp. */
function bulgeGlow(): THREE.BufferGeometry {
  const glow = [[0.16, 2.6], [0.1, 4.6], [0.12, 1.3]] as const;
  return buildQuads(3, (i) => ({ at: [0, 0, 0], color: '#ffffff', bright: glow[i][0], size: glow[i][1] }));
}

function inflowGas(count: number): THREE.BufferGeometry {
  const rand = seeded(83);
  return buildQuads(count, (i) => ({
    // x: phase along the stream; y: which of the two streams.
    at: [rand(), i % 2, rand()],
    color: '#8fa6c8',
    bright: 0.4 + rand() * 0.8,
    size: 0.9 + rand() * 1.3,
    a: rand(),
    b: rand(),
  }));
}

/** Dust lanes of the inner disc, silhouetted on the bulge's glow. */
function innerDust(count: number): THREE.BufferGeometry {
  const rand = seeded(89);
  return buildPoints(count, () => {
    const r = 10 + rand() * 9 + gaussian(rand) * 0.6, a = rand() * TAU;
    return {
      at: [r * Math.cos(a), gaussian(rand) * 0.18, r * Math.sin(a)],
      color: '#ffffff',
      bright: 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(a * 3 + r * 0.9)) * rand(),
      size: 1.6 + rand() * 2.2,
      a: rand(),
      b: rand(),
    };
  });
}

/** Stars resolve from the outskirts inward: rank 0 is the edge. */
function globularStars(count: number): THREE.BufferGeometry {
  const rand = seeded(97), pick = picker(rand), max = 3.2;
  return buildPoints(count, (i) => {
    const at = plummer(rand, 0.62, max);
    // A few evolved giants, and the hot horizontal-branch stars old clusters keep.
    const color = i < 12 ? '#ff9a5a' : i < 18 ? '#b8ccff' : pick([[0.6, '#ffdca8'], [0.3, '#ffc080'], [0.1, '#fff2dd']]);
    return {
      at,
      color,
      bright: i < 18 ? 1.1 : 0.3 + Math.pow(rand(), 4) * 1.4,
      size: 0.26,
      rank: 1 - Math.min(1, Math.hypot(...at) / max),
    };
  });
}

function cocoonDust(count: number): THREE.BufferGeometry {
  const rand = seeded(103);
  return buildQuads(count, () => ({
    at: [gaussian(rand) * 1.35, gaussian(rand) * 0.5, gaussian(rand) * 1.1],
    color: '#ffffff',
    bright: 0.7 + rand() * 0.5,
    size: 2.2 + rand() * 2.2,
    a: rand(),
    b: rand(),
  }));
}

/** Three bright cores (its real ones are N, M and S) among dim embers. */
export function cocoonEmbers(count: number, towardCenter: [number, number, number]): THREE.BufferGeometry {
  const rand = seeded(107), pick = picker(rand);
  const len = Math.hypot(...towardCenter);
  return buildPoints(count, (i) => {
    const at: [number, number, number] = [gaussian(rand) * 0.75, 0.3 + gaussian(rand) * 0.3, gaussian(rand) * 0.6];
    const facing = (at[0] * towardCenter[0] + at[1] * towardCenter[1] + at[2] * towardCenter[2]) / len;
    return {
      at,
      color: i < 3 ? '#ffd0b8' : pick([[0.6, '#ff5a7e'], [0.4, '#ff9a5c']]),
      bright: i < 3 ? 1.5 : 0.28,
      size: i < 3 ? 0.55 : 0.5 + rand() * 0.8,
      a: rand(),
      // 0 on the side facing the galactic center, 1 on the far side.
      b: Math.max(0, Math.min(0.999, 0.5 - facing / 3)),
    };
  });
}

// One unresolved point, warm white: a weakly feeding black hole lacks a quasar's
// blue light. No jets, no disc, no rays.
function nucleusLight(): THREE.BufferGeometry {
  const light: PointSpec[] = [
    { at: [0, 0, 0], color: '#fff1df', bright: 4, size: 1.1 },
    { at: [0, 0, 0], color: '#ffe6c8', bright: 0.5, size: 3.6 },
    { at: [0, 0, 0], color: '#ffd9b0', bright: 0.04, size: 14 },
  ];
  return buildQuads(light.length, (i) => light[i]);
}

function cloudGas(perCloud: number, sizes: readonly number[]): THREE.BufferGeometry {
  const rand = seeded(109), pick = picker(rand);
  return buildQuads(perCloud * CLOUD_SLOTS, (i) => {
    const c = i % CLOUD_SLOTS, q = Math.pow(rand(), 1.4);
    return {
      // x: which cloud; y: 0 at the head, 1 at the end of the tail.
      at: [c, q, rand()],
      color: pick([[0.7, '#6b8fb8'], [0.3, '#9dbbdc']]),
      bright: (1 - q * 0.7) * (0.35 + rand() * 0.65),
      size: (1.1 + q * 1.9 + rand() * 1.1) * sizes[c],
      a: rand(),
      b: rand(),
    };
  });
}

/** The gas that comes down out of each cloud. */
function fallingGas(perCloud: number): THREE.BufferGeometry {
  const rand = seeded(131);
  return buildPoints(perCloud * CLOUD_SLOTS, (i) => {
    const q = Math.floor(i / CLOUD_SLOTS) / (perCloud - 1);
    return {
      at: [i % CLOUD_SLOTS, q, rand()],
      color: '#a9c4e6',
      bright: 0.45 * Math.pow(1 - q * 0.85, 1.4),
      size: 0.75 - q * 0.4,
      a: rand(),
      b: rand(),
    };
  });
}

const TAP_COLOR = '#cfe0ff';

const tapGlows = () => buildQuads(TAP_SLOTS, (i) => ({ at: [i, 0, 0], color: TAP_COLOR, bright: 0.9, size: TAP_GLOW }));

function tapMotes(perTap: number): THREE.BufferGeometry {
  const rand = seeded(113);
  return buildQuads(TAP_SLOTS * perTap, (i) => ({
    at: [Math.floor(i / perTap), 0, rand()],
    color: TAP_COLOR,
    bright: 1.3 + rand() * 0.9,
    size: 0.42 + rand() * 0.2,
    a: rand(),
    b: rand(),
  }));
}

/** A flat grid in (u, n), bent along the arm by the vertex shader. */
function sheetGrid(): THREE.BufferGeometry {
  const alongSteps = 200, acrossSteps = 10, reach = 2.6;
  const p: number[] = [], index: number[] = [];
  for (let i = 0; i <= alongSteps; i++) {
    for (let j = 0; j <= acrossSteps; j++) p.push(i / alongSteps, ((j / acrossSteps) * 2 - 1) * reach, 0);
  }
  for (let i = 0; i < alongSteps; i++) {
    for (let j = 0; j < acrossSteps; j++) {
      const a = i * (acrossSteps + 1) + j, b = a + acrossSteps + 1;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
  g.setIndex(index);
  return g;
}

// ── the finished set ──────────────────────────────────────────────────────────
//
// The same tables every time, so each is built once per session and kept. Calling
// them ahead of time (see armPrewarm) is what keeps a tier-up from stuttering.

const once = <T>(build: () => T): (() => T) => {
  let made: T | undefined;
  return () => (made ??= build());
};

/** Relative sizes of the five high-velocity clouds. */
export const CLOUD_SIZES = [1, 1, 0.7, 1, 0.7] as const;

export const TABLES = {
  discStars: once(() => discStars(7000)),
  bulgeStars: once(() => bulgeStars(3600)),
  bulgeGlow: once(bulgeGlow),
  inflowGas: once(() => inflowGas(240)),
  gasPuffs: once(() => gasPuffs(240)),
  starsBelow: once(() => armStars(16000, false)),
  starsAbove: once(() => armStars(9000, true)),
  oldStars: once(() => oldStars(4500)),
  dwarfKnot: once(() => dwarfKnot(300)),
  // What was gathered around the dwarf, thinned to what can be seen from here.
  orphanStream: once(() => smallStars(streamStars({ ...STREAMS['Orphan Stream'], count: 130 }), 0.4, 0.14)),
  sagittariusStream: once(() => smallStars(streamStars({ ...STREAMS['Sagittarius Stream'], count: 330 }), 0.4, 0.14)),
  sculptorDwarf: once(() => smallStars(companionStars({ ...COMPANIONS['Sculptor Dwarf'], count: 60 }), 0.8, 0.16)),
  dracoDwarf: once(() => smallStars(companionStars({ ...COMPANIONS['Draco Dwarf'], count: 34 }), 0.8, 0.16)),
  hiiBehind: once(() => hiiGas(true)),
  hiiInFront: once(() => hiiGas(false)),
  hiiStars: once(() => hiiStars(300)),
  hiiShells: once(hiiShells),
  clusterStars: once(() => clusterStars(2400)),
  dustPuffs: once(() => dustPuffs(900)),
  innerDust: once(() => innerDust(700)),
  motionStars: once(() => motionStars(160)),
  cocoonDust: once(() => cocoonDust(70)),
  globularStars: once(() => globularStars(900)),
  nucleusLight: once(nucleusLight),
  cloudGas: once(() => cloudGas(90, CLOUD_SIZES)),
  fallingGas: once(() => fallingGas(24)),
  tapGlows: once(tapGlows),
  tapMotes: once(() => tapMotes(6)),
  sheetGrid: once(sheetGrid),
};

/** Everything slow about building the arm, in steps small enough to run between
 *  frames of the tier before it. */
export const armPrewarm: ReadonlyArray<() => unknown> = [noiseTexture, puffTexture, ...Object.values(TABLES)];
