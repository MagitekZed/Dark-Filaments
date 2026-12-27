// solar/sunShaders.ts — the face of the player's star, and the corona around it.

import { SUN_TOUCHES } from './touches';

/** How many flares can be going at once, the sun's own and those of taps, and how far out
 *  the corona is drawn. */
export const OWN_FLARES = 3, FLARES = OWN_FLARES + SUN_TOUCHES, CORONA_REACH = 6;

/** How often noise is laid over itself. It never changes, but with a number in the shader Direct3D writes
 *  all of it out and takes half a second for the sun alone. Whoever calls fbm() passes it on. */
export const OCTAVES = { value: 4 };
export const NOISE_GLSL = /* glsl */ `
uniform int uOctaves;
float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1) * 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
float fbm(vec3 x) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < uOctaves; i++) { v += a * noise(x); x *= 2.0; a *= 0.5; }
  return v;
}
`;

// Noise that boils: every point of its lattice rises and sinks in a rhythm of its own, so
// a cell swells and dies where it is. The finer it is, the faster.
const BOIL_GLSL = /* glsl */ `
float lift(vec3 i, float t) {
  float h = hash(i);
  return abs(fract(h + t * (0.6 + 0.8 * fract(h * 57.0))) * 2.0 - 1.0);
}
float boil(vec3 x, float t) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(lift(i, t), lift(i + vec3(1, 0, 0), t), f.x), mix(lift(i + vec3(0, 1, 0), t), lift(i + vec3(1, 1, 0), t), f.x), f.y),
    mix(mix(lift(i + vec3(0, 0, 1), t), lift(i + vec3(1, 0, 1), t), f.x), mix(lift(i + vec3(0, 1, 1), t), lift(i + vec3(1, 1, 1), t), f.x), f.y),
    f.z);
}
float boils(vec3 x, float t) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < uOctaves; i++) { v += a * boil(x, t); x *= 2.0; a *= 0.5; t *= 1.5; }
  return v;
}
`;

export const FACE_VERT = /* glsl */ `
varying vec3 vAt, vOut, vPosition;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vPosition = world.xyz;
  vAt = position;
  vOut = mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

// Bright cells well up and sink back into dark lanes, and currents curl the pattern
// around as it changes, so it churns where it is and does not slide over the ball.
export const FACE_FRAG = /* glsl */ `
uniform float uBoil, uLit, uBrightness;
uniform vec4 uFlares[${FLARES}];
varying vec3 vAt, vOut, vPosition;
${NOISE_GLSL}${BOIL_GLSL}
void main() {
  vec3 at = normalize(vAt), p = at * 3.5;
  float t = uBoil;
  vec3 current = vec3(boil(p * 0.8, 0.06 * t), boil(p * 0.8 + 17.0, 0.06 * t), boil(p * 0.8 + 41.0, 0.06 * t)) - 0.5;
  vec3 curl = vec3(boil(p * 1.9 + 2.0 * current, 0.10 * t), boil(p * 1.9 + 2.0 * current + 23.0, 0.10 * t), 0.5) - 0.5;
  vec3 carried = p + 1.5 * current + 0.55 * curl.xyx;

  float cells = boils(carried, 0.07 * t);
  float grain = boils(carried * 2.8 + 1.2 * curl, 0.15 * t);
  float surface = 0.65 * (cells + grain);
  float welling = smoothstep(0.48, 0.86, boil(p * 0.75 + 0.8 * current + 7.0, 0.05 * t));
  surface += 0.09 * welling;

  vec3 dark = mix(vec3(0.086, 0.024, 0.009), vec3(0.176, 0.060, 0.018), uLit);
  vec3 mid = mix(vec3(0.886, 0.242, 0.040), vec3(0.930, 0.445, 0.090), uLit);
  vec3 hot = mix(vec3(1.0, 0.578, 0.130), vec3(1.0, 0.848, 0.580), uLit);
  vec3 col = mix(dark, mid, smoothstep(0.36, 0.52, surface));
  col = mix(col, hot, smoothstep(0.58, mix(0.78, 0.86, uLit), surface));

  // Lit, it is so bright that only deeper lanes still show.
  col *= mix(1.0, mix(0.55, 1.12, smoothstep(0.40, 0.72, surface)), uLit);

  // Sunspots: large, and slow to change.
  float spots = fbm(p * 0.55 + vec3(0.008, 0.005, 0.006) * t);
  col *= mix(0.3, 1.0, smoothstep(0.16, 0.30, spots));

  float facing = clamp(dot(normalize(vOut), normalize(cameraPosition - vPosition)), 0.0, 1.0);
  col *= mix(0.62, 1.0, smoothstep(0.0, 0.55, facing));
  col *= uBrightness * (1.0 + 0.38 * welling * smoothstep(0.5, 0.75, surface));

  // A flare: a small white-hot place with a wider glow, ragged like the plasma it is in.
  for (int i = 0; i < ${FLARES}; i++) {
    float away = 1.0 - dot(at, uFlares[i].xyz);
    float heat = 2.6 * exp(-away * (110.0 + 130.0 * (0.7 - surface))) + 0.45 * exp(-away * 16.0) * smoothstep(0.35, 0.75, surface);
    col += mix(vec3(1.0, 0.55, 0.22), vec3(1.0, 0.86, 0.66), uLit) * heat * uFlares[i].w;
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

// The corona, on a card that always faces the camera; the star hides the middle of it.
export const CORONA_VERT = /* glsl */ `
varying vec2 vAt;
void main() {
  vAt = position.xy * ${CORONA_REACH.toFixed(1)};
  vec4 seen = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  seen.xy += vAt * length(modelMatrix[0].xyz);
  gl_Position = projectionMatrix * seen;
}
`;

// Longest over the equator, in rays that lean and change. Their light is on its way
// outward, and a flare at the edge lights up what is above it.
export const CORONA_FRAG = /* glsl */ `
uniform float uBoil, uRays;
uniform vec3 uColor;
uniform vec4 uFlares[${FLARES}];
varying vec2 vAt;
${NOISE_GLSL}
void main() {
  float t = uBoil, r = length(vAt), a = atan(vAt.y, vAt.x);
  vec2 way = vAt / max(r, 1e-3);
  float height = max(0.0, r - 1.0);
  float ray = 0.44 + 0.17 * sin(5.0 * a + 0.05 * t + 0.6 * sin(3.0 * a - 0.07 * t)) + 0.13 * sin(13.0 * a - 0.06 * t + 1.4 * sin(2.0 * a + 0.04 * t))
    + 0.09 * sin(29.0 * a + 0.09 * t + 2.0 * sin(4.0 * a)) + 0.12 * cos(2.0 * a);
  ray *= 0.8 + 0.4 * noise(vec3(way * 2.4, 0.22 * t));
  float outward = 0.62 + 0.76 * noise(vec3(way * 5.0, 1.7 * height - 0.55 * t));
  float glow = 0.62 * exp(-height / (0.08 + 0.14 * uRays)) * mix(1.0, outward, 0.5)
    + 0.42 * exp(-height / (0.10 + 1.7 * uRays * ray * ray * ray)) * outward;
  for (int i = 0; i < ${FLARES}; i++) {
    vec2 off = vAt - 1.08 * (viewMatrix * vec4(uFlares[i].xyz, 0.0)).xy;
    glow += 0.8 * uFlares[i].w * exp(-dot(off, off) * 7.0);
  }
  gl_FragColor = vec4(uColor * glow * (1.0 - smoothstep(3.5, ${CORONA_REACH.toFixed(1)}, r)), 1.0);
}
`;
