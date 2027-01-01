// How much of T7's mist is left. The law is the trial's (taken, softly, mostOf: game/src/trial/picture/mist.ts), here on a flat
// picture: 31 places, one for each level of the three cards with many levels, each emptied by its own purchase. When the purchases and the taps come is from play.ts.
//   sh build.sh mist && node out/mist.mjs
import fs from 'node:fs';
import { play, rng, type At, type Habit } from './play';
const MOST = .75, AT_FIRST = .55, SHARE = .2, FULL = .1;
const softly = (off: number) => (off <= FULL ? 1 : off >= 1 ? 0 : .5 + .5 * Math.cos((Math.PI * (off - FULL)) / (1 - FULL)));
const WINDOWS = { phone: { w: 412, h: 915, reach: 78, list: .42 }, wide: { w: 1920, h: 1080, reach: 104, list: 0 } } as const;
const Q = 8; // points of one square
const WAYS = { 'all over': 0, 'above the open list': 1, 'mostly five places': 2, 'one place': 3 } as const;
const pct = (a: number[], p: number) => { const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(b.length * p))]; }, mean = (a: ArrayLike<number>) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s / a.length; }, f = (x: number) => (100 * x).toFixed(0);
const load = (w: string): At[] => JSON.parse(fs.readFileSync(`players/${w}.json`, 'utf8'));
// one place, always the same
{ let a = 0, b = 0; const A: string[] = [], B: string[] = []; for (let n = 1; n <= 50; n++) { a = Math.min(AT_FIRST, a + SHARE * (1 - a / AT_FIRST) ** 2); b = Math.min(MOST, b + SHARE * (1 - b / MOST) ** 2); if ([1, 5, 10, 20, 50].includes(n)) { A.push(`${n}: ${f(1 - a)}`); B.push(`${n}: ${f(1 - b)}`); } } console.log('left of the mist in the middle of one place, percent. Before the first purchase', A.join(', '), '| after it', B.join(', ')); }
for (const [win, { w, h, reach, list }] of Object.entries(WINDOWS)) for (const [name, who, habit] of [['25 min a day', 'tap25_needed', { day: 'three', buyer: 'needed', tap: 500 }], ['2 h a day', 'tap2h_needed', { day: 'long', buyer: 'needed', tap: 2400 }], ['clicker at night', 'always_needed', { day: 'three', buyer: 'needed', tap: 900, clicker: 'night' }]] as Array<[string, string, Habit]>) for (const [way, kind] of Object.entries(WAYS)) {
  const cols = Math.ceil(w / Q), rows = Math.ceil(h / Q), ends: number[] = [], bare: number[] = [], found: number[][] = [], dark: number[] = [], all: number[] = []; let taps = 0;
  const P = load(who).slice(0, 12);
  P.forEach((a, i) => {
    const r = play(habit, i, 7, a), g = rng(31 + i), gauss = () => Math.sqrt(-2 * Math.log(g() + 1e-9)) * Math.cos(6.283 * g());
    // 31 places over the whole picture, in an order of their own
    const places = Array.from({ length: 31 }, () => [g() * w, g() * h]); // the nearest one owns a square
    for (let n = 0; n < 30; n++) { const s = places.map(() => [0, 0, 0]); for (let v = 0; v < rows; v += 3) for (let u = 0; u < cols; u += 3) { const k = near(places, u * Q, v * Q); s[k][0] += u * Q; s[k][1] += v * Q; s[k][2]++; } places.forEach((p, k) => { if (s[k][2]) { p[0] = s[k][0] / s[k][2]; p[1] = s[k][1] / s[k][2]; } }); }
    const own = new Uint8Array(cols * rows).map((_, k) => near(places, (k % cols) * Q, Math.floor(k / cols) * Q)), had = new Float32Array(cols * rows), gone = new Uint8Array(31), spots = Array.from({ length: 5 }, () => [g() * w, g() * h * (1 - list)]);
    const count = (h: number) => r.log.filter((x) => x.taps <= h).length; let n = 0, bought = 0; const levels = r.log.filter((x) => x.name !== 'Messier 87');
    const buyUpTo = (t: number) => { while (bought < levels.length && levels[bought].taps <= t) { const k = bought++; let sum = 0, many = 0; for (let j = 0; j < own.length; j++) if (own[j] === k) { sum += 1 - had[j]; many++; } (found[k] ??= []).push(sum / many); gone[k] = 1; } };
    buyUpTo(0);
    const limit = habit.clicker ? Math.min(r.taps, 9 * 3600 * 2) : r.taps;
    for (n = 1; n <= limit; n++) {
      const most = bought || count(n) ? MOST : AT_FIRST, spot = spots[Math.floor(g() * 5)];
      const clicks = habit.clicker && n % 3600 > 900; // the clicker stays where the hand has left it
      const [x, y] = clicks ? spots[0] : kind === 0 ? [g() * w, g() * h] : kind === 1 ? [g() * w, g() * h * (1 - list)] : kind === 2 && g() < .7 ? [spot[0] + 30 * gauss(), spot[1] + 30 * gauss()] : kind === 2 ? [g() * w, g() * h] : [spots[0][0] + 20 * gauss(), spots[0][1] + 20 * gauss()];
      for (let v = Math.max(0, Math.floor((y - reach) / Q)); v <= Math.min(rows - 1, (y + reach) / Q); v++) for (let u = Math.max(0, Math.floor((x - reach) / Q)); u <= Math.min(cols - 1, (x + reach) / Q); u++) { const k = v * cols + u; if (gone[own[k]]) continue; const hit = softly(Math.hypot(u * Q - x, v * Q - y) / reach); if (hit) had[k] = Math.max(had[k], Math.min(most, had[k] + SHARE * hit * (1 - had[k] / most) ** 2)); }
      buyUpTo(n);
    }
    const left = Array.from(had, (x) => 1 - x); ends.push(mean(left)); all.push(...left.filter((_, k) => k % 7 === 0)); dark.push(mean(left.map((x) => +(x < .6)))); taps += r.taps; void bare;
  });
  const at = (k: number) => found[k - 1] ? mean(found[k - 1]) : NaN, flat = found.flat();
  console.log(`${win.padEnd(6)} ${name.padEnd(17)} ${way.padEnd(20)} taps ${(taps / P.length).toFixed(0).padStart(6)} | the hand alone leaves ${f(mean(ends))} percent, thinnest twentieth ${f(pct(all, .05))} | a purchase finds at its place: 5th ${f(at(5))}, 12th ${f(at(12))}, 20th ${f(at(20))}, 27th ${f(at(27))}, 31st ${f(at(31))}; the least of all ${f(Math.min(...flat))}, under 40 percent ${f(mean(flat.map((x) => +(x < .4))))} of 100`);
}
function near(p: number[][], x: number, y: number) { let b = 0, d = Infinity; for (let k = 0; k < p.length; k++) { const e = (p[k][0] - x) ** 2 + (p[k][1] - y) ** 2; if (e < d) { d = e; b = k; } } return b; }
