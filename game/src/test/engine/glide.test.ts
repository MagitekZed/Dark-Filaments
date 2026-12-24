// A number that moves to its new value (scene/hooks/useGlide.ts): how what is bought grows in.
import { describe, expect, it } from 'vitest';
import { glideTo } from '../../scene/hooks/useGlide';

const DT = 1 / 60;

describe('a glide', () => {
  it('starts from rest, arrives in its time and never overshoots', () => {
    const g = { now: 0, speed: 0 };
    glideTo(g, 1, 2, DT);
    expect(g.now).toBeLessThan(0.01);
    let most = 0;
    for (let t = DT; t < 2; t += DT) {
      glideTo(g, 1, 2, DT);
      most = Math.max(most, g.now);
    }
    expect(g.now).toBeGreaterThan(0.97);
    for (let t = 0; t < 3; t += DT) glideTo(g, 1, 2, DT);
    expect(g).toEqual({ now: 1, speed: 0 });
    expect(most).toBeLessThanOrEqual(1);
  });

  it('keeps moving when the target is moved on again and again, as by hurried buying', () => {
    const g = { now: 0, speed: 0 };
    let before = 0;
    for (let level = 1; level <= 20; level++) {
      for (let i = 0; i < 8; i++) glideTo(g, level, 2, DT);
      expect(g.now).toBeGreaterThan(before);
      before = g.now;
    }
    expect(g.now).toBeGreaterThan(14);
  });

  it('comes out the same however long the frames are', () => {
    const slow = { now: 0, speed: 0 }, fast = { now: 0, speed: 0 };
    for (let i = 0; i < 10; i++) glideTo(slow, 1, 2, 0.1);
    for (let i = 0; i < 120; i++) glideTo(fast, 1, 2, 1 / 120);
    expect(slow.now).toBeCloseTo(fast.now, 6);
  });
});
