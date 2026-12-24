// scene/hooks/useShownLevels.ts — the owned levels, and what of them makes an entrance.
//
// What a save brought along is there from the start: `first` says how far each upgrade was
// when the scene opened, so that only the rest arrives. What is lost (the tier started
// over) arrives when it is bought again.

import { useRef } from 'react';
import { useStore } from '../../store';
import { useSceneLevels } from './useEngineScene';
import { levelsAtFirstLook } from './oneShotReconcile';

type Levels = Record<string, number>;

export function useShownLevels(): { levels: Levels; first: Levels } {
  const levels = useSceneLevels();
  // Before the first engine snapshot nothing is known yet, which is not nothing owned.
  const hydrated = useStore((s) => s.snapshot !== null);
  const first = useRef<Levels | null>(null);
  if (hydrated) first.current = levelsAtFirstLook(first.current, levels);
  return { levels, first: first.current ?? levels };
}
