import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { ARCS_AT } from './dwarf/arcs'
import { ANSWERS, DRACO_BENDS, DRACO_LENS_RADIUS, LENS_RADIUS, SHOWN } from './dwarf/touches'
import { lit, stepLit } from '../feedback/touch'
import { useGlide } from '../hooks/useGlide'

// Subhalo — the T3 hidden-channel visual (SD-2: dark matter is inferred, not
// rendered).
//
// Real astronomy: a subhalo is a smaller dark matter halo bound within a larger
// one — ΛCDM predicts thousands per galaxy halo; most are entirely dark. The
// upgrade is the game's first HIDDEN mechanic: it has no footprint on the stats
// line. So its scene presence must NOT be luminous mass. Instead we render the
// only thing dark matter ever shows us — its effect on light: the broken arcs of an
// Einstein ring, LENSED BACKGROUND LIGHT bent around the unseen well, and around them faint
// far-off stars drawn out along the ring. We infer its presence from what flows along it.
// The mass stays dark.
//
// Thin and grey, never a bright object, but there from the first level on for whoever
// looks. Each level bends the light a little more: the arcs reach farther around and gain a
// little light, a few more stars are drawn out, and all of those a little longer.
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
  /** Subhalo upgrade level (1..10). */
  level: number
  /** False when it was already owned: then it is simply there. */
  freshStart: boolean
}

const RING_VERTEX = /* glsl */ `
  varying vec2 vAt;
  void main() {
    vAt = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

// A few arcs where a background source lines up, thinning to nothing between them. Never a
// closed circle: that would be an object.
const RING_FRAGMENT = /* glsl */ `
  ${ARCS_AT}
  uniform vec3 uColor;
  uniform float uLight, uLevel, uStars, uTime, uRadius;
  uniform vec2 uGain;
  uniform vec4 uFlex[FLEXES];
  varying vec2 vAt;

  // The far-off stars, one to each slice of the circle, some inside the ring and some outside.
  float drawnOut(float a, float out_) {
    float slice = floor(a / SLICE), light = 0.0;
    for (float k = -1.0; k <= 1.0; k++) {
      float n = mod(slice + k, SLICES);
      vec4 own = fract(sin(vec4(n * 91.7 + 3.1, n * 57.3 + 1.7, n * 23.9 + 0.4, n * 71.3 + 2.9)) * vec4(437.6, 217.9, 613.1, 331.7));
      float there = smoothstep(own.x * 10.0, own.x * 10.0 + 1.0, uLevel);
      float at = 1.0 + (own.y < 0.4 ? -0.04 - 0.06 * own.z : 0.05 + 0.16 * own.z);
      float along = (a - (slice + k + 0.2 + 0.6 * own.w) * SLICE) / (0.018 + 0.0035 * uLevel), across = (out_ - at) / 0.0032;
      light += there * (0.35 + 0.65 * own.w) * exp(-along * along - across * across);
    }
    return light;
  }

  void main() {
    float a = atan(vAt.y, vAt.x);
    float bulge = uGain.y, gathered = uGain.x;
    for (int i = 0; i < FLEXES; i++) {
      float away = abs(mod(a - uFlex[i].x + 3.14159, 6.28319) - 3.14159) / 0.36, near = exp(-away * away);
      bulge += uFlex[i].y * near;
      gathered += uFlex[i].z * near * 3.0;
    }
    float radius = uRadius * (1.0 + 0.035 * bulge);
    float arcs = arcsAt(a, uTime, uLevel);
    float width = uRadius * (0.003 + 0.008 * arcs) * (1.0 + 0.3 * gathered);
    float d = (length(vAt) - radius) / width;
    // Sharp outside, softer toward the mass that bends it.
    float line = exp(-d * d * (d > 0.0 ? 1.6 : 0.7));
    float shimmer = 0.92 + 0.08 * sin(uTime * 0.5 + a * 5.0);
    float light = arcs * line * shimmer;
    if (uStars > 0.0) light += uStars * drawnOut(a, length(vAt) / radius);
    gl_FragColor = vec4(uColor * uLight * (1.0 + gathered) * light, 1.0);
  }
`

const FLEXES = ANSWERS.lens.value.length
const SLICES = 44
const AT_REST = ANSWERS.lens.value.map(() => new THREE.Vector4())
const GREY = new THREE.Color(0.80, 0.84, 0.94)

function lensMaterial(radius: number, gain: THREE.Vector2, flex: THREE.Vector4[], stars: number) {
  return {
    defines: { FLEXES, SLICES: SLICES.toFixed(1), SLICE: (6.2831853 / SLICES).toFixed(7) },
    vertexShader: RING_VERTEX,
    fragmentShader: RING_FRAGMENT,
    uniforms: {
      uColor: { value: GREY },
      uLight: { value: 0 },
      uLevel: { value: 0 },
      /** How bright the drawn-out stars are, next to the arcs. */
      uStars: { value: stars },
      uTime: { value: 0 },
      uRadius: { value: radius },
      uGain: { value: gain },
      uFlex: { value: flex },
    },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }
}

function Lens({ radius, material, ring }: { radius: number; material: ReturnType<typeof lensMaterial>; ring: React.RefObject<THREE.Mesh | null> }) {
  return (
    <mesh ref={ring}>
      <ringGeometry args={[radius * 0.86, radius * 1.3, 160, 1]} />
      <shaderMaterial args={[material]} />
    </mesh>
  )
}

/** The halo that holds the cloud. */
export function SubhaloSignature({ level, freshStart }: SubhaloSignatureProps) {
  const camera = useThree((s) => s.camera)
  const ring = useRef<THREE.Mesh>(null)
  const material = useMemo(() => lensMaterial(LENS_RADIUS, ANSWERS.fed, ANSWERS.lens.value, 0.9), [])
  const glide = useGlide(level, freshStart, 3)
  const grows = useRef({ to: level, light: lit() }).current

  useFrame(({ clock }, delta) => {
    const { uLight, uLevel, uTime } = material.uniforms, now = glide(delta)
    // Each new level gathers a little more light than it will keep, so that it is noticed.
    if (level > grows.to) grows.light.held = 1
    grows.to = level
    stepLit(grows.light, Math.min(delta, 0.1), 1.2, 3)
    uLevel.value = now
    uLight.value = Math.min(1, now) * (0.125 + 0.0065 * now) * (1 + 0.9 * grows.light.value)
    uTime.value = clock.elapsedTime
    if (!ring.current) return
    // Face the camera so the arcs stay tangential to the line of sight.
    ring.current.lookAt(camera.position)
    SHOWN.lens = now
    SHOWN.lensFacing.copy(ring.current.quaternion)
  })
  useEffect(() => () => void (SHOWN.lens = 0), [])

  return <Lens radius={LENS_RADIUS} material={material} ring={ring} />
}

/** Draco's own: weaker than ours at its weakest. */
const DRACO_LIGHT = 0.07

/** What bends the light around Draco. Mount it at Draco's middle. */
export function DracoLens({ freshStart }: { freshStart: boolean }) {
  const camera = useThree((s) => s.camera)
  const ring = useRef<THREE.Mesh>(null)
  const material = useMemo(() => lensMaterial(DRACO_LENS_RADIUS, ANSWERS.companions['Draco Dwarf'].how, AT_REST, 0), [])
  const glide = useGlide(DRACO_LIGHT, freshStart, 4)

  useFrame(({ clock }, delta) => {
    const { uLight, uLevel, uTime } = material.uniforms
    uLight.value = glide(delta)
    uLevel.value = DRACO_BENDS
    uTime.value = clock.elapsedTime
    ring.current?.lookAt(camera.position)
  })

  return <Lens radius={DRACO_LENS_RADIUS} material={material} ring={ring} />
}
