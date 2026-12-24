import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useStore } from '../../store'
import { sparkTexture } from './discTexture'
import { companionStars, type CompanionSpec } from './dwarfStars'

// Companion Dwarf — a resolvable neighbouring dwarf spheroidal in the halo (T3
// one-shots Sculptor Dwarf + Draco Dwarf).
//
// Real astronomy: the classical Milky Way dSph satellites. Sculptor (~86 kpc,
// M/L ~10) is resolvable into individual stars — the first time we look at
// another galaxy and see the people in it. Draco (~80 kpc) is among the most
// dark-matter-dominated objects known (M/L up to ~440): only a sparse scatter of
// stars marks a deep, mostly-invisible mass. So `darkDominated` Draco gets FEWER
// visible stars for its extent — the visible part is the small part. Its dark
// halo is implied by a faint lensing ring the scene mounts alongside (SD-2), not
// by adding light here.
//
// Visual: a small, diffuse, warm old-star spheroid at an offset position, with a
// fresh-start fade-in. Distinct from the main body only by being smaller and
// farther.

interface CompanionDwarfProps {
  /** Which dwarf: its place and stars are in dwarfStars.ts. */
  dwarf: CompanionSpec
  /** True on the purchase frame — fades the dwarf in. */
  freshStart?: boolean
}

const FADE_IN_SECONDS = 6

export function CompanionDwarf({ dwarf, freshStart = false }: CompanionDwarfProps) {
  const texture = useMemo(() => sparkTexture(), [])
  const matRef = useRef<THREE.PointsMaterial>(null)
  // Behind the open upgrade sheet it waits: arriving there it would go unseen.
  const covered = useStore((s) => s.sheetOpen)
  const elapsed = useRef(0)
  const { pos: positions, col: colors } = useMemo(() => companionStars(dwarf), [dwarf])

  useFrame((_, delta) => {
    if (!matRef.current) return
    if (!freshStart) {
      matRef.current.opacity = 0.9
      return
    }
    if (!covered) elapsed.current += delta
    const t = Math.min(1, elapsed.current / FADE_IN_SECONDS)
    matRef.current.opacity = 0.9 * (t * t * (3 - 2 * t))
  })

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        ref={matRef}
        size={0.7}
        sizeAttenuation
        map={texture}
        vertexColors
        transparent
        opacity={freshStart ? 0 : 0.9}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        alphaTest={0.01}
        toneMapped={false}
      />
    </points>
  )
}
