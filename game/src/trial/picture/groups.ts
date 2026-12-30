// picture/groups.ts — the group that falls in: five to seven old galaxies, close together, out of the void beside a thread and with it
// into a knot that has been bought. When one sets out, how far it has come and whether it was caught: story.ts.
//
// Nothing else here travels as one body, and that is how one notices it. Its way hangs only on which one it is and on how much had
// been bought, so everybody sees the same ones.

import * as THREE from 'three';
import { paint, val } from '../../scene/components/localGroup/paint';
import { seeded } from '../../scene/components/seeded';
import { steady } from '../../scene/components/steady';
import { drawing, HALF } from '../../scene/stage/drawing';
import type { Knot } from '../find';
import type { Show } from '../scene';
import { FALLS, LAST, type Group } from '../story';
import { FATE, shared } from './path';
import { ROUND_DOT } from './runners';
import { knot, WOUND } from './web';

/** Into which knot, along which thread, so many units of it, and once so much has been bought: each knot has to shine. All of them lie
 *  inside a phone's window. The last quarter of a thread was too little: mostly a finger's width in 40 seconds, and nobody saw it move.
 *  And so far `beside` the thread it sets out, to the right and up, on the side where it is dark or still mist. On a bright thread, among
 *  galaxies of its own color, only those found one who knew where to look; and matter does fall out of the voids to the threads. */
const WAYS: ReadonlyArray<readonly [into: string, thread: string, units: number, bought: number, beside: readonly [number, number]]> = [
  ['Shapley Supercluster', 'thread', 13, 1, [-4.4, -0.4]],
  ['Coma Cluster', 'thread 31', 8, 2, [2.7, -2]],
  ['Perseus Cluster', 'thread 31', 8, 3, [1.3, -3.3]], ['Perseus Cluster', 'thread 57', 8, 3, [1, -2.8]],
  ['Centaurus Cluster', 'thread', 9, 4, [-3.5, -0.9]],
];
/** The last one sets out from here, by way of this place to Coma, and gets only so far. There it is in the void between the threads, away
 *  from all else a finger could mean, and from our thread, which goes dark. */
const LAST_FROM = [3.6, -12.6, -4.6], LAST_BY = [3, -9.6, -5.2], LAST_STOPS = 0.42;
/** From end to end of a group, in units; and how far beside its middle they are. How large and how bright each is: more than any that
 *  runs along a thread by itself (runners.ts), or they are lost among those. */
const LONG = 0.8, BESIDE = 0.36, SIZE = [0.17, 0.25], LIGHT = [1.9, 2.8];
const MOST = 7, LEAST = 5, BENDS = 4;
/** Seconds in which it comes up out of nothing, and in which it sinks into the knot; if it hurries, in this last part of its time. */
const COMES = 4, SINKS = 2, SINKS_FAST = 0.15;
/** With less movement it stands there on its way. */
const STANDS_AT = 0.5;
const OLD = ['#ffc476', '#ffad58', '#ffdfb4', '#ff9142'].map((hex) => new THREE.Color(hex));
const soft = (x: number) => THREE.MathUtils.smoothstep(x, 0, 1);

export interface Way {
  into: Knot;
  bought: number;
  curve: THREE.Curve<THREE.Vector3>;
  length: number;
}
export const ways: readonly Way[] = WAYS.map(([name, thread, units, bought, [x, y]]) => {
  const into = knot(name), all = WOUND.find((t) => t.name === thread)!.path, last = all.length - 1;
  // Where it ends: at one of the ends of its thread, or at Centaurus, which lies on ours.
  const end = all.reduce((best, p, i) => (p.distanceTo(into.at) < all[best].distanceTo(into.at) ? i : best), 0), back = end < last / 2 ? 1 : -1, path = [all[end]];
  let length = 0, i = end;
  while (length < units && all[i + back]) {
    length += all[i].distanceTo(all[i + back]);
    path.push(all[(i += back)]);
  }
  // It nears the thread all of the way, and does not follow its small bends.
  const along = new THREE.CatmullRomCurve3(path.reverse(), false, 'centripetal'), places = along.getSpacedPoints(BENDS).map((p, k) => p.add(new THREE.Vector3(x, y, 0).multiplyScalar(1 - soft(k / BENDS))));
  const curve = new THREE.CatmullRomCurve3(places, false, 'centripetal');
  return { into, bought, curve, length: curve.getLength() };
});
const COMA = knot('Coma Cluster'), toComa = new THREE.CatmullRomCurve3([new THREE.Vector3(...LAST_FROM), new THREE.Vector3(...LAST_BY), COMA.at], false, 'centripetal');
export const lastWay: Way = { into: COMA, bought: WAYS.length, curve: toComa, length: toComa.getLength() };
const FIRST = seeded(61)();
export function wayOf({ n, bought }: Pick<Group, 'n' | 'bought'>): Way {
  if (n === LAST) return lastWay;
  const open = ways.filter((way) => way.bought <= bought);
  return open[Math.floor(((FIRST + 0.618034 * n) % 1) * open.length)];
}

const VS = /* glsl */ `
attribute vec4 aLook; // how large, how much light, by chance, how round
attribute vec3 aTint;
uniform float uHalfH, uGlow;
varying vec3 vC;
varying vec3 vShape;
${FATE}
${steady(20)}
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float px = aLook.x * projectionMatrix[1][1] * uHalfH / max(-mv.z, 10.0), k = min(1.0, px / 1.7), turn = 44.0 * aLook.z;
  vC = aTint * aLook.y * uGlow * depthOf(position) * k * k;
  vShape = vec3(cos(turn), sin(turn), 1.0 / mix(1.0, aLook.w, smoothstep(5.0, 8.0, px)));
  gl_PointSize = max(px, 1.7);
  gl_Position = max(vC.r, vC.b) < 0.0004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
  steady();
}`;

export interface Groups {
  points: THREE.Points;
  /** Where its middle is. */
  middle(group: Group, less: boolean): THREE.Vector3;
  update(show: Show): void;
}
export function createGroups(): Groups {
  const [position, look, tint] = [3, 4, 3].map((size) => new THREE.BufferAttribute(new Float32Array(size * MOST), size)), g = new THREE.BufferGeometry();
  g.setAttribute('position', position).setAttribute('aLook', look).setAttribute('aTint', tint);
  const uHalfH = val(1), uGlow = val(0), points = new THREE.Points(g, paint(VS, ROUND_DOT, { ...shared, uHalfH, uGlow, uHalf: HALF }));
  let made: number | null = null, each: Array<{ ahead: number; aside: THREE.Vector3; pace: number; from: number }> = [];
  /** What the galaxies of the n-th one look like. */
  const make = (n: number) => {
    const chance = seeded(7000 + n), many = LEAST + Math.floor(chance() * (MOST - LEAST + 1)), first = 2 * Math.PI * chance();
    made = n;
    // A loose handful, none right on top of another, and not a string of beads: as the seeds of a sunflower lie, but shaken.
    each = Array.from({ length: many }, (_, i) => {
      const turn = first + 2.4 * i + 0.9 * (chance() - 0.5), far = BESIDE * Math.sqrt((i + 0.2 + 0.6 * chance()) / many);
      return { ahead: 0.7 * LONG * (chance() - 0.5), aside: new THREE.Vector3(far * Math.cos(turn), far * Math.sin(turn), 0), pace: 0.45 + 0.35 * chance(), from: 2 * Math.PI * chance() };
    });
    each.forEach((_, i) => {
      const { r, g: green, b } = OLD[Math.floor(chance() * OLD.length)];
      look.setXYZW(i, THREE.MathUtils.lerp(SIZE[0], SIZE[1], chance()), THREE.MathUtils.lerp(LIGHT[0], LIGHT[1], chance()), chance(), 0.45 + 0.55 * chance());
      tint.setXYZ(i, r, green, b);
    });
    g.setDrawRange(0, many);
    look.needsUpdate = tint.needsUpdate = true;
  };
  const p = new THREE.Vector3();
  /** On its way, `ahead` units before its middle. */
  const at = ({ curve, length }: Way, way: number, ahead = 0) => curve.getPointAt(THREE.MathUtils.clamp((LONG / 2 + way * (length - LONG / 2) + ahead) / length, 0, 1), p);
  const placeOf = ({ n, way }: Group, less: boolean) => (n === LAST ? LAST_STOPS * (less ? 1 : way) : less ? STANDS_AT : way);
  return {
    points,
    middle: (group, less) => at(wayOf(group), placeOf(group, less)).clone(),
    update({ group, less, time }) {
      uHalfH.value = drawing.height / 2;
      uGlow.value = 0;
      if (!group) return;
      if (made !== group.n) make(group.n);
      const { n, age, hurries, glow } = group, on = wayOf(group), place = placeOf(group, less), stays = n === LAST;
      const sinks = stays ? 1 : hurries ? (1 - hurries.t / hurries.seconds) / SINKS_FAST : (FALLS.seconds - age) / SINKS;
      uGlow.value = soft(age / COMES) * soft(sinks) * (1 + soft(glow));
      // They draw together as they fall in.
      const apart = less || stays ? 1 : soft(3 * (1 - place));
      each.forEach(({ ahead, aside, pace, from }, i) => {
        at(on, place, apart * ahead).addScaledVector(aside, apart * (less ? 1 : 1 + 0.35 * Math.sin(pace * time + from)));
        position.setXYZ(i, p.x, p.y, p.z);
      });
      position.needsUpdate = true;
    },
  };
}
