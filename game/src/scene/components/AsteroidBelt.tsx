import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { gaussian, seeded } from './seeded'
import { FRAME, solarNow } from './solar/solarNow'
import { LIGHT_GLSL, POINT_GLSL, SUN_FACE_GLSL } from './solar/solarShaders'
import type { SolarProgress } from './solar/progress'
import { FARTHEST_AT, KNOCKED_FOR, KNOCKS } from './solar/touches'

interface AsteroidBeltProps {
  /** Where the belt is densest, and how it thins out to both sides (one sigma). */
  radius: number
  spread: number
  /** The most rocks it ever shows. */
  count: number
  /** How many of them are there now. */
  shown: (now: SolarProgress) => number
  /** How many were there before the sweep of light that brings in the rest. Left out for
   *  a belt that has none. */
  settled?: (now: SolarProgress) => number
  /** How many times its own size the sun is drawn. */
  swell: THREE.IUniform<number>
  /** How far a typical orbit is tilted out of the plane, in radians. */
  tilt: number
  /** Orbital period at the middle of the belt. */
  seconds: number
  /** Where taps have knocked rocks loose (solar/touches.ts). */
  knocks: THREE.IUniform<THREE.Vector4[]>
  colors?: string[]
  particleSize: number
}

// Asteroid belt — a thin ring of small rocky particles between Mars and
// Jupiter. Each asteroid has its own radius, angular position, and Keplerian
// angular velocity (ω ∝ r^-1.5), so inner asteroids lap outer ones over
// the course of a session. They tumble, so each brightens and dims in its own
// time, and they shine only by the sunlight that reaches them. New ones come in with a
// sweep of light once around the sun, which lights up the whole belt before it settles.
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
  uniform float uTime, uSize, uSettled, uRadius, uGives;
  uniform vec4 uSweep;
  uniform vec4 uKnocks[${KNOCKS}];
  varying vec4 vColor;
  ${LIGHT_GLSL}
  ${POINT_GLSL}
  ${SUN_FACE_GLSL}
  void main() {
    // position: radius, angle at the start, angular speed
    float r = position.x, a = position.y + position.z * uTime;
    // Out of the way of a tap, tumbling and catching the light, and slowly back.
    float up = sin(a + aTilt.y) * aTilt.x * r, struck = 0.0;
    for (int i = 0; i < ${KNOCKS}; i++) {
      vec4 k = uKnocks[i];
      if (k.w <= 0.0) continue;
      vec2 off = vec2((mod(a - k.x + 9.42478, 6.28319) - 3.14159) * r, r - uRadius);
      float hit = k.w * exp(-dot(off, off) * 1.5), gone = k.z / ${FARTHEST_AT.toFixed(2)};
      float back = 1.0 - smoothstep(${(0.6 * KNOCKED_FOR).toFixed(2)}, ${KNOCKED_FOR.toFixed(2)}, k.z);
      float thrown = uGives * hit * gone * exp(1.0 - gone) * back * (0.5 + aLook.y);
      vec2 away = off / (length(off) + 0.12);
      a += away.x * thrown * 0.7 / r;
      r += away.y * thrown * 0.7;
      up += thrown * 1.1 * sin(aLook.y * 91.0);
      struck += hit * k.y * back;
    }
    struck = min(struck, 1.0);
    vec4 seen = modelViewMatrix * vec4(cos(a) * r, up, sin(a) * r, 1.0);
    gl_Position = projectionMatrix * seen;
    float left = speck(uSize * aLook.x, seen);
    float tumble = sin(uTime * (0.5 + 2.2 * aLook.y) + aLook.y * 40.0);
    float swept = uSweep.w * smoothstep(0.0, 0.3, uSweep.y - mod(a - uSweep.x, 6.2832));
    float glow = swept * uSweep.z;
    gl_PointSize *= 1.0 + 0.6 * glow + 0.9 * struck;
    left *= max(swept, step(float(gl_VertexID), uSettled - 0.5));
    // Dozens at once would be dark dots on the face of the sun.
    left *= offSunFace(seen.xyz, 0.12, 1.25);
    // Seen from the side the sun lights, or from behind.
    vec3 toSun = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz - seen.xyz;
    float day = 0.5 - 0.5 * dot(normalize(toSun), normalize(seen.xyz));
    // Sunlight thins with distance.
    float bright = (1.9 + 0.9 * tumble * tumble * tumble) * mix(0.4, 1.0, day) * mix(1.0, 0.5, smoothstep(9.5, 14.5, r)) * (1.0 + 2.5 * glow + 3.8 * struck) * (1.0 + 2.5 * lightFront(r));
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

const NO_SWEEP = { value: new THREE.Vector4(0, 0, 0, 0) }

export function AsteroidBelt({
  radius,
  spread,
  count,
  shown,
  settled,
  swell,
  tilt,
  seconds,
  knocks,
  colors = ASTEROID_COLORS,
  particleSize,
}: AsteroidBeltProps) {
  const geomRef = useRef<THREE.BufferGeometry>(null)

  const { orbit, tilts, color, look } = useMemo(() => {
    const random = seeded(1006 + Math.round(radius * 100))
    const orbit = new Float32Array(count * 3)
    const tilts = new Float32Array(count * 2)
    const color = new Float32Array(count * 3)
    const look = new Float32Array(count * 2)
    const palette = colors.map(c => new THREE.Color(c))
    const omegaMid = (Math.PI * 2) / seconds

    for (let i = 0; i < count; i++) {
      const r = radius + spread * gaussian(random)
      // Keplerian — inner ones whip around faster than outer ones
      orbit.set([r, random() * Math.PI * 2, omegaMid * Math.pow(radius / r, 1.5)], i * 3)
      tilts.set([Math.abs(gaussian(random)) * tilt, random() * Math.PI * 2], i * 2)
      const c = palette[Math.floor(random() * palette.length)]
      const b = 0.75 + random() * 0.35 // per-asteroid brightness variation
      color.set([c.r * b, c.g * b, c.b * b], i * 3)
      // Many small, a few large
      look.set([0.8 + 1.5 * Math.pow(random(), 9), random()], i * 2)
    }
    return { orbit, tilts, color, look }
  }, [radius, spread, count, tilt, seconds, colors])

  const sweeps = settled !== undefined
  const { before, material } = useMemo(() => {
    const before = { value: 0 }
    const material: THREE.ShaderMaterialParameters = {
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: { ...FRAME, uSize: { value: particleSize }, uSettled: before, uSwell: swell, uKnocks: knocks, uRadius: { value: radius }, uSweep: sweeps ? FRAME.uSweep : NO_SWEEP },
      transparent: true,
      depthWrite: false,
    }
    return { before, material }
  }, [particleSize, sweeps, swell, knocks, radius])

  useFrame(({ clock, gl }) => {
    const now = solarNow(clock, gl)
    if (!now) return
    geomRef.current?.setDrawRange(0, Math.min(count, Math.round(shown(now))))
    before.value = Math.round((settled ?? shown)(now))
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
