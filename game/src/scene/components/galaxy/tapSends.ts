// galaxy/tapSends.ts — which motes a tap in T5 throws, and where they fall: one table for whatever can be
// touched. PURE. The ways they go: feedback/throws.ts. What is touched: tapTouches.ts.
//
// Gas goes up out of the disc and comes back into it, as it really does, and where it lands a star lights.
// Old stars collide with nothing: they swing out and back, and go out among the others.
//
// How many they are, how large, how far they fly and how long: the owner has tried it out and chosen it (2026-12-30).
//
// Unit-tested in src/test/engine/t5_tap.test.ts.

import { Vector3 } from 'three';
import type { Sent } from '../../feedback/handful';
import { between, blend, type Rgb } from '../../feedback/mote';
import {
  acrossThePicture, beside, circling, drawnOut, EMBER, FAINT, FALLS_FAR, flung, fromAround, hands, landing, many, mote, NEWBORN, OLD_STAR, outAndBack, REDDENED, spread, within,
  type Axes, type Back, type Curve, type Hand, type Look, type Span,
} from '../../feedback/throws';
import { BAR_ANGLE, barLane, mainArmPoint, type Spot } from './galaxyMath';
import { acrossArm, armAt, dustAcross } from './tapTouches';

const WARM: Rgb = [1.7, 1.0, 0.5];

/** What the player's upgrades make of a tap. */
export interface TapPower {
  /** 0..1, Galactic Coupling: more motes, with longer tails, carried farther. */
  full: number;
  /** 0..1, Sagittarius B2: gas is the pink of stars being born, as in T4. */
  born: number;
  /** Hot Coronal Halo: some of it cools and rains down with the rest. */
  hot: boolean;
  /** Sagittarius A*: nothing that falls to the center is seen to arrive. */
  hole: boolean;
}

/** One tap. All places are in the frame of the turning disc, in which the motes stay. */
export interface Throw extends Pick<Hand, 'from' | 'see' | 'eye' | 'hand' | 'window'> {
  /** What was touched. small: a small galaxy or a cluster; torn: one that is being pulled apart. */
  what: 'arm' | 'region' | 'dust' | 'disc' | 'bar' | 'center' | 'sgrB2' | 'small' | 'torn' | 'bubble' | 'sky';
  /** Which arm the dust is of. */
  arm?: number;
  /** Where a small thing stands, or for the sky the place at the rim nearest to the finger. */
  goal: Vector3;
  /** Which way a torn one is drawn out. */
  long?: Vector3;
  /** How many motes the hand holds, with those out of the hot halo. */
  many: number;
  power: TapPower;
  /** One has come down the bar to the small ring. */
  onRing(): void;
}
type Thrown = Throw & Hand;

/** Of a full handful, how many come out of the hot halo. */
const HOT = 3;
/** How many motes a tap throws if nobody is in a hurry. */
export const fullHandful = ({ full, hot }: Pick<TapPower, 'full' | 'hot'>): number => 10 + Math.round(5 * full) + (hot ? HOT : 0);

// ── the table ───────────────────────────────────────────────────────────────

const ON_ARM: Back = { thrown: [0.845, 1.82], lift: [0.35, 0.8], far: [0.546, 0.936], outward: 2 / 3, seconds: [1.7, 3.23] };
/** Steeply up: a small fountain. */
const ON_REGION: Back = { ...ON_ARM, thrown: [1.04, 1.82], lift: [0.9, 0.99], outward: 6 / 7, seconds: [2.21, 3.74] };
/** All of them the way the disc turns. */
const BETWEEN_ARMS: Back = { ...ON_ARM, thrown: [0.78, 1.43], outward: 1, seconds: [1.87, 3.4] };
const RING: Span = [0.975, 1.69];

/** Gas that rises in a Fermi Bubble sets out above the finger, or the thumb would hide it: so far up, and so
 *  far to each side, where it leans outward by so many radians; how far it comes, and how much of that at
 *  once. It is thin, and no two motes of it are alike. */
const RISES = { above: [0.195, 0.845] as Span, beside: 0.585, opens: 0.8, far: [0.78, 2.34] as Span, atOnce: 0.5, size: [0.018, 0.048] as Span };
/** What all of its motes have in common. */
const LOOK: Omit<Look, 'trail'> = { size: [0.024, 0.054], most: 4.5, drifts: 0.715, swings: 0.585, above: 0.325, fastest: 2.906, across: [2.235, 0.247] };
/** With all of Galactic Coupling: how much farther away the nearest and the farthest land, and how much
 *  longer that takes. */
const FARTHER: Span = [0.2, 0.65], LONGER = 0.15;
const UP = new Vector3(0, 1, 0), DISC: Axes = [new Vector3(1, 0, 0), new Vector3(0, 0, 1), UP];

/** Everything one tap throws. */
export function motesOf(tap: Throw): Sent[] {
  const { from, power } = tap, t: Thrown = { ...tap, ...LOOK, disc: DISC, trail: 0.07 + 0.1 * power.full };
  const gas = blend(EMBER, NEWBORN, power.born), hot = power.hot ? Math.round((t.many * HOT) / fullHandful(power)) : 0, n = t.many - hot;
  const back = (many: number, how: Back, curve: Curve, as: Partial<Sent>) => outAndBack(t, many, carried(how, power), curve, as);
  switch (t.what) {
    case 'arm': return withHotGas(t, hot, back(n, ON_ARM, along(from), { tint: gas }));
    case 'region': return withHotGas(t, hot, back(n, ON_REGION, along(from), { tint: gas }));
    case 'disc': return withHotGas(t, hot, back(n, BETWEEN_ARMS, circle(from), { tint: WARM, flash: 0.5, star: 0 }));
    case 'dust': return withHotGas(t, hot, intoTheLane(t, n));
    case 'sgrB2': return back(n, ON_ARM, circle(from), { tint: NEWBORN });
    case 'bar': return downTheBar(t, n, gas);
    case 'center': return fromAround(t, n, { ring: RING, seconds: [1.36, 2.89] }, () => new Vector3(between(-0.08, 0.08), 0, between(-0.08, 0.08)), { tint: OLD_STAR, star: 0, flash: power.hole ? 0 : 0.5 });
    case 'small': return many(n, (part) => {
      const thrown = flung(t, part, [0.585, 1.495], [-0.5, 0.5], t.eye);
      return mote(t, { thrown, drift: circling(t, thrown, t.eye[2]), land: beside(t.goal, 0.15), seconds: between(1.87, 3.4), tint: OLD_STAR, flash: 0, star: 0 });
    });
    case 'torn': return drawnOut(t, n, (s) => t.goal.clone().addScaledVector(t.long ?? UP, s), { far: [0.52, 1.69], loose: 0.455, seconds: [2.72, 4.08], most: 2.3 }, { tint: OLD_STAR });
    case 'bubble': return rising(t, n);
    case 'sky': return ontoTheRim(t, n);
  }
}

/** Galactic Coupling carries them farther. */
const carried = (how: Back, { full }: TapPower): Back => ({
  ...how, far: [how.far[0] * (1 + FARTHER[0] * full), how.far[1] * (1 + FARTHER[1] * full)], seconds: [how.seconds[0] * (1 + LONGER * full), how.seconds[1] * (1 + LONGER * full)],
});

// ── the ways ────────────────────────────────────────────────────────────────

const vector = ({ x, y, z }: Spot) => new Vector3(x, y, z);
const circle = (from: Vector3): Curve => {
  const r = Math.max(0.3, Math.hypot(from.x, from.z)), a = Math.atan2(from.z, from.x);
  return (s) => new Vector3(Math.cos(a - s / r) * r, 0, Math.sin(a - s / r) * r);
};
/** The arm there, if there is one. */
const along = (from: Vector3): Curve => {
  const arm = armAt(from.x, from.z);
  return arm ? (s, across = 0) => vector(arm(s, across)) : circle(from);
};

/** Into the dark middle of the lane, on both sides of the finger. */
function intoTheLane(t: Thrown, n: number): Sent[] {
  const arm = t.arm ?? 0, { r } = acrossArm(arm, t.from.x, t.from.z);
  const lane: Curve = (s) => {
    const there = Math.max(2.25, r + s * 0.34);
    return vector(mainArmPoint(arm, there, dustAcross(arm, there), 0.02));
  }, first = Math.random();
  return fromAround(t, n, { ring: RING, seconds: [1.02, 2.04] }, (i) => lane(landing(t, lane, spread([0.52, 1.365], i, first), i % 2 ? 1 : -1)), { tint: REDDENED });
}

/** Down the bar's dust lane to where the small ring of new stars is. */
function downTheBar(t: Thrown, n: number, tint: Rgb): Sent[] {
  const { from } = t, half = from.x * Math.cos(BAR_ANGLE) + from.z * Math.sin(BAR_ANGLE) < 0 ? 1 : 0, [x, z] = barLane(half)[0];
  return many(n, (part) => {
    const land = new Vector3(x + between(-0.03, 0.03), 0.02, z + between(-0.03, 0.03)), thrown = flung(t, part, [0.65, 1.235], [0.45, 0.85], DISC);
    return mote(t, { thrown, drift: circling(t, thrown, UP), land, slide: land.clone().sub(from).multiplyScalar(0.85), seconds: between(2.04, 3.74), tint, flash: 0.7, star: 0, onLand: t.onRing });
  });
}

/** Away from the middle, opening like the bubble itself, thinner and thinner. */
function rising(t: Thrown, n: number): Sent[] {
  const { eye: [, , near] } = t, hand = hands(t), up = new Vector3(0, Math.sign(t.goal.y) || 1, 0), side = up.clone().cross(near).normalize();
  return many(n, (part) => {
    const out = 2 * part - 1, turn = out * RISES.opens, from = t.from.clone().addScaledVector(up, within(RISES.above) * hand).addScaledVector(side, out * RISES.beside * hand);
    const way = up.clone().multiplyScalar(Math.cos(turn)).addScaledVector(side, Math.sin(turn)).multiplyScalar(within(RISES.far) * hand);
    return mote({ ...t, size: RISES.size }, { from, thrown: way.clone().multiplyScalar(RISES.atOnce), land: from.clone().add(way), pow: 1, seconds: between(2.04, 4.08), tint: FAINT, flash: 0, star: 0 });
  });
}

/** Gas from outside falls onto the nearest part of the disc. */
function ontoTheRim(t: Thrown, n: number): Sent[] {
  const round = Math.atan2(t.goal.z, t.goal.x);
  return many(n, (part) => {
    const a = round + between(-0.2, 0.2), r = between(4.6, 5.8), land = new Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
    return mote(t, { ...FALLS_FAR, thrown: flung(t, part, [0.585, 1.625], [-0.6, 0.6], t.eye), land, tint: FAINT, seconds: Math.min(5.44, between(1.53, 2.21) + 0.0136 * t.see(land).away) }, acrossThePicture(t));
  });
}

/** With the hot halo a few more come down than went up: they come out of nothing above the finger and land
 *  beside some of the others. */
function withHotGas(t: Thrown, hot: number, all: Sent[]): Sent[] {
  const { from } = t, hand = hands(t);
  for (let i = 0; i < hot; i++) {
    const above = beside(from, 0.65 * hand).setY(from.y + between(0.975, 1.495) * hand);
    all.push(mote(t, { ...FALLS_FAR, from: above, thrown: beside(new Vector3(), 0.195 * hand), land: beside(all[i % all.length].land, 0.2).setY(0.02), wait: between(0.3, 0.55), comes: 0.3, seconds: between(1.7, 2.89) }));
  }
  return all;
}
