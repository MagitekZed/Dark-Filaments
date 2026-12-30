// stretch.mjs: one note out of a recording, as a loop without a seam.
//
// The recording is cut into long overlapping windows (1.4 or 2.7 s), as in Paulstretch, and the window creeps through the place to and fro,
// so that a second becomes ten. Of each window only what belongs to one note is kept: narrow strips around the note and its overtones, with
// the strengths they have in the recording at that moment, moved to exactly the right height. The phases are not taken over. They are new:
// partly at random, as in Paulstretch, partly even, for with chance alone a single partial sinks into nothing every second or so, much more
// than it does in the recordings. `chance` says how much, and is set so that a tone wavers as deeply as the pads of the pieces (inner.mjs).
// The windows are laid down in a ring, so the end runs into the beginning by itself.
import { makeFFT, hzOf } from '../lib/audio.mjs';

export const RATE = 24000;
const along = (points, x) => { let a = points[0]; if (x <= a[0]) return a[1]; for (const b of points) { if (x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); a = b; } return a[1]; };
export function dice(seed) { let s = (Math.floor(seed * 7919) % 2147483646) + 1; for (let i = 0; i < 9; i++) s = (s * 48271) % 2147483647; return () => (s = (s * 48271) % 2147483647) / 2147483647; }

/** Loudness as the ear weighs it (K of BS.1770), as a mean square, from the spectrum of a whole ring. */
function kGain(f) {
  // The two filters of the norm at 48 kHz, their strength at f.
  const w = (2 * Math.PI * f) / 48000, c = Math.cos(w), s = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  const H = (b, a) => ((b[0] + b[1] * c + b[2] * c2) ** 2 + (b[1] * s + b[2] * s2) ** 2) / ((1 + a[1] * c + a[2] * c2) ** 2 + (a[1] * s + a[2] * s2) ** 2);
  return H([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585]) * H([1, -2, 1], [1, -1.99004745483398, 0.99007225036621]);
}
export function loudnessOf(x, rate = RATE) {
  let N = 1; while (N < x.length) N *= 2; const re = new Float64Array(N), im = new Float64Array(N); re.set(x); makeFFT(N)(re, im);
  let s = 0; for (let i = 1; i < N / 2; i++) s += (re[i] ** 2 + im[i] ** 2) * kGain((i * rate) / N);
  return -0.691 + 10 * Math.log10((2 * s) / N / x.length);
}

/** `x`: the recording, mono, RATE. `spec`: { midi, at: [from, to] in s, loop: s, window, caps: dB for each overtone against the note itself,
 *  chance: factor, bed: dB of what lies between the partials, all together, against the note, seed }. Returns a ring of loop * RATE samples, at -20 LUFS. */
export function winNote(x, { midi, source = midi, at: [from, to], loop, window: N = 32768, caps, chance = 1, bed = -17, seed = 1, wander = 0.4, top = 6000 }) {
  const roll = dice(seed), fft = makeFFT(N), df = RATE / N, T = loop * RATE, frames = Math.round((T / N) * 4), hann = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  const a = Math.round(from * RATE), room = Math.round((to - from) * RATE) - N; if (room < 0) throw new Error('the place is shorter than the window');
  // ─── What the recording has there ───
  const mags = [], mean = new Float64Array(N / 2);
  for (let n = 0; n < frames; n++) {
    const u = 0.5 - 0.5 * Math.cos((2 * Math.PI * (n + 0.5)) / frames), start = a + Math.round(u * room), re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < N; i++) re[i] = (x[start + i] ?? 0) * hann[i];
    fft(re, im); const m = new Float64Array(N / 2); for (let k = 0; k < N / 2; k++) { m[k] = Math.hypot(re[k], im[k]); mean[k] += m[k] ** 2 / frames; } mags.push(m);
  }
  const f1 = hzOf(source), partials = [], goal = hzOf(midi);
  for (let h = 1; h <= caps.length && goal * h < top; h++) {
    if (caps[h - 1] === null) continue;
    // Where it lies in truth: the strongest point within 45 cents (or two bins).
    const near = Math.max(2, (f1 * h * (2 ** (45 / 1200) - 1)) / df), mid = (f1 * h) / df; let best = Math.round(mid);
    for (let k = Math.round(mid - near); k <= mid + near; k++) if (mean[k] > mean[best]) best = k;
    const [p, q, r] = [mean[best - 1], mean[best], mean[best + 1]].map((v) => Math.log(v + 1e-20)), centre = best + Math.max(-0.5, Math.min(0.5, (0.5 * (p - r)) / (p - 2 * q + r || 1)));
    const wide = Math.max(3, Math.min((f1 * h * (2 ** (28 / 1200) - 1)) / df, 0.3 * (f1 / df), (f1 * h > 600 && h === 1 ? 2 : 3) / df));
    let power = 0; for (let k = Math.round(centre - wide); k <= centre + wide; k++) power += mean[k];
    partials.push({ h, centre, wide, power, cents: 1200 * Math.log2((centre * df) / (f1 * h)) });
  }
  const own = partials[0].power;
  // What lies more than 18 cents beside its place is the skirt of something else.
  for (const p of partials) { p.has = 10 * Math.log10(p.power / own); p.is = Math.min(p.has, caps[p.h - 1] - (Math.abs(p.cents) > 18 ? 20 : 0)); p.gain = 10 ** ((p.is - p.has) / 20); }
  // How strong all of it is in each window, evened out: a struck chord falls 10 dB on the way, and the loop must not.
  const strong = mags.map((m) => partials.reduce((s, p) => { let e = 0; for (let k = Math.round(p.centre - p.wide); k <= p.centre + p.wide; k++) e += m[k] ** 2; return s + e * p.gain ** 2; }, 0));
  const usual = strong.reduce((s, v) => s + v, 0) / frames, level = strong.map((v) => (usual / v) ** 0.45);
  // What lies between the partials: the quieter bins of each neighbourhood.
  const floor = new Float64Array(N / 2);
  for (let k = 8; k < N / 2 - 8; k += 4) { const w = Math.max(14, k * 0.16) | 0, some = []; for (let j = Math.max(1, k - w); j < Math.min(N / 2, k + w); j += Math.max(1, w >> 5)) some.push(mean[j]); some.sort((p, q) => p - q); const v = Math.sqrt(some[Math.floor(some.length * 0.3)] * 1.35); for (let j = k; j < k + 4; j++) floor[j] = v; }

  // Of that only the slope, from the note up to 4500 Hz: a lump in it is the skirt of another note.
  { let n = 0, sx = 0, sy = 0, xx = 0, xy = 0; const at = (k) => Math.log2((k * df) / goal);
    for (let u = -0.1; u < Math.log2(4500 / goal); u += 0.05) { const k = Math.round((goal * 2 ** u) / df), y = Math.log(floor[k] + 1e-12); n++; sx += u; sy += y; xx += u * u; xy += u * y; }
    const slope = Math.min(-0.5, Math.max(-1.6, (n * xy - sx * sy) / (n * xx - sx * sx))), base = (sy - slope * sx) / n; for (let k = 1; k < N / 2; k++) floor[k] = Math.exp(base + slope * at(k)); }

  // ─── The new phases ───
  /** A slow wandering in cents that is the same after `loop` seconds, and the phase that comes of it. */
  const slow = (rms, from, to) => { const all = []; for (let m = Math.max(1, Math.round(from * loop)); m <= to * loop; m++) all.push([m, roll() * 2 * Math.PI, 0.5 + roll()]); const e = Math.sqrt(all.reduce((s, [, , v]) => s + v * v / 2, 0)); return all.map(([m, p, v]) => [m, p, (v / e) * rms]); };
  const shared = slow(wander, 0.04, 0.3);
  for (const p of partials) {
    const f = goal * p.h; p.f = Math.round(f * loop) / loop; p.drift = [...shared, ...slow(0.7 * wander, 0.08, 0.5)]; p.start = roll() * 2 * Math.PI;
    p.chance = chance * along([[50, 0.15], [100, 0.28], [200, 0.32], [400, 0.3], [600, 0.22], [1100, 0.2], [2000, 0.34]], f);
    p.cents2 = (t) => p.drift.reduce((s, [m, q, v]) => s + v * Math.sin((2 * Math.PI * m * t) / loop + q), 0);
    p.phase = (t) => p.start + 2 * Math.PI * p.f * t + p.drift.reduce((s, [m, q, v]) => s - (p.f * Math.LN2 / 1200) * v * (loop / m) * Math.cos((2 * Math.PI * m * t) / loop + q), 0);
  }

  // ─── Laid down in a ring ───
  const out = new Float64Array(T), sum = new Float64Array(T), low = goal * 0.95 / df, bedAt = (k) => { const f = k * df; return floor[k] * Math.min(1, Math.max(0, (k / low - 0.6) / 0.4)) ** 2 * Math.min(1, (1200 / f) ** 0.5); };
  let bedPower = 0; for (let k = Math.max(4, Math.floor(low * 0.6)); k < Math.min(N / 2, 5000 / df); k++) bedPower += bedAt(k) ** 2;
  const bedGain = Math.sqrt((usual / bedPower) * 10 ** (bed / 10));
  for (let n = 0; n < frames; n++) {
    // Not quite evenly spaced, or the windows themselves would be heard as a faint pulse.
    const centre = Math.round(((n + 0.5 * (roll() - 0.5)) * T) / frames), t = centre / RATE, m = mags[n], re = new Float64Array(N), im = new Float64Array(N);
    const put = (k, v, ph) => { if (k < 1 || k >= N / 2) return; const c = v * Math.cos(ph), s = v * Math.sin(ph); re[k] += c; im[k] += s; re[N - k] += c; im[N - k] -= s; };
    for (const p of partials) {
      const target = (p.f * 2 ** (p.cents2(t) / 1200)) / df, ph = p.phase(t);
      for (let k = Math.ceil(target - p.wide); k <= target + p.wide; k++) {
        const j = k - target + p.centre, i = Math.floor(j), v = m[i] * (1 - j + i) + m[i + 1] * (j - i), edge = Math.abs(k - target) / p.wide;
        put(k, v * p.gain * level[n] * (edge < 0.6 ? 1 : Math.cos(((edge - 0.6) / 0.4) * (Math.PI / 2)) ** 2), ph + p.chance * Math.PI * (2 * roll() - 1));
      }
    }
    if (bed > -90) for (let k = Math.max(4, Math.floor(low * 0.6)); k < Math.min(N / 2, 5000 / df); k++) put(k, bedAt(k) * bedGain * level[n] * Math.sqrt(strong[n] / usual), roll() * 2 * Math.PI);
    // Conjugate in, conjugate out: the way back. The middle of the window is second t.
    for (let k = 0; k < N; k++) im[k] = -im[k]; fft(re, im);
    for (let i = 0; i < N; i++) { const at = (((centre + i - N / 2) % T) + T) % T, j = (i + N / 2) % N; out[at] += re[j] * hann[i]; sum[at] += hann[i] ** 2; }
  }
  for (let i = 0; i < T; i++) out[i] /= sum[i];
  const g = 10 ** ((-20 - loudnessOf(out)) / 20); for (let i = 0; i < T; i++) out[i] *= g;
  return { ring: out, partials: partials.map(({ h, cents, has, is }) => ({ h, cents: +cents.toFixed(1), has: +has.toFixed(1), is: +is.toFixed(1) })), stretch: (loop / 2) / (room / RATE), frames };
}

/** A breath: what lies high up in the recording, all phases new, gathered softly around one note and its octave. No partial stands out. */
export function winBreath(x, { midi, at: [from, to], loop, window: N = 16384, wide = 190, wall = -16, seed = 1 }) {
  const roll = dice(seed), fft = makeFFT(N), df = RATE / N, T = loop * RATE, frames = Math.round((T / N) * 4), hann = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  const a = Math.round(from * RATE), room = Math.round((to - from) * RATE) - N, out = new Float64Array(T), sum = new Float64Array(T), f0 = hzOf(midi);
  const mask = Float64Array.from({ length: N / 2 }, (_, k) => { const f = Math.max(1, k * df), hump = (h, dB) => 10 ** (dB / 20) * Math.exp(-0.5 * ((1200 * Math.log2(f / (f0 * h))) / wide) ** 2), base = 10 ** (wall / 20) * Math.exp(-0.5 * (Math.log2(f / (f0 * 1.1)) / 0.75) ** 2); return Math.hypot(hump(1, 0), hump(2, -17), hump(3, -30), base); });
  for (let n = 0; n < frames; n++) {
    const u = 0.5 - 0.5 * Math.cos((2 * Math.PI * (n + 0.5)) / frames), start = a + Math.round(u * room), re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < N; i++) re[i] = (x[start + i] ?? 0) * hann[i]; fft(re, im);
    // The recording's own strengths, smoothed over a whole tone and evened out over the octaves: a wind, but one of this room.
    const e = new Float64Array(N / 2 + 1); for (let k = 0; k < N / 2; k++) e[k + 1] = e[k] + re[k] ** 2 + im[k] ** 2;
    const r2 = new Float64Array(N), i2 = new Float64Array(N);
    for (let k = 4; k < N / 2; k++) { const w = Math.max(3, k * 0.1) | 0, lo = Math.max(0, k - w), hi = Math.min(N / 2, k + w), v = Math.sqrt((e[hi] - e[lo]) / (hi - lo)) * (k * df / f0) ** 1.2 * mask[k], own = Math.hypot(re[k], im[k]) / (Math.sqrt((e[hi] - e[lo]) / (hi - lo)) + 1e-12), ph = roll() * 2 * Math.PI, s = v * Math.min(1.6, 0.5 + 0.5 * own); r2[k] = s * Math.cos(ph); i2[k] = -s * Math.sin(ph); r2[N - k] = r2[k]; i2[N - k] = -i2[k]; }
    // As strong in every window as in all of them, for a wind does not stop.
    let e2 = 0; for (let k = 4; k < N / 2; k++) e2 += r2[k] ** 2 + i2[k] ** 2; const even = 1 / Math.sqrt(e2); for (let k = 0; k < N; k++) { r2[k] *= even; i2[k] *= even; }
    fft(r2, i2); const centre = Math.round((n * T) / frames);
    for (let i = 0; i < N; i++) { const at = (((centre + i - N / 2) % T) + T) % T; out[at] += r2[i] * hann[i]; sum[at] += hann[i] ** 2; }
  }
  for (let i = 0; i < T; i++) out[i] /= sum[i];
  const g = 10 ** ((-20 - loudnessOf(out)) / 20); for (let i = 0; i < T; i++) out[i] *= g;
  return { ring: out, partials: [], stretch: (loop / 2) / (room / RATE), frames };
}
