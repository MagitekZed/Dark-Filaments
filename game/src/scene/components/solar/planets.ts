// solar/planets.ts — the six planets everyone starts with, and their moons.

import type { PlanetProps } from '../planetProps';

type OrbitingPlanet = PlanetProps & Required<Pick<PlanetProps, 'orbitRadius' | 'orbitPeriod' | 'initialOrbitAngle'>>;

const MERCURY: OrbitingPlanet = {
  orbitRadius: 3.4, orbitPeriod: 40, initialOrbitAngle: 0.3, planetRadius: 0.10,
  axialTilt: 0.034, rotationPeriod: 28, planetType: 'rocky',
  colorA: '#5a4f48', colorB: '#776a60', colorC: '#9c8d80', colorD: '#aea298',
  noiseScale: 3.4, showIce: false, cloudCoverage: 0, craters: true,
  atmosphereColor: '#a08070', atmosphereStrength: 0.0,
};

const VENUS: OrbitingPlanet = {
  orbitRadius: 4.6, orbitPeriod: 64, initialOrbitAngle: 1.2, planetRadius: 0.22,
  axialTilt: 3.10, rotationPeriod: 22, planetType: 'rocky',
  colorA: '#a07930', colorB: '#cc9d50', colorC: '#e8c280', colorD: '#f5e5b5',
  noiseScale: 2.0, showIce: false, cloudCoverage: 0.92, craters: false,
  atmosphereColor: '#ffd690', atmosphereStrength: 1.0,
};

// With Luna.
export const EARTH: OrbitingPlanet = {
  orbitRadius: 5.9, orbitPeriod: 90, initialOrbitAngle: 2.0, planetRadius: 0.24,
  axialTilt: 0.41, rotationPeriod: 14, planetType: 'rocky',
  colorA: '#0a2a55', colorB: '#2a6a3a', colorC: '#6a5230', colorD: '#f0f5f8',
  noiseScale: 2.6, showIce: true, cloudCoverage: 0.5, craters: false,
  atmosphereColor: '#6090ff', atmosphereStrength: 0.85, aurora: '#30ff9a',
  moons: [
    {
      orbitRadius: 0.55, orbitPeriod: 28, initialOrbitAngle: 1.2, planetRadius: 0.065,
      axialTilt: 0.027, rotationPeriod: 28, planetType: 'rocky',
      colorA: '#605850', colorB: '#857d72', colorC: '#a8a098', colorD: '#b8b0a0',
      noiseScale: 4.0, showIce: false, cloudCoverage: 0, craters: true, atmosphereStrength: 0,
    },
  ],
};

const MARS: OrbitingPlanet = {
  orbitRadius: 7.1, orbitPeriod: 120, initialOrbitAngle: 3.0, planetRadius: 0.14,
  axialTilt: 0.44, rotationPeriod: 13, planetType: 'rocky',
  colorA: '#7a3818', colorB: '#9c4520', colorC: '#5a2810', colorD: '#e8dccc',
  noiseScale: 2.8, showIce: true, cloudCoverage: 0.10, craters: false,
  atmosphereColor: '#ff9070', atmosphereStrength: 0.35,
};

// With Io, Europa, Ganymede.
export const JUPITER: OrbitingPlanet = {
  orbitRadius: 10.0, orbitPeriod: 200, initialOrbitAngle: 4.2, planetRadius: 0.55,
  axialTilt: 0.055, rotationPeriod: 22, planetType: 'gas',
  colorA: '#5a3520', colorB: '#b88a5a', colorC: '#e8d0a0', colorD: '#3a2014',
  noiseScale: 5.0, showIce: false, cloudCoverage: 0, craters: false, hasRedSpot: true,
  atmosphereColor: '#d8a070', atmosphereStrength: 0.5, aurora: '#9a60ff',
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
};

// With rings, Titan.
const SATURN: OrbitingPlanet = {
  orbitRadius: 13.5, orbitPeriod: 320, initialOrbitAngle: 5.2, planetRadius: 0.48,
  axialTilt: 0.466, rotationPeriod: 24, planetType: 'gas',
  colorA: '#9c7848', colorB: '#d4b888', colorC: '#f0dcb0', colorD: '#5a4030',
  noiseScale: 4.4, bandContrast: 0.40, showIce: false, cloudCoverage: 0, craters: false,
  atmosphereColor: '#e8c890', atmosphereStrength: 0.5, aurora: '#ff78c8',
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
};

export const PLANETS = [MERCURY, VENUS, EARTH, MARS, JUPITER, SATURN];

/** Where a planet is on its path, at a time on the shared clock. */
export const orbitAngle = (p: OrbitingPlanet, t: number) => p.initialOrbitAngle + (t / p.orbitPeriod) * Math.PI * 2;
