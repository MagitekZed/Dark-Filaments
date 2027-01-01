// Other prices and gains, one line each. sh build.sh sweep && node out/sweep.mjs '<json list of {LS:{c,g,a},F:{},V:{},M:{}} changes>' 
import fs from 'node:fs';
import { UPGRADES } from '../copy/game/src/engine/data';
import { play, type At, type Result, D, H } from './play';
const q = (a: number[], p: number) => { const b = a.filter(Number.isFinite).sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * p))] : NaN; }, mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length, f = (x: number, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : '-');
const K: Record<string, string> = { LS: 'Local Sheet', F: 'Fornax Cluster', V: 'Virgo Cluster', M: 'Messier 87' };
const card = (k: string) => UPGRADES.find((u) => u.name === K[k])!, keep = Object.fromEntries(Object.keys(K).map((k) => [k, structuredClone(card(k))]));
const load = (w: string): At[] => JSON.parse(fs.readFileSync(`players/${w}.json`, 'utf8'));
const WHO = { needed: [...load('three_needed'), ...load('three_needed_quick')], all: [...load('three_all'), ...load('three_all_quick')], 'one, needed': load('one_needed'), 'one, all': load('one_all'), '2h, needed': load('tap2h_needed'), '2h, all': load('tap2h_all'), any: load('free_any') };
const S = JSON.parse(process.argv[2]?.startsWith('[') ? process.argv[2] : fs.readFileSync(process.argv[2], 'utf8')) as Array<Record<string, Record<string, number>>>, only = process.argv[3]?.split('+');
for (const s of S) {
  for (const k in K) Object.assign(card(k), structuredClone(keep[k]));
  for (const k in s) { const u = card(k), x = s[k]; if (x.c) u.initCost = x.c * 1e12; if (x.g) u.costGrowth = x.g; if (x.a) { if (u.maxLevels === 1) u.baseMps = x.a * 1e9; else u.addMps = x.a * 1e9; } }
  const sum = Object.keys(K).map((k) => { const u = card(k); return Array.from({ length: u.maxLevels }, (_, n) => u.initCost * u.costGrowth ** n).reduce((a, b) => a + b) / 1e12; });
  console.log('\n' + JSON.stringify(s), 'costs', sum.map((x) => f(x, 0)).join('+'), '=', f(sum.reduce((a, b) => a + b), 0));
  for (const [name, P] of Object.entries(WHO)) { if (only && !only.includes(name)) continue;
    const long = name.startsWith('2h'), R: Result[] = P.map((a, i) => play({ day: name.startsWith('one') ? 'one' : long ? 'long' : 'three', buyer: 'needed', buyer7: name === 'any' ? 'any' : 'cheapest', ...(long && { tap: 2400, groups: true }) }, i, 7, a)).filter((r) => r.ok);
    const days = R.map((r) => (r.t.left - r.t.entered) / D), left = R.map((r) => 32 - r.log.filter((x) => x.at < r.t.bow).length), b = R.flatMap((r) => r.visits.map((v) => v.buys.length)), wait = R.map((r) => r.visits.reduce((a, v) => a + v.fullNoButton, 0) / 60);
    const at = (k: 'flight' | 'bow') => mean(R.map((r) => r.visits.filter((v) => v.at <= r.t[k]).length));
    console.log(' ', name.padEnd(12), 'days', f(mean(days), 2), 'flight', f(at('flight')), 'bow', f(at('bow')), 'h', f(q(R.map((r) => (r.t.bow - r.t.entered) / H), .5)), '| left at the bow', f(mean(left)), 'none', f(100 * mean(left.map((x) => +!x)), 0) + '%', '| full, no button', f(100 * mean(wait.map((x) => +(x > 1))), 0) + '%', f(mean(wait)), 'min | a visit', [0, 1, 2, 3, 4, 5].map((k) => f(mean(R.filter((r) => r.visits[k]).map((r) => r.visits[k].buys.length)), 0)).join(' '), 'most', Math.max(...b), '>20', f(100 * mean(b.map((x) => +(x > 20))), 0) + '%', 'leaves with', q(R.map((r) => r.mass1), .5).toExponential(1)); }
}
