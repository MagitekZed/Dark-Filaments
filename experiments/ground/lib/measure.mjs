// lib/measure.mjs: what can be said about a sound without hearing it. Everything takes { left, right, rate } and gives numbers.
import { spectra, dB, hzOf } from './audio.mjs';

const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const sorted = (a) => Float64Array.from(a).sort();
export const quantile = (a, q) => { const s = sorted(a); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : NaN; };
const mono = ({ left, right }) => left.map((v, i) => (v + right[i]) / 2);

/** Takes a third (or so) of the samples away with a simple but steep enough low pass. Only for whole factors. */
function down(x, by) {
  if (by === 1) return x;
  const taps = 16 * by + 1, h = new Float64Array(taps), mid = (taps - 1) / 2, fc = 0.45 / by; let s = 0;
  for (let i = 0; i < taps; i++) { const t = i - mid; h[i] = (t ? Math.sin(2 * Math.PI * fc * t) / (Math.PI * t) : 2 * fc) * (0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 1)) / (taps + 1))); s += h[i]; }
  const out = new Float32Array(Math.floor(x.length / by));
  for (let i = 0; i < out.length; i++) { let v = 0; for (let k = 0; k < taps; k++) { const j = i * by + k - mid; if (j >= 0 && j < x.length) v += x[j] * h[k]; } out[i] = v / s; }
  return out;
}

/** Plomp and Levelt's roughness between two pure tones, as Sethares wrote it down. */
export function rub(f1, a1, f2, a2) {
  if (f1 > f2) return rub(f2, a2, f1, a1);
  const s = 0.24 / (0.0207 * f1 + 18.96), x = s * (f2 - f1);
  return Math.min(a1, a2) * (Math.exp(-3.51 * x) - Math.exp(-5.75 * x));
}

export function measure(sound) {
  const { rate } = sound, x = mono(sound), seconds = x.length / rate, out = { seconds };

  // ─── The spectrum, in half tones, twice a second ───
  const by = Math.max(1, Math.floor(rate / 24000)), y = down(x, by), r = rate / by, SIZE = 8192, HOP = Math.round(r / 2);
  const BANDS = 100, LOW = 24; // half tones from C1
  const frames = [], rough = [], centres = [], flat = [];
  let above5 = 0, above2 = 0, below80 = 0, below160 = 0, all = 0;
  for (const { pow } of spectra(y, SIZE, HOP)) {
    const band = new Float64Array(BANDS), peaks = []; let sum = 0, top = 0, log = 0, lin = 0, count = 0;
    for (let i = 2; i < pow.length - 1; i++) {
      const f = (i * r) / SIZE, p = pow[i]; sum += p; top += p * f;
      const b = Math.round(69 + 12 * Math.log2(f / 440)) - LOW; if (b >= 0 && b < BANDS) band[b] += p;
      if (f < 80) below80 += p; if (f < 160) below160 += p; if (f > 2000) above2 += p; if (f > 5000) above5 += p;
      if (f > 300 && f < 3000) { log += Math.log(p + 1e-18); lin += p; count++; }
      if (p > pow[i - 1] && p > pow[i + 1] && p > 1e-9 && f > 40 && f < 5000) peaks.push([f, Math.sqrt(p)]);
    }
    all += sum; frames.push(band);
    flat.push(dB(Math.exp(log / count)) - dB(lin / count));
    if (sum > 1e-7) centres.push(top / sum);
    // Roughness of the 24 strongest partials, against their own strength: does not depend on how loud it is.
    peaks.sort((a, b) => b[1] - a[1]); const p = peaks.slice(0, 24); let d = 0, e = 0;
    for (let i = 0; i < p.length; i++) { e += p[i][1]; for (let j = i + 1; j < p.length; j++) d += rub(p[i][0], p[i][1], p[j][0], p[j][1]); }
    if (sum > 1e-7) rough.push(d / (e + 1e-12));
  }
  Object.assign(out, {
    centreHz: mean(centres), centreMovesHz: Math.sqrt(mean(centres.map((c) => (c - mean(centres)) ** 2))),
    below80dB: dB(below80 / all), below160dB: dB(below160 / all), above2kdB: dB(above2 / all), above5kdB: dB(above5 / all),
    roughMean: mean(rough), rough90: quantile(rough, 0.9), noisiness: mean(flat),
  });

  // ─── How much it changes: mean difference in dB of the half tones that count, so many seconds later ───
  const smooth = frames.map((_, i) => { const s = new Float64Array(BANDS); let n = 0; for (let k = Math.max(0, i - 1); k <= Math.min(frames.length - 1, i + 1); k++) { n++; for (let b = 0; b < BANDS; b++) s[b] += frames[k][b]; } return s.map((v) => dB(v / n)); });
  out.moves = {};
  for (const lag of [1, 5, 15, 30, 60]) {
    const d = [];
    for (let i = 0; i + lag * 2 < smooth.length; i += 2) {
      const a = smooth[i], b = smooth[i + lag * 2], top = Math.max(...a, ...b); if (top < -75) continue;
      let s = 0, n = 0; for (let k = 0; k < BANDS; k++) if (Math.max(a[k], b[k]) > top - 30) { s += Math.min(30, Math.abs(Math.max(a[k], top - 45) - Math.max(b[k], top - 45))); n++; }
      d.push(s / n);
    }
    out.moves[lag] = mean(d);
  }
  // How long it stays (nearly) the same: longest and usual run in which the picture of 5 seconds differs by less than 4 dB from where the run began.
  const five = []; for (let i = 0; i + 10 <= frames.length; i += 10) { const s = new Float64Array(BANDS); for (let k = 0; k < 10; k++) for (let b = 0; b < BANDS; b++) s[b] += frames[i + k][b] / 10; five.push(s.map(dB)); }
  const far = (a, b) => { const top = Math.max(...a, ...b); let s = 0, n = 0; for (let k = 0; k < BANDS; k++) if (Math.max(a[k], b[k]) > top - 25) { s += Math.abs(Math.max(a[k], top - 40) - Math.max(b[k], top - 40)); n++; } return s / n; };
  const runs = []; let from = 0; for (let i = 1; i <= five.length; i++) if (i === five.length || far(five[from], five[i]) > 4) { runs.push((i - from) * 5); from = i; }
  out.sameFor = { usual: quantile(runs, 0.5), longest: Math.max(...runs) };

  // ─── The inner life of a tone: how much each strong half tone trembles between 0.4 and 6 times a second ───
  const life = [], beats = [];
  {
    const S = 2048, H = Math.round(r / 24), rows = []; for (const { pow } of spectra(y, S, H)) rows.push(Float64Array.from(pow)); const fps = r / H;
    for (let m = 55; m <= 84; m++) {
      const bin = Math.round((hzOf(m) * S) / r), e = rows.map((p) => Math.sqrt(p[bin - 1] + p[bin] + p[bin + 1])), W = Math.round(fps * 4);
      for (let i = 0; i + W < e.length; i += W) {
        const some = e.slice(i, i + W), av = mean(some); if (av < 1.2e-3) continue;
        // Without the slow swell: against its own mean over one second.
        const h = Math.round(fps / 2); let slow = 0, fast = 0, n = 0;
        for (let k = h; k < W - h; k++) {
          let one = 0; for (let j = -h; j <= h; j++) one += some[k + j]; one /= 2 * h + 1;
          let few = 0; for (let j = -1; j <= 1; j++) few += some[k + j]; few /= 3;
          slow += ((few - one) / av) ** 2; fast += ((some[k] - few) / av) ** 2; n++;
        }
        life.push(Math.sqrt(slow / n)); beats.push(Math.sqrt(fast / n));
      }
    }
  }
  out.life = quantile(life, 0.5); out.lifeRange = [quantile(life, 0.1), quantile(life, 0.9)]; out.flutter = quantile(beats, 0.5);

  // ─── A pulse: does the loudness come back at an even distance? ───
  {
    // Only what is above 150 Hz: the waves of a deep tone themselves are as slow as the steps here, and would pass for a pulse.
    const S = 2048, H = Math.round(r / 50), from = Math.ceil((150 * S) / r), e = []; for (const { pow } of spectra(y, S, H)) { let s = 0; for (let k = from; k < pow.length; k++) s += pow[k]; e.push(dB(s)); }
    const on = e.map((v, i) => (i ? Math.max(0, Math.max(v, -70) - Math.max(e[i - 1], -70)) : 0)), av = mean(on), z = on.map((v) => v - av), zero = z.reduce((s, v) => s + v * v, 0);
    let best = 0, lagBest = 0; for (let lag = 13; lag <= 200; lag++) { let s = 0; for (let i = 0; i + lag < z.length; i++) s += z[i] * z[i + lag]; s /= zero; if (s > best) { best = s; lagBest = lag; } }
    out.pulse = { strength: best, seconds: lagBest / 50 };
    // How fast tones come: the steepest rise in each 5 seconds, dB in a tenth of a second.
    const rise = []; for (let i = 0; i + 250 < e.length; i += 250) { let m = 0; for (let k = 5; k < 250; k++) m = Math.max(m, Math.max(e[i + k], -70) - Math.max(e[i + k - 5], -70)); rise.push(m); }
    out.riseDbIn100ms = { usual: quantile(rise, 0.5), most: quantile(rise, 0.95) };
  }

  // ─── Clicks: a blow of a few ms above 6 kHz (or a third of the rate) that stands out of the half second around it ───
  {
    const cut = Math.min(6000, rate / 3), w = Math.exp((-2 * Math.PI * cut) / rate), n = x.length, hp = new Float32Array(n);
    let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { a += (1 - w) * (x[i] - a); const h1 = x[i] - a; b += (1 - w) * (h1 - b); const h2 = h1 - b; c += (1 - w) * (h2 - c); hp[i] = h2 - c; }
    const H = Math.round(rate * 0.003), e = []; for (let i = 0; i + H <= n; i += H) { let s = 0; for (let k = 0; k < H; k++) s += hp[i + k] ** 2; e.push(dB(s / H)); }
    const found = []; for (let i = 80; i + 80 < e.length; i++) { if (e[i] < -75) continue; if (e[i] < e[i - 1] || e[i] < e[i + 1]) continue; const near = quantile([...e.slice(i - 80, i - 4), ...e.slice(i + 5, i + 80)], 0.5); if (e[i] > near + 18) found.push({ at: +((i * H) / rate).toFixed(2), dB: Math.round(e[i]), over: Math.round(e[i] - near) }); }
    out.clicks = found;
    let step = 0; for (let i = 1; i < n; i++) step = Math.max(step, Math.abs(x[i] - x[i - 1])); out.biggestStep = step;
  }

  // ─── Left and right ───
  { let lr = 0, ll = 0, rr = 0; const { left, right } = sound; for (let i = 0; i < left.length; i++) { lr += left[i] * right[i]; ll += left[i] ** 2; rr += right[i] ** 2; } out.leftRightAlike = lr / Math.sqrt(ll * rr + 1e-20); let s = 0, m = 0; for (let i = 0; i < left.length; i++) { s += (left[i] - right[i]) ** 2; m += (left[i] + right[i]) ** 2; } out.sideAgainstMiddle = dB(s / (m + 1e-20)); }
  return out;
}

/** From the loudness of ffmpeg: how it breathes. */
export function breathing(l) {
  const s = l.m.filter((_, i) => l.at[i] > 1), ref = l.I, quiet = s.map((v) => v < ref - 20);
  let most = 0, run = 0, rests = 0; for (const q of quiet) { run = q ? run + 1 : 0; if (run === 20) rests++; most = Math.max(most, run); }
  const swings = []; for (let i = 0; i + 200 < s.length; i += 100) { const some = s.slice(i, i + 200); swings.push(quantile(some, 0.95) - quantile(some, 0.05)); }
  return { quietShare: quiet.filter(Boolean).length / quiet.length, rests, longestRest: most / 10, swingIn20s: quantile(swings, 0.5) };
}
