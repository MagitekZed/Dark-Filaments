// flight/flightState.ts — what the rest of the game may know of the flight to the center of
// T5, and how to ask for one. The flight itself: flight.ts.
//
// The first one is the purchase's own and is always seen to its end. Every later one is a
// visit: a tap cuts it short.

import type { PerspectiveCamera } from 'three';
import { create } from 'zustand';
import type { Galaxy } from '../components/galaxy/createGalaxy';
import type { CenterFlight } from './flight';
import type { Seconds } from './flightPath';

export const CENTER = 'Sagittarius A*';

/** The flight of the scene on stage, if that is T5's. The compositor and the taps ask for it. It is in T5's own
 *  file (scene/tiers), and this one is not. */
export const centerFlight: { now: CenterFlight | null } = { now: null };

export interface FlightState {
  /** null: nobody is flying. Also null for its last moments, when the view is all but back
   *  and the screen is coming back too. */
  stage: 'in' | 'there' | 'out' | null;
  /** The last one was the first, and has come so far that it counts as a try (first.ts). */
  tried: boolean;
  seconds: Seconds;
  /** So many seconds the way in, or the way back, takes this time. Less than in `seconds` with less movement, and back also if a tap has
   *  turned the view round. The music sinks and comes back with it (sound/play.ts). */
  lasts: number;
}
export const useFlight = create<FlightState>(() => ({ stage: null, tried: false, seconds: { in: 13, there: 5, out: 9 }, lasts: 0 }));

/** For Galaxy.tsx. The nearer one comes the slower everything there goes, or the stars would
 *  race past the hole. While the view is on its way what it flies to has to be there. And
 *  before the stars are lit they can be placed so that they will pass on both sides.
 *  `outside`: 1 where T5 is seen from as a whole, 0 once the view has come nearer. What is
 *  around the galaxy, and what is laid over its disc, is gone by then. `eye`: the camera T5 is
 *  drawn with on the way, for taps. */
export const atTheCenter: { pace: number; outside: number; flying: boolean; galaxy: Galaxy | null; eye: PerspectiveCamera | null } = { pace: 1, outside: 1, flying: false, galaxy: null, eye: null };

export interface Circle {
  x: number;
  y: number;
  r: number;
}
/** While the view is before the hole, for its line. `stays`: for so many seconds yet. `places`:
 *  where in a window of that size, in pixels, the ring around the dark is once the view has
 *  settled, and all the places where in this time a bright star will be. */
export const atTheHole: { stays: number; places: ((width: number, height: number) => { ring: Circle; stars: Circle[] }) | null } = { stays: 0, places: null };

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
