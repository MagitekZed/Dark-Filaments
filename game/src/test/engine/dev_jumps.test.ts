// The dev tools' engine side (workers/engineCore.ts) and the mass the player sees
// (store/selectors.ts): what a tap, a purchase and a jump must leave behind.

import { describe, expect, it } from 'vitest';
import { createStore } from 'zustand/vanilla';
import {
  activeUpgradesFor, applyAutoStep, applyBuy, applyClick, applyTick, applyTimeSkip, computeLiveRates, deriveSnapshot,
  finishTier, freshEngineState, lastOpenTier, playToTier, playUpTo,
} from '../../workers/engineCore';
import { DEFAULT_PARAMS, LAST_FINISHED_TIER } from '../../engine/data';
import { cost } from '../../engine/core';
import { UPGRADES, reconstructFromOfflineWindow, type EngineState } from '../../engine';
import type { Params, ProfileParams } from '../../engine/types';
import { createDevSlice, type DevSlice } from '../../store/devSlice';
import { selectMass } from '../../store/selectors';
import type { GameStore } from '../../store';
import { inT5, LITTLE } from './t5Arrivals';
import { inT6, MUCH6 } from './t6Arrivals';

const PLAYER = { cpm: 60, allowPurchases: true, mode: 'completion' as const, saveVpcThreshold: 1.5 };
const ownsAllOf = (s: EngineState, tier: number) =>
  UPGRADES.filter((u) => u.tier === tier && (u.maxLevels === 1 || u.completionist)).every((u) => s.levels[u.name] > 0);
const shown = (s: EngineState, tapsCounted: number, tapsSent: number) =>
  selectMass({
    snapshot: deriveSnapshot(s, activeUpgradesFor(s.currentTier), DEFAULT_PARAMS, 1, false, null, null, null, tapsCounted),
    tapsSent,
  } as GameStore);

describe('the mass counter', () => {
  const t1 = activeUpgradesFor(1);

  it('shows a tap before the engine has counted it, and once only', () => {
    const s = freshEngineState(0);
    applyClick(s, t1, DEFAULT_PARAMS, 10);
    const ten = shown(s, 10, 10);
    const eleven = shown(s, 10, 11);
    expect(eleven).toBeCloseTo(ten * 1.1, 12);
    applyClick(s, t1, DEFAULT_PARAMS, 1);
    expect(shown(s, 11, 11)).toBeCloseTo(eleven, 12);
  });

  it('shows at once what only the hand gives, once a second, and never takes it back', () => {
    const s = inT6(MUCH6), t6 = activeUpgradesFor(6);
    s.levels['Local Group Coupling'] = 9;
    const { mpc, hand } = computeLiveRates(s, t6, DEFAULT_PARAMS);
    const seen = (handFree: number, uncounted: number) => selectMass({
      snapshot: deriveSnapshot(s, t6, DEFAULT_PARAMS, 1, false, null, null, null, 0, handFree), tapsSent: uncounted,
    } as GameStore) - s.mass;
    expect([seen(2, 0), seen(0, 0)]).toEqual([0, 0]);
    expect(seen(2, 1) / (mpc + hand)).toBeCloseTo(1, 6);
    expect(seen(1, 5) / (5 * mpc + hand)).toBeCloseTo(1, 6);
    expect(seen(0, 5) / (5 * mpc)).toBeCloseTo(1, 6);
  });

  it('comes down when mass is spent, however much was tapped', () => {
    const s = freshEngineState(0);
    applyClick(s, t1, DEFAULT_PARAMS, 500);
    expect(applyBuy(s, t1, 'Orbital Resonance').ok).toBe(true);
    expect(shown(s, 500, 500)).toBe(s.mass);
    expect(s.mass).toBeCloseTo(500 * DEFAULT_PARAMS.baseMpc - 0.4, 12);
  });

  it('affords Solar Wind on the tenth tap, not the eleventh, and never goes below nothing', () => {
    const s = freshEngineState(0);
    const lit = () => deriveSnapshot(s, t1, DEFAULT_PARAMS, 1, false, null, null, null, 0).affordable;
    for (let i = 0; i < 9; i++) applyClick(s, t1, DEFAULT_PARAMS, 1);
    expect(lit()).toEqual([]);
    applyClick(s, t1, DEFAULT_PARAMS, 1);
    expect(lit()).toEqual(['Solar Wind']);
    expect(applyBuy(s, t1, 'Solar Wind').ok).toBe(true);
    expect(s.mass).toBe(0);
  });
});

describe('dev jumps', () => {
  const jump = playToTier(freshEngineState(0), 3)!;

  it('arrives in a tier as a player would: everything before it bought, able to go on', () => {
    expect(jump.continued).toBe(true);
    expect(jump.state.currentTier).toBe(3);
    expect(jump.state.consolidation).toBe(0);
    expect(ownsAllOf(jump.state, 1) && ownsAllOf(jump.state, 2)).toBe(true);
    const later = applyTimeSkip(jump.state, 3600, PLAYER);
    expect(later.bought.length).toBeGreaterThan(0);
  });

  it('starts over for a tier already reached, and for a universe that is stuck', () => {
    const back = playToTier(jump.state, 2)!;
    expect([back.continued, back.state.currentTier]).toEqual([false, 2]);
    expect(playToTier(jump.state, 1)!.state.mass).toBe(0);

    // Tier 3 with nothing owned: what a tap earns there never buys anything.
    const stuck = { ...freshEngineState(0), currentTier: 3, consolidationThreshold: 6.25 };
    const rescued = finishTier(stuck)!;
    expect(rescued.currentTier).toBe(3);
    expect(ownsAllOf(rescued, 3)).toBe(true);
  }, 30_000);

  it('finishes a tier at its open gate, and leaves a finished one alone', () => {
    const done = finishTier(freshEngineState(0))!;
    expect(done.currentTier).toBe(1);
    expect(done.consolidation).toBeGreaterThanOrEqual(done.consolidationThreshold - 1e-9);
    expect(ownsAllOf(done, 1)).toBe(true);
    expect(finishTier(done)).toEqual(done);
  }, 30_000);

  it('stops just before a tier-up or a purchase, so that only that is left to do by hand', () => {
    // Out of T1, from the beginning and from the middle of it. What lies behind begins a new universe.
    const begun = applyTimeSkip(freshEngineState(0), 200, PLAYER).state;
    for (const from of [freshEngineState(0), begun, jump.state]) {
      const end = playUpTo(from, 1)!;
      expect([end.currentTier, end.consolidation >= end.consolidationThreshold - 1e-9, ownsAllOf(end, 1)]).toEqual([1, true, true]);
      expect(end.sessionStart === from.sessionStart).toBe(from !== jump.state);
    }
    expect(playUpTo(freshEngineState(0), 7)).toBeNull();
  }, 60_000);

  it('and before the black hole, which a second later can be bought', () => {
    const SGR = 'Sagittarius A*', before = playUpTo(inT5(LITTLE), 5, SGR)!;
    expect([before.currentTier, before.levels[SGR]]).toEqual([5, 0]);
    applyTick(before, activeUpgradesFor(5), DEFAULT_PARAMS);
    expect(applyBuy(before, activeUpgradesFor(5), SGR).ok).toBe(true);
  }, 60_000);

  it('goes on in T5 also when the last thing takes longer to save for than one window', () => {
    const s = inT5(LITTLE);
    for (const u of activeUpgradesFor(5)) s.levels[u.name] = u.maxLevels;
    s.levels['Satellite Galaxies'] = 4;
    s.consolidation = s.consolidationThreshold;
    const { mps, mpc, aps } = computeLiveRates(s, activeUpgradesFor(5), DEFAULT_PARAMS);
    s.mass = cost(UPGRADES.find((u) => u.name === 'Satellite Galaxies')!, 4)! - 7 * 3600 * (mps + aps * mpc);
    const done = finishTier(s)!;
    expect(done.levels['Satellite Galaxies']).toBe(5);
    // Not played again from the beginning, and a little sooner than by itself: this player taps now and then.
    expect(done.tickCount / 3600).toBeGreaterThan(6);
    expect(done.tickCount / 3600).toBeLessThan(7);
  }, 30_000);

  it('refuses a tier that has nothing to play', () => {
    expect(playToTier(freshEngineState(0), 7)).toBeNull();
    expect(playToTier(freshEngineState(0), 0)).toBeNull();
  });

  // T7 is to come. Once it has cards and is not finished, the panel's switch makes the difference here again.
  describe('the last finished tier', () => {
    const PANEL = { ...DEFAULT_PARAMS, unfinishedToo: true };
    const atItsGate = (tier: number) => ({ ...freshEngineState(0), currentTier: tier, consolidation: 40, consolidationThreshold: 40 });

    it('is the end: none is offered that does not exist, not by the dev panel either', () => {
      const offered = (params: Params) => [1, 2, 3, 4, 5, 6].map((tier) =>
        deriveSnapshot(atItsGate(tier), activeUpgradesFor(tier), params, 1, false, null, null, null, 0).consolidationReady);
      expect(LAST_FINISHED_TIER).toBe(6);
      expect(offered(DEFAULT_PARAMS)).toEqual([true, true, true, true, true, false]);
      expect(offered(PANEL)).toEqual([true, true, true, true, true, false]);
    });

    it('is entered by auto-buy and by a skip as well, and played on in', () => {
      const done = { ...inT5(LITTLE), mass: 1e14 };
      for (const u of activeUpgradesFor(5)) done.levels[u.name] = u.maxLevels;
      done.consolidation = done.consolidationThreshold;
      const autoBuy = (params: Params) => applyAutoStep(structuredClone(done), activeUpgradesFor(5), { ...params, autoBuyOn: true }).toTier;
      expect([autoBuy(DEFAULT_PARAMS), autoBuy(PANEL)]).toEqual([6, 6]);

      const skipped = (from: EngineState, params: Params) => applyTimeSkip(from, 600, PLAYER, lastOpenTier(params)).state;
      expect([skipped(done, DEFAULT_PARAMS).currentTier, skipped(done, PANEL).currentTier]).toEqual([6, 6]);
      expect(skipped(done, DEFAULT_PARAMS).tickCount).toBe(done.tickCount + 600);
      const inside = skipped(skipped(done, DEFAULT_PARAMS), DEFAULT_PARAMS);
      expect(inside.currentTier).toBe(6);
      expect(inside.levels['Magellanic Clouds']).toBe(1);
    });
  });

  it('puts tiers reached in a skip on the universe clock', () => {
    const begun = applyTimeSkip(freshEngineState(0), 300, PLAYER).state;
    const split = applyTimeSkip(begun, 1500, PLAYER).state;
    const whole = applyTimeSkip(freshEngineState(0), 1800, PLAYER).state;
    expect(split.tierSnapshots.map((t) => [t.startMs, t.endMs])).toEqual(whole.tierSnapshots.map((t) => [t.startMs, t.endMs]));
    expect(split.tierSnapshots[1].startMs).toBe(split.tierSnapshots[0].endMs);
  });

  it('passes every second of a skip, also at the last open gate and beyond a month', () => {
    const everything = Object.fromEntries(UPGRADES.map((u) => [u.name, Math.min(u.maxLevels, 9)]));
    const last = { ...jump.state, currentTier: 6, levels: everything, consolidation: 100, consolidationThreshold: 2.5 ** 5 };
    const skipped = (sec: number, player: ProfileParams) => {
      const { state } = applyTimeSkip(last, sec, player);
      expect([state.tickCount - last.tickCount, state.currentTier, state.levels]).toEqual([sec, 6, everything]);
      return state;
    };
    // Second by second, the taps included, the calibration's own play earns the same.
    const hour = skipped(3600, PLAYER);
    const slowly = reconstructFromOfflineWindow(last, 3600, { cpm: 60 }).newState;
    expect(hour.mass / slowly.mass).toBeCloseTo(1, 9);
    expect(hour.massGainedClicks / slowly.massGainedClicks).toBeCloseTo(1, 9);

    skipped(45 * 86400, PLAYER);
    skipped(45 * 86400, { cpm: 0, allowPurchases: false });
  });

  it('live auto-buy reports what it bought', () => {
    const s = freshEngineState(0);
    const params = { ...DEFAULT_PARAMS, autoBuyOn: true, autoclickerOn: true, autoCpm: 60 };
    let bought;
    for (let i = 0; i < 60 && !bought; i++) {
      applyTick(s, activeUpgradesFor(1), params);
      applyClick(s, activeUpgradesFor(1), params, 1);
      bought = applyAutoStep(s, activeUpgradesFor(1), params).bought;
    }
    expect(bought).toEqual({ name: 'Solar Wind', level: 1 });
  });
});

it('the panel reports the skip asked for last, not one that Restart left behind', () => {
  const panel = createStore<DevSlice>()(createDevSlice);
  const reading = () => [panel.getState().jumping, panel.getState().lastSkip];
  const week = { seconds: 604800, massBefore: 0, massAfter: 7e16 };
  const hour = { seconds: 3600, massBefore: 0, massAfter: 0 };
  const { startJump, endJump, forgetJump } = panel.getState();

  startJump('skip');
  forgetJump();
  startJump('skip');
  endJump(week);
  expect(reading()).toEqual(['skip', null]);
  endJump(hour);
  expect(reading()).toEqual([null, hour]);

  startJump('skip');
  forgetJump();
  endJump(week);
  expect(reading()).toEqual([null, null]);
});
