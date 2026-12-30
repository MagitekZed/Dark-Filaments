// trial/hands.ts — what a tap leaves: a soft light under the finger, and a few motes. What it has touched the picture has
// said. The motes fly as those of T5 and T6 do (scene/feedback/handful.ts, throws.ts).
//
//   knot     they fall into it from around the finger
//   thread   they run along it to the next knot. If it is dark, or leads to Shapley and that goes, they go out on the way
//   void     while matter still streams, some of the mist goes to the nearest thread. After that a small light stands there
//            for a while, and nothing comes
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
import type { UnderFinger } from '../scene/feedback/touch';
import { drawing } from '../scene/stage/drawing';
import { flows, type Show, type Touched } from './scene';

const HANDFUL = 8, REFILL = 14;
const SLOTS = 120, FULLY_LIT = { flying: 26, stars: 8 };
const LOOK = { size: [0.045, 0.085], trail: 0.14, most: 6 } as const;
/** Where on their way along a thread they have reached it; and how far they come if they do not arrive. */
const JOINS = 0.12, GOES_OUT = [0.2, 0.42] as const;
/** What hangs on Shapley and goes with it is no farther from it than this, in units. */
const HANGS = 5.2;
/** The light a tap leaves in an empty void, and its seconds. */
const LEFT = { size: 0.075, seconds: 3.4, tint: [0.62, 0.78, 1.1] } as const;
/** With less movement: after how many seconds a star comes up. */
const STANDS = [0.5, 0.9] as const;

/** The light under the finger is so far from the eye, wherever the touched thing is, or it would be larger on some things
 *  than on others. In units; and across it. */
export const GLOW = { away: 30, width: 5.2, warm: [0.34, 0.21, 0.09], cold: [0.075, 0.11, 0.185] } as const;

export class Hands {
  readonly warm = new TapGlows(6, GLOW.width);
  readonly cold = new TapGlows(6, GLOW.width);
  private readonly motes = new Handful(SLOTS, FULLY_LIT);
  private readonly bucket = new Bucket();
  private readonly half = { value: 1 };
  private readonly density = { value: 1 };
  readonly drawn = createHandfulMesh(this.motes, { uHalfH: this.half, uDensity: this.density });

  touch(touched: Touched, under: UnderFinger<never>, finger: boolean, { eye, width, height, less, streams }: Show): void {
    const { what, at, way, dark, lost } = touched, hand = handOf(finger, width, height), window = { width, height };
    (what === 'void' || dark ? this.cold : this.warm).tap(under.ray.at(GLOW.away, new THREE.Vector3()));
    const axes = [0, 1, 2].map((i) => new THREE.Vector3().setFromMatrixColumn(eye.matrixWorld, i)) as unknown as Axes;
    const t: Hand = { from: under.ray.closestPointToPoint(at, new THREE.Vector3()), see: (p) => under.see(p), disc: axes, eye: axes, hand, window, wishes: RECOMMENDED, ...LOOK, size: [...LOOK.size] };
    const send = (motes: readonly Sent[]) => { for (const m of motes) this.motes.send(less && m.trail ? standing(m, between(...STANDS)) : m); };
    if (what === 'void' ? !flows(streams) : dark && what === 'knot') return send([left(t)]);
    if (lost && !dark && at.distanceTo(way.at(-1) ?? at) < HANGS) return;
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
