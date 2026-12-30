// trial/hands.ts — what a tap leaves: a soft light under the finger, and a few motes. What it has touched the picture has
// said. The motes fly as those of T5 and T6 do (scene/feedback/handful.ts, throws.ts).
//
//   knot     they fall into it from around the finger
//   thread   they run along it to the next knot. If it is dark, or leads to Shapley and that goes, they go out on the way
//   void     while matter still streams, some of the mist goes out to all sides, to the nearest threads (if the panel lets a tap take
//            none, it gathers and goes to the nearest one). After that a small light stands there for a while, and nothing comes
//   group    only the light: the group itself answers (picture/groups.ts)
//
// Under a finger that holds the dark back a light stays (resting): warm on a thing, cold in a void, as those of the taps.
//
// While Shapley goes, a tap on it or on what hangs there of a thread leaves only the light: a mote is larger and brighter than
// the last embers.

import * as THREE from 'three';
import { Bucket, Handful, handOf, standing, type Sent } from '../scene/feedback/handful';
import { createHandfulMesh } from '../scene/feedback/handfulMesh';
import { between } from '../scene/feedback/mote';
import { TapGlows } from '../scene/feedback/tapGlows';
import { RECOMMENDED } from '../scene/feedback/tapWishes';
import { acrossThePicture, beside, FAINT, FALLS_FAR, flung, fromAround, hands, many, mote, OLD_STAR, type Axes, type Hand } from '../scene/feedback/throws';
import { least, type UnderFinger } from '../scene/feedback/touch';
import { drawing } from '../scene/stage/drawing';
import { EIGHTHS, flows, type Goal, type Show, type Touched } from './scene';

const HANDFUL = 8, REFILL = 14;
const SLOTS = 120, FULLY_LIT = { flying: 26, stars: 8 };
const LOOK = { size: [0.045, 0.085], trail: 0.14, most: 6 } as const;
/** Where on their way along a thread they have reached it; and how far they come if they do not arrive. */
const JOINS = 0.12, GOES_OUT = [0.2, 0.42] as const;
/** What hangs on Shapley and goes with it is no farther from it than this, in units. */
const HANGS = 5.2;
/** What a tap takes of the mist: how far it is thrown, in hands, within how many seconds all have set out, how large they are, how long they
 *  go, and so many points a second more, if it is far. All of it is as uneven as can be: eight alike stand around the finger like the hours
 *  of a clock. And they drift on, in a second so much of the throw, and are drawn on while they are still thrown, so that none stands. */
const LEAVES = { thrown: [0.3, 1.1], within: 0.3, drifts: 0.6, size: [0.03, 0.1], pow: 1.5, k: 4, seconds: [1.1, 1.6], fast: 260 } as const;
/** The light a tap leaves in an empty void, and its seconds. */
const LEFT = { size: 0.075, seconds: 3.4, tint: [0.62, 0.78, 1.1] } as const;
/** So far around the finger a tap thins the mist, in hands (handOf). */
const THINS = 0.95;
export const reachOf = (finger: boolean, width: number, height: number): number => THINS * handOf(finger, width, height);
/** How fast the light under a resting finger comes and goes; and once so little of it is left it can be somewhere else. */
const RESTING = 5, GONE = 0.03;
/** With less movement: after how many seconds a star comes up. */
const STANDS = [0.5, 0.9] as const;

/** The light under the finger is so far from the eye, wherever the touched thing is, or it would be larger on some things
 *  than on others. In units; and across it. */
export const GLOW = { away: 30, width: 5.2, warm: [0.34, 0.21, 0.09], cold: [0.075, 0.11, 0.185] } as const;
/** That under a resting finger is weaker and smaller: it stays, and one wants to see what happens there. */
export const RESTS = { width: 4, warm: [0.11, 0.068, 0.029], cold: [0.04, 0.059, 0.1] } as const;

/** The one light that stays as long as a finger does. */
export class Resting extends TapGlows {
  private much = 0;
  private who = NaN;
  constructor() { super(1, RESTS.width); }
  override light(): number { return this.much; }
  override update(): void { /* Its time is not that of a tap. */ }
  /** @param at where it rests; null: nobody does
   *  @param who which finger. Under another one it comes up only when it has gone here: it does not jump */
  rest(at: THREE.Vector3 | null, who: number, dt: number): void {
    const here = at && (who === this.who || this.much < GONE);
    if (here) {
      this.at[0].set(at.x, at.y, at.z, 0);
      this.who = who;
    }
    this.much += ((here ? 1 : 0) - this.much) * (1 - Math.exp(-RESTING * dt));
  }
}

export class Hands {
  readonly warm = new TapGlows(6, GLOW.width);
  readonly cold = new TapGlows(6, GLOW.width);
  readonly resting = { warm: new Resting(), cold: new Resting() };
  private readonly motes = new Handful(SLOTS, FULLY_LIT);
  private readonly bucket = new Bucket();
  private readonly half = { value: 1 };
  private readonly density = { value: 1 };
  readonly drawn = createHandfulMesh(this.motes, { uHalfH: this.half, uDensity: this.density });

  /** @param mist how much of the mist there was still to take, 0 to 1, if the tap has taken some */
  touch(touched: Touched, under: UnderFinger<never>, finger: boolean, { eye, width, height, less, streams, shapley }: Show, mist?: number): void {
    const { what, at, way, dark, lost } = touched, hand = handOf(finger, width, height), window = { width, height };
    const glows = what === 'void' || dark ? this.cold : this.warm, slot = glows.tap(under.ray.at(GLOW.away, new THREE.Vector3())), goes = what !== 'void' && lost && !dark && at.distanceTo(way.at(-1) ?? at) < HANGS;
    // No more light than there is left of what was touched, or a golden ball would stand where Shapley was.
    if (goes) glows.strength[slot] *= shapley;
    const axes = [0, 1, 2].map((i) => new THREE.Vector3().setFromMatrixColumn(eye.matrixWorld, i)) as unknown as Axes;
    const t: Hand = { from: under.ray.closestPointToPoint(at, new THREE.Vector3()), see: (p) => under.see(p), disc: axes, eye: axes, hand, window, wishes: RECOMMENDED, ...LOOK, size: [...LOOK.size] };
    const send = (motes: readonly Sent[]) => { for (const m of motes) this.motes.send(less && m.trail ? standing(m, between(...STANDS)) : m); };
    if (what === 'group' || (mist !== undefined && less)) return;
    if (what === 'void' ? !flows(streams) : dark && what === 'knot') return send([left(t)]);
    if (goes) return;
    if (mist !== undefined) return send(toAllSides(t, this.bucket.take(Math.max(1, Math.round(HANDFUL * mist))), touched.goals ?? []));
    const n = this.bucket.take(what === 'thread' && dark ? HANDFUL / 2 : HANDFUL);
    if (what === 'knot') return send(fromAround(t, n, { ring: [0.7, 1.3], seconds: [0.8, 1.6] }, () => beside(at, 0.12 * hands(t)), { tint: OLD_STAR, flash: 0.5, star: 0 }));
    if (what === 'thread') return send(along(t, n, way, !!lost));
    send(intoTheThread(t, n, way[0] ?? t.from));
  }

  step(dt: number, less: boolean): void {
    this.bucket.step(dt, REFILL, HANDFUL);
    this.motes.step(dt);
    this.half.value = drawing.height / 2;
    this.density.value = drawing.ratio;
    this.drawn.show(+less, RECOMMENDED);
  }

  dispose(): void {
    this.drawn.dispose();
  }
}

/** Alone, and it stands still. */
const left = (t: Hand): Sent => ({
  from: t.from, thrown: new THREE.Vector3(), land: t.from, seconds: 0.05, pow: 1, k: 1, tint: LEFT.tint, size: (LEFT.size * t.hand) / t.see(t.from).unit, trail: 0, flash: 0, star: LEFT.seconds, keepsColor: true,
});

/** They are thrown a little to all sides, come down on the thread, and it carries them off, faster and faster. */
function along(t: Hand, n: number, way: readonly THREE.Vector3[], lost: boolean): Sent[] {
  const at = (k: number) => way[Math.round(k * (way.length - 1))] ?? t.from, off = 0.1 * hands(t), here = t.see(t.from);
  return many(n, (part) => {
    const land = beside(at(lost ? between(...GOES_OUT) : 1), off), there = t.see(land), far = Math.hypot(there.sx - here.sx, there.sy - here.sy);
    return mote(t, {
      ...FALLS_FAR, pow: 1.5, thrown: flung(t, part, [0.3, 0.7], [-0.3, 0.3], t.eye), land, slide: land.clone().sub(beside(at(JOINS), off)),
      seconds: between(0.8, 1.3) + far / 170, near: here.unit / there.unit, tint: OLD_STAR, flash: lost ? 0 : 0.5, star: 0,
    }, acrossThePicture(t));
  });
}

/** Some of the mist goes out of the void, as matter does: each mote is thrown its own way, into another eighth of all around, and goes to what is
 *  nearest there. It glimmers where something shines already, and goes out softly where that is still to come. */
function toAllSides(t: Hand, n: number, goals: readonly Goal[]): Sent[] {
  const [right, up] = t.eye, hand = hands(t), here = t.see(t.from), first = Math.floor(EIGHTHS * Math.random());
  const nearest = (among: readonly Goal[]) => (among.length ? least(among, ({ at }) => t.see(at).away) : undefined);
  const send = (eighth: number, { at, shines }: Goal): Sent => {
    const turn = (2 * Math.PI * (eighth + Math.random())) / EIGHTHS, far = between(...LEAVES.thrown) * hand, land = beside(at, 0.08 * hand), there = t.see(land);
    const thrown = new THREE.Vector3().addScaledVector(right, far * Math.cos(turn)).addScaledVector(up, far * Math.sin(turn));
    return mote({ ...t, size: LEAVES.size }, {
      pow: LEAVES.pow, k: LEAVES.k, thrown, drift: thrown.clone().multiplyScalar(LEAVES.drifts), land, comes: 0.12, wait: between(0, LEAVES.within),
      seconds: between(...LEAVES.seconds) + there.away / LEAVES.fast, near: here.unit / there.unit, tint: FAINT, flash: shines ? 0.4 : 0, star: 0,
    }, acrossThePicture(t));
  };
  const all = Array.from({ length: n }, (_, i) => (first + Math.floor((i * EIGHTHS) / n)) % EIGHTHS).flatMap((eighth) => {
    const goal = goals.find((g) => g.eighth === eighth) ?? nearest(goals.filter((g) => [1, EIGHTHS - 1].includes(Math.abs(g.eighth - eighth))));
    return goal ? send(eighth, goal) : [];
  }), one = nearest(goals);
  return all.length || !one ? all : [send(one.eighth, one)];
}

/** It draws together from around the finger, and goes; or if there is no thread near, that is all. */
function intoTheThread(t: Hand, n: number, goal: THREE.Vector3): Sent[] {
  const [right, up] = t.eye, hand = hands(t), here = t.see(t.from), there = t.see(goal), far = Math.hypot(there.sx - here.sx, there.sy - here.sy);
  return many(n, (part) => {
    const turn = 2 * Math.PI * part, off = between(0.5, 1.1) * hand, aside = (k: number) => new THREE.Vector3().addScaledVector(right, k * Math.cos(turn)).addScaledVector(up, k * Math.sin(turn));
    return mote(t, {
      ...FALLS_FAR, from: t.from.clone().add(aside(off)), thrown: aside(-0.55 * off), land: beside(goal, 0.08 * hand), comes: 0.3,
      seconds: between(1.4, 2.4) + far / 170, near: here.unit / there.unit, tint: FAINT, flash: 0.4, star: 0,
    }, acrossThePicture(t));
  });
}
