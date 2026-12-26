// localGroup/onStage.ts — how the scene of T6 and whoever draws one of its two moves
// (moves/moveState.ts) share the eye and the picture. The way of the eye: moves/ways.ts.
//
// At rest the scene's own rig holds the eye (RestingEye in cameraRig.tsx): beside Andromeda until that is
// owned, and beyond it from then on. There it swings a little.
//
//   A move takes the eye with takeEye(), sets the camera of the layer itself in every frame, with
//   lookFrom(), and gives the eye back with restEye(). Then it rests, and the swing begins from nothing,
//   so there is no jump. Without movement it is the same, only that the one picture is changed for the
//   other in the dark: restEye() alone does that.
//
//   During the arrival `arrival.at` says at which second of it the picture is drawn. At 0 it is T5's own,
//   with T5's sky and its small galaxies where T5 has them. null: everything is where it is in T6. As
//   long as T5 is on stage as well our galaxy turns just as it does there, without anybody asking for it.
//
// Everything that depends on where the eye is follows the camera the scene is drawn with, whoever sets it.

import * as THREE from 'three';
import { rest, type View } from '../../moves/ways';
import { prefersReducedMotion } from '../../stage/reducedMotion';

/** Beside Andromeda, and beyond it. */
export type Place = 'P1' | 'P2';

/** Where the eye rests, for how many seconds already, and whether a move has it. */
export const eye: { place: Place; seconds: number; taken: boolean } = { place: 'P1', seconds: 0, taken: false };

/** The view from where the eye rests, now or in so many seconds. */
export const restingView = (aspect: number, later = 0): View => rest(eye.place, aspect, prefersReducedMotion() ? 0 : eye.seconds + later);

/** A move begins. Answers with the view it begins from. */
export function takeEye(aspect: number): View {
  eye.taken = true;
  return restingView(aspect);
}
/** The move is over: the eye rests there. */
export function restEye(place: Place): void {
  Object.assign(eye, { place, seconds: 0, taken: false });
}

/** The second of the arrival at which the picture is drawn. */
export const arrival: { at: number | null } = { at: null };

/** Puts a camera into a view. */
export function lookFrom(camera: THREE.PerspectiveCamera, view: View): void {
  camera.position.set(...view.eye);
  camera.up.set(...view.up);
  camera.fov = view.fov;
  camera.lookAt(...view.to);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
/** The view a camera has: T5's, from which the arrival begins (ways.arrive). */
export function viewOf(camera: THREE.PerspectiveCamera): View {
  const at = camera.position, ahead = new THREE.Vector3(0, 0, -40).applyQuaternion(camera.quaternion).add(at), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  return { eye: at.toArray(), to: ahead.toArray(), up: up.toArray(), fov: camera.fov };
}
