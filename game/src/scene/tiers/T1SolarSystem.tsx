// scene/tiers/T1SolarSystem.tsx — the T1 Solar System scene content.
//
// INNER Canvas content only — the stage owns renderer, bloom and camera. The solar
// system itself is a component of its own because T2 draws it too, small, at its
// place among the neighbouring stars.
//
// The tap surface lives in CosmicCanvas (it fires the pull event + the engine CLICK).
// Here a tap answers to what it touches (solar/touches.ts), and to the two upgrades that
// strengthen it: Stellar Coupling gives more motes, with longer trails, and First Photons
// turns them from embers to white-gold.

import { useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { SolarSystem } from '../components/SolarSystem';
import { DeepStarfield } from '../components/DeepStarfield';
import { MilkyWayBand } from '../components/MilkyWayBand';
import { FAR_NEBULA, Nebula } from '../components/Nebula';
import { sunTurned } from '../components/solar/Sun';
import { solarNow } from '../components/solar/solarNow';
import { feedSun, nameOf, touched, whatIsTouched } from '../components/solar/touches';
import { places } from '../places/solarSystem';
import { SkyBackdrop } from '../stage/SkyBackdrop';
import { PullParticles } from '../feedback/PullParticles';
import { blend, BLUE_WHITE, GOLD, type Rgb, type Tint } from '../feedback/mote';
import { useStore } from '../../store';
import type { Tier } from './registry';

/** Seconds of path behind a mote: before any Stellar Coupling, and what all its levels
 *  can add. */
const FIRST_TRAIL = 0.05, LONGER_TRAIL = 0.15;
/** Levels by which half of what Stellar Coupling can do to a tap is there. */
const HALF_AT = 6;

/** Before the sun is lit there is only its glow to heat a mote. */
const EMBER: Tint = { far: [1.70, 0.80, 0.28], near: [1.50, 1.00, 0.52] }, EMBER_FLASH: Rgb = [1.00, 0.60, 0.28];

/** What T1 makes of a tap. */
function useTaps() {
  const clock = useThree((s) => s.clock), scene = useThree((s) => s.scene);
  const plain = useStore((s) => s.plainTaps);
  return useMemo(() => {
    if (plain) return {};
    const answer: React.ComponentProps<typeof PullParticles>['answer'] = (tap, eye, width, height, t) => {
      const now = solarNow(clock), swell = scene.userData.starSwell ?? 1;
      const touch = now && whatIsTouched(eye, width, height, tap.screenX, tap.screenY, tap.touch, swell, now, t);
      return { of: nameOf(touch), setsOut: touch && touched(touch, sunTurned(t), swell, t) };
    };
    const power = () => {
      const now = solarNow(clock), coupling = now?.coupling ?? 0, photons = now?.photons ?? 0;
      const strong = coupling / (coupling + HALF_AT);
      return {
        more: Math.round(9 * strong),
        trail: FIRST_TRAIL + LONGER_TRAIL * strong,
        size: 1.15 + 0.25 * strong,
        tint: { far: blend(EMBER.far, GOLD.far, photons), near: blend(EMBER.near, GOLD.near, photons) },
        flashColor: blend(EMBER_FLASH, BLUE_WHITE, photons),
        flash: 0.85 + 0.35 * photons,
        flashes: 1.2,
        together: 0,
      };
    };
    return { answer, power, onLand: feedSun, softCapAlive: 260 };
  }, [plain, clock, scene]);
}

function T1SolarSystem() {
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
      <PullParticles sunPosition={[0, 0, 0]} depthRange={[13, 20]} maxParticles={420} {...useTaps()} />
    </>
  );
}

export const tier: Tier = { Scene: T1SolarSystem, places };
