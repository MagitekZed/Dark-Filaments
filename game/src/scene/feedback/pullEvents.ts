// pullEvents.ts — Click → particle-pull event queue.
//
// T1UIChrome captures pointerup screen coordinates and calls firePull.
// PullParticles (mounted inside the Canvas) drains the queue each frame,
// converts the screen coords to a world-space spawn point via camera
// raycasting, and emits a small burst of particles at that location.
// Each particle then drifts in its own random direction while gravity
// from the Sun bends its path inward.
//
// Producer (T1UIChrome) lives outside the Canvas tree; consumer
// (PullParticles) lives inside it. A module-level queue is the simplest
// shared channel.

export interface PullEvent {
  /** Viewport-relative x in CSS pixels. */
  screenX: number
  /** Viewport-relative y in CSS pixels. */
  screenY: number
}

let queue: Array<PullEvent & { at: number }> = []

// A tap nobody drew promptly is dropped. Without this, taps made while no scene
// is listening (the T1→T2 cinematic, a tier with no tap effect) pile up and all
// burst at once when the next scene mounts.
const STALE_MS = 250

export function firePull(screenX: number, screenY: number): void {
  queue.push({ screenX, screenY, at: performance.now() })
}

export function consumePulls(): PullEvent[] {
  if (queue.length === 0) return []
  const now = performance.now()
  const out = queue.filter((e) => now - e.at < STALE_MS)
  queue = []
  return out
}
