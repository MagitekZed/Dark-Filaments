// localGroup/hydrogen.ts — Local Group Coupling: the clouds of hydrogen between Andromeda and
// Triangulum, one for each level. Nine small torn ones in a loose row, found in radio light at 21 cm
// (Wolfe et al. 2016, arXiv 1507.05237). Not a bridge. They have T4's pale blue-grey of a cloud without
// stars. Each opens from nothing.
//
// Inside its own outline the gas of each churns in slow eddies, at the 8 to 17 km/s measured in them: it would
// cross the cloud in about two minutes at the pace of T5, and in T6 in a minute and a half (flow.ts).

import * as THREE from 'three';
import { IN_TURN } from './flowing';
import { paint, put, quads, rgb, val } from './paint';
import { ANDROMEDA_AT, skyAxes, TRIANGULUM_AT } from './places';
import { ANDROMEDA_SKY } from './members';
import type { Shared } from './shared';
import { TAP_BETWEEN } from './tapLight';
import { SEEN_PAST } from './veil';

interface Wisp {
  at: THREE.Vector3;
  size: number;
  ratio: number;
  turn: number;
  light: number;
}
const LIGHT = 0.155;
/** How far along the way from Andromeda to Triangulum, how far beside it and above it (units), size, how
 *  round, how it is turned, and how much brighter. The real nine lie near the middle of the way, 0.40 to
 *  0.56 of it as we see it. Here five do, and four stand nearer to Triangulum. That, and where each one stands
 *  beside the line, is chosen, so that none hides behind a disc. The first ones stand in free sky in the
 *  first view, or nobody would see what the first levels bring. */
const PLACED: ReadonlyArray<readonly [along: number, beside: number, above: number, size: number, ratio: number, turn: number, more?: number]> = [
  [0.8, -2, -0.25, 1.4, 0.5, 1.4, 2.3], [0.74, 1.74, -0.16, 1.6, 0.5, 0.5], [0.74, 4.1, -0.74, 1.6, 0.55, 0.2, 2.2],
  [0.74, -3.82, 0.3, 1.5, 0.5, 2.6], [0.5, -0.24, -3.41, 1.7, 0.5, 1.1, 2.1], [0.5, -2.43, -2.96, 1.45, 0.55, 1.9],
  [0.53, 4.01, -0.43, 1.75, 0.5, 2.4, 3.4], [0.47, -0.72, -2.6, 1.6, 0.5, 2.9, 1.3], [0.47, -4, -0.96, 1.4, 0.55, 0.8, 2.2],
];
export const WISPS: readonly Wisp[] = (() => {
  const way = TRIANGULUM_AT.clone().sub(ANDROMEDA_AT), beside = way.clone().cross(skyAxes(ANDROMEDA_SKY).away).normalize(), above = way.clone().cross(beside).normalize();
  return PLACED.map(([t, a, b, size, ratio, turn, more = 1]) => ({
    at: ANDROMEDA_AT.clone().addScaledVector(way, t).addScaledVector(beside, a).addScaledVector(above, b), size, ratio, turn, light: LIGHT * more,
  }));
})();

const VERTEX = /* glsl */ `
attribute vec3 aAt, aShape; // size, how round, how it is turned
attribute float aLight, aIndex;
uniform float uOwn, uStill;
varying vec2 vAt;
varying float vLight, vSeed;
${TAP_BETWEEN}
${SEEN_PAST}
void main() {
  float own = clamp(uOwn - aIndex, 0.0, 1.0);
  own = own * own * (3.0 - 2.0 * own);
  vAt = position.xy * 2.0;
  vSeed = aIndex;
  vec2 tap = tapBetween(aAt, sin(aIndex * 2.4));
  vLight = aLight * own * (1.0 + 2.2 * tap.x + 2.0 * tap.y) * (0.6 + 0.4 * seenPast(aAt));
  float c = cos(aShape.z), s = sin(aShape.z);
  vec2 p = vAt * vec2(1.0, aShape.y) * aShape.x * mix(0.3 + 0.7 * own, 1.0, uStill);
  vec4 mv = modelViewMatrix * vec4(aAt, 1.0);
  mv.xy += vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  gl_Position = own > 0.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
}`;
const FRAGMENT = /* glsl */ `
uniform sampler2D uNoise;
uniform vec3 uColor;
uniform float uGain;
varying vec2 vAt;
varying float vLight, vSeed;
${IN_TURN}
void main() {
  vec2 o = vec2(vSeed * 0.37 + 0.19, vSeed * 0.23 + 0.55), eddy = vec2(sin(vAt.y * 3.0 + vSeed * 2.4), sin(vAt.x * 2.6 + vSeed * 1.7));
  vec4 n = texture2D(uNoise, vAt * 0.17 + o);
  // Denser toward one end, drawn out toward the other: gas that moves through thinner gas.
  float d = length(vAt * vec2(vAt.x > 0.0 ? 1.15 : 1.0, 1.0) + (n.rb - 0.5) * vec2(0.55, 0.75));
  float body = 1.0 - smoothstep(0.12, 0.92, d);
  float torn = 0.0;
  for (int i = 0; i < 2; i++) {
    vec4 set = inTurn(70.0 + floor(mod(vSeed * 3.7, 9.0)), float(i)), m = texture2D(uNoise, (vAt - 0.8 * set.x * eddy) * vec2(0.27, 0.19) + o.yx + (n.rb - 0.5) * 0.22 + set.zw);
    torn += set.y * (smoothstep(0.26, 0.74, m.r * 0.6 + n.b * 0.4) * (0.55 + 0.8 * m.g) + 0.2 * m.a * m.a);
  }
  gl_FragColor = vec4(uColor * uGain * vLight * body * torn * (0.75 + 0.5 * smoothstep(0.6, -0.6, vAt.x)), 1.0);
}`;

export function createHydrogen(into: THREE.Object3D, order: number, shared: Shared) {
  const uGain = val(1), uOwn = val(0);
  const mesh = put(into, new THREE.Mesh(quads(WISPS, {
    aAt: (w) => w.at.toArray(), aShape: (w) => [w.size, w.ratio, w.turn], aLight: (w) => w.light, aIndex: (_, i) => i,
  }), paint(VERTEX, FRAGMENT, { ...shared, uColor: val(rgb('#7f9fc8')), uGain, uOwn })), order);
  return {
    show(levels: number, light: number) {
      uOwn.value = levels;
      uGain.value = light;
      mesh.visible = levels > 0;
    },
  };
}
