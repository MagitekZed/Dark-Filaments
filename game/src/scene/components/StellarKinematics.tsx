import { useMemo } from 'react'
import * as THREE from 'three'

// Stellar Kinematics — quiet/ambient diagnostic upgrade visual.
//
// Real astronomy: every star has its own proper motion (apparent motion
// across the sky) + radial velocity (motion toward/away from us). You
// can't see this with your eye — only measure it. The Gaia mission has
// done this for >1 billion stars; visualizations typically show faint
// arrows from each star pointing in the direction of motion.
//
// Implementation note: each FieldStarSystem mounts a KinematicsTracer
// directly inside its bobbing group, so the tracer stays attached to
// the star core through the slow per-system bobbing. The tracer's
// `startOffset` is set from the host star's radius so the visible
// fade emerges from the photosphere rather than the geometric center.
//
// Level → look uses an sqrt curve where L25 = 1.0× (the calibration
// baseline; most players never push much past this) and L99 ≈ 2× L25.
// Below L25 it starts from half, so that the first level can be seen.

/** Stable unit vector from an integer seed. y-component damped so
    motion sits mostly in the galactic plane. */
export function hashKinematicsDirection(seed: number): [number, number, number] {
  const h = (n: number) => {
    const x = Math.sin(seed * 1234.5 + n * 789.1) * 43758.5
    return (x - Math.floor(x)) * 2 - 1
  }
  const x = h(1)
  const y = h(2) * 0.4
  const z = h(3)
  const len = Math.sqrt(x * x + y * y + z * z) || 1
  return [x / len, y / len, z / len]
}

/** Length + radius for a kinematics tracer at a given upgrade level.
    L25 is the calibrated baseline; L99 lands at roughly 2× this. */
export function kinematicsForLevel(level: number): { length: number; radius: number } {
  if (level <= 0) return { length: 0, radius: 0 }
  const root = Math.sqrt(level / 25)
  const scale = level < 25 ? 0.5 + 0.5 * root : root  // L1=0.6, L10≈0.82, L25=1.0, L50≈1.41, L99≈1.99
  return {
    length: 5.0 * scale,    // L1=3.0, L10≈4.08, L25=5.0, L50≈7.07, L99≈9.95
    radius: 0.088 * scale,
  }
}

interface KinematicsTracerProps {
  /** Unit vector pointing in the tracer's direction. */
  direction: [number, number, number]
  /** Tracer length in world units. */
  length: number
  /** Base radius (cylinder narrows toward the tip). */
  radius: number
  /** How far along `direction` the tracer base sits. Pass the host
   *  star's radius so the tracer emerges from the photosphere rather
   *  than the geometric center. */
  startOffset?: number
  /** Color (used as the additive tint). */
  color?: THREE.Color
}

const DEFAULT_KINEMATICS_COLOR = new THREE.Color(0.55, 0.65, 0.85)

// Soft-fade vector marker. Cylinder geometry with a custom shader that
// drives alpha based on the local Y position so the tracer bright-glows
// at the base and softly disperses toward the tip, and on how squarely the
// surface faces the eye, so it fades toward its sides as well: a beam of
// light rather than a bar. Additive blending makes the fade read as light
// dissolving rather than a hard cutoff.
const TRACER_VERTEX = /* glsl */`
  uniform float uLength;
  varying float vT;
  varying float vFace;
  void main() {
    vT = (position.y / uLength) + 0.5;
    vec4 seen = modelViewMatrix * vec4(position, 1.0);
    vFace = abs(dot(normalize(normalMatrix * normal), normalize(seen.xyz)));
    gl_Position = projectionMatrix * seen;
  }
`
const TRACER_FRAGMENT = /* glsl */`
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uComesIn;
  varying float vT;
  varying float vFace;
  void main() {
    // Where the edge of a very thin beam crosses only part of a pixel, both values can
    // arrive far outside 0..1. The cube of one such would light up the whole picture.
    float face = clamp(vFace, 0.0, 1.0);
    float alpha = uIntensity * pow(clamp(1.0 - vT, 0.0, 1.0), 1.7) * smoothstep(0.0, uComesIn, vT) * face * face * face;
    gl_FragColor = vec4(uColor * alpha, alpha);
  }
`

/** A single kinematics tracer rendered at LOCAL ORIGIN. Mount it
    inside the parent star's group so it bobs along with the star. */
export function KinematicsTracer({
  direction,
  length,
  radius,
  startOffset = 0,
  color = DEFAULT_KINEMATICS_COLOR,
}: KinematicsTracerProps) {
  // The blunt end fades in over the beam's own width, tucked inside the star.
  const comesIn = 2 * radius
  const { midPos, quaternion } = useMemo(() => {
    const from = Math.max(0, startOffset - comesIn)
    const dir = new THREE.Vector3(direction[0], direction[1], direction[2]).normalize()
    const up = new THREE.Vector3(0, 1, 0)
    const q = new THREE.Quaternion().setFromUnitVectors(up, dir)
    const mid: [number, number, number] = [
      dir.x * (from + length / 2),
      dir.y * (from + length / 2),
      dir.z * (from + length / 2),
    ]
    return { midPos: mid, quaternion: q }
  }, [direction, length, startOffset, comesIn])

  const uniforms = useMemo(() => ({
    uColor:     { value: color },
    uLength:    { value: length },
    uIntensity: { value: 0.85 },
    uComesIn:   { value: comesIn / length },
  }), [color, length, comesIn])

  if (length <= 0 || radius <= 0) return null

  return (
    <mesh position={midPos} quaternion={quaternion}>
      <cylinderGeometry args={[radius * 0.18, radius, length, 18]} />
      <shaderMaterial
        vertexShader={TRACER_VERTEX}
        fragmentShader={TRACER_FRAGMENT}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  )
}
