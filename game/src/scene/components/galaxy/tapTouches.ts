// galaxy/tapTouches.ts — what a tap in T5 touches, and how each thing in the disc answers. PURE.
//
// What stands clear of the disc or lies in it as one object is found on screen; the arms, their
// dust, the pink regions and the bar by the place in the disc the finger points at. Each lights
// up in its own way, where it is, and dies down again. The wave that leaves from there:
// tapWaves.ts. What the parts around the disc light up with is their own (Touchable in part.ts).
//
// Unit-tested in src/test/engine/t5_tap.test.ts.

import { Vector3, Vector4, type PerspectiveCamera } from 'three';
import { busy, HELD, lit, slotFor, stepLit, UnderFinger, type Lit } from '../../feedback/touch';
import { ARM, ARM_HOME, ARM_IN_GALAXY, globularAt, inGalaxy, SGR_B2 } from '../arm/armMath';
import { noiseTexture } from '../arm/armTextures';
import { seeded } from '../seeded';
import type { GalaxyLook } from './createGalaxy';
import { pinkRegions, type PinkRegion } from './galaxyBuffers';
import { ARM_ENDS, BAR_ANGLE, BAR_TIP, BLOBS, FAR, farAngle, farStray, mainArmPoint, MINOR, MINOR_SIGMA, minorArmPoint, type Spot } from './galaxyMath';

const TAU = Math.PI * 2;

// ── where in the disc ───────────────────────────────────────────────────────

const wrap = (a: number) => a - TAU * Math.floor(a / TAU + 0.5);
const nearAngle = (L: number) => (L - Math.log(1.6)) / Math.tan(ARM.pitch);

/** How far across each main arm a place is, in half-widths, + outside, and at which radius of
 *  the arm: nearArm and farArm in galaxyShaders.ts. */
export function acrossArm(arm: number, x: number, z: number): { n: number; r: number } {
  const L = Math.log(Math.max(Math.hypot(x, z), 0.02)), a = Math.atan2(z, x);
  const pitch = arm ? (L > Math.log(FAR.turn) ? FAR.outer : FAR.inner) : ARM.pitch;
  const n = (-wrap(a - (arm ? farAngle(L) : nearAngle(L))) * Math.sin(pitch)) / ARM.sigma;
  const r = Math.exp(L - n * ARM.sigma * Math.cos(pitch));
  if (arm) return { n: n - farStray(r), r };
  const s = (ARM.r0 - r / ARM_IN_GALAXY.scale) / Math.sin(ARM.pitch);
  return { n: n - 0.38 * Math.sin(s * 0.085 + 1.3) - 0.22 * Math.sin(s * 0.21 + 2.2), r };
}
/** Whether a place lies in one of the two main arms. */
const inMainArm = (n: number, r: number, arm: number) => r > 2.2 && r < ARM_ENDS[arm] && n > -0.8 && n < 1.7;
/** The arm that passes a place, one of the two or a broken one, as a curve through it: where one is after so
 *  many units along it, outward if more than 0. Null between the arms. */
export function armAt(x: number, z: number): ((s: number, across: number) => Spot) | null {
  const outward = Math.sin(ARM.pitch), held = (r: number, from: number, to: number) => Math.min(to, Math.max(from, r));
  for (const arm of [0, 1]) {
    const { n, r } = acrossArm(arm, x, z);
    if (inMainArm(n, r, arm)) return (s, across) => mainArmPoint(arm, held(r + s * outward, 2.25, ARM_ENDS[arm] - 0.2), across, 0);
  }
  const L = Math.log(Math.max(Math.hypot(x, z), 0.02)), a = Math.atan2(z, x), r = Math.exp(L);
  const which = MINOR.findIndex(({ from, to }, i) => r > from && r < to && Math.abs(wrap(a - 0.5 * (nearAngle(L) + farAngle(L)) - i * Math.PI) * 0.34) / MINOR_SIGMA < 1.4);
  return which < 0 ? null : (s, across) => minorArmPoint(which, held(r + s * outward, MINOR[which].from, MINOR[which].to), across, 0);
}
/** Where across a main arm the dark middle of its dust runs: it strays with the noise it is cut
 *  from (armLane in galaxyShaders.ts). */
export function dustAcross(arm: number, r: number): number {
  const { data, width } = noiseTexture().image as { data: Uint8Array; width: number };
  const s = (ARM.r0 - r / ARM_IN_GALAXY.scale) / Math.sin(ARM.pitch), shift = arm ? 0.43 : 0;
  const along = ((s - ARM.sOuter) / (ARM.sInner - ARM.sOuter)) * 4 + shift;
  let n = -0.24;
  for (let i = 0; i < 2; i++) {
    let sum = 0;
    for (let k = 0; k < 16; k++) {
      const tx = Math.floor((along - Math.floor(along)) * width + (k % 4) - 2 + width) % width;
      const ty = Math.floor((n * 0.17 + shift + 1) * width + (k >> 2) - 2 + width) % width;
      sum += data[(ty * width + tx) * 4 + 2];
    }
    n = -0.24 + (sum / 16 / 255 - 0.5) * 0.95 * Math.min(1, Math.max(0, (r - 2.3) / 0.7));
  }
  return n;
}

// ── what is touched ─────────────────────────────────────────────────────────

export type Touch =
  | { what: 'center' | 'globular' | 'sgrB2' | 'dwarf' | 'bar' | 'disc' | 'arm' | 'beside' }
  | { what: 'region'; region: PinkRegion }
  | { what: 'dust'; arm: number }
  /** One of the lights of a part around the disc. */
  | { what: 'around'; light: number; of: number };

/** Something around the disc that can be touched: where it is in the frame of the scene. If it
 *  stands behind the disc it is found only where the disc is so far out, and so thin, that it
 *  shows through: `from`, in units, 0 if it stands before it. */
export interface Around { at: Vector3; reach: number; light: number; of: number; from: number }

/** What there is to touch at the moment. */
export interface Touchable {
  look: GalaxyLook;
  clock: number;
  around: readonly Around[];
  /** From the frame of the turning disc to that of the scene. */
  toScene(p: { x: number; y: number; z: number }): Vector3;
}

/** What has arrived this far can be touched. */
const THERE = 0.5;
/** Only the larger pink regions, or on a phone there would be nothing else in an arm. */
const LARGE = 0.42;
const REACH = { center: 0.32, globular: 0.1, sgrB2: 0.1, dwarf: 0.09 };
/** Half as wide as the bar, and how far out from the middle a bulge without one goes. */
const BAR_WIDE = 0.42, BULGE = 1.1;
/** How far out it is disc. */
export const EDGE = 6.5;

/** @param hit where the finger points in the plane of the disc, in the disc's own frame */
export function whatIsTouched(eye: PerspectiveCamera, width: number, height: number, x: number, y: number, finger: boolean, hit: Vector3 | null, now: Touchable): Touch {
  const under = new UnderFinger<Touch>(eye, width, height, x, y, finger), { look } = now;
  under.consider({ what: 'center' }, under.see(now.toScene({ x: 0, y: 0, z: 0 })), REACH.center);
  if (look.globular > THERE) under.consider({ what: 'globular' }, under.see(now.toScene(inGalaxy(globularAt(now.clock)))), REACH.globular);
  if (look.sgrB2 > THERE) under.consider({ what: 'sgrB2' }, under.see(now.toScene(inGalaxy(SGR_B2))), REACH.sgrB2);
  under.consider({ what: 'dwarf' }, under.see(now.toScene(inGalaxy(ARM_HOME))), REACH.dwarf);
  const r = hit ? Math.hypot(hit.x, hit.z) : Infinity;
  for (const { at, reach, light, of, from } of now.around) if (r >= from) under.consider({ what: 'around', light, of }, under.see(at), reach);
  const best = under.best();
  if (best) return best;
  if (!hit || r > EDGE) return { what: 'beside' };

  /** What a tap may miss by, in units there. */
  const miss = under.slack / under.see(now.toScene(hit)).unit;
  if (look.bar > THERE) {
    const along = hit.x * Math.cos(BAR_ANGLE) + hit.z * Math.sin(BAR_ANGLE), across = hit.z * Math.cos(BAR_ANGLE) - hit.x * Math.sin(BAR_ANGLE);
    if (Math.abs(along) < BAR_TIP - 0.1 && Math.abs(across) < BAR_WIDE + 0.3 * miss) return { what: 'bar' };
  } else if (r < BULGE) return { what: 'center' };
  let region: PinkRegion | null = null, nearest = Infinity;
  for (const p of pinkRegions()) {
    if (p.size < LARGE) break;
    const away = Math.hypot(p.x - hit.x, p.z - hit.z) - 0.16 * p.size;
    if (away < nearest) [region, nearest] = [p, away];
  }
  if (region && nearest < 0.35 * miss) return { what: 'region', region };
  for (const arm of [0, 1]) {
    const at = acrossArm(arm, hit.x, hit.z);
    if (at.r > 2.2 && at.r < 5.2 && Math.abs(at.n - dustAcross(arm, at.r)) < 0.2 + (0.2 * miss) / (ARM.sigma * at.r)) return { what: 'dust', arm };
    if (inMainArm(at.n, at.r, arm)) return { what: 'arm' };
  }
  return { what: armAt(hit.x, hit.z) ? 'arm' : 'disc' };
}

// ── how it answers ──────────────────────────────────────────────────────────

/** Seconds in which each dies down to a third. */
const FADES = { center: 0.9, globular: 0.9, sgrB2: 1.0, dwarf: 0.9, ring: 0.8, bar: 0.8, place: [0.8, 1.1, 1.3, 1.2] };
/** How fast they come up: most of the way in a tenth of a second. */
const RISES = 17;
/** What the disc's shaders tell the places apart by (touchedAt in tapShaders.ts). */
const KIND = { disc: 0, arm: 1, region: 2, dust: 3 } as const;
/** Taps closer together than this, in units, are one place, whose answer goes on. */
const SAME = [0.9, 0.7, 0.25, 0.6];
/** How many places can answer at once. */
export const PLACES = 6;
/** Of the light one place has, what all of them may have together. */
const TOGETHER = 1.05;
/** How much of the bar answers a touch, to each side, in units. */
const BAR_DEEP = 0.5;
/** What one mote that has come down the bar adds to the light of the ring, of all it can have. */
const ARRIVES = 0.15;
/** Before the motes. The light on its way along the bar: units a second, and how much of the bar it covers. */
const RUNS = 2.6, RUN_DEEP = 0.42, RUN_GAP = 0.45;

/** Before the motes. The stars that light in tapped dust: where along the lane, from the finger, and how bright. */
export const STARS_ALONG = [[-0.5, 0.5], [-0.27, 1], [-0.19, 0.35], [0.03, 0.7], [0.12, 0.4], [0.41, 0.85]] as const;

/** What there is only one of. */
const SINGLE = ['center', 'globular', 'sgrB2', 'dwarf', 'ring', 'bar'] as const;

export class DiscAnswers {
  readonly center = lit();
  readonly globular = lit();
  readonly sgrB2 = lit();
  readonly dwarf = lit();
  /** The small ring of new stars, when what fell in along the bar arrives. */
  readonly ring = lit();
  /** The bar, where it is touched. */
  readonly bar = lit();
  /** Per place: x, z, how bright, and what it is. */
  readonly places = Array.from({ length: PLACES }, () => new Vector4());
  /** Per blob of the bulge and the bar (BLOBS in galaxyMath.ts): how much light runs through it. */
  readonly blobs = BLOBS.map(() => 0);
  /** Stars that light in touched dust: where they are, and in w the seconds since. */
  readonly newborn = Array.from({ length: PLACES * STARS_ALONG.length }, () => new Vector4(0, 0, 0, Infinity));

  /** Of the light they had before there were motes, what the touched place and the center have. */
  readonly strength = { place: 1, center: 1 };

  /** Of its full light, what each place has. */
  private share = 1;
  /** Where along the bar that is. */
  private barAt = 0;
  /** Light that is still to come to the ring. */
  private arriving = 0;
  private readonly placeLit = Array.from({ length: PLACES }, lit);
  private readonly runs: Array<{ from: number; side: number; age: number } | null> = [null, null, null];
  private sinceRun = Infinity;
  private readonly rand = seeded(503);

  /** Shines just as that other one does. */
  follow(other: DiscAnswers): void {
    for (const key of SINGLE) this[key].value = other[key].value;
    this.blobs.splice(0, Infinity, ...other.blobs);
    this.newborn.forEach((star, i) => star.copy(other.newborn[i]));
  }

  /** @param at the place in the disc it was tapped at, or the nearest one */
  answer(touch: Touch, at: Vector3): void {
    switch (touch.what) {
      case 'center': return hold(this.center);
      // Small things: the disc around them lights up as well, or one would hardly see it.
      case 'globular': case 'sgrB2': case 'dwarf':
        hold(this[touch.what]);
        return this.around(at);
      case 'around': return this.around(at);
      case 'region': return void this.hold(KIND.region, touch.region.x, touch.region.z);
      case 'bar':
        // Softly, where it is touched. The ring lights as the motes arrive.
        if (!busy(this.bar)) this.barAt = at.x * Math.cos(BAR_ANGLE) + at.z * Math.sin(BAR_ANGLE);
        return hold(this.bar);
      case 'dust': return void this.lane(touch.arm, at);
      case 'arm': return void this.hold(KIND.arm, at.x, at.z);
      case 'disc': case 'beside': return void this.hold(KIND.disc, at.x, at.z);
    }
  }

  /** As it was before there were motes: light runs along the bar, and stars light in the dust. */
  answerAsBefore(touch: Touch, at: Vector3): void {
    if (touch.what === 'bar') return this.run(at);
    if (touch.what !== 'dust') return this.answer(touch, at);
    const { r } = acrossArm(touch.arm, at.x, at.z), fresh = this.lane(touch.arm, at);
    if (fresh !== null) STARS_ALONG.forEach(([along], i) => {
      const there = r + along * Math.sin(ARM.pitch) + 0.03 * (this.rand() - 0.5), p = mainArmPoint(touch.arm, there, dustAcross(touch.arm, there) + 0.3 * (this.rand() - 0.5), 0.02);
      this.newborn[fresh * STARS_ALONG.length + i].set(p.x, p.y, p.z, -0.6 * this.rand());
    });
  }

  /** A mote has come down the bar to the ring. */
  arrive(): void {
    this.arriving = Math.min(1, this.arriving + ARRIVES);
  }

  /** The dust draws together in the dark middle of its lane. */
  private lane(arm: number, at: Vector3): number | null {
    const { r } = acrossArm(arm, at.x, at.z), { x, z } = mainArmPoint(arm, r, dustAcross(arm, r), 0);
    return this.hold(KIND.dust, x, z);
  }

  private around({ x, z }: Vector3): void {
    this.hold(armAt(x, z) ? KIND.arm : KIND.disc, x, z);
  }

  /** Lights a place. Returns its slot if it was dark before. */
  private hold(kind: number, x: number, z: number): number | null {
    const { slot, fresh } = slotFor(this.placeLit, (i) => (this.places[i].w === kind ? Math.hypot(this.places[i].x - x, this.places[i].y - z) : 50 + i), SAME[kind], busy);
    // All are taken by others: they go on, and the wave alone answers.
    if (!fresh && this.places[slot].w !== kind) return null;
    if (fresh) this.places[slot].set(x, z, 0, kind);
    hold(this.placeLit[slot]);
    return fresh ? slot : null;
  }

  private run(hit: Vector3): void {
    if (this.sinceRun < RUN_GAP) return;
    const free = this.runs.indexOf(null), along = hit.x * Math.cos(BAR_ANGLE) + hit.z * Math.sin(BAR_ANGLE);
    if (free < 0) return;
    this.sinceRun = 0;
    this.runs[free] = { from: Math.abs(along), side: Math.sign(along) || 1, age: 0 };
  }

  /** @param passing how much light of a wave there is at a place just now
   *  @param still nothing runs: the bar lights up where it is */
  step(dt: number, bar: number, passing: (x: number, z: number) => number, still: boolean): void {
    for (const key of SINGLE) stepLit(this[key], dt, FADES[key], RISES);
    this.center.value = Math.min(this.center.value, this.strength.center);
    const comes = this.arriving * Math.min(1, RISES * dt);
    this.arriving -= comes;
    this.ring.value = Math.min(1, this.ring.value + comes);
    this.placeLit.forEach((l, i) => stepLit(l, dt, FADES.place[this.places[i].w], RISES));
    const light = this.placeLit.reduce((sum, l) => sum + l.value, this.center.value);
    this.share += (Math.min(1, TOGETHER / Math.max(light, 1e-6)) - this.share) * Math.min(1, 8 * dt);
    this.placeLit.forEach((l, i) => { this.places[i].z = l.value < 0.004 ? 0 : l.value * this.share * this.strength.place; });
    for (const star of this.newborn) star.w += dt;
    this.sinceRun += dt;
    this.runs.forEach((run, i) => {
      if (!run) return;
      run.age += dt;
      if (run.age * RUNS > run.from) hold(this.ring);
      if (run.age * RUNS > run.from + 1) this.runs[i] = null;
    });
    BLOBS.forEach((b, i) => {
      const x = b.at * bar;
      let light = 0.36 * passing(x * Math.cos(BAR_ANGLE), x * Math.sin(BAR_ANGLE)) + (i < 2 ? 0.2 * this.center.value : 0) + 0.85 * this.strength.place * this.bar.value * Math.exp(-(((x - this.barAt) / BAR_DEEP) ** 2));
      for (const run of this.runs) {
        if (!run) continue;
        // Up at once, and out again once it has reached the middle.
        const at = still ? run.from : Math.max(0, run.from - RUNS * run.age), shows = Math.min(1, run.age / 0.12) * (1 - smooth(run.age * RUNS - run.from));
        light += 0.75 * shows * Math.exp(-(((x * run.side - at) / RUN_DEEP) ** 2));
      }
      this.blobs[i] = Math.min(1, light);
    });
  }
}

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
const hold = (l: Lit): void => { l.held = HELD; };
