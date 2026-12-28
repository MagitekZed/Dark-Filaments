// localGroup/discShaders.ts — GLSL for any galaxy with a disc, made the way T5's is: one lit quad, the
// same quad again as dust, the middle as soft 3D blobs, and points for the grain. What T5 has by hand
// (two arms that meet a bar) is here a handful of numbers (DiscSpec), so that one shader draws them all.

import { EXTINCTION, SPIRAL_NOISE } from '../arm/armShaders';
import * as G from '../galaxy/galaxyShaders';
import { STEADY } from '../steady';
import { EDGE } from './discPoints';
import { TAP_DISC } from './tapLight';
import { GONE_ROUND } from './turning';
import { VEIL } from './veil';

/** Soft balls of light its middle is made of, at most. */
export const BLOBS = 6;

/** How far a place is opened: from the middle outward, or with less movement all of it at once. */
const OPENED = /* glsl */ `
uniform float uOpen, uStill;
float opened(float r) { return smoothstep(0.0, 1.0, clamp(mix(uOpen * 1.7 - r * 0.7, uOpen, uStill), 0.0, 1.0)); }`;

// ── the light of the disc ───────────────────────────────────────────────────

export const FS_LIGHT = /* glsl */ `
#define EDGE ${EDGE.toFixed(1)}
// Young light takes the place of the old warm light under it, or gold and blue would add up to violet.
#define WHOLE(c, y) (mix(c, (c) * vec3(0.55, 0.8, 1.0), min(1.0, (y) * 0.9)) + uYoung * (y) * 0.85)
varying vec2 vX;
uniform sampler2D uNoise;
uniform vec4 uDisc, uArm, uArmTo, uFloc, uRing[3];
uniform vec3 uInner, uOuter, uYoung;
uniform vec2 uSplit, uShift, uLop;
uniform float uGain, uLoose, uCalm, uStreaks, uYield, uYieldTo, uKeep;
${OPENED}
${SPIRAL_NOISE}
${TAP_DISC}
void main() {
  float r = length(vX) / EDGE;
  if (r > 1.12) discard;
  float a = atan(vX.y, vX.x), L = log(max(r, 0.004));
  vec4 cloud = texture2D(uNoise, vX * 0.21 + uShift), small = texture2D(uNoise, vX * 0.72 + uShift.yx);
  vec4 streak = spiralNoise(L, a, uFloc.y, uFloc.z, 1.1, uShift), fine = spiralNoise(L, a, uFloc.y * 0.92, uFloc.z * 2.0 + 1.0, 3.4, uShift + 0.3);
  streak = mix(streak, texture2D(uNoise, vX * 0.33 + uShift + 0.17), uLoose);
  fine = mix(fine, texture2D(uNoise, vX * 1.15 + uShift + 0.41), uLoose);

  // How bright the disc is there. Its rim is frayed.
  float rr = r * (1.0 - uLop.x * cos(a - uLop.y));
  rr += uDisc.y * (1.0 - cloud.b - streak.b) * smoothstep(0.15, 0.8, r);
  float disc = exp(-max(rr, 0.0) / uDisc.x) * (1.0 - smoothstep(0.5, 0.97, rr + 0.07 * (small.r - 0.5))) * (1.0 - smoothstep(0.85, 1.1, r));
  float still = smoothstep(uCalm, uCalm + 0.2, r);
  float mottle = 1.0 + 0.35 * (cloud.r - 0.5) * mix(0.35, 1.0, still) + still * uStreaks * (1.0 - 0.75 * smoothstep(0.55, 0.85, r)) * (0.7 * (streak.r - 0.5) + 0.45 * (fine.b - 0.5));
  vec3 tint = mix(uInner, uOuter, smoothstep(uSplit.x, uSplit.y, r));
  // c: the old light. y: the young.
  vec3 c = tint * mottle * uDisc.z;

  // The arms.
  float grain = small.r * 0.5 + fine.r * 0.5, reach = smoothstep(uArmTo.x, uArmTo.x + 0.12, r) * (1.0 - smoothstep(uArmTo.y - 0.3, uArmTo.y, r));
  float ph = uArm.x * (a - uArm.y * L - uArm.z) + uArmTo.w * ((cloud.r - 0.5) * 2.6 + 0.6 * sin(L * 5.0 + uShift.x * 40.0));
  float old = exp(uArm.w * 0.3 * (cos(ph + 0.1) - 1.0)), young = exp(uArm.w * (cos(ph + 0.35 + (small.b - 0.5) * 0.9) - 1.0));
  c += mix(tint, vec3(0.75), 0.4) * old * reach * uArmTo.z * 0.45;
  float y = young * reach * uArmTo.z * (0.25 + 1.7 * smoothstep(0.32, 0.88, grain));

  // The rings.
  for (int i = 0; i < 3; i++) {
    float q = (r - uRing[i].x - 0.018 * sin(a + 2.0) - 0.03 * (streak.b - 0.5)) / uRing[i].y;
    float lumps = mix(0.12 + 2.0 * smoothstep(0.36, 0.85, streak.r * 0.45 + small.r * 0.55), 1.0, uRing[i].w);
    y += exp(-q * q * (q > 0.0 ? 0.7 : 1.5)) * lumps * uRing[i].z;
    c += tint * exp(-0.4 * q * q) * uRing[i].z * 0.25;
  }

  // Patches of young stars everywhere.
  y += uFloc.x * smoothstep(0.50, 0.86, streak.b * 0.4 + fine.r * 0.3 + small.r * 0.3) * smoothstep(uFloc.w, uFloc.w + 0.2, r) * (1.0 - smoothstep(0.75, 1.0, r)) * 1.6;

  // A tap. The young light answers most: it is torn and small, so a front is seen in it without
  // lighting everything. The smooth light answers a little, in its own color.
  vec3 shine = vec3(1.0);
  float young1 = 1.0, pale = 1.0;
  if (uTapOn > 0.0) {
    float front = tapFront(vX, tapBent(vX, uArm.y) + 1.7 * (streak.b - 0.5) + 1.5 * (cloud.b - 0.5) + 0.8 * (small.b - 0.5));
    vec4 place = tapPlaces(vX, uArm.y);
    shine = max(vec3(0.0), 1.0 + tapOwn(tint) * (uTapHow.x * front + 0.35 * uTapAll + 0.8 * place.x + 0.5 * place.y));
    pale += 0.7 * front + 0.8 * uTapAll + 1.3 * min(1.0, place.x + place.y);
    young1 = max(0.0, 1.0 + uTapHow.y * front + 0.8 * uTapAll + 0.8 * place.x + 1.5 * place.y);
  }
  vec3 rest = WHOLE(c, y);
  c = uTapOn > 0.0 ? WHOLE(c * shine, y * young1) : rest;

  // Not opened yet: the same galaxy as a short exposure shows it, pale and without its pink light.
  float early = dot(rest, vec3(0.3, 0.5, 0.2));
  c = mix(vec3(0.58, 0.76, 1.06) * early * 0.4 * pale, c, opened(r));
  c *= disc;
  // Its brightest places keep their color instead of running to white. As at rest: what a tap adds is
  // seen whole.
  c /= 1.0 + uKeep * max(0.0, disc * dot(rest, vec3(0.4, 0.45, 0.15)) - 0.16);
  // Under a bulge the disc gives way to it, after the line above and not before: that one would even
  // it out again, and the middle would be a flat plate instead of a light that comes from inside.
  c *= 1.0 - uYield * exp(-r * r * uYieldTo);
  gl_FragColor = vec4(c * uGain, 1.0);
}`;

export const FS_DUST = /* glsl */ `
#define EDGE ${EDGE.toFixed(1)}
varying vec2 vX;
uniform sampler2D uNoise;
uniform vec4 uArm, uArmTo, uFloc, uRing[3];
uniform vec3 uDust;
uniform vec2 uShift;
uniform float uLoose, uCalm;
${OPENED}
${SPIRAL_NOISE}
${TAP_DISC}
void main() {
  float r = length(vX) / EDGE;
  if (r > 1.0) discard;
  float a = atan(vX.y, vX.x), L = log(max(r, 0.004));
  vec4 cloud = texture2D(uNoise, vX * 0.21 + uShift), small = texture2D(uNoise, vX * 0.72 + uShift.yx), grain = texture2D(uNoise, vX * 1.9 + uShift);
  vec4 swirl = spiralNoise(L + (cloud.b - 0.5) * 0.1, a, uFloc.y, uFloc.z + 1.0, 1.0, uShift + 0.6), thread = spiralNoise(L + (cloud.r - 0.5) * 0.14, a, uFloc.y * 0.85, uFloc.z * 2.0, 2.6, uShift + 0.11);
  swirl = mix(swirl, texture2D(uNoise, vX * 0.4 + uShift + 0.6), uLoose);
  thread = mix(thread, texture2D(uNoise, vX * 0.9 + uShift + 0.11), uLoose);
  // Lanes along the inner side of the arms, and of the rings.
  float reach = smoothstep(uArmTo.x, uArmTo.x + 0.1, r) * (1.0 - smoothstep(uArmTo.y - 0.35, uArmTo.y, r));
  float ph = uArm.x * (a - uArm.y * L - uArm.z) + uArmTo.w * ((cloud.r - 0.5) * 2.6 + 0.6 * sin(L * 5.0 + uShift.x * 40.0));
  float lane = exp(uArm.w * 2.6 * (cos(ph - 0.55 + (small.b - 0.5) * 0.8) - 1.0)) * (0.25 + 1.2 * small.g) * smoothstep(0.15, 0.6, swirl.r + 0.2);
  float tau = lane * reach * uDust.x * 1.7;
  for (int i = 0; i < 3; i++) {
    float q = (r - uRing[i].x + 0.55 * uRing[i].y - 0.018 * sin(a + 2.0) - 0.03 * (small.b - 0.5)) / (uRing[i].y * 0.55);
    tau += exp(-q * q) * min(1.0, uRing[i].z) * uDust.y * (0.2 + 1.3 * smoothstep(0.3, 0.8, swirl.g * 0.6 + small.g * 0.4));
  }
  // A web of threads all over.
  float web = smoothstep(0.55, 1.0, swirl.g) * (0.35 + 0.9 * cloud.r) + smoothstep(0.5, 1.05, thread.a) * smoothstep(0.35, 0.8, swirl.r) * 0.7;
  tau += web * uDust.z * mix(0.45, 1.0, smoothstep(0.18, 0.36, r)) * smoothstep(0.05, 0.2, r) * smoothstep(uCalm * 0.7, uCalm + 0.26, r) * (1.0 - smoothstep(0.55, 0.95, r));
  tau *= 0.55 + 0.9 * grain.g;
  // Touched dust gets darker, and the stars beside it light.
  if (uTapOn > 0.0) tau *= 1.0 + 1.2 * tapPlaces(vX, uArm.y).w;
  gl_FragColor = vec4(1.0 - exp(-tau * max(0.5, opened(r)) * ${EXTINCTION}), 1.0);
}`;

/** What stands behind the disc is dimmed by it. */
export const FS_VEIL = /* glsl */ `
varying vec2 vX;
uniform float uVeil;
void main() { gl_FragColor = vec4(vec3(uVeil * (1.0 - smoothstep(${VEIL.from.toFixed(2)}, ${VEIL.to.toFixed(2)}, length(vX) / ${EDGE.toFixed(1)}))), 1.0); }`;

// ── seen from its edge ──────────────────────────────────────────────────────
//
// Then a disc is a thin line of light, with its dust as a torn dark thread along the middle. The flat
// quad above has no thickness and would be gone. These two stand upright in the disc and turn with the
// eye. They are there only while the disc is nearly closed.

export const VS_UPRIGHT = /* glsl */ `
varying vec2 vAt;
void main() {
  vec3 eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz, side = normalize(vec3(eye.z, 0.0, -eye.x));
  vAt = position.xy * 2.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(side * vAt.x * ${(EDGE * 0.86).toFixed(2)} + vec3(0.0, vAt.y * 0.5, 0.0), 1.0);
}`;
export const FS_LINE = /* glsl */ `
varying vec2 vAt;
uniform sampler2D uNoise;
uniform vec3 uInner, uYoung;
uniform float uGain, uClosed;
void main() {
  float x = abs(vAt.x);
  vec4 n = texture2D(uNoise, vec2(vAt.x * 2.6 + 0.1, vAt.y * 0.12)), m = texture2D(uNoise, vec2(vAt.x * 9.0, vAt.y * 0.5));
  float high = 0.17 * (1.0 + 0.5 * (n.g - 0.5)) * (1.0 - 0.35 * x), y = vAt.y / high;
  // Brighter where the eye looks along the ring.
  float ring = (x - 0.5) / 0.13;
  float light = (0.62 * exp(-x * 1.7) + 0.20 * exp(-ring * ring)) * (1.0 - smoothstep(0.7, 1.0, x + 0.12 * (n.r - 0.5))) * (0.65 + 0.7 * m.r);
  vec3 c = mix(uInner * vec3(1.0, 0.95, 0.9), mix(uYoung, vec3(1.0), 0.35), smoothstep(0.16, 0.48, x + 0.1 * (n.b - 0.5)));
  gl_FragColor = vec4(c * light * (0.7 * exp(-y * y) + 0.3 * exp(-1.4 * abs(y))) * (1.0 - smoothstep(0.75, 1.0, abs(vAt.y))) * uClosed * uGain, 1.0);
}`;
export const FS_THREAD = /* glsl */ `
varying vec2 vAt;
uniform sampler2D uNoise;
uniform float uClosed;
void main() {
  vec4 n = texture2D(uNoise, vec2(vAt.x * 1.9, vAt.y * 0.16)), m = texture2D(uNoise, vec2(vAt.x * 1.7 + 0.3, vAt.y * 0.3));
  float y = vAt.y + (n.r - 0.5) * 0.16 + (m.b - 0.5) * 0.09, thick = 0.062 * (0.6 + 0.9 * n.b) * (1.0 - 0.45 * abs(vAt.x));
  float tau = exp(-y * y / (thick * thick)) * (0.3 + 1.0 * smoothstep(0.2, 0.8, m.r)) * (1.0 - smoothstep(0.6, 0.95, abs(vAt.x))) * uClosed;
  gl_FragColor = vec4(1.0 - exp(-tau * ${EXTINCTION}), 1.0);
}`;

// ── the middle ──────────────────────────────────────────────────────────────

export const VS_CORE = /* glsl */ `
varying vec3 vFrom, vP;
void main() {
  vP = position;
  vFrom = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
/** The blobs added up along each line of sight: SIDE 0 what lies behind the disc, 1 what lies before it. */
export const FS_CORE = /* glsl */ `
varying vec3 vFrom, vP;
uniform vec3 uSize[${BLOBS}], uCol[${BLOBS}];
uniform vec2 uTurn[${BLOBS}];
uniform int uBlobs;
uniform float uGain, uMost, uOpen;
uniform vec4 uTapHow;
float upTo(float x) { return 1.0 / (1.0 + exp(clamp(-x * (1.5976 + 0.07056 * x * x), -40.0, 40.0))); }
vec3 turned(vec3 p, vec2 t) { return vec3(t.x * p.x + t.y * p.z, p.y, t.x * p.z - t.y * p.x); }
void main() {
  vec3 dir = normalize(vP - vFrom);
  float cut = -vFrom.y / (abs(dir.y) < 1e-4 ? 1e-4 : dir.y);
  if (cut < 0.0) cut = 1e4;
  vec3 c = vec3(0.0);
  for (int i = 0; i < uBlobs; i++) {
    vec3 p = turned(vFrom, uTurn[i]) / uSize[i], d = turned(dir, uTurn[i]) / uSize[i];
    float dd = dot(d, d), pd = dot(p, d), nearest = -pd / dd;
    float light = exp(-0.5 * max(0.0, dot(p, p) - pd * pd / dd)) / (sqrt(dd) * uSize[i].y);
    float before = upTo((cut - nearest) * sqrt(dd));
    #if SIDE == 0
    c += uCol[i] * light * (1.0 - before);
    #else
    c += uCol[i] * light * before;
    #endif
  }
  c = mix(vec3(0.95, 0.95, 1.0) * dot(c, vec3(0.3, 0.5, 0.2)) * 0.32, c, uOpen);
  c /= 1.0 + dot(c, vec3(0.45, 0.45, 0.1)) / uMost;
  // Touched, the middle shines and stays gold.
  c *= 1.0 + uTapHow.w * vec3(0.36, 0.25, 0.05);
  gl_FragColor = vec4(c * uGain, 1.0);
}`;

/** Points that go round with the arms or, if they are old stars, their own way. They shine more where a front
 *  of light passes, and where they are touched. */
export const VS_DOT = G.VS_POINT.replace('void main() { put(position, uGain); }', /* glsl */ `${TAP_DISC}
${GONE_ROUND}
${STEADY}
uniform float uCot;
void main() {
  vec3 at = goneRound(position);
  put(at, uGain);
  steady();
  if (uTapOn <= 0.0) return;
  vec4 place = tapPlaces(at.xz, uCot);
  float pink = step(vC.g, 0.45 * vC.r);
  vC *= max(0.0, 1.0 + uTapHow.z * (tapFront(at.xz, tapBent(at.xz, uCot) + 0.9 * sin(at.x * 2.3 + 1.7 * sin(at.z * 1.9)))) + 0.8 * uTapAll + 1.1 * place.x + 2.4 * place.y * (1.0 - 0.6 * pink) + 4.0 * place.z * pink);
  gl_PointSize *= 1.0 + 0.4 * min(1.0, place.y + 1.5 * place.z * pink);
}`);
