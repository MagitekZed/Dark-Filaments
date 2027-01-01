import fs from 'node:fs';
import { playT7, KINDS, H, D } from './ref';
import { activeUpgradesFor, computeLiveRates } from '../copy/game/src/workers/engineCore';
import { DEFAULT_PARAMS as P } from '../copy/game/src/engine/data';
const load = (w: string) => JSON.parse(fs.readFileSync(`players/${w}.json`, 'utf8')) as any[];
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length, f = (x: number, d = 1) => x.toFixed(d);
for (const w of [0, 1, 3, 7, 14, 30]) for (const who of ['three_needed', 'three_all']) {
  const R = load(who).slice(0, 60).map((a, i) => { const s = structuredClone(a.s), r = computeLiveRates(s, activeUpgradesFor(6), P); s.mass += w * D * (r.mps + r.aps * r.mpc); return playT7(s, a.cal, KINDS[0][1], 500 + i); });
  const ok = R.filter((x) => x.ok);
  console.log(`waited ${w} days at the end of T6 | ${who} | in the first visit ${f(mean(R.map((x) => x.first)))} of 32, all 32 for ${f(100 * mean(R.map((x) => +(x.first === 32))), 0)}% | days ${f(mean(ok.map((x) => x.days)), 2)} | visits ${f(mean(ok.map((x) => x.visits)))} | full line, no button ${f(mean(ok.map((x) => x.waitFull / 60)), 0)} min | stuck ${R.length - ok.length}`);
}
// a big question: which share of visits in which the bow is due has neither purchase nor line, when hands tap
for (const [n, o] of [['needs a purchase or a line', {}], ['does not', { needsWord: false }]] as const) for (const g of [true, false]) {
  const k = KINDS.find(([x]) => x.startsWith('50-second looks, tapping'))![1], R = load('three_needed').slice(0, 60).map((a, i) => playT7(a.s, a.cal, { ...k, greetAgain: g, ...o }, 500 + i)), ok = R.filter((x) => x.ok);
  console.log(`50-second looks, tapping | loss ${n} | greetings ${g ? 'daily' : 'once each'} | stuck after 60 days ${R.length - ok.length} of 60 | days ${ok.length ? f(mean(ok.map((x) => x.days)), 2) : '-'}`);
}
for (const len of [30, 45, 60, 75, 90, 120]) { const k = { ...KINDS[0][1], sessions: (r: any, from: number) => { const l = [{ at: 0, len: Math.max(60, len) }]; for (let d = Math.floor(from / D); d < from / D + 60; d++) for (const h of [8, 14, 21]) { const at = Math.floor(d * D + h * H + (r() - .5) * H * 2 - from); if (at > l.at(-1)!.at + 900) l.push({ at, len }); } return l; }, taps: 3 }; const R = load('three_needed').slice(0, 60).map((a, i) => playT7(a.s, a.cal, k as any, 500 + i)), ok = R.filter((x) => x.ok); console.log(`looks of ${len} s, three a day, tapping | days ${ok.length ? f(mean(ok.map((x) => x.days)), 2) : '-'} | flight to bow ${ok.length ? f(mean(ok.map((x) => x.flightToBow)) / H, 0) : '-'} h | stuck ${R.length - ok.length}`); }
