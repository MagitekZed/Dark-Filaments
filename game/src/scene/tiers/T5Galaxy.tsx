// scene/tiers/T5Galaxy.tsx — the T5 Galaxy scene content.
//
// The whole spiral, seen from outside. One of its two main arms is T4's (see
// galaxy/galaxyMath.ts). T5's upgrades change it or add to it (components/Galaxy.tsx).
//
// There is no black hole to be seen: at this scale its disc and shadow are far below
// a pixel. What shows it is there is the stars that circle it. From close by it can be
// seen: scene/flight goes there.
//
// INNER Canvas content only — CosmicCanvas owns renderer/bloom/camera.

import { Galaxy } from '../components/Galaxy';
import { DeepStarfield } from '../components/DeepStarfield';
import { Neighbors } from '../components/Neighbors';
import { galaxyPrewarm } from '../components/galaxy/galaxyBuffers';
import { places } from '../places/galaxy';
import { SkyBackdrop } from '../stage/SkyBackdrop';
import { FlightToTheCenter } from '../flight';
import type { Tier } from './registry';

function T5Galaxy() {
  return (
    <>
      <SkyBackdrop>
        <DeepStarfield opacity={0.5} />
      </SkyBackdrop>
      <Neighbors />
      <Galaxy />
      <FlightToTheCenter />
    </>
  );
}

export const tier: Tier = {
  Scene: T5Galaxy,
  *prewarm() {
    for (const step of galaxyPrewarm) yield step();
  },
  places,
};
