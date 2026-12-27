// galaxy/tapSends.ts — which motes a tap in T5 throws, and where they fall: one table for whatever can be
// touched. PURE. What a mote does on its way: feedback/handful.ts. What is touched: tapTouches.ts.
//
// Gas goes up out of the disc and comes back into it, as it really does, and where it lands a star lights.
// Old stars collide with nothing: they swing out and back, and go out among the others.
//
// Unit-tested in src/test/engine/t5_tap.test.ts.

import { Vector3 } from 'three';
import { soFar, type Sent } from '../../feedback/handful';
import { between, blend, type Rgb } from '../../feedback/mote';
import type { Wishes } from '../../feedback/tapWishes';
import type { Seen } from '../../feedback/touch';
import { BAR_ANGLE, barLane, mainArmPoint, type Spot } from './galaxyMath';
import { acrossArm, armAt, dustAcross } from './tapTouches';

const NEWBORN: Rgb = [2.5, 0.12, 0.5], EMBER: Rgb = [2.0, 0.74, 0.14], REDDENED: Rgb = [1.9, 0.36, 0.1], PALE: Rgb = [1.0, 1.25, 1.7], OLD_STAR: Rgb = [1.4, 0.77, 0.31], WARM: Rgb = [1.7, 1.0, 0.5];
/** On the black sky it takes less to be seen. */
const FAINT: Rgb = [0.36, 0.58, 0.95];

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
export interface Throw {
  /** What was touched. small: a small galaxy or a cluster; torn: one that is being pulled apart. */
  what: 'arm' | 'region' | 'dust' | 'disc' | 'bar' | 'center' | 'sgrB2' | 'small' | 'torn' | 'bubble' | 'sky';
  /** Under the finger, where they set out. */
  from: Vector3;
  /** Which arm the dust is of. */
  arm?: number;
  /** Where a small thing stands, or for the sky the place at the rim nearest to the finger. */
  goal: Vector3;
  /** Which way a torn one is drawn out. */
  long?: Vector3;
  /** A place as it is seen: where on the screen, how many pixels from the finger, and how many of them to a
   *  unit there. */
  see(p: Vector3): Pick<Seen, 'sx' | 'sy' | 'away' | 'unit'>;
  /** To the right, up, and toward the eye. */
  eye: readonly [right: Vector3, up: Vector3, near: Vector3];
  /** The size of the hand in pixels, and how many motes it holds, with those out of the hot halo. */
  hand: number;
  many: number;
  power: TapPower;
  wishes: Wishes;
  /** One has come down the bar to the small ring. */
  onRing(): void;
}

/** Of a full handful, how many come out of the hot halo. */
const HOT = 3;
/** How many motes a tap throws if nobody is in a hurry. */
export const fullHandful = ({ full, hot }: Pick<TapPower, 'full' | 'hot'>): number => 10 + Math.round(5 * full) + (hot ? HOT : 0);

// ── the table ───────────────────────────────────────────────────────────────

type Span = readonly [number, number];
/** Out from under the finger, up out of the disc, and back into it. Lengths in hands, times in seconds. */
interface Back {
  thrown: Span;
  /** How much of that is upward. */
  lift: Span;
  /** How far from the finger they land, as it is seen. */
  far: Span;
  /** Which share of them lands outward along the arm. */
  outward: number;
  seconds: Span;
}
const ON_ARM: Back = { thrown: [0.65, 1.4], lift: [0.35, 0.8], far: [0.42, 0.72], outward: 2 / 3, seconds: [1.0, 1.9] };
/** Steeply up: a small fountain. */
const ON_REGION: Back = { ...ON_ARM, thrown: [0.8, 1.4], lift: [0.9, 0.99], outward: 6 / 7, seconds: [1.3, 2.2] };
/** All of them the way the disc turns. */
const BETWEEN_ARMS: Back = { ...ON_ARM, thrown: [0.6, 1.1], outward: 1, seconds: [1.1, 2.0] };

/** No mote is faster than so many hands a second. */
const FASTEST = 3.8;
/** How a mote falls: from where it hangs back into the disc, in from around, and a long way. */
const HANGS = { pow: 2.6, k: 7 }, FALLS_IN = { pow: 1.7, k: 7 }, FALLS_FAR = { pow: 2, k: 7 };
/** How far to each side of straight up gas rises in a Fermi Bubble, in radians. */
const OPENS = 0.8;
/** The radius of a head, in hands. */
const SIZE: Span = [0.05, 0.08];
/** Seconds a new star stands. */
const STAR: Span = [1.2, 1.9];
/** With all of Galactic Coupling: how much farther away the nearest and the farthest land, and how much
 *  longer that takes. */
const FARTHER: Span = [0.2, 0.65], LONGER = 0.15;

/** Everything one tap throws. */
export function motesOf(t: Throw): Sent[] {
  const { from, power } = t, gas = blend(EMBER, NEWBORN, power.born), hot = power.hot ? Math.round((t.many * HOT) / fullHandful(power)) : 0, n = t.many - hot;
  switch (t.what) {
    case 'arm': return withHotGas(t, hot, outAndBack(t, n, ON_ARM, along(from), { tint: gas }));
    case 'region': return withHotGas(t, hot, outAndBack(t, n, ON_REGION, along(from), { tint: gas }));
    case 'disc': return withHotGas(t, hot, outAndBack(t, n, BETWEEN_ARMS, circle(from), { tint: WARM, flash: 0.5, star: 0 }));
    case 'dust': return withHotGas(t, hot, intoTheLane(t, n));
    case 'sgrB2': return outAndBack(t, n, ON_ARM, circle(from), { tint: NEWBORN });
    case 'bar': return downTheBar(t, n, gas);
    case 'center': return fromAround(t, n, [0.8, 1.7], () => new Vector3(between(-0.08, 0.08), 0, between(-0.08, 0.08)), { tint: OLD_STAR, star: 0, flash: power.hole ? 0 : 0.5 });
    case 'small': return many(n, (part) => mote(t, { thrown: flung(t, part, [0.45, 1.15], [-0.5, 0.5], ...t.eye), land: beside(t.goal, 0.15), seconds: between(1.1, 2.0), tint: OLD_STAR, flash: 0, star: 0 }));
    case 'torn': return tornOff(t, n);
    case 'bubble': return rising(t, n);
    case 'sky': return ontoTheRim(t, n);
  }
}

// ── the ways ────────────────────────────────────────────────────────────────

const X = new Vector3(1, 0, 0), UP = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), ROUND = 2 * Math.PI;
const within = ([a, b]: Span) => between(a, b);
const vector = ({ x, y, z }: Spot) => new Vector3(x, y, z);
const beside = (p: Vector3, off: number) => new Vector3(p.x + between(-off, off), p.y + between(-off, off), p.z + between(-off, off));
/** The i-th of any number of places between two, none of which are close together. */
const spread = ([a, b]: Span, i: number, first: number) => a + (b - a) * ((first + i * 0.618034) % 1);
/** `part`, about 0 to 1: which part of them this one is in, so that they are spread, though not evenly. */
const many = (n: number, one: (part: number, i: number) => Sent): Sent[] => Array.from({ length: n }, (_, i) => one((i + between(-0.4, 1.4)) / n, i));

/** What all of them have in common. */
function mote({ see, from, hand, power, wishes }: Throw, m: Pick<Sent, 'land' | 'seconds'> & Partial<Sent>): Sent {
  const made: Sent = {
    from, thrown: new Vector3(), ...HANGS, tint: PALE, flash: 1, star: within(STAR), trail: 0.07 + 0.1 * power.full, ...m,
    size: (within(SIZE) * wishes.large * hand) / see(from).unit,
  };
  // It is fastest as it lands. One that has far to go takes a little longer.
  const land = see(made.land), hangs = see(made.from.clone().add(made.thrown)), joins = made.slide ? see(made.land.clone().sub(made.slide)) : land;
  const arrives = (to: number, from: number, slides: number) => made.pow * (to - from) + 2 * (to - slides);
  const seconds = Math.hypot(arrives(land.sx, hangs.sx, joins.sx), arrives(land.sy, hangs.sy, joins.sy)) / (FASTEST * hand * wishes.far);
  return { ...made, seconds: Math.max(made.seconds, seconds) * wishes.long };
}

/** Any way round, `lift` of it along `up`: `part` of a turn from `a`. */
function flung(t: Throw, part: number, long: Span, lift: Span, a: Vector3, b: Vector3, up: Vector3): Vector3 {
  const far = within(long) * hands(t), high = within(lift), flat = far * Math.sqrt(1 - high * high);
  return new Vector3().addScaledVector(a, flat * Math.cos(part * ROUND)).addScaledVector(b, flat * Math.sin(part * ROUND)).addScaledVector(up, far * high);
}
/** One hand in units, where the finger is. */
const hands = ({ see, from, hand, wishes }: Throw): number => (hand * wishes.far) / see(from).unit;

/** A curve through the touched place: where one is after so many units, outward if more than 0, or the way
 *  the disc turns. `across`: beside the middle of an arm, in half-widths. */
type Curve = (s: number, across?: number) => Vector3;
const circle = (from: Vector3): Curve => {
  const r = Math.max(0.3, Math.hypot(from.x, from.z)), a = Math.atan2(from.z, from.x);
  return (s) => new Vector3(Math.cos(a - s / r) * r, 0, Math.sin(a - s / r) * r);
};
/** The arm there, if there is one. */
const along = (from: Vector3): Curve => {
  const arm = armAt(from.x, from.z);
  return arm ? (s, across = 0) => vector(arm(s, across)) : circle(from);
};
const STEP = 0.05, FARTHEST = 4.5;
/** Where on the curve something lands that goes so many hands away from the finger, `way` along it. If
 *  the arm ends before that, it goes the other way. */
function landing({ see, hand, wishes }: Throw, curve: Curve, far: number, way: 1 | -1): number {
  const away = (s: number) => see(curve(s)).away, px = far * hand * wishes.far, s = soFar(away, px, way * STEP, FARTHEST);
  return away(s) < px ? soFar(away, px, -way * STEP, FARTHEST) : s;
}

function outAndBack(t: Throw, n: number, how: Back, curve: Curve, as: Partial<Sent>): Sent[] {
  const { from, power } = t, outward = curve(0.1).sub(curve(-0.1)).setY(0).normalize(), side = outward.clone().cross(UP);
  const far: Span = [how.far[0] * (1 + FARTHER[0] * power.full), how.far[1] * (1 + FARTHER[1] * power.full)], first = Math.random();
  return many(n, (part, i) => {
    // What is thrown outward lands outward, or they would cross each other under the finger.
    const turn = part - 0.5, way = Math.abs(turn) * 2 < how.outward ? 1 : -1, across = between(-0.3, 0.6), own: Curve = (s) => curve(s, across);
    const land = beside(own(landing(t, own, spread(far, i, first), way)), 0.06).setY(0.02);
    return mote(t, { thrown: flung(t, turn, how.thrown, how.lift, outward, side, UP), land, slide: land.clone().sub(from).multiplyScalar(0.6), seconds: within(how.seconds) * (1 + LONGER * power.full), ...as });
  });
}

/** From a ring around the finger. They swing sideways, all the same way round, so that they move at once
 *  and are not taken for stars. */
function fromAround(t: Throw, n: number, seconds: Span, into: (i: number) => Vector3, as: Partial<Sent>): Sent[] {
  const hand = hands(t);
  return many(n, (part, i) => {
    const out = new Vector3(Math.cos(part * ROUND), 0, Math.sin(part * ROUND));
    return mote(t, { ...FALLS_IN, from: t.from.clone().addScaledVector(out, between(0.75, 1.3) * hand).addScaledVector(UP, between(0, 0.25) * hand), thrown: new Vector3(-out.z, 0, out.x).multiplyScalar(0.45 * hand), land: into(i), seconds: within(seconds), ...as });
  });
}

/** Into the dark middle of the lane, on both sides of the finger. */
function intoTheLane(t: Throw, n: number): Sent[] {
  const arm = t.arm ?? 0, { r } = acrossArm(arm, t.from.x, t.from.z);
  const lane: Curve = (s) => {
    const there = Math.max(2.25, r + s * 0.34);
    return vector(mainArmPoint(arm, there, dustAcross(arm, there), 0.02));
  }, first = Math.random();
  return fromAround(t, n, [0.6, 1.2], (i) => lane(landing(t, lane, spread([0.4, 1.05], i, first), i % 2 ? 1 : -1)), { tint: REDDENED });
}

/** Down the bar's dust lane to where the small ring of new stars is. */
function downTheBar(t: Throw, n: number, tint: Rgb): Sent[] {
  const { from } = t, half = from.x * Math.cos(BAR_ANGLE) + from.z * Math.sin(BAR_ANGLE) < 0 ? 1 : 0, [x, z] = barLane(half)[0];
  return many(n, (part) => {
    const land = new Vector3(x + between(-0.03, 0.03), 0.02, z + between(-0.03, 0.03));
    return mote(t, { thrown: flung(t, part, [0.5, 0.95], [0.45, 0.85], X, Z, UP), land, slide: land.clone().sub(from).multiplyScalar(0.85), seconds: between(1.2, 2.2), tint, flash: 0.7, star: 0, onLand: t.onRing });
  });
}

/** It loses its stars at both ends, one after the other along a line. */
function tornOff(t: Throw, n: number): Sent[] {
  const { from, goal, long = UP } = t, hand = hands(t), line: Curve = (s) => goal.clone().addScaledVector(long, s), first = Math.random();
  return many(n, (_, i) => {
    const way = i % 2 ? 1 : -1, off = spread([0.4, 1.3], i, first), land = beside(line(Math.max(-2.3, Math.min(2.3, landing(t, line, off, way)))), 0.12);
    return mote(t, { thrown: beside(new Vector3(), 0.35 * hand).addScaledVector(long, off * way * hand), land, slide: land.clone().sub(from).multiplyScalar(0.7), seconds: between(1.6, 2.4), tint: OLD_STAR, flash: 0, star: 0 });
  });
}

/** Away from the middle, opening like the bubble itself, thinner and thinner. */
function rising(t: Throw, n: number): Sent[] {
  const { from, eye: [, , near] } = t, away = new Vector3(0, Math.sign(t.goal.y) || 1, 0), side = away.clone().cross(near).normalize();
  return many(n, (part, i) => {
    const turn = 2 * (part - 0.5) * OPENS, way = away.clone().multiplyScalar(Math.cos(turn)).addScaledVector(side, Math.sin(turn)).multiplyScalar(spread([0.6, 1.5], i, 0) * hands(t));
    return mote(t, { thrown: way.clone().multiplyScalar(0.7), land: from.clone().add(way), pow: 1, k: 2.2, seconds: between(1.4, 2.2), tint: FAINT, flash: 0, star: 0 });
  });
}

/** Gas from outside falls onto the nearest part of the disc. */
function ontoTheRim(t: Throw, n: number): Sent[] {
  const round = Math.atan2(t.goal.z, t.goal.x);
  return many(n, (part) => {
    const a = round + between(-0.2, 0.2), r = between(4.6, 5.8), land = new Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
    return mote(t, { ...FALLS_FAR, thrown: flung(t, part, [0.45, 1.25], [-0.6, 0.6], ...t.eye), land, tint: FAINT, seconds: Math.min(3.2, between(0.9, 1.3) + t.see(land).away / 125) });
  });
}

/** With the hot halo a few more come down than went up: they come out of nothing above the finger and land
 *  beside some of the others. */
function withHotGas(t: Throw, hot: number, all: Sent[]): Sent[] {
  const { from } = t, hand = hands(t);
  for (let i = 0; i < hot; i++) {
    const above = beside(from, 0.5 * hand).setY(from.y + between(0.75, 1.15) * hand);
    all.push(mote(t, { ...FALLS_FAR, from: above, thrown: beside(new Vector3(), 0.15 * hand), land: beside(all[i % all.length].land, 0.2).setY(0.02), wait: between(0.3, 0.55), comes: 0.3, seconds: between(1.0, 1.7) }));
  }
  return all;
}
