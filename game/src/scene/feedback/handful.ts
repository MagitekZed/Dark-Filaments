// scene/feedback/handful.ts — the handful of motes a tap throws in T5 and T6. PURE.
//
// A tap writes down where each mote sets out, where it is thrown and where it lands. From then on only
// its age moves, and the shader does the rest (handfulMesh.ts), by one formula for all of them: it hangs
// where it was thrown to, drifting on a little, falls faster and faster, and ends in a flash that leaves a
// star. The handful is as large as the hand, not as the galaxy. No mote is ever cut short.
//
// What each touched thing sends: tapSends.ts of each tier. T1 to T4 have motes of their own, which all
// fall to one body or into one arm.
//
// Unit-tested in src/test/engine/handful.test.ts.

import { Vector3 } from 'three';
import type { Rgb } from './mote';

/** One mote. Lengths are in the units of the scene, times in seconds. */
export interface Sent {
  from: Vector3;
  /** How far it is flung before it falls. */
  thrown: Vector3;
  /** How it drifts on while it hangs, in units a second. At rest a handful would stand in the air like confetti. */
  drift?: Vector3;
  land: Vector3;
  /** The last stretch of its way, along an arm or a lane. */
  slide?: Vector3;
  seconds: number;
  wait?: number;
  /** In how many seconds it comes up: at once under the finger, softly out of nothing. */
  comes?: number;
  /** How long it hangs before it falls, and how soon the throw has spent itself. */
  pow: number;
  k: number;
  /** How much nearer to the eye it lands than it sets out. Less than 1 evens out what perspective would
   *  make of its speed. */
  near?: number;
  tint: Rgb;
  /** The radius of its head. */
  size: number;
  /** Seconds of its way that its tail covers once it falls. With 0 it does not fly but stands where it is
   *  (standing). */
  trail: number;
  /** How strongly it flashes as it lands, and how long it is a star then. With neither it goes out on the
   *  last of its way. */
  flash: number;
  star: number;
  /** As a star it keeps its color, and does not turn blue-white. */
  keepsColor?: boolean;
  onLand?: () => void;
}

/** How long a flash is. */
export const FLASH = 0.1;
const AT_ONCE = 0.06;
/** All flashes together have the light of so many. */
const FLASHES = 3;
/** Of a slot nobody has. */
const NEVER = 1e6;

const smooth = (from: number, to: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
/** How bright a star is so many seconds after its mote landed: as in the shader. */
const starlight = (since: number, lives: number): number => (lives > 0 ? smooth(0.04, 0.2, since) * (1 - smooth(0.35, 1, since / lives)) : 0);

export class Handful {
  readonly from: Float32Array;
  readonly thrown: Float32Array;
  readonly drift: Float32Array;
  readonly land: Float32Array;
  /** And the seconds in which it comes up. */
  readonly slide: Float32Array;
  /** Color, and the radius of the head. */
  readonly look: Float32Array;
  /** Seconds it flies and then is a star, how strongly it flashes, whether it keeps its color. */
  readonly time: Float32Array;
  /** pow, k, near, trail. */
  readonly kind: Float32Array;
  readonly age: Float32Array;
  /** Of its full light, what each has. Many at once share it, or an arm would turn white under quick taps. */
  readonly share = { flying: 1, star: 1, flash: 1 };
  /** How many are on their way, waiting, or stars. */
  alive = 0;
  /** Goes up with every mote, for whoever has to know that there are new ones. */
  sent = 0;
  private readonly most: { flying: number; stars: number };
  /** At which age each is over. */
  private readonly over: Float32Array;
  private readonly landing: Array<(() => void) | undefined>;

  /** @param most so many fly, and so many stars shine, at their full light */
  constructor(slots: number, most: { flying: number; stars: number }) {
    const of = (size: number) => new Float32Array(slots * size);
    [this.from, this.thrown, this.drift, this.land, this.slide] = [of(3), of(3), of(3), of(3), of(4)];
    [this.look, this.time, this.kind] = [of(4), of(4), of(4)];
    this.age = of(1).fill(NEVER);
    this.over = of(1);
    this.landing = new Array(slots).fill(undefined);
    this.most = most;
  }

  /** False if there is no room for it. */
  send(m: Sent): boolean {
    const i = this.age.findIndex((age, slot) => age >= this.over[slot]);
    if (i < 0) return false;
    m.from.toArray(this.from, 3 * i);
    m.thrown.toArray(this.thrown, 3 * i);
    this.drift.set(m.drift?.toArray() ?? [0, 0, 0], 3 * i);
    m.land.toArray(this.land, 3 * i);
    this.slide.set([...(m.slide?.toArray() ?? [0, 0, 0]), m.comes ?? AT_ONCE], 4 * i);
    this.look.set([...m.tint, m.size], 4 * i);
    this.time.set([m.seconds, m.star, m.flash, m.keepsColor ? 1 : 0], 4 * i);
    this.kind.set([m.pow, m.k, m.near ?? 1, m.trail], 4 * i);
    this.age[i] = -(m.wait ?? 0);
    this.over[i] = m.seconds + Math.max(m.star, m.flash > 0 ? FLASH : 0);
    this.landing[i] = m.onLand;
    this.alive++;
    this.sent++;
    return true;
  }

  step(dt: number): void {
    let flying = 0, stars = 0, flashes = 0;
    this.alive = 0;
    for (let i = 0; i < this.age.length; i++) {
      const before = this.age[i], seconds = this.time[4 * i];
      if (before >= this.over[i]) continue;
      this.alive++;
      this.age[i] += dt;
      const since = this.age[i] - seconds;
      if (since < 0) {
        if (this.age[i] >= 0) flying++;
        continue;
      }
      if (before < seconds) this.landing[i]?.();
      stars += starlight(since, this.time[4 * i + 1]);
      flashes += this.time[4 * i + 2] * Math.max(0, 1 - since / FLASH);
    }
    const { share, most } = this, k = Math.min(1, 8 * dt), of = (full: number, sum: number) => (sum > full ? full / sum : 1);
    // So many flying ones still get a little brighter together, or each new one would dim the others.
    share.flying += (of(most.flying, flying) ** 0.6 - share.flying) * k;
    share.star += (of(most.stars, stars) - share.star) * k;
    share.flash += (of(FLASHES, flashes) - share.flash) * k;
  }

  /** Everything is where it is with that other one, and as bright, this very moment. */
  follow(other: Handful): void {
    if (this.sent !== other.sent) for (const key of ['from', 'thrown', 'drift', 'land', 'slide', 'look', 'time', 'kind', 'over'] as const) this[key].set(other[key]);
    this.age.set(other.age);
    Object.assign(this.share, other.share);
    this.sent = other.sent;
    this.alive = other.alive;
  }
}

/** The motes there are to be thrown. A tap takes a handful out of it, quick ones ever smaller ones. So
 *  nobody has to hurry, and nothing is thrown farther by it. */
export class Bucket {
  private holds = Infinity;

  /** @param handful how many a full tap takes. It holds one and a half of those at the most, or the first quick
   *  taps would fill the air. */
  step(dt: number, perSecond: number, handful: number): void {
    this.holds = Math.min(1.5 * handful, this.holds + perSecond * dt);
  }

  /** How many a tap gets that would like so many: never fewer than three. */
  take(handful: number): number {
    const gets = Math.max(Math.min(3, handful), Math.min(handful, Math.floor(this.holds)));
    this.holds = Math.max(0, this.holds - gets);
    return gets;
  }
}

const base = new Vector3();
/** THE formula: where a mote is so many seconds after it set out. The same as in the shader. */
export function wayAt({ from, thrown, drift, land, slide, seconds, pow, k, near = 1 }: Sent, age: number, out = new Vector3()): Vector3 {
  const t = Math.max(0, age), q = Math.min(1, t / seconds), even = q ** pow, fall = even / (even + (1 - even) * near);
  base.copy(land);
  if (slide) base.addScaledVector(slide, q * q - 1);
  out.copy(from).addScaledVector(thrown, 1 - Math.exp(-k * t));
  if (drift) out.addScaledVector(drift, t);
  return out.sub(base).multiplyScalar(1 - fall).add(base);
}

/** One that stands is gone before a way so steep has moved it. */
const STANDS = { comes: 0.25, pow: 99 };
/** The same mote with less movement: it comes up where it would have hung, stands there, and goes out. Then
 *  its star comes up where it would have landed. */
export const standing = (m: Sent, seconds: number): Sent => ({ ...m, from: m.from.clone().add(m.thrown), thrown: new Vector3(), drift: undefined, slide: undefined, near: 1, seconds, wait: 0, comes: STANDS.comes, pow: STANDS.pow, trail: 0 });

/** How far to go along a curve, in units, until one is so many pixels away from the finger. An arm that
 *  runs away from the eye looks short, and only this keeps what lands there out from under the thumb.
 *  @param away how far from the finger one is after so many units
 *  @param step with its sign: which way along the curve */
export function soFar(away: (s: number) => number, px: number, step: number, most: number): number {
  let s = 0;
  while (away(s) < px && Math.abs(s) < most) s += step;
  return s;
}

/** The size of the hand in pixels of the page: the measure for everything a tap throws. */
export const handOf = (finger: boolean, width: number, height: number): number => Math.min(110, (finger ? 0.2 : 0.15) * Math.min(width, height));
