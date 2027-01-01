// Plays the game from the first second of T1 to the end of T7 with the game's own engine (copy/game/src): computeLiveRates,
// applyTick, applyClick, applyBuy, applyTierUp, and the rules of engine/story.ts. Between two things that can happen it takes one
// step, because nothing but a purchase changes the rates.
import * as core from '../copy/game/src/engine/core';
import * as strategy from '../copy/game/src/engine/strategy';
import { UPGRADES, DEFAULT_PARAMS as P } from '../copy/game/src/engine/data';
import { BUYER_PROFILES } from '../copy/game/src/engine/profiles';
import type { EngineState, Upgrade } from '../copy/game/src/engine/types';
import { activeUpgradesFor, applyBuy, applyClick, applyTick, applyTierUp, computeLiveRates, freshEngineState } from '../copy/game/src/workers/engineCore';
import * as story from '../copy/game/src/engine/story';

export const H = 3600, D = 86400;
export function rng(seed: number) { let a = (seed * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const costOf = (u: Upgrade, s: EngineState) => core.cost(u, s.levels[u.name] || 0);
const gateOpen = (s: EngineState) => s.consolidation + 1e-9 >= s.consolidationThreshold;
export const income = (s: EngineState) => { const { mps, mpc, aps } = computeLiveRates(s, activeUpgradesFor(s.currentTier), P); return mps + aps * mpc; };

export interface Buyer { plan?: string; pick?: (lit: Upgrade[], s: EngineState, open: Upgrade[], r: () => number) => Upgrade | null | undefined; all?: boolean }
const lowest = (l: Upgrade[], f: (u: Upgrade) => number) => l.length ? l.reduce((a, b) => (f(b) < f(a) ? b : a)) : undefined;
const gain = (u: Upgrade, s: EngineState) => { const cards = activeUpgradesFor(s.currentTier), before = income(s); s.levels[u.name]++; const after = computeLiveRates(s, cards, P); s.levels[u.name]--; return after.mps + after.aps * after.mpc - before; };
/** Waits for the one it has chosen. */
const waitsFor = (u: Upgrade | undefined, s: EngineState) => (u && s.mass >= costOf(u, s)! ? u : undefined);
export const BUYERS: Record<string, Buyer> = {
  'needed': { plan: 'thr-hoarder' }, 'needed, quick': { plan: 'thr-rusher' }, 'all': { plan: 'comp-hoarder' }, 'all, quick': { plan: 'comp-rusher' },
  'cheapest': { pick: (lit, s) => lowest(lit, (u) => costOf(u, s)!) },
  'first lit': { pick: (lit) => lit[0] },
  'last lit': { pick: (lit) => lit.at(-1) },
  'dearest': { pick: (lit, s) => lowest(lit, (u) => -costOf(u, s)!) },
  'any': { pick: (lit, _s, _o, r) => lit[Math.floor(r() * lit.length)] },
  'best': { pick: (_l, s, open) => waitsFor(lowest(open, (u) => -gain(u, s) / costOf(u, s)!), s) },
  'worst': { pick: (_l, s, open) => waitsFor(lowest(open, (u) => gain(u, s) / costOf(u, s)!), s) },
  'extras first': { pick: (lit) => lit.find((u) => u.completionist) ?? lit[0] },
};
export interface Day { hours: number[]; len: number; first?: number }
export const DAYS: Record<string, Day> = {
  three: { hours: [8, 14, 21], len: 900 }, two: { hours: [8, 20], len: 900 }, one: { hours: [20], len: 900 }, long: { hours: [8, 14, 21], len: 2400 },
  short3: { hours: [8, 14, 21], len: 180 }, short1: { hours: [20], len: 180 }, glance: { hours: [8, 14, 21], len: 50 }, hours: { hours: [8, 14, 21], len: 7200 },
};
export interface Habit {
  day: keyof typeof DAYS | string;
  /** T1 to T6, and T7 if it is not said otherwise. */
  buyer: string;
  buyer7?: string;
  /** Seconds of each visit in which the hand taps, once a second. */
  tap?: number;
  perSec?: number;
  /** An auto-clicker: 'night' runs on for nine hours after the last visit of a day, 'always' never stops. It taps at one place. */
  clicker?: 'night' | 'always';
  /** Every group is caught. */
  groups?: boolean;
  /** Seconds between two purchases in T7. */
  pause?: number;
  /** Nobody ever leaves: one visit without an end. */
  marathon?: boolean;
  /** Days away once half of T7 is bought. */
  away?: number;
  /** Days waited in front of the full line of T6. */
  waited?: number;
}
/** A universe at some moment of a visit. */
export interface At { s: EngineState; cal: number; left: number; i: number; ok: boolean }

const pickOf = (b: Buyer) => {
  if (b.pick) return { decide: (s: EngineState, open: Upgrade[], r: () => number) => { const lit = open.filter((u) => s.mass >= (costOf(u, s) ?? Infinity) * (1 - 1e-9)); return lit.length || b === BUYERS.best || b === BUYERS.worst ? b.pick!(lit, s, open.filter((u) => costOf(u, s) != null), r) : null; }, again: Infinity };
  const { path, saveVpcThreshold } = BUYER_PROFILES[b.plan!];
  return { again: 10, decide: (s: EngineState, open: Upgrade[]) => {
    const a = strategy.decideAction(s, { cpm: 60, engagement: 1, saveVpcThreshold, consolidationThreshold: s.consolidationThreshold, baseMpc: P.baseMpc, baseMps: 0, carry: s.carry, carryMps: s.carry.carryMps, carryMpc: s.carry.carryMpc, carryAps: s.carry.carryAps,
      synergyProviders: providers(s.currentTier), mode: path, longSaveTimeThresholdSec: 90, longSaveTolerance: 1.05 }, open);
    return a.action === 'buy' ? open.find((u) => u.name === a.upgrade) : a.action === 'transition' ? 'up' as const : null; } };
};
const byTier: Record<number, Upgrade[]> = {};
function providers(tier: number) { return byTier[tier] ??= UPGRADES.filter((u) => u.tier === tier || u.synergies.some((x) => UPGRADES.find((y) => y.name === x.target)?.tier === tier)); }

export interface Visit { tier: number; n: number; at: number; wait: number; buys: string[]; times: number[]; groups: number; mass0: number; fullNoButton: number; bow?: boolean; flight?: boolean; up?: boolean; asleep?: boolean }
export interface Result { ok: boolean; end: At; visits: Visit[]; t: { entered: number; flight: number; full: number; bow: number; left: number }; peak: number; income0: number; income1: number; mass0: number; mass1: number; hand0: number; hand1: number; log: Array<{ name: string; level: number; cost: number; at: number; visit: number; income: number; taps: number }>; taps: number; tapTimes: number[] }

const handSec = (s: EngineState) => { const r = computeLiveRates(s, activeUpgradesFor(s.currentTier), P); return (r.hand + r.mpc) / (r.mps + r.aps * r.mpc); };

/** From `from`, or from the first second of T1, until tier `last` is done. */
export function play(habit: Habit, i: number, last: 6 | 7, from?: At, maxDays = 200): Result {
  const day = DAYS[habit.day], r = rng(77 + i), r2 = rng(900 + i), always = habit.clicker === 'always' || habit.marathon;
  let s = from ? structuredClone(from.s) : freshEngineState(0), cal = from ? from.cal : (([10, 17, 20][i % 3]) + (r() - .5) * 2) * H;
  for (const u of UPGRADES) s.levels[u.name] ??= 0;
  const t0 = cal, upTo = (t: number) => { const b = BUYERS[t === 7 ? habit.buyer7 ?? 'cheapest' : habit.buyer]; return pickOf(b); };
  let buyer = upTo(s.currentTier), st = story.begins(s.tickCount), began = false;
  const out: Result = { ok: false, end: null!, visits: [], t: { entered: NaN, flight: NaN, full: NaN, bow: NaN, left: NaN }, peak: 0, income0: 0, income1: 0, mass0: 0, mass1: 0, hand0: 0, hand1: 0, log: [], taps: 0, tapTimes: [] };
  const wait = (cal: number): { wait: number; late: boolean } => { for (let d = Math.floor(cal / D); ; d++) for (const h of day.hours) { const at = d * D + h * H; if (at > cal + (habit.clicker === 'night' ? .75 : 2) * H) return { wait: Math.max(habit.clicker === 'night' ? .5 * H : 0, at - cal + (r() - .5) * 2 * H), late: h === Math.max(...day.hours) }; } };
  const enter = () => { began = true; st = { ...story.begins(s.tickCount), visit: 1 }; out.t.entered = cal; out.mass0 = s.mass; out.income0 = income(s); out.hand0 = handSec(s); };
  const tick = (sec: number, taps: number) => { const cards = activeUpgradesFor(s.currentTier); applyTick(s, cards, P, sec); if (taps) { applyClick(s, cards, P, taps * sec, Math.min(taps, 1) * sec); if (began) out.taps += sec * Math.min(1, taps); } cal += sec; };
  if (from && s.currentTier === 6) { if (habit.waited) { tick(habit.waited * D, 0); } if (!applyTierUp(s).ok) throw Error('not at the gate'); buyer = upTo(7); enter(); }
  let late = false, rest = from ? from.left : day.first ?? H, first = true, back = false;
  for (let n = 1; cal - t0 < maxDays * D; n++) {
    let w = 0;
    if (!first) {
      const x = wait(cal); w = x.wait; late = x.late;
      if (habit.away && !back && s.currentTier === 7 && story.bought(s.levels) >= 16) { w += habit.away * D; back = true; }
      tick(w, always ? 1 : 0); rest = day.len;
    }
    if (began) st = story.sign(st, s.tickCount);
    const v: Visit = { tier: s.currentTier, n: st.visit, at: cal, wait: w, buys: [], times: [], groups: 0, mass0: s.mass, fullNoButton: 0 }; out.visits.push(v);
    first = false;
    const open0 = cal, end = habit.marathon ? Infinity : cal + rest, tapEnd = always && !(habit.marathon && !habit.perSec) ? Infinity : cal + (habit.tap ?? 0);
    let busy = began && n === 1 ? cal + 60 : cal, lastBuy = cal; // the way into T7
    while (cal < end) {
      const tier = s.currentTier, cards = activeUpgradesFor(tier), open = cards.filter((u) => core.isOpen(u, s.levels, cards)), tapping = cal < tapEnd || (tier < 3 && habit.tap) ? habit.perSec ?? 1 : tier < 7 && !habit.tap ? P.perTierEngagement[tier] : 0;
      if (began) { out.peak = Math.max(out.peak, s.mass); if (habit.marathon) { const was = st.visit; st = story.sign(st, s.tickCount); if (st.visit !== was) { v.n = st.visit; } } }
      // going on
      const full = gateOpen(s);
      if (tier === 7 && full && !(out.t.full > 0)) out.t.full = cal;
      if (tier === 7 && full && story.mayLeaveT7(st) && cal >= busy) { out.t.left = cal; out.income1 = income(s); out.mass1 = s.mass; out.hand1 = handSec(s); out.ok = true; v.up = true; out.end = { s, cal, left: end - cal, i, ok: true }; return out; }
      if (tier < 7 && full && !buyer.decide.length) { /* never */ }
      let did = false;
      if (cal >= busy) {
        const d = buyer.decide(s, open, r2) as Upgrade | 'up' | null | undefined, leaves = full && tier < 7 && (d === 'up' || (!BUYERS[habit.buyer].plan && (!BUYERS[habit.buyer].all || open.every((u) => costOf(u, s) == null))));
        if (leaves) {
          if (tier === last) { out.ok = true; out.end = { s, cal, left: end - cal, i, ok: true }; return out; }
          applyTierUp(s); buyer = upTo(s.currentTier); did = true; if (s.currentTier === 7) { enter(); busy = cal + 60; }
        } else if (d && d !== 'up') {
          const cost = costOf(d, s)!;
          if (applyBuy(s, cards, d.name).ok) {
            did = true; lastBuy = cal; if (tier === 6) out.log.push({ name: d.name, level: s.levels[d.name], cost, at: cal, visit: out.visits.length, income: 0, taps: 0 });
            if (tier === 7) { st = story.sign(st, s.tickCount); v.buys.push(d.name); v.times.push(cal - open0); busy = cal + (habit.pause ?? 10); out.log.push({ name: d.name, level: s.levels[d.name], cost, at: cal, visit: st.visit, income: income(s), taps: out.taps }); if (d.name === story.FLIGHT_CARD) { st = story.flew(st); v.flight = true; out.t.flight = cal; busy = cal + 60; } }
          }
        }
      }
      // the bow: after the first minute of the visit, and a minute without a purchase
      let dueIn = Infinity;
      if (tier === 7 && began) {
        const seen = { ...st, seen: s.tickCount }; // somebody is there and moves now and then
        if (!st.bow && story.bowIsDue(seen, s)) { st = { ...st, due: st.due || st.visit }; const quiet = story.quietFor(st); dueIn = Math.max(0, open0 + quiet - cal, lastBuy + quiet - cal); if (dueIn === 0 && cal >= busy - (habit.pause ?? 10)) { st = story.lose(st); v.bow = true; out.t.bow = cal; busy = cal + 80; continue; } }
        if (full && !story.mayLeaveT7(st)) v.fullNoButton = end === Infinity ? 0 : end - cal;
      }
      if (did) { if (s.currentTier < 7) tick(1, tapping); continue; }
      // until something can change
      const { mps, mpc, aps, hand } = computeLiveRates(s, activeUpgradesFor(s.currentTier), P), per = mps + aps * mpc + tapping * mpc + (tapping ? hand : 0);
      const now = activeUpgradesFor(s.currentTier).filter((u) => core.isOpen(u, s.levels, activeUpgradesFor(s.currentTier))).map((u) => costOf(u, s) ?? Infinity).filter((c) => c > s.mass).map((c) => (c - s.mass) / per);
      const group = tier === 7 && began && habit.groups ? st.next : Infinity;
      const step = Math.max(1, Math.ceil(Math.min(...now, end - cal, cal < tapEnd ? tapEnd - cal : Infinity, busy > cal ? busy - cal : Infinity, buyer.again, dueIn || 1, group, habit.marathon ? 60 : Infinity)));
      const sec = Math.min(step, Math.max(1, Math.ceil(end - cal)));
      tick(sec, tapping);
      if (tier === 7 && began) { st = { ...st, next: st.next - sec }; if (st.next <= 0) { st = { ...st, groups: st.groups + 1, next: story.GROUP_EVERY }; v.groups++; if (habit.groups) s.mass += story.GROUP_WORTH * income(s); } }
    }
    // the clicker alone at night, at one place: no sign of a person
    if (habit.clicker === 'night' && late) tick(9 * H, 1);
  }
  out.end = { s, cal, left: 0, i, ok: false };
  return out;
}
