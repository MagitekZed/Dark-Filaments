// solar/orbits.ts — where the comet and the far worlds go, and how far our wind does.
// PURE.
//
// Lengths are the solar system's own units (the Earth's path is 5.9), stylized but in
// the true order. Angles run the way every planet here goes: (cos, sin) onto (x, z).

import { STAR_SWELL } from '../../sceneParams';

const TURN = Math.PI * 2;
const DEG = Math.PI / 180;

/** A path as the drawing needs it: center + a cos E + b sin E. */
export interface Path {
  center: readonly [number, number, number];
  a: readonly [number, number, number];
  b: readonly [number, number, number];
}

export const roundPath = (radius: number): Path => ({ center: [0, 0, 0], a: [radius, 0, 0], b: [0, 0, radius] });

/** Puts `out` where the path is at an angle. */
export function pointOn<Out extends { x: number; y: number; z: number }>({ center, a, b }: Path, e: number, out: Out): Out {
  const c = Math.cos(e), s = Math.sin(e);
  out.x = center[0] + a[0] * c + b[0] * s;
  out.y = center[1] + a[1] * c + b[1] * s;
  out.z = center[2] + a[2] * c + b[2] * s;
  return out;
}

/** An ellipse with the sun at one focus. `towards` gives the direction at an angle from
 *  its nearest point. */
function ellipse(nearest: number, farthest: number, towards: (u: number) => [number, number, number]): Path {
  const size = (nearest + farthest) / 2, out = (farthest - nearest) / 2 / size;
  const times = (v: readonly number[], k: number) => v.map((x) => x * k) as [number, number, number];
  const long = towards(0), wide = towards(TURN / 4);
  return { center: times(long, -size * out), a: times(long, size), b: times(wide, size * Math.sqrt(1 - out * out)) };
}

// ── the comet ───────────────────────────────────────────────────────────────
//
// In past Mercury and out beyond the far belt. Its far end stays well short of where
// the camera circles.

const COMET_TILT = 24 * DEG, COMET_NEAREST_AT = 34 * DEG;

export const COMET = {
  path: ellipse(2.4, 19.6, (u) => [
    Math.cos(COMET_NEAREST_AT + u),
    Math.sin(COMET_NEAREST_AT + u) * Math.sin(COMET_TILT),
    Math.sin(COMET_NEAREST_AT + u) * Math.cos(COMET_TILT),
  ]),
  seconds: 220,
  startAngle: -1.2,
};

// ── Neptune and Pluto ───────────────────────────────────────────────────────
//
// Three turns of Neptune's take as long as two of Pluto's. The angle from where
// the path climbs through the plane to its nearest point is Pluto's real one, so the
// stretch inside Neptune's path is also well above it. (Its real tilt is 17 degrees.)

const PLUTO_SECONDS = 540;
const NEAREST = 14.0, FARTHEST = 17.4;
const TILT = 10 * DEG, CLIMBS_AT = 40 * DEG, NEAREST_AT = 113.8 * DEG;
/** Where in its year Pluto is when the clock starts, as a fraction. */
const START = 0.86;

export const NEPTUNE = {
  radius: 14.8,
  seconds: (PLUTO_SECONDS * 2) / 3,
  // A quarter turn behind when Pluto is nearest the sun, and so, one and a half of its
  // own turns later, a quarter turn ahead: that is what the resonance holds in place.
  startAngle: CLIMBS_AT + NEAREST_AT - TURN / 4 - START * 1.5 * TURN,
};

export const PLUTO_PATH = ellipse(NEAREST, FARTHEST, (u) => {
  const c = Math.cos(NEAREST_AT + u), s = Math.sin(NEAREST_AT + u);
  return [
    Math.cos(CLIMBS_AT) * c - Math.sin(CLIMBS_AT) * s * Math.cos(TILT),
    s * Math.sin(TILT),
    Math.sin(CLIMBS_AT) * c + Math.cos(CLIMBS_AT) * s * Math.cos(TILT),
  ];
});
const PLUTO_OUT = (FARTHEST - NEAREST) / (FARTHEST + NEAREST);

export const neptuneAngle = (t: number) => NEPTUNE.startAngle + (t / NEPTUNE.seconds) * TURN;

/** Where Pluto is on its path: Kepler's equation, a few steps of it. */
export function plutoAnomaly(t: number): number {
  const mean = (t / PLUTO_SECONDS + START) * TURN;
  let e = mean + PLUTO_OUT * Math.sin(mean);
  for (let k = 0; k < 3; k++) e -= (e - PLUTO_OUT * Math.sin(e) - mean) / (1 - PLUTO_OUT * Math.cos(e));
  return e;
}

// ── the heliopause ──────────────────────────────────────────────────────────
//
// Blunt and near where the sun moves into the gas between the stars, drawn out behind.
// Close to the sun it is drawn flatter than the real one, so that its edge is in the
// picture. As the camera leaves for T2, and the sun swells, it rounds out to a bubble.

/** The way the sun is going. */
export const BOW = [0.98, 0, 0.199] as const;
const NOSE = 18.6, FLANK = 19.6, TAIL = 25, BLUNT = 2.3;
const HALF_HEIGHT = { near: 7, far: 15 };

/** How far out it is in a direction (a unit vector), at its flattest. */
export function heliopauseRadius(x: number, y: number, z: number): number {
  const ahead = x * BOW[0] + z * BOW[2], behind = Math.max(-ahead, 0);
  const across = NOSE + (FLANK - NOSE) * (1 - ahead) + (TAIL + NOSE - 2 * FLANK) * behind * behind;
  return Math.pow(Math.pow(Math.hypot(x, z) / across, BLUNT) + Math.pow(Math.abs(y) / HALF_HEIGHT.near, BLUNT), -1 / BLUNT);
}

const f = (x: number) => x.toFixed(4);

/** heliopauseRadius() for the GPU. uSwell: how many times its own size the sun is drawn. */
export const HELIOPAUSE_GLSL = /* glsl */ `
uniform float uSwell;
float heliopause(vec3 dir) {
  float height = mix(${f(HALF_HEIGHT.near)}, ${f(HALF_HEIGHT.far)}, (uSwell - 1.0) / ${f(STAR_SWELL - 1)});
  float ahead = dot(dir, vec3(${BOW.map(f).join(', ')})), behind = max(-ahead, 0.0);
  float across = ${f(NOSE)} + ${f(FLANK - NOSE)} * (1.0 - ahead) + ${f(TAIL + NOSE - 2 * FLANK)} * behind * behind;
  return pow(pow(length(dir.xz) / across, ${f(BLUNT)}) + pow(abs(dir.y) / height, ${f(BLUNT)}), ${f(-1 / BLUNT)});
}
`;
