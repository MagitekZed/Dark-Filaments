// components/dwarfStars.ts — the star tables of the T3 dwarf spheroidal and of
// what is gathered around it. PURE.
//
// Shared by the tier's own scene and by the small copy of it in T4, so everything
// shrinks onto its own stars.

import { Color, Euler, MathUtils, Quaternion, Vector3 } from 'three';

/** Half-extent of the dwarf's long axis, in its own scene. */
export const DSPH_RADIUS = 16;

// Hash → [0, 1). Deterministic per index so the cloud is identical across
// renders/saves (the structure is seeded, particles within it are stable).
function hash01(x: number): number {
  const y = Math.sin(x) * 43758.5453;
  return y - Math.floor(y);
}

// Old, metal-poor palette: warm reds → amber → faint pale. Population II has no
// hot blue young stars; the warmest members are evolved red giants.
function oldStarColor(t: number, brightness: number): [number, number, number] {
  if (t < 0.30) return [brightness * 1.0, brightness * 0.40, brightness * 0.22]; // deep red giant / cool M
  if (t < 0.58) return [brightness * 1.0, brightness * 0.55, brightness * 0.30]; // red-orange K giant
  if (t < 0.82) return [brightness * 1.0, brightness * 0.78, brightness * 0.50]; // amber / old-yellow turnoff
  // faint pale (metal-poor main-sequence turnoff) — slightly cool-white, kept dim
  // so the bulk still reads as an old warm swarm
  return [brightness * 0.86, brightness * 0.88, brightness * 0.96];
}

export function dwarfStars(count: number, radius: number): { pos: Float32Array; col: Float32Array } {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    // Plummer-like radial sampling: concentrated core, diffuse outskirts.
    // pow < 1 pulls samples outward a touch so the halo reads diffuse.
    const r = radius * Math.pow(hash01(i * 7.13 + 1.7), 0.62);
    const phi = hash01(i * 3.71 + 5.2) * Math.PI * 2;
    const cosTheta = hash01(i * 5.37 + 9.4) * 2 - 1;
    const sinTheta = Math.sqrt(1 - cosTheta * cosTheta);
    // Slightly squashed (ellipsoidal) — dSphs are not perfect spheres.
    pos[i * 3 + 0] = r * sinTheta * Math.cos(phi);
    pos[i * 3 + 1] = r * cosTheta * 0.72;
    pos[i * 3 + 2] = r * sinTheta * Math.sin(phi) * 0.90;

    // Temperature toward the warm/old end. A few pale outliers.
    const t = hash01(i * 2.91 + 0.3);
    // Brightness: most members faint pinpricks, a sparse few bloom into
    // red-giant beacons (pow^5 → mostly ~0, occasional big value).
    const baseline = 0.18 + hash01(i * 1.77 + 2.1) * 0.30; // 0.18–0.48
    const beacon = Math.pow(hash01(i * 9.51 + 4.4), 5) * 1.9; // ~0 mostly
    // Inner stars a touch brighter (denser core glows).
    const coreBoost = 1.0 + (1.0 - r / radius) * 0.35;
    col.set(oldStarColor(t, (baseline + beacon) * coreBoost), i * 3);
  }
  return { pos, col };
}

// ── tidal streams ─────────────────────────────────────────────────────────────

export interface StreamSpec {
  center: readonly [number, number, number];
  radius: number;
  orientation: readonly [number, number, number];
  arcStart: number;
  arcSpan: number;
  width: number;
  count: number;
  color: string;
  brightness: number;
  progenitorBias: number;
  seed: number;
}

export const STREAMS = {
  // A long, thin, dim cold stream off to one side — a galaxy that died and left
  // a shape, with no obvious progenitor.
  'Orphan Stream': {
    center: [0, 0, 0], radius: 22, orientation: [0.5, 0.3, -0.4], arcStart: 1.6, arcSpan: 2.0,
    width: 1.0, count: 700, color: '#c6d0ea', brightness: 0.55, progenitorBias: 0.7, seed: 11,
  },
  // The grand sweeping stream that wraps the cloud: a dwarf galaxy drawn out all the way
  // around the Milky Way. The T3→T4 gate, and the brightest one-shot.
  'Sagittarius Stream': {
    center: [0, 0, 0], radius: 30, orientation: [-0.35, 0.8, 0.5], arcStart: 0.2, arcSpan: 4.7,
    width: 2.4, count: 1700, color: '#dfe2f0', brightness: 0.92, progenitorBias: 0.5, seed: 23,
  },
} satisfies Record<string, StreamSpec>;

// Approx standard-normal in [-1,1]-ish via averaged uniforms (central limit).
const gaussish = (a: number, b: number, c: number) => (a + b + c) / 1.5 - 1;

/** World units from one end of a stream to the other. */
export const streamLength = (p: StreamSpec) => p.radius * p.arcSpan;

const turned = new Quaternion(), tilt = new Euler();
/** The middle of a stream, u in 0..1 along it. */
export function alongStream(p: StreamSpec, u: number, out: Vector3): Vector3 {
  const theta = p.arcStart + u * p.arcSpan, [x, y, z] = p.orientation;
  return out.set(p.radius * Math.cos(theta), 0, p.radius * Math.sin(theta))
    .applyQuaternion(turned.setFromEuler(tilt.set(x, y, z)))
    .add({ x: p.center[0], y: p.center[1], z: p.center[2] });
}

/** `along`: how far along the stream each star is, 0..1. */
export function streamStars(p: StreamSpec): { pos: Float32Array; col: Float32Array; along: Float32Array } {
  const pos = new Float32Array(p.count * 3);
  const col = new Float32Array(p.count * 3);
  const along = new Float32Array(p.count);
  const quat = new Quaternion().setFromEuler(new Euler(...p.orientation));
  const local = new Vector3();
  const base = new Color(p.color);
  const { seed } = p;
  for (let i = 0; i < p.count; i++) {
    // Along-arc parameter, biased toward the progenitor end (u→0).
    const uRaw = hash01(seed * 11 + i * 1.7);
    const u = uRaw * (1 - p.progenitorBias) + Math.pow(uRaw, 2.2) * p.progenitorBias;
    const theta = p.arcStart + u * p.arcSpan;
    along[i] = u;
    // Transverse scatter: in-plane radial + out-of-plane thickness. Slightly
    // wider toward the trailing (stripped) end.
    const spread = p.width * (0.6 + u * 0.8);
    const wRadial = gaussish(hash01(seed * 13 + i * 2.3), hash01(seed * 17 + i * 3.1), hash01(seed * 19 + i * 4.7)) * spread;
    const wThick = gaussish(hash01(seed * 23 + i * 5.3), hash01(seed * 29 + i * 6.1), hash01(seed * 31 + i * 7.9)) * spread * 0.35;
    const rr = p.radius + wRadial;
    local.set(rr * Math.cos(theta), wThick, rr * Math.sin(theta)).applyQuaternion(quat);
    pos.set([p.center[0] + local.x, p.center[1] + local.y, p.center[2] + local.z], i * 3);

    // Brightness: mostly faint, a few knots; brighter near the progenitor.
    const knot = Math.pow(hash01(seed * 37 + i * 8.3), 4) * 1.6;
    // Thinning out at both ends: seen lengthwise, a full-strength end is a torch.
    const ends = MathUtils.smoothstep(u, -0.01, 0.2) * MathUtils.smoothstep(1 - u, -0.01, 0.14);
    const b = p.brightness * (0.35 + (1 - u) * 0.5 + knot) * ends;
    col.set([base.r * b, base.g * b, base.b * b], i * 3);
  }
  return { pos, col, along };
}

// ── companion dwarfs ──────────────────────────────────────────────────────────

export interface CompanionSpec {
  center: readonly [number, number, number];
  radius: number;
  count: number;
  brightness: number;
  darkDominated: boolean;
  seed: number;
}

export const COMPANIONS = {
  // Resolved into single stars, thinly spread.
  'Sculptor Dwarf': { center: [11, 17, -9], radius: 4.5, count: 540, brightness: 0.7, darkDominated: false, seed: 31 },
  // Among the most dark-matter-dominated objects known: a sparse scatter of stars over
  // a deep, mostly invisible mass, implied by a faint lensing halo (SD-2).
  'Draco Dwarf': { center: [-10, -16, 12], radius: 5.0, count: 240, brightness: 0.6, darkDominated: true, seed: 41 },
} satisfies Record<string, CompanionSpec>;

// Old metal-poor palette (warm reds → amber), same family as the main body.
function companionColor(t: number, b: number): [number, number, number] {
  if (t < 0.4) return [b * 1.0, b * 0.46, b * 0.26];
  if (t < 0.72) return [b * 1.0, b * 0.62, b * 0.34];
  return [b * 1.0, b * 0.82, b * 0.56];
}

export function companionStars(p: CompanionSpec): { pos: Float32Array; col: Float32Array } {
  const pos = new Float32Array(p.count * 3);
  const col = new Float32Array(p.count * 3);
  const { seed } = p;
  // Dark-dominated dwarfs are a touch more concentrated (deeper well).
  const concentration = p.darkDominated ? 0.85 : 0.6;
  for (let i = 0; i < p.count; i++) {
    const r = p.radius * Math.pow(hash01(seed * 7 + i * 1.9), concentration);
    const phi = hash01(seed * 11 + i * 3.3) * Math.PI * 2;
    const cosTheta = hash01(seed * 13 + i * 5.1) * 2 - 1;
    const sinTheta = Math.sqrt(1 - cosTheta * cosTheta);
    pos[i * 3 + 0] = p.center[0] + r * sinTheta * Math.cos(phi);
    pos[i * 3 + 1] = p.center[1] + r * cosTheta * 0.78;
    pos[i * 3 + 2] = p.center[2] + r * sinTheta * Math.sin(phi) * 0.92;

    const t = hash01(seed * 17 + i * 2.7);
    const baseB = 0.18 + hash01(seed * 19 + i * 1.3) * 0.26;
    const beacon = Math.pow(hash01(seed * 23 + i * 6.7), 5) * 0.8;
    const coreBoost = 1 + (1 - r / p.radius) * 0.35;
    col.set(companionColor(t, (baseB + beacon) * coreBoost * p.brightness), i * 3);
  }
  return { pos, col };
}
