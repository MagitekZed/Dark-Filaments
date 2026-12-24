// ui/linePlace.ts — where a narrator line stands: beside what it speaks of and never over
// it, off the bright middle of the picture if it can, clear of the readouts and of all that
// stands at the bottom. A line about nothing in particular hangs in the upper third. PURE.
// Unit-tested in src/test/engine/line_place.test.ts.

import type { Circle } from '../scene/whereabouts';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Around {
  /** Where a line may stand at all. */
  free: Box;
  /** What it must not touch there. */
  taken: readonly Box[];
  thing: readonly Circle[];
  heart: readonly Circle[];
  /** Where it stands already: it moves no farther than it has to. */
  from?: { x: number; y: number } | null;
}

const STEP = 12;
/** How far down the middle of a line about nothing in particular hangs, as a share. */
const UPPER = 0.22;
/** Pixels of dark between a line and its thing. */
const GAP = 14;

const across = (from: number, to: number, x: number) => Math.max(from - x, 0, x - to);
/** From a circle's edge to a box, less than 0 where they overlap. */
function between(b: Box, c: Circle): number {
  const x = across(b.x, b.x + b.width, c.x), y = across(b.y, b.y + b.height, c.y);
  return Math.sqrt(x * x + y * y) - c.r;
}
const nearest = (b: Box, circles: readonly Circle[]) => circles.reduce((least, c) => Math.min(least, between(b, c)), Infinity);
/** How far a box reaches into circles, all of them together. */
const reaches = (b: Box, circles: readonly Circle[], gap: number) =>
  circles.reduce((sum, c) => sum + Math.max(0, gap - between(b, c)), 0);
const overlap = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

export interface Place<Shape> {
  shape: Shape;
  x: number;
  y: number;
  /** To which side its rows are set: 0 left, 0.5 middle, 1 right. It is the side of the
   *  thing, or the middle if that is above or below. */
  lean: number;
}

/** Of the shapes a line can be set in, the one that finds the best place, and that place. */
export function placeLine<Shape extends { width: number; height: number }>(shapes: readonly Shape[], { free, taken, thing, heart, from }: Around): Place<Shape> {
  // What is out of the picture has no beside.
  const near = thing.filter((c) => between(free, c) < 0);
  const diagonal = Math.hypot(free.width, free.height);
  const middle = near.length ? near.reduce((sum, c) => sum + c.x, 0) / near.length : free.x + free.width / 2;
  let best = { shape: shapes[0], x: free.x, y: free.y, width: 0, height: 0 }, least = Infinity;
  for (const shape of shapes) {
    const { width, height } = shape;
    for (let y = free.y; y <= free.y + free.height - height; y += STEP) {
      for (let x = free.x; x <= free.x + free.width - width; x += STEP) {
        const box = { x, y, width, height };
        if (taken.some((t) => overlap(box, t))) continue;
        const down = (y + height / 2 - free.y) / free.height, aside = Math.abs(x + width / 2 - middle) / free.width;
        const beside = near.length ? (60 * Math.max(0, nearest(box, near) - GAP)) / diagonal : 5 * Math.abs(down - UPPER);
        const wish = from ? (20 * Math.hypot(x - from.x, y - from.y)) / diagonal : beside + aside + 0.6 * down + height / free.height;
        if (wish >= least) continue; // what it covers only makes it worse
        const cost = wish + 0.8 * reaches(box, thing, 0) + 0.1 * reaches(box, thing, GAP) + 0.3 * reaches(box, heart, 0);
        if (cost < least) [best, least] = [{ ...box, shape }, cost];
      }
    }
  }
  const { shape, x, y } = best;
  // The part of the thing nearest to it.
  const next = near.reduce((a, b) => (between(best, b) < between(best, a) ? b : a), near[0]);
  return { shape, x, y, lean: !next ? 0.5 : next.x < x ? 0 : next.x > x + best.width ? 1 : 0.5 };
}
