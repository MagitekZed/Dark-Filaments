// scene/tiers/T5Galaxy.tsx — the T5 Galaxy scene content.
//
// The whole spiral, seen from outside. One of its two main arms is T4's (see
// galaxy/galaxyMath.ts). Two of T5's upgrades change it so far: Bar Structure and
// Sagittarius A* (components/Galaxy.tsx). The rest, and taps, are still to come.
//
// There is no black hole to be seen: at this scale its disc and shadow are far below
// a pixel. What shows it is there is the stars that circle it.
//
// INNER Canvas content only — CosmicCanvas owns renderer/bloom/camera.

import { Galaxy } from '../components/Galaxy';
import { Starfield } from '../components/Starfield';
import { DeepStarfield } from '../components/DeepStarfield';
import { BackgroundGalaxies } from '../components/BackgroundGalaxies';
import { ForegroundStars } from '../components/ForegroundStars';
import { SkyBackdrop } from '../stage/SkyBackdrop';
import { GALAXY_VIEW_TILT } from '../sceneParams';

export function T5Galaxy() {
  return (
    <>
      <SkyBackdrop>
        <DeepStarfield />
        <BackgroundGalaxies />
        <Starfield />
        <ForegroundStars />
      </SkyBackdrop>
      {/* tilted, so we view it three-quarters from above */}
      <group rotation={GALAXY_VIEW_TILT}>
        <Galaxy />
      </group>
    </>
  );
}
