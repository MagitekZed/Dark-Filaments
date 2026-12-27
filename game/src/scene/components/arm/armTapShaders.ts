// arm/armTapShaders.ts — GLSL for what a tap adds to the T4 arm: the motes it sends, and
// the light a region, the disc and the nucleus answer with (armTouches.ts). While nothing
// is tapped it is all drawn off screen, where it costs no pixels, and not hidden: a hidden
// layer's shader would only be compiled at the first tap, and hold it up.

import { ARM_GLSL, EXTINCTION, REGIONS, RING_SLOTS, SPRITE_GLSL, SWELL_GLSL } from './armShaders';

// ── motes ───────────────────────────────────────────────────────────────────
//
// Each is thrown out from where the tap landed (aFrom, aBurst), then gathered into the arm
// and carried along it, or around the center (aPath, by the kind in aTime.z). It is drawn
// as one streak from where it was uTrail seconds ago to where it is. armMotes.ts fills the
// attributes; nothing but the age (aAge) changes afterwards.
//
//   aPath, into the arm      s where it joins, how far it is then carried along, n, y
//   aPath, round the center  radius it starts and ends at, angle it starts at, radians it
//                            goes round
//   aLook                    color, size
//   aTime                    seconds it lives, a random, its kind (0 into the arm, 1 round
//                            the center, 2 a star that stays where it is), how much of a
//                            newborn star it ends as

export const VS_MOTES = /* glsl */ `
${ARM_GLSL}
attribute vec3 aFrom, aBurst;
attribute vec4 aPath, aLook, aTime;
attribute float aAge;
uniform float uHalfH, uDensity, uTrail, uShare;
varying vec3 vC;
varying vec4 vAt;
varying float vStar;
vec3 wayAt(float age) {
  float q = clamp(age / aTime.x, 0.0, 1.0), gathered = smoothstep(0.0, 0.7, q);
  vec3 loose = aBurst * (1.0 - exp(-5.0 * max(age, 0.0))) * (1.0 - gathered);
  if (aTime.z > 1.5) return aFrom;
  if (aTime.z > 0.5) {
    float r = mix(aPath.x, aPath.y, q * q * (3.0 - 2.0 * q)), a = aPath.z - aPath.w * q * (1.0 + 0.6 * q);
    return vec3(cos(a) * r, aFrom.y * (1.0 - gathered) + 0.22 * r * (aTime.y - 0.5) * sin(a), sin(a) * r) + loose;
  }
  vec3 away = aFrom - armPos(aPath.x, aPath.z, aPath.w);
  // Along the arm it is fast at first, with the wave the tap sends, and sways a little. One
  // that starts far off has to get there before it is carried along.
  float wait = 0.4 * smoothstep(5.0, 18.0, length(away));
  float s = aPath.x + aPath.y * (1.0 - pow(1.0 - max(0.0, q - wait) / (1.0 - wait), 2.2));
  float n = aPath.z + 0.2 * gathered * sin(age * 3.4 + aTime.y * 6.283);
  return armPos(s, n, aPath.w) + away * (1.0 - gathered) + loose;
}
void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  // Its life is over, or no tap has sent it yet and it has none.
  if (aAge >= aTime.x) return;
  float q = aAge / aTime.x;
  float shows = smoothstep(0.0, 0.07, aAge) * (1.0 - smoothstep(aTime.z > 1.5 ? 0.3 : 0.78, 1.0, q));
  if (shows <= 0.0) return;
  // Newborn, it shines blue-white, larger, and twinkles, and leaves its trail behind.
  vStar = aTime.w * smoothstep(0.45, 0.7, q);
  vec3 at = wayAt(aAge), before = wayAt(max(aAge - uTrail * (1.0 - 0.75 * vStar), 0.0));
  // No trail is longer than this, however fast its mote.
  vec3 trail = at - before;
  before = at - trail * min(1.0, 5.0 / max(length(trail), 1e-3));
  vec4 a = projectionMatrix * modelViewMatrix * vec4(before, 1.0), b = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
  if (min(a.w, b.w) < 1.0) return;
  float aspect = projectionMatrix[1][1] / projectionMatrix[0][0];
  vec2 px = vec2(aspect, 1.0) * uHalfH, along = (b.xy / b.w - a.xy / a.w) * px;
  float len = length(along);
  along = len > 0.01 ? along / len : vec2(1.0, 0.0);

  float size = aLook.w * (1.0 + 0.15 * vStar);
  float wanted = size * projectionMatrix[1][1] * uHalfH / max(b.w, 40.0), radius = clamp(wanted, 3.0, 20.0 * uDensity);
  // Slower than three times a second: a swarm of them must not flicker.
  float glint = 1.0 + 0.22 * sin(aAge * (8.0 + 8.0 * aTime.y) + aTime.y * 40.0);
  vC = mix(aLook.rgb, vec3(0.95, 1.25, 1.9), vStar) * shows * uShare * glint * min(1.0, wanted / radius);
  vAt = vec4(mix(-radius, len + radius, position.x), position.y * radius, len, radius);
  vec2 place = a.xy / a.w * px + along * vAt.x + vec2(-along.y, along.x) * vAt.y;
  gl_Position = vec4(place / px, 0.0, 1.0);
}`;

// It covers some of what is behind it, or its color would drown in the light of the arm.
/** @param heart how much light its white heart has, and where that comes from */
export const motesFragment = (heart: string, from: string) => /* glsl */ `
${from}
varying vec3 vC;
varying vec4 vAt;
void main() {
  vec2 head = vec2(vAt.x - vAt.z, vAt.y) / vAt.w;
  float d = dot(head, head);
  float halo = max(0.0, exp(-d * 5.0) - 0.0067), core = exp(-d * 30.0);
  float u = clamp(vAt.x / max(vAt.z, 1.0), 0.0, 1.0), across = vAt.y / (vAt.w * mix(0.12, 0.34, u));
  float streak = vAt.x > 0.0 && vAt.x < vAt.z ? u * u * exp(-across * across) : 0.0;
  float light = max(halo * 0.65, streak);
  gl_FragColor = vec4(vC * light + (0.35 * ${heart} + 0.65 * vC) * core * 1.6, min(0.92, light * 1.5) * min(1.0, dot(vC, vec3(1.0))));
}`;
export const FS_MOTES = motesFragment('uShare', 'uniform float uShare;');

// ── a tapped region ─────────────────────────────────────────────────────────
//
// The front of the gas its new star sets glowing, moving outward: a ragged shell, brightest
// at its rim. One quad per region, dark until it is tapped.

export const VS_SHELL = /* glsl */ `
${ARM_GLSL}
${SPRITE_GLSL}
uniform vec2 uRegion[${REGIONS}];
void main() {
  vec2 region = uRegion[int(aD.y * ${REGIONS}.0 + 0.5)];
  vec4 mv = modelViewMatrix * vec4(armPos(position.x, position.y, position.z), 1.0);
  float px = pixels(aD.x * (0.3 + 0.7 * (1.0 - exp(-region.y / 1.2))), -mv.z);
  float vis = shown(aD.y) * ends(position.x) * smoothstep(uNear.x, uNear.y, -mv.z) * region.x;
  vC = aCol * uGain * vis;
  vR = vec4(cos(aD.z * 6.283), sin(aD.z * 6.283), 0.0, 0.0);
  emit(projectionMatrix * mv, min(px, uMaxPx * uDensity), vis);
}`;
export const FS_SHELL = /* glsl */ `
varying vec3 vC;
varying vec4 vR;
varying vec2 vPC;
uniform sampler2D uNoise;
void main() {
  vec2 c = (vPC - 0.5) * 2.0;
  c = mat2(vR.x, vR.y, -vR.y, vR.x) * c;
  vec4 ragged = texture2D(uNoise, c * 0.2 + vR.xy * 0.5);
  float d = length(c) * (0.75 + 0.75 * ragged.b);
  float rim = smoothstep(0.3, 0.72, d) * (1.0 - smoothstep(0.66, 1.0, d));
  gl_FragColor = vec4(vC * (rim * (0.2 + 1.9 * ragged.g * ragged.g) + 0.12 * max(0.0, 1.0 - d * d)), 1.0);
}`;

// ── light in the disc ───────────────────────────────────────────────────────

const FLAT = /* glsl */ `
uniform sampler2D uNoise;
varying vec2 vX;
// The disc's gas: lumps and threads, and darker where the dust is.
float gas(vec2 x) {
  vec4 a = texture2D(uNoise, x * 0.04 + 0.3), b = texture2D(uNoise, x * 0.13 + 0.6);
  return (0.35 + 1.1 * a.r * a.r) * (0.5 + 0.9 * b.b);
}`;

/** One flat quad per swell. Dimmer when seen from closer than it ever is at rest, which is
 *  only while the camera is still leaving T3: it would fill the picture. */
export const VS_SWELL = /* glsl */ `
attribute vec4 aSwell;
varying vec2 vX;
varying vec4 vSwell;
void main() {
  float depth = -(modelViewMatrix * vec4(aSwell.x, 0.0, aSwell.y, 1.0)).z;
  vSwell = aSwell * vec4(1.0, 1.0, 0.8 * smoothstep(8.0, 40.0, depth), 1.0);
  vX = aSwell.xy + position.xz * (11.0 + 9.0 * min(aSwell.w, 1.6));
  gl_Position = aSwell.z < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * modelViewMatrix * vec4(vX.x, 0.0, vX.y, 1.0);
}`;
export const FS_SWELL = /* glsl */ `
${FLAT}
${SWELL_GLSL}
varying vec4 vSwell;
void main() {
  // The gas thins out toward the rim, and so does what it can light up with.
  float r = length(vX);
  vec3 c = mix(vec3(0.62, 0.36, 0.2), vec3(0.36, 0.4, 0.66), smoothstep(8.0, 46.0, r)) * min(1.0, 1.35 * exp(-r / 55.0));
  gl_FragColor = vec4(c * swellAt(vX, vSwell) * gas(vX), 1.0);
}`;

/** The nucleus's light on its way out through the disc: x how far, y how bright. */
export const VS_RINGS = /* glsl */ `
uniform vec2 uRing[${RING_SLOTS}];
varying vec2 vX;
void main() {
  float light = 0.0;
  for (int i = 0; i < ${RING_SLOTS}; i++) light += uRing[i].y;
  vX = position.xz;
  gl_Position = light > 0.0 ? projectionMatrix * modelViewMatrix * vec4(position, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;
export const FS_RINGS = /* glsl */ `
${FLAT}
uniform vec2 uRing[${RING_SLOTS}];
void main() {
  float r = length(vX), light = 0.0;
  for (int i = 0; i < ${RING_SLOTS}; i++) {
    float d = r - uRing[i].x;
    d /= d > 0.0 ? 0.7 : 1.4 + 0.06 * uRing[i].x;
    light += uRing[i].y * exp(-d * d);
  }
  if (light < 0.002) discard;
  // Dust along the way takes the blue out of it first.
  vec3 c = vec3(0.62, 0.50, 0.38) * exp(-r * 0.012 * ${EXTINCTION});
  gl_FragColor = vec4(c * light * gas(vX), 1.0);
}`;
