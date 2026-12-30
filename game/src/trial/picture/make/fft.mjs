// make/fft.mjs — a Fourier transform of a cube, in place: numbers as re and im, x fastest. Sides are powers of two.

const BLOCK = 16; // lines at a time, or most of the time goes by waiting for the memory

export class Fft {
  constructor(n) {
    this.n = n;
    this.bits = Math.log2(n);
    this.cos = Float64Array.from({ length: n / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / n));
    this.sin = Float64Array.from({ length: n / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / n));
    this.turned = Uint32Array.from({ length: n }, (_, i) => { let r = 0; for (let b = 0; b < this.bits; b++) if (i & (1 << b)) r |= 1 << (this.bits - 1 - b); return r; });
    this.a = new Float64Array(n * BLOCK);
    this.b = new Float64Array(n * BLOCK);
  }

  /** `sign` -1 there, 1 back (and then divided by the number of cells). */
  cube(re, im, sign) {
    const { n } = this, all = n * n * n;
    for (let line = 0; line < n * n; line += BLOCK) this.lines(re, im, line * n, 1, n, sign);
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x += BLOCK) this.lines(re, im, z * n * n + x, n, 1, sign);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x += BLOCK) this.lines(re, im, y * n + x, n * n, 1, sign);
    if (sign > 0) for (let i = 0; i < all; i++) { re[i] /= all; im[i] /= all; }
  }

  /** BLOCK lines that begin at `from`, `next` apart; their numbers lie `step` apart. */
  lines(re, im, from, step, next, sign) {
    const { n, a, b, cos, sin, turned } = this;
    for (let i = 0; i < n; i++) {
      const to = turned[i] * BLOCK, start = from + i * step;
      for (let l = 0; l < BLOCK; l++) { a[to + l] = re[start + l * next]; b[to + l] = im[start + l * next]; }
    }
    for (let half = 1; half < n; half *= 2) {
      const stride = n / (2 * half);
      for (let k = 0; k < half; k++) {
        const c = cos[k * stride], s = sign * sin[k * stride];
        for (let i = k; i < n; i += 2 * half) {
          const p = i * BLOCK, q = (i + half) * BLOCK;
          for (let l = 0; l < BLOCK; l++) {
            const x = a[q + l] * c - b[q + l] * s, y = a[q + l] * s + b[q + l] * c;
            a[q + l] = a[p + l] - x; b[q + l] = b[p + l] - y;
            a[p + l] += x; b[p + l] += y;
          }
        }
      }
    }
    for (let i = 0; i < n; i++) {
      const start = from + i * step;
      for (let l = 0; l < BLOCK; l++) { re[start + l * next] = a[i * BLOCK + l]; im[start + l * next] = b[i * BLOCK + l]; }
    }
  }
}
