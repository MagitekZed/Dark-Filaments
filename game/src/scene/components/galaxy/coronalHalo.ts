// galaxy/coronalHalo.ts — Hot Coronal Halo: gas of about two million degrees, far around the disc.
//
// It reaches a hundred kiloparsecs out and more, holds most of the gas around the galaxy, and
// shines only in soft X-rays, unevenly (eROSITA: Locatelli 2024, Zheng 2024). No eye can
// see it. One wide and very thin glow, in the blue that the hot gas of T2's Local Bubble has,
// paler. The sky must stay black, and the disc as dark in its dust as before: this is the part
// with the least light to spend. The clouds only sway a little, so that it is always the same.

import * as THREE from 'three';
import { GALAXY_VIEW_TILT } from '../../sceneParams';
import { light, linear, ORDER, SHARED, Workshop, type Part, type Shared } from './part';

/** Half the width of the quad it is drawn on, in units: about 17 kpc. */
const REACH = 10.5;
/** Seconds for the clouds to sway forth and back. */
const SWAY = 300;

const VERTEX = /* glsl */ `
${SHARED}
uniform float uGain;
uniform vec3 uUpright;
varying vec2 vAt;
varying vec3 vUp;
void main() {
  vAt = position.xy * ${REACH.toFixed(1)};
  vUp = (viewMatrix * vec4(uUpright, 0.0)).xyz;
  vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  mv.xy += vAt;
  gl_Position = uGain <= 0.0 ? NOWHERE : projectionMatrix * mv;
}`;
const FRAGMENT = /* glsl */ `
uniform sampler2D uNoise;
uniform vec3 uColor;
uniform float uGain, uFront, uSway, uLit[1];
varying vec2 vAt;
varying vec3 vUp;
void main() {
  float r = length(vAt);
  if (r > ${REACH.toFixed(1)}) discard;
  // Where the disc is behind this place, how far out in it.
  float inDisc = length(vec3(vAt, dot(vAt, vUp.xy) / vUp.z));
  // Turned against each other and bent, or one would see the squares the noise is made of.
  vec2 p = mat2(0.82, 0.57, -0.57, 0.82) * vAt * 0.0154, q = mat2(0.36, -0.93, 0.93, 0.36) * vAt * 0.0254;
  vec2 bend = texture2D(uNoise, q * 0.6 + 0.4).rb - 0.5;
  vec4 far_ = texture2D(uNoise, p + 0.1 * bend + vec2(0.36 + 0.012 * uSway, 0.18)), near_ = texture2D(uNoise, q + 0.12 * bend.yx + vec2(0.74, 0.12 - 0.012 * uSway));
  float clouds = smoothstep(0.3, 0.8, far_.r * 0.6 + near_.b * 0.4);
  // Thinner and thinner outward, and nothing at the edge of the quad.
  float thin = exp(-r * r * 0.026) * (1.0 - smoothstep(0.65, 1.0, r / ${REACH.toFixed(1)}));
  float light = thin * (0.5 + 0.62 * clouds) * mix(0.1, 1.0, smoothstep(4.4, 6.9, inDisc));
  // Its front is brighter while it spreads.
  float front = (r - uFront + 2.5) / 1.8;
  light *= (1.0 - smoothstep(uFront - 4.0, uFront, r)) * (1.0 + 1.4 * exp(-front * front)) * uGain * (1.0 + 1.2 * uLit[0]);
  // So little light would show steps. A little unevenness from point to point hides them.
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  gl_FragColor = vec4(max(vec3(0.0), uColor * light + grain * 0.0007 * smoothstep(0.0, 0.05, light)), 1.0);
}`;

export function createCoronalHalo(shared: Shared): Part {
  const shop = new Workshop('hot-coronal-halo'), uGain = { value: 0 }, uFront = { value: 0 }, uSway = { value: 0 }, lit = { value: [0] };
  const uUpright = { value: new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler(...GALAXY_VIEW_TILT)) };
  const m = light(VERTEX, FRAGMENT, { ...shared, uGain, uFront, uSway, uUpright, uLit: lit, uColor: { value: new THREE.Color(...linear('#aebad6', 0.043)) } });
  shop.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), ORDER.corona);
  const round = { value: 0 };
  return {
    object: shop.group, goesWith: 'sky', round, dispose: shop.dispose, touch: { spots: () => [], lit },
    update({ dt, look, still }) {
      const { now } = look.corona;
      // It spreads outward from the disc, and has more light then than it will keep: so thin a
      // glow is seen only while it changes.
      uGain.value = (still ? now : 1 - (1 - now) ** 3) * (1 + 3.5 * now * (1 - now)) * shared.uOutside.value;
      uFront.value = still ? 2 * REACH : 4 + 1.5 * REACH * now;
      if (!still) round.value = (round.value + dt / SWAY) % 1;
      uSway.value = Math.sin(round.value * 2 * Math.PI);
    },
  };
}
