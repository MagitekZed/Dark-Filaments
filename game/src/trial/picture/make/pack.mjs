// make/pack.mjs — writes the lights small. unpack.ts reads them. What the two have in common is written down there.

import { L } from './layout.mjs';

const STEP = 1 / 64, DENSE = 1 / 12;
const CELLS = 128;

function chanceOf(cell, axis) {
  let t = Math.imul(cell ^ (cell >>> 15), 0x2c1b3c6d) ^ Math.imul(axis + 1, 0x297a2d39);
  t = Math.imul(t ^ (t >>> 12), 0x297a2d39);
  return ((t ^ (t >>> 15)) >>> 0) / 4294967296;
}
function third(m) { let x = 0; for (let b = 0; b < 7; b++) x |= ((m >> (3 * b)) & 1) << b; return x; }
/** Where the light of a cell begins, in the box. */
export const startOf = (cell, axis) => ((third(cell >> axis) + chanceOf(cell, axis)) * L) / CELLS;

class Writer {
  low = 0; range = 0xffffffff; cache = 0; waiting = 1; out = [];
  bit(p, i, b) {
    const bound = (this.range >>> 11) * p[i];
    if (b) { this.low += bound; this.range -= bound; p[i] -= p[i] >> 5; } else { this.range = bound; p[i] += (2048 - p[i]) >> 5; }
    while (this.range < 0x1000000) { this.range = (this.range * 256) >>> 0; this.shift(); }
  }
  plain(b) { this.range >>>= 1; if (b) this.low += this.range; while (this.range < 0x1000000) { this.range = (this.range * 256) >>> 0; this.shift(); } }
  shift() {
    if (this.low < 0xff000000 || this.low >= 0x100000000) {
      const carry = this.low >= 0x100000000 ? 1 : 0;
      let b = this.cache;
      do { this.out.push((b + carry) & 255); b = 255; } while (--this.waiting);
      this.cache = Math.floor(this.low / 0x1000000) & 255;
    }
    this.waiting++;
    this.low = (this.low % 0x1000000) * 256;
  }
  end() { for (let i = 0; i < 5; i++) this.shift(); return Buffer.from(this.out); }
  /** A whole number, small ones short. `kind`: which numbers it is like. */
  number(models, kind, x) {
    const z = x > 0 ? 2 * x - 1 : -2 * x, n = z ? 32 - Math.clz32(z) : 0, p = models[kind];
    let node = 1;
    for (let b = 4; b >= 0; b--) { const v = (n >> b) & 1; this.bit(p, node, v); node = 2 * node + v; }
    // The two bits after the first are not even, the rest is.
    for (let b = n - 2; b >= 0; b--) { const v = (z >> b) & 1, from = n - 2 - b; if (from < 2) this.bit(p, 32 + 4 * n + (from ? 2 + ((z >> (b + 1)) & 1) : 1), v); else this.plain(v); }
    return n;
  }
}
const models = (many) => Array.from({ length: many }, () => new Uint16Array(136).fill(1024));

/** lights: [{ at: cell in the order of the walk, copy, p: [b, c, d] as [x, y, z] of what it has gone, dense: [3], light }] in the order of the walk. */
export function pack(lights) {
  const w = new Writer(), kinds = models(13 * 5), last = new Int32Array(12), was = new Int32Array(12), gap = models(1), copies = new Uint16Array(64).fill(1024);
  let before = -1, sizes = {};
  for (const { at, copy, gone, dense, light } of lights) {
    w.number(gap, 0, at - before);
    before = at;
    for (let b = 3, node = 1; b >= 0; b--) { const v = (copy >> b) & 1; w.bit(copies, node, v); node = 2 * node + v; }
    const mine = new Int32Array(12);
    for (let t = 0; t < 3; t++) for (let d = 0; d < 3; d++) {
      const i = 3 * t + d, x = Math.round(gone[t][d] / STEP);
      const guess = guessOf(mine, last, i);
      mine[i] = x;
      const n = w.number(kinds, 5 * i + Math.min(4, was[i] >> 1), x - guess);
      sizes[t] = (sizes[t] ?? 0) + n + 1;
      was[i] = (was[i] + n + 1) >> 1;
    }
    for (let t = 0; t < 3; t++) { const i = 9 + t, x = Math.round(Math.min(4, Math.max(-1.5, dense[t])) / DENSE); mine[i] = x; w.number(kinds, 5 * i + Math.min(4, was[i]), x - last[i]); was[i] = Math.abs(x - last[i]) >> 1; }
    w.number(kinds, 5 * 12, light);
    last.set(mine);
  }
  const bin = w.end();
  console.log('bits a light', ((8 * bin.length) / lights.length).toFixed(1), Object.values(sizes).map((s) => (s / lights.length).toFixed(1)).join(' '));
  return bin;
}
/** Nobody goes far from where its neighbor goes; and who went somewhere goes on in that direction. */
export function guessOf(mine, last, i) {
  if (i < 3) return last[i];
  const ahead = mine[i - 3] - last[i - 3];
  return last[i] + Math.round(i < 6 ? 1.5 * ahead : 1.2 * ahead);
}
