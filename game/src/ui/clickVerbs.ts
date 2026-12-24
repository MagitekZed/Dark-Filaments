// ui/clickVerbs.ts — which word a tap says, when it says it, and what it keeps clear of.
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

// The room a word takes: half its width, and its height plus its drift
// (dfui-click-verb in chrome.css).
const HALF_WIDTH_PX = 30;
const RISE_PX = 37;
const CLEAR_PX = 8;

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Where a word meant to start at (x, y) starts so that it rises above these boxes
 *  and not through them. Lowest box first: above one can be inside the next. */
export function startAbove(boxes: readonly Box[], x: number, y: number): number {
  return boxes.reduce((start, box) => {
    const meets =
      x + HALF_WIDTH_PX > box.left - CLEAR_PX &&
      x - HALF_WIDTH_PX < box.right + CLEAR_PX &&
      start > box.top - CLEAR_PX &&
      start - RISE_PX < box.bottom + CLEAR_PX;
    return meets ? box.top - CLEAR_PX : start;
  }, y);
}
