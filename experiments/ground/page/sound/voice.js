// voice.js: one tone, calculated number by number: rings of sound that are read at their height, a soft filter, a coming and going, a place. It knows no
// browser either (see room.js). What a tone is made of, a.js and b.js say:
//
//   { from, to, level, pan, dry, wet, filter: { open, edge } or null, parts: [{ ring, pitch, level, pan, at, from, to }], joins }
//
//   from, to: seconds. level, pitch, open: a number, or a line: points [second, value] with straight lines between them.
//   ring: ringOf() below. pitch: 1 is as it was recorded. at: where in the ring it begins, 0 to 1. pan of a part: -1 to 1, null: in the middle.
//   joins: { at, over, behind }: it comes in at second `at`, in the middle of itself, and is read as far as it would be had it begun `behind` seconds later.
//   dry, wet: how much of it is heard directly, how much goes in at each of the four doors of the room. open: Hz, edge: dB, as the Q of a lowpass.
import { BLOCK } from './room.js';

/** A ring closes into itself: it is kept with its last number before its first and its first two after its last, so that reading it never has to look round. */
export function ringOf(sides, rate, from = 0, size = sides[0].length) {
  return { rate, size, sides: sides.map((x) => { const r = new Float32Array(size + 3); r.set(x.subarray(from, from + size), 1); r[0] = r[size]; r[size + 1] = r[1]; r[size + 2] = r[2]; return r; }) };
}

/** The value of a line at a second. Lines are asked in order, so it remembers where it was. */
export function lineOf(points) {
  if (typeof points === 'number') return () => points;
  let i = 0; const last = points.length - 1;
  return (t) => {
    while (i > 0 && points[i][0] > t) i--;
    while (i < last && points[i + 1][0] <= t) i++;
    const [t0, v0] = points[i]; if (i === last || t <= t0) return v0;
    const [t1, v1] = points[i + 1]; return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0);
  };
}

// The rows of numbers. Each is a small function of its own, for then a browser makes the fastest of it: twice as fast as all in one.
const L = new Float64Array(BLOCK), R = new Float64Array(BLOCK);
/** Reads a ring from `pos` on, between its numbers, and adds it to L and R. Says where it is then. */
function read(x, size, pos, step, g, dg, l, r, i0, i1) {
  for (let i = i0; i < i1; i++) { const j = pos | 0, f = pos - j, a = x[j], b = x[j + 1], c = x[j + 2], d = x[j + 3], v = g * (b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))); L[i] += v * l; R[i] += v * r; g += dg; pos += step; if (pos >= size) pos -= size; }
  return pos;
}
/** The lowpass of the browsers, by the same formula. */
function lowpass(state, F, w, edge) {
  const c = Math.cos(w), al = Math.sin(w) / (2 * edge), a0 = 1 / (1 + al), b1 = (1 - c) * a0, b0 = b1 / 2, a1 = -2 * c * a0, a2 = (1 - al) * a0; let p = state[F], q = state[F + 1], u = state[F + 2], v = state[F + 3];
  for (let i = 0; i < BLOCK; i++) { const x = L[i], y = b0 * x + p; p = b1 * x - a1 * y + q; q = b0 * x - a2 * y; L[i] = y; const x2 = R[i], y2 = b0 * x2 + u; u = b1 * x2 - a1 * y2 + v; v = b0 * x2 - a2 * y2; R[i] = y2; }
  state[F] = p; state[F + 1] = q; state[F + 2] = u; state[F + 3] = v;
}
/** To the doors: the middle of both sides, for the place of the echo is in how much comes in at which door. */
function enter(d0, d1, d2, d3, at, g, dg, s0, s1, s2, s3) { for (let i = 0, j = at; i < BLOCK; i++, j++) { const m = (L[i] + R[i]) * 0.5 * g; g += dg; d0[j] += m * s0; d1[j] += m * s1; d2[j] += m * s2; d3[j] += m * s3; } }
/** Directly. As a StereoPanner: what is on the side it leaves goes over to the other one. */
function give(leaves, gets, from, to, at, g, dg, near, over) { for (let i = 0, j = at; i < BLOCK; i++, j++) { const v = from[i] * g; leaves[j] += v * near; gets[j] += to[i] * g + v * over; g += dg; } }

export function createVoice(rate, tone) {
  const parts = tone.parts.map(({ ring, pitch, level, pan, at, from = tone.from, to = tone.to }) => {
    const [l, r] = pan === null || pan === undefined ? [1, 1] : [Math.cos(((pan + 1) * Math.PI) / 4), Math.sin(((pan + 1) * Math.PI) / 4)];
    return { x: ring.sides[0], z: ring.sides[1] ?? null, size: ring.size, pitch: lineOf(pitch), much: ring.rate / rate, level: lineOf(level), l, r, begins: at * ring.size, from: Math.ceil(from * rate), to: Math.ceil(to * rate) };
  });
  const level = lineOf(tone.level), open = tone.filter ? lineOf(tone.filter.open) : null, edge = tone.filter ? 10 ** (tone.filter.edge / 20) : 1, second = BLOCK / rate;
  const [near, over] = [Math.cos((Math.abs(tone.pan) * Math.PI) / 2), Math.sin((Math.abs(tone.pan) * Math.PI) / 2)], right = tone.pan > 0;
  const begins = tone.joins ? Math.floor((tone.joins.at * rate) / BLOCK) * BLOCK : Math.ceil(tone.from * rate);
  if (tone.joins) for (const p of parts) { const until = begins / rate - tone.joins.behind; let t = p.from / rate, read = 0; while (t < until) { const d = Math.min(second, until - t); read += p.pitch(t + d / 2) * d; t += d; } p.begins = (p.begins + read * p.much * rate) % p.size; }
  /** Where each part is in its ring, and four numbers of the filter. */
  const state = new Float64Array(parts.length + 4), F = parts.length;
  const reset = () => { parts.forEach((p, i) => { state[i] = p.begins; }); state.fill(0, F); }; reset();
  let hold = null, to = tone.to;

  return {
    from: begins, state, reset,
    /** Sooner than planned: a line that is taken times all of it. */
    set hold(points) { hold = points && lineOf(points); },
    get to() { return Math.ceil(to * rate); }, set to(second) { to = second; },
    /** BLOCK numbers from `n` on, added to what is there. */
    run(n, dryL, dryR, doors, at) {
      const t = n / rate; let g = level(t) * (hold ? hold(t) : 1); const dg = (level(t + second) * (hold ? hold(t + second) : 1) - g) / BLOCK; if (g === 0 && dg === 0) return;
      L.fill(0); R.fill(0);
      for (let k = 0; k < F; k++) {
        const p = parts[k]; if (n + BLOCK <= p.from || n >= p.to) continue;
        const step = p.pitch(t + second / 2) * p.much, i0 = Math.max(0, p.from - n), i1 = Math.min(BLOCK, p.to - n), is = p.level(t), dl = (p.level(t + second) - is) / BLOCK, pos = state[k];
        if (p.z === null) state[k] = read(p.x, p.size, pos, step, is + dl * i0, dl, p.l, p.r, i0, i1);
        else { read(p.x, p.size, pos, step, is + dl * i0, dl, p.l, 0, i0, i1); state[k] = read(p.z, p.size, pos, step, is + dl * i0, dl, 0, p.r, i0, i1); }
      }
      if (open) lowpass(state, F, (2 * Math.PI * Math.min(open(t), 0.49 * rate)) / rate, edge);
      const { dry, wet } = tone; enter(doors[0], doors[1], doors[2], doors[3], at, g, dg, wet[0], wet[1], wet[2], wet[3]);
      if (right) give(dryL, dryR, L, R, at, g * dry, dg * dry, near, over); else give(dryR, dryL, R, L, at, g * dry, dg * dry, near, over);
    },
  };
}
