// Where a narrator line stands (ui/linePlace.ts).
import { describe, expect, it } from 'vitest';
import { placeLine, type Around, type Box } from '../../ui/linePlace';

const FREE: Box = { x: 24, y: 24, width: 364, height: 715 };
const READOUTS: Box = { x: 0, y: 0, width: 412, height: 100 };
const WIDE = { width: 340, height: 90 }, NARROW = { width: 240, height: 120 };
const place = (around: Partial<Around>, shapes = [WIDE, NARROW]) => {
  const { shape, ...at } = placeLine(shapes, { free: FREE, taken: [READOUTS], thing: [], heart: [], ...around });
  return { ...at, ...shape };
};
const gap = (b: Box, c: { x: number; y: number; r: number }) =>
  Math.hypot(Math.max(b.x - c.x, 0, c.x - b.x - b.width), Math.max(b.y - c.y, 0, c.y - b.y - b.height)) - c.r;

describe('placeLine', () => {
  it('stands beside its thing, close to it and off it, wherever that is', () => {
    for (const x of [40, 200, 380]) for (const y of [130, 400, 700]) {
      const thing = { x, y, r: 40 }, line = place({ thing: [thing] });
      expect(gap(line, thing)).toBeGreaterThan(0);
      expect(gap(line, thing)).toBeLessThan(60);
    }
  });

  it('stays in the free part, clear of the readouts', () => {
    for (const y of [60, 110, 720]) {
      const line = place({ thing: [{ x: 200, y, r: 50 }] });
      expect(line.y).toBeGreaterThanOrEqual(READOUTS.height);
      expect(line.x).toBeGreaterThanOrEqual(FREE.x);
      expect(line.x + line.width).toBeLessThanOrEqual(FREE.x + FREE.width);
      expect(line.y + line.height).toBeLessThanOrEqual(FREE.y + FREE.height);
    }
  });

  it('goes around what is bright, in a narrower shape if that helps', () => {
    const sun = { x: 340, y: 300, r: 60 }, thing = { x: 150, y: 400, r: 30 };
    const line = place({ thing: [thing], heart: [sun] });
    expect(gap(line, sun)).toBeGreaterThanOrEqual(0);
    expect(gap(line, thing)).toBeGreaterThan(0);
  });

  it('hangs in the upper third when it speaks of nothing in particular, or of something out of the picture', () => {
    for (const thing of [[], [{ x: 900, y: 400, r: 30 }]]) {
      const line = place({ thing });
      expect(line.y + line.height / 2).toBeLessThan(FREE.y + FREE.height / 3);
      expect(line.lean).toBe(0.5);
    }
  });

  it('leans toward its thing', () => {
    const wide = { free: { x: 24, y: 24, width: 1232, height: 500 }, taken: [], heart: [] };
    const beside = (x: number, blocked: number) => place({ ...wide, thing: [{ x, y: 270, r: 240 }], heart: [{ x: blocked, y: 270, r: 200 }] }).lean;
    expect(beside(300, -200)).toBe(0);
    expect(beside(980, 1500)).toBe(1);
  });
});
