// What a tap of the hand is worth from T3 on: a share of what comes by itself in a second, once a
// second. The owner's targets (2026-12-27): who never taps feels nothing of it, 25 minutes of
// tapping a day make the game 2 to 5 percent shorter, two hours a day 10 to 15 percent.

import { describe, expect, it } from 'vitest';
import * as core from '../../engine/core';
import { DEFAULT_PARAMS as P, UPGRADES } from '../../engine/data';
import { decideAction } from '../../engine/strategy';
import type { EngineState, Upgrade } from '../../engine';
import { activeUpgradesFor, applyBuy, applyClick, applyTick, applyTierUp, computeLiveRates } from '../../workers/engineCore';
import { HEAVY_RUN_TIMEOUT_MS } from './parityHarness';
import { inT5, LITTLE, MUCH } from './t5Arrivals';

const HOUR = 3600, DAY = 24 * HOUR;
const T1_AND_T2 = Object.fromEntries(UPGRADES.filter((u) => u.tier < 3).map((u) => [u.name, MUCH.levels[u.name] ?? 0]));
const TAP_CARDS = ['RR Lyrae', 'Proper Motion', 'Galactic Coupling', 'Local Group Coupling'];
const rates = (s: EngineState) => computeLiveRates(s, activeUpgradesFor(s.currentTier), P);
const share = (s: EngineState) => { const { mps, mpc, aps, hand } = rates(s); return hand / (mps + aps * mpc); };
/** Everything bought up to the end of a tier. Cards with 99 levels have no end one could reach. */
const complete = (tier: number) => inT5({
  mass: 0,
  levels: Object.fromEntries(UPGRADES.filter((u) => u.tier <= tier).map((u) => [u.name, u.maxLevels === 99 ? 25 : u.maxLevels])),
}, tier);

describe('the share of the hand', () => {
  it.each([[2, 0], [3, 0.4], [4, 0.9], [5, 1.4], [6, 1.67]])('at the end of T%i is %f of a second', (tier, want) => {
    expect(share(complete(tier))).toBeCloseTo(want, 9);
  });

  it('has an end: levels beyond the last one that counts add nothing to it', () => {
    for (const name of TAP_CARDS) {
      const u = UPGRADES.find((x) => x.name === name)!, last = u.handLevels ?? u.maxLevels;
      expect(last).toBeLessThanOrEqual(u.maxLevels);
      const at = (level: number) => { const s = complete(u.tier); s.levels[name] = level; return share(s); };
      expect(at(last) - at(last - 1)).toBeCloseTo(u.handSec!, 9);
      expect(at(u.maxLevels)).toBeCloseTo(at(last), 12);
    }
  });

  it('makes of an hour of waiting forty minutes or less, and less in every tier up to the high point', () => {
    // One tap a second, everything bought. In T3 what comes out of T2 by itself is still much beside a tap.
    const minutes = [3, 4, 5, 6].map((tier) => {
      const s = complete(tier), { mps, mpc, aps } = rates(s);
      return 60 / (1 + share(s) + mpc / (mps + aps * mpc));
    });
    expect(minutes[0]).toBeLessThan(40);
    minutes.slice(1).forEach((m, i) => expect(m).toBeLessThan(minutes[i]));
    expect(minutes[3]).toBeGreaterThan(20);
  });

  it('is nothing for whoever never taps, to the last digit', () => {
    const without = UPGRADES.map((u) => ({ ...u, handSec: 0 }));
    for (const arrival of [LITTLE, MUCH]) for (const tier of [3, 4, 5]) {
      const s = inT5(arrival, tier), old = core.computeRates(s, without.filter((u) => u.tier === tier), s.carry, P, without), now = rates(s);
      expect([now.mps, now.mpc, now.aps]).toEqual([old.mps, old.mpc, old.aps]);
      const before = s.mass;
      applyTick(s, activeUpgradesFor(tier), P, 1000);
      expect(s.mass).toBe(before + (old.mps * 1000 + old.aps * old.mpc * 1000));
    }
  });
});

const price = (u: Upgrade, s: EngineState) => core.cost(u, s.levels[u.name]);
const gateOpen = (s: EngineState) => s.consolidation + 1e-9 >= s.consolidationThreshold;
interface Buyer {
  /** What somebody buys of the cards that can be paid. */
  pick(lit: Upgrade[], s: EngineState, cards: Upgrade[]): Upgrade | undefined;
  /** Whether they go on once the line is full. */
  ready(s: EngineState, cards: Upgrade[]): boolean;
  /** After so many seconds they think again, once the line is full. */
  again?: number;
}
const cheapest = (lit: Upgrade[], s: EngineState) => lit.reduce<Upgrade | undefined>((a, u) => (a && price(a, s)! <= price(u, s)! ? a : u), undefined);
/** Of the endless cards nobody buys more than this. */
const enough = (u: Upgrade) => (u.maxLevels < 99 ? u.maxLevels : u.tier === 3 ? 15 : 25);
/** One of the buyers the numbers are tuned with. */
const planner = (mode: 'completion' | 'threshold'): Buyer => ({
  pick: (_, s, cards) => {
    const action = decideAction(s, {
      cpm: 60, engagement: 1, saveVpcThreshold: 2.5, consolidationThreshold: s.consolidationThreshold, baseMpc: P.baseMpc, baseMps: 0, carry: s.carry,
      carryMps: s.carry.carryMps, carryMpc: s.carry.carryMpc, carryAps: s.carry.carryAps, synergyProviders: UPGRADES, mode, longSaveTimeThresholdSec: 90, longSaveTolerance: 1.05,
    }, cards);
    return action.action === 'buy' ? cards.find((u) => u.name === action.upgrade) : undefined;
  },
  ready: (s, cards) => mode === 'threshold' || cards.every((u) => !u.completionist || s.levels[u.name] >= u.maxLevels),
  again: 120,
});
const BUYERS: Array<[string, Buyer]> = [
  ['the cheapest', { pick: cheapest, ready: () => true }],
  ['the first lit card', { pick: (lit) => lit[0], ready: () => true }],
  ['everything, the cheapest first', {
    pick: (lit, s) => cheapest(lit.filter((u) => s.levels[u.name] < enough(u)), s),
    ready: (s, cards) => cards.every((u) => s.levels[u.name] >= enough(u)),
  }],
  ['everything, with a plan', planner('completion')],
  ['only what is needed, with a plan', planner('threshold')],
];

/** `visits` a day around fixed hours, of so many `minutes`; `tapping` minutes from the beginning of each. No visits: day and night. */
interface Day { visits: number; minutes: number; tapping: number; perSec?: number }

// From the first second of T3, at this hour of the day, to the full line of T6: when each tier was left, in seconds.
// One look at the menu and at most one purchase a second; seconds in which nothing can change are one step.
function play({ pick, ready, again = Infinity }: Buyer, { visits, minutes, tapping, perSec = 1 }: Day, hour: number): number[] {
  const s = inT5({ mass: 1.5e5, levels: T1_AND_T2 }, 3);
  const left: number[] = [], start = hour * HOUR;
  let t = start, late = 1 + hour;
  for (let visit = 1; t < 60 * DAY; visit++) {
    // Up to an hour and a half early or late.
    late = (late * 48271) % 2147483647;
    const at = visits ? (visit * DAY) / visits + (late / 2147483647 - 0.5) * 3 * HOUR : t;
    if (at > t) { applyTick(s, activeUpgradesFor(s.currentTier), P, at - t); t = at; }
    const end = visits ? t + minutes * 60 : Infinity, tapsUntil = visits ? t + tapping * 60 : Infinity;
    for (let wait = 1; t < end;) {
      const cards = activeUpgradesFor(s.currentTier), taps = t < tapsUntil ? perSec : 0;
      applyTick(s, cards, P, wait);
      if (taps) applyClick(s, cards, P, taps * wait, wait);
      t += wait;
      wait = 1;
      const u = pick(cards.filter((c) => core.isOpen(c, s.levels, cards) && s.mass >= (price(c, s) ?? Infinity)), s, cards);
      if (u) applyBuy(s, cards, u.name);
      if (gateOpen(s) && ready(s, cards)) {
        left.push(t - start);
        if (s.currentTier === 6) return left;
        applyTierUp(s);
      } else if (!u) {
        const { mps, mpc, aps, hand } = rates(s), taps = t < tapsUntil ? perSec : 0, perSecond = mps + aps * mpc + taps * mpc + (taps && hand);
        const next = cards.map((c) => price(c, s) ?? Infinity).filter((c) => c > s.mass).map((c) => (c - s.mass) / perSecond);
        wait = Math.max(1, Math.ceil(Math.min(...next, end - t, taps ? tapsUntil - t : Infinity, gateOpen(s) ? again : Infinity)));
      }
    }
  }
  return [];
}

/** How much shorter T3 to T6 together are than for the same player with the same visits who never taps, in
 *  percent: over all ways of buying, each beginning at eight hours of the day. */
function shorter(day: Day) {
  const mean = (list: number[]) => list.reduce((a, b) => a + b) / list.length;
  const days = (buyer: Buyer, d: Day) => mean(Array.from({ length: 8 }, (_, i) => play(buyer, d, 3 * i)[3]));
  return mean(BUYERS.map(([, buyer]) => 100 * (1 - days(buyer, day) / days(buyer, { ...day, tapping: 0 }))));
}

describe('from T3 to T6 with one tap a second', () => {
  it('is 2 to 5 percent shorter with 25 minutes of it a day, in three short visits', () => {
    const percent = shorter({ visits: 3, minutes: 15, tapping: 25 / 3 });
    expect(percent).toBeGreaterThan(2);
    expect(percent).toBeLessThan(5);
  }, HEAVY_RUN_TIMEOUT_MS);

  it('is 10 to 15 percent shorter with two hours of it a day', () => {
    const percent = shorter({ visits: 3, minutes: 40, tapping: 40 });
    expect(percent).toBeGreaterThan(10);
    expect(percent).toBeLessThan(15);
  }, HEAVY_RUN_TIMEOUT_MS);
});

describe('somebody who taps day and night', () => {
  const hours = (buyer: Buyer, perSec: number) => play(buyer, { visits: 0, minutes: 0, tapping: 0, perSec }, 0).map((t, i, all) => (t - (all[i - 1] ?? 0)) / HOUR);

  it.each(BUYERS)('%s: no tier is over in minutes, and from T4 on quicker taps hardly help', (_, buyer) => {
    const once = hours(buyer, 1), quick = hours(buyer, 40);
    // In T3 the tap's own mass still counts, and with forty a second these buyers take half an hour at least. Who also
    // reckons with the taps when choosing a card is through in twenty minutes, as before there was a share.
    [0.4, 5, 10, 24].forEach((least, i) => {
      expect(quick[i]).toBeGreaterThan(least);
      if (i) expect(quick[i]).toBeGreaterThan(0.8 * once[i]);
    });
  });
});
