// ui/linePlace.ts — where a narrator line stands: beside what it speaks of and never over
// it, off the bright middle of the picture if it can, clear of the readouts and of all that
// stands at the bottom. A line about nothing in particular hangs in the upper third. The lines of
// T6's two moves have places made for them, because their pictures are always the same. PURE.
// Unit-tested in src/test/engine/line_place.test.ts.

import type { MoveName } from '../scene/moves/moveState';
import type { Room } from '../scene/stage/room';
import type { Circle } from '../scene/whereabouts';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** `maybe`: nothing stands there yet, but something may come while the line is there. */
export interface Taken extends Box {
  maybe?: boolean;
}

export interface Around {
  /** Where a line may stand at all. */
  free: Box;
  /** Where a thing can be seen: there, and through the column of upgrades. */
  seen: Box;
  /** What it must not touch there. Where it does not fit between them, on the smallest
   *  screens, it touches as little as possible. */
  taken: readonly Taken[];
  /** What it speaks of, where that is now, and where it will be while the line stands. */
  thing: readonly Circle[];
  later: readonly Circle[];
  /** The bright middle of the picture: it keeps off that if it can. */
  heart: readonly Circle[];
  /** What it must not cover either. */
  kept?: readonly Circle[];
  /** How far down its middle should rather be, as a share. If nothing is said, as high as it
   *  can. */
  level?: number;
  /** Where it stands already. It moves only for a place that is so much better. */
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
/** What it costs a line to lie over something of the interface: more than anything else. */
function inTheWay(line: Box, t: Taken): number {
  const wide = Math.min(line.x + line.width, t.x + t.width) - Math.max(line.x, t.x);
  const high = Math.min(line.y + line.height, t.y + t.height) - Math.max(line.y, t.y);
  return wide > 0 && high > 0 ? (t.maybe ? 1 : 3) * (5e3 + (1e4 * wide * high) / (line.width * line.height)) : 0;
}

/** All of it in the free part, touching nothing. */
const mayStay = (line: Box, { free, taken }: Pick<Around, 'free' | 'taken'>): boolean =>
  line.x >= free.x && line.y >= free.y && line.x + line.width <= free.x + free.width && line.y + line.height <= free.y + free.height
  && taken.every((t) => inTheWay(line, t) === 0);

/** So far up or down it goes for something that has come into its way: the numbers at the top are larger
 *  when the column of a small phone has closed. */
const A_LITTLE = 40;
/** How high a line that stands can go on standing without going across the picture: where it is, or the
 *  nearest height at which it touches nothing. null if that is not near. */
export function staysAt(line: Box, around: Pick<Around, 'free' | 'taken'>): number | null {
  for (let d = 0; d <= A_LITTLE; d++) {
    for (const y of [line.y + d, line.y - d]) if (mayStay({ ...line, y }, around)) return y;
  }
  return null;
}

export interface Place<Shape> {
  shape: Shape;
  x: number;
  y: number;
  /** To which side its rows are set: 0 left, 0.5 middle, 1 right. It is the side of the
   *  thing, or the middle if that is above or below. */
  lean: number;
}

/** Of the shapes a line can be set in, the one that finds the best place, and that place. */
export function placeLine<Shape extends { width: number; height: number }>(shapes: readonly Shape[], { free, seen, taken, thing, later, heart, kept = [], level = 0, from }: Around): Place<Shape> {
  // What is out of the picture has no beside, unless it comes in.
  const [now, soon] = [thing, later].map((circles) => circles.filter((c) => between(seen, c) < 0));
  const near = now.length ? now : soon, everywhere = [...thing, ...later];
  const diagonal = Math.hypot(free.width, free.height);
  const middle = near.length ? near.reduce((sum, c) => sum + c.x, 0) / near.length : free.x + free.width / 2;
  let best = { shape: shapes[0], x: free.x, y: free.y, width: 0, height: 0 }, least = Infinity;
  for (const shape of shapes) {
    const { width, height } = shape;
    for (let y = free.y; y <= free.y + free.height - height; y += STEP) {
      for (let x = free.x; x <= free.x + free.width - width; x += STEP) {
        const box = { x, y, width, height };
        const down = (y + height / 2 - free.y) / free.height, aside = Math.abs(x + width / 2 - middle) / free.width;
        const beside = near.length ? (90 * Math.max(0, nearest(box, near) - GAP)) / diagonal : 5 * Math.abs(down - UPPER);
        const moved = from ? (20 * Math.hypot(x - from.x, y - from.y)) / diagonal : 0;
        const wish = beside + aside + 0.6 * Math.abs(down - level) + height / free.height + moved;
        if (wish >= least) continue; // what it covers only makes it worse
        const covers = taken.reduce((sum, t) => sum + inTheWay(box, t), 0) + 0.8 * reaches(box, everywhere, 0) + 2 * reaches(box, kept, 0) + 0.1 * reaches(box, heart, 0);
        const cost = wish + covers + 0.1 * reaches(box, everywhere, GAP);
        if (cost < least) [best, least] = [{ ...box, shape }, cost];
      }
    }
  }
  const { shape, x, y } = best;
  // The part of the thing nearest to it.
  const next = near.reduce((a, b) => (between(best, b) < between(best, a) ? b : a), near[0]);
  return { shape, x, y, lean: !next ? 0.5 : next.x < x ? 0 : next.x > x + best.width ? 1 : 0.5 };
}

/** A place made for one line, in pixels. */
export interface Spot {
  /** The middle of its height, and its middle from side to side, or its left edge if `lean` is 0. */
  x: number;
  y: number;
  lean: 0 | 0.5;
  /** What stands above it ends here. */
  below: number;
  widest: number;
  /** Every sentence begins a row. */
  sentences: boolean;
}
/** At least so far from the window's edges, and from the column. */
const EDGE = 12, OFF_COLUMN = 28;
/** Beside the open column of a small phone held sideways there is least room under ours. No narrower than
 *  this, or the line has a row more, and nearer to the column. */
const LEAST = 260, BESIDE_COLUMN = 12;
/** A window as low as a phone held sideways. */
export const LOW = 500;
/** Seen from beyond Andromeda, on a wide window: so far down, as a share. */
const OURS_ENDS = 0.49;

/** Of the arrival: across the dark, between ours below and Andromeda above. Of the crossing: on a phone
 *  beside ours, on a wide window in the dark under ours and Triangulum, clear of the `column` of
 *  upgrades, open or not. `room`: where the picture goes over the open list of a phone. The line
 *  goes with it. */
export function spotFor(move: MoveName, width: number, height: number, column: number, room: Room): Spot {
  const upright = height > width, low = height < LOW, over = (y: number) => y * height * room.scale + room.y;
  if (move === 'arrival') {
    const [down, widest] = upright ? [0.565, Math.min(560, width - 44)] : low ? [0.6, 560] : [0.592, Math.min(860, width - 80)];
    return { x: width / 2, y: over(down), lean: 0.5, below: 0, widest, sentences: false };
  }
  if (upright) return { x: 0.495 * width * room.scale + room.x, y: over(0.568), lean: 0, below: 0, widest: 0.47 * width, sentences: false };
  const free = width - column, widest = low ? Math.min(420, Math.max(LEAST, 0.5 * free)) : Math.min(620, 0.46 * width, 0.56 * free);
  const least = widest === LEAST, right = free - (least ? BESIDE_COLUMN : OFF_COLUMN);
  return { x: Math.min(0.6 * width, right - widest / 2), y: over(least ? 0.655 : low ? 0.64 : 0.66), lean: 0.5, below: low ? 0 : over(OURS_ENDS), widest, sentences: !low };
}

/** The upper left corner of a line of this size there. `bottom`: what stands at the lower edge begins here. */
export function atSpot({ x, y, lean, below }: Spot, { width, height }: Pick<Box, 'width' | 'height'>, windowWidth: number, bottom = Infinity): { x: number; y: number } {
  return { x: Math.max(EDGE, Math.min(x - width * lean, windowWidth - width - EDGE)), y: Math.max(below, Math.min(y, bottom - height / 2) - height / 2) };
}
