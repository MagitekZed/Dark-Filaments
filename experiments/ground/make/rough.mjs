// rough.mjs <wav>: when is it rough, and which partials rub on which? As in measure.mjs, but it names them.
import { decode, spectra, dB, nameOf } from '../lib/audio.mjs';
import { rub } from '../lib/measure.mjs';
const { left, right, rate } = decode(process.argv[2], 24000), x = left.map((v, i) => (v + right[i]) / 2), rows = [];
for (const { at, pow } of spectra(x, 8192, 12000)) {
  const peaks = []; let sum = 0; for (let i = 2; i < pow.length - 1; i++) { const f = (i * rate) / 8192, p = pow[i]; sum += p; if (p > pow[i - 1] && p > pow[i + 1] && p > 1e-9 && f > 40 && f < 5000) peaks.push([f, Math.sqrt(p)]); }
  if (sum < 1e-7) continue; peaks.sort((a, b) => b[1] - a[1]); const p = peaks.slice(0, 24), pairs = []; let d = 0, e = 0;
  for (let i = 0; i < p.length; i++) { e += p[i][1]; for (let j = i + 1; j < p.length; j++) { const r = rub(p[i][0], p[i][1], p[j][0], p[j][1]); d += r; pairs.push([r, p[i], p[j]]); } }
  pairs.sort((a, b) => b[0] - a[0]); rows.push({ t: at / rate, r: d / e, loud: dB(sum), pairs: pairs.slice(0, 3).map(([r, a, b]) => `${a[0].toFixed(0)}+${b[0].toFixed(0)} (${(r / e).toFixed(2)})`) });
}
for (let t = 0; t < x.length / rate; t += 10) { const s = rows.filter((r) => r.t >= t && r.t < t + 10); if (!s.length) continue; const m = s.reduce((a, b) => a + b.r, 0) / s.length, w = s.reduce((a, b) => (a.r > b.r ? a : b)); if (m > 0.17) console.log(String(t).padStart(4), m.toFixed(2), 'loud', w.loud.toFixed(0), w.pairs.join('  ')); }
