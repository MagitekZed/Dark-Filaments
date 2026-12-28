// components/steady.ts — so that small stars do not twinkle as they move. One of two pixels gives three times as much
// light on the middle of a pixel as between four of them.

/** For a vertex shader, with `uHalf: HALF` (stage/drawing.ts). steady(), called last, gives a point the same light
 *  everywhere. `sharp`: the light of a point falls off as exp(-sharp * r * r), r in widths of it. */
export const steady = (sharp: number) => /* glsl */ `
uniform vec2 uHalf;
vec2 steadyLight(vec2 off, float a) { return exp(-a * off * off) + exp(-a * (1.0 - off) * (1.0 - off)) + exp(-a * (1.0 + off) * (1.0 + off)); }
void steady() {
  if (gl_PointSize > 4.0) return;
  vec2 off = abs(fract((gl_Position.xy / gl_Position.w + 1.0) * uHalf) - 0.5);
  float a = ${sharp.toFixed(1)} / (gl_PointSize * gl_PointSize);
  vec2 light = steadyLight(off, a);
  vC *= 3.14159 / (a * light.x * light.y);
}`;
/** For the stars of T6 (FS_STAR in galaxyShaders.ts). */
export const STEADY = steady(20);
