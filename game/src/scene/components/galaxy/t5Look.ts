// galaxy/t5Look.ts — what the player owns → what is there of each part of T5. PURE.
//
// Every part is built once at full size, and every piece of it knows with which level it
// comes. Owning more only moves the numbers below. Bar Structure and Sagittarius A* are not
// among them: home.ts.
//
// Unit-tested in src/test/engine/t5_look.test.ts.

import { UPGRADES } from '../../../engine/data';
import { levelCurve } from '../arm/armLook';
import { glideTo, type Glide } from '../../hooks/useGlide';

const NAMES = {
  rotation: 'Galactic Rotation',
  halo: 'Stellar Halo',
  gas: 'Galactic Coupling',
  fountain: 'Galactic Fountain',
  satellites: 'Satellite Galaxies',
  bubbles: 'Fermi Bubbles',
  corona: 'Hot Coronal Halo',
  bent: 'Dark Matter Halo',
} as const;
export type T5Part = keyof typeof NAMES;
const PARTS = Object.keys(NAMES) as T5Part[];

/** How many levels of each the engine sells. */
export const TOP = Object.fromEntries(PARTS.map((part) => [part, UPGRADES.find((u) => u.name === NAMES[part])!.maxLevels])) as Record<T5Part, number>;

export function t5Look(levels: Record<string, number>): Record<T5Part, number> {
  return Object.fromEntries(PARTS.map((part) => [part, Math.min(TOP[part], Math.max(0, levels[NAMES[part]] ?? 0))])) as Record<T5Part, number>;
}

/** 0..1, most of it early: half of the change is there after about a fifth of the levels. */
export function fullness(part: T5Part, level: number): number {
  const of = (l: number) => levelCurve(l, TOP[part] / 5, TOP[part]);
  return level < 1 ? Math.max(0, level) * of(1) : of(level);
}

/** With which level each of `many` pieces comes, in order: `first` of them with the first
 *  level, at least one with every other, and more of them early. */
export function comesWith(part: T5Part, first: number, many: number): number[] {
  const top = TOP[part], spare = many - first - (top - 1), began = fullness(part, 1), comes: number[] = [];
  for (let level = 1; level <= top; level++) {
    const until = first + (level - 1) + Math.round((Math.max(0, spare) * (fullness(part, level) - began)) / (1 - began));
    while (comes.length < Math.min(many, until)) comes.push(level);
  }
  while (comes.length < many) comes.push(top);
  return comes;
}

/** Of a part with levels, in levels; of what is bought once, 0 to 1. */
export interface Shown {
  /** What is there now. */
  now: number;
  /** Follows more slowly: what came since then is still new, and has a little more light than
   *  it will keep, so that one sees what has come. */
  settled: number;
}

/** Seconds for one of these to come. A level of the others glides in. */
const ARRIVES: Partial<Record<T5Part, number>> = { satellites: 5, bubbles: 9, corona: 10, bent: 11 };
const GLIDE_SECONDS = 2.5, SETTLE_SECONDS = 12;

/** Brings the look to what is owned. What a save brought along is there from the start. */
export class T5Shown {
  readonly look = {} as Record<T5Part, Shown>;
  private readonly glides = {} as Record<T5Part, { now: Glide; settled: Glide }>;
  private aims = t5Look({});
  private begun = false;

  constructor() {
    for (const part of PARTS) {
      this.look[part] = { now: 0, settled: 0 };
      this.glides[part] = { now: { now: 0, speed: 0 }, settled: { now: 0, speed: 0 } };
    }
  }

  step(levels: Record<string, number>, dt: number): void {
    const aims = t5Look(levels);
    for (const part of PARTS) {
      const shown = this.look[part], glide = this.glides[part], aim = aims[part], seconds = ARRIVES[part];
      if (!this.begun || aim < this.aims[part]) {
        for (const g of [glide.now, glide.settled]) Object.assign(g, { now: aim, speed: 0 });
      } else if (seconds) {
        // Several bought in a hurry come together.
        glide.now.now = glide.settled.now = Math.min(aim, shown.now + (dt / seconds) * Math.max(1, aim - shown.now));
      } else {
        glideTo(glide.now, aim, GLIDE_SECONDS, dt);
        glideTo(glide.settled, aim, SETTLE_SECONDS, dt);
      }
      shown.now = glide.now.now;
      shown.settled = glide.settled.now;
    }
    this.aims = aims;
    this.begun = true;
  }

  /** As much is there as with that other one, this very moment. */
  follow({ look }: T5Shown): void {
    for (const part of PARTS) Object.assign(this.look[part], look[part]);
  }
}
