// galaxy/coronalHalo.ts — Hot Coronal Halo: gas of about a million degrees, far around the disc.
//
// It reaches a hundred kiloparsecs out and more, holds most of the gas around the galaxy, and
// shines only in soft X-rays, unevenly (eROSITA: Locatelli 2024, Zheng 2024). No eye can
// see it. One wide and very thin glow, in the blue that the hot gas of T2's Local Bubble has,
// paler. The sky must stay black: this is the part with the least light to spend.

import * as THREE from 'three';
import { light, linear, ORDER, SHARED, Workshop, type Part, type Shared } from './part';

/** Half the width of the quad it is drawn on, in units: about 21 kpc. */
const REACH = 13;

const VERTEX = /* glsl */ `
${SHARED}
uniform float uGain;
varying vec2 vAt;
void main() {
  vAt = position.xy;
  vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  mv.xy += position.xy * ${REACH.toFixed(1)};
  gl_Position = uGain <= 0.0 ? NOWHERE : projectionMatrix * mv;
}`;
const FRAGMENT = /* glsl */ `
uniform sampler2D uNoise;
uniform vec3 uColor;
uniform float uGain, uFront, uDrift, uLit[1];
varying vec2 vAt;
void main() {
  float r = length(vAt);
  if (r > 1.0) discard;
  // Turned against each other and bent, or one would see the squares the noise is made of.
  vec2 p = mat2(0.82, 0.57, -0.57, 0.82) * vAt * 0.2, q = mat2(0.36, -0.93, 0.93, 0.36) * vAt * 0.33;
  vec2 bend = texture2D(uNoise, q * 0.6 + 0.4).rb - 0.5;
  vec4 far_ = texture2D(uNoise, p + 0.1 * bend + vec2(0.13 + uDrift, 0.71)), near_ = texture2D(uNoise, q + 0.12 * bend.yx + vec2(0.52, 0.18 - uDrift));
  float clouds = smoothstep(0.35, 0.85, far_.r * 0.6 + near_.b * 0.4);
  // Flattened like the disc, thinner and thinner outward, and nothing at the edge of the quad.
  float out_ = length(vAt * vec2(0.8, 1.1));
  float thin = exp(-out_ * out_ * 5.0) * (1.0 - smoothstep(0.7, 1.0, r));
  float light = thin * (0.15 + 1.5 * clouds * clouds) * (1.0 - smoothstep(uFront - 0.35, uFront, r)) * uGain * (1.0 + 1.2 * uLit[0]);
  // So little light would show steps. A little unevenness from point to point hides them.
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  gl_FragColor = vec4(max(vec3(0.0), uColor * light + grain * 0.0007 * smoothstep(0.0, 0.05, light)), 1.0);
}`;

export function createCoronalHalo(shared: Shared): Part {
  const shop = new Workshop('hot-coronal-halo'), uGain = { value: 0 }, uFront = { value: 2 }, uDrift = { value: 0 }, lit = { value: [0] };
  const m = light(VERTEX, FRAGMENT, { ...shared, uGain, uFront, uDrift, uLit: lit, uColor: { value: new THREE.Color(...linear('#aebad6', 0.1)) } });
  shop.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), ORDER.corona);
  return {
    object: shop.group, goesWith: 'sky', dispose: shop.dispose, touch: { spots: () => [], lit },
    update({ dt, look, still }) {
      const { now } = look.corona;
      uGain.value = now * now * (3 - 2 * now) * shared.uOutside.value;
      // It spreads outward from the disc.
      uFront.value = still ? 2 : 0.3 + 1.2 * now;
      if (!still) uDrift.value = (uDrift.value + dt / 2400) % 1;
    },
  };
}
