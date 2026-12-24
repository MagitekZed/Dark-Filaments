import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { sparkTexture } from './discTexture'
import { BROWN_DWARFS } from './neighbours'
import { ANSWERS } from './neighbourhood/answers'
import { FIRST_DWARF_LIGHT } from './neighbourhood/things'

interface BrownDwarfsProps {
  /** Number of brown dwarfs visible. Max 5 — clamped automatically. */
  level: number
  /** How many were there when the scene opened. The others come out of the dark. */
  first: number
}

// Brown dwarfs — substellar objects between 13 and 80 Jupiter masses,
// too small to ignite hydrogen fusion. They emit only faint infrared
// from slow gravitational contraction; in real astronomy they're
// "the mass that never lit." Gravitationally significant, visually
// almost invisible.
//
// Each level reveals one dwarf at a fixed position (neighbours.ts). They render as
// dim red points via sparkTexture — no bloom, no halo, no prominence
// arcs. (SD-2 hint: "inferred, not rendered.")

const MAX_DWARFS = BROWN_DWARFS.length
const POSITIONS = new Float32Array(BROWN_DWARFS.flat())
const COMES_OUT_S = 3

// Deep IR-red palette. Slightly varied per-dwarf so they don't all
// look identical.
const DWARF_COLORS: [number, number, number][] = [
  [0.78, 0.24, 0.12],   // deep red
  [0.85, 0.28, 0.14],   // brighter red
  [0.72, 0.20, 0.10],   // dim red
  [0.80, 0.32, 0.18],   // warm red-brown
  [0.75, 0.22, 0.11],   // dim red
]

/** What a tap adds. They never burn hydrogen, yet now and then they do flare: this one
 *  glows up like an ember that is blown on. */
const EMBER = [2.0, 0.85, 0.22]

export function BrownDwarfs({ level, first }: BrownDwarfsProps) {
  const texture = useMemo(() => sparkTexture(), [])
  const lit = useRef<number[]>(DWARF_COLORS.map((_, i) => (i < first ? 1 : 0))).current
  const colors = useMemo(() => new Float32Array(MAX_DWARFS * 3), [])
  const attribute = useRef<THREE.BufferAttribute>(null)

  useFrame((_, delta) => {
    if (!attribute.current) return
    DWARF_COLORS.forEach((color, i) => {
      if (i < level) lit[i] = Math.min(1, lit[i] + Math.min(delta, 0.1) / COMES_OUT_S)
      const light = THREE.MathUtils.smoothstep(lit[i], 0, 1)
      const flare = ANSWERS.lights[FIRST_DWARF_LIGHT + i].value
      color.forEach((c, k) => { colors[i * 3 + k] = (c + EMBER[k] * flare) * light })
    })
    attribute.current.needsUpdate = true
  })

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[POSITIONS, 3]} />
        <bufferAttribute ref={attribute} attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={1.8}
        sizeAttenuation
        map={texture}
        vertexColors
        transparent
        opacity={0.85}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
        alphaTest={0.01}
      />
    </points>
  )
}
