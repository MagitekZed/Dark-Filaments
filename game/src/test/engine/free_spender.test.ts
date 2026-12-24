// A player who buys whatever is lit, without knowing what it does. The calibrated
// buyers never went that way, so nothing else here notices when a tier runs away.

import { describe, expect, it } from 'vitest';
import {
  activeUpgradesFor, applyBuy, applyClick, applyTick, applyTierUp, deriveSnapshot, freshEngineState,
} from '../../workers/engineCore';
import { DEFAULT_PARAMS as P } from '../../engine/data';
import { cost } from '../../engine/core';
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
