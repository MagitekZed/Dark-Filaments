// flight/index.tsx — a TRIAL: when Sagittarius A* is bought, the view goes in to it once
// (visual-design §3, Tier 5). To take it out again, revert the commit it came with. By hand:
// delete this folder, dev/FlightTool.tsx, the tests flight_* and light_paths, what then no
// longer compiles, and .dfui-flying in ui/chrome.css.
//
// Lives in T5's scene, so that nothing of it exists in any other tier.

import { useEffect } from 'react';
import { storeApi } from '../../store';
import { CenterFlight } from './flight';
import { CENTER, flyToCenter } from './flightState';

/** The one of the scene on stage. The compositor and the taps ask for it. */
export let centerFlight: CenterFlight | null = null;

export function FlightToTheCenter() {
  useEffect(() => {
    const flight = new CenterFlight();
    centerFlight = flight;
    // Only a purchase one has just made. Coming back with it owned, one has seen it.
    const stop = storeApi.subscribe(({ snapshot }, before) => {
      if (snapshot !== before.snapshot && snapshot?.recentPurchase?.name === CENTER) flyToCenter('first');
    });
    return () => {
      stop();
      flight.dispose();
      if (centerFlight === flight) centerFlight = null;
    };
  }, []);
  return null;
}
