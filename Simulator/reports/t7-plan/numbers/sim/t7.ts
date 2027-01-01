// T7 from the full line of T6, for the players of players/ (arrive.ts). Tables:
//   sh build.sh t7 && node out/t7.mjs pace | order | odd | hand | clicker | visits | story   [times each player, 2]
import fs from 'node:fs';
import { play, type At, type Habit, type Result, BUYERS, D, H } from './play';
import * as story from '../copy/game/src/engine/story';
const what = process.argv[2] ?? 'pace', times = +(process.argv[3] ?? 2);
const q = (a: number[], p: number) => { const b = a.filter(Number.isFinite).sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * p))] : NaN; };
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length, f = (x: number, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : '-'), e = (x: number) => x.toExponential(1).replace('e+', 'e'), pc = (a: boolean[]) => f(100 * mean(a.map(Number)), 0) + '%';
const row = (...x: unknown[]) => console.log('| ' + x.join(' | ') + ' |');
const load = (who: string): At[] => who.split('+').flatMap((w) => JSON.parse(fs.readFileSync(`players/${w}.json`, 'utf8')));
/** With other hours each time. */
export const run = (who: string, habit: Habit, n = times, change?: (a: At) => At): Result[] => { const P = load(who).map(change ?? ((a) => a)), out: Result[] = []; for (let z = 0; z < n; z++) P.forEach((a, i) => out.push(play(habit, i + 1000 * z, 7, a))); return out; };
const ok = (R: Result[]) => R.filter((r) => r.ok), days = (r: Result) => (r.t.left - r.t.entered) / D;
const NEEDED = 'three_needed+three_needed_quick', ALL = 'three_all+three_all_quick';
const buys = (R: Result[]) => ok(R).flatMap((r) => r.visits.map((v) => v.buys.length)), before = (R: Result[]) => ok(R).flatMap((r) => r.visits.slice(0, -1).map((v) => v.buys.length));
/** The visit counted from the arrival, 1 being that one, in which something happened. */
const visitOf = (r: Result, k: 'flight' | 'bow' | 'full') => r.visits.findIndex((v, j) => v.at <= r.t[k] && (r.visits[j + 1]?.at ?? Infinity) > r.t[k]) + 1;
const hrs = (R: Result[], k: 'flight' | 'bow' | 'full' | 'left') => ok(R).map((r) => (r.t[k] - r.t.entered) / H);

const KINDS: Array<[string, string, Habit]> = [
  ['three visits, needed', NEEDED, { day: 'three', buyer: 'needed' }], ['three visits, all', ALL, { day: 'three', buyer: 'all' }],
  ['one visit a day, needed', 'one_needed+one_needed_quick', { day: 'one', buyer: 'needed' }], ['one visit a day, all', 'one_all+one_all_quick', { day: 'one', buyer: 'all' }],
  ['25 minutes of taps, needed', 'tap25_needed+tap25_needed_quick', { day: 'three', buyer: 'needed', tap: 500, groups: true }], ['25 minutes of taps, all', 'tap25_all+tap25_all_quick', { day: 'three', buyer: 'all', tap: 500, groups: true }],
  ['two hours of taps, needed', 'tap2h_needed+tap2h_needed_quick', { day: 'long', buyer: 'needed', tap: 2400, groups: true }], ['two hours of taps, all', 'tap2h_all+tap2h_all_quick', { day: 'long', buyer: 'all', tap: 2400, groups: true }],
  ['a clicker at night, needed', 'always_needed', { day: 'three', buyer: 'needed', tap: 900, clicker: 'night', groups: true }],
  ['a clicker day and night, needed', 'always_needed', { day: 'three', buyer: 'needed', tap: 900, clicker: 'always', groups: true }], ['a clicker day and night, all', 'always_all', { day: 'three', buyer: 'all', tap: 900, clicker: 'always', groups: true }],
  ['free: whatever is lit first', 'free_first_lit', { day: 'three', buyer: 'first lit', buyer7: 'first lit' }], ['free: any card', 'free_any', { day: 'three', buyer: 'any', buyer7: 'any' }],
  ['free: the dearest', 'free_dearest', { day: 'three', buyer: 'dearest', buyer7: 'dearest' }], ['free: extras first, then the cheapest', 'free_extras_first', { day: 'three', buyer: 'extras first' }],
];
if (what === 'pace') {
  row('Player', 'Days', 'Visits', 'Purchases a visit, most', 'More than 20', 'None', 'Flight, h (visit)', 'Bow, h (visit)', 'Line full, h', 'Leaves, h', 'Line full, no button: players, minutes in view', 'Mass in hand: top, on leaving', 'Income: first, last', 'Hand, s', 'Stuck'); row(...Array(15).fill('---'));
  for (const [name, who, habit] of KINDS) { const R = run(who, habit), o = ok(R), b = buys(R);
    row(name, `${f(mean(o.map(days)), 2)} (${f(q(o.map(days), .1), 2)}-${f(q(o.map(days), .9), 2)})`, f(mean(o.map((r) => r.visits.length))), `${f(32 / mean(o.map((r) => r.visits.filter((v) => v.buys.length).length)))}, ${Math.max(...b)}`, pc(b.map((x) => x > 20)), pc(before(R).map((x) => !x)),
      `${f(q(hrs(R, 'flight'), .5))} (${f(mean(o.map((r) => visitOf(r, 'flight'))))})`, `${f(q(hrs(R, 'bow'), .5))} (${f(mean(o.map((r) => visitOf(r, 'bow'))))})`, f(q(hrs(R, 'full'), .5)), f(q(hrs(R, 'left'), .5)),
      `${pc(o.map((r) => r.visits.some((v) => v.fullNoButton > 60)))}, ${f(mean(o.map((r) => r.visits.reduce((a, v) => a + v.fullNoButton, 0) / 60)))}`, `${e(q(o.map((r) => r.peak), .5))}, ${e(q(o.map((r) => r.mass1), .5))}`, `${e(q(o.map((r) => r.income0), .5))}, ${e(q(o.map((r) => r.income1), .5))}`, `${f(mean(o.map((r) => r.hand0)), 2)} to ${f(mean(o.map((r) => r.hand1)), 2)}`, R.length - o.length); }
}
if (what === 'visits') for (const [name, who, habit] of KINDS) { const R = run(who, habit), o = ok(R), most = Math.max(...o.map((r) => r.visits.length)); // what each visit holds, one after the other
  console.log(name.padEnd(40), Array.from({ length: Math.min(8, most) }, (_, k) => { const v = o.filter((r) => r.visits[k]); return `${k + 1}: ${f(mean(v.map((r) => r.visits[k].buys.length)))} (${q(v.map((r) => r.visits[k].buys.length), .1)}-${q(v.map((r) => r.visits[k].buys.length), .9)})${v.length < o.length ? ' ' + pc(o.map((r) => !!r.visits[k])) : ''}`; }).join(', '), '| first three minutes', f(mean(o.flatMap((r) => r.visits.map((v) => v.times.filter((t) => t <= 180).length))))); }
if (what === 'story') for (const [name, who, habit] of KINDS) { const o = ok(run(who, habit)); const share = (k: 'flight' | 'bow' | 'full', n: number) => pc(o.map((r) => visitOf(r, k) === n));
  console.log(name.padEnd(40), 'flight in visit 1/2/3/4', [1, 2, 3, 4].map((n) => share('flight', n)).join(' '), '| bow in 2/3/4/5', [2, 3, 4, 5].map((n) => share('bow', n)).join(' '), '| all 32 in the visit of the bow or before it', pc(o.map((r) => visitOf(r, 'full') <= visitOf(r, 'bow'))), '| purchases at the bow', f(mean(o.map((r) => r.log.filter((x) => x.at < r.t.bow).length))), '| hours from bow to leaving', f(mean(o.map((r) => (r.t.left - r.t.bow) / H)))); }
if (what === 'order') for (const b of ['cheapest', 'first lit', 'last lit', 'dearest', 'any', 'best', 'worst', 'needed', 'needed, quick']) row(b, ...([['needed', NEEDED], ['all', ALL], ['free', 'free_any+free_first_lit']] as const).map(([name, who]) => { const R = run(who, { day: 'three', buyer: 'needed', buyer7: b }), o = ok(R); return `${name} ${f(mean(o.map(days)), 2)} (${f(q(o.map(days), 0), 2)}-${f(q(o.map(days), 1), 2)}), most ${Math.max(...buys(R))}, over 20 ${pc(buys(R).map((x) => x > 20))}, flight ${f(q(hrs(R, 'flight'), .5))} h, bow ${f(q(hrs(R, 'bow'), .5))} h, stuck ${R.length - o.length}`; }));
if (what === 'hand') { // percent of the time saved against the same player on the same visits with idle hands
  const g = (who: string, h: Habit) => mean(ok(run(who, h, 8)).map(days)), two = (h: Habit) => [NEEDED, ALL].map((w) => g(w, h));
  for (const [name, base, o] of [['25 min', { day: 'three' }, { tap: 500 }], ['2 h', { day: 'long' }, { tap: 2400 }]] as const) { const idle = two({ buyer: 'needed', ...base }); for (const groups of [false, true]) { const t = two({ buyer: 'needed', ...base, ...o, groups }); row(name, groups ? 'with every group' : 'taps alone', t.map((x, i) => f(100 * (1 - x / idle[i]))).join(' / '), 'days ' + t.map((x) => f(x, 2)).join(' / '), 'idle ' + idle.map((x) => f(x, 2)).join(' / ')); } }
}
if (what === 'odd') {
  const say = (name: string, R: Result[]) => { const o = ok(R); row(name, f(mean(o.map(days)), 2), `most in a visit ${Math.max(...buys(R))}`, `in the first visit ${f(mean(o.map((r) => r.visits[0].buys.length)))}`, `bow ${f(q(hrs(R, 'bow'), .5))} h`, `top ${e(q(R.map((r) => r.peak), .5))}`, `leaving ${e(q(o.map((r) => r.mass1), .5))}`, 'stuck ' + (R.length - o.length)); };
  for (const [name, who] of [['needed', NEEDED], ['all', ALL]] as const) {
    say('3 minutes, three times, ' + name, run(who, { day: 'short3', buyer: 'needed' })); say('3 minutes once a day, ' + name, run(who, { day: 'short1', buyer: 'needed' })); say('50 seconds three times, ' + name, run(who, { day: 'glance', buyer: 'needed' }, 1)); say('two hours three times, ' + name, run(who, { day: 'hours', buyer: 'needed' }));
    say('one visit without an end, idle hands, ' + name, run(who, { day: 'three', buyer: 'needed', marathon: true }, 1)); say('one visit without an end, ten taps a second, ' + name, run(who, { day: 'three', buyer: 'needed', marathon: true, perSec: 10, groups: true }, 1));
    say('waited 10 days at the top, ' + name, run(who, { day: 'three', buyer: 'needed', waited: 10 })); say('waited 60 days at the top, ' + name, run(who, { day: 'three', buyer: 'needed', waited: 60 })); say('5 days away in the middle, ' + name, run(who, { day: 'three', buyer: 'needed', away: 5 }));
    say('nothing in hand, ' + name, run(who, { day: 'three', buyer: 'needed' }, times, (a) => ({ ...a, s: { ...a.s, mass: 0 } }))); }
}
if (what === 'log') { const r = run(process.argv[4] ?? 'three_needed', { day: 'three', buyer: 'needed' }, 1)[+(process.argv[5] ?? 0)]; for (const [k, v] of r.visits.entries()) console.log(k + 1, 'after', f((v.at - r.t.entered) / H), 'h, mass', e(v.mass0), v.flight ? 'FLIGHT' : '', v.bow ? 'BOW' : '', v.buys.map((b, j) => b.split(' ')[0] + '@' + f(v.times[j] / 60)).join(' ')); }
export { BUYERS, story };
