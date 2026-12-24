import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useStore } from '../../store'
import { ANSWERS, SHOWN, type CompanionName } from './dwarf/touches'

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
//
// Where the arcs are touched they bulge outward a little and gather more light, then spring back:
// just what a dark clump beside a lensed arc does to it, and how real ones are found. The
// clump itself is never drawn. All of the arcs gain a little from every mote that falls
// into the well.

interface SubhaloSignatureProps {
  /** Subhalo upgrade level (1..10). Higher → a stronger, fuller lensing ring. */
  level: number
  /** Lens center (the cloud's dark matter well). */
  center?: [number, number, number]
  /** Einstein radius — sits just beyond the visible stellar population. */
  radius?: number
  /** False when it was already owned: then it is simply there. */
  freshStart: boolean
  /** The companion whose halo this is, if it is not the cloud's own. */
  of?: CompanionName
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
  uniform vec2 uGain;
  uniform vec4 uFlex[FLEXES];
  varying vec2 vAt;
  void main() {
    float a = atan(vAt.y, vAt.x);
    float bulge = uGain.y, gathered = uGain.x;
    for (int i = 0; i < FLEXES; i++) {
      float away = abs(mod(a - uFlex[i].x + 3.14159, 6.28319) - 3.14159) / 0.36, near = exp(-away * away);
      bulge += uFlex[i].y * near;
      gathered += uFlex[i].z * near * 3.0;
    }
    float radius = uRadius * (1.0 + 0.035 * bulge);
    float arcs = smoothstep(0.42, 0.95, 0.5 + 0.34 * sin(a * 2.0 + uTime * 0.05 + 0.6) + 0.24 * sin(a * 3.0 - uTime * 0.04 + 2.1));
    float width = uRadius * (0.004 + 0.011 * arcs) * (1.0 + 0.3 * gathered);
    float d = (length(vAt) - radius) / width;
    // Sharp outside, softer toward the mass that bends it.
    float line = exp(-d * d * (d > 0.0 ? 1.6 : 0.7));
    float shimmer = 0.85 + 0.15 * sin(uTime * 0.9 + a * 5.0);
    gl_FragColor = vec4(uColor * uIntensity * (1.0 + gathered) * arcs * line * shimmer, 1.0);
  }
`

const FLEXES = ANSWERS.lens.value.length
const AT_REST = ANSWERS.lens.value.map(() => new THREE.Vector4())

const RING_COLOR = new THREE.Color(0.72, 0.80, 1.0)

export function SubhaloSignature({
  level,
  center = [0, 0, 0],
  radius = 18,
  freshStart,
  of,
}: SubhaloSignatureProps) {
  const { camera } = useThree()
  const groupRef = useRef<THREE.Group>(null)
  // Behind the open upgrade sheet it holds: growing there it would go unseen.
  const covered = useStore((s) => s.sheetOpen)

  const material = useMemo(() => ({
    defines: { FLEXES },
    vertexShader: RING_VERTEX,
    fragmentShader: RING_FRAGMENT,
    uniforms: {
      uColor: { value: RING_COLOR },
      uIntensity: { value: 0 },
      uTime: { value: 0 },
      uRadius: { value: radius },
      uGain: { value: of ? ANSWERS.companions[of].how : ANSWERS.fed },
      uFlex: { value: of ? AT_REST : ANSWERS.lens.value },
    },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }), [radius, of])

  // Low and saturating — never a bright object, but perceptible as bent light.
  const targetIntensity = 0.024 + 0.13 * Math.sqrt(Math.min(1, level / 10))
  const intensity = useRef(freshStart ? 0 : targetIntensity)

  useFrame(({ clock }, delta) => {
    intensity.current += (targetIntensity - intensity.current) * Math.min(1, (covered ? 0 : delta) * 1.5)
    material.uniforms.uIntensity.value = intensity.current
    material.uniforms.uTime.value = clock.elapsedTime
    // Face the camera so the arcs stay tangential to the line of sight.
    const ring = groupRef.current
    ring?.lookAt(camera.position)
    if (of || !ring) return
    SHOWN.lens = intensity.current / targetIntensity
    SHOWN.lensFacing.copy(ring.quaternion)
  })
  useEffect(() => {
    if (!of) return () => void (SHOWN.lens = 0)
  }, [of])

  return (
    <group ref={groupRef} position={center}>
      <mesh>
        <ringGeometry args={[radius * 0.88, radius * 1.3, 160, 1]} />
        <shaderMaterial args={[material]} />
      </mesh>
    </group>
  )
}
