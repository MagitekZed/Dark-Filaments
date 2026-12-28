// galaxy/fermiBubbles.ts — Fermi Bubbles: two lobes above and below the middle.
//
// Found in gamma rays in 2010: 8 to 10 kpc high and 3 to each side (Su 2010; Sarkar 2024). Here
// they have the 10. Something at the center raised them some millions of years ago; what it was is
// open. No eye can see them, so they are thin and pale. There is no jet in them.
//
// Each is a cloud and not a thing with a skin: the light of its gas is added up along the line
// of sight. It is densest where it left the center, narrow there, and opens upward in streams.
// Its rim is a little denser on some stretches; at the top it ends nowhere in particular. The one
// below is behind the disc: what comes through is soft, and the disc's dust lies over it.
//
// The gas in it goes on rising, fastest where it is narrow. In truth cool clouds in it have about 330 km/s
// (Di Teodoro 2018), and the hot gas had 1000 or more at the start: at the pace of flow.ts it would be at the top
// in 7 to 20 seconds. That would be a jet. So it is slowed: from the center to the top it takes about a hundred.
// Only the finer clouds go up. Its shape, the large clouds and the streams at its foot stay as they are, or at
// times it would be nearly gone.

import * as THREE from 'three';
import { light, linear, ORDER, SHARED, Workshop, type Part, type Shared } from './part';

/** From the disc to the top, and from the axis to the side at the widest, in units. */
export const LOBE = { high: 6.1, wide: 1.85 } as const;
/** Half the width where it leaves the center. */
const FOOT = 0.2;
/** Where it has opened all the way and starts to close, as a share of the way up. */
const FULL = 0.48;
/** More than 1: it opens slowly at first. */
const FLARE = 1.2;
const open = (t: number): number => FOOT + (LOBE.wide - FOOT) * Math.sin(Math.min(1, t / FULL) * (Math.PI / 2)) ** FLARE;
/** How wide a lobe is, that share of the way up. */
export const lobeRadius = (t: number, top = 1): number => open(t) * Math.sqrt(Math.max(0, 1 - (Math.max(0, t - FULL) / (top - FULL)) ** 2));

/** It thins out beyond its measured size: the body it is drawn on is that much wider and higher. */
const ROOM = { wide: 1.45, high: 1.18 } as const;

const VERTEX = /* glsl */ `
${SHARED}
uniform float uGrown, uGain;
varying vec3 vP, vEye;
void main() {
  // It rises from the center, as the real ones did.
  vP = position;
  vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz / uGrown;
  gl_Position = uGain <= 0.0 ? NOWHERE : projectionMatrix * modelViewMatrix * vec4(position * uGrown, 1.0);
}`;
const FRAGMENT = /* glsl */ `
#define STEPS 12
#define HIGH ${LOBE.high.toFixed(2)}
uniform sampler2D uNoise;
uniform vec3 uColor;
uniform float uGain, uBelow, uLit[2], uFlow;
varying vec3 vP, vEye;
float open(float t) { return ${FOOT.toFixed(2)} + ${(LOBE.wide - FOOT).toFixed(2)} * pow(sin(clamp(t / ${FULL.toFixed(2)}, 0.0, 1.0) * 1.5708), ${FLARE.toFixed(2)}); }
float hill(float x) { return exp(-x * x); }
void main() {
  vec3 look = normalize(vP - vEye);
  float side = sign(vP.y), flat_ = length(look.xz);
  // Where the line of sight passes the axis, how far beside it, and how high.
  vec2 along = look.xz / flat_;
  float back = dot(vP.xz, along), rise = side * look.y / flat_, h0 = side * vP.y - back * rise;
  vec2 beside = vP.xz - along * back;
  // Only as far along it as the lobe is wide there.
  float near = 1.25 * open(h0 / HIGH), far_ = near;
  for (int i = 0; i < 2; i++) {
    near = 1.25 * open((h0 - rise * near) / HIGH);
    far_ = 1.25 * open((h0 + rise * far_) / HIGH);
  }
  float sum = 0.0, dt = (near + far_) / float(STEPS);
  for (int i = 0; i < STEPS; i++) {
    float u = -near + (float(i) + 0.5) * dt, h = h0 + rise * u, t = h / HIGH;
    if (h <= 0.0) continue;
    float wide = open(t);
    vec2 q = (beside + along * u) / wide;
    // Its clouds are drawn out where it is narrow, and open with it.
    vec4 n = texture2D(uNoise, 0.2 * q + side * vec2(0.55, 0.9) + h * (0.02 + 0.012 * h) * vec2(0.5, 0.85));
    float m = length(vec2(length(q), 0.75 * max(0.0, t - ${FULL.toFixed(2)}) / ${(1 - FULL).toFixed(2)})), r = m + (0.15 + 0.18 * t) * (n.b - 0.5);
    float body = (1.0 - smoothstep(0.5 * smoothstep(0.0, 0.45, t), 1.15, r)) * (1.0 - smoothstep(1.0, 1.35, m));
    // Low down its walls are denser than its middle, one more than the other. Higher up two
    // stretches of them can be told from the clouds, a longer and a shorter one.
    float seenLeft = q.x / max(length(q), 0.01), low = exp(-t / 0.17) * smoothstep(-0.04, 0.1, t);
    float wall = 20.0 * hill((r - 0.8) / 0.3) * (0.75 + 0.25 * side * seenLeft) * low;
    if (side > 0.0) wall += 1.0 * hill((t - 0.42) / 0.22) * smoothstep(0.2, 0.9, -seenLeft) * hill((r - 0.86) / 0.24) + 1.2 * hill((t - 0.64) / 0.17) * smoothstep(0.2, 0.9, seenLeft) * hill((r - 0.88) / 0.2);
    sum += (body * (0.08 + 1.3 * smoothstep(0.3, 0.8, n.r)) * (smoothstep(0.0, 0.3, t) * (side > 0.0 ? 1.2 : 0.4) + 2.0 * low) + wall);
  }
  // Finer clouds, which rise: so many squares of the noise in ROUND seconds. And low down streams that fan out.
  float across = dot(beside, vec2(-along.y, along.x)) / open(h0 / HIGH);
  float fine = texture2D(uNoise, vec2(across * 0.34 + 0.2 * side, 0.45) + h0 * (0.05 + 0.02 * h0) * vec2(0.25, 1.0) - fract(uFlow * vec2(8.0, 36.0))).b;
  float fan = texture2D(uNoise, vec2(across * 0.3 + 0.37 * side + 0.012 * h0, h0 * 0.04 + 0.77)).r;
  sum *= 0.6 + 0.9 * fine + 1.8 * (smoothstep(0.3, 0.7, fan) - 0.35) * exp(-3.0 * max(0.0, h0 / HIGH));
  // The one behind the disc is thinner, but not on its way: most of it lies under brighter things,
  // and one should see two of them leave.
  gl_FragColor = vec4(uColor * sum * dt * uGain * (side > 0.0 ? 1.0 + 1.4 * uLit[0] : uBelow + 1.0 * uLit[1]), 1.0);
}`;

/** Of the light of the upper one, what the lower one keeps. */
const BELOW = 0.65;

export function createFermiBubbles(shared: Shared): Part {
  const shop = new Workshop('fermi-bubbles'), uGrown = { value: 1 }, uGain = { value: 0 }, uBelow = { value: BELOW }, lit = { value: [0, 0] };
  const outline = Array.from({ length: 25 }, (_, i) => {
    const t = ROOM.high * (i / 24) ** 1.2;
    return new THREE.Vector2(ROOM.wide * lobeRadius(t, ROOM.high), t * LOBE.high);
  });
  const above = new THREE.LatheGeometry(outline, 24), below = above.clone().rotateX(Math.PI);
  const m = light(VERTEX, FRAGMENT, { ...shared, uGrown, uGain, uBelow, uLit: lit, uColor: { value: new THREE.Color(...linear('#cabfe4', 0.0069)) } }, THREE.FrontSide);
  shop.add(new THREE.Mesh(below, m), ORDER.lobeBelow);
  shop.add(new THREE.Mesh(above, m), ORDER.lobeAbove);
  const spots = [1, -1].flatMap((side, light) => [0.3, 0.55, 0.8].map((t) => ({ at: new THREE.Vector3(0, side * t * LOBE.high, 0), reach: lobeRadius(t), light })));
  return {
    object: shop.group, goesWith: 'axis', dispose: shop.dispose, touch: { spots: () => spots, lit },
    update({ look, still }) {
      const { now } = look.bubbles, ease = 1 - (1 - now) ** 3;
      uGrown.value = still ? 1 : 0.12 + 0.88 * ease;
      // On its way it has more light than it will keep, or nobody would see it leave.
      uBelow.value = BELOW + 5.5 * now * (1 - now);
      uGain.value = (still ? now : Math.min(1, now * 4)) * (1 + 6 * now * (1 - now)) * shared.uOutside.value;
    },
  };
}
