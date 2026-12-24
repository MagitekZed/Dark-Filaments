// The tap word: one word per action, and never a flicker.
import { describe, it, expect } from 'vitest';
import { createVerbPacer, startAbove, verbForTier } from '../../ui/clickVerbs';

describe('the tap word', () => {
  it('follows the tiers, and never borrows the tier-up button\'s word', () => {
    const words = Array.from({ length: 11 }, (_, i) => verbForTier(i + 1));
    expect(words).toEqual(['Pull', 'Pull', 'Pull', 'Bind', 'Bind', 'Gather', 'Gather', 'Hold', 'Hold', 'Reach', 'Reach']);
  });

  // When each word would appear, for this many taps a second over ten seconds.
  const wordsAt = (perSec: number) => {
    const showsWord = createVerbPacer();
    return Array.from({ length: perSec * 10 }, (_, i) => (i * 1000) / perSec).filter(showsWord);
  };

  it('answers every unhurried tap', () => {
    expect(wordsAt(1)).toHaveLength(10);
    expect(wordsAt(2)).toHaveLength(20);
  });

  it('lets quick taps share a word, each one gone before the next', () => {
    for (const perSec of [3, 6, 12]) {
      const at = wordsAt(perSec);
      expect(at.length).toBeGreaterThanOrEqual(9);
      expect(Math.min(...at.slice(1).map((t, i) => t - at[i]))).toBeGreaterThanOrEqual(600);
    }
  });

  // On a phone of 360x640 with the gate open: the hidden number, then the button.
  const number = { left: 198, right: 342, top: 549, bottom: 564 };
  const button = { left: 81, right: 279, top: 483, bottom: 525 };
  const boxes = [number, button];

  it('rises above the Consolidate button and the hidden number, never through them', () => {
    for (const x of [90, 180, 270, 330]) {
      for (let y = 100; y <= 640; y++) {
        const start = startAbove(boxes, x, y);
        for (const box of boxes) {
          const beside = x + 30 <= box.left || x - 30 >= box.right;
          expect(beside || start <= box.top || start - 37 >= box.bottom).toBe(true);
        }
      }
    }
  });

  it('stays at the tap when nothing is in its way', () => {
    expect(startAbove(boxes, 180, 300)).toBe(300);
    expect(startAbove(boxes, 30, 508)).toBe(508);
    expect(startAbove([], 180, 508)).toBe(508);
  });
});
