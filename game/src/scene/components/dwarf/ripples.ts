// dwarf/ripples.ts — light that runs both ways along a stellar stream. PURE.
//
// The stream is cut into cells. A tap lights the cells it touches, in one row that runs
// one way and one that runs the other, and what is there simply travels on. So taps can
// come as fast as they like: nothing has to make room for a new ripple.

import { HELD } from '../../feedback/touch';

/** World units to a cell, how fast a ripple runs, and seconds in which it fades to a third. */
export const CELL = 1.1;
const SPEED = 17, FADES = 0.95;
/** Cells to each side of the finger that light up, more or less, and how fast they do. */
const WIDE = 2.6, RISES = 15;

export class Ripples {
  /** Per cell, 0..1 and a little over: what the stream's material reads. */
  readonly light: Float32Array;
  private up: Float32Array;
  private down: Float32Array;
  /** How far the rows have run beyond their last whole cell. */
  private ahead = 0;
  private readonly held: { cell: number; left: number }[] = [];
  private running = 0;

  constructor(length: number) {
    // Four to a vector: a row of single numbers would take up a vector each.
    const cells = Math.ceil(length / CELL / 4) * 4;
    this.light = new Float32Array(cells);
    this.up = new Float32Array(cells);
    this.down = new Float32Array(cells);
  }

  tap(cell: number): void {
    const near = this.held.find((h) => Math.abs(h.cell - cell) < 1);
    if (near) near.left = HELD;
    else this.held.push({ cell, left: HELD });
  }

  step(dt: number): void {
    const { up, down, light } = this, last = light.length - 1;
    if (!this.held.length && this.running < 0.002) {
      if (this.running > 0) for (const row of [light, up, down]) row.fill(0);
      this.running = 0;
      return;
    }
    const fade = Math.exp(-dt / FADES);
    for (let i = 0; i <= last; i++) {
      up[i] *= fade;
      down[i] *= fade;
    }
    this.ahead += (SPEED * dt) / CELL;
    for (; this.ahead >= 1; this.ahead--) {
      up.copyWithin(1, 0, last);
      up[0] = 0;
      down.copyWithin(0, 1);
      down[last] = 0;
    }
    const rise = Math.min(1, dt * RISES);
    for (const h of this.held) {
      h.left -= dt;
      for (let i = 0; i <= last; i++) {
        const full = Math.exp(-(((i + this.ahead - h.cell) / WIDE) ** 2)), back = Math.exp(-(((i - this.ahead - h.cell) / WIDE) ** 2));
        if (full > up[i]) up[i] += (full - up[i]) * rise;
        if (back > down[i]) down[i] += (back - down[i]) * rise;
      }
    }
    for (let k = this.held.length - 1; k >= 0; k--) if (this.held[k].left <= 0) this.held.splice(k, 1);
    this.running = 0;
    for (let i = 0; i <= last; i++) {
      const a = up[i] * (1 - this.ahead) + (up[i - 1] ?? 0) * this.ahead, b = down[i] * (1 - this.ahead) + (down[i + 1] ?? 0) * this.ahead;
      // Where the two are still one they are no brighter than one.
      light[i] = a + b - a * b;
      this.running = Math.max(this.running, up[i], down[i]);
    }
  }
}
