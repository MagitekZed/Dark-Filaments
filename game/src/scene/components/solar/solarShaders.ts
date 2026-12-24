// solar/solarShaders.ts — GLSL the parts of the solar system share, and the material
// everything that is only light is made of.

import * as THREE from 'three';
import { FRAME } from './solarNow';

/** What First Photons does to everything the sun shines on: `sunlight` at a distance
 *  from the sun, and `lightFront`, 1 where the new light is just arriving. */
export const LIGHT_GLSL = /* glsl */ `
uniform vec2 uLight;
const vec3 EMBER = vec3(0.60, 0.36, 0.21), GOLD = vec3(0.82, 0.78, 0.72);
vec3 sunlight(float r) {
  return mix(EMBER, GOLD, uLight.y * (1.0 - smoothstep(uLight.x - 1.2, uLight.x, r)));
}
float lightFront(float r) {
  float d = (r - uLight.x + 0.7) / 0.7;
  return exp(-d * d);
}
`;

// Neither a point nor a line is ever drawn thinner than this many pixels: a finer one
// holds its width and dims by what it should have shrunk, so nothing shimmers and T2's
// small copy is exactly T1's picture, farther off.
const FINEST = '2.0';
// Nor, close to the camera, wider than this share of the picture's height.
const WIDEST_GRAIN = '0.0034', WIDEST_LINE = '0.0022';

export const POINT_GLSL = /* glsl */ `
uniform vec2 uHalf;
/** Sets gl_PointSize for a soft spot \`size\` across, never wider than a share of the
 *  picture's height; returns how much of its light is left. */
float spot(float size, float widest, vec4 seen) {
  float px = size * length(modelMatrix[0].xyz) * projectionMatrix[1][1] * uHalf.y / max(-seen.z, 0.1);
  px = min(px, uHalf.y * 2.0 * widest);
  gl_PointSize = max(px, ${FINEST});
  return min(1.0, px * px / (${FINEST} * ${FINEST}));
}
/** The same for one hard grain among many. */
float speck(float size, vec4 seen) { return spot(size, ${WIDEST_GRAIN}, seen); }
`;

/** For what passes between the camera and the sun. uSwell: how many times its own size
 *  the sun is drawn. */
export const SUN_FACE_GLSL = /* glsl */ `
uniform float uSwell;
/** How much of its light is left to something at \`seen\`: \`least\` in front of the sun's
 *  face, all of it from \`clear\` radii out. */
float offSunFace(vec3 seen, float least, float clear) {
  vec3 sun = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  float unit = length(modelMatrix[0].xyz);
  float fromSun = length(seen.xy * sun.z / seen.z - sun.xy) / (unit * uSwell);
  return mix(1.0, mix(least, 1.0, smoothstep(1.0, clear, fromSun)), smoothstep(0.0, unit, seen.z - sun.z));
}
`;

export const LINE_GLSL = /* glsl */ `
uniform vec2 uHalf;
/** One edge (side = -1 or 1) of a line through \`at\`, on its way to \`next\`. */
vec4 line(vec3 at, vec3 next, float side, float width, out float left) {
  vec4 p = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
  vec4 q = projectionMatrix * modelViewMatrix * vec4(next, 1.0);
  left = 0.0;
  if (min(p.w, q.w) < 0.5) return vec4(2.0, 2.0, 2.0, 1.0);
  vec2 along = (q.xy / q.w - p.xy / p.w) * uHalf;
  float px = width * length(modelMatrix[0].xyz) * projectionMatrix[1][1] * uHalf.y / p.w;
  px = min(px, uHalf.y * ${WIDEST_LINE});
  float drawn = max(px, ${FINEST});
  left = px / drawn;
  p.xy += vec2(-along.y, along.x) / max(length(along), 1e-3) * side * drawn / uHalf * p.w;
  return p;
}
`;

/** Light only: added to what is behind it, hidden by what is in front. */
export function lightMaterial(vertexShader: string, fragmentShader: string, own: Record<string, THREE.IUniform> = {}): THREE.ShaderMaterialParameters {
  return {
    vertexShader, fragmentShader, uniforms: { ...FRAME, ...own },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  };
}

function drawnOnce(this: THREE.Object3D) {
  this.userData.drawn = true;
}

/** Leaves out of the drawing what has no light in it yet. Its shader sends all of it off
 *  screen, so it is still drawn once, unseen, to have the shader ready: otherwise the
 *  purchase that lights it would begin with a freeze. */
export function drawIfLit(object: THREE.Object3D | null, lit: boolean): void {
  if (!object) return;
  object.onAfterRender = drawnOnce;
  object.visible = lit || !object.userData.drawn;
}

export const SPECK_FRAG = /* glsl */ `
varying vec3 vColor;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float k = max(0.0, 1.0 - dot(p, p));
  gl_FragColor = vec4(vColor * k * k, 1.0);
}
`;

export const LINE_FRAG = /* glsl */ `
varying vec3 vColor;
varying float vSide;
void main() {
  float k = max(0.0, 1.0 - vSide * vSide);
  gl_FragColor = vec4(vColor * k * k, 1.0);
}
`;

/** A short thread of the wind: vAlong runs from its tail (0) to its head (1), and it
 *  comes to nothing at both. */
export const THREAD_FRAG = /* glsl */ `
varying vec3 vColor;
varying float vSide, vAlong;
void main() {
  float k = max(0.0, 1.0 - vSide * vSide);
  // Of a thread seen end-on, shorter than a pixel, vAlong can arrive far below 0: its
  // square would be a spark where there should be nothing.
  float along = clamp(vAlong, 0.0, 1.0);
  float body = along * along * (1.0 - smoothstep(0.7, 1.0, along));
  gl_FragColor = vec4(vColor * k * k * body * 1.6, 1.0);
}
`;
