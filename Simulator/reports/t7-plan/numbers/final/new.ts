// The final rules of the plan, second by second, next to the first version's (ref.ts of the second check).
import fs from 'node:fs';
import { UPGRADES, DEFAULT_PARAMS as P } from '../../refute/numbers/copy/game/src/engine/data';
import * as core from '../../refute/numbers/copy/game/src/engine/core';
import { activeUpgradesFor, applyBuy, applyTierUp, computeLiveRates } from '../../refute/numbers/copy/game/src/workers/engineCore';
import type { EngineState } from '../../refute/numbers/copy/game/src/engine/types';
import { KINDS, H, D, rng, type Opt } from '../../refute/numbers/sim/ref';
const T7 = activeUpgradesFor(7);
const lasts = (n: number) => .4 + .115 * n + Math.max(8, .5 * n) + 4 + 1.2, heard = (n: number) => 1 + .26 * n;
const W: Record<string, number> = { arrival: 20, 'Local Sheet': 31, 'Fornax Cluster': 24, 'Virgo Cluster': 29, bow: 27, count: 17, virgo: 16, greet: 14, q1: 26, q2: 20, q4: 19 };
export interface N extends Opt { toldEarlier?: boolean; hourApart?: boolean }
export function play(from: EngineState, cal0: number, o: N, seed: number) {
  const s = structuredClone(from), r = rng(seed); for (const u of UPGRADES) s.levels[u.name] ??= 0;
  applyTierUp(s);
  const toldEarlier = o.toldEarlier !== false, hourApart = o.hourApart !== false;
  let now = 0, visit = 1, began = 0, seen = 0, event = false, quietSaid = false, sessionAt = 0;
  const sign = () => { if (now - seen >= H || now - began >= 3 * H) { visit++; began = now; event = false; quietSaid = false; } seen = now; };
  let rate = 0, tap = 0; const re = () => { const x = computeLiveRates(s, T7, P); rate = x.mps + x.aps * x.mpc; tap = x.hand + x.mpc; }; re();
  const bought = () => T7.reduce((n, u) => n + s.levels[u.name], 0);
  const t = { flight: NaN, told: NaN, bow: NaN, dark: NaN, full: NaN, left: NaN }; let flightV = 0, toldV = 0, bowV = 0, bowAt = NaN, sec = 0, trying = NaN, cut = 0, shortV = 0, dueV = 0;
  const done = new Set<string>(), due: string[] = ['arrival']; let arrivalFrom = 33, said: any = null, lastEvent = 0, busy = 40, lastGreet = -Infinity, waitFull = 0, unseen = 0, atBow = 0; const per: Record<number, number> = {};
  const all = o.sessions(r, cal0);
  for (const [k, se] of all.entries()) {
    if (se.at > now) { const gap = se.at - now;
      if (o.clicker === 'moves') { const end = now + gap; while (now < end) { const d = Math.min(60, end - now); s.mass += d * (rate + tap); now += d; sign(); } } // never in view: no loss, no line
      else { s.mass += gap * (rate + (o.clicker === 'same' ? tap : 0)); now += gap; }
      said = null; if (!Number.isNaN(trying)) { cut++; trying = NaN; } }
    const end = now + se.len; sessionAt = now; let bored = NaN;
    if (k) { const gone = now - seen; sign(); busy = now + 2; if (gone >= H && cal0 + now - lastGreet >= D * .999 && o.greetAgain as any !== 'never' && !(bowV && !done.has('count'))) { lastGreet = cal0 + now; due.unshift('greet'); } }
    while (now < end) {
      const lit = T7.filter((u) => { const c = core.cost(u, s.levels[u.name]); return c != null && s.mass >= c * (1 - 1e-9); });
      const absent = o.attention !== undefined && !Number.isNaN(bored) && now - bored > o.attention;
      if (lit.length) bored = NaN; else if (Number.isNaN(bored)) bored = now;
      const signed = !absent && (!!o.taps || now % 20 === 0); if (signed) sign();
      const full = bought() === 32; if (full && !(t.full >= 0)) t.full = now;
      const later = bowV > 0 && visit > bowV && (!hourApart || now - bowAt >= H);
      if (full && !absent && later && done.has('count') && done.has('virgo') && now >= busy) { t.left = now; return { ok: true, why: '', ...t, days: now / D, visits: visit, most: Math.max(...Object.values(per)), first: per[1] ?? 0, waitFull, cut, atBow, unseen }; }
      if (full && !later) waitFull++;
      const losing = !Number.isNaN(trying) || (bowV > 0 && sec > 0 && sec < 80);
      if (Number.isNaN(trying) && now >= busy && lit.length && !absent) {
        const pool = o.pick === 'm87last' ? lit.filter((u) => u.name !== 'Messier 87' || bought() === 31) : lit;
        if (pool.length) { const by = (f: (c: number) => number) => pool.reduce((a, b) => (f(core.cost(b, s.levels[b.name])!) < f(core.cost(a, s.levels[a.name])!) ? b : a));
          const u = o.pick === 'any' ? pool[Math.floor(r() * pool.length)] : o.pick === 'dear' ? by((c) => -c) : by((c) => c);
          applyBuy(s, T7, u.name); re(); sign(); lastEvent = now; event = true; per[visit] = (per[visit] ?? 0) + 1; busy = now + (o.pause ? o.pause(r) : 10);
          if (u.name === 'Messier 87') { t.flight = now; flightV = visit; busy = now + 30; said = null; } else if (s.levels[u.name] === 1) due.push(u.name); } }
      // what is owed without a purchase joins only when it may be said
      const owe = (x: string) => { if (!done.has(x) && !due.includes(x) && said?.of !== x) due.push(x); };
      if (flightV && now >= t.flight + 90) owe('bow');
      if (bowV && visit > bowV && sec >= 80 && now - sessionAt >= 20) { owe('count'); if (full && done.has('count')) owe('virgo'); }
      if (said) { if (now >= said.heardAt && !done.has(said.of)) { done.add(said.of); if (said.of === 'bow') { t.told = now; toldV = visit; } } if (now >= said.until) { said = null; lastEvent = now; } }
      if (!said && now >= busy - 9 && !losing && bowV !== visit && now >= arrivalFrom) {
        const d = due.shift(); if (d) { said = { of: d, heardAt: now + heard(W[d]), until: now + lasts(W[d]) }; event = true; }
        else if (!quietSaid && !o.taps && !absent && now - lastEvent >= 60) { const q = ['q1', 'q2', ...(s.levels['Messier 87'] ? ['q4'] : [])].find((x) => !done.has(x)); if (q) { quietSaid = true; said = { of: q, heardAt: now + heard(W[q]), until: now + lasts(W[q]) }; event = true; } } }
      if (said && now >= end - 1 && !done.has(said.of) && !said.of.startsWith('q') && !(said.of in s.levels ? 0 : 0)) { if (!['bow', 'count', 'virgo', 'greet'].includes(said.of)) due.unshift(said.of); }
      // the loss
      const isDue = !bowV && toldV > 0 && bought() >= 24 && (toldEarlier ? visit > toldV && (!hourApart || now - t.told >= H) : visit > flightV);
      if (isDue) { if (dueV !== visit) { dueV = visit; shortV++; }
        const quick = shortV > 3, q = quick ? 10 : 60;
        if (Number.isNaN(trying) && (event || quick || now - sessionAt >= 180) && now - sessionAt >= q && now - lastEvent >= q && !said && !due.length && now >= busy && signed) trying = now + 8; }
      if (!Number.isNaN(trying)) { if (now === trying + 11) { bowV = visit; bowAt = now; t.bow = now; sec = 11; atBow = bought(); if (absent) unseen = 1; lastEvent = now; trying = NaN; } }
      else if (bowV && sec < 80 && (now - sessionAt >= 20)) { sec++; if (sec === 80) { t.dark = now; lastEvent = now; } }
      s.mass += rate + (o.taps && !absent ? (o.taps >= 1 ? tap : o.taps * tap) : o.clicker ? tap : 0); now++;
    }
    if (!Number.isNaN(trying)) { cut++; trying = NaN; }
  }
  return { ok: false, why: `bought ${bought()} flight ${flightV} told ${toldV} bow ${bowV} sec ${sec} visit ${visit} due ${due}`, ...t, days: NaN, visits: visit, most: 0, first: per[1] ?? 0, waitFull, cut, atBow, unseen };
}
const load = (w: string) => JSON.parse(fs.readFileSync(`../refute/numbers/players/${w}.json`, 'utf8')) as any[];
const f = (x: number, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : '-'), mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const three = KINDS[0][1], X: Array<[string, N]> = [...KINDS as any,
  ['three visits, Messier 87 last, no greetings, tapping', { ...three, taps: 4, pick: 'm87last', greetAgain: 'never' as any }],
  ['50-second looks, tapping, no greetings', { ...KINDS.find(([n]) => n.startsWith('50-second looks, tap'))![1], greetAgain: 'never' as any }],
  ['wandering clicker, tapping, Messier 87 last', { ...three, taps: 4, clicker: 'moves', pick: 'm87last' }],
  ['never leaves, ten taps a second', { sessions: () => [{ at: 0, len: 48 * H }], taps: 10 }], ['never leaves, hands still', { sessions: () => [{ at: 0, len: 48 * H }] }],
  ['three minutes, three times', { sessions: (r, from) => { const l = [{ at: 0, len: 180 }]; for (let d = Math.floor(from / D); d < from / D + 60; d++) for (const h of [8, 14, 21]) { const at = Math.floor(d * D + h * H + (r() - .5) * H * 2 - from); if (at > l.at(-1)!.at + 900) l.push({ at, len: 180 }); } return l; } }],
  ['looks away 20 s after the last thing to buy', { ...three, attention: 20 }], ['looks away 55 s after', { ...three, attention: 55 }],
  ['30-second looks, tapping', { sessions: (r, from) => { const l = [{ at: 0, len: 60 }]; for (let d = Math.floor(from / D); d < from / D + 60; d++) for (const h of [8, 14, 21]) { const at = Math.floor(d * D + h * H + (r() - .5) * H * 2 - from); if (at > l.at(-1)!.at + 900) l.push({ at, len: 30 }); } return l; }, taps: 3 }]];
const only = process.argv[2];
for (const [name, o] of X) { if (only && !name.includes(only)) continue; for (const who of ['three_needed', 'three_all', 'free_any']) {
  const go = (x: N) => load(who).slice(0, 60).map((a, i) => play(a.s, a.cal, x, 500 + i)), R = go(o), ok = R.filter((x) => x.ok), old = go({ ...o, toldEarlier: false, hourApart: false }).filter((x) => x.ok);
  console.log(`${name} | ${who} | stuck ${R.length - ok.length} | days ${f(mean(ok.map((x) => x.days)), 2)} (line in the same visit allowed: ${f(mean(old.map((x) => x.days)), 2)}) | visits ${f(mean(ok.map((x) => x.visits)))} | most ${Math.max(...R.map((x) => x.most))} | bought at bow ${f(mean(ok.map((x) => x.atBow)))} | told to bow, least h ${f(Math.min(...ok.map((x) => x.bow - x.told)) / H, 2)} | bow to going on, least h ${f(Math.min(...ok.map((x) => x.left - x.bow)) / H, 2)} | full line no button min ${f(mean(ok.map((x) => x.waitFull / 60)))} | cut off ${f(mean(R.map((x) => x.cut)), 2)} | nobody there ${f(100 * mean(R.map((x) => x.unseen)), 0)}% ${R.find((x) => !x.ok)?.why ?? ''}`); } }
