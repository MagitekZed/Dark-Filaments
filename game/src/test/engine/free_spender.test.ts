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

type Pick = (lit: Upgrade[], s: EngineState) => Upgrade;
const HOUR = 3600;
const named = (lit: Upgrade[], name: string) => lit.find((u) => u.name === name);

const PLAYERS: Record<string, Pick> = {
  'the first lit card': (lit) => lit[0],
  'the cheapest': (lit, s) => lit.reduce((a, u) => (cost(u, s.levels[u.name])! < cost(a, s.levels[a.name])! ? u : a)),
  'Subhalo and Population II above all': (lit) => named(lit, 'Subhalo') ?? named(lit, 'Population II') ?? lit[0],
};

// An hour to begin with, then a quarter of an hour every six; one tap and one look at
// the sheet a second. Goes on to the next tier when it can, but not before `stay` hours in T3.
function play(pick: Pick, stay = 0) {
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
      if (lit.length) applyBuy(s, cards, pick(cards.filter((u) => lit.includes(u.name)), s).name);
      if (s.currentTier === 3 && t - entered[3] < stay * HOUR) continue;
      if (s.currentTier < 5 && applyTierUp(s).ok) entered[s.currentTier] = t;
    }
    if (s.currentTier === 5) break;
    applyTick(s, activeUpgradesFor(s.currentTier), P, 6 * HOUR);
    t += 6 * HOUR;
  }
  return { peakT3, hoursT4: (entered[5] - entered[4]) / HOUR };
}

describe('a player who buys whatever is lit', () => {
  it.each(Object.entries(PLAYERS))('%s: T3 keeps its scale and T4 its length', (_, pick) => {
    const { peakT3, hoursT4 } = play(pick);
    expect(peakT3).toBeLessThan(1e8);
    expect(hoursT4).toBeGreaterThan(12);
  });

  it('cannot make T3 run away by staying three days more', () => {
    expect(play(PLAYERS['the first lit card'], 72).peakT3).toBeLessThan(1e10);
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
