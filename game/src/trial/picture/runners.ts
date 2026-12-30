// picture/runners.ts — galaxies that run along the threads into the knots: they are what one sees stream. They set out at one end
// of a strand, come up out of the dark, and are gone where it ends; and once the streams come to rest, they stand where they
// are. Some of those on ours are large, and when the dark comes these go out last and one by one.
//
// And we: one small warm light that never changes. It is there before anything is bought.

import * as THREE from 'three';
import { paint, val } from '../../scene/components/localGroup/paint';
import { seeded } from '../../scene/components/seeded';
import { steady } from '../../scene/components/steady';
import { drawing, HALF } from '../../scene/stage/drawing';
import type { Show } from '../scene';
import { FATE, shared } from './path';
import { STRANDS, type Strand } from './strands';
import { US } from './web';

const ON_OURS = 3000, ON_OTHERS = 5000, LARGE = 62;
/** Of its strand, in a second, while everything streams. */
const PACE = 0.011;

const VS = /* glsl */ `
attribute vec4 aRun; // strand (below 0: it stands), place on it, and how far beside it: twice
attribute vec4 aLook; // how large, how much light, by chance (over 1: a large one), how round
attribute vec4 aTint; // and whether it runs to the first place of its strand (1) or to the last (0), 2 more if it is of ours
uniform float uHalfH, uFlow;
varying vec3 vC;
varying vec3 vShape;
${FATE}
${STRANDS}
${steady(20)}
void main() {
  vec3 at = position;
  vec3 tint = aTint.rgb;
  float light = 1.0;
  if (aRun.x > -0.5) {
    bool isOurs = aTint.w > 1.5, back = isOurs || aTint.w > 0.5;
    float gone = fract(aRun.y + uFlow * (0.7 + 0.6 * fract(aLook.z * 7.0))), u = back ? 1.0 - gone : gone;
    vec4 goal = strand(aRun.x, u);
    vec3 t = normalize(wayOf(aRun.x, u) + vec3(1e-5)), a = normalize(cross(t, abs(t.z) < 0.8 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0)));
    at = goal.xyz + a * aRun.z + cross(t, a) * aRun.w;
    float fell = fallen(at, uPull), large = step(1.1, aLook.z);
    light = smoothstep(0.0, 0.07, gone) * (1.0 - smoothstep(0.93, 1.0, gone)) * smoothstep(0.35, 0.85, fell) * depthOf(at);
    float own = fract(aLook.z * 7.0), hangs = hangsOn(at, goal.w, float(isOurs), own), leaves = leaving(at, hangs, own, large), far = isOurs ? 0.0 : beyond(at, own, 0.0) * (1.0 - hangs);
    if (isOurs) tint = older(tint, goal.w, 1.0 - large);
    if (isOurs) light *= uThread * ours(goal.w, mix(0.5, 0.9, large)) * passed(goal.w, large > 0.5 ? 0.06 + 0.05 * (aLook.z - 1.2) : 0.1 * (aLook.z - 0.5) + 0.02) * mix(1.0, 0.6, smoothstep(0.9, 1.0, goal.w));
    else light *= others(at, fell, aLook.z) * leftOf(far) * (goal.w < 0.0 ? smoothstep(-2.0, -1.0, goal.w) : passed(goal.w, 0.0));
    light *= leftOf(leaves) * weaker(hangs);
    tint = redder(tint, max(leaves, far));
    at = drawnAway(at, hangs);
  }
  light *= touched(at);
  vec4 mv = modelViewMatrix * vec4(at, 1.0);
  float px = aLook.x * projectionMatrix[1][1] * uHalfH / max(-mv.z, 10.0), k = min(1.0, px / 1.7);
  vC = tint * aLook.y * light * k * k;
  float turn = 6.2832 * aLook.z * 7.0;
  vShape = vec3(cos(turn), sin(turn), 1.0 / mix(1.0, aLook.w, smoothstep(5.0, 8.0, px)));
  gl_PointSize = max(px, 1.7);
  gl_Position = max(vC.r, vC.b) < 0.0004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
  steady();
}`;
/** A soft dot, round or drawn out to one side: vShape says which way and how much. */
export const ROUND_DOT = /* glsl */ `
varying vec3 vC;
varying vec3 vShape;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  c = vec2(c.x * vShape.x + c.y * vShape.y, (c.y * vShape.x - c.x * vShape.y) * vShape.z);
  float d = dot(c, c) * 4.0;
  if (d > 1.0) discard;
  gl_FragColor = vec4(vC * (exp(-d * 5.0) - 0.0067), 1.0);
}`;

/** By what stars are in them: most are old. */
const TINTS = ([[0.4, '#ffc476'], [0.24, '#ffad58'], [0.16, '#ffdfb4'], [0.08, '#ff9142'], [0.12, '#c4d8ff']] as const).map(([share, hex]) => [share, new THREE.Color(hex)] as const);
function tintOf(k: number): THREE.Color {
  for (const [share, color] of TINTS) if ((k -= share) < 0) return color;
  return TINTS[0][1];
}

export function createRunners(strands: readonly Strand[], uStrands: THREE.IUniform): { points: THREE.Points; update(show: Show): void } {
  const chance = seeded(77), position: number[] = [], run: number[] = [], look: number[] = [], tints: number[] = [], uHalfH = val(1), uFlow = val(0);
  const add = (on: number, u: number, wide: number, size: number, light: number, by: number, round: number, { r, g, b }: THREE.Color) => {
    // Close to the middle of its strand, a few farther out.
    const far = wide * (chance() < 0.72 ? 0.62 * Math.sqrt(chance()) : 0.6 + 2.6 * chance() ** 2.2), turn = 2 * Math.PI * chance(), s = strands[on];
    position.push(0, 0, 0);
    run.push(on, u, far * Math.cos(turn), far * Math.sin(turn));
    look.push(size, light, by, round);
    tints.push(r, g, b, (s.thread ? 0 : 2) + +s.back);
  };
  const lengths = strands.map(({ length, thread }) => (thread ? length : 0)), all = lengths.reduce((a, b) => a + b, 0), rows = strands.flatMap(({ thread }, row) => (thread ? [] : [row]));
  strands.forEach((s, row) => {
    const n = Math.round(s.thread ? (ON_OTHERS * lengths[row]) / all : ON_OURS * s.share);
    for (let i = 0; i < n; i++) {
      const k = chance(), large = k > 0.965 ? 1 : k > 0.86 ? 0.45 : 0;
      add(row, (i + chance()) / n, s.thread ? 0.09 : 0.12, 0.034 + 0.022 * chance() + large * (0.05 + 0.05 * chance()), (0.3 + 0.55 * chance() ** 3) * (1 + 0.9 * large), chance(), 0.3 + 0.7 * chance(), tintOf(chance()));
    }
  });
  for (let i = 0; i < LARGE; i++) add(rows[Math.floor(chance() ** 1.5 * rows.length)], (i + 0.15 + 0.7 * chance()) / LARGE, 0.16, 0.11 + 0.08 * chance(), 0.95 + 0.5 * chance(), 1.2 + 0.4 * chance(), 0.35 + 0.65 * chance(), tintOf(chance()));
  for (const [size, light, hex] of [[1.5, 0.16, '#ffa55c'], [0.62, 0.55, '#ffb870'], [0.26, 2.4, '#ffe2b8']] as const) {
    const { r, g, b } = new THREE.Color(hex);
    position.push(US.at.x, US.at.y, US.at.z);
    run.push(-1, 0, 0, 0);
    look.push(size, light, 0.5, 1);
    tints.push(r, g, b, 0);
  }

  const g = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', position, 3], ['aRun', run, 4], ['aLook', look, 4], ['aTint', tints, 4]] as const) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), size));
  const points = new THREE.Points(g, paint(VS, ROUND_DOT, { ...shared, uStrands, uHalfH, uFlow, uHalf: HALF }));
  points.frustumCulled = false;
  return {
    points,
    update({ dt, streams, less }) {
      uHalfH.value = drawing.height / 2;
      // They have to stop and stand, so it adds up. Whole rounds are not dropped: each has a pace of its own.
      if (!less) uFlow.value += dt * streams * PACE;
    },
  };
}
