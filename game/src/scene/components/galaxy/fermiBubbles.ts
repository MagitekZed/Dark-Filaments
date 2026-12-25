// galaxy/fermiBubbles.ts — Fermi Bubbles: two lobes above and below the middle.
//
// Found in gamma rays in 2010: about 10 kpc high and 3 to each side, evenly bright all over,
// with a sharp edge (Su 2010; Sarkar 2024). An outburst at the center blew them some millions of
// years ago. No eye can see them, so they are thin and pale. There is no jet in them.
//
// Each is a hollow shape around the disc's axis, narrow where it begins. The one below is behind
// the disc, all but its far end: what comes through is soft, and the disc's dust lies over it.

import * as THREE from 'three';
import { light, linear, ORDER, SHARED, Workshop, type Part, type Shared } from './part';

/** From the disc to the top, and from the axis to the side at the widest, in units. */
export const LOBE = { high: 6.1, wide: 1.8 } as const;
/** How wide a lobe is, that share of the way up. */
export const lobeRadius = (t: number): number => LOBE.wide * 1.52 * t ** 0.66 * Math.sqrt(Math.max(0, 1 - t ** 3.4));

const VERTEX = /* glsl */ `
${SHARED}
uniform float uGrown, uGain;
varying vec3 vP, vN, vEye;
void main() {
  // It rises from the center, as the real ones did.
  float a = atan(position.z, position.x), h = abs(position.y);
  vP = position * uGrown;
  // Not a figure from a lathe.
  vP.xz *= 1.0 + 0.07 * sin(2.0 * a + 0.5 * h) + 0.04 * sin(3.0 * a - 1.1 * h + 1.0);
  vN = normal;
  vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  gl_Position = uGain <= 0.0 ? NOWHERE : projectionMatrix * modelViewMatrix * vec4(vP, 1.0);
}`;
const FRAGMENT = /* glsl */ `
uniform sampler2D uNoise;
uniform vec3 uColor;
uniform float uGain, uLit[2];
varying vec3 vP, vN, vEye;
void main() {
  vec3 look = normalize(vP - vEye);
  float facing = clamp(abs(dot(normalize(vN), look)), 0.0, 1.0), h = abs(vP.y);
  // Its rim is clear on some stretches and gone on others: never one closed line.
  vec4 broken = texture2D(uNoise, vP.xz * 0.05 + vP.y * vec2(0.045, -0.03) + 0.37);
  float clear = smoothstep(0.42, 0.7, broken.r) * smoothstep(1.2, 3.6, h);
  float edge = smoothstep(0.0, mix(0.9, 0.2, clear), facing), rim = pow(1.0 - facing, 2.6) * clear;
  // Clouds, and long faint threads that run up along it.
  vec4 cloud = texture2D(uNoise, vP.xz * 0.07 + vP.y * vec2(0.05, -0.03));
  float thread = texture2D(uNoise, vec2(atan(vP.z, vP.x) * 0.63662, h * 0.05 + 0.1 * cloud.r)).g * smoothstep(0.4, 1.4, length(vP.xz));
  float mottle = 0.25 + 1.5 * cloud.r * cloud.r + 0.9 * thread * thread;
  // The one below shines through the disc. With only its own light nobody would see it there.
  float r = length(vP.xz - look.xz * (vP.y / look.y)), before = vP.y < 0.0 ? 1.0 - smoothstep(5.6, 7.6, r) : 0.0;
  float low = smoothstep(0.0, 1.1, h);
  float light = edge * low * mottle * (0.24 + 0.9 * rim) * mix(1.0, 2.2, before) * (1.0 + 1.4 * (vP.y > 0.0 ? uLit[0] : uLit[1]));
  gl_FragColor = vec4(uColor * light * uGain, 1.0);
}`;

export function createFermiBubbles(shared: Shared): Part {
  const shop = new Workshop('fermi-bubbles'), uGrown = { value: 1 }, uGain = { value: 0 }, lit = { value: [0, 0] };
  const outline = Array.from({ length: 41 }, (_, i) => new THREE.Vector2(lobeRadius(i / 40), (i / 40) * LOBE.high));
  const above = new THREE.LatheGeometry(outline, 56), below = above.clone().rotateX(Math.PI);
  const m = light(VERTEX, FRAGMENT, { ...shared, uGrown, uGain, uLit: lit, uColor: { value: new THREE.Color(...linear('#d2c4dc', 0.08)) } }, THREE.FrontSide);
  shop.add(new THREE.Mesh(below, m), ORDER.lobeBelow);
  shop.add(new THREE.Mesh(above, m), ORDER.lobeAbove);
  const spots = [1, -1].flatMap((side, light) => [0.3, 0.55, 0.8].map((t) => ({ at: new THREE.Vector3(0, side * t * LOBE.high, 0), reach: lobeRadius(t), light })));
  return {
    object: shop.group, goesWith: 'axis', dispose: shop.dispose, touch: { spots: () => spots, lit },
    update({ look, still }) {
      const { now } = look.bubbles, ease = 1 - (1 - now) ** 3;
      uGrown.value = still ? 1 : 0.12 + 0.88 * ease;
      uGain.value = now * shared.uOutside.value * (still ? 1 : Math.min(1, now * 4));
    },
  };
}
