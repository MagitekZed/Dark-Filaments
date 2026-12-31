// scene/tiers/T6LocalGroup.tsx — the T6 Local Group scene content.
//
// The view rests beside Andromeda, with ours small across from it, and once Andromeda is bought beyond it,
// with ours between it and Triangulum (moves/ways.ts). T6's upgrades add to the picture or open what is
// there pale (components/localGroup).
//
// INNER Canvas content only — CosmicCanvas owns renderer/bloom/camera.

import { useLayoutEffect } from 'react';
import { LocalGroupScene } from '../components/LocalGroup';
import { galaxyPrewarm } from '../components/galaxy/galaxyBuffers';
import { groupPrewarm } from '../components/localGroup/createGroup';
import { Moves } from '../moves/moves';
import { movesOfT6 } from '../moves/moveState';
import { places } from '../places/localGroup';
import type { Tier } from './registry';

function T6LocalGroup() {
  // The compositor lets them draw for as long as this is on stage.
  useLayoutEffect(() => {
    const moves = (movesOfT6.now = new Moves());
    return () => {
      moves.leave();
      if (movesOfT6.now === moves) movesOfT6.now = null;
    };
  }, []);
  return <LocalGroupScene />;
}

export const tier: Tier = {
  Scene: T6LocalGroup,
  *prewarm() {
    // Our galaxy is in it, as T5 left it.
    for (const step of galaxyPrewarm) yield step();
    yield* groupPrewarm();
  },
  places,
};
