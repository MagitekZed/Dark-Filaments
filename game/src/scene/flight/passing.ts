// flight/passing.ts — how the stars that circle the center pass the eye on the way in. PURE.
// Unit-tested in src/test/engine/flight_path.test.ts.

import { Vector2, type Vector3 } from 'three';

/** A moment on the way in. */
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

/** How restless it is, less is better: how fast the fastest of them crosses the window, in
 *  window heights a second, and more if one stands in the middle or they do not pass on all
 *  sides. `seen`: where they are at a moment, x to the right, y up, z toward the eye. */
export function restless(moments: readonly Moment[], seen: (at: Moment) => readonly Vector3[], aspect: number): number {
  const sides = { left: 0, right: 0, below: 0, above: 0 };
  let fastest = 0, nearest = MIDDLE, before: (Vector2 | null)[] = [];
  for (const now of moments) {
    before = seen(now).map(({ x, y, z }, i) => {
      const was = before[i], size = (0.5 * now.lens) / Math.max(now.distance - z, 1e-9);
      // One that has just left the window, or is behind the eye by now, got as far as the edge.
      const edge = 0.5 / Math.max(Math.abs(x) / aspect, Math.abs(y)), gone = size > edge;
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
