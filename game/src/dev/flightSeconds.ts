// dev/flightSeconds.ts — how long the flight to the center of T5 takes, as chosen in the dev
// panel (FlightTool.tsx). Kept until the tab is closed. Dev-only.

import type { Seconds } from '../scene/flight/flightPath';
import { useFlight } from '../scene/flight/flightState';

const KEPT = 'dev-flight-seconds';

/** Called when the dev route starts, and not by itself, or the built game would keep it. */
export function restoreFlightSeconds(): void {
  const kept = sessionStorage.getItem(KEPT);
  if (kept) useFlight.setState({ seconds: JSON.parse(kept) as Seconds });
}

export function setFlightSeconds(seconds: Seconds): void {
  useFlight.setState({ seconds });
  sessionStorage.setItem(KEPT, JSON.stringify(seconds));
}
