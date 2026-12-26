// localGroup/tapping.ts — the tap of T6, Gather: lights what is touched (tapFind.ts) and sends its light
// on to the other galaxies, which answer, the nearest first. Once Andromeda is bought the answers come
// back. How it looks: tapLight.ts.
//
// Light, never movement. All that runs is a brightening of what is there. However fast the taps, each
// galaxy has one amount of light for all of them, and a new light leaves at most every GAP seconds: the
// newest place waits for its turn.
//
// Unit-tested in src/test/engine/t6_group.test.ts.

import * as THREE from 'three';
import { HELD, lit, slotFor, SPENT, stepLit, type Lit } from '../../feedback/touch';
import type { TapLight } from '../galaxy/tap';
import { EDGE } from './discPoints';
import { DWARFS } from './dwarfs';
import { CARDS, type Levels } from './groupLook';
import type { Shared } from './shared';
import { toScene, whatIsTouched, type Large, type Lens, type TapWorld, type Touched } from './tapFind';
import { FRONTS, GONE, PLACE, PLACES, SPOTS } from './tapLight';
import { createTapAir, createTapNovae } from './tapOwnLight';

const { smoothstep } = THREE.MathUtils;

/** The touched place: how fast it lights (1 / s), and in how long it dims to a third. */
const RISES = 22, FADES = 0.85;
/** Seconds between two lights that leave. */
const GAP = 0.4;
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

interface Front {
  x: number;
  z: number;
  age: number;
  peak: number;
  /** Of a tap in this very galaxy, not of an answer. */
  own: boolean;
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
  private readonly later: Array<{ at: number; go: () => void }> = [];
  private waiting: { touched: Touched; place: Touchable } | null = null;
  private levels: Levels = {};
  private clock = 0;
  private sinceLeft = Infinity;
  private sinceLook = Infinity;
  private readonly shares = { gone: 1, places: 1, spots: 1, picture: 1 };

  /** @param order when what a tap brings itself is drawn */
  constructor(world: TapWorld, shared: Shared, ours: TapLight['uniforms'], into: THREE.Object3D, order: { air: number; novae: number }) {
    this.world = world;
    this.shared = shared;
    this.ours = ours;
    this.air = createTapAir(into, order.air, SPOTS, shared);
    this.novae = createTapNovae(into, order.novae);
    this.strangers = world.strangers.map(lit);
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
    const touched = whatIsTouched(this.world, lens, x, y, finger, this.levels);
    if (touched.what === 'stranger') {
      this.strangers[touched.who].held = HELD;
      return touched;
    }
    const place = this.lights(touched);
    if (this.sinceLeft >= GAP) this.leave(touched, place);
    else this.waiting = { touched, place };
    return touched;
  }

  /** Something was bought: it comes in its own light, and all others answer it once. A great one opens
   *  slowly, and its light leaves once most of it is there: a flash before that would look like something
   *  else. */
  bought(name: string): void {
    const one = this.named(name), leaves = () => this.send(one.at, 0.9, this.answering(one.at, one, true));
    if (one.great) this.later.push({ at: this.clock + OPENS, go: leaves });
    else {
      one.all.hit(1);
      leaves();
    }
  }

  step(dt: number, lens: Lens): void {
    this.clock += dt;
    this.sinceLeft += dt;
    if (this.waiting && this.sinceLeft >= GAP) this.leave(this.waiting.touched, this.waiting.place);
    for (let i = this.later.length - 1; i >= 0; i--) if (this.later[i].at <= this.clock) this.later.splice(i, 1)[0].go();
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

  sized(half: number): void {
    this.novae.sized(half);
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
  private runThrough(one: One, x: number, z: number, own: boolean, peak: number): void {
    const free = one.fronts.indexOf(null);
    if (free >= 0) one.fronts[free] = { x, z, age: 0, peak, own };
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
  private send(from: THREE.Vector3, much: number, to: readonly One[], place?: Touchable): void {
    if (this.still) {
      for (const other of to) this.answer(other, from, much);
      return;
    }
    const free = this.gone.indexOf(null);
    if (free >= 0) this.gone[free] = { from: from.clone(), age: 0, peak: much };
    let farthest = 0;
    for (const other of to) {
      const far = other.at.distanceTo(from), rim = other.great ? 0.7 * other.large!.scale * EDGE : 0;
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
    if (what === 'star') this.novae.flare(at, 0.85 + 0.3 * Math.abs((x * 7.3) % 1));
    const kind = what === 'cloud' || what === 'pink' ? PLACE.pink : what === 'middle' ? PLACE.middle : what === 'star' ? PLACE.old : what === 'dust' ? PLACE.dust : PLACE.young;
    const busy = (p: Place) => p.value * this.shares.places > 0.16 || p.held > 0 || p.again.value > 0.1;
    const { slot, fresh } = slotFor(one.places, (i) => Math.hypot(one.places[i].x - x, one.places[i].z - z), 0.7, busy), place = one.places[slot];
    if (fresh) Object.assign(place, { x, z, what: kind, value: 0, again: comesBack() });
    place.held = HELD;
    return place;
  }

  /** In the dark between them. */
  private spotAt(at: THREE.Vector3, gas: boolean): Spot {
    const { slot, fresh } = slotFor(this.spots, (i) => this.spots[i].at.distanceTo(at), 1.6, (s) => s.value > SPENT || s.held > 0 || s.again.value > SPENT), spot = this.spots[slot];
    if (fresh) {
      spot.at.copy(at);
      // While it shines it stays what it is, or its gas would go out and on again as taps beside it fall on a stream.
      Object.assign(spot, { age: 0, value: 0, again: comesBack(), gas });
      this.air.begin(slot, at);
    }
    spot.held = HELD;
    return spot;
  }

  private leave(touched: Touched, place: Touchable): void {
    const one = this.oneOf(touched), { x, z } = touched;
    this.sinceLeft = 0;
    this.waiting = null;
    if (one?.great && !this.still) this.runThrough(one, x, z, true, one.name === 'andromeda' ? 1 : 0.75);
    const from = !one ? touched.at : one.great ? toScene(one.large!, x, z) : one.at;
    this.send(from, 1, this.answering(from, one), place);
  }

  // ── from one moment to the next ───────────────────────────────────────────

  /** The light on its way across the dark. Answers with how much of the picture it lights. */
  private stepBetween(dt: number): number {
    const { uGoneFrom, uGoneLight } = this.shared, bright = this.gone.map((g, i) => {
      if (!g) return 0;
      g.age += dt;
      const far = ACROSS[0] * g.age + ACROSS[1] * g.age ** 2;
      if (far > 95) {
        this.gone[i] = null;
        return 0;
      }
      uGoneFrom.value[i].set(g.from.x, g.from.y, g.from.z, far);
      return g.peak * smoothstep(far, 1.5, 9) * (1 - smoothstep(far, 45, 92));
    });
    const sum = bright.reduce((a, b) => a + b, 0), { shares } = this;
    shares.gone = share(shares.gone, sum, TOGETHER.gone, dt);
    bright.forEach((b, i) => { uGoneLight.value[i] = b * shares.gone * shares.picture; });
    return 0.12 * sum * shares.gone;
  }

  private showSmall(which: number, one: One): void {
    const k = Math.min(1, Math.max(one.core.value, 0.8 * one.all.value));
    this.shared.uTapSmall.value[which >> 2].setComponent(which & 3, k);
    this.world.small[which].touched?.(k);
  }

  /** Moves the fronts in a large one on, and tells its shaders. Answers with how much of the picture it
   *  lights. */
  private stepLarge(one: One, { drawn, scale }: Large, dt: number): number {
    const fronts = one.fronts.map((n, i) => {
      if (!n) return null;
      n.age += dt;
      const far = n.own ? OWN_WAY[0] * n.age + OWN_WAY[1] * n.age ** 2 : (drawn ? ANSWER : ANSWER_OURS) * n.age;
      const reach = drawn ? (n.own ? REACH : 2 * scale * EDGE + 4) : n.own ? REACH_OURS.own : REACH_OURS.answer;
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
      uTapHow.value.set(...HOW, one.core.value);
      uTapDeep.value.set(DEEP[0] / scale, DEEP[1] / scale);
      uTapFront.value.forEach((v, i) => {
        const f = fronts[i];
        if (f) v.set(f.x, f.z, f.far / scale, f.light * one.share * picture);
        else v.w = 0;
      });
      uTapPlace.value.forEach((v, i) => v.set(one.places[i].x, one.places[i].z, shines(one.places[i], this.shares.places), one.places[i].what));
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
    (uPlace.value as THREE.Vector4[]).forEach((v, i) => v.set(one.places[i].x, one.places[i].z, shines(one.places[i], this.shares.places), PLACE.young));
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
      const k = shines(s, shares.spots);
      this.shared.uSpot.value[i].set(s.at.x, s.at.y, s.at.z, k);
      this.air.show(i, s.gas ? k : 0, s.age, still, lens);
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
