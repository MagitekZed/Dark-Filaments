// flight/index.tsx — when Sagittarius A* is bought, the view goes in to it once, and later
// whenever its place is tapped (visual-design §3, Tier 5).
//
// Lives in T5's scene, so that nothing of it exists in any other tier.

import { useEffect } from 'react';
import { awaitFirst } from './first';
import { CenterFlight } from './flight';

/** The one of the scene on stage. The compositor and the taps ask for it. */
export let centerFlight: CenterFlight | null = null;

export function FlightToTheCenter() {
  useEffect(() => {
    const flight = new CenterFlight();
    centerFlight = flight;
    const stop = awaitFirst();
    return () => {
      stop();
      flight.dispose();
      if (centerFlight === flight) centerFlight = null;
    };
  }, []);
  return null;
}
