// neighbourhood/gasStream.ts — the way gas takes from a swollen star to the one that draws
// it over, and where the two such pairs of T2 are. PURE.

import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { SUN_IN_NEIGHBOURHOOD } from '../../sceneParams';
import { FIELD_STARS, PARTNER, ROCHE_LOBE_HOST } from '../neighbours';

type Vec3 = readonly [number, number, number];

export interface StreamPath {
  start: Vector3;
  control: Vector3;
  end: Vector3;
  dist: number;
}

/** How far aside the turning of the pair carries the gas, as a share of its way. */
const BOW = 0.35;
const UP = new Vector3(0, 1, 0);

/** From just outside the one star to just outside the other. */
export function streamPath(donor: Vec3, donorRadius: number, accretor: Vec3, accretorRadius: number): StreamPath {
  const from = new Vector3(...donor), to = new Vector3(...accretor), dir = to.clone().sub(from).normalize();
  const start = from.addScaledVector(dir, donorRadius * 1.05), end = to.addScaledVector(dir, -accretorRadius * 1.05);
  const dist = start.distanceTo(end);
  const control = start.clone().add(end).multiplyScalar(0.5).addScaledVector(new Vector3().crossVectors(UP, dir).normalize(), dist * BOW);
  return { start, end, control, dist };
}

/** Puts `out` a share `k` of the way along. */
export function alongStream({ start, control, end }: StreamPath, k: number, out: Vector3): Vector3 {
  const l = 1 - k;
  return out.set(0, 0, 0).addScaledVector(start, l * l).addScaledVector(control, 2 * l * k).addScaledVector(end, k * k);
}

// ── the close pair ──────────────────────────────────────────────────────────

/** The small hot star that circles a swollen one, in a frame that turns with it. */
export const COMPANION = { position: [1.25, 0, 0] as [number, number, number], radius: 0.1, temperature: 0.95 };
export const COMPANION_TILT: [number, number, number] = [0.35, 0, 0.2];
const CIRCLES_IN_S = 75;
export const companionTurned = (t: number) => (t / CIRCLES_IN_S) * Math.PI * 2;

const TILT = new Quaternion().setFromEuler(new Euler(...COMPANION_TILT)), turn = new Quaternion(), ONE = new Vector3(1, 1, 1);

/** Where that frame is, for a pair whose swollen star is at `host`. */
export function pairFrame(host: Vector3, t: number, out: Matrix4): Matrix4 {
  return out.compose(host, turn.setFromAxisAngle(UP, companionTurned(t)).premultiply(TILT), ONE);
}

const HERE: Vec3 = [0, 0, 0];
/** That pair's, in its own frame; then the one from the partner star to the player's sun. */
export const PAIR = 0, OURS = 1;
export const STREAMS: readonly StreamPath[] = [
  streamPath(HERE, FIELD_STARS[ROCHE_LOBE_HOST].radius, COMPANION.position, COMPANION.radius),
  streamPath(PARTNER.position, PARTNER.radius, SUN_IN_NEIGHBOURHOOD.position, SUN_IN_NEIGHBOURHOOD.sunRadius),
];
