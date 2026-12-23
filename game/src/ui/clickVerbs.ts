// ui/clickVerbs.ts — which word a tap says, and when it says it.
// PURE (no React), unit-tested in src/test/engine/click_verb.test.ts.
//
// CLINICAL register (Two-voice UI rule): a physics label for what the tap does,
// not narrator voice. The words are visual-design §5's. "Consolidate" is never one
// of them: that word belongs to the tier-up button.

export function verbForTier(tier: number): string {
  if (tier <= 3) return 'Pull';
  if (tier <= 5) return 'Bind';
  if (tier <= 7) return 'Gather';
  if (tier <= 9) return 'Hold';
  return 'Reach';
}

// The word is all but gone this long after a tap (dfui-click-verb in chrome.css),
// so taps at least this far apart each get their own.
const UNHURRIED_MS = 500;
// Quicker taps share one word about every second. One for each would flicker.
const SHARED_MS = 900;

/** Says, tap by tap, whether this one shows its word. Never two words at once. */
export function createVerbPacer(): (now: number) => boolean {
  let lastTap = -Infinity;
  let lastWord = -Infinity;
  return (now) => {
    const unhurried = now - lastTap >= UNHURRIED_MS;
    lastTap = now;
    if (!unhurried && now - lastWord < SHARED_MS) return false;
    lastWord = now;
    return true;
  };
}
