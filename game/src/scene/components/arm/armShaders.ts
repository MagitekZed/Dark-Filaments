// arm/armShaders.ts — GLSL for the T4 arm.
//
// Conventions shared by every sprite layer:
//   position  arm coordinates (s, n, y), or world xyz for things off the arm
//   aCol      linear color times brightness
//   aD        size (world units), rank 0..1, and two spare randoms
//
// - A sprite is lit when its rank is under uReveal, so owning more only raises a
//   number. Anything dark (not revealed, not owned, faded out) is moved off screen
//   and costs no pixels.
// - uMinPx is in device pixels. uMaxPx is in CSS pixels, so a dense phone shows
//   the same picture as a desktop rather than one with its large sprites clipped.
// - No star is ever drawn under 2 device px: smaller ones hold 2 px and dim
//   instead, which keeps the field from shimmering as the camera sways.
// - Layers whose sprites can pass 40 px are instanced quads (define QUAD), not GL
//   points: some phones drop a large point as soon as its center leaves the
//   screen, which would show as nebulae blinking out at the edges.

import { ARM } from './armMath';
import { CREST_SLOTS, RIPPLE_SLOTS } from './armWaves';
import { GLOW_FADE, GLOW_FALLOFF } from '../../feedback/tapGlows';

const f = (x: number) => x.toFixed(6);

export const CLOUD_SLOTS = 5;
// As many as a dozen taps a second keep in flight.
export const TAP_SLOTS = 20;
/** Across the glow under the finger, in units. */
export const TAP_GLOW = 9;
/** How many answers of each kind can go on at once (armTouches.ts). */
export const PINCH_SLOTS = 6;
export const SWELL_SLOTS = 8;
export const RING_SLOTS = 4;
export const REGIONS = 40;

// Interstellar dust removes blue before red, so thin edges turn brown and only
// the thick middle goes black.
export const EXTINCTION = 'vec3(0.62, 0.86, 1.12)';

/** Of what a density wave draws the arm together, how much a tap's ripple does. The arm
 *  shines as it goes by, and keeps its shape. */
const TAP_SQUEEZE = 0.3;

// armPos mirrors armPoint() in armMath.ts. waveAt is whatever is passing through: the
// ripples of taps and landing gas, and the crests of the density wave. uLag is how far
// behind a crest this layer answers, uBehind how long it takes to settle, uAnswer how
// strongly the whole arm answers.
export const ARM_GLSL = /* glsl */ `
uniform float uTight, uLag, uBehind, uAnswer;
uniform vec4 uRipple[${RIPPLE_SLOTS}];
uniform vec2 uCrest[${CREST_SLOTS}];
float radiusAt(float s) { return max(${f(ARM.r0)} - s * ${f(Math.sin(ARM.pitch))}, 2.0); }
vec3 armPos(float s, float n, float y) {
  const float sp = ${f(Math.sin(ARM.pitch))}, cp = ${f(Math.cos(ARM.pitch))};
  float r = radiusAt(s);
  float phi = ${f(ARM.phi0)} - log(${f(ARM.r0)} / r) * cp / sp;
  float hw = ${f(ARM.sigma)} * r * uTight;
  vec2 er = vec2(cos(phi), sin(phi));
  vec2 across = er * cp - vec2(-er.y, er.x) * sp;
  n += 0.38 * sin(s * 0.085 + 1.3) + 0.22 * sin(s * 0.21 + 2.2);
  vec2 p = er * r + across * n * hw;
  return vec3(p.x, y * hw, p.y);
}
float ripplesAt(float s) {
  float w = 0.0;
  for (int i = 0; i < ${RIPPLE_SLOTS}; i++) {
    float d = (abs(s - uRipple[i].x) - uRipple[i].y) / uRipple[i].z;
    w += uRipple[i].w * exp(-d * d);
  }
  return w * uAnswer;
}
float crestsAt(float s) {
  float w = 0.0;
  for (int i = 0; i < ${CREST_SLOTS}; i++) {
    float d = s - uCrest[i].x + uLag;
    d /= d > 0.0 ? 5.0 : uBehind;
    w += uCrest[i].y * exp(-d * d);
  }
  return w * uAnswer;
}
float waveAt(float s) { return ripplesAt(s) + crestsAt(s); }
float ends(float s) {
  return smoothstep(${f(ARM.sOuter)}, ${f(ARM.sOuter + 9)}, s) * (1.0 - smoothstep(${f(ARM.sFade)}, ${f(ARM.sInner)}, s));
}
`;

export const SPRITE_GLSL = /* glsl */ `
attribute vec3 aCol;
attribute vec4 aD;
varying vec3 vC;
varying vec4 vR;
uniform float uHalfH, uDensity, uReveal, uGain, uMinPx, uMaxPx;
uniform vec2 uNear;
#ifdef QUAD
attribute vec2 corner;
varying vec2 vPC;
#endif
float shown(float rank) { return 1.0 - smoothstep(uReveal - 0.06, uReveal, rank); }
// Nothing comes nearer than this at rest. Closer in, which happens only while the
// camera is pulling out of the arm, a sprite stops growing: the stars around it
// stay stars instead of swelling into blobs.
#ifndef NEAREST
#define NEAREST 30.0
#endif
float pixels(float size, float depth) { return size * projectionMatrix[1][1] * uHalfH / max(depth, NEAREST); }
void emit(vec4 clip, float px, float vis) {
  #ifdef QUAD
  vPC = vec2(corner.x, -corner.y) + 0.5;
  clip.xy += corner * vec2(projectionMatrix[0][0] / projectionMatrix[1][1], 1.0) * (px / uHalfH) * clip.w;
  #else
  gl_PointSize = px;
  #endif
  gl_Position = vis < 0.002 || uGain <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : clip;
}
vec4 spun() {
  float a = aD.z * 6.283;
  return vec4(cos(a), sin(a), step(0.5, fract(aD.w)), step(0.5, fract(aD.w * 2.0)));
}
`;

/** How far the dust near s is drawn together by taps, 0..1. */
const PINCH_GLSL = /* glsl */ `
uniform vec2 uPinch[${PINCH_SLOTS}];
float pinchAt(float s) {
  float sum = 0.0;
  for (int i = 0; i < ${PINCH_SLOTS}; i++) {
    float d = (s - uPinch[i].x) / 4.5;
    sum += uPinch[i].y * exp(-d * d);
  }
  return min(sum, 1.0);
}`;

/** How tightly a swell of light in the disc is wound at most: radians round the center to
 *  each time the radius grows by a factor e. */
const SWELL_WOUND = 1.2;
/** Light a tap raises in the disc. The disc turns faster the farther in, which draws a
 *  round swell out into a short trailing arc, the way spiral arms begin. It is drawn out so
 *  far and no farther: one that is tapped again and again would leave the finger, and one
 *  near the center would wind into a whole spiral, which is T5's to show. */
export const SWELL_GLSL = /* glsl */ `
float swellAt(vec2 x, vec4 swell) {
  float r = max(length(x), 4.0), r0 = max(length(swell.xy), 4.0);
  float age = 1.9 * (1.0 - exp(-swell.w / 2.5));
  float wound = 34.0 * age / r0;
  wound /= sqrt(1.0 + wound * wound / ${f(SWELL_WOUND ** 2)});
  float back = wound * log(r0 / r), c = cos(back), k = sin(back);
  vec2 d = (vec2(x.x * c - x.y * k, x.y * c + x.x * k) - swell.xy) / (4.5 + 2.2 * age);
  return swell.z * exp(-dot(d, d));
}`;

// ── sprites on the arm ────────────────────────────────────────────────────────
//
// CROSSING: stars pass through the arm. It is a pattern, not a thing: each star
// enters on the concave side, lights up, and fades out beyond the convex side.
// BREATHE (VS_HII): each HII region swells a little on its own slow cycle, and flares when
// tapped.
// DUST (VS_ARM_DUST): drawn together where the lane is tapped.

const armSprites = (color: string) => /* glsl */ `
${ARM_GLSL}
${SPRITE_GLSL}
uniform float uWaveGain, uSqueeze, uFar, uCross, uBreath;
#ifdef BREATHE
uniform vec2 uRegion[${REGIONS}];
#endif
#ifdef DUST
${PINCH_GLSL}
#endif
void main() {
  float s = position.x, n = position.y, life = 1.0;
  #ifdef CROSSING
  float q = fract(aD.z + uCross);
  n += 0.8 * (q - 0.5);
  s += 2.2 * ${f(ARM.sigma)} * radiusAt(s) * (q - 0.5);
  life = smoothstep(0.0, 0.2, q) * (1.0 - smoothstep(0.8, 1.0, q));
  // They light up past the dust lane, not in front of it.
  life *= mix(0.18, 1.0, smoothstep(-0.12, 0.24, n));
  #endif
  #ifdef BREATHE
  life = 1.0 + 0.12 * sin(6.283 * ((12.0 + floor(aD.y * 10.0)) * uBreath + aD.y * 7.0));
  float flare = uRegion[int(aD.y * ${REGIONS}.0 + 0.5)].x;
  #endif
  #ifdef DUST
  float pinch = pinchAt(s);
  n = mix(n, -0.26, 0.15 * pinch);
  #endif
  float ripples = ripplesAt(s), crests = crestsAt(s), w = ripples + crests;
  float drawn = min(crests + ${f(TAP_SQUEEZE)} * ripples, 1.0);
  // A passing wave draws the arm together across its width.
  vec4 mv = modelViewMatrix * vec4(armPos(s, n * (1.0 - uSqueeze * drawn), position.z), 1.0);
  float z = -mv.z;
  float vis = shown(aD.y) * ends(s) * smoothstep(uNear.x, uNear.y, z) * life;
  float px = pixels(aD.x, z);
  float k = min(1.0, px / uMinPx);
  float far = mix(1.0, uFar, smoothstep(55.0, 140.0, z));
  ${color}
  vR = spun();
  emit(projectionMatrix * mv, clamp(px, uMinPx, uMaxPx * uDensity), vis);
}`;

const LIT = 'vC = aCol * uGain * vis * k * k * (1.0 + uWaveGain * w) * far;';
export const VS_ARM = armSprites(LIT);
/** A tapped region glows a deeper pink. Brighter alone, it would burn to white. */
export const VS_HII = `
#define BREATHE
${armSprites(`${LIT} vC *= mix(vec3(1.0), vec3(1.35, 0.42, 0.85), flare); px *= 1.0 + 0.1 * flare;`)}`;
export const VS_ARM_DUST = `
#define DUST
${armSprites(`vC = 1.0 - exp(-aCol.r * uGain * vis * far * (1.0 + uWaveGain * w) * (1.0 + 1.2 * pinch) * ${EXTINCTION});`)}`;

// ── sprites placed in the world ───────────────────────────────────────────────

const freeSprites = (declare: string, place: string, color = 'vC = aCol * uGain * vis * k * k;') => /* glsl */ `
${SPRITE_GLSL}
${declare}
void main() {
  ${place}
  vec4 mv = modelViewMatrix * vec4(P, 1.0);
  float z = -mv.z;
  float px = pixels(aD.x, z);
  float k = min(1.0, px / uMinPx);
  float vis = shown(aD.y) * smoothstep(uNear.x, uNear.y, z);
  ${color}
  vR = spun();
  emit(projectionMatrix * mv, clamp(px, uMinPx, uMaxPx * uDensity), vis);
}`;

const AT_OFFSET: [string, string] = ['uniform vec3 uOffset;', 'vec3 P = position + uOffset;'];
const DARKEN = `vC = 1.0 - exp(-aCol.r * uGain * vis * ${EXTINCTION});`;

export const VS_FREE = freeSprites(...AT_OFFSET);
export const VS_FREE_DUST = freeSprites(...AT_OFFSET, DARKEN);

// Stars of the old disc circle the center, inner ones faster. Each turns a whole
// number of times per uDisc cycle, so the clock can wrap without a jump. The view
// rides with the arm, and inside corotation every star overtakes the arm, so none
// of them stands still.
export const VS_DISC_STARS = freeSprites(
  `uniform float uDisc; uniform vec4 uSwell[${SWELL_SLOTS}]; ${SWELL_GLSL}`,
  /* glsl */ `
  float r = length(position.xz);
  float a = 6.283185 * clamp(floor(63.0 / max(r, 1.0) - 0.5), 1.0, 7.0) * uDisc;
  vec3 P = vec3(position.x * cos(a) + position.z * sin(a), position.y, position.z * cos(a) - position.x * sin(a));
  float swell = 0.0;
  for (int i = 0; i < ${SWELL_SLOTS}; i++) swell += swellAt(P.xz, uSwell[i]);`,
  'vC = aCol * uGain * vis * k * k * (1.0 + 3.0 * min(swell, 1.0));',
);

// Sagittarius B2's embers. uEcho runs 0..1 after the nucleus lights: a pale front
// crosses the cloud from the side facing the center (aD.w = 0) and leaves a dim
// rim. Real: Sgr B2 still reflects an old flare from Sagittarius A* in X-rays.
// uStir: how strongly a tap makes them flicker, each on its own beat, and the phase.
export const VS_EMBERS = freeSprites(
  'uniform vec3 uOffset; uniform float uEcho; uniform vec2 uStir;',
  'vec3 P = position + uOffset;',
  /* glsl */ `
  float since = uEcho * 1.9 - aD.w;
  float lit = smoothstep(0.0, 0.12, since) * (0.07 + 0.75 * exp(-since * 4.0));
  float beat = 0.5 + 0.5 * sin(6.283 * (uStir.y * (4.0 + floor(aD.z * 7.0)) + aD.w * 9.0));
  vC = (aCol * (1.0 + uStir.x * (0.6 + 2.6 * beat * beat)) + vec3(1.0, 0.79, 0.58) * lit) * uGain * vis * k * k;`,
);

// The globular cluster. uSpark: how strongly a tap stirs it, the seconds since, and the
// phase its stars twinkle by. The light runs outward from its core, and its stars hardly
// move.
export const VS_GLOBULAR = freeSprites(
  'uniform vec3 uOffset, uSpark;',
  /* glsl */ `
  float edge = 1.0 - aD.y;
  vec3 P = position * (1.0 + 0.07 * uSpark.x * smoothstep(0.0, 0.8, uSpark.y)) + uOffset;`,
  /* glsl */ `
  float front = (edge - 0.8 * uSpark.y) / 0.22;
  float twinkle = 0.5 + 0.5 * sin(6.283185 * uSpark.z * (9.0 + floor(14.0 * fract(aD.y * 57.0))) + aD.y * 91.0);
  vC = aCol * uGain * vis * k * k * (1.0 + uSpark.x * (3.0 * exp(-front * front) + 1.6 * twinkle * smoothstep(0.1, 0.5, edge)));`,
);

// Gas sliding toward the center along two curved streams, from uSpan.x to uSpan.y.
export const VS_INFLOW = freeSprites(
  'uniform float uFall; uniform vec2 uSpan;',
  /* glsl */ `
  float q = fract(position.x + uFall);
  float r = mix(uSpan.x, uSpan.y, q * (2.0 - q));
  // Turning the way the disc turns, which is what makes the streams trail.
  float turn = position.y * 3.1416 + 0.9 - q * 3.4;
  float loose = uSpan.x * 0.16 * (1.0 - 0.75 * q);
  vec3 P = vec3(cos(turn) * r, 0.0, sin(turn) * r) + (vec3(aD.z, aD.w, position.z) - 0.5) * vec3(2.0, 0.6, 2.0) * loose;`,
  'vC = aCol * uGain * vis * k * k * sin(3.1416 * q);',
);

// The bulge. Stars start on shared, flat orbits; uTangle tilts each orbit its own
// way, so the motion loses its one direction as the level climbs. Its core is
// held down so the center stays calm until something feeds there.
export const VS_BULGE = /* glsl */ `
${SPRITE_GLSL}
uniform float uSpin, uRad, uFlat, uYoung, uTangle;
uniform vec3 uBody;
void main() {
  float len = length(position);
  vec3 p = position * uRad;
  float a = 0.35 + 6.283185 * floor(3.82 / (0.4 + len) + 0.5) * uSpin;
  p.xz = vec2(p.x * cos(a) + p.z * sin(a), p.z * cos(a) - p.x * sin(a));
  float tilt = uTangle * (aD.z - 0.5) * 3.0;
  float dir = aD.w * 6.283;
  vec3 axis = vec3(cos(dir), 0.0, sin(dir));
  p = p * cos(tilt) + cross(axis, p) * sin(tilt) + axis * dot(axis, p) * (1.0 - cos(tilt));
  p.x *= 1.12;
  p.y *= uFlat;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  #ifdef GLOW
  float px = pixels(aD.x * uRad, -mv.z), calm = 1.0, young = 0.0;
  #else
  float px = pixels(aD.x, -mv.z), calm = mix(0.30, 1.0, smoothstep(0.0, 0.45, len));
  float young = uYoung * step(0.86, fract(aD.w * 7.0));
  #endif
  float k = min(1.0, px / uMinPx);
  float vis = shown(aD.y) * smoothstep(uNear.x, uNear.y, -mv.z);
  vC = mix(aCol * uBody, vec3(0.42, 0.58, 1.0) * 1.3 * aD.z, young) * uGain * calm * vis * k * k;
  vR = vec4(0.0);
  emit(projectionMatrix * mv, clamp(px, uMinPx, uMaxPx * uDensity), vis);
}`;

// High-velocity clouds: a head, and a tail trailing back up the way it came.
export const VS_CLOUDS = freeSprites(
  `uniform vec4 uCloud[${CLOUD_SLOTS}]; uniform vec3 uTail[${CLOUD_SLOTS}];`,
  /* glsl */ `
  int c = int(position.x + 0.5);
  float q = position.y;
  vec3 P = uCloud[c].xyz + uTail[c] * q
         + (vec3(aD.z, aD.w, position.z) - 0.5) * vec3(2.4, 1.6, 2.4) * (0.8 + q * 1.3) * uTail[c].y * 0.24;`,
  'vis *= uCloud[c].w; vC = aCol * uGain * vis * k * k;',
);

// A knot of its gas coming down. uFrom.w is 0..1 through the fall.
export const VS_FALL = freeSprites(
  `uniform vec4 uFrom[${CLOUD_SLOTS}]; uniform vec4 uTo[${CLOUD_SLOTS}];`,
  /* glsl */ `
  int c = int(position.x + 0.5);
  float t = clamp(uFrom[c].w * 1.22 - position.y * 0.22, 0.0, 1.0);
  vec3 P = mix(uFrom[c].xyz, uTo[c].xyz, pow(t, 1.6))
         + (vec3(aD.z, aD.w, position.z) - 0.5) * (0.25 + 0.6 * position.y);`,
  'vis *= smoothstep(0.0, 0.25, t) * (1.0 - smoothstep(0.88, 1.0, t)); vC = aCol * uGain * vis * k * k;',
);

// A tap: a soft glow where it landed, and a few motes drawn into the arm, each taking
// its own 1.0 to 1.6 s. uTapFrom.w is the glow's strength (feedback/tapGlows.ts):
// where fast tapping already keeps a spot lit, the motes are dimmer too. uTapTo.w is
// seconds since the tap. uTapTint is the glow's color, and in w whether these motes go
// with it: a tap answered by what it touches sends its own (armTapShaders.ts).
const TAPS = `uniform vec4 uTapFrom[${TAP_SLOTS}]; uniform vec4 uTapTo[${TAP_SLOTS}]; uniform vec4 uTapTint[${TAP_SLOTS}];`;
export const VS_TAP_GLOW = freeSprites(
  TAPS,
  /* glsl */ `
  int c = int(position.x + 0.5);
  float age = uTapTo[c].w;
  vec3 P = uTapFrom[c].xyz;`,
  `vis *= uTapFrom[c].w * ${GLOW_FADE}; vC = aCol * uTapTint[c].rgb * uGain * vis;`,
);
export const VS_TAP_MOTES = freeSprites(
  TAPS,
  /* glsl */ `
  int c = int(position.x + 0.5);
  float t = clamp(uTapTo[c].w / (1.0 + 0.6 * aD.z), 0.0, 1.0);
  vec3 loose = (vec3(aD.z, aD.w, position.z) - 0.5) * 3.0;
  vec3 P = mix(uTapFrom[c].xyz + loose, uTapTo[c].xyz + loose * 0.15, t * t * (3.0 - 2.0 * t));`,
  /* glsl */ `
  vis *= smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.75, 1.0, t)) * mix(0.4, 1.0, uTapFrom[c].w) * uTapTint[c].w;
  vC = aCol * uGain * vis * k * k;`,
);

// Proper motion: a star and where it is headed, drawn as one tapered streak along
// its true path, inward along the arm and outward across it.
export const VS_STREAK = /* glsl */ `
${ARM_GLSL}
${SPRITE_GLSL}
uniform float uLen, uCross;
void main() {
  float q = fract(aD.z + uCross);
  float hw = ${f(ARM.sigma)} * radiusAt(position.x);
  float n = position.y + 0.8 * (q - 0.5), s = position.x + 2.2 * hw * (q - 0.5);
  vec4 a = projectionMatrix * modelViewMatrix * vec4(armPos(s, n, position.z), 1.0);
  vec4 b = projectionMatrix * modelViewMatrix * vec4(armPos(s + uLen * 0.94, n + uLen * 0.34 / hw, position.z), 1.0);
  vec2 d = (b.xy / b.w - a.xy / a.w) * vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.0) * uHalfH;
  float len = length(d);
  d /= max(len, 0.001);
  float life = smoothstep(0.0, 0.2, q) * (1.0 - smoothstep(0.8, 1.0, q));
  float vis = shown(aD.y) * ends(s) * life * smoothstep(12.0, 24.0, a.w) * (1.0 - smoothstep(105.0, 130.0, a.w));
  float px = clamp(len * 1.1, uMinPx, uMaxPx * uDensity);
  vR = vec4(d.x, -d.y, max(1.4, uHalfH * 0.0024) / px, 0.0);
  vC = aCol * uGain * vis * (1.0 + 4.0 * waveAt(s));
  emit((a / a.w + b / b.w) * 0.5, px, vis);
}`;

// ── fragments ─────────────────────────────────────────────────────────────────

const HEAD = /* glsl */ `
varying vec3 vC;
varying vec4 vR;
#ifdef QUAD
varying vec2 vPC;
#define COORD vPC
#else
#define COORD gl_PointCoord
#endif
`;

const round = (light: string) => /* glsl */ `
${HEAD}
void main() {
  vec2 c = COORD - 0.5;
  float d = dot(c, c) * 4.0;
  if (d > 1.0) discard;
  gl_FragColor = vec4(vC * (${light}), 1.0);
}`;
export const FS_STAR = round('exp(-d * 5.0) - 0.0067');
export const FS_GLOW = round('exp(-d * 4.5) - 0.0111');
export const FS_TAP_GLOW = round(GLOW_FALLOFF);
/** Flat on top: a glow with no hot spot in the middle. */
export const FS_CALM_GLOW = round('(1.0 - d) * (1.0 - d) * (1.0 + 2.0 * d) * exp(-d * 1.2)');

export const FS_PUFF = /* glsl */ `
${HEAD}
uniform sampler2D uPuff;
void main() {
  vec2 c = COORD - 0.5;
  if (dot(c, c) > 0.25) discard;
  c = mat2(vR.x, vR.y, -vR.y, vR.x) * c;
  gl_FragColor = vec4(vC * texture2D(uPuff, (clamp(c + 0.5, 0.01, 0.99) + vR.zw) * 0.5).r, 1.0);
}`;

export const FS_STREAK = /* glsl */ `
${HEAD}
void main() {
  vec2 c = COORD - 0.5;
  float along = dot(c, vR.xy) + 0.5;
  if (along < 0.0 || along > 1.0) discard;
  float e = dot(c, vec2(-vR.y, vR.x)) / vR.z;
  gl_FragColor = vec4(vC * exp(-e * e) * along * along * (1.0 - smoothstep(0.92, 1.0, along)), 1.0);
}`;

// ── sheets ────────────────────────────────────────────────────────────────────
//
// The soft light and the dust are four thin ribbons bent along the arm, not
// thousands of overlapping puffs. Same look, about a fifth of the pixels. The
// light fades out well before the camera, so the nearest stretch of arm is stars
// rather than fog.

export const VS_SHEET = /* glsl */ `
${ARM_GLSL}
${PINCH_GLSL}
uniform float uY, uFar;
uniform vec2 uNear;
varying vec3 vP;
varying float vW, vPinch;
void main() {
  float s = mix(${f(ARM.sOuter)}, ${f(ARM.sInner)}, position.x);
  vec4 mv = modelViewMatrix * vec4(armPos(s, position.y, uY), 1.0);
  float z = -mv.z;
  vP = vec3(position.x, position.y, ends(s) * smoothstep(uNear.x, uNear.y, z) * mix(1.0, uFar, smoothstep(55.0, 140.0, z)));
  vW = waveAt(s);
  vPinch = pinchAt(s);
  gl_Position = projectionMatrix * mv;
}`;

const SHEET_GLSL = /* glsl */ `
uniform sampler2D uNoise;
uniform float uGain, uShift;
varying vec3 vP;
varying float vW, vPinch;
`;

export const FS_LIGHT = /* glsl */ `
${SHEET_GLSL}
uniform float uYoung;
void main() {
  float t = vP.x, n = vP.y;
  vec4 a = texture2D(uNoise, vec2(t * 4.0, n * 0.17 + uShift));
  vec4 b = texture2D(uNoise, vec2(t * 13.0, n * 0.46 + uShift * 1.7));
  // The arm's edge strays, but only broadly: fine noise here would comb the soft
  // light into rays.
  float edge = n + (texture2D(uNoise, vec2(t * 4.0, n * 0.17 + uShift), 4.0).b - 0.5) * 0.9;
  float old = exp(-(edge + 0.12) * (edge + 0.12) * 0.75);
  float young = exp(-(edge - 0.22) * (edge - 0.22) * 2.6) * smoothstep(0.30, 0.85, a.r * 0.6 + b.r * 0.4);
  vec3 c = vec3(0.36, 0.27, 0.24) * old * (0.30 + 1.19 * b.r * b.r)
         + vec3(0.12, 0.27, 0.74) * young * (1.25 + uYoung) * (0.55 + 0.9 * b.r)
         + vec3(0.36, 0.08, 0.34) * young * a.g * 0.2;
  gl_FragColor = vec4(c * uGain * vP.z * (1.0 + 1.6 * vW) * (1.0 - smoothstep(1.7, 2.6, abs(n))), 1.0);
}`;

// The lane on the concave edge, a thinner companion inside it, and feathers that
// leave the lane and cross the bright side. Where it is tapped (vPinch) the lane is drawn
// together: narrower and darker.
export const FS_DUST = /* glsl */ `
${SHEET_GLSL}
uniform float uDust;
void main() {
  float t = vP.x, n = vP.y;
  vec4 a = texture2D(uNoise, vec2(t * 4.0, n * 0.17 + uShift));
  vec4 b = texture2D(uNoise, vec2(t * 13.0, n * 0.46 + uShift * 1.7));
  // Where the lane runs strays broadly (blurred lookup); its raggedness comes from
  // the finer noise in its depth, below.
  float d = n + 0.24 - (texture2D(uNoise, vec2(t * 4.0, n * 0.17 + uShift), 3.0).b - 0.5) * 0.95 - (b.b - 0.5) * 0.16;
  float w = (0.11 + 0.13 * uDust) * (1.0 - 0.1 * vPinch);
  float lane = exp(-d * d / (w * w)) * (0.35 + 0.95 * b.g);
  float e = (d + 0.34) / (w * 0.55);
  float inner = exp(-e * e) * smoothstep(0.45, 0.8, a.g) * 0.8;
  vec4 r = texture2D(uNoise, vec2(t * 9.0 - n * 0.22, n * 0.19 + 0.4));
  float feather = smoothstep(0.62 - 0.14 * uDust, 0.95, r.a) * smoothstep(-0.1, 0.15, d) * exp(-n * n * 0.7);
  vec4 g = texture2D(uNoise, vec2(t * 31.0, n * 1.15));
  float tau = (lane * 2.6 + inner * 1.8 + feather * 1.25 * (0.4 + 0.8 * b.g)) * (0.65 + 0.7 * g.r);
  tau *= (0.40 + 0.85 * uDust) * uGain * vP.z * (1.0 + 0.35 * vW) * (1.0 + 1.6 * vPinch) * (1.0 - smoothstep(1.4, 2.4, abs(n)));
  gl_FragColor = vec4(1.0 - exp(-tau * ${EXTINCTION}), 1.0);
}`;

/** Noise drawn out along trailing spirals: L is ln radius, a the angle about the
 *  center. The angle jumps by a whole turn at one place; that jump is hidden from the
 *  mipmaps, or it would draw a line there. `turns` must be whole. */
export const SPIRAL_NOISE = /* glsl */ `
vec4 spiralNoise(float L, float a, float cot, float turns, float along, vec2 shift) {
  float e = (a - L * cot) / 6.283185;
  vec2 dx = vec2(dFdx(e), dFdx(L)), dy = vec2(dFdy(e), dFdy(L));
  dx.x -= floor(dx.x + 0.5); dy.x -= floor(dy.x + 0.5);
  vec2 k = vec2(turns, along);
  return textureGrad(uNoise, vec2(e, L) * k + shift, dx * k, dy * k);
}`;

// The old disc between the arms, lit and threaded with dust as it is in T5 (galaxy/
// galaxyShaders.ts), which this view opens out into. A real one is about a third as
// bright as the arms beside it: dim, never empty.
export const VS_DISC = /* glsl */ `
varying vec2 vX;
void main() { vX = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
export const FS_DISC = /* glsl */ `
uniform sampler2D uNoise;
uniform float uGain;
varying vec2 vX;
${SPIRAL_NOISE}
void main() {
  float r = length(vX), a = atan(vX.y, vX.x), L = log(max(r, 0.5));
  float t = texture2D(uNoise, vX * 0.011).r * 0.6 + texture2D(uNoise, vX * 0.031).r * 0.4;
  // Round lumps bend, break up and roughen the spiral dust. Left to itself it is
  // all long smooth strokes, like water going down a drain.
  vec4 lump = texture2D(uNoise, vX * 0.04 + 0.3), grit = texture2D(uNoise, vX * 0.13 + 0.6);
  float bent = L + (lump.b - 0.5) * 0.10 + (grit.b - 0.5) * 0.035;
  vec4 streak = spiralNoise(bent, a, 2.4, 3.0, 1.1, vec2(0.13, 0.4));
  vec4 fine = spiralNoise(bent, a, 2.2, 14.0, 3.4, vec2(0.6, 0.1));
  vec4 swirl = spiralNoise(bent, a, 2.4, 10.0, 1.6, vec2(0.31, 0.77));
  vec3 c = mix(vec3(0.36, 0.17, 0.072), vec3(0.40, 0.36, 0.50), smoothstep(6.0, 44.0, r));
  float outside = smoothstep(14.0, 30.0, r);
  c *= mix(0.45 + 0.9 * t, 0.62 + 0.6 * t + 0.5 * (streak.r - 0.5) + 0.4 * (fine.b - 0.5), outside);
  float tau = (smoothstep(0.5, 1.0, swirl.g) * 1.1 * smoothstep(0.25, 0.8, lump.r) + smoothstep(0.55, 1.0, fine.a) * 0.35) * (0.4 + 0.9 * grit.g) * outside;
  c *= exp(-tau * ${EXTINCTION});
  gl_FragColor = vec4(c * uGain * exp(-r / 26.0) * mix(0.45, 1.0, smoothstep(0.0, 14.0, r)) * (1.0 - smoothstep(60.0, 88.0, r)), 1.0);
}`;
