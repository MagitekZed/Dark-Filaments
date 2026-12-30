// picture/unpack.ts — reads web.bin, which make/pack.mjs has written: about 140,000 lights, each at four times.
//
// Where a light began is not written down: the box is walked through cell by cell on a way that stays close to itself, one
// light in each, and only how many cells lie between two that are used is. How far it has gone is guessed from the one before
// it, which began close by, and only what is wrong with that is written, in as few bits as such mistakes need on the average
// (a range coder, as in LZMA).

/** Cells to a side; how finely places are told, in units; and how finely how dense it is, in powers of ten. */
const CELLS = 128, STEP = 1 / 64, DENSE = 1 / 12;

class Reader {
  private range = 0xffffffff;
  private code = 0;
  private at = 1;
  private readonly bytes: Uint8Array;
  constructor(bytes: Uint8Array) {
    this.bytes = bytes;
    for (let i = 0; i < 4; i++) this.code = ((this.code << 8) | bytes[this.at++]) >>> 0;
  }
  bit(p: Uint16Array, i: number): number {
    const bound = (this.range >>> 11) * p[i];
    let b = 0;
    if (this.code < bound) {
      this.range = bound;
      p[i] += (2048 - p[i]) >> 5;
    } else {
      this.code = (this.code - bound) >>> 0;
      this.range -= bound;
      p[i] -= p[i] >> 5;
      b = 1;
    }
    while (this.range < 0x1000000) this.more();
    return b;
  }
  private plain(): number {
    this.range >>>= 1;
    const b = this.code >= this.range ? 1 : 0;
    if (b) this.code = (this.code - this.range) >>> 0;
    while (this.range < 0x1000000) this.more();
    return b;
  }
  private more() {
    this.range = (this.range * 256) >>> 0;
    this.code = ((this.code << 8) | this.bytes[this.at++]) >>> 0;
  }
  /** How many bits the last number had. */
  long = 0;
  number(p: Uint16Array): number {
    let n = 1;
    for (let b = 0; b < 5; b++) n = 2 * n + this.bit(p, n);
    n -= 32;
    this.long = n;
    if (!n) return 0;
    let z = 1;
    for (let from = 0; from < n - 1; from++) z = 2 * z + (from < 2 ? this.bit(p, 32 + 4 * n + (from ? 2 + (z & 1) : 1)) : this.plain());
    return z & 1 ? (z + 1) / 2 : -z / 2;
  }
}

/** By chance, but always the same for the same cell. */
function chanceOf(cell: number, axis: number): number {
  let t = Math.imul(cell ^ (cell >>> 15), 0x2c1b3c6d) ^ Math.imul(axis + 1, 0x297a2d39);
  t = Math.imul(t ^ (t >>> 12), 0x297a2d39);
  return ((t ^ (t >>> 15)) >>> 0) / 4294967296;
}
/** Every third bit of a number. */
function third(m: number): number {
  let x = 0;
  for (let b = 0; b < 7; b++) x |= ((m >> (3 * b)) & 1) << b;
  return x;
}

const models = (many: number) => Array.from({ length: many }, () => new Uint16Array(136).fill(1024));

/** Four times x, y, z and a fourth number for each light, each from 0 to 65535: at the beginning how much light it has, then
 *  how dense it is around it (in powers of ten, from -1.5 to 4). @param middle of the box, in the scene */
export async function unpack(bytes: Uint8Array, many: number, side: number, middle: readonly number[], box: { from: number; span: number }, pause: () => Promise<void>): Promise<Uint16Array<ArrayBuffer>> {
  const r = new Reader(bytes), kinds = models(65), [gap] = models(1), copies = new Uint16Array(64).fill(1024);
  const last = new Int32Array(12), mine = new Int32Array(12), was = new Int32Array(12), out = new Uint16Array(16 * many), light = new Float32Array(many), start = [0, 0, 0];
  const put = (x: number) => Math.round(Math.min(1, Math.max(0, (x - box.from) / box.span)) * 65535);
  let cell = -1, most = 0;
  for (let l = 0; l < many; l++) {
    if (l % 12000 === 11999) await pause();
    cell += r.number(gap);
    let copy = 1;
    for (let b = 0; b < 4; b++) copy = 2 * copy + r.bit(copies, copy);
    copy -= 16;
    const shift = [((copy % 3) - 1) * side, (Math.floor(copy / 3) - 1) * side, 0];
    for (let d = 0; d < 3; d++) {
      start[d] = ((third(cell >> d) + chanceOf(cell, d)) * side) / CELLS + middle[d] - side / 2 + shift[d];
      out[16 * l + d] = put(start[d]);
    }
    for (let i = 0; i < 9; i++) {
      const ahead = i < 3 ? 0 : mine[i - 3] - last[i - 3], guess = last[i] + Math.round((i < 6 ? 1.5 : 1.2) * ahead);
      mine[i] = guess + r.number(kinds[5 * i + Math.min(4, was[i] >> 1)]);
      was[i] = (was[i] + r.long + 1) >> 1;
      out[16 * l + 4 * (1 + Math.floor(i / 3)) + (i % 3)] = put(start[i % 3] + mine[i] * STEP);
    }
    for (let i = 9; i < 12; i++) {
      const more = r.number(kinds[5 * i + Math.min(4, was[i])]);
      mine[i] = last[i] + more;
      was[i] = Math.abs(more) >> 1;
      out[16 * l + 4 * (i - 8) + 3] = Math.round(((mine[i] * DENSE + 1.5) / 5.5) * 65535);
    }
    light[l] = 2 ** (r.number(kinds[60]) / 4);
    most = Math.max(most, light[l]);
    last.set(mine);
  }
  for (let l = 0; l < many; l++) out[16 * l + 3] = Math.round((light[l] / most) * 65535);
  return out;
}
