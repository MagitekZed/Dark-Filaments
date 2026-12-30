// find.mjs: where in the two pieces does a single note stand strong and clean? For each note from C1 to C6: the best stretches,
// how much stronger it is than its neighbours, how strong its overtones are against it, and how far off tune it is.
//   node make/find.mjs            writes make/places.json and prints a table
import fs from 'node:fs';
import { decode, spectra, dB, hzOf, nameOf } from '../lib/audio.mjs';

import { PIECE } from './piece.mjs';
const SIZE = 16384, HOP = 2400, out = {};
for (const piece of ['space', 'minor']) {
  const { left, right, rate } = decode(PIECE(piece), 24000), x = left.map((v, i) => (v + right[i]) / 2), rows = [];
  for (const { at, pow } of spectra(x, SIZE, HOP)) rows.push({ t: at / rate, pow: Float32Array.from(pow) });
  const band = (pow, f, lo, hi) => { let s = 0; for (let i = Math.max(1, Math.round((f * 2 ** (lo / 1200) * SIZE) / rate)), e = Math.round((f * 2 ** (hi / 1200) * SIZE) / rate); i <= e; i++) s += pow[i]; return s; };
  for (let m = 24; m <= 88; m++) {
    const f = hzOf(m), wide = Math.max(35, 1200 * Math.log2(1 + (2.2 * rate) / SIZE / f)), found = [];
    const own = rows.map(({ pow }) => band(pow, f, -wide, wide)), beside = rows.map(({ pow }) => band(pow, f, -Math.max(260, wide + 150), -wide) + band(pow, f, wide, Math.max(260, wide + 150)));
    for (const seconds of [2.5, 8]) {
      const n = Math.round((seconds * rate) / HOP);
      for (let i = 0; i + n < rows.length; i += 3) {
        let a = 0, b = 0; for (let k = i; k < i + n; k++) { a += own[k]; b += beside[k]; } a /= n; b /= n;
        // How even it is: the weakest half second against the mean.
        let low = Infinity; for (let k = i; k + 5 <= i + n; k += 5) { let s = 0; for (let j = 0; j < 5; j++) s += own[k + j] / 5; low = Math.min(low, s); }
        found.push({ piece, m, name: nameOf(m), from: +(rows[i].t).toFixed(1), seconds, level: dB(a), clean: dB(a) - dB(b), even: dB(low) - dB(a), i, n });
      }
    }
    const good = found.filter((g) => g.level > -58).map((g) => ({ ...g, worth: Math.min(g.clean, 30) + 0.5 * Math.max(-30, g.even) + 0.35 * g.level + (g.seconds > 5 ? 4 : 0) })).sort((p, q) => q.worth - p.worth), best = [];
    for (const g of good) { if (best.length >= 3) break; if (best.some((h) => Math.abs(h.from - g.from) < 6)) continue; best.push(g); }
    for (const g of best) {
      const mean = new Float64Array(SIZE / 2); for (let k = g.i; k < g.i + g.n; k++) for (let j = 0; j < mean.length; j++) mean[j] += rows[k].pow[j] / g.n;
      g.partials = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12].map((h) => (f * h < 11000 ? Math.round(dB(band(mean, f * h, -wide / Math.sqrt(h), wide / Math.sqrt(h))) - g.level) : null));
      // Off tune: the middle of its lobe.
      let s = 0, q = 0; for (let j = Math.round((f * 2 ** (-wide / 1200) * SIZE) / rate); j <= Math.round((f * 2 ** (wide / 1200) * SIZE) / rate); j++) { s += mean[j] ** 1 * j; q += mean[j]; }
      g.cents = +(1200 * Math.log2(((s / q) * rate) / SIZE / f)).toFixed(1);
      for (const k of ['level', 'clean', 'even', 'worth']) g[k] = +g[k].toFixed(1); delete g.i; delete g.n;
    }
    (out[nameOf(m)] ??= []).push(...best);
  }
}
fs.writeFileSync(new URL('./places.json', import.meta.url), JSON.stringify(out));
for (const [name, list] of Object.entries(out)) for (const g of list) if (g.clean > 6) console.log(name.padEnd(4), g.piece, String(g.from).padStart(6), String(g.seconds).padStart(4) + 's', 'level', String(g.level).padStart(6), 'clean', String(g.clean).padStart(5), 'even', String(g.even).padStart(6), 'cents', String(g.cents).padStart(5), ' ', g.partials.join(' '));
