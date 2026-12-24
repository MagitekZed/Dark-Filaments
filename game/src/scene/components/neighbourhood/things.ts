// neighbourhood/things.ts — what there is in T2 that a tap can touch, and where it is at a
// time on the shared clock. PURE.

import * as THREE from 'three';
import { SUN_IN_NEIGHBOURHOOD } from '../../sceneParams';
import { BOB, bobbing, BROWN_DWARFS, FIELD_STARS, PARTNER, ROCHE_LOBE_HOST, seedOf, WOLF_RAYET_HOSTS, WOLF_RAYET_SWELL } from '../neighbours';
import { clusterStars, OPEN_CLUSTER } from '../openClusterStars';
import { alongStream, COMPANION, PAIR, pairFrame, STREAMS } from './gasStream';

export const SUN = new THREE.Vector3(...SUN_IN_NEIGHBOURHOOD.position);

/** What shines on its own, by number: the field stars as in FIELD_STARS, then these. */
export const PARTNER_LIGHT = FIELD_STARS.length, COMPANION_LIGHT = PARTNER_LIGHT + 1, SUN_LIGHT = COMPANION_LIGHT + 1, FIRST_DWARF_LIGHT = SUN_LIGHT + 1;
export const LIGHTS = FIRST_DWARF_LIGHT + BROWN_DWARFS.length;

/** What the player owns of it. */
export interface Owned {
  partner: boolean;
  /** Gas streams between close stars. */
  streams: boolean;
  dwarfs: number;
  wolfRayets: number;
  cluster: boolean;
  /** How far out the wall of the Local Bubble is, 0 for none. */
  bubble: number;
}

export function isThere(light: number, owned: Owned): boolean {
  if (light === PARTNER_LIGHT) return owned.partner;
  if (light === COMPANION_LIGHT) return owned.streams;
  return light - FIRST_DWARF_LIGHT < owned.dwarfs;
}

/** Whether it is a Wolf-Rayet star, with a wind of its own. */
export function blows(light: number, owned: Owned): boolean {
  const number = WOLF_RAYET_HOSTS.indexOf(light);
  return number >= 0 && number < owned.wolfRayets;
}

const DWARF_RADIUS = 0.22;

export function radiusOf(light: number, owned: Owned): number {
  if (light < PARTNER_LIGHT) return FIELD_STARS[light].radius * (blows(light, owned) ? WOLF_RAYET_SWELL : 1);
  if (light === PARTNER_LIGHT) return PARTNER.radius;
  if (light === COMPANION_LIGHT) return COMPANION.radius;
  return light === SUN_LIGHT ? SUN_IN_NEIGHBOURHOOD.sunRadius : DWARF_RADIUS;
}

const pair = new THREE.Matrix4(), host = new THREE.Vector3();
const starAt = (star: number, t: number, out: THREE.Vector3) => bobbing(FIELD_STARS[star].position, seedOf(star), BOB, t, out);
const pairAt = (t: number) => pairFrame(starAt(ROCHE_LOBE_HOST, t, host), t, pair);

export function lightAt(light: number, t: number, out: THREE.Vector3): THREE.Vector3 {
  if (light < PARTNER_LIGHT) return starAt(light, t, out);
  if (light === PARTNER_LIGHT) return out.set(...PARTNER.position);
  if (light === COMPANION_LIGHT) return out.set(...COMPANION.position).applyMatrix4(pairAt(t));
  if (light === SUN_LIGHT) return out.copy(SUN);
  return out.set(...BROWN_DWARFS[light - FIRST_DWARF_LIGHT]);
}

/** Gas a share `k` of its way along a stream. */
export function gasAt(stream: number, k: number, t: number, out: THREE.Vector3): THREE.Vector3 {
  alongStream(STREAMS[stream], k, out);
  return stream === PAIR ? out.applyMatrix4(pairAt(t)) : out;
}

/** Where the parts that turn are in the world: the solar system, and the open cluster if
 *  there is one. */
export interface Places {
  solar: THREE.Matrix4;
  cluster: THREE.Matrix4 | null;
}

const MEMBERS = clusterStars(OPEN_CLUSTER).positions;
export const MEMBER_COUNT = OPEN_CLUSTER.starCount;
/** A star of the open cluster. */
export const memberAt = (i: number, cluster: THREE.Matrix4, out: THREE.Vector3) => out.fromArray(MEMBERS, i * 3).applyMatrix4(cluster);
