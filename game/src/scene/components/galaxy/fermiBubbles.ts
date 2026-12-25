// galaxy/fermiBubbles.ts — Fermi Bubbles: two lobes above and below the middle.
//
// Found in gamma rays in 2010: 8 to 10 kpc high, evenly bright all over, with a sharp edge
// (Su 2010; Sarkar 2024). An outburst at the center blew them some millions of years ago. No
// eye can see them, so they are thin and pale. There is no jet in them.
//
// Each is a hollow shape around the disc's axis. The one below is seen through the disc.

import * as THREE from 'three';
import { DISC } from './galaxyMath';
import { light, linear, ORDER, SHARED, Workshop, type Part, type Shared } from './part';

/** From the disc to the top, and from the axis to the side at the widest, in units. */
export const LOBE = { high: 5.6, wide: 1.7 } as const;
/** How wide a lobe is, that share of the way up. */
export const lobeRadius = (t: number): number => LOBE.wide * 1.45 * t ** 0.55 * Math.sqrt(Math.max(0, 1 - t ** 3.4));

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
  float facing = clamp(abs(dot(normalize(vN), look)), 0.0, 1.0);
  float edge = smoothstep(0.0, 0.26, facing);
  float rim = pow(1.0 - facing, 2.6);
  vec4 cloud = texture2D(uNoise, vP.xz * 0.09 + vP.y * vec2(0.07, -0.04));
  float mottle = 0.45 + 1.1 * cloud.r * (0.6 + 0.6 * cloud.b);
  // Where the disc stands before it, less of it comes through.
  float r = length(vP.xz - look.xz * (vP.y / look.y)), through = 1.0;
  if (vP.y < 0.0) through = 1.0 - 0.9 * exp(-min(r, ${DISC.edge.toFixed(2)}) / ${DISC.fade.toFixed(2)}) * (1.0 - smoothstep(5.0, 7.0, r));
  float low = smoothstep(0.3, 2.6, abs(vP.y));
  float light = edge * low * mottle * through * (0.24 + 0.85 * rim) * (1.0 + 1.4 * (vP.y > 0.0 ? uLit[0] : uLit[1]));
  gl_FragColor = vec4(uColor * light * uGain, 1.0);
}`;

export function createFermiBubbles(shared: Shared): Part {
  const shop = new Workshop('fermi-bubbles'), uGrown = { value: 1 }, uGain = { value: 0 }, lit = { value: [0, 0] };
  const outline = Array.from({ length: 41 }, (_, i) => new THREE.Vector2(lobeRadius(i / 40), (i / 40) * LOBE.high));
  const above = new THREE.LatheGeometry(outline, 56), below = above.clone().rotateX(Math.PI);
  const m = light(VERTEX, FRAGMENT, { ...shared, uGrown, uGain, uLit: lit, uColor: { value: new THREE.Color(...linear('#d2c4dc', 0.075)) } }, THREE.FrontSide);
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
