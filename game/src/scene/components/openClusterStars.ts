// components/openClusterStars.ts — the star table of the T2 open cluster. PURE.
// Shared by the T2 scene and by its small copy inside the T3 dwarf.

/** Its place in the T2 scene: just below the sun, where every screen shape always
 *  looks. It turns about its own middle, so the tables below are built around zero. */
export const OPEN_CLUSTER = { center: [-4.6, -5.4, 3.1] as [number, number, number], radius: 3.6, starCount: 45, seed: 1 };
/** What is left of the molecular cloud that made it: the main cloud, and two loose
 *  pockets not yet collapsed into stars. */
export function clusterClouds(radius: number) {
  const at = (dx: number, dy: number, dz: number): [number, number, number] => [dx * radius, dy * radius, dz * radius];
  return {
    main: { position: at(0, 0, 0), scale: radius * 1.9, particleCount: 72, subBlobs: 9, innerColor: '#a890d0', midColor: '#5070b8', outerColor: '#283878' },
    pocket1: { position: at(0.58, 0.22, -0.33), scale: radius * 0.9, particleCount: 28, subBlobs: 4, innerColor: '#c0a8e0', midColor: '#7088c0', outerColor: '#304878' },
    pocket2: { position: at(-0.53, -0.18, 0.27), scale: radius * 0.7, particleCount: 24, subBlobs: 4, innerColor: '#9080c0', midColor: '#5060a0', outerColor: '#283060' },
  };
}
export const CLUSTER_CLOUD_OPACITY = 0.3;

/** Name of the group that turns. */
export const OPEN_CLUSTER_NAME = 'open-cluster';

export function hash01(x: number): number {
  const y = Math.sin(x) * 43758.5453
  return y - Math.floor(y)
}

// Young-cluster palette — biased toward blue-white (hot O/B/A members)
// with a smattering of yellow-orange evolved members. Temperatures
// roughly map: 0 = red dwarf, 1 = O-type.
const CLUSTER_TEMP_BIAS = [0.55, 0.60, 0.65, 0.72, 0.78, 0.85, 0.85, 0.90, 0.90, 0.95]

// Color lookup for a temperature value — pale-blue-white spectrum.
function colorFromTemp(t: number, brightness: number): [number, number, number] {
  if (t < 0.45) {
    // K-type orange (rare in young clusters)
    return [brightness * 1.0, brightness * 0.78, brightness * 0.55]
  } else if (t < 0.60) {
    // G-type sun-yellow
    return [brightness * 1.0, brightness * 0.94, brightness * 0.75]
  } else if (t < 0.75) {
    // F-type white
    return [brightness * 1.0, brightness * 0.98, brightness * 0.92]
  } else if (t < 0.88) {
    // A-type blue-white
    return [brightness * 0.92, brightness * 0.96, brightness * 1.05]
  } else {
    // B/O-type hot blue
    return [brightness * 0.78, brightness * 0.88, brightness * 1.15]
  }
}

export interface ClusterSpec {
  radius: number
  starCount: number
  seed: number
}

export function clusterStars({ radius, starCount, seed }: ClusterSpec) {
  const pos = new Float32Array(starCount * 3)
  const tcol = new Float32Array(starCount * 3)
  const dur = new Float32Array(starCount)

  for (let i = 0; i < starCount; i++) {
    // Position: spherical distribution biased toward center via cube
    // root sampling (uniform volume → roughly Plummer-like density).
    const r = radius * Math.pow(hash01(seed * 13 + i * 7.1), 0.45)
    const phi = hash01(seed * 17 + i * 3.7) * Math.PI * 2
    const cosTheta = hash01(seed * 19 + i * 5.3) * 2 - 1
    const sinTheta = Math.sqrt(1 - cosTheta * cosTheta)

    pos[i * 3 + 0] = r * sinTheta * Math.cos(phi)
    pos[i * 3 + 1] = r * sinTheta * Math.sin(phi) * 0.7  // slight vertical squash
    pos[i * 3 + 2] = r * cosTheta

    // Temperature pulled from the young-cluster biased palette.
    const tIdx = Math.floor(hash01(seed * 23 + i * 2.9) * CLUSTER_TEMP_BIAS.length)
    const t = CLUSTER_TEMP_BIAS[Math.min(tIdx, CLUSTER_TEMP_BIAS.length - 1)]
    // Brightness strongly biased: most members dim pinpricks, only
    // a few notable beacons.
    const baseline = 0.30 + hash01(seed * 29 + i * 1.7) * 0.40   // 0.30 – 0.70
    const beacon   = Math.pow(hash01(seed * 41 + i * 9.5), 4) * 2.20  // ~0 mostly, up to ~2.2
    const brightness = baseline + beacon
    const c = colorFromTemp(t, brightness)
    tcol[i * 3 + 0] = c[0]
    tcol[i * 3 + 1] = c[1]
    tcol[i * 3 + 2] = c[2]

    // Per-particle fade-in duration in seconds (3 to 15s) — random
    // so members "wake up" at different times during the transition.
    dur[i] = 3 + hash01(seed * 47 + i * 1.3) * 12
  }
  return { positions: pos, targetColors: tcol, fadeDurations: dur }
}
