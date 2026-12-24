// The worker against a clock that jumps: what it counts, and what it tells the page.
// It runs here for real, with a stand-in for its global scope.

import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MAX_OFFLINE_SEC } from '../../store/bootDecision';
import { BACKGROUND_SNAPSHOT_HZ, DEFAULT_CORE_HZ, DEFAULT_SNAPSHOT_HZ } from '../../workers/protocol';
import type { Action, EngineSnapshot, WorkerMessage } from '../../workers/protocol';
import { DEFAULT_PARAMS } from '../../engine/data';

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

it('every dev jump is answered, paused or not, also one that changes nothing', () => {
  send({ type: 'PAUSE', paused: true });
  send({ type: 'SKIP_TO_TIER', tier: 1 });
  send({ type: 'SKIP_TO_TIER', tier: 99 });
  expect(jumped.map((j) => j.skip)).toEqual([null, null]);
  const before = last();
  send({ type: 'TIME_SKIP', seconds: 3600, profileParams: { cpm: 0, allowPurchases: false } });
  expect(jumped[2].skip).toEqual({ seconds: 3600, massBefore: before.mass, massAfter: last().mass });
});
