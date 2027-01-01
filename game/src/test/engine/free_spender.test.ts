// A player who buys whatever is lit, without knowing what it does. The calibrated
// buyers never went that way, so nothing else here notices when a tier runs away.

import { describe, expect, it } from 'vitest';
import {
  activeUpgradesFor, applyBuy, applyClick, applyTick, applyTierUp, computeLiveRates, deriveSnapshot, freshEngineState,
  prepareReInit,
} from '../../workers/engineCore';
import { DEFAULT_PARAMS as P } from '../../engine/data';
import { cost } from '../../engine/core';
import { UPGRADES } from '../../engine';
import type { EngineState, Upgrade } from '../../engine';
import { inT5, LITTLE, MUCH, type Arrival } from './t5Arrivals';

type Pick = (lit: Upgrade[], s: EngineState) => Upgrade | undefined;
const HOUR = 3600;
const named = (lit: Upgrade[], name: string) => lit.find((u) => u.name === name);

const PLAYERS: Record<string, Pick> = {
  'the first lit card': (lit) => lit[0],
  'the cheapest': (lit, s) => lit.reduce((a, u) => (cost(u, s.levels[u.name])! < cost(a, s.levels[a.name])! ? u : a)),
  'Subhalo and Population II above all': (lit) => named(lit, 'Subhalo') ?? named(lit, 'Population II') ?? lit[0],
};

// An hour to begin with, then a quarter of an hour every six; one tap and one look at
// the menu a second. Goes on to the next tier when it can, but not before so many hours (`stay`) in a tier.
function play(pick: Pick, stay: Record<number, number> = {}) {
  const s = freshEngineState(0);
  const entered: Record<number, number> = { 1: 0 };
  let peakT3 = 0;
  let t = 0;
  for (let day = 0; day < 40; day++) {
    for (let i = 0; i < (day ? HOUR / 4 : HOUR); i++, t++) {
      const cards = activeUpgradesFor(s.currentTier);
      applyTick(s, cards, P);
      applyClick(s, cards, P, 1);
      if (s.currentTier === 3) peakT3 = Math.max(peakT3, s.mass);
      const lit = deriveSnapshot(s, cards, P, 0, false, null, null, null, 0).affordable;
      const next = lit.length ? pick(cards.filter((u) => lit.includes(u.name)), s) : undefined;
      if (next) applyBuy(s, cards, next.name);
      if (t - entered[s.currentTier] < (stay[s.currentTier] ?? 0) * HOUR) continue;
      if (s.currentTier < 5 && applyTierUp(s).ok) entered[s.currentTier] = t;
    }
    if (s.currentTier === 5) break;
    applyTick(s, activeUpgradesFor(s.currentTier), P, 6 * HOUR);
    t += 6 * HOUR;
  }
  return { peakT3, hoursT3: (entered[4] - entered[3]) / HOUR, hoursT4: (entered[5] - entered[4]) / HOUR, hoursToT5: entered[5] / HOUR, arrival: { mass: s.mass, levels: s.levels } };
}

describe('a player who buys whatever is lit', () => {
  it.each(Object.entries(PLAYERS))('%s: T3 keeps its scale, T4 and T5 their length', (_, pick) => {
    const { peakT3, hoursT4, arrival } = play(pick);
    expect(peakT3).toBeLessThan(1e8);
    expect(hoursT4).toBeGreaterThan(12);
    expect(playT5(arrival, pick).hours).toBeGreaterThan(24);
  });

  it('cannot make T3 run away by staying three days more', () => {
    expect(play(PLAYERS['the first lit card'], { 3: 72 }).peakT3).toBeLessThan(1e10);
  });

  // No card says how many levels there are, so somebody will look for the last one. Until 2027-01-01 that made T3 a matter
  // of minutes for whoever did it with Stellar Kinematics.
  it.each(Object.entries(PLAYERS))('%s: does not skip T3 by staying a day in T2', (_, pick) => {
    expect(play(pick, { 2: 24 }).hoursT3).toBeGreaterThan(6);
  });
});

// Whoever comes back with much mass can buy just the cards that fill the line and go on at once. What pulls by itself
// is then what the tiers before have left, and until 2026-12-30 that was so little after T2 that the first card of T3
// was four days away.
describe('a player who buys what fills the line first, and goes on as soon as it is full', () => {
  it.each([[10], [20], [60]])('always has something to buy within a day, after a first visit of %i minutes', (minutes) => {
    const s = freshEngineState(0);
    let t = 0, entered = 0, bought = true, longest = 0;
    for (let day = 0; day < 40 * 4 && s.currentTier < 6; day++) {
      for (let i = 0; i < (day ? HOUR / 4 : minutes * 60); i++, t++) {
        const cards = activeUpgradesFor(s.currentTier);
        applyTick(s, cards, P);
        applyClick(s, cards, P, s.currentTier < 3 ? 1 : 0);
        const names = deriveSnapshot(s, cards, P, 0, false, null, null, null, 0).affordable, lit = cards.filter((u) => names.includes(u.name));
        if (lit.length) {
          applyBuy(s, cards, (lit.filter((u) => u.consolidation > 0)[0] ?? PLAYERS['the cheapest'](lit, s)!).name);
          if (!bought) longest = Math.max(longest, t - entered);
          bought = true;
        }
        if (s.currentTier < 6 && applyTierUp(s).ok) { entered = t; bought = false; }
      }
      applyTick(s, activeUpgradesFor(s.currentTier), P, 6 * HOUR);
      t += 6 * HOUR;
    }
    expect(s.currentTier).toBe(6);
    expect(longest / HOUR).toBeLessThan(24);
  });
});

// T5 from the moment of arrival: a quarter of an hour every six, on until the progress line
// is full and `stay` more hours are over. Nobody waits longer than a month.
function playT5(arrival: Arrival, pick: Pick, { taps = 1, stay = 0 } = {}) {
  const s = inT5(arrival);
  const cards = activeUpgradesFor(5);
  let full = Infinity;
  let peak = 0;
  for (let t = 0; t < 30 * 24 * HOUR; t += 6 * HOUR) {
    for (let i = 0; i < HOUR / 4; i++, t++) {
      applyTick(s, cards, P);
      applyClick(s, cards, P, taps);
      peak = Math.max(peak, s.mass);
      const lit = deriveSnapshot(s, cards, P, 0, false, null, null, null, 0).affordable;
      const next = lit.length ? pick(cards.filter((u) => lit.includes(u.name)), s) : undefined;
      if (next) applyBuy(s, cards, next.name);
      if (full === Infinity && s.consolidation + 1e-9 >= s.consolidationThreshold) full = t;
      if (t >= full + stay * HOUR) return { hours: full / HOUR, peak };
    }
    applyTick(s, cards, P, 6 * HOUR);
  }
  return { hours: Infinity, peak };
}

const above = (...names: string[]): Pick => (lit) => names.map((n) => named(lit, n)).find(Boolean) ?? lit[0];
const T5_PLAYERS: Record<string, Pick> = {
  'the first lit card': PLAYERS['the first lit card'],
  'the cheapest': PLAYERS['the cheapest'],
  'the dearest': (lit, s) => lit.reduce((a, u) => (cost(u, s.levels[u.name])! > cost(a, s.levels[a.name])! ? u : a)),
  'the extras above all': (lit) => lit.find((u) => u.completionist) ?? lit[0],
  'Galactic Fountain above all': above('Galactic Fountain', 'Galactic Coupling'),
};

describe('the step from T4 to T5', () => {
  it.each([['little', LITTLE], ['much', MUCH]])('leaves the rate as it was, for one who comes with %s', (_, arrival) => {
    const s = inT5(arrival, 4);
    const rate = () => computeLiveRates(s, activeUpgradesFor(s.currentTier), P).mps;
    const before = rate();
    s.consolidation = s.consolidationThreshold;
    applyTierUp(s);
    expect(rate() / before).toBeCloseTo(1, 9);
  });
});

describe('a player who comes to T5 with little and buys whatever is lit', () => {
  it.each(Object.entries(T5_PLAYERS))('%s: takes days, gets there, and stays near the mass of the galaxy', (_, pick) => {
    const { hours, peak } = playT5(LITTLE, pick);
    expect(hours).toBeGreaterThan(24);
    expect(hours).toBeLessThan(10 * 24);
    expect(peak).toBeLessThan(1e13);
  });

  it('is hardly faster with ten taps a second than with none', () => {
    const hours = (taps: number) => playT5(LITTLE, PLAYERS['the first lit card'], { taps }).hours;
    expect(hours(10)).toBeGreaterThan(0.85 * hours(0));
  });
});

describe('T5 with everything bought', () => {
  it.each([['little', LITTLE, 5e14], ['much', MUCH, 1e15]] as const)(
    'does not run away in ten days more, for one who came with %s', (_, arrival, limit) => {
      expect(playT5(arrival, PLAYERS['the first lit card'], { stay: 240 }).peak).toBeLessThan(limit);
    });
});

// A card does not say how many levels there are. So nobody may lose much by stopping early:
// everything else bought, a third fewer levels of one card, and what comes in at the end of its tier.
describe('a player who stops a card at two thirds, not knowing that there is more', () => {
  const income = (tier: number, levels: Record<string, number>) => {
    const s = inT5({ mass: 0, levels }, tier);
    const { mps, mpc, aps } = computeLiveRates(s, activeUpgradesFor(tier), P);
    return mps + aps * mpc;
  };
  // Cards with 99 levels have no end one could reach.
  const all = (tier: number) => Object.fromEntries(
    UPGRADES.filter((u) => u.tier <= tier).map((u) => [u.name, u.maxLevels === 99 ? 25 : u.maxLevels]));
  // Two cards weigh more in their own tier: of Stellar Kinematics 29 percent is left, of Subhalo 41.
  const WEIGHS_MORE: Record<string, number> = { 'Stellar Kinematics': 3.6, Subhalo: 2.5 };
  const ending = UPGRADES.filter((u) => u.tier > 1 && u.maxLevels > 2 && u.maxLevels < 99 && !u.consolidation);

  it.each(ending.map((u) => [u.name, u] as const))('%s: keeps about half of the income or more', (_, u) => {
    const levels = all(u.tier);
    const early = { ...levels, [u.name]: Math.round((u.maxLevels * 2) / 3) };
    expect(income(u.tier, levels) / income(u.tier, early)).toBeLessThan(WEIGHS_MORE[u.name] ?? 2.2);
  });

  // In hours it is no more than stopping Local Bubble early costs: the next tiers soon give far more than these two. Here one
  // visit more. With a single visit a day it can be two days.
  it.each(Object.keys(WEIGHS_MORE))('%s: is hardly later in T5', (name) => {
    const end = Math.round((UPGRADES.find((u) => u.name === name)!.maxLevels * 2) / 3), cheapest = PLAYERS['the cheapest'];
    const stops: Pick = (lit, s) => { const rest = lit.filter((u) => u.name !== name || s.levels[name] < end); return rest.length ? cheapest(rest, s) : undefined; };
    expect(play(stops).hoursToT5 - play(cheapest).hoursToT5).toBeLessThan(13);
  });
});

describe('a save with more levels than can be owned now', () => {
  const rates = (s: EngineState) => computeLiveRates(s, activeUpgradesFor(s.currentTier), P);
  const FULL = Object.fromEntries(UPGRADES.filter((u) => u.tier === 3).map((u) => [u.name, u.maxLevels]));
  const OVER = { ...FULL, 'Population II': 60, Subhalo: 30 };
  const inT3 = (levels: Record<string, number>): EngineState => {
    const s = freshEngineState(1);
    for (const u of UPGRADES) if (u.tier < 3) s.levels[u.name] = Math.min(u.maxLevels, 5);
    while (s.currentTier < 3) {
      s.consolidation = s.consolidationThreshold;
      applyTierUp(s);
    }
    return { ...s, consolidation: s.consolidationThreshold, levels: { ...s.levels, ...levels } };
  };

  it('is cut to the limits, and T3 earns what a full T3 earns', () => {
    const { state } = prepareReInit(inT3(OVER), 0);
    expect(state.levels).toEqual(inT3(FULL).levels);
    expect(rates(state)).toEqual(rates(inT3(FULL)));
  });

  it('hands on no more than that to T4 either', () => {
    const over = inT3(OVER), full = inT3(FULL);
    applyTierUp(over);
    applyTierUp(full);
    expect(rates(over).mps).toBeGreaterThan(10 * rates(full).mps);
    expect(prepareReInit(over, 0).state.carry).toEqual(full.carry);
  });

  it('changes nothing in any other save', () => {
    const s = inT3({ Subhalo: 10 });
    s.carry.carryMps += 1;
    expect(prepareReInit(s, 0).state).toEqual(s);
  });
});
