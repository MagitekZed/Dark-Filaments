// workers/engine.worker.ts — the live engine tick loop, impure shell (§4.4).
//
// The Worker holds the ONLY mutable engine state in the running game. It is
// player-driven: BUY is handled directly here (via the pure applyBuy in
// engineCore.ts, validating affordability with core.cost) — strategy.decideAction
// is NOT on this live path. All state mutation goes through the PURE helpers in
// engineCore.ts; this shell owns only the timers + the postMessage channel.
//
// Cadence (§4.3):
//   - Core tick: 1 Hz by the wall clock. Every second is counted here and exactly
//     once, also when the browser slowed or froze the page (see catchUp).
//   - Snapshot post: ~4 Hz, coalesced — posted on a fixed interval while
//     unpaused, plus immediately on any discrete event.
//   - Discrete events (TRANSITION, PURCHASE_OK, PURCHASE_REJECTED) post
//     IMMEDIATELY, out of snapshot cadence (§4.3 / §12.8).
//   - Saves: on REQUEST_SAVE, and unasked after every purchase and tier-up, so
//     that no way of closing the game can lose one.
//
// Boundary-second discipline (§4.3 / §12.1): INIT runs the PURE prepareReInit
// helper to accrue the offline window, then starts the next second from `now` —
// the boundary second is never double-counted. prepareReInit lives in
// engineCore.ts and is unit-tested directly (Workers do not exist in Node).

import { serializeState } from '../engine/save';
import { DEFAULT_PARAMS } from '../engine/data';
import type { Action, EngineState, Params, Upgrade } from '../engine/types';
import { MAX_OFFLINE_SEC } from '../store/bootDecision';
import {
  type WorkerMessage,
  BACKGROUND_SNAPSHOT_HZ,
  DEFAULT_CORE_HZ,
  DEFAULT_SNAPSHOT_HZ,
} from './protocol';
import {
  freshEngineState,
  activeUpgradesFor,
  applyTick,
  applyAutoStep,
  applyClick,
  applyBuy,
  applyTierUp,
  applyTimeSkip,
  lastOpenTier,
  playToTier,
  finishTier,
  playUpTo,
  deriveSnapshot,
  prepareReInit,
  mergeParams,
} from './engineCore';

// `self` typed for a module worker. In a real Worker this is the
// DedicatedWorkerGlobalScope; the module is never imported in Node (only
// engineCore.ts's pure helpers are), so this is always a real Worker context.
const ctx = self as unknown as DedicatedWorkerGlobalScope;

type Standing = Pick<EngineState, 'tickCount' | 'mass'>;

interface Runtime {
  state: EngineState;
  params: Params;
  activeUpgrades: Upgrade[];
  paused: boolean;
  seq: number;
  // Taps received since the worker started. Survives INIT: the client's own count does.
  tapsCounted: number;
  // Seconds in which nobody has got yet what only the hand gives. That goes to one tap a second.
  // One such second is kept for a later tap: a finger is no clock, and with two taps in one second
  // and none in the next it would lose a share. A finger sends each tap by itself; the dev's
  // auto-clicker sends several seconds' at once when time runs fast, and as many of them get it.
  unused: number;
  // One-shot snapshot riders, cleared after the next snapshot post.
  recentPurchase: { name: string; tier: number; level: number } | null;
  recentTierUp: { fromTier: number; toTier: number } | null;
  offlineReturn: { elapsedSec: number; massGained: number } | null;
  // How the universe stood when the page was hidden; null while it is in view.
  leftAt: Standing | null;
  // When the next core tick is due (wall clock, ms); advanced by exactly
  // coreIntervalMs per applied tick so drift does not accumulate.
  nextTickAt: number;
  coreIntervalMs: number;
  snapshotIntervalMs: number;
  coreHandle: ReturnType<typeof setInterval> | null;
  snapshotHandle: ReturnType<typeof setInterval> | null;
  initialized: boolean;
}

const rt: Runtime = {
  state: freshEngineState(),
  params: Object.assign({}, DEFAULT_PARAMS),
  activeUpgrades: activeUpgradesFor(1),
  paused: false,
  seq: 0,
  tapsCounted: 0,
  unused: 1,
  recentPurchase: null,
  recentTierUp: null,
  offlineReturn: null,
  leftAt: null,
  nextTickAt: 0,
  coreIntervalMs: 1000 / DEFAULT_CORE_HZ,
  snapshotIntervalMs: 1000 / DEFAULT_SNAPSHOT_HZ,
  coreHandle: null,
  snapshotHandle: null,
  initialized: false,
};

function post(msg: WorkerMessage): void {
  ctx.postMessage(msg);
}

function postSnapshot(): void {
  rt.seq += 1;
  const snap = deriveSnapshot(
    rt.state, rt.activeUpgrades, rt.params, rt.seq, rt.paused,
    rt.recentPurchase, rt.recentTierUp, rt.offlineReturn, rt.tapsCounted, Math.min(2, rt.unused),
  );
  post({ type: 'SNAPSHOT', snapshot: snap });
  // Clear one-shot riders once they have ridden out on a snapshot.
  rt.recentPurchase = null;
  rt.recentTierUp = null;
  rt.offlineReturn = null;
}

function postSave(): void {
  post({
    type: 'SAVE',
    payload: serializeState(rt.state, { appBuild: 'scaffold-v0.1', lastTier: rt.state.currentTier }),
  });
}

function announcePurchase(name: string, level: number): void {
  rt.recentPurchase = { name, tier: rt.state.currentTier, level };
  post({ type: 'PURCHASE_OK', upgrade: name, level });
  postSnapshot();
  postSave();
}

function announceTierUp(fromTier: number, toTier: number): void {
  rt.activeUpgrades = activeUpgradesFor(toTier);
  rt.recentTierUp = { fromTier, toTier };
  post({ type: 'TRANSITION', fromTier, toTier });
  postSnapshot();
  postSave();
}

// Put a universe the dev tools have played elsewhere in place of the live one.
function adopt(state: EngineState): void {
  rt.state = state;
  rt.activeUpgrades = activeUpgradesFor(state.currentTier);
  rt.nextTickAt = Date.now() + rt.coreIntervalMs;
}

// tellAway — the page learns what has passed since then, for the quiet line on return.
function tellAway(since: Standing): void {
  rt.offlineReturn = {
    elapsedSec: rt.state.tickCount - since.tickCount,
    massGained: rt.state.mass - since.mass,
  };
}

// catchUp — brings the universe up to the present: every tick due since the last call,
// counted once. More of them than MAX_LIVE_TICKS means the browser froze the page (a
// phone in a pocket). Nobody was playing, so that time passes in one step, as time away,
// and within the same limit.
const MAX_LIVE_TICKS = 60;

function catchUp(): void {
  if (rt.paused || !rt.initialized) return;
  const now = Date.now();
  // The device's clock was set back: the next second starts from here.
  rt.nextTickAt = Math.min(rt.nextTickAt, now + rt.coreIntervalMs);
  const due = Math.floor((now - rt.nextTickAt) / rt.coreIntervalMs) + 1;
  rt.nextTickAt += due * rt.coreIntervalMs;
  rt.unused += due;
  if (due > MAX_LIVE_TICKS) {
    const { tickCount, mass } = rt.state;
    applyTick(rt.state, rt.activeUpgrades, rt.params, Math.min(due, MAX_OFFLINE_SEC));
    if (!rt.leftAt) tellAway({ tickCount, mass });
    return;
  }
  for (let i = 0; i < due; i++) {
    applyTick(rt.state, rt.activeUpgrades, rt.params);
    // Live auto-buy ("self-play"): one strategy decision per applied tick. At 1×
    // that is one decision/second; combined with Live speed it plays itself fast.
    // What it does is announced exactly as if the player had done it.
    if (rt.params.autoBuyOn) {
      const step = applyAutoStep(rt.state, rt.activeUpgrades, rt.params);
      if (step.transitioned && step.fromTier != null && step.toTier != null) {
        announceTierUp(step.fromTier, step.toTier);
      } else if (step.bought) {
        announcePurchase(step.bought.name, step.bought.level);
      }
    }
  }
}

function startTimers(): void {
  stopTimers();
  // Runs faster than 1 Hz so a tick lands close to its second; catchUp decides
  // when a whole second has passed.
  rt.coreHandle = setInterval(catchUp, Math.min(rt.coreIntervalMs, 250));
  rt.snapshotHandle = setInterval(() => {
    if (!rt.initialized || rt.paused) return;
    postSnapshot();
  }, rt.snapshotIntervalMs);
}

function stopTimers(): void {
  if (rt.coreHandle != null) { clearInterval(rt.coreHandle); rt.coreHandle = null; }
  if (rt.snapshotHandle != null) { clearInterval(rt.snapshotHandle); rt.snapshotHandle = null; }
}

function handleAction(action: Action): void {
  switch (action.type) {
    case 'INIT': {
      // Boundary-second discipline (§4.3 / §12.1): accrue the offline window via
      // the PURE prepareReInit helper, then start the next second from here.
      const prepared = prepareReInit(action.state, action.offlineSec);
      rt.state = prepared.state;
      rt.params = mergeParams(DEFAULT_PARAMS, action.params || {});
      rt.activeUpgrades = activeUpgradesFor(rt.state.currentTier);
      rt.coreIntervalMs = 1000 / DEFAULT_CORE_HZ;
      rt.snapshotIntervalMs = 1000 / DEFAULT_SNAPSHOT_HZ;
      rt.nextTickAt = Date.now() + rt.coreIntervalMs;
      rt.offlineReturn = prepared.offlineReturn;
      rt.leftAt = null;
      rt.paused = false;
      rt.initialized = true;
      startTimers();
      // Immediate snapshot so the UI hydrates on boot without waiting for the
      // first interval (and so offlineReturn surfaces at once).
      postSnapshot();
      break;
    }
    case 'BUY': {
      const outcome = applyBuy(rt.state, rt.activeUpgrades, action.upgrade);
      if (outcome.ok) {
        announcePurchase(outcome.upgrade, outcome.level);
      } else {
        post({ type: 'PURCHASE_REJECTED', upgrade: outcome.upgrade, reason: outcome.reason });
      }
      break;
    }
    case 'CLICK': {
      const count = action.count != null && action.count > 0 ? action.count : 1;
      const handTaps = Math.min(count, rt.unused);
      applyClick(rt.state, rt.activeUpgrades, rt.params, count, handTaps);
      rt.unused = Math.min(1, rt.unused - handTaps);
      rt.tapsCounted += count;
      // No immediate snapshot — clicks are reflected optimistically on the main
      // thread; the next ~4 Hz snapshot reconciles. Posting per-click would
      // flood the channel during fast tapping.
      break;
    }
    case 'SET_PARAMS': {
      rt.params = mergeParams(rt.params, action.patch || {});
      postSnapshot();
      break;
    }
    case 'TIER_UP': {
      const out = applyTierUp(rt.state, lastOpenTier(rt.params));
      if (out.ok) announceTierUp(out.fromTier, out.toTier);
      // gate-closed / max-tier are silent no-ops; the UI gates the affordance.
      break;
    }
    case 'SKIP_TO_TIER': {
      const fromTier = rt.state.currentTier;
      const jump = playToTier(rt.state, action.tier);
      if (jump) adopt(jump.state);
      // One tier on from here is a tier-up and plays as one. Anything else is a cut.
      if (jump?.continued && action.tier === fromTier + 1) announceTierUp(fromTier, action.tier);
      else postSnapshot();
      post({ type: 'JUMPED', skip: null });
      break;
    }
    case 'FINISH_TIER': {
      const state = finishTier(rt.state);
      if (state) adopt(state);
      postSnapshot();
      post({ type: 'JUMPED', skip: null });
      break;
    }
    case 'PLAY_UP_TO': {
      const state = playUpTo(rt.state, action.tier, action.card);
      if (state) adopt(state);
      postSnapshot();
      post({ type: 'JUMPED', skip: null });
      break;
    }
    case 'TIME_SKIP': {
      // Dev fast-forward, with the dev's chosen profile params (allowPurchases per
      // a buyer profile, etc.).
      const { tickCount, mass } = rt.state;
      adopt(applyTimeSkip(rt.state, action.seconds, action.profileParams || {}, lastOpenTier(rt.params)).state);
      postSnapshot();
      post({
        type: 'JUMPED',
        skip: { seconds: rt.state.tickCount - tickCount, massBefore: mass, massAfter: rt.state.mass },
      });
      break;
    }
    case 'PAUSE': {
      rt.paused = !!action.paused;
      if (!rt.paused) {
        // The paused span is not time that passed.
        rt.nextTickAt = Date.now() + rt.coreIntervalMs;
      }
      postSnapshot();
      break;
    }
    case 'REQUEST_SAVE': {
      postSave();
      break;
    }
    case 'SET_TICK_HZ': {
      const coreHz = action.coreHz > 0 ? action.coreHz : DEFAULT_CORE_HZ;
      const snapHz = action.snapshotHz > 0 ? action.snapshotHz : DEFAULT_SNAPSHOT_HZ;
      rt.coreIntervalMs = 1000 / coreHz;
      rt.snapshotIntervalMs = 1000 / snapHz;
      // A second already under way is not started over.
      rt.nextTickAt = Math.min(rt.nextTickAt, Date.now() + rt.coreIntervalMs);
      if (snapHz === BACKGROUND_SNAPSHOT_HZ) {
        rt.leftAt = { tickCount: rt.state.tickCount, mass: rt.state.mass };
      } else if (rt.leftAt) {
        tellAway(rt.leftAt);
        rt.leftAt = null;
      }
      if (rt.initialized) startTimers();
      break;
    }
    default: {
      // Exhaustiveness guard — a new action type without a handler is a build
      // error here.
      const _exhaustive: never = action;
      void _exhaustive;
    }
  }
}

ctx.onmessage = (ev: MessageEvent<Action>) => {
  try {
    // Whatever is asked, it is asked of the present.
    catchUp();
    handleAction(ev.data);
  } catch (err) {
    post({ type: 'ERROR', message: err instanceof Error ? err.message : String(err) });
  }
};
