// dev/devActions.ts — typed dev-only Worker action senders (scaffold §3 / §10).
//
// A thin seam over engineClient's dev wrappers so the dev panel never reaches
// for the raw `send` API and the profile-param mapping for FastForward lives in
// one place. It is imported solely from dev/ components, so it stays out of the
// normal build with the rest of dev/ (App.tsx).
//
// The dev tools map onto Worker actions per the §10 dev-tooling table:
//   TierSkip       → SKIP_TO_TIER, FINISH_TIER
//   MomentsTool    → PLAY_UP_TO, or none (a new universe, as from Settings)
//   FastForward    → TIME_SKIP
//   ParamOverrides → SET_PARAMS
//   SnapshotInspector → none (reads the store)
//   SceneSwitcher  → none (devSlice.forcedTier / freeOrbit, local store state)
//
// TIME_SKIP is the patient-universe carve-out: it advances mass through the engine's
// own accrual, never an ad-hoc multiplier. Pure-idle (allowPurchases:false) accrues at
// current rates with no purchases; with-auto-buy (allowPurchases:true) runs
// strategy.decideAction with a buyer profile so the dev can fast-forward real tier
// progression.

import {
  sendSkipToTier,
  sendFinishTier,
  sendPlayUpTo,
  sendTimeSkip,
  sendSetParams,
  sendPause,
  sendSetTickHz,
} from '../workers/engineClient';
import { DEFAULT_CORE_HZ, DEFAULT_SNAPSHOT_HZ } from '../workers/protocol';
import { storeApi } from '../store';
import { LEAVES_MS } from '../store/openAgain';
import { newUniverse, presentSave, replaceUniverse, resetUniverse, universeAside } from '../store/persistence';
import { goSilent } from '../sound/start';
import { BUYER_PROFILES, type BuyerProfile } from '../engine/profiles';
import type { Params } from '../engine';
// ProfileParams is in engine/types but not in the public barrel (the barrel is
// the Worker/harness surface). The dev layer imports it directly — the barrel
// restriction guards engine purity (engine importing outward), not consumers.
import type { ProfileParams } from '../engine/types';
import { putRight } from '../scene/moves/owed';

export type { BuyerProfile };
export { BUYER_PROFILES };

// Duration presets for FastForward (label → seconds).
export const TIME_SKIP_PRESETS: ReadonlyArray<{ label: string; seconds: number }> = [
  { label: '1 hour', seconds: 3600 },
  { label: '6 hours', seconds: 6 * 3600 },
  { label: '1 day', seconds: 24 * 3600 },
  { label: '1 week', seconds: 7 * 24 * 3600 },
];

// ── TierSkip ────────────────────────────────────────────────────────────
//
// Both play the real game through in one go (engineCore.playToTier / finishTier), so
// what you arrive with is what a player would have.
export function devSkipToTier(tier: number): void {
  storeApi.getState().startJump('jump');
  storeApi.getState().setNarrator(); // what waits to be said belongs to where we were
  sendSkipToTier(tier);
}

export function devFinishTier(): void {
  storeApi.getState().startJump('jump');
  putRight(); // what is bought in one go, T6 shows without the way there
  sendFinishTier();
}

/** To just before the tier-up out of this tier, or before this card in it can be bought (engineCore.playUpTo). */
export function devPlayUpTo(tier: number, card?: string): void {
  storeApi.getState().startJump('jump');
  storeApi.getState().setNarrator(); // as above, and the view of T6 rests where the universe is
  sendPlayUpTo(tier, card);
}

/** To just before the first touch of a universe: the page opens again on the title, as after Start over in Settings, where this
 *  universe can be brought back. Restart leaves the page as it is, and the sound has heard a touch already. Whoever listens more than once
 *  leaves a small universe behind each time: one that is still in T1 does not take the place of the one put aside before. What is not
 *  'done' has changed nothing (persistence.ts). */
export async function devToFirstTouch(): Promise<ReturnType<typeof replaceUniverse>> {
  const { game } = await presentSave(); // As Settings do: or else up to ten seconds would be missing from it.
  const outcome = replaceUniverse(newUniverse(), game.currentTier > 1 || !universeAside());
  if (outcome === 'done') {
    goSilent(LEAVES_MS / 1000);
    window.setTimeout(() => window.location.reload(), LEAVES_MS);
  }
  return outcome;
}

/** Normal play ends with the last finished tier; with this one can go on from there. */
export function devLetOn(on: boolean): void {
  sendSetParams({ unfinishedToo: on });
}

// ── FastForward ───────────────────────────────────────────────────────────
//
// Pure-idle: accrue mass at current rates over `seconds`, no purchases. cpm 0 so
// no click income (the player is away), allowPurchases false so consolidation
// never advances (the universe is patient — purchase is the only way to convert
// stored mass into structural progress).
export function devTimeSkipIdle(seconds: number): void {
  const profileParams: ProfileParams = {
    cpm: 0,
    allowPurchases: false,
  };
  skip(seconds, profileParams);
}

// With-auto-buy: run strategy.decideAction over the window using a buyer profile
// so the dev fast-forwards REAL tier progression (purchases + tier transitions).
// `cpm` lets the dev simulate active play during the skip; default 0 = idle
// purchasing off accrued mass only. mode comes from the buyer profile's path.
export function devTimeSkipAutoBuy(
  seconds: number,
  buyerKey: string,
  cpm = 0,
): void {
  const buyer: BuyerProfile | undefined = BUYER_PROFILES[buyerKey];
  const profileParams: ProfileParams = {
    cpm,
    allowPurchases: true,
    mode: buyer?.path ?? 'completion',
    saveVpcThreshold: buyer?.saveVpcThreshold ?? 1.5,
  };
  skip(seconds, profileParams);
}

function skip(seconds: number, profileParams: ProfileParams): void {
  storeApi.getState().startJump('skip');
  putRight();
  sendTimeSkip(seconds, profileParams);
}

// ── ParamOverrides ──────────────────────────────────────────────────────
export function devSetParams(patch: Partial<Params>): void {
  sendSetParams(patch);
}

// ── Restart (fresh universe) ──────────────────────────────────────────────
//
// Re-INIT the live worker with a fresh T1 universe (state:null) and clear the
// save — the SAME INIT path boot uses, so the reset is realistic, not a cheat.
// Store-side resets (the dev session clock, param-patch display, camera readout,
// live-speed) are done by the caller (the React Restart control).
export function devResetUniverse(): void {
  resetUniverse();
}

// ── Live speed (watch a tier unfold, accelerated) ─────────────────────────
//
// Multiplies the core tick rate via SET_TICK_HZ. multiplier 1 = real-time 1 Hz;
// 10 = ten in-game seconds per real second, etc. Honors the rules — the engine
// ticks the SAME applyTick, just more often; income/consolidation accrue exactly
// as in real play. Snapshot cadence stays at the default (UI updates ~4 Hz while
// sim races). Keeps running at this speed while the tab is hidden.
export function devSetSpeed(multiplier: number): void {
  const m = Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1;
  sendSetTickHz(DEFAULT_CORE_HZ * m, DEFAULT_SNAPSHOT_HZ);
}

// ── Auto-click (simulate a player tapping, hands-free) ────────────────────
//
// The taps themselves are made by autoTap.ts, which reads the same setting from
// devSlice.paramPatch. The engine is told so auto-buy can value click upgrades.
export function devSetAutoClick(on: boolean, cpm: number): void {
  sendSetParams({ autoclickerOn: on, autoCpm: cpm });
}

// ── Auto-buy / self-play (live) ───────────────────────────────────────────
//
// Runs the buyer strategy on the LIVE tick so the game plays itself in real time
// (or at Live speed). Same strategy the fast-forward auto-buy uses — purchases
// and tier transitions fire as in a real climb. Pair with Auto-click for income.
export function devSetAutoBuy(on: boolean, mode: 'completion' | 'threshold'): void {
  sendSetParams({ autoBuyOn: on, autoBuyMode: mode });
}

// ── Pause (shared affordance, exposed for the dev panel) ──────────────────
export function devSetPause(paused: boolean): void {
  sendPause(paused);
}
