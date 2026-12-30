// picture/galaxies.ts — a part of the same matter as galaxies: fine points, cold and hardly there in the mist, blue-white and gold
// in the threads, old and golden in the knots. As in the sky: where many are close together, there are few young stars.

import * as THREE from 'three';
import { drawing } from '../../scene/stage/drawing';
import { PATH, shared } from './path';

const VS = /* glsl */ `
${PATH}
uniform float uPx, uTall;
varying vec3 vC;
void main() {
  Light l = now();
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = 1.0;
  vC = vec3(0.0);
  vec4 mv = modelViewMatrix * vec4(l.at, 1.0);
  if (l.light < 0.0005 || mv.z > -4.0) return;
  float big = pow(aMore.z, 7.0), old = max(smoothstep(1.2, 2.6, l.dense), l.inKnot), lit = smoothstep(0.3, 1.8, l.dense);
  vec3 blue = vec3(0.62, 0.80, 1.25), gold = vec3(1.25, 0.80, 0.38), red = vec3(1.25, 0.60, 0.26);
  float kind = aWhat.z;
  vec3 tint = kind > mix(0.68, 0.94, old) ? blue : mix(gold, red, fract(kind * 7.0));
  tint = mix(vec3(0.5, 0.65, 0.95), tint, max(lit, l.inKnot));
  // In the mist light goes with what each stands for, or those that were chosen more often would look like more.
  float here = max(max(lit, l.inKnot), 0.2 * l.moves), light = mix(0.55, 0.24, l.of) * l.light / max(aA.w, 1e-4) * mix(min(1.0, aA.w * 20.0) * 0.05, 1.0, here) * (0.3 + 5.0 * big);
  float unit = 0.5 * uTall * projectionMatrix[1][1] / -mv.z, wide = (0.02 + 0.05 * big) * unit, least = uPx, px = max(wide, least);
  light *= min(1.0, wide * wide / (least * least) * 2.0);
  vC = redder(older(tint, aWhat.x, l.of), l.leaves) * light;
  gl_PointSize = 2.0 * px;
  gl_Position = projectionMatrix * mv;
}`;
const FS = /* glsl */ `
varying vec3 vC;
void main() {
  vec2 p = 2.0 * gl_PointCoord - 1.0;
  float d = 1.0 - dot(p, p);
  if (d <= 0.0) discard;
  gl_FragColor = vec4(vC * d * d * d, 1.0);
}`;

export function createGalaxies(geometry: THREE.BufferGeometry, many: number) {
  const uniforms = { ...shared, uPx: { value: 1 }, uTall: { value: 1 } };
  const material = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  // The same lights as the gas has, but only the first of them.
  const part = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(geometry.attributes)) part.setAttribute(name, attribute);
  part.setDrawRange(0, many);
  const points = new THREE.Points(part, material);
  points.frustumCulled = false;
  return {
    points,
    update() {
      uniforms.uPx.value = drawing.ratio;
      uniforms.uTall.value = drawing.height;
    },
    dispose() {
      part.dispose();
      material.dispose();
    },
  };
}
