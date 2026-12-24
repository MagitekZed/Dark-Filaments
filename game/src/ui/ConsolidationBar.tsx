// ui/ConsolidationBar.tsx — the progress line at the top edge. No label, no numbers.
//
// How full it is: progressLine.ts. At a tier-up the line is as many times too long as it
// has just grown, and draws together while the camera moves out: over the same time, with
// the same easing, and like the camera by the same factor every instant. The camera sets
// off a moment later, when the new scene is ready to be drawn. After a reload or a dev
// jump the line is simply right.

import { useLayoutEffect, useRef } from 'react';
import { storeApi, useStore } from '../store';
import { useShallow } from 'zustand/react/shallow';
import { selectConsolidation, selectRecentTierUp, selectTier } from '../store/selectors';
import { prefersReducedMotion } from '../scene/stage/reducedMotion';
import { smootherstep } from '../scene/transitions/nestedMove';
import { nestingFor } from '../scene/transitions/nestings';
import { filled } from './progressLine';

const STEPS = 90;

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
    const move = line.current?.animate(
      Array.from({ length: STEPS + 1 }, (_, i) => ({ transform: `scaleX(${grown ** (1 - smootherstep(i / STEPS))})` })),
      nestingFor(tierUp.fromTier, tier).seconds * 1000,
    );
    return () => move?.cancel();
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
