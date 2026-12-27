// The number that lives with the taps: that it is what really arrives, stands still while somebody taps
// evenly, and sinks softly. The first half is told the time, the second runs the real worker.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_PARAMS } from '../../engine/data';
import type { EngineSnapshot } from '../../engine';
import { byItself, selectRates, type GameStore } from '../../store';
import { HandMeter, type Heard } from '../../ui/handPace';
import { applyTick, activeUpgradesFor, deriveSnapshot } from '../../workers/engineCore';
import type { Action, WorkerMessage } from '../../workers/protocol';
import { inT6, LITTLE6, MUCH6 } from './t6Arrivals';

const LATELY = 3, WORKER = '../../workers/engine.worker.ts';
const at = (perSec: number, seconds: number, from = 0) => Array.from({ length: perSec * seconds }, (_, i) => from + i / perSec);

/** Taps a second as shown, a hundred times a second, where every tap is told at once and none is anything
 *  special. */
function shown(taps: number[], until: number, lately = LATELY) {
  const heard: Heard = { tapsSent: 0, snapshot: null, liveSpeed: 1 }, meter = new HandMeter(lately, heard);
  const all: number[] = [];
  let next = 0;
  for (let t = 0; t <= until; t += 0.01) {
    for (; next < taps.length && taps[next] <= t + 1e-9; next++) meter.hear({ ...heard, tapsSent: next + 1 }, taps[next]);
    all.push(meter.at(t).taps);
  }
  return { all, from: (a: number, b = until) => all.slice(Math.round(a * 100), Math.round(b * 100)), meter };
}

describe('how fast the hand taps', () => {
  it.each([1, 2, 3, 5, 10])('counted over %i seconds, one tap a second stands still from the first tap on', (lately) => {
    for (const pace of shown(at(1, 30), 30, lately).all) expect(pace).toBeCloseTo(1, 9);
  });

  it.each([0.5, 2, 5, 8])('is exact after so many seconds, and stands still: %d taps a second', (perSec) => {
    const { all, from } = shown(at(perSec, 30), 30);
    for (const pace of from(perSec < 1 ? 26 : LATELY + 0.01, 29)) expect(pace).toBeCloseTo(perSec, 9);
    if (perSec > 1) all.reduce((was, pace) => (expect(pace).toBeGreaterThanOrEqual(was), pace));
  });

  it.each([1, 5])('after the last of %i a second it waits for the next, then sinks without a step, and is gone', (perSec) => {
    const taps = at(perSec, 10), last = taps.at(-1)!, { from } = shown(taps, 30), overdue = last + 1.2 / perSec + 0.1;
    for (const pace of from(last, overdue - 0.01)) expect(pace).toBeCloseTo(perSec, 9);
    from(overdue, 30).reduce((was, pace) => {
      expect(pace).toBeLessThanOrEqual(was);
      expect(was - pace).toBeLessThan(0.01 * perSec);
      return pace;
    });
    expect(from(overdue + LATELY / 2)[0]).toBeLessThan(0.26 * perSec);
    expect(Math.max(...from(overdue + LATELY + 0.02))).toBe(0);
  });

  it('a tap never takes it down, however unevenly somebody taps', () => {
    const gaps = [0.3, 2.1, 0.2, 0.2, 1.4, 1, 2.9, 0.1, 3.3, 0.8, 0.9, 1.6, 7, 0.5];
    let t = 0;
    const taps = gaps.map((gap) => (t += gap)), heard: Heard = { tapsSent: 0, snapshot: null, liveSpeed: 1 }, meter = new HandMeter(LATELY, heard);
    taps.forEach((now, i) => {
      const before = meter.at(now).taps;
      meter.hear({ ...heard, tapsSent: i + 1 }, now);
      expect(meter.at(now).taps).toBeGreaterThanOrEqual(before);
      expect(meter.at(now).taps).toBeGreaterThan(0.3);
    });
  });

  it('stands still for a finger, which is no clock', () => {
    // Up to a twentieth of a second early or late.
    const { from } = shown(at(1, 60).map((t, i) => t + 0.05 * Math.sin(i * 7.3)), 60);
    expect(new Set(from(0.1, 59)).size).toBe(1);
  });

  it('says from when on it changes, and does not change before', () => {
    const taps = [0, 0.5, 1, 1.5], { meter } = shown(taps, 1.5);
    const wakes = meter.changes(1.6);
    expect(wakes).toBeGreaterThan(1.8);
    expect(meter.at(wakes - 1e-6)).toEqual(meter.at(1.6));
    expect(meter.changes(2.5)).toBe(2.5);
    expect(meter.changes(20)).toBe(Infinity);
  });
});

describe('beside what really arrives', () => {
  let last: EngineSnapshot;
  let scope: { postMessage: (m: WorkerMessage) => void; onmessage: (ev: { data: Action }) => void };
  let store: Heard, meter: HandMeter;
  const now = () => Date.now() / 1000;
  const start = async (state: ReturnType<typeof inT6>) => {
    vi.useFakeTimers({ now: 1_800_000_000_000 });
    vi.resetModules();
    scope = { postMessage: () => {}, onmessage: () => {} };
    scope.postMessage = (m) => {
      if (m.type !== 'SNAPSHOT') return;
      last = m.snapshot;
      store = { ...store, snapshot: last };
      meter?.hear(store, now());
    };
    vi.stubGlobal('self', scope);
    await import(/* @vite-ignore */ WORKER);
    scope.onmessage({ data: { type: 'INIT', state, params: DEFAULT_PARAMS, offlineSec: 0 } });
    vi.advanceTimersByTime(1000);
    store = { tapsSent: 0, snapshot: last, liveSpeed: 1 };
    meter = new HandMeter(LATELY, store);
  };
  const tap = (count = 1) => {
    store = { ...store, tapsSent: store.tapsSent + count };
    meter.hear(store, now());
    scope.onmessage({ data: { type: 'CLICK', count } });
  };
  /** The number at the top left. */
  const says = () => {
    const rates = selectRates(store as GameStore), { taps, first } = meter.at(now());
    return byItself(rates) + taps * rates.mpc + first * rates.hand;
  };
  const reached = (level: number, arrival = MUCH6) => {
    const state = inT6(arrival);
    state.levels['Local Group Coupling'] = level;
    return state;
  };
  beforeEach(() => { meter = undefined!; });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it.each([['little', LITTLE6], ['much', MUCH6]] as const)('nobody taps: what comes by itself, to the last digit (%s bought)', async (_, arrival) => {
    await start(reached(9, arrival));
    const { mass, tickCount } = last;
    vi.advanceTimersByTime(600_000);
    expect((last.mass - mass) / (last.tickCount - tickCount) / says()).toBeCloseTo(1, 9);
    // And for a day away.
    const away = reached(9, arrival), before = away.mass;
    applyTick(away, activeUpgradesFor(6), DEFAULT_PARAMS, 86_400);
    const told = deriveSnapshot(reached(9, arrival), activeUpgradesFor(6), DEFAULT_PARAMS, 0, false, null, null, null, 0);
    expect((away.mass - before) / 86_400 / byItself(selectRates({ snapshot: told } as GameStore))).toBeCloseTo(1, 9);
  });

  // With the engine's second at every place between two taps.
  it.each([1, 2, 5].flatMap((perSec) => [0, 130, 470, 740, 900].map((late) => [perSec, late])))(
    '%i taps a second, for one who has what makes the hand stronger, %i ms off the second', async (perSec, late) => {
      await start(reached(9));
      vi.advanceTimersByTime(4000 + late);
      const floor = says();
      tap();
      expect(says() / (floor + last.mpc + last.hand)).toBeCloseTo(1, 9); // at once
      const all: number[] = [];
      const second = () => {
        for (let i = 0; i < perSec; i++) {
          for (let ms = 0; ms < 1000 / perSec; ms += 50) { vi.advanceTimersByTime(50); all.push(says()); }
          tap();
        }
      };
      for (let s = 0; s < 6; s++) second();
      all.length = 0;
      const { mass, tickCount, tapsCounted } = last;
      for (let s = 0; s < 40; s++) second();
      vi.advanceTimersByTime(250);
      const came = (last.mass - mass) / (last.tickCount - tickCount);
      expect((last.tapsCounted - tapsCounted) / 40).toBeCloseTo(perSec, 0);
      for (const number of all) expect(number / all[0]).toBeCloseTo(1, 9);
      // The seconds at both ends of the forty are not whole ones.
      expect((all[0] - floor) / (came - floor)).toBeGreaterThan(0.95);
      expect((all[0] - floor) / (came - floor)).toBeLessThan(1.05);
      expect(Math.min(...all)).toBeGreaterThanOrEqual(floor);
    });

  it('at any speed of the dev panel, the auto-clicker brings as much a second', async () => {
    await start(reached(9));
    const floor = says(), one = last.mpc + last.hand;
    const play = (speed: number, ms: number) => {
      store = { ...store, liveSpeed: speed };
      meter.hear(store, now());
      scope.onmessage({ data: { type: 'SET_TICK_HZ', coreHz: speed, snapshotHz: 4 } });
      const all: number[] = [];
      for (let t = 0, due = 0; t < ms; t += 50) {
        vi.advanceTimersByTime(50);
        due += 0.05 * speed;
        if (due >= 1 - 1e-9) { tap(Math.floor(due + 1e-9)); due -= Math.floor(due + 1e-9); }
        all.push((says() - floor) / one);
      }
      return all;
    };
    play(1, 5000);
    for (const speed of [5, 1, 20, 60, 1]) {
      const all = play(speed, 6000);
      expect(Math.min(...all)).toBeGreaterThan(0.85);
      expect(Math.max(...all)).toBeLessThan(1.02);
    }
  });
});
