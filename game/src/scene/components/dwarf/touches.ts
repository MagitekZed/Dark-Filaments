// dwarf/touches.ts — what a tap on the dwarf spheroidal touches, and how that answers.
//
// Whatever the finger is on answers in its own way (ANSWERS, read by whoever draws it): a
// pulsating star, a companion, a stream, the arcs of bent light, or the old stars of the
// cloud itself. What the tap pulls down to the well starts from there. PURE.

import * as THREE from 'three';
import type { Mote, Rgb } from '../../feedback/mote';
import { HELD, lit, stepLit, UnderFinger, type Seen } from '../../feedback/touch';
import { press, spot, spotFor, stepSpot, type Spot } from './bound';
import { leanTo, stepLeans } from './lean';
import { MAX_PULSATORS, pulsatorStars } from './pulsators';
import { CELL, Ripples } from './ripples';
import { alongStream, COMPANIONS, DSPH_RADIUS, STREAMS, streamLength } from '../dwarfStars';

const TURN = Math.PI * 2;

export type CompanionName = keyof typeof COMPANIONS;
export type StreamName = keyof typeof STREAMS;
const COMPANION_NAMES = Object.keys(COMPANIONS) as CompanionName[], STREAM_NAMES = Object.keys(STREAMS) as StreamName[];
const each = <K extends string, V>(names: readonly K[], make: (name: K) => V) => Object.fromEntries(names.map((n) => [n, make(n)])) as Record<K, V>;

export const PULSATORS = pulsatorStars(DSPH_RADIUS * 0.78);
/** Einstein radius of the halo that holds the cloud, and of Draco's own. */
export const LENS_RADIUS = DSPH_RADIUS + 1, DRACO_LENS_RADIUS = 7;

/** How the motes of a tap fall, here and in PullParticles. */
export const FALL = { gravity: 13, drag: 0.3 };

// ── what is touched ─────────────────────────────────────────────────────────

/** How much of each thing there is to see, 0..1: written by whoever draws it. */
export const SHOWN = {
  pulsators: new Float32Array(MAX_PULSATORS),
  companions: each(COMPANION_NAMES, () => 0),
  streams: each(STREAM_NAMES, () => 0),
  lens: 0,
  /** The plane the arcs lie in, square to the line of sight. */
  lensFacing: new THREE.Quaternion(),
};
/** Fainter than this, a thing is not there to be touched yet. */
const ENOUGH = 0.3;

export type Touch = {
  /** Where the motes set out, if what is touched has no place of its own for them. */
  from: THREE.Vector3;
  /** Under the finger, level with the middle of the cloud; whether that is among its stars;
   *  and how far around it they are drawn to it. */
  at: THREE.Vector3;
  inCloud: boolean;
  reach: number;
} & (
  | { what: 'pulsator'; star: number }
  | { what: 'companion'; name: CompanionName }
  | { what: 'stream'; name: StreamName; cell: number }
  | { what: 'lens'; angle: number }
  | { what: 'cloud' }
  | { what: 'space' }
);

/** Where the bent light shows, 0..1, by the angle around the ring: a few arcs where a
 *  background source lines up. As in SubhaloSignature.tsx. */
export const arcsAt = (a: number, t: number) => THREE.MathUtils.smoothstep(0.5 + 0.34 * Math.sin(a * 2 + t * 0.05 + 0.6) + 0.24 * Math.sin(a * 3 - t * 0.04 + 2.1), 0.42, 0.95);

/** The cloud's own shape, and how far its stars are drawn to a finger at the distance the
 *  tier is seen from. */
const CLOUD = new THREE.Vector3(1, 0.72, 0.9).multiplyScalar(0.97 * DSPH_RADIUS), REACH = 5.2, SEEN_FROM = 55;
/** How far out the cloud is so bright that nothing shows through it. */
const CORE = 0.35 * DSPH_RADIUS;
/** Motes start at least so far from the well, or there would be nothing to see of their
 *  fall; and at least so far from the camera, which begins inside the cloud. */
const FALLS_FROM = 6.5, NOT_NEARER = 7;

const p = new THREE.Vector3(), q = new THREE.Vector3(), WELL = new THREE.Vector3();
const ring = new THREE.Plane();

/** Everything is in the scene's own units, with the well at the origin. */
export function whatIsTouched(eye: THREE.PerspectiveCamera, width: number, height: number, x: number, y: number, finger: boolean, t: number): Touch {
  const under = new UnderFinger<Touch>(eye, width, height, x, y, finger), { ray } = under.ray;
  const well = under.see(WELL);
  const level = Math.max(NOT_NEARER, -ray.origin.dot(ray.direction)), at = ray.at(level, new THREE.Vector3());
  const from = ray.at(Math.max(NOT_NEARER, level - Math.sqrt(Math.max(0, FALLS_FROM ** 2 - at.lengthSq()))), new THREE.Vector3());
  const here = { from, at, inCloud: q.copy(at).divide(CLOUD).length() < 1, reach: REACH * Math.min(1, level / SEEN_FROM) };

  PULSATORS.forEach(({ pos }, star) => {
    if (SHOWN.pulsators[star] > ENOUGH) under.consider({ what: 'pulsator', star, ...here }, under.see(p.set(...pos)), 0.3);
  });
  for (const name of COMPANION_NAMES) {
    if (SHOWN.companions[name] <= ENOUGH) continue;
    const { center, radius } = COMPANIONS[name], s = under.see(p.set(...center));
    // A tap on the light that Draco's halo bends is a tap on Draco.
    const onArcs = name === 'Draco Dwarf' && Math.abs(s.away - DRACO_LENS_RADIUS * s.unit) < under.slack && arcsAt(Math.atan2(s.sy - y, x - s.sx), t) > ENOUGH;
    if (onArcs) s.away = 0;
    under.consider({ what: 'companion', name, ...here }, s, 0.8 * radius);
  }
  for (const name of STREAM_NAMES) {
    if (SHOWN.streams[name] <= ENOUGH) continue;
    const { width: wide } = STREAMS[name], cells = streamLength(STREAMS[name]) / CELL;
    let best: Seen | null = null, cell = 0;
    // Both ends thin out to nothing.
    for (let k = Math.ceil(cells * 0.07); k < cells * 0.92; k++) {
      const s = under.see(alongStream(STREAMS[name], k / cells, p));
      // Behind the bright core it cannot be made out.
      const lost = s.depth > well.depth && Math.hypot(s.sx - well.sx, s.sy - well.sy) < CORE * well.unit;
      if (!lost && s.away < (best?.away ?? Infinity)) [best, cell] = [s, k];
    }
    // A long thing to miss: half the slack is enough.
    if (best) under.consider({ what: 'stream', name, cell, ...here }, best, 0.6 * wide - under.slack / 2 / best.unit);
  }
  if (SHOWN.lens > ENOUGH && ray.intersectPlane(ring.setFromNormalAndCoplanarPoint(q.set(0, 0, 1).applyQuaternion(SHOWN.lensFacing), WELL), p)) {
    p.applyQuaternion(turnedBack.copy(SHOWN.lensFacing).invert());
    const angle = Math.atan2(p.y, p.x);
    if (arcsAt(angle, t) > ENOUGH) under.consider({ what: 'lens', angle, ...here }, under.see(onRing(angle, SHOWN.lensFacing, q)), 0.3);
  }

  return under.best() ?? { what: here.inCloud ? 'cloud' : 'space', ...here };
}
const turnedBack = new THREE.Quaternion();

const onRing = (angle: number, facing: THREE.Quaternion, out: THREE.Vector3) => out.set(Math.cos(angle), Math.sin(angle), 0).multiplyScalar(LENS_RADIUS).applyQuaternion(facing);

// ── how it answers ──────────────────────────────────────────────────────────

const LENSES = 4;
/** Seconds a companion, and the arcs, take for one swing there and back. */
const COMPANION_SWINGS = [1.7], LENS_SWINGS = [1.3];
/** Taps closer together than this along the ring are one place, in radians. */
const SAME_ARC = 0.3;

/** Seconds over which taps are counted. */
const LATELY = 0.6;

interface Flex extends Spot { angle: number; aim: number }

export const ANSWERS = {
  pulsators: Array.from({ length: MAX_PULSATORS }, lit),
  /** `how`, x: how brightly it is lit. y: how far it is drawn out toward the well. */
  companions: each(COMPANION_NAMES, () => ({ ...spot(1), how: new THREE.Vector2() })),
  streams: each(STREAM_NAMES, (name) => new Ripples(streamLength(STREAMS[name]))),
  /** Per place on the ring, x: its angle. y: how far out the light is bent there. z: how
   *  much more of it is caught. */
  lens: { value: Array.from({ length: LENSES }, () => new THREE.Vector4()), spots: Array.from({ length: LENSES }, (): Flex => ({ ...spot(1), angle: 0, aim: 0 })) },
  /** What the whole lens gains, for a moment, from what falls into the well: x light, y
   *  size. */
  fed: new THREE.Vector2(),
  /** 1, or less to keep everything nearer its place. */
  moves: { value: 1 },
  /** How many taps there were in the last LATELY seconds, more or less. */
  busy: 0,
  /** The same, following slowly, as what still falls does. */
  crowd: 0,
};

/** Carries every answer on by dt seconds. */
export function stepAnswers(dt: number, moves = 1): void {
  ANSWERS.moves.value = moves;
  stepLeans(dt, moves);
  for (const s of ANSWERS.pulsators) stepLit(s, dt, 0.8);
  for (const name of COMPANION_NAMES) {
    const c = ANSWERS.companions[name];
    stepSpot(c, COMPANION_SWINGS, dt);
    c.how.set(c.light.value, c.swings[0].x * moves);
  }
  for (const name of STREAM_NAMES) ANSWERS.streams[name].step(dt);
  ANSWERS.lens.spots.forEach((s, i) => {
    stepSpot(s, LENS_SWINGS, dt);
    s.angle += angleBetween(s.aim, s.angle) * (1 - Math.exp(-dt * 7));
    ANSWERS.lens.value[i].set(s.angle, s.swings[0].x * moves, s.light.value, 0);
  });
  ANSWERS.fed.multiplyScalar(Math.exp(-dt / 0.5));
  ANSWERS.busy *= Math.exp(-dt / LATELY);
  ANSWERS.crowd += (ANSWERS.busy - ANSWERS.crowd) * (1 - Math.exp(-dt / 1.5));
}
const angleBetween = (a: number, b: number) => ((((a - b) % TURN) + TURN * 1.5) % TURN) - Math.PI;

/** One mote has reached the well: a little more mass, and the light bends a little more. */
export function feedWell(): void {
  const { fed } = ANSWERS;
  fed.x += (1 - fed.x) * 0.1;
  fed.y = 0.3 * fed.x;
}

function answer(touch: Touch): void {
  // A stream crosses the cloud well in front of its stars, or well behind them.
  if (touch.inCloud && touch.what !== 'stream') leanTo(touch.at, touch.reach);
  switch (touch.what) {
    case 'pulsator': ANSWERS.pulsators[touch.star].held = HELD; break;
    case 'companion': press(ANSWERS.companions[touch.name]); break;
    case 'stream': ANSWERS.streams[touch.name].tap(touch.cell); break;
    case 'lens': {
      const { spot: s, fresh } = spotFor(ANSWERS.lens.spots, (one) => Math.abs(angleBetween(one.aim, touch.angle)), SAME_ARC);
      s.aim = touch.angle;
      if (fresh) s.angle = touch.angle;
      press(s);
    }
  }
}

// ── what falls from there ───────────────────────────────────────────────────

/** Of the old stars a companion loses to us. */
const AMBER: Rgb = [1.0, 0.60, 0.26];
/** Seconds between two motes that follow each other in one thin stream. */
const FILE = 0.055;
const FALL_STEP = 1 / 60;

/** About as many motes as are on their way at once, if they fall for so many seconds. */
const MOST_MOTES = 120, FALLS = 4.5;
/** With more than this on their way, the oldest would be given up. */
export const TOO_MANY = 220;

/** How many motes the next tap may have. The faster the taps, the fewer each one gets, so
 *  that none has to be given up before it reaches the well, and they do not run together
 *  into one white light. */
export const roomForMotes = (): number => (MOST_MOTES * LATELY) / (FALLS * (1 + ANSWERS.busy));

const between = (a: number, b: number) => a + (b - a) * Math.random();
const anyWay = (out: THREE.Vector3) => out.set(between(-1, 1), between(-1, 1), between(-1, 1));

/** Where a mote is `seconds` after it left, on the way every mote here falls. */
function fallOn(m: Mote, seconds: number): void {
  for (let left = seconds; left > 1e-6; left -= FALL_STEP) {
    const dt = Math.min(left, FALL_STEP);
    m.vel.addScaledVector(m.pos, (-FALL.gravity * dt) / Math.max(m.pos.length(), 1e-3)).multiplyScalar(Math.exp(-FALL.drag * dt));
    m.pos.addScaledVector(m.vel, dt);
  }
}

/** From anywhere here, a fall that starts out across it this fast goes past the well once,
 *  turns back and ends there: three quarters of the way around it, in 2.5 to 6 seconds. A
 *  little faster, and it would circle on for as long again. */
const PAST = 4;

/** How far a mote has run along something: off fast, and slower until after `time` seconds it
 *  leaves it at that speed. */
const run = (speed: number, age: number, time: number) => (speed - ((speed - PAST) * age) / (2 * time)) * age;

/** Across the fall, to one side of the well as the camera sees it. */
function pastTheWell(from: THREE.Vector3, eye: THREE.Vector3): THREE.Vector3 {
  const sight = from.clone().sub(eye).normalize(), way = new THREE.Vector3().crossVectors(sight, from);
  if (way.length() < 2.5) way.crossVectors(sight, anyWay(q));
  return way.setLength(Math.random() < 0.5 ? -PAST : PAST);
}

/** Lets what was touched answer. Returns how each mote of the tap sets out from it.
 *  @param stream all of them on one path, one behind the other */
export function touched(touch: Touch, eye: THREE.Vector3, stream: boolean): (mote: Mote) => void {
  answer(touch);
  ANSWERS.busy++;
  let sent = 0;
  /** Along one path, `way` being where it starts out to. */
  const inFile = (from: THREE.Vector3, way: THREE.Vector3, tint: Rgb | null) => (m: Mote) => {
    m.pos.copy(from);
    m.vel.copy(way);
    m.tint = tint;
    fallOn(m, FILE * sent++);
    m.pos.addScaledVector(anyWay(q), 0.24);
  };

  switch (touch.what) {
    case 'pulsator': {
      const from = new THREE.Vector3(...PULSATORS[touch.star].pos);
      if (stream) return inFile(from, pastTheWell(from, eye), null);
      // The shell a pulse drives off, thinning out as it falls back.
      return (m) => {
        anyWay(q).normalize();
        m.pos.copy(from).addScaledVector(q, 0.3);
        m.vel.copy(q).multiplyScalar(between(5, 6.4));
      };
    }
    case 'companion': {
      // Tides loosen the stars on the near side first.
      const { center, radius } = COMPANIONS[touch.name], middle = new THREE.Vector3(...center), in_ = middle.clone().normalize().negate();
      const near = middle.clone().addScaledVector(in_, 0.75 * radius);
      // Draco is seen against the cloud, where amber motes would be lost.
      const tint = touch.name === 'Draco Dwarf' ? null : AMBER;
      if (stream) return inFile(near, pastTheWell(near, eye).multiplyScalar(0.75).addScaledVector(in_, 4), tint);
      return (m) => {
        m.tint = tint;
        m.pos.copy(middle).addScaledVector(in_, between(0.1, 0.9) * radius).addScaledVector(anyWay(q), 0.35 * radius);
        m.vel.copy(in_).multiplyScalar(between(2.5, 6.5)).addScaledVector(q, 1.6);
      };
    }
    case 'stream': {
      // With the ripple, along the stream both ways, and off it one by one.
      const spec = STREAMS[touch.name], cells = streamLength(spec) / CELL;
      return (m) => {
        const way = sent % 2 ? 1 : -1, speed = between(5, 15), time = between(0.45, 1.15), aside = anyWay(new THREE.Vector3()).multiplyScalar(0.25 * spec.width), head = sent++ * 0.12;
        m.carriedFor = time;
        m.carry = (_, age, out) => void alongStream(spec, (touch.cell + (way * (head + run(speed, age, time))) / CELL) / cells, out).add(aside);
      };
    }
    case 'lens': {
      // Along the bent light first, on both sides of the finger.
      const facing = SHOWN.lensFacing.clone();
      return (m) => {
        const way = sent % 2 ? 1 : -1, speed = between(6, 12), time = between(0.35, 0.8), head = sent++ * 0.1, wide = between(-0.3, 0.3);
        m.carriedFor = time;
        m.carry = (_, age, out) => void onRing(touch.angle + (way * (head + run(speed, age, time))) / LENS_RADIUS, facing, out).multiplyScalar(1 + wide / LENS_RADIUS);
      };
    }
    case 'cloud':
    case 'space': {
      const { from } = touch;
      if (stream) return inFile(from, pastTheWell(from, eye), null);
      return (m) => {
        anyWay(q).normalize();
        m.pos.copy(from).addScaledVector(q, 0.4);
        m.vel.copy(q).multiplyScalar(between(2, 5.5));
      };
    }
  }
}
