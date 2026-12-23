// solar/orbits.ts — where the far worlds go, and how far our wind does. PURE.
//
// Lengths are the solar system's own units (the Earth's path is 5.9), stylized but in
// the true order. Angles run the way every planet here goes: (cos, sin) onto (x, z).

const TURN = Math.PI * 2;
const DEG = Math.PI / 180;

/** A path as the drawing needs it: center + a cos E + b sin E. */
export interface Path {
  center: readonly [number, number, number];
  a: readonly [number, number, number];
  b: readonly [number, number, number];
}

export const roundPath = (radius: number): Path => ({ center: [0, 0, 0], a: [radius, 0, 0], b: [0, 0, radius] });

export function pointOn({ center, a, b }: Path, e: number): [number, number, number] {
  const c = Math.cos(e), s = Math.sin(e);
  return [center[0] + a[0] * c + b[0] * s, center[1] + a[1] * c + b[1] * s, center[2] + a[2] * c + b[2] * s];
}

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

export const PLUTO_PATH: Path = (() => {
  const size = (NEAREST + FARTHEST) / 2, out = (FARTHEST - NEAREST) / 2 / size;
  const inPlane = (u: number): [number, number, number] => [
    Math.cos(CLIMBS_AT) * Math.cos(u) - Math.sin(CLIMBS_AT) * Math.sin(u) * Math.cos(TILT),
    Math.sin(u) * Math.sin(TILT),
    Math.sin(CLIMBS_AT) * Math.cos(u) + Math.cos(CLIMBS_AT) * Math.sin(u) * Math.cos(TILT),
  ];
  const long = inPlane(NEAREST_AT), wide = inPlane(NEAREST_AT + TURN / 4);
  const times = (v: readonly number[], k: number) => v.map((x) => x * k) as [number, number, number];
  return { center: times(long, -size * out), a: times(long, size), b: times(wide, size * Math.sqrt(1 - out * out)) };
})();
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
// Flatter than the real one, so that its edge is in the picture.

/** The way the sun is going. */
export const BOW = [0.98, 0, 0.199] as const;
const NOSE = 18.6, FLANK = 19.6, TAIL = 25, HALF_HEIGHT = 7.0, BLUNT = 2.3;

/** How far out it is in a direction (a unit vector). */
export function heliopauseRadius(x: number, y: number, z: number): number {
  const ahead = x * BOW[0] + z * BOW[2], behind = Math.max(-ahead, 0);
  const across = NOSE + (FLANK - NOSE) * (1 - ahead) + (TAIL + NOSE - 2 * FLANK) * behind * behind;
  return Math.pow(Math.pow(Math.hypot(x, z) / across, BLUNT) + Math.pow(Math.abs(y) / HALF_HEIGHT, BLUNT), -1 / BLUNT);
}

const f = (x: number) => x.toFixed(4);

/** heliopauseRadius() for the GPU. */
export const HELIOPAUSE_GLSL = /* glsl */ `
float heliopause(vec3 dir) {
  float ahead = dot(dir, vec3(${BOW.map(f).join(', ')})), behind = max(-ahead, 0.0);
  float across = ${f(NOSE)} + ${f(FLANK - NOSE)} * (1.0 - ahead) + ${f(TAIL + NOSE - 2 * FLANK)} * behind * behind;
  return pow(pow(length(dir.xz) / across, ${f(BLUNT)}) + pow(abs(dir.y) / ${f(HALF_HEIGHT)}, ${f(BLUNT)}), ${f(-1 / BLUNT)});
}
`;
