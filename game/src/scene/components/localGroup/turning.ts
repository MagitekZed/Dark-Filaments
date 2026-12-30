// localGroup/turning.ts — how the galaxies of T6 turn: each about its own axis, in its true sense
// (lieOf in places.ts) and at the pace of T6 (flow.ts). As ours does, they turn by adding to the angle about
// +y. Their middles stay where they are. The Small Cloud does not turn in truth either.
//
// What belongs to the arms keeps its place in them: dust, young stars, star clouds, pink regions, and
// whatever a tap lights there. The old stars go their own way. Inside of where both go round together they
// run ahead of the arms, outside they fall back.
//
// Unit-tested in src/test/engine/t6_turning.test.ts.

import * as THREE from 'three';
import { FASTER_IN_T6, KPC_PER_KMS, ROUND } from '../flow';
import { EDGE } from './discPoints';
import { val } from './paint';

interface Turning {
  /** In km/s for each kpc from the middle. */
  arms: number;
  /** How fast its old stars are far out, in km/s, and within how many kpc they are slower. */
  stars?: readonly [speed: number, bend: number];
}
/** Andromeda: Braun 1991, the only number there is for its arms, and 220 km/s far out. Triangulum: Kam 2017.
 *  IC 10: Ashley 2014, NGC 6822: Namumba 2017, both roughly. The Large Cloud: Jimenez-Arranz 2024. */
const TURNS = {
  andromeda: { arms: 15, stars: [220, 1.2] }, triangulum: { arms: 22.4, stars: [112, 1.8] },
  'ic-10': { arms: 33 }, 'ngc-6822': { arms: 21 }, 'large-cloud': { arms: 18.5 }, 'small-cloud': { arms: 0 },
} satisfies Record<string, Turning>;
export type Turns = keyof typeof TURNS;

const TAU = 2 * Math.PI, UP = new THREE.Vector3(0, 1, 0), by = new THREE.Quaternion();
/** How far each has turned in this visit, in radians. Each visit begins as it stands in our sky today. */
export const turned = Object.fromEntries(Object.keys(TURNS).map((name) => [name, 0])) as Record<Turns, number>;
/** In a second. */
export const rateOf = (name: Turns): number => TURNS[name].arms * KPC_PER_KMS;
/** How far it will have turned in so many seconds. */
export const turnedIn = (name: Turns, seconds: number): number => (turned[name] + seconds * FASTER_IN_T6 * rateOf(name)) % TAU;
/** @param lie as it lies in the scene, @param turn how far it has turned */
export const lieAt = (lie: THREE.Quaternion, turn: number, out = new THREE.Quaternion()): THREE.Quaternion => out.copy(lie).multiply(by.setFromAxisAngle(UP, turn));

// ── the old stars ───────────────────────────────────────────────────────────

/** Nearer to the middle than so many units they would race past the arms: they go no faster than there. */
const NEAREST = 1.5;
/** Rounds in ROUND seconds, for one km/s in one kpc. */
const ROUNDS = (KPC_PER_KMS * ROUND) / TAU;

/** The way of old stars against the arms, for goneRound(): at most so many rounds, their speed, within how many
 *  units they are slower, and the rounds of the arms. Without `of` they stay with them.
 *  @param reach the radius of the disc in kpc  @param lop as in DiscSpec: their ways are as uneven as the disc */
export function oldWay(uRound: THREE.IUniform<number>, of?: { name: string; reach: number; lop: readonly [number, number] }) {
  const { arms = 0, stars = undefined }: Partial<Turning> = of ? TURNS[of.name as Turns] : {}, way = new THREE.Vector4(0, 0, 0, 0);
  if (of && stars) {
    const unit = of.reach / EDGE, [speed, bend] = [(stars[0] * ROUNDS) / unit, stars[1] / unit];
    way.set(speed / Math.hypot(NEAREST, bend) - arms * ROUNDS, speed, bend, arms * ROUNDS);
  }
  return { uRound, uOldWay: val(way), uLop: val(new THREE.Vector2(...(of?.lop ?? [0, 0]))) };
}
export type OldWay = ReturnType<typeof oldWay>;
/** For the shaders. In ROUND seconds each star goes round a whole number of times more than the arms, or fewer, so
 *  that nothing jumps as the count starts over. */
export const GONE_ROUND = /* glsl */ `
uniform vec4 uOldWay;
uniform vec2 uLop;
uniform float uRound;
// Where an old star is by now that began there.
vec3 goneRound(vec3 at) {
  if (uOldWay.w <= 0.0) return at;
  float a = atan(at.z, at.x), r = length(at.xz) / (1.0 + uLop.x * cos(a - uLop.y));
  a -= 6.283185 * fract(uRound * floor(min(uOldWay.x, uOldWay.y / length(vec2(r, uOldWay.z)) - uOldWay.w) + 0.5));
  r *= 1.0 + uLop.x * cos(a - uLop.y);
  return vec3(r * cos(a), at.y, r * sin(a));
}`;
