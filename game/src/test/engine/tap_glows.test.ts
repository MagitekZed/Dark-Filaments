// The light under the finger: tapping fast keeps it lit, and never burns it white.
import { describe, it, expect } from 'vitest';
import { Vector3 } from 'three';
import { GLOW_SECONDS, TapGlows } from '../../scene/feedback/tapGlows';

const DT = 1 / 60;
const HERE = new Vector3(3, 1, -2);
const lit = (g: TapGlows) => g.at.reduce((sum, _, i) => sum + g.light(i), 0);

/** The light at one spot, frame by frame, while it is tapped at a steady rate. */
function tapping(perSecond: number, seconds = 4): number[] {
  const g = new TapGlows(16, 10);
  const seen: number[] = [];
  let due = 0;
  for (let t = 0; t < seconds; t += DT) {
    if (t >= due) { g.tap(HERE); due += 1 / perSecond; }
    g.update(DT);
    seen.push(lit(g));
  }
  return seen;
}

describe('TapGlows', () => {
  it('one tap lights its spot fully, then goes out', () => {
    const seen = tapping(0.1, GLOW_SECONDS + 0.1);
    expect(Math.max(...seen)).toBeGreaterThan(0.95);
    expect(seen.at(-1)).toBe(0);
  });

  it('a dozen taps a second on one spot are no brighter than one', () => {
    const seen = tapping(12);
    expect(Math.max(...seen)).toBeLessThan(1.05);
    // Held, not flickering.
    expect(Math.min(...seen.slice(30))).toBeGreaterThan(0.7);
  });

  it('a tap elsewhere gets a full glow of its own', () => {
    const g = new TapGlows(16, 10);
    g.tap(HERE);
    g.update(DT);
    expect(g.strength[g.tap(new Vector3(30, 0, 0))]).toBe(1);
  });
});
