// scene/transitions/pullBackMath.ts — the math of the shared tier transition.
// PURE (no three, no React), unit-tested in src/test/engine/pull_back.test.ts.
//
// Every tier-up after T1→T2 is one idea: the camera pulls back until everything
// the player built is a point of light inside something larger. Two live scenes
// take part, each with its own camera rig still running underneath:
//
//   outgoing: distance from its focus grows   ×1      → ×zoom
//   incoming: distance from `home` grows      ×1/zoom → ×1
//
// Both grow by the same factor every instant, so the two scenes shrink on
// screen at the same rate and read as one continuous move. `home` is the spot in
// the new scene the old one collapses onto. The incoming offset reaches exactly
// ×1 with zero speed, so the live rig simply carries on: there is no hand-off
// and nothing to snap.

export type Vec3 = readonly [number, number, number];

export interface PullBack {
  /** Point in the OUTGOING scene the camera recedes from. */
  focusOut: Vec3;
  /** Point in the INCOMING scene where the outgoing one ends up. */
  home: Vec3;
  /** How many times further away the camera ends. 1 = plain dissolve. */
  zoom: number;
  seconds: number;
}

export interface PullBackFrame {
  /** Multiplier on the outgoing camera's distance from focusOut. */
  outgoingDistance: number;
  /** Multiplier on the incoming camera's distance from home. */
  incomingDistance: number;
  /** Brightness of each scene. They always sum to 1. */
  outgoingWeight: number;
  incomingWeight: number;
  /** 0..1: how far the outgoing focus has slid to home's place on screen. */
  align: number;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** 0..1 with zero speed AND zero acceleration at both ends. */
export function smootherstep(x: number): number {
  const t = clamp01(x);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

const between = (x: number, a: number, b: number) => smootherstep((x - a) / (b - a));

// The dissolve sits in the middle of the pull: by then the old scene has shrunk
// enough to be a thing rather than a place, and the new one has not yet arrived.
// It ends early enough that no star of the old scene is still a disc when it is
// dim enough to look grey.
const DISSOLVE_START = 0.28;
const DISSOLVE_END = 0.66;

/** Everything that depends on time, at progress p in 0..1. */
export function pullBackFrame(p: number, zoom: number): PullBackFrame {
  const e = smootherstep(p);
  const incomingWeight = zoom === 1 ? e : between(e, DISSOLVE_START, DISSOLVE_END);
  return {
    outgoingDistance: Math.pow(zoom, e),
    incomingDistance: Math.pow(zoom, e - 1),
    outgoingWeight: 1 - incomingWeight,
    incomingWeight,
    // Done sliding before the incoming scene is bright enough to compare with.
    align: between(e, 0, (DISSOLVE_START + DISSOLVE_END) / 2),
  };
}

/** Move `eye` along its line from `focus` so its distance is multiplied. */
export function scaleFrom(focus: Vec3, eye: Vec3, k: number): [number, number, number] {
  return [
    focus[0] + (eye[0] - focus[0]) * k,
    focus[1] + (eye[1] - focus[1]) * k,
    focus[2] + (eye[2] - focus[2]) * k,
  ];
}
