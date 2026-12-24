// dev/playClock.ts — how long this universe has really been played, next to how much
// game time that covered. Runs from DevRoute so it keeps counting while the panel is
// closed. Dev-only.

import { useEffect, useState } from 'react';
import { storeApi } from '../store';

export interface PlayClock {
  /** Real seconds of play: the game on screen, not the title, not paused. */
  realSec: number;
  /** Game seconds that passed in the same stretch, skips included. The universe also
   *  ages behind the title; that counts on neither side. */
  gameSec: number;
}

export function usePlayClock(): PlayClock {
  const [clock, setClock] = useState<PlayClock>({ realSec: 0, gameSec: 0 });
  useEffect(() => {
    let realMs = 0;
    let last = Date.now();
    let from: number | null = null;
    let tick = 0;
    const id = window.setInterval(() => {
      const now = Date.now();
      const { appView, snapshot } = storeApi.getState();
      if (snapshot) {
        // Game time only ever runs back when the universe starts over.
        if (from === null || snapshot.tickCount < tick) {
          from = snapshot.tickCount;
          realMs = 0;
        } else if (appView === 'title') {
          from += snapshot.tickCount - tick;
        } else if (!snapshot.paused) {
          realMs += now - last;
        }
        tick = snapshot.tickCount;
        setClock({ realSec: realMs / 1000, gameSec: tick - from });
      }
      last = now;
    }, 1000);
    return () => window.clearInterval(id);
  }, []);
  return clock;
}
