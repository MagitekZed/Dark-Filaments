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

/** What they are: a round old galaxy, a disc seen from the side with its brighter middle, a pale
 *  uneven smear, or one drawn out into an arc. */
const ROUND = 0, DISC = 1, SMEAR = 2, ARC = 3;
/** Placed by hand, so that on every window, also above the open list of a phone, some stand free
 *  on each side, and none on the upper lobe: how far from the middle, which way (degrees, 0 to
 *  the right, 90 up), how long, how wide in units, what it is, and how bright. The arcs first,
 *  some of them double. */
const PLACED: ReadonlyArray<readonly [far: number, way: number, long: number, wide: number, kind: number, bright: number]> = [
  [6.6, 131, 1.6, 0.13, ARC, 0.1], [6.9, 126, 0.7, 0.08, ARC, 0.06], [7.7, 36, 1.1, 0.1, ARC, 0.11], [6.6, -64, 1.6, 0.12, ARC, 0.1], [8.9, 176, 1.3, 0.13, ARC, 0.11], [9.0, -24, 1.7, 0.085, ARC, 0.14], [9.24, -21, 0.7, 0.065, ARC, 0.09], [7.2, -122, 1.0, 0.11, ARC, 0.12],
  [8.4, 146, 0.62, 0.17, ROUND, 0.17], [8.8, 60, 0.95, 0.13, DISC, 0.17], [7.5, 110, 0.5, 0.1, SMEAR, 0.14], [9.0, 8, 0.75, 0.2, SMEAR, 0.13], [8.7, 205, 0.6, 0.1, DISC, 0.19], [8.0, -98, 0.7, 0.18, ROUND, 0.14], [8.8, -45, 0.42, 0.13, ROUND, 0.2],
  [9.4, -139, 1.0, 0.15, DISC, 0.16], [10.4, 25, 0.5, 0.15, ROUND, 0.21], [10.6, 158, 0.9, 0.2, SMEAR, 0.13], [10.2, 97, 0.8, 0.11, DISC, 0.15], [11.2, 71, 0.36, 0.11, ROUND, 0.2], [11.3, -9, 0.7, 0.12, DISC, 0.17], [10.6, -77, 0.5, 0.17, ROUND, 0.13], [11.8, 121, 0.62, 0.14, SMEAR, 0.15],
];
const SMALL = 75, PIECES = 12, MANY = PLACED.length + SMALL;
/** Half the width and height of what the disc covers as it is seen, in units. */
const DISC_WIDE = 7.9, DISC_HIGH = 5.3;
const FARTHEST = 17;

const VERTEX = /* glsl */ `
${SHARED}
attribute vec4 aArc; // how far from the middle, which way, how long, how bright
attribute vec4 aKind; // how warm, how wide, what it is, how far it leans out of the circle
uniform float uThere, uStill, uLit[${MANY}];
varying vec3 vC;
varying vec2 vAt;
varying vec3 vKind; // what it is, how much longer than wide, and a number of its own
void main() {
  // They come from the disc outward: first a faint round spot, then drawn out.
  float turn = (aArc.x - 5.0) / ${(FARTHEST - 5).toFixed(1)} * 0.7;
  float come = mix(smoothstep(turn, turn + 0.3, uThere), uThere, uStill);
  gl_Position = NOWHERE;
  if (come * uOutside <= 0.0) return;
  float half_ = 0.5 * aArc.z * mix(mix(0.15, 1.0, come), 1.0, uStill), a = aArc.y + (position.x * 2.0 - 1.0) * half_ / aArc.x, far = aArc.x + (position.x * 2.0 - 1.0) * half_ * aKind.w;
  vec4 middle = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vec4 at = projectionMatrix * (middle + vec4(far * vec2(cos(a), sin(a)), 0.0, 0.0));
  vec4 on = projectionMatrix * (middle + vec4((far + 0.01 * aArc.x * aKind.w) * vec2(cos(a + 0.01), sin(a + 0.01)), 0.0, 0.0));
  float side = max(aKind.y * unitAt(at.w), 1.6 * uDensity);
  vAt = vec2(position.x * 2.0 - 1.0, position.y);
  vKind = vec3(aKind.z, max(1.0, half_ * unitAt(at.w) / side), fract(aArc.y * 7.3));
  // Until the last have come all have more light than they will keep, or nobody would see it.
  float swell = (3.8 - 2.8 * smoothstep(0.6, 1.0, uThere)) * uOutside;
  vC = mix(vec3(0.80, 0.84, 0.94), vec3(0.94, 0.86, 0.78), aKind.x) * aArc.w * come * swell * (1.0 + 2.0 * uLit[gl_InstanceID]);
  gl_Position = beside(at, on, position.y * side);
}`;
const FRAGMENT = /* glsl */ `
varying vec3 vC;
varying vec2 vAt;
varying vec3 vKind;
void main() {
  vec2 p = clamp(vAt, -1.0, 1.0), round_ = vec2(p.x * vKind.y, p.y);
  float r2 = dot(p, p), edge = r2, light;
  if (vKind.x > 2.5) {
    // One light, drawn out: as thick at its ends as in the middle, brighter in one place.
    float past = max(0.0, abs(round_.x) - vKind.y + 1.0), there = p.x - 0.8 * (vKind.z - 0.5);
    edge = past * past + p.y * p.y;
    light = 0.8 * exp(-3.5 * edge) * (1.0 - 0.8 * p.x * p.x) * (0.4 + 0.6 * exp(-5.0 * there * there));
  } else if (vKind.x > 1.5) {
    // Uneven, without a middle.
    vec2 off = p - vec2(0.4 * vKind.z - 0.3, 0.2);
    light = 0.34 * exp(-2.6 * r2) + 0.3 * exp(-9.0 * dot(off, off));
  } else if (vKind.x > 0.5) {
    // A thin disc, and the small round bulge in it.
    light = 0.55 * exp(-3.2 * p.x * p.x - 6.0 * p.y * p.y) + 0.75 * exp(-7.0 * dot(round_, round_));
  } else light = 0.95 * exp(-4.2 * sqrt(r2)) + 0.25 * exp(-4.0 * r2);
  gl_FragColor = vec4(vC * light * (1.0 - smoothstep(0.55, 1.0, edge)), 1.0);
}`;

export function createDarkMatterHalo(shared: Shared): Part {
  const shop = new Workshop('dark-matter-halo'), rand = seeded(443), uThere = { value: 0 }, uStill = { value: 0 }, lit = { value: new Array<number>(MANY).fill(0) };
  const arcs: number[] = [], kinds: number[] = [];
  for (const [far, way, long, wide, kind, bright] of PLACED) {
    arcs.push(far, way * THREE.MathUtils.DEG2RAD, long, bright);
    kinds.push(rand(), wide, kind, 0);
  }
  while (arcs.length < 4 * MANY) {
    // Evenly over the picture, and none where the disc is.
    const far = Math.sqrt(5.4 ** 2 + rand() * (FARTHEST ** 2 - 5.4 ** 2)), way = rand() * Math.PI * 2;
    if (Math.hypot((far * Math.cos(way)) / DISC_WIDE, (far * Math.sin(way)) / DISC_HIGH) < 1) continue;
    // Drawn out less, the farther away from the middle, and not all quite the same way: they had
    // a shape of their own before.
    const u = rand(), kind = u < 0.5 ? ROUND : u < 0.75 ? DISC : SMEAR, wide = 0.035 + 0.075 * rand() ** 2.5;
    arcs.push(far, way, 2 * wide * ((kind === DISC ? 1.8 : 1.15) + (11 / far) * rand()), 0.05 + 0.15 * rand() ** 2);
    kinds.push(rand(), wide, kind, 0.5 * (rand() - 0.5));
  }
  const m = light(VERTEX, FRAGMENT, { ...shared, uThere, uStill, uLit: lit });
  const all = shop.add(new THREE.Mesh(ribbons(MANY, PIECES, { aArc: { size: 4, values: arcs }, aKind: { size: 4, values: kinds } }), m), ORDER.bent);
  // They face the eye, so where they are depends on where it was last.
  const right = new THREE.Vector3(1, 0, 0), up = new THREE.Vector3(0, 1, 0);
  all.onBeforeRender = (_gl, _scene, eye) => void eye.matrixWorld.extractBasis(right, up, new THREE.Vector3());
  const spots = Array.from({ length: MANY }, (_, i) => ({ at: new THREE.Vector3(), reach: Math.max(0.25, 0.5 * arcs[4 * i + 2]), light: i }));
  return {
    object: shop.group, goesWith: 'sky', dispose: shop.dispose,
    touch: {
      spots() {
        spots.forEach(({ at }, i) => at.set(0, 0, 0).addScaledVector(right, arcs[4 * i] * Math.cos(arcs[4 * i + 1])).addScaledVector(up, arcs[4 * i] * Math.sin(arcs[4 * i + 1])));
        return spots;
      },
      lit,
    },
    update({ look, still }) {
      uThere.value = look.bent.now;
      uStill.value = still ? 1 : 0;
    },
  };
}
