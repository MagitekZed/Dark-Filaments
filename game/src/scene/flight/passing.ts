// flight/passing.ts — how the stars that circle the center pass the eye, on the way in and
// back. PURE. Unit-tested in src/test/engine/flight_path.test.ts.

import { Vector2, type Vector3 } from 'three';

/** A moment on the way. */
export interface Moment {
  /** How far the circling stars have gone by then, in seconds as they count them: they go
   *  slower the nearer the view comes. */
  counted: number;
  /** Of the eye from the center, and what its lens makes of a slope, in half windows. */
  distance: number;
  lens: number;
}
/** Seconds between two moments. */
export const APART = 0.15;

/** Fewer than so many on one side of the window, or above or below, and the rest look lost. */
const EACH_SIDE = 2;
/** So near the middle, in window heights, one stands before what is to be seen there. */
const MIDDLE = 0.13;

/** Where they are at a moment: x to the right, y up, z toward the eye. */
type Seen = (at: Moment) => readonly Vector3[];
/** How large a length appears there, in window heights, and how large it may, or the star has
 *  left the window. */
function sizes({ lens, distance }: Moment, { x, y, z }: Vector3, aspect: number): [now: number, edge: number] {
  return [(0.5 * lens) / Math.max(distance - z, 1e-9), 0.5 / Math.max(Math.abs(x) / aspect, Math.abs(y))];
}

/** How restless it is, less is better: how fast the fastest of them crosses the window, in
 *  window heights a second, and more if one stands in the middle or they do not pass on all
 *  sides. */
export function restless(moments: readonly Moment[], seen: Seen, aspect: number): number {
  const sides = { left: 0, right: 0, below: 0, above: 0 };
  let fastest = 0, nearest = MIDDLE, before: (Vector2 | null)[] = [];
  for (const now of moments) {
    before = seen(now).map((star, i) => {
      const { x, y } = star, was = before[i], [size, edge] = sizes(now, star, aspect), gone = size > edge;
      // One that has just left the window, or is behind the eye by now, got as far as the edge.
      const at = new Vector2(x, y).multiplyScalar(gone ? edge : size);
      nearest = Math.min(nearest, at.length());
      if (was) fastest = Math.max(fastest, at.distanceTo(was) / APART);
      if (was && gone) {
        sides[x < 0 ? 'left' : 'right']++;
        sides[y < 0 ? 'below' : 'above']++;
      }
      return gone ? null : at;
    });
  }
  return fastest + (MIDDLE - nearest) / MIDDLE + 0.15 * Object.values(sides).reduce((sum, n) => sum + Math.max(0, EACH_SIDE - n), 0);
}

/** How many of them are in the window at one of these moments. */
export function stillThere(moments: readonly Moment[], seen: Seen, aspect: number): number {
  const there = new Set<number>();
  for (const now of moments) {
    seen(now).forEach((star, i) => {
      const [size, edge] = sizes(now, star, aspect);
      if (size < edge) there.add(i);
    });
  }
  return there.size;
}
