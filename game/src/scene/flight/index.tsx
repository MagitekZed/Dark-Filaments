// flight/index.tsx — when Sagittarius A* is bought, the view goes in to it once, and later
// whenever its place is tapped (visual-design §3, Tier 5).
//
// Lives in T5's scene, so that nothing of it exists in any other tier.

import { useEffect } from 'react';
import { awaitFirst } from './first';
import { CenterFlight } from './flight';
import { centerFlight } from './flightState';

export function FlightToTheCenter() {
  useEffect(() => {
    const flight = (centerFlight.now = new CenterFlight());
    const stop = awaitFirst();
    return () => {
      stop();
      flight.dispose();
      if (centerFlight.now === flight) centerFlight.now = null;
    };
  }, []);
  return null;
}
