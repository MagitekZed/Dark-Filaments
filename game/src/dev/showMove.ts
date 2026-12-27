// dev/showMove.ts — starts one of the two moves of T6 at any time, whatever is owned (MoveTool.tsx).
// Unit-tested in src/test/engine/move_lines.test.ts. Dev-only.

import { storeApi } from '../store';
import { ANDROMEDA_CARD, askFor, TIER_OF_MOVES, type MoveName } from '../scene/moves/moveState';
import { moveOf } from '../scene/moves/owed';
import { addLine, ARRIVAL } from '../ui/narratorQueue';

export function showMove(move: MoveName): void {
  const { narrator } = storeApi.getState(), was = narrator.due.find((line) => moveOf(line) === move);
  const line = was ?? (move === 'arrival' ? { of: ARRIVAL, level: TIER_OF_MOVES } : { of: ANDROMEDA_CARD, level: 1 });
  // With its line each time, as when it is real, and with one try less: so it is shown also after three,
  // and counts nothing. That puts the view right and asks for what is owed, so askFor comes after it.
  const due = addLine(narrator.due.filter((d) => d !== was), { ...line, tries: (line.tries ?? 0) - 1 });
  storeApi.getState().setNarrator({ ...narrator, due });
  askFor(move);
}
