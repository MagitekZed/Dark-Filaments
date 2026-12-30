// What the score asks for: for each layer which heights, how bright, how long, at three courses.
import { compose } from '../score.js';
for (const c of [1, 6, 9]) {
  const all = {}; for (const seed of ['a', 'b', 'c']) { const s = compose(seed, c); for (let t = 60; t < 7200; t += 60) for (const e of s.until(t).tones) (all[e.layer] ??= []).push(e); }
  for (const [l, es] of Object.entries(all)) {
    const q = (f, p) => es.map(f).sort((a, b) => a - b)[Math.floor(p * (es.length - 1))], h = {}; for (const e of es) h[e.pitch] = (h[e.pitch] ?? 0) + 1;
    console.log(c, l, es.length, 'bright', [0, .5, 1].map((p) => q((e) => e.bright, p).toFixed(2)).join('/'), 'cold', q((e) => e.cold, .5).toFixed(2), 'db', [0, .5, 1].map((p) => q((e) => e.db, p).toFixed(0)).join('/'), 'far', q((e) => e.far, .5).toFixed(2), 'len', [0.05, .5, 1].map((p) => q((e) => e.ends - e.at, p).toFixed(0)).join('/'), 'swell', q((e) => e.swell, .5).toFixed(1), Object.entries(h).sort((a, b) => b[1] - a[1]).map(([p, n]) => p + n).join(' '));
  }
}
