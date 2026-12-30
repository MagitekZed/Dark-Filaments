// picture/gas.ts — all matter as thin gas: each light spread over as much space as there is of it around, so that few make an even
// mist and many a fine thread, and nowhere is there more light than there is matter.
//
// A light in the mist covers a third of a phone's width, and there are a hundred thousand. So they are not drawn into the
// picture, but into five small ones, each half as fine as the one before: every light into the one in which it is three
// pixels wide. All five lie in one buffer, one below the other, and the picture is put together from them.

import * as THREE from 'three';
import { drawing } from '../../scene/stage/drawing';
import { PATH, shared } from './path';

const LEVELS = 5;
/** Around each of them, for what reaches over its edge. */
const EDGE = 16;

const DRAW = /* glsl */ `
#define GAS
${PATH}
uniform vec4 uLevels[${LEVELS}]; // x, y, width, height of each, in pixels of the buffer
uniform vec2 uBuffer;
uniform float uTall;
varying vec3 vC;
void main() {
  Light l = now();
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = 1.0;
  vC = vec3(0.0);
  vec4 mv = modelViewMatrix * vec4(l.at, 1.0), clip = projectionMatrix * mv;
  if (l.light < 0.0005 || mv.z > -4.0) return;
  float wide = clamp(2.4 * pow(10.0, -0.6 * l.dense), 0.09, 3.0);
  // Some of what is in a knot is drawn small and some wide, or it would be a disc.
  float soft = 0.15 + 0.5 * aMore.x * aMore.x;
  wide = mix(wide, soft * l.around, l.inKnot);
  float unit = 0.5 * uTall * projectionMatrix[1][1] / -mv.z, px = max(wide * unit, 2.6);
  // 0 is half as fine as the picture.
  float level = clamp(ceil(log2(px / 7.6)), 0.0, ${LEVELS - 1}.0), fine = exp2(-level - 1.0), r = px * fine;
  vec4 box = uLevels[int(level)];
  vec2 at = (clip.xy / clip.w * 0.5 + 0.5) * box.zw;
  if (at.x < -${(EDGE / 2).toFixed(1)} || at.y < -${(EDGE / 2).toFixed(1)} || at.x > box.z + ${(EDGE / 2).toFixed(1)} || at.y > box.w + ${(EDGE / 2).toFixed(1)}) return;
  gl_Position = vec4((box.xy + at) / uBuffer * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = 2.0 * r;
  // As much light on the whole, however far it is spread; and as bright near as far away.
  float spread = px / unit * mix(1.0, sqrt(0.35 / soft), l.inKnot);
  vec3 cold = vec3(0.50, 0.62, 0.86), pale = vec3(0.96, 0.72, 0.52), gold = vec3(1.20, 0.72, 0.32);
  float d = l.dense;
  // The fifth purchase is this gas itself, in the threads.
  float warm = mix(1.0, mix(0.5, 1.3, smoothstep(4.0, 5.0, uPull)), smoothstep(0.8, 1.6, d));
  vec3 tint = mix(mix(cold, mix(pale, vec3(1.10, 0.66, 0.33), l.of), smoothstep(0.4, 1.5, d)), gold, max(smoothstep(1.5, 2.8, d), l.inKnot));
  // The fine lines (lines.ts) have taken over a part of it.
  float rest = mix(1.0, mix(0.7, 0.45, l.of), smoothstep(0.7, 1.4, d) * (1.0 - l.inKnot));
  vC = redder(paler(tint, aWhat.x, l.of), l.leaves) * warm * rest * mix(1.0, mix(0.22, 0.55, smoothstep(1.0, 1.8, l.around)), l.inKnot) * l.light / (spread * spread);
}`;
const DOT = /* glsl */ `
varying vec3 vC;
void main() {
  vec2 p = 2.0 * gl_PointCoord - 1.0;
  float d = 1.0 - dot(p, p);
  if (d <= 0.0) discard;
  gl_FragColor = vec4(vC * d * d, 1.0);
}`;

const PUT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const TOGETHER = /* glsl */ `
uniform sampler2D uGas;
uniform vec4 uLevels[${LEVELS}];
uniform vec2 uBuffer;
uniform float uGain;
varying vec2 vUv;
/** Smooth between the pixels of a small picture, where the graphics card alone would show their edges. */
vec3 smoothly(vec4 box) {
  vec2 p = vUv * box.zw - 0.5, f = fract(p), i = p - f + 0.5;
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3, a = i - 1.0 + w1 / g0, b = i + 1.0 + w3 / g1;
  a = (box.xy + a) / uBuffer; b = (box.xy + b) / uBuffer;
  return g0.y * (g0.x * texture2D(uGas, a).rgb + g1.x * texture2D(uGas, vec2(b.x, a.y)).rgb) + g1.y * (g0.x * texture2D(uGas, vec2(a.x, b.y)).rgb + g1.x * texture2D(uGas, b).rgb);
}
void main() {
  vec3 c = vec3(0.0);
  for (int i = 0; i < ${LEVELS}; i++) c += smoothly(uLevels[i]);
  c *= uGain;
  // What is a hundred times as dense is not shown a hundred times as bright, or one would see either the mist or the threads.
  float l = max(c.r, max(c.g, c.b)) + 1e-6;
  c *= pow(l, -0.2) / (1.0 + 0.9 * l);
  // So soft a mist shows the steps between one shade of a screen and the next, unless they are frayed a little.
  c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) * 0.0022 * smoothstep(0.0, 0.004, l);
  gl_FragColor = vec4(max(c, 0.0), 1.0);
}`;

export interface Gas {
  mesh: THREE.Mesh;
  dispose(): void;
}

export function createGas(geometry: THREE.BufferGeometry): Gas {
  const levels = Array.from({ length: LEVELS }, () => new THREE.Vector4()), buffer = new THREE.Vector2(1, 1);
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false });
  const draw = new THREE.ShaderMaterial({
    vertexShader: DRAW, fragmentShader: DOT, uniforms: { ...shared, uLevels: { value: levels }, uBuffer: { value: buffer }, uTall: { value: 1 } },
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  });
  const points = new THREE.Points(geometry, draw), scene = new THREE.Scene();
  points.frustumCulled = false;
  scene.add(points);

  const put = new THREE.ShaderMaterial({
    vertexShader: PUT, fragmentShader: TOGETHER, uniforms: { uGas: { value: target.texture }, uLevels: { value: levels }, uBuffer: { value: buffer }, uGain: { value: 0.045 } },
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  });
  const window = new THREE.PlaneGeometry(2, 2), mesh = new THREE.Mesh(window, put);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;

  const measure = () => {
    let y = EDGE, w = 0;
    levels.forEach((box, i) => {
      const width = Math.max(4, Math.round(drawing.width / 2 ** (i + 1))), height = Math.max(4, Math.round(drawing.height / 2 ** (i + 1)));
      box.set(EDGE, y, width, height);
      y += height + 2 * EDGE;
      w = Math.max(w, width + 2 * EDGE);
    });
    y -= EDGE;
    if (buffer.x === w && buffer.y === y) return;
    buffer.set(w, y);
    target.setSize(w, y);
  };
  const black = new THREE.Color(0), was = new THREE.Color();
  mesh.onBeforeRender = (renderer, _scene, camera) => {
    measure();
    draw.uniforms.uTall.value = drawing.height;
    const into = renderer.getRenderTarget(), alpha = renderer.getClearAlpha();
    renderer.getClearColor(was);
    renderer.setRenderTarget(target);
    renderer.setClearColor(black, 1);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setClearColor(was, alpha);
    renderer.setRenderTarget(into);
  };
  return {
    mesh,
    dispose() {
      target.dispose();
      draw.dispose();
      put.dispose();
      window.dispose();
    },
  };
}
