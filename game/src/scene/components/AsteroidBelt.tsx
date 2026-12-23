import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { gaussian, seeded } from './seeded'
import { FRAME, solarNow } from './solar/solarNow'
import { LIGHT_GLSL, POINT_GLSL } from './solar/solarShaders'
import type { SolarProgress } from './solar/progress'

interface AsteroidBeltProps {
  /** Inner radius of the belt. */
  innerRadius: number
  /** Outer radius of the belt. */
  outerRadius: number
  /** The most rocks it ever shows. */
  count: number
  /** How many of them are there now. */
  shown: (now: SolarProgress) => number
  /** 0..1, whether more of them are coming in. */
  arriving: (now: SolarProgress) => number
  /** How far a typical orbit is tilted out of the plane, in radians. */
  tilt: number
  /** Orbital period at the middle of the belt, in seconds. */
  midOrbitPeriod: number
  colors?: string[]
  particleSize: number
}

// Asteroid belt — a thin ring of small rocky particles between Mars and
// Jupiter. Each asteroid has its own radius, angular position, and Keplerian
// angular velocity (ω ∝ r^-1.5), so inner asteroids lap outer ones over
// the course of a session. They tumble, so each brightens and dims in its own
// time, and they shine only by the sunlight that reaches them.
//
// Uses normal alpha blending (not additive) so the rocks read as solid
// colored dots rather than glowing motes — distinct from every other
// particle population in the scene which uses additive blending.

const ASTEROID_COLORS = [
  '#a89078',
  '#b89c80',
  '#8a7460',
  '#9c8470',
  '#c0a888',
  '#7e6852',
  '#a88c70',
  '#b09078',
]

const VERT = /* glsl */`
  attribute vec2 aTilt;  // how far its orbit is tilted, and which way
  attribute vec3 aColor;
  attribute vec2 aLook;  // size, and a random number
  uniform float uTime, uSize, uArriving;
  varying vec4 vColor;
  ${LIGHT_GLSL}
  ${POINT_GLSL}
  void main() {
    // position: radius, angle at the start, angular speed
    float r = position.x, a = position.y + position.z * uTime;
    vec4 seen = modelViewMatrix * vec4(cos(a) * r, sin(a + aTilt.y) * aTilt.x * r, sin(a) * r, 1.0);
    gl_Position = projectionMatrix * seen;
    float left = speck(uSize * aLook.x, seen);
    float tumble = sin(uTime * (0.5 + 2.2 * aLook.y) + aLook.y * 40.0);
    // The newest catch the light as they come in.
    float fresh = uArriving * smoothstep(0.35, 0.0, abs(fract(aLook.y * 7.0 + uTime * 0.3) - 0.5));
    // Seen from the side the sun lights, or from behind.
    vec3 toSun = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz - seen.xyz;
    float day = 0.5 - 0.5 * dot(normalize(toSun), normalize(seen.xyz));
    // Sunlight thins with distance.
    float bright = (1.9 + 0.9 * tumble * tumble * tumble) * mix(0.4, 1.0, day) * mix(1.0, 0.5, smoothstep(9.5, 14.5, r)) * (1.0 + 2.4 * fresh) * (1.0 + 2.5 * lightFront(r));
    vColor = vec4(aColor * sunlight(r) * bright, left);
  }
`

const FRAG = /* glsl */`
  varying vec4 vColor;
  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float k = 1.0 - smoothstep(0.25, 1.0, length(p));
    gl_FragColor = vec4(vColor.rgb, vColor.a * k);
  }
`

export function AsteroidBelt({
  innerRadius,
  outerRadius,
  count,
  shown,
  arriving,
  tilt,
  midOrbitPeriod,
  colors = ASTEROID_COLORS,
  particleSize,
}: AsteroidBeltProps) {
  const geomRef = useRef<THREE.BufferGeometry>(null)

  const { orbit, tilts, color, look } = useMemo(() => {
    const random = seeded(1006 + Math.round(innerRadius * 100))
    const orbit = new Float32Array(count * 3)
    const tilts = new Float32Array(count * 2)
    const color = new Float32Array(count * 3)
    const look = new Float32Array(count * 2)
    const palette = colors.map(c => new THREE.Color(c))
    const midR = (innerRadius + outerRadius) * 0.5
    const omegaMid = (Math.PI * 2) / midOrbitPeriod

    for (let i = 0; i < count; i++) {
      // bias slightly toward the middle of the belt — real belts are densest there
      const u = random() * 2 - 1
      const t = Math.sign(u) * Math.pow(Math.abs(u), 1.6) * 0.5 + 0.5
      const r = innerRadius + t * (outerRadius - innerRadius)
      // Keplerian — inner ones whip around faster than outer ones
      orbit.set([r, random() * Math.PI * 2, omegaMid * Math.pow(midR / r, 1.5)], i * 3)
      tilts.set([Math.abs(gaussian(random)) * tilt, random() * Math.PI * 2], i * 2)
      const c = palette[Math.floor(random() * palette.length)]
      const b = 0.75 + random() * 0.35 // per-asteroid brightness variation
      color.set([c.r * b, c.g * b, c.b * b], i * 3)
      // Many small, a few large
      look.set([0.8 + 1.5 * Math.pow(random(), 9), random()], i * 2)
    }
    return { orbit, tilts, color, look }
  }, [innerRadius, outerRadius, count, tilt, midOrbitPeriod, colors])

  const { glints, material } = useMemo(() => {
    const glints = { value: 0 }
    const material: THREE.ShaderMaterialParameters = {
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: { ...FRAME, uSize: { value: particleSize }, uArriving: glints },
      transparent: true,
      depthWrite: false,
    }
    return { glints, material }
  }, [particleSize])

  useFrame(({ clock, gl }) => {
    const now = solarNow(clock, gl)
    geomRef.current?.setDrawRange(0, now ? Math.min(count, Math.round(shown(now))) : 0)
    glints.value = now ? arriving(now) : 0
  })

  return (
    <points frustumCulled={false}>
      <bufferGeometry ref={geomRef}>
        <bufferAttribute attach="attributes-position" args={[orbit, 3]} />
        <bufferAttribute attach="attributes-aTilt" args={[tilts, 2]} />
        <bufferAttribute attach="attributes-aColor" args={[color, 3]} />
        <bufferAttribute attach="attributes-aLook" args={[look, 2]} />
      </bufferGeometry>
      <shaderMaterial args={[material]} />
    </points>
  )
}
