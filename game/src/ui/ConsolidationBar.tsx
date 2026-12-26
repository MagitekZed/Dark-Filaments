// ui/ConsolidationBar.tsx — the progress line at the top edge. No label, no numbers.
//
// How full it is: progressLine.ts. At a tier-up the line is as many times too long as it
// has just grown, and draws together while the camera moves out: over the same time, with
// the same easing, and like the camera by the same factor every instant. The camera sets
// off a moment later, when the new scene is ready to be drawn. On the long way from T5 to T6
// the line waits until the view goes on to Andromeda, and then follows the move itself
// (scene/moves). After a reload or a dev jump the line is simply right.

import { useLayoutEffect, useRef } from 'react';
import { storeApi, useStore } from '../store';
import { useShallow } from 'zustand/react/shallow';
import { selectConsolidation, selectRecentTierUp, selectTier } from '../store/selectors';
import { prefersReducedMotion } from '../scene/stage/reducedMotion';
import { COMES_WITHIN_MS, onTheWay, TIER_OF_MOVES, useMove } from '../scene/moves/moveState';
import { LINE_DRAWS_TOGETHER } from '../scene/moves/moveTimes';
import { glide } from '../scene/moves/ways';
import { smootherstep } from '../scene/transitions/nestedMove';
import { nestingFor } from '../scene/transitions/nestings';
import { filled } from './progressLine';

const STEPS = 90;
/** On the way to Andromeda the view sets off and comes to rest about as softly as this. */
const withTheView = (x: number) => glide(x, 0.42, 0.42);

/** The line as long as the arrival has it draw together. Returns what ends that. */
function followArrival(drawing: Animation): () => void {
  const asked = performance.now(), [from, to] = LINE_DRAWS_TOGETHER;
  let begun = false, frame = 0;
  drawing.pause();
  const follow = () => {
    const on = useMove.getState().move === 'arrival';
    begun ||= on;
    // It is over, or never came.
    if (begun ? !on : performance.now() - asked > COMES_WITHIN_MS) return drawing.cancel();
    drawing.currentTime = begun ? 1000 * Math.min(to - from, Math.max(0, onTheWay.t - from)) : 0;
    frame = requestAnimationFrame(follow);
  };
  follow();
  return () => {
    cancelAnimationFrame(frame);
    drawing.cancel();
  };
}

export function ConsolidationBar() {
  const { value, threshold, ready } = useStore(useShallow(selectConsolidation));
  const tier = useStore(selectTier);
  const line = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    // The tier-up comes in the same snapshot as the new tier.
    const state = storeApi.getState();
    const tierUp = selectRecentTierUp(state);
    if (tierUp?.toTier !== tier || prefersReducedMotion()) return;
    const grown = 1 / filled(0, selectConsolidation(state).threshold);
    const arrival = tier === TIER_OF_MOVES, ease = arrival ? withTheView : smootherstep;
    const seconds = arrival ? LINE_DRAWS_TOGETHER[1] - LINE_DRAWS_TOGETHER[0] : nestingFor(tierUp.fromTier, tier).seconds;
    const drawing = line.current!.animate(
      Array.from({ length: STEPS + 1 }, (_, i) => ({ transform: `scaleX(${grown ** (1 - ease(i / STEPS))})` })),
      seconds * 1000,
    );
    return arrival ? followArrival(drawing) : () => drawing.cancel();
  }, [tier]);

  return (
    <div className="dfui-consolidation" aria-hidden>
      <div className="dfui-consolidation-track" />
      <div ref={line} className="dfui-consolidation-line">
        {threshold > 0 && (
          // Keyed by tier: what a purchase adds grows in, a new tier's share is there at once.
          <div key={tier} className="dfui-consolidation-fill" style={{ width: `${filled(value, threshold) * 100}%` }}>
            {ready && <div className="dfui-consolidation-glow" />}
          </div>
        )}
      </div>
    </div>
  );
}
