// dev/showMove.ts — starts one of the two moves of T6 at any time, whatever is owned (MoveTool.tsx).
// Unit-tested in src/test/engine/move_lines.test.ts. Dev-only.

import { storeApi } from '../store';
import { ANDROMEDA_CARD, askFor, TIER_OF_MOVES, type MoveName } from '../scene/moves/moveState';
import { moveOf } from '../scene/moves/owed';
import { addLine, ARRIVAL } from '../ui/narratorQueue';

export function showMove(move: MoveName): void {
  const { narrator } = storeApi.getState();
  // With its line each time, as when it is real.
  const due = addLine(narrator.due, move === 'arrival' ? { of: ARRIVAL, level: TIER_OF_MOVES } : { of: ANDROMEDA_CARD, level: 1 });
  // A crossing that is owed has one try less: so it is shown also after three, and counts nothing. It
  // follows the arrival too, which ends beside Andromeda.
  const oneLess = due.map((line) => (moveOf(line) === 'crossing' ? { ...line, tries: (line.tries ?? 0) - 1 } : line));
  // That puts the view right and asks for what is owed, so askFor comes after it.
  storeApi.getState().setNarrator({ ...narrator, due: oneLess });
  askFor(move);
}
