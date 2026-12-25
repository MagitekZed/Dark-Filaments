// study/veil.ts — a galaxy hides what stands behind it. Everything here is drawn as light added to light, so
// without this ours would shine through Andromeda in the crossing and turn its gold to white.
//
// What is large and drawn before the disc (ours, the Clouds, the gas) is dimmed by a dark sheet in the disc's own
// plane (disc.ts). What is small is drawn last of all and asks here how much of it is left (seenPast).

import * as THREE from 'three';

const val = <T>(value: T) => ({ value });
/** How much of what is behind the middle of the disc is taken away, and between which radii, as shares of its
 *  edge, that thins out. */
export const VEIL = { most: 0.93, from: 0.52, to: 0.96 } as const;
/** Andromeda and Triangulum: where, the axis of the disc, how far it reaches, how dense it is. */
export const veils = { uVeilAt: val([new THREE.Vector3(), new THREE.Vector3()]), uVeilAxis: val([new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, 0)]), uVeilFar: val([new THREE.Vector2(1, 0), new THREE.Vector2(1, 0)]) };
export const SEEN_PAST = /* glsl */ `
uniform vec3 uVeilAt[2], uVeilAxis[2]; uniform vec2 uVeilFar[2];
/** How much of the light of a place in the scene comes past the two great discs. */
float seenPast(vec3 p) {
  float left = 1.0;
  for (int i = 0; i < 2; i++) {
    vec3 way = p - cameraPosition; float t = dot(uVeilAt[i] - cameraPosition, uVeilAxis[i]) / dot(way, uVeilAxis[i]);
    if (t > 0.0 && t < 1.0) left *= 1.0 - uVeilFar[i].y * (1.0 - smoothstep(${VEIL.from.toFixed(2)}, ${VEIL.to.toFixed(2)}, length(cameraPosition + way * t - uVeilAt[i]) / uVeilFar[i].x));
  }
  return left;
}`;
const way = new THREE.Vector3(), q = new THREE.Vector3();
/** The same, for a script. */
export function seenPast(p: THREE.Vector3, eye: THREE.Vector3): number {
  let left = 1;
  for (let i = 0; i < 2; i++) {
    const at = veils.uVeilAt.value[i], axis = veils.uVeilAxis.value[i], far = veils.uVeilFar.value[i]; way.copy(p).sub(eye);
    const t = q.copy(at).sub(eye).dot(axis) / way.dot(axis);
    if (t > 0 && t < 1) left *= 1 - far.y * (1 - THREE.MathUtils.smoothstep(q.copy(eye).addScaledVector(way, t).distanceTo(at) / far.x, VEIL.from, VEIL.to));
  }
  return left;
}
