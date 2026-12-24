// The light paths of the flight to the center (scene/flight/lightPaths.ts), against the same
// paths followed step by step.

import { describe, expect, it } from 'vitest';
import { DataUtils } from 'three';
import { CRITICAL, DIRECTIONS, EyeAt, lightPaths, PATHS, pathAt, POINTS, sweptTo } from '../../scene/flight/lightPaths';

/** What light sweeps from the eye outward, looking `look` away from the hole's middle. */
function followed(look: number, r: number): number {
  let u = 1 / r, w = (u * Math.cos(look) * Math.sqrt(1 - 1 / r)) / Math.sin(look), angle = 0;
  const f = (v: number) => 1.5 * v * v - v, h = 0.0005;
  for (;;) {
    const k1 = f(u), k2 = f(u + (h / 2) * w), k3 = f(u + (h / 2) * (w + (h / 2) * k1)), k4 = f(u + h * (w + (h / 2) * k2));
    const next = u + h * w + ((h * h) / 6) * (k1 + k2 + k3);
    if (next >= 1) return Infinity;
    if (next <= 0) return angle + (h * u) / (u - next);
    w += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    u = next;
    angle += h;
  }
}

const light = lightPaths();

describe('light past a black hole', () => {
  it('ends in it below the critical distance and passes above', () => {
    for (let row = 0; row < PATHS; row++) expect(Number.isFinite(light.swept[row])).toBe(pathAt(row) > CRITICAL);
  });

  it('is bent by 2 / b far away', () => {
    const b = pathAt(PATHS - 1);
    expect(light.swept[PATHS - 1] - Math.PI).toBeCloseTo(2 / b + (0.9375 * Math.PI) / b ** 2 + 16 / 3 / b ** 3, 3);
    expect(sweptTo(1000, 1 / 2000)).toBeCloseTo(Math.asin(0.5), 3);
  });

  it('keeps the points of a path in order, from the edge of the gas inward', () => {
    for (const row of [3, 120, 135, 200, 255]) {
      const at = (i: number, j: number) => DataUtils.fromHalfFloat(light.table[(row * POINTS + i) * 4 + j]);
      expect(at(0, 0)).toBeCloseTo(26, 1);
      expect(at(POINTS - 1, 0)).toBeCloseTo(row < PATHS / 2 ? 1 : 26, 1);
      for (let i = 1; i < POINTS; i++) expect(at(i, 1)).toBeGreaterThanOrEqual(at(i - 1, 1));
    }
  });

  it.each([16, 24, 62, 400])('shows a star where its light really comes from, from %d away', (r) => {
    const eye = new EyeAt(light);
    eye.update(r);
    for (let i = 4; i < DIRECTIONS - 8; i += 12) {
      const from = Math.PI * (i / (DIRECTIONS - 1)) ** 2, [own, other, brighter] = eye.images.slice(i * 4);
      expect(Math.abs(Math.PI - followed(own, r) - from)).toBeLessThan(0.004);
      expect(own).toBeGreaterThan(from);
      expect(brighter).toBeGreaterThan(0.9);
      // The second image lies close to the dark, where a hair's breadth sweeps a lot more.
      const [a, b] = [followed(other * 0.997, r), followed(other * 1.003, r)];
      expect(Math.PI + from).toBeGreaterThan(b - 0.01);
      expect(Math.PI + from).toBeLessThan(a + 0.01);
    }
  });
});
