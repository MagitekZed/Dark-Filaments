// inner.mjs: how a single partial of the recordings lives: how deep its strength wavers, and at which speeds; how much its height wanders.
import { decode, makeFFT, hzOf, dB, nameOf } from '../lib/audio.mjs';
import { PIECE } from './piece.mjs';

/** Strength and height over time of what lies within `half` Hz of `f`: complex envelope at `out` values a second, by one long transform. */
export function envelope(x, rate, f, half, out = 50) {
  let N = 1; while (N < x.length) N *= 2;
  const re = new Float64Array(N), im = new Float64Array(N); re.set(x); makeFFT(N)(re, im);
  let M = 1; while ((M * rate) / N < out) M *= 2;
  const a = new Float64Array(M), b = new Float64Array(M), mid = Math.round((f * N) / rate), w = Math.floor((half * N) / rate);
  for (let k = -Math.min(w * 1.3, M / 2 - 1) | 0; k <= Math.min(w * 1.3, M / 2 - 1); k++) {
    const g = Math.abs(k) < w * 0.7 ? 1 : 0.5 + 0.5 * Math.cos((Math.PI * (Math.abs(k) - w * 0.7)) / (w * 0.6)), j = mid + k; if (j < 1 || j >= N / 2) continue;
    a[(k + M) % M] = re[j] * g; b[(k + M) % M] = -im[j] * g;
  }
  makeFFT(M)(a, b); // conjugate in, conjugate out: the way back
  const fps = (M * rate) / N, n = Math.floor((x.length / rate) * fps), amp = new Float64Array(n), phase = new Float64Array(n);
  for (let i = 0; i < n; i++) { amp[i] = (2 * Math.hypot(a[i], b[i])) / N; phase[i] = Math.atan2(-b[i], a[i]); }
  return { amp, phase, fps };
}
export const SPEEDS = [0.05, 0.15, 0.4, 0.8, 1.6, 3.2, 6.4, 12];
/** Wavering in parts of the mean, by speed. */
export function wavers(amp, fps) {
  const n = amp.length, mean = amp.reduce((s, v) => s + v, 0) / n; let N = 1; while (N < n) N *= 2;
  const re = new Float64Array(N), im = new Float64Array(N); let e = 0;
  for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n); re[i] = (amp[i] / mean - 1) * w; e += w * w; }
  makeFFT(N)(re, im);
  return SPEEDS.slice(1).map((hi, k) => { let s = 0; for (let i = 1; i < N / 2; i++) { const f = (i * fps) / N; if (f >= SPEEDS[k] && f < hi) s += 2 * (re[i] ** 2 + im[i] ** 2); } return Math.sqrt(s / N / e); });
}
if (process.argv[1].endsWith('inner.mjs')) {
  const cases = [['minor', 155, 235, [36, 48, 55, 60, 62, 67, 72, 74]], ['minor', 62, 89, [43, 48, 60, 67, 72, 84]], ['minor', 101, 109.5, [44, 63, 67]], ['space', 31, 36, [58, 62, 74]], ['space', 21, 26, [44, 51, 60, 72]], ['space', 79.5, 85, [48, 55, 60, 63]]];
  console.log('speeds'.padEnd(26), SPEEDS.slice(1).map((v, i) => `${SPEEDS[i]}-${v}`.padStart(9)).join(''));
  for (const [piece, from, to, notes] of cases) {
    const { left, right, rate } = decode(PIECE(piece), 24000), x = left.map((v, i) => (v + right[i]) / 2).slice(from * rate, to * rate);
    for (const m of notes) {
      const f = hzOf(m), { amp, phase, fps } = envelope(x, rate, f, Math.min(9, f * 0.028)), cut = Math.round(fps * 0.5), a = amp.slice(cut, -cut);
      // Without the fall of the whole: against a mean over 3 seconds.
      const h = Math.round(1.5 * fps), even = a.map((v, i) => { let s = 0, n = 0; for (let k = Math.max(0, i - h); k <= Math.min(a.length - 1, i + h); k++) { s += a[k]; n++; } return v / (s / n); });
      const mean = even.reduce((s, v) => s + v, 0) / even.length, sd = Math.sqrt(even.reduce((s, v) => s + (v - mean) ** 2, 0) / even.length) / mean;
      let turns = []; for (let i = cut; i + 5 < phase.length - cut; i++) { let d = phase[i + 5] - phase[i]; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); turns.push(1200 * Math.log2(1 + (d * fps) / 5 / (2 * Math.PI) / f)); }
      turns.sort((p, q) => p - q);
      console.log(`${piece} ${from} ${nameOf(m).padEnd(4)} sd ${sd.toFixed(2)}`.padEnd(26), wavers(even, fps).map((v) => v.toFixed(3).padStart(9)).join(''), '  cents 10/50/90%', [0.1, 0.5, 0.9].map((q) => turns[Math.floor(q * turns.length)].toFixed(0)).join('/'), ' low', Math.min(...even).toFixed(2));
    }
  }
}
