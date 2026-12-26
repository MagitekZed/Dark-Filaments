// galaxy/tap.ts — a tap in T5: finds what it touches, lights that up, and sends a wave of light
// through the disc from there. What is touched and how it answers: tapTouches.ts. The waves:
// tapWaves.ts. How the disc shows both: tapShaders.ts.
//
// The parts around the disc light up by themselves as a wave passes (waveAt in tapShaders.ts), and
// where they are touched (Touchable there).
//
// The view goes to the center by itself after a single tap there (flight/index.tsx). So all of
// this keeps its own time and is over soon: time goes slower near the center.

import * as THREE from 'three';
import type { PullEvent } from '../../feedback/pullEvents';
import { HELD, lit, stepLit, UnderFinger, type Lit } from '../../feedback/touch';
import { GALAXY_VIEW_TILT } from '../../sceneParams';
import type { GalaxyLook } from './createGalaxy';
import type { Part, PartFrame, Shared } from './part';
import { DiscAnswers, EDGE, whatIsTouched, type Around } from './tapTouches';
import { DiscWaves } from './tapWaves';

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
  uniforms: Record<'uWave' | 'uWaveFront' | 'uWaveMost' | 'uPlace' | 'uAnswers', THREE.IUniform>;
}

export interface Tap {
  light: TapLight;
  /** @param eye the camera T5 is drawn with at that moment */
  touch(tap: PullEvent, eye: THREE.PerspectiveCamera, width: number, height: number): void;
  update(frame: TapFrame): void;
  /** Everything answers as brightly as with that other one, this very moment. */
  follow(other: Tap): void;
  /** Per part around the disc, how bright its lights are. */
  lit: ReadonlyArray<readonly number[] | undefined>;
}

/** Of a wave's light, what a tap beside the disc sends through it. */
const QUIET = 0.8;
/** Where such a wave begins: so far out in the disc, at the place nearest to the finger. */
const BEGINS_AT = 5.6, ROUND_IT = 48;
/** How far beside the finger a galaxy behind the dark halo still answers, in units. */
const NEAREST_WITHIN = 2.6;
const AROUND_FADES = 1.1;
/** The hot gas around the disc, when a wave comes to the rim: how much it lights up, how fast, and
 *  how fast it dims. */
const GAS = { most: 0.7, up: 3, down: 0.75 };

/** How far out in the disc what stands behind it shows through and can be touched: a small galaxy
 *  sooner than what is thin itself. */
const SEEN_FROM: Record<string, number> = { 'satellite-galaxies': 4, 'fermi-bubbles': 5.8, 'dark-matter-halo': 5.8 };
/** Which of them are there to be touched. */
const THERE: Record<string, (look: PartFrame['look'], light: number) => boolean> = {
  'satellite-galaxies': (look, light) => look.satellites.now > light + 0.5,
  'fermi-bubbles': (look) => look.bubbles.now > 0.5,
  'dark-matter-halo': (look) => look.bent.now > 0.5,
};

export function createTap(shared: Shared, parts: readonly Part[]): Tap {
  const waves = new DiscWaves(shared.uWave.value), answers = new DiscAnswers(), uAnswers = { value: 0 };
  shared.uWaveFront.value = waves.front;
  const lights = parts.map((p): Lit[] => (p.touch ? p.touch.lit.value.map(lit) : []));
  const corona = parts.findIndex((p) => p.object.name === 'hot-coronal-halo'), bent = parts.findIndex((p) => p.object.name === 'dark-matter-halo');
  const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(...GALAXY_VIEW_TILT)), up = new THREE.Vector3(0, 1, 0);
  /** From the turning disc's own frame to the scene's. */
  const turned = new THREE.Quaternion(), away = { sky: new THREE.Quaternion(), axis: tilt, disc: turned };
  let now: TapFrame | null = null;

  const toScene = ({ x, y, z }: { x: number; y: number; z: number }) => new THREE.Vector3(x, y, z).applyQuaternion(turned);
  /** Where a ray meets the plane of the disc, in its own frame. */
  const inTheDisc = (ray: THREE.Ray): THREE.Vector3 | null => {
    const back = turned.clone().invert(), { origin, direction } = ray.clone();
    origin.applyQuaternion(back);
    direction.applyQuaternion(back);
    const far = -origin.y / direction.y;
    return far > 0 && Number.isFinite(far) ? origin.addScaledVector(direction, far) : null;
  };
  /** The place at the rim of the disc nearest to the finger, as it is seen. */
  const nearestPlace = (under: UnderFinger<never>): THREE.Vector3 => {
    let best = new THREE.Vector3(BEGINS_AT, 0, 0), least = Infinity;
    for (let i = 0; i < ROUND_IT; i++) {
      const a = (i / ROUND_IT) * 2 * Math.PI, p = new THREE.Vector3(Math.cos(a) * BEGINS_AT, 0, Math.sin(a) * BEGINS_AT), { away: missed } = under.see(toScene(p));
      if (missed < least) [best, least] = [p, missed];
    }
    return best;
  };

  const uniforms = { uWave: shared.uWave, uWaveFront: shared.uWaveFront, uWaveMost: shared.uWaveMost, uPlace: { value: answers.places }, uAnswers };
  return {
    light: { answers, uniforms },
    get lit() {
      return parts.map((p) => p.touch?.lit.value);
    },
    follow({ light, lit: theirs }) {
      const now = light.uniforms;
      uniforms.uWave.value.forEach((wave, i) => wave.copy(now.uWave.value[i]));
      uniforms.uPlace.value.forEach((place, i) => place.copy(now.uPlace.value[i]));
      waves.front.copy(now.uWaveFront.value);
      uAnswers.value = now.uAnswers.value;
      answers.follow(light.answers);
      parts.forEach(({ touch }, of) => touch?.lit.value.forEach((_, i, own) => { own[i] = theirs[of]![i]; }));
    },
    touch({ screenX: x, screenY: y, touch: finger }, eye, width, height) {
      if (!now) return;
      const { look, disc, sceneClock } = now, under = new UnderFinger<never>(eye, width, height, x, y, finger), hit = inTheDisc(under.ray);
      const depth = hit ? under.see(toScene(hit)).depth : Infinity;
      const around = parts.flatMap((part, of): Around[] => (part.touch?.spots() ?? [])
        .filter(({ light }) => THERE[part.object.name]?.(look, light))
        .map(({ at, reach, light }) => {
          const place = at.clone().applyQuaternion(away[part.goesWith]);
          return { at: place, reach, light, of, from: part.goesWith === 'sky' && of !== bent && under.see(place).depth < depth ? 0 : SEEN_FROM[part.object.name] };
        }));
      let touched = whatIsTouched(eye, width, height, x, y, finger, hit, { look: disc, clock: sceneClock, around, toScene });
      if (touched.what === 'beside') {
        let nearest = Infinity;
        for (const { at, light, of } of around) {
          const seen = under.see(at), missed = seen.away / seen.unit;
          if (of === bent && missed < Math.min(nearest, NEAREST_WITHIN)) [touched, nearest] = [{ what: 'around', light, of }, missed];
        }
      }
      const from = hit && Math.hypot(hit.x, hit.z) < EDGE ? hit : nearestPlace(under);
      if (touched.what === 'around') lights[touched.of][touched.light].held = HELD;
      // The disc answers behind a small galaxy, too, but not when that stands in the black sky.
      if (touched.what !== 'around' || from === hit) answers.answer(touched, from);
      waves.tap(from.x, from.z, from === hit ? 1 : QUIET);
    },
    update(frame) {
      now = frame;
      const { seconds, look, still, disc, turn } = frame;
      turned.copy(tilt).multiply(new THREE.Quaternion().setFromAxisAngle(up, turn));
      waves.step(seconds, look.gas.now, still);
      answers.step(seconds, disc.bar, (x, z) => waves.at(x, z), still);
      uAnswers.value = waves.lit || answers.places.some((p) => p.z > 0) ? 1 : 0;
      parts.forEach(({ touch }, of) => {
        if (!touch || of === corona) return;
        lights[of].forEach((l, i) => {
          stepLit(l, seconds, AROUND_FADES);
          touch.lit.value[i] = l.value;
        });
      });
      const gas = parts[corona].touch?.lit, arrives = GAS.most * waves.atRim;
      if (gas) gas.value[0] += (arrives - gas.value[0]) * (1 - Math.exp(-seconds * (arrives > gas.value[0] ? GAS.up : GAS.down)));
    },
  };
}
