import { useMemo } from 'react'
import * as THREE from 'three'
import { seeded } from './seeded'
import { softStars } from './softPoints'

// Distant Milky Way band — the galactic plane seen from inside our solar
// system. Tilted ~60° off the ecliptic, cuts diagonally across the sky.
//
// Three layers + dust modulation:
//   1. Dense star pinpricks (resolved stars in the disc)
//   2. Bright knots (cluster spots / unresolved-but-prominent regions)
//   3. Smooth haze (the milky-white glow of stars too faint to tell apart)
//
// All three layers' per-particle brightness is modulated by a dust-noise
// function so the band has visible dark patches (dust lanes) rather than
// uniform density. Centerline of the band wobbles via two sine waves of
// longitude — gives the band a gentle wavy shape rather than a straight
// line, matching photos of the real Milky Way. Width is wider near the
// galactic center direction and tapers off at the edges.

const RADIUS = 240
// Full 360° band — we sit inside the galactic disc, so the Milky Way wraps
// the entire sky as a continuous belt. Any longitudinal function in here
// (centerline curve, dust noise) must be periodic over [-1, 1] in lonNorm
// or you get a visible seam at the wrap point.
const LON_SPAN = Math.PI * 2
const LAT_THICKNESS = 0.14         // base thickness in radians (≈ 8°)
const TILT = 0.95

const STAR_COUNT = 9500
const KNOT_COUNT = 1400
const KNOT = softStars(1.3)
const PINPRICK = softStars(1.1)

interface Sample {
  x: number; y: number; z: number
  t: number       // longitude normalized [-1, 1]
  latFrac: number // signed latitude within the band thickness
}

// Dust-lane modulation — multi-frequency wiggly function across the band.
// Returns a brightness multiplier in [≈0.30, 1.10]. High dust = darker patches.
// All lon-dependent frequencies are INTEGER multiples of 2π so the dust
// pattern wraps seamlessly at the full-ring seam.
function dustFactor(lonNorm: number, latFrac: number): number {
  const lon2pi = lonNorm * Math.PI * 2
  const a = Math.sin(lon2pi *  4.0 + latFrac * 3.1) *
            Math.cos(latFrac *  6.0 + lon2pi * 2.0)
  const b = Math.sin(lon2pi *  7.0 + 1.3) * 0.55
  const c = Math.sin(lon2pi *  3.0 - latFrac * 7.1) * 0.40
  const d = Math.cos(lon2pi * 11.0 + latFrac * 2.7) * 0.25
  const noise = (a + b + c + d) / 2.4  // ≈[-1, 1]
  return Math.max(0.20, 1.0 - Math.max(0, noise) * 0.65 + Math.max(0, -noise) * 0.12)
}

const centerBoostAt = (lonNorm: number, k: number) => Math.exp(-Math.pow(lonNorm * k, 2))

/** Where a longitude and a latitude within the band's thickness lie in the sky. */
function onBand(lonNorm: number, latFrac: number): Sample {
  // Wavy centerline — two sine waves at INTEGER multiples of 2π so the
  // curve wraps seamlessly around the full ring (no seam at lonNorm ±1).
  const centerLat =
    (Math.sin(lonNorm * Math.PI * 2.0) * 1.6 +
     Math.sin(lonNorm * Math.PI * 6.0) * 0.45) * LAT_THICKNESS * 0.55

  // Width modulation — band is wider near galactic center direction
  const widthMul = 0.30 + centerBoostAt(lonNorm, 1.4) * 1.20

  const lon = lonNorm * (LON_SPAN * 0.5)
  const lat = centerLat + latFrac * LAT_THICKNESS * widthMul

  // map to unit sphere direction
  const x = Math.cos(lon) * Math.cos(lat)
  const y = Math.sin(lat)
  const z = Math.sin(lon) * Math.cos(lat)

  // tilt the whole band diagonally across the sky
  const cosT = Math.cos(TILT)
  const sinT = Math.sin(TILT)
  return {
    x: (x * cosT - y * sinT) * RADIUS,
    y: (x * sinT + y * cosT) * RADIUS,
    z: z * RADIUS,
    t: lonNorm,
    latFrac,
  }
}

function pickPointOnBand(random: () => number): Sample {
  const u = random() * 2 - 1
  const lonNorm = Math.sign(u) * Math.pow(Math.abs(u), 0.65)

  // Gaussian latitudinal scatter
  const u1 = Math.max(random(), 1e-6)
  const u2 = random()
  const g = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
  return onBand(lonNorm, Math.max(-1.4, Math.min(1.4, g * 0.5)))
}

// ─── The haze ────────────────────────────────────────────────────────────
//
// The stars too many and too faint to tell apart: a smooth ribbon along the band,
// its light worked out at each corner of a fine grid.

const HAZE_LON = 540
const HAZE_LAT = 30
const HAZE_REACH = 1.9 // in latFrac: the light is gone well before the ribbon ends
const HAZE_LIGHT = 0.12

/** Uneven clouds, 0..1, that close on themselves around the band. */
function hazeClouds(random: () => number): (lonNorm: number, latFrac: number) => number {
  const octaves = [[34, 0.5], [76, 0.3], [170, 0.2]].map(([cells, weight]) => {
    const rows = Math.ceil(cells / 6)
    const grid = Float32Array.from({ length: cells * rows }, random)
    const at = (i: number, j: number) => grid[(((j % rows) + rows) % rows) * cells + (i % cells)]
    const soft = (x: number) => x * x * (3 - 2 * x)
    return (lonNorm: number, latFrac: number) => {
      const u = (lonNorm + 1) * 0.5 * cells, v = (latFrac + HAZE_REACH) * cells * 0.03
      const i = Math.floor(u), j = Math.floor(v), fu = soft(u - i), fv = soft(v - j)
      const low = at(i, j) * (1 - fu) + at(i + 1, j) * fu
      const high = at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu
      return weight * (low * (1 - fv) + high * fv)
    }
  })
  return (lonNorm, latFrac) =>
    THREE.MathUtils.smoothstep(octaves.reduce((sum, octave) => sum + octave(lonNorm, latFrac), 0), 0.2, 0.8)
}

let cachedHaze: THREE.BufferGeometry | null = null

function hazeGeometry(): THREE.BufferGeometry {
  if (cachedHaze) return cachedHaze
  const clouds = hazeClouds(seeded(1012))
  const warm = new THREE.Color('#c8a884')
  const mid = new THREE.Color('#989aa8')
  const cool = new THREE.Color('#7e88a4')
  const color = new THREE.Color()
  const positions: number[] = []
  const colors: number[] = []
  const index: number[] = []
  for (let i = 0; i <= HAZE_LON; i++) {
    const lonNorm = (i / HAZE_LON) * 2 - 1
    const at = Math.abs(lonNorm)
    if (at < 0.40) color.copy(warm).lerp(mid, at / 0.40)
    else           color.copy(mid).lerp(cool, (at - 0.40) / 0.60)
    for (let j = 0; j <= HAZE_LAT; j++) {
      const latFrac = ((j / HAZE_LAT) * 2 - 1) * HAZE_REACH
      const s = onBand(lonNorm, latFrac)
      const cloud = clouds(lonNorm, latFrac)
      // Dust in the plane of the disc hides the stars behind it: a dark rift that
      // wanders along the middle of the band.
      const rift = Math.exp(-Math.pow((latFrac - 0.5 * (clouds(-lonNorm, 0) - 0.5)) / 0.25, 2))
      const light = HAZE_LIGHT * (0.35 + centerBoostAt(lonNorm, 1.2) * 0.65) * dustFactor(lonNorm, latFrac)
        * Math.exp(-2 * latFrac * latFrac) * (0.3 + 1.4 * cloud) * (1 - 0.8 * rift * clouds(lonNorm, latFrac + 0.7))
      positions.push(s.x, s.y, s.z)
      colors.push(color.r * light, color.g * light, color.b * light)
      if (i < HAZE_LON && j < HAZE_LAT) {
        const a = i * (HAZE_LAT + 1) + j, b = a + HAZE_LAT + 1
        index.push(a, b, a + 1, b, b + 1, a + 1)
      }
    }
  }
  const geometry = cachedHaze = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setIndex(index)
  return geometry
}

export function MilkyWayBand() {
  // Layer 1: dense pinpricks
  const stars = useMemo(() => {
    const random = seeded(1010)
    const positions = new Float32Array(STAR_COUNT * 3)
    const colors = new Float32Array(STAR_COUNT * 3)
    const color = new THREE.Color()
    const warm    = new THREE.Color('#ffd49a')
    const peach   = new THREE.Color('#f0b888')
    const neutral = new THREE.Color('#d0c8b8')
    const cool    = new THREE.Color('#88a0c8')
    const violet  = new THREE.Color('#7060a8')
    const pink    = new THREE.Color('#c878a8')

    for (let i = 0; i < STAR_COUNT; i++) {
      const s = pickPointOnBand(random)
      positions[i * 3]     = s.x
      positions[i * 3 + 1] = s.y
      positions[i * 3 + 2] = s.z

      const at = Math.abs(s.t)
      if (at < 0.35)      color.copy(warm).lerp(peach, at / 0.35)
      else if (at < 0.60) color.copy(peach).lerp(neutral, (at - 0.35) / 0.25)
      else                color.copy(neutral).lerp(cool, (at - 0.60) / 0.40)

      const accentRoll = random()
      if (accentRoll < 0.06)      color.lerp(violet, 0.65)
      else if (accentRoll < 0.10) color.lerp(pink, 0.55)

      const centerBoost = Math.exp(-Math.pow(s.t * 1.2, 2))
      const dust = dustFactor(s.t, s.latFrac)
      const variance = Math.pow(random(), 1.5)
      const brightness = (0.32 + centerBoost * 0.55) * dust * (0.45 + 0.55 * variance)

      colors[i * 3]     = color.r * brightness
      colors[i * 3 + 1] = color.g * brightness
      colors[i * 3 + 2] = color.b * brightness
    }
    return { positions, colors }
  }, [])

  // Layer 2: bright knots — sparser, larger, brighter spots (cluster regions)
  const knots = useMemo(() => {
    const random = seeded(1011)
    const positions = new Float32Array(KNOT_COUNT * 3)
    const colors = new Float32Array(KNOT_COUNT * 3)
    const color = new THREE.Color()
    const palette = [
      new THREE.Color('#fff0c8'),
      new THREE.Color('#ffd498'),
      new THREE.Color('#e0a8a0'),
      new THREE.Color('#b0a8d0'),
      new THREE.Color('#a8c4e0'),
    ]

    for (let i = 0; i < KNOT_COUNT; i++) {
      const s = pickPointOnBand(random)
      positions[i * 3]     = s.x
      positions[i * 3 + 1] = s.y
      positions[i * 3 + 2] = s.z

      color.copy(palette[Math.floor(random() * palette.length)])
      const centerBoost = Math.exp(-Math.pow(s.t * 1.0, 2))
      const dust = dustFactor(s.t, s.latFrac)
      // knots brighter than regular stars but still dust-modulated
      const brightness = (0.55 + centerBoost * 0.60) * dust * (0.6 + 0.4 * random())

      colors[i * 3]     = color.r * brightness
      colors[i * 3 + 1] = color.g * brightness
      colors[i * 3 + 2] = color.b * brightness
    }
    return { positions, colors }
  }, [])

  return (
    <group>
      <mesh geometry={hazeGeometry()}>
        <meshBasicMaterial
          vertexColors
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          transparent
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* bright knots — cluster regions */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[knots.positions, 3]} />
          <bufferAttribute attach="attributes-color"    args={[knots.colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          {...KNOT}
          vertexColors
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          transparent
          opacity={0.85}
        />
      </points>

      {/* dense pinpricks on top */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[stars.positions, 3]} />
          <bufferAttribute attach="attributes-color"    args={[stars.colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          {...PINPRICK}
          vertexColors
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          transparent
          opacity={0.95}
        />
      </points>
    </group>
  )
}
