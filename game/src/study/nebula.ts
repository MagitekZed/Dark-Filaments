// study/nebula.ts — one great pink cloud: glowing hydrogen torn into threads around a cluster of
// blue-white stars. NGC 604 in Triangulum and the Tarantula in the Large Cloud. It always faces
// the eye. Size in the units of whatever it hangs in.

import * as THREE from 'three';
import { noiseTexture } from '../scene/components/arm/armTextures';
import { additive } from './disc';
import { TAP_DISC, type DiscTap } from './tapLight';

const val = <T>(value: T) => ({ value });
const VS = /* glsl */ `
uniform float uSize; varying vec2 vAt; varying float vTap;
#ifdef TAP
uniform vec2 uAt;
${TAP_DISC}
#endif
void main() {
  vTap = 1.0;
  #ifdef TAP
  // It hangs in a galaxy's own frame, and answers what that is told: a finger, or light that passes.
  if (uTapOn > 0.0) { vec2 at = uAt; vec4 place = tapPlaces(at, 0.0); vTap += 0.9 * place.z + 0.5 * place.y + 0.45 * max(0.0, tapFront(at, 0.0)) + 0.6 * uTapAll; }
  #endif
  vAt = position.xy * 2.0; float k = length(modelMatrix[0].xyz); vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); mv.xy += vAt * uSize * k; gl_Position = projectionMatrix * mv; }`;
const FS = /* glsl */ `
uniform sampler2D uNoise; uniform float uGain, uSeed, uGrown; varying vec2 vAt; varying float vTap;
void main() {
  vec2 p = vAt / max(0.05, uGrown); float d = length(p);
  if (d > 1.0) discard;
  vec2 o = vec2(uSeed * 0.37, uSeed * 0.61);
  vec4 n = texture2D(uNoise, p * 0.16 + o), m = texture2D(uNoise, p * 0.36 + o.yx + (n.rb - 0.5) * 0.2);
  float a = atan(p.y, p.x), rim = 0.52 + 0.34 * (n.r - 0.5) * 2.0 + 0.1 * sin(a * 3.0 + uSeed);
  float body = exp(-d * d / (rim * rim) * 1.5) * (1.0 - smoothstep(0.75, 1.0, d));
  // Threads and shells: the wind of the young stars has blown it hollow in places.
  float web = pow(m.g, 2.2) * 1.5 + pow(m.a, 3.0) * 0.8, hollow = smoothstep(0.30, 0.62, n.b * 0.6 + m.b * 0.4);
  float gas = body * (0.12 + 1.05 * web) * mix(0.22, 1.0, hollow) + 0.07 * exp(-d * d * 6.0);
  vec3 deep = vec3(1.0, 0.05, 0.17), warm = vec3(1.0, 0.20, 0.33), c = mix(deep, warm, smoothstep(0.25, 0.9, gas)) * gas * 2.1;
  // The cluster in its heart, and a few stars of its own around it.
  float heart = exp(-dot(p - vec2(0.06, -0.04), p - vec2(0.06, -0.04)) * 260.0) + 0.5 * exp(-dot(p - vec2(-0.13, 0.09), p - vec2(-0.13, 0.09)) * 500.0) + 0.35 * exp(-dot(p - vec2(0.10, 0.17), p - vec2(0.10, 0.17)) * 600.0);
  c += vec3(0.70, 0.80, 1.0) * heart * 0.75;
  gl_FragColor = vec4(c * uGain * vTap, 1.0);
}`;

/** `tap`: that of the galaxy it hangs in. */
export function createNebula(size: number, seed: number, tap?: DiscTap) {
  const gain = val(1), grown = val(1), at = val(new THREE.Vector2());
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), additive(VS, FS, { uNoise: val(noiseTexture()), uSize: val(size), uSeed: val(seed), uGain: gain, uGrown: grown, uAt: at, ...tap }, false, tap ? { TAP: 1 } : {}));
  mesh.frustumCulled = false; mesh.name = 'nebula';
  return { mesh, show: (k: number, light = 1) => { at.value.set(mesh.position.x, mesh.position.z); mesh.visible = k > 0.001; grown.value = 0.25 + 0.75 * k; gain.value = k * light; } };
}
