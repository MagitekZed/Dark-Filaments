// picture/path.ts — how a light goes from the mist into the web, and what becomes of it when the thread snaps, for all that
// is drawn (gas.ts, galaxies.ts, lines.ts, runners.ts).
//
// Between its four places a light goes along a smooth curve. How far it has come is not the same everywhere: every purchase
// draws hardest on what lies around its own knot. While matter streams, each light goes the last bit of its way again and
// again, coming up out of the dark and leaving into it, each at its own time. What a hand has taken of the mist (mist.ts) has
// come a part of the rest of its way already.

import * as THREE from 'three';
import { TAPS, type Show } from '../scene';
import { ALL, BOX, DIMS, FIRST_LEFT, GAPS, knot, KNOTS, ROW, SHAPLEY, TIMES, US } from './web';

/** All that is drawn shares them. */
export const shared = {
  uTime: { value: 0 }, uPull: { value: 0 }, uStreams: { value: 1 }, uWarning: { value: 0 }, uShapley: { value: 1 }, uFront: { value: -1 },
  /** So far from us there is still something (edge()); and how far Shapley has drawn away, and how large it still is. */
  uEdge: { value: 0 }, uAway: { value: new THREE.Vector4(0, 0, 0, 1) },
  uMist: { value: 1 }, uThread: { value: 1 }, uSwarm: { value: 1 }, uStill: { value: 0 },
  uKnots: { value: KNOTS.map(({ at, reach }) => new THREE.Vector4(at.x, at.y, at.z, reach)) },
  /** What a hand has taken of each light (mist.ts). */
  uHand: { value: null as THREE.Texture | null },
  /** So much of its light has each that falls into a knot: gravity brings more together there than the eye bears. */
  uEach: { value: KNOTS.map(() => 1) },
  /** What was touched: where, and how much it shines of it. */
  uTouched: { value: Array.from({ length: TAPS.most }, () => new THREE.Vector4()) }, uAround: { value: Array.from({ length: TAPS.most }, () => 1) }, uTaps: { value: 0 },
};
/** @param inKnots how many lights fall into each */
export function balance(inKnots: readonly number[]): void {
  shared.uEach.value = inKnots.map((many, i) => Math.min(i > 2 && i < 5 ? 2 : 1, ([1500, 900, 600, 1000, 1000][i] ?? 160) / Math.max(1, many)));
}

// ── how far it has fallen ───────────────────────────────────────────────────

/** Where each purchase draws, how hard and how far around. A knot draws what is to become itself nearly all of the way at its own
 *  purchase, and what lies farther off a little. The fifth is all the gas between them, the last one empties the void beside us. */
const DRAWS: ReadonlyArray<{ at: THREE.Vector3; pulls: ReadonlyArray<readonly [hard: number, far: readonly [number, number, number]]>; all: number }> = [
  { at: SHAPLEY.at, pulls: [[1.4, [9, 9, 9]], [18, [6, 6, 6]]], all: 0.45 },
  { at: knot('Coma Cluster').at, pulls: [[1.4, [8, 8, 8]], [18, [4.6, 4.6, 4.6]]], all: 0.45 },
  { at: knot('Perseus Cluster').at, pulls: [[1.4, [8, 8, 8]], [18, [4.6, 4.6, 4.6]]], all: 0.45 },
  { at: knot('Centaurus Cluster').at, pulls: [[1.4, [7, 7, 7]], [18, [4, 4, 4]]], all: 0.45 },
  { at: new THREE.Vector3(1.5, 2, -3), pulls: [[1.4, [14, 14, 14]]], all: 0.45 },
  { at: new THREE.Vector3(-2.6, 5.5, 0), pulls: [[12, [5.2, 7.2, 16]]], all: 0.3 },
];
/** Which part of its way each purchase draws what began here, 1 in all. */
export function sharesOf(x: number, y: number, z: number, out: Float64Array): Float64Array {
  let sum = 0;
  for (let i = 0; i < DRAWS.length; i++) {
    const { at, pulls, all } = DRAWS[i];
    out[i] = all;
    for (const [hard, far] of pulls) out[i] += hard * Math.exp(-(((x - at.x) / far[0]) ** 2 + ((y - at.y) / far[1]) ** 2 + ((z - at.z) / far[2]) ** 2));
    sum += out[i];
  }
  for (let i = 0; i < DRAWS.length; i++) out[i] /= sum;
  return out;
}
const shares = new Float64Array(DRAWS.length);
/** 0 to 1: how far matter that began here has fallen once so much has been bought. The shaders have the same below. What a hand has
 *  taken (mist.ts) is not in it: a knot is there when it is bought, for a finger as well. */
export const fallen = ({ x, y, z }: THREE.Vector3, pull: number): number => Math.min(1, sharesOf(x, y, z, shares).reduce((sum, share, i) => sum + share * Math.min(1, Math.max(0, pull - i)), 0));
const f = (x: number) => x.toFixed(4), v3 = (all: readonly number[]) => `vec3(${all.map(f).join(', ')})`;
const FALLEN = /* glsl */ `
float fallen(vec3 q, float pull) {
  float had = 0.0, all = 0.0, w;
  vec3 d;
${DRAWS.map(({ at, pulls, all }, i) => `  d = q - ${v3(at.toArray())}; d *= d; w = ${f(all)}${pulls.map(([hard, far]) => ` + ${f(hard)} * exp(-dot(d, ${v3(far.map((r) => 1 / r ** 2))}))`).join('')}; all += w; had += w * clamp(pull - ${f(i)}, 0.0, 1.0);`).join('\n')}
  return had / all;
}`;

// ── the dark ────────────────────────────────────────────────────────────────

/** Between the two gaps, 0 to 1: the first lights that are left of the thread. They go out as the dark sets out, and with them all
 *  that hangs beside the gap before them. */
const BEGINS = (FIRST_LEFT - GAPS.upper.at) / (GAPS.lower.at - GAPS.upper.at);
/** What goes before its place's turn (gas) goes so much sooner; and so far the dark has to come for the very last light. */
const SOONER = 0.09, ENDS = 1.05;
/** How far the dark has come between the two gaps. It does not come evenly: it waits, and then it runs. */
export function front(dark: number): number {
  const { sin, cos, PI } = Math, d = dark + (0.55 * sin(6 * PI * dark)) / (6 * PI) + (0.38 * (cos(1) - cos(14 * PI * dark + 1))) / (14 * PI);
  return dark <= 0 ? -1 : BEGINS - SOONER + (ENDS - BEGINS + SOONER) * d;
}

/** What hangs on Shapley and is not of our thread: the ends of its other threads. The nearest go with it, the others draw back
 *  as the dark goes by. All around it for the eye, which looks along z. */
const HANGS = { flat: 0.4, withIt: [1.6, 2.8], draws: [4.6, 7], late: 0.11, uneven: 0.25 } as const;
const smooth = (from: number, to: number, x: number) => THREE.MathUtils.smoothstep(x, from, to);
const besideShapley = (at: THREE.Vector3) => at.clone().sub(SHAPLEY.at).multiply(new THREE.Vector3(1, 1, HANGS.flat));

/** What goes with Shapley and moves with it, 0 to 1: our thread before the upper gap, and the near ends of the others. */
const STUMP: ReadonlySet<THREE.Vector3> = new Set(ALL.path.slice(0, Math.ceil(GAPS.upper.at * (ALL.path.length - 1))));
const hangsOn = (at: THREE.Vector3): number => (STUMP.has(at) ? 1 : 1 - smooth(...HANGS.withIt, besideShapley(at).length()));

/** Shapley goes light by light. The dark comes to it from beyond: it sets out so `far` behind its middle, crosses the crowd, and goes on
 *  `to` the end of what the upper gap has left hanging there of our thread. How much of a light's turn is its `place` on this way, and
 *  how much `chance`. The `last` ones, large or in the bright heart (it is the narrower the higher the number), go so much later, gas goes
 *  `sooner`, and `each` takes so long, if there is 1 between the first turn and the last. */
const GOES = { far: 1.7, to: 3, place: 0.7, chance: 0.42, last: 0.12, heart: 3.3, sooner: 0.1, each: 0.25 } as const;
const TO_US = besideShapley(US.at).normalize();
/** How far a small galaxy at this place is with it: 0 as ever, 1 gone. chance: 0 one of the first there, 1 one of the last. The shaders
 *  have the same below. */
export function leaving(at: THREE.Vector3, shapley: number, chance = 1): number {
  const { clamp } = THREE.MathUtils, off = besideShapley(at), place = clamp((off.dot(TO_US) + GOES.far) / (GOES.far + GOES.to), 0, 1);
  const turn = GOES.place * place + GOES.chance * chance ** 1.5 + GOES.last * (Math.exp(-GOES.heart * off.lengthSq()) * chance - 1);
  return clamp(((1 + GOES.each) * (1 - shapley) - clamp(turn, 0, 1)) / GOES.each, 0, 1);
}
/** A finger finds a place dark once the last ones there are half gone. */
export const hasGone = (at: THREE.Vector3, shapley: number): boolean => leaving(at, shapley) > 0.5;
/** Which places of our thread have gone out: before the gap with Shapley, behind it as the dark comes. */
export const isOut = (place: number, shapley: number, front: number): boolean => {
  const s = place / (ALL.path.length - 1);
  return s < GAPS.upper.at ? hasGone(ALL.path[place], shapley) : s < GAPS.lower.at && (s - GAPS.upper.at) / (GAPS.lower.at - GAPS.upper.at) < front;
};

/** What is farthest from us gets out of reach first. While our thread pales, the edge of what is left comes in, `from` beyond all that is
 *  drawn to so far `inside` Shapley's own distance that nothing about as far as Shapley is left: fast at first, where there is little, then
 *  ever slower. Of the lights at the same place the last go `uneven` later, and `each` takes so long. What is `all` to go does so `sooner`,
 *  the first there by all of that, the last not at all: chance counts for more than the place, so a thread gets thinner along all of its
 *  length and is not seen to burn down, and no ring crosses the picture. What stays only frays at its end. `Thin` gas seems to be so much
 *  farther away than it is: alone in the black it would be a pale spot, as if something were left far behind. All of it in units. */
const FAR = { from: 84, slower: 1.6, inside: 1.5, uneven: 2, each: 1.5, sooner: 12, all: [19, 22], thin: 7, eye: 40 } as const;
const onScreen = ({ x, y, z }: THREE.Vector3) => new THREE.Vector2(x, y).multiplyScalar(FAR.eye / Math.max(1, FAR.eye - z));
const WE_SEEM = onScreen(US.at), SHAPLEYS = SHAPLEY.at.distanceTo(US.at), SEEMS = SHAPLEYS / onScreen(SHAPLEY.at).distanceTo(WE_SEEM);
/** How far from us it is, or how far it seems to the eye, if that is more: what stands above Shapley in the picture is behind it for whoever
 *  looks, however near. Shapley is as far by the one as by the other. */
const fromUs = (at: THREE.Vector3): number => Math.max(at.distanceTo(US.at), SEEMS * onScreen(at).distanceTo(WE_SEEM));
/** Where the edge is once it has come so much of its way, 0 to 1. */
export function edge(far: number): number {
  const to = SHAPLEYS - FAR.inside - FAR.uneven - FAR.each;
  return to + (FAR.from - to) * (1 - far) ** FAR.slower;
}
/** How far a light at this place is with going out because of that, 0 to 1. The shaders have the same below. */
export function beyond(at: THREE.Vector3, edge: number, chance = 0.5): number {
  const far = fromUs(at), sooner = FAR.sooner * smooth(...FAR.all, far);
  return THREE.MathUtils.clamp((far + sooner - edge - (sooner + FAR.uneven) * chance) / FAR.each, 0, 1);
}
/** The same for what does not hang on Shapley: that goes with it. */
export const outOfReach = (at: THREE.Vector3, edge: number): number => (1 - hangsOn(at)) * beyond(at, edge);

/** How much is left of the others there, as in leaving(), beyond() and others() below. */
export function hanging(at: THREE.Vector3, shapley: number, front: number, edge: number): number {
  const far = besideShapley(at).length();
  return (hasGone(at, shapley) ? 1 - hangsOn(at) : 1) * (1 - outOfReach(at, edge)) * (1 - (1 - smooth(...HANGS.draws, far)) * smooth(0, 0.05, front - BEGINS - HANGS.late * (far - 2) - HANGS.uneven / 2));
}

/** Nothing burns out there. The space between grows, so Shapley draws away from us, straight on, and everything that hangs on it as one body:
 *  at the most by so many `units`, and by then it is `smaller` by so much. */
const DRAWS_AWAY = { units: 12, smaller: 0.4 } as const;
const OUTWARD = SHAPLEY.at.clone().sub(US.at).normalize();
/** Where a place is by then. The shaders have the same below. */
export const drawnAway = (at: THREE.Vector3, away: number): THREE.Vector3 =>
  away ? at.clone().addScaledVector(OUTWARD, hangsOn(at) * DRAWS_AWAY.units * away).addScaledVector(at.clone().sub(SHAPLEY.at), -hangsOn(at) * DRAWS_AWAY.smaller * away) : at;

export function tellPath(show: Show): void {
  const { uTime, uPull, uStreams, uWarning, uShapley, uFront, uEdge, uAway, uMist, uThread, uSwarm, uStill, uTouched, uAround, uTaps } = shared;
  uTime.value = show.less ? 0 : show.time;
  uPull.value = show.pull;
  uStreams.value = show.less ? 0 : show.streams;
  uWarning.value = show.warning;
  uShapley.value = show.shapley;
  uFront.value = front(show.dark);
  uEdge.value = edge(show.far);
  uAway.value.set(...OUTWARD.clone().multiplyScalar(DRAWS_AWAY.units * show.away).toArray(), 1 - DRAWS_AWAY.smaller * show.away);
  uMist.value = show.mist;
  uThread.value = show.thread;
  uSwarm.value = show.less ? 0 : 1;
  uStill.value = show.less ? 1 : 0;
  const touched = show.taps.filter(({ what, dark }) => what !== 'void' && !dark);
  uTaps.value = touched.length;
  uTouched.value.forEach((place, i) => {
    const tap = touched[i];
    if (!tap) return;
    place.set(tap.at.x, tap.at.y, tap.at.z, (tap.much ?? 1) * Math.min(1, tap.age / 0.12) * Math.exp(-Math.max(0, tap.age - 0.12) / 0.9));
    uAround.value[i] = tap.what === 'knot' ? KNOTS.find((k) => k.name === tap.name)!.reach * 0.9 : 1.1;
  });
}

const dims = (which: keyof typeof DIMS, x: string, much = '1.0'): string => {
  const { from, to, by } = DIMS[which];
  return `(1.0 - ${f(by)} * ${much} * soft((${x} - ${f(from)}) / ${f(to - from)}))`;
};

/** What has become of the light at a place. */
export const FATE = /* glsl */ `
uniform float uTime, uPull, uStreams, uWarning, uShapley, uFront, uMist, uThread, uSwarm, uStill, uEdge;
uniform vec4 uAway;
uniform vec4 uKnots[${KNOTS.length}];
uniform float uEach[${KNOTS.length}], uAround[${TAPS.most}];
uniform vec4 uTouched[${TAPS.most}];
uniform int uTaps;

const float UPPER = ${f(GAPS.upper.at)}, LOWER = ${f(GAPS.lower.at)}, BEGINS = ${f(BEGINS)};
${FALLEN}

/** The dark goes by: of what lies at s along our thread. later: so much after the others it goes. */
float passed(float s, float later) { return 1.0 - smoothstep(0.0, 0.03, uFront - max(BEGINS, (s - UPPER) / (LOWER - UPPER)) - later); }

/** Of our thread: two gaps open in it, and what lies between them pales. */
float ours(float s, float pale) {
  float gap = min(abs(s - UPPER) - ${GAPS.upper.half.toFixed(3)}, abs(s - LOWER) - ${GAPS.lower.half.toFixed(3)});
  float light = mix(1.0, smoothstep(0.0, 0.03, gap), uWarning);
  light *= mix(1.0, pale, uWarning * smoothstep(UPPER - 0.06, UPPER, s) * (1.0 - smoothstep(LOWER, LOWER + 0.03, s)));
  return light;
}
float pales(float s, float of) { return of * uWarning * smoothstep(UPPER - 0.06, UPPER, s) * (1.0 - smoothstep(LOWER, LOWER + 0.03, s)); }
/** As it pales its gas loses its gold. */
vec3 paler(vec3 color, float s, float of) { return mix(color, vec3(dot(color, vec3(0.4, 0.5, 0.1))) * vec3(0.95, 0.98, 1.06), 0.4 * pales(s, of)); }
/** Its galaxies do not: old stars only ever get redder. */
vec3 older(vec3 color, float s, float of) { return mix(color, dot(color, vec3(0.4, 0.5, 0.1)) * vec3(1.5, 0.78, 0.34), 0.5 * pales(s, of)); }

float soft(float t) { t = clamp(t, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }

vec3 besideShapley(vec3 at) { return (at - uKnots[0].xyz) * vec3(1.0, 1.0, ${f(HANGS.flat)}); }
/** What hangs on Shapley and goes with it: our thread before the gap, and the near ends of the others, which fray. s, of: where along our
 *  thread a light is, and how much it is a part of it. */
float hangsOn(vec3 at, float s, float of, float chance) {
  float frays = 0.85 * fract(31.0 * chance);
  return smoothstep(frays, frays + 0.15, mix(1.0 - smoothstep(${HANGS.withIt.map(f).join(', ')}, length(besideShapley(at))), step(s, UPPER), of));
}
/** Shapley goes light by light, and with it what hangs on it. How far this one is with it: 0 as ever, 1 gone. */
float leaving(vec3 at, float hangs, float chance, float large) {
  if (uShapley == 1.0) return 0.0;
  vec3 off = besideShapley(at);
  float place = clamp((dot(off, ${v3(TO_US.toArray())}) + ${f(GOES.far)}) / ${f(GOES.far + GOES.to)}, 0.0, 1.0), heart = exp(-${f(GOES.heart)} * dot(off, off));
  float turn = ${f(GOES.place)} * place + ${f(GOES.chance)} * pow(chance, 1.5) + ${f(GOES.last)} * (large + heart * chance - 1.0);
  #ifdef GAS
  turn -= ${f(GOES.sooner)};
  #endif
  return hangs * clamp((${f(1 + GOES.each)} * (1.0 - uShapley) - clamp(turn, 0.0, 1.0)) / ${f(GOES.each)}, 0.0, 1.0);
}
/** How far from us, truly or for the eye. thin: so much farther it seems. */
float fromUs(vec3 at, float thin) {
  float seems = ${f(FAR.eye)} / max(1.0, ${f(FAR.eye)} - at.z);
  return max(distance(at, uKnots[2].xyz), thin + ${f(SEEMS)} * length(vec2(at.x * seems - ${f(WE_SEEM.x)}, at.y * seems - ${f(WE_SEEM.y)})));
}
/** What is farther from us than Shapley goes before it. */
float beyond(vec3 at, float chance, float thin) {
  float far = fromUs(at, thin), sooner = ${f(FAR.sooner)} * smoothstep(${FAR.all.map(f).join(', ')}, far);
  return clamp((far + sooner - uEdge - (sooner + ${f(FAR.uneven)}) * chance) / ${f(FAR.each)}, 0.0, 1.0);
}
/** The same for a line, which has no lights of its own: it is as weak as the lights around it have become few. */
float beyondAll(vec3 at) {
  float far = fromUs(at, 0.0), sooner = ${f(FAR.sooner)} * smoothstep(${FAR.all.map(f).join(', ')}, far);
  return clamp((far + sooner - uEdge) / (sooner + ${f(FAR.uneven + FAR.each)}), 0.0, 1.0);
}
/** Where it is once Shapley has drawn away and it with it; and so much weaker it is, for it is smaller. */
vec3 drawnAway(vec3 at, float hangs) { return at + hangs * (uAway.xyz + (uAway.w - 1.0) * (at - uKnots[0].xyz)); }
float weaker(float hangs) { return mix(1.0, uAway.w * uAway.w, hangs); }
/** Light from there is stretched and thinned out: it gets redder, and then there is none. */
float leftOf(float leaves) { return 1.0 - soft(leaves); }
vec3 redder(vec3 color, float leaves) { return mix(color, dot(color, vec3(0.4, 0.5, 0.1)) * vec3(1.35, 0.42, 0.12), soft(1.4 * leaves)); }

/** What leads to Shapley from elsewhere draws back as the dark goes by. As hanging() has it. */
float drawsBack(vec3 at, float chance) {
  float far = length(besideShapley(at));
  return 1.0 - (1.0 - smoothstep(${HANGS.draws.map(f).join(', ')}, far)) * smoothstep(0.0, 0.05, uFront - BEGINS - ${f(HANGS.late)} * (far - 2.0) - ${f(HANGS.uneven)} * chance);
}
/** Of all that is not ours. chance: some of it goes sooner than the rest. */
float others(vec3 at, float fell, float chance) {
  float light = drawsBack(at, chance);
  // What is bright right behind Shapley or right before it would seem to be left of it.
  vec3 sight = normalize(uKnots[0].xyz - cameraPosition), off = at - cameraPosition;
  float deep = dot(off, sight), beside = 46.0 * length(off - deep * sight) / max(1.0, deep);
  if (at.z < -9.0 || at.z > 1.0) light *= mix(1.0, smoothstep(2.0, 5.0, beside), 0.92 * smoothstep(0.3, 0.9, fell));
  // We are one point, with little around us. And the web goes on, but the eye is to stay on our thread.
  return light * ${dims('us', 'distance(at, uKnots[2].xyz)', 'fell')} * ${dims('below', 'at.y', 'fell')} * ${dims('left', 'at.x', 'fell')} * ${dims('right', 'at.x', 'fell')};
}

/** Far away it is fainter, and nothing hangs right before the eye. */
float depthOf(vec3 at) { return ${dims('behind', 'at.z')} * smoothstep(-40.0, -30.0, at.z) * ${dims('before', 'at.z')}; }

/** What a tap has touched shines a little. Quick taps do not add up: they only keep it so. */
float touched(vec3 at) {
  float more = 0.0;
  for (int i = 0; i < uTaps; i++) {
    vec3 off = (at - uTouched[i].xyz) / uAround[i];
    more = max(more, uTouched[i].w * exp(-dot(off, off)));
  }
  return 1.0 + 1.3 * more;
}`;

/** The small swarms around the great one of Shapley: it is a crowd and not a ball. Where, how large, and which part of all. */
const CROWD = [[-1.05, 1.15, 0.5, 0.36, 0.09], [1.45, 0.45, -0.6, 0.48, 0.16], [0.95, -1.5, 0.3, 0.24, 0.05], [-1.8, -0.35, -0.5, 0.2, 0.035], [0.55, 2.3, -0.4, 0.18, 0.03]] as const;

/** Where on its way everything is before anything has been bought. */
export const FIRST = 0.06;
/** What a hand takes goes so much of the way that a purchase would send it. All of it, and where threads are to come a tap would draw in
 *  more than it takes: the place would get brighter under the finger. What belongs to a knot stays where it is and only pales, or the knot
 *  would draw together before its purchase. */
export const GOES_ALONG = 0.5;

export const PATH = /* glsl */ `
attribute vec4 aA, aB, aC, aD, aWhat, aMore;
uniform sampler2D uHand;
${FATE}
const float FIRST = ${f(FIRST)}, B = ${f(TIMES[0])}, C = ${f(TIMES[1])};

vec3 inBox(vec3 p) { return p * ${BOX.span.toFixed(1)} + ${BOX.from.toFixed(1)}; }

/** of: how much it belongs to our thread, once it has come there. leaves: how far it is with going out, if it goes with Shapley. */
struct Light { vec3 at; float dense, light, fell, inKnot, moves, around, of, leaves; };

/** At so much of its way. */
float denseAt(float t) {
  float db = aB.w * 5.5 - 1.5, dc = aC.w * 5.5 - 1.5, dd = aD.w * 5.5 - 1.5, u = t / B;
  return t < B ? db * u * u * u * u : t < C ? mix(db, dc, (t - B) / (C - B)) : mix(dc, dd, (t - C) / (1.0 - C));
}

/** Where a light is right now, how dense (as a power of ten) it is there, and how much of its light there is. */
Light now() {
  vec3 a = inBox(aA.xyz), b = inBox(aB.xyz), c = inBox(aC.xyz), d = inBox(aD.xyz);
  // With less movement nothing flies: each goes out here and comes up there, at a time of its own.
  float pull = uPull, seen = 1.0;
  if (uStill > 0.5) {
    float off = fract(uPull) - 0.1 - 0.8 * fract(aMore.z * 13.0 + aWhat.z);
    pull = floor(uPull) + step(0.0, off);
    seen = smoothstep(0.0, 0.1, abs(off));
  }
  // What a hand has taken pales by so much, and has come some of the rest of its way. It does not shine there as what has been bought
  // does. With less movement it only pales.
  float bought = fallen(a, pull), hand = texelFetch(uHand, ivec2(gl_VertexID % ${ROW}, gl_VertexID / ${ROW}), 0).r * (1.0 - bought);
  float fell = uStill > 0.5 ? bought : bought + ${f(GOES_ALONG)} * (1.0 - aMore.w) * hand, t0 = mix(FIRST, 1.0, pow(bought, 0.8)), t = mix(FIRST, 1.0, pow(fell, 0.8));
  // The last bit of the way, again and again.
  float turn = fract(uTime / mix(13.0, 21.0, aMore.x) + aMore.y), back = 0.16 * uStreams * (1.0 - turn);
  float shown = mix(1.0, 1.35 * smoothstep(0.0, 0.3, turn) * (1.0 - smoothstep(0.72, 1.0, turn)), min(1.0, uStreams * 1.5));
  t *= 1.0 - back;
  t0 *= 1.0 - back;

  vec3 ab = (b - a) / B, bc = (c - b) / (C - B), cd = (d - c) / (1.0 - C), mb = 0.5 * (ab + bc), mc = 0.5 * (bc + cd);
  vec3 p0, p1, m0, m1;
  float len, u;
  if (t < B) { p0 = a; p1 = b; m0 = 1.5 * ab - 0.5 * mb; m1 = mb; len = B; u = t / B; }
  else if (t < C) { p0 = b; p1 = c; m0 = mb; m1 = mc; len = C - B; u = (t - B) / len; }
  else { p0 = c; p1 = d; m0 = mc; m1 = 1.5 * cd - 0.5 * mc; len = 1.0 - C; u = (t - C) / len; }
  float u2 = u * u, u3 = u2 * u;
  vec3 at = (2.0 * u3 - 3.0 * u2 + 1.0) * p0 + (u3 - 2.0 * u2 + u) * len * m0 + (3.0 * u2 - 2.0 * u3) * p1 + (u3 - u2) * len * m1;

  // In a knot they swarm: each goes round its middle, on a way of its own, some far out and most close by.
  int k = int(aWhat.w * 255.0 + 0.5);
  bool goes = k > 127;
  k = (goes ? k - 128 : k) - 1;
  float inKnot = 0.0, each = 1.0, around = 1.0;
  if (k >= 0) {
    vec4 knot = uKnots[k];
    float size = 1.0;
    vec3 axis = normalize(aMore.xyz - 0.5 + 1e-3), side = normalize(cross(axis, vec3(aWhat.z - 0.5, 0.31, aMore.y - 0.4))), middle = vec3(0.0);
    float far = 0.03 + 1.25 * pow(fract(aWhat.z * 7.0 + aMore.x * 3.0), 2.1), r = knot.w * far * 1.15;
    inKnot = smoothstep(0.45, 1.0, t0) * aMore.w;
    #ifdef GAS
    r *= k == 0 ? 0.26 : 0.4;
    #endif
    if (k == 2) r *= 0.4;
    if (k == 0) {
      float which = fract(aWhat.z * 37.0 + aMore.y * 11.0);
      ${CROWD.map(([x, y, z, size, share], i) => `${i ? 'else ' : ''}if ((which -= ${share.toFixed(2)}) < 0.0) { middle = vec3(${[x, y, z].map((n) => n.toFixed(2)).join(', ')}); size = ${size.toFixed(2)}; }`).join('\n      ')}
      r *= size;
    }
    float turned = 6.28 * fract(aMore.z * 5.0 + aWhat.z) + uSwarm * uTime * 0.13 / (0.3 + r);
    vec3 off = r * (side * cos(turned) + cross(axis, side) * sin(turned)), along = normalize(vec3(0.35, 0.8, -0.5) + 0.8 * sin(float(k) * vec3(1.0, 2.3, 3.1)));
    if (k == 2) at = mix(at, knot.xyz, 0.7 * inKnot);
    if (k == 3 || k == 4) at = mix(at, knot.xyz, 0.85 * inKnot);
    at += (off * 0.85 + along * dot(off, along) * 0.45 + middle) * inKnot;
    around = knot.w * size;
    each = mix(1.0, uEach[k], inKnot);
    #ifdef GAS
    // There is little gas in the small ones, or they would be balls of it.
    if (size < 1.0) each *= 0.35 * size;
    #endif
  }

  // Not all of it falls: what is left in the voids grows thinner with them, until nothing is seen of it.
  float dense = denseAt(t0), left = smoothstep(0.15, 0.9, dense);
  float light = seen * each * aA.w * shown * mix(uMist, 1.0, smoothstep(0.0, 1.2, dense)) * mix(1.0, left, bought + hand);

  float s = aWhat.x, of = aWhat.y * smoothstep(0.35, 0.8, t0), chance = 0.5 * aWhat.z + 0.5 * fract(sin(floor(s * 90.0) * 12.9898) * 43758.5453);
  bool ofShapley = k == 0 && aMore.w > 0.02;
  float own = fract(17.0 * aMore.y + 3.0 * aWhat.z), hangs = hangsOn(at, ofShapley ? 0.0 : s, ofShapley ? 1.0 : of, own), leaves = leaving(at, hangs, own, smoothstep(0.57, 0.84, aMore.z));
  light *= leftOf(leaves) * weaker(hangs);
  if (!ofShapley) {
    float far = beyond(at, own, ${f(FAR.thin)} * (1.0 - smoothstep(1.0, 2.0, dense))) * (1.0 - hangs);
    leaves = max(leaves, far * (1.0 - of));
    light *= mix(others(at, fell, chance) * leftOf(far), uThread * ours(s, 0.45), of);
    #ifdef GAS
    if (goes) light *= passed(s, 0.1 * chance - ${f(SOONER)});
    #else
    if (goes) light *= passed(s, 0.12 * chance - 0.03);
    #endif
  }
  light *= depthOf(at) * mix(mix(0.6, 0.42, fell), mix(1.15, 0.6, smoothstep(0.88, 0.97, s)), of);
  if (k == 2) light *= mix(1.0, 2.2, inKnot);
  #ifndef GAS
  // Coma and Perseus are to be crowds of galaxies more than glows.
  if (k == 3 || k == 4) light *= mix(1.0, 2.5, inKnot);
  #endif
  at = drawnAway(at, hangs);
  light *= touched(at);
  around *= mix(1.0, uAway.w, hangs);
  // On its way during a purchase.
  float part = fract(pull), moves = 4.0 * part * (1.0 - part) * (1.0 - smoothstep(1.4, 2.4, dense));
  return Light(at, dense, light, fell, inKnot, moves, around, of, leaves);
}`;
