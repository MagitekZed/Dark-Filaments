// picture/web.ts — the web as gravity has made it (make/web.mjs): for every light where it is at four times, how dense it is there,
// and what the picture has to know of it: which knot it falls into, and where along our thread it lies.

import { Vector3 } from 'three';
import type { Knot, Thread } from '../find';
import bin from './web.bin?url&inline';
import web from './web.json';
import { unpack } from './unpack';

/** How many lights there are, and what the graphics card is told of each. */
export interface Lights {
  many: number;
  /** How many fall into each knot. */
  inKnots: number[];
  /** Four times one after the other: x, y, z from 0 to 1 in the box, and in the fourth place how much light it has (at the
   *  beginning), and then how dense it is around it. */
  places: Uint16Array;
  /** How far along our thread (0 Shapley, 1 us), how much it belongs to it, by chance, into which knot it falls (0: none; and 128
   *  more if it goes dark with the thread). */
  what: Uint8Array;
  /** Three by chance, and how much it belongs to its knot. */
  more: Uint8Array;
}
export const BOX = { from: web.from, span: web.span };
const v = ([x, y, z]: number[]) => new Vector3(x, y, z);
const clamp = (x: number) => Math.min(1, Math.max(0, x)), smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));

/** The two that one buys and that are not on our thread. They are to be crowds of their own, so they are larger than gravity has made
 *  them, take more of what has fallen around them, and draw it together (path.ts). */
const RICH: readonly string[] = ['Coma Cluster', 'Perseus Cluster'];
export const KNOTS: Knot[] = web.knots.map(({ name, at, reach }) => ({ name, at: v(at), reach: RICH.includes(name) ? 1.2 : reach }));
export const knot = (name: string): Knot => KNOTS.find((k) => k.name === name)!;
export const SHAPLEY = knot('Shapley Supercluster'), US = knot('us'), NEXT = knot('Centaurus Cluster');
const path = web.thread.map(v), last = path.length - 1, joint = path.reduce((best, p, i) => (p.distanceToSquared(NEXT.at) < path[best].distanceToSquared(NEXT.at) ? i : best), 0);
/** All of it, from Shapley to us. */
export const ALL: Thread = { name: 'thread', path, wide: 0.35 };
/** As far as the next knot before us; and the rest. */
const THREAD: Thread = { name: ALL.name, path: path.slice(0, joint + 1), wide: 0.35 }, REST: Thread = { name: 'near thread', path: path.slice(joint), wide: 0.35 };
const OTHERS: Thread[] = web.threads.map((t, i) => ({ name: `thread ${i + 1}`, path: t.map(v), wide: 0.25 }));
/** For what is drawn along them: ours first. */
export const WOUND: readonly Thread[] = [ALL, ...OTHERS];
/** What dims a light by its place, each from where to where, and `by` how much: far behind; right before the eye; around us; below
 *  us; and at both ends of a wide window. The shaders draw by it (path.ts), and a finger finds by it what it can touch. */
export const DIMS = {
  behind: { from: -3, to: -27, by: 0.9 }, before: { from: 5, to: 11, by: 1 }, us: { from: 5, to: 1, by: 0.65 },
  below: { from: -8, to: -13, by: 0.45 }, left: { from: -5, to: -11, by: 0.7 }, right: { from: 14, to: 23, by: 0.6 },
} as const;
const { behind, before, us, below, left, right } = DIMS;
/** How bright what is not on our thread is drawn there once all has fallen. */
function bright({ x, y, z }: Vector3, toUs: number): number {
  return ([[behind, z], [before, z], [us, toUs], [below, y], [left, x], [right, x]] as const).reduce((light, [{ from, to, by }, at]) => light * (1 - by * smooth((at - from) / (to - from))), 1);
}
const brightAt = (p: Vector3) => bright(p, p.distanceTo(US.at));
/** What a finger can touch, and a line keeps off if it can. There are so many faint ones that there would hardly be a void
 *  between them: with these, three quarters of a phone's picture are one. */
const LEAST = 0.4;
export const AROUND: readonly Thread[] = OTHERS.filter(({ path: p }) => p.reduce((sum, at) => sum + brightAt(at), 0) / p.length >= LEAST);
export const TOUCHABLE = { knots: KNOTS.filter(({ at, name }) => !name.startsWith('group') || brightAt(at) >= LEAST), threads: [THREAD, REST, ...AROUND] };

/** All that is a part of ours. */
export const OURS: readonly string[] = [THREAD.name, REST.name, SHAPLEY.name, NEXT.name, US.name];

/** Along our thread, 0 at Shapley and 1 at us: where the gaps open, and half as wide as they are empty. The dark goes from
 *  the one to the other, which lies before the next knot: Centaurus stays with us. */
export const GAPS = { upper: { at: 0.195, half: 0.055 }, lower: { at: 0.64, half: 0.03 } } as const;
/** What the upper one leaves of it begins with a small clump, here. Before that there is hardly anything. */
export const FIRST_LEFT = 0.335;
/** Where its strands meet: in the little knot below Shapley, and in Centaurus. */
export const CLUMPS: readonly number[] = [0.19, joint / last];
/** Which places of it have gone out. */
export const isOut = (place: number, shapley: number, front: number): boolean => {
  const s = place / last;
  return s < GAPS.upper.at ? !shapley : s < GAPS.lower.at && (s - GAPS.upper.at) / (GAPS.lower.at - GAPS.upper.at) < front;
};

/** From how far around a knot what has fallen there belongs to it. */
const TAKES = KNOTS.map(({ name, reach }) => (RICH.includes(name) ? 2 : 0.8 * reach));

/** @param pause lets the page breathe */
export async function lights(chance: () => number, pause: () => Promise<void>): Promise<Lights> {
  const text = atob(bin.slice(bin.indexOf(',') + 1)), bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  await pause();
  const many = web.many, places = inNoOrder(await unpack(bytes, many, web.side, web.middle, BOX, pause), chance), what = new Uint8Array(4 * many), more = new Uint8Array(4 * many);
  // They lie on our thread, but do not go dark with it.
  const stays = new Set([KNOTS.indexOf(NEXT), KNOTS.indexOf(US)]), p = new Vector3(), inKnots = KNOTS.map(() => 0);
  for (let i = 0; i < many; i++) {
    if (i % 20000 === 19999) await pause();
    p.fromArray(places, 16 * i + 12).multiplyScalar(web.span / 65535).addScalar(BOX.from);
    // A strand that lies behind it or before it is part of it for the eye, which only ever looks along z.
    let near = Infinity, along = 0;
    for (let j = 0; j < path.length; j++) { const d = (p.x - path[j].x) ** 2 + (p.y - path[j].y) ** 2 + (0.35 * (p.z - path[j].z)) ** 2; if (d < near) { near = d; along = j; } }
    let k = 0, much = 0;
    for (let j = 0; j < KNOTS.length; j++) { const m = 1 - Math.sqrt(p.distanceToSquared(KNOTS[j].at)) / TAKES[j]; if (m > much) { much = m; k = j + 1; } }
    // All around the far half of it goes dark with it, or two strands and a branch would hang there from nothing.
    const part = along / joint, wide = 1.8 + 1.8 * smooth(1.5 - 1.7 * part), goes = part < 1 && !(stays.has(k - 1) && much > 0.1) && Math.sqrt(near) < wide * (0.8 + 0.4 * chance()) ? 1 : 0;
    what.set([Math.round((255 * along) / last), Math.round(255 * (1 - smooth((Math.sqrt(near) - 0.8) / 0.9)) * (stays.has(k - 1) ? 1 - smooth(2.5 * much) : 1)), 255 * chance(), k + 128 * goes], 4 * i);
    more.set([255 * chance(), 255 * chance(), 255 * chance(), Math.round(255 * smooth(2.5 * much))], 4 * i);
    if (much > 0.2) inKnots[k - 1]++;
  }
  // All on our thread are galaxies, too, so they come first.
  let first = 0;
  for (let i = 0; i < many; i++) {
    if (what[4 * i + 1] < 128) continue;
    swap(places, 16, i, first);
    swap(what, 4, i, first);
    swap(more, 4, i, first++);
  }
  return { many, places, what, more, inKnots };
}

/** So that any first part of them stands for all. They were written neighbor after neighbor. */
function inNoOrder(places: Uint16Array<ArrayBuffer>, chance: () => number): Uint16Array<ArrayBuffer> {
  for (let i = places.length / 16 - 1; i > 0; i--) {
    const j = Math.floor(chance() * (i + 1));
    swap(places, 16, i, j);
  }
  return places;
}

/** Two lights change places in a list that has `one` numbers for each. */
function swap(list: Uint16Array | Uint8Array, one: number, i: number, j: number): void {
  const kept = list.slice(one * i, one * i + one);
  list.copyWithin(one * i, one * j, one * j + one);
  list.set(kept, one * j);
}
