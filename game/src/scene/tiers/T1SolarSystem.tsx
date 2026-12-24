// scene/tiers/T1SolarSystem.tsx — the T1 Solar System scene content.
//
// INNER Canvas content only — the stage owns renderer, bloom and camera. The solar
// system itself is a component of its own because T2 draws it too, small, at its
// place among the neighbouring stars.
//
// Click feedback is PullParticles, mounted toward the Sun at the origin; the tap
// surface lives in CosmicCanvas (it fires the pull event + the engine CLICK).

import { SolarSystem } from '../components/SolarSystem';
import { DeepStarfield } from '../components/DeepStarfield';
import { MilkyWayBand } from '../components/MilkyWayBand';
import { FAR_NEBULA, Nebula } from '../components/Nebula';
import { SkyBackdrop } from '../stage/SkyBackdrop';
import { PullParticles } from '../feedback/PullParticles';

export function T1SolarSystem() {
  return (
    <>
      <SkyBackdrop>
        <MilkyWayBand />
        <Nebula {...FAR_NEBULA} />
        <Nebula
          position={[110, -20, -80]}
          scale={14}
          particleCount={60}
          subBlobs={9}
          seed={1}
          innerColor="#ffa860"
          midColor="#c85040"
          outerColor="#404088"
        />
        <DeepStarfield />
      </SkyBackdrop>
      <SolarSystem />
      <PullParticles sunPosition={[0, 0, 0]} depthRange={[13, 20]} />
    </>
  );
}
