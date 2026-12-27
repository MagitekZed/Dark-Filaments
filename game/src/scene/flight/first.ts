// flight/first.ts — when the first flight to the center begins: as soon as Sagittarius A* is
// bought. Its line is owed from then on until it has stood there long enough to be read, and
// that is saved. So if the game is closed before, the next visit begins the flight again, up to
// three times, as with the two moves of T6 (moves/owed.ts). Then T5 is simply there, and the
// line comes there. A visit is no try. Unit-tested in src/test/engine/flight_line.test.ts and
// flight_tries.test.ts.

import { storeApi } from '../../store';
import { givenUp } from '../../ui/narratorQueue';
import { CENTER, flyToCenter, wanted } from './flightState';

const toCome = ({ narrator }: ReturnType<typeof storeApi.getState>) => narrator.due.some((line) => line.of === CENTER && !givenUp(line));

/** Sagittarius A* may be owned, but nobody has been there yet, and it was not tried three times. */
export const firstToCome = (): boolean => toCome(storeApi.getState());

/** Asks for it whenever it is due. Returns what ends that. */
export function awaitFirst(): () => void {
  if (firstToCome()) flyToCenter('first');
  return storeApi.subscribe((now, before) => {
    if (now.narrator === before.narrator || toCome(now) === toCome(before)) return;
    if (toCome(now)) flyToCenter('first');
    // It was seen in another tab, or tried there for the last time, before it set out in this one.
    else if (wanted.flight === 'first') wanted.flight = null;
  });
}
