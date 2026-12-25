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

// The scenes answer a tap with light up to this tier, and there the word only comes
// now and then. Beyond it a tap has no other answer yet, and the word comes every time.
const LAST_TIER_WITH_LIGHT = 5;

// Said this often at the start of a visit and of a tier.
const AT_FIRST = 3;
// And once more after this long without a tap.
const PAUSE_MS = 60_000;

// The word is all but gone this long after a tap (dfui-click-verb in chrome.css),
// so taps at least this far apart each get their own.
const UNHURRIED_MS = 500;
// Quicker taps share one word about every second. One for each would flicker.
const SHARED_MS = 900;

/** Decides tap by tap whether this one says its word. Never two words at once. */
export function createVerbPacer() {
  let left = AT_FIRST;
  let lastTier = 0;
  let lastTap = -Infinity;
  let lastWord = -Infinity;
  return {
    /** A visit begins: the page has opened, or is back after a longer while. */
    visit: () => {
      left = AT_FIRST;
    },
    says: (now: number, tier: number): boolean => {
      if (tier !== lastTier) left = AT_FIRST;
      else if (now - lastTap >= PAUSE_MS) left = Math.max(left, 1);
      const unhurried = now - lastTap >= UNHURRIED_MS;
      lastTier = tier;
      lastTap = now;
      if (left === 0 && tier <= LAST_TIER_WITH_LIGHT) return false;
      if (!unhurried && now - lastWord < SHARED_MS) return false;
      left = Math.max(0, left - 1);
      lastWord = now;
      return true;
    },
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

/** Whether a word that starts at (x, y) would rise through this box. */
export function meets(box: Box, x: number, y: number): boolean {
  return (
    x + HALF_WIDTH_PX > box.left - CLEAR_PX &&
    x - HALF_WIDTH_PX < box.right + CLEAR_PX &&
    y > box.top - CLEAR_PX &&
    y - RISE_PX < box.bottom + CLEAR_PX
  );
}

/** Where a word meant to start at (x, y) starts so that it rises above these boxes
 *  and not through them. Lowest box first: above one can be inside the next. */
export function startAbove(boxes: readonly Box[], x: number, y: number): number {
  return boxes.reduce((start, box) => (meets(box, x, start) ? box.top - CLEAR_PX : start), y);
}
