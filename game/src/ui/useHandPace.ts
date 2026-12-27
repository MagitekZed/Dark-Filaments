// ui/useHandPace.ts — the clock of handPace.ts: it hears the taps, and looks at the pace again only while
// that changes.

import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { AT_REST, HandMeter, type HandPace } from './handPace';

/** Seconds between two changes of the number, at least. */
const EVERY = 0.1;

const seconds = () => performance.now() / 1000;
const higher = (a: HandPace, b: HandPace): HandPace => ({ taps: Math.max(a.taps, b.taps), first: Math.max(a.first, b.first) });

/** How fast the hand has tapped in the last `lately` seconds, and the most that ever was. */
export function useHandPace(lately: number): { pace: HandPace; most: HandPace } {
  const [shown, setShown] = useState({ pace: AT_REST, most: AT_REST });
  useEffect(() => {
    let meter = new HandMeter(lately, useStore.getState()), timer = 0, looked = -Infinity;
    const look = () => {
      const now = (looked = seconds()), pace = meter.at(now), next = meter.changes(now) - now;
      setShown((was) => (was.pace.taps === pace.taps && was.pace.first === pace.first ? was : { pace, most: higher(was.most, pace) }));
      window.clearTimeout(timer);
      if (next < Infinity) timer = window.setTimeout(look, 1000 * Math.max(EVERY, next));
    };
    const stopHearing = useStore.subscribe((state) => {
      if (!meter.hear(state, seconds())) return;
      const wait = looked + EVERY - seconds();
      window.clearTimeout(timer);
      if (wait <= 0) look();
      else timer = window.setTimeout(look, 1000 * wait);
    });
    // Whoever comes back finds the number at rest.
    const onVisibility = () => {
      if (document.visibilityState !== 'hidden') return;
      meter = new HandMeter(lately, useStore.getState());
      look();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stopHearing();
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearTimeout(timer);
      setShown(({ most }) => ({ pace: AT_REST, most }));
    };
  }, [lately]);
  return shown;
}
