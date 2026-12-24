// flight/sightShaders.ts — GLSL for the sight at the center: Sagittarius A* from close by.
//
//   sky     the crowded stars all round and the dust among them, drawn once into a texture
//   gas     what glows around the hole, added up along each bent line of sight, as a map
//   sight   both together on the screen, over what is left of T5
//   far     the stars, each where the hole makes it appear, and once more on its other side
//   near    the stars that circle it: first as T5 draws them, then as one comes close
//
// Lengths are in Schwarzschild radii, the hole in the middle; what "bent" means is worked
// out in lightPaths.ts. The gas is thin, thick set and quiet: it shines where it is hot and
// where it comes toward the eye, and there is no disc with an edge.
//
// The notes stand before the shaders and not in them, where every player would load them too.

import { CRITICAL, DIRECTIONS, GAS_ENDS, PATHS, POINTS, STEP_POWER, WIDEST } from './lightPaths';

/** How T5 and this scene fit together: this many of T5's units to a Schwarzschild radius.
 *  Millions of times too many, or there would be nothing to fly to. */
export const UNIT = 1.2e-3;
/** How far the clouds of the sky are. */
const SKY_FAR = 700;

const f = (x: number) => x.toFixed(6);
const BC = f(CRITICAL);

export const FULL_SCREEN = /* glsl */ `
varying vec2 vAt;
void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// ── the sky ───────────────────────────────────────────────────────────────────

// The sphere of directions pressed into an octahedron and unfolded into a square: fold turns
// the lower half's corners in and out, toSquare finds a direction's place.
const UNFOLD = /* glsl */ `
vec2 fold(vec2 p) { return (1.0 - abs(p.yx)) * vec2(p.x >= 0.0 ? 1.0 : -1.0, p.y >= 0.0 ? 1.0 : -1.0); }
vec2 toSquare(vec3 d) {
  d /= abs(d.x) + abs(d.y) + abs(d.z);
  return (d.y >= 0.0 ? d.xz : fold(d.xz)) * 0.5 + 0.5;
}`;

/** rgb: the light, a: how much dust. uPole stands upright on the plane of the galaxy. */
export const FS_SKY = /* glsl */ `
${UNFOLD}
varying vec2 vAt;
uniform vec3 uPole;
float at(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float cloud(vec3 p) {
  vec3 i = floor(p), t = fract(p);
  t = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  vec2 o = vec2(0.0, 1.0);
  return mix(mix(mix(at(i), at(i + o.yxx), t.x), mix(at(i + o.xyx), at(i + o.yyx), t.x), t.y),
             mix(mix(at(i + o.xxy), at(i + o.yxy), t.x), mix(at(i + o.xyy), at(i + o.yyy), t.x), t.y), t.z);
}
float clouds(vec3 p) {
  float gain = 0.5, sum = 0.0;
  for (int i = 0; i < 5; i++) { sum += gain * cloud(p); p = p * 2.07 + vec3(7.1, 3.7, 1.9); gain *= 0.5; }
  return sum / 0.96875;
}
void main() {
  vec3 d = vec3(vAt.x, 1.0 - abs(vAt.x) - abs(vAt.y), vAt.y);
  if (d.y < 0.0) d.xz = fold(d.xz);
  d = normalize(d);
  float up = dot(d, uPole) + 0.06 * (clouds(d * 2.6) - 0.5);
  float wide = exp(-up * up * 7.0), narrow = exp(-up * up * 26.0);
  float dust = smoothstep(0.49, 0.63, clouds(d * 3.8 + 31.0) * 0.74 + clouds(d * 9.0 + 9.0) * 0.26 + 0.09 * narrow) * (0.45 + 0.55 * narrow);
  float s = (0.1 + 0.45 * wide + 0.9 * narrow * smoothstep(0.3, 0.7, clouds(d * 3.4 + 4.0))) * (0.7 + 0.6 * clouds(d * 8.0 + 9.0)) * (1.0 - 0.95 * dust);
  gl_FragColor = vec4(mix(vec3(0.9, 0.46, 0.2), vec3(1.0, 0.7, 0.44), smoothstep(0.0, 0.9, s)) * s, dust);
}`;

// ── a line of sight ───────────────────────────────────────────────────────────

/** Past here the gas is too thin to be worth a look. */
const GAS_SEEN = 15;
const STEPS = 32;
/** The gas is drawn as a map of its own: across it the angle round the hole, up it how far
 *  a line of sight passes from the middle, most closely spaced on both sides of CRITICAL. So
 *  the ring at the edge of the dark stays sharp, however large it stands in the window. */
export const GAS_MAP = { width: 896, height: 352, dark: 0.14 } as const;

// rowOf: where in the table the path is that passes at b (pathAt in lightPaths.ts).
// fromEye: of that path, the angle where it meets the eye, how much of it lies behind the
// eye, and how much it is bent.
const PATH = /* glsl */ `
uniform highp sampler2D uFrom;
float rowOf(float b) {
  float t = b < ${BC} ? 1.0 - b / ${BC} : (b - ${BC}) / ${f(WIDEST - CRITICAL)};
  t = 0.5 * clamp(pow(clamp(t, 0.0, 1.0), 1.0 / 3.0), ${f(1 / PATHS)}, ${f(1 - 1 / PATHS)});
  return b < ${BC} ? 0.5 - t : 0.5 + t;
}
vec3 fromEye(float row) {
  float at = row * ${f(PATHS)} - 0.5;
  int i = int(floor(at));
  return mix(texelFetch(uFrom, ivec2(i, 0), 0).xyz, texelFetch(uFrom, ivec2(min(i + 1, ${PATHS - 1}), 0), 0).xyz, at - float(i));
}`;

// ── the gas ───────────────────────────────────────────────────────────────────
//
// uRound: two directions across the line from the hole to the eye, and that line.
// shift: each point of the map looks at other places along its path, or the steps would
// show as rings.
// dense: how much gas there is. It thins outward and away from the middle plane and is drawn
// out into trailing curls that go round.
// shifted: how much brighter and yellower its light is for coming toward the eye, or less so
// for going away. It goes round, and near the hole it falls in as well.
export const FS_GAS = /* glsl */ `
${PATH}
varying vec2 vAt;
uniform mat3 uRound;
uniform sampler2D uPaths, uNoise;
uniform float uTime, uFlicker;
void main() {
  float y = vAt.y * 0.5 + 0.5 - ${f(GAS_MAP.dark)};
  float t = y / (y < 0.0 ? ${f(GAS_MAP.dark)} : ${f(1 - GAS_MAP.dark)});
  float b = ${BC} + t * abs(t) * (t < 0.0 ? ${BC} : ${f(GAS_SEEN - CRITICAL)});
  vec3 up = uRound[2], side = uRound[0] * cos(vAt.x * 3.141593) + uRound[1] * sin(vAt.x * 3.141593);
  float row = rowOf(b);
  vec3 from = fromEye(row);
  float shift = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec3 light = vec3(0.0);
  float through = 1.0;
  for (int i = 0; i < ${STEPS}; i++) {
    float along = mix(from.y, 1.0, (float(i) + shift) / ${f(STEPS)});
    vec4 p = textureLod(uPaths, vec2((along * ${f(POINTS - 1)} + 0.5) / ${f(POINTS)}, row), 0.0);
    float r = p.x, a = p.y - from.x, lnr = log(r);
    vec3 out_ = cos(a) * up + sin(a) * side, onward = cos(a) * side - sin(a) * up;

    float high = out_.y;
    float thick = exp(-3.05 * lnr - 2.83 * high * high) * (1.0 - smoothstep(14.0, ${f(GAS_ENDS)}, r));
    float turn = (atan(out_.z, out_.x) - 3.6 * lnr) * 0.1591549;
    float fine = textureLod(uNoise, vec2(2.0 * turn + uTime * 0.085, lnr * 0.9 + 0.78 * high), 0.0).r;
    float ridge = 1.0 - abs(2.0 * textureLod(uNoise, vec2(3.0 * turn + uTime * 0.09 + 0.37, lnr * 1.35 - 1.08 * high + 0.6), 0.0).b - 1.0);
    float big = textureLod(uNoise, vec2(turn + uTime * 0.034 + 0.7, lnr * 0.33 + 0.4 * high), 3.0).r;
    float dense = thick * exp(3.9 * (fine - 0.5) + 3.7 * (big - 0.5)) * (0.68 + 0.975 * pow(ridge, 4.0));

    float red = max(1e-3, 1.0 - 1.0 / r);
    vec3 n = -(out_ * p.w + onward * (b / r) * sqrt(red));
    float orbit = r > 3.0 ? sqrt(0.5 * r) / red : 1.837;
    vec3 v = vec3(out_.z, 0.0, -out_.x) * (0.82 * orbit * sqrt(red) / r) - out_ * sqrt(1.0 / r) * mix(0.97, 0.16, smoothstep(1.0, 3.6, r));
    float v2 = dot(v, v), slow = min(v2, 0.965);
    float shifted = sqrt(red * (1.0 - slow)) / (1.0 - dot(v, n) * sqrt(slow / max(v2, 1e-6)));

    float len = (1.0 - from.y) / ${f(STEPS)} * p.z * exp(${f(STEP_POWER)} * lnr);
    float glow = dense * pow(shifted, 2.9) * len * 0.52 * (1.0 + (1.05 + uFlicker) * exp(1.1 - 1.1 * r));
    float hue = 0.62 * shifted + 0.62 * exp(-0.45 * lnr) + 0.25 * (big - 0.5);
    vec3 c = mix(vec3(1.0, 0.17, 0.025), vec3(1.0, 0.33, 0.065), smoothstep(0.40, 0.75, hue));
    c = mix(c, vec3(1.0, 0.51, 0.15), smoothstep(0.70, 1.08, hue));
    c = mix(c, vec3(1.0, 0.70, 0.36), smoothstep(1.02, 1.42, hue));
    light += through * c * glow;
    through *= exp(-0.03 * dense * len);
  }
  float edge = 1.0 - smoothstep(0.85, 1.0, t);
  gl_FragColor = vec4(light * edge, mix(1.0, through, edge));
}`;

// ── both on the screen ────────────────────────────────────────────────────────
//
// a: how much stays of what is already in the picture.
// gasAt: four looks close together, which smooth away the grain of the steps.
// from: where the light comes from that is seen in this direction. The clouds are not
// endlessly far behind the hole, so on the way in they grow as well.
// wide, edge: how wide a pixel is at the hole, and how many of them the dark's edge is away.
// outside: nothing of the sky is seen through the hole, also from where no gas shows yet.
export const FS_SIGHT = /* glsl */ `
${PATH}
${UNFOLD}
varying vec2 vAt;
uniform mat4 uUnproject;
uniform mat3 uLook, uRound;
uniform float uDistance, uPixel, uSkyLight, uGasLight, uBefore;
uniform sampler2D uSky, uGas;
vec4 gasAt(float y, float turn, float lod) {
  vec2 at = vec2(turn, y), px = 0.75 / vec2(${f(GAS_MAP.width)}, ${f(GAS_MAP.height)}), other = vec2(px.x, -px.y);
  return 0.25 * (textureLod(uGas, at + px, lod) + textureLod(uGas, at - px, lod) + textureLod(uGas, at + other, lod) + textureLod(uGas, at - other, lod));
}
void main() {
  gl_FragColor = vec4(0.0, 0.0, 0.0, uBefore);
  if (uSkyLight <= 0.0) return;
  vec4 p = uUnproject * vec4(vAt, 0.5, 1.0);
  vec3 d = normalize(uLook * p.xyz), up = uRound[2];
  float down = -dot(d, up);
  vec3 side = d + down * up;
  float out_ = max(length(side), 1e-7), look = atan(out_, down), b = uDistance * out_ / sqrt(1.0 - 1.0 / uDistance);
  side /= out_;

  float past = max(b, ${f(CRITICAL + 1e-4)});
  float bent = past < ${f(WIDEST - 0.5)} ? fromEye(rowOf(past)).z : 1.0 + 1.4726 / past;
  float from = min((look - bent * (1.0 + cos(look)) / past) * (1.0 + uDistance / ${f(SKY_FAR)}), 3.0);
  vec3 light = textureLod(uSky, toSquare(sin(from) * side - cos(from) * up), 0.0).rgb * uSkyLight;

  float wide = uPixel * uDistance * down * down * down, edge = (b - ${BC}) / wide, outside = clamp(edge + 0.5, 0.0, 1.0);
  light *= outside;
  if (uGasLight > 0.0 && b < ${f(GAS_SEEN)}) {
    float turn = atan(dot(side, uRound[1]), dot(side, uRound[0])) * 0.1591549 + 0.5;
    float t = sqrt(max(edge, 0.3) * wide / ${f(GAS_SEEN - CRITICAL)});
    float lod = log2(max(1.0, wide * max(${f((0.5 * GAS_MAP.height) / (GAS_SEEN - CRITICAL))} / max(t, 0.03), ${f(GAS_MAP.width / 6.2832)} / max(b, 0.1))));
    vec4 gas = gasAt(${f(GAS_MAP.dark)} + ${f(1 - GAS_MAP.dark)} * t, turn, lod);
    if (edge < 0.5) {
      vec4 before = gasAt(${f(GAS_MAP.dark)} * (1.0 - sqrt(min(max(-edge, 0.3) * wide / ${BC}, 1.0))), turn, min(lod, 2.0));
      gas.rgb = mix(before.rgb, gas.rgb, outside);
    }
    light = light * mix(1.0, gas.a, uGasLight) + gas.rgb * uGasLight;
  }
  gl_FragColor.rgb = light;
}`;

// ── the stars ─────────────────────────────────────────────────────────────────
//
// seen: which way a star is seen that stands at `at`, on its own side of the hole or
// (other = 1) on the other, and how much brighter it gets and how far it is. One not far
// behind the hole is bent less than one endlessly far (`less`), one before it not at all, and
// nothing is seen through the hole.
const SEEN = /* glsl */ `
uniform highp sampler2D uImages;
uniform mat3 uTurn;
uniform vec3 uEye;
uniform float uBend;
vec3 seen(vec3 at, float other, out float brighter, out float far) {
  vec3 to = at - uEye;
  far = length(to);
  float r = length(uEye);
  vec3 down = -uEye / r;
  float ahead = dot(to, down), from = acos(clamp(ahead / far, -1.0, 1.0));
  vec3 side = to - ahead * down;
  side /= max(length(side), 1e-9);
  float less = sqrt(uBend * clamp(1.0 - r / max(ahead, r), 0.0, 1.0));
  float look = from;
  brighter = 1.0 - other;
  if (less > 1e-4 && from < 3.1 * less) {
    float i = sqrt(from / less / 3.141593) * ${f(DIRECTIONS - 1)};
    ivec2 k = ivec2(int(i), 0);
    vec4 image = mix(texelFetch(uImages, k, 0), texelFetch(uImages, k + ivec2(1, 0), 0), fract(i));
    look = less * (other > 0.5 ? -image.y : image.x);
    brighter = min(other > 0.5 ? image.w : image.z, 8.0);
  }
  if (ahead > r && abs(sin(look)) < ${BC} * sqrt(1.0 - 1.0 / r) / r) brighter = 0.0;
  return uTurn * (cos(look) * down + sin(look) * side);
}`;

// clear: dust before a star makes it dimmer and redder.
// out_: one about to leave the window goes out first, or its glow, which bloom makes only of
// what is in the window, would be gone from one frame to the next.
export const VS_FAR = /* glsl */ `
${SEEN}
${UNFOLD}
uniform sampler2D uSky;
uniform float uOther, uGain, uPx;
attribute vec3 aLight;
varying vec3 vC;
void main() {
  float brighter, far;
  vec3 d = seen(position, uOther, brighter, far);
  float clear = 1.0 - 0.8 * textureLod(uSky, toSquare(position), 0.0).a;
  vec3 c = aLight * brighter * pow(vec3(clear), vec3(4.0, 6.0, 8.0));
  float light = max(c.r, c.g);
  vC = c * uGain * smoothstep(20.0, 90.0, far);
  gl_PointSize = uPx * (1.0 + clamp(0.23 * log(max(light, 1.0)), 0.0, 0.9));
  gl_Position = light * uGain < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * vec4(d * 10.0, 1.0);
  vec2 out_ = abs(gl_Position.xy / gl_Position.w);
  vC *= 1.0 - smoothstep(0.9, 1.0, max(out_.x, out_.y));
}`;
export const FS_FAR = /* glsl */ `
varying vec3 vC;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = dot(p, p);
  if (d > 1.0) discard;
  gl_FragColor = vec4(vC * (exp(-5.0 * d) - 0.0067), 1.0);
}`;

// aOf: other or not, how far its glare reaches, 1 for a circling star, its light.
// out_: these only grow dimmer there, or one would miss them passing.
// uAs: 0 = a point exactly as T5 draws it (POINT and FS_STAR in galaxyShaders.ts), 1 = close
// by. Quads, not points: a point is gone as soon as its middle leaves the window.
export const VS_NEAR = /* glsl */ `
${SEEN}
attribute vec3 aAt;
attribute vec4 aOf;
uniform float uGain, uAs, uGlare, uPx, uOthers;
uniform vec2 uViewport;
varying vec2 vPx, vSizes;
varying float vLight, vPoint;
void main() {
  float brighter, far;
  vec3 d = seen(aAt, aOf.x, brighter, far);
  far *= ${f(UNIT)};
  float glare = mix(aOf.y, uGlare, aOf.z) * uPx * clamp(pow(0.12 / far, 0.65), 0.4, 2.6);
  vSizes = vec2(0.02 * projectionMatrix[1][1] * uViewport.y / max(-d.z * far, 13.0), glare * min(1.25, pow(brighter, 0.4)));
  vPoint = uGain * (1.0 - uAs) * aOf.z;
  vLight = aOf.w * min(brighter, 6.0) * mix(uOthers, uGain * uAs, aOf.z) * smoothstep(0.008, 0.045, far);
  vPx = position.xy * max(vPoint > 0.0 ? vSizes.x : 0.0, vLight > 0.0 ? vSizes.y : 0.0);
  vec4 at = projectionMatrix * vec4(d * 10.0, 1.0);
  vec2 out_ = abs(at.xy / max(at.w, 1e-6));
  vLight *= 1.0 - 0.75 * aOf.z * smoothstep(0.65, 1.0, max(out_.x, out_.y));
  gl_Position = brighter < 0.02 || at.w <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : at + vec4(vPx / uViewport * 2.0 * at.w, 0.0, 0.0);
}`;
export const FS_NEAR = /* glsl */ `
varying vec2 vPx, vSizes;
varying float vLight, vPoint;
void main() {
  float r = length(vPx), d = r * r / (vSizes.x * vSizes.x);
  vec3 c = vec3(0.0);
  if (d < 1.0) c += vPoint * vec3(2.2, 3.6, 7.0) * (exp(-5.0 * d) - 0.0067);
  r /= vSizes.y;
  if (r < 1.0) c += vLight * (vec3(1.0, 0.98, 0.95) * 3.4 * exp(-138.0 * r * r) + vec3(0.42, 0.62, 1.0) * 0.85 * (exp(-27.7 * r * r) + pow(1.0 - r, 3.0) / (1.0 + 60.0 * r * r)));
  gl_FragColor = vec4(c, 1.0);
}`;
