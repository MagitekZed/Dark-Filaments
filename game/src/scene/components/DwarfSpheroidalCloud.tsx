import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { sparkTexture } from './discTexture'
import { dwarfStars } from './dwarfStars'
import { distantPoints } from './distantPoints'
import { BODY_NAME } from '../stage/nested'

// Dwarf Spheroidal Cloud — the T3 tier body. The player is no longer a star;
// the structure itself is the player (the "embedding" the tier-up line names:
// "We are inside something we cannot see. The stars we can count are the small
// part. The rest holds.").
//
// Real astronomy: dwarf spheroidals (Draco, Sculptor, Ursa Minor, …) are small,
// GAS-POOR, dark-matter-dominated satellite galaxies — a diffuse, roughly
// ellipsoidal swarm of old, metal-poor Population II stars. They are
// PRESSURE-SUPPORTED, not rotation-supported: the stars are held by velocity
// dispersion in a dark matter halo, not spinning in a disc. So this cloud does
// NOT rotate like a galaxy — it sits, held, breathing almost imperceptibly. No
// natal nebula (that would be young gas; this population is ancient).
//
// Palette is warm and dim — old red giants, amber turnoff stars, faint K/M
// dwarfs. Most members are dim pinpricks; a handful of evolved red giants bloom
// into beacons. No blue young stars (the RR Lyrae horizontal-branch pulsators
// are added separately, on top of this base population).
//
// Density is engine-driven: `densityScale` comes from useStackableDensity(3)
// (the aggregate of the tier's stackables, dominated by Population II). At zero
// levels the cloud sits at its base size; as Population II stacks, more of the
// old population resolves into view.

interface DwarfSpheroidalCloudProps {
  /** Aggregate stackable density scalar from useStackableDensity(3),
   *  in [1.0, ~2.0]. Maps to the fraction of the old population revealed. */
  densityScale?: number
  /** Additive glow boost in [0, ~0.5] from useStackableDensity — a faint
   *  brightening of the whole cloud as it densifies. */
  glowBoost?: number
  /** Cloud center in world space (clicks pull toward this — the DM well). */
  center?: [number, number, number]
  /** Half-extent of the spheroid's long axis. */
  radius?: number
  /** Anything that belongs to the cloud's stars, and so moves with them. */
  children?: ReactNode
}

/** World-space size of a star sprite. */
export const DSPH_STAR_SIZE = 0.7
// The tier's camera never gets closer to a star of the cloud than this.
export const DSPH_NEAREST = 36

const MAX_STARS = 5200
// Base visible count at zero T3 stackables — the dwarf spheroidal already
// exists as the tier body the moment the player arrives.
export const MIN_VISIBLE = 1500

export function DwarfSpheroidalCloud({
  densityScale = 1.0,
  glowBoost = 0,
  center = [0, 0, 0],
  radius = 16,
  children,
}: DwarfSpheroidalCloudProps) {
  const texture = useMemo(() => sparkTexture(), [])
  const groupRef = useRef<THREE.Group>(null)
  const breatheRef = useRef(0)


  // Full deterministic star table (positions + colors), baked once. Revealing
  // more stars later just draws more of this stable table — the early stars
  // never move when the population grows.
  const table = useMemo(() => dwarfStars(MAX_STARS, radius), [radius])
  const patch = useMemo(() => distantPoints(DSPH_NEAREST), [])

  // How many of the table's stars are currently visible. densityScale ∈ [1,2]
  // → reveal fraction ∈ [0,1]. Quantized so we re-slice only on real changes,
  // not every micro-fluctuation.
  const visibleCount = useMemo(() => {
    const frac = Math.min(1, Math.max(0, densityScale - 1))
    const raw = MIN_VISIBLE + Math.round(frac * (MAX_STARS - MIN_VISIBLE))
    return Math.min(MAX_STARS, raw)
  }, [densityScale])

  // Sliced buffers for the visible subset (stable referentially per count).
  const { positions, colors } = useMemo(() => ({
    positions: table.pos.subarray(0, visibleCount * 3),
    colors: table.col.subarray(0, visibleCount * 3),
  }), [table, visibleCount])

  // Pressure-supported equilibrium: a near-imperceptible breathing (the swarm
  // settling in its dark matter well) and an extremely slow tumble — NOT disc
  // rotation. The cloud reads as "held," alive but not driven.
  useFrame((_, delta) => {
    breatheRef.current += delta
    if (groupRef.current) {
      const s = 1 + Math.sin(breatheRef.current * 0.18) * 0.012
      groupRef.current.scale.set(s, s, s)
      groupRef.current.rotation.y += delta * 0.004
    }
  })

  const opacity = Math.min(1.0, 0.82 + glowBoost * 0.4)

  return (
    <group ref={groupRef} name={BODY_NAME} position={center}>
      <points key={visibleCount}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={DSPH_STAR_SIZE}
          sizeAttenuation
          map={texture}
          vertexColors
          transparent
          opacity={opacity}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          alphaTest={0.01}
          toneMapped={false}
          {...patch}
        />
      </points>
      {children}
    </group>
  )
}
