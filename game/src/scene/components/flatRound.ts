// components/flatRound.ts — the patch the light or the dust of a disc is drawn on. PURE.

import { CircleGeometry } from 'three';

const SIDES = 64;

/** Lies in the plane y = 0 and covers all within `radius` of its middle, and hardly more. On a square the
 *  corners cost a quarter of the work, and nothing is drawn there. */
export const flatRound = (radius: number): CircleGeometry => new CircleGeometry(radius / Math.cos(Math.PI / SIDES), SIDES).rotateX(-Math.PI / 2);
