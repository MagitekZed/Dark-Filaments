// galaxy/tapShaders.ts — GLSL for what a tap adds to the light of the disc: the places that were touched
// (tapTouches.ts), and in T6, where our galaxy is one of many, the waves of light that run through it from
// there or answer another galaxy (localGroup/tapping.ts). In T5 there are none.
//
// A tap adds no light of its own. What is there shines more, in its own color: blue in the arms,
// pink in the regions, amber in the middle. So nothing that is dark lights up, and at rest the
// disc is as it always is.

import { ARM } from '../arm/armMath';
import { PLACES } from './tapTouches';

/** At most this many waves run through the disc at once. */
export const WAVES = 4;
/** All of them together are nowhere brighter than this: in T6 one sees it from far away. */
export const WAVES_MOST = 2.3;

const f = (x: number) => x.toFixed(6);

/** For both kinds of shader, everywhere in T5. p is a place in the disc's own frame. */
export const WAVE_GLSL = /* glsl */ `
uniform vec4 uWave[${WAVES}];
uniform vec2 uWaveFront;
/** The light of the waves there. ragged: so far, in units, this place is out of step. */
float waveAt(vec3 p, float ragged) {
  float light = 0.0;
  for (int i = 0; i < ${WAVES}; i++) {
    if (uWave[i].w <= 0.0) continue;
    float d = length(vec3(p.x - uWave[i].x, p.y, p.z - uWave[i].y)) - uWave[i].z + ragged;
    d /= d > 0.0 ? uWaveFront.x : uWaveFront.y;
    light += uWave[i].w * exp(-d * d);
  }
  return min(light, ${f(WAVES_MOST)});
}
float waveAt(vec3 p) { return waveAt(p, 0.0); }
`;

/** For the disc itself. */
export const TOUCHED_GLSL = /* glsl */ `
uniform vec4 uPlace[${PLACES}];
/** 0 while nothing answers, which is nearly always. */
uniform float uAnswers;
${WAVE_GLSL}
/** How brightly a place answers that was touched. x: in the disc between the arms, y: in an arm,
 *  z: a pink region, w: dust. All but the region are drawn out the way an arm runs there. */
vec4 touchedAt(vec2 at) {
  vec4 light = vec4(0.0);
  for (int i = 0; i < ${PLACES}; i++) {
    vec4 t = uPlace[i];
    if (t.z <= 0.0) continue;
    float r = length(t.xy), out_ = 0.5 * log(max(dot(at, at), 1e-4) / (r * r)), round_ = atan(at.y * t.x - at.x * t.y, dot(at, t.xy));
    vec2 d = r * vec2(round_ * ${f(Math.cos(ARM.pitch))} + out_ * ${f(Math.sin(ARM.pitch))}, out_ * ${f(Math.cos(ARM.pitch))} - round_ * ${f(Math.sin(ARM.pitch))});
    // A region is small, and dust gets darker: the arm around them answers, too.
    if (t.w > 1.5) light.y += (t.w < 2.5 ? 0.6 : 1.0) * t.z * exp(-dot(d / vec2(0.9, 0.55), d / vec2(0.9, 0.55)));
    d /= t.w < 0.5 ? vec2(1.2, 0.65) : t.w < 1.5 ? vec2(0.95, 0.42) : t.w < 2.5 ? vec2(0.24) : vec2(0.62, 0.17);
    float here = t.z * exp(-dot(d, d));
    light += here * vec4(t.w < 0.5, t.w > 0.5 && t.w < 1.5, t.w > 1.5 && t.w < 2.5, t.w > 2.5);
  }
  return min(light, vec4(1.0));
}
/** What a color has most of, 0 to 1 each. White has it all, but it counts for less. */
vec3 ownColor(vec3 c) {
  vec3 own = c / max(max(c.r, max(c.g, c.b)), 1e-5);
  return own * (1.0 - 0.45 * min(own.r, min(own.g, own.b)));
}
`;
