import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { diffractionTexture } from './discTexture'
import { patches, swelling } from './dwarf/answering'
import { leaningPoints } from './dwarf/lean'
import { countForLevel, lightCurve, MAX_PULSATORS } from './dwarf/pulsators'
import { ANSWERS, PULSATORS, SHOWN } from './dwarf/touches'

// RR Lyrae — the T3 click upgrade visual.
//
// Real astronomy: RR Lyrae are old (>10 Gyr), metal-poor, horizontal-branch
// pulsating variables with periods of ~0.2–1.0 days. They sit on the
// instability strip — bluer and brighter than the bulk old population — and
// their light curves rise FAST and fall SLOW (the classic RRab sawtooth). Their
// well-defined luminosity makes them standard candles: each pulse is a
// measurement. That rhymes with the click — the click rhythm and the star's
// pulsation are the same act of measuring.
//
// Visual: a sparse set of pale blue-white variables embedded in the dwarf
// spheroidal, each pulsing on its own short period (the real ~0.5-day cycle
// sped up so it reads). More of them resolve as the upgrade stacks, each coming up out
// of the dark. They use a diffraction sparkle (cross spikes) to stand apart from the soft
// cloud points as distinct, measured beacons.
//
// One that is touched pulses at once, higher than it would by itself, and falls back
// into its own rhythm as slowly as ever.

interface RRLyraePulsatorsProps {
  /** RR Lyrae upgrade level (1..99). More levels → more pulsators visible. */
  level: number
  /** The level when the scene opened: its pulsators are simply there. */
  first: number
}

const COMES_UP_S = 2.5
/** Brightness at the top of a touched star's pulse, and how much larger it is drawn. */
const TOUCHED = 3, TOUCHED_SIZE = 0.85
/** As many as may be at the top at once: more of them share it. */
const TOUCHED_MOST = 1.5

export function RRLyraePulsators({ level, first }: RRLyraePulsatorsProps) {
  const texture = useMemo(() => diffractionTexture(), [])
  const geomRef = useRef<THREE.BufferGeometry>(null)

  const count = countForLevel(level)

  const patch = useMemo(() => patches(swelling, leaningPoints({ value: new THREE.Vector2() })), [])

  const positions = useMemo(() => new Float32Array(PULSATORS.flatMap((p) => p.pos)), [])
  const colors = useMemo(() => new Float32Array(MAX_PULSATORS * 3), [])
  const sizes = useMemo(() => new Float32Array(MAX_PULSATORS).fill(1), [])
  /** 0..1, how far each has come up. */
  const lit = useRef<number[]>(PULSATORS.map((_, i) => (i < countForLevel(first) ? 1 : 0))).current
  const timeRef = useRef(0)
  useEffect(() => () => void SHOWN.pulsators.fill(0), [])

  useFrame((_, delta) => {
    timeRef.current += delta
    const t = timeRef.current
    const share = Math.min(1, TOUCHED_MOST / Math.max(1e-3, ANSWERS.pulsators.reduce((sum, p) => sum + p.value, 0)))
    for (let i = 0; i < count; i++) {
      const p = PULSATORS[i], touched = ANSWERS.pulsators[i].value * share
      const phase = ((t / p.period) + p.phase) % 1
      lit[i] = Math.min(1, lit[i] + Math.min(delta, 0.1) / COMES_UP_S)
      const own = p.baseB * lightCurve(phase), there = THREE.MathUtils.smoothstep(lit[i], 0, 1)
      const b = (own + (TOUCHED - own) * touched) * there
      for (let c = 0; c < 3; c++) colors[i * 3 + c] = p.base[c] * b
      sizes[i] = 1 + TOUCHED_SIZE * touched
      SHOWN.pulsators[i] = there
    }
    const { color, aSwell } = geomRef.current?.attributes ?? {}
    if (color) color.needsUpdate = aSwell.needsUpdate = true
  })

  return (
    <points>
      <bufferGeometry ref={geomRef}>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        <bufferAttribute attach="attributes-aSwell" args={[sizes, 1]} />
      </bufferGeometry>
      <pointsMaterial
        size={2.2}
        sizeAttenuation
        map={texture}
        alphaMap={texture}
        vertexColors
        transparent
        opacity={0.95}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
        {...patch}
      />
    </points>
  )
}
