// make/layout.mjs — where what is to lie. The places are those of the scene (../../scene.ts).

import { powerOf, waves } from './gravity.mjs';

/** The box: its side, and the place in the scene its middle has. */
export const L = 64, MIDDLE = [0.5, 1, -6];
export const toBox = (p) => p.map((c, i) => c - MIDDLE[i] + L / 2);
export const toScene = (p) => p.map((c, i) => c + MIDDLE[i] - L / 2);

/** Far ones are drawn nearer. Seen from us, Centaurus stands about before Shapley, as in the sky (17 degrees beside it, in truth
 *  9). Coma and Perseus stand where an upright phone shows them above the open list, and that is not their true direction:
 *  47 and 71 degrees beside Shapley, in the sky 61 and 152. For the trial only; T8 has to settle it. */
export const KNOTS = {
  'Shapley Supercluster': [4, 11, -7],
  'Centaurus Cluster': [-1.3, -3.7, 2],
  us: [-3.6, -8, 5],
  'Coma Cluster': [5.6, -6.4, -6],
  'Perseus Cluster': [0.1, -11.5, -3],
};
/** Our thread, from Shapley to us. */
export const THREAD = [KNOTS['Shapley Supercluster'], [4.3, 7.6, -5.4], [3.5, 3.6, -3.4], [1.6, -0.3, -0.8], KNOTS['Centaurus Cluster'], [-2.7, -6, 3.7], KNOTS.us];

const unit = (v) => v.map((c) => c / Math.hypot(...v)), cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];

/** Told where to be, a knot still ends a little beside it. So it is told to begin as much on the other side (aim.mjs). */
export const LEAD = { 'Shapley Supercluster': [1.9, -0.6, -0.5], 'Perseus Cluster': [-0.59, 0.36, -0.53] };

/** What is told: each knot, the thread, and in the sight through the two voids nearly nothing. */
export function told(moved = LEAD) {
  const list = [], put = (at, is, over, name) => list.push({ at: toBox(at.map((c, i) => c - (moved[name]?.[i] ?? 0))), is, over, name });
  put(KNOTS['Shapley Supercluster'], 4.4, 2.3, 'Shapley Supercluster');
  put(KNOTS['Centaurus Cluster'], 3.8, 1.3, 'Centaurus Cluster');
  put(KNOTS.us, 2.8, 0.9, 'us');
  put(KNOTS['Coma Cluster'], 3.8, 1.3, 'Coma Cluster');
  put(KNOTS['Perseus Cluster'], 3.8, 1.2, 'Perseus Cluster');
  for (const i of [1, 2, 3, 5]) put(THREAD[i], 2.6, 1, `thread ${i}`);
  // None of these drifts away, or not across the thread.
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  for (const [name, at] of Object.entries(KNOTS)) for (const along of [X, Y, Z]) list.push({ at: toBox(at.map((c, i) => c - (moved[name]?.[i] ?? 0))), is: 0, over: 1, along });
  for (const i of [1, 2, 3, 5]) {
    const way = unit(THREAD[i + 1].map((c, d) => c - THREAD[i - 1][d])), side = unit(cross(way, Z));
    for (const along of [side, cross(way, side)]) list.push({ at: toBox(THREAD[i]), is: 0, over: 1, along });
  }
  // Along the sight of an upright phone, whose eye is at 40.
  const sight = (x, y, z) => [x * (40 - z) / 40, y * (40 - z) / 40, z];
  for (const [x, y] of [[-5, 7], [-4.4, 1.5], [-1.5, 11]]) for (const z of [8, 2, -4, -10]) put(sight(x, y, z), -2.1, 2.4);
  for (const [x, y] of [[6.8, 0.5], [5, -4.4], [10.5, 5]]) for (const z of [9, 3, -3, -9]) put(sight(x, y, z), -2.1, 2.4);
  // What stands right beside Shapley for the eye, far before it or far behind: our thread would seem to go on there once
  // Shapley is gone.
  for (const [x, y, z] of [[6.8, 11.6, 9], [6.8, 11.6, 5], [5.1, 9.1, -30]]) put(sight(x, y, z), -2.1, 2.4);
  return list;
}

export const SHAPE = { slope: -1.4, cut: 0.75, long: 20, sigma: 2.4 };
/** As strong as `sigma` says, whatever the slope. */
export function strengthOf(shape) {
  const { cut, sigma } = shape, k0 = (2 * Math.PI) / L, far = Math.ceil(3.2 / (cut * k0));
  let sum = 0;
  for (let z = -far; z <= far; z++) for (let y = -far; y <= far; y++) for (let x = -far; x <= far; x++) {
    const k2 = k0 * k0 * (x * x + y * y + z * z);
    sum += powerOf(shape, k2);
  }
  return sigma ** 2 / sum;
}
export const wavesOf = (n, seed, moved, shape = SHAPE) => waves({ n, L, seed, shape, strength: strengthOf(shape), told: told(moved) });
