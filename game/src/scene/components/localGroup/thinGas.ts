// localGroup/thinGas.ts — Circumgalactic Medium: the thin gas far around Andromeda and around ours, a
// layer farther out with each level, in turn. Light no eye can see, in a torn and very dark blue. The
// innermost layer is lumpy, the outer ones are smoother and thinner, as measured (Project AMIGA). It gets
// a little brighter only while the light of a tap passes.
//
// Andromeda's is drawn to about half of its measured reach.
//
// Both fill the whole window, more than any other layer of T6. So how the gas lies is not worked out for
// every pixel of every frame, but once into a small picture of its own (the field), and again only while a
// new layer comes. It has nothing in it as fine as a point of that picture.
//
// It drifts, and its clouds change, at 50 to 90 km/s, as Andromeda's gas does within 100 kpc of it (Lehner 2020,
// arXiv 2002.07818). Which way is chosen. For that every field holds two moments, now and a few seconds later,
// and the scene goes over from the one to the other. Then the field is drawn again, a moment further on: what
// was later is now, so nothing jumps. Andromeda's and ours take turns.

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
/** Points across a field. */
const FIELD = 512;
/** So many moments in ROUND: one every eight seconds, in which the gas moves by less than its finest thread. */
const MOMENTS = 450;
/** The field is drawn by itself, not with the scene in which it hangs to be compiled with it. */
const APART = 1;

const FIELD_VERTEX = /* glsl */ `
varying vec2 vAt;
void main() {
  vAt = position.xy * 2.0;
  gl_Position = vec4(vAt, 0.0, 1.0);
}`;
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
/** x: how much gas there is. y: how far, in units, the light of a tap is out of step there. z: how strongly
 *  the gas answers it. w: how much gas there will be a moment later. */
const FIELD_FRAGMENT = /* glsl */ `
uniform sampler2D uNoise;
uniform float uOwn, uStill, uEdge[${LAYERS + 1}], uStrong[${LAYERS}];
uniform vec2 uShift, uMoments;
varying vec2 vAt;
vec3 gasAt(float moment) {
  float r = length(vAt), a = 6.283185 * moment;
  vec2 bend = texture2D(uNoise, vAt * 0.35 + uShift).rb - 0.5;
  // The large clouds drift round in wide circles, the small ones the other way, so none goes far from its place.
  vec4 n = texture2D(uNoise, vAt * 0.55 + bend * 0.3 + uShift + 0.04 * vec2(cos(3.0 * a) - 1.0, sin(3.0 * a))), m = texture2D(uNoise, vAt * 1.4 + bend * 0.5 + uShift.yx + 0.065 * vec2(cos(3.0 * a) - 1.0, -sin(3.0 * a)));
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
  // Light does not shine over the galaxy itself: there it would only be fog.
  return vec3(layers * (1.0 - smoothstep(0.8, 1.0, r)), (m.r - 0.5) * 9.0 + (n.b - 0.5) * 8.0, 3.6 * (0.25 + 1.3 * n.g) * smoothstep(0.16, 0.42, r));
}
void main() { gl_FragColor = vec4(gasAt(uMoments.x), gasAt(uMoments.y).x); }`;
const FRAGMENT = /* glsl */ `
uniform sampler2D uField;
uniform vec3 uColor;
uniform float uGain, uLater, uGoneLight[${GONE}];
uniform vec4 uGoneFrom[${GONE}];
varying vec2 vAt;
varying vec3 vMid;
void main() {
  if (dot(vAt, vAt) > 1.0) discard;
  vec4 field = texture2D(uField, 0.5 + 0.5 * vAt);
  // The light of a tap on its way: the gas it passes shines a little more. No edge to be seen.
  float shell = 0.0;
  for (int i = 0; i < ${GONE}; i++) {
    if (uGoneLight[i] <= 0.0) continue;
    vec3 from = (viewMatrix * vec4(uGoneFrom[i].xyz, 1.0)).xyz;
    float s = (length(vec3(vAt * ${REACH.toFixed(1)} + vMid.xy - from.xy, 0.4 * (vMid.z - from.z))) + field.y - uGoneFrom[i].w) / 5.0;
    shell += uGoneLight[i] * exp(-s * s * (s > 0.0 ? 1.4 : 0.5));
  }
  gl_FragColor = vec4(uColor * uGain * mix(field.x, field.w, uLater) * (1.0 + shell * field.z), 1.0);
}`;

export function createThinGas(into: THREE.Object3D, order: number, shared: Shared) {
  const uGain = val(1), plane = new THREE.PlaneGeometry(1, 1), flat = new THREE.Camera(), { uNoise, uStill, uRound } = shared;
  flat.layers.set(APART);
  const [andromedas, ours] = [ANDROMEDAS, OURS].map(({ at, edges, strong, seed }, i) => {
    const field = new THREE.WebGLRenderTarget(FIELD, FIELD, { type: THREE.HalfFloatType, depthBuffer: false }), uOwn = val(0), uMoments = val(new THREE.Vector2()), uLater = val(0);
    const drawing = put(into, new THREE.Mesh(plane, paint(FIELD_VERTEX, FIELD_FRAGMENT, {
      uNoise, uStill, uOwn, uMoments, uEdge: val(edges.map((e) => e / REACH)), uStrong: val([...strong]), uShift: val(new THREE.Vector2((seed * 0.37) % 1, (seed * 0.61) % 1)),
    })), order);
    drawing.material.blending = THREE.NoBlending;
    drawing.layers.set(APART);
    const mesh = put(into, new THREE.Mesh(plane, paint(VERTEX, FRAGMENT, { ...shared, uGain, uLater, uColor: val(rgb('#5c6884')), uField: val(field.texture) })), order);
    mesh.position.copy(at);
    return { mesh, uOwn, uMoments, uLater, field, drawing, turn: i / 2, shows: '' };
  });
  return {
    show(gas: { andromeda: number; ours: number }, light: number, gl: THREE.WebGLRenderer) {
      uGain.value = LIGHT * light;
      for (const [one, layers] of [[andromedas, gas.andromeda], [ours, gas.ours]] as const) {
        one.mesh.visible = layers > 0;
        // Without a layer there is nothing to draw, but for once, so that its shader is ready when the first one comes.
        if (!layers && one.shows) continue;
        one.uOwn.value = layers;
        const at = uRound.value * MOMENTS + one.turn, moment = Math.floor(at), when = (k: number) => ((k - one.turn + MOMENTS) % MOMENTS) / MOMENTS;
        one.uLater.value = at - moment;
        one.uMoments.value.set(when(moment), when(moment + 1));
        const shows = `${layers} ${uStill.value} ${moment}`;
        // A phone may take the graphics card away from a page it has put aside. The picture is gone then,
        // and three.js knows nothing of it any more.
        if (shows === one.shows && gl.properties.has(one.field)) continue;
        one.shows = shows;
        const bound = gl.getRenderTarget();
        gl.setRenderTarget(one.field);
        gl.render(one.drawing, flat);
        gl.setRenderTarget(bound);
      }
    },
    dispose() {
      andromedas.field.dispose();
      ours.field.dispose();
    },
  };
}
