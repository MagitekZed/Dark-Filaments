// What the flight to the center of T5 shows there (scene/flight/createSight.ts), without a
// graphics card: what the shaders are told, and where the bright stars come to stand.

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ARRIVAL, CIRCLING, createSight, restingAt, seenAtRest, STARS_THERE, type View } from '../../scene/flight/createSight';
import { goingIn, SWING } from '../../scene/flight/flightPath';
import { useFlight } from '../../scene/flight/flightState';
import { UNIT } from '../../scene/flight/sightShaders';
import { sceneParamsForTier } from '../../scene/sceneParams';

const building = createSight();
let step = building.next();
while (!step.done) step = building.next();
const sight = step.value;
const { seconds } = useFlight.getState();

const UP = new THREE.Vector3(0, 1, 0);
const lookFrom = (d: THREE.Vector3) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(d, new THREE.Vector3(), UP));

/** The view as it is `t` seconds after the flight began, once it is near. */
function viewAt(t: number, wide: boolean): View {
  const live = new THREE.Vector3(...sceneParamsForTier(5).cameraSway![wide ? 'wide' : 'tall'].position), far = live.length();
  live.normalize();
  const from = (swing: number) => live.clone().applyAxisAngle(UP, SWING * swing);
  const back = lookFrom(from(1)).multiply(ARRIVAL.clone().invert()).invert();
  const { distance, fov } = restingAt(wide ? 1 : 0), { way, swing } = goingIn(t, seconds), eye = from(swing);
  const lens = new THREE.PerspectiveCamera(fov, wide ? 16 / 9 : 412 / 915);
  lens.updateProjectionMatrix();
  return {
    eye: eye.clone().applyQuaternion(back).multiplyScalar((far / UNIT) * ((distance * UNIT) / far) ** way), turn: back.clone().multiply(lookFrom(eye)), lens, width: 1280, height: 720,
    circling: [], circlingLight: 0, near: 1, glare: 13, stars: 1, beyond: 1, sky: 1, gas: 0, time: 0, within: null, before: 0,
  };
}

const told = (name: string): Record<string, THREE.IUniform> => {
  let found: Record<string, THREE.IUniform> = {};
  sight.scene.traverse((o) => {
    const { uniforms } = ((o as THREE.Mesh).material ?? {}) as THREE.ShaderMaterial;
    if (uniforms?.[name]) found = uniforms;
  });
  return found;
};

/** Where the nth star beyond the hole is seen, from the middle of the window in half heights,
 *  worked out as VS_NEAR does (sightShaders.ts). */
function seen(n: number, view: View, place?: THREE.Vector3): [number, number] {
  let stars!: THREE.InstancedBufferGeometry;
  sight.scene.traverse((o) => {
    if ((o as THREE.Mesh).geometry instanceof THREE.InstancedBufferGeometry) stars = (o as THREE.Mesh).geometry as THREE.InstancedBufferGeometry;
  });
  const { uImages, uEye, uTurn } = told('uImages');
  const images = (uImages.value as THREE.DataTexture).image.data as Float32Array, eye = uEye.value as THREE.Vector3;
  const to = (place?.clone() ?? new THREE.Vector3().fromBufferAttribute(stars.getAttribute('aAt'), CIRCLING + n)).sub(eye), r = eye.length();
  const down = eye.clone().divideScalar(-r), ahead = to.dot(down), from = Math.acos(ahead / to.length());
  const side = to.clone().addScaledVector(down, -ahead).normalize(), less = Math.sqrt(1 - r / ahead);
  const at = Math.sqrt(from / less / Math.PI) * (images.length / 4 - 1), i = Math.floor(at);
  const look = less * THREE.MathUtils.lerp(images[i * 4], images[i * 4 + 4], at - i);
  const p = down.multiplyScalar(Math.cos(look)).addScaledVector(side, Math.sin(look)).applyMatrix3(uTurn.value as THREE.Matrix3);
  const lens = view.lens.projectionMatrix.elements[5];
  return [(p.x / -p.z) * lens, (p.y / -p.z) * lens];
}

const NO_CARD = {} as THREE.WebGLRenderer;

describe('the sight at the center', () => {
  it('is drawn for where the eye is, also before there is gas', () => {
    for (const t of [2, 3]) {
      const view = viewAt(t, true);
      sight.update(NO_CARD, view);
      const line = new THREE.Vector3().setFromMatrix3Column(told('uSkyLight').uRound.value as THREE.Matrix3, 2);
      expect(line.distanceTo(view.eye.clone().normalize())).toBeLessThan(1e-9);
    }
  });

  it.each([['wide', true], ['tall', false]] as const)('has its bright stars where the line expects them, on a %s window', (shape, wide) => {
    sight.compose(wide);
    const places = [0, 1, 2].map(() => [] as [number, number][]);
    for (let t = seconds.in; t <= seconds.in + seconds.there; t += 0.5) {
      const view = viewAt(t, wide);
      sight.update(NO_CARD, view);
      places.forEach((all, n) => all.push(seen(n, view)));
    }
    // Every place the line keeps off is on the way of its star, and near the middle of it.
    STARS_THERE[shape].forEach(([x, y], i) => {
      const way = places[Math.min(i, 2)], off = way.map((p) => Math.hypot(p[0] - x, p[1] - y));
      expect(Math.min(...off)).toBeLessThan(0.06);
      if (i < 2) expect(Math.max(...off)).toBeLessThan(0.13);
    });
    // And none leaves the window.
    for (const [x] of places.flat()) expect(Math.abs(x)).toBeLessThan(wide ? 16 / 9 : 412 / 915);
  });

  it('knows about where a circling star will appear as the view leaves', () => {
    const rest = restingAt(1), view = viewAt(seconds.in + seconds.there, true);
    sight.update(NO_CARD, view);
    for (const [x, y, z] of [[30, 12, -90], [-20, 25, -60], [35, -20, -5]]) {
      const star = new THREE.Vector3(x, y, z).applyQuaternion(ARRIVAL), at = seen(0, view, star), about = seenAtRest(star, rest)!;
      expect(Math.hypot(at[0] - about[0], at[1] - about[1])).toBeLessThan(0.12);
    }
    expect(seenAtRest(new THREE.Vector3(5, 5, 40).applyQuaternion(ARRIVAL), rest)).toBeNull();
  });
});
