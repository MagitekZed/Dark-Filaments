// ui/useAtRest.ts — has nobody touched the game for a while?

import { useEffect, useState } from 'react';
import { onTouch } from './touches';

const AFTER_MS = 30_000;

/** True after half a minute without a touch, the mouse or a key. Any of them, and coming
 *  back to the page, ends it at once; the input itself goes on to whatever it was for.
 *  `underWay`: while the view is, there is nothing to touch, so the time begins anew after. */
export function useAtRest(underWay: boolean): boolean {
  const [atRest, setAtRest] = useState(false);
  useEffect(() => {
    let last = 0;
    let timer = 0;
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
    wake();
    const stop = onTouch(wake);
    return () => {
      window.clearTimeout(timer);
      stop();
    };
  }, [underWay]);
  return atRest;
}
