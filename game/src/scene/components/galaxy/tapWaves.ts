// galaxy/tapWaves.ts — the light that runs out through the disc from where it is tapped. PURE.
//
// A real disc rings, too: the stars of ours still carry a wave, perhaps from the last passage of
// the Sagittarius Dwarf (Antoja 2018). Here it is light alone, and nothing is moved by it.
//
// At most one new wave leaves in GAP seconds, so that a place is never lit more than about
// twice a second, and none is cut off on its way. Quicker taps strengthen the newest one, to a
// limit, and all together they share one amount of light.
//
// Galactic Coupling carries a wave farther: from a part of the disc to beyond its rim, into the
// gas out there. With less movement nothing runs: the place and what is around it light up.
//
// Unit-tested in src/test/engine/t5_tap.test.ts.

import { MathUtils, Vector3, type Vector4 } from 'three';
import { DISC } from './galaxyMath';
import { fullness, TOP } from './t5Look';

const { lerp, smoothstep } = MathUtils;

/** Units a second. The disc is some 13 across. */
const SPEED = 4.6;
const RISES = 0.2;
const GAP = 0.4;
const BOOST = 0.04, MOST = 1.08;
/** Of the light one wave has at its brightest, what all of them may have together. */
const TOGETHER = 1.1;
/** How deep the front is, in units: a soft beginning and a longer end. */
const AHEAD = 0.35, BEHIND = 0.5;
/** With less movement: how far around the place it is light, and for how long. */
const AROUND = 1.0, LIGHT_FOR = 1.1;
/** Two taps closer than this are one place then. */
const SAME = 1;
/** Where the disc's edge is for the hot gas around it. */
const RIM = DISC.edge + 0.6;

/** What a level of Galactic Coupling does to a wave: how far it goes, how well it keeps its
 *  light on the way, and how bright a second one is that comes behind it. */
export function carried(level: number): { reach: number; keeps: number; second: number } {
  const full = fullness('gas', level);
  return { reach: 3.4 + 3.8 * full + 3 * (level / TOP.gas), keeps: full, second: 0.45 * smoothstep(level, 5, 13) };
}

interface Wave { age: number; peak: number; reach: number; keeps: number }

export class DiscWaves {
  /** For the shaders: how deep a front is before and behind, and the light of a second one. */
  readonly front = new Vector3(AHEAD, BEHIND, 0);
  /** How much light has come to the rim just now, 0..1. */
  atRim = 0;
  private readonly waves: Array<Wave | null>;
  private newest = 0;
  private sinceNew = Infinity;
  private still = false;
  /** Of its full light, what each has. */
  private share = 1;
  private level = 0;
  /** Per wave: where it began (x, z), how far it has got, how bright it is. */
  private readonly out: Vector4[];

  constructor(out: Vector4[]) {
    this.out = out;
    this.waves = out.map(() => null);
  }

  /** @param strength 1, or less for a tap beside the disc
   *  @param far of the way it would go, 0 to 1 */
  tap(x: number, z: number, strength = 1, far = 1): void {
    const { keeps, ...full } = carried(this.level), reach = full.reach * far;
    if (this.still) {
      const near = this.waves.findIndex((w, i) => w && Math.hypot(this.out[i].x - x, this.out[i].y - z) < SAME);
      if (near >= 0) this.waves[near]!.age = Math.min(this.waves[near]!.age, RISES);
      if (near >= 0) return;
    }
    const latest = this.waves[this.newest], free = this.waves.indexOf(null);
    if (!this.still && latest && (this.sinceNew < Math.max(GAP, reach / SPEED / this.waves.length) || free < 0)) {
      latest.peak = Math.max(latest.peak, Math.min(MOST * strength, latest.peak + BOOST));
      return;
    }
    if (free < 0) return;
    this.newest = free;
    this.sinceNew = 0;
    this.waves[free] = { age: 0, peak: strength, reach, keeps };
    this.out[free].set(x, z, 0, 0);
  }

  step(dt: number, level: number, still: boolean): void {
    if (still !== this.still) this.waves.fill(null);
    this.still = still;
    this.level = level;
    this.sinceNew += dt;
    const { keeps, second } = carried(level), around = AROUND * (1 + 0.8 * keeps);
    this.front.set(still ? around : AHEAD, still ? around : BEHIND, still ? 0 : second);
    let sum = 0, rim = 0;
    this.waves.forEach((w, i) => {
      const o = this.out[i];
      o.w = 0;
      if (!w) return;
      w.age += dt;
      const q = still ? w.age / (4 * LIGHT_FOR) : (SPEED * w.age) / w.reach;
      if (q >= 1) {
        this.waves[i] = null;
        return;
      }
      o.z = still ? 0 : SPEED * w.age;
      // It dims as it spreads, less so the better it is carried.
      const fades = still ? Math.exp(-Math.max(0, w.age - RISES) / LIGHT_FOR) * (1 - smoothstep(q, 0.6, 1)) : (1 - q ** lerp(1.8, 2.7, w.keeps)) ** 1.4;
      o.w = w.peak * smoothstep(w.age, 0, RISES) * fades;
      sum += o.w;
      const over = o.z - (RIM - Math.hypot(o.x, o.y));
      rim = Math.max(rim, o.w * smoothstep(over, 0, 0.8));
    });
    this.share += (Math.min(1, TOGETHER / Math.max(sum, 1e-6)) - this.share) * Math.min(1, 16 * dt);
    for (const o of this.out) o.w *= this.share;
    this.atRim = still ? 0 : Math.min(1, 1.6 * rim * this.share);
  }

  /** Whether any light is on its way. */
  get lit(): boolean {
    return this.out.some((o) => o.w > 0);
  }

  /** The light of all of them at a place in the disc, as waveAt in tapShaders.ts has it. */
  at(x: number, z: number): number {
    const { x: ahead, y: behind } = this.front;
    return Math.min(1, this.out.reduce((sum, o) => {
      const d = Math.hypot(x - o.x, z - o.y) - o.z;
      return sum + o.w * Math.exp(-((d / (d > 0 ? ahead : behind)) ** 2));
    }, 0));
  }
}
