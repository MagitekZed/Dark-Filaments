import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { discTexture, sparkTexture } from './discTexture'
import { distantPoints } from './distantPoints'
import { GALAXY_SPIN_RATE } from '../sceneParams'
import { ARM, ARM_IN_GALAXY, armDensity, galaxyArmPoint } from './arm/armMath'
import { HII } from './arm/armBuffers'
import { BODY_NAME } from '../stage/nested'

// =============================================================
// Shape generators — each population's spatial distribution.
// =============================================================

type Sample = { x: number; y: number; z: number; t: number }
type Gen = () => Sample

// (§6.3 cleanup) Removed the unused `sgn` helper — it had no consumer and
// `noUnusedLocals` flags it. The galaxy generators use Math.sign / explicit
// signed expressions directly.
const pow = Math.pow

// Cheap deterministic-ish "noise" — layered sines. Smooth wiggle, no library needed.
function noise1(x: number, seed: number): number {
  return (
    Math.sin(x * 1.7 + seed) * 0.55 +
    Math.sin(x * 3.3 + seed * 2.13) * 0.30 +
    Math.sin(x * 7.1 + seed * 0.71) * 0.15
  )
}

// Box-Muller-ish standard-normal sample, clamped to ±3σ.
function gauss(): number {
  const u1 = Math.max(Math.random(), 1e-6)
  const u2 = Math.random()
  const g = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
  return Math.max(-3, Math.min(3, g))
}

// Centrally-concentrated flattened bulge.
function bulgeGen(radius: number, flatten: number): Gen {
  return () => {
    const r = pow(Math.random(), 2.4) * radius
    const phi = Math.random() * Math.PI * 2
    const cosTh = (Math.random() * 2 - 1)
    const sinTh = Math.sqrt(1 - cosTh * cosTh)
    return {
      x: r * sinTh * Math.cos(phi),
      y: r * cosTh * flatten,
      z: r * sinTh * Math.sin(phi),
      t: r / radius,
    }
  }
}

// Elongated bar through the center — anisotropic ellipsoid along x.
function barGen(length: number, thickness: number, height: number): Gen {
  return () => {
    // density peaks at center, falls off toward bar tips
    const u = (Math.random() * 2 - 1)
    const x = Math.sign(u) * pow(Math.abs(u), 0.7) * length
    const z = (Math.random() * 2 - 1) * thickness * pow(Math.random(), 0.5)
    const y = (Math.random() * 2 - 1) * height * pow(Math.random(), 0.7)
    return { x, y, z, t: Math.abs(x) / length }
  }
}

// Uniform-area disc, dim filler population.
function discGen(radiusMin: number, radiusMax: number, flatten: number): Gen {
  return () => {
    const r = Math.sqrt(
      radiusMin * radiusMin +
      Math.random() * (radiusMax * radiusMax - radiusMin * radiusMin)
    )
    const phi = Math.random() * Math.PI * 2
    const y = (Math.random() * 2 - 1) * flatten * pow(Math.random(), 1.2)
    return {
      x: r * Math.cos(phi),
      y,
      z: r * Math.sin(phi),
      t: (r - radiusMin) / (radiusMax - radiusMin),
    }
  }
}

const HALF_WIDTH = ARM.sigma // as a fraction of radius

// The arms' curve is shared with T4: see galaxyArmPoint in arm/armMath.ts. On arm 0
// the clumps, gaps and nebulae are T4's own too.
function armGen(args: {
  arm: number
  rStart: number
  rMax: number
  center: number          // where across the arm this population sits, half-widths
  baseWidth: number       // fraction of r used as 1σ cross-arm spread
  widthNoiseAmp: number   // 0..1 modulation of width along arm
  densityNoiseAmp: number // 0..1 modulation of accept-probability (arm 1)
  noiseFreq: number       // how fast modulations wiggle along r
  yScatter: number
  seed: number
}): Gen {
  const { arm, rStart, rMax, center, baseWidth, widthNoiseAmp, densityNoiseAmp, noiseFreq, yScatter, seed } = args
  return () => {
    for (let attempt = 0; attempt < 8; attempt++) {
      const t = Math.random()
      const r = rStart + t * (rMax - rStart)
      // Clumps and gaps: T4's own on its arm, noise on the other.
      const along = (ARM.r0 - r / ARM_IN_GALAXY.scale) / Math.sin(ARM.pitch)
      const accept = arm === 0
        ? armDensity((along - ARM.sOuter) / (ARM.sInner - ARM.sOuter))
        : 0.55 + noise1(r * noiseFreq, seed) * densityNoiseAmp
      // Thins to nothing at the outer end rather than stopping.
      if (Math.random() > accept * Math.min(1, (rMax - r) / (rMax * 0.18))) continue
      const width = (baseWidth * (1 + noise1(r * noiseFreq * 0.7, seed + 31) * widthNoiseAmp)) / HALF_WIDTH
      return { ...galaxyArmPoint(arm, r, center + gauss() * width * 0.5, gauss() * width * yScatter * 0.4), t }
    }
    return { ...galaxyArmPoint(arm, rStart, center, 0), t: 0 }
  }
}

// Clusters strung along an arm, each a small scatter around its center. On T4's
// arm the star-forming regions are T4's own.
function armClusters(args: {
  arm: number
  rStart: number
  rMax: number
  center: number
  numClusters: number
  perCluster: number
  spread: number
  yScatter: number
  at?: ReadonlyArray<{ s: number; n: number }>
}): Sample[] {
  const { arm, rStart, rMax, center, numClusters, perCluster, spread, yScatter, at } = args
  const out: Sample[] = []
  for (let c = 0; c < (at?.length ?? numClusters); c++) {
    const r = at
      ? (ARM.r0 - at[c].s * Math.sin(ARM.pitch)) * ARM_IN_GALAXY.scale
      // bias placement toward mid-arm (where star formation peaks)
      : rStart + (0.15 + pow(Math.random(), 1.2) * 0.78) * (rMax - rStart)
    const p = galaxyArmPoint(arm, r, at ? at[c].n : center + gauss() * 0.35, 0)
    const size = spread * (0.6 + Math.random() * 0.6) // per-cluster size variation
    for (let k = 0; k < perCluster; k++) {
      out.push({
        x: p.x + (Math.random() - 0.5) * size * 2,
        y: (Math.random() - 0.5) * size * yScatter * 2,
        z: p.z + (Math.random() - 0.5) * size * 2,
        t: (r - rStart) / (rMax - rStart),
      })
    }
  }
  return out
}

// =============================================================
// Population builder — turn a generator into position+color buffers.
// =============================================================

function build(
  count: number,
  gen: Gen,
  innerColor: THREE.Color,
  outerColor: THREE.Color,
): { positions: Float32Array; colors: Float32Array } {
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const c = new THREE.Color()
  for (let i = 0; i < count; i++) {
    const s = gen()
    positions[i * 3]     = s.x
    positions[i * 3 + 1] = s.y
    positions[i * 3 + 2] = s.z
    c.copy(innerColor).lerp(outerColor, Math.min(s.t, 1))
    colors[i * 3]     = c.r
    colors[i * 3 + 1] = c.g
    colors[i * 3 + 2] = c.b
  }
  return { positions, colors }
}

function buildFromSamples(
  samples: Sample[],
  innerColor: THREE.Color,
  outerColor: THREE.Color,
): { positions: Float32Array; colors: Float32Array } {
  const count = samples.length
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const c = new THREE.Color()
  for (let i = 0; i < count; i++) {
    const s = samples[i]
    positions[i * 3]     = s.x
    positions[i * 3 + 1] = s.y
    positions[i * 3 + 2] = s.z
    c.copy(innerColor).lerp(outerColor, Math.min(s.t, 1))
    colors[i * 3]     = c.r
    colors[i * 3 + 1] = c.g
    colors[i * 3 + 2] = c.b
  }
  return { positions, colors }
}

// =============================================================
// The galaxy itself.
// =============================================================

const R_BAR = 1.6
const R_DISC = 5.5
// The arms run a little past the disc's own light, as T4's does.
const R_ARMS = 6.3
const ARMS = [0, 1]

// Turned so that T4's camera, riding on arm 0, comes out on the side of the disc
// this tier is seen from. The disc looks the same from any other angle.
const START_SPIN = Math.PI - ARM_IN_GALAXY.angle - 0.2

// Nothing in the disc is nearer than this at rest (see distantPoints).
const fromAfar = distantPoints(13)

export function Galaxy() {
  const spinRef = useRef<THREE.Group>(null)
  const soft = useMemo(() => discTexture(), [])
  const spark = useMemo(() => sparkTexture(), [])

  const bulge = useMemo(
    () => build(1200, bulgeGen(R_BAR * 0.65, 0.45),
      new THREE.Color('#fff5d4'),
      new THREE.Color('#d09060')),
    [],
  )

  const bar = useMemo(
    () => build(1400, barGen(R_BAR, 0.32, 0.18),
      new THREE.Color('#ffe9b0'),
      new THREE.Color('#c87038')),
    [],
  )

  const disc = useMemo(
    () => build(5000, discGen(R_BAR * 0.9, R_DISC, 0.20),
      new THREE.Color('#a07c54'),
      new THREE.Color('#26243c')),
    [],
  )

  const armGas = useMemo(() => {
    const samples: Sample[] = []
    for (const arm of ARMS) {
      const gen = armGen({ arm, rStart: R_BAR * 0.95, rMax: R_ARMS, center: 0.1, baseWidth: 0.2, widthNoiseAmp: 0.6, densityNoiseAmp: 0.45, noiseFreq: 1.7, yScatter: 0.22, seed: 101.3 + arm * 2.9 })
      for (let i = 0; i < 9000; i++) samples.push(gen())
    }
    return buildFromSamples(samples, new THREE.Color('#90a4dc'), new THREE.Color('#5a68b0'))
  }, [])

  const armStars = useMemo(() => {
    const samples: Sample[] = []
    for (const arm of ARMS) {
      const gen = armGen({ arm, rStart: R_BAR * 0.95, rMax: R_ARMS, center: 0.22, baseWidth: 0.16, widthNoiseAmp: 0.5, densityNoiseAmp: 0.4, noiseFreq: 2.2, yScatter: 0.1, seed: 1.3 + arm * 2.9 })
      for (let i = 0; i < 6000; i++) samples.push(gen())
    }
    return buildFromSamples(samples, new THREE.Color('#ffffff'), new THREE.Color('#bcd2ff'))
  }, [])

  const clusters = useMemo(() => {
    const samples = ARMS.flatMap((arm) => armClusters({
      arm, rStart: R_BAR * 0.95, rMax: R_DISC * 1.05, center: 0.3,
      numClusters: 70, perCluster: 13, spread: 0.1, yScatter: 0.18,
    }))
    return buildFromSamples(samples, new THREE.Color('#d8e4ff'), new THREE.Color('#5080ff'))
  }, [])

  // Dust lies along the arms' inner, concave edge, where gas runs into them.
  const armDust = useMemo(() => {
    const samples: Sample[] = []
    for (const arm of ARMS) {
      const gen = armGen({ arm, rStart: R_BAR * 0.95, rMax: R_ARMS, center: -0.24, baseWidth: 0.07, widthNoiseAmp: 0.45, densityNoiseAmp: 0.5, noiseFreq: 2.8, yScatter: 0.05, seed: 202.7 + arm * 2.9 })
      for (let i = 0; i < 3200; i++) samples.push(gen())
    }
    return buildFromSamples(samples, new THREE.Color('#070406'), new THREE.Color('#0e0a08'))
  }, [])

  const hiiRegions = useMemo(() => {
    const samples = ARMS.flatMap((arm) => armClusters({
      arm, rStart: R_BAR * 1.05, rMax: R_ARMS, center: 0.08,
      numClusters: 36, perCluster: 4, spread: 0.14, yScatter: 0.3,
      at: arm === 0 ? HII.filter((h) => h.s < ARM.sFade && h.s > ARM.sOuter + 9) : undefined,
    }))
    return buildFromSamples(samples, new THREE.Color('#ff9bbf'), new THREE.Color('#ff4f8e'))
  }, [])

  useFrame((_, delta) => {
    // A long frame (a hidden tab) must not swing the disc: during T4→T5 the camera
    // is riding on it.
    // Disc spin — shared with TwinklingStars via sceneParams.GALAXY_SPIN_RATE
    // (NOTES.md coupling #1) so the embedded named stars track the disc.
    if (spinRef.current) spinRef.current.rotation.y += Math.min(delta, 0.1) * GALAXY_SPIN_RATE
  })

  return (
    <group ref={spinRef} name={BODY_NAME} rotation-y={START_SPIN}>
      {/* dim background disc — fills the bar-to-arm gap with faint stars */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[disc.positions, 3]} />
          <bufferAttribute attach="attributes-color"    args={[disc.colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          {...fromAfar}
          size={0.055}
          sizeAttenuation
          vertexColors
          map={soft}
          alphaMap={soft}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          transparent
          opacity={0.65}
        />
      </points>

      {/* bulge — soft warm glow at center */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[bulge.positions, 3]} />
          <bufferAttribute attach="attributes-color"    args={[bulge.colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          {...fromAfar}
          size={0.13}
          sizeAttenuation
          vertexColors
          map={soft}
          alphaMap={soft}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          transparent
          opacity={0.75}
        />
      </points>

      {/* bar — elongated bright structure through the center */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[bar.positions, 3]} />
          <bufferAttribute attach="attributes-color"    args={[bar.colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          {...fromAfar}
          size={0.07}
          sizeAttenuation
          vertexColors
          map={soft}
          alphaMap={soft}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          transparent
          opacity={0.95}
        />
      </points>

      {/* arm gas — diffuse nebular cloudiness hugging the arm centerlines */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[armGas.positions, 3]} />
          <bufferAttribute attach="attributes-color"    args={[armGas.colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          {...fromAfar}
          size={0.42}
          sizeAttenuation
          vertexColors
          map={soft}
          alphaMap={soft}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          transparent
          opacity={0.075}
        />
      </points>

      {/* arm stars — sharp pinpricks, white-blue, defines arm shape */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[armStars.positions, 3]} />
          <bufferAttribute attach="attributes-color"    args={[armStars.colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          {...fromAfar}
          size={0.055}
          sizeAttenuation
          vertexColors
          map={spark}
          alphaMap={spark}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          transparent
        />
      </points>

      {/* blue O/B clusters — bright knots strung along arms */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[clusters.positions, 3]} />
          <bufferAttribute attach="attributes-color"    args={[clusters.colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          {...fromAfar}
          size={0.075}
          sizeAttenuation
          vertexColors
          map={spark}
          alphaMap={spark}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          transparent
        />
      </points>

      {/* HII regions — pink-magenta soft glows at star-forming knots */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[hiiRegions.positions, 3]} />
          <bufferAttribute attach="attributes-color"    args={[hiiRegions.colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          {...fromAfar}
          size={0.26}
          sizeAttenuation
          vertexColors
          map={soft}
          alphaMap={soft}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          transparent
          opacity={0.85}
        />
      </points>

      {/* dust lanes — drawn LAST with normal (non-additive) blending so the
          dark color absorbs light from layers below */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[armDust.positions, 3]} />
          <bufferAttribute attach="attributes-color"    args={[armDust.colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          {...fromAfar}
          size={0.10}
          sizeAttenuation
          vertexColors
          map={soft}
          alphaMap={soft}
          depthWrite={false}
          transparent
          opacity={0.85}
        />
      </points>
    </group>
  )
}
