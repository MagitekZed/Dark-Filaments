// components/streak.ts — a star's own light, drawn out a short way behind it along the path
// it came by: how the motion of single stars is shown in T2 and T3. PURE.
//
// Each is a flat strip that turns to face the camera, brightest at its star and gone at its
// end, soft on both sides.

import { AdditiveBlending, Color, DoubleSide, MathUtils } from 'three';

/** Goes in front of a vertex shader for a 1 x 1 plane. streak() puts the corner in place;
 *  both ends are given as the camera sees them. `wide` is its half-width in world units, `least`
 *  the same in half window heights: far away it gets no thinner. */
export const STREAK_VERT = /* glsl */ `
#define LONGEST 0.32
#define WIDEST 0.012
varying vec2 vAt;
varying float vShown;
void streak(vec3 star, vec3 end, float wide, float least) {
  float along = position.y + 0.5, across = position.x * 6.0;
  vec4 a = projectionMatrix * vec4(star, 1.0), b = projectionMatrix * vec4(end, 1.0);
  // Measured in half the window's height.
  vec2 shape = vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.0), way = (a.xy / a.w - b.xy / b.w) * shape;
  float len = length(way);
  way /= max(len, 1e-5);
  // That of a star close by would be a beam across the picture.
  vec4 at = mix(a, b, (1.0 - along) * min(1.0, LONGEST / max(len, 1e-5)));
  float width = clamp(wide * mix(0.75, 1.0, along) * projectionMatrix[1][1] / at.w, least, WIDEST);
  at.xy += vec2(-way.y, way.x) / shape * across * width * at.w;
  vAt = vec2(across, along);
  // Seen end on, or from very far away, it would be a second star on top of the first. One
  // that reaches behind the camera has no end to draw.
  vShown = smoothstep(1.5, 5.0, len / width) * smoothstep(1.0, 4.0, min(a.w, b.w));
  gl_Position = vShown > 0.0 ? at : vec4(2.0, 2.0, 2.0, 1.0);
}
`;

/** The light at a point of the strip. */
export const STREAK_FRAG = /* glsl */ `
varying vec2 vAt;
varying float vShown;
float streakLight() {
  float along = clamp(vAt.y, 0.0, 1.0);
  return exp(-vAt.x * vAt.x) * along * along * clamp(vShown, 0.0, 1.0);
}
`;

export const STREAK_MATERIAL = { transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending } as const;

const WARM = new Color(1, 0.8, 0.56), HOT = new Color(0.7, 0.82, 1.05);
/** The light of a T2 star, by its temperature (0..1, as in Star.tsx). */
export const starLight = (temperature: number): Color => WARM.clone().lerp(HOT, MathUtils.smoothstep(temperature, 0.3, 0.85));
