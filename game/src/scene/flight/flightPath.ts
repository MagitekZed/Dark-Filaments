// flight/flightPath.ts — when the flight to the center is where. PURE. Unit-tested in
// src/test/engine/flight_path.test.ts.
//
// The way is one number, 0 in the view of T5 and 1 before the hole, and the distance to the
// middle shrinks by the same factor over equal parts of it. A second number is how far the
// view has swung round to the side on the way. Neither ever jumps, nor does its speed, also
// when a tap turns the flight round.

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

/** It goes on drifting nearer while it is there, this much of the way, and never stands still. */
const DRIFTS = 0.008;
/** How much of the swing is left for the time there. */
const SWINGS_THERE = 0.2;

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

// It lifts off slowly, is fastest over the galaxy, slower where the stars pass, and then
// settles before the hole.
const into = covering((x) => from(x, 0, 0.44) * (1 - 0.3 * from(x, 0.42, 0.64)) * (1 - from(x, 0.64, 1.02)));
const settling = covering((x) => from(x, 0, 0.35) * (1 - from(x, 0.55, 1)));

/** The way in and the time there, `t` seconds after it began. */
export function goingIn(t: number, seconds: Seconds): Along {
  const flown = into(t / seconds.in);
  // The drift sets in while the flight still slows down, and has ended when it leaves.
  const drifted = settling((t - 0.6 * seconds.in) / (0.4 * seconds.in + seconds.there));
  return { way: flown + DRIFTS * drifted, swing: (1 - SWINGS_THERE) * flown + SWINGS_THERE * drifted };
}

/** Going back out from anywhere, however it was moving there: `x` of the time out, 0..1. */
export function goingOut(from: Along, speed: Along, seconds: number, x: number): Along {
  const t = Math.min(1, Math.max(0, x)), left = into(1 - t);
  // Starts at the speed it had and lets it go.
  const carried = seconds * (t - 6 * t ** 3 + 8 * t ** 4 - 3 * t ** 5);
  return { way: from.way * left + speed.way * carried, swing: from.swing * left + speed.swing * carried };
}

/** How long going back takes when a tap cuts the visit short: less if it had not got far. */
export const cutShort = (from: Along, out: number): number => Math.min(out, 0.9 + 1.3 * Math.min(1, from.way));
