// scene/hooks/useEngineScene.ts — what the scene reads of the engine (scaffold §12.7).
//
// The scene reads the STORE, never the Worker — no scene module imports engineClient.
// Object/array-returning selectors are consumed via useShallow (the load-bearing Zustand
// v5 guard from store/selectors.ts: a bare useStore(objectSelector) trips the
// "getSnapshot should be cached" infinite loop).

import { useShallow } from 'zustand/react/shallow';
import { useStore } from '../../store';
import { selectLevels } from '../../store/selectors';

/** Owned upgrade levels, by name. */
export function useSceneLevels(): Record<string, number> {
  return useStore(useShallow(selectLevels));
}
