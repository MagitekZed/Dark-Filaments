// localGroup/nebula.ts — one great pink cloud: glowing hydrogen torn into threads around a cluster of
// blue-white stars. NGC 604 in Triangulum and the Tarantula in the Large Cloud. It always faces the
// eye, and hangs in a galaxy's own frame, in whose units its size is.

import * as THREE from 'three';
import { paint, put, val } from './paint';
import type { Shared } from './shared';
import { TAP_DISC, type DiscTap } from './tapLight';

const VERTEX = /* glsl */ `
uniform float uSize;
uniform vec2 uAt;
varying vec2 vAt;
varying float vTap;
${TAP_DISC}
void main() {
  // It answers what its galaxy is told: a finger, or light that passes.
  vTap = 1.0;
  if (uTapOn > 0.0) {
    vec4 place = tapPlaces(uAt, 0.0);
    vTap += 0.9 * place.z + 0.5 * place.y + 0.45 * tapFront(uAt, 0.0) + 0.6 * uTapAll;
  }
  vAt = position.xy * 2.0;
  vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  mv.xy += vAt * uSize * length(modelMatrix[0].xyz);
  gl_Position = projectionMatrix * mv;
}`;
const FRAGMENT = /* glsl */ `
uniform sampler2D uNoise;
uniform float uGain, uSeed, uGrown;
varying vec2 vAt;
varying float vTap;
float star(vec2 p, vec2 at, float sharp) { return exp(-dot(p - at, p - at) * sharp); }
void main() {
  vec2 p = vAt / max(0.05, uGrown);
  float d = length(p);
  if (d > 1.0) discard;
  vec2 o = vec2(uSeed * 0.37, uSeed * 0.61);
  vec4 n = texture2D(uNoise, p * 0.16 + o), m = texture2D(uNoise, p * 0.36 + o.yx + (n.rb - 0.5) * 0.2);
  float a = atan(p.y, p.x), rim = 0.52 + 0.34 * (n.r - 0.5) * 2.0 + 0.1 * sin(a * 3.0 + uSeed);
  float body = exp(-d * d / (rim * rim) * 1.5) * (1.0 - smoothstep(0.75, 1.0, d));
  // Threads and shells: the wind of the young stars has blown it hollow in places.
  float web = pow(m.g, 2.2) * 1.5 + pow(m.a, 3.0) * 0.8, hollow = smoothstep(0.30, 0.62, n.b * 0.6 + m.b * 0.4);
  float gas = body * (0.12 + 1.05 * web) * mix(0.22, 1.0, hollow) + 0.07 * exp(-d * d * 6.0);
  vec3 c = mix(vec3(1.0, 0.05, 0.17), vec3(1.0, 0.20, 0.33), smoothstep(0.25, 0.9, gas)) * gas * 2.1;
  // The cluster in its heart, and a few stars of its own around it.
  float heart = star(p, vec2(0.06, -0.04), 260.0) + 0.5 * star(p, vec2(-0.13, 0.09), 500.0) + 0.35 * star(p, vec2(0.10, 0.17), 600.0);
  c += vec3(0.70, 0.80, 1.0) * heart * 0.75;
  gl_FragColor = vec4(c * uGain * vTap, 1.0);
}`;

export interface Nebula {
  /** 0: nothing. 1: all of it. */
  show(k: number, light: number): void;
  mesh: THREE.Mesh;
}
/** @param tap that of the galaxy it hangs in */
export function createNebula(into: THREE.Group, at: { x: number; z: number }, size: number, seed: number, order: number, tap: DiscTap, { uNoise, uStill }: Shared): Nebula {
  const uGain = val(1), uGrown = val(1);
  const mesh = put(into, new THREE.Mesh(new THREE.PlaneGeometry(1, 1), paint(VERTEX, FRAGMENT, { uNoise, uGain, uGrown, uSize: val(size), uSeed: val(seed), uAt: val(new THREE.Vector2(at.x, at.z)), ...tap })), order);
  mesh.position.set(at.x, 0, at.z);
  return {
    mesh,
    show(k, light) {
      mesh.visible = k > 0.001;
      uGrown.value = uStill.value ? 1 : 0.25 + 0.75 * k;
      uGain.value = k * light;
    },
  };
}
