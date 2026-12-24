// The timing of the flight to the center of T5 (scene/flight/flightPath.ts), how the stars
// there pass (passing.ts), and which taps begin one (flightState.ts).

import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { restingAt } from '../../scene/flight/createSight';
import { cutShort, goingIn, goingOut, LINE_BEFORE, wholeWay, type Along } from '../../scene/flight/flightPath';
import { CENTER, Taps, useFlight } from '../../scene/flight/flightState';
import { APART, restless, stillThere, type Moment } from '../../scene/flight/passing';
import { UNIT } from '../../scene/flight/sightShaders';
import { sceneParamsForTier } from '../../scene/sceneParams';
import { waveMs, wordsOf } from '../../ui/narratorQueue';

const { seconds } = useFlight.getState();
const DT = 1 / 240;
const speedAt = (at: (t: number) => Along, t: number) => (at(t + DT).way - at(t).way) / DT;

/** The strongest change of speed between two moments, per second. */
function jolt(at: (t: number) => Along, from: number, to: number): number {
  let most = 0;
  for (let t = from; t < to - 2 * DT; t += DT) most = Math.max(most, Math.abs(speedAt(at, t + DT) - speedAt(at, t)) / DT);
  return most;
}

const SHAPES = (['wide', 'tall'] as const).map((shape) => {
  const far = Math.hypot(...sceneParamsForTier(5).cameraSway![shape].position), close = restingAt(shape === 'wide' ? 16 / 9 : 412 / 915).distance * UNIT;
  return { far, distance: (way: number) => far * (close / far) ** way };
});
/** How many times larger the picture gets in a second at most, or smaller. */
const mostZoom = (at: (t: number) => Along, from: number, to: number) => Math.max(...SHAPES.map(({ distance }) => {
  let most = 0;
  for (let t = from; t < to - DT; t += DT) most = Math.max(most, Math.abs(Math.log(distance(at(t + DT).way) / distance(at(t).way))) / DT);
  return Math.exp(most);
}));
/** The way back if a tap cuts it short after so many seconds: where it is `s` seconds later. */
function cutAt(t: number): { time: number; at: (s: number) => Along } {
  const from = goingIn(t, seconds), before = goingIn(t - DT, seconds), time = cutShort(from, seconds.out);
  const speed = { way: (from.way - before.way) / DT, swing: (from.swing - before.swing) / DT };
  return { time, at: (s) => goingOut(from, speed, time, s / time) };
}

describe('the pace', () => {
  it('is calm: the picture never grows more than about twice in a second, and is not much faster on the way back', () => {
    const turns = seconds.in + seconds.there, at = (t: number) => wholeWay(t, seconds);
    expect(mostZoom(at, 0, turns)).toBeLessThan(2.1);
    expect(mostZoom(at, turns, turns + seconds.out)).toBeLessThan(3.2);
    for (let t = 0.5; t < turns; t += 0.5) {
      const { time, at } = cutAt(t);
      expect(mostZoom(at, 0, time)).toBeLessThan(6.5);
    }
  });

  it('is not too long', () => {
    expect(seconds.in).toBeLessThanOrEqual(14);
    expect(seconds.in + seconds.there + seconds.out).toBeLessThanOrEqual(29);
  });

  it('is slower where the circling stars pass, on any window', () => {
    for (const { distance } of SHAPES) {
      const zoom = (d: number) => {
        let t = 0;
        while (distance(goingIn(t, seconds).way) > d) t += DT;
        return speedAt((s) => goingIn(s, seconds), t);
      };
      // Far out, among them, and nearer than any.
      expect(zoom(0.2)).toBeLessThan(0.85 * zoom(1.5));
      expect(zoom(0.2)).toBeLessThan(zoom(0.06));
    }
  });

  it('leaves the line whole and in peace for a while', () => {
    const whole = LINE_BEFORE + seconds.there - waveMs(wordsOf({ of: CENTER, level: 1 })) / 1000;
    expect(whole).toBeGreaterThan(3.5);
    // It stands beside a ring that is nearly as large as it will be.
    for (const { distance } of SHAPES) expect(distance(1) / distance(goingIn(seconds.in - LINE_BEFORE, seconds).way)).toBeGreaterThan(0.75);
  });

  it('brings the whole galaxy back within five seconds of a tap', () => {
    for (let t = 0.5; t < seconds.in + seconds.there; t += 0.5) {
      const { time, at } = cutAt(t);
      for (const { far, distance } of SHAPES) expect(distance(at(Math.min(time, 4.8)).way)).toBeGreaterThan(0.85 * far);
    }
  });
});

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
    for (let t = 0.3; t <= seconds.in + seconds.there; t += 0.3) {
      const { time, at } = cutAt(t);
      expect(at(0)).toEqual(goingIn(t, seconds));
      expect(speedAt(at, 0)).toBeCloseTo(speedAt((s) => goingIn(s, seconds), t - DT), 2);
      expect(jolt(at, 0, time)).toBeLessThan(0.7);
      expect(at(time).way).toBeCloseTo(0, 9);
      expect(at(time).swing).toBeCloseTo(0, 9);
      expect(Math.abs(speedAt(at, time - DT))).toBeLessThan(0.01);
      // It may still come a little nearer before it turns, but never into the hole.
      for (let s = 0; s < time; s += DT) expect(at(s).way).toBeLessThan(1.02);
    }
  });
});

describe('the stars that pass', () => {
  /** On the way in past them, one moment after another. */
  const moments: Moment[] = Array.from({ length: 24 }, (_, i) => ({ counted: 0, distance: 0.5 * 0.9 ** i, lens: 2.5 }));
  const passing = (...stars: [x: number, y: number][]) => restless(moments, () => stars.map(([x, y]) => new Vector3(x, y, 0.1)), 16 / 9);
  const ALL_ROUND: [number, number][] = [[0.09, 0.06], [-0.09, 0.05], [0.08, -0.07], [-0.1, -0.06]];

  it('are calmest far from the eye, on all sides, and none in the middle', () => {
    const best = passing(...ALL_ROUND);
    expect(passing(...ALL_ROUND.map(([x, y]): [number, number] => [x / 3, y / 3]))).toBeGreaterThan(best);
    expect(passing(...ALL_ROUND.map(([x, y]): [number, number] => [Math.abs(x), y]))).toBeGreaterThan(best);
    expect(passing(...ALL_ROUND, [0.004, 0.003])).toBeGreaterThan(best + 0.5);
  });

  it('count as fast as they cross the window', () => {
    // Straight up from near the middle to the edge within one moment, and nothing elsewhere.
    const [a, b] = [0.4, 0.2].map((distance) => ({ counted: 0, distance, lens: 1 }));
    const rough = restless([a, b], ({ distance }) => [new Vector3(0, distance === 0.4 ? 0.08 : 5, 0)], 1);
    expect(rough).toBeCloseTo((0.5 - 0.1) / APART + 0.03 / 0.13 + 0.15 * 6, 5);
  });
});

describe('the stars that are still in the window before the hole', () => {
  it('are counted once each, and not those beside it or behind the eye', () => {
    const moments: Moment[] = [0, 1, 2].map((counted) => ({ counted, distance: 0.02, lens: 1.5 }));
    const stars = ({ counted }: Moment) => [[0.01, 0, -0.1], [0.3 - 0.13 * counted, 0, -0.1], [0.3, 0, -0.1], [0.001, 0, 0.03]].map((p) => new Vector3(...p));
    expect(stillThere(moments, stars, 1)).toBe(2);
    expect(stillThere(moments, stars, 9 / 16)).toBe(2);
    expect(stillThere(moments.slice(0, 2), stars, 1)).toBe(1);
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
