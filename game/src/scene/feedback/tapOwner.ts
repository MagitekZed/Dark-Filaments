// scene/feedback/tapOwner.ts — which layer draws a tap's burst.
//
// Taps arrive on one shared queue that is emptied by whoever reads it. During a
// tier-up two scenes are alive, so each layer carries this flag and only the
// owner reads. The compositor sets it from the frame loop, hence a plain mutable
// object rather than state.

import { createContext, useContext } from 'react';

export interface TapOwnership {
  owned: boolean;
}

const TapOwnershipContext = createContext<TapOwnership>({ owned: true });

export const TapOwnershipProvider = TapOwnershipContext.Provider;
export const useTapOwnership = () => useContext(TapOwnershipContext);
