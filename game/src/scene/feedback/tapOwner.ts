// scene/feedback/tapOwner.ts — which layer draws a tap's burst.
//
// Taps arrive on one shared queue that is emptied by whoever reads it. During a
// tier-up two scenes are alive, so each layer carries this flag and only the
// owner reads. The compositor sets it from the frame loop, hence a plain mutable
// object rather than state.

import { createContext, useContext } from 'react';
import type { PerspectiveCamera } from 'three';

export interface TapOwnership {
  owned: boolean;
  /** The camera the layer is being DRAWN with while a tier-up displaces it (see
   *  SceneCompositor), or null when that is simply the layer's own camera. A tap must be
   *  read through this one, or its answer lands away from the finger. */
  view: PerspectiveCamera | null;
}

const TapOwnershipContext = createContext<TapOwnership>({ owned: true, view: null });

export const TapOwnershipProvider = TapOwnershipContext.Provider;
export const useTapOwnership = () => useContext(TapOwnershipContext);
