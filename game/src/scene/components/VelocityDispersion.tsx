import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { STREAK_FRAG, STREAK_MATERIAL, STREAK_VERT } from './streak'
import { DSPH_RADIUS, dwarfStars } from './dwarfStars'
import { MIN_VISIBLE } from './DwarfSpheroidalCloud'
import { LEANING, LEANS_NOW } from './dwarf/lean'
import { gaussian, seeded } from './seeded'
import { useGlide } from '../hooks/useGlide'
import { prefersReducedMotion } from '../stage/reducedMotion'

// Velocity Dispersion — the T3 completionist (max-5) visual.
//
// Real astronomy: the statistical spread of line-of-sight stellar velocities in
// a bound system. For a virialized system σ² ∝ M/R, so the measured σ infers the
// total dynamical mass. In dwarf spheroidals the observed σ (~10 km/s) is FAR
// higher than the visible stars could produce — the smoking gun for dark matter.
// And the motion is ISOTROPIC: the stars move every which way (pressure support),
// not in coherent rotation.
//
// Visual: the cloud's brightest stars (mount it inside DwarfSpheroidalCloud, whose stars
// they are) are drawn out a short way in their own light (streak.ts), each its own way: the
// opposite of T2's Moving Group. A star's speed along any direction is spread like a bell
// curve, so some are long and many are short. Each of the 5 levels lets another batch come
// out of their stars, one after the other, and draws all of them out a little farther (a
// higher inferred σ).

interface VelocityDispersionProps {
  /** Completionist level, 1..5. */
  level: number
  /** The level when the scene opened: its streaks are simply there. */
  first: number
}

const PER_LEVEL = 14, LEVELS = 5, STARS = PER_LEVEL * LEVELS
const CROWDED = 6

const VERTEX = /* glsl */ `
${LEANING}
${STREAK_VERT}
attribute vec3 aStar, aWay, aLight;
attribute float aNth;
uniform float uLevel, uStill;
varying vec3 vLight;
void main() {
  // How far this one has come out. With less movement it lights up where it will be.
  float out_ = smoothstep(0.0, 3.0, uLevel * ${PER_LEVEL.toFixed(1)} - aNth);
  vec3 star = (modelViewMatrix * vec4(aStar, 1.0)).xyz;
  vec3 end = (modelViewMatrix * vec4(aStar - aWay * mix(out_, 1.0, uStill) * (0.8 + 0.05 * uLevel), 1.0)).xyz;
  // When the star leans toward a tap, its streak goes with it.
  vec3 lean = leaning(star, aStar).xyz;
  streak(star + lean, end + lean, 0.05, 0.0024);
  vLight = aLight * mix(1.0, out_, uStill);
  if (out_ <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
`
const FRAGMENT = /* glsl */ `
${STREAK_FRAG}
varying vec3 vLight;
void main() { gl_FragColor = vec4(vLight * streakLight(), 1.0); }
`

/** Picked by how many streaks of the first level can be made out, and how few lie end to end
 *  as one line, wherever the camera is on its circle. */
const SEED = 107

/** The brightest of the stars that are always shown, outside the crowded middle, where one
 *  streak among so many could not be made out. In no order, so that every level has some
 *  everywhere. */
function movingStars(): THREE.InstancedBufferGeometry {
  const { pos, col } = dwarfStars(MIN_VISIBLE, DSPH_RADIUS), rand = seeded(SEED)
  const light = (i: number) => Math.max(col[i * 3], col[i * 3 + 1], col[i * 3 + 2])
  const out = (i: number) => Math.hypot(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]) > CROWDED
  const stars = Array.from({ length: MIN_VISIBLE }, (_, i) => i).filter(out).sort((a, b) => light(b) - light(a)).slice(0, STARS)
    .map((i) => ({ i, turn: rand() })).sort((a, b) => a.turn - b.turn).map(({ i }) => i)
  const geometry = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(1, 1, 1, 8)
  geometry.setIndex(plane.index)
  geometry.setAttribute('position', plane.getAttribute('position'))
  const each = (name: string, size: number, values: number[]) => geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(values), size))
  each('aStar', 3, stars.flatMap((i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]))
  each('aWay', 3, stars.flatMap(() => {
    const way = new THREE.Vector3(gaussian(rand), gaussian(rand), gaussian(rand)).multiplyScalar(1.4)
    return way.clampLength(1.6, 3.2).toArray()
  }))
  each('aLight', 3, stars.flatMap((i) => {
    return [0, 1, 2].map((k) => (0.55 * col[i * 3 + k]) / light(i))
  }))
  each('aNth', 1, stars.map((_, n) => n))
  geometry.instanceCount = STARS
  return geometry
}

export function VelocityDispersion({ level, first }: VelocityDispersionProps) {
  const glide = useGlide(level, first < 1)
  const geometry = useMemo(() => movingStars(), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  const material = useMemo(() => ({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { ...LEANS_NOW, uLevel: { value: 0 }, uStill: { value: 0 } },
    ...STREAK_MATERIAL,
  }), [])

  useFrame((_, delta) => {
    material.uniforms.uLevel.value = glide(delta)
    material.uniforms.uStill.value = prefersReducedMotion() ? 1 : 0
  })

  return (
    <mesh geometry={geometry} frustumCulled={false}>
      <shaderMaterial args={[material]} />
    </mesh>
  )
}
