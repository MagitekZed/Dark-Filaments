// ui/useAtRest.ts — has nobody touched the game for a while?

import { useEffect, useState } from 'react';

const AFTER_MS = 30_000;
const INPUTS = ['pointerdown', 'pointermove', 'wheel', 'keydown'] as const;

/** True after half a minute without a touch, the mouse or a key. Any of them, and coming
 *  back to the page, ends it at once; the input itself goes on to whatever it was for.
 *  `underWay`: while the view is, there is nothing to touch, so the time begins anew after. */
export function useAtRest(underWay: boolean): boolean {
  const [atRest, setAtRest] = useState(false);
  useEffect(() => {
    let last = 0;
    let timer = 0;
    let mouseX = NaN;
    let mouseY = NaN;
    const look = () => {
      const left = last + AFTER_MS - performance.now();
      timer = left > 0 ? window.setTimeout(look, left) : 0;
      if (left <= 0) setAtRest(true);
    };
    const wake = () => {
      last = performance.now();
      setAtRest(false);
      if (!timer) look();
    };
    const onInput = (e: Event) => {
      // Browsers also report a mouse that lies still when something moves under it.
      if (e.type === 'pointermove') {
        const { screenX, screenY } = e as PointerEvent;
        if (screenX === mouseX && screenY === mouseY) return;
        mouseX = screenX;
        mouseY = screenY;
      }
      wake();
    };
    wake();
    for (const type of INPUTS) window.addEventListener(type, onInput, { capture: true, passive: true });
    document.addEventListener('visibilitychange', wake);
    return () => {
      window.clearTimeout(timer);
      for (const type of INPUTS) window.removeEventListener(type, onInput, true);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [underWay]);
  return atRest;
}
