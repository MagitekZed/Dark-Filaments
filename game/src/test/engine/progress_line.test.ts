// The progress line at the top edge: it never empties.
import { describe, it, expect } from 'vitest';
import { filled } from '../../ui/progressLine';
import { TIER_CONFIGS } from '../../engine';

const gates = Object.values(TIER_CONFIGS).map((t) => t.consolidationThreshold);

describe('the progress line', () => {
  it('starts empty once, and every later tier about a third full', () => {
    expect(gates.map((gate) => Math.round(filled(0, gate) * 100))).toEqual([0, 29, 36, 38, 39, 40]);
  });

  it('is full exactly when the gate is open, and never more than full', () => {
    for (const gate of gates) {
      expect(filled(gate, gate)).toBe(1);
      expect(filled(gate * 1.3, gate)).toBe(1);
      expect(filled(gate * 0.99, gate)).toBeLessThan(1);
    }
  });

  it('keeps everything that was on it at a tier-up: only the room grows', () => {
    // The sums of the thresholds so far, 1, 3.5, 9.75 ...: the same amount before and after.
    let sum = 0;
    for (const gate of gates) {
      expect(filled(0, gate) * (sum + gate)).toBeCloseTo(sum, 9);
      sum += gate;
    }
  });
});
