// solar/FarPair.tsx — Orbital Resonance: Neptune and Pluto and the two paths that
// cross without either ever meeting the other (the numbers are in orbits.ts).

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, Vector3, type Camera, type Group, type IUniform } from 'three';
import { Planet } from '../Planet';
import type { PlanetProps } from '../planetProps';
import { prefersReducedMotion } from '../../stage/reducedMotion';
import { smootherstep } from '../../transitions/nestedMove';
import { NEPTUNE, neptuneAngle, PLUTO_PATH, plutoAnomaly, pointOn, roundPath, type Path } from './orbits';
import { OrbitLight } from './OrbitLight';
import { RESONANCE_SECONDS, type SolarProgress } from './progress';
import { solarNow } from './solarNow';
import { ANSWERS, NEPTUNE_INDEX, PLUTO_INDEX } from './touches';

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

// The worlds come into view, then both paths are drawn, each from where it passes
// nearest the sun in the picture. They stand out for some seconds before they settle.
const seconds = (now: SolarProgress) => now.resonance * RESONANCE_SECONDS;
const seen = (now: SolarProgress) => smootherstep(seconds(now) / 2.2);
/** 0..1, how far the two paths stand out from everything else drawn along an orbit. */
export const standsOut = (now: SolarProgress) => smoothstep(seconds(now), 0, 1.5) * (1 - smoothstep(seconds(now), 14, 18));
const pathLight = (now: SolarProgress) => 0.85 * seen(now);
// Edge-on it is a straight wire from side to side, wanted only while it arrives.
const pathEdgeOn = (now: SolarProgress) => 0.3 + 0.3 * standsOut(now);
// With reduced motion the whole path comes up at once.
const isDrawn = (now: SolarProgress) => now.resonance >= 1 || prefersReducedMotion();
const drawn = (now: SolarProgress) => Math.PI * 2 * (isDrawn(now) ? 1 : smoothstep(seconds(now), 0.4, 8));
const drawing = (now: SolarProgress) => (isDrawn(now) ? 0 : 1 - smoothstep(seconds(now), 7.8, 9));

const at = new Vector3(), sun = new Vector3();
/** In half heights of the picture; T1's sun is a tenth of one. */
const CLEAR_OF_SUN = 0.15;

/** The angle at which a path is seen to pass nearest the sun, and clear of it. */
function nearestSun(path: Path, system: Group, camera: Camera, aspect: number): number {
  let best = 0, least = Infinity;
  sun.setFromMatrixPosition(system.matrixWorld).project(camera);
  for (let e = 0; e < Math.PI * 2; e += 0.05) {
    system.localToWorld(pointOn(path, e, at)).project(camera);
    const away = Math.hypot((at.x - sun.x) * aspect, at.y - sun.y);
    if (at.z < 1 && away > CLEAR_OF_SUN && away < least) [best, least] = [e, away];
  }
  return best;
}

// Chosen as the paths begin, by whichever scene is drawing them, and the same for both.
const neptuneFrom = { value: 0 }, plutoFrom = { value: 0 };
let begun = false;

interface FarPairProps {
  sunAt?: readonly [number, number, number];
  scale: number;
  segments: number;
  swell: IUniform<number>;
}

export function FarPair({ sunAt, scale, segments, swell }: FarPairProps) {
  const system = useRef<Group>(null);
  const neptune = useRef<Group>(null);
  const pluto = useRef<Group>(null);

  useFrame(({ clock, gl, camera, size }) => {
    const now = solarNow(clock, gl), t = clock.elapsedTime;
    if (!now || !system.current || !neptune.current || !pluto.current) return;
    if (now.resonance > 0 && !begun) {
      neptuneFrom.value = nearestSun(NEPTUNE_PATH, system.current, camera, size.width / size.height);
      plutoFrom.value = nearestSun(PLUTO_PATH, system.current, camera, size.width / size.height);
    }
    begun = now.resonance > 0;
    neptune.current.visible = pluto.current.visible = begun;
    neptune.current.scale.setScalar(Math.max(seen(now), 1e-3));
    pluto.current.scale.copy(neptune.current.scale);
    pointOn(NEPTUNE_PATH, neptuneAngle(t), neptune.current.position);
    pointOn(PLUTO_PATH, plutoAnomaly(t), pluto.current.position);
  });

  return (
    <group ref={system}>
      <OrbitLight path={NEPTUNE_PATH} color="#6f98dc" width={0.024} swell={swell} from={neptuneFrom} lift={standsOut} edgeOn={pathEdgeOn} head={neptuneAngle} reach={drawn} brightness={pathLight} tip={drawing} />
      <OrbitLight path={PLUTO_PATH} color="#c8a888" width={0.024} swell={swell} from={plutoFrom} lift={standsOut} edgeOn={pathEdgeOn} head={plutoAnomaly} reach={drawn} brightness={pathLight} tip={drawing} />
      <group ref={neptune}><Planet {...NEPTUNE_BODY} gleam={ANSWERS.bodies[NEPTUNE_INDEX].gleam} sunAt={sunAt} scale={scale} segments={segments} /></group>
      <group ref={pluto}><Planet {...PLUTO_BODY} gleam={ANSWERS.bodies[PLUTO_INDEX].gleam} sunAt={sunAt} scale={scale} segments={segments} /></group>
    </group>
  );
}
