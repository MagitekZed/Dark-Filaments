import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { KinematicsTracer } from './StellarKinematics'
import { DSPH_RADIUS, dwarfStars } from './dwarfStars'
import { MIN_VISIBLE } from './DwarfSpheroidalCloud'
import { Swell } from './Swell'
import { leanAlong } from './dwarf/lean'

// Velocity Dispersion — the T3 completionist (max-5) visual.
//
// Real astronomy: the statistical spread of line-of-sight stellar velocities in
// a bound system. For a virialized system σ² ∝ M/R, so the measured σ infers the
// total dynamical mass. In dwarf spheroidals the observed σ (~10 km/s) is FAR
// higher than the visible stars could produce — the smoking gun for dark matter.
// And the motion is ISOTROPIC: the stars move every which way (pressure support),
// not in coherent rotation.
//
// Visual: faint motion vectors on the cloud's brightest stars (mount it inside
// DwarfSpheroidalCloud, whose stars they are), pointing in RANDOM
// (seeded, isotropic) directions — deliberately the opposite of T2's coherent
// Moving Group. Cool violet to read as a dark-matter inference rather than a
// luminous feature. Each of the 5 completionist levels lets another batch grow out of
// their stars and lengthens the vectors (a higher inferred σ).

interface VelocityDispersionProps {
  /** Completionist level, 1..5. */
  level: number
  /** The level when the scene opened: its vectors are simply there. */
  first: number
}

const PER_LEVEL = 5
const MAX_VECTORS = PER_LEVEL * 5 // 25 at level 5
const DISPERSION_COLOR = new THREE.Color(0.62, 0.55, 0.92)

function hash01(x: number): number {
  const y = Math.sin(x) * 43758.5453
  return y - Math.floor(y)
}

/** The brightest of the stars that are always shown, brightest first. */
function markedStars(): THREE.Vector3[] {
  const { pos, col } = dwarfStars(MIN_VISIBLE, DSPH_RADIUS)
  const light = (i: number) => col[i * 3] + col[i * 3 + 1] + col[i * 3 + 2]
  return Array.from({ length: MIN_VISIBLE }, (_, i) => i)
    .sort((a, b) => light(b) - light(a))
    .slice(0, MAX_VECTORS)
    .map((i) => new THREE.Vector3().fromArray(pos, i * 3))
}

export function VelocityDispersion({ level, first }: VelocityDispersionProps) {
  const count = Math.min(MAX_VECTORS, level * PER_LEVEL)
  // Higher level → longer vectors (a higher inferred dispersion).
  const lengthScale = 2.4 + Math.min(5, level) * 0.32

  const stars = useMemo(() => markedStars(), [])
  const vectors = useMemo(() => {
    const list: {
      pos: THREE.Vector3
      dir: [number, number, number]
      length: number
    }[] = []
    for (let i = 0; i < count; i++) {
      // Isotropic random direction (the dispersion — no shared sense of motion).
      const dx = hash01(i * 2.7 + 9.3) * 2 - 1
      const dy = hash01(i * 4.4 + 6.6) * 2 - 1
      const dz = hash01(i * 6.2 + 3.7) * 2 - 1
      const dlen = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1
      const dir: [number, number, number] = [dx / dlen, dy / dlen, dz / dlen]
      // Per-star length variance (a spread of speeds).
      const length = lengthScale * (0.7 + hash01(i * 8.1 + 0.5) * 0.6)
      list.push({ pos: stars[i], dir, length })
    }
    return list
  }, [count, stars, lengthScale])

  // When the stars lean toward a tap, each vector stays on its own.
  const camera = useThree((s) => s.camera)
  const groups = useRef<(THREE.Group | null)[]>([])
  useFrame(() => groups.current.forEach((g, i) => g && leanAlong(g, stars[i], camera.position)))

  return (
    <>
      {vectors.map((v, i) => (
        <group key={i} ref={(g) => void (groups.current[i] = g)} position={v.pos}>
          <Swell size={v.length} fresh={i >= first * PER_LEVEL}>
            <KinematicsTracer
              direction={v.dir}
              length={v.length}
              radius={0.11}
              color={DISPERSION_COLOR}
            />
          </Swell>
        </group>
      ))}
    </>
  )
}
