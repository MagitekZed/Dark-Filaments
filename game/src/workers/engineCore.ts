// workers/engineCore.ts — the PURE worker logic (scaffold §4.4 / §4.3).
//
// Everything the Worker does to the live engine state, factored out as pure
// functions with ZERO Worker/DOM-global dependencies (no self, no postMessage,
// no setInterval, no MessageEvent). This is what makes the boundary-second
// handoff (prepareReInit) and the player-driven BUY/CLICK/TIER_UP/TICK paths
// unit-testable in Node/Vitest without spawning a real Worker (Workers do not
// exist in Node).
//
// engine.worker.ts is a thin impure shell over these helpers: it owns the
// timers + the postMessage channel and routes Actions through these functions.
//
// Player-driven: applyBuy validates affordability via core.cost (NOT strategy).
// strategy.decideAction is used by reconstructFromOfflineWindow, the harnesses and
// the dev tools (applyAutoStep, playToTier) — never for a player.

import * as core from '../engine/core';
import * as runner from '../engine/runner';
import * as strategy from '../engine/strategy';
import { reconstructFromOfflineWindow } from '../engine/offline';
import { UPGRADES, DEFAULT_PARAMS, LAST_FINISHED_TIER } from '../engine/data';
import { CAUSAL_CONNECTIONS_PLACEHOLDER } from './protocol';
import type {
  EngineState,
  EngineSnapshot,
  Params,
  ProfileParams,
  Upgrade,
  Carry,
} from '../engine/types';

export const CONSOLIDATION_EPS = 1e-9;

// Ten taps of 0.0012 add up to a hair under a cost of 0.012. Equal to the player is enough.
const canAfford = (mass: number, cost: number): boolean => mass >= cost * (1 - 1e-9);

// MAX_TIER from the upgrade tree: the highest implemented tier. Mirrors
// offline.ts's derivation. Auto-expands as new tiers' upgrades land.
export function maxTierFor(upgrades: Upgrade[]): number {
  return Math.max(...upgrades.map(u => (u.tier == null ? 1 : u.tier)));
}

// The last tier one can go on to. Whoever is in a later one already plays on there.
export function lastOpenTier({ unfinishedToo }: Params): number {
  return unfinishedToo ? maxTierFor(UPGRADES) : LAST_FINISHED_TIER;
}

// Consolidation threshold for a tier under the canonical engine formula
//   threshold_T_n = base × growth^(n-1)
// (Same formula runner.buildTierConfig + offline use.)
export function consolidationThresholdForTier(tier: number): number {
  const base = DEFAULT_PARAMS.consolidationThreshold;
  const growth = DEFAULT_PARAMS.consolidationGrowth;
  return base * Math.pow(growth, tier - 1);
}

// A fresh T1 EngineState (INIT state=null → new universe).
export function freshEngineState(now: number = Date.now()): EngineState {
  const levels: Record<string, number> = {};
  for (const u of UPGRADES) levels[u.name] = 0;
  return {
    mass: 0,
    consolidation: 0,
    currentTier: 1,
    levels,
    carry: { allMps: 1.0, allMpc: 1.0, allAps: 1.0, carryMps: 0, carryMpc: 0, carryAps: 0 },
    consolidationThreshold: consolidationThresholdForTier(1),
    consolidationHitMs: null,
    totalClicks: 0,
    sessionStart: now,
    totalPausedMs: 0,
    massGainedClicks: 0,
    massGainedPassive: 0,
    massGainedAuto: 0,
    tickCount: 0,
    tierSnapshots: [{
      tier: 1, startMs: 0, thresholdHitMs: null, endMs: null,
      levelsAtEnd: null, massAtEnd: null, consolidationHitMs: null,
    }],
  };
}

// Defensive deep-ish clone of an incoming EngineState so the Worker owns a
// private mutable copy (the caller's INIT payload is never mutated).
export function cloneEngineState(s: EngineState, now: number = Date.now()): EngineState {
  return {
    mass: s.mass || 0,
    consolidation: s.consolidation || 0,
    currentTier: s.currentTier || 1,
    levels: Object.assign({}, s.levels || {}),
    carry: Object.assign(
      { allMps: 1.0, allMpc: 1.0, allAps: 1.0, carryMps: 0, carryMpc: 0, carryAps: 0 },
      s.carry || {},
    ) as Carry,
    consolidationThreshold: s.consolidationThreshold || consolidationThresholdForTier(s.currentTier || 1),
    consolidationHitMs: s.consolidationHitMs == null ? null : s.consolidationHitMs,
    totalClicks: s.totalClicks || 0,
    sessionStart: s.sessionStart || now,
    totalPausedMs: s.totalPausedMs || 0,
    massGainedClicks: s.massGainedClicks || 0,
    massGainedPassive: s.massGainedPassive || 0,
    massGainedAuto: s.massGainedAuto || 0,
    tickCount: s.tickCount || 0,
    tierSnapshots: (s.tierSnapshots || []).map(snap => Object.assign(
      {}, snap,
      { levelsAtEnd: snap && snap.levelsAtEnd ? Object.assign({}, snap.levelsAtEnd) : null },
    )),
  };
}

// What every tier below `tier` hands on: the RAW Σ self·syn floors and the cumulative
// all-mult products, composed from the full levels map (Option C "no frozen floors").
// The live loop re-multiplies the floors by the live all-mult every tick via
// core.computeRates, so later-tier multipliers amplify earlier contributions exactly as
// the load-bearing carry rule demands.
function carryInto(tier: number, s: EngineState): Carry {
  const { carry, carryMps, carryMpc, carryAps } = runner.composeCarryChain(
    { mass: s.mass, levels: s.levels },
    tier, UPGRADES, { baseMpc: DEFAULT_PARAMS.baseMpc }, core,
  );
  return { ...carry, carryMps, carryMpc, carryAps };
}

// A save can be older than an upgrade's limit. Levels past it cannot be owned, so they
// go, and with them what they had added to the carry. Mutates s.
function cutToLimits(s: EngineState): EngineState {
  const over = UPGRADES.filter((u) => (s.levels[u.name] || 0) > u.maxLevels);
  for (const u of over) s.levels[u.name] = u.maxLevels;
  if (over.some((u) => (u.tier ?? 1) < s.currentTier)) s.carry = carryInto(s.currentTier, s);
  return s;
}

export interface PrepareReInitResult {
  state: EngineState;
  offlineReturn: { elapsedSec: number; massGained: number } | null;
}

// prepareReInit — PURE re-INIT / offline-handoff helper (§4.3 / §12.1). Every stored
// universe comes in through here.
//
// Given an incoming saved state and an offline-window length in seconds, accrue
// the window in one step and return the post-window state plus a welcome-back
// summary. Boundary-second discipline: the window is the integer-second floor of
// the gap, and the Worker starts its next second AFTER this returns, so the
// boundary second is counted exactly once across the offline→live handoff (the
// highest-attention gotcha, §12.1).
//
//   state=null       → fresh universe; no accrual; offlineReturn=null.
//   offlineSec <= 0  → clone-through; no accrual; offlineReturn=null.
//   offlineSec  > 0  → offlineReturn carries elapsed seconds + mass gained for
//                      the dignified welcome-back surface (load-bearing return rule).
//
// validate_offline.test.ts exercises this directly: a continuous 600 s window
// must equal the same window split into two re-INIT segments within the ≤0.1%
// drift tolerance — the dedicated handoff parity assertion.
export function prepareReInit(
  state: EngineState | null,
  offlineSec: number,
  now: number = Date.now(),
): PrepareReInitResult {
  if (state == null) {
    return { state: freshEngineState(now), offlineReturn: null };
  }
  const cloned = cutToLimits(cloneEngineState(state, now));
  const sec = Math.floor(offlineSec);
  if (!Number.isFinite(sec) || sec <= 0) {
    return { state: cloned, offlineReturn: null };
  }
  const massBefore = cloned.mass;
  applyTick(cloned, activeUpgradesFor(cloned.currentTier), DEFAULT_PARAMS, sec);
  return {
    state: cloned,
    offlineReturn: { elapsedSec: sec, massGained: cloned.mass - massBefore },
  };
}

// Derive the active-tier upgrade slice (re-resolved on tier-up).
export function activeUpgradesFor(tier: number): Upgrade[] {
  return runner.upgradesForTier(UPGRADES, tier);
}

// Build the carry object core.computeRates expects from an EngineState.
function carryForCompute(s: EngineState) {
  return {
    allMps: s.carry.allMps, allMpc: s.carry.allMpc, allAps: s.carry.allAps,
    carryMps: s.carry.carryMps, carryMpc: s.carry.carryMpc, carryAps: s.carry.carryAps,
  };
}

// computeLiveRates — composed rates for the current state, using the full
// UPGRADES list as the synergy-provider list so cross-tier synergies resolve.
export function computeLiveRates(
  s: EngineState,
  activeUpgrades: Upgrade[],
  params: Params,
): core.Rates {
  return core.computeRates(
    s as core.RateState,
    activeUpgrades,
    carryForCompute(s),
    { baseMpc: params.baseMpc },
    UPGRADES,
  );
}

// applyTick — PURE passive accrual. Mirrors the prototype playtest tick():
//   mass += mps (passive) + aps × mpc (auto)
// Click income is NOT accrued here — clicks arrive as discrete CLICK actions,
// the dev auto-clicker's included. Only a purchase changes the rates, so any stretch
// without one, a month as well as a second, is a single step. Mutates `s`.
export function applyTick(
  s: EngineState,
  activeUpgrades: Upgrade[],
  params: Params,
  seconds = 1,
): EngineState {
  const rates = computeLiveRates(s, activeUpgrades, params);
  const passInc = rates.mps * seconds;
  const autoInc = rates.aps * rates.mpc * seconds;
  s.mass += passInc + autoInc;
  s.massGainedPassive += passInc;
  s.massGainedAuto += autoInc;
  s.tickCount += seconds;
  return s;
}

// applyClick — PURE tap-income accrual. One tap == one mpc of mass (mirrors the
// prototype pull(): state.mass += computeMpc()). count batches taps; `handTaps` of them
// also get what only the hand gives, one a second. Mutates s.
export function applyClick(
  s: EngineState,
  activeUpgrades: Upgrade[],
  params: Params,
  count: number,
  handTaps = Math.min(count, 1),
): EngineState {
  const rates = computeLiveRates(s, activeUpgrades, params);
  const inc = rates.mpc * count + rates.hand * handTaps;
  s.mass += inc;
  s.massGainedClicks += inc;
  s.totalClicks += count;
  return s;
}

export type BuyOutcome =
  | { ok: true; upgrade: string; level: number }
  | { ok: false; upgrade: string; reason: 'unaffordable' | 'maxed' | 'unknown' | 'waits' };

// applyBuy — PURE player-driven purchase. Validates affordability authoritatively
// via core.cost (NOT strategy). On success: decrement mass, increment level,
// add consolidation. Mutates s. Returns the outcome the worker relays as
// PURCHASE_OK / PURCHASE_REJECTED.
export function applyBuy(
  s: EngineState,
  activeUpgrades: Upgrade[],
  upgradeName: string,
): BuyOutcome {
  const u = activeUpgrades.find(x => x.name === upgradeName);
  if (!u) return { ok: false, upgrade: upgradeName, reason: 'unknown' };
  if (!core.isOpen(u, s.levels, activeUpgrades)) return { ok: false, upgrade: upgradeName, reason: 'waits' };
  const level = s.levels[u.name] || 0;
  const c = core.cost(u, level);
  if (c == null) return { ok: false, upgrade: upgradeName, reason: 'maxed' };
  if (!canAfford(s.mass, c)) return { ok: false, upgrade: upgradeName, reason: 'unaffordable' };
  s.mass = Math.max(0, s.mass - c);
  s.levels[u.name] = level + 1;
  s.consolidation += u.consolidation;
  const snap = s.tierSnapshots[s.currentTier - 1];
  if (snap && snap.consolidationHitMs == null
      && s.consolidation + CONSOLIDATION_EPS >= s.consolidationThreshold) {
    const hitMs = s.tickCount * 1000;
    snap.consolidationHitMs = hitMs;
    if (s.consolidationHitMs == null) s.consolidationHitMs = hitMs;
  }
  return { ok: true, upgrade: u.name, level: s.levels[u.name] };
}

export type TierUpOutcome =
  | { ok: true; fromTier: number; toTier: number }
  | { ok: false; reason: 'gate-closed' | 'max-tier' };

// applyTierUp — PURE consolidation-gate commit. Recomposes carry across ALL
// prior tiers (carryInto), advances the tier, resets
// consolidation, opens a new tier snapshot. Goes no further than `maxTier`. Mutates s.
export function applyTierUp(s: EngineState, maxTier = maxTierFor(UPGRADES)): TierUpOutcome {
  if (s.consolidation + CONSOLIDATION_EPS < s.consolidationThreshold) {
    return { ok: false, reason: 'gate-closed' };
  }
  if (s.currentTier >= maxTier) {
    return { ok: false, reason: 'max-tier' };
  }
  const fromTier = s.currentTier;
  const toTier = fromTier + 1;
  const oldSnap = s.tierSnapshots[fromTier - 1];
  if (oldSnap) {
    oldSnap.endMs = s.tickCount * 1000;
    oldSnap.massAtEnd = s.mass;
    oldSnap.levelsAtEnd = Object.assign({}, s.levels);
  }
  s.carry = carryInto(toTier, s);
  s.currentTier = toTier;
  s.consolidationThreshold = consolidationThresholdForTier(toTier);
  s.consolidation = 0;
  s.tierSnapshots.push({
    tier: toTier, startMs: s.tickCount * 1000, thresholdHitMs: null,
    endMs: null, levelsAtEnd: null, massAtEnd: null, consolidationHitMs: null,
  });
  return { ok: true, fromTier, toTier };
}

export interface TimeSkipResult {
  state: EngineState;
  /** Tier-ups inside the window, counted in seconds from its start. */
  tierUps: Array<{ atSec: number; finished: number }>;
  /** What was bought, counted the same way. */
  bought: Array<{ atSec: number; name: string }>;
}

// applyTimeSkip — PURE dev fast-forward. Every second asked for passes.
//
// With purchases it goes through the calibration's own play (reconstructFromOfflineWindow),
// which plays at most a month at a time and stops at the last tier's open gate. That
// code stamps tiers reached inside a window in seconds from the window's own start;
// here they are put on the universe's clock, so "time in this tier" stays right.
// Once there is nothing left to buy the rest is waiting, as all of it is without
// purchases. It goes no further than `maxTier`.
export function applyTimeSkip(
  s: EngineState,
  seconds: number,
  profileParams: ProfileParams,
  maxTier = maxTierFor(UPGRADES),
): TimeSkipResult {
  const upgrades = UPGRADES.filter((u) => u.tier <= Math.max(maxTier, s.currentTier));
  const end = s.tickCount + Math.floor(seconds);
  const tierUps: TimeSkipResult['tierUps'] = [];
  const bought: TimeSkipResult['bought'] = [];
  let state = s;
  let buying = !!profileParams.allowPurchases;
  while (buying && state.tickCount < end) {
    const from = state;
    const r = reconstructFromOfflineWindow(from, end - from.tickCount, { ...profileParams, upgrades });
    state = r.newState as EngineState;
    const startMs = from.tickCount * 1000;
    state.tierSnapshots.forEach((snap, i) => {
      const before = from.tierSnapshots[i];
      if (!before && typeof snap.startMs === 'number') snap.startMs += startMs;
      if (before?.endMs == null && typeof snap.endMs === 'number') snap.endMs += startMs;
    });
    for (const m of r.milestones) {
      if (m.kind !== 'tier-up') continue;
      // At the last tier the engine reports the tier itself, not a next one.
      const finished = m.name === 'max-tier-reached' ? m.tier : m.tier - 1;
      tierUps.push({ atSec: from.tickCount - s.tickCount + m.tick, finished });
    }
    const buys = r.buyLog.filter((e) => e.action === 'buy');
    for (const { tick, upgrade } of buys) bought.push({ atSec: from.tickCount - s.tickCount + tick, name: upgrade });
    buying = buys.length > 0 && r.endReason !== 'max-tier-reached';
  }
  if (state.tickCount < end) state = wait(state, end - state.tickCount, profileParams);
  return { state, tierUps, bought };
}

// Time in which nothing is bought: the rates stay as they are, so it is one step,
// however long. The player taps as often as in the calibration's own play.
function wait(s: EngineState, seconds: number, { cpm = 0, engagement = 1 }: ProfileParams): EngineState {
  const state = cloneEngineState(s);
  const active = activeUpgradesFor(state.currentTier);
  const taps = (cpm / 60) * engagement * DEFAULT_PARAMS.perTierEngagement[state.currentTier] * seconds;
  applyTick(state, active, DEFAULT_PARAMS, seconds);
  applyClick(state, active, DEFAULT_PARAMS, taps, Math.min(taps, seconds));
  return state;
}

// The player the dev jumps play as: one tap a second while playing, buys everything.
const JUMP_PLAYER: ProfileParams = { cpm: 60, allowPurchases: true, mode: 'completion', saveVpcThreshold: 1.5 };
const JUMP_WINDOW_SEC = 6 * 3600;

// Whether one more day of waiting is enough for anything. In T5 saving for one thing can
// take more than half a day, so a window without a purchase does not mean stuck.
function buysWithinADay(s: EngineState): boolean {
  const { mass, levels } = wait(s, 86400, JUMP_PLAYER);
  return activeUpgradesFor(s.currentTier).some((u) => core.isOpen(u, levels, UPGRADES) && canAfford(mass, core.cost(u, levels[u.name] || 0) ?? Infinity));
}

// playThrough — PURE. Plays on from `s` until every upgrade of `tier` is bought and
// its gate is open, then stops there, or steps through the gate if `leave`. With `card`
// it stops in the second before that is bought. null when that universe cannot get
// there: nothing it can afford in a whole window and a day more.
function playThrough(s: EngineState, tier: number, leave: boolean, card?: string): EngineState | null {
  let at = s;
  for (;;) {
    const window = applyTimeSkip(at, JUMP_WINDOW_SEC, JUMP_PLAYER);
    const done = card ? window.bought.find((b) => b.name === card) : window.tierUps.find((t) => t.finished === tier);
    // The same seconds always play the same way, so replaying just enough of the
    // window lands exactly on the moment.
    if (done) return applyTimeSkip(at, done.atSec - (leave ? 0 : 1), JUMP_PLAYER).state;
    if (!window.bought.length && !buysWithinADay(window.state)) return null;
    at = window.state;
  }
}

// playToTier — PURE dev jump. Arrives in `tier` the way a player would, with the mass
// and upgrades to go on from there. Plays on from `s` when it can; a tier already
// reached (or a universe that is stuck) is played again from the beginning.
export function playToTier(
  s: EngineState,
  tier: number,
): { state: EngineState; continued: boolean } | null {
  if (tier < 1 || tier > maxTierFor(UPGRADES)) return null;
  const onward = tier > s.currentTier ? playThrough(s, tier - 1, true) : null;
  if (onward) return { state: onward, continued: true };
  const fresh = freshEngineState();
  const state = tier === 1 ? fresh : playThrough(fresh, tier - 1, true);
  return state && { state, continued: false };
}

// finishTier — PURE dev jump to the end of the current tier: everything bought, gate
// open, the tier-up still to be made.
export function finishTier(s: EngineState): EngineState | null {
  const onward = playThrough(s, s.currentTier, false);
  if (onward) return onward;
  const again = playToTier(s, s.currentTier);
  return again && playThrough(again.state, s.currentTier, false);
}

// playUpTo — PURE dev jump to just before something the player then does by hand: the
// tier-up out of `tier`, or buying `card` in it, which a second later can be afforded.
// Goes on from `s` if that lies ahead of it, or else begins a new universe.
export function playUpTo(s: EngineState, tier: number, card?: string): EngineState | null {
  const ahead = s.currentTier === tier && !(card && s.levels[card] > 0), there = ahead ? s : playToTier(s, tier)?.state;
  if (!there) return null;
  if (!card) return finishTier(there);
  const fresh = () => playToTier(there, tier); // That universe is stuck.
  return playThrough(there, tier, false, card) ?? playThrough(fresh()!.state, tier, false, card);
}

export interface AutoStepResult {
  transitioned: boolean;
  fromTier?: number;
  toTier?: number;
  bought?: { name: string; level: number };
}

// applyAutoStep — PURE one strategy decision applied to the LIVE state (dev
// "self-play"). Runs strategy.decideAction (the SAME strategy the offline /
// fast-forward auto-buy uses) and applies the chosen action via the same pure
// helpers a player path uses (applyBuy / applyTierUp), so live auto-buy is
// byte-consistent with manual play — realistic, just hands-free. One decision
// per call (the worker calls it once per applied tick); 'save'/'none' are no-ops.
// Click income is NOT added here (pair auto-buy with the auto-clicker). Mutates s.
export function applyAutoStep(
  s: EngineState,
  activeUpgrades: Upgrade[],
  params: Params,
): AutoStepResult {
  const mode = params.autoBuyMode === 'threshold' ? 'threshold' : 'completion';
  const saveVpcThreshold = typeof params.autoBuySaveVpc === 'number' ? params.autoBuySaveVpc : 1.5;
  // The strategy values click upgrades against an assumed click rate: the
  // auto-clicker's, when it is on.
  const cpm = params.autoclickerOn && params.autoCpm ? params.autoCpm : 0;
  const stratParams = {
    cpm,
    engagement: params.engagement,
    saveVpcThreshold,
    consolidationThreshold: s.consolidationThreshold,
    baseMpc: params.baseMpc,
    baseMps: 0.0,
    carry: { allMps: s.carry.allMps, allMpc: s.carry.allMpc, allAps: s.carry.allAps },
    carryMps: s.carry.carryMps,
    carryMpc: s.carry.carryMpc,
    carryAps: s.carry.carryAps,
    synergyProviders: UPGRADES,
    mode,
    longSaveTimeThresholdSec: 90,
    longSaveTolerance: 1.05,
  };
  const action = strategy.decideAction(s, stratParams, activeUpgrades);
  if (action.action === 'transition') {
    const out = applyTierUp(s, lastOpenTier(params));
    if (out.ok) return { transitioned: true, fromTier: out.fromTier, toTier: out.toTier };
    return { transitioned: false };
  }
  if (action.action === 'buy') {
    const out = applyBuy(s, activeUpgrades, action.upgrade);
    if (out.ok) return { transitioned: false, bought: { name: out.upgrade, level: out.level } };
  }
  return { transitioned: false };
}

// deriveSnapshot — PURE EngineState → EngineSnapshot projection (§4.2).
export function deriveSnapshot(
  s: EngineState,
  activeUpgrades: Upgrade[],
  params: Params,
  seq: number,
  paused: boolean,
  recentPurchase: { name: string; tier: number; level: number } | null,
  recentTierUp: { fromTier: number; toTier: number } | null,
  offlineReturn: { elapsedSec: number; massGained: number } | null,
  tapsCounted: number,
  handFree = 1,
): EngineSnapshot {
  const rates = computeLiveRates(s, activeUpgrades, params);
  const affordable: string[] = [];
  const open = activeUpgrades.filter((u) => core.isOpen(u, s.levels, activeUpgrades));
  for (const u of open) {
    const level = s.levels[u.name] || 0;
    const c = core.cost(u, level);
    if (c != null && canAfford(s.mass, c)) affordable.push(u.name);
  }
  // The current tier's start (sim seconds). tierSnapshots is index-aligned to
  // tier number (index = tier - 1); startMs is in sim-milliseconds (typed via the
  // element's index signature, so read defensively). Fallback 0 if absent.
  const startMsRaw = s.tierSnapshots[s.currentTier - 1]?.startMs;
  const tierStartSec = typeof startMsRaw === 'number' ? startMsRaw / 1000 : 0;
  return {
    seq,
    tapsCounted,
    mass: s.mass,
    mps: rates.mps,
    mpc: rates.mpc,
    aps: rates.aps,
    hand: rates.hand,
    handFree,
    open: open.map((u) => u.name),
    currentTier: s.currentTier,
    consolidation: s.consolidation,
    consolidationThreshold: s.consolidationThreshold,
    consolidationReady: s.currentTier < lastOpenTier(params) && s.consolidation + CONSOLIDATION_EPS >= s.consolidationThreshold,
    levels: Object.assign({}, s.levels),
    affordable,
    recentPurchase,
    recentTierUp,
    causalConnections: CAUSAL_CONNECTIONS_PLACEHOLDER,
    paused,
    tickCount: s.tickCount,
    tierStartSec,
    sessionStart: s.sessionStart,
    offlineReturn,
  };
}

// Merge a Partial<Params> patch over the live params (SET_PARAMS / TIME_SKIP).
export function mergeParams(base: Params, patch: Partial<Params>): Params {
  return Object.assign({}, base, patch);
}
