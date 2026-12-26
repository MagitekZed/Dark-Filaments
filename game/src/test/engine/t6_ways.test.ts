// T6: the two resting views and the two moves (scene/moves/ways.ts), and how the scene hands the eye over
// and takes it back (scene/components/localGroup/onStage.ts).
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { eye, lookFrom, restEye, restingView, takeEye, viewOf } from '../../scene/components/localGroup/onStage';
import { TRIANGULUM_AT } from '../../scene/components/localGroup/places';
import { ANDROMEDA, ARRIVE, arrive, CROSS, cross, dark, rest, restOfT5, type View } from '../../scene/moves/ways';

const SHAPES = [['phone', 412 / 915], ['between', 1], ['wide', 16 / 9]] as const;
const camera = (view: View, aspect: number) => {
  const c = new THREE.PerspectiveCamera(50, aspect, 0.1, 6000);
  lookFrom(c, view);
  return c;
};
/** How far apart two views are: units, degrees, and degrees of the lens. */
function apart(a: View, b: View) {
  const [p, q] = [camera(a, 1), camera(b, 1)];
  return { way: p.position.distanceTo(q.position), turn: p.quaternion.angleTo(q.quaternion) * THREE.MathUtils.RAD2DEG, lens: Math.abs(p.fov - q.fov) };
}
const expectSame = (a: View, b: View) => {
  const { way, turn, lens } = apart(a, b);
  expect(way).toBeLessThan(0.02);
  expect(turn).toBeLessThan(0.02);
  expect(lens).toBeLessThan(0.01);
};
/** The fastest turn, in degrees a second, and the greatest change of it from one tenth of a second to the next. */
function motion(view: (t: number) => View, seconds: number) {
  let fastest = 0, jerk = 0, before = 0;
  const STEP = 0.1;
  for (let t = STEP; t <= seconds; t += STEP) {
    const turn = apart(view(t - STEP), view(t)).turn / STEP;
    fastest = Math.max(fastest, turn);
    jerk = Math.max(jerk, Math.abs(turn - before));
    before = turn;
  }
  return { fastest, jerk };
}

describe.each(SHAPES)('the way of the eye, %s', (_, aspect) => {
  it('goes from wherever T5 has the eye to the place beside Andromeda', () => {
    const swayed: View = { ...restOfT5(aspect), eye: [-3, 4.6, -19.2] };
    expectSame(arrive(0, aspect, swayed), swayed);
    expectSame(arrive(ARRIVE.seconds, aspect, swayed), rest('P1', aspect));
  });

  it('goes past Andromeda from wherever the eye is in its swing, and comes to rest beyond it', () => {
    for (const seconds of [0, 40, 131]) {
      const from = rest('P1', aspect, seconds);
      expectSame(cross(0, aspect, from), from);
      expectSame(cross(CROSS.seconds, aspect, from), rest('P2', aspect));
    }
  });

  it('turns calmly, and nothing jerks', () => {
    const arrival = motion((t) => arrive(t, aspect), ARRIVE.seconds), crossing = motion((t) => cross(t, aspect), CROSS.seconds);
    expect(arrival.fastest).toBeLessThan(9);
    expect(crossing.fastest).toBeLessThan(3.2);
    expect(arrival.jerk).toBeLessThan(0.6);
    expect(crossing.jerk).toBeLessThan(0.15);
  });

  it('has Andromeda and ours in the window where they are spoken of', () => {
    const seen = (view: View, p: THREE.Vector3) => p.clone().project(camera(view, aspect));
    for (const view of [dark(aspect), arrive(ARRIVE.line[1], aspect), rest('P1', aspect), rest('P2', aspect)]) {
      for (const p of [new THREE.Vector3(...ANDROMEDA), new THREE.Vector3()]) {
        const { x, y, z } = seen(view, p);
        expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThan(0.98);
        expect(z).toBeLessThan(1);
      }
    }
    // At the first breath of the arrival's line there is nobody else.
    const { x, y } = seen(arrive(ARRIVE.line[0], aspect), new THREE.Vector3(...ANDROMEDA));
    expect(Math.max(Math.abs(x), Math.abs(y))).toBeGreaterThan(1.2);
    const triangulum = seen(rest('P2', aspect), TRIANGULUM_AT);
    expect(Math.max(Math.abs(triangulum.x), Math.abs(triangulum.y))).toBeLessThan(0.9);
  });

  it('swings from rest: never more than a few degrees, and with no jump at its beginning', () => {
    for (const place of ['P1', 'P2'] as const) {
      expect(apart(rest(place, aspect), rest(place, aspect, 1 / 60)).turn).toBeLessThan(1e-3);
      for (let t = 0; t < 400; t += 7) expect(apart(rest(place, aspect), rest(place, aspect, t)).turn).toBeLessThan(2.5);
    }
  });
});

describe('the eye of T6', () => {
  afterEach(() => restEye('P1'));

  it('is handed over where it is, and swings from nothing once it is given back', () => {
    Object.assign(eye, { place: 'P1', seconds: 77 });
    takeEye();
    expect(eye.taken).toBe(true);
    expectSame(restingView(1), rest('P1', 1, 77));
    restEye('P2');
    expect(eye).toEqual({ place: 'P2', seconds: 0, taken: false });
    expectSame(restingView(1), cross(CROSS.seconds, 1));
    expectSame(restingView(1, 12), rest('P2', 1, 12));
  });

  it('reads the view of a camera, however that was turned', () => {
    const c = camera(rest('P2', 1, 50), 1);
    c.rotateX(0.1);
    const again = new THREE.PerspectiveCamera();
    lookFrom(again, viewOf(c));
    expect(again.position.distanceTo(c.position)).toBeLessThan(1e-6);
    expect(again.quaternion.angleTo(c.quaternion)).toBeLessThan(1e-3);
  });
});
