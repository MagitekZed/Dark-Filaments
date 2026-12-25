// galaxy/darkMatterHalo.ts — Dark Matter Halo: never drawn. What is drawn is the light it bends.
//
// It holds about a trillion suns, twenty times what shines, and reaches some 200 kpc out.
// Galaxies far behind it are seen a little drawn out, each along a circle around our middle,
// less and less outward. That is how such halos are weighed. So: thin grey arcs, on every side
// and out to the edge of the picture, none before the disc.
//
// They face the eye, as such arcs do wherever one stands, and they stand still.

import * as THREE from 'three';
import { seeded } from '../seeded';
import { light, ORDER, ribbons, SHARED, Workshop, type Part, type Shared } from './part';

/** The long ones: how far from the middle, which way (degrees, 0 to the right, 90 up), and
 *  how many degrees each reaches round. Placed by hand, so that on every window, also above
 *  the open list of a phone, some stand free on each side, and none on the upper lobe. */
const LONG: ReadonlyArray<readonly [far: number, way: number, round: number]> = [
  [6.4, 131, 23], [6.9, 51, 12], [7.4, 77, 19], [8.3, 34, 13], [8.7, 146, 17], [9.0, 6, 14], [9.3, 174, 15], [8.9, -27, 13], [8.6, 206, 13],
  [6.2, -65, 21], [6.5, -124, 14], [7.7, -99, 13], [8.4, -46, 11], [9.0, -137, 14], [10.3, 24, 11], [10.5, 158, 11], [9.6, 103, 9], [10.9, 63, 15],
  [11.3, -13, 10], [11.5, 192, 9], [10.2, -76, 14], [11.4, -112, 9], [12.6, 97, 11], [13.2, -84, 8],
];
const SHORT = 60, PIECES = 16;
/** Half the width and height of what the disc covers as it is seen, in units. */
const DISC_WIDE = 7.9, DISC_HIGH = 5.3;
const FARTHEST = 17;

const VERTEX = /* glsl */ `
${SHARED}
attribute vec4 aArc; // how far from the middle, which way, how long, how bright
attribute float aTint;
uniform float uThere, uStill;
varying vec3 vC;
varying vec2 vAt;
void main() {
  // They come from the disc outward: first a faint spot, then drawn out.
  float turn = (aArc.x - 5.0) / ${(FARTHEST - 5).toFixed(1)} * 0.6;
  float come = mix(smoothstep(turn, turn + 0.4, uThere), uThere, uStill) * uOutside;
  gl_Position = NOWHERE;
  if (come <= 0.0) return;
  float half_ = 0.5 * aArc.z * mix(mix(0.15, 1.0, come), 1.0, uStill) / aArc.x, a = aArc.y + (position.x * 2.0 - 1.0) * half_;
  vec4 middle = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vec4 at = projectionMatrix * (middle + vec4(aArc.x * vec2(cos(a), sin(a)), 0.0, 0.0));
  vec4 on = projectionMatrix * (middle + vec4(aArc.x * vec2(cos(a + 0.01), sin(a + 0.01)), 0.0, 0.0));
  vAt = vec2(position.x * 2.0 - 1.0, position.y);
  vC = mix(vec3(0.80, 0.84, 0.94), vec3(0.94, 0.86, 0.80), aTint) * aArc.w * come;
  gl_Position = beside(at, on, position.y * max(0.026 * unitAt(at.w), 1.3 * uDensity));
}`;
const FRAGMENT = /* glsl */ `
varying vec3 vC;
varying vec2 vAt;
void main() {
  float along = clamp(vAt.x, -1.0, 1.0), across = clamp(vAt.y, -1.0, 1.0);
  float ends = 1.0 - along * along;
  gl_FragColor = vec4(vC * ends * exp(-3.0 * across * across / max(0.15, ends)), 1.0);
}`;

export function createDarkMatterHalo(shared: Shared): Part {
  const shop = new Workshop('dark-matter-halo'), rand = seeded(443), uThere = { value: 0 }, uStill = { value: 0 };
  const arcs: number[] = [], tints: number[] = [];
  for (const [far, way, round] of LONG) {
    arcs.push(far, way * THREE.MathUtils.DEG2RAD, far * round * THREE.MathUtils.DEG2RAD, 0.075 + 0.05 * rand());
    tints.push(rand());
  }
  while (tints.length < LONG.length + SHORT) {
    // Evenly over the picture, and none where the disc is.
    const far = Math.sqrt(5.4 ** 2 + rand() * (FARTHEST ** 2 - 5.4 ** 2)), way = rand() * Math.PI * 2;
    if (Math.hypot((far * Math.cos(way)) / DISC_WIDE, (far * Math.sin(way)) / DISC_HIGH) < 1) continue;
    // Bent less, the farther out.
    arcs.push(far, way, (5 / far) * (0.5 + 0.8 * rand()), 0.06 + 0.12 * rand() ** 2);
    tints.push(rand());
  }
  const m = light(VERTEX, FRAGMENT, { ...shared, uThere, uStill });
  shop.add(new THREE.Mesh(ribbons(tints.length, PIECES, { aArc: { size: 4, values: arcs }, aTint: { size: 1, values: tints } }), m), ORDER.bent);
  return {
    object: shop.group, goesWith: 'sky', dispose: shop.dispose,
    update({ look, still }) {
      uThere.value = look.bent.now;
      uStill.value = still ? 1 : 0;
    },
  };
}
