import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { sparkTexture } from './discTexture'
import { dwarfStars } from './dwarfStars'
import { distantPoints } from './distantPoints'
import { patches } from './pointsPatch'
import { leaningPoints } from './dwarf/lean'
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
// Population II alone thickens it (T3DwarfSpheroidal.tsx says why). At zero levels the
// cloud sits at its base size; as Population II stacks, more of the old population comes
// up out of the dark, and the whole of it brightens faintly.
//
// Where it is touched its stars light up, lean a little toward the finger, and swing back
// before they settle (dwarf/lean.ts). The cloud itself keeps its shape, however fast the taps.

interface DwarfSpheroidalCloudProps {
  /** Population II's level, 0..20. */
  level: number
  /** The level when the scene opened: its stars are simply there. */
  first: number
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

/** Seconds a new star takes to come up, and over which those of one purchase start. */
const COMES_UP_S = 2
const START_WITHIN_S = 1

/** What a tap does to the light of the stars around it (see leaningPoints), in a sparse
 *  cloud and in a rich one, where so many more of them come together. */
const TOUCHED = { sparse: new THREE.Vector2(3.4, 0.5), rich: new THREE.Vector2(1.3, 1) }

/** Share of the rest that is there at a level: it accumulates, but the cloud never blows
 *  out. 0 to 0.65 over the 20 levels. */
const richness = (level: number) => level / (level + 11)
const starsAt = (level: number) => MIN_VISIBLE + Math.round(richness(level) * (MAX_STARS - MIN_VISIBLE))

export function DwarfSpheroidalCloud({
  level,
  first,
  center = [0, 0, 0],
  radius = 16,
  children,
}: DwarfSpheroidalCloudProps) {
  const texture = useMemo(() => sparkTexture(), [])
  const groupRef = useRef<THREE.Group>(null)
  const pointsRef = useRef<THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>>(null)
  const breatheRef = useRef(0)

  // Full deterministic star table (positions + colors), baked once. Revealing
  // more stars later just draws more of this stable table — the early stars
  // never move when the population grows.
  const table = useMemo(() => dwarfStars(MAX_STARS, radius), [radius])

  // Each star knows when it began to come up, on the cloud's own clock. That is written
  // once, when it is bought; from then on only the clock moves.
  const began = useMemo(() => new Float32Array(MAX_STARS), [])
  const shown = useRef(0)
  const { clock, touched, patch } = useMemo(() => {
    const clock = { value: 0 }, touched = { value: new THREE.Vector2() }
    const patch = patches(distantPoints(DSPH_NEAREST), leaningPoints(touched), {
      onBeforeCompile(shader) {
        shader.uniforms.uClock = clock
        shader.vertexShader = `attribute float aBegan;\nuniform float uClock;\n${shader.vertexShader}`.replace(
          '#include <color_vertex>',
          `#include <color_vertex>\n\tvColor.rgb *= smoothstep( 0.0, ${COMES_UP_S.toFixed(1)}, uClock - aBegan );`,
        )
      },
      customProgramCacheKey: () => 'dwarf-spheroidal-stars',
    })
    return { clock, touched, patch }
  }, [])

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

    const dt = Math.min(delta, 0.1)
    clock.value += dt
    if (!pointsRef.current) return
    const { geometry, material } = pointsRef.current
    const stars = starsAt(level), were = starsAt(first)
    if (stars !== shown.current) {
      for (let i = shown.current; i < stars; i++) began[i] = i < were ? -COMES_UP_S : clock.value + Math.random() * START_WITHIN_S
      shown.current = stars
      geometry.setDrawRange(0, stars)
      geometry.attributes.aBegan.needsUpdate = true
    }
    touched.value.lerpVectors(TOUCHED.sparse, TOUCHED.rich, richness(level) / richness(20))
    const light = 0.82 + 0.14 * richness(level)
    material.opacity = level > first ? THREE.MathUtils.damp(material.opacity, light, 1.5, dt) : light
  })

  return (
    <group ref={groupRef} name={BODY_NAME} position={center}>
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[table.pos, 3]} />
          <bufferAttribute attach="attributes-color" args={[table.col, 3]} />
          <bufferAttribute attach="attributes-aBegan" args={[began, 1]} />
        </bufferGeometry>
        <pointsMaterial
          size={DSPH_STAR_SIZE}
          sizeAttenuation
          map={texture}
          vertexColors
          transparent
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
