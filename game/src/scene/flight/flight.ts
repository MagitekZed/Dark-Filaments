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
import type { LayerHandle } from '../stage/TierLayer';
import type { Draw } from '../stage/LayerPass';
import { prefersReducedMotion } from '../stage/reducedMotion';
import { smootherstep } from '../transitions/nestedMove';
import { storeApi } from '../../store';
import { ARRIVAL, CIRCLING, createSight, restingAt, UNIT, type Sight } from './createSight';
import { cutShort, goingIn, goingOut, type Along, type Seconds } from './flightPath';
import { atTheCenter, CENTER, sightOnScreen, useFlight, wanted } from './flightState';

const { lerp } = THREE.MathUtils;
const DEG = Math.PI / 180;
/** T5's points for the circling stars (galaxy/createGalaxy.ts). */
const STARS = 'sagittarius-a-star';

/** Building begins once T5 has been at rest for so long. */
const BUILD_AFTER = 2.5;
const COMPILE_TIMEOUT_MS = 3000;
const WARM_FRAMES = 2;
// A slow frame advances the flight by at most this much: it slows, never skips.
const MAX_STEP = 1 / 20;
/** They pass this long after a flight has begun, as they count time: they slow down. */
const PASS_AFTER = 1.8;
/** The view swings round the center by this much on the way in. */
const SWING = 14 * DEG;
const BLEND_SECONDS = 1.2;
/** The screen comes back while the view settles in T5. */
const SCREEN_BACK = 0.6;
/** How bright the light of the crowded sky is where the stars pass, and before the hole. */
const SKY = [0.028, 0.0105] as const;
const BLOOM_THERE = { strength: 0.34, radius: 0.55, threshold: 0.15 };
const PACE_THERE = 0.05;
/** How far the ring reaches, as angles go: so many Schwarzschild radii. */
const RING = 5.2;

/** The gas always looks the same on arriving. */
const GAS_BEGINS = 32;

/** Where the stars beyond the hole appear (BEYOND in createSight.ts), bent: from the middle of
 *  the window, in half heights. */
const STARS_THERE = {
  wide: [[1.4, -0.45], [0.58, 0.75], [-1.46, 0.56], [-0.46, -0.59]],
  tall: [[0.29, -0.7], [0.26, 0.39], [-0.26, 0.79], [-0.21, -0.3]],
} as const;

/** 0 at one distance, 1 at the other, even in the logarithm between. */
const nearing = (d: number, from: number, to: number) => smootherstep(Math.log(d / from) / Math.log(to / from));

interface Trip {
  first: boolean;
  still: boolean;
  clock: number;
  seconds: Seconds;
  t: number;
  now: Along;
  speed: Along;
  /** Set once it goes back: from where, how fast it was moving, how long it takes. */
  back: { from: Along; speed: Along; seconds: number; t: number } | null;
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
  private lastTap = -Infinity;
  private tapWaits = 0;
  private readonly camera = new THREE.PerspectiveCamera();
  private readonly circling = Array.from({ length: CIRCLING }, () => new THREE.Vector3());

  /** Called for every frame in which T5 is at rest, before it is drawn. */
  frame(layer: LayerHandle, draws: Draw[], bloom: UnrealBloomPass, gl: THREE.WebGLRenderer, into: THREE.WebGLRenderTarget, delta: number): void {
    this.layer = layer;
    const dt = Math.min(delta, MAX_STEP);
    this.rested += dt;
    if (wanted.flight || this.rested > BUILD_AFTER) this.build(gl, into, draws);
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
   *  one, if it is a single, unhurried one: whoever taps for mass taps there, too. */
  tapped(x: number, y: number): void {
    const now = performance.now(), hurried = now - this.lastTap < 600;
    this.lastTap = now;
    window.clearTimeout(this.tapWaits);
    if (this.trip) {
      if (!this.trip.first && !this.trip.back) this.turnBack(this.trip, cutShort(this.trip.now, this.trip.seconds.out));
      return;
    }
    if (hurried || !this.layer || !storeApi.getState().snapshot?.levels[CENTER]) return;
    const { camera } = this.layer, at = new THREE.Vector3(0, 0, 0).project(camera), { innerWidth: w, innerHeight: h } = window;
    const reach = Math.max(40, (0.8 / camera.position.length()) * camera.projectionMatrix.elements[5] * 0.5 * h);
    if (Math.hypot((at.x * 0.5 + 0.5) * w - x, (0.5 - at.y * 0.5) * h - y) > reach) return;
    this.tapWaits = window.setTimeout(() => (wanted.flight ??= 'visit'), 280);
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
        circling: this.circling, circlingLight: 1, near: 1, glare: 1, stars: 1, beyond: 1, sky: 1, gas: 1, time: 0, within: null, before: 0,
      });
      draws.push({ scene: this.sight.scene, camera: this.sight.camera, part: 'all', weight: 0 });
    }
  }

  private start(first: boolean): void {
    const { camera } = this.layer!;
    wanted.flight = null;
    const still = prefersReducedMotion(), { seconds } = useFlight.getState();
    // The second scene lies so that the view arrives in it as it was composed.
    const eye = lookFrom(this.direction(1));
    this.trip = {
      first, still, clock: 0, seconds: still ? { in: BLEND_SECONDS, there: seconds.there, out: BLEND_SECONDS } : { ...seconds },
      t: 0, now: { way: 0, swing: 0 }, speed: { way: 0, swing: 0 }, back: null,
      frame: eye.clone().multiply(ARRIVAL.clone().invert()),
    };
    this.sight!.compose(camera.aspect >= 1);
    this.placeStars(eye);
    atTheCenter.flying = true;
    useFlight.setState({ stage: 'in' });
  }

  /** If the circling stars are not lit yet, as when Sagittarius A* has just been bought, they
   *  begin where they will pass the view on all sides, none in the middle. */
  private placeStars(eye: THREE.Quaternion): void {
    const own = this.starsOfT5(), { galaxy } = atTheCenter;
    if (!own || !galaxy || own.material.uniforms.uGain.value > 0) return;
    own.updateWorldMatrix(true, false);
    const seen = eye.clone().invert().multiply(own.getWorldQuaternion(new THREE.Quaternion()));
    let best = 0, most = -Infinity;
    for (let ahead = 0; ahead < 200; ahead += 0.5) {
      const at = galaxy.circling(ahead + PASS_AFTER).map((p) => p.applyQuaternion(seen));
      const aside = (k: 'x' | 'y') => Math.min(...[-1, 1].map((side) => at.filter((p) => p[k] * side > 0.025).length));
      const good = aside('x') + 0.6 * aside('y') + 12 * Math.min(0.05, ...at.map((p) => Math.hypot(p.x, p.y)));
      if (good > most) [best, most] = [ahead, good];
    }
    galaxy.skipAhead(best);
  }

  private starsOfT5() {
    return this.layer?.scene.getObjectByName(STARS) as THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> | undefined;
  }

  private turnBack(trip: Trip, seconds: number): void {
    trip.back = { from: { ...trip.now }, speed: { ...trip.speed }, seconds, t: 0 };
    useFlight.setState({ stage: 'out' });
  }

  private end(): void {
    this.trip = null;
    atTheCenter.pace = 1;
    atTheCenter.flying = false;
    sightOnScreen.ring = null;
    const own = this.starsOfT5();
    if (own) own.visible = true;
    this.sight?.leave();
    useFlight.setState({ stage: null });
  }

  /** From the center to the eye, `swing` of the way round. */
  private direction(swing: number): THREE.Vector3 {
    return this.layer!.camera.position.clone().normalize().applyAxisAngle(UP, SWING * swing);
  }

  private move(trip: Trip, dt: number): void {
    const before = trip.now;
    if (trip.back) {
      const { back } = trip;
      back.t += dt;
      trip.now = goingOut(back.from, back.speed, back.seconds, back.t / back.seconds);
      if (back.seconds - back.t < SCREEN_BACK) useFlight.setState({ stage: null });
    } else {
      trip.t += dt;
      trip.now = goingIn(trip.t, trip.seconds);
      const { stage } = useFlight.getState();
      if (stage === 'in' && trip.t >= trip.seconds.in) useFlight.setState({ stage: 'there' });
      if (trip.t >= trip.seconds.in + trip.seconds.there) this.turnBack(trip, trip.seconds.out);
    }
    if (dt > 0) trip.speed = { way: (trip.now.way - before.way) / dt, swing: (trip.now.swing - before.swing) / dt };
  }

  private fly(trip: Trip, { scene, camera: live }: LayerHandle, draws: Draw[], bloom: UnrealBloomPass, gl: THREE.WebGLRenderer, dt: number): void {
    this.move(trip, dt);
    trip.clock += dt;
    if (trip.back && trip.back.t >= trip.back.seconds) {
      this.end();
      return;
    }
    const { camera, sight } = this, { way, swing } = trip.now;
    const wide = THREE.MathUtils.smoothstep(live.aspect, 0.5, 1.5), rest = restingAt(wide);
    const far = live.position.length(), close = rest.distance * UNIT;

    // ── where the eye is ──
    const at = trip.still ? 1 : way, distance = far * (close / far) ** at;
    const direction = this.direction(trip.still ? 1 : swing);
    // T5 does not look straight at its center. The view turns to it while still far away.
    const aside = lookFrom(live.position.clone().normalize()).invert().multiply(live.quaternion).slerp(STILL, smootherstep(at / 0.55));
    camera.position.copy(direction).multiplyScalar(distance);
    camera.quaternion.copy(lookFrom(direction)).multiply(aside);
    camera.fov = lerp(live.fov, rest.fov, smootherstep(at));
    camera.aspect = live.aspect;
    camera.view = live.view;
    camera.near = Math.min(live.near, distance / 8);
    camera.far = live.far;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    // ── what is lit there ──
    // T5 dims as the bright middle comes to fill the window, and goes among the stars.
    const leaving = trip.still ? smootherstep(way) : 1 - lerp(1, 0.5, nearing(distance, 9, 1.3)) * (1 - nearing(distance, 1, 0.1));
    const near = nearing(distance, 2.4, 0.4), stars = nearing(distance, 1.6, 0.3);
    atTheCenter.pace = lerp(1, PACE_THERE, trip.still ? leaving : nearing(distance, 1.5, 0.06));
    const own = this.starsOfT5(), back = trip.frame.clone().invert();
    if (own) {
      own.visible = trip.still;
      own.updateWorldMatrix(true, false);
      const places = own.geometry.getAttribute('position');
      this.circling.forEach((p, i) => p.fromBufferAttribute(places, i).applyMatrix4(own.matrixWorld).applyQuaternion(back).divideScalar(UNIT));
    }
    sight!.update(gl, {
      eye: camera.position.clone().applyQuaternion(back).divideScalar(UNIT),
      turn: back.multiply(camera.quaternion),
      lens: camera,
      width: gl.domElement.width, height: gl.domElement.height,
      circling: this.circling, circlingLight: own?.material.uniforms.uGain.value ?? 0,
      near, glare: lerp(23, 13, nearing(distance, 0.06, close)), stars, beyond: nearing(distance, 0.25, 0.04),
      sky: nearing(distance, 1, 0.3) * lerp(SKY[0], SKY[1], nearing(distance, 0.2, 0.02)),
      gas: nearing(distance, 0.2, 0.05),
      time: GAS_BEGINS + trip.clock,
      within: trip.still || leaving >= 1 ? null : scene, before: 1 - leaving,
    });

    // ── both pictures ──
    draws.length = 0;
    if (trip.still) {
      draws.push({ scene, camera: live, part: 'all', weight: 1 - leaving }, { scene: sight!.scene, camera: sight!.camera, part: 'all', weight: leaving });
    } else {
      const both = leaving < 1;
      draws.push({ scene: both ? scene : sight!.scene, camera: both ? camera : sight!.camera, part: 'all', weight: 1 });
    }
    const there = trip.still ? leaving : nearing(distance, 0.6, 0.05);
    bloom.strength = lerp(bloom.strength, BLOOM_THERE.strength, there);
    bloom.radius = lerp(bloom.radius, BLOOM_THERE.radius, there);
    bloom.threshold = lerp(bloom.threshold, BLOOM_THERE.threshold, there);
    if (trip.still) bloom.threshold *= Math.max(leaving, 1 - leaving);

    // Known a little before it is asked for.
    if (trip.back || way < 0.9) return;
    const { innerWidth: w, innerHeight: h } = window, half = 0.5 * h;
    sightOnScreen.ring = { x: 0.5 * w, y: half, r: ((RING * UNIT) / distance) * camera.projectionMatrix.elements[5] * half };
    sightOnScreen.stars = STARS_THERE[camera.aspect >= 1 ? 'wide' : 'tall'].map(([x, y]) => ({ x: 0.5 * w + x * half, y: half - y * half, r: 0.12 * half }));
  }
}

const UP = new THREE.Vector3(0, 1, 0), STILL = new THREE.Quaternion(), ORIGIN = new THREE.Vector3();
/** Turned to the center, seen from that side of it. */
function lookFrom(direction: THREE.Vector3): THREE.Quaternion {
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(direction, ORIGIN, UP));
}
