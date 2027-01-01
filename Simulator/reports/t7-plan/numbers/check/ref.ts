// My own player for T7, second by second, with the rules as the PLAN writes them (§5, §7, §8, §13, §14), not as play.ts simplifies them:
// the line about the bow is owed from a minute after the flight and has to be heard; the loss needs a purchase or a line in its visit;
// Virgo's last line is said at the earliest a visit after the loss, and Consolidate waits for it.
import fs from 'node:fs';
import { UPGRADES, DEFAULT_PARAMS as P } from '../copy/game/src/engine/data';
import * as core from '../copy/game/src/engine/core';
import { activeUpgradesFor, applyBuy, applyTierUp, computeLiveRates } from '../copy/game/src/workers/engineCore';
import type { EngineState } from '../copy/game/src/engine/types';
export const H = 3600, D = 86400, T7 = activeUpgradesFor(7);
export function rng(seed: number) { let a = (seed * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export interface Session { at: number; len: number }
export interface Opt {
  sessions: (r: () => number, from: number) => Session[];      // from = calendar second of the arrival
  pick?: 'cheap' | 'any' | 'm87last' | 'dear'; pause?: (r: () => number) => number;
  taps?: number;            // a second, all the session
  stillAfter?: boolean;     // hands rest, so quiet lines can come
  clicker?: 'same' | 'moves'; // runs when nobody is there
  greetAgain?: boolean;     // question 7: yes (true) or each only once
  needsWord?: boolean;      // the loss needs a purchase or a line in its visit (plan: yes)
  attention?: number;       // after so many seconds without anything to buy the person puts the phone down but leaves it on (never: undefined)
}
export interface Out { ok: boolean; why: string; days: number; flight: number; told: number; bow: number; full: number; left: number; visits: number; most: number; first: number; sitting: number; bowAbsent: number; flightToBow: number; bowToLeave: number; buysAtBow: number; waitFull: number; silentVisits: number; mass: number; bowInNight: boolean; log: string[] }
const words = (s: string) => s.split(/\s+/).length, lasts = (n: number) => .4 + .115 * n + Math.max(8, .5 * n) + 4 + 1.2, heard = (n: number) => 1 + .26 * n;
const LINE: Record<string, number> = { arrival: 23, 'Local Sheet': 28, 'Fornax Cluster': 24, 'Virgo Cluster': 29, bow: 24, virgoLast: 15, greet: 13, q1: 20, q2: 24, q3: 17, q4: 17 }; void words;
export function playT7(from: EngineState, cal0: number, o: Opt, seed: number): Out {
  const s = structuredClone(from), r = rng(seed); for (const u of UPGRADES) s.levels[u.name] ??= 0;
  applyTierUp(s); const log: string[] = [];
  const t0 = cal0; let now = 0; // seconds since arrival
  let visit = 1, began = 0, seen = 0; const sign = () => { if (now - seen >= H || now - began >= 3 * H) { visit++; began = now; wordInVisit = false; quietSaid = false; } seen = now; };
  let wordInVisit = false, quietSaid = false, flightV = 0, bowV = 0, lastGreet = -Infinity, greets = 0;
  const t = { flight: NaN, told: NaN, bow: NaN, full: NaN, left: NaN };
  const due: Array<{ of: string; from: number }> = []; let said: { of: string; heardAt: number; until: number } | null = null, lastEvent = 0, quiet = new Set<string>(), shortVisits = 0, dueSince = 0;
  let rate = 0, tap = 0; const re = () => { const x = computeLiveRates(s, T7, P); rate = x.mps + x.aps * x.mpc; tap = x.hand + x.mpc; }; re();
  const bought = () => T7.reduce((n, u) => n + s.levels[u.name], 0);
  const perVisit: number[] = []; let most = 0, sitting = 0, sittingV = 0, waitFull = 0, silent = 0, bowAbsent = 0, buysAtBow = 0, night = false, firstV = 0;
  const buysOfVisit: Record<number, number> = {};
  const sessions = o.sessions(r, cal0);
  const away = (sec: number, clicks: boolean) => { s.mass += rate * sec; if (clicks) s.mass += sec * tap; now += sec; };
  let busy = 40; due.push({ of: 'arrival', from: 33 });
  const out = (ok: boolean, why: string): Out => ({ ok, why, days: t.left / D, ...t, visits: visit, most: Math.max(0, ...Object.values(buysOfVisit)), first: buysOfVisit[1] ?? 0, sitting, bowAbsent, flightToBow: t.bow - t.flight, bowToLeave: t.left - t.bow, buysAtBow, waitFull, silentVisits: silent, mass: s.mass, bowInNight: night, log });
  for (const [k, se] of sessions.entries()) {
    const start = se.at; if (start > now) { const gap = start - now;
      if (o.clicker === 'moves') { // it taps at ever other places: a person, to the game
        const end = now + gap; while (now < end) { const d = Math.min(60, end - now); away(d, true); sign(); if (lossIsDue() && !lossTry(true)) { /**/ } }
      } else away(gap, o.clicker === 'same'); 
      if (said && said.heardAt > start - gap) { if (said.of !== 'greet' && !said.of.startsWith('q')) due.unshift({ of: said.of, from: 0 }); } said = null; }
    const end = now + se.len; if (k) { const was = visit, gone = now - seen; sign(); if (visit !== was) { /* new */ }
      if (gone >= H && t0 + now - lastGreet >= D * .999 && ((o.greetAgain !== false && o.greetAgain as any !== 'never') || greets < (o.greetAgain as any === 'never' ? 0 : 2))) { lastGreet = t0 + now; greets++; due.unshift({ of: 'greet', from: now + 2.5 }); } busy = now + 2; }
    sitting = 0; sittingV = 0; let boredSince = NaN, dueSession = 0;
    while (now < end) {
      const cards = T7.filter((u) => core.cost(u, s.levels[u.name]) != null), lit = cards.filter((u) => s.mass >= core.cost(u, s.levels[u.name])! * (1 - 1e-9));
      const absent = o.attention !== undefined && now - (Number.isNaN(boredSince) ? now : boredSince) > o.attention;
      if (lit.length) boredSince = NaN; else if (Number.isNaN(boredSince)) boredSince = now;
      if (!absent && (o.taps || now % 20 === 0)) sign();
      // going on
      const full = bought() === 32; if (full && !(t.full >= 0)) t.full = now;
      if (full && !absent && bowV && visit > bowV && !due.some((d) => d.of === 'virgoLast') && said?.of !== 'virgoLast' && now >= busy) { t.left = now; return out(true, ''); }
      if (full && !(bowV && visit > bowV)) waitFull++;
      // buying
      if (now >= busy && lit.length && !absent) {
        const pool = o.pick === 'm87last' ? lit.filter((u) => u.name !== 'Messier 87' || bought() === 31) : lit;
        if (pool.length) { const by = (f: (c: number) => number) => pool.reduce((a, b) => (f(core.cost(b, s.levels[b.name])!) < f(core.cost(a, s.levels[a.name])!) ? b : a));
          const u = o.pick === 'any' ? pool[Math.floor(r() * pool.length)] : o.pick === 'dear' ? by((c) => -c) : by((c) => c);
          if (!applyBuy(s, T7, u.name).ok) throw Error('no'); re(); sign(); lastEvent = now; wordInVisit = true; buysOfVisit[visit] = (buysOfVisit[visit] ?? 0) + 1; busy = now + (o.pause ? o.pause(r) : 10);
          if (u.name === 'Messier 87') { t.flight = now; flightV = visit; busy = now + 30; due.push({ of: 'bow', from: now + 90 }); said = null; }
          else if (s.levels[u.name] === 1) due.push({ of: u.name, from: now });
          if (u.name === 'Virgo Cluster' && s.levels[u.name] === 15) due.push({ of: 'virgoLast', from: Infinity }); } }
      // the narrator
      if (said) { if (now >= said.heardAt) { const i = due.findIndex((d) => d.of === said!.of); if (i >= 0) due.splice(i, 1); if (said.of === 'bow' && !(t.told >= 0)) t.told = now; } if (now >= said.until) { said = null; lastEvent = now; } }
      if (!said && now >= busy - 9 && bowV !== visit) {
        for (const d of due) if (d.of === 'virgoLast' && bowV && visit > bowV) d.from = 0;
        const d = due.find((d) => now >= d.from); if (d) { said = { of: d.of, heardAt: now + heard(LINE[d.of]), until: now + lasts(LINE[d.of]) }; wordInVisit = true; }
        else if (!quietSaid && !o.taps && !absent && now - lastEvent >= 60) { const q = ['q1', 'q2', ...(s.levels['Messier 87'] ? ['q4'] : [])].find((x) => !quiet.has(x)), n = bowV && visit > bowV && !quiet.has('q3') ? 'q3' : q; if (n) { quiet.add(n); quietSaid = true; said = { of: n, heardAt: now + heard(LINE[n]), until: now + lasts(LINE[n]) }; wordInVisit = true; } }
      }
      // the loss
      if (lossIsDue()) { dueSession++; if (dueSince !== visit) { dueSince = visit; shortVisits++; } const q = dueSession > 180 || shortVisits > 3 ? 10 : 60;
        if (now - began >= q && now - lastEvent >= q && !said && now >= busy && now - seen < 180) lossTry(absent); }
      s.mass += rate + (o.taps && !absent ? (o.taps >= 1 ? tap : o.taps * tap) : o.clicker ? tap : 0); now++;
    }
    if (!buysOfVisit[visit]) silent++;
  }
  function lossIsDue() { return !bowV && flightV > 0 && visit > flightV && bought() >= 24 && t.told >= 0 && (o.needsWord === false || wordInVisit); }
  function lossTry(absent: boolean) { bowV = visit; t.bow = now; busy = now + 25; lastEvent = now + 25; bowAbsent = absent ? 1 : 0; buysAtBow = bought(); const h = ((t0 + now) % D) / H; night = o.clicker === 'moves' && absent && (h < 7 || h > 22.5); return true; }
  void perVisit; void most; void sittingV; void firstV;
  return out(false, `bought ${bought()} flight ${flightV} told ${t.told} bow ${bowV} visit ${visit} due ${due.map((d) => d.of)}`);
}
const load = (w: string) => (JSON.parse(fs.readFileSync(`players/${w}.json`, 'utf8')) as Array<{ s: EngineState; cal: number; left: number }>);
const day = (hours: number[], len: (r: () => number) => number, jitter = 1) => (r: () => number, from: number) => { const l: Session[] = [{ at: 0, len: len(r) }]; for (let d = Math.floor(from / D); d < Math.floor(from / D) + 60; d++) for (const h of hours) { const at = d * D + h * H + (r() - .5) * 2 * jitter * H - from; if (at > l.at(-1)!.at + l.at(-1)!.len + 600) l.push({ at: Math.floor(at), len: Math.floor(len(r)) }); } return l; };
const gaps = (gap: (r: () => number) => number, len: (r: () => number) => number, n = 400) => (r: () => number, from: number) => { const l: Session[] = [{ at: 0, len: Math.floor(len(r)) }]; for (let i = 0; i < n; i++) { let at = l.at(-1)!.at + l.at(-1)!.len + gap(r); const h = ((from + at) % D) / H; if (h < 7) at += (7 - h) * H; if (h > 23) at += (31 - h) * H; l.push({ at: Math.floor(at), len: Math.floor(len(r)) }); } return l; };
const exp = (m: number) => (r: () => number) => -m * Math.log(1 - r() + 1e-9), fix = (x: number) => () => x;
export const KINDS: Array<[string, Opt]> = [
  ['three visits of 15 min, cheapest, still hands', { sessions: day([8, 14, 21], fix(900)) }],
  ['the same, Messier 87 always last', { sessions: day([8, 14, 21], fix(900)), pick: 'm87last' }],
  ['the same, any card, 1 to 40 s between', { sessions: day([8, 14, 21], fix(900)), pick: 'any', pause: (r) => 1 + 39 * r() }],
  ['the same, six taps a second all the time', { sessions: day([8, 14, 21], fix(900)), taps: 6 }],
  ['one visit of 15 min a day', { sessions: day([20], fix(900)) }],
  ['one visit a day, tapping through', { sessions: day([20], fix(900)), taps: 6 }],
  ['one visit a day, tapping, each greeting only once (question 7: no)', { sessions: day([20], fix(900)), taps: 6, greetAgain: false }],
  ['one visit a day, Messier 87 last', { sessions: day([20], fix(900)), pick: 'm87last' }],
  ['24 hours away after every visit of 5 min', { sessions: gaps(fix(D), fix(300), 60) }],
  ['24 hours away, two minutes, tapping', { sessions: gaps(fix(D), fix(120), 60), taps: 4 }],
  ['free: visits at random (mean 7 min, mean 2.5 h apart), any card', { sessions: gaps(exp(2.5 * H), (r) => 20 + exp(420)(r)), pick: 'any', pause: (r) => 2 + exp(15)(r) }],
  ['free: a look every 40 min for 2 min, all day', { sessions: gaps(fix(40 * 60), fix(120)) }],
  ['one long evening a day, 19 to 23 h, in view', { sessions: day([19], fix(4 * H)) }],
  ['50-second looks, three a day', { sessions: day([8, 14, 21], fix(50)) }],
  ['50-second looks, tapping, each greeting only once', { sessions: day([8, 14, 21], fix(50)), taps: 4, greetAgain: false }],
  ['a clicker at one place day and night, 3 visits', { sessions: day([8, 14, 21], fix(900)), clicker: 'same' }],
  ['a clicker that wanders, day and night, 3 visits', { sessions: day([8, 14, 21], fix(900)), clicker: 'moves' }],
  ['phone left on the table 30 s after the last purchase', { sessions: day([8, 14, 21], fix(900)), attention: 30 }],
];
if (process.argv[1].endsWith('ref.mjs')) {
  const q = (a: number[], p: number) => { const b = a.filter(Number.isFinite).sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * p))] : NaN; }, f = (x: number, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : '-'), mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  const only = process.argv[2];
  for (const [name, o] of KINDS) { if (only && !name.includes(only)) continue; for (const who of ['three_needed', 'three_all', 'free_any']) {
    const Q = load(who).slice(0, 60), R = Q.map((a, i) => playT7(a.s, a.cal, o, 500 + i)), ok = R.filter((x) => x.ok);
    const late = R.filter((x) => !(x.flight >= 0 && x.bow > x.flight && (!x.ok || x.left > x.bow)));
    console.log(`${name} | ${who} | stuck ${R.length - ok.length} | days ${f(mean(ok.map((x) => x.days)), 2)} (${f(q(ok.map((x) => x.days), .05), 2)}-${f(q(ok.map((x) => x.days), .95), 2)}) | visits ${f(mean(ok.map((x) => x.visits)))} | most ${Math.max(...R.map((x) => x.most))} | first visit ${f(mean(R.map((x) => x.first)))} | bought at bow ${f(mean(ok.map((x) => x.buysAtBow)))} | flight to bow h: least ${f(Math.min(...ok.map((x) => x.flightToBow)) / H, 2)}, under 30 min ${f(100 * mean(ok.map((x) => +(x.flightToBow < 1800))), 0)}% | bow to going on h: least ${f(Math.min(...ok.map((x) => x.bowToLeave)) / H, 2)}, under 30 min ${f(100 * mean(ok.map((x) => +(x.bowToLeave < 1800))), 0)}% | full line, no button, min ${f(mean(ok.map((x) => x.waitFull / 60)))} | lost with nobody there ${f(100 * mean(ok.map((x) => x.bowAbsent)), 0)}%${o.clicker === 'moves' ? ', at night ' + f(100 * mean(ok.map((x) => +x.bowInNight)), 0) + '%' : ''} | order wrong ${late.length} ${R.find((x) => !x.ok)?.why ?? ''}`); } }
}
