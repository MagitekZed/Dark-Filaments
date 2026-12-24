// scene/feedback/MoteTrails.tsx — the streak of light behind each mote a tap draws in.

import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

/** Per mote: where it is, where its trail ends, and its light. A dark one is not drawn. */
export class Trails {
  readonly head: Float32Array
  readonly tail: Float32Array
  readonly color: Float32Array
  constructor(count: number) {
    this.head = new Float32Array(count * 3)
    this.tail = new Float32Array(count * 3)
    this.color = new Float32Array(count * 3)
  }
}

const VERT = /* glsl */ `
attribute vec3 aHead, aTail, aColor;
uniform vec2 uHalf;
uniform float uWidth, uNearest;
varying vec3 vColor;
varying vec2 vAt;
void main() {
  vAt = position.xy;
  vec4 head = projectionMatrix * modelViewMatrix * vec4(aHead, 1.0), tail = projectionMatrix * modelViewMatrix * vec4(aTail, 1.0);
  bool dark = dot(aColor, aColor) < 1e-6 || min(head.w, tail.w) < 0.5;
  vec2 along = (head.xy / head.w - tail.xy / tail.w) * uHalf;
  float px = uWidth * projectionMatrix[1][1] * uHalf.y / max(head.w, uNearest), drawn = max(px, 1.5);
  vColor = aColor * px / drawn;
  vec4 at = mix(tail, head, position.x);
  at.xy += vec2(-along.y, along.x) / max(length(along), 1e-3) * position.y * drawn / uHalf * at.w;
  gl_Position = dark ? vec4(2.0, 2.0, 2.0, 1.0) : at;
}
`
const FRAG = /* glsl */ `
varying vec3 vColor;
varying vec2 vAt;
void main() {
  float across = max(0.0, 1.0 - vAt.y * vAt.y), along = clamp(vAt.x, 0.0, 1.0);
  gl_FragColor = vec4(vColor * across * across * along * along, 1.0);
}
`

const QUAD = new Float32Array([0, -1, 0, 0, 1, 0, 1, -1, 0, 1, 1, 0])
const CORNERS = new Uint16Array([0, 2, 1, 1, 2, 3])

/** @param nearest a trail grows no wider on screen than it is this far from the camera */
export function MoteTrails({ trails, width, nearest }: { trails: Trails; width: number; nearest: number }) {
  const gl = useThree((s) => s.gl)
  const geometry = useRef<THREE.InstancedBufferGeometry>(null)
  const material = useMemo(() => ({
    vertexShader: VERT, fragmentShader: FRAG,
    uniforms: { uHalf: { value: new THREE.Vector2(1, 1) }, uWidth: { value: width }, uNearest: { value: nearest } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  }), [width, nearest])

  useFrame(() => {
    material.uniforms.uHalf.value.set(gl.domElement.width / 2, gl.domElement.height / 2)
    const attributes = geometry.current?.attributes
    if (attributes) for (const name of ['aHead', 'aTail', 'aColor']) attributes[name].needsUpdate = true
  })

  return (
    <mesh frustumCulled={false}>
      <instancedBufferGeometry ref={geometry} instanceCount={trails.head.length / 3}>
        <bufferAttribute attach="index" args={[CORNERS, 1]} />
        <bufferAttribute attach="attributes-position" args={[QUAD, 3]} />
        <instancedBufferAttribute attach="attributes-aHead" args={[trails.head, 3]} />
        <instancedBufferAttribute attach="attributes-aTail" args={[trails.tail, 3]} />
        <instancedBufferAttribute attach="attributes-aColor" args={[trails.color, 3]} />
      </instancedBufferGeometry>
      <shaderMaterial args={[material]} />
    </mesh>
  )
}
