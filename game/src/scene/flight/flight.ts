// flight/flight.ts — flies the view from T5 to the black hole in its middle and back.
//
// One camera goes the whole way. Around the hole there is a second small scene
// (createSight.ts), drawn over T5's from the same camera. From the first moment it draws the
// stars that circle the center, in place of T5's own and exactly as those look, so there is
// no moment at which one could be seen to replace the other. As the stars come near, T5's
// light goes and the crowded sky there comes up, and once they have passed there is the hole.
//
// Someone who has asked for less movement is not flown: the one picture turns into the other.

import * as THREE from 'three';
import type { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { SEEN_AFTER } from '../moves/moveTimes';
import { drawing } from '../stage/drawing';
import type { LayerHandle } from '../stage/layerHandle';
import type { Draw } from '../stage/LayerPass';
import { prefersReducedMotion } from '../stage/reducedMotion';
import { smootherstep } from '../transitions/nestedMove';
import { storeApi } from '../../store';
import { GALAXY_SPIN_RATE } from '../sceneParams';
import { ARRIVAL, createSight, restingAt, type Sight } from './createSight';
import { cutShort, goingIn, goingOut, LINE_BEFORE, SWING, wholeWay, type Along, type Seconds } from './flightPath';
import { onScreen } from './onScreen';
import { APART, restless, stillThere, type Moment } from './passing';
import { UNIT } from './sightShaders';
import { atTheCenter, atTheHole, CENTER, Taps, useFlight, wanted } from './flightState';

const { lerp } = THREE.MathUtils;
/** T5's points for the circling stars (galaxy/createGalaxy.ts). */
const STARS = 'sagittarius-a-star';

/** Building begins once T5 has been at rest for so long. */
const BUILD_AFTER = 2.5;
const COMPILE_TIMEOUT_MS = 3000;
const WARM_FRAMES = 2;
// A slow frame advances the flight by at most this much: it slows, never skips.
const MAX_STEP = 1 / 20;
/** Between these distances from the center the stars that circle it pass the eye. */
const AMONG_THEM = [0.6, 0.04] as const;
const BLEND_SECONDS = 1.8;
/** What is left of T5's light where its bright middle fills the window. */
const DIMMED = 0.22;
/** A visit begins if no other tap follows the one on the center for so long. */
const SECOND_TAP_MS = 480;
/** With less movement the ring is there only at the very end, so its line is asked for later
 *  (LINE_BEFORE in flightPath.ts), and the view stays a second longer for it. */
const LINE_BEFORE_IF_STILL = 0.4;
/** The screen comes back as soon as the galaxy is all but whole in the window again, while
 *  the view still settles: from this share of T5's own distance on. */
const HOME = 0.85;
/** The line about it waits until the ring stands there: so far on the way, at least. */
const NEAR = 0.75;
/** How bright the light of the crowded sky is where the stars pass, and before the hole. */
const SKY = [0.028, 0.0105] as const;
const BLOOM_THERE = { strength: 0.34, radius: 0.55, threshold: 0.15 };
const PACE_THERE = 0.05;
/** While the view goes between these shares of T5's own distance, what is around the galaxy
 *  goes out, and it comes back on the way back. */
const OUTSIDE = [0.94, 0.42] as const;

/** The gas always looks the same on arriving: as it does at this time. */
const GAS_AT_REST = 14;

/** 0 at one distance, 1 at the other, even in the logarithm between. */
const nearing = (d: number, from: number, to: number) => smootherstep(Math.log(d / from) / Math.log(to / from));
const paceAt = (d: number) => lerp(1, PACE_THERE, nearing(d, 1.5, 0.06));

interface Trip {
  first: boolean;
  still: boolean;
  seconds: Seconds;
  t: number;
  now: Along;
  speed: Along;
  /** Set once it goes back: from where, how fast it was moving, how long it takes. */
  back: { from: Along; speed: Along; seconds: number; t: number } | null;
  /** From where it began: the direction from the center to the eye. */
  from: THREE.Vector3;
  /** How the second scene lies in T5's. */
  frame: THREE.Quaternion;
}

export class CenterFlight {
  private building: Generator<void, Sight> | null = null;
  private sight: Sight | null = null;
  private ready = false;
  private warm = 0;
  private rested = 0;
  private trip: Trip | null = null;
  private layer: LayerHandle | null = null;
  private readonly taps = new Taps();
  private tapWaits = 0;
  private readonly camera = new THREE.PerspectiveCamera();

  /** Called for every frame in which T5 is at rest, before it is drawn. */
  frame(layer: LayerHandle, draws: Draw[], bloom: UnrealBloomPass, gl: THREE.WebGLRenderer, into: THREE.WebGLRenderTarget, delta: number): void {
    this.layer = layer;
    const dt = Math.min(delta, MAX_STEP);
    this.rested += dt;
    if (wanted.flight || this.rested > BUILD_AFTER) this.build(gl, into, draws);
    // Less movement has just been chosen, on the way: the rest is left out.
    if (this.trip && !this.trip.still && prefersReducedMotion()) this.end();
    if (!this.trip && wanted.flight && this.warm >= WARM_FRAMES) this.start(wanted.flight === 'first');
    if (this.trip) this.fly(this.trip, layer, draws, bloom, gl, dt);
  }

  /** T5 is not at rest: another tier is coming, or it is not T5. */
  interrupt(): void {
    if (this.trip) this.end();
    if (wanted.flight === 'visit') wanted.flight = null;
    this.rested = 0;
  }

  /** A tap in the window. During a visit it turns the view round. On the center it starts
   *  one, if it is one alone: whoever taps for mass taps there, too. */
  tapped(x: number, y: number): void {
    const calm = this.taps.calm(performance.now());
    window.clearTimeout(this.tapWaits);
    if (this.trip) {
      if (!this.trip.first && !this.trip.back) {
        this.taps.cut = true;
        this.turnBack(this.trip, cutShort(this.trip.now, this.trip.seconds.out));
      }
      return;
    }
    if (!calm || !this.layer || !storeApi.getState().snapshot?.levels[CENTER]) return;
    const { camera } = this.layer, at = new THREE.Vector3(0, 0, 0).project(camera), { innerWidth: w, innerHeight: h } = window;
    const reach = Math.max(40, (0.8 / camera.position.length()) * camera.projectionMatrix.elements[5] * 0.5 * h);
    if (Math.hypot((at.x * 0.5 + 0.5) * w - x, (0.5 - at.y * 0.5) * h - y) > reach) return;
    this.tapWaits = window.setTimeout(() => (wanted.flight ??= 'visit'), SECOND_TAP_MS);
  }

  dispose(): void {
    window.clearTimeout(this.tapWaits);
    this.interrupt();
    wanted.flight = null;
    this.sight?.dispose();
    this.sight = this.building = null;
  }

  private build(gl: THREE.WebGLRenderer, into: THREE.WebGLRenderTarget, draws: Draw[]): void {
    if (!this.sight) {
      // A step in each frame. All of them at once if someone is waiting.
      this.building ??= createSight();
      for (;;) {
        const step = this.building.next();
        if (step.done) {
          this.sight = step.value;
          break;
        }
        if (!wanted.flight) return;
      }
      // Compiled for the buffer it will be drawn into, off the main thread where possible.
      const { sight } = this, bound = gl.getRenderTarget(), compiled = () => { this.ready = true; };
      gl.setRenderTarget(into);
      const all = sight.scenes.map((s) => gl.compileAsync(s, sight.camera));
      gl.setRenderTarget(bound);
      void Promise.all(all).then(compiled, compiled);
      window.setTimeout(compiled, COMPILE_TIMEOUT_MS);
    } else if (this.ready && this.warm < WARM_FRAMES) {
      // Drawn unseen once or twice, so that everything has been uploaded.
      if (this.warm++ === 0) this.sight.drawSky(gl);
      this.sight.update(gl, {
        eye: new THREE.Vector3(0, 0, 20), turn: new THREE.Quaternion(), lens: this.layer!.camera, width: 64, height: 64,
        circling: [], circlingLight: 1, near: 1, glare: 1, stars: 1, beyond: 1, sky: 1, gas: 1, time: 0, within: null, before: 0,
      });
      draws.push({ scene: this.sight.scene, camera: this.sight.camera, part: 'all', weight: 0 });
    }
  }

  private start(first: boolean): void {
    const { camera } = this.layer!;
    wanted.flight = null;
    const still = prefersReducedMotion(), { seconds } = useFlight.getState();
    // The second scene lies so that the view arrives in it as it was composed.
    const from = camera.position.clone().normalize(), eye = lookFrom(round(from, 1));
    this.trip = {
      first, still, from, seconds: still ? { in: BLEND_SECONDS, there: seconds.there + 1, out: BLEND_SECONDS } : seconds,
      t: 0, now: { way: 0, swing: 0 }, speed: { way: 0, swing: 0 }, back: null,
      frame: eye.clone().multiply(ARRIVAL.clone().invert()),
    };
    this.sight!.compose(camera.aspect);
    if (!still) this.placeStars(this.trip);
    atTheCenter.flying = true;
    useFlight.setState({ stage: 'in', tried: false, lasts: this.trip.seconds.in });
  }

  /** If the circling stars are not lit yet, as when Sagittarius A* has just been bought, they
   *  begin where they will pass the eye calmly and on all sides, and where none crosses the
   *  picture, and maybe the line, while the view is before the hole. */
  private placeStars({ from, seconds }: Trip): void {
    const own = this.starsOfT5(), { galaxy } = atTheCenter, live = this.layer!.camera;
    if (!own || !galaxy || own.material.uniforms.uGain.value > 0) return;
    own.updateWorldMatrix(true, false);
    const inWorld = own.getWorldQuaternion(new THREE.Quaternion()), turned = new Map<Moment, THREE.Quaternion>();
    // When the view is among them on the way in, and on the way back, last moment first, and
    // when the line stands. They go slower the nearer it comes, and turn with the galaxy.
    const inward: Moment[] = [], outward: Moment[] = [], there: Moment[] = [], arrives = seconds.in + seconds.there, STEP = APART / 9;
    for (let i = 0, counted = 0; i * STEP < arrives + seconds.out; i++) {
      const { way, swing } = wholeWay(i * STEP, seconds), distance = distanceAt(way, live);
      counted += STEP * paceAt(distance);
      const t = i * STEP, stands = t > seconds.in - LINE_BEFORE && t < arrives;
      if (i % (stands ? 36 : 9) || (!stands && (distance > AMONG_THEM[0] || distance < AMONG_THEM[1]))) continue;
      const now = { counted, distance, lens: 1 / Math.tan((fovAt(way, live) / 2) * THREE.MathUtils.DEG2RAD) };
      if (stands) there.push(now);
      else if (t < arrives) inward.push(now);
      else outward.unshift(now);
      turned.set(now, lookFrom(round(from, swing)).invert().multiply(inWorld).multiply(new THREE.Quaternion().setFromAxisAngle(UP, counted * GALAXY_SPIN_RATE)));
    }
    let best = 0, least = Infinity;
    for (let ahead = 0; ahead < 200; ahead += 2) {
      const seen = (at: Moment) => galaxy.circling(ahead + at.counted).map((p) => p.applyQuaternion(turned.get(at)!));
      const now = restless(inward, seen, live.aspect) + restless(outward, seen, live.aspect) + stillThere(there, seen, live.aspect);
      if (now < least) [best, least] = [ahead, now];
    }
    galaxy.circled.value += best;
  }

  private starsOfT5() {
    return this.layer?.scene.getObjectByName(STARS) as THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> | undefined;
  }

  /** Where they will be in so many seconds, in the axes of the second scene. */
  private circling({ frame }: Trip, inSeconds: number): THREE.Vector3[] {
    const own = this.starsOfT5(), { galaxy, pace } = atTheCenter, back = frame.clone().invert();
    if (!own || !galaxy) return [];
    own.updateWorldMatrix(true, false);
    return galaxy.circling(inSeconds * pace).map((p) => p.applyMatrix4(own.matrixWorld).applyQuaternion(back).divideScalar(UNIT));
  }

  private turnBack(trip: Trip, seconds: number): void {
    trip.back = { from: { ...trip.now }, speed: { ...trip.speed }, seconds, t: 0 };
    useFlight.setState({ stage: 'out', lasts: seconds });
  }

  private end(): void {
    this.trip = null;
    atTheCenter.pace = atTheCenter.outside = 1;
    atTheCenter.flying = false;
    atTheCenter.eye = null;
    atTheHole.places = null;
    const own = this.starsOfT5();
    if (own) own.visible = true;
    this.sight?.leave();
    useFlight.setState({ stage: null });
  }

  private move(trip: Trip, dt: number): void {
    const before = trip.now;
    // Asked before it moves, or it would stand still for a frame.
    if (!trip.back && trip.t + dt >= trip.seconds.in + trip.seconds.there) this.turnBack(trip, trip.seconds.out);
    if (trip.back) {
      const { back } = trip;
      back.t += dt;
      const x = back.t / back.seconds;
      trip.now = trip.still ? { way: back.from.way * (1 - x), swing: 0 } : goingOut(back.from, back.speed, back.seconds, x);
      const { camera } = this.layer!, home = trip.still ? trip.now.way < 1 / 3 : distanceAt(trip.now.way, camera) > HOME * camera.position.length();
      if (home && useFlight.getState().stage) {
        // What is said from now on has its place in T5 again.
        atTheHole.places = null;
        useFlight.setState({ stage: null });
      }
    } else {
      trip.t += dt;
      trip.now = trip.still ? { way: Math.min(1, trip.t / trip.seconds.in), swing: 0 } : goingIn(trip.t, trip.seconds);
      atTheHole.stays = trip.seconds.in + trip.seconds.there - trip.t;
      const { stage, tried } = useFlight.getState();
      if (trip.first && !tried && trip.t >= SEEN_AFTER[trip.still ? 'still' : 'moving']) useFlight.setState({ tried: true });
      if (stage === 'in' && trip.now.way > NEAR && trip.t >= trip.seconds.in - (trip.still ? LINE_BEFORE_IF_STILL : LINE_BEFORE)) {
        atTheHole.places = (width, height) => this.placesThere(trip, width, height);
        useFlight.setState({ stage: 'there' });
      }
    }
    if (dt > 0) trip.speed = { way: (trip.now.way - before.way) / dt, swing: (trip.now.swing - before.swing) / dt };
  }

  private fly(trip: Trip, { scene, camera: live }: LayerHandle, draws: Draw[], bloom: UnrealBloomPass, gl: THREE.WebGLRenderer, dt: number): void {
    this.move(trip, dt);
    if (trip.back && trip.back.t >= trip.back.seconds) {
      this.end();
      return;
    }
    const { camera, sight } = this, { way, swing } = trip.now;

    // ── where the eye is ──
    const at = trip.still ? 1 : way, distance = distanceAt(at, live), r = distance / UNIT;
    // T5's camera sways on meanwhile, and does not look straight at the center. Near the hole
    // neither counts, or it would look different each time.
    const outside = live.position.clone().normalize(), asInT5 = 1 - smootherstep(at / 0.55);
    const direction = round(trip.from.clone().lerp(outside, asInT5).normalize(), trip.still ? 1 : swing);
    const aside = lookFrom(outside).invert().multiply(live.quaternion).slerp(STILL, 1 - asInT5);
    camera.copy(live, false);
    camera.position.copy(direction).multiplyScalar(distance);
    camera.quaternion.copy(lookFrom(direction)).multiply(aside);
    camera.fov = fovAt(at, live);
    camera.near = Math.min(live.near, distance / 8);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    atTheCenter.eye = trip.still ? null : camera;

    // ── what is lit there ──
    // T5 dims as its bright middle comes to fill the window, like a room the eye gets used to,
    // and goes among the stars. Without movement it goes a little before the hole comes, or the
    // middle would be bright and black at once.
    const leaving = trip.still ? smootherstep(way / 0.7) : 1 - lerp(1, DIMMED, nearing(distance, 11, 1.2)) * (1 - nearing(distance, 5, 0.16));
    const coming = trip.still ? smootherstep((way - 0.3) / 0.7) : leaving;
    const near = nearing(distance, 2.4, 0.4), stars = nearing(distance, 2.8, 0.4);
    atTheCenter.pace = trip.still ? lerp(1, PACE_THERE, leaving) : paceAt(distance);
    const home = live.position.length();
    atTheCenter.outside = trip.still ? 1 : 1 - nearing(distance, OUTSIDE[0] * home, OUTSIDE[1] * home);
    const own = this.starsOfT5(), back = trip.frame.clone().invert();
    if (own) own.visible = trip.still;
    sight!.update(gl, {
      eye: camera.position.clone().applyQuaternion(back).divideScalar(UNIT),
      turn: back.multiply(camera.quaternion),
      lens: camera,
      width: drawing.width, height: drawing.height,
      circling: this.circling(trip, 0), circlingLight: own?.material.uniforms.uGain.value ?? 0,
      near, glare: lerp(23, 13, nearing(r, 100, restingAt(live.aspect).distance)), stars, beyond: nearing(r, 420, 67),
      sky: nearing(distance, 1, 0.3) * lerp(SKY[0], SKY[1], nearing(r, 330, 33)),
      gas: nearing(r, 220, 67),
      time: GAS_AT_REST - trip.seconds.in + trip.t + (trip.back?.t ?? 0),
      within: trip.still || leaving >= 1 ? null : scene, before: 1 - leaving,
    });

    // ── both pictures ──
    draws.length = 0;
    if (trip.still) {
      draws.push({ scene, camera: live, part: 'all', weight: 1 - leaving }, { scene: sight!.scene, camera: sight!.camera, part: 'all', weight: coming });
    } else {
      const both = leaving < 1;
      draws.push({ scene: both ? scene : sight!.scene, camera: both ? camera : sight!.camera, part: 'all', weight: 1 });
    }
    const there = trip.still ? coming : nearing(r, 1000, 83);
    for (const k of ['strength', 'radius', 'threshold'] as const) bloom[k] = lerp(bloom[k], BLOOM_THERE[k], there);
    if (trip.still) bloom.threshold *= Math.max(coming, 1 - leaving);
  }

  private placesThere(trip: Trip, width: number, height: number): ReturnType<typeof onScreen> {
    const back = trip.frame.clone().invert(), from = { position: this.layer!.camera.position, aspect: width / height };
    return onScreen(this.sight!, atTheHole.stays, width, height, (inSeconds) => {
      const { way, swing } = trip.still ? { way: 1, swing: 1 } : goingIn(trip.t + inSeconds, trip.seconds), direction = round(trip.from, swing);
      return {
        eye: direction.clone().multiplyScalar(distanceAt(way, from) / UNIT).applyQuaternion(back),
        turn: back.clone().multiply(lookFrom(direction)),
        circling: this.circling(trip, inSeconds),
      };
    });
  }
}

/** Along the way, from T5's own view to where it comes to rest. */
function distanceAt(way: number, { position, aspect }: Pick<THREE.PerspectiveCamera, 'position' | 'aspect'>): number {
  const far = position.length();
  return far * ((restingAt(aspect).distance * UNIT) / far) ** way;
}
const fovAt = (way: number, { fov, aspect }: THREE.PerspectiveCamera) => lerp(fov, restingAt(aspect).fov, smootherstep(way));
const UP = new THREE.Vector3(0, 1, 0), STILL = new THREE.Quaternion(), ORIGIN = new THREE.Vector3();
/** The same direction, `swing` of the way round the center. */
const round = (direction: THREE.Vector3, swing: number) => direction.clone().applyAxisAngle(UP, SWING * swing);
/** Turned to the center, seen from that side of it. */
function lookFrom(direction: THREE.Vector3): THREE.Quaternion {
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(direction, ORIGIN, UP));
}
