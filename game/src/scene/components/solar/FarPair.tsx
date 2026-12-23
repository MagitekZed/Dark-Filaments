// solar/FarPair.tsx — Orbital Resonance: Neptune and Pluto and the two paths that
// cross without either ever meeting the other (the numbers are in orbits.ts).

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, type Group } from 'three';
import { Planet, type PlanetProps } from '../Planet';
import { prefersReducedMotion } from '../../stage/reducedMotion';
import { smootherstep } from '../../transitions/nestedMove';
import { NEPTUNE, neptuneAngle, PLUTO_PATH, plutoAnomaly, pointOn, roundPath } from './orbits';
import { OrbitLight } from './OrbitLight';
import type { SolarProgress } from './progress';
import { solarNow } from './solarNow';

const { smoothstep } = MathUtils;

const NEPTUNE_BODY: PlanetProps = {
  orbitRadius: 0, planetRadius: 0.34, axialTilt: 0.494, rotationPeriod: 20, planetType: 'gas',
  colorA: '#1c3f8c', colorB: '#3f74c8', colorC: '#8ab8f0', colorD: '#16306a',
  noiseScale: 3.6, bandContrast: 0.45, atmosphereColor: '#6fa0ff', atmosphereStrength: 0.8,
};
const PLUTO_BODY: PlanetProps = {
  orbitRadius: 0, planetRadius: 0.13, axialTilt: 2.0, rotationPeriod: 60, planetType: 'rocky',
  colorA: '#5a3a28', colorB: '#b89878', colorC: '#e6d6c0', colorD: '#f4ece2',
  noiseScale: 2.2, showIce: true, cloudCoverage: 0, craters: false, atmosphereStrength: 0,
};

const NEPTUNE_PATH = roundPath(NEPTUNE.radius);
// Each world comes into view first, then draws its path once around.
const seen = (now: SolarProgress) => smootherstep(now.resonance / 0.25);
const pathLight = (now: SolarProgress) => 0.85 * seen(now);
// With reduced motion the whole path comes up at once.
const isDrawn = (now: SolarProgress) => now.resonance >= 1 || prefersReducedMotion();
const drawn = (now: SolarProgress) => Math.PI * 2 * (isDrawn(now) ? 1 : smoothstep(now.resonance, 0.05, 0.9));
const drawing = (now: SolarProgress) => (isDrawn(now) ? 0 : 1 - smoothstep(now.resonance, 0.86, 1));

interface FarPairProps {
  sunAt?: readonly [number, number, number];
  scale: number;
  segments: number;
}

export function FarPair({ sunAt, scale, segments }: FarPairProps) {
  const neptune = useRef<Group>(null);
  const pluto = useRef<Group>(null);

  useFrame(({ clock, gl }) => {
    const now = solarNow(clock, gl), t = clock.elapsedTime;
    const size = now ? seen(now) : 0;
    for (const [world, path, angle] of [[neptune, NEPTUNE_PATH, neptuneAngle(t)], [pluto, PLUTO_PATH, plutoAnomaly(t)]] as const) {
      if (!world.current) continue;
      world.current.visible = size > 0;
      world.current.scale.setScalar(Math.max(size, 1e-3));
      world.current.position.set(...pointOn(path, angle));
    }
  });

  return (
    <>
      <OrbitLight path={NEPTUNE_PATH} color="#6f98dc" width={0.024} even head={neptuneAngle} reach={drawn} brightness={pathLight} tip={drawing} />
      <OrbitLight path={PLUTO_PATH} color="#c8a888" width={0.024} even head={plutoAnomaly} reach={drawn} brightness={pathLight} tip={drawing} />
      <group ref={neptune}><Planet {...NEPTUNE_BODY} sunAt={sunAt} scale={scale} segments={segments} /></group>
      <group ref={pluto}><Planet {...PLUTO_BODY} sunAt={sunAt} scale={scale} segments={segments} /></group>
    </>
  );
}
