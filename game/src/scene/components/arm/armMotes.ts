// arm/armMotes.ts — the motes a tap in T4 sends into the arm. PURE.
//
// A tap writes where each of its motes starts and which way it goes; from then on only its
// age moves, and the shader does the rest (VS_MOTES in armTapShaders.ts). No mote is ever
// cut short: with all of them on their way, a tap sends as many as there is room for.
//
// Unit-tested in src/test/engine/arm_touches.test.ts.

import { MathUtils, Vector3 } from 'three';
import type { Rgb } from '../../feedback/mote';
import { gaussian } from '../seeded';
import { HII } from './armBuffers';
import { armPoint } from './armMath';
import { laneAt, type Touch } from './armTouches';

const { lerp } = MathUtils;

/** Enough for the fastest tapping with everything owned. */
export const MOTES = 460;
/** As many as shine at their full light together. */
const FULLY_LIT = 90;
/** Seconds between one birth of stars and the next, however fast the tapping. */
const BIRTH_GAP = 0.35;

const EMBER: Rgb = [2.0, 0.74, 0.14], NEWBORN: Rgb = [2.5, 0.12, 0.5];
const OLD_STAR: Rgb = [1.7, 0.92, 0.32], CLOUD_GAS: Rgb = [0.35, 0.85, 1.7], REDDENED: Rgb = [1.9, 0.36, 0.1], HOT_STAR: Rgb = [0.8, 1.1, 1.9];

/** The kinds of mote, as VS_MOTES tells them apart. */
const INTO_ARM = 0, ROUND_CENTER = 1, IN_PLACE = 2;

/** What the player's upgrades make of a tap. */
export interface TapPower {
  /** 0..1, Proper Motion: more motes, carried farther. */
  motion: number;
  /** 0..1, Sagittarius B2: they are stars being born, in the pink of their own gas. */
  born: number;
  /** 1, or less for reduced motion. */
  reach: number;
}

const between = (a: number, b: number) => a + (b - a) * Math.random();
const blend = (a: Rgb, b: Rgb, k: number): Rgb => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const out = new Vector3();

export class ArmMotes {
  readonly from = new Float32Array(MOTES * 3);
  readonly burst = new Float32Array(MOTES * 3);
  readonly path = new Float32Array(MOTES * 4);
  readonly look = new Float32Array(MOTES * 4);
  /** x: the seconds it lives. The rest as in the shader. */
  readonly time = new Float32Array(MOTES * 4);
  readonly age = new Float32Array(MOTES);
  /** How many are on their way or waiting to set out. */
  alive = 0;
  /** Of its full light, what each has. Many at once share it, or fast tapping would fill
   *  the dark around them with their glow. */
  share = 1;
  /** Set by a tap, for whoever uploads what it wrote. */
  sent = false;
  private untilStars = 0;

  step(dt: number): void {
    this.alive = 0;
    for (let i = 0; i < MOTES; i++) {
      if (this.age[i] >= this.time[i * 4]) continue;
      this.age[i] += dt;
      this.alive++;
    }
    this.share += (Math.min(1, FULLY_LIT / Math.max(1, this.alive)) - this.share) * Math.min(1, dt * 6);
    this.untilStars -= dt;
  }

  /** Everything one tap sends out from `hit`. `s`: the stretch of arm that takes it in. */
  tap(touch: Touch, hit: Vector3, s: number, power: TapPower): void {
    const count = 9 + Math.round(9 * power.motion);
    const tint = blend(EMBER, NEWBORN, power.born);
    const births = this.untilStars <= 0 && (touch.what === 'region' || touch.what === 'dust');
    if (births) this.untilStars = BIRTH_GAP;
    switch (touch.what) {
      case 'center':
        return this.around(count, hit, OLD_STAR, power, 1, 0);
      case 'nucleus':
        // Gas from around it, falling in.
        for (let i = 0; i < count; i++) {
          const a = Math.random() * Math.PI * 2, r = between(4, 8);
          this.around(1, out.set(Math.cos(a) * r, between(-0.4, 0.8), Math.sin(a) * r), tint, power, 0.08, 0);
        }
        return;
      case 'sgrB2':
        return this.around(count, hit, tint, power, 0.75, power.born);
      case 'region': {
        const h = HII[touch.region];
        if (births) this.star(armPoint(h.s + between(-0.7, 0.7) * h.size, h.n + between(-0.12, 0.12) * h.size, 0.1), HOT_STAR, 0, 0.8, 0, 3.6);
        return this.along(count, hit, h.s, tint, power, power.born);
      }
      case 'dust':
        for (let i = 0; births && i < 6; i++) {
          const at = touch.s + between(-3.4, 3.4);
          this.star(armPoint(at, laneAt(at) + between(-0.1, 0.1), 0.06), REDDENED, 1, between(0.3, 0.5), between(0.25, 1.1), between(2.4, 3.4));
        }
        return this.along(count - 2, hit, touch.s, tint, power, power.born);
      case 'globular': case 'dwarf':
        return this.along(count, hit, s, OLD_STAR, power, 0);
      case 'cloud':
        return this.along(count, hit, s, CLOUD_GAS, power, power.born);
      default:
        return this.along(count, hit, s, tint, power, power.born);
    }
  }

  /** Into the arm at s, and along it: most of them inward, the way the wave of a tap runs
   *  both ways. */
  private along(count: number, from: Vector3, s: number, tint: Rgb, { motion, reach }: TapPower, born: number): void {
    for (let i = 0; i < count; i++) {
      const slot = this.free();
      if (slot < 0) return;
      const far = between(4, 15) * (1 + 1.3 * motion) * reach * (Math.random() < 0.68 ? 1 : -1);
      this.write(slot, from, tint, between(0.34, 0.54), between(1.7, 2.7), born, INTO_ARM, reach);
      this.path.set([s + between(-1.5, 1.5), far, 0.2 + gaussian(Math.random) * 0.42, between(0.1, 0.5)], slot * 4);
    }
  }

  /** Round the center, the way everything there goes, ending `inward` of the way out they
   *  started. */
  private around(count: number, from: Vector3, tint: Rgb, { reach }: TapPower, inward: number, born: number): void {
    for (let i = 0; i < count; i++) {
      const slot = this.free();
      if (slot < 0) return;
      const r = Math.hypot(from.x, from.z) + between(-0.6, 0.6);
      this.write(slot, from, tint, between(0.28, 0.42), between(1.7, 2.6), born, ROUND_CENTER, reach);
      this.path.set([r, r * inward * between(0.75, 1), Math.atan2(from.z, from.x), between(1.3, 2.6) * reach], slot * 4);
    }
  }

  /** A star lit in place, after a wait: in its own color, and in time blue-white if `born`. */
  private star(at: [number, number, number], tint: Rgb, born: number, size: number, wait: number, lives: number): void {
    const slot = this.free();
    if (slot < 0) return;
    this.write(slot, out.set(...at), tint, size, lives, born, IN_PLACE, 0);
    this.age[slot] = -wait;
  }

  private free(): number {
    for (let i = 0; i < MOTES; i++) if (this.age[i] >= this.time[i * 4]) return i;
    return -1;
  }

  private write(slot: number, from: Vector3, tint: Rgb, size: number, lives: number, born: number, kind: number, reach: number): void {
    const thrown = between(1.2, 3.6) * reach, a = Math.random() * Math.PI * 2;
    this.from.set([from.x, from.y, from.z], slot * 3);
    this.burst.set([Math.cos(a) * thrown, between(0, 0.8) * thrown, Math.sin(a) * thrown], slot * 3);
    this.look.set([...tint, size], slot * 4);
    this.time.set([lives, Math.random(), kind, born], slot * 4);
    this.age[slot] = 0;
    this.sent = true;
  }
}
