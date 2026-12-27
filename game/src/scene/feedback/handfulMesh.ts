// scene/feedback/handfulMesh.ts — draws a handful of motes (handful.ts): one small quad for each. While it
// flies a mote is a head and a tail, drawn as one streak from where it was a moment ago to where it is.
// Where it lands it flashes, and a star stands there for a second or two.
//
// While no tap has thrown any they are drawn off screen, where they cost no pixels, and not hidden: a
// hidden mesh's shader would only be compiled at the first tap, and hold it up.

import * as THREE from 'three';
import { motesFragment } from '../components/arm/armTapShaders';
import { FLASH, type Handful } from './handful';
import type { Wishes } from './tapWishes';

const f = (x: number) => x.toFixed(4);

/** The color of a new star, seconds after its mote landed. */
const NEW_STAR = 'vec3(1.1, 1.5, 2.4)', TURNS = [0.1, 0.6] as const;
/** No head is larger than this in pixels of the page, or one near the eye would be a white ball. */
const LARGEST = 14;
/** No tail is longer than so many heads. */
const LONGEST_TAIL = 8.5;
/** While it is thrown a mote has only so much of its tail, and all of it only as it falls, from and to these
 *  parts of its way. Otherwise all the tails of a handful together are a star of rays around the finger. */
const TAIL = { thrown: 0.3, falls: [0.25, 0.6] } as const;
/** One that stands where it is goes out between these parts of its time. */
const STANDS = [0.45, 0.85] as const;

/** @param glsl what the scene adds, @param light what it makes of a mote's light, by its place \`at\` */
const vertex = (glsl: string, light: string) => /* glsl */ `
attribute vec3 aFrom, aThrown, aDrift, aLand;
attribute vec4 aSlide, aLook, aTime, aKind; // as in handful.ts
attribute float aAge;
uniform float uHalfH, uDensity, uStill, uBright, uLargest;
uniform vec3 uShares; // flying, stars, flashes
varying vec3 vC;
varying vec4 vAt;
varying float vHeart;
${glsl}
vec3 wayAt(float age) {
  float q = clamp(age / aTime.x, 0.0, 1.0), even = pow(q, aKind.x), fall = even / (even + (1.0 - even) * aKind.z);
  vec3 base = aLand - aSlide.xyz * (1.0 - q * q);
  return base + (aFrom + aThrown * (1.0 - exp(-aKind.y * age)) + aDrift * age - base) * (1.0 - fall);
}
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  float since = aAge - aTime.x, flash = 0.0, shine;
  vec3 color = aLook.rgb;
  if (aAge < 0.0) return;
  if (since < 0.0) {
    // With less movement set no other one is seen before it lands.
    bool stands = aKind.w <= 0.0;
    shine = smoothstep(0.0, aSlide.w, aAge) * (stands ? 1.0 - smoothstep(${f(STANDS[0])}, ${f(STANDS[1])}, aAge / aTime.x) : 1.0 - uStill) * uShares.x;
    if (aTime.y + aTime.z <= 0.0) shine *= 1.0 - smoothstep(0.78, 1.0, aAge / aTime.x);
  } else {
    flash = aTime.z * max(0.0, 1.0 - since / ${f(FLASH)}) * (1.0 - uStill);
    float star = aTime.y > 0.0 ? mix(smoothstep(0.04, 0.2, since), smoothstep(0.0, 0.25, since), uStill) * (1.0 - smoothstep(0.35, 1.0, since / aTime.y)) : 0.0;
    shine = flash * uShares.z + star * uShares.y;
    color = mix(color, ${NEW_STAR}, (1.0 - aTime.w) * smoothstep(${f(TURNS[0])}, ${f(TURNS[1])}, since));
  }
  vec3 at = wayAt(aAge);
  shine *= ${light};
  if (shine <= 0.002) return;
  float tail = aKind.w * mix(${f(TAIL.thrown)}, 1.0, smoothstep(${f(TAIL.falls[0])}, ${f(TAIL.falls[1])}, aAge / aTime.x)) * (1.0 - uStill);
  vec4 a = projectionMatrix * modelViewMatrix * vec4(wayAt(max(0.0, aAge - tail)), 1.0), b = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
  if (min(a.w, b.w) < 0.5) return;
  float wanted = aLook.w * (since < 0.0 ? 1.0 : 0.8 + 1.4 * flash) * projectionMatrix[1][1] * uHalfH / b.w, radius = clamp(wanted, 1.5, uLargest * uDensity);
  vec2 px = vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.0) * uHalfH, head = b.xy / b.w * px, along = head - a.xy / a.w * px;
  float len = length(along);
  along = len > 0.01 ? along / len : vec2(1.0, 0.0);
  len = min(len, ${f(LONGEST_TAIL)} * radius);
  vHeart = shine * uBright * min(1.0, wanted / radius);
  vC = color * vHeart;
  vAt = vec4(mix(-radius, len + radius, position.x), position.y * radius, len, radius);
  gl_Position = vec4((head + along * (vAt.x - len) + vec2(-along.y, along.x) * vAt.y) / px, 0.0, 1.0);
}`;

export interface HandfulMesh {
  mesh: THREE.Mesh;
  /** @param still 0 to 1: how much of the movement is left out
   *  @param wishes of the light and the size they have by themselves */
  show(still: number, wishes: Pick<Wishes, 'bright' | 'large'>): void;
  dispose(): void;
}

/** @param uniforms uHalfH (half the height of what is drawn, in pixels), uDensity (pixels to one of the
 *  page's), and whatever `glsl` and `light` need */
export function createHandfulMesh(pool: Handful, uniforms: Record<'uHalfH' | 'uDensity', THREE.IUniform<number>> & Record<string, THREE.IUniform>, light = '1.0', glsl = ''): HandfulMesh {
  const quads = new THREE.InstancedBufferGeometry(), slots = pool.age.length;
  quads.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3));
  quads.setIndex([0, 1, 2, 0, 2, 3]);
  quads.instanceCount = slots;
  const each = (name: string, array: Float32Array) => {
    const attribute = new THREE.InstancedBufferAttribute(array, array.length / slots).setUsage(THREE.DynamicDrawUsage);
    quads.setAttribute(name, attribute);
    return attribute;
  };
  const fixed = [each('aFrom', pool.from), each('aThrown', pool.thrown), each('aDrift', pool.drift), each('aLand', pool.land), each('aSlide', pool.slide), each('aLook', pool.look), each('aTime', pool.time), each('aKind', pool.kind)];
  const age = each('aAge', pool.age);
  const uShares = { value: new THREE.Vector3(1, 1, 1) }, uStill = { value: 0 }, uBright = { value: 1 }, uLargest = { value: LARGEST };
  const material = new THREE.ShaderMaterial({
    vertexShader: vertex(glsl, light), fragmentShader: motesFragment('vHeart', 'varying float vHeart;'), uniforms: { ...uniforms, uShares, uStill, uBright, uLargest },
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    // It adds its light and hides some of what is behind it, as T4's do.
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const mesh = new THREE.Mesh(quads, material);
  mesh.name = 'handful';
  mesh.frustumCulled = false; // places are worked out in the shader
  let shown = 0;
  return {
    mesh,
    show(still, { bright, large }) {
      uShares.value.set(pool.share.flying, pool.share.star, pool.share.flash);
      uStill.value = still;
      uBright.value = bright;
      uLargest.value = LARGEST * Math.max(1, large);
      if (shown !== pool.sent) for (const a of fixed) a.needsUpdate = true;
      if (shown !== pool.sent || pool.alive > 0) age.needsUpdate = true;
      shown = pool.sent;
    },
    dispose() {
      quads.dispose();
      material.dispose();
    },
  };
}
