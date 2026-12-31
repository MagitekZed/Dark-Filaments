// a-tables.js: the mathematics of instruments A. No sound file and no Web Audio in here: only numbers that are calculated once, so that it can
// run in a Worker beside the picture (a-worker.js) and in node.
//
// WHY A CHEAP SYNTHESIZER SOUNDS CHEAP: each of its overtones is one line, always as loud, always in tune. Measured in the owner's two pieces
// (a-work/lines.mjs) a tone is something else: a line with a cloud around it. The deeper, the more of it is the line (at C3 nearly all); the
// higher, the more is the cloud (at C5 three quarters), and the cloud is as wide as 1.2 thousandths of the tone's height, with long thin
// skirts. A cloud like that is what comes out if a voice never holds its pitch quite still, and many voices together do the same.
// So every overtone here gets exactly that: a line and a cloud, by a Fourier transform backwards (the way of Paul Nasca's PADsynth). What comes
// out trembles by itself, each overtone in its own way, left and right a little differently, and closes into a ring without a seam.

export const RATE = 24000; // There is nothing above 5 kHz in it, and what a browser adds between two samples lies above 19 kHz.

/** Numbers from 0 to 1, always the same for one start value. */
function dice(seed) {
  let s = Math.floor(seed * 2147483645) + 1;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

const turns = new Map();
/** Backwards Fourier transform in place, length a power of two, not divided by anything. */
export function toTime(re, im) {
  const n = re.length; let t = turns.get(n);
  if (!t) { t = { cos: new Float32Array(n / 2), sin: new Float32Array(n / 2) }; for (let i = 0; i < n / 2; i++) { t.cos[i] = Math.cos((2 * Math.PI * i) / n); t.sin[i] = Math.sin((2 * Math.PI * i) / n); } turns.set(n, t); }
  const { cos, sin } = t;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let x = re[i]; re[i] = re[j]; re[j] = x; x = im[i]; im[i] = im[j]; im[j] = x; } }
  for (let size = 2; size <= n; size *= 2) {
    const half = size >> 1, step = n / size;
    for (let i = 0; i < n; i += size) for (let j = 0, k = 0; j < half; j++, k += step) {
      const a = i + j, b = a + half, tr = re[b] * cos[k] - im[b] * sin[k], ti = im[b] * cos[k] + re[b] * sin[k];
      re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
    }
  }
}

/** One ring of sound for both ears. `parts`: { hz, loud (amplitude), line (0 to 1: share of its strength that stands still), cloud (Hz, half its
 *  width), breath (share that is spread over some 12 Hz to both sides), apart (0: both ears hear the same cloud, 1: each its own) }. */
export function weave({ size, rate = RATE, parts, veil, seed }) {
  const re = new Float32Array(size), im = new Float32Array(size), step = rate / size, next = dice(seed);
  const put = (k, lr, li, rr, ri) => { if (k < 2 || k >= size / 2) return; re[k] += lr - ri; im[k] += li + rr; re[size - k] += lr + ri; im[size - k] += rr - li; };
  for (const { hz, loud, line, cloud, breath = 0, apart } of parts) {
    const middle = Math.round(hz / step), strength = (loud * loud) / 4; // The square of a pair of bins that make a wave of this amplitude.
    const turn = 2 * Math.PI * next(), off = 0.55 * apart * (next() < 0.5 ? -1 : 1), l = Math.sqrt(strength * line);
    put(middle, l * Math.cos(turn + off), l * Math.sin(turn + off), l * Math.cos(turn - off), l * Math.sin(turn - off));
    const reach = Math.min(Math.round((0.045 * hz + 6) / step), middle - 2), shape = []; let sumCloud = 0, sumBreath = 0;
    for (let d = -reach; d <= reach; d++) {
      const f = (d * step) / cloud, b = (d * step) / 12, c = d === 0 && line > 0 ? 0 : 1 / (1 + f * f), e = Math.exp(-0.5 * b * b);
      shape.push([c, e]); sumCloud += c; sumBreath += e;
    }
    const angle = (apart * Math.PI) / 4, both = Math.cos(angle), own = Math.sin(angle);
    for (let d = -reach; d <= reach; d++) {
      const [c, e] = shape[d + reach], p = Math.sqrt(strength * ((1 - line - breath) * (c / sumCloud) + breath * (e / sumBreath))), u = 2 * Math.PI * next(), v = 2 * Math.PI * next();
      const a = p * both * Math.cos(u), b = p * both * Math.sin(u), x = p * own * Math.cos(v), y = p * own * Math.sin(v);
      put(middle + d, a + x, b + y, a - x, b - y);
    }
  }
  if (veil) { // A veil of air over the whole: chance from `from` to `to` Hz, softer towards both ends and falling by 9 dB in each octave.
    const a = Math.round(veil.from / step), b = Math.round(veil.to / step), shape = []; let sum = 0;
    for (let k = a; k < b; k++) { const x = Math.log(k / a) / Math.log(b / a), w = Math.sin(Math.PI * x) ** 2 * (k / a) ** -3; shape.push(w); sum += w; }
    for (let k = a; k < b; k++) { const p = veil.loud * Math.sqrt(shape[k - a] / sum / 4), u = 2 * Math.PI * next(), v = 2 * Math.PI * next(); put(k, p * Math.cos(u), p * Math.sin(u), p * Math.cos(v), p * Math.sin(v)); }
  }
  toTime(re, im);
  return [re, im];
}

/** How strongly the ear's curve of ITU-R BS.1770 (LUFS) weighs a height: a factor for the power. */
export function heard(hz) {
  const w = (2 * Math.PI * hz) / 48000, c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
  const of = (b0, b1, b2, a1, a2) => ((b0 + b1 * c1 + b2 * c2) ** 2 + (b1 * s1 + b2 * s2) ** 2) / ((1 + a1 * c1 + a2 * c2) ** 2 + (a1 * s1 + a2 * s2) ** 2);
  return of(1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585) * of(1, -2, 1, -1.99004745483398, 0.99007225036621);
}

// ─── The kinds of sound ───

const hzOf = (midi) => 440 * 2 ** ((midi - 69) / 12);
const hill = (hz, at, wide) => Math.exp(-0.5 * (Math.log2(hz / at) / wide) ** 2);
/** What stands still of a tone, and how wide its cloud is: as measured in the pieces. */
const alive = (hz, { still = 1, wide = 1, apart = 1 } = {}) => ({ line: Math.min(0.97, still / (1 + (hz / 760) ** 2)), cloud: Math.max(0.12, 0.0011 * hz * wide), apart: apart * Math.min(0.75, Math.max(0, 0.18 * Math.log2(hz / 100))) });

const KINDS = {
  /** The floor of a deep tone. The deep is the same for both ears, so these two are for one: half the work. */
  floor: { bases: [34, 44], size: 2 ** 16, rate: 12000, one: true, parts: (hz, next) => [1, 0.42, 0.16, 0.05].map((loud, i) => ({ hz: hz * (i + 1), loud, ...alive(hz * (i + 1)), breath: 0.003 })) },
  /** What a small loudspeaker hears of a deep tone: overtones where a cello's body answers. */
  body: { bases: [33, 39, 45], size: 2 ** 16, rate: 12000, one: true, parts: (hz, next) => Array.from({ length: 14 }, (_, i) => i + 2).filter((n) => n * hz < 1500).map((n) => {
    const f = n * hz; return { hz: f, loud: (1.5 / n ** 0.7) * (0.25 + hill(f, 370, 0.55)) * (0.7 + 0.6 * next()) / (1 + (f / 780) ** 4), ...alive(f, { still: 0.85 }), breath: 0.012 };
  }) },
  /** The voice of the chords: round, nearly only its own tone. */
  hum: { bases: [45, 51, 57, 63, 69, 75, 81], size: 2 ** 18, veil: 0.02, parts: (hz) => [1, 0.2, 0.09, 0.04, 0.02].map((loud, i) => {
    const f = hz * (i + 1); return { hz: f, loud: loud / (1 + (f / 1300) ** 4), ...alive(f), breath: 0.012 };
  }) },
  /** What comes and goes over it: overtones like bowed strings far back in a hall. Loud against a hum of 1, so high tones have hardly any. */
  bow: { bases: [45, 51, 57, 63, 69, 75, 81], size: 2 ** 17, veil: 0.04, parts: (hz, next) => Array.from({ length: 16 }, (_, i) => i + 2).filter((n) => n * hz < 3400).map((n) => {
    const f = n * hz, ripple = 0.65 + 0.7 * next();
    return { hz: f, loud: (1.25 / n ** 0.85) * (0.3 + hill(f, 420, 0.6) + 0.4 * hill(f, 900, 0.35)) * ripple / (1 + (f / 1050) ** 5), ...alive(f, { still: 0.75, wide: 1.4, apart: 1.2 }), breath: 0.025 };
  }) },
  /** Glass: a clear tone that hardly trembles. The far tones, the melody, and what is left of the chords when it gets cold. */
  glass: { bases: [50, 62, 74, 86], size: 2 ** 17, parts: (hz) => [[1, 1], [2, 0.09], [3, 0.03]].map(([n, loud]) => ({ hz: hz * n, loud: loud / (1 + (hz * n / 2600) ** 4), ...alive(hz * n, { still: 1.7, wide: 0.7 }), breath: 0.005 })) },
  /** Breath: air that is tuned to a tone, without a line in it, so that it never stands. Many voices very far away as much as wind. */
  air: { bases: [76], size: 2 ** 18, veil: 0.12, parts: (hz) => [[1, 1, 0.004], [1, 0.4, 0.03], [2, 0.1, 0.006]].map(([n, loud, wide]) => ({ hz: hz * n, loud, line: 0, cloud: hz * n * wide, apart: 0.6 })) },
};

/** The list of all rings, without calculating them yet. */
export const LIST = Object.entries(KINDS).flatMap(([kind, { bases, size, rate = RATE, parts, veil, one }], i) => bases.map((base, j) => {
  const step = rate / size, hz = Math.round(hzOf(base) / step) * step;
  return { kind, base, hz, size, rate, one, seed: 0.0713 * (i + 1) + 0.0217 * (j + 1), parts: parts(hz, dice(0.31 + 0.057 * i + 0.013 * j)), veil: veil && { from: Math.max(180, 0.8 * hz), to: Math.max(2600, 3 * hz), loud: veil } };
}));
/** [left, right], or [one]. */
export const makeRing = (ring) => weave(ring).slice(0, ring.one ? 1 : 2);

// ─── The room ───

/** The wave that a slow to and fro of the phase leaves standing on the average (Bessel's J0). */
const j0 = (x) => { let s = 0; for (let i = 0; i < 64; i++) s += Math.cos(x * Math.sin((Math.PI * (i + 0.5)) / 64)); return s / 64; };

/** An echo without walls: it blooms within a quarter of a second, is dense from the start, and loses its light first. Four bands of chance with an
 *  age and a width of their own: the deep is in the middle. Such an echo answers every single height by chance, so `seed` is the most even one of
 *  some hundreds (a-work/room.mjs), and `answers` says how strongly it answers each half tone, so that the instruments can allow for it. `meets`: how much of that is in step with the
 *  tone itself, if the echo comes `late` seconds and sways by `sways` (seconds): a deep tone and its echo add up or take from one another. */
export function makeEcho({ seconds = 8, seed = 0.716598, rise = 0.22, late = 0, sways = [] } = {}) {
  const n = RATE * seconds, next = dice(seed), BANDS = [[240, 0.85, 1, 0.16], [700, 0.78, 1, 0.36], [1700, 1.15, 0.95, 0.52], [4200, 2.4, 0.6, 0.75]]; // up to Hz, how fast it dies (nepers in a second), how loud, how wide
  const low = 1 - Math.exp((-2 * Math.PI * 110) / RATE), k = BANDS.map(([hz]) => 1 - Math.exp((-2 * Math.PI * hz) / RATE)), falls = BANDS.map((x) => Math.exp(-x[1] / RATE)), level = BANDS.map((x) => x[2]);
  const l = new Float32Array(n), r = new Float32Array(n), a = new Float64Array(8), b = new Float64Array(8); let deepL = 0, deepR = 0;
  for (let i = 0; i < n; i++) {
    const m = 2 * next() - 1, s = 2 * next() - 1, t = i / RATE; let L = 0, R = 0, underM = 0, underS = 0;
    for (let j = 0; j < 4; j++) {
      a[j] += (m - a[j]) * k[j]; b[j] += (a[j] - b[j]) * k[j]; a[j + 4] += (s - a[j + 4]) * k[j]; b[j + 4] += (a[j + 4] - b[j + 4]) * k[j];
      const x = (b[j] - underM) * level[j], y = (b[j + 4] - underS) * level[j] * BANDS[j][3]; L += x + y; R += x - y; underM = b[j]; underS = b[j + 4]; level[j] *= falls[j];
    }
    deepL += (L - deepL) * low; deepR += (R - deepR) * low;
    const x = t < rise ? t / rise : t > seconds - 2.5 ? (seconds - t) / 2.5 : 1, edge = x * x * (3 - 2 * x); l[i] = (L - deepL) * edge; r[i] = (R - deepR) * edge;
  }
  const size = 2 ** Math.ceil(Math.log2(n)), re = new Float32Array(size), im = new Float32Array(size); re.set(l); im.set(r); toTime(re, im);
  const step = RATE / size, mean = (from, to) => { let sum = 0, weight = 0; for (let i = Math.floor(from / step); i <= Math.ceil(to / step); i++) { sum += (re[i] ** 2 + im[i] ** 2 + re[size - i] ** 2 + im[size - i] ** 2) / 4 / i; weight += 1 / i; } return sum / weight; };
  // As loud as what goes in, on the average from C3 to C6, where each octave counts alike.
  const all = mean(130, 1050), g = 1 / Math.sqrt(all);
  const step2 = (m) => { let sum = 0, n = 0; for (let i = Math.floor(hzOf(m - 0.03) / step); i <= Math.ceil(hzOf(m + 0.03) / step); i++) { const w = 2 * Math.PI * i * step, a = (re[i] + re[size - i] + im[i] + im[size - i]) / 4, b = -(im[i] - im[size - i] - re[i] + re[size - i]) / 4; sum += (a * Math.cos(w * late) + b * Math.sin(w * late)) * sways.reduce((p, s) => p * j0(w * s), 1); n++; } return sum / n; };
  return { sides: [l.map((v) => v * g), r.map((v) => v * g)], meets: Array.from({ length: 110 }, (_, m) => (m < 24 ? 0 : step2(m) * g)), answers: Array.from({ length: 110 }, (_, m) => (m < 24 ? 1 : mean(hzOf(m - 0.05), hzOf(m + 0.05)) / all)) };
}
