// neighbourhood/touches.ts — what a tap in T2 touches: whatever is nearest the finger on
// screen of the stars, the brown dwarfs, gas on its way from one star to another, anything
// in the player's own solar system, the open cluster and the wall of the Local Bubble. PURE.
// How it answers: answers.ts. What then falls into the sun: falling.ts.

import * as THREE from 'three';
import { UnderFinger, type Seen } from '../../feedback/touch';
import { STAR_SWELL } from '../../sceneParams';
import { whatIsTouched as whatOfTheSolarSystem, type Touch as SolarTouch } from '../solar/touches';
import type { SolarProgress } from '../solar/progress';
import { OURS, PAIR } from './gasStream';
import { gasAt, isThere, lightAt, LIGHTS, MEMBER_COUNT, memberAt, PARTNER_LIGHT, radiusOf, SUN, SUN_LIGHT, type Owned, type Places } from './things';

export type Touch =
  | { what: 'solar'; touch: SolarTouch }
  /** `at`: which way out from its middle. */
  | { what: 'light'; light: number; at: THREE.Vector3 }
  /** `k`: how far along the stream. */
  | { what: 'gas'; stream: number; k: number }
  /** The nearest to the finger first. */
  | { what: 'cluster'; members: number[] }
  /** `at`: which way out from the sun. */
  | { what: 'bubble'; at: THREE.Vector3 }
  /** `start`: how far along the line of sight what falls sets out. */
  | { what: 'nothing'; from: THREE.Ray; start: number };

/** Where along a stream it can be touched, and how thick it is there. */
const GAS_FROM = 0.3, GAS_TO = 0.92, GAS_SAMPLES = 9, GAS_REACH = 0.1;
/** Pixels a tap may be from a star of the cluster, on top of what is forgiven anyway; how
 *  many of its stars answer, and how far from the finger all but the nearest can be. */
const CLUSTER_SLACK = 10, CLUSTER_ANSWERS = 9, CLUSTER_NEAR = 2.2;
/** A tap on nothing starts a burst where the line of sight meets the plane of the orbits,
 *  kept to these shares of the distance to the sun. */
const START_FROM = 0.55, START_TO = 0.85;

const PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const v = new THREE.Vector3(), into = new THREE.Matrix4();

/** @param swell how many times its own size the sun is drawn, STAR_SWELL at rest */
export function whatIsTouched(eye: THREE.PerspectiveCamera, width: number, height: number, x: number, y: number, finger: boolean, owned: Owned, places: Places, swell: number, now: SolarProgress | null, t: number): Touch {
  const under = new UnderFinger<Touch>(eye, width, height, x, y, finger), { ray } = under.ray;
  const grown = swell / STAR_SWELL;
  // The two that are large enough to hide what is behind them.
  const covers = [SUN_LIGHT, PARTNER_LIGHT].filter((light) => light === SUN_LIGHT || owned.partner).map((light) => ({ ...under.see(lightAt(light, t, v)), radius: radiusOf(light, owned) * grown }));
  const hidden = (s: Seen) => covers.some((c) => s.depth > c.depth && Math.hypot(s.sx - c.sx, s.sy - c.sy) < c.radius * c.unit);
  const consider = (touch: Touch, s: Seen, reach: number) => {
    if (!hidden(s)) under.consider(touch, s, reach);
  };

  for (let light = 0; light < LIGHTS; light++) {
    if (isThere(light, owned)) consider({ what: 'light', light, at: new THREE.Vector3() }, under.see(lightAt(light, t, v)), radiusOf(light, owned) * grown);
  }
  for (const stream of owned.streams ? (owned.partner ? [PAIR, OURS] : [PAIR]) : []) {
    for (let i = 0; i < GAS_SAMPLES; i++) {
      const k = THREE.MathUtils.lerp(GAS_FROM, GAS_TO, i / (GAS_SAMPLES - 1));
      consider({ what: 'gas', stream, k }, under.see(gasAt(stream, k, t, v)), GAS_REACH);
    }
  }
  const best = under.best();
  if (best?.what === 'light') wayOut(ray, lightAt(best.light, t, v), radiusOf(best.light, owned) * grown, best.at);
  const sun = best?.what === 'light' && best.light === SUN_LIGHT;
  if (best && !sun) return best;

  // The player's own solar system answers as it does in T1, except that a planet too small
  // to see in front of the sun does not take the tap from it.
  const onSun = sun && ({ what: 'solar', touch: { what: 'sun', at: best.at.transformDirection(into.copy(places.solar).invert()).multiplyScalar(swell) } } as const);
  if (onSun && under.see(SUN).away < covers[0].radius * covers[0].unit) return onSun;
  const touch = now && whatOfTheSolarSystem(fromTheSolarSystem(eye, places.solar), width, height, x, y, finger, swell, now, t);
  if (touch) return { what: 'solar', touch };
  if (onSun) return onSun;

  if (owned.cluster && places.cluster) {
    const { cluster } = places;
    const near = Array.from({ length: MEMBER_COUNT }, (_, member) => ({ member, ...under.see(memberAt(member, cluster, v)) })).sort((a, b) => a.away - b.away);
    if (near[0].away < under.slack + CLUSTER_SLACK) {
      return { what: 'cluster', members: near.slice(0, CLUSTER_ANSWERS).filter((s, i) => i === 0 || s.away < CLUSTER_NEAR * s.unit).map((s) => s.member) };
    }
  }
  // Only the edge of the bubble can be seen, where the line of sight runs along its wall.
  if (places.bubble > 0) {
    ray.closestPointToPoint(SUN, v);
    const missedBy = Math.abs(v.distanceTo(SUN) - places.bubble) * under.see(SUN).unit;
    if (missedBy < under.slack) return { what: 'bubble', at: v.clone().sub(SUN).normalize() };
  }
  const hit = ray.intersectPlane(PLANE, v), far = ray.origin.distanceTo(SUN);
  return { what: 'nothing', from: ray.clone(), start: THREE.MathUtils.clamp(hit ? hit.distanceTo(ray.origin) : far, START_FROM * far, START_TO * far) };
}

const BALL = new THREE.Sphere();
/** Which way out from the middle of a ball a ray meets it; the nearest way, if it passes
 *  just beside. */
function wayOut(ray: THREE.Ray, middle: THREE.Vector3, radius: number, out: THREE.Vector3): void {
  BALL.set(middle, radius);
  if (!ray.intersectSphere(BALL, out)) ray.closestPointToPoint(middle, out);
  out.sub(middle).normalize();
}

const solarEye = new THREE.PerspectiveCamera(), turned = new THREE.Quaternion(), size = new THREE.Vector3();
/** The camera as the solar system has it, in its own units and turned as it is. */
function fromTheSolarSystem(eye: THREE.PerspectiveCamera, solar: THREE.Matrix4): THREE.PerspectiveCamera {
  solar.decompose(v, turned, size);
  solarEye.position.copy(eye.position).applyMatrix4(into.copy(solar).invert());
  solarEye.quaternion.copy(turned.invert()).multiply(eye.quaternion);
  solarEye.updateMatrixWorld();
  solarEye.projectionMatrix.copy(eye.projectionMatrix);
  solarEye.projectionMatrixInverse.copy(eye.projectionMatrixInverse);
  return solarEye;
}
