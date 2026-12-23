// scene/transitions/nestedMove.ts — the math of the shared tier transition.
// No React; unit-tested in src/test/engine/nested_move.test.ts.
//
// Every tier-up is one idea: what the player built turns out to be a
// small part of something larger. So the old scene is PLACED inside the new one,
// at a real spot, size and orientation, and one camera travels from the old
// scene's view to the new scene's view through that single space. Each scene is
// drawn from that same camera, expressed in its own coordinates.
//
// Because it is one space, nothing has to be dissolved to make the two agree. The
// old scene shrinks onto its own place, where the new scene already holds the
// stars it becomes, and the new scene's nearest stars are what the old one had
// for a sky.
//
// Both ends are exact: at 0 the camera is the old tier's live rig, at 1 the new
// tier's, and it leaves and arrives with no speed of its own, so the rigs simply
// carry on. There is no hand-off and nothing to snap.

import { MathUtils, Quaternion, Vector3 } from 'three';

export type Vec3 = readonly [number, number, number];

/** Where the old tier's scene sits inside the new tier's. */
export interface Nesting {
  /** The point of the old scene that lands on `home`. */
  focusOut: Vec3;
  home: Vec3;
  /** Size of the old scene in the new one: new units per old unit. */
  scale: number;
  /** Set when the old scene is a piece of the new scene's turning body (T4's arm
   *  in T5's disc): how far it is turned about the body's axis, in radians. It
   *  then rides along with the body, tilt and spin included. */
  onBody?: number;
  /** When the old scene's own light goes out, as progress from..to. */
  release?: readonly [number, number];
  /** Set when the new scene's nested copy is not a stand-in but the very same
   *  picture (T1's solar system in T2). It then comes up exactly as the old scene
   *  goes, so that together they are always lit once. */
  sameThing?: boolean;
  /** How many times larger than their surroundings stars end up being drawn. */
  starSwell?: number;
  seconds: number;
}

export interface Pose {
  position: Vector3;
  quaternion: Quaternion;
  fov: number;
}

export interface Placement {
  focusOut: Vector3;
  home: Vector3;
  scale: number;
  /** Rotation from the old scene's axes to the new one's. */
  turn: Quaternion;
}

const Y = new Vector3(0, 1, 0);
const identity = new Quaternion();
const azimuth = (v: Vector3) => Math.atan2(v.x, v.z);

/** Place the old scene for one move. Unless it belongs to a body of the new scene,
 *  it is turned about its own vertical so that both rigs look along the same
 *  bearing: the camera then only has to pull back and tilt, never swing around. */
export function place(n: Nesting, from: Pose, to: Pose, body = identity): Placement {
  const focusOut = new Vector3(...n.focusOut);
  const home = new Vector3(...n.home);
  const p: Placement = { focusOut, home, scale: n.scale, turn: new Quaternion() };
  if (n.onBody !== undefined) return rideBody(p, body, n.onBody);
  const before = from.position.clone().sub(focusOut);
  const after = to.position.clone().sub(home);
  p.turn.setFromAxisAngle(Y, azimuth(after) - azimuth(before));
  return p;
}

const aboutAxis = new Quaternion();

/** Keep a placement fixed to a body that turns while the camera is leaving. */
export function rideBody(p: Placement, body: Quaternion, angle: number): Placement {
  p.turn.copy(body).multiply(aboutAxis.setFromAxisAngle(Y, angle));
  return p;
}

/** A pose in the old scene, as seen in the new one. */
export function toNew(p: Placement, old: Pose, out: Pose): Pose {
  out.position.copy(old.position).sub(p.focusOut).multiplyScalar(p.scale).applyQuaternion(p.turn).add(p.home);
  out.quaternion.copy(p.turn).multiply(old.quaternion);
  out.fov = old.fov;
  return out;
}

const inverse = new Quaternion();

/** A pose in the new scene, as seen in the old one. */
export function toOld(p: Placement, now: Pose, out: Pose): Pose {
  inverse.copy(p.turn).invert();
  out.position.copy(now.position).sub(p.home).applyQuaternion(inverse).divideScalar(p.scale).add(p.focusOut);
  out.quaternion.copy(inverse).multiply(now.quaternion);
  out.fov = now.fov;
  return out;
}

export const makePose = (): Pose => ({ position: new Vector3(), quaternion: new Quaternion(), fov: 50 });

const start = makePose();
const a = new Vector3(), b = new Vector3();
const swing = new Quaternion();

/** The travelling camera in the NEW scene's coordinates, at e in 0..1. Distance
 *  from home grows by the same factor every instant, which is what makes a zoom
 *  across scales feel like one steady motion. */
export function travel(p: Placement, from: Pose, to: Pose, e: number, out: Pose): Pose {
  toNew(p, from, start);
  a.copy(start.position).sub(p.home);
  b.copy(to.position).sub(p.home);
  const near = a.length(), far = b.length();
  a.divideScalar(near);
  b.divideScalar(far);
  swing.setFromUnitVectors(a, b).slerp(identity, 1 - e);
  out.position.copy(a).applyQuaternion(swing).multiplyScalar(near * Math.pow(far / near, e)).add(p.home);
  out.quaternion.copy(start.quaternion).slerp(to.quaternion, e);
  out.fov = MathUtils.lerp(from.fov, to.fov, e);
  return out;
}

// ── timing ────────────────────────────────────────────────────────────────────

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** 0..1 with zero speed AND zero acceleration at both ends. */
export function smootherstep(x: number): number {
  const t = clamp01(x);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

const between = (x: number, from: number, to: number) => smootherstep((x - from) / (to - from));

export interface MoveFrame {
  /** How far along its path the camera is. */
  e: number;
  /** Light of the new scene. It comes up behind the camera's move, not ahead of
   *  it: first a few faint stars far beyond the old scene, and the whole of it only
   *  once there has been a real pull back to see it from. */
  newLight: number;
  /** Light of the old scene: full until the stars that stand for it are lit, then
   *  gone while it is still shrinking, so nothing is seen to go out. */
  oldLight: number;
  /** The new scene's own version of what the old scene was (its nested stars),
   *  growing in as the old scene becomes too small to resolve. */
  nested: number;
  /** Share of the new tier's sky. The star shells are the same in every tier, so
   *  only what differs is seen to change. */
  sky: number;
}

const RELEASE = [0.6, 0.92] as const;

/** Everything that depends on time, at progress p in 0..1. */
export function moveFrame(p: number, release: readonly [number, number] = RELEASE): MoveFrame {
  const e = smootherstep(p);
  return {
    e,
    newLight: between(p, 0.05, 0.62) ** 2,
    oldLight: 1 - between(p, release[0], release[1]),
    nested: between(e, 0.3, 0.65),
    sky: between(p, 0.1, 0.7),
  };
}
