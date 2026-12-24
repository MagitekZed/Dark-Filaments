// pullEvents.ts — Click → particle-pull event queue.
//
// CosmicCanvas (and the dev auto-tap) calls firePull with a tap's screen
// coordinates. The scene that owns the taps (tapOwner.ts) drains the queue each
// frame and answers there: what was touched, and motes from PullParticles, or in
// T4 from the arm's own. The chrome listens too, to show the tap word at the
// same spot.
//
// Producers live outside the Canvas tree and the burst inside it. A
// module-level queue is the simplest shared channel.

export interface PullEvent {
  /** Viewport-relative x in CSS pixels. */
  screenX: number
  /** Viewport-relative y in CSS pixels. */
  screenY: number
  /** Made with a finger, which hides what is under it. */
  touch: boolean
}

let queue: Array<PullEvent & { at: number }> = []

// A tap nobody drew promptly is dropped. Without this, taps made while no scene
// is listening (a tier with no tap effect) pile up and all
// burst at once when the next scene mounts.
const STALE_MS = 250

const listeners = new Set<(e: PullEvent) => void>()

export function firePull(screenX: number, screenY: number, touch = false): void {
  const e = { screenX, screenY, touch }
  queue.push({ ...e, at: performance.now() })
  for (const hear of listeners) hear(e)
}

/** Hears every tap as it is made. Returns how to stop. */
export function onPull(hear: (e: PullEvent) => void): () => void {
  listeners.add(hear)
  return () => void listeners.delete(hear)
}

export function consumePulls(): PullEvent[] {
  if (queue.length === 0) return []
  const now = performance.now()
  const out = queue.filter((e) => now - e.at < STALE_MS)
  queue = []
  return out
}
