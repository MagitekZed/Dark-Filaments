import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useStore } from '../../store'
import { sparkTexture } from './discTexture'
import { streamStars, type StreamSpec } from './dwarfStars'

// Stellar Stream — a cold tidal stellar stream in the halo (T3 one-shots Orphan
// Stream + Sagittarius Stream).
//
// Real astronomy: when a dwarf galaxy or globular cluster orbits a larger host,
// tides strip its stars into a long, thin, kinematically cold ribbon tracing the
// progenitor's orbit. The Orphan Stream (~150 kpc long, ~2° wide) was named for
// having no obvious progenitor — a galaxy that died and left a shape. The
// Sagittarius Stream is the grandest: the ongoing disruption of the Sgr dwarf
// wraps the galaxy more than 360°, leading and trailing arms across the sky.
//
// Visual: stars laid along an arc of an orbit around the cloud center, with a
// little transverse scatter (the stream's width) and a density bias toward one
// end (the surviving progenitor). Pale and cool — a population torn from
// elsewhere, distinct from the warm resident swarm. On fresh purchase the stream
// fades in (freshStart) rather than popping into existence.

interface StellarStreamProps {
  /** Which stream: its place and stars are in dwarfStars.ts. */
  stream: StreamSpec
  /** True on the purchase frame — fades the stream in from nothing. */
  freshStart?: boolean
}

const FADE_IN_SECONDS = 7

export function StellarStream({ stream, freshStart = false }: StellarStreamProps) {
  const texture = useMemo(() => sparkTexture(), [])
  const matRef = useRef<THREE.PointsMaterial>(null)
  // Behind the open upgrade sheet it waits: arriving there it would go unseen.
  const covered = useStore((s) => s.sheetOpen)
  const elapsed = useRef(0)
  const { pos: positions, col: colors } = useMemo(() => streamStars(stream), [stream])

  // Fade in on fresh purchase; restored streams start at full opacity.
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
        size={0.6}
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
