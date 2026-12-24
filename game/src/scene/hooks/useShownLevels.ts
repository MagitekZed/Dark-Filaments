// scene/hooks/useShownLevels.ts — the owned levels as the scene shows them.
//
// What is bought while the upgrade sheet is open counts here once it has closed
// (useUncovered.ts). What a save brought along is there from the start: `first` says how
// far each upgrade was when the scene opened, so that only the rest makes an entrance. What
// is lost (the tier started over) makes one when it is bought again.

import { useEffect, useRef, useState } from 'react';
import { useStore } from '../../store';
import { useSceneLevels } from './useEngineScene';
import { levelsAtFirstLook } from './oneShotReconcile';
import { useUncovered } from './useUncovered';

type Levels = Record<string, number>;

export function useShownLevels(): { levels: Levels; first: Levels } {
  const owned = useSceneLevels();
  // Before the first engine snapshot nothing is known yet, which is not nothing owned.
  const hydrated = useStore((s) => s.snapshot !== null);
  const uncovered = useUncovered();
  const first = useRef<Levels | null>(null);
  const [shown, setShown] = useState(owned);

  if (hydrated) first.current = levelsAtFirstLook(first.current, owned);
  useEffect(() => {
    if (uncovered) setShown(owned);
  }, [owned, uncovered]);

  return { levels: shown, first: first.current ?? owned };
}
