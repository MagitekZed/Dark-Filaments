// flight/flightState.ts — what the rest of the game may know of the flight to the center of
// T5, and how to ask for one. The flight itself: flight.ts.
//
// The first one is the purchase's own and is always seen to its end. Every later one is a
// visit: a tap cuts it short.

import { create } from 'zustand';
import type { Galaxy } from '../components/galaxy/createGalaxy';
import type { Seconds } from './flightPath';

export const CENTER = 'Sagittarius A*';

interface FlightState {
  /** null: nobody is flying. Also null for its last moments, when the view is all but back
   *  and the screen is coming back too. */
  stage: 'in' | 'there' | 'out' | null;
  seconds: Seconds;
}
export const useFlight = create<FlightState>(() => ({ stage: null, seconds: { in: 13, there: 5, out: 9 } }));

/** For Galaxy.tsx. The nearer one comes the slower everything there goes, or the stars would
 *  race past the hole. While the view is on its way what it flies to has to be there. And
 *  before the stars are lit they can be placed so that they will pass on both sides. */
export const atTheCenter: { pace: number; flying: boolean; galaxy: Galaxy | null } = { pace: 1, flying: false, galaxy: null };

interface Circle {
  x: number;
  y: number;
  r: number;
}
/** Where the ring around the dark is in the window, in pixels, and the bright stars, for as
 *  long as the view is before them. Its line keeps off them. */
export const sightOnScreen: { ring: Circle | null; stars: Circle[] } = { ring: null, stars: [] };

/** Tells a tap for a visit from the many for mass, which fall on the center as well. */
export class Taps {
  private last = -Infinity;
  /** Set when one has cut a visit short: whoever did that may be tapping on. */
  cut = false;

  /** Hears a tap. True if it is one alone: there was none for a while before it. */
  calm(now: number): boolean {
    const calm = now - this.last > (this.cut ? 4000 : 2500);
    this.last = now;
    if (calm) this.cut = false;
    return calm;
  }
}

export const wanted: { flight: 'first' | 'visit' | null } = { flight: null };
export function flyToCenter(which: 'first' | 'visit'): void {
  if (!useFlight.getState().stage && wanted.flight !== 'first') wanted.flight = which;
}
