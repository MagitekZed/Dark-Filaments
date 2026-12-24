// neighbourhood/falling.ts — how the motes of a tap in T2 set out from what it touched
// (touches.ts), before they fall into the player's sun. PURE.

import * as THREE from 'three';
import type { Mote, Rgb } from '../../feedback/mote';
import { STAR_SWELL, SUN_IN_NEIGHBOURHOOD } from '../../sceneParams';
import { FIELD_STARS, PARTNER } from '../neighbours';
import { touched as solarTouched } from '../solar/touches';
import { IN_TURN } from './answers';
import { COMPANION } from './gasStream';
import { blows, FIRST_DWARF_LIGHT, gasAt, lightAt, LIGHTS, memberAt, PARTNER_LIGHT, radiusOf, SUN, SUN_LIGHT, type Owned, type Places } from './things';
import type { Touch } from './touches';

const TURN = Math.PI * 2;

// ── colours ─────────────────────────────────────────────────────────────────

const RED: Rgb = [1.0, 0.30, 0.10], AMBER: Rgb = [1.0, 0.66, 0.26], BLUE: Rgb = [0.52, 0.72, 1.25];
const blend = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** The colour of each light's flare, stronger than that of its face: a flare is seen
 *  against its own star. */
export const FLARE_TINTS: readonly Rgb[] = Array.from({ length: LIGHTS }, (_, light) => {
  if (light >= FIRST_DWARF_LIGHT) return [1.0, 0.27, 0.09];
  if (light === SUN_LIGHT) return [1.0, 0.72, 0.36];
  const { temperature } = light < PARTNER_LIGHT ? FIELD_STARS[light] : light === PARTNER_LIGHT ? PARTNER : COMPANION;
  return temperature < 0.5 ? blend(RED, AMBER, temperature * 2) : blend(AMBER, BLUE, Math.min(1, temperature * 2.4 - 1.2));
});
const GAS: Rgb = [1.0, 0.58, 0.22], WALL: Rgb = [0.34, 0.64, 1.25], YOUNG: Rgb = [0.60, 0.80, 1.30];

// ── setting out ─────────────────────────────────────────────────────────────

/** From here a planet is so small that motes close around it would be one blot. */
const PLANET_ROOM = 2;

const v = new THREE.Vector3(), w = new THREE.Vector3();
const between = (a: number, b: number) => a + (b - a) * Math.random();
const anyWay = (out: THREE.Vector3) => out.set(between(-1, 1), between(-1, 1), between(-1, 1));

/** Matter thrown up from a place `out` from the middle of something, the way `way` or, where
 *  that would hide it, more to the side as seen from `eye`. */
function thrownUp(middle: THREE.Vector3, out: number, way: THREE.Vector3, eye: THREE.Vector3, tint: Rgb | null): (mote: Mote) => void {
  const toEye = eye.clone().sub(middle).normalize(), up = way.clone().addScaledVector(anyWay(w), 0.15);
  up.addScaledVector(toEye, -up.dot(toEye)).normalize().addScaledVector(way, 0.35).normalize();
  const from = middle.clone().addScaledVector(up, out);
  return (m) => {
    m.tint = tint;
    m.pos.copy(from);
    m.vel.copy(up).multiplyScalar(between(4, 7.5)).addScaledVector(anyWay(w), 3.4);
  };
}

/** Returns how each mote of a tap sets out from what it touched, `t` on the shared clock.
 *  `swell`: how many times its own size the sun is drawn. `turnedSun`: how far it has turned
 *  about its axis. `eye`: where the camera is. */
export function setsOut(touch: Touch, owned: Owned, places: Places, swell: number, turnedSun: number, eye: THREE.Vector3, t: number): (mote: Mote) => void {
  switch (touch.what) {
    case 'solar': {
      const setOut = solarTouched(touch.touch, turnedSun, swell, t, PLANET_ROOM), { solar } = places;
      if (touch.touch.what === 'sun') {
        const radius = SUN_IN_NEIGHBOURHOOD.sunRadius * (swell / STAR_SWELL);
        return thrownUp(SUN, 1.2 * radius, v.copy(touch.touch.at).transformDirection(solar), eye, null);
      }
      return (m) => {
        setOut(m);
        const { carry } = m;
        if (carry) m.carry = (time, age, out) => (carry(time, age, out), out.applyMatrix4(solar));
        else m.pos.applyMatrix4(solar);
      };
    }
    case 'light': {
      const from = lightAt(touch.light, t, new THREE.Vector3()), out = 1.1 * radiusOf(touch.light, owned), tint = FLARE_TINTS[touch.light];
      if (!blows(touch.light, owned)) return thrownUp(from, out, touch.at, eye, tint);
      // A wind leaves on all sides.
      return (m) => {
        m.tint = tint;
        anyWay(v).normalize();
        m.pos.copy(from).addScaledVector(v, out);
        m.vel.copy(v).multiplyScalar(between(5, 8)).addScaledVector(anyWay(w), 1);
      };
    }
    case 'gas': {
      // Some of it is flung off the stream, to one side.
      const from = gasAt(touch.stream, touch.k, t, new THREE.Vector3()), along = gasAt(touch.stream, touch.k + 0.02, t, v).sub(from).normalize();
      const side = along.cross(w.copy(eye).sub(from).normalize()).multiplyScalar(Math.random() < 0.5 ? 1 : -1);
      return thrownUp(from, 0.05, side, eye, GAS);
    }
    case 'cluster': {
      let n = 0;
      const { cluster } = places;
      return (m) => {
        const i = n++ % touch.members.length, member = touch.members[i];
        m.tint = YOUNG;
        // Each waits at its star until that one's turn has come.
        const turn = i * IN_TURN, leaves = anyWay(new THREE.Vector3()).multiplyScalar(2.2);
        m.carriedFor = turn + 0.1;
        m.carry = (_time, age, out) => {
          if (cluster) memberAt(member, cluster, out).addScaledVector(leaves, Math.max(0, age - turn));
        };
      };
    }
    case 'bubble': {
      const { at } = touch;
      return (m) => {
        m.tint = WALL;
        anyWay(v).multiplyScalar(0.14).add(at).normalize();
        m.pos.copy(v).multiplyScalar(places.bubble).add(SUN);
        // Along the wall with the wave, before they fall in.
        m.vel.copy(v).sub(at).multiplyScalar(between(8, 26)).addScaledVector(anyWay(w), 0.8);
      };
    }
    case 'nothing':
      return (m) => {
        // From one spot on screen, but at depths of their own.
        touch.from.at(touch.start + between(-2.4, 2.4), m.pos);
        m.vel.set(between(-1, 1), between(-0.5, 0.5), between(-1, 1)).normalize().multiplyScalar(between(1.75, 4.75));
      };
  }
}

/** How far apart the two of a pair are, and how many times a second they circle. */
const PAIR_APART = 0.2, PAIR_TURNS = 1.5;

/** Sends the motes of a tap out two by two, one circling the other all the way down. */
export function inPairs(setOut: (mote: Mote) => void): (mote: Mote) => void {
  let first: Mote | null = null;
  return (m) => {
    if (!first) {
      setOut(m);
      first = m;
      return;
    }
    const other = first, { spawnTime } = other, from = Math.random() * TURN, tilt = between(-0.6, 0.6), step = new THREE.Vector3();
    first = null;
    m.tint = other.tint;
    m.vel.copy(other.vel);
    m.carriedFor = Infinity;
    m.carry = (_time, age, out) => {
      // Once the other has landed, this one goes on alone, as fast as the two were.
      if (!other.alive || other.spawnTime !== spawnTime || other.flashStart > 0) {
        m.carriedFor = 0;
        out.add(step);
        return;
      }
      const a = from + PAIR_TURNS * TURN * age;
      step.copy(out);
      out.copy(other.pos);
      out.x += Math.cos(a) * PAIR_APART;
      out.y += Math.sin(a) * PAIR_APART;
      out.z += Math.sin(a) * PAIR_APART * tilt;
      step.subVectors(out, step);
    };
  };
}
