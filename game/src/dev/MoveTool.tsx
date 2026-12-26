// dev/MoveTool.tsx — the two moves of T6 (scene/moves): start either of them, whatever is owned,
// and change how long it takes. The times stay until the tab is closed. Dev-only.

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useStore, storeApi } from '../store';
import { selectTier } from '../store/selectors';
import { addLine, ARRIVAL } from '../ui/narratorQueue';
import { ANDROMEDA_CARD, askFor, LASTS, onTheWay, paceOf, TIER_OF_MOVES, useMove, type MoveName } from '../scene/moves/moveState';
import { timesOf } from '../scene/moves/moveTimes';
import { placeOwned, putRight, restingPlace } from '../scene/moves/owed';
import { Button } from './Button';
import { setMoveSeconds } from './moveSeconds';
import { section, sectionTitle, row, input, label, note } from './devStyles';

const MOVES: ReadonlyArray<{ move: MoveName; name: string; line: { of: string; level: number } }> = [
  { move: 'arrival', name: 'Arrival', line: { of: ARRIVAL, level: TIER_OF_MOVES } },
  { move: 'crossing', name: 'Crossing', line: { of: ANDROMEDA_CARD, level: 1 } },
];
const SHORTEST = 5, LONGEST = 180;

export function MoveTool() {
  const { move } = useMove();
  const inT6 = useStore((s) => (s.forcedTier ?? selectTier(s)) === TIER_OF_MOVES);
  // Asked again with every snapshot, in which something may have been bought.
  const astray = useStore(() => restingPlace() !== placeOwned());

  function start({ move, line }: (typeof MOVES)[number]) {
    // With its line each time, as when it is real. That puts the view right and asks for what is
    // owed, so this comes after it.
    const { narrator } = storeApi.getState();
    storeApi.getState().setNarrator({ ...narrator, due: addLine(narrator.due, line) });
    askFor(move);
  }

  return (
    <div style={section}>
      <p style={sectionTitle}>The two moves of T6</p>
      <div style={row}>
        {MOVES.map((one) => (
          <span key={one.move} style={label}>
            <Button disabled={!inT6 || move !== null} onClick={() => start(one)}>{one.name}</Button>{' '}
            <input
              type="number" min={SHORTEST} max={LONGEST} step={1}
              style={{ ...input, width: 46 }}
              defaultValue={LASTS[one.move]}
              onChange={(e) => {
                const wish = Number(e.target.value);
                if (wish > 0) setMoveSeconds(one.move, Math.min(LONGEST, Math.max(SHORTEST, wish)));
              }}
            />{' '}s
          </span>
        ))}
        <Button disabled={!inT6 || move !== null || !astray} onClick={putRight}>View back</Button>
      </div>
      <p style={note}>
        Arrival: from T5 across the dark to Andromeda. Crossing: past Andromeda, as when it is bought. This panel hides
        meanwhile, and the second it is at stands at the lower left. View back: the view goes to where this universe really
        is, after a move that nobody paid for. If a move is so short that its line cannot be read, the line comes afterwards.
      </p>
      {move && <Second move={move} />}
    </div>
  );
}

/** Which second of the move it is, as the plan counts them, and on the clock if it was made faster or
 *  slower. */
function Second({ move }: { move: MoveName }) {
  const text = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const show = () => {
      const { t, still } = onTheWay, pace = paceOf(move), { rests } = timesOf(move, still);
      const clock = pace === 1 ? '' : ` (on the clock ${(t / pace).toFixed(1)})`;
      if (text.current) text.current.textContent = `${move}, second ${t.toFixed(1)}${t < rests ? ` of ${rests}` : ', the view rests'}${clock}`;
      frame = requestAnimationFrame(show);
    };
    show();
    return () => cancelAnimationFrame(frame);
  }, [move]);
  return createPortal(
    <div ref={text} style={{ position: 'fixed', left: 16, bottom: 12, zIndex: 100, pointerEvents: 'none', color: '#8ab', font: '11px ui-monospace, SFMono-Regular, Menlo, monospace' }} />,
    document.body,
  );
}
