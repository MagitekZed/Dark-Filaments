// solar/touches.ts — what a tap on the solar system touches, and how that answers.
//
// Whatever is nearest the finger on screen is touched: the sun, a planet, the comet, or
// one of the two belts. It lights up in its own way (ANSWERS, read by whoever draws it),
// and what the tap pulls toward the sun starts from there. A tap on nothing in particular
// is not answered here.

import * as THREE from 'three';
import type { Mote } from '../../feedback/mote';
import { COMET, NEPTUNE, neptuneAngle, PLUTO_PATH, plutoAnomaly, pointOn, roundPath } from './orbits';
import { orbitAngle, PLANETS } from './planets';
import type { SolarProgress } from './progress';

const TURN = Math.PI * 2;

/** The planets as T1 has them, then Neptune and Pluto. `rings`: how far out they go. */
const BODIES = [
  ...PLANETS.map((p) => ({ path: roundPath(p.orbitRadius), angle: (t: number) => orbitAngle(p, t), radius: p.planetRadius ?? 0.2, rings: (p.planetRadius ?? 0.2) * (p.rings?.outerRadius ?? 0), tilt: p.axialTilt ?? 0, far: false })),
  { path: roundPath(NEPTUNE.radius), angle: neptuneAngle, radius: 0.34, rings: 0, tilt: 0, far: true },
  { path: PLUTO_PATH, angle: plutoAnomaly, radius: 0.13, rings: 0, tilt: 0, far: true },
];
export const NEPTUNE_INDEX = PLANETS.length, PLUTO_INDEX = PLANETS.length + 1;

/** Radius, how far to both sides it is dense, and seconds once around: the asteroid belt,
 *  between Mars and Jupiter, then the Kuiper belt. */
export const BELTS = [{ radius: 8.55, spread: 0.33, seconds: 160 }, { radius: 15.8, spread: 0.55, seconds: 680 }] as const;

export type Touch =
  | { what: 'sun'; at: THREE.Vector3 }
  | { what: 'body'; body: number }
  | { what: 'belt'; belt: 0 | 1; angle: number }
  | { what: 'comet' };

// ── what is touched ─────────────────────────────────────────────────────────

/** Pixels a tap may miss by. A finger is blunt. */
const SLACK = { finger: 16, mouse: 7 };
/** Nothing is so small on screen that only a perfect tap would do. */
const SMALLEST = 6;
const BELT_SAMPLES = 180;
/** The comet is lost to sight closer to the camera than this (Comet.tsx). */
const COMET_FROM = 11;

const p = new THREE.Vector3(), q = new THREE.Vector3();
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), BALL = new THREE.Sphere(new THREE.Vector3(), 1), RINGS = new THREE.Plane();

/** Everything is in the solar system's own units, with the sun at the origin. */
export function whatIsTouched(eye: THREE.PerspectiveCamera, width: number, height: number, x: number, y: number, finger: boolean, swell: number, now: SolarProgress, t: number): Touch | null {
  const slack = finger ? SLACK.finger : SLACK.mouse;
  /** Pixels from the tap, distance from the camera, and pixels to a unit there. */
  const see = (v: THREE.Vector3) => {
    const depth = -q.copy(v).applyMatrix4(eye.matrixWorldInverse).z;
    q.copy(v).project(eye);
    const sx = (q.x * 0.5 + 0.5) * width, sy = (0.5 - q.y * 0.5) * height;
    return { sx, sy, away: depth > 0.1 ? Math.hypot(sx - x, sy - y) : Infinity, depth, unit: (eye.projectionMatrix.elements[5] * height) / 2 / Math.max(depth, 0.1) };
  };

  const sun = see(p.set(0, 0, 0));
  ray.setFromCamera(ndc.set((x / width) * 2 - 1, 1 - (y / height) * 2), eye);
  type Hit = { touch: Touch; depth: number; missedBy: number };
  const hits: Hit[] = [];
  const consider = (touch: Touch, s: ReturnType<typeof see>, reach: number) => {
    const missedBy = s.away - Math.max(SMALLEST, reach * s.unit);
    if (missedBy <= slack) hits.push({ touch, depth: s.depth, missedBy: Math.max(0, missedBy) });
  };

  BODIES.forEach((b, body) => {
    if (b.far && now.resonance <= 0) return;
    const s = see(pointOn(b.path, b.angle(t), p));
    // A tap on the rings is a tap on the planet.
    const onRings = b.rings > 0 && ray.ray.distanceSqToPoint(p) < b.rings ** 2
      && !!ray.ray.intersectPlane(RINGS.setFromNormalAndCoplanarPoint(q.set(0, Math.cos(b.tilt), Math.sin(b.tilt)), p), q) && q.distanceTo(p) < b.rings;
    if (onRings) s.away = 0;
    const behindSun = s.depth > sun.depth && Math.hypot(s.sx - sun.sx, s.sy - sun.sy) < sun.unit * swell;
    if (!behindSun) consider({ what: 'body', body }, s, b.radius);
  });
  const c = see(cometAt(t, p));
  if (c.depth > COMET_FROM) consider({ what: 'comet' }, c, 0.12);
  consider({ what: 'sun', at: new THREE.Vector3() }, sun, swell);

  if (hits.length) {
    // The nearest to the camera of those the tap is on; else the one it only just missed.
    const best = hits.reduce((a, b) => (b.missedBy < a.missedBy || (b.missedBy === a.missedBy && b.depth < a.depth) ? b : a));
    if (best.touch.what === 'sun') onTheSun(swell, best.touch.at);
    return best.touch;
  }

  // A belt seen nearly from the side is two lines, one behind the other: the near one is
  // tried first.
  let belt: Touch | null = null, least = Infinity;
  BELTS.forEach(({ radius, spread }, i) => {
    for (let k = 0; k < BELT_SAMPLES; k++) {
      const angle = (k / BELT_SAMPLES) * TURN;
      const s = see(p.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius));
      const missedBy = s.away - spread * s.unit * 0.8 - slack * 0.5;
      const rank = Math.max(0, s.away) + (s.depth > sun.depth ? 1e3 : 0);
      if (missedBy <= 0 && rank < least) [belt, least] = [{ what: 'belt', belt: i as 0 | 1, angle }, rank];
    }
  });
  return belt;
}

/** Where `ray` meets the sun; at its rim, if it passes just beside. */
function onTheSun(swell: number, out: THREE.Vector3): void {
  BALL.radius = swell;
  if (!ray.ray.intersectSphere(BALL, out)) ray.ray.closestPointToPoint(BALL.center, out).normalize();
}

const cometAt = (t: number, out: THREE.Vector3) => pointOn(COMET.path, COMET.startAngle + (t / COMET.seconds) * TURN, out);

// ── how it answers ──────────────────────────────────────────────────────────

/** Comes up fast while it is being touched, and dies down slowly after. */
interface Lit { value: number; held: number }
const HELD = 0.12, RISES = 22;
const lit = (): Lit => ({ value: 0, held: 0 });
function step(l: Lit, dt: number, fades: number): void {
  l.held -= dt;
  l.value = l.held > -dt ? l.value + (1 - l.value) * Math.min(1, dt * RISES) : l.value * Math.exp(-dt / fades);
}

export const SUN_TOUCHES = 5, KNOCKS = 12;
/** Seconds the rocks take to find their way back. */
export const KNOCKED_FOR = 2.8;
/** Seconds after which they are farthest out. */
export const FARTHEST_AT = 0.5;

interface SunTouch extends Lit { at: THREE.Vector3 }

export const ANSWERS = {
  /** Where the sun was touched, on the star itself, and how bright that still is. */
  sun: Array.from({ length: SUN_TOUCHES }, (): SunTouch => ({ ...lit(), at: new THREE.Vector3(0, 1, 0) })),
  /** `gleam` is what the planet's materials read. */
  bodies: BODIES.map(() => ({ ...lit(), gleam: new THREE.Vector2() })),
  comet: lit(),
  /** Per belt, x: the angle, moving with the rocks. y: how brightly they catch the light.
   *  z: seconds since they were struck. w: how hard, 0 for none. */
  knocks: BELTS.map(() => ({ value: Array.from({ length: KNOCKS }, () => new THREE.Vector4(0, 0, KNOCKED_FOR, 0)), lit: Array.from({ length: KNOCKS }, lit) })),
  /** What the sun gains, for a moment, from what falls into it. */
  fed: { value: 0 },
};

/** Carries every answer on by dt seconds. */
export function stepAnswers(dt: number): void {
  for (const s of ANSWERS.sun) step(s, dt, 0.9);
  for (const b of ANSWERS.bodies) {
    step(b, dt, 0.8);
    b.gleam.x = b.value;
  }
  step(ANSWERS.comet, dt, 1.6);
  ANSWERS.knocks.forEach(({ value, lit }, i) => {
    value.forEach((k, slot) => {
      step(lit[slot], dt, 0.8);
      k.x += (dt / BELTS[i].seconds) * TURN;
      k.y = lit[slot].value;
      k.z += dt;
      if (k.z >= KNOCKED_FOR) k.w = 0;
    });
  });
  ANSWERS.fed.value *= Math.exp(-dt / 0.45);
}

const MOST_FED = 0.22;
/** One mote has reached the sun. */
export function feedSun(): void {
  ANSWERS.fed.value += (MOST_FED - ANSWERS.fed.value) * 0.12;
}

/** How far out rocks struck so long ago are, 1 at the farthest. As in AsteroidBelt.tsx. */
export const thrown = (seconds: number) => (seconds / FARTHEST_AT) * Math.exp(1 - seconds / FARTHEST_AT) * (1 - THREE.MathUtils.smoothstep(seconds, 0.6 * KNOCKED_FOR, KNOCKED_FOR));

/** Taps closer together than this on the star (the cosine of the angle) or along a belt
 *  are one place, whose answer goes on. */
const SAME_SPOT = 0.94, SAME_ROCKS = 0.8;
/** An answer this weak can be given up for another without anyone seeing it go. */
const SPENT = 0.06;
const least = <T>(all: readonly T[], by: (one: T) => number) => all.reduce((a, b) => (by(b) < by(a) ? b : a));

/** @param turned how far the sun has turned about its axis */
function answer(touch: Touch, turned: number): void {
  if (touch.what === 'sun') {
    const at = touch.at.clone().normalize().applyAxisAngle(UP, -turned);
    const nearest = least(ANSWERS.sun, (s) => (s.value > SPENT ? -s.at.dot(at) : 2)), free = least(ANSWERS.sun, (s) => s.value);
    if ((nearest.value > SPENT && nearest.at.dot(at) > SAME_SPOT) || free.value > SPENT) {
      // The flare that is there follows the finger.
      nearest.at.lerp(at, 0.3).normalize();
      nearest.held = HELD;
    } else {
      free.at.copy(at);
      free.held = HELD;
    }
  } else if (touch.what === 'body') ANSWERS.bodies[touch.body].held = HELD;
  else if (touch.what === 'comet') ANSWERS.comet.held = HELD;
  else {
    const { value, lit } = ANSWERS.knocks[touch.belt], { radius } = BELTS[touch.belt];
    const away = (k: THREE.Vector4) => Math.abs(angleBetween(k.x, touch.angle)) * radius, left = (k: THREE.Vector4) => k.w * Math.max(thrown(k.z), k.z < FARTHEST_AT ? 1 : 0);
    // Rocks that are still out there are lit again, and thrown only once they are back.
    const there = value.filter((k) => left(k) > SPENT && away(k) < SAME_ROCKS);
    for (const k of there) lit[value.indexOf(k)].held = HELD;
    const free = least(value, left);
    if (there.length || left(free) > SPENT) return;
    const near = value.reduce((sum, k) => sum + left(k) * Math.exp(-((away(k) / 0.8) ** 2)), 0);
    free.set(touch.angle, 0, 0, Math.max(0.2, 1 - near));
    Object.assign(lit[value.indexOf(free)], { value: 0, held: HELD });
  }
}
const angleBetween = (a: number, b: number) => ((((a - b) % TURN) + TURN * 1.5) % TURN) - Math.PI;

// ── what falls from there ───────────────────────────────────────────────────

const UP = new THREE.Vector3(0, 1, 0);
type Tint = NonNullable<Mote['tint']>;
const ROCK: Tint = { far: [0.86, 0.60, 0.40], near: [1.0, 0.92, 0.78] };
const ICE: Tint = { far: [0.66, 0.84, 1.0], near: [0.95, 0.98, 1.0] };
/** Of each planet, in the order of BODIES. */
const BODY_TINTS: Tint[] = (
  [[0.80, 0.72, 0.64], [1.0, 0.84, 0.52], [0.56, 0.80, 1.0], [1.0, 0.56, 0.36], [1.0, 0.78, 0.54], [1.0, 0.88, 0.62], [0.50, 0.72, 1.0], [0.92, 0.80, 0.68]] as const
).map((far) => ({ far, near: [1.0, 0.96, 0.88] }));

const between = (a: number, b: number) => a + (b - a) * Math.random();

/** Lets what was touched answer, `t` on the shared clock. Returns how each mote of the tap
 *  sets out from it. `swell`: how many times its own size the sun is drawn. */
export function touched(touch: Touch, turned: number, swell: number, t: number): (mote: Mote) => void {
  answer(touch, turned);
  switch (touch.what) {
    case 'sun': {
      // Thrown up from the face and wide enough to be seen past its edge, then back down.
      const out = touch.at.clone().normalize();
      return (m) => {
        m.pos.copy(out).multiplyScalar(1.2 * swell);
        m.vel.set(between(-1, 1), between(-1, 1), between(-1, 1)).multiplyScalar(4.2).addScaledVector(out, between(3.4, 6.2));
      };
    }
    case 'body': {
      // Once or so around the planet, then away, with the speed that leaves it with.
      const { path, angle, radius } = BODIES[touch.body], tint = BODY_TINTS[touch.body];
      return (m) => {
        const from = Math.random() * TURN, wide = radius * between(1.5, 2.3) + 0.12, tilt = between(-0.5, 0.5), turns = between(3.6, 5.4);
        m.tint = tint;
        m.carriedFor = between(0.7, 1.5);
        m.carry = (time, age, out) => {
          const a = from + turns * age, r = wide * (1 + 0.25 * age);
          pointOn(path, angle(time), out);
          out.x += Math.cos(a) * r;
          out.y += Math.sin(a) * r * tilt;
          out.z += Math.sin(a) * r;
        };
      };
    }
    case 'comet':
      return (m) => {
        m.tint = ICE;
        m.pos.copy(cometAt(t, p)).addScaledVector(q.set(between(-1, 1), between(-1, 1), between(-1, 1)), 0.12);
        // Blown off away from the sun before it is drawn in.
        m.vel.copy(p).normalize().multiplyScalar(between(0.6, 2.6)).addScaledVector(q, 1.3);
      };
    case 'belt': {
      const { radius, spread } = BELTS[touch.belt], tint = touch.belt ? ICE : ROCK;
      return (m) => {
        const a = touch.angle + between(-0.5, 0.5) / radius, r = radius + between(-1, 1) * spread;
        m.tint = tint;
        m.pos.set(Math.cos(a) * r, between(-0.12, 0.12), Math.sin(a) * r);
        // Still going round, but too slowly to stay.
        const round = between(0.4, 3.4), out = between(-0.5, 2.8);
        m.vel.set(Math.cos(a) * out - Math.sin(a) * round, between(-1.4, 1.8), Math.sin(a) * out + Math.cos(a) * round);
      };
    }
  }
}
