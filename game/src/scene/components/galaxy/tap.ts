// galaxy/tap.ts — a tap in T5: finds what it touches, lights that up, and throws a handful of motes
// from under the finger. What is touched and how it answers: tapTouches.ts. Which motes go where:
// tapSends.ts. How the disc shows its light: tapShaders.ts.
//
// The view goes to the center by itself after a single tap there (flight/index.tsx). So all of
// this keeps its own time and is over soon: time goes slower near the center.

import * as THREE from 'three';
import * as heard from '../../feedback/heard';
import type { PullEvent } from '../../feedback/pullEvents';
import { Bucket, Handful, handOf, standing } from '../../feedback/handful';
import { createHandfulMesh } from '../../feedback/handfulMesh';
import { between } from '../../feedback/mote';
import { HELD, least, lit, stepLit, UnderFinger, type Lit } from '../../feedback/touch';
import { GALAXY_SPIN_RATE, GALAXY_VIEW_TILT } from '../../sceneParams';
import { ARM_HOME, globularAt, inGalaxy, SGR_B2 } from '../arm/armMath';
import type { GalaxyLook } from './createGalaxy';
import { ORDER, type Part, type PartFrame, type Shared } from './part';
import { SATELLITES } from './satellites';
import { fullness } from './t5Look';
import { fullHandful, motesOf, type TapPower, type Throw } from './tapSends';
import { DiscAnswers, EDGE, whatIsTouched, type Around, type Touch } from './tapTouches';

export interface TapFrame extends PartFrame {
  /** Seconds since the last frame, however near the center the view is. */
  seconds: number;
  sceneClock: number;
  /** How far the disc has turned. */
  turn: number;
  disc: GalaxyLook;
}

/** What createGalaxy.ts needs to show it. */
export interface TapLight {
  answers: DiscAnswers;
  uniforms: Record<'uWave' | 'uWaveFront' | 'uPlace' | 'uAnswers', THREE.IUniform>;
}

export interface Tap {
  light: TapLight;
  /** The motes. They turn with the disc. */
  mesh: THREE.Object3D;
  /** @param eye the camera T5 is drawn with at that moment */
  touch(tap: PullEvent, eye: THREE.PerspectiveCamera, width: number, height: number): void;
  update(frame: TapFrame): void;
  /** Everything answers as brightly as with that other one, this very moment. */
  follow(other: Tap): void;
  /** Per part around the disc, how bright its lights are. */
  lit: ReadonlyArray<readonly number[] | undefined>;
  motes: Handful;
  dispose(): void;
}

/** Room for so many motes at once. So many fly, and so many stars shine, at their full light. */
const SLOTS = 245, FULLY_LIT = { flying: 36, stars: 10 };
/** So many motes a second can be thrown for as long as one likes, without Galactic Coupling and with all
 *  of it: a full handful about every second. */
const REFILL = [16, 18] as const;
/** With less movement: after how many seconds a star comes up. */
const STANDS = [0.6, 1.2] as const;
/** Seconds in which the motes fade if less movement is chosen while they fly. */
const STOPS = 0.5;

/** A tap beside the disc counts for the place at its rim nearest to the finger: so far out, and so many are tried. */
const RIM = 5.6, ROUND_IT = 48;
/** How far beside the finger a galaxy behind the dark halo still answers, in units. */
const NEAREST_WITHIN = 2.6;
const AROUND_FADES = 1.1;

/** How far out in the disc what stands behind it shows through and can be touched: a small galaxy
 *  sooner than what is thin itself. */
const SEEN_FROM: Record<string, number> = { 'satellite-galaxies': 4, 'fermi-bubbles': 5.8, 'dark-matter-halo': 5.8 };
/** Which of them are there to be touched. */
const THERE: Record<string, (look: PartFrame['look'], light: number) => boolean> = {
  'satellite-galaxies': (look, light) => look.satellites.now > light + 0.5,
  'fermi-bubbles': (look) => look.bubbles.now > 0.5,
  'dark-matter-halo': (look) => look.bent.now > 0.5,
};

/** The name the sound knows it by. A small galaxy has its own, and what is all one has that of its part. */
export function nameOf(touch: Touch, parts: readonly Part[]): string {
  switch (touch.what) {
    case 'center': case 'globular': case 'sgrB2': case 'dwarf': case 'bar': case 'disc': case 'arm': case 'beside': case 'region': case 'dust': return touch.what;
    case 'around': {
      const { name } = parts[touch.of].object;
      return name === 'satellite-galaxies' ? SATELLITES[touch.light].name : name;
    }
  }
}

export function createTap(shared: Shared, parts: readonly Part[]): Tap {
  const answers = new DiscAnswers(), uAnswers = { value: 0 };
  const motes = new Handful(SLOTS, FULLY_LIT), bucket = new Bucket(), drawn = createHandfulMesh(motes, shared, 'uOutside', 'uniform float uOutside;');
  drawn.mesh.renderOrder = ORDER.tap;
  /** 0 to 1: how much of the movement is left out. */
  let stillness: number | null = null;
  const lights = parts.map((p): Lit[] => (p.touch ? p.touch.lit.value.map(lit) : []));
  const bent = parts.findIndex((p) => p.object.name === 'dark-matter-halo');
  const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(...GALAXY_VIEW_TILT)), up = new THREE.Vector3(0, 1, 0);
  /** From the turning disc's own frame to the scene's. */
  const turned = new THREE.Quaternion(), away = { sky: new THREE.Quaternion(), axis: tilt, disc: turned };
  let now: TapFrame | null = null;

  const powerOf = ({ look, disc }: TapFrame): TapPower => ({ full: fullness('gas', look.gas.now), born: disc.sgrB2, hot: look.corona.now > 0.5, hole: disc.sgrA > 0.5 });
  const toScene = ({ x, y, z }: { x: number; y: number; z: number }) => new THREE.Vector3(x, y, z).applyQuaternion(turned);
  /** A ray in the turning disc's own frame. */
  const fromDisc = (ray: THREE.Ray): THREE.Ray => {
    const back = turned.clone().invert(), own = ray.clone();
    own.origin.applyQuaternion(back);
    own.direction.applyQuaternion(back);
    return own;
  };
  /** Where a ray in that frame meets the plane of the disc. */
  const inTheDisc = ({ origin, direction }: THREE.Ray): THREE.Vector3 | null => {
    const far = -origin.y / direction.y;
    return far > 0 && Number.isFinite(far) ? origin.clone().addScaledVector(direction, far) : null;
  };
  /** The place at the rim of the disc nearest to the finger, as it is seen. */
  const nearestPlace = (under: UnderFinger<never>): THREE.Vector3 =>
    least(Array.from({ length: ROUND_IT }, (_, i) => new THREE.Vector3(RIM, 0, 0).applyAxisAngle(up, (i / ROUND_IT) * 2 * Math.PI)), (p) => under.see(toScene(p)).away);

  /** Everything around the disc that is there to be touched. @param depth how far away the disc is under the finger */
  const allAround = ({ look }: TapFrame, under: UnderFinger<never>, depth: number): Around[] => parts.flatMap((part, of) => (part.touch?.spots() ?? [])
    .filter(({ light }) => THERE[part.object.name]?.(look, light))
    .map(({ at, reach, light }) => {
      const place = at.clone().applyQuaternion(away[part.goesWith]);
      return { at: place, reach, light, of, from: part.goesWith === 'sky' && of !== bent && under.see(place).depth < depth ? 0 : SEEN_FROM[part.object.name] };
    }));
  /** In the black sky the bent galaxy answers that is nearest to the finger, if one is near enough. */
  function nearestBent(around: readonly Around[], under: UnderFinger<never>): Touch {
    const all = around.filter(({ of }) => of === bent), missed = ({ at }: Around) => {
      const { away, unit } = under.see(at);
      return away / unit;
    };
    const nearest = all.length ? least(all, missed) : null;
    return nearest && missed(nearest) < NEAREST_WITHIN ? { what: 'around', light: nearest.light, of: bent } : { what: 'beside' };
  }

  /** What was touched, for the motes, and the place it stands at if it is a small thing. */
  function whatThrows(touched: Touch, hit: THREE.Vector3, { sceneClock }: TapFrame, around: readonly Around[], ray: THREE.Ray): Pick<Throw, 'what' | 'arm' | 'goal' | 'long'> & { stands?: boolean } {
    const own = (p: { x: number; y: number; z: number }) => new THREE.Vector3(p.x, p.y, p.z);
    switch (touched.what) {
      case 'globular': return { what: 'small', goal: own(inGalaxy(globularAt(sceneClock))) };
      case 'dwarf': return { what: 'small', goal: own(inGalaxy(ARM_HOME)) };
      case 'sgrB2': return { what: 'sgrB2', goal: own(inGalaxy(SGR_B2)) };
      case 'dust': return { what: 'dust', arm: touched.arm, goal: hit };
      case 'beside': return { what: 'sky', goal: hit };
      case 'around': {
        const { of, light } = touched, back = turned.clone().invert();
        if (of === bent) return { what: 'sky', goal: hit };
        // A Fermi Bubble is found by several balls: the one the finger is on.
        const at = least(around.filter((a) => a.of === of && a.light === light), (a) => ray.distanceSqToPoint(a.at.clone().applyQuaternion(back))).at.clone().applyQuaternion(back);
        if (parts[of].object.name === 'fermi-bubbles') return { what: 'bubble', goal: at };
        const { torn, long } = SATELLITES[light];
        return { what: torn ? 'torn' : 'small', goal: at, long: new THREE.Vector3(...long).normalize().applyQuaternion(back), stands: true };
      }
      default: return { what: touched.what, goal: hit };
    }
  }

  function show(): void {
    drawn.show(stillness ?? 0);
  }

  const uniforms = { uWave: shared.uWave, uWaveFront: shared.uWaveFront, uPlace: { value: answers.places }, uAnswers };
  return {
    light: { answers, uniforms },
    mesh: drawn.mesh, motes, dispose: drawn.dispose,
    get lit() {
      return parts.map((p) => p.touch?.lit.value);
    },
    follow({ light, lit: theirs, motes: others }) {
      motes.follow(others);
      show();
      const now = light.uniforms;
      uniforms.uPlace.value.forEach((place, i) => place.copy(now.uPlace.value[i]));
      uAnswers.value = now.uAnswers.value;
      answers.follow(light.answers);
      parts.forEach(({ touch }, of) => touch?.lit.value.forEach((_, i, own) => { own[i] = theirs[of]![i]; }));
    },
    touch({ screenX: x, screenY: y, touch: finger }, eye, width, height) {
      if (!now) return;
      const { disc, sceneClock, still } = now, under = new UnderFinger<never>(eye, width, height, x, y, finger), ray = fromDisc(under.ray), hit = inTheDisc(ray);
      const around = allAround(now, under, hit ? under.see(toScene(hit)).depth : Infinity);
      let touched = whatIsTouched(eye, width, height, x, y, finger, hit, { look: disc, clock: sceneClock, around, toScene });
      if (touched.what === 'beside') touched = nearestBent(around, under);
      heard.touched(nameOf(touched, parts), x / width);
      const from = hit && Math.hypot(hit.x, hit.z) < EDGE ? hit : nearestPlace(under);
      if (touched.what === 'around') lights[touched.of][touched.light].held = HELD;
      const { stands, ...thrown } = whatThrows(touched, from, now, around, ray);
      // The disc answers behind a small galaxy, too, but not when that stands in the black sky. And a tap in the sky
      // lights nothing in the disc before something lands there.
      if (from === hit && thrown.what !== 'sky') answers.answer(touched, from);

      const power = powerOf(now), back = turned.clone().invert(), axes = [0, 1, 2].map((i) => new THREE.Vector3().setFromMatrixColumn(eye.matrixWorld, i).applyQuaternion(back));
      // What is no part of the disc itself is touched off its plane.
      const off = ['small', 'torn', 'bubble', 'sky'].includes(thrown.what);
      for (const mote of motesOf({
        ...thrown, from: off ? ray.closestPointToPoint(thrown.goal, new THREE.Vector3()) : from,
        see: (p) => under.see(toScene(p)), eye: [axes[0], axes[1], axes[2]], hand: handOf(finger, width, height), window: { width, height }, many: bucket.take(fullHandful(power)), power, onRing: () => answers.arrive(),
      })) {
        // The disc turns under what stands in the sky.
        if (stands) mote.land.applyAxisAngle(up, -GALAXY_SPIN_RATE * mote.seconds);
        // With less movement they stand around the finger, and then the stars come up, one after the other.
        motes.send(still ? standing(mote, between(...STANDS)) : mote);
      }
    },
    update(frame) {
      now = frame;
      const { seconds, still, turn } = frame;
      turned.copy(tilt).multiply(new THREE.Quaternion().setFromAxisAngle(up, turn));
      const power = powerOf(frame);
      bucket.step(seconds, THREE.MathUtils.lerp(...REFILL, power.full), fullHandful(power));
      motes.step(seconds);
      stillness = stillness === null ? +still : THREE.MathUtils.clamp(stillness + (still ? seconds : -seconds) / STOPS, 0, 1);
      show();
      answers.step(seconds);
      uAnswers.value = answers.places.some((p) => p.z > 0) ? 1 : 0;
      parts.forEach(({ touch }, of) => {
        if (!touch) return;
        lights[of].forEach((l, i) => {
          stepLit(l, seconds, AROUND_FADES);
          touch.lit.value[i] = l.value;
        });
      });
    },
  };
}
