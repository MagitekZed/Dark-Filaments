// localGroup/flowing.ts — how things move in T6: single stars along a stream (a way), or each its own way round
// the middle of a small galaxy (a swarm), and the threads in a cloud of gas. All seconds are at the pace of T5, and T6
// goes faster: components/flow.ts.
//
// The shader works out where each star is from how far ROUND is round. At 0 all stand where they were put, and
// after any time they lie just as close together, place by place: a stream keeps its knots, its thin places and
// its narrow heart, a galaxy its crowded middle, and a cloud its shape and its light.
//
// Unit-tested in src/test/engine/t6_flowing.test.ts.

import * as THREE from 'three';
import { ROUND } from '../flow';
import * as G from '../galaxy/galaxyShaders';
import { STEADY } from '../steady';

// ── in a cloud ──────────────────────────────────────────────────────────────

/** Threads of gas that move on without end, and a cloud that stays as it is. There are two sets of the same
 *  threads, 0 and 1. Each sets out a little behind its place and is gone a little before it, and while one goes
 *  out the other comes up, nearly but not quite the same as the last time.
 *  @returns x: how far it is, -0.5 to 0.5. y: how much of it there is; both together are 1. zw: how far it is
 *  off, in noise */
export const IN_TURN = /* glsl */ `
uniform float uRound;
vec4 inTurn(float times, float which) {
  float set = times * uRound + 0.5 * which, x = fract(set) - 0.5, much = 1.0 - 2.0 * abs(x);
  // The half is for graphics cards on which 88 mod 88 is 88, or a cloud would jump when the count starts over.
  float nth = floor(mod(floor(set) + 0.5, times));
  return vec4(x, much * much * (3.0 - 2.0 * much), 0.025 * sin((2.0 * nth + 1.0 - which) * vec2(2.1, 3.7)));
}`;

// ── along a way ─────────────────────────────────────────────────────────────

/** Places by which the shader knows a way. */
const STEPS = 32;
/** Where it leaves a star goes out, and where the next one sets out it comes up: on so much of the way. */
const ENDS = 0.015;

/** For a star that is so far off the middle of its way, in widths of it (position).
 *  onItsWay: where the middle is by now, and how wide the way is there. how: which share of the way lies before
 *  that place, and how much of its light the star has. */
export const ON_ITS_WAY = /* glsl */ `
attribute vec4 aGo; // how far on its way at 0; how often it goes all of it in ROUND, below 0 toward the first end. 0: it stays
uniform vec4 uWay[${STEPS}], uEnds;
uniform float uRound;
vec4 onItsWay(out vec2 how) {
  float x = fract(aGo.x + abs(aGo.y) * uRound);
  vec2 ends = aGo.y < 0.0 ? uEnds.xy : uEnds.zw;
  how = aGo.y == 0.0 ? vec2(aGo.x, 1.0) : vec2(mix(ends.x, ends.y, x), smoothstep(0.0, ${ENDS}, x) * smoothstep(0.0, ${ENDS}, 1.0 - x));
  float k = how.x * ${STEPS - 1}.0, i = min(floor(k), ${STEPS - 2}.0);
  return mix(uWay[int(i)], uWay[int(i) + 1], k - i);
}`;

/** Which way it goes: from its last place to its first, from the first to the last, or from its middle to both. */
export type Flow = 'back' | 'on' | 'both';
/** @param at the middle of the way at `t`, 0 to 1, and in `w` how wide it is there
 *  @param dense how close together its stars are at `t` */
export function wayOf(at: (t: number) => THREE.Vector4, flow: Flow, dense: (t: number) => number = () => 1) {
  // Its places are not evenly far apart, but have as many stars each between them. So stars that go on evenly
  // from one to the next keep every knot as it is: there they are slower.
  const pieces = flow === 'both' ? [[0, 0.5 - 1e-6], [0.5, 1]] : [[0, 1]], each = STEPS / pieces.length, FINE = 600;
  const places: THREE.Vector4[] = [];
  const before = pieces.map(([from, to]) => {
    const sum = [0];
    for (let i = 0; i < FINE; i++) sum.push(sum[i] + dense(from + ((to - from) * (i + 0.5)) / FINE));
    for (let i = 0, k = 0; i < each; i++) {
      const wanted = (sum[FINE] * i) / (each - 1);
      while (k < FINE - 1 && sum[k + 1] < wanted) k++;
      places.push(at(from + ((to - from) * (k + (wanted - sum[k]) / (sum[k + 1] - sum[k]))) / FINE));
    }
    return sum;
  });
  const last = STEPS - 1, half = STEPS / 2, uEnds = flow === 'both' ? new THREE.Vector4((half - 1) / last, 0, half / last, 1) : new THREE.Vector4(1, 0, 0, 1);
  /** Which share of the way lies before `t`, as `how.x`. */
  const share = (t: number): number => {
    const p = pieces.length > 1 && t >= 0.5 ? 1 : 0, [from, to] = pieces[p], sum = before[p], k = THREE.MathUtils.clamp((t - from) / (to - from), 0, 1) * FINE, i = Math.min(FINE - 1, Math.floor(k));
    return (p * each + ((sum[i] + (sum[i + 1] - sum[i]) * (k - i)) / sum[FINE]) * (each - 1)) / last;
  };
  return {
    /** As plain numbers, which three.js hands on as they are. */
    uniforms: { uWay: { value: new Float32Array(places.flatMap((p) => p.toArray())) }, uEnds: { value: uEnds } },
    /** For what stays at `t`: aGo. */
    share,
    /** The middle at `t` as the shader has it, straight from place to place. */
    middle(t: number): THREE.Vector4 {
      const k = share(t) * last, i = Math.min(last - 1, Math.floor(k));
      return places[i].clone().lerp(places[i + 1], k - i);
    },
    /** For a star that is at `t` at first and goes all of its way in so many seconds: aGo. */
    go(t: number, seconds: number): [number, number] {
      const first = flow === 'back' || (flow === 'both' && t < 0.5), { x, y, z, w } = uEnds, [from, to] = first ? [x, y] : [z, w];
      return [(share(t) - from) / (to - from), roundsIn(seconds) * (first ? -1 : 1)];
    },
  };
}
/** The next whole number, so that nothing jumps when the count of ROUND starts over. */
export const roundsIn = (seconds: number): number => Math.max(1, Math.round(ROUND / seconds));

/** Stars that only go their way. uThins: so much of their light they lose from the middle to both ends. */
export const VS_ON_ITS_WAY = G.VS_POINT.replace('void main() { put(position, uGain); }', /* glsl */ `${ON_ITS_WAY}
${STEADY}
uniform float uThins;
void main() {
  vec2 how;
  vec4 way = onItsWay(how);
  put(way.xyz + position * way.w, uGain * how.y * (1.0 - uThins * pow(abs(2.0 * how.x - 1.0), 1.3)));
  steady();
}`);

// ── in a swarm ──────────────────────────────────────────────────────────────

/** off: how far from the middle a star is at 0. */
export const SWARM = /* glsl */ `
attribute vec4 aSwarm; // where it is after a quarter of its round; how often it goes round in ROUND
uniform float uRound;
vec3 swarm(vec3 off) {
  float a = 6.283185 * fract(aSwarm.w * uRound);
  return off * cos(a) + aSwarm.xyz * sin(a);
}`;
/** Of a star `far` from the middle of a round swarm, in half-light radii, that way (a unit vector): where it is
 *  after a quarter of its round, and how often it goes round. Each goes in a plane of its own, any way, so
 *  there is no order in it, and all of them stay as far out as they are. Farther out it takes longer.
 *  @param seconds for one round at the half-light radius */
export function swarming(rand: () => number, [x, y, z]: readonly [number, number, number], far: number, seconds: number): [x: number, y: number, z: number, rounds: number] {
  // Two directions across the first, and one between them.
  const s = z < 0 ? -1 : 1, a = -1 / (s + z), b = x * y * a, turn = 2 * Math.PI * rand(), c = far * Math.cos(turn), d = far * Math.sin(turn);
  return [c * (1 + s * x * x * a) + d * b, c * s * b + d * (s + y * y * a), -c * s * x - d * y, roundsIn(seconds * ((1 + far * far) / 2) ** 0.75 * (0.8 + 0.4 * rand()))];
}
