// scene/feedback/tapGlows.ts — the soft light under the finger. PURE.
//
// A tap tops the light at its spot up to full instead of adding to it, so a dozen
// taps a second keep one spot lit and never burn it white.
//
// Unit-tested in src/test/engine/tap_glows.test.ts.

import { MathUtils, Vector4, type Vector3 } from 'three';

const { smoothstep } = MathUtils;

/** Seconds for a glow to come up, and until it is gone. */
export const GLOW_RISE = 0.08;
export const GLOW_SECONDS = 0.6;

/** Light across a glow, where d is the squared distance from its middle, 1 at its
 *  edge. It thins out steeply at first and then ever more gently: a rounder curve
 *  shows as a ball. */
export const GLOW_FALLOFF = 'pow(max(0.0, 1.0 - sqrt(d)), 5.0)';
const falloff = (away: number) => Math.max(0, 1 - away) ** 5;

/** How a glow comes and goes, by its age in seconds. */
export const GLOW_FADE = `smoothstep(0.0, ${GLOW_RISE}, age) * (1.0 - smoothstep(${GLOW_RISE}, ${GLOW_SECONDS}, age))`;
const fall = (age: number) => 1 - smoothstep(age, GLOW_RISE, GLOW_SECONDS);

export class TapGlows {
  /** Per slot: where the tap landed, and in w the seconds since. */
  readonly at: Vector4[];
  /** Per slot: what the tap had to add for its spot to be fully lit, 0..1. */
  readonly strength: Float32Array;
  private next = 0;
  private readonly width: number;

  /** @param width across one glow, in world units */
  constructor(slots: number, width: number) {
    this.at = Array.from({ length: slots }, () => new Vector4(0, 0, 0, 9));
    this.strength = new Float32Array(slots);
    this.width = width;
  }

  /** Returns the slot the tap was given. */
  tap(p: Vector3): number {
    let lit = 0;
    this.at.forEach((g, i) => {
      const away = (2 * Math.hypot(p.x - g.x, p.y - g.y, p.z - g.z)) / this.width;
      lit += this.strength[i] * fall(g.w) * falloff(away);
    });
    const slot = this.next;
    this.at[slot].set(p.x, p.y, p.z, 0);
    this.strength[slot] = Math.max(0, 1 - lit);
    this.next = (slot + 1) % this.at.length;
    return slot;
  }

  update(dt: number): void {
    for (const g of this.at) g.w = Math.min(9, g.w + dt);
  }

  /** How bright a slot's glow is, 0..1. */
  light(slot: number): number {
    const age = this.at[slot].w;
    return this.strength[slot] * smoothstep(age, 0, GLOW_RISE) * fall(age);
  }
}
