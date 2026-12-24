import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { seeded } from './seeded'
import { COMET, pointOn } from './solar/orbits'
import { ANSWERS } from './solar/touches'
import { LIGHT_GLSL, POINT_GLSL, SPECK_FRAG, lightMaterial } from './solar/solarShaders'

// A passing comet: a small bright head in a round haze, and the dust the sun drives off
// it, always pointing straight away from the sun.
//
// It has no light of its own. It brightens as it comes in and is all but lost far out,
// and it fades before it can pass close to the camera. Everything is placed from the
// shared clock, so it is the same comet in whichever scene shows it. Touched, it flares
// up, as real ones now and then do when their ice gives way.

const DUST = 700
/** How far from its middle the haze around the head reaches. */
const HAZE = 0.3

const COMET_GLSL = /* glsl */`
  uniform float uTime, uBurst;
  uniform vec3 uComet;
  ${LIGHT_GLSL}
  // What it sends back of the sunlight that reaches it, as seen from here: never as much
  // as shows on the face of the sun.
  vec3 reflected() {
    float r = length(uComet), unit = length(modelMatrix[0].xyz);
    float away = length((modelViewMatrix * vec4(uComet, 1.0)).xyz) / unit;
    return 0.5 * sunlight(r) * (1.0 + 2.5 * lightFront(r)) * min(1.0, 25.0 / (r * r)) * smoothstep(8.0, 18.0, away)
      * (0.88 + 0.12 * sin(uTime * 3.7) * sin(uTime * 1.3)) * (1.0 + 3.0 * uBurst);
  }
`

const TAIL_VERT = /* glsl */`
  attribute float aLife; // where in its life the clock found it
  varying vec3 vColor;
  ${COMET_GLSL}
  ${POINT_GLSL}
  void main() {
    float r = length(uComet), life = fract(aLife + 0.25 * uTime);
    vec3 at = uComet + uComet / r * life * 5.0 * (0.85 + 0.3 * min(1.0, 3.0 / r)) + position * (1.0 + 5.0 * life);
    vec4 seen = modelViewMatrix * vec4(at, 1.0);
    gl_Position = projectionMatrix * seen;
    // Dust is far too fine to show as grains: each speck is as wide as the tail is there,
    // and so faint that they run together.
    float wide = 0.15 + 0.20 * life;
    vColor = mix(vec3(0.92, 0.96, 1.0), vec3(0.62, 0.76, 1.0), life) * (1.0 - life) * 0.0017 / (wide * wide) * reflected() * spot(wide, 0.02, seen);
  }
`

// A card that always faces the camera.
const HEAD_VERT = /* glsl */`
  varying vec2 vAt;
  varying vec3 vLit;
  ${COMET_GLSL}
  void main() {
    vAt = position.xy;
    vLit = reflected();
    vec4 seen = modelViewMatrix * vec4(uComet, 1.0);
    seen.xy += position.xy * ${HAZE.toFixed(2)} * (1.0 + 0.9 * uBurst) * length(modelMatrix[0].xyz);
    gl_Position = projectionMatrix * seen;
  }
`
const HEAD_FRAG = /* glsl */`
  varying vec2 vAt;
  varying vec3 vLit;
  void main() {
    float r = length(vAt), edge = max(0.0, 1.0 - r);
    gl_FragColor = vec4(vec3(0.80, 0.90, 1.0) * vLit * (0.7 * exp(-60.0 * r * r) + 0.4 * edge * edge * edge), 1.0);
  }
`

export function Comet() {
  const { start, lives, at, tail, head } = useMemo(() => {
    const random = seeded(1007)
    const at = { value: new THREE.Vector3() }
    return {
      start: Float32Array.from({ length: DUST * 3 }, () => (random() - 0.5) * 0.04),
      // Evenly spread, or it would gather in puffs.
      lives: Float32Array.from({ length: DUST }, (_, i) => (i + random()) / DUST),
      at,
      tail: lightMaterial(TAIL_VERT, SPECK_FRAG, { uComet: at, uBurst: ANSWERS.comet }),
      head: lightMaterial(HEAD_VERT, HEAD_FRAG, { uComet: at, uBurst: ANSWERS.comet }),
    }
  }, [])

  useFrame(({ clock }) => {
    pointOn(COMET.path, COMET.startAngle + (clock.elapsedTime / COMET.seconds) * Math.PI * 2, at.value)
  })

  return (
    <>
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[start, 3]} />
          <bufferAttribute attach="attributes-aLife" args={[lives, 1]} />
        </bufferGeometry>
        <shaderMaterial args={[tail]} />
      </points>
      <mesh frustumCulled={false}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial args={[head]} />
      </mesh>
    </>
  )
}
