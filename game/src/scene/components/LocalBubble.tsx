import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGlide } from '../hooks/useGlide'
import { prefersReducedMotion } from '../stage/reducedMotion'
import { ANSWERS, WALL_TOUCHES, WAVE_SECONDS, WAVES } from './neighbourhood/answers'

interface LocalBubbleProps {
  /** Current Local Bubble upgrade level, 0..99. */
  level: number
  /** World-space center. Anchored to the player star position. */
  center: [number, number, number]
  /** False when it was there when the scene opened. Otherwise it opens around the sun,
   *  as supernovae once pushed the real one open. */
  fresh: boolean
}

const OPENS_IN_S = 4
/** Name of the wall, whose scale is how far out it is. */
export const LOCAL_BUBBLE_NAME = 'local-bubble'
/** Places lit where they were touched, then waves. */
const RINGS = WALL_TOUCHES + WAVES

// Local Bubble — the ~300 ly cavity our solar system actually lives
// inside, carved by nearby supernovae over the last 10–20 Myr. It's
// filled with hot (~10⁶ K) low-density ionised hydrogen that emits soft
// X-rays detectable against the rest of the local ISM (Bowyer 1968,
// ROSAT and DXL all-sky surveys).
//
// Rendered as a soft fresnel-edge sphere: transparent through the
// middle, glowing X-ray-cyan at the silhouette where the sight line is
// tangent to the cavity wall. Additive blending makes the rim read as
// emission rather than a solid surface. The bubble is centered on the
// player star and grows with upgrade level, around the stars closest to
// the sun, mirroring the real-world geometry where the Local Bubble
// contains many nearby stars beyond the Sun.

const BUBBLE_VERTEX = /* glsl */`
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`

const BUBBLE_FRAGMENT = /* glsl */`
  uniform vec3 uColorRim;
  uniform vec3 uColorCore;
  uniform float uIntensity;
  uniform vec4 uRings[${RINGS}]; // which way out from the middle it started, and its light
  uniform float uReached[${RINGS}]; // radians from there that it has got
  uniform bool uRinging;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    // Fresnel — strong at silhouette (rim), weak facing the camera.
    float facing = max(0.0, dot(vNormal, viewDir));
    float fresnel = max(0.0, 1.0 - facing);
    // The wall is gas: it thins out at the very edge instead of ending there.
    float thins = smoothstep(0.0, 0.25, facing);
    float rim = 1.2 * pow(fresnel, 1.6) * thins;
    // A faint core haze so the bubble isn't just an edge halo — gives
    // the interior a sense of being a hot, dim volume rather than
    // empty space.
    float core = 0.18 * (1.0 - min(rim, 1.0)) * thins;
    vec3 col = uColorRim * rim * uIntensity + uColorCore * core * uIntensity;
    if (uRinging) {
      float ring = 0.0;
      vec3 way = normalize(vNormal);
      for (int i = 0; i < ${RINGS}; i++) {
        if (uRings[i].w <= 0.0) continue;
        float off = (acos(clamp(dot(way, uRings[i].xyz), -1.0, 1.0)) - uReached[i]) / (i < ${WALL_TOUCHES} ? 0.3 : 0.12);
        ring += uRings[i].w * exp(-off * off);
      }
      col += vec3(0.42, 0.72, 1.3) * min(ring, 1.3) * (0.14 + 0.95 * rim);
    }
    float alpha = rim * uIntensity + core * 0.5;
    gl_FragColor = vec4(col, alpha);
  }
`

/** World-space radius + rim-glow intensity at a given upgrade level. Even the first
    level encloses the whole solar system and the partner star, as the real bubble
    does; L25 is the calibrated baseline. It never grows past what a phone can show:
    only the rim is bright, so a bubble larger than the picture is no bubble at all.
    Stylized down from the real Local Bubble's ~300 ly, which at this scale would be
    larger than the visible field. */
export function localBubbleVisuals(level: number): { radius: number; intensity: number } {
  if (level <= 0) return { radius: 0, intensity: 0 }
  const early = Math.min(1, level / 25)
  const radius = level <= 25 ? 5 + 2.6 * early : 7.6 + (level - 25) / 74
  const intensity = level <= 25 ? 0.2 + 0.15 * Math.sqrt(early) : Math.min(0.55, 0.35 * Math.sqrt(level / 25))
  return { radius, intensity }
}

/** The places that taps touched, and the waves that run around the wall from them: gas swept
 *  up by a blast wave still carries one. Returns whether there are any. */
function ring(rings: THREE.Vector4[], reached: number[]): boolean {
  const { wall, waves } = ANSWERS, still = prefersReducedMotion()
  wall.forEach(({ at, value }, i) => rings[i].set(at.x, at.y, at.z, value > 0.005 ? 0.9 * value : 0))
  waves.forEach(({ at, age }, i) => {
    const k = Math.min(1, age / WAVE_SECONDS)
    rings[WALL_TOUCHES + i].set(at.x, at.y, at.z, still ? 0 : 1 - k)
    reached[WALL_TOUCHES + i] = Math.PI * (1 - (1 - k) ** 1.6)
  })
  return rings.some((r) => r.w > 0)
}

export function LocalBubble({ level, center, fresh }: LocalBubbleProps) {
  const { radius, intensity } = localBubbleVisuals(level)
  const mesh = useRef<THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>>(null)
  const radiusNow = useGlide(radius, fresh, OPENS_IN_S)
  const intensityNow = useGlide(intensity, fresh, OPENS_IN_S)

  const uniforms = useMemo(() => ({
    uColorRim:  { value: new THREE.Color('#5a90d8') },  // soft X-ray cyan-blue
    uColorCore: { value: new THREE.Color('#284878') },  // dim violet-blue interior
    uIntensity: { value: 0 },
    uRings:     { value: Array.from({ length: RINGS }, () => new THREE.Vector4()) },
    uReached:   { value: new Array<number>(RINGS).fill(0) },
    uRinging:   { value: false },
  }), [])

  useFrame((_, delta) => {
    if (!mesh.current) return
    const now = radiusNow(delta)
    mesh.current.scale.setScalar(prefersReducedMotion() ? radius : Math.max(1e-3, now))
    const { uIntensity, uRings, uReached, uRinging } = mesh.current.material.uniforms
    uIntensity.value = intensityNow(delta)
    uRinging.value = ring(uRings.value, uReached.value)
  })

  if (level <= 0) return null

  return (
    <mesh ref={mesh} name={LOCAL_BUBBLE_NAME} position={center}>
      {/* Higher segment count keeps the silhouette smooth at the
          radii we use here. FrontSide only: rendering both sides
          stacks the rim term across the whole sphere and fills it
          in as a solid disc. */}
      <sphereGeometry args={[1, 64, 48]} />
      <shaderMaterial
        vertexShader={BUBBLE_VERTEX}
        fragmentShader={BUBBLE_FRAGMENT}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.FrontSide}
      />
    </mesh>
  )
}
