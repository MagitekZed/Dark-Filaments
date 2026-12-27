// dev/MoveTool.tsx — the two moves of T6 (scene/moves): start either of them, whatever is owned,
// and change how long it takes. The times stay until the tab is closed. Dev-only.

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useStore } from '../store';
import { selectTier } from '../store/selectors';
import { LASTS, onTheWay, paceOf, TIER_OF_MOVES, useMove, type MoveName } from '../scene/moves/moveState';
import { timesOf } from '../scene/moves/moveTimes';
import { placeOwned, putRight, restingPlace } from '../scene/moves/owed';
import { Button } from './Button';
import { setMoveSeconds } from './moveSeconds';
import { showMove } from './showMove';
import { section, sectionTitle, row, input, label, note } from './devStyles';

const MOVES: ReadonlyArray<{ move: MoveName; name: string }> = [{ move: 'arrival', name: 'Arrival' }, { move: 'crossing', name: 'Crossing' }];
const SHORTEST = 5, LONGEST = 180;

export function MoveTool() {
  const { move } = useMove();
  const inT6 = useStore((s) => (s.forcedTier ?? selectTier(s)) === TIER_OF_MOVES);
  // Asked again with every snapshot, in which something may have been bought.
  const astray = useStore(() => restingPlace() !== placeOwned());

  return (
    <div style={section}>
      <p style={sectionTitle}>The two moves of T6</p>
      <div style={row}>
        {MOVES.map((one) => (
          <span key={one.move} style={label}>
            <Button disabled={!inT6 || move !== null} onClick={() => showMove(one.move)}>{one.name}</Button>{' '}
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
      <p style={note}>
        If the game is closed after the third second of a move and before its line can be read, the move begins again on the
        next visit. After three such tries the view rests, and the line comes there. The move that a button starts is not one
        of the three. The line of the arrival comes at rest only while Andromeda is not bought: after that it is not true any more.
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
