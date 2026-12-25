// galaxy/t5Look.ts — what the player owns → how far each part of T5 is there. PURE.
//
// Every part is built once at full size; owning more only moves these numbers. Bar
// Structure and Sagittarius A* are not among them: components/Galaxy.tsx.
//
// Unit-tested in src/test/engine/t5_look.test.ts.

import { levelCurve } from '../arm/armLook';
import { glideTo, type Glide } from '../../hooks/useGlide';

/** Those with many levels: 0..1. */
const STACKED = {
  rotation: 'Galactic Rotation',
  halo: 'Stellar Halo',
  gas: 'Galactic Coupling',
  fountain: 'Galactic Fountain',
} as const;
/** Those bought once: 0 or 1. */
const NAMED = {
  bubbles: 'Fermi Bubbles',
  corona: 'Hot Coronal Halo',
  bent: 'Dark Matter Halo',
} as const;

export type T5Part = keyof typeof STACKED | keyof typeof NAMED | 'satellites';
export const SATELLITE_LEVELS = 5;
const TOP = 99;
/** Half of the change is there at about this level, two thirds at twice as many. */
const HALF = 20;

export function t5Look(levels: Record<string, number>): Record<T5Part, number> {
  const level = (name: string) => levels[name] ?? 0;
  const look = { satellites: Math.min(SATELLITE_LEVELS, Math.max(0, level('Satellite Galaxies'))) } as Record<T5Part, number>;
  for (const [part, name] of Object.entries(STACKED)) look[part as keyof typeof STACKED] = levelCurve(level(name), HALF, TOP);
  for (const [part, name] of Object.entries(NAMED)) look[part as keyof typeof NAMED] = level(name) >= 1 ? 1 : 0;
  return look;
}

/** How far a part is there now. */
export interface Shown {
  now: number;
  /** As it was before the last purchase: whatever came since is new. */
  before: number;
  /** 1 as something new comes, then slowly 0: it has a little more light than it will keep,
   *  so that one sees what has come. */
  notice: number;
}

/** Seconds for one of these to come. A level of the others glides in. */
const ARRIVES: Partial<Record<T5Part, number>> = { satellites: 5, bubbles: 9, corona: 10, bent: 11 };
const GLIDE_SECONDS = 2.5, NOTICE_RISES = 0.8, NOTICE_FADES = 4;

/** Brings the look to what is owned. What a save brought along is there from the start. */
export class T5Shown {
  readonly look: Record<T5Part, Shown>;
  private readonly glides = {} as Record<T5Part, Glide>;
  private readonly aims: Record<T5Part, number>;
  private readonly fresh = {} as Record<T5Part, number>;
  private begun = false;

  constructor() {
    this.aims = t5Look({});
    this.look = {} as Record<T5Part, Shown>;
    for (const part of Object.keys(this.aims) as T5Part[]) {
      this.look[part] = { now: 0, before: 0, notice: 0 };
      this.glides[part] = { now: 0, speed: 0 };
      this.fresh[part] = Infinity;
    }
  }

  step(levels: Record<string, number>, dt: number): void {
    const aims = t5Look(levels);
    for (const part of Object.keys(aims) as T5Part[]) {
      const shown = this.look[part], glide = this.glides[part], aim = aims[part], seconds = ARRIVES[part];
      if (!this.begun || aim < this.aims[part]) {
        glide.now = shown.now = shown.before = aim;
        glide.speed = 0;
        this.fresh[part] = Infinity;
      } else if (aim > this.aims[part]) {
        // Levels bought in a hurry are all new together.
        if (shown.notice < 0.3) shown.before = this.aims[part];
        this.fresh[part] = 0;
      }
      this.aims[part] = aim;
      // Several bought in a hurry come together.
      if (seconds) shown.now = Math.min(aim, shown.now + (dt / seconds) * Math.max(1, aim - shown.now));
      else {
        glideTo(glide, aim, GLIDE_SECONDS, dt);
        shown.now = glide.now;
      }
      const age = (this.fresh[part] += dt);
      shown.notice = Math.min(1, age / NOTICE_RISES) * Math.exp(-Math.max(0, age - NOTICE_RISES) / NOTICE_FADES);
      if (shown.notice < 0.003) shown.notice = 0;
    }
    this.begun = true;
  }
}
