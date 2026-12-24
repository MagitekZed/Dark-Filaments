// scene/feedback/TapLight.tsx — draws the glows of a tier's taps (tapGlows.ts).

import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { GLOW_FALLOFF, type TapGlows } from './tapGlows'

const VERT = /* glsl */`
  attribute float aLight;
  uniform float uHalfH, uWidth, uNearest;
  varying float vLight;
  void main() {
    vLight = aLight;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = uWidth * projectionMatrix[1][1] * uHalfH / max(-mv.z, uNearest);
    gl_Position = aLight > 0.002 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
  }
`
const FRAG = /* glsl */`
  uniform vec3 uColor;
  varying float vLight;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = dot(c, c) * 4.0;
    gl_FragColor = vec4(uColor * vLight * ${GLOW_FALLOFF}, 1.0);
  }
`

interface TapLightProps {
  glows: TapGlows
  /** Across one glow, in world units. */
  width: number
  /** Linear colour times brightness. */
  color: readonly [number, number, number]
  /** A glow grows no larger on screen than it is this far from the camera. */
  nearest: number
}

export function TapLight({ glows, width, color, nearest }: TapLightProps) {
  const gl = useThree((s) => s.gl)
  const points = useRef<THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>>(null)
  const { at, light } = useMemo(
    () => ({ at: new Float32Array(glows.at.length * 3), light: new Float32Array(glows.at.length) }),
    [glows],
  )
  const uniforms = useMemo(
    () => ({
      uHalfH: { value: 1 },
      uWidth: { value: width },
      uNearest: { value: nearest },
      uColor: { value: new THREE.Color(...color) },
    }),
    [width, color, nearest],
  )

  useFrame((_, delta) => {
    glows.update(Math.min(delta, 0.1))
    if (!points.current) return
    glows.at.forEach((g, i) => {
      at.set([g.x, g.y, g.z], i * 3)
      light[i] = glows.light(i)
    })
    const { geometry, material } = points.current
    geometry.attributes.position.needsUpdate = true
    geometry.attributes.aLight.needsUpdate = true
    material.uniforms.uHalfH.value = gl.domElement.height / 2
  })

  return (
    <points ref={points} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[at, 3]} />
        <bufferAttribute attach="attributes-aLight" args={[light, 1]} />
      </bufferGeometry>
      <shaderMaterial
        vertexShader={VERT}
        fragmentShader={FRAG}
        uniforms={uniforms}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        transparent
      />
    </points>
  )
}
