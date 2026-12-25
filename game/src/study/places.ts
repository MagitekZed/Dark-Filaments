// study/places.ts — where the members of the Local Group are, in T5's own still frame. PURE.
//
// Catalog values: galactic longitude and latitude (degrees) and distance (kpc) from the sun, turned
// into places as seen from the middle of our galaxy. T5's frame is fixed to the sky, so one
// rotation takes the one to the other (fitted on the five small galaxies of satellites.ts, which
// it meets within 0.4 degrees).

import * as THREE from 'three';

const DEG = Math.PI / 180, SUN = 8.18;
/** Rows: T5's x, y, z in galactic X (to the center), Y (l = 90), Z (north). */
const TO_T5 = new THREE.Matrix4().set(
  -0.46262, 0.86882, 0.17644, 0,
  -0.45809, -0.06386, -0.88661, 0,
  -0.75904, -0.49099, 0.42754, 0,
  0, 0, 0, 1);

const unit = (l: number, b: number) => new THREE.Vector3(Math.cos(b * DEG) * Math.cos(l * DEG), Math.cos(b * DEG) * Math.sin(l * DEG), Math.sin(b * DEG));

/** From the middle of our galaxy, in kpc, in T5's frame. */
export function placeOf(l: number, b: number, d: number): THREE.Vector3 {
  return unit(l, b).multiplyScalar(d).sub(new THREE.Vector3(SUN, 0, 0)).applyMatrix4(TO_T5);
}

/** A direction on the sky from right ascension and declination, in T5's frame. */
function equatorial(ra: number, dec: number): THREE.Vector3 {
  const x = Math.cos(dec * DEG) * Math.cos(ra * DEG), y = Math.cos(dec * DEG) * Math.sin(ra * DEG), z = Math.sin(dec * DEG);
  // J2000 to galactic.
  return new THREE.Vector3(
    -0.0548755604 * x - 0.8734370902 * y - 0.4838350155 * z,
    0.4941094279 * x - 0.4448296300 * y + 0.7469822445 * z,
    -0.8676661490 * x - 0.1980763734 * y + 0.4559837762 * z).applyMatrix4(TO_T5);
}

export interface Sky { ra: number; dec: number }
/** At a place on the sky: away from us, north and east. */
export function skyAxes({ ra, dec }: Sky) {
  const away = equatorial(ra, dec), north = equatorial(ra, dec + 0.01).sub(equatorial(ra, dec - 0.01)).normalize();
  return { away, north, east: equatorial(ra + 0.01, dec).sub(equatorial(ra - 0.01, dec)).normalize() };
}

/** How a disc lies: its long axis on the sky (degrees from north through east), how far it is
 *  tipped (0 face-on), which side is nearer, and whether the end at `pa` goes away from us.
 *  The quaternion takes +y to its axis, about which it turns as ours does in T5, and +x to the
 *  long axis. */
export function lieOf(sky: Sky, pa: number, incl: number, nearSide: number, recedes: boolean): THREE.Quaternion {
  const { away, north, east } = skyAxes(sky);
  const toward = (a: number) => north.clone().multiplyScalar(Math.cos(a * DEG)).addScaledVector(east, Math.sin(a * DEG));
  const long = toward(pa), near = toward(nearSide);
  near.addScaledVector(long, -near.dot(long)).normalize();
  // Down the disc toward its near side.
  const down = near.multiplyScalar(Math.cos(incl * DEG)).addScaledVector(away, -Math.sin(incl * DEG));
  // What stands at `long` moves along ±down: away from us means against `down`.
  const axis = long.clone().cross(down).multiplyScalar(recedes ? -1 : 1).normalize();
  const z = long.clone().cross(axis);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(long, axis, z));
}

/** A place on such a disc from where it is seen on the sky: arc minutes east and north of its
 *  middle, at a distance in kpc. Answers in kpc in the disc's own plane (x, z). */
export function inDiscOf(sky: Sky, lie: THREE.Quaternion, east: number, north: number, d: number): [number, number] {
  const axes = skyAxes(sky), k = (d * DEG) / 60, x = new THREE.Vector3(1, 0, 0).applyQuaternion(lie), z = new THREE.Vector3(0, 0, 1).applyQuaternion(lie);
  // Solve for the two amounts whose projections give it.
  const a = x.dot(axes.east), b = z.dot(axes.east), c = x.dot(axes.north), e = z.dot(axes.north), det = a * e - b * c;
  return [((east * e - north * b) / det) * k, ((a * north - c * east) / det) * k];
}

/** The long axis of something seen on the sky at (l, b), `pa` degrees from north through east, in the plane of the sky. */
export function longAxis(l: number, b: number, pa: number): THREE.Vector3 {
  const away = unit(l, b).applyMatrix4(TO_T5), pole = equatorial(0, 90), east = pole.clone().cross(away).normalize(), north = away.clone().cross(east);
  return north.multiplyScalar(Math.cos(pa * DEG)).addScaledVector(east, Math.sin(pa * DEG)).normalize();
}
