// scene/feedback/mote.ts — one mote of a tap, and what makes a tap stronger.

import type * as THREE from 'three'

export type Rgb = readonly [number, number, number]

/** What the player's own upgrades make of a tap. */
export interface TapPower {
  /** Motes on top of particlesPerTap. */
  more: number
  /** Seconds of its path a mote drags behind it as a streak, and how large it is. */
  trail: number
  size: number
  /** 0..1, from embers to the full colour and flash. */
  heat: number
  flash: number
  /** As many flashes as may be at full light at once. More of them share it, or fast
   *  tapping would burn the target out. */
  flashes: number
}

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
  /** Its own colours, if not those of the tier. */
  tint: { far: Rgb; near: Rgb } | null
  /** For its first `carriedFor` seconds a mote goes where this puts it (by the shared
   *  clock and its age); after that it falls, with the speed it had. */
  carry: ((time: number, age: number, out: THREE.Vector3) => void) | null
  carriedFor: number
}
