// neighbourhood/answers.ts — how what a tap in T2 touched answers it (touches.ts). Each
// thing answers in a way the real one could: a star flares, a brown dwarf glows up, a
// Wolf-Rayet star blows off a shell of its wind, gas surges on its way to the next star, a
// wave runs around the wall of the Local Bubble. Whoever draws it reads ANSWERS. PURE.

import * as THREE from 'three';
import { HELD, least, lit, SPENT, stepLit, type Lit } from '../../feedback/touch';
import { ROCHE_LOBE_HOST } from '../neighbours';
import { feedSun } from '../solar/touches';
import { OURS, PAIR, STREAMS } from './gasStream';
import { blows, COMPANION_LIGHT, LIGHTS, MEMBER_COUNT, PARTNER_LIGHT, SUN_LIGHT, type Owned, type Places } from './things';
import type { Touch } from './touches';

/** Places on the wall of the bubble that can be lit at once. */
export const WALL_TOUCHES = 5;
/** Waves in that wall, shells of a Wolf-Rayet star's wind, and surges in one stream of gas,
 *  that can be on their way at once. */
export const WAVES = 6, SHELLS = 14, SURGES = 4;
/** Seconds a wave and a shell last, and a surge takes from one star to the other. */
export const WAVE_SECONDS = 2.6, SHELL_SECONDS = 2.4;
const SURGE_SECONDS = 0.95;
/** How far along the stream nothing of a surge is left to be seen. */
const OFF_THE_END = 1.4;
/** Seconds after the last at which another leaves, and how far apart two surges keep. */
const NEXT_WAVE = 0.42, NEXT_SHELL = 0.5, NEXT_SURGE = 0.36;
/** Radians apart at which two places on the wall are one. */
const SAME_WALL = 0.5;
/** Seconds a star far behind takes to come out of line again. */
const PASSES_IN = 1.5;
/** Seconds from one star of the cluster to the next. */
export const IN_TURN = 0.1;
/** Seconds ago, for what is not on its way. */
const GONE = 99;

interface Touched extends Lit {
  /** Which way out from its middle it was touched. */
  at: THREE.Vector3;
}
interface LightAnswer extends Touched {
  /** Of a star far behind it: -1 not in line yet, 0 in line, 1 past. And seconds it has yet
   *  to stay in line. */
  passing: number;
  inLine: number;
}
export interface GasAnswer extends Lit {
  /** How far along the stream each surge is, and 0..1, how far it has come up. */
  surges: { at: number; up: number }[];
}

export const ANSWERS = {
  lights: Array.from({ length: LIGHTS }, (): LightAnswer => ({ ...lit(), at: new THREE.Vector3(0, 1, 0), passing: 1, inLine: 0 })),
  /** Of the open cluster. `due`: seconds until its turn. */
  members: Array.from({ length: MEMBER_COUNT }, () => ({ ...lit(), due: Infinity })),
  /** Where the wall of the bubble was touched, and the waves that have left from there. */
  wall: Array.from({ length: WALL_TOUCHES }, (): Touched => ({ ...lit(), at: new THREE.Vector3(0, 1, 0) })),
  waves: Array.from({ length: WAVES }, () => ({ age: GONE, at: new THREE.Vector3(0, 1, 0) })),
  /** `star`: the light it is blown off by. `ragged`: a number of its own. */
  shells: Array.from({ length: SHELLS }, () => ({ age: GONE, star: 0, ragged: 0 })),
  streams: STREAMS.map((): GasAnswer => ({ ...lit(), surges: Array.from({ length: SURGES }, () => ({ at: GONE, up: 0 })) })),
};

/** Carries every answer on by dt seconds. */
export function stepAnswers(dt: number): void {
  for (const l of ANSWERS.lights) {
    // Into line at once, and slowly out of it on the other side.
    l.inLine -= dt;
    l.passing = l.inLine > 0 ? l.passing * Math.exp(-dt * 20) : Math.min(1, l.passing + dt / PASSES_IN);
    stepLit(l, dt, 0.75);
  }
  for (const m of ANSWERS.members) {
    m.due -= dt;
    if (m.due <= 0) [m.due, m.held] = [Infinity, HELD];
    stepLit(m, dt, 0.5);
  }
  for (const w of ANSWERS.wall) stepLit(w, dt, 0.7);
  for (const one of [...ANSWERS.waves, ...ANSWERS.shells]) one.age = Math.min(GONE, one.age + dt);
  ANSWERS.streams.forEach((stream, i) => {
    stepLit(stream, dt, 0.6);
    for (const one of stream.surges) {
      const was = one.at;
      one.at = Math.min(GONE, was + dt / SURGE_SECONDS);
      one.up = Math.min(1, one.up + dt / 0.08);
      // Gas that falls that far lights up what it lands on.
      if (was < 1 && one.at >= 1) {
        if (i === PAIR) ANSWERS.lights[COMPANION_LIGHT].held = 2 * HELD;
        else for (let n = 0; n < 6; n++) feedSun();
      }
    }
  });
}

/** How much brighter gas is a share `k` of the way along. */
export function surgeAt(stream: GasAnswer, k: number): number {
  let more = 0.9 * stream.value;
  for (const { at, up } of stream.surges) if (at < OFF_THE_END) more += 4 * up * Math.exp(-(((k - at) / 0.13) ** 2));
  return 1 + Math.min(5, more);
}

/** One that can leave now, unless the last is too close behind. None is ever taken from its
 *  way. */
function free<T extends { age: number }>(all: T[], lasts: number, next: number, near: (one: T) => boolean): T | undefined {
  return all.some((one) => one.age < next && near(one)) ? undefined : all.find((one) => one.age >= lasts);
}

function surge(stream: number, k: number): void {
  const answer = ANSWERS.streams[stream];
  answer.held = HELD;
  if (answer.surges.some((one) => Math.abs(one.at - k) < NEXT_SURGE)) return;
  const spare = answer.surges.find((one) => one.at >= OFF_THE_END);
  if (spare) Object.assign(spare, { at: k, up: 0 });
}

/** What is still lit follows the finger. */
function follow(l: Touched, at: THREE.Vector3): void {
  if (l.value > SPENT) l.at.lerp(at, 0.3).normalize();
  else l.at.copy(at);
  l.held = HELD;
}

function flare(light: number, at: THREE.Vector3): void {
  const l = ANSWERS.lights[light];
  follow(l, at);
  if (l.passing >= 1) l.passing = -1;
  l.inLine = HELD;
}

const way = new THREE.Vector3();

/** Lets what was touched answer. The solar system's own answers are in solar/touches.ts. */
export function answer(touch: Touch, owned: Owned, places: Places): void {
  switch (touch.what) {
    case 'solar':
      if (touch.touch.what === 'sun') flare(SUN_LIGHT, way.copy(touch.touch.at).transformDirection(places.solar));
      break;
    case 'light': {
      const { light, at } = touch;
      flare(light, at);
      if (owned.streams && light === ROCHE_LOBE_HOST) surge(PAIR, 0);
      if (owned.streams && light === PARTNER_LIGHT) surge(OURS, 0);
      if (!blows(light, owned)) break;
      const shell = free(ANSWERS.shells, SHELL_SECONDS, NEXT_SHELL, (s) => s.star === light);
      if (shell) Object.assign(shell, { age: 0, star: light, ragged: Math.random() });
      break;
    }
    case 'gas':
      surge(touch.stream, touch.k - 0.05);
      break;
    case 'cluster':
      touch.members.forEach((m, i) => {
        const member = ANSWERS.members[m];
        if (i === 0 || member.value > SPENT) member.held = HELD;
        else member.due = Math.min(member.due, i * IN_TURN);
      });
      break;
    case 'bubble': {
      // The light that is there follows the finger; anywhere else another one comes up.
      const nearest = least(ANSWERS.wall, (w) => (w.value > SPENT ? w.at.angleTo(touch.at) : Infinity)), dark = least(ANSWERS.wall, (w) => w.value);
      follow(dark.value > SPENT || (nearest.value > SPENT && nearest.at.angleTo(touch.at) < SAME_WALL) ? nearest : dark, touch.at);
      const wave = free(ANSWERS.waves, WAVE_SECONDS, NEXT_WAVE, (one) => one.at.angleTo(touch.at) < SAME_WALL);
      if (wave) Object.assign(wave, { age: 0, at: touch.at });
      break;
    }
  }
}
