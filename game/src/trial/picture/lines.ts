// picture/lines.ts — a fine line along each strand (strands.ts): narrower than any gas can be drawn, so that a thread is
// fine up close, too. There is none before matter has come there.

import * as THREE from 'three';
import { noiseTexture } from '../../scene/components/arm/armTextures';
import { paint, val, type Uniforms } from '../../scene/components/localGroup/paint';
import { seeded } from '../../scene/components/seeded';
import { drawing } from '../../scene/stage/drawing';
import { FATE, shared } from './path';
import { PLACES, STRANDS, type Strand } from './strands';

const VS = /* glsl */ `
attribute vec4 aLine; // which strand, whether of ours, how long, by chance
attribute float aLight;
uniform float uHalfH;
varying vec4 vAt;
varying vec3 vC;
${FATE}
${STRANDS}
void main() {
  float u = position.x, wide = aLine.y > 0.5 ? 0.2 : 0.15;
  vec4 at = strand(aLine.x, u);
  float hangs = hangsOn(at.xyz, at.w, aLine.y, 0.3), leaves = leaving(at.xyz, hangs, 0.3, 1.0), far = beyondAll(at.xyz) * (1.0 - hangs) * (1.0 - aLine.y);
  vec3 there = drawnAway(at.xyz, hangs);
  vec4 mv = modelViewMatrix * vec4(there, 1.0);
  vec2 dir = normalize((mat3(modelViewMatrix) * (strand(aLine.x, u + 0.012).xyz - strand(aLine.x, u - 0.012).xyz)).xy + vec2(1e-6, 0.0));
  float fell = fallen(at.xyz, uPull), light = smoothstep(0.62, 1.0, fell) * aLight * depthOf(at.xyz) * touched(there);
  // Brighter where it is dense; and the fifth purchase is this gas.
  light *= clamp(pow(aLine.z / ${(PLACES - 1).toFixed(1)} / max(1e-4, length(wayOf(aLine.x, u))), 0.9), 0.15, 2.2) * mix(0.4, 1.0, smoothstep(4.0, 5.0, uPull));
  if (aLine.y > 0.5) light *= uThread * ours(at.w, 0.4) * passed(at.w, -0.05) * mix(1.0, 0.55, smoothstep(0.88, 0.99, at.w));
  else light *= 0.5 * others(at.xyz, fell, 0.0) * leftOf(far) * (at.w < 0.0 ? smoothstep(-2.0, -1.0, at.w) : passed(at.w, 0.0)) * smoothstep(0.0, 0.05, u) * (1.0 - smoothstep(0.95, 1.0, u));
  light *= leftOf(leaves) * weaker(hangs);
  // Where Shapley and what goes with it part from the rest, the line would be drawn out like a rubber band.
  light *= 1.0 - 4.0 * hangs * (1.0 - hangs) * min(1.0, 2.0 * length(uAway.xyz));
  vC = redder(paler(vec3(1.0, 0.57, 0.25), at.w, aLine.y), max(leaves, far)) * 0.11 * light;
  vAt = vec4(u * aLine.z, position.y, aLine.w * 40.0, wide * projectionMatrix[1][1] * uHalfH / -mv.z);
  mv.xy += vec2(-dir.y, dir.x) * position.y * wide;
  gl_Position = light < 0.002 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
}`;
const FS = /* glsl */ `
uniform sampler2D uNoise;
varying vec4 vAt;
varying vec3 vC;
void main() {
  // Two fine threads that wind about each other, and the glow around them.
  vec4 slow = texture2D(uNoise, vec2(vAt.x * 0.045 + vAt.z, 0.13 * vAt.z)), fast = texture2D(uNoise, vec2(vAt.x * 0.16 + vAt.z, 0.5 + 0.29 * vAt.z));
  float x = clamp(vAt.y, -1.0, 1.0), one = x - 0.55 * (slow.r - 0.5), two = x + 0.7 * (slow.b - 0.5), thin = max(0.07, 1.0 / vAt.w);
  float core = exp(-one * one / (2.0 * thin * thin)) * smoothstep(0.2, 0.75, fast.r) + 0.6 * exp(-two * two / (2.0 * thin * thin)) * smoothstep(0.3, 0.8, fast.b);
  float glow = exp(-4.5 * x * x) - 0.011;
  gl_FragColor = vec4(vC * max(0.0, core * 0.07 / thin + 0.16 * glow * (0.5 + slow.b)) * (1.0 - x * x), 1.0);
}`;

/** One narrow band for each strand, that always faces the eye. */
export function createLines(strands: readonly Strand[], uStrands: THREE.IUniform): { mesh: THREE.Mesh; update(): void } {
  const chance = seeded(5), g = new THREE.InstancedBufferGeometry(), at: number[] = [], index: number[] = [], each = PLACES + 40, uHalfH = val(1);
  for (let i = 0; i < each; i++) {
    at.push(i / (each - 1), -1, 0, i / (each - 1), 1, 0);
    if (i) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1);
  }
  g.setIndex(index);
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('aLine', new THREE.InstancedBufferAttribute(new Float32Array(strands.flatMap(({ thread, length }, row) => [row, +!thread, length, chance()])), 4));
  g.setAttribute('aLight', new THREE.InstancedBufferAttribute(new Float32Array(strands.map(({ light }) => light)), 1));
  g.instanceCount = strands.length;
  const uniforms: Uniforms = { ...shared, uStrands, uHalfH, uNoise: val(noiseTexture()) }, mesh = new THREE.Mesh(g, paint(VS, FS, uniforms));
  mesh.frustumCulled = false;
  return { mesh, update: () => void (uHalfH.value = drawing.height / 2) };
}
