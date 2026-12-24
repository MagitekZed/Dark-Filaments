import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { STREAK_FRAG, STREAK_MATERIAL, STREAK_VERT, starLight } from './streak'
import { lit, stepLit } from '../feedback/touch'
import { useGlide } from '../hooks/useGlide'
import { prefersReducedMotion } from '../stage/reducedMotion'

// The way one star of T2 moves, in its own light. Mount it inside the star's group, at whose
// middle the star is. Which way each goes and how far it is drawn out: motionOf() in neighbours.ts.

interface MotionStreakProps {
  /** Where the star is headed. The streak lies the other way. */
  way: readonly [number, number, number]
  /** From the middle of the star, in world units. */
  length: number
  starRadius: number
  temperature: number
  /** False for one that was there when the scene opened. */
  fresh: boolean
}

const VERTEX = /* glsl */ `
${STREAK_VERT}
uniform vec3 uEnd;
uniform float uWide;
void main() { streak(modelViewMatrix[3].xyz, (modelViewMatrix * vec4(uEnd, 1.0)).xyz, uWide * length(modelViewMatrix[0].xyz), 0.004); }
`
const FRAGMENT = /* glsl */ `
${STREAK_FRAG}
uniform vec3 uColor;
uniform float uLight;
void main() { gl_FragColor = vec4(uColor * uLight * streakLight(), 1.0); }
`

const LIGHT = 0.8
/** Every time it grows it first lights up and reaches farther than it will stay, or one
 *  level among many would not be seen to arrive: how much of either, and for how long. */
const LIGHTS_UP = 1.3, REACHES = 0.4, FOR_S = 0.6
/** Share of the rest of a turn to a new way done in a second, more or less. */
const TURNS = 1.6

export function MotionStreak({ way, length, starRadius, temperature, fresh }: MotionStreakProps) {
  const material = useRef<THREE.ShaderMaterial>(null)
  const glide = useGlide(length, fresh)
  const now = useRef({ to: fresh ? 0 : length, light: lit(), way: new THREE.Vector3(...way) }).current, headed = useMemo(() => new THREE.Vector3(...way), [way])
  const uniforms = useMemo(() => ({
    uEnd: { value: new THREE.Vector3() },
    uWide: { value: 0.035 + 0.11 * starRadius },
    uColor: { value: starLight(temperature) },
    uLight: { value: 0 },
  }), [starRadius, temperature])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1), long = glide(delta), still = prefersReducedMotion()
    if (length > now.to) now.light.held = FOR_S
    now.to = length
    stepLit(now.light, dt, 0.9, 4)
    now.way.lerp(headed, still ? 1 : 1 - Math.exp(-dt * TURNS)).normalize()
    if (!material.current) return
    const { uEnd, uLight } = material.current.uniforms
    uEnd.value.copy(now.way).multiplyScalar(still ? -length : -long * (1 + REACHES * now.light.value))
    uLight.value = LIGHT * (1 + LIGHTS_UP * now.light.value) * (still ? long / length : 1)
  })

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[1, 1, 1, 16]} />
      <shaderMaterial ref={material} vertexShader={VERTEX} fragmentShader={FRAGMENT} uniforms={uniforms} {...STREAK_MATERIAL} />
    </mesh>
  )
}
