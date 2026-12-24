// scene/feedback/mote.ts — one mote of a tap, and what makes a tap stronger.

import * as THREE from 'three'

export type Rgb = readonly [number, number, number]
export const blend = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]

/** Of a mote far from what it falls toward, and as it arrives. */
export interface Tint {
  far: Rgb
  near: Rgb
}
/** Warm gold, heated to white as it falls in. */
export const GOLD: Tint = { far: [0.98, 0.78, 0.40], near: [1.00, 0.98, 0.90] }
export const BLUE_WHITE: Rgb = [0.82, 0.94, 1.05]

/** What the player's own upgrades make of a tap. */
export interface TapPower {
  /** Motes on top of particlesPerTap. */
  more: number
  /** Seconds of its path a mote drags behind it as a streak, and how large it is. */
  trail: number
  size: number
  /** Its motes' colours, and those of the flashes they end in, if not the tier's own. */
  tint?: Tint
  flashColor?: Rgb
  /** Light and size of the flashes, as a share of the tier's own. */
  flash: number
  /** As many flashes as may be at full light at once. More of them share it, or fast
   *  tapping would burn the target out. */
  flashes: number
  /** How the light of a mote goes with its age in seconds, if it is not steady. */
  beat?: (age: number) => number
  /** 0..1, from every mote going its own way to all of a burst side by side. */
  together: number
}

/** By chance: for how a mote sets out. */
export const between = (a: number, b: number): number => a + (b - a) * Math.random()
export const anyWay = (out: THREE.Vector3): THREE.Vector3 => out.set(between(-1, 1), between(-1, 1), between(-1, 1))

export interface Mote {
  alive: boolean
  pos: THREE.Vector3
  vel: THREE.Vector3
  /** Wall-clock seconds when this particle was spawned. Used to pick
   *  the "oldest" particle when the soft cap is exceeded. */
  spawnTime: number
  /** 0 when not fading; otherwise the wall-clock time the fade-out began. */
  fadeStart: number
  /** 0 when not flashing. When a particle reaches absorbRadius it
   *  transitions to a flash state instead of immediately vanishing —
   *  position locks, gravity stops, brightness ramps up to a peak,
   *  then the particle despawns at the end of
   *  FLASH_DURATION. */
  flashStart: number
  /** Per-particle scintillation phase (radians) so adjacent particles
   *  twinkle independently. */
  twinklePhase: number
  /** Per-particle scintillation angular frequency (rad/sec). Different
   *  per particle so the burst's shimmer isn't visually synchronised. */
  twinkleFreq: number
  /** Its own colour far out, if it came from something that has one. */
  tint: Rgb | null
  /** For its first `carriedFor` seconds a mote goes where this puts it (by the shared
   *  clock and its age); after that it falls, with the speed it had. */
  carry: ((time: number, age: number, out: THREE.Vector3) => void) | null
  carriedFor: number
}

/** No mote leaves what carried it faster than this. */
const FASTEST_START = 6
const WAS = new THREE.Vector3()

/** One frame of a mote that is still carried. */
export function stepCarried(m: Mote, time: number, age: number, dt: number): void {
  if (!m.carry) return
  WAS.copy(m.pos)
  m.carry(time, Math.min(age, m.carriedFor), m.pos)
  // Let go somewhere within this frame, it falls on as fast as it was in the last whole one.
  if (age >= m.carriedFor) m.carry = null
  else m.vel.subVectors(m.pos, WAS).divideScalar(Math.max(dt, 1e-3)).clampLength(0, m.carriedFor < Infinity ? FASTEST_START : Infinity)
}
