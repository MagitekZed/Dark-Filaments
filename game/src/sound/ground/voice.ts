// sound/ground/voice.ts — one tone, calculated number by number: rings of sound that are read at their height, a soft
// filter, a coming and going, a place. PURE: it knows no browser (see room.ts). What a tone is made of: made.ts.

import { BLOCK, type Send } from './room';

/** A number, or a line: points [second, value] with straight lines between them. */
export type Line = number | ReadonlyArray<readonly [number, number]>;

/** A loop that closes into itself. It is kept in half the room that numbers with a point need, and what is lost by that
 *  lies 100 dB below it. */
export interface Ring {
  /** Numbers a second, and how many there are. */
  rate: number;
  size: number;
  /** Its last number stands before its first and its first two after its last, so that reading it never has to look round. */
  numbers: Int16Array;
  /** What 1 is worth. */
  unit: number;
}
export function ringOf(x: Float32Array, rate: number): Ring {
  const size = x.length, numbers = new Int16Array(size + 3);
  let most = 1e-9;
  for (const v of x) most = Math.max(most, Math.abs(v));
  const unit = most / 32767;
  for (let i = 0; i < size; i++) numbers[i + 1] = Math.round(x[i] / unit);
  numbers[0] = numbers[size];
  numbers[size + 1] = numbers[1];
  numbers[size + 2] = numbers[2];
  return { rate, size, numbers, unit };
}

/** What a tone is made of. */
export interface Made extends Send {
  /** Seconds. */
  from: number;
  to: number;
  level: Line;
  /** -1 to 1. */
  pan: number;
  /** The lowpass: how far it is open, in Hz, and its edge in dB, as the Q of a browser's own. */
  open: Line;
  edge: number;
  parts: Array<{
    ring: Ring;
    /** 1: as it was recorded. */
    pitch: Line;
    level: Line;
    /** -1 to 1. Without: in the middle. */
    pan?: number;
    /** Where in the ring it begins, 0 to 1. */
    at: number;
  }>;
}

/** The value of a line at a second. Lines are asked in order, so it remembers where it was. */
export function lineOf(points: Line): (t: number) => number {
  if (typeof points === 'number') return () => points;
  const last = points.length - 1;
  let i = 0;
  return (t) => {
    while (i > 0 && points[i][0] > t) i--;
    while (i < last && points[i + 1][0] <= t) i++;
    const [t0, v0] = points[i];
    if (i === last || t <= t0) return v0;
    const [t1, v1] = points[i + 1];
    return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0);
  };
}

// ─── The rows of numbers. Each is a small function of its own, for then a browser makes the fastest of it ───

const L = new Float64Array(BLOCK), R = new Float64Array(BLOCK);
/** Reads a ring from `pos` on, between its numbers, and adds it to L and R. Says where it is then. */
function read(x: Int16Array, size: number, pos: number, step: number, g: number, dg: number, l: number, r: number, i0: number, i1: number): number {
  for (let i = i0; i < i1; i++) {
    const j = pos | 0, f = pos - j, a = x[j], b = x[j + 1], c = x[j + 2], d = x[j + 3], v = g * (b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))));
    L[i] += v * l;
    R[i] += v * r;
    g += dg;
    pos += step;
    if (pos >= size) pos -= size;
  }
  return pos;
}
/** The lowpass of the browsers, by the same formula. */
function lowpass(state: Float64Array, F: number, w: number, edge: number): void {
  const c = Math.cos(w), al = Math.sin(w) / (2 * edge), a0 = 1 / (1 + al), b1 = (1 - c) * a0, b0 = b1 / 2, a1 = -2 * c * a0, a2 = (1 - al) * a0;
  let p = state[F], q = state[F + 1], u = state[F + 2], v = state[F + 3];
  for (let i = 0; i < BLOCK; i++) {
    const x = L[i], y = b0 * x + p;
    p = b1 * x - a1 * y + q;
    q = b0 * x - a2 * y;
    L[i] = y;
    const x2 = R[i], y2 = b0 * x2 + u;
    u = b1 * x2 - a1 * y2 + v;
    v = b0 * x2 - a2 * y2;
    R[i] = y2;
  }
  state[F] = p;
  state[F + 1] = q;
  state[F + 2] = u;
  state[F + 3] = v;
}
/** To the doors: the middle of both sides, for the place of the echo is in how much comes in at which door. */
function enter([d0, d1, d2, d3]: readonly Float32Array[], at: number, g: number, dg: number, [s0, s1, s2, s3]: readonly number[]): void {
  for (let i = 0, j = at; i < BLOCK; i++, j++) {
    const m = (L[i] + R[i]) * 0.5 * g;
    g += dg;
    d0[j] += m * s0;
    d1[j] += m * s1;
    d2[j] += m * s2;
    d3[j] += m * s3;
  }
}
/** Directly. As a StereoPanner: what is on the side it leaves goes over to the other one. */
function give(leaves: Float32Array, gets: Float32Array, from: Float64Array, to: Float64Array, at: number, g: number, dg: number, near: number, over: number): void {
  for (let i = 0, j = at; i < BLOCK; i++, j++) {
    const v = from[i] * g;
    leaves[j] += v * near;
    gets[j] += to[i] * g + v * over;
    g += dg;
  }
}

export interface Voice {
  /** The numbers at which it begins and is over. */
  readonly from: number;
  readonly to: number;
  /** Where it is in each ring, and what its filter keeps: with this it goes on from any place. */
  readonly state: Float64Array;
  /** Back to its beginning. */
  reset(): void;
  /** Goes from second `at` on, in so many seconds. */
  fade(at: number, seconds: number): void;
  /** BLOCK numbers from `n` on, added to what is there: directly, and at the four doors of the room. */
  run(n: number, dryL: Float32Array, dryR: Float32Array, doors: readonly Float32Array[], at: number): void;
}

/** `rate`: numbers a second. */
export function createVoice(rate: number, made: Made): Voice {
  const parts = made.parts.map(({ ring, pitch, level, pan, at }) => {
    const [l, r] = pan === undefined ? [1, 1] : [Math.cos(((pan + 1) * Math.PI) / 4), Math.sin(((pan + 1) * Math.PI) / 4)];
    return { x: ring.numbers, size: ring.size, unit: ring.unit, pitch: lineOf(pitch), much: ring.rate / rate, level: lineOf(level), l, r, begins: at * ring.size };
  });
  const level = lineOf(made.level), open = lineOf(made.open), edge = 10 ** (made.edge / 20), second = BLOCK / rate, { dry, wet } = made;
  const near = Math.cos((Math.abs(made.pan) * Math.PI) / 2), over = Math.sin((Math.abs(made.pan) * Math.PI) / 2), right = made.pan > 0;
  const from = Math.ceil(made.from * rate), F = parts.length, state = new Float64Array(F + 4);
  let to = Math.ceil(made.to * rate);
  /** Sooner than planned: a line that is taken times all of it. */
  let points: Array<readonly [number, number]> = [[made.from, 1]], hold = lineOf(1);
  const reset = () => {
    parts.forEach((part, i) => (state[i] = part.begins));
    state.fill(0, F);
  };
  reset();

  return {
    from, state, reset,
    get to() { return to; },
    fade(at, seconds) {
      const is = lineOf(points)(at);
      points = points.filter(([t]) => t < at);
      for (let k = 0; k <= 8; k++) points.push([at + (seconds * k) / 8, is * (1 - k / 8) ** 2]);
      hold = lineOf(points);
      to = Math.ceil((at + seconds) * rate);
    },
    run(n, dryL, dryR, doors, at) {
      const t = n / rate, g = level(t) * hold(t), dg = (level(t + second) * hold(t + second) - g) / BLOCK;
      if (g === 0 && dg === 0) return;
      L.fill(0);
      R.fill(0);
      const i0 = Math.max(0, from - n);
      for (let k = 0; k < F; k++) {
        const { x, size, unit, pitch, much, level, l, r } = parts[k], is = level(t) * unit, d = (level(t + second) * unit - is) / BLOCK;
        state[k] = read(x, size, state[k], pitch(t + second / 2) * much, is + d * i0, d, l, r, i0, BLOCK);
      }
      lowpass(state, F, (2 * Math.PI * Math.min(open(t), 0.49 * rate)) / rate, edge);
      enter(doors, at, g, dg, wet);
      if (right) give(dryL, dryR, L, R, at, g * dry, dg * dry, near, over);
      else give(dryR, dryL, R, L, at, g * dry, dg * dry, near, over);
    },
  };
}
