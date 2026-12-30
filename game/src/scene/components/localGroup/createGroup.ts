// localGroup/createGroup.ts — the whole picture of T6: Andromeda, Triangulum and ours, what belongs to
// them, what stands far behind, and the tap.
//
// One unit is one of T5's, in which our galaxy is drawn. Between the galaxies it stands for 13 kpc
// (places.ts).
//
// Everything is drawn as light added to light, without a depth test, so the order has to be right from
// wherever the eye is: the large ones from the farthest to the nearest, each with its own dust, and what
// is small last of all, dimmed one by one by what hides it (veil.ts).

import * as THREE from 'three';
import { FASTER_IN_T6, onward } from '../flow';
import { KPC } from '../galaxy/satellites';
import { createCloud } from './clouds';
import { createDisc, type Drawn } from './disc';
import { discPoints, EDGE, type DiscSpec } from './discPoints';
import { createDwarfs, DWARF_STARS, DWARFS, DWARFS_AT } from './dwarfs';
import { createFarGalaxies, FAR_POINTS } from './farGalaxies';
import { createGiants, GIANTS } from './giants';
import { ARRIVED, groupLook, GroupShown, onArrival, type Levels, type OnArrival } from './groupLook';
import { createHydrogen, WISPS } from './hydrogen';
import { createMagellanicStream, LARGE_CLOUD_AT, SMALL_CLOUD_AT, STRANDS } from './magellanicStream';
import { ANDROMEDA, LARGE_CLOUD, NGC604, PALE_ONES, SMALL_CLOUD, TRIANGULUM } from './members';
import { createNebula } from './nebula';
import { createNovae } from './novae';
import { arrival } from './onStage';
import { Ours } from './ours';
import { disposeOf, slowly } from './paint';
import { drawnAt } from './places';
import { sharedUniforms } from './shared';
import { SMALL } from './smallOnes';
import { createSmallRounds, ROUND_STARS, ROUNDS } from './smallRounds';
import type { Large, Lens, TapWorld } from './tapFind';
import { Tapping } from './tapping';
import { createThinGas } from './thinGas';
import { createTidalStreams, TIDAL_LINES, TIDAL_POINTS } from './tidalStreams';
import { lieAt, oldWay, turned, turnedIn, type Turns } from './turning';
import { seenPast } from './veil';

// ── slow to build ───────────────────────────────────────────────────────────

const DISCS = [ANDROMEDA, TRIANGULUM, ...PALE_ONES], POINTS = new Map(DISCS.map(({ spec }) => [spec, slowly(() => discPoints(spec))]));
/** Everything slow about building it, in steps small enough to run between frames of T5. */
export function* groupPrewarm(): Generator<void> {
  for (const work of [...POINTS.values(), ...TIDAL_POINTS, ...DWARF_STARS, ROUND_STARS, FAR_POINTS]) while (work.step()) yield;
}

// ── what is drawn when ──────────────────────────────────────────────────────

/** The turns of the groups. Among the large ones each takes its own, from this one on. */
const TURN = { giants: 1, magellanicStream: 6, large: 10, small: 30, tidalStreams: 31, tap: 40 };
/** What is in no group of its own comes before all of them, in this order. */
const BEFORE = { gas: 0, air: 4, hydrogen: 29 };

/** So much more light than their numbers in members.ts, on a tall window and on a wide one, so that the
 *  last picture passes T4's on every window. On a wide one less of Andromeda is in the picture. */
const MORE: Record<string, readonly [tall: number, wide: number]> = { andromeda: [1.07, 1.2], triangulum: [1.08, 1.2] };
/** How far a disc and all that is in it reaches, in its own units: along its plane, and out of that. */
const REACHES = { wide: 1.3 * EDGE, high: 0.35 * EDGE };
/** What a short photograph leaves of the two that no card opens; and how much larger they are drawn. */
const PALE = { light: 0.55, larger: 1.5 };

/** One of the large ones, ours among them. */
interface Thing extends Large {
  /** Of its disc. */
  axis: THREE.Vector3;
  /** As it lies in the scene on the first day. Not for ours, which turns by itself. */
  lie?: THREE.Quaternion;
  groups: THREE.Group[];
  face(above: boolean, lean: number): void;
}
function groupsIn(root: THREE.Object3D): THREE.Group[] {
  const all: THREE.Group[] = [];
  root.traverse((o) => {
    if ((o as THREE.Group).isGroup) all.push(o as THREE.Group);
  });
  return all;
}

interface GroupFrame {
  levels: Levels;
  dt: number;
  sceneClock: number;
  still: boolean;
  lens: Lens;
  bufferHeight: number;
  pixelRatio: number;
  /** One of the two moves is on its way: nothing answers a tap, and nothing greets what was bought. */
  moving: boolean;
}

export class LocalGroup {
  readonly root = new THREE.Group();
  /** Other galaxies, far behind. */
  readonly sky;
  private readonly shared = sharedUniforms();
  private readonly ours = new Ours();
  private readonly shown = new GroupShown();
  private readonly things: Thing[] = [];
  readonly discs = new Map<string, Drawn>();
  private readonly novae;
  private readonly ngc604;
  private readonly gas;
  private readonly hydrogen;
  private readonly magellanicStream;
  private readonly tidalStreams;
  private readonly rounds;
  private readonly dwarfs;
  private readonly giants;
  private readonly far;
  readonly tapping: Tapping;
  /** Of T5's small galaxies, how many were bought. */
  private satellites = 0;
  private drawnOnce = false;
  /** Shown for that one picture only. */
  private hidden: THREE.Object3D[] = [];
  private readonly toEye = new THREE.Vector3();
  private readonly window = new THREE.Frustum();
  private readonly throughLens = new THREE.Matrix4();

  constructor() {
    const { root, shared, ours } = this;
    const hang = (drawn: Drawn, { spec, reach, lie }: { spec: { name: string }; reach: number; lie: THREE.Quaternion }, at: THREE.Vector3, larger = 1) => {
      const { group } = drawn, scale = (reach / KPC / EDGE) * larger;
      group.position.copy(at);
      group.quaternion.copy(lie);
      group.scale.setScalar(scale);
      root.add(group);
      this.discs.set(spec.name, drawn);
      turned[spec.name as Turns] = 0;
      this.things.push({ name: spec.name, at: group.position, frame: group, scale, great: larger === 1, drawn, lie, axis: new THREE.Vector3(0, 1, 0).applyQuaternion(lie), groups: groupsIn(group), face: drawn.face });
    };
    const wayIn = ({ spec: { name, lop }, reach }: { spec: DiscSpec; reach: number }) => oldWay(shared.uRound, { name, reach, lop });
    const disc = (one: { spec: DiscSpec; reach: number }) => createDisc(one.spec, POINTS.get(one.spec)!.get(), shared, wayIn(one));
    const andromeda = disc(ANDROMEDA), triangulum = disc(TRIANGULUM);
    this.novae = createNovae(andromeda.group, wayIn(ANDROMEDA));
    this.ngc604 = createNebula(triangulum.group, NGC604, NGC604.size, 4, 6.5, triangulum.tap, shared);
    triangulum.pinks = [...triangulum.pinks, { ...NGC604, size: 1.1, card: 'NGC 604' }];
    hang(andromeda, ANDROMEDA, drawnAt(ANDROMEDA.from, 'alone'));
    hang(triangulum, TRIANGULUM, drawnAt(TRIANGULUM.from, 'alone'));
    for (const one of PALE_ONES) hang(disc(one), one, drawnAt(one.from, 'alone'), PALE.larger);
    hang(createCloud(LARGE_CLOUD.spec, shared), LARGE_CLOUD, LARGE_CLOUD_AT, LARGE_CLOUD.larger);
    hang(createCloud(SMALL_CLOUD.spec, shared), SMALL_CLOUD, SMALL_CLOUD_AT, SMALL_CLOUD.larger);
    root.add(ours.group);
    this.things.push({ name: 'milky-way', at: ours.group.position, frame: ours.body, scale: 1, great: true, axis: ours.axis, groups: groupsIn(ours.group), face: (above) => ours.face(above) });

    this.gas = createThinGas(root, BEFORE.gas, shared);
    this.hydrogen = createHydrogen(root, BEFORE.hydrogen, shared);
    this.giants = createGiants(root, TURN.giants, shared);
    this.magellanicStream = createMagellanicStream(root, TURN.magellanicStream, shared);
    this.rounds = createSmallRounds(root, TURN.small, shared);
    this.dwarfs = createDwarfs(root, TURN.small, shared);
    this.tidalStreams = createTidalStreams(root, TURN.tidalStreams, shared);
    this.far = createFarGalaxies();
    this.sky = this.far.group;
    // Last of all, or the discs would hide what a tap throws and lights in front of them.
    const taps = new THREE.Group();
    taps.renderOrder = TURN.tap;
    root.add(taps);
    this.tapping = new Tapping(this.world(), shared, ours.tapped, root, taps, BEFORE.air);
  }

  /** All that a finger can find. */
  world(): TapWorld {
    const along = (path: THREE.Vector3[]) => new THREE.CatmullRomCurve3(path).getPoints(40), { giants, dwarfs } = this;
    return {
      large: this.things,
      small: SMALL.map(({ name, host }, i) => {
        const nth = DWARFS.findIndex((d) => d.name === name);
        if (nth >= 0) return { name, host, at: DWARFS_AT[nth], size: DWARFS[nth].half, touched: dwarfs.all[nth].touched };
        const { at, size } = ROUNDS.find((r) => r.who === i)!;
        return { name, host, at, size };
      }),
      strands: [
        ...TIDAL_LINES.map(({ name, line }, nth) => ({ name, path: along(line), wide: [0.7, 1.0], card: 'Tidal Streams', nth }) as const),
        ...STRANDS.map(({ name, path, wide }, nth) => ({ name, path: along(path), wide, card: 'Magellanic Stream', nth }) as const),
        ...WISPS.map(({ at, size }, nth) => ({ name: 'hydrogen', path: [at], wide: [0.7 * size, 0.7 * size], card: 'Local Group Coupling', nth, gas: true }) as const),
      ],
      strangers: GIANTS.map(({ name, at, reach }, i) => ({ name, at, size: 0.6 * reach, touched: giants.all[i].touched })),
    };
  }

  /** A tap at that place in the window. `lens`: through which the scene is drawn just then. */
  touch(x: number, y: number, finger: boolean, lens: Lens): void {
    this.tapping.touch(x, y, finger, lens);
  }

  /** Time goes on. */
  step({ levels, dt, sceneClock, still, lens, bufferHeight, pixelRatio, moving }: GroupFrame): void {
    const { tapping, shared, novae } = this;
    shared.uStill.value = still ? 1 : 0;
    if (!still) shared.uRound.value = onward(shared.uRound.value, dt * FASTER_IN_T6);
    this.turn(dt);
    this.satellites = levels['Satellite Galaxies'] ?? 0;
    tapping.still = still;
    tapping.own(levels);
    for (const { card, level } of this.shown.step(levels, dt)) {
      // A new nova flares at once. What else comes is greeted by all others.
      if (card === 'Classical Novae') novae.begin(level - 1, sceneClock);
      else if (moving) continue;
      else if (card === 'Dwarf Galaxies') tapping.bought(DWARFS[level - 1].name);
      else if (card === 'Magellanic Clouds') tapping.bought('large-cloud');
      else if (card === 'Triangulum') tapping.bought('triangulum');
    }
    this.ours.step({ levels, dt, sceneClock, still, bufferHeight, pixelRatio });
    novae.at(sceneClock, this.shown.levels['Classical Novae']);
    tapping.step(dt, lens);
  }

  /** The discs go on turning with less movement, too, as ours does. */
  private turn(dt: number): void {
    for (const { name, lie, frame } of this.things) {
      if (!lie) continue;
      const turn = (turned[name as Turns] = turnedIn(name as Turns, dt));
      lieAt(lie, turn, frame.quaternion);
    }
  }

  /** Just before it is drawn: how much there is of everything, and what depends on where the eye is.
   *  @returns how much there still is of what only T5 shows */
  before(gl: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, bufferHeight: number, pixelRatio: number): OnArrival {
    const now = arrival.at === null ? ARRIVED : onArrival(arrival.at);
    this.show(gl, now, camera.aspect);
    this.size(bufferHeight / 2, pixelRatio);
    this.order(camera.position);
    this.leaveOut(camera);
    // At first all of it is drawn once without light, so that no purchase and no move begins with a jerk.
    if (!this.drawnOnce) {
      this.drawnOnce = true;
      this.root.traverse((o) => {
        if (o.visible) return;
        this.hidden.push(o);
        o.visible = true;
      });
    }
    return now;
  }
  after(): void {
    for (const o of this.hidden) o.visible = false;
    this.hidden = [];
  }

  private show(gl: THREE.WebGLRenderer, { onlyT5, slid, onlyT6 }: OnArrival, aspect: number): void {
    const { discs, ours } = this, look = groupLook(this.shown.levels), wide = Math.min(1, Math.max(0, Math.log(aspect / 0.45) / Math.log(1.78 / 0.45)));
    for (const [name, disc] of discs) disc.gain(MORE[name] ? THREE.MathUtils.lerp(...MORE[name], wide) : onlyT6, wide);
    discs.get('triangulum')!.open(look.triangulum);
    for (const name of ['large-cloud', 'small-cloud']) discs.get(name)!.open(look.clouds);
    for (const { spec } of PALE_ONES) {
      discs.get(spec.name)!.open(0);
      discs.get(spec.name)!.gain(PALE.light * onlyT6, wide);
    }
    this.gas.show(look.gas, onlyT6, gl);
    this.hydrogen.show(look.hydrogen, onlyT6);
    this.magellanicStream.show(look.magellanic, onlyT6);
    this.tidalStreams.show(look.tidal, onlyT6);
    this.ngc604.show(look.ngc604, 1);
    this.rounds.show(this.satellites, 1 - onlyT5, onlyT6, slid);
    this.dwarfs.all.forEach((dwarf, i) => dwarf.show(look.dwarfs[i], onlyT6));
    this.giants.all.forEach((giant, i) => giant.show(look.giants[i], onlyT6));
    this.far.show(1 - onlyT5);
    ours.showSatellites(onlyT5);
  }

  private size(half: number, density: number): void {
    for (const { drawn, scale } of this.things) drawn?.sized(half * scale);
    this.novae.sized(half * this.things[0].scale);
    for (const small of [this.magellanicStream, this.tidalStreams, this.rounds, this.far]) small.sized(half);
    this.tapping.sized(half, density);
    this.dwarfs.sized(half, density);
    this.giants.sized(half, density);
  }

  /** Who hides whom, and who is drawn when. */
  private order(from: THREE.Vector3): void {
    const { uVeilAt, uVeilAxis, uVeilFar } = this.shared;
    [ANDROMEDA, TRIANGULUM].forEach(({ spec }, i) => {
      const { at, axis, scale } = this.things[i], open = spec.name === 'triangulum' ? Math.min(1, this.shown.levels.Triangulum) : 1;
      uVeilAt.value[i].copy(at);
      uVeilAxis.value[i].copy(axis);
      uVeilFar.value[i].set(EDGE * scale, spec.veil! * open);
    });
    // A small bright galaxy shines through the thin disc in front of it, weaker: each is bought, and has
    // to be seen.
    for (const dwarf of this.dwarfs.all) dwarf.past(0.62 + 0.38 * seenPast(dwarf.at, from, this.shared));
    for (const { name, at, axis, face, drawn } of this.things) {
      const lean = this.toEye.copy(from).sub(at).normalize().dot(axis);
      face(lean > 0, Math.abs(lean));
      if (!drawn) continue;
      const turn = turned[name as Turns] * Math.sign(lean);
      drawn.tap.uSeenTurn.value.set(Math.cos(turn), Math.sin(turn));
    }
    const away = (thing: Thing) => thing.at.distanceTo(from);
    [...this.things].sort((a, b) => away(b) - away(a)).forEach(({ groups }, i) => {
      for (const group of groups) group.renderOrder = TURN.large + i;
    });
  }

  /** A disc of which nothing is in the window is not drawn: each has a dozen layers, and they take the page as long as
   *  if one saw them. At rest these are mostly the two pale ones. */
  private leaveOut({ projectionMatrix, matrixWorldInverse }: THREE.Camera): void {
    const { planes } = this.window.setFromProjectionMatrix(this.throughLens.multiplyMatrices(projectionMatrix, matrixWorldInverse));
    for (const { at, axis, scale, frame, drawn } of this.things) {
      if (!drawn) continue;
      frame.visible = planes.every((plane) => {
        const lean = plane.normal.dot(axis);
        return plane.distanceToPoint(at) > -scale * (REACHES.wide * Math.sqrt(Math.max(0, 1 - lean * lean)) + REACHES.high * Math.abs(lean));
      });
    }
  }

  dispose(): void {
    disposeOf(this.root);
    disposeOf(this.sky);
    this.gas.dispose();
  }
}
