// ui/ClickVerb.tsx — the word a tap says, at the tap itself (visual-design §5).
//
// It hears the same taps the scene draws a burst for (feedback/pullEvents.ts), the
// dev auto-taps included, and shows one word at a time: fade up, drift, gone. Which
// word, at which taps and clear of what is clickVerbs.ts. DISPLAY ONLY: CosmicCanvas owns the tap.

import { useEffect, useState } from 'react';
import { onPull } from '../scene/feedback/pullEvents';
import { useFlight } from '../scene/flight/flightState';
import { useStore } from '../store';
import { selectTier } from '../store/selectors';
import { createVerbPacer, startAbove, verbForTier } from './clickVerbs';

// How far above the tap the word starts: clear of a fingertip, or just off the cursor.
const ABOVE_FINGER_PX = 48;
const ABOVE_CURSOR_PX = 14;

// What stands where thumbs rest and has letters of its own, lowest first.
const LETTERED = ['.dfui-causal', '.dfui-consolidate'];

// Back after longer than this, a new visit begins.
const AWAY_MS = 5 * 60_000;

interface Word {
  key: number;
  text: string;
  x: number;
  y: number;
}

export function ClickVerb() {
  const [word, setWord] = useState<Word | null>(null);

  useEffect(() => {
    const pacer = createVerbPacer();
    let hiddenAt = Infinity;
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') hiddenAt = Date.now();
      else if (Date.now() - hiddenAt > AWAY_MS) pacer.visit();
    };
    document.addEventListener('visibilitychange', onVisibility);
    const stopHearing = onPull(({ screenX, screenY, touch }) => {
      const now = performance.now();
      const tier = selectTier(useStore.getState());
      // On the flight to the center of T5 there is no word but the narrator's.
      if (useFlight.getState().stage || !pacer.says(now, tier)) return;
      const boxes = LETTERED.flatMap((q) => document.querySelector(q)?.getBoundingClientRect() ?? []);
      setWord({
        key: now,
        text: verbForTier(tier),
        x: screenX,
        y: startAbove(boxes, screenX, screenY - (touch ? ABOVE_FINGER_PX : ABOVE_CURSOR_PX)),
      });
    });
    return () => {
      stopHearing();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  if (!word) return null;
  return (
    <div
      key={word.key} // a new element, so the fade starts over
      className="dfui-click-verb"
      style={{
        left: `clamp(36px, ${word.x}px, calc(100% - 36px))`,
        top: `clamp(48px, ${word.y}px, calc(100% - 8px))`,
      }}
      aria-hidden
    >
      {word.text}
    </div>
  );
}
