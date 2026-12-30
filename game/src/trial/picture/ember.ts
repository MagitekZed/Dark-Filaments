// picture/ember.ts — the last light: the first sun, long burnt out, one small ember in the middle of the window. How much of it is
// left: story.ts. It gets redder as it gets weaker, as everything does that cools.

import * as THREE from 'three';
import { paint, val } from '../../scene/components/localGroup/paint';
import { drawing } from '../../scene/stage/drawing';

/** From its middle to its edge, and to the end of its glow, in points of the window. More, and it would be a point larger than some phones
 *  can draw. */
const EDGE = 4.2, GLOW = 80;
/** At first its red is more than a screen can show, so that it gets redder before it gets darker, and that what is left of it in the
 *  end is still seen. */
const RED = 2.4;

const VS = /* glsl */ `
uniform float uRatio;
void main() {
  gl_PointSize = ${(2 * GLOW).toFixed(1)} * uRatio;
  gl_Position = vec4(0.0, 0.0, 0.0, 1.0);
}`;
const FS = /* glsl */ `
uniform float uLight;
void main() {
  float d = length(gl_PointCoord - 0.5) * ${(2 * GLOW).toFixed(1)};
  if (d > ${GLOW.toFixed(1)}) discard;
  // No edge one could see, and brighter toward the middle.
  float x = d / ${EDGE.toFixed(1)}, ball = exp(-1.6 * x * x) * (1.0 - smoothstep(0.7, 1.7, x));
  float glow = (0.08 * exp(-d / 6.0) + 0.022 * exp(-d / 20.0)) * (1.0 - d / ${GLOW.toFixed(1)});
  gl_FragColor = vec4(vec3(1.0, mix(0.04, 0.064, sqrt(uLight)), 0.008) * ${RED.toFixed(1)} * uLight * (ball + glow), 1.0);
}`;

export interface Ember {
  points: THREE.Points;
  update(light: number): void;
}
export function createEmber(): Ember {
  const uRatio = val(1), uLight = val(0), g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
  const points = new THREE.Points(g, paint(VS, FS, { uRatio, uLight }));
  return { points, update(light) { [uRatio.value, uLight.value] = [drawing.ratio, light]; } };
}
