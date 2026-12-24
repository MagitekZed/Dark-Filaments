// dwarf/bound.ts — what gravity alone holds in place. Pulled aside and let go, it swings
// back past its place, and settles. PURE.

import { busy, HELD, lit, SPENT, stepLit, type Lit } from '../../feedback/touch';

/** How far it is out of its place, and how fast that changes. */
export interface Swing {
  x: number;
  v: number;
}

const STEP = 1 / 120;
/** Share of a swing that is lost: 1 would be none past its place at all. */
const SETTLES = 0.18;

/** @param toward where it is being pulled  @param seconds once there and back */
function stepSwing(s: Swing, toward: number, seconds: number, dt: number): void {
  const w = (2 * Math.PI) / seconds;
  for (let left = dt; left > 1e-6; left -= STEP) {
    const h = Math.min(left, STEP);
    s.v += (w * w * (toward - s.x) - 2 * SETTLES * w * s.v) * h;
    s.x += s.v * h;
  }
}

/** One place a tap answers from: its light, the pull of the finger, and what swings. */
export interface Spot {
  light: Lit;
  pull: Lit;
  swings: Swing[];
}

export const spot = (swings: number): Spot => ({ light: lit(), pull: lit(), swings: Array.from({ length: swings }, () => ({ x: 0, v: 0 })) });

export function press(s: Spot): void {
  s.light.held = s.pull.held = HELD;
}

/** @param seconds of each swing, once there and back */
export function stepSpot(s: Spot, seconds: readonly number[], dt: number): void {
  stepLit(s.light, dt, 0.75);
  stepLit(s.pull, dt, 0.3);
  s.swings.forEach((w, i) => stepSwing(w, s.pull.value, seconds[i], dt));
}

/** Still shows or swings, or is about to. */
export const stirs = (s: Spot): boolean => busy(s.light) || s.swings.some((w) => Math.abs(w.x) + 0.15 * Math.abs(w.v) > SPENT);
