// localGroup/places.ts — where the members of the Local Group are, in T5's own still frame, and how
// far out they are drawn. PURE.
//
// Catalog values: galactic longitude and latitude (degrees) and distance (kpc) from the sun, turned
// into places as seen from the middle of our galaxy. T5's frame is fixed to the sky, so one
// rotation takes the one to the other (fitted on the five small galaxies of
// galaxy/satellites.ts, which it meets within 0.4 degrees).
//
// Unit-tested in src/test/engine/t6_places.test.ts.

import * as THREE from 'three';
import { KPC } from '../galaxy/satellites';

const DEG = Math.PI / 180;
/** From the middle of our galaxy to the sun, kpc. */
const SUN = 8.18;
/** Rows: T5's x, y, z in galactic X (to the center), Y (l = 90), Z (north). */
const TO_T5 = new THREE.Matrix4().set(
  -0.46262, 0.86882, 0.17644, 0,
  -0.45809, -0.06386, -0.88661, 0,
  -0.75904, -0.49099, 0.42754, 0,
  0, 0, 0, 1);

const toward = (l: number, b: number) => new THREE.Vector3(Math.cos(b * DEG) * Math.cos(l * DEG), Math.cos(b * DEG) * Math.sin(l * DEG), Math.sin(b * DEG));

/** Seen from the sun, a place on the sky and how far away. */
export interface FromTheSun {
  l: number;
  b: number;
  /** kpc */
  d: number;
}
/** From the middle of our galaxy, in kpc, in T5's frame. */
export const placeOf = ({ l, b, d }: FromTheSun): THREE.Vector3 => toward(l, b).multiplyScalar(d).sub(new THREE.Vector3(SUN, 0, 0)).applyMatrix4(TO_T5);

/** A direction on the sky from right ascension and declination, in T5's frame. */
function equatorial(ra: number, dec: number): THREE.Vector3 {
  const x = Math.cos(dec * DEG) * Math.cos(ra * DEG), y = Math.cos(dec * DEG) * Math.sin(ra * DEG), z = Math.sin(dec * DEG);
  // J2000 to galactic.
  return new THREE.Vector3(
    -0.0548755604 * x - 0.8734370902 * y - 0.4838350155 * z,
    0.4941094279 * x - 0.4448296300 * y + 0.7469822445 * z,
    -0.8676661490 * x - 0.1980763734 * y + 0.4559837762 * z).applyMatrix4(TO_T5);
}

export interface Sky {
  ra: number;
  dec: number;
}
/** At a place on the sky: away from us, north and east. */
export function skyAxes({ ra, dec }: Sky) {
  return {
    away: equatorial(ra, dec),
    north: equatorial(ra, dec + 0.01).sub(equatorial(ra, dec - 0.01)).normalize(),
    east: equatorial(ra + 0.01, dec).sub(equatorial(ra - 0.01, dec)).normalize(),
  };
}

/** How a disc lies: its long axis on the sky (degrees from north through east), how far it is
 *  tipped (0 face-on), which side is nearer, and whether the end at `pa` goes away from us.
 *  The quaternion takes +y to its axis, about which it turns as ours does in T5, and +x to the
 *  long axis. */
export function lieOf(sky: Sky, pa: number, incl: number, nearSide: number, recedes: boolean): THREE.Quaternion {
  const { away, north, east } = skyAxes(sky);
  const at = (a: number) => north.clone().multiplyScalar(Math.cos(a * DEG)).addScaledVector(east, Math.sin(a * DEG));
  const long = at(pa), near = at(nearSide);
  near.addScaledVector(long, -near.dot(long)).normalize();
  // Down the disc toward its near side.
  const down = near.multiplyScalar(Math.cos(incl * DEG)).addScaledVector(away, -Math.sin(incl * DEG));
  // What stands at `long` moves along ±down: away from us means against `down`.
  const axis = long.clone().cross(down).multiplyScalar(recedes ? -1 : 1).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(long, axis, long.clone().cross(axis)));
}

/** A place on such a disc from where it is seen on the sky: arc minutes east and north of its
 *  middle, at a distance in kpc. Answers in kpc in the disc's own plane (x, z). */
export function inDiscOf(sky: Sky, lie: THREE.Quaternion, east: number, north: number, d: number): [x: number, z: number] {
  const axes = skyAxes(sky), k = (d * DEG) / 60, x = new THREE.Vector3(1, 0, 0).applyQuaternion(lie), z = new THREE.Vector3(0, 0, 1).applyQuaternion(lie);
  // Solve for the two amounts whose projections give it.
  const a = x.dot(axes.east), b = z.dot(axes.east), c = x.dot(axes.north), e = z.dot(axes.north), det = a * e - b * c;
  return [((east * e - north * b) / det) * k, ((a * north - c * east) / det) * k];
}

/** The long axis of something seen on the sky at (l, b), `pa` degrees from north through east, in the
 *  plane of the sky. */
export function longAxis({ l, b }: FromTheSun, pa: number): THREE.Vector3 {
  const away = toward(l, b).applyMatrix4(TO_T5), east = equatorial(0, 90).cross(away).normalize(), north = away.clone().cross(east);
  return north.multiplyScalar(Math.cos(pa * DEG)).addScaledVector(east, Math.sin(pa * DEG)).normalize();
}

// ── how large, and how far out ──────────────────────────────────────────────
//
// Our galaxy is drawn as T5 has it. All large galaxies are drawn LARGER times larger than they are
// against the distances between them, or there would be small spots in a great black space.

const LARGER = 8;
/** kpc between the galaxies to one unit of the scene: 13. */
export const BETWEEN = KPC * LARGER;

export const ANDROMEDA_FROM_SUN: FromTheSun = { l: 121.17, b: -21.57, d: 776 };
export const TRIANGULUM_FROM_SUN: FromTheSun = { l: 133.61, b: -31.33, d: 859 };
export const ANDROMEDA_AT = placeOf(ANDROMEDA_FROM_SUN).divideScalar(BETWEEN);
export const TRIANGULUM_AT = placeOf(TRIANGULUM_FROM_SUN).divideScalar(BETWEEN);

/** To whom a small one belongs. */
export type Host = 'ours' | 'andromeda' | 'triangulum' | 'alone' | 'edge';
const HOSTS: Partial<Record<Host, { sun: THREE.Vector3; at: THREE.Vector3; least: number }>> = {
  ours: { sun: new THREE.Vector3(), at: new THREE.Vector3(), least: 9.5 },
  andromeda: { sun: placeOf(ANDROMEDA_FROM_SUN), at: ANDROMEDA_AT, least: 13.5 },
  triangulum: { sun: placeOf(TRIANGULUM_FROM_SUN), at: TRIANGULUM_AT, least: 7 },
};
/** What belongs to a large galaxy stands farther out than it does, in its true direction and
 *  order, or it would lie inside the disc as that is drawn: at least so many units from its middle. */
export function drawnAt(from: FromTheSun, host: Host, least = HOSTS[host]?.least ?? 0): THREE.Vector3 {
  const at = placeOf(from), around = HOSTS[host];
  if (!around) return at.divideScalar(BETWEEN);
  at.sub(around.sun);
  return at.setLength(Math.hypot(at.length() / BETWEEN, least)).add(around.at);
}
