// The tap word: one word per action, and never a flicker.
import { describe, it, expect } from 'vitest';
import { createVerbPacer, verbForTier } from '../../ui/clickVerbs';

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
});
