import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useStore } from '../../store'

// Subhalo — the T3 hidden-channel visual (SD-2: dark matter is inferred, not
// rendered).
//
// Real astronomy: a subhalo is a smaller dark matter halo bound within a larger
// one — ΛCDM predicts thousands per galaxy halo; most are entirely dark. The
// upgrade is the game's first HIDDEN mechanic: it has no footprint on the stats
// line. So its scene presence must NOT be luminous mass. Instead we render the
// only thing dark matter ever shows us — its effect on light: a faint, broken,
// shimmering Einstein-ring arc of LENSED BACKGROUND LIGHT bent around the unseen
// well. We infer its presence from what flows along it. The mass stays dark.
//
// The signature is deliberately understated — at low Subhalo levels it is barely
// a suggestion; even fully stacked it never becomes a bright object. As the
// level rises the ring brightens and its arcs fill in (a stronger lens).
//
// Camera-facing: real Einstein arcs are tangential around the lens center as the
// OBSERVER sees them, so the ring lies in the plane perpendicular to the view
// and re-orients as the camera drifts.

interface SubhaloSignatureProps {
  /** Subhalo upgrade level (0..99). Higher → a stronger, fuller lensing ring. */
  level: number
  /** Lens center (the cloud's dark matter well). */
  center?: [number, number, number]
  /** Einstein radius — sits just beyond the visible stellar population. */
  radius?: number
  /** False when it was already owned: then it is simply there. */
  freshStart?: boolean
}

const RING_VERTEX = /* glsl */ `
  varying vec2 vAt;
  void main() {
    vAt = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

// A few arcs where a background source lines up, thinning to nothing between them,
// that wander and shimmer slowly as the line of sight does. Never a closed circle:
// that would be an object.
const RING_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity, uTime, uRadius;
  varying vec2 vAt;
  void main() {
    float a = atan(vAt.y, vAt.x);
    float arcs = smoothstep(0.42, 0.95, 0.5 + 0.34 * sin(a * 2.0 + uTime * 0.05 + 0.6) + 0.24 * sin(a * 3.0 - uTime * 0.04 + 2.1));
    float width = uRadius * (0.004 + 0.011 * arcs);
    float d = (length(vAt) - uRadius) / width;
    // Sharp outside, softer toward the mass that bends it.
    float line = exp(-d * d * (d > 0.0 ? 1.6 : 0.7));
    float shimmer = 0.85 + 0.15 * sin(uTime * 0.9 + a * 5.0);
    gl_FragColor = vec4(uColor * uIntensity * arcs * line * shimmer, 1.0);
  }
`

const RING_COLOR = new THREE.Color(0.72, 0.80, 1.0)

export function SubhaloSignature({
  level,
  center = [0, 0, 0],
  radius = 18,
  freshStart = true,
}: SubhaloSignatureProps) {
  const { camera } = useThree()
  const groupRef = useRef<THREE.Group>(null)
  const materialRef = useRef<THREE.ShaderMaterial>(null)
  // Before the first engine snapshot nothing is known to be owned; what appears with
  // it was not just bought.
  const hydrated = useStore((s) => s.snapshot !== null)
  // Behind the open upgrade sheet it holds: growing there it would go unseen.
  const covered = useStore((s) => s.sheetOpen)
  const settled = useRef(false)
  const tmpCenter = useRef(new THREE.Vector3())

  const uniforms = useMemo(
    () => ({
      uColor: { value: RING_COLOR },
      uIntensity: { value: 0 },
      uTime: { value: 0 },
      uRadius: { value: radius },
    }),
    [radius],
  )

  // Low and saturating — never a bright object, but perceptible as bent light.
  const targetIntensity = level <= 0 ? 0 : 0.024 + 0.13 * Math.sqrt(Math.min(1, level / 99))

  useFrame(({ clock }, delta) => {
    // The live material's own uniforms: React Three Fiber copies the prop, so
    // writing to `uniforms` here would change nothing on screen.
    const live = materialRef.current?.uniforms
    if (live) {
      live.uTime.value = clock.elapsedTime
      const jump = !settled.current && (!freshStart || !hydrated)
      live.uIntensity.value = jump
        ? targetIntensity
        : live.uIntensity.value + (targetIntensity - live.uIntensity.value) * Math.min(1, (covered ? 0 : delta) * 1.5)
    }
    if (hydrated) settled.current = true
    // Face the camera so the arcs stay tangential to the line of sight.
    if (groupRef.current) {
      tmpCenter.current.fromArray(center)
      groupRef.current.lookAt(camera.position)
    }
  })

  if (level <= 0) return null

  return (
    <group ref={groupRef} position={center}>
      <mesh>
        <ringGeometry args={[radius * 0.9, radius * 1.06, 160, 1]} />
        <shaderMaterial
          vertexShader={RING_VERTEX}
          fragmentShader={RING_FRAGMENT}
          ref={materialRef}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}
