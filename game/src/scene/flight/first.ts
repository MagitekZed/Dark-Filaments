// flight/first.ts — when the first flight to the center begins: as soon as Sagittarius A* is
// bought. Its line is owed from then on until it has stood there long enough to be read, and
// that is saved. So if the game is closed before, the next visit begins the flight again.
// Unit-tested in src/test/engine/flight_line.test.ts.

import { storeApi } from '../../store';
import { CENTER, flyToCenter } from './flightState';

const owed = ({ narrator }: ReturnType<typeof storeApi.getState>) => narrator.due.some(({ of }) => of === CENTER);

/** Sagittarius A* may be owned, but nobody has been there yet. */
export const firstToCome = (): boolean => owed(storeApi.getState());

/** Asks for it whenever it is due. Returns what ends that. */
export function awaitFirst(): () => void {
  if (firstToCome()) flyToCenter('first');
  return storeApi.subscribe((now, before) => {
    if (now.narrator !== before.narrator && owed(now) && !owed(before)) flyToCenter('first');
  });
}
