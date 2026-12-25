// galaxy/galaxyShaders.ts — GLSL for the T5 galaxy.
//
// What the eye takes for a galaxy is a smooth glow with dust cut out of it, so
// most of the picture is three surfaces, not particles:
//   light   one flat quad: the disc's old stars, the arms' soft light, the ring
//   dust    the same quad again, multiplying whatever is behind it down
//   core    the bulge and bar as a few soft 3D blobs, added up along each line of
//           sight. The part below the disc is drawn before the dust and the part
//           above it after, so the bulge stands up out of the disc.
// Points add the grain: star clouds, blue knots, pink nebulae.

import { ARM, ARM_IN_GALAXY } from '../arm/armMath';
import { EXTINCTION, SPIRAL_NOISE } from '../arm/armShaders';
import { TOUCHED_GLSL } from './tapShaders';
import { ARM_ENDS, ARM_THINS, BAR_ANGLE, BAR_TIP, BLOBS, DISC, FAR, LANE_POINTS, MINOR, MINOR_SIGMA, SPUR } from './galaxyMath';

const f = (x: number) => x.toFixed(6);
const SP = Math.sin(ARM.pitch), CP = Math.cos(ARM.pitch);

const CORE_BLOBS = BLOBS.length;

export const VS_PLANE = /* glsl */ `
varying vec2 vX;
void main() { vX = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// ── where am I on the spiral? ─────────────────────────────────────────────────
//
// The same curves as galaxyMath.ts, solved the other way: from a place in the disc
// to how far across each arm it is (in half-widths, + outside) and how far along.

const CURVES = /* glsl */ `
#define TAU 6.283185
varying vec2 vX;
uniform sampler2D uNoise;
uniform float uBar;

float wrapPi(float a) { return a - TAU * floor(a / TAU + 0.5); }
float discLight(float r) {
  return exp(-min(r, ${f(DISC.edge)}) / ${f(DISC.fade)}) * exp(-max(0.0, r - ${f(DISC.edge)}) / ${f(DISC.edgeFade)})
       * (1.0 - smoothstep(6.4, ${f(DISC.end)}, r));
}
float nearAngle(float L) { return (L - ${f(Math.log(1.6))}) * ${f(1 / Math.tan(ARM.pitch))}; }
float farAngle(float L) {
  float past = ${f(FAR.ease)} * log(1.0 + exp(min((L - ${f(Math.log(FAR.turn))}) / ${f(FAR.ease)}, 60.0)));
  return ${f(BAR_ANGLE + Math.PI)} + (L - ${f(Math.log(BAR_TIP))}) * ${f(1 / Math.tan(FAR.inner))}
       - past * ${f(1 / Math.tan(FAR.inner) - 1 / Math.tan(FAR.outer))};
}
float farStray(float r) { return smoothstep(2.2, 2.9, r) * (0.42 * sin(r * 2.1 + 0.8) + 0.22 * sin(r * 5.3)); }
/** x: half-widths across. y: radius of the nearest point on the arm. z: T4's
 *  fraction of the arm's length there. */
vec3 nearArm(float L, float a) {
  float n = -wrapPi(a - nearAngle(L)) * ${f(SP / ARM.sigma)};
  float r = exp(clamp(L - n * ${f(ARM.sigma * CP)}, -2.0, 2.4));
  float s = (${f(ARM.r0)} - r / ${f(ARM_IN_GALAXY.scale)}) / ${f(SP)};
  n -= 0.38 * sin(s * 0.085 + 1.3) + 0.22 * sin(s * 0.21 + 2.2);
  return vec3(n, r, (s - ${f(ARM.sOuter)}) / ${f(ARM.sInner - ARM.sOuter)});
}
vec3 farArm(float L, float a) {
  float k = smoothstep(${f(Math.log(FAR.turn) - 0.08)}, ${f(Math.log(FAR.turn) + 0.08)}, L);
  float sp = mix(${f(Math.sin(FAR.inner))}, ${f(Math.sin(FAR.outer))}, k), cp = mix(${f(Math.cos(FAR.inner))}, ${f(Math.cos(FAR.outer))}, k);
  float n = -wrapPi(a - farAngle(L)) * sp / ${f(ARM.sigma)};
  float r = exp(clamp(L - n * ${f(ARM.sigma)} * cp, -2.0, 2.4));
  float s = (${f(ARM.r0)} - r / ${f(ARM_IN_GALAXY.scale)}) / ${f(SP)};
  return vec3(n - farStray(r), r, (s - ${f(ARM.sOuter)}) / ${f(ARM.sInner - ARM.sOuter)});
}
/** Half-widths across a broken arm. */
float minorArm(float L, float a, float turn) {
  return -wrapPi(a - 0.5 * (nearAngle(L) + farAngle(L)) - turn) * ${f(0.34 / MINOR_SIGMA)};
}
/** Where a main arm carries light. With the bar, from its tip; without it, on
 *  inward along the arm's own curve, thinning into the bulge. */
float armSpan(float r, float end) {
  float open = 0.5 * smoothstep(1.2, 1.6, r) + 0.5 * smoothstep(1.6, 2.2, r);
  float barred = smoothstep(1.95, 2.4, r);
  return mix(open, barred, uBar) * (1.0 - smoothstep(${f(ARM_THINS)}, end, r));
}
/** Which feather is this, counting inward? (SPUR in galaxyMath.ts) */
float nearCount(vec3 at) { return at.z * ${f(SPUR.near)}; }
float farCount(vec3 at) { return -${f(SPUR.far)} * log(${f(SPUR.gap)} + ${f(SPUR.spread)} * at.y); }

/** Thin lanes that leave the arm's own, cross its bright side and curve back to
 *  trail. phase counts them; each has its own length and
 *  strength. Half a count on, between two dark ones, the same shape in light. */
float feathers(float n, float phase, float ragged) {
  float m = n + 0.28;
  if (m < 0.0 || m > 4.5) return 0.0;
  // Out nearly square to the arm, then bent back along the flow (spurRadius in
  // galaxyMath.ts).
  float p = phase - ${f(SPUR.out)} * m + ${f(SPUR.back)} * m * m;
  float i = floor(p + 0.5);
  float h = fract(sin(i * 91.7 + 3.1) * 437.6), h2 = fract(sin(i * 57.3 + 1.7) * 217.9);
  float d = p - i - 0.136 * sin(i * 9.0) + (ragged - 0.5) * 0.34;
  float h3 = fract(sin(i * 23.9 + 0.4) * 613.1);
  float reach = h > 0.66 ? 3.4 : 0.7 + 1.0 * h2;
  float w = (0.07 + 0.09 * h3) * (1.0 + 0.25 * m);
  // About one in four hardly shows.
  return exp(-d * d / (w * w)) * smoothstep(0.0, 0.12, m) * (1.0 - smoothstep(reach * 0.4, reach, m)) * smoothstep(0.30, 0.80, h3 * 0.5 + h2 * 0.5) * 1.25 * exp(-m * 0.28);
}
${SPIRAL_NOISE}
`;

// ── light ─────────────────────────────────────────────────────────────────────

const color = (hex: number) => {
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return `vec3(${f(lin((hex >> 16) / 255))}, ${f(lin(((hex >> 8) & 255) / 255))}, ${f(lin((hex & 255) / 255))})`;
};

export const FS_LIGHT = /* glsl */ `
${CURVES}
${TOUCHED_GLSL}
uniform float uGain, uRing;

/** T4's own clumps and gaps (armDensity in arm/armMath.ts). */
float nearDensity(float u) {
  float a = u * TAU;
  return 0.55 + 0.38 * (0.5 * sin(4.0 * a + 2.7) + 0.3 * sin(9.0 * a + 5.67) + 0.2 * sin(22.0 * a + 1.89))
              + 0.22 * (0.5 * sin(11.0 * a + 5.1) + 0.3 * sin(23.0 * a + 10.71) + 0.2 * sin(57.0 * a + 3.57));
}
float farDensity(float r) {
  float lumps = 0.62 + 0.24 * sin(r * 4.3 + 0.6) + 0.16 * sin(r * 9.7 + 2.2);
  float d = (r - 3.52) / 0.17;
  return max(0.12, lumps * (1.0 - 0.72 * exp(-d * d)));
}
/** x: old stars, wide and smooth. y: young light, narrow and clumped. */
vec2 armGlow(vec3 at, float end, float dense, float shift) {
  float n = at.x, span = armSpan(at.y, end);
  if (span <= 0.0 || abs(n) > 5.5) return vec2(0.0);
  vec4 a = texture2D(uNoise, vec2(at.z * 4.0 + shift, n * 0.17 + shift));
  vec4 b = texture2D(uNoise, vec2(at.z * 13.0 + shift, n * 0.46 + shift));
  float edge = n + (a.b - 0.5) * 1.1;
  // The outer side falls off more slowly than the inner.
  float w = n > 0.0 ? 1.39 : 1.2;
  float old = exp(-0.5 * n * n / (w * w)) * (0.75 + 0.5 * a.r);
  float young = exp(-(edge - 0.3) * (edge - 0.3) * (edge > 0.3 ? 1.5 : 3.4));
  young *= (0.35 + 0.9 * dense) * (0.3 + 1.5 * smoothstep(0.25, 0.9, a.r * 0.5 + b.r * 0.5));
  // The last of the arm breaks up before it goes.
  young *= mix(1.0, smoothstep(0.35, 0.8, b.b), smoothstep(4.4, 5.6, at.y));
  return vec2(old, young) * span;
}
void main() {
  float r = length(vX);
  if (r > ${f(DISC.end)}) discard;
  float a = atan(vX.y, vX.x), L = log(max(r, 0.02));
  // ── the old disc ──
  vec4 cloud = texture2D(uNoise, vX * 0.23);
  vec4 streak = spiralNoise(L, a, 2.4, 3.0, 1.1, vec2(0.13, 0.4));
  vec4 fine = spiralNoise(L, a, 2.2, 7.0, 3.4, vec2(0.6, 0.1));
  // Its rim is uneven, never a clean-edged plate.
  float disc = discLight(r + 0.9 * smoothstep(4.6, 6.6, r) * (1.0 - 0.5 * (cloud.b + streak.b)));
  float mottle = 1.0 + 1.3 * (streak.b - 0.5) * smoothstep(4.6, 6.6, r) + 0.3 * (cloud.r - 0.5) + smoothstep(0.8, 2.2, r) * (0.6 * (streak.r - 0.5) + 0.35 * (fine.b - 0.5));
  float lopsided = 1.0 + 0.06 * smoothstep(3.0, 5.5, r) * cos(a - 2.6);
  vec3 tint = mix(${color(0xc9a98a)}, ${color(0x9a97a6)}, smoothstep(0.7, 3.0, r));
  tint = mix(tint, ${color(0x9aa5c4)}, smoothstep(2.8, 6.0, r));
  // What a tap lights up. The front of its wave is as ragged as the disc.
  float wave = 0.0;
  vec4 touched = vec4(0.0);
  if (uAnswers > 0.0) {
    wave = waveAt(vec3(vX.x, 0.0, vX.y), 0.8 * (streak.b - 0.5) + 0.8 * (cloud.b - 0.5));
    touched = touchedAt(vX);
  }
  // Where it is brightest it answers least, or it would turn white.
  vec3 near = nearArm(L, a), far = farArm(L, a);
  vec2 one = armGlow(near, ${f(ARM_ENDS[0])}, nearDensity(near.z), 0.0);
  vec2 two = armGlow(far, ${f(ARM_ENDS[1])}, farDensity(far.y), 0.43);
  vec2 arms = one + two;
  float dimmer = 1.0 / (1.0 + 4.0 * arms.y * disc + 3.0 * exp(-r * r));
  vec3 c = tint * mottle * (1.0 + ownColor(tint) * (1.35 * wave + 4.6 * touched.x + 1.0 * touched.y) * dimmer);
  // A bar is made of the disc's own stars: it leaves its surroundings thinner.
  c *= 1.0 - 0.5 * uBar * (1.0 - smoothstep(1.7, 2.7, r));

  // ── the two arms ──
  float lift = mix(1.0, 0.55, clamp((r - 2.6) / 3.4, 0.0, 1.0));
  c += ${color(0xd8d4d6)} * arms.x * 0.62 * lift;
  vec3 young = vec3(1.0) + ownColor(${color(0x9db8ee)}) * (2.2 * wave + 1.5 * touched.x + 4.2 * touched.y) * dimmer;
  c += ${color(0x9db8ee)} * arms.y * 0.8 * lift * young;

  // ── the broken arms between them, and stray patches of young light ──
  float m = minorArm(L, a, 0.0), m2 = minorArm(L, a, ${f(Math.PI)});
  float g1 = smoothstep(-0.25, 0.45, sin((r - ${f(MINOR[0].from)}) * 9.2 + 0.5)) * smoothstep(${f(MINOR[0].from)}, ${f(MINOR[0].from + 0.35)}, r) * (1.0 - smoothstep(${f(MINOR[0].to - 0.5)}, ${f(MINOR[0].to)}, r));
  float g2 = smoothstep(-0.25, 0.45, sin((r - ${f(MINOR[1].from)}) * 11.5 + 0.5)) * smoothstep(${f(MINOR[1].from)}, ${f(MINOR[1].from + 0.35)}, r) * (1.0 - smoothstep(${f(MINOR[1].to - 0.5)}, ${f(MINOR[1].to)}, r));
  vec4 patchy = texture2D(uNoise, vX * 0.62 + 0.2);
  float fray = (cloud.b - 0.5) * 2.4 + (patchy.b - 0.5) * 1.6;
  m += fray; m2 += fray;
  float broken = (exp(-0.6 * m * m) * (0.35 + 0.65 * g1) * smoothstep(2.6, 3.2, r) * (1.0 - smoothstep(4.6, 5.4, r))
    + exp(-0.6 * m2 * m2) * (0.2 + 0.8 * g2) * smoothstep(3.0, 3.5, r) * (1.0 - smoothstep(4.2, 5.0, r)))
    * (0.15 + 1.5 * smoothstep(0.3, 0.85, patchy.r * 0.6 + fine.r * 0.4));
  float stray = smoothstep(0.62, 0.95, streak.b * 0.55 + fine.r * 0.45) * smoothstep(2.2, 3.2, r) * (1.0 - smoothstep(5.0, 6.4, r));
  c += ${color(0x8fb0f0)} * (broken * 0.8 + stray * 0.55) * lift * young;

  c *= disc * lopsided * uGain;

  // ── the nuclear ring: gas the bar has fed inward, forming stars ──
  float q = (r - 0.3 - 0.02 * (cloud.b - 0.5)) / 0.032;
  if (abs(q) < 3.5) {
    float beads = 0.12 + 1.1 * smoothstep(0.35, 0.85, texture2D(uNoise, vX * 1.9 + 0.1, -2.0).r);
    c += ${color(0xbfd4ff)} * exp(-0.5 * q * q) * beads * uRing;
  }
  gl_FragColor = vec4(c, 1.0);
}`;

// ── dust ──────────────────────────────────────────────────────────────────────

export const FS_DUST = /* glsl */ `
${CURVES}
${TOUCHED_GLSL}
uniform float uGain;
uniform vec2 uLane[${LANE_POINTS * 2}];

/** The lane on the arm's inner edge and a thinner one inside it, both broken; the
 *  same noise as T4's lane, so on its arm the same clouds are dark. */
float armLane(vec3 at, float shift) {
  float n = at.x;
  if (abs(n) > 3.0) return 0.0;
  vec4 a = texture2D(uNoise, vec2(at.z * 4.0 + shift, n * 0.17 + shift));
  vec4 b = texture2D(uNoise, vec2(at.z * 13.0 + shift, n * 0.46 + shift));
  vec4 g = texture2D(uNoise, vec2(at.z * 31.0 + shift, n * 1.15));
  // It leaves the bar's lane exactly, then strays.
  float loose = mix(1.0, smoothstep(2.3, 3.0, at.y), uBar);
  float d = n + 0.24 - ((texture2D(uNoise, vec2(at.z * 4.0 + shift, n * 0.17 + shift), 3.0).b - 0.5) * 0.95 + (b.b - 0.5) * 0.3) * loose;
  float w = 0.17;
  float lane = exp(-d * d / (w * w)) * (0.25 + 1.1 * b.g) * smoothstep(0.1, 0.5, a.r + 0.25);
  float e = (d + 0.42) / 0.1;
  float inner = exp(-e * e) * smoothstep(0.4, 0.8, a.g) * 0.7;
  return (lane * 1.9 + inner) * (0.45 + 1.0 * g.r);
}

/** Distance to a piece of lane, and how far along it. */
vec2 segment(vec2 p, vec2 a, vec2 b) {
  vec2 d = b - a;
  float t = clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0);
  return vec2(length(p - a - d * t), t);
}
void main() {
  float r = length(vX);
  if (r > 6.4) discard;
  float a = atan(vX.y, vX.x), L = log(max(r, 0.02));
  vec4 cloud = texture2D(uNoise, vX * 0.31 + 0.37);
  vec4 grain = texture2D(uNoise, vX * 1.7);

  // ── the arms' lanes and feathers ──
  vec3 near = nearArm(L, a), far = farArm(L, a);
  float fade = 1.0 - smoothstep(3.6, 5.6, r);
  // Without a bar the lanes wind on into the bulge as thin curls.
  float start = mix(0.6 * smoothstep(0.7, 1.7, r) + 0.4 * smoothstep(1.7, 2.6, r), smoothstep(2.2, 2.55, r), uBar);
  float tau = (armLane(near, 0.0) + armLane(far, 0.43)) * start * fade;
  float crossing = smoothstep(2.1, 2.7, r) * (1.0 - smoothstep(4.4, 6.0, r));
  tau += (feathers(near.x, nearCount(near), grain.b) + feathers(far.x, farCount(far), grain.b)) * crossing * (0.15 + 1.4 * cloud.g) * 1.2;

  // The broken arms have dust of their own.
  float m = minorArm(L, a, 0.0) + 0.9 + (cloud.b - 0.5) * 2.4, m2 = minorArm(L, a, 3.141593) + 0.9 + (cloud.b - 0.5) * 2.4;
  tau += (exp(-5.0 * m * m) * smoothstep(2.6, 3.1, r) * (1.0 - smoothstep(4.4, 5.3, r))
        + exp(-5.0 * m2 * m2) * smoothstep(3.0, 3.5, r) * (1.0 - smoothstep(4.0, 4.8, r))) * (0.2 + 1.1 * smoothstep(0.35, 0.8, grain.g)) * 0.8;

  // ── fine filaments through the whole disc, wound the way it turns ──
  vec4 swirl = spiralNoise(L + (cloud.b - 0.5) * 0.10, a, 2.4, 4.0, 1.0, vec2(0.31, 0.77));
  vec4 thread = spiralNoise(L + (cloud.r - 0.5) * 0.14, a, 2.0, 6.0, 2.6, vec2(0.11, 0.53));
  float web = smoothstep(0.55, 1.0, swirl.g) * (0.35 + 0.9 * cloud.r) + smoothstep(0.5, 1.05, thread.a) * smoothstep(0.35, 0.8, swirl.r) * 0.6;
  float inBar = uBar * (1.0 - smoothstep(1.6, 2.3, r)) * 0.55;
  tau += web * smoothstep(0.45, 1.3, r) * (1.0 - smoothstep(3.4, 6.0, r)) * (1.0 - inBar) * 0.55;

  // ── the bar's two lanes, running into the arms' ──
  if (uBar > 0.0 && r < 2.9) {
    float best = 9.0, where = 0.0;
    int from = vX.x * ${f(Math.cos(BAR_ANGLE))} + vX.y * ${f(Math.sin(BAR_ANGLE))} > 0.0 ? 0 : ${LANE_POINTS};
    for (int i = 0; i < ${LANE_POINTS - 1}; i++) {
      vec2 d = segment(vX, uLane[from + i], uLane[from + i + 1]);
      if (d.x < best) { best = d.x; where = float(i) + d.y; }
    }
    float w = 0.050 + 0.030 * cloud.r;
    float d = best + (grain.b - 0.5) * 0.05;
    float lane = exp(-d * d / (w * w)) * (0.55 + 0.9 * grain.g) * 1.35;
    // Wisps falling in toward it from the bar's leading side.
    lane += exp(-best * 6.0) * smoothstep(0.55, 0.95, thread.g) * 0.45;
    tau += lane * uBar * (1.0 - smoothstep(10.0, 13.0, where)) * smoothstep(0.0, 1.6, where);
    // A tight curl inside the ring.
    float curl = wrapPi((a - log(max(r, 0.05)) * 3.2) * 2.0) * 0.5;
    tau += exp(-curl * curl * 9.0) * smoothstep(0.1, 0.16, r) * (1.0 - smoothstep(0.24, 0.34, r)) * 0.5 * uBar;
  }
  // Where it is tapped it draws together and gets darker.
  if (uAnswers > 0.0) tau *= 1.0 + 1.3 * touchedAt(vX).w;
  gl_FragColor = vec4(1.0 - exp(-tau * uGain * ${EXTINCTION}), 1.0);
}`;

// ── bulge and bar ─────────────────────────────────────────────────────────────
//
// Each blob is a 3D Gaussian, whose light along a straight line is known exactly.
// The disc plane cuts that line in two: SIDE 0 is what lies beyond the disc, SIDE 1
// what is in front of it. (Seen from below the two trade places by themselves.)

export const VS_CORE = /* glsl */ `
varying vec3 vFrom, vP;
void main() {
  vP = position;
  vFrom = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
export const FS_CORE = /* glsl */ `
varying vec3 vFrom, vP;
uniform vec3 uAt[${CORE_BLOBS}], uSize[${CORE_BLOBS}], uCol[${CORE_BLOBS}];
uniform float uGain;
float upTo(float x) { return 1.0 / (1.0 + exp(clamp(-x * (1.5976 + 0.07056 * x * x), -40.0, 40.0))); }
void main() {
  vec3 dir = normalize(vP - vFrom);
  float cut = -vFrom.y / (abs(dir.y) < 1e-4 ? 1e-4 : dir.y);
  if (cut < 0.0) cut = 1e4;
  vec3 c = vec3(0.0);
  for (int i = 0; i < ${CORE_BLOBS}; i++) {
    vec3 p = (vFrom - uAt[i]) / uSize[i], d = dir / uSize[i];
    float dd = dot(d, d), pd = dot(p, d), nearest = -pd / dd;
    float light = exp(-0.5 * max(0.0, dot(p, p) - pd * pd / dd)) * sqrt(6.283185 / dd);
    float before = upTo((cut - nearest) * sqrt(dd));
    #if SIDE == 0
    c += uCol[i] * light * (1.0 - before);
    #else
    c += uCol[i] * light * before;
    #endif
  }
  gl_FragColor = vec4(c * uGain, 1.0);
}`;

// ── points ────────────────────────────────────────────────────────────────────
//
// Never drawn under uMinPx device pixels: smaller ones hold that size and dim, so
// nothing shimmers as the disc turns. Nor do they grow past the size they have at
// rest, or the ones around the camera would swell into blobs during a tier-up.

const POINT = /* glsl */ `
attribute vec3 aCol;
attribute float aSize;
varying vec3 vC;
uniform float uHalfH, uGain, uMinPx;
void put(vec3 P, float gain) {
  vec4 mv = modelViewMatrix * vec4(P, 1.0);
  float px = aSize * projectionMatrix[1][1] * uHalfH / max(-mv.z, 13.0);
  float k = min(1.0, px / uMinPx);
  vC = aCol * gain * k * k * smoothstep(0.15, 0.8, -mv.z);
  gl_PointSize = max(px, uMinPx);
  gl_Position = gain <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
}`;
export const VS_POINT = /* glsl */ `
${POINT}
void main() { put(position, uGain); }`;
/** Those that light up where the disc is tapped, and as the wave of a tap goes by. */
export const VS_ANSWERING = /* glsl */ `
${POINT}
${TOUCHED_GLSL}
/** How strongly these answer a wave. Close to the bar, where the arms are brightest, half as much. */
uniform float uAnswer;
void main() {
  put(position, uGain);
  if (uAnswers <= 0.0) return;
  vec4 touched = touchedAt(position.xz);
  float pink = step(vC.g, 0.35 * vC.r);
  vC *= 1.0 + ownColor(vC) * (uAnswer * mix(0.45, 1.0, smoothstep(2.0, 4.2, length(position.xz))) * waveAt(position) + 3.0 * touched.x + 3.2 * touched.y * (1.0 - 0.7 * pink) + 5.0 * touched.z * pink);
  // Under the finger their glow gets wider, too, or one would not see at once which place it is.
  gl_PointSize *= 1.0 + 0.5 * min(1.0, 0.8 * touched.x + touched.y + 1.3 * touched.z * pink);
}`;
/** Stars of the bulge and bar: position is in blob sizes, aBlob says which. */
export const VS_CORE_POINT = /* glsl */ `
${POINT}
attribute float aBlob;
uniform vec3 uAt[${CORE_BLOBS}], uSize[${CORE_BLOBS}];
uniform mat3 uFrame;
uniform float uLight[${CORE_BLOBS}];
void main() { int i = int(aBlob + 0.5); put(uFrame * (uAt[i] + uSize[i] * position), uGain * (1.0 + uLight[i])); }`;

const round = (light: string) => /* glsl */ `
varying vec3 vC;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = dot(c, c) * 4.0;
  if (d > 1.0) discard;
  gl_FragColor = vec4(vC * (${light}), 1.0);
}`;
export const FS_STAR = round('exp(-d * 5.0) - 0.0067');
export const FS_GLOW = round('exp(-d * 3.6) - 0.0273');
