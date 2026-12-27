// Tier 6: the new kinds of cards, what waits for what, and every way of buying.

import { describe, expect, it } from 'vitest';
import * as core from '../../engine/core';
import * as runner from '../../engine/runner';
import { UPGRADES } from '../../engine';
import { DEFAULT_PARAMS as P } from '../../engine/data';
import type { EngineState, Upgrade } from '../../engine';
import {
  activeUpgradesFor, applyBuy, applyClick, applyTick, applyTierUp, computeLiveRates, deriveSnapshot, finishTier,
} from '../../workers/engineCore';
import { inT6, LITTLE6, MUCH6, type Arrival6 } from './t6Arrivals';
import { HEAVY_RUN_TIMEOUT_MS, PARAMS, proto, yieldBetweenTests, type Any } from './parityHarness';

yieldBetweenTests();

const HOUR = 3600;
const T6 = activeUpgradesFor(6);
const FIRST_THREE = ['Local Group Coupling', 'Circumgalactic Medium', 'Classical Novae'];
const BEYOND = ['Triangulum', 'NGC 604', 'Tidal Streams', 'Council of Giants'];
const both = [['little', LITTLE6], ['much', MUCH6]] as const;

const card = (name: string) => T6.find((u) => u.name === name)!;
const rates = (s: EngineState) => computeLiveRates(s, activeUpgradesFor(s.currentTier), P);
const look = (s: EngineState) => deriveSnapshot(s, T6, P, 0, false, null, null, null, 0);
const buy = (s: EngineState, name: string) => applyBuy(s, T6, name);
const buyAll = (s: EngineState, name: string) => { while (buy(s, name).ok); };
const rich = (a: Arrival6) => Object.assign(inT6(a), { mass: 1e15 });
const spent = (cards: Upgrade[]) =>
  cards.reduce((sum, u) => sum + Array.from({ length: u.maxLevels }, (_, n) => core.cost(u, n)!).reduce((a, b) => a + b), 0);

describe('the cards of T6', () => {
  it('fill the line exactly, in steps of at most 30', () => {
    expect(T6.reduce((a, u) => a + u.consolidation * u.maxLevels, 0)).toBeCloseTo(97.65625, 9);
    expect(Math.max(...T6.map((u) => u.consolidation))).toBeLessThanOrEqual(30);
  });

  it('cost 39.1 trillion for the line, 24.8 for the first three, 87.5 for the extras', () => {
    expect(spent(T6.filter((u) => u.consolidation > 0)) / 1e12).toBeCloseTo(39.14, 1);
    expect(spent(T6.filter((u) => FIRST_THREE.includes(u.name))) / 1e12).toBeCloseTo(24.8, 1);
    expect(spent(T6.filter((u) => u.completionist)) / 1e12).toBeCloseTo(87.5, 1);
  });

  it('ask for nothing needed above the mass of the group, and for every extra more than for that', () => {
    for (const u of T6) {
      if (u.completionist) expect(u.initCost).toBeGreaterThan(5e12);
      else expect(core.cost(u, u.maxLevels - 1)!).toBeLessThanOrEqual(5e12);
    }
  });

  it('make Triangulum cheaper than any single Giant and than Andromeda', () => {
    expect(card('Triangulum').initCost).toBeLessThan(card('Council of Giants').initCost);
    expect(card('Council of Giants').initCost).toBeLessThan(card('Andromeda').initCost);
  });

  it.each(both)('change no rate on the way in, for one who comes with %s', (_, a) => {
    const s = inT6(a, 5);
    const before = rates(s);
    s.consolidation = s.consolidationThreshold;
    applyTierUp(s);
    expect(rates(s).mps / before.mps).toBeCloseTo(1, 9);
    expect(rates(s).mpc / before.mpc).toBeCloseTo(1, 9);
  });
});

describe('the same for everyone', () => {
  const gain = (a: Arrival6, name: string) => {
    const s = inT6(a);
    const r0 = rates(s);
    s.levels[name] = 1;
    const r1 = rates(s);
    return [r1.mps - r0.mps, r1.mpc - r0.mpc, r1.aps - r0.aps];
  };

  it.each(T6.filter((u) => u.sameForAll).map((u) => u.name))('%s gives both players what its numbers say', (name) => {
    const u = card(name);
    const want = [u.baseMps + u.addMps, u.addMpc, u.addAps];
    for (const a of [LITTLE6, MUCH6]) {
      gain(a, name).forEach((x, i) => expect(want[i] ? x / want[i] : x + 1).toBeCloseTo(1, 6));
    }
  });

  it.each(both)('and T7 begins with what T6 ended with, for one who came with %s', (_, a) => {
    const s = inT6(a);
    for (const u of T6) s.levels[u.name] = u.maxLevels;
    const now = rates(s);
    const c = runner.composeCarryChain({ mass: 0, levels: s.levels }, 7, UPGRADES, {}, core);
    const carry = { ...c.carry, carryMps: c.carryMps, carryMpc: c.carryMpc, carryAps: c.carryAps };
    const then = core.computeRates(s, [], carry, { baseMpc: P.baseMpc }, UPGRADES);
    for (const k of ['mps', 'mpc', 'aps', 'hand'] as const) expect(then[k] / now[k]).toBeCloseTo(1, 9);
  });
});

describe('the tap of the hand', () => {
  const full = () => {
    const s = inT6(LITTLE6);
    s.levels['Local Group Coupling'] = 9;
    s.mass = 0;
    return s;
  };

  it('adds 27 percent of a second to what the tap cards before it give, once a second however fast one taps', () => {
    const s = full();
    const share = () => { const { mps, mpc, aps, hand } = rates(s); return hand / (mps + aps * mpc); };
    const nine = share();
    s.levels['Local Group Coupling'] = 0;
    expect(nine - share()).toBeCloseTo(0.27, 9);
    s.levels['Local Group Coupling'] = 9;
    const r = rates(s);
    applyClick(s, T6, P, 1);
    const one = s.mass;
    expect(one / (r.mpc + r.hand)).toBeCloseTo(1, 9);
    applyClick(s, T6, P, 9, 0);
    expect((s.mass - one) / (9 * r.mpc)).toBeCloseTo(1, 9);
  });

  it('is nothing for what comes by itself', () => {
    const s = full();
    const r = rates(s);
    applyTick(s, T6, P, 100);
    expect(s.mass / (100 * (r.mps + r.aps * r.mpc))).toBeCloseTo(1, 9);
  });
});

describe('cards that come later', () => {
  it('name only cards that stand above them in the list, so none can wait for ever', () => {
    T6.forEach((u, i) => {
      for (const name of [...(u.after ?? []), ...(u.begun ?? [])]) expect(T6.slice(0, i).map((x) => x.name)).toContain(name);
    });
  });

  it('are not there, not lit and not for sale before their time, however much mass there is', () => {
    const s = rich(LITTLE6);
    const there = () => look(s).open;
    expect(there()).toEqual(T6.map((u) => u.name).filter((n) => n !== 'Andromeda' && !BEYOND.includes(n)));
    for (const n of ['Andromeda', ...BEYOND]) {
      expect(look(s).affordable).not.toContain(n);
      expect(buy(s, n)).toEqual({ ok: false, upgrade: n, reason: 'waits' });
    }
    expect(s.mass).toBe(1e15);
    for (const n of [...FIRST_THREE, 'Magellanic Clouds']) buy(s, n);
    for (let i = 0; i < 7; i++) buy(s, 'Dwarf Galaxies');
    expect(there()).not.toContain('Andromeda');
    buy(s, 'Dwarf Galaxies');
    expect(there()).toContain('Andromeda');
    for (const n of BEYOND) expect(there()).not.toContain(n);
    expect(buy(s, 'Andromeda').ok).toBe(true);
    expect(there().slice(-2)).toEqual(['Triangulum', 'Tidal Streams']);
    expect(buy(s, 'Triangulum').ok).toBe(true);
    expect(there()).toEqual(T6.map((u) => u.name));
  });

  it.each(FIRST_THREE)('Andromeda does not come without one level of %s, and comes with it', (missing) => {
    const s = rich(MUCH6);
    for (const u of T6) if (u.name !== missing && u.name !== 'Andromeda' && !BEYOND.includes(u.name)) buyAll(s, u.name);
    expect(look(s).open).not.toContain('Andromeda');
    expect(buy(s, 'Andromeda')).toEqual({ ok: false, upgrade: 'Andromeda', reason: 'waits' });
    expect(buy(s, missing)).toEqual({ ok: true, upgrade: missing, level: 1 });
    expect(look(s).affordable).toContain('Andromeda');
    expect(buy(s, 'Andromeda').ok).toBe(true);
  });

  it('Tidal Streams come right after Andromeda: nine levels, the same for both, the last one the dearest of the tier', () => {
    const streams = card('Tidal Streams');
    expect(streams.after).toEqual(['Andromeda']);
    const dearest = Math.max(...T6.map((u) => core.cost(u, u.maxLevels - 1)!));
    expect(core.cost(streams, 8)).toBe(dearest);
    expect(dearest / 1e12).toBeCloseTo(8.77, 2);
    for (const [, a] of both) {
      const s = rich(a);
      for (const n of [...FIRST_THREE, 'Magellanic Clouds']) buy(s, n);
      buyAll(s, 'Dwarf Galaxies');
      expect(buy(s, 'Tidal Streams')).toEqual({ ok: false, upgrade: 'Tidal Streams', reason: 'waits' });
      buy(s, 'Andromeda');
      const before = rates(s).mps;
      buyAll(s, 'Tidal Streams');
      expect(s.levels['Tidal Streams']).toBe(9);
      expect((rates(s).mps - before) / (9 * 7e6 * 1.15)).toBeCloseTo(1, 6); // Andromeda raises them too
    }
  });
});

type Pick = (lit: Upgrade[], s: EngineState) => Upgrade | undefined;
const price = (u: Upgrade, s: EngineState) => core.cost(u, s.levels[u.name])!;
const fresh = (lit: Upgrade[], s: EngineState) => lit.find((u) => !s.levels[u.name]);
const fills = (lit: Upgrade[]) => lit.find((u) => u.consolidation > 0);
const PLAYERS: Record<string, Pick> = {
  'the first lit card': (lit) => lit[0],
  'the cheapest': (lit, s) => lit.reduce((a, u) => (price(u, s) < price(a, s) ? u : a)),
  'the dearest': (lit, s) => lit.reduce((a, u) => (price(u, s) > price(a, s) ? u : a)),
  'the extras above all': (lit) => lit.find((u) => u.completionist) ?? lit[0],
  'only what fills the line, and once what it waits for': (lit, s) =>
    fills(lit) ?? lit.find((u) => FIRST_THREE.includes(u.name) && !s.levels[u.name]),
};

// A quarter of an hour every eight hours, one look at the menu a second. Goes on until the line is
// full and `stay` more hours are over; nobody waits longer than forty days.
function play(a: Arrival6, pick: Pick, { taps = 1, stay = 0 } = {}) {
  const s = inT6(a);
  let full = Infinity;
  let cross = NaN;
  let peak = 0;
  for (let t = 0; t < 40 * 24 * HOUR; t += 7.75 * HOUR) {
    for (let i = 0; i < HOUR / 4; i++, t++) {
      applyTick(s, T6, P);
      applyClick(s, T6, P, taps);
      peak = Math.max(peak, s.mass);
      const lit = look(s).affordable;
      const u = lit.length ? pick(T6.filter((x) => lit.includes(x.name)), s) : undefined;
      if (u) buy(s, u.name);
      if (u?.name === 'Andromeda') cross = t;
      if (full === Infinity && s.consolidation + 1e-9 >= s.consolidationThreshold) full = t;
      if (t >= full + stay * HOUR) return { hours: full / HOUR, cross: cross / HOUR, peak, levels: s.levels };
    }
    applyTick(s, T6, P, 7.75 * HOUR);
  }
  return { hours: Infinity, cross: cross / HOUR, peak, levels: s.levels };
}

describe('every way of buying gets through T6', () => {
  it.each(Object.entries(PLAYERS))('%s', (_, pick) => {
    for (const [, a] of both) {
      const r = play(a, pick);
      expect(r.hours).toBeGreaterThan(20);
      expect(r.hours).toBeLessThan(15 * 24);
      expect(r.cross).toBeLessThan(r.hours);
      expect(r.peak).toBeLessThan(5e13);
    }
  });

  it.each(both)('one who first buys one of everything is never stuck, having come with %s', (_, a) => {
    // Waits for whatever is there and not yet begun, and only then fills the line.
    const r = play(a, (lit, s) => fresh(lit, s) ?? (look(s).open.every((n) => s.levels[n]) ? fills(lit) : undefined));
    expect(r.hours).toBeLessThan(15 * 24);
    for (const u of T6) expect(r.levels[u.name]).toBeGreaterThan(0);
  });

  it.each([1, 2, 3, 4, 5, 6])('nor is one who buys at random (%s)', (seed) => {
    let x = seed;
    const random = () => (x = (x * 48271) % 2147483647) / 2147483647;
    for (const [, a] of both) expect(play(a, (lit) => lit[Math.floor(random() * lit.length)]).hours).toBeLessThan(15 * 24);
  });

  it('only one who refuses the first three cards for ever waits in front of Andromeda', () => {
    const r = play(MUCH6, fills);
    expect(r.hours).toBe(Infinity);
    expect(r.cross).toBeNaN();
    expect(r.levels['Dwarf Galaxies']).toBe(8);
  }, HEAVY_RUN_TIMEOUT_MS);

  it.each(both)('leaves the extras-first player more than a day at the top, having come with %s', (_, a) => {
    const r = play(a, PLAYERS['the extras above all']);
    expect(r.hours - r.cross).toBeGreaterThan(24);
  });

  it('hardly faster with ten taps a second than with one', () => {
    const hours = (taps: number) => play(LITTLE6, PLAYERS['the first lit card'], { taps }).hours;
    expect(hours(10)).toBeGreaterThan(0.9 * hours(1));
  }, HEAVY_RUN_TIMEOUT_MS);

  it.each(both)('and nothing runs away in ten days more, for one who came with %s', (_, a) => {
    expect(play(a, PLAYERS['the first lit card'], { stay: 240 }).peak).toBeLessThan(1e15);
  }, HEAVY_RUN_TIMEOUT_MS);

  // With most of the mass in hand: from a real arrival the same takes the panel more than half a minute.
  it('the dev panel can finish the tier', () => {
    const done = finishTier(Object.assign(inT6(MUCH6), { mass: 1.2e14 }))!;
    expect(done.currentTier).toBe(6);
    expect(done.consolidation).toBeCloseTo(97.65625, 9);
    for (const u of T6) if (u.completionist) expect(done.levels[u.name]).toBe(u.maxLevels);
  }, HEAVY_RUN_TIMEOUT_MS);
});

describe('both engines agree on T6', () => {
  const protoT6 = (proto.data.UPGRADES as Upgrade[]).filter((u) => u.tier === 6);

  it('on every number', () => {
    const numbers = (cards: Upgrade[]) => cards.map((u) => Object.fromEntries(Object.entries(u).filter(([k]) => !k.startsWith('desc'))));
    expect(numbers(protoT6)).toEqual(numbers(T6));
    const quieter = (cards: Upgrade[]) => ['Galactic Rotation', 'Stellar Halo', 'Satellite Galaxies']
      .map((n) => cards.find((u) => u.name === n)!).map((u) => [u.maxLevels, u.initCost]);
    expect(quieter(proto.data.UPGRADES)).toEqual(quieter(UPGRADES));
    expect(quieter(UPGRADES)).toEqual([[35, 1.5e8], [35, 2.5e8], [5, 3e12]]);
  });

  it('on which cards are there and what everything gives, in five hundred states', () => {
    let x = 7;
    const random = () => (x = (x * 48271) % 2147483647) / 2147483647;
    let withAndromeda = 0;
    for (let n = 0; n < 500; n++) {
      const s = inT6(n % 2 ? LITTLE6 : MUCH6);
      // Mostly nothing, one level or all of them: that is where cards come.
      for (const u of T6) s.levels[u.name] = [0, 1, u.maxLevels, u.maxLevels, Math.floor(random() * (u.maxLevels + 1))][Math.floor(random() * 5)];
      const open = T6.filter((u) => core.isOpen(u, s.levels, T6)).map((u) => u.name);
      expect(protoT6.filter((u) => proto.core.isOpen(u, s.levels, protoT6)).map((u) => u.name)).toEqual(open);
      if (open.includes('Andromeda')) withAndromeda++;
      const js = proto.core.computeRates(s, protoT6, s.carry, { baseMpc: P.baseMpc }, proto.data.UPGRADES);
      expect(js).toEqual(core.computeRates(s, T6, s.carry, { baseMpc: P.baseMpc }, UPGRADES));
    }
    expect(withAndromeda).toBeGreaterThan(20);
    expect(withAndromeda).toBeLessThan(480);
  });

  // The third has too little to end; it is cut off while it still saves.
  it.each([
    ['completion', 'transition', MUCH6, 1.2e14, 400_000],
    ['threshold', 'threshold_reached', LITTLE6, 5e13, 400_000],
    ['threshold', 'neither', LITTLE6, 3e12, 15_000],
  ] as const)('on a whole run, %s, that ends with %s', (mode, end, a, mass, maxTicks) => {
    const from = () => structuredClone({ tier: 6, mode, carryFrom: { ...a, mass } });
    const run = (engine: Any) => engine.runSimulation({ ...PARAMS, maxTicks }, from());
    const ts = run(runner);
    const js = run(proto.runner);
    expect(ts.headline).toEqual(js.headline);
    expect(ts.finalState).toEqual(js.finalState);
    expect(ts.headline.exitReason ?? 'neither').toBe(end);
    if (end === 'neither') return;
    for (const n of ['Andromeda', ...FIRST_THREE]) expect(ts.finalState.levels[n]).toBeGreaterThan(0);
    for (const u of T6) if (u.completionist) expect(ts.finalState.levels[u.name] > 0).toBe(mode === 'completion');
  }, HEAVY_RUN_TIMEOUT_MS);
});
