// codec.mjs: what the mp3 does to the quiet haze between the partials, band by band: its error against what is there (dB; above about -3 the haze is no longer its own).
import fs from 'node:fs'; import { spawnSync } from 'node:child_process';
import { FF, decode, writeWav, makeFFT, dB } from '../lib/audio.mjs';
import { NOTES, BREATHS } from './table.mjs'; import { PIECE } from './piece.mjs'; import { RATE, winNote, winBreath } from './stretch.mjs';
const N = 2 ** 18, F = [100, 200, 400, 800, 1600, 3200, 6000], spec = (x) => { const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = x[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)); makeFFT(N)(re, im); return { re, im }; };
for (const name of ['C2', 'G3', 'G3-space', 'G4', 'C5', 'C6', 'breath-C5']) {
  const i = [...NOTES, ...BREATHS].findIndex((s) => s.name === name), s = [...NOTES, ...BREATHS][i], p = decode(PIECE(s.piece), RATE), mono = p.left.map((v, k) => (v + p.right[k]) / 2), { ring } = (name.startsWith('breath') ? winBreath : winNote)(mono, { seed: i + 3, ...s }), x = Float32Array.from(ring), a = spec(x.subarray(4000));
  for (const kb of [32, 40, 48, 64]) {
    writeWav('make/t.wav', { left: x, right: x, rate: RATE }); spawnSync(FF, ['-loglevel', 'error', '-y', '-i', 'make/t.wav', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', kb + 'k', 'make/t.mp3']);
    const y = decode('make/t.mp3', RATE).left; let best = [-1, 0]; for (let lag = 0; lag < 3; lag++) { let c = 0, e = 0; for (let k = 4000; k < 50000; k++) { c += x[k] * y[k + lag]; e += y[k + lag] ** 2; } if (c / Math.sqrt(e) > best[0]) best = [c / Math.sqrt(e), lag, c]; }
    const b = spec(y.subarray(4000 + best[1])); let g = 0, q = 0; for (let k = 0; k < N / 2; k++) { g += a.re[k] * b.re[k] + a.im[k] * b.im[k]; q += b.re[k] ** 2 + b.im[k] ** 2; } g /= q;
    console.log(name.padEnd(10), kb, F.slice(1).map((f, j) => { const r = [], lo = Math.round((F[j] * N) / RATE), hi = Math.round((f * N) / RATE); for (let k = lo; k + 40 < hi; k += 40) { let e = 0, h = 0; for (let m = k; m < k + 40; m++) { e += (a.re[m] - g * b.re[m]) ** 2 + (a.im[m] - g * b.im[m]) ** 2; h += a.re[m] ** 2 + a.im[m] ** 2; } r.push(e / h); } r.sort((p, q) => p - q); return `${F[j]}-${f}: ${dB(r[r.length >> 1]).toFixed(0)}`; }).join('  '));
  }
}
fs.rmSync('make/t.wav'); fs.rmSync('make/t.mp3');
