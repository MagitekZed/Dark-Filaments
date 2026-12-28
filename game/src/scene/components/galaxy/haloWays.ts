// galaxy/haloWays.ts — the ways on which the stars of the Stellar Halo go. PURE.
//
// The halo does not turn as the disc does. Every star in it is on a way of its own, long and narrow:
// far out it is slowest, then it falls in past the middle and comes out on another side. As many go
// one way round as the other, but for a few more that go with the disc (DESI 2026). Near the sun they
// have about 140 km/s in and out and 80 to each side (Smith 2009), so one time out and back takes 150 to
// 300 seconds at the pace of flow.ts. So many small lights at that pace, each another way, would swarm
// like flies. So all of it is slowed, to SLOWED of the true pace.
//
// Whatever moves, the cloud stays as it is, at every moment:
//   One by itself: its way is worked out in a round cloud, which is then drawn out and leaned over as the
//     real one is. So the lean stays, however they go round. And where on its way each begins was chosen
//     so that as many come in to every distance as leave it.
//   In a stream they go along it, all the same way (which one is chosen). What one sees of a stream is
//     where its stars are slowest and closest together. So they are fast where it is thin: they come up at
//     the one end and go out at the other, and its knots stay where they are.
//   In a shell they come out as far as its edge, turn, and fall back in.
//   In a loose cloud they go round each other.
//
// What a star does is the same in all four: it goes round an axis through our middle, and nearer to the
// middle and away again. haloWayAt() is GLSL's twin, for the tests.

import { Vector3 } from 'three';
import { ROUND } from '../flow';
import { gaussian } from '../seeded';

const TAU = Math.PI * 2, SLOWED = 0.35;

export interface HaloWay {
  /** The axis it goes round, and how many times in ROUND seconds. 0: it is one of a group. */
  axis: readonly [number, number, number, number];
  /** How much of a turn it swings back and forth besides, how far in and out as a share of its middle
   *  distance, where in that it begins, and how many times it does that in ROUND seconds.
   *  In a stream: how long that is, how much of it lies behind the star, where its knots are, and how many
   *  times it goes through, less than 0. */
  swing: readonly [number, number, number, number];
}

/** So wide the stars of a stream are spread along it, and so much closer together they stand in its knots. */
export const SPREAD = 0.62, KNOT = 0.1;
/** What spreads them like that while they go through at an even count: nearly the bell curve they were placed by,
 *  but none is ever faster than six times the slowest. */
const THICK = 0.7775, THIN = 0.994;
const spread = (share: number): number => {
  const u = 2 * share - 1;
  return THICK * (u + THIN * u ** 5);
};
/** The share of a stream, at each end, in which they come up or go out. */
const ENDS = 0.1;
export const knotted = (y: number, swell: number): number => y + KNOT * Math.sin(5.5 * y + swell);

/** For the vertex shader of the halo. x: how far round its axis a star has gone, y: how many times as far from the
 *  middle it is as at first, z: how much of its light it has. */
export const HALO_WAY_GLSL = /* glsl */ `
attribute vec4 aAxis, aSwing; // HaloWay in haloWays.ts
/** Where along its stream a star is that has so much of it behind it. */
float along(float share) {
  float u = 2.0 * share - 1.0, y = ${THICK} * u * (1.0 + ${THIN} * u * u * u * u);
  return y + ${KNOT} * sin(5.5 * y + aSwing.z);
}
float endsAt(float share) { return smoothstep(0.0, ${ENDS}, min(share, 1.0 - share)); }
vec3 wayNow() {
  if (aSwing.w < 0.0) {
    float now = fract(aSwing.y - uFlow * aSwing.w);
    return vec3(aSwing.x * (along(now) - along(aSwing.y)), 1.0, min(1.0, endsAt(now) / endsAt(aSwing.y)));
  }
  float a = aSwing.z + 6.283185 * fract(uFlow * aSwing.w);
  return vec3(6.283185 * fract(uFlow * aAxis.w) + aSwing.x * (cos(a) - cos(aSwing.z)), (1.0 + aSwing.y * sin(a)) / (1.0 + aSwing.y * sin(aSwing.z)), 1.0);
}
vec3 turnedBy(vec3 p, float a) { return mix(aAxis.xyz * dot(aAxis.xyz, p), p, cos(a)) + cross(aAxis.xyz, p) * sin(a); }
`;
const endsAt = (share: number): number => {
  const t = Math.min(1, Math.min(share, 1 - share) / ENDS);
  return t * t * (3 - 2 * t);
};
/** @param flow how far ROUND is round, 0 to 1 */
export function haloWayAt({ axis, swing: [round, out, begins, times] }: HaloWay, flow: number): { angle: number; far: number; light: number } {
  if (times < 0) {
    const now = (out - flow * times) % 1;
    return { angle: round * (knotted(spread(now), begins) - knotted(spread(out), begins)), far: 1, light: Math.min(1, endsAt(now) / endsAt(out)) };
  }
  const a = begins + TAU * flow * times;
  return { angle: TAU * flow * axis[3] + round * (Math.cos(a) - Math.cos(begins)), far: (1 + out * Math.sin(a)) / (1 + out * Math.sin(begins)), light: 1 };
}

const across = (p: Vector3, rand: () => number): Vector3 => new Vector3(gaussian(rand), gaussian(rand), gaussian(rand)).cross(p).normalize();
const four = ({ x, y, z }: Vector3, w: number) => [x, y, z, w] as const;

/** One by itself.
 *  @param q its place in the round cloud  @param many how many there are at a distance, against others (per ln r)
 *  @param farthest none goes beyond that */
export function wayAlone(q: Vector3, many: (r: number) => number, farthest: number, rand: () => number): HaloWay {
  const r = q.length(), out = 0.35 + 0.45 * rand();
  // Of all the ways that pass here, one as often as there are stars on it.
  let begins = 0, middle = 0, most = 0;
  for (let i = 0; i < 24; i++) most = Math.max(most, many(r / (1 + out * Math.sin((i / 24) * TAU))));
  do {
    begins = rand() * TAU;
    middle = r / (1 + out * Math.sin(begins));
  } while (rand() * most > many(middle) || middle * (1 + out) > farthest);
  // At nearly the same speed everywhere: the farther out, the longer it takes. For every time out and back it
  // goes about two thirds round.
  const times = Math.max(2, Math.round((SLOWED * ROUND * 6.1) / (225 * middle) * (0.75 + 0.5 * rand()))), rounds = Math.max(1, Math.round(0.68 * times));
  const axis = across(q, rand);
  if (axis.y < 0 && rand() < 0.12) axis.negate();
  // Slower far out than close in, as whatever falls is.
  return { axis: four(axis, rounds), swing: [(0.9 * rounds) / times, out, begins, times] };
}

/** What the stars of one group have in common. The three are square to each other: from our middle to the group,
 *  the way it runs, and the third one. */
export interface HaloGroup {
  out: Vector3;
  path: Vector3;
  up: Vector3;
  far: number;
  /** How long it is, as a share of its distance, and where its knots are. */
  long: number;
  swell: number;
}

/** Units a second in the thick of a stream, and in a loose cloud. */
const STREAMS = 0.02, DRIFTS = 0.022;
/** How far below its edge the stars of a shell are seen to fall at most, as a share of its distance. */
const DEEPEST = 0.27;

/** @param y how far along the stream it stands, before it is drawn to a knot */
export function wayInStream({ up, far, long, swell }: HaloGroup, y: number): HaloWay {
  // The few at its very ends stay there: they would be gone within a second.
  if (Math.abs(y) >= spread(0.96)) return { axis: four(up, 0), swing: [0, 0, 0, 0] };
  let from = 0, to = 1;
  for (let i = 0; i < 30; i++) {
    const middle = (from + to) / 2;
    if (spread(middle) < y) from = middle;
    else to = middle;
  }
  return { axis: four(up, 0), swing: [long, from, swell, -Math.round((STREAMS * ROUND) / (2 * THICK * far * long))] };
}

/** @param deep how far below the edge it stands, as a share of the distance of that */
export function wayInShell({ up }: HaloGroup, deep: number, rand: () => number): HaloWay {
  // Those near the edge are about to turn, or fall from it already, some of them deep.
  let begins = 0, below = 0;
  do {
    begins = rand() * TAU;
    below = (1 - Math.sin(begins)) / 2;
  } while (below * DEEPEST < deep || rand() * below > 0.35);
  const half = deep / Math.max(below, 1e-6) / 2;
  return { axis: four(up, 0), swing: [0, half / (1 - half), begins, 18 + Math.round(12 * rand())] };
}

/** @param p where it stands */
export function wayInCloud({ out, path, up, far }: HaloGroup, p: Vector3, rand: () => number): HaloWay {
  const turn = rand() * TAU, way = path.clone().multiplyScalar(Math.cos(turn)).addScaledVector(up, Math.sin(turn));
  const beside = p.dot(way) / p.length(), farther = p.length() / far - 1, size = Math.hypot(beside, farther);
  return { axis: four(out.clone().cross(way), 0), swing: [size, size, Math.atan2(farther, beside), Math.min(40, Math.max(4, Math.round((DRIFTS * ROUND) / (TAU * size * far))))] };
}
