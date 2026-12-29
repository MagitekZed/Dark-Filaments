// localGroup/tapping.ts — the tap of T6, Gather: lights what is touched (tapFind.ts) and throws a handful of
// motes from under the finger. Then the other galaxies answer, the nearest first: each lets a mote go, and
// it falls to where one tapped. Once Andromeda is bought the great ones send three each, and the touched
// place shines again as they land. Which motes go where: tapSends.ts. How a touched place looks: tapLight.ts.
//
// However fast the taps, each galaxy has one amount of light for all of them, and the others answer at most
// every GAP seconds, as the bonus for the hand counts once a second: the newest place waits for its turn.
//
// The motes are drawn in the scene's own frame, and the discs turn meanwhile. So each disc carries along what
// lands in it, from the moment that sets out (carry).
//
// Before there were motes light ran through the galaxies and across the dark between them. While the owner
// tries the new taps out the dev panel can still bring a part of it back, or all of it
// (feedback/tapWishes.ts).
//
// Unit-tested in src/test/engine/t6_group.test.ts and t6_tap.test.ts.

import * as THREE from 'three';
import { Bucket, Handful, handOf, standing, type Sent } from '../../feedback/handful';
import { createHandfulMesh } from '../../feedback/handfulMesh';
import * as heard from '../../feedback/heard';
import { between } from '../../feedback/mote';
import { AT_MOST, tapWishes, timesAsMany } from '../../feedback/tapWishes';
import type { Axes } from '../../feedback/throws';
import { HELD, lit, slotFor, SPENT, stepLit, UnderFinger, type Lit } from '../../feedback/touch';
import type { TapLight } from '../galaxy/tap';
import { EDGE } from './discPoints';
import { DWARFS } from './dwarfs';
import { CARDS, type Card, type Levels } from './groupLook';
import { put, val } from './paint';
import type { Shared } from './shared';
import { FROM_T5 } from './smallRounds';
import { nameOf, toScene, whatIsTouched, type Large, type Lens, type TapWorld, type Touched } from './tapFind';
import { FRONTS, GONE, PLACE, PLACES, SPOTS } from './tapLight';
import { createTapAir, createTapNovae } from './tapOwnLight';
import { axesOf, gather, handful, HANDFUL, type Goal } from './tapSends';
import { SEEN_PAST } from './veil';

const { smoothstep } = THREE.MathUtils;

/** The touched place: how fast it lights (1 / s), and in how long it dims to a third. */
const RISES = 22, FADES = 0.85;
/** Places closer together than this are one, whose light goes on: in a disc, and in the dark, in units. */
const SAME_PLACE = 0.7, SAME_SPOT = 1.6;
/** Seconds between two answers of the others, and before there were motes. */
const GAP = 1, GAP_BEFORE = 0.4;

/** Room for so many motes at once, and how much of it a tap's own may fill: the rest is for those from the
 *  other galaxies. So many fly, and so many stars shine, at their full light. */
const SLOTS = 204, OWN_SLOTS = 176, FULLY_LIT = { flying: 48, stars: 14 };
/** So many motes a second can be thrown for as long as one likes: a little more than a full handful. */
const REFILL = 18;
/** Of the light a touched place had when there was nothing else to see, before the crossing and after it, when
 *  the eye stands close and the motes would be lost in it; and of a middle's. */
const PLACE_LIGHT = { far: 0.8, near: 0.55 }, MIDDLE_LIGHT = 2 / 3;
/** Where a mote sets out its galaxy shines a little: a great one there at its rim, a small one as a whole.
 *  And the touched place, with each that lands. */
const SETS_OUT = { great: 0.5, small: 0.3, rim: 0.62 }, LANDS = 0.4;
/** The gas under the finger: how far it is lit, of the shorter side of the window. */
const AIR = { now: 0.2, before: 0.32 };
/** After the crossing the great ones send so many in file, if nobody was answered within the last seconds. */
const THREAD = { many: 3, after: 3 };
/** With less movement: after how many seconds a star comes up. */
const STANDS = [0.6, 1.2] as const;
/** Seconds in which the motes fade if less movement is chosen while they fly. */
const STOPS = 0.5;
/** What is no farther off the plane of a disc than so many units lies in it. */
const IN_PLANE = 0.03;
/** A mote behind one of the two great discs shines through it, weaker, as the small galaxies do. */
const PAST = 'since < 0.0 ? 0.62 + 0.38 * seenPast(at) : 1.0';

// ── the light there was before the motes ──
/** Of its light, how much more than its share of the way it keeps, if a part of it is wanted. */
const WAVE_LIGHT = 3;
/** How far it goes across the dark. */
const FARTHEST = 95;
/** How far light has come after t seconds, as a t + b t²: through the touched galaxy, and across the dark.
 *  It starts calmly and gets faster, so that far away it crosses the picture no slower than near. */
const OWN_WAY = [7, 2] as const, ACROSS = [7, 6] as const;
/** How fast an answer runs through a great galaxy, and through ours. */
const ANSWER = 10, ANSWER_OURS = 9;
/** A front in a great galaxy: soft before, longer behind. */
const DEEP = [1.2, 2.0] as const;
/** How strongly smooth light, young light and points answer a front. */
const HOW = [0.06, 0.5, 1.9] as const;
/** How far a tap's own front goes, and after how many units it has thinned out to half its light; and how
 *  far a front goes in ours. */
const REACH = 21, THINS = 11, REACH_OURS = { own: 13, answer: 17 };
/** How bright the answer of the great ones is, against a tap's own front. */
const ANSWERS = 0.9;
/** Fronts in one galaxy, fronts between them, touched places in them and between them: what all may have
 *  together. */
const TOGETHER = { fronts: 1.0, gone: 1.0, places: 1.7, spots: 1.4 };
/** And all of it over the whole picture: the light of each times how much of the picture it runs through.
 *  So a galaxy that fills half the window never lights half the window. */
const PICTURE = 0.15;
/** Its middle, if that is touched, counts for so much of it. */
const MIDDLE = 0.3;
/** The second light at the touched place, when the answers are back: when (times the way to the farthest
 *  that answered), how bright, how softly. */
const BACK = { after: 1.55, light: 1.5, up: 0.35, down: 1.0 };
/** Seconds until a great one that was bought is nearly open. */
const OPENS = 2.6;
/** Ours answers with T5's own wave, so many times brighter. */
const OURS_MORE = 2.3;
/** The great ones answer first, then the Clouds, then the eight small ones. They answer before they are
 *  bought, too, as the pale spots they still are, so that every level is seen. */
const IN_ORDER = ['andromeda', 'milky-way', 'triangulum', 'large-cloud', 'small-cloud', ...DWARFS.map((d) => d.name)];
/** The card that opens it. */
const CARD_OF: Record<string, Card> = { triangulum: 'Triangulum', 'large-cloud': 'Magellanic Clouds', 'small-cloud': 'Magellanic Clouds' };
const HOST: Record<string, string> = { ours: 'milky-way', andromeda: 'andromeda', triangulum: 'triangulum' };

/** A light that comes up softly and goes slowly, and never jumps, however often it is hit. */
class Swell {
  value = 0;
  private goal = 0;
  private readonly up: number;
  private readonly down: number;
  constructor(up = 0.16, down = 1.15) {
    this.up = up;
    this.down = down;
  }
  hit(much: number): void {
    this.goal = Math.max(this.goal, much);
  }
  step(dt: number): void {
    this.value += (this.goal - this.value) * (1 - Math.exp(-dt / this.up));
    this.goal *= Math.exp(-dt / this.down);
    if (this.goal < 0.002 && this.value < 0.002) this.goal = this.value = 0;
  }
}
const comesBack = () => new Swell(BACK.up, BACK.down);
const eyeOf = ({ matrixWorld }: THREE.Camera): Axes => [0, 1, 2].map((i) => new THREE.Vector3().setFromMatrixColumn(matrixWorld, i)) as unknown as Axes;

interface Front {
  x: number;
  z: number;
  age: number;
  peak: number;
  /** Of a tap in this very galaxy, not of an answer. */
  own: boolean;
  /** Of its full reach. */
  far: number;
}
interface Place extends Lit {
  x: number;
  z: number;
  what: number;
  again: Swell;
}
/** A galaxy that can answer. */
interface One {
  name: string;
  at: THREE.Vector3;
  host: string;
  large?: Large;
  great: boolean;
  /** All of it at once; its middle; and whether a small one is touched itself. */
  all: Swell;
  core: Lit;
  fronts: Array<Front | null>;
  places: Place[];
  /** Seconds since the last front. */
  since: number;
  /** Of its full light, what each front has; and how much of the window it covers. */
  share: number;
  covers: number;
}
interface Gone {
  from: THREE.Vector3;
  age: number;
  peak: number;
  /** Of its full reach. */
  far: number;
}
interface Spot extends Lit {
  at: THREE.Vector3;
  age: number;
  again: Swell;
  gas: boolean;
}
/** A touched place, to which the answers may come back. */
interface Touchable {
  again: Swell;
}

/** A disc that carries along what lies in it: the way into its frame a moment ago, and how it has moved since. */
interface Ground extends Large {
  into: THREE.Matrix4;
  moved: THREE.Matrix4;
}

/** What each may keep so that all together have no more than `most`. */
const share = (was: number, sum: number, most: number, dt: number) => was + (Math.min(1, most / Math.max(sum, 1e-6)) - was) * Math.min(1, 14 * dt);
/** Seconds until light across the dark has come so far. */
function secondsFor(far: number): number {
  const [a, b] = ACROSS;
  return (Math.sqrt(a * a + 4 * b * Math.max(0, far)) - a) / (2 * b);
}
const shines = (p: Lit & Touchable, much: number) => Math.min(1, p.value * much + p.again.value * (1 - p.value));

export class Tapping {
  /** With less movement: no light on its way. The touched place and all that answer come up together. */
  still = false;
  private readonly world: TapWorld;
  private readonly shared: Shared;
  private readonly ours: TapLight['uniforms'];
  private readonly novae;
  private readonly air;
  readonly ones: readonly One[];
  private readonly places: Place[];
  private readonly spots: Spot[] = Array.from({ length: SPOTS }, () => ({ ...lit(), at: new THREE.Vector3(), age: 0, again: comesBack(), gas: true }));
  private readonly strangers: Lit[];
  private readonly gone: Array<Gone | null> = Array.from({ length: GONE }, () => null);
  private readonly later: Array<{ at: number; go: (lens: Lens) => void }> = [];
  /** What the others will answer when it is time. */
  private waiting: ((lens: Lens) => void) | null = null;
  /** Where that will land. */
  private waitingAt = new THREE.Vector3();
  private readonly grounds: readonly Ground[];
  readonly motes = new Handful(SLOTS * AT_MOST, FULLY_LIT);
  private readonly bucket = new Bucket();
  /** The motes, as they are drawn. */
  readonly drawn;
  private readonly density = val(1);
  private readonly half = val(1);
  /** 0 to 1: how much of the movement is left out. */
  private stillness: number | null = null;
  /** 0 to 1: how far the eye is from the first place to the last. Eased, or a lit place would jump as Andromeda
   *  is bought. */
  private close = 0;
  private levels: Levels = {};
  private clock = 0;
  private sinceLeft = Infinity;
  private sinceLook = Infinity;
  private readonly shares = { gone: 1, places: 1, spots: 1, picture: 1 };

  /** @param behind for the gas under the finger, drawn at that turn  @param before for what is in front of
   *  everything */
  constructor(world: TapWorld, shared: Shared, ours: TapLight['uniforms'], behind: THREE.Object3D, before: THREE.Object3D, air: number) {
    this.world = world;
    this.shared = shared;
    this.ours = ours;
    this.air = createTapAir(behind, air, SPOTS, shared);
    this.novae = createTapNovae(before, 0);
    this.drawn = createHandfulMesh(this.motes, { uHalfH: this.half, uDensity: this.density, ...shared }, PAST, SEEN_PAST);
    put(before, this.drawn.mesh, 1);
    this.strangers = world.strangers.map(lit);
    this.grounds = world.large.map((large) => ({ ...large, into: new THREE.Matrix4(), moved: new THREE.Matrix4() }));
    this.carry();
    const one = (name: string, at: THREE.Vector3, host = '', large?: Large): One => ({
      name, at, host, large, great: !!large?.great, all: new Swell(), core: lit(), since: Infinity, share: 1, covers: 0,
      fronts: Array.from({ length: FRONTS }, () => null), places: Array.from({ length: PLACES }, () => ({ ...lit(), x: 0, z: 0, what: 0, again: comesBack() })),
    });
    this.ones = [...world.large.map((l) => one(l.name, l.at, '', l)), ...world.small.map((s) => one(s.name, s.at, s.host))];
    this.places = this.ones.flatMap(({ places }) => places);
    ours.uWaveMost.value = OURS_MORE;
  }

  own(levels: Levels): void {
    this.levels = levels;
  }

  touch(x: number, y: number, finger: boolean, lens: Lens): Touched {
    const touched = whatIsTouched(this.world, lens, x, y, finger, this.levels), wishes = tapWishes[6], stranger = touched.what === 'stranger';
    heard.touched(nameOf(touched, this.world), x / lens.width);
    if (stranger) this.strangers[touched.who].held = HELD;
    let answered: (lens: Lens) => void;
    if (wishes.old) {
      if (stranger) return touched;
      const place = this.lights(touched);
      if (touched.what === 'star') this.flares(touched, touched.at);
      answered = () => this.leaveAsBefore(touched, place);
    } else {
      const { camera, width, height } = lens, hand = handOf(finger, width, height);
      const { motes, goal: found, nova } = handful({ world: this.world, touched, under: new UnderFinger<never>(camera, width, height, x, y, finger), finger, eye: eyeOf(camera), hand, window: { width, height }, wishes, many: this.bucket.take(this.handful), pale: this.pale(this.oneOf(touched)) });
      for (const mote of motes) if (this.motes.alive < OWN_SLOTS * timesAsMany(wishes)) this.sends(mote);
      // They are not ours: nobody answers them.
      if (stranger) return touched;
      const place = this.lights(touched);
      if (nova) this.flares(touched, nova.at, this.still ? 0 : nova.wait);
      const goal = { ...found, at: found.at.clone() };
      this.waitingAt = goal.at;
      answered = (then) => {
        this.leave(touched, goal, hand, then);
        if (wishes.wave > 0) this.leaveAsBefore(touched, place, wishes.wave);
      };
    }
    if (this.sinceLeft >= this.gap) this.answered(answered, lens);
    else this.waiting = answered;
    return touched;
  }

  /** Something was bought: it comes in its own light, and all others answer it once. A great one opens
   *  slowly, and is answered once most of it is there: a light before that would look like something else. */
  bought(name: string): void {
    const one = this.named(name);
    if (!one.great) one.all.hit(1);
    this.later.push({
      at: this.clock + (one.great ? OPENS : 0), go: (lens) => {
        const all = this.answering(one.at, one, true), { width, height } = lens;
        if (tapWishes[6].old) this.send(one.at, 0.9, all);
        else this.gathers(all, { at: one.at, plane: one.large ? axesOf(one.large, lens.camera.position) : eyeOf(lens.camera), around: [0, 0.35] }, 1, handOf(width < height, width, height), lens);
      },
    });
  }

  step(dt: number, lens: Lens): void {
    const { still, motes, bucket } = this, wishes = tapWishes[6];
    this.clock += dt;
    this.sinceLeft += dt;
    this.carry();
    bucket.step(dt, REFILL * wishes.many, this.handful);
    motes.step(dt);
    this.stillness = this.stillness === null ? +still : THREE.MathUtils.clamp(this.stillness + (still ? dt : -dt) / STOPS, 0, 1);
    this.drawn.show(this.stillness, wishes);
    this.close += (+((this.levels.Andromeda ?? 0) > 0) - this.close) * Math.min(1, 2 * dt);
    if (this.waiting && this.sinceLeft >= this.gap) this.answered(this.waiting, lens);
    for (let i = this.later.length - 1; i >= 0; i--) if (this.later[i].at <= this.clock) this.later.splice(i, 1)[0].go(lens);
    this.sinceLook += dt;
    if (this.sinceLook > 0.5) this.look(lens);
    const { shares } = this;
    let picture = this.stepBetween(dt);
    const rises = this.still ? 7 : RISES;
    for (const p of this.places) {
      stepLit(p, dt, this.still ? 1.2 : FADES, rises);
      p.again.step(dt);
    }
    shares.places = share(shares.places, this.places.reduce((sum, p) => sum + p.value, 0), TOGETHER.places, dt);
    this.ones.forEach((one, i) => {
      one.since += dt;
      one.all.step(dt);
      stepLit(one.core, dt, FADES, this.still ? 7 : one.large ? 14 : RISES);
      if (one.large) picture += this.stepLarge(one, one.large, dt);
      else this.showSmall(i - this.world.large.length, one);
    });
    shares.picture = share(shares.picture, picture, PICTURE, dt);
    this.stepSpots(dt, lens);
    this.strangers.forEach((l, i) => {
      stepLit(l, dt, 1.1, rises);
      this.world.strangers[i].touched(l.value);
    });
    this.novae.step(dt, this.still);
  }

  sized(half: number, density: number): void {
    this.novae.sized(half);
    this.half.value = half;
    this.density.value = density;
  }

  // ── the motes ─────────────────────────────────────────────────────────────

  private get handful(): number {
    return Math.max(1, Math.round(HANDFUL * tapWishes[6].many));
  }
  private get gap(): number {
    return tapWishes[6].old ? GAP_BEFORE : GAP;
  }
  /** With less movement the hand's own stand around the finger, and then the stars come up, one after the other.
   *  Where the others send theirs from there is a light already (setsOut).
   *  Answers with the seconds until it is there, Infinity if there is no room for it. */
  private sends(mote: Sent): number {
    const seconds = between(...STANDS), sent = !this.still ? mote : mote.keepsColor ? { ...mote, seconds, wait: 0 } : standing(mote, seconds);
    return this.motes.send(sent) ? (sent.wait ?? 0) + sent.seconds : Infinity;
  }

  /** It was not bought yet, here or in T5, or it is one of the large ones that cannot be. (The faint small ones
   *  nobody can buy have nothing but old stars to send.) */
  private pale(one: One | null): boolean {
    const nth = (all: ReadonlyArray<{ name: string }>) => all.findIndex(({ name }) => name === one?.name), here = nth(DWARFS), before = nth(FROM_T5);
    const card = here >= 0 ? 'Dwarf Galaxies' : before >= 0 ? 'Satellite Galaxies' : one && CARD_OF[one.name];
    return card ? (this.levels[card] ?? 0) <= Math.max(0, here, before) : !!one?.large && !one.great;
  }

  /** The discs have turned a little, and with them all that lies in them. */
  private carry(): void {
    const { age, time, land } = this.motes, p = new THREE.Vector3(), here = new THREE.Vector3();
    for (const { frame, into, moved } of this.grounds) {
      frame.updateWorldMatrix(true, false);
      moved.multiplyMatrices(frame.matrixWorld, into);
    }
    const along = (at: THREE.Vector3) => {
      const under = this.grounds.find(({ into, scale }) => {
        const { x, y, z } = here.copy(at).applyMatrix4(into);
        return Math.abs(y) * scale < IN_PLANE && Math.hypot(x, z) < EDGE;
      });
      if (under) at.applyMatrix4(under.moved);
      return !!under;
    };
    this.novae.places.forEach(along);
    along(this.waitingAt);
    for (let i = 0; i < age.length; i++) {
      // Not those that are over.
      if (age[i] > time[4 * i] + time[4 * i + 1] || !along(p.fromArray(land, 3 * i))) continue;
      p.toArray(land, 3 * i);
      this.drawn.mesh.geometry.getAttribute('aLand').needsUpdate = true;
    }
    for (const { frame, into } of this.grounds) into.copy(frame.matrixWorld).invert();
  }

  /** Each of them lets motes go to that place, one after the other. It is heard as its first one lands. */
  private gathers(from: readonly One[], goal: Goal, inFile: number, hand: number, { camera, width, height }: Lens, lands?: () => void): void {
    const wishes = tapWishes[6], under = new UnderFinger<never>(camera, width, height, 0, 0, false), every = (n: number) => Math.max(1, Math.round(n * wishes.many));
    const all = gather(from.map((one) => ({ name: one.name, at: one.at, many: every(one.great ? inFile : 1), pale: this.pale(one) })), goal, { see: (p) => under.see(p), eye: eyeOf(camera), hand, window: { width, height }, wishes });
    const answers = all.map(({ name, wait, motes }, i) => {
      const after = Math.min(...motes.map((mote) => this.sends({ ...mote, onLand: lands })));
      this.later.push({ at: this.clock + (this.still ? 0 : wait), go: () => this.setsOut(from[i], goal.at) });
      return { of: name, x: under.see(from[i].at).sx / width, after };
    });
    heard.answered(answers.filter(({ after }) => after < Infinity));
  }
  /** Where a mote leaves its galaxy there is a little light. */
  private setsOut(one: One, to: THREE.Vector3): void {
    if (one.great) this.shinesAt(one, one.large!.frame.worldToLocal(to.clone()).setY(0).setLength(SETS_OUT.rim * EDGE), SETS_OUT.great);
    else one.all.hit(SETS_OUT.small);
  }
  /** A place in a great galaxy shines softly. */
  private shinesAt(one: One, { x, z }: { x: number; z: number }, much: number): void {
    const place = this.placeIn(one, x, z, PLACE.young);
    // If all are taken by others elsewhere, only the stars show it.
    if (Math.hypot(place.x - x, place.z - z) < SAME_PLACE) place.again.hit(much);
  }

  // ── what answers ──────────────────────────────────────────────────────────

  private readonly named = (name: string): One => this.ones.find((one) => one.name === name)!;

  /** Who answers light that comes from there, the nearest first. Each level of Local Group Coupling lets
   *  one more do so, and with the last all of them do. */
  answering(from: THREE.Vector3, but: One | null, everyone = false): One[] {
    const level = this.levels['Local Group Coupling'] ?? 0, away = (one: One) => one.at.distanceTo(from), nearest = (all: One[]) => all.sort((a, b) => away(a) - away(b));
    const others = IN_ORDER.map(this.named).filter((one) => one !== but);
    // The one it belongs to comes before all others.
    const host = others.filter((one) => but && one.name === HOST[but.host]), rest = others.filter((one) => !host.includes(one));
    const inTurn = [...host, ...nearest(rest.filter((one) => one.great)), ...rest.filter((one) => !one.great)];
    return nearest(everyone || level >= CARDS['Local Group Coupling'] ? inTurn : inTurn.slice(0, 1 + level));
  }

  /** Light runs through a great galaxy from there. */
  private runThrough(one: One, x: number, z: number, own: boolean, peak: number, far = 1): void {
    const free = one.fronts.indexOf(null);
    if (free >= 0) one.fronts[free] = { x, z, age: 0, peak, own, far };
    else one.all.hit(0.3 * peak);
    one.since = 0;
  }

  private answer(one: One, from: THREE.Vector3, much: number): void {
    const { large, great } = one;
    if (!great || !large) return one.all.hit(much);
    const bright = much * (large.drawn ? ANSWERS : 1);
    if (this.still) return one.all.hit(0.75 * bright);
    // Soon after another one it only shines on.
    if (one.since < 0.9) return one.all.hit(0.32 * much);
    const rim = large.frame.worldToLocal(from.clone()).setY(0).setLength(EDGE * 0.92);
    this.runThrough(one, rim.x, rim.z, false, bright);
  }

  /** Light leaves a place: across the dark, to those that answer, and perhaps back. */
  private send(from: THREE.Vector3, much: number, to: readonly One[], place?: Touchable, reach = 1): void {
    if (this.still) {
      for (const other of to) this.answer(other, from, much);
      return;
    }
    const free = this.gone.indexOf(null);
    if (free >= 0) this.gone[free] = { from: from.clone(), age: 0, peak: much, far: reach };
    let farthest = 0;
    for (const other of to) {
      const far = other.at.distanceTo(from), rim = other.great ? 0.7 * other.large!.scale * EDGE : 0;
      if (reach < 1 && far - rim > FARTHEST * reach) continue;
      farthest = Math.max(farthest, far);
      this.later.push({ at: this.clock + Math.max(0.35, secondsFor(far - rim)), go: () => this.answer(other, from, much) });
    }
    if (place && to.length && (this.levels.Andromeda ?? 0) > 0) this.later.push({ at: this.clock + BACK.after * secondsFor(farthest), go: () => place.again.hit(BACK.light) });
  }

  // ── what is touched ───────────────────────────────────────────────────────

  private oneOf({ what, who }: Touched): One | null {
    return who < 0 || what === 'stranger' ? null : this.ones[what === 'small' ? this.world.large.length + who : who];
  }

  /** Lights the touched thing at once. */
  private lights(touched: Touched): Touchable {
    const { what, at, x, z } = touched, one = this.oneOf(touched);
    if (!one) return this.spotAt(at, what !== 'stream');
    if (what === 'small' || what === 'cloud' || what === 'middle') one.core.held = HELD;
    if (what === 'small') return { again: one.all };
    const kind = what === 'cloud' || what === 'pink' ? PLACE.pink : what === 'middle' ? PLACE.middle : what === 'star' ? PLACE.old : what === 'dust' ? PLACE.dust : PLACE.young;
    const place = this.placeIn(one, x, z, kind);
    place.held = HELD;
    return place;
  }
  /** It shines again, softly, as an answer lands there. Which light that is one sees only then: meanwhile
   *  another tap may have it. */
  private shinesAgain({ what, who, at, x, z }: Touched): void {
    const one = this.oneOf({ what, who, at, x, z });
    if (!one) this.spots.find((s) => s.at.distanceTo(at) < SAME_SPOT)?.again.hit(LANDS);
    else if (what === 'small') one.all.hit(LANDS);
    else this.shinesAt(one, { x, z }, LANDS);
  }
  /** The one of its places that can light there. */
  private placeIn(one: One, x: number, z: number, kind: number): Place {
    const busy = (p: Place) => p.value * this.shares.places > 0.16 || p.held > 0 || p.again.value > 0.1;
    const { slot, fresh } = slotFor(one.places, (i) => Math.hypot(one.places[i].x - x, one.places[i].z - z), SAME_PLACE, busy), place = one.places[slot];
    if (fresh) Object.assign(place, { x, z, what: kind, value: 0, again: comesBack() });
    return place;
  }
  /** A nova in Andromeda's gold. */
  private flares({ x }: Touched, at: THREE.Vector3, wait = 0): void {
    this.novae.flare(at, 0.85 + 0.3 * Math.abs((x * 7.3) % 1), wait);
  }

  /** In the dark between them. */
  private spotAt(at: THREE.Vector3, gas: boolean): Spot {
    const { slot, fresh } = slotFor(this.spots, (i) => this.spots[i].at.distanceTo(at), SAME_SPOT, (s) => s.value > SPENT || s.held > 0 || s.again.value > SPENT), spot = this.spots[slot];
    if (fresh) {
      spot.at.copy(at);
      // While it shines it stays what it is, or its gas would go out and on again as taps beside it fall on a stream.
      Object.assign(spot, { age: 0, value: 0, again: comesBack(), gas });
      this.air.begin(slot, at);
    }
    spot.held = HELD;
    return spot;
  }

  private answered(answer: (lens: Lens) => void, lens: Lens): void {
    this.waiting = null;
    answer(lens);
    this.sinceLeft = 0;
  }
  /** The others answer. */
  private leave(touched: Touched, goal: Goal, hand: number, lens: Lens): void {
    // What falls out of the dark into a galaxy is answered by all others.
    const into = goal.of && this.named(goal.of.name), there = into?.large!.frame.worldToLocal(goal.at.clone()), all = this.answering(goal.at, this.oneOf(touched) ?? into ?? null), ours = (this.levels.Andromeda ?? 0) > 0;
    const lands = into && there ? () => this.shinesAt(into, there, LANDS) : () => this.shinesAgain(touched);
    this.gathers(all, goal, ours && this.sinceLeft >= THREAD.after ? THREAD.many : 1, hand, lens, ours ? lands : undefined);
  }
  /** Before there were motes light left the place. @param reach how much of it is wanted */
  private leaveAsBefore(touched: Touched, place: Touchable, reach = 1): void {
    const one = this.oneOf(touched), { x, z } = touched, light = reach < 1 ? Math.min(1, WAVE_LIGHT * reach) : 1;
    if (one?.great && !this.still) this.runThrough(one, x, z, true, light * (one.name === 'andromeda' ? 1 : 0.75), reach);
    const from = !one ? touched.at : one.great ? toScene(one.large!, x, z) : one.at;
    this.send(from, light, this.answering(from, one), place, reach);
  }

  // ── from one moment to the next ───────────────────────────────────────────

  /** The light on its way across the dark. Answers with how much of the picture it lights. */
  private stepBetween(dt: number): number {
    const { uGoneFrom, uGoneLight } = this.shared, bright = this.gone.map((g, i) => {
      if (!g) return 0;
      g.age += dt;
      const far = ACROSS[0] * g.age + ACROSS[1] * g.age ** 2;
      if (far > FARTHEST * g.far) {
        this.gone[i] = null;
        return 0;
      }
      uGoneFrom.value[i].set(g.from.x, g.from.y, g.from.z, far);
      return g.peak * smoothstep(far, 1.5, 9) * (1 - smoothstep(far, 45 * g.far, 92 * g.far));
    });
    const sum = bright.reduce((a, b) => a + b, 0), { shares } = this;
    shares.gone = share(shares.gone, sum, TOGETHER.gone, dt);
    bright.forEach((b, i) => { uGoneLight.value[i] = b * shares.gone * shares.picture; });
    return 0.12 * sum * shares.gone;
  }

  /** Of the light touched places had before there were motes. */
  private get strength(): { place: number; middle: number } {
    const { old, bright } = tapWishes[6];
    return old ? { place: 1, middle: 1 } : { place: THREE.MathUtils.lerp(PLACE_LIGHT.far, PLACE_LIGHT.near, this.close) * bright, middle: Math.min(1, MIDDLE_LIGHT * bright) };
  }

  private showSmall(which: number, one: One): void {
    const k = Math.min(1, Math.max(one.core.value, 0.8 * one.all.value));
    this.shared.uTapSmall.value[which >> 2].setComponent(which & 3, k);
    this.world.small[which].touched?.(k);
  }

  /** Moves the fronts in a large one on, and tells its shaders. Answers with how much of the picture it
   *  lights. */
  private stepLarge(one: One, { drawn, scale }: Large, dt: number): number {
    const { place, middle } = this.strength;
    const fronts = one.fronts.map((n, i) => {
      if (!n) return null;
      n.age += dt;
      const far = n.own ? OWN_WAY[0] * n.age + OWN_WAY[1] * n.age ** 2 : (drawn ? ANSWER : ANSWER_OURS) * n.age;
      const reach = n.far * (drawn ? (n.own ? REACH : 2 * scale * EDGE + 4) : n.own ? REACH_OURS.own : REACH_OURS.answer);
      if (far >= reach) {
        one.fronts[i] = null;
        return null;
      }
      // It dims as it spreads, and a tap's own thins out as well.
      const fades = (1 - (far / reach) ** 2.2) ** 1.2 / (n.own ? 1 + (far / THINS) ** 2 : 1);
      return { x: n.x, z: n.z, far, light: n.peak * smoothstep(n.age, 0, n.own ? 0.16 : 0.45) * fades };
    });
    const sum = fronts.reduce((all, f) => all + (f?.light ?? 0), 0), through = fronts.reduce((all, f) => all + (f ? f.light * Math.min(1, f.far / 7) : 0), 0);
    one.share = share(one.share, sum, TOGETHER.fronts, dt);
    const on = one.all.value > 0 || one.core.value > 0.002 || sum > 0 || one.places.some((p) => p.value > 0.002 || p.again.value > 0.002);
    if (drawn) {
      const { picture } = this.shares, { uTapOn, uTapAll, uTapHow, uTapDeep, uTapFront, uTapPlace } = drawn.tap;
      uTapOn.value = on ? 1 : 0;
      uTapAll.value = Math.max(one.all.value * (one.covers ? picture : 1), one.great ? 0 : 1.5 * one.core.value);
      uTapHow.value.set(...HOW, one.core.value * middle);
      uTapDeep.value.set(DEEP[0] / scale, DEEP[1] / scale);
      uTapFront.value.forEach((v, i) => {
        const f = fronts[i];
        if (f) v.set(f.x, f.z, f.far / scale, f.light * one.share * picture);
        else v.w = 0;
      });
      uTapPlace.value.forEach((v, i) => v.set(one.places[i].x, one.places[i].z, place * shines(one.places[i], this.shares.places), one.places[i].what));
    } else if (on) this.showOurs(one, fronts);
    return one.covers * (0.5 * one.all.value + MIDDLE * one.core.value + one.share * through);
  }

  /** Ours has T5's own waves and places (galaxy/tap.ts). While nothing answers, that has them. */
  private showOurs(one: One, fronts: ReadonlyArray<{ x: number; z: number; far: number; light: number } | null>): void {
    const { uWave, uWaveFront, uPlace, uAnswers } = this.ours, waves = uWave.value as THREE.Vector4[], { still } = this;
    uWaveFront.value.set(still ? 7 : 1.2, still ? 7 : 4.5, 0);
    waves.forEach((v, i) => {
      const f = fronts[i];
      // All of it at once is one wide wave around its middle.
      if (i === waves.length - 1 && one.all.value > 0) v.set(0, 0, still ? 3 : 4.6, OURS_MORE * 0.8 * one.all.value);
      else if (f) v.set(f.x, f.z, f.far, OURS_MORE * f.light * one.share);
      else v.w = 0;
    });
    (uPlace.value as THREE.Vector4[]).forEach((v, i) => v.set(one.places[i].x, one.places[i].z, this.strength.place * shines(one.places[i], this.shares.places), PLACE.young));
    uAnswers.value = 1;
  }

  private stepSpots(dt: number, lens: Lens): void {
    const { spots, shares, still } = this;
    for (const s of spots) {
      stepLit(s, dt, 1.0, still ? 7 : RISES);
      s.again.step(dt);
      s.age += dt;
    }
    shares.spots = share(shares.spots, spots.reduce((sum, s) => sum + s.value, 0), TOGETHER.spots, dt);
    spots.forEach((s, i) => {
      const k = this.strength.place * shines(s, shares.spots);
      this.shared.uSpot.value[i].set(s.at.x, s.at.y, s.at.z, k);
      this.air.show(i, s.gas ? k : 0, s.age, still, lens, tapWishes[6].old ? AIR.before : AIR.now);
    });
  }

  /** How much of the window each great one covers, from a few points of its disc. */
  private look({ camera }: Lens): void {
    const far = 0.72 * EDGE, MANY = 40;
    this.sinceLook = 0;
    camera.updateMatrixWorld();
    for (const one of this.ones) {
      if (!one.great || !one.large) continue;
      one.large.frame.updateWorldMatrix(true, false);
      const seen = (x: number, z: number) => toScene(one.large!, x, z).project(camera);
      let inside = 0;
      for (let i = 0; i < MANY; i++) {
        const r = far * Math.sqrt((i + 0.5) / MANY), p = seen(r * Math.cos(i * 2.4), r * Math.sin(i * 2.4));
        if (Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z < 1) inside++;
      }
      const middle = seen(0, 0), x = seen(1, 0).sub(middle), z = seen(0, 1).sub(middle);
      one.covers = Math.min(1, (inside / MANY) * (Math.PI * far * far * Math.abs(x.x * z.y - x.y * z.x)) / 4);
    }
  }
}
