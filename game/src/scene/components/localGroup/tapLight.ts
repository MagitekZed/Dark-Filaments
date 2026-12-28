// localGroup/tapLight.ts — GLSL and uniforms for what a tap adds to the picture of T6. Who writes
// them: tapping.ts. As in T5 a tap adds no light of its own: what is there shines more, in its own
// color, and what is dark stays dark. (Only a nova is a new light, and the gas under the finger.)
//
// Two kinds of light. Inside a galaxy with a disc: up to FRONTS soft fronts and up to PLACES touched
// places, in that galaxy's own frame. Between the galaxies, in the scene's frame: up to GONE fronts on
// their way, for gas, streams and hydrogen.

import * as THREE from 'three';
import { val } from './paint';

export const FRONTS = 5, PLACES = 6, GONE = 5, SPOTS = 3;
const vectors = (many: number) => Array.from({ length: many }, () => new THREE.Vector4());

/** What a touched place in a disc is, as tapPlaces() tells them apart. */
export const PLACE = { old: 0, young: 1, pink: 2, dust: 3, middle: 4 } as const;

/** For every shader of a disc. at: a place in its plane, in its own units. */
export const TAP_DISC = /* glsl */ `
uniform vec4 uTapFront[${FRONTS}], uTapPlace[${PLACES}], uTapHow;
uniform vec2 uTapDeep;
uniform float uTapOn, uTapAll;
// The light of the fronts there. ragged: so far, in units, this place is out of step.
float tapFront(vec2 at, float ragged) {
  float light = 0.0;
  for (int i = 0; i < ${FRONTS}; i++) {
    vec4 w = uTapFront[i];
    if (w.w <= 0.0) continue;
    float d = distance(at, w.xy) - w.z + ragged, q = d / (d > 0.0 ? uTapDeep.x : uTapDeep.y);
    light += w.w * exp(-q * q);
  }
  return light;
}
// Places touched. x: old stars, y: young ones, z: a pink region, w: dust. Along an arm they are
// drawn out the way it runs there (cot: 1 / tan of its pitch).
vec4 tapPlaces(vec2 at, float cot) {
  vec4 light = vec4(0.0);
  vec2 way = vec2(1.0, cot) / sqrt(1.0 + cot * cot);
  for (int i = 0; i < ${PLACES}; i++) {
    vec4 t = uTapPlace[i];
    if (t.z <= 0.0) continue;
    float r = max(length(t.xy), 0.25), out_ = 0.5 * log(max(dot(at, at), 1e-4) / (r * r)), round_ = atan(at.y * t.x - at.x * t.y, dot(at, t.xy));
    vec2 d = r * vec2(round_ * way.y + out_ * way.x, out_ * way.y - round_ * way.x), flat_ = at - t.xy;
    if (t.w < 0.5) light.x += t.z * exp(-dot(flat_, flat_) / 0.42);
    else if (t.w > 3.5) light.x += 0.5 * t.z * exp(-dot(flat_, flat_) / 3.0);
    else {
      light.y += (t.w < 1.5 ? 1.0 : 0.55) * t.z * exp(-dot(d / vec2(1.25, 0.42), d / vec2(1.25, 0.42)));
      if (t.w > 1.5 && t.w < 2.5) light.z += t.z * exp(-dot(flat_, flat_) / 0.1);
      if (t.w > 2.5) light.w += t.z * exp(-dot(d / vec2(1.1, 0.24), d / vec2(1.1, 0.24)));
    }
  }
  return min(light, vec4(1.0));
}
// How far a front is out of step there: it runs ahead in the arms and is held up between them,
// so it is drawn out into a spiral, never into a ring, and a ring of stars never lights all at once.
float tapBent(vec2 at, float cot) {
  float r = length(at);
  return 1.7 * cos(2.0 * (atan(at.y, at.x) - cot * log(max(r, 0.1) / 7.0))) * smoothstep(0.9, 3.0, r);
}
// What a color has most of, 0 to 1 each.
vec3 tapOwn(vec3 c) { return c / max(max(c.r, max(c.g, c.b)), 1e-5); }`;

/** One set for each galaxy with a disc. */
export const discTap = () => ({
  /** Where it began (x, z), how far it has come, how bright it is. */
  uTapFront: val(vectors(FRONTS)),
  /** Where (x, z), how bright, what (PLACE). */
  uTapPlace: val(vectors(PLACES)),
  /** How deep a front is before and behind. */
  uTapDeep: val(new THREE.Vector2(1, 1)),
  /** How strongly each answers a front: smooth light, young light, points; and the golden middle. */
  uTapHow: val(new THREE.Vector4(0.2, 1, 2, 0)),
  /** The whole galaxy together, and whether anything answers at all. */
  uTapAll: val(0), uTapOn: val(0),
  /** Cosine and sine of how far the galaxy has turned as the eye sees it: so far the picture of a nebula in it
   *  turns, which always faces the eye. */
  uSeenTurn: val(new THREE.Vector2(1, 0)),
});
export type DiscTap = ReturnType<typeof discTap>;

/** For whatever stands between the galaxies, in the scene's frame. */
export const TAP_BETWEEN = /* glsl */ `
uniform vec4 uGoneFrom[${GONE}], uSpot[${SPOTS}];
uniform float uGoneLight[${GONE}];
// x: the fronts on their way there. y: a place touched there.
vec2 tapBetween(vec3 at, float ragged) {
  vec2 light = vec2(0.0);
  for (int i = 0; i < ${GONE}; i++) {
    if (uGoneLight[i] <= 0.0) continue;
    float d = distance(at, uGoneFrom[i].xyz) - uGoneFrom[i].w + ragged, q = d / (d > 0.0 ? 2.2 : 5.5);
    light.x += uGoneLight[i] * exp(-q * q);
  }
  for (int i = 0; i < ${SPOTS}; i++) {
    vec3 d = at - uSpot[i].xyz;
    light.y += uSpot[i].w * exp(-dot(d, d) / 5.0);
  }
  return min(light, vec2(1.0));
}
// The same for something thin and long: not all of it at once.
vec2 tapAlong(vec3 at) { return tapBetween(at, 1.5 * sin(at.x * 1.7 + at.z)); }`;
export const betweenUniforms = () => ({
  /** Where it began, how far it has come; and how bright it is. */
  uGoneFrom: val(vectors(GONE)), uGoneLight: val(new Array<number>(GONE).fill(0)),
  /** Touched places, and how bright they are. */
  uSpot: val(vectors(SPOTS)),
});

/** The small round galaxies are drawn all together: how much each shines more. */
const SMALL_ROWS = 16;
export const TAP_SMALL = /* glsl */ `
attribute float aWho;
uniform vec4 uTapSmall[${SMALL_ROWS}];
float tapSmall() { int i = int(aWho + 0.5), row = i / 4; return dot(uTapSmall[row], vec4(equal(ivec4(i - 4 * row), ivec4(0, 1, 2, 3)))); }`;
export const smallUniforms = () => ({ uTapSmall: val(vectors(SMALL_ROWS)) });
