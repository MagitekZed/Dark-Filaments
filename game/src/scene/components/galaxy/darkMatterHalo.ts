// galaxy/darkMatterHalo.ts — Dark Matter Halo: never drawn. What is drawn is the light it bends.
//
// It holds about a trillion suns, twenty times what shines, and reaches some 200 kpc out.
// Galaxies far behind it are seen a little drawn out, each along a circle around our middle,
// less and less outward. That is how such halos are weighed. So: small grey galaxies pulled a
// little out of shape, on every side and out to the edge of the picture, none before the disc, and
// a few long arcs close to it. Drawn out far more than they really are.
//
// They face the eye, as such arcs do wherever one stands, and they stand still.

import * as THREE from 'three';
import { seeded } from '../seeded';
import { light, ORDER, ribbons, SHARED, Workshop, type Part, type Shared } from './part';

/** Placed by hand, so that on every window, also above the open list of a phone, some stand free
 *  on each side, and none on the upper lobe: how far from the middle, which way (degrees, 0 to
 *  the right, 90 up), how long, how wide in units. The long ones first, some of them double. */
const PLACED: ReadonlyArray<readonly [far: number, way: number, long: number, wide: number]> = [
  [6.6, 131, 2.3, 0.05], [6.78, 128, 1.1, 0.04], [7.6, 40, 1.9, 0.05], [6.6, -64, 2.0, 0.05], [8.9, 176, 1.8, 0.06], [9.0, -24, 2.0, 0.05], [9.16, -21, 0.9, 0.04], [7.2, -122, 1.7, 0.05],
  [8.4, 146, 0.8, 0.12], [8.8, 60, 0.75, 0.13], [7.5, 110, 0.6, 0.1], [9.0, 8, 0.8, 0.12], [8.7, 205, 0.7, 0.1], [8.0, -98, 0.8, 0.13], [8.8, -45, 0.7, 0.11],
  [9.4, -139, 0.8, 0.13], [10.4, 25, 0.7, 0.13], [10.6, 158, 0.8, 0.13], [10.2, 97, 0.7, 0.13], [11.2, 71, 0.6, 0.11], [11.3, -9, 0.6, 0.11], [10.6, -77, 0.7, 0.12], [11.8, 121, 0.6, 0.12],
];
const SMALL = 75, PIECES = 12;
/** Half the width and height of what the disc covers as it is seen, in units. */
const DISC_WIDE = 7.9, DISC_HIGH = 5.3;
const FARTHEST = 17;

const VERTEX = /* glsl */ `
${SHARED}
attribute vec4 aArc; // how far from the middle, which way, how long, how bright
attribute vec2 aKind; // how warm, how wide
uniform float uThere, uStill;
varying vec3 vC;
varying vec2 vAt;
void main() {
  // They come from the disc outward: first a faint round spot, then drawn out.
  float turn = (aArc.x - 5.0) / ${(FARTHEST - 5).toFixed(1)} * 0.6;
  float come = mix(smoothstep(turn, turn + 0.4, uThere), uThere, uStill) * uOutside;
  gl_Position = NOWHERE;
  if (come <= 0.0) return;
  float half_ = 0.5 * aArc.z * mix(mix(0.15, 1.0, come), 1.0, uStill) / aArc.x, a = aArc.y + (position.x * 2.0 - 1.0) * half_;
  vec4 middle = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vec4 at = projectionMatrix * (middle + vec4(aArc.x * vec2(cos(a), sin(a)), 0.0, 0.0));
  vec4 on = projectionMatrix * (middle + vec4(aArc.x * vec2(cos(a + 0.01), sin(a + 0.01)), 0.0, 0.0));
  vAt = vec2(position.x * 2.0 - 1.0, position.y);
  vC = mix(vec3(0.80, 0.84, 0.94), vec3(0.94, 0.86, 0.80), aKind.x) * aArc.w * come;
  gl_Position = beside(at, on, position.y * max(aKind.y * unitAt(at.w), 1.4 * uDensity));
}`;
const FRAGMENT = /* glsl */ `
varying vec3 vC;
varying vec2 vAt;
void main() {
  float along = clamp(vAt.x, -1.0, 1.0), across = clamp(vAt.y, -1.0, 1.0);
  // A galaxy, drawn out: a soft oval with a brighter middle.
  float ends = 1.0 - along * along, wide = across * across / max(0.1, ends);
  gl_FragColor = vec4(vC * ends * (0.55 * exp(-3.0 * wide) + 0.6 * exp(-8.0 * along * along - 7.0 * wide)), 1.0);
}`;

export function createDarkMatterHalo(shared: Shared): Part {
  const shop = new Workshop('dark-matter-halo'), rand = seeded(443), uThere = { value: 0 }, uStill = { value: 0 };
  const arcs: number[] = [], kinds: number[] = [];
  for (const [far, way, long, wide] of PLACED) {
    arcs.push(far, way * THREE.MathUtils.DEG2RAD, long, 0.1 + 0.05 * rand());
    kinds.push(rand(), wide);
  }
  while (arcs.length < 4 * (PLACED.length + SMALL)) {
    // Evenly over the picture, and none where the disc is.
    const far = Math.sqrt(5.4 ** 2 + rand() * (FARTHEST ** 2 - 5.4 ** 2)), way = rand() * Math.PI * 2;
    if (Math.hypot((far * Math.cos(way)) / DISC_WIDE, (far * Math.sin(way)) / DISC_HIGH) < 1) continue;
    // Drawn out less, the farther away from the middle.
    const wide = 0.03 + 0.05 * rand() ** 2;
    arcs.push(far, way, 2 * wide * (1.4 + (14 / far) * rand()), 0.05 + 0.11 * rand() ** 2);
    kinds.push(rand(), wide);
  }
  const m = light(VERTEX, FRAGMENT, { ...shared, uThere, uStill });
  shop.add(new THREE.Mesh(ribbons(arcs.length / 4, PIECES, { aArc: { size: 4, values: arcs }, aKind: { size: 2, values: kinds } }), m), ORDER.bent);
  return {
    object: shop.group, goesWith: 'sky', dispose: shop.dispose,
    update({ look, still }) {
      uThere.value = look.bent.now;
      uStill.value = still ? 1 : 0;
    },
  };
}
