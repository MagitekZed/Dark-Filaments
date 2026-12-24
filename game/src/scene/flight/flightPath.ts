// flight/flightPath.ts — when the flight to the center is where. PURE. Unit-tested in
// src/test/engine/flight_path.test.ts.
//
// The way is one number, 0 in the view of T5 and 1 before the hole, and the distance to the
// middle shrinks by the same factor over equal parts of it. A second number is how far the
// view has swung round to the side on the way. Neither ever jumps, nor does its speed, also
// when a tap turns the flight round.
//
// How fast it feels is how many times larger the picture gets in a second: about twice on the
// way in, never more than three times smaller coming back, and six when a tap has cut it short.

import { MathUtils } from 'three';

export interface Seconds {
  in: number;
  there: number;
  out: number;
}

export interface Along {
  way: number;
  swing: number;
}

/** The view swings round the center by this much, some of it while it is there. */
export const SWING = 16 * MathUtils.DEG2RAD;
/** While it is there it goes on drifting nearer, this much of the way, and on round to the
 *  side: the stars slide past behind the dark, and the picture never stands still. */
const DRIFTS = 0.009;
/** It begins this many seconds before the view is there. */
const DRIFTS_BEFORE = 2.5;
/** How much of the swing is left for the time there. */
const SWINGS_THERE = 0.28;

/** Its line is asked for so long before the view has quite settled, or it could not stand long
 *  enough to be read before the view leaves again. */
export const LINE_BEFORE = 1.6;

const STEPS = 400;
/** Distance covered over time, both 0..1, at a speed that never changes suddenly. */
function covering(speed: (x: number) => number): (x: number) => number {
  const sums = [0];
  for (let i = 0; i < STEPS; i++) sums.push(sums[i] + speed((i + 0.5) / STEPS));
  return (x) => {
    const at = Math.min(1, Math.max(0, x)) * STEPS, i = Math.min(STEPS - 1, Math.floor(at)), t = at - i;
    // Between two sums with the slope each has, or the speed would go in steps.
    const step = sums[i + 1] - sums[i], s = t * t * (3 - 2 * t);
    return (sums[i] + step * s + t * (1 - t) * ((1 - t) * speed(i / STEPS) - t * speed((i + 1) / STEPS))) / sums[STEPS];
  };
}
const from = (x: number, start: number, end: number) => MathUtils.smoothstep(x, start, end);

// It lifts off softly and then keeps one pace, only slower where the stars pass, which are so
// near that they cross the picture faster than it grows, and settles before the hole.
const into = covering((x) => from(x, 0, 0.18) * (1 - 0.2 * from(x, 0.48, 0.56) * (1 - from(x, 0.66, 0.74))) * (1 - from(x, 0.72, 1)));
// Back out it has the longest time for coming to rest before the whole galaxy.
const away = covering((x) => from(x, 0, 0.17) * (1 - from(x, 0.6, 1)));
const drifting = covering((x) => from(x, 0, 0.35));

/** The way in and the time there, `t` seconds after it began. */
export function goingIn(t: number, seconds: Seconds): Along {
  const flown = into(t / seconds.in);
  // The drift sets in while the flight still slows down, and goes on until the view leaves.
  const sets = Math.max(0, seconds.in - DRIFTS_BEFORE), drifted = drifting((t - sets) / (seconds.in + seconds.there - sets));
  return { way: flown + DRIFTS * drifted, swing: (1 - SWINGS_THERE) * flown + SWINGS_THERE * drifted };
}

/** Turned round, it lets go of the speed it had within so many seconds. */
const LETS_GO = 0.9;
/** Going back out from anywhere, however it was moving there: `x` of the time out, 0..1. */
export function goingOut(from: Along, speed: Along, seconds: number, x: number): Along {
  const left = 1 - away(x), s = Math.min(1, Math.max(0, (x * seconds) / LETS_GO));
  // How far the speed it had still carries it.
  const carried = LETS_GO * (s - s ** 3 + s ** 4 / 2);
  return { way: (from.way + speed.way * carried) * left, swing: (from.swing + speed.swing * carried) * left };
}

/** All of it, if no tap cuts it short, `t` seconds after it began. */
export function wholeWay(t: number, seconds: Seconds): Along {
  const leaves = seconds.in + seconds.there;
  return t < leaves ? goingIn(t, seconds) : goingOut(goingIn(leaves, seconds), { way: 0, swing: 0 }, seconds.out, (t - leaves) / seconds.out);
}

/** How long going back takes when a tap cuts the visit short: less if it had not got far. */
export const cutShort = (from: Along, out: number): number => Math.min(out, 1.8 + 3.6 * Math.min(1, from.way));
