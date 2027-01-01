// The worker against a clock that jumps: what it counts, and what it tells the page.
// It runs here for real, with a stand-in for its global scope.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_OFFLINE_SEC } from '../../store/bootDecision';
import { BACKGROUND_SNAPSHOT_HZ, DEFAULT_CORE_HZ, DEFAULT_SNAPSHOT_HZ } from '../../workers/protocol';
import type { Action, EngineSnapshot, WorkerMessage } from '../../workers/protocol';
import { DEFAULT_PARAMS } from '../../engine/data';
import { inT6, MUCH6 } from './t6Arrivals';

const WORKER = '../../workers/engine.worker.ts';
let snapshots: EngineSnapshot[];
let jumped: Extract<WorkerMessage, { type: 'JUMPED' }>[];
let scope: { postMessage: (m: WorkerMessage) => void; onmessage: (ev: { data: Action }) => void };
const send = (data: Action) => scope.onmessage({ data });
const last = () => snapshots[snapshots.length - 1];
const told = () => snapshots.flatMap((s) => (s.offlineReturn ? [s.offlineReturn.elapsedSec] : []));
const look = (snapshotHz: number) => send({ type: 'SET_TICK_HZ', coreHz: DEFAULT_CORE_HZ, snapshotHz });
// Nothing of the page runs in the meantime, timers included.
const freeze = (sec: number) => vi.setSystemTime(Date.now() + sec * 1000);

beforeEach(async () => {
  vi.useFakeTimers({ now: 1_800_000_000_000 });
  vi.resetModules();
  snapshots = [];
  jumped = [];
  const postMessage = (m: WorkerMessage) => {
    if (m.type === 'SNAPSHOT') snapshots.push(m.snapshot);
    if (m.type === 'JUMPED') jumped.push(m);
  };
  scope = { postMessage, onmessage: () => {} };
  vi.stubGlobal('self', scope);
  await import(/* @vite-ignore */ WORKER);
  send({ type: 'INIT', state: null, params: DEFAULT_PARAMS, offlineSec: 0 });
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('a device clock put right by years counts as the longest time away, once', () => {
  freeze(5 * 365 * 86400);
  vi.advanceTimersByTime(10_000);
  expect(last().tickCount).toBeGreaterThanOrEqual(MAX_OFFLINE_SEC);
  expect(last().tickCount).toBeLessThanOrEqual(MAX_OFFLINE_SEC + 10);
});

it('a page that was hidden hears on return how long it was, frozen or not', () => {
  look(BACKGROUND_SNAPSHOT_HZ);
  vi.advanceTimersByTime(66_000);
  freeze(3600);
  vi.advanceTimersByTime(20_000);
  expect(told()).toEqual([]);
  look(DEFAULT_SNAPSHOT_HZ);
  vi.advanceTimersByTime(1000);
  expect(told()).toEqual([3686]);
});

it('a page frozen in full view hears it too', () => {
  freeze(3600);
  vi.advanceTimersByTime(1000);
  expect(told()).toHaveLength(1);
  expect(told()[0]).toBeGreaterThanOrEqual(3600);
});

describe('what only the hand gives', () => {
  beforeEach(() => {
    const state = inT6(MUCH6);
    state.levels['Local Group Coupling'] = 9;
    send({ type: 'INIT', state, params: DEFAULT_PARAMS, offlineSec: 0 });
  });
  /** How many of these taps got it: what they brought beyond their own mass. */
  const got = (tap: () => void) => {
    const { mass, mps, mpc, aps, hand, tickCount, tapsCounted } = last();
    tap();
    vi.advanceTimersByTime(250);
    const now = last();
    const byItself = (now.tickCount - tickCount) * (mps + aps * mpc), taps = now.tapsCounted - tapsCounted;
    return (now.mass - mass - byItself - taps * mpc) / hand;
  };
  const tapFor = (seconds: number, perSec: number) => () => {
    for (let i = 0; i < seconds * perSec; i++) {
      send({ type: 'CLICK' });
      vi.advanceTimersByTime(1000 / perSec);
    }
  };

  it('goes to one tap a second, however fast one taps', () => {
    expect(got(tapFor(10, 1))).toBeCloseTo(10, 3);
    vi.advanceTimersByTime(5000);
    for (const perSec of [2, 8, 40]) {
      const count = got(tapFor(10, perSec));
      expect(count).toBeGreaterThan(9.9);
      // And the one that was kept.
      expect(count).toBeLessThan(12.1);
      vi.advanceTimersByTime(5000);
    }
  });

  it('is not lost to a finger that is a little early or late', () => {
    // Around the engine's own second, so that two taps fall into one of them and none into the next.
    vi.advanceTimersByTime(500);
    expect(got(() => {
      for (let i = 0; i < 100; i++) {
        const late = 60 * Math.sin(i * i);
        vi.advanceTimersByTime(500 + late);
        send({ type: 'CLICK' });
        vi.advanceTimersByTime(500 - late);
      }
    })).toBeCloseTo(100, 3);
  });

  it('is kept for one second at most: after a long pause two quick taps get it, and no third', () => {
    vi.advanceTimersByTime(60_000);
    expect(got(() => { for (let i = 0; i < 5; i++) send({ type: 'CLICK' }); })).toBeCloseTo(2, 3);
  });

  it('is told to the page: for how many taps there is some', () => {
    vi.advanceTimersByTime(60_000);
    const told = () => { vi.advanceTimersByTime(250); return last().handFree; };
    expect(told()).toBe(2);
    send({ type: 'CLICK' });
    expect(told()).toBe(1);
    send({ type: 'CLICK' });
    expect(told()).toBe(0);
    vi.advanceTimersByTime(750);
    expect(told()).toBe(1);
  });

  it("counts the auto-clicker's taps as the hand's, also many at once when time runs fast", () => {
    send({ type: 'SET_TICK_HZ', coreHz: 60, snapshotHz: DEFAULT_SNAPSHOT_HZ });
    send({ type: 'CLICK' });
    vi.advanceTimersByTime(250);
    // Sixty taps a minute at 60 times the speed, sent every twentieth of a second.
    const count = got(() => { for (let i = 0; i < 40; i++) { vi.advanceTimersByTime(50); send({ type: 'CLICK', count: 3 }); } });
    expect(count).toBeGreaterThan(115);
    expect(count).toBeLessThanOrEqual(120.001);
  });
});

it('T5 goes on to T6, and T6 ends without a tier-up, whatever the dev panel says, until there is a T7', () => {
  const state = inT6(MUCH6, 5);
  state.consolidation = state.consolidationThreshold;
  send({ type: 'INIT', state, params: DEFAULT_PARAMS, offlineSec: 0 });
  expect(last().consolidationReady).toBe(true);
  send({ type: 'TIER_UP' });
  expect([last().currentTier, last().recentTierUp]).toEqual([6, { fromTier: 5, toTier: 6 }]);
  send({ type: 'BUY', upgrade: 'Local Group Coupling' });
  expect([last().currentTier, last().levels['Local Group Coupling']]).toEqual([6, 1]);

  const full = inT6(MUCH6, 6);
  full.consolidation = full.consolidationThreshold;
  for (const unfinishedToo of [false, true]) {
    send({ type: 'INIT', state: structuredClone(full), params: { ...DEFAULT_PARAMS, unfinishedToo }, offlineSec: 0 });
    send({ type: 'TIER_UP' });
    vi.advanceTimersByTime(250);
    expect([last().consolidationReady, last().currentTier]).toEqual([false, 6]);
  }
});

it('every dev jump is answered, paused or not, also one that changes nothing', () => {
  send({ type: 'PAUSE', paused: true });
  send({ type: 'SKIP_TO_TIER', tier: 1 });
  send({ type: 'SKIP_TO_TIER', tier: 99 });
  expect(jumped.map((j) => j.skip)).toEqual([null, null]);
  const before = last();
  send({ type: 'TIME_SKIP', seconds: 3600, profileParams: { cpm: 0, allowPurchases: false } });
  expect(jumped[2].skip).toEqual({ seconds: 3600, massBefore: before.mass, massAfter: last().mass });
});

it('a jump to just before a tier-up goes through others without telling of one: that is no arrival, neither for the picture nor for the music', () => {
  send({ type: 'PLAY_UP_TO', tier: 2 });
  expect([jumped.length, last().currentTier, last().consolidationReady]).toEqual([1, 2, true]);
  expect(snapshots.filter((s) => s.recentTierUp)).toEqual([]);
}, 60_000);
