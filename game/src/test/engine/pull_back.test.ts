// The shared tier transition's math: continuous, and at rest at both ends.
import { describe, it, expect } from 'vitest';
import { pullBackFrame, scaleFrom } from '../../scene/transitions/pullBackMath';

const ZOOM = 14;
const steps = Array.from({ length: 1001 }, (_, i) => i / 1000);

describe('pullBackFrame', () => {
  it('starts as exactly the old scene and ends as exactly the new one', () => {
    expect(pullBackFrame(0, ZOOM)).toEqual({ outgoingDistance: 1, incomingDistance: 1 / ZOOM, outgoingWeight: 1, incomingWeight: 0, align: 0 });
    expect(pullBackFrame(1, ZOOM)).toEqual({ outgoingDistance: ZOOM, incomingDistance: 1, outgoingWeight: 0, incomingWeight: 1, align: 1 });
  });

  it('shrinks both scenes by the same factor at every instant', () => {
    for (const p of steps) {
      const f = pullBackFrame(p, ZOOM);
      expect(f.outgoingDistance / f.incomingDistance).toBeCloseTo(ZOOM, 9);
    }
  });

  it('only ever pulls back, and never jumps', () => {
    const d = steps.map((p) => Math.log(pullBackFrame(p, ZOOM).incomingDistance));
    const moves = d.slice(1).map((x, i) => x - d[i]);
    expect(Math.min(...moves)).toBeGreaterThanOrEqual(0);
    // Peak speed of this easing is 1.875x the average.
    expect(Math.max(...moves)).toBeLessThan((1.9 * Math.log(ZOOM)) / 1000);
    expect(moves[0]).toBeLessThan(1e-6);
    expect(moves.at(-1)).toBeLessThan(1e-6);
  });

  it('keeps total brightness constant through the dissolve', () => {
    for (const p of steps) {
      const f = pullBackFrame(p, ZOOM);
      expect(f.outgoingWeight + f.incomingWeight).toBeCloseTo(1, 12);
    }
  });

  it('has the scenes lined up by the time they are equally bright', () => {
    const half = steps.find((p) => pullBackFrame(p, ZOOM).incomingWeight >= 0.5)!;
    expect(pullBackFrame(half, ZOOM).align).toBeGreaterThan(0.99);
  });

  it('with zoom 1 is a plain dissolve that moves nothing', () => {
    for (const p of steps) {
      const f = pullBackFrame(p, 1);
      expect([f.outgoingDistance, f.incomingDistance]).toEqual([1, 1]);
    }
    expect(pullBackFrame(0.5, 1).incomingWeight).toBeCloseTo(0.5, 12);
  });
});

describe('scaleFrom', () => {
  it('scales distance and keeps direction', () => {
    expect(scaleFrom([1, 2, 3], [2, 4, 6], 3)).toEqual([4, 8, 12]);
    expect(scaleFrom([1, 2, 3], [2, 4, 6], 1)).toEqual([2, 4, 6]);
  });
});
