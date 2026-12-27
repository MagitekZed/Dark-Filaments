// dev/showMove.ts — starts the flight of T5 (FlightTool.tsx) or one of the two moves of T6 (MoveTool.tsx)
// at any time, whatever is owned, and also after three tries. None of this counts as a try.
// Unit-tested in src/test/engine/flight_tries.test.ts and move_lines.test.ts. Dev-only.

import { storeApi } from '../store';
import { CENTER, flyToCenter } from '../scene/flight/flightState';
import { ANDROMEDA_CARD, askFor, TIER_OF_MOVES, type MoveName } from '../scene/moves/moveState';
import { moveOf } from '../scene/moves/owed';
import { addLine, ARRIVAL } from '../ui/narratorQueue';

export function showFlight(): void {
  flyToCenter('visit');
  // With its line each time, as when it is bought. If that is new, this is the first flight
  // (scene/flight/first.ts), and will be counted: so it begins with one try less.
  const { narrator } = storeApi.getState();
  storeApi.getState().setNarrator({ ...narrator, due: addLine(narrator.due, { of: CENTER, level: 1, tries: -1 }) });
}

export function showMove(move: MoveName): void {
  const { narrator } = storeApi.getState();
  // With its line each time, as when it is real.
  const due = addLine(narrator.due, move === 'arrival' ? { of: ARRIVAL, level: TIER_OF_MOVES } : { of: ANDROMEDA_CARD, level: 1 });
  // It will be counted, so it begins with one try less. A crossing that is owed does too, also after the
  // arrival: it follows that, which ends beside Andromeda.
  const oneLess = due.map((line) => ([move, 'crossing'].includes(moveOf(line) ?? '') ? { ...line, tries: (line.tries ?? 0) - 1 } : line));
  // That puts the view right and asks for what is owed, so askFor comes after it.
  storeApi.getState().setNarrator({ ...narrator, due: oneLess });
  askFor(move);
}
