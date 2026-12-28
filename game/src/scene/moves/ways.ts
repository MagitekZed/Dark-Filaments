// moves/ways.ts — where the eye is in T6: the two resting views, the arrival from T5 and the
// crossing over Andromeda, for any window shape. PURE: no three.js, no state, no clock.
//
// Places are in the scene's units (one unit is one of T5's, 13 kpc between galaxies), in T5's own
// frame, so the arrival begins exactly where T5 rests.
//
// Unit-tested in src/test/engine/t6_ways.test.ts.
//
// The upright phone and the wide window share one place for the eye. What differs is how the
// view is rolled about its own axis (in space nothing is up) and how wide the lens is: what
// stands above one another on a phone stands side by side on a wide window. Shapes between
// them are rolled part of the way.

export type V3 = readonly [number, number, number];
type Q = readonly [number, number, number, number];
export interface View { eye: V3; to: V3; up: V3; fov: number }
interface Pose { eye: V3; q: Q; fov: number }

// ── a little vector math ──
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a: V3, b: V3): V3 => add(a, b, -1);
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const times = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const unit = (a: V3) => times(a, 1 / len(a));
const product = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const clamp = (x: number) => Math.min(1, Math.max(0, x));

/** The turn that takes x, y, z to right, up and back. */
function turnOf(v: View): Q {
  const f = unit(sub(v.to, v.eye)), r = unit(product(f, v.up)), u = product(r, f), b = times(f, -1);
  const m = r[0] + u[1] + b[2];
  if (m > 0) { const s = 2 * Math.sqrt(m + 1); return [(u[2] - b[1]) / s, (b[0] - r[2]) / s, (r[1] - u[0]) / s, s / 4]; }
  if (r[0] > u[1] && r[0] > b[2]) { const s = 2 * Math.sqrt(1 + r[0] - u[1] - b[2]); return [s / 4, (u[0] + r[1]) / s, (b[0] + r[2]) / s, (u[2] - b[1]) / s]; }
  if (u[1] > b[2]) { const s = 2 * Math.sqrt(1 + u[1] - r[0] - b[2]); return [(u[0] + r[1]) / s, s / 4, (b[1] + u[2]) / s, (b[0] - r[2]) / s]; }
  const s = 2 * Math.sqrt(1 + b[2] - r[0] - u[1]);
  return [(b[0] + r[2]) / s, (b[1] + u[2]) / s, s / 4, (r[1] - u[0]) / s];
}
function turned(q: Q, v: V3): V3 {
  const a: V3 = [q[0], q[1], q[2]], t = times(product(a, v), 2);
  return add(add(v, t, q[3]), product(a, t));
}
function slerp(a: Q, b: Q, t: number): Q {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const s = d < 0 ? -1 : 1;
  d = Math.min(1, d * s);
  const w = Math.acos(d), k = w < 1e-4 ? 1 - t : Math.sin((1 - t) * w) / Math.sin(w), l = (w < 1e-4 ? t : Math.sin(t * w) / Math.sin(w)) * s;
  const q: Q = [a[0] * k + b[0] * l, a[1] * k + b[1] * l, a[2] * k + b[2] * l, a[3] * k + b[3] * l], n = Math.hypot(...q);
  return [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
}
const poseOf = (v: View): Pose => ({ eye: v.eye, q: turnOf(v), fov: v.fov });
const viewOf = ({ eye, q, fov }: Pose): View => ({ eye, to: add(eye, turned(q, [0, 0, -1]), 40), up: turned(q, [0, 1, 0]), fov });
/** Turns `v` the way unit `a` is turned to unit `b`, `t` of it. */
function swing(v: V3, a: V3, b: V3, t: number): V3 {
  const axis = product(a, b), s = len(axis);
  if (s < 1e-6) return v;
  const angle = Math.atan2(s, dot(a, b)) * t, n = times(axis, 1 / s), c = Math.cos(angle);
  return add(add(times(v, c), product(n, v), Math.sin(angle)), n, dot(n, v) * (1 - c));
}
/** The turn of an eye at `eye` that looks straight at `center`, with `top` up. */
const facing = (eye: V3, center: V3, top: V3): Q => turnOf({ eye, to: center, up: top, fov: 0 });
const undo = (q: Q): Q => [-q[0], -q[1], -q[2], q[3]];
const after = (a: Q, b: Q): Q => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
/** From one place to another about a center: its direction turns evenly and its distance grows by
 *  the same factor all the time, which is what makes a long way feel like one motion. `out`: how much of the
 *  distance is gone, if that goes ahead of the turn or behind it. */
function about(center: V3, a: V3, b: V3, t: number, out = t): V3 {
  const p = sub(a, center), q = sub(b, center), near = len(p), far = len(q);
  return add(center, swing(times(p, 1 / near), times(p, 1 / near), times(q, 1 / far), t), near * (far / near) ** out);
}

// ── speed over time ──
/** 0 to 1 over 0 to 1. The speed rises softly for `rise` of the time, stays, and falls softly for
 *  `fall` of it. Neither speed nor acceleration ever jumps. */
export function glide(x: number, rise: number, fall: number): number {
  const t = clamp(x), top = 1 / (1 - (rise + fall) / 2);
  const up = (s: number, w: number) => (s - (w / Math.PI) * Math.sin((Math.PI * s) / w)) / 2;
  if (t < rise) return top * up(t, rise);
  if (t <= 1 - fall) return top * (t - rise / 2);
  return 1 - top * up(1 - t, fall);
}
const during = (t: number, from: number, to: number, rise: number, fall: number) => glide((t - from) / (to - from), rise, fall);

// ── the places ──
/** Andromeda's middle and the axis of its disc, as components/localGroup draws it. */
export const ANDROMEDA: V3 = [50.8219, 29.7819, -10.3853];
export const ANDROMEDA_AXIS: V3 = [-0.55899, 0.67894, 0.476];
const US: V3 = [0, 0, 0];

interface Shapes { tall: View; wide: View }
/** A phone (412 x 915) and a wide window (16 : 9). */
const TALL = Math.log(412 / 915), WIDE = Math.log(16 / 9);

const PLACES: Record<'P0' | 'P1' | 'P2', Shapes> = {
  // Across the dark: Andromeda above, ours below, and between them room for the largest line.
  P0: {
    tall: { eye: [89.64, 7.86, -69.35], to: [63.26, 13.28, -39.78], up: [0.4757, 0.8369, 0.2709], fov: 48.31 },
    wide: { eye: [73.6, 22.1, -79.32], to: [55.95, 18.8, -43.58], up: [0.7556, 0.503, 0.4195], fov: 50.26 },
  },
  // Behind Andromeda and under its disc, with ours past its far edge.
  P1: {
    tall: { eye: [82.61, 31.24, -17.22], to: [43.85, 28.26, -7.79], up: [-0.089, 0.9947, -0.0512], fov: 53.99 },
    wide: { eye: [81.52, 32.15, -19.83], to: [43.24, 29.97, -8.42], up: [0.265, 0.2384, 0.9343], fov: 33.86 },
  },
  // Over its disc, with ours between it and Triangulum. As a visit begins NGC 604 is just inside the upper edge: on a
  // phone under the numbers, on a wide window where the open menu begins. From there it goes round with Triangulum,
  // for a part of the way behind that menu.
  P2: {
    tall: { eye: [66.13, 49.65, -7.49], to: [31.92, 28.93, -6.75], up: [-0.5002, 0.8339, 0.2333], fov: 60.79 },
    wide: { eye: [65.58, 50.84, -7.75], to: [32.21, 28.78, -7.24], up: [0.0821, 0.0665, 0.9944], fov: 36 },
  },
};

function placeFor(which: keyof typeof PLACES, aspect: number): Pose {
  const { tall, wide } = PLACES[which], w = clamp((Math.log(aspect) - TALL) / (WIDE - TALL)), a = poseOf(tall), b = poseOf(wide);
  let fov = mix(a.fov, b.fov, w);
  // A window narrower than the phone still shows as much from side to side.
  const least = 412 / 915;
  if (aspect < least) fov = (2 * Math.atan((Math.tan((fov * Math.PI) / 360) * least) / aspect) * 180) / Math.PI;
  return { eye: mix3(a.eye, b.eye, w), q: slerp(a.q, b.q, w), fov };
}

/** At rest the view swings a little about Andromeda and back, so that what is near slides against what
 *  is far: degrees to a side, and seconds for one full swing. */
export const SWAY = { round: { degrees: 2, seconds: 170 }, up: { degrees: 1, seconds: 113 }, sets: 12 } as const;
/** A resting view, `seconds` after the eye has come to it. With less movement it stays at 0. */
export function rest(which: 'P1' | 'P2', aspect: number, seconds = 0): View {
  const p = placeFor(which, aspect), sets = glide(seconds / SWAY.sets, 0.5, 0.5);
  if (!sets) return viewOf(p);
  const swings = (o: { degrees: number; seconds: number }) => ((o.degrees * Math.PI) / 180) * Math.sin((2 * Math.PI * seconds) / o.seconds) * sets;
  const view = viewOf(p), out = unit(sub(p.eye, ANDROMEDA)), side = unit(product(view.up, out)), up = product(out, side);
  const about = (axis: V3, angle: number, v: V3): V3 => add(add(times(v, Math.cos(angle)), product(axis, v), Math.sin(angle)), axis, dot(axis, v) * (1 - Math.cos(angle)));
  const both = (v: V3) => about(side, swings(SWAY.up), about(up, swings(SWAY.round), v));
  const eye = add(ANDROMEDA, both(sub(p.eye, ANDROMEDA)));
  return { eye, to: add(eye, both(sub(view.to, view.eye))), up: both(view.up), fov: p.fov };
}
/** The place across the dark, only passed through. */
export const dark = (aspect: number): View => viewOf(placeFor('P0', aspect));

/** T5's resting view, as sceneParams.ts and cameraRig.tsx make it: the middle of its sway. */
export function restOfT5(aspect: number): View {
  const x = clamp((aspect - 0.5) / 1), w = x * x * (3 - 2 * x), at = (a: number, b: number) => mix(a, b, w);
  return { eye: [0, at(5.3, 3.6), at(-29.6, -19.7)], to: [0, at(1.4, 0.6), 0], up: [0, 1, 0], fov: at(52, 38) };
}

/** One move about a center: `way` of the way for the eye, `round` of it for where the center stands in
 *  the window and how the view is rolled. So the center goes straight from its one place in the
 *  window to the other, however the eye swings round it. */
function move(center: V3, top: V3, a: Pose, b: Pose, way: number, round: number, lens = way, out = way): Pose {
  const eye = about(center, a.eye, b.eye, way, out), held = (p: Pose) => after(undo(facing(p.eye, center, top)), p.q);
  return { eye, q: after(facing(eye, center, top), slerp(held(a), held(b), round)), fov: mix(a.fov, b.fov, lens) };
}

// ── the arrival ──
/** Seconds. The line comes in two breaths, at `line[0]` and at `line[1]`, and fades from `line[2]`, while the view
 *  sets out again. `again`: if the game was closed before the line could be read, the next visit fades in here, so
 *  that the first breath still finds us alone in the black. */
export const ARRIVE = { seconds: 46, line: [11, 22.4, 34], again: 10 } as const;
/** From T5's view back into the dark, and on to the first resting view. `from`: where T5's camera
 *  is as it begins, for it sways. */
export function arrive(t: number, aspect: number, from: View = restOfT5(aspect)): View {
  const a = poseOf(from), b = placeFor('P0', aspect), c = placeFor('P1', aspect);
  // Back and round, until ours hangs small in its place below. There the view waits, so that the first breath of the
  // line can be read with nobody else in sight. Then farther back, and that is what brings Andromeda into the window.
  const back = 0.6 * during(t, 0, 11.5, 0.25, 0.5) + 0.4 * during(t, 13, 25, 0.35, 0.5);
  const there = move(US, [0, 1, 0], a, b, during(t, 0, 24, 0.25, 0.6), during(t, 1, 13.5, 0.42, 0.46), during(t, 0, 12, 0.3, 0.5), back);
  // Then on. A small part of that is spread over the whole time before, so that the view never
  // quite stands while the line is read.
  const on = (first: number) => 0.05 * during(t, 14, ARRIVE.seconds, 0.4, 0.4) + 0.95 * during(t, first, ARRIVE.seconds, 0.42, 0.42);
  return viewOf(move(ANDROMEDA, ANDROMEDA_AXIS, there, c, on(33), on(31.5)));
}

// ── the crossing ──
/** Its line begins at `line`, as the view comes to rest. */
export const CROSS = { seconds: 24, line: 22.6 } as const;
/** Up past the rim of Andromeda's disc, which closes to a line and opens again from above. `from`: where the
 *  view is as it begins, for it sways. */
export function cross(t: number, aspect: number, from: View = rest('P1', aspect)): View {
  const a = poseOf(from), b = placeFor('P2', aspect), e = during(t, 0, CROSS.seconds, 0.36, 0.46), near = Math.sin(Math.PI * e) ** 2;
  const p = move(ANDROMEDA, ANDROMEDA_AXIS, a, b, e, e);
  return viewOf({ ...p, eye: add(ANDROMEDA, sub(p.eye, ANDROMEDA), 1 - 0.12 * near), fov: p.fov + 4 * near });
}
