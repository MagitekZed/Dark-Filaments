// localGroup/thinGas.ts — Circumgalactic Medium: the thin gas far around Andromeda and around ours, a
// layer farther out with each level, in turn. Light no eye can see, in a torn and very dark blue. The
// innermost layer is lumpy, the outer ones are smoother and thinner, as measured (Project AMIGA). It gets
// a little brighter only while the light of a tap passes.
//
// Andromeda's is drawn to about half of its measured reach.

import * as THREE from 'three';
import { paint, put, rgb, val } from './paint';
import { ANDROMEDA_AT } from './places';
import type { Shared } from './shared';
import { GONE } from './tapLight';

/** Half the width of the quad each is drawn on, in units. */
const REACH = 26;
const LAYERS = 6;
/** Where each layer begins and the last one ends, in units, and how bright each is. */
interface Around {
  at: THREE.Vector3;
  edges: readonly number[];
  strong: readonly number[];
  seed: number;
}
const ANDROMEDAS: Around = { at: ANDROMEDA_AT, edges: [7, 12.6, 14.2, 15.8, 17.6, 19.9, 22.6], strong: [1.15, 0.9, 0.95, 0.95, 0.9, 0.85], seed: 3 };
const OURS: Around = { at: new THREE.Vector3(), edges: [2, 8.5, 11, 13.8, 16.8, 20, 23.5], strong: [0.8, 0.85, 0.8, 0.72, 0.64, 0.56], seed: 7 };
const LIGHT = 0.107;

const VERTEX = /* glsl */ `
varying vec2 vAt;
varying vec3 vMid;
void main() {
  vAt = position.xy * 2.0;
  vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vMid = mv.xyz;
  mv.xy += vAt * ${REACH.toFixed(1)};
  gl_Position = projectionMatrix * mv;
}`;
const FRAGMENT = /* glsl */ `
uniform sampler2D uNoise;
uniform vec3 uColor;
uniform float uGain, uOwn, uStill, uEdge[${LAYERS + 1}], uStrong[${LAYERS}];
uniform vec2 uShift;
uniform vec4 uGoneFrom[${GONE}];
uniform float uGoneLight[${GONE}];
varying vec2 vAt;
varying vec3 vMid;
void main() {
  float r = length(vAt);
  if (r > 1.0) discard;
  vec2 bend = texture2D(uNoise, vAt * 0.35 + uShift).rb - 0.5;
  vec4 n = texture2D(uNoise, vAt * 0.55 + bend * 0.3 + uShift), m = texture2D(uNoise, vAt * 1.4 + bend * 0.5 + uShift.yx);
  // One layer after the other, each farther out: a torn band with its own clouds.
  float layers = 0.0, wob = (n.b - 0.5) * 0.24 + (m.r - 0.5) * 0.07;
  for (int i = 0; i < ${LAYERS}; i++) {
    float own = clamp(uOwn - float(i), 0.0, 1.0);
    if (own <= 0.0) break;
    float from = uEdge[i], to = mix(from, uEdge[i + 1], mix(0.35 + 0.65 * own, 1.0, uStill)), q = r + wob;
    float band = smoothstep(from * 0.62, from * 1.02, q) * (1.0 - smoothstep(to * 0.86, to * 1.12, q));
    float a = i == 0 || i == 3 ? n.r : i == 1 || i == 4 ? n.b : m.b, b = i == 0 || i == 2 ? m.g : i == 3 || i == 5 ? n.g : m.a;
    layers += own * uStrong[i] * band * (0.16 + 1.15 * smoothstep(0.3, 0.8, a * 0.75 + m.r * 0.25) + 0.45 * smoothstep(0.45, 1.0, b) * a);
  }
  // The light of a tap on its way: the gas it passes shines a little more. No edge to be seen.
  float shell = 0.0;
  for (int i = 0; i < ${GONE}; i++) {
    if (uGoneLight[i] <= 0.0) continue;
    vec3 from = (viewMatrix * vec4(uGoneFrom[i].xyz, 1.0)).xyz;
    float s = (length(vec3(vAt * ${REACH.toFixed(1)} + vMid.xy - from.xy, 0.4 * (vMid.z - from.z))) + (m.r - 0.5) * 9.0 + (n.b - 0.5) * 8.0 - uGoneFrom[i].w) / 5.0;
    shell += uGoneLight[i] * exp(-s * s * (s > 0.0 ? 1.4 : 0.5));
  }
  // Not over the galaxy itself: there it would only be fog.
  shell *= 3.6 * (0.25 + 1.3 * n.g) * smoothstep(0.16, 0.42, r);
  gl_FragColor = vec4(uColor * uGain * layers * (1.0 - smoothstep(0.8, 1.0, r)) * (1.0 + shell), 1.0);
}`;

export function createThinGas(into: THREE.Object3D, order: number, shared: Shared) {
  const uGain = val(1), plane = new THREE.PlaneGeometry(1, 1), [andromedas, ours] = [ANDROMEDAS, OURS].map(({ at, edges, strong, seed }) => {
    const uOwn = val(0), mesh = put(into, new THREE.Mesh(plane, paint(VERTEX, FRAGMENT, {
      ...shared, uGain, uOwn, uColor: val(rgb('#5c6884')), uEdge: val(edges.map((e) => e / REACH)), uStrong: val([...strong]), uShift: val(new THREE.Vector2((seed * 0.37) % 1, (seed * 0.61) % 1)),
    })), order);
    mesh.position.copy(at);
    return { mesh, uOwn };
  });
  return {
    show(gas: { andromeda: number; ours: number }, light: number) {
      uGain.value = LIGHT * light;
      for (const [{ mesh, uOwn }, layers] of [[andromedas, gas.andromeda], [ours, gas.ours]] as const) {
        uOwn.value = layers;
        mesh.visible = layers > 0;
      }
    },
  };
}
