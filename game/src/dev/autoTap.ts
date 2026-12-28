// dev/autoTap.ts — taps the scene for the dev: the panel's Tap button and Auto-click.
//
// These are the same taps a finger makes (a burst in the scene and a CLICK to the
// engine), so whatever a tap does in the game, it does here. Dev-only.

import { useEffect } from 'react';
import { firePull } from '../scene/feedback/pullEvents';
import { storeApi } from '../store';
import { sendClick } from '../workers/engineClient';

const CHECK_MS = 50;
// Bursts are drawn at most this often. At high speed every tap still counts.
const BURST_MS = 130;
// A hidden tab's timers come around rarely; this much of the wait is made up for.
const MAX_CATCH_UP_SEC = 90;

let lastBurst = 0;
/** Taps of Auto-click since the page opened, for the record of the playthrough (recorder.ts). */
export const made = { auto: 0 };

/** Tap somewhere around the middle of the screen. Like a finger's, taps on the
 *  title screen do nothing. */
export function tapScene(count = 1): void {
  if (storeApi.getState().appView === 'title') return;
  sendClick(count);
  const now = performance.now();
  if (now - lastBurst < BURST_MS) return;
  lastBurst = now;
  firePull(
    window.innerWidth * (0.3 + 0.4 * Math.random()),
    window.innerHeight * (0.3 + 0.35 * Math.random()),
  );
}

/** While Auto-click is on, taps at its rate in game time: at 5x live speed, five
 *  times as often. Stops on the title screen and while paused. */
export function useAutoClicker(): void {
  useEffect(() => {
    let last = performance.now();
    let due = 0;
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, MAX_CATCH_UP_SEC);
      last = now;
      const { paramPatch, liveSpeed, appView, snapshot } = storeApi.getState();
      if (!paramPatch.autoclickerOn || appView !== 'game' || !snapshot || snapshot.paused) {
        due = 0;
        return;
      }
      due += (dt * liveSpeed * (paramPatch.autoCpm ?? 0)) / 60;
      const taps = Math.floor(due);
      if (taps < 1) return;
      due -= taps;
      made.auto += taps;
      tapScene(taps);
    }, CHECK_MS);
    return () => window.clearInterval(id);
  }, []);
}
