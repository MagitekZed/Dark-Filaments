// scene/feedback/touch.ts — what every tier's taps have in common: finding what is under
// the finger, and answers that light up at once, die down slowly and are never cut short.
// PURE. How a tier uses it: components/solar/touches.ts.

import * as THREE from 'three';

// ── what is under the finger ────────────────────────────────────────────────

/** Pixels a tap may miss by. A finger is blunt. */
const SLACK = { finger: 16, mouse: 7 };
/** Nothing is so small on screen that only a perfect tap would do. */
const SMALLEST = 6;

export interface Seen {
  /** Where on screen, and how many pixels from the tap (infinite behind the camera). */
  sx: number;
  sy: number;
  away: number;
  /** Distance from the camera, and pixels to one world unit there. */
  depth: number;
  unit: number;
}

interface Hit<T> {
  touch: T;
  depth: number;
  missedBy: number;
}

const q = new THREE.Vector3(), ndc = new THREE.Vector2(), caster = new THREE.Raycaster();

/** The scene as one tap sees it. `eye` has to be the camera the tier is drawn with at that
 *  moment, or the answer lands away from the finger. */
export class UnderFinger<T> {
  readonly slack: number;
  /** From the camera through the finger. */
  readonly ray: THREE.Ray;
  private readonly hits: Hit<T>[] = [];
  private readonly eye: THREE.PerspectiveCamera;
  private readonly at: { x: number; y: number; width: number; height: number };

  constructor(eye: THREE.PerspectiveCamera, width: number, height: number, x: number, y: number, finger: boolean) {
    this.eye = eye;
    this.at = { x, y, width, height };
    this.slack = finger ? SLACK.finger : SLACK.mouse;
    caster.setFromCamera(ndc.set((x / width) * 2 - 1, 1 - (y / height) * 2), eye);
    this.ray = caster.ray.clone();
  }

  see(v: THREE.Vector3): Seen {
    const { x, y, width, height } = this.at;
    const depth = -q.copy(v).applyMatrix4(this.eye.matrixWorldInverse).z;
    q.copy(v).project(this.eye);
    const sx = (q.x * 0.5 + 0.5) * width, sy = (0.5 - q.y * 0.5) * height;
    return { sx, sy, away: depth > 0.1 ? Math.hypot(sx - x, sy - y) : Infinity, depth, unit: (this.eye.projectionMatrix.elements[5] * height) / 2 / Math.max(depth, 0.1) };
  }

  /** Something round, `reach` world units from its middle to its edge. */
  consider(touch: T, seen: Seen, reach: number): void {
    const missedBy = seen.away - Math.max(SMALLEST, reach * seen.unit);
    if (missedBy <= this.slack) this.hits.push({ touch, depth: seen.depth, missedBy: Math.max(0, missedBy) });
  }

  /** The nearest to the camera of those the tap is on; else the one it only just missed. */
  best(): T | null {
    if (!this.hits.length) return null;
    return this.hits.reduce((a, b) => (b.missedBy < a.missedBy || (b.missedBy === a.missedBy && b.depth < a.depth) ? b : a)).touch;
  }
}

/** Whether `s` is hidden by something round, `radius` world units from its middle to its
 *  edge. */
export const behind = (s: Seen, cover: Seen, radius: number): boolean => s.depth > cover.depth && Math.hypot(s.sx - cover.sx, s.sy - cover.sy) < radius * cover.unit;

const BALL = new THREE.Sphere();
/** Which way out from the middle of a ball a ray meets it; the nearest way, if it passes
 *  just beside. */
export function wayOut(ray: THREE.Ray, middle: THREE.Vector3, radius: number, out: THREE.Vector3): void {
  BALL.set(middle, radius);
  if (!ray.intersectSphere(BALL, out)) ray.closestPointToPoint(middle, out);
  out.sub(middle).normalize();
}

const TURN = Math.PI * 2;
/** From b to a the short way round, in radians. */
export const angleBetween = (a: number, b: number): number => ((((a - b) % TURN) + TURN * 1.5) % TURN) - Math.PI;

// ── answers ─────────────────────────────────────────────────────────────────

/** 0..1. Set `held` to HELD to light it up; stepLit() does the rest. */
export interface Lit {
  value: number;
  held: number;
}
export const HELD = 0.12;
const RISES = 22;

export const lit = (): Lit => ({ value: 0, held: 0 });

/** Comes up fast while it is held, then dies down to a third in every `fades` seconds. */
export function stepLit(l: Lit, dt: number, fades: number, rises = RISES): void {
  l.held -= dt;
  l.value = l.held > -dt ? l.value + (1 - l.value) * Math.min(1, dt * rises) : l.value * Math.exp(-dt / fades);
}

/** An answer this weak can be given up for another without anyone seeing it go. A stronger
 *  one never is: a new tap then goes to what is already answering nearby. */
export const SPENT = 0.06;

/** Still shows, or is about to: a second finger may land before the first one's answer has
 *  taken its first step. */
export const busy = (l: Lit): boolean => l.value > SPENT || l.held > 0;

export const least = <T>(all: readonly T[], by: (one: T) => number): T => all.reduce((a, b) => (by(b) < by(a) ? b : a));

/** Which of several answers that can go on at once a tap goes to: the one going on closer
 *  than `same`, else a free one, or if there is none the nearest. `fresh`: it was free, and
 *  can be put where the tap is. */
export function slotFor<T>(slots: readonly T[], away: (slot: number) => number, same: number, isBusy: (one: T) => boolean): { slot: number; fresh: boolean } {
  const all = slots.map((_, i) => i);
  const nearest = least(all, (i) => (isBusy(slots[i]) ? away(i) : Infinity)), free = all.find((i) => !isBusy(slots[i]));
  const fresh = free !== undefined && !(isBusy(slots[nearest]) && away(nearest) < same);
  return { slot: fresh ? free : nearest, fresh };
}
