// The record of a playthrough and the text the owner sends back (dev/playRecord.ts): played here with the game's own
// engine, it has to say what really happened, and enough of it to play the run again.

import { describe, expect, it } from 'vitest';
import { activeUpgradesFor, applyBuy, applyClick, applyTick, applyTierUp, applyTimeSkip, deriveSnapshot, freshEngineState } from '../../workers/engineCore';
import { DEFAULT_PARAMS } from '../../engine/data';
import { cost, isOpen } from '../../engine/core';
import { UPGRADES, type EngineState } from '../../engine';
import { begin, follow, goOn, weigh, writeOut, type Meanwhile, type PlayRecord } from '../../dev/playRecord';

const BORN = Date.UTC(2026, 11, 28, 9, 0), HOUR = 3600;
const AT_IT: Meanwhile = { played: true, hidden: false, realSec: 0.25, speed: 20, autoClick: false, autoBuy: false, jumping: false, taps: 0, autoTaps: 0, worth: DEFAULT_PARAMS.baseMpc, frameMs: 16.7, step: 0 };
const seen = (s: EngineState, away = 0) => deriveSnapshot(s, activeUpgradesFor(s.currentTier), DEFAULT_PARAMS, 1, false, null, null, away ? { elapsedSec: away, massGained: 0 } : null, 0);
const written = (r: PlayRecord, s: EngineState) => writeOut(r, s, { snapshot: seen(s), copiedAt: new Date(BORN + 5 * HOUR * 1000), device: 'Window 1280 x 720', settings: [], waiting: [] });

/** Plays as many steps of five seconds, one tap a second, always the cheapest card. It goes on a quarter of an hour after
 *  the line is full. */
function play(s: EngineState, r: PlayRecord, steps: number, m: Partial<Meanwhile> = {}): void {
  for (let i = 0; i < steps; i++) {
    const cards = activeUpgradesFor(s.currentTier);
    applyClick(s, cards, DEFAULT_PARAMS, 5, 5);
    applyTick(s, cards, DEFAULT_PARAMS, 5);
    follow(r, seen(s), { ...AT_IT, taps: 5, ...m });
    const next = cards.filter((u) => isOpen(u, s.levels, cards) && cost(u, s.levels[u.name]) !== null).sort((a, b) => cost(a, s.levels[a.name])! - cost(b, s.levels[b.name])!)[0];
    if (next && applyBuy(s, cards, next.name).ok) follow(r, seen(s), { ...AT_IT, ...m, realSec: 0, taps: 0, autoTaps: 0 });
    if (s.tickCount * 1000 > ((s.tierSnapshots[s.currentTier - 1].consolidationHitMs as number | null) ?? Infinity) + 900_000 && applyTierUp(s).ok) {
      follow(r, seen(s), { ...AT_IT, ...m, realSec: 0, taps: 0, autoTaps: 0 });
      weigh(r, s);
    }
  }
}
/** For each tier: how long it took, and how much of that the record can tell. */
const accounts = (r: PlayRecord, s: EngineState) => s.tierSnapshots.map(({ tier, startMs, endMs }) => {
  const t = r.tiers[tier];
  return [((endMs as number | null) ?? s.tickCount * 1000) / 1000 - (startMs as number) / 1000, t && Object.values(t.at).reduce((a, b) => a + b, 0) + t.away + t.jumped];
});
/** What the text says was bought: card, level, hours since its tier began, and by whom. */
function bought(text: string): Array<[name: string, level: number, hours: number, by: string]> {
  return text.split('THE CARDS')[1].split('\n').flatMap((line) => {
    const [, name, level, times] = /^ {2}(.*) (\d+): (.*)$/.exec(line) ?? [];
    if (!name) return [];
    const each = times.split(' ').flatMap((one) => { const [, at, by, many] = /^([\d.]+)([aju]?)(?:\*(\d+))?$/.exec(one)!; return Array.from({ length: +(many ?? 1) }, () => [+at, by] as const); });
    return each.map(([hours, by], i): [string, number, number, string] => [name, +level - each.length + 1 + i, hours, by]);
  });
}

describe('the record of a playthrough', () => {
  const s = freshEngineState(BORN), r = begin(s, 'aaa');
  play(s, r, 40_000);
  weigh(r, s);
  const text = written(r, s);

  it('has every level that was bought, and when', () => {
    const all = bought(text);
    expect(all.length).toBe(r.bought.length);
    for (const { name, tier } of UPGRADES) {
      const began = (s.tierSnapshots[tier! - 1]?.startMs as number ?? 0) / 1000, real = r.bought.filter(([n]) => n === name), told = all.filter(([n]) => n === name);
      expect(real.length, name).toBe(s.levels[name]);
      told.forEach(([, level, hours, by], i) => {
        expect([level, by]).toEqual([real[i][1], '']);
        expect(Math.abs(hours * HOUR - (real[i][2] - began)), `${name} ${level}`).toBeLessThan(20);
      });
    }
  });

  it('says how far the game is, and how long each tier took', () => {
    expect(s.currentTier).toBeGreaterThanOrEqual(3);
    expect(text).toContain(`T${s.currentTier} `);
    expect(text).toContain('Followed from the start.');
    for (const { tier, startMs, endMs } of s.tierSnapshots as unknown as Array<Record<string, number | null>>)
      if (endMs !== null) expect(text).toContain(`T${tier}: lasted ${+((endMs! - startMs!) / 3.6e6).toFixed(3)}`);
  });

  it('counts time, taps and mass once', () => {
    const all = Object.values(r.tiers), sum = (of: (t: (typeof all)[number]) => number) => all.reduce((n, t) => n + of(t), 0);
    expect(sum((t) => t.at[20])).toBe(s.tickCount);
    expect(sum((t) => t.taps)).toBe(s.totalClicks);
    expect(sum((t) => t.byTaps) / s.massGainedClicks).toBeCloseTo(1, 9);
    expect(sum((t) => t.byItself) / (s.massGainedPassive + s.massGainedAuto)).toBeCloseTo(1, 9);
  });

  it('is enough to play the run again', () => {
    const again = freshEngineState(BORN), cards = bought(text), tierOf = (name: string) => UPGRADES.find((u) => u.name === name)!.tier!;
    for (const [, n, long, taps] of text.matchAll(/^T(\d+): (?:lasted|so far) ([\d.]+).*\n.* taps (\d+) by hand/gm)) {
      const ends = Math.round(+long * HOUR), active = activeUpgradesFor(+n), began = again.tickCount;
      // A tap of the hand each time so many seconds have passed; with every purchase, what has come until then.
      const until = (at: number) => {
        const sec = Math.max(0, Math.round(at) - (again.tickCount - began)), hits = (sec * +taps) / ends;
        applyTick(again, active, DEFAULT_PARAMS, sec);
        applyClick(again, active, DEFAULT_PARAMS, hits, Math.min(hits, sec));
      };
      for (const [name, , hours] of cards.filter(([of]) => tierOf(of) === +n).sort((a, b) => a[2] - b[2])) {
        until(hours * HOUR);
        const price = cost(active.find((u) => u.name === name)!, again.levels[name])!;
        // Seconds are rounded in the text, so a card can come a moment before it can be paid.
        expect(again.mass, `${name} at ${hours}`).toBeGreaterThan(0.9 * price);
        again.mass = Math.max(again.mass, price);
        expect(applyBuy(again, active, name).ok, name).toBe(true);
      }
      until(ends);
      if (+n < s.currentTier) expect(applyTierUp(again).ok).toBe(true);
    }
    expect(again.levels).toEqual(s.levels);
    expect(again.tickCount / s.tickCount).toBeCloseTo(1, 3);
    expect((again.massGainedClicks + again.massGainedPassive + again.massGainedAuto) / (s.massGainedClicks + s.massGainedPassive + s.massGainedAuto)).toBeCloseTo(1, 2);
  });

  it('is short enough to paste', () => expect(text.length).toBeLessThan(12_000));

  it('tells who bought, how fast the clock ran and that Auto-click was on', () => {
    const s2 = freshEngineState(BORN), r2 = begin(s2, 'aaa');
    play(s2, r2, 200, { autoClick: true, autoTaps: 5 });
    play(s2, r2, 200, { speed: 60, autoBuy: true });
    const said = written(r2, s2);
    expect(said).toContain('(20x 0.278, 60x 0.278)');
    expect(said).toContain('auto-click 0.278');
    expect(said).toContain('taps 1000 by hand, 1000 by auto-click');
    expect(new Set(bought(said).map(([, , , by]) => by))).toEqual(new Set(['', 'a']));
  });
});

describe('a record that was interrupted', () => {
  const begun = () => {
    const s = freshEngineState(BORN), r = begin(s, 'aaa');
    play(s, r, 300);
    return { s, r };
  };
  const waits = (s: EngineState, sec: number) => applyTick(s, activeUpgradesFor(s.currentTier), DEFAULT_PARAMS, sec);

  it('goes on when the page opens again: the time between is time away, and then it is another visit', () => {
    const { s, r } = begun(), played = r.tiers[1].at[20];
    waits(s, 9 * HOUR);
    const again = goOn(JSON.parse(JSON.stringify(r)) as PlayRecord, s, 'bbb');
    expect(again.tiers[1].away).toBe(9 * HOUR);
    follow(again, seen(s), AT_IT);
    waits(s, 5);
    follow(again, seen(s), AT_IT);
    expect([again.tiers[1].visits, again.tiers[1].away, again.tiers[1].at[20]]).toEqual([2, 9 * HOUR, played + 5]);
    expect(written(again, s)).toContain(`build aaa, bbb from ${+((s.tickCount - 5) / HOUR).toFixed(3)} h`);
  });

  it('counts a hidden page as time away, and a short look elsewhere as the same visit', () => {
    const { s, r } = begun(), t = r.tiers[1];
    waits(s, 300);
    follow(r, seen(s), { ...AT_IT, played: false });
    waits(s, 1);
    follow(r, seen(s, 301), AT_IT);
    waits(s, 1);
    follow(r, seen(s), AT_IT);
    expect([t.away, t.visits]).toEqual([301, 1]);
  });

  it('counts the time in which the page slept as time away, also if nobody says so', () => {
    const { s, r } = begun(), t = r.tiers[1], before = { ...t, at: { ...t.at } };
    waits(s, 8 * HOUR);
    follow(r, seen(s), { ...AT_IT, realSec: 8 * HOUR });
    waits(s, 5);
    follow(r, seen(s), AT_IT);
    expect([t.away, t.visits, t.at[20] - before.at[20], t.real - before.real]).toEqual([8 * HOUR, 2, 5, 0.25]);
  });

  it('does not say anybody was in front of it while a dev tool played on in a hidden page', () => {
    const { s, r } = begun(), t = r.tiers[1], real = t.real;
    play(s, r, 72, { hidden: true });
    expect([t.real, t.hidden]).toEqual([real, 360]);
    expect(written(r, s)).toContain('of it with the page hidden 0.1 ');
  });

  it('finds what was bought just before the page closed', () => {
    const { s, r } = begun(), had = r.bought.length, cards = activeUpgradesFor(1);
    s.mass = 1e6;
    const next = cards.find((u) => isOpen(u, s.levels, cards) && applyBuy(s, cards, u.name).ok)!;
    goOn(r, s, 'aaa');
    expect(r.bought.slice(had)).toEqual([[next.name, s.levels[next.name], r.tick, 'unseen']]);
  });

  it('forgets what an older save of the same universe does not know yet', () => {
    const { s, r } = begun(), older = JSON.parse(JSON.stringify(s)) as EngineState;
    play(s, r, 200);
    expect(follow(r, seen(older), AT_IT)).toBe(false);
    goOn(r, older, 'aaa');
    expect(bought(written(r, older)).length).toBe(Object.values(older.levels).reduce((a, b) => a + b, 0));
    for (const [lasted, told] of accounts(r, older)) expect(told).toBeCloseTo(lasted, 6);
    expect(r.tiers[1].taps).toBe(older.totalClicks);
  });

  it('says what a tap was worth, also after it is as usual again', () => {
    const { s, r } = begun();
    play(s, r, 10, { worth: 0.01 });
    play(s, r, 10);
    expect(written(r, s)).toMatch(/\nA tap was worth 0\.0012, 0\.01 from [\d.]+ h, 0\.0012 from [\d.]+ h\n/);
  });

  it('says so when it began in the middle, and still knows the tiers before', () => {
    const { s } = begun(), whole = begin(freshEngineState(BORN), 'aaa');
    play(s, whole, 3000);
    const r = begin(s, 'aaa');
    play(s, r, 10);
    const said = written(r, s);
    expect(said).toContain(`Followed only from ${+(r.since / HOUR).toFixed(3)} h on`);
    expect(said).toMatch(/T1: lasted [\d.]+/);
    expect(said).toMatch(/\nT1\n {2}Solar Wind \d+\n/);
  });
});

describe('a jump of the panel', () => {
  it('counts for the tiers it went through, each as long as it lasted', () => {
    const before = freshEngineState(BORN), r = begin(before, 'aaa');
    play(before, r, 60);
    weigh(r, before);
    const { byTaps, byItself } = r.tiers[1], s = applyTimeSkip(before, 2 * HOUR, { cpm: 60, allowPurchases: true, mode: 'completion', saveVpcThreshold: 1.5 }).state;
    follow(r, seen(s), { ...AT_IT, jumping: true });
    weigh(r, s);
    expect(s.currentTier).toBe(3);
    for (const [lasted, told] of accounts(r, s)) expect(told).toBeCloseTo(lasted, 6);
    // Nobody has tapped in it.
    expect([r.tiers[1].byTaps, r.tiers[1].byItself, r.tiers[3].byTaps, r.tiers[3].byItself]).toEqual([byTaps, byItself, 0, 0]);
    for (const [name, , hours] of bought(written(r, s)))
      expect(hours * HOUR, name).toBeLessThan(accounts(r, s)[UPGRADES.find((u) => u.name === name)!.tier! - 1][0] + 20);
  });

  it('says that it has filled the line, which the save does not know', () => {
    const s = freshEngineState(BORN), r = begin(s, 'aaa');
    while (s.consolidation < s.consolidationThreshold - 1e-9) play(s, begin(s, 'aaa'), 1);
    s.tierSnapshots[0].consolidationHitMs = null;
    follow(r, seen(s), { ...AT_IT, jumping: true });
    expect(written(r, s)).toContain(`line full after ${+(s.tickCount / HOUR).toFixed(3)}j`);
  });
});
