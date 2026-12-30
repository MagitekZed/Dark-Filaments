// scene/feedback/throws.ts — the ways the motes of a tap go, the same in T5 and T6: up out of a disc and
// back into it, in from around the finger, out along a line, and over from far away. PURE. The formula of
// their flight: handful.ts. What sends which, how far, how fast and how large: tapSends.ts of each tier. (The
// trial of one thread has numbers of its own, too: trial/hands.ts.)
//
// Lengths are in hands (handOf) and times in seconds, unless it says otherwise.

import { Vector3 } from 'three';
import { soFar, type Sent } from './handful';
import { between, type Rgb } from './mote';
import type { Seen } from './touch';

export type Span = readonly [number, number];
/** Two ways in a plane, and the one up out of it. */
export type Axes = readonly [Vector3, Vector3, Vector3];

export const NEWBORN: Rgb = [2.5, 0.12, 0.5], EMBER: Rgb = [2.0, 0.74, 0.14], REDDENED: Rgb = [1.9, 0.36, 0.1], PALE: Rgb = [1.0, 1.25, 1.7], OLD_STAR: Rgb = [1.4, 0.77, 0.31];
/** On the black sky it takes less to be seen. */
export const FAINT: Rgb = [0.36, 0.58, 0.95];

/** How the motes of one tier look and fly, whatever it is that throws them. */
export interface Look {
  /** The radius of a head. */
  size: Span;
  /** Seconds of its way that the tail of a mote covers. */
  trail: number;
  /** Along a curve they land no farther away than so many units. */
  most: number;
  /** How fast a mote drifts on while it hangs, in hands a second. */
  drifts: number;
  /** One that falls in from around the finger swings so far sideways, and sets out up to so far above the plane. */
  swings: number;
  above: number;
  /** No mote is faster than so many hands a second. */
  fastest: number;
  /** One that crosses the picture may be as fast as so many hands a second, or if that is more, as so much of the
   *  longer side of the window: a hand never gets larger than a hand, but its way does. */
  across: readonly [hands: number, window: number];
}

/** The finger that throws them, and the scene around it. */
export interface Hand extends Look {
  /** Under the finger, where they set out. */
  from: Vector3;
  /** A place as it is seen: where on the screen, how many pixels from the finger, and how many of them to a
   *  unit there. */
  see(p: Vector3): Pick<Seen, 'sx' | 'sy' | 'away' | 'unit'>;
  /** Of the disc that is touched, toward the side the eye is on. */
  disc: Axes;
  /** To the right, up, and toward the eye. */
  eye: Axes;
  /** Its size in pixels, and that of the window. */
  hand: number;
  window: { width: number; height: number };
}

/** So many hands at least from where a mote hangs to where it lands, as it is seen; or it is thrown so many
 *  times as far. */
const FALLS = 0.25, FARTHER = 1.6;
/** So many pixels at least from where it lands to the edge of the window. */
const INSIDE = 6;
/** How a mote falls: from where it hangs back into the disc, in from around, and a long way. */
const HANGS = { pow: 2.3, k: 7 }, FALLS_IN = { pow: 1.7, k: 7 };
export const FALLS_FAR = { pow: 2, k: 7 };
/** Seconds a new star stands. */
const STAR: Span = [1.2, 1.9];
export const ROUND = 2 * Math.PI;

export const within = ([a, b]: Span) => between(a, b);
export const beside = (p: Vector3, off: number) => new Vector3(p.x + between(-off, off), p.y + between(-off, off), p.z + between(-off, off));
/** The i-th of any number of places between two, none of which are close together. */
export const spread = ([a, b]: Span, i: number, first: number) => a + (b - a) * ((first + i * 0.618034) % 1);
/** `part`, about 0 to 1: which part of them this one is in, so that they are spread, though not evenly. */
export const many = (n: number, one: (part: number, i: number) => Sent): Sent[] => Array.from({ length: n }, (_, i) => one((i + between(-0.4, 1.4)) / n, i));

/** One hand in units, where the finger is. */
export const hands = ({ see, from, hand }: Hand): number => hand / see(from).unit;

/** How fast one may be that crosses the picture, in pixels a second. */
export const acrossThePicture = ({ hand, window, across }: Pick<Hand, 'hand' | 'window' | 'across'>): number => Math.max(across[0] * hand, across[1] * Math.max(window.width, window.height));

/** What all of them have in common. @param limit how fast it may be, in pixels a second */
export function mote({ see, from, hand, size, trail, fastest }: Hand, m: Pick<Sent, 'land' | 'seconds'> & Partial<Sent>, limit = fastest * hand): Sent {
  const made: Sent = {
    from, thrown: new Vector3(), ...HANGS, tint: PALE, flash: 1, star: within(STAR), trail, ...m,
    size: (within(size) * hand) / see(from).unit,
  };
  const land = see(made.land), hanging = () => see(made.from.clone().add(made.thrown));
  let hangs = hanging();
  // Thrown to just where it lands it would only stand there.
  if (Math.hypot(land.sx - hangs.sx, land.sy - hangs.sy) < FALLS * hand) {
    made.thrown = made.thrown.clone().multiplyScalar(FARTHER);
    hangs = hanging();
  }
  // It is fastest as it lands. One that has far to go takes a little longer.
  const joins = made.slide ? see(made.land.clone().sub(made.slide)) : land, arrives = (to: number, from: number, slides: number) => made.pow * (to - from) + 2 * (to - slides);
  const seconds = Math.hypot(arrives(land.sx, hangs.sx, joins.sx), arrives(land.sy, hangs.sy, joins.sy)) / limit;
  return { ...made, seconds: Math.max(made.seconds, seconds) };
}

/** Any way round, `lift` of it up out of the plane: `part` of a turn from the first of its axes. */
export function flung(t: Hand, part: number, long: Span, lift: Span, [a, b, up]: Axes): Vector3 {
  const far = within(long) * hands(t), high = within(lift), flat = far * Math.sqrt(1 - high * high);
  return new Vector3().addScaledVector(a, flat * Math.cos(part * ROUND)).addScaledVector(b, flat * Math.sin(part * ROUND)).addScaledVector(up, far * high);
}

/** Drifting on that way; or to the side of the throw, all the same way round the axis, as things circle there. */
export const drifting = (t: Hand, way: Vector3): Vector3 => way.clone().setLength(t.drifts * hands(t));
export const circling = (t: Hand, thrown: Vector3, axis: Vector3): Vector3 => drifting(t, axis.clone().cross(thrown));

/** A curve through the touched place: where one is after so many units, outward if more than 0, or the way
 *  the disc turns. `across`: beside its middle, in half-widths of what runs there. */
export type Curve = (s: number, across?: number) => Vector3;
const STEP = 0.05;
/** Where on the curve something lands that goes so many hands away from the finger, `way` along it. If the
 *  curve ends before that, or leaves the window, it goes the other way. */
export function landing({ see, hand, window, most }: Pick<Hand, 'see' | 'hand' | 'window' | 'most'>, curve: Curve, far: number, way: 1 | -1): number {
  const goes = (to: number, px = far * hand) => {
    const s = soFar((s) => see(curve(s)).away, px, to * STEP, most), { sx, sy, away } = see(curve(s));
    const seen = Math.min(sx, sy, window.width - sx, window.height - sy) > INSIDE;
    return { s, good: (seen ? 2 : 0) + (away < px ? 0 : 1) };
  };
  const there = goes(way);
  if (there.good === 3) return there.s;
  // A little farther than those that go that way by themselves, or they would lie on top of each other.
  const back = goes(-way, 1.3 * far * hand);
  return back.good > there.good ? back.s : there.s;
}

/** Out from under the finger, up out of the disc, and back into it. */
export interface Back {
  thrown: Span;
  /** How much of that is upward. */
  lift: Span;
  /** How far from the finger they land, as it is seen. */
  far: Span;
  /** Which share of them lands outward along the curve. */
  outward: number;
  seconds: Span;
}
export function outAndBack(t: Hand, n: number, how: Back, curve: Curve, as: Partial<Sent>): Sent[] {
  const { from, disc: [a, b, up] } = t, outward = curve(0.1).sub(curve(-0.1)).projectOnPlane(up).normalize(), side = outward.clone().cross(up), first = Math.random();
  return many(n, (part, i) => {
    // What is thrown outward lands outward, or they would cross each other under the finger.
    const turn = part - 0.5, way = Math.abs(turn) * 2 < how.outward ? 1 : -1, across = between(-0.3, 0.6), own: Curve = (s) => curve(s, across);
    const land = own(landing(t, own, spread(how.far, i, first), way)).addScaledVector(a, between(-0.06, 0.06)).addScaledVector(b, between(-0.06, 0.06)).addScaledVector(up, 0.02);
    return mote(t, { thrown: flung(t, turn, how.thrown, how.lift, [outward, side, up]), drift: drifting(t, outward).multiplyScalar(way), land, slide: land.clone().sub(from).multiplyScalar(0.6), seconds: within(how.seconds), ...as });
  });
}

/** From a ring around the finger. They swing sideways, all the same way round, so that they move at once
 *  and are not taken for stars. */
export function fromAround(t: Hand, n: number, { ring, seconds, plane: [a, b, up] = t.disc }: { ring: Span; seconds: Span; plane?: Axes }, into: (i: number) => Vector3, as: Partial<Sent>): Sent[] {
  const hand = hands(t);
  return many(n, (part, i) => {
    const c = Math.cos(part * ROUND), s = Math.sin(part * ROUND), off = within(ring) * hand;
    return mote(t, {
      ...FALLS_IN, from: t.from.clone().addScaledVector(a, off * c).addScaledVector(b, off * s).addScaledVector(up, between(0, t.above) * hand),
      thrown: new Vector3().addScaledVector(a, -t.swings * hand * s).addScaledVector(b, t.swings * hand * c), land: into(i), seconds: within(seconds), ...as,
    });
  });
}

/** Out along a line to both sides, one after the other, as something is drawn out that is pulled apart: half
 *  of the way at once, and then farther and farther.
 *  @param loose how far beside the line they are thrown  @param most so many units along it from the touched place,
 *  at most */
export function drawnOut(t: Hand, n: number, line: Curve, { far, loose, seconds, most }: { far: Span; loose: number; seconds: Span; most: number }, as: Partial<Sent>): Sent[] {
  const hand = hands(t), first = Math.random(), along = line(0.1).sub(line(-0.1)).normalize();
  return many(n, (_, i) => {
    const way = i % 2 ? 1 : -1, off = spread(far, i, first), land = beside(line(Math.max(-most, Math.min(most, landing(t, line, off, way)))), 0.12);
    return mote(t, { thrown: beside(new Vector3(), loose * hand).addScaledVector(along, 0.5 * off * way * hand), drift: drifting(t, along).multiplyScalar(way), land, slide: land.clone().sub(t.from).multiplyScalar(0.7), seconds: within(seconds), flash: 0, star: 0, ...as });
  });
}
