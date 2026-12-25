// study/hydrogen.ts — the clouds of hydrogen between Andromeda and Triangulum: nine small torn
// ones in a loose row, found in radio light at 21 cm (Wolfe et al. 2013). Not a bridge. They have
// T4's pale blue-grey of a cloud without stars. Each opens from nothing with one level.

import * as THREE from 'three';
import { noiseTexture } from '../scene/components/arm/armTextures';
import { additive } from './disc';
import { between, TAP_BETWEEN } from './tapLight';
import { SEEN_PAST, veils } from './veil';

const val = <T>(value: T) => ({ value });
export interface Wisp { at: THREE.Vector3; size: number; ratio: number; turn: number; light: number }
const VS = /* glsl */ `
attribute vec3 aAt; attribute vec4 aShape; attribute float aLight, aIndex;
uniform float uOwn; varying vec2 vAt; varying float vLight, vSeed;
${TAP_BETWEEN}
${SEEN_PAST}
void main() {
  float own = clamp(uOwn - aIndex, 0.0, 1.0); own = own * own * (3.0 - 2.0 * own);
  vAt = position.xy * 2.0; vec2 tap = tapBetween(aAt, sin(aIndex * 2.4)); vLight = aLight * own * (1.0 + 2.2 * tap.x + 2.0 * tap.y) * (0.6 + 0.4 * seenPast(aAt)); vSeed = aIndex;
  float c = cos(aShape.z), s = sin(aShape.z); vec2 p = vAt * vec2(1.0, aShape.y) * aShape.x * (0.3 + 0.7 * own);
  vec4 mv = modelViewMatrix * vec4(aAt, 1.0); mv.xy += vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  gl_Position = own > 0.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
}`;
const FS = /* glsl */ `
uniform sampler2D uNoise; uniform vec3 uColor; uniform float uGain; varying vec2 vAt; varying float vLight, vSeed;
void main() {
  vec2 o = vec2(vSeed * 0.37 + 0.19, vSeed * 0.23 + 0.55);
  vec4 n = texture2D(uNoise, vAt * 0.17 + o), m = texture2D(uNoise, vAt * vec2(0.27, 0.19) + o.yx + (n.rb - 0.5) * 0.22);
  // Denser toward one end, drawn out toward the other: gas that moves through thinner gas.
  float d = length(vAt * vec2(vAt.x > 0.0 ? 1.15 : 1.0, 1.0) + (n.rb - 0.5) * vec2(0.55, 0.75));
  float body = 1.0 - smoothstep(0.12, 0.92, d);
  float torn = smoothstep(0.26, 0.74, m.r * 0.6 + n.b * 0.4) * (0.55 + 0.8 * m.g) + 0.2 * pow(m.a, 2.0);
  gl_FragColor = vec4(uColor * uGain * vLight * body * torn * (0.75 + 0.5 * smoothstep(0.6, -0.6, vAt.x)), 1.0);
}`;
export function createHydrogen(all: readonly Wisp[]) {
  const quad = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(1, 1), gain = val(1), own = val(all.length);
  quad.setIndex(plane.index); quad.setAttribute('position', plane.getAttribute('position'));
  const each = (name: string, size: number, f: (w: Wisp, i: number) => number[]) => quad.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap(f)), size));
  each('aAt', 3, (w) => w.at.toArray()); each('aShape', 4, (w) => [w.size, w.ratio, w.turn, 0]); each('aLight', 1, (w) => [w.light]); each('aIndex', 1, (_, i) => [i]);
  quad.instanceCount = all.length;
  const c = new THREE.Color('#7f9fc8'), mesh = new THREE.Mesh(quad, additive(VS, FS, { uNoise: val(noiseTexture()), uColor: val(new THREE.Vector3(c.r, c.g, c.b)), uGain: gain, uOwn: own, ...between, ...veils }));
  mesh.frustumCulled = false; mesh.name = 'hydrogen';
  return { mesh, own: (k: number) => { own.value = k; mesh.visible = k > 0; }, gain: (k: number) => { gain.value = k; } };
}
