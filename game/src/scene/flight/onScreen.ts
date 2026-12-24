// flight/onScreen.ts — where in the window the ring around the dark is, and the bright stars,
// so that the line stands beside the one and off the others. PURE. Unit-tested in
// src/test/engine/flight_sight.test.ts.

import { CIRCLING, restingAt, type Sight, type View } from './createSight';
import type { Circle } from './flightState';

/** How far the line keeps off: off the ring and what is seen bent close around it so many
 *  Schwarzschild radii, as angles go, and off a star so much of half the window's height. */
const RING = 7.3, STAR = { circling: 0.2, beyond: 0.12 };
/** Stars move on while a line stands still. It is asked where they are so often in that time. */
const LOOKS = 8;

type At = (inSeconds: number) => Pick<View, 'eye' | 'turn' | 'circling'>;

/** `lasts`: how long the line stands, in seconds. `at`: how the view will be then. */
export function onScreen(sight: Pick<Sight, 'appear'>, lasts: number, width: number, height: number, at: At): { ring: Circle; stars: Circle[] } {
  const { distance, fov } = restingAt(width / height), lens = 1 / Math.tan((fov * Math.PI) / 360), half = height / 2;
  const circle = (x: number, y: number, r: number): Circle => ({ x: width / 2 + x * half, y: half - y * half, r: r * half });
  const looks = Array.from({ length: LOOKS }, (_, i) => sight.appear(at((i / (LOOKS - 1)) * lasts), lens));
  return {
    ring: circle(0, 0, (RING / distance) * lens),
    stars: looks.flatMap((stars) => stars.flatMap((star, i) => (star ? [circle(...star, i < CIRCLING ? STAR.circling : STAR.beyond)] : []))),
  };
}
