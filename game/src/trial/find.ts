// trial/find.ts — what is under the finger, and where on the screen things are, for a picture that says what its knots
// and threads are. A picture may do both in its own way instead.

import { Vector3 } from 'three';
import { least, type UnderFinger } from '../scene/feedback/touch';
import type { Circle, Touched, Where } from './scene';

export interface Knot {
  name: string;
  at: Vector3;
  /** From its middle to its edge, in units. */
  reach: number;
}
export interface Thread {
  name: string;
  /** From one end to the other, evenly spaced and close enough together to be a line. Each end lies in a knot. Ours begins
   *  at Shapley. */
  path: readonly Vector3[];
  /** Half as wide as it is, in units. */
  wide: number;
}
export interface Web {
  knots: readonly Knot[];
  threads: readonly Thread[];
}

/** Whether a place has gone out: a knot, or a thread at one of its places. */
export type Dark = (name: string, place?: number) => boolean;
/** Whether something is seen there at all. Where there is not, a finger finds only the void. */
export type Shines = (name: string, at: Vector3) => boolean;

/** In points: this far beside a thread still counts as the thread. */
const BESIDE = 10;
/** And no farther than this does something go from a void to a thread. */
const DRAWN = 260;

/** @param middle about where a tap into nothing lies: as deep in the scene as this */
export function find({ knots, threads }: Web, under: UnderFinger<never>, dark: Dark, shines: Shines, middle = new Vector3()): Touched {
  const seen = knots.filter(({ name, at }) => shines(name, at)).map((knot) => ({ knot, ...under.see(knot.at) }));
  const on = seen.filter(({ knot, away, unit }) => away - Math.max(12, knot.reach * unit) <= under.slack);
  const places = threads.flatMap((thread) => thread.path.map((at, i) => ({ thread, at, i, ...under.see(at) }))).filter(({ thread, at }) => shines(thread.name, at));
  const nearest = (some: typeof places) => (some.length ? least(some, ({ away }) => away) : null), near = nearest(places);
  const beside = near && near.away <= under.slack + BESIDE + near.thread.wide * near.unit ? { ...near, isDark: dark(near.thread.name, near.i) } : null;
  if (on.length) {
    const { knot } = least(on, ({ away }) => away), isDark = dark(knot.name);
    // One that has gone out leaves the finger to a thread that still shines there.
    if (!isDark || !beside || beside.isDark) return { what: 'knot', name: knot.name, at: knot.at.clone(), way: [], dark: isDark };
  }
  if (beside) {
    const { thread: { path, name }, at, i, isDark } = beside, back = isDark || i < path.length / 2;
    return { what: 'thread', name, at: at.clone(), way: back ? path.slice(0, i + 1).reverse() : path.slice(i), dark: isDark };
  }
  const goal = nearest(places.filter(({ thread, i }) => !dark(thread.name, i)));
  return { what: 'void', name: 'void', at: under.ray.closestPointToPoint(middle, new Vector3()), way: goal && goal.away < DRAWN ? [goal.at] : [] };
}

/** As a circle on the screen. */
export function circle(under: UnderFinger<never>, at: Vector3, reach: number): Circle {
  const { sx, sy, unit } = under.see(at);
  return { x: sx, y: sy, r: reach * unit };
}
/** @param thread the one from Shapley to us */
export const whereOf = (under: UnderFinger<never>, shapley: Knot, we: Knot, { name, path, wide }: Thread, dark: Dark, around: readonly Circle[]): Where => ({
  shapley: circle(under, shapley.at, shapley.reach),
  we: circle(under, we.at, we.reach),
  thread: path.filter((_, i) => !dark(name, i)).map((at) => circle(under, at, wide)),
  around,
});
