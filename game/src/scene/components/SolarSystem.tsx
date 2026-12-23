// components/SolarSystem.tsx — the player's solar system: the sun, six planets and
// their moons, both belts, the dust, a comet, and the heliopause around it all.
//
// T1 is this, close up. T2 has the same thing at its place among the neighbouring
// stars, small. Everything here is seeded and runs on the shared clock, so the two
// are the same picture at every moment and one can take over from the other
// unseen. Keep it that way: no Math.random, no per-mount timers.

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, PointsMaterial } from 'three';
import { Star } from './Star';
import { Planet, type PlanetProps } from './Planet';
import { AsteroidBelt } from './AsteroidBelt';
import { ZodiacalLight } from './ZodiacalLight';
import { Comet } from './Comet';
import { PlasmaArcs } from './PlasmaArcs';
import { Heliopause } from './Heliopause';

const PROMINENCE_SIZE = 0.075;
const LOOP_SIZE = 0.02;

// Six-planet stylized Solar System.
const PLANETS: PlanetProps[] = [
  // Mercury
  {
    orbitRadius: 3.4, orbitPeriod: 40, initialOrbitAngle: 0.3, planetRadius: 0.10,
    axialTilt: 0.034, rotationPeriod: 28, planetType: 'rocky',
    colorA: '#5a4f48', colorB: '#776a60', colorC: '#9c8d80', colorD: '#aea298',
    noiseScale: 3.4, showIce: false, cloudCoverage: 0, craters: true,
    atmosphereColor: '#a08070', atmosphereStrength: 0.0,
  },
  // Venus
  {
    orbitRadius: 4.6, orbitPeriod: 64, initialOrbitAngle: 1.2, planetRadius: 0.22,
    axialTilt: 3.10, rotationPeriod: 22, planetType: 'rocky',
    colorA: '#a07930', colorB: '#cc9d50', colorC: '#e8c280', colorD: '#f5e5b5',
    noiseScale: 2.0, showIce: false, cloudCoverage: 0.92, craters: false,
    atmosphereColor: '#ffd690', atmosphereStrength: 1.0,
  },
  // Earth + Luna
  {
    orbitRadius: 5.9, orbitPeriod: 90, initialOrbitAngle: 2.0, planetRadius: 0.24,
    axialTilt: 0.41, rotationPeriod: 14, planetType: 'rocky',
    colorA: '#0a2a55', colorB: '#2a6a3a', colorC: '#6a5230', colorD: '#f0f5f8',
    noiseScale: 2.6, showIce: true, cloudCoverage: 0.5, craters: false,
    atmosphereColor: '#6090ff', atmosphereStrength: 0.85,
    moons: [
      {
        orbitRadius: 0.55, orbitPeriod: 28, initialOrbitAngle: 1.2, planetRadius: 0.065,
        axialTilt: 0.027, rotationPeriod: 28, planetType: 'rocky',
        colorA: '#605850', colorB: '#857d72', colorC: '#a8a098', colorD: '#b8b0a0',
        noiseScale: 4.0, showIce: false, cloudCoverage: 0, craters: true, atmosphereStrength: 0,
      },
    ],
  },
  // Mars
  {
    orbitRadius: 7.1, orbitPeriod: 120, initialOrbitAngle: 3.0, planetRadius: 0.14,
    axialTilt: 0.44, rotationPeriod: 13, planetType: 'rocky',
    colorA: '#7a3818', colorB: '#9c4520', colorC: '#5a2810', colorD: '#e8dccc',
    noiseScale: 2.8, showIce: true, cloudCoverage: 0.10, craters: false,
    atmosphereColor: '#ff9070', atmosphereStrength: 0.35,
  },
  // Jupiter + Io/Europa/Ganymede
  {
    orbitRadius: 10.0, orbitPeriod: 200, initialOrbitAngle: 4.2, planetRadius: 0.55,
    axialTilt: 0.055, rotationPeriod: 22, planetType: 'gas',
    colorA: '#5a3520', colorB: '#b88a5a', colorC: '#e8d0a0', colorD: '#3a2014',
    noiseScale: 5.0, showIce: false, cloudCoverage: 0, craters: false, hasRedSpot: true,
    atmosphereColor: '#d8a070', atmosphereStrength: 0.5,
    moons: [
      {
        orbitRadius: 0.95, orbitPeriod: 6, initialOrbitAngle: 0.5, planetRadius: 0.075,
        axialTilt: 0, rotationPeriod: 6, planetType: 'rocky',
        colorA: '#6a4818', colorB: '#c08a28', colorC: '#f0c648', colorD: '#3a2810',
        noiseScale: 5.0, showIce: false, cloudCoverage: 0, craters: false, atmosphereStrength: 0,
      },
      {
        orbitRadius: 1.25, orbitPeriod: 11, initialOrbitAngle: 2.4, planetRadius: 0.060,
        axialTilt: 0, rotationPeriod: 11, planetType: 'rocky',
        colorA: '#9caebc', colorB: '#d4dce4', colorC: '#f0f4f6', colorD: '#a8b4bc',
        noiseScale: 4.2, showIce: false, cloudCoverage: 0, craters: false, atmosphereStrength: 0,
      },
      {
        orbitRadius: 1.65, orbitPeriod: 18, initialOrbitAngle: 4.8, planetRadius: 0.095,
        axialTilt: 0, rotationPeriod: 18, planetType: 'rocky',
        colorA: '#605548', colorB: '#857a6a', colorC: '#a89a88', colorD: '#a89a88',
        noiseScale: 4.5, showIce: false, cloudCoverage: 0, craters: true, atmosphereStrength: 0,
      },
    ],
  },
  // Saturn + rings + Titan
  {
    orbitRadius: 13.5, orbitPeriod: 320, initialOrbitAngle: 5.2, planetRadius: 0.48,
    axialTilt: 0.466, rotationPeriod: 24, planetType: 'gas',
    colorA: '#9c7848', colorB: '#d4b888', colorC: '#f0dcb0', colorD: '#5a4030',
    noiseScale: 4.4, bandContrast: 0.40, showIce: false, cloudCoverage: 0, craters: false,
    atmosphereColor: '#e8c890', atmosphereStrength: 0.5,
    rings: { innerRadius: 1.25, outerRadius: 2.30, color: '#d8c498', bandCount: 22, opacity: 0.95 },
    moons: [
      {
        orbitRadius: 2.7, orbitPeriod: 32, initialOrbitAngle: 3.0, planetRadius: 0.085,
        axialTilt: 0, rotationPeriod: 32, planetType: 'rocky',
        colorA: '#7a4a14', colorB: '#c08838', colorC: '#e8b260', colorD: '#4a2a08',
        noiseScale: 3.0, showIce: false, cloudCoverage: 0.6, craters: false,
        atmosphereColor: '#e0a050', atmosphereStrength: 0.85,
      },
    ],
  },
];

const KUIPER_COLORS = ['#b8c8d8', '#c8d4e0', '#a8b4c4', '#9ca0b4', '#b0bcc8', '#9a9aae'];

interface SolarSystemProps {
  /** World size of one unit of it, and where its sun is in the world: sprites and
   *  light need to be told, whatever group this is placed in. */
  scale?: number;
  sunAt?: readonly [number, number, number];
  /** Radius of the sun at rest. During T1→T2 the compositor drives it in both
   *  scenes at once (scene.userData.starSwell). */
  sunRadius?: number;
  /** 0..1, how finely to draw it. */
  detail?: number;
}

export function SolarSystem({ scale = 1, sunAt, sunRadius = 1, detail = 1 }: SolarSystemProps) {
  const sun = useRef<Group>(null);
  const prominences = useRef<PointsMaterial>(null);
  const loops = useRef<PointsMaterial>(null);
  const segments = Math.round(20 + 44 * detail);
  const planets = useMemo(
    () => PLANETS.map((p, i) => <Planet key={i} {...p} sunAt={sunAt} scale={scale} segments={segments} />),
    [sunAt, scale, segments],
  );

  useFrame(({ scene }) => {
    const swell: number = scene.userData.starSwell ?? sunRadius;
    sun.current?.scale.setScalar(swell);
    // Sprites take no scale from their group. These grow by less than the star, or
    // its flames would close up into a ball.
    const sprite = scale * Math.sqrt(swell);
    if (prominences.current) prominences.current.size = PROMINENCE_SIZE * sprite;
    if (loops.current) loops.current.size = LOOP_SIZE * sprite;
  });

  return (
    <>
      <Heliopause radius={18.5} asymmetry={0.30} count={1800} scale={scale} />

      <group ref={sun}>
        <Star radius={1} temperature={0.42} />
        <PlasmaArcs
          materialRef={prominences}
          seed={501}
          arcs={6}
          particlesPerArc={Math.round(1100 * detail)}
          heightMin={1.60}
          heightMax={2.50}
          angularSpanMin={0.20}
          angularSpanMax={1.10}
          speedMin={0.030}
          speedMax={0.060}
          particleSize={PROMINENCE_SIZE}
          hotColor="#ffe060"
          coolColor="#a01806"
          perpJitter={0.032}
          wobbleAmp={0.06}
          wobbleFreq={2.5}
          widthFluxAmp={0.55}
          widthFluxFreq={2.8}
          widthFluxSpeed={0.18}
          fireSpeed={0.35}
          fireBands={2.2}
          lifetimeMin={22}
          lifetimeMax={42}
          textureKind="soft"
          opacity={0.85}
        />
        {/* Coronal loops */}
        <PlasmaArcs
          materialRef={loops}
          seed={502}
          arcs={18}
          particlesPerArc={Math.round(280 * detail)}
          heightMin={1.22}
          heightMax={1.55}
          angularSpanMin={0.10}
          angularSpanMax={0.40}
          speedMin={0.10}
          speedMax={0.18}
          particleSize={LOOP_SIZE}
          hotColor="#fff5d6"
          coolColor="#ffb858"
          perpJitter={0.005}
          wobbleAmp={0.018}
          wobbleFreq={3.5}
          lifetimeMin={10}
          lifetimeMax={22}
          opacity={1.0}
        />
      </group>

      {planets}

      {/* Asteroid belt (Mars–Jupiter gap), then the Kuiper belt, icy */}
      <AsteroidBelt innerRadius={8.0} outerRadius={9.1} count={1000} thickness={0.18} midOrbitPeriod={160} scale={scale} />
      <AsteroidBelt
        innerRadius={14.5}
        outerRadius={16.8}
        count={1500}
        thickness={0.50}
        midOrbitPeriod={680}
        particleSize={0.040}
        colors={KUIPER_COLORS}
        scale={scale}
      />

      <ZodiacalLight innerRadius={1.5} outerRadius={9.5} count={1500} thickness={0.10} scale={scale} />

      <Comet
        semiMajorAxis={16}
        eccentricity={0.78}
        inclination={0.42}
        argumentOfPerihelion={0.6}
        orbitPeriod={220}
        initialAnomaly={1.4}
        nucleusRadius={0.08}
        tailLength={5.0}
        tailParticles={700}
        scale={scale}
      />
    </>
  );
}
