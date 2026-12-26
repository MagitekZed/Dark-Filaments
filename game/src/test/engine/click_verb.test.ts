// The tap word: one word per action, and never a flicker.
import { describe, it, expect } from 'vitest';
import { createVerbPacer, meets, startAbove, verbForTier } from '../../ui/clickVerbs';

describe('the tap word', () => {
  it('follows the tiers, and never borrows the tier-up button\'s word', () => {
    const words = Array.from({ length: 11 }, (_, i) => verbForTier(i + 1));
    expect(words).toEqual(['Pull', 'Pull', 'Pull', 'Bind', 'Bind', 'Gather', 'Gather', 'Hold', 'Hold', 'Reach', 'Reach']);
  });

  // T7 has no scene yet and so no other answer: there every tap may say its word.
  const T7 = 7;
  // When each word would appear, for this many taps a second over ten seconds.
  const wordsAt = (perSec: number, tier: number) => {
    const pacer = createVerbPacer();
    return Array.from({ length: perSec * 10 }, (_, i) => (i * 1000) / perSec).filter((t) => pacer.says(t, tier));
  };

  it('answers every unhurried tap where nothing else does', () => {
    expect(wordsAt(1, T7)).toHaveLength(10);
    expect(wordsAt(2, T7)).toHaveLength(20);
  });

  it('lets quick taps share a word, each one gone before the next', () => {
    for (const perSec of [3, 6, 12]) {
      const at = wordsAt(perSec, T7);
      expect(at.length).toBeGreaterThanOrEqual(9);
      expect(Math.min(...at.slice(1).map((t, i) => t - at[i]))).toBeGreaterThanOrEqual(600);
    }
  });

  it('comes three times at first, then leaves the answer to the light', () => {
    for (const tier of [1, 2, 3, 4, 5, 6]) expect(wordsAt(1, tier)).toEqual([0, 1000, 2000]);
    expect(wordsAt(8, 1)).toHaveLength(3);
  });

  it('comes again three times in a new tier and at a new visit, and once after a pause', () => {
    const pacer = createVerbPacer();
    let now = 0;
    const tenTaps = (tier: number) => Array.from({ length: 10 }, () => pacer.says((now += 1000), tier)).filter(Boolean).length;
    expect(tenTaps(1)).toBe(3);
    expect(tenTaps(1)).toBe(0);
    expect(tenTaps(2)).toBe(3);
    now += 58_000;
    expect(tenTaps(2)).toBe(0);
    now += 60_000;
    expect(tenTaps(2)).toBe(1);
    pacer.visit();
    now += 600_000;
    expect(tenTaps(2)).toBe(3);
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

  it('would run through a line of the narrator only near it', () => {
    const line = { left: 24, right: 376, top: 552, bottom: 739 };
    for (const y of [560, 650, 739, 760]) expect(meets(line, 206, y)).toBe(true);
    for (const y of [500, 540, 800]) expect(meets(line, 206, y)).toBe(false);
  });

  it('stays at the tap when nothing is in its way', () => {
    expect(startAbove(boxes, 180, 300)).toBe(300);
    expect(startAbove(boxes, 30, 508)).toBe(508);
    expect(startAbove([], 180, 508)).toBe(508);
  });
});
