// The timing of the flight to the center of T5 (scene/flight/flightPath.ts), and which taps
// begin one (flightState.ts).

import { describe, expect, it } from 'vitest';
import { cutShort, goingIn, goingOut, type Along } from '../../scene/flight/flightPath';
import { Taps, useFlight } from '../../scene/flight/flightState';

const { seconds } = useFlight.getState();
const DT = 1 / 240;
const speedAt = (at: (t: number) => Along, t: number) => (at(t + DT).way - at(t).way) / DT;

/** The strongest change of speed between two moments, per second. */
function jolt(at: (t: number) => Along, from: number, to: number): number {
  let most = 0;
  for (let t = from; t < to - 2 * DT; t += DT) most = Math.max(most, Math.abs(speedAt(at, t + DT) - speedAt(at, t)) / DT);
  return most;
}

describe('the way in', () => {
  const at = (t: number) => goingIn(t, seconds);

  it('begins in the view of T5, at rest, and is there on time', () => {
    expect(at(0)).toEqual({ way: 0, swing: 0 });
    expect(speedAt(at, 0)).toBeLessThan(0.001);
    expect(at(seconds.in).way).toBeGreaterThan(0.999);
    expect(at(seconds.in + seconds.there).way).toBeLessThan(1.01);
  });

  it('always goes nearer, also while it is there, and never with a jolt', () => {
    for (let t = DT; t < seconds.in + seconds.there - 0.1; t += DT) expect(at(t).way).toBeGreaterThan(at(t - DT).way - 1e-7);
    expect(jolt(at, 0, seconds.in + seconds.there)).toBeLessThan(0.7);
  });
});

describe('the way back', () => {
  it('goes on from any moment as the view was moving, and ends in T5 at rest', () => {
    for (let t = 0.3; t <= seconds.in + seconds.there; t += 0.1) {
      const from = goingIn(t, seconds), before = goingIn(t - DT, seconds);
      const speed = { way: (from.way - before.way) / DT, swing: (from.swing - before.swing) / DT };
      const time = t < seconds.in + seconds.there ? cutShort(from, seconds.out) : seconds.out;
      const at = (s: number) => goingOut(from, speed, time, s / time);
      expect(at(0)).toEqual(from);
      expect(speedAt(at, 0)).toBeCloseTo(speed.way, 1);
      expect(at(time).way).toBeCloseTo(0, 9);
      expect(at(time).swing).toBeCloseTo(0, 9);
      expect(Math.abs(speedAt(at, time - DT))).toBeLessThan(0.01);
      // It may still come a little nearer before it turns, but never into the hole.
      for (let s = 0; s < time; s += DT) expect(at(s).way).toBeLessThan(1.02);
    }
  });
});

describe('taps on the center', () => {
  /** How many of them would begin a visit, if each one after that cuts it short. */
  function begun(every: number, taps = 40): number {
    const hands = new Taps();
    let visits = 0, flying = false;
    for (let i = 0; i < taps; i++) {
      const calm = hands.calm(i * every);
      if (flying) [hands.cut, flying] = [true, false];
      else if (calm) [visits, flying] = [visits + 1, true];
    }
    return visits;
  }

  it('begin a visit once at most, however slowly someone goes on tapping', () => {
    for (const every of [200, 500, 700, 1000, 1500, 2200, 3000, 3900]) expect(begun(every)).toBe(1);
  });

  it('begin another after a pause', () => {
    const hands = new Taps();
    expect(hands.calm(0)).toBe(true);
    expect(hands.calm(12_000)).toBe(true);
    hands.cut = true;
    expect(hands.calm(15_000)).toBe(false);
    expect(hands.calm(19_500)).toBe(true);
  });
});
