// solar/magnetopause.ts — how the wind goes around a planet with a magnetic field. PURE.
//
// An even flow with a source of flow in it. Between them they leave a hollow, blunt
// towards the wind and open behind: r = 1 / cos(angle / 2) from the sunward side, which
// is also the shape fitted to spacecraft crossings of the Earth's. One unit is the
// distance from the planet to its nose; x points away from the sun, h is the distance
// from the axis.

export const hollowRadius = (angleFromSun: number) => 1 / Math.cos(angleFromSun / 2);

export const FLOW = {
  /** Where a speck starts, and the widest of the lines it can follow. */
  from: -4.2,
  widest: 2.6,
  /** Seconds from start to end, at one unit a second far from the planet. */
  seconds: 13,
  lines: 24,
  steps: 96,
};

/** Wind specks at even times along lines ever farther from the axis: (x, h) pairs, one
 *  row per line. */
export function windLines(): Float32Array {
  const { from, widest, seconds, lines, steps } = FLOW;
  const out = new Float32Array(lines * steps * 2);
  const SUB = 8, dt = seconds / (steps - 1) / SUB;
  for (let l = 0; l < lines; l++) {
    const far = 0.05 + (widest - 0.05) * (l / (lines - 1));
    let x = from, h = far;
    // The flow is already a little spread this close in: start on the line that was
    // `far` from the axis at infinity.
    for (let k = 0; k < 20; k++) h = Math.sqrt(far * far + 2 * (1 + x / Math.hypot(x, h)));
    for (let s = 0; s < steps; s++) {
      out[(l * steps + s) * 2] = x;
      out[(l * steps + s) * 2 + 1] = h;
      for (let k = 0; k < SUB; k++) {
        const r3 = Math.hypot(x, h) ** 3;
        const mx = x + (1 + x / r3) * (dt / 2), mh = h + (h / r3) * (dt / 2), m3 = Math.hypot(mx, mh) ** 3;
        x += (1 + mx / m3) * dt;
        h += (mh / m3) * dt;
      }
    }
  }
  return out;
}
