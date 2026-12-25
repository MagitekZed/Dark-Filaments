// What the flight to the center of T5 shows there (scene/flight/createSight.ts), without a
// graphics card: what the shaders are told, where the stars appear, and that the line about it
// finds a place off all of them (onScreen.ts).

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createGalaxy } from '../../scene/components/galaxy/createGalaxy';
import { createParts } from '../../scene/components/galaxy/parts';
import { ARRIVAL, CIRCLING, createSight, restingAt, type View } from '../../scene/flight/createSight';
import { goingIn, LINE_BEFORE, SWING } from '../../scene/flight/flightPath';
import { useFlight } from '../../scene/flight/flightState';
import { onScreen } from '../../scene/flight/onScreen';
import { UNIT } from '../../scene/flight/sightShaders';
import { sceneParamsForTier } from '../../scene/sceneParams';
import { placeLine } from '../../ui/linePlace';

const building = createSight();
let step = building.next();
while (!step.done) step = building.next();
const sight = step.value, galaxy = createGalaxy(createParts().light);
const { seconds } = useFlight.getState();

const UP = new THREE.Vector3(0, 1, 0);
const lookFrom = (d: THREE.Vector3) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(d, new THREE.Vector3(), UP));

/** The view as it is `t` seconds after the flight began, once it is near, in a window of that
 *  shape. `gone`: how far the circling stars had gone when it began, and round with the galaxy. */
function viewAt(t: number, aspect: number, gone = 0): View {
  const live = new THREE.Vector3(...sceneParamsForTier(5).cameraSway![aspect > 1 ? 'wide' : 'tall'].position), far = live.length();
  live.normalize();
  const from = (swing: number) => live.clone().applyAxisAngle(UP, SWING * swing);
  const back = lookFrom(from(1)).multiply(ARRIVAL.clone().invert()).invert();
  const { distance, fov } = restingAt(aspect), { way, swing } = goingIn(t, seconds), eye = from(swing);
  const lens = new THREE.PerspectiveCamera(fov, aspect);
  lens.updateProjectionMatrix();
  return {
    eye: eye.clone().applyQuaternion(back).multiplyScalar((far / UNIT) * ((distance * UNIT) / far) ** way), turn: back.clone().multiply(lookFrom(eye)), lens, width: 1280, height: 720,
    // They are as slow as that while the view is there.
    circling: galaxy.circling(gone + 0.05 * t).map((p) => p.applyAxisAngle(UP, gone).applyQuaternion(back).divideScalar(UNIT)),
    circlingLight: 0, near: 1, glare: 13, stars: 1, beyond: 1, sky: 1, gas: 0, time: 0, within: null, before: 0,
  };
}
const slope = (view: View) => view.lens.projectionMatrix.elements[5];

const told = (name: string): Record<string, THREE.IUniform> => {
  let found: Record<string, THREE.IUniform> = {};
  sight.scene.traverse((o) => {
    const { uniforms } = ((o as THREE.Mesh).material ?? {}) as THREE.ShaderMaterial;
    if (uniforms?.[name]) found = uniforms;
  });
  return found;
};

const NO_CARD = {} as THREE.WebGLRenderer;
const SHAPES = [['wide', 16 / 9], ['tall', 412 / 915]] as const;

describe('the sight at the center', () => {
  it('is drawn for where the eye is, also before there is gas', () => {
    for (const t of [2, 3]) {
      const view = viewAt(t, 16 / 9);
      sight.update(NO_CARD, view);
      const line = new THREE.Vector3().setFromMatrix3Column(told('uSkyLight').uRound.value as THREE.Matrix3, 2);
      expect(line.distanceTo(view.eye.clone().normalize())).toBeLessThan(1e-9);
    }
  });

  it('knows where a star appears: straight ahead if it is before the hole, bent outward if behind, or not at all', () => {
    const eye = new THREE.Vector3(0, 0, 100), view = { eye, turn: new THREE.Quaternion() };
    const [before, behind, back] = sight.appear({ ...view, circling: [[3, 4, 50], [0, 1, -100], [5, 5, 140]].map((p) => new THREE.Vector3(...p)) }, 1);
    expect(before![0]).toBeCloseTo(3 / 50, 6);
    expect(before![1]).toBeCloseTo(4 / 50, 6);
    // As far behind the hole as the eye is before it: far from the hole light bends so much.
    const ring = Math.sqrt(2 / 200), from = 1 / 200, bent = (from + Math.hypot(from, 2 * ring)) / 2;
    expect(behind![0]).toBeCloseTo(0, 9);
    expect(behind![1] / bent).toBeGreaterThan(1);
    expect(behind![1] / bent).toBeLessThan(1.1);
    expect(back).toBeNull();
  });

  it.each(SHAPES)('keeps its bright stars in the window and off the dark, on a %s one', (_, aspect) => {
    sight.compose(aspect);
    for (let t = seconds.in - LINE_BEFORE; t <= seconds.in + seconds.there; t += 0.5) {
      const view = viewAt(t, aspect), dark = (2.6 / view.eye.length()) * slope(view);
      for (const star of sight.appear(view, slope(view)).slice(CIRCLING)) {
        expect(Math.abs(star![0])).toBeLessThan(aspect);
        expect(Math.abs(star![1])).toBeLessThan(1);
        expect(Math.hypot(...star!)).toBeGreaterThan(1.2 * dark);
      }
    }
  });
});

describe('the line about it', () => {
  // The rows it breaks into there, and the readouts.
  const WIDE = { shapes: [{ width: 322, height: 56 }, { width: 247, height: 84 }], readouts: { x: 0, y: 0, width: 420, height: 110 } };
  const PHONE = { shapes: [{ width: 322, height: 64 }, { width: 193, height: 128 }], readouts: { x: 0, y: 0, width: 230, height: 105 } };

  it.each([[1280, 720, WIDE], [1920, 1080, WIDE], [1366, 650, WIDE], [412, 915, PHONE], [360, 800, PHONE]] as const)('stands beside the ring and off every bright star as long as it is there, at %i x %i', (width, height, { shapes, readouts }) => {
    const aspect = width / height, begins = seconds.in - LINE_BEFORE, lasts = LINE_BEFORE + seconds.there, half = height / 2;
    sight.compose(aspect);
    const appears = (s: number, gone: number) => {
      const view = viewAt(begins + s, aspect, gone);
      return sight.appear(view, slope(view));
    };
    const always = Array.from({ length: 67 }, (_, i) => i / 10);
    // On a phone there is one place for it, and the first flight begins so that no circling star
    // crosses the window then (passing.ts).
    const crossed = (gone: number) => always.some((s) => appears(s, gone).slice(0, CIRCLING).some((star) => star && Math.abs(star[0]) < aspect && Math.abs(star[1]) < 1));
    const begun = Array.from({ length: 30 }, (_, i) => 3 * i).filter((gone) => aspect > 1 || !crossed(gone));
    expect(begun.length).toBeGreaterThan(5);
    for (const gone of begun) {
      const { ring, stars } = onScreen(sight, lasts, width, height, (s) => viewAt(begins + s, aspect, gone));
      const free = { x: 24, y: 24, width: width - 48, height: height - 48 };
      const line = placeLine(shapes, { free, seen: free, taken: [readouts], thing: [ring], later: [], heart: [ring, ...stars], level: 1 / 3 });
      const off = (x: number, y: number) => Math.hypot(Math.max(line.x - x, 0, x - line.x - line.shape.width), Math.max(line.y - y, 0, y - line.y - line.shape.height));
      expect(off(ring.x, ring.y)).toBeGreaterThan(0.9 * ring.r);
      expect(off(ring.x, ring.y)).toBeLessThan(1.3 * ring.r);
      for (const star of always.flatMap((s) => appears(s, gone))) if (star) expect(off(width / 2 + star[0] * half, half - star[1] * half)).toBeGreaterThan(0.05 * half);
    }
  });
});
