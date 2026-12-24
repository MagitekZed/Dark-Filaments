// components/planetProps.ts — what a planet is told about itself (drawn by Planet.tsx).

import type * as THREE from 'three'

export interface PlanetRingsConfig {
  /** Inner ring radius as a multiplier on planetRadius. */
  innerRadius: number
  /** Outer ring radius as a multiplier on planetRadius. */
  outerRadius: number
  color: string
  /** Number of visible radial bands across the ring system. */
  bandCount?: number
  opacity?: number
}

export interface PlanetProps {
  orbitRadius?: number
  orbitPeriod?: number
  initialOrbitAngle?: number
  planetRadius?: number
  axialTilt?: number
  rotationPeriod?: number
  /** 'rocky' = FBM elevation → ocean/land/ice. 'gas' = latitude-banded clouds. */
  planetType?: 'rocky' | 'gas'
  /** Palette stops — interpretation depends on planetType. */
  colorA?: string  // rocky: deep ocean   | gas: band-low
  colorB?: string  // rocky: land mid     | gas: band-mid
  colorC?: string  // rocky: mountain     | gas: band-high
  colorD?: string  // rocky: polar ice    | gas: polar darkening
  /** FBM sampling scale on surface. Higher = finer features. */
  noiseScale?: number
  /** Show polar ice caps (rocky planets). */
  showIce?: boolean
  /** Cloud layer coverage 0-1. 0 = none, 1 = solid overcast. */
  cloudCoverage?: number
  /** Mercury-style cratered darkening. */
  craters?: boolean
  /** Great Red Spot (Jupiter-only feature). */
  hasRedSpot?: boolean
  /**
   * Gas-giant band contrast multiplier. 1.0 = strong Jupiter-style bands.
   * Lower (e.g. 0.4) = subtle Saturn-style banding. No effect on rocky planets.
   */
  bandContrast?: number
  atmosphereColor?: string
  /** Atmosphere strength multiplier 0-1. 0 = no atmosphere shell. */
  atmosphereStrength?: number
  /** Optional ring system (Saturn). */
  rings?: PlanetRingsConfig
  /**
   * Moons orbit *this* planet. They use the same Planet component recursively
   * — their `orbitRadius` is interpreted relative to the parent planet, not
   * the star. Lighting still comes from the star itself, so they
   * receive correct day/night shading regardless of where the parent is.
   */
  moons?: PlanetProps[]
  /** x: 0..1, how brightly it answers a tap. The same object for its whole life: the
   *  materials read it by reference. */
  gleam?: THREE.Vector2
  /** The light of its polar rings then, for one whose magnetic field leads the wind down
   *  to its poles. */
  aurora?: string
  /** Where its star is, in world space, and the world size of one unit of the scene
   *  it is drawn in. */
  sunAt?: readonly [number, number, number]
  scale?: number
  /** Sphere detail. Low is enough when it is a few pixels wide. */
  segments?: number
}
