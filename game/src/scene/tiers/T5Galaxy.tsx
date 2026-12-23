// scene/tiers/T5Galaxy.tsx — the T5 Galaxy scene content.
//
// The whole barred spiral, seen from outside. One of its two arms is T4's (see
// galaxyArmPoint in arm/armMath.ts). The rest is still the early version absorbed
// from the galaxy-spike: it does not react to purchases yet.
//
// INNER Canvas content only — CosmicCanvas owns renderer/bloom/camera. The
// galaxy view tilt is shared via sceneParams.GALAXY_VIEW_TILT (the same tilt
// TwinklingStars uses), so the disc and the embedded named stars align.

import { Galaxy } from '../components/Galaxy';
import { Starfield } from '../components/Starfield';
import { DeepStarfield } from '../components/DeepStarfield';
import { BackgroundGalaxies } from '../components/BackgroundGalaxies';
import { ForegroundStars } from '../components/ForegroundStars';
import { TwinklingStars } from '../components/TwinklingStars';
import { BlackHole } from '../components/BlackHole';
import { BlackHoleAccretionDisc } from '../components/BlackHoleAccretionDisc';
import { BlackHoleJets } from '../components/BlackHoleJets';
import { BlackHoleLensing } from '../components/BlackHoleLensing';
import { BlackHoleInfall } from '../components/BlackHoleInfall';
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
      <TwinklingStars />
      {/* tilt the galaxy so we view it 3/4 from above (shared via sceneParams) */}
      <group rotation={GALAXY_VIEW_TILT}>
        <Galaxy />
        <BlackHole />
        <BlackHoleAccretionDisc />
        <BlackHoleInfall />
        <BlackHoleLensing />
        <BlackHoleJets />
      </group>
    </>
  );
}
