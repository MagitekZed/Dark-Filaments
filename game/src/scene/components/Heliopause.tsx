import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { seeded } from './seeded'
import { BOW, HELIOPAUSE_GLSL } from './solar/orbits'
import { solarNow } from './solar/solarNow'
import { POINT_GLSL, SPECK_FRAG, drawIfLit, lightMaterial } from './solar/solarShaders'

// Heliopause — where the wind from the sun is stopped by the gas between the
// stars. A shell around everything else here, blunt and near on the side the sun
// is moving towards and drawn out on the other; its shape is in solar/orbits.ts.
//
// Two layers, both almost clear when looked straight through and gathering light
// only towards the edge, where the line of sight runs along the shell: a veil,
// uneven and slowly shifting, and fine specks in it.

const SPECKS = 5200

// Specks and veil alike: where the shell is in a direction, how much of it is seen
// edge-on from here, and its color, warmer where it is pressed against.
const SHELL_GLSL = /* glsl */`
  uniform float uTime;
  uniform vec3 uShell;
  ${HELIOPAUSE_GLSL}
  // Long soft folds, 0..1.
  float folds(vec3 d) {
    vec3 q = d + 0.35 * sin(d.yzx * 3.0 + vec3(0.050, 0.037, -0.043) * uTime);
    float a = sin(3.4 * q.x + 2.6 * q.y - 1.7 * q.z + 0.021 * uTime), b = sin(4.3 * q.z - 5.2 * q.y + 2.0 * q.x - 0.026 * uTime);
    return 0.55 * exp(-3.5 * a * a) + 0.5 * exp(-3.0 * b * b);
  }
  vec3 shellAt(vec3 d) {
    float swell = sin(2.0 * d.x - 1.6 * d.z + 0.050 * uTime) + sin(2.3 * d.z + 1.0 - 0.037 * uTime);
    return d * heliopause(d) * (1.0 + 0.014 * swell) * uShell.x;
  }
  vec3 shellNormal(vec3 d) {
    vec3 a = abs(d.y) < 0.9 ? normalize(cross(d, vec3(0.0, 1.0, 0.0))) : vec3(1.0, 0.0, 0.0);
    vec3 b = cross(d, a), p = shellAt(d);
    return normalize(cross(shellAt(normalize(d + a * 0.02)) - p, shellAt(normalize(d + b * 0.02)) - p));
  }
  // Gathers towards the edge, and is gone again at the very edge.
  float limb(vec3 normal, vec3 seen) {
    float flat_on = abs(dot(normalize(normal), normalize(seen)));
    float edge = 1.0 - flat_on;
    return edge * edge * edge * smoothstep(0.0, 0.5, flat_on);
  }
  vec3 shellColor(vec3 d) {
    float ahead = 0.5 + 0.5 * dot(d, vec3(${BOW.map(x => x.toFixed(3)).join(', ')}));
    return mix(vec3(0.22, 0.30, 0.55), vec3(0.42, 0.30, 0.40), smoothstep(0.35, 0.95, ahead));
  }
`

const SPECK_VERT = /* glsl */`
  attribute vec2 aSeed;
  varying vec3 vColor;
  ${SHELL_GLSL}
  ${POINT_GLSL}
  void main() {
    vec4 seen = modelViewMatrix * vec4(shellAt(position) * (1.0 + 0.035 * (aSeed.x - 0.5)), 1.0);
    gl_Position = projectionMatrix * seen;
    float lit = 0.12 + 1.8 * limb(normalMatrix * shellNormal(position), seen.xyz) + 1.2 * uShell.z;
    lit *= (0.2 + aSeed.y * aSeed.y) * (0.25 + 1.5 * folds(position)) * (0.8 + 0.2 * sin(uTime * (0.4 + aSeed.x) + 40.0 * aSeed.y));
    vColor = shellColor(position) * lit * uShell.y * speck(0.06, seen);
    if (uShell.y <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`

const VEIL_VERT = /* glsl */`
  varying vec3 vDir, vNormal, vSeen;
  ${SHELL_GLSL}
  void main() {
    vec4 seen = modelViewMatrix * vec4(shellAt(position), 1.0);
    vDir = position;
    vNormal = normalMatrix * shellNormal(position);
    vSeen = seen.xyz;
    gl_Position = uShell.y > 0.0 ? projectionMatrix * seen : vec4(2.0, 2.0, 2.0, 1.0);
  }
`
const VEIL_FRAG = /* glsl */`
  varying vec3 vDir, vNormal, vSeen;
  ${SHELL_GLSL}
  void main() {
    vec3 d = normalize(vDir);
    float lit = (0.0015 + 0.10 * limb(vNormal, vSeen)) * (0.25 + folds(d));
    gl_FragColor = vec4(shellColor(d) * lit * uShell.y * (1.0 + 9.0 * uShell.z), 1.0);
  }
`

export function Heliopause({ swell }: { swell: THREE.IUniform<number> }) {
  const specksRef = useRef<THREE.Points>(null)
  const veilRef = useRef<THREE.Mesh>(null)
  const { specks, veil } = useMemo(() => {
    const own = { uSwell: swell }
    return { specks: lightMaterial(SPECK_VERT, SPECK_FRAG, own), veil: lightMaterial(VEIL_VERT, VEIL_FRAG, own) }
  }, [swell])
  const { directions, seeds } = useMemo(() => {
    const random = seeded(1005)
    const directions = new Float32Array(SPECKS * 3)
    const seeds = Float32Array.from({ length: SPECKS * 2 }, random)
    for (let i = 0; i < SPECKS; i++) {
      const y = random() * 2 - 1, a = random() * Math.PI * 2, flat = Math.sqrt(1 - y * y)
      directions.set([flat * Math.cos(a), y, flat * Math.sin(a)], i * 3)
    }
    return { directions, seeds }
  }, [])

  useFrame(({ clock, gl }) => {
    const lit = (solarNow(clock, gl)?.heliopause ?? 0) > 0
    drawIfLit(specksRef.current, lit)
    drawIfLit(veilRef.current, lit)
  })

  return (
    <>
      <points ref={specksRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[directions, 3]} />
          <bufferAttribute attach="attributes-aSeed"    args={[seeds, 2]} />
        </bufferGeometry>
        <shaderMaterial args={[specks]} />
      </points>
      <mesh ref={veilRef} frustumCulled={false}>
        <sphereGeometry args={[1, 96, 64]} />
        <shaderMaterial args={[veil]} side={THREE.BackSide} />
      </mesh>
    </>
  )
}
