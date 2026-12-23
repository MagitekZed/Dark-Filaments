// The shared tier transition: one camera through one space, exact at both ends.
import { describe, it, expect } from 'vitest';
import { Euler, Matrix4, PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { makePose, moveFrame, place, rideBody, toNew, toOld, travel, type Nesting, type Pose } from '../../scene/transitions/nestedMove';
import { nestingFor } from '../../scene/transitions/nestings';
import { ARM, ARM_IN_GALAXY, armPoint, galaxyArmPoint } from '../../scene/components/arm/armMath';
import { BAR_ANGLE, BAR_TIP, mainArmPoint } from '../../scene/components/galaxy/galaxyMath';
import { GALAXY_VIEW_TILT, STAR_SWELL, SUN_IN_NEIGHBOURHOOD, TIER_SCENE_PARAMS } from '../../scene/sceneParams';

const lookingFrom = (x: number, y: number, z: number, at: [number, number, number], fov: number): Pose => {
  const position = new Vector3(x, y, z);
  const m = new Matrix4().lookAt(position, new Vector3(...at), new Vector3(0, 1, 0));
  return { position, quaternion: new Quaternion().setFromRotationMatrix(m), fov };
};
// Each tier's rig at an arbitrary moment.
const RIGS: Record<number, Pose> = {
  1: lookingFrom(8.3, 3.3, -27.8, [0, 0, 0], 40),
  2: lookingFrom(18, 4.5, 21, [0, 0, 0], 38),
  3: lookingFrom(-30, 9, 44, [0, 0, 0], 46),
  4: lookingFrom(-0.5, 48, 72, [10.5, -21.5, 27.5], 64.5),
  5: lookingFrom(0, 5.3, -29.6, [0, 1.4, 0], 52),
};
const MOVES: Array<[string, Nesting, Pose, Pose]> = ([[1, 2], [2, 3], [3, 4], [4, 5]] as const).map(
  ([f, t]) => [`${f}->${t}`, nestingFor(f, t), RIGS[f], RIGS[t]],
);
// T5's disc, tilted, and turned the way Galaxy.tsx turns it when it appears.
const disc = (spin: number) =>
  new Quaternion().setFromEuler(new Euler(...GALAXY_VIEW_TILT)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), spin));
const START = disc(Math.PI - ARM_IN_GALAXY.angle - 0.2);
const steps = Array.from({ length: 501 }, (_, i) => i / 500);
const screen = (pose: Pose, point: Vector3) => {
  const c = new PerspectiveCamera(pose.fov, 0.45, 0.001, 1e6);
  c.position.copy(pose.position);
  c.quaternion.copy(pose.quaternion);
  c.updateMatrixWorld();
  return point.clone().project(c);
};
const close = (x: Pose, y: Pose) => {
  expect(x.position.distanceTo(y.position)).toBeLessThan(1e-6 * Math.max(1, y.position.length()));
  expect(Math.abs(x.quaternion.dot(y.quaternion))).toBeGreaterThan(1 - 1e-9);
  expect(x.fov).toBeCloseTo(y.fov, 9);
};

describe.each(MOVES)('tier move %s', (_name, nesting, from, to) => {
  const p = place(nesting, from, to, START);

  it('starts as exactly the old view and ends as exactly the new one', () => {
    close(toOld(p, travel(p, from, to, 0, makePose()), makePose()), from);
    close(travel(p, from, to, 1, makePose()), to);
  });

  it('keeps every point of the old scene on its place in the new one, all the way', () => {
    // The heart of it: a star of the old scene and the spot it stands on in the
    // new scene are drawn at the same pixel in every frame.
    const inOld = [new Vector3(0, 0, 0), new Vector3(9, -3, 5), new Vector3(-14, 6, -11)];
    for (const e of steps) {
      const now = travel(p, from, to, e, makePose());
      const old = toOld(p, now, makePose());
      for (const v of inOld) {
        const there = toNew(p, { position: v, quaternion: new Quaternion(), fov: 1 }, makePose()).position;
        const s = screen(old, v), n = screen(now, there);
        expect(Math.hypot(s.x - n.x, s.y - n.y)).toBeLessThan(1e-5);
      }
    }
  });

  it('only ever pulls back, at a steady rate for the eye', () => {
    const home = new Vector3(...nesting.home);
    const d = steps.map((e) => Math.log(travel(p, from, to, e, makePose()).position.distanceTo(home)));
    const moves = d.slice(1).map((x, i) => x - d[i]);
    expect(Math.min(...moves)).toBeGreaterThan(0);
    expect(Math.max(...moves) / Math.min(...moves)).toBeCloseTo(1, 4);
  });

  it('tilts but never swings around', () => {
    let turned = 0, last: Quaternion | null = null;
    for (const e of steps) {
      const { quaternion } = travel(p, from, to, e, makePose());
      if (last) turned += last.angleTo(quaternion);
      last = quaternion.clone();
    }
    expect((turned * 180) / Math.PI).toBeLessThan(75);
  });
});

describe('T1 into T2', () => {
  const nesting = nestingFor(1, 2);

  it('the sun ends the move at the size T2 draws it, and never grows on screen', () => {
    // T1's sun has radius 1. Its size over its distance is how large it looks.
    expect(nesting.scale * STAR_SWELL).toBeCloseTo(SUN_IN_NEIGHBOURHOOD.sunRadius, 12);
    const p = place(nesting, RIGS[1], RIGS[2]);
    const home = new Vector3(...nesting.home);
    const looks = steps.map((e) => nesting.starSwell! ** e / travel(p, RIGS[1], RIGS[2], e, makePose()).position.distanceTo(home));
    for (let i = 1; i < looks.length; i++) expect(looks[i]).toBeLessThan(looks[i - 1]);
  });

  it('the sun never swallows Mercury, and Saturn stays clear of the companion star', () => {
    const MERCURY = 3.4, SATURN = 13.5 + 0.48 * 2.3;
    expect(STAR_SWELL).toBeLessThan(MERCURY - 0.1);
    // Binary Partner stands at (-3, 1.4, 3) in T2, with radius 0.28.
    const companion = new Vector3(-3, 1.4, 3).distanceTo(new Vector3(...nesting.home)) - 0.28;
    expect(SATURN * nesting.scale).toBeLessThan(companion);
  });
});

describe('T4 into T5', () => {
  const nesting = nestingFor(4, 5);

  it('T4 has no arm of its own in the galaxy: it lies on T5\'s, however the disc turns', () => {
    for (const spin of [0, 0.4, 2.6, 5.9]) {
      const body = disc(spin);
      const p = rideBody(place(nesting, RIGS[4], RIGS[5], body), body, nesting.onBody!);
      for (let s = ARM.sOuter; s <= ARM.sInner; s += 7) {
        for (const across of [-0.6, 0, 0.8]) {
          const t4 = toNew(p, { position: new Vector3(...armPoint(s, across)), quaternion: new Quaternion(), fov: 1 }, makePose()).position;
          const r = (ARM.r0 - s * Math.sin(ARM.pitch)) * ARM_IN_GALAXY.scale;
          const g = galaxyArmPoint(r, across, 0);
          expect(t4.distanceTo(new Vector3(g.x, g.y, g.z).applyQuaternion(body))).toBeLessThan(1e-9);
        }
      }
    }
  });

  it('both arms grow out of the ends of the bar', () => {
    const near = mainArmPoint(0, BAR_TIP, 0, 0), far = mainArmPoint(1, BAR_TIP, 0, 0);
    expect(Math.atan2(near.z, near.x)).toBeCloseTo(BAR_ANGLE, 9);
    // Not exactly: the arm strays a little everywhere.
    expect(Math.abs(Math.hypot(near.x, near.z) - BAR_TIP)).toBeLessThan(0.08);
    expect(Math.abs(Math.sin(Math.atan2(far.z, far.x) - BAR_ANGLE))).toBeLessThan(1e-4);
    expect(far.x * near.x + far.z * near.z).toBeLessThan(0);
  });

  it('the camera stays above the disc the whole way, so the galaxy never turns over', () => {
    for (const shape of ['tall', 'wide'] as const) {
      const [from, to] = [4, 5].map((tier) => {
        const { position, target, fov } = TIER_SCENE_PARAMS[tier].cameraSway![shape];
        return lookingFrom(...position, target, fov);
      });
      const p = place(nesting, from, to, START);
      const up = new Vector3(0, 1, 0).applyQuaternion(START);
      for (const e of steps) {
        const { position } = travel(p, from, to, e, makePose());
        expect(position.dot(up) / position.length()).toBeGreaterThan(Math.sin((15 * Math.PI) / 180));
      }
    }
  });
});

describe('moveFrame', () => {
  it('begins as the old scene alone and ends as the new one alone', () => {
    expect(moveFrame(0)).toEqual({ e: 0, newLight: 0, oldLight: 1, nested: 0, sky: 0 });
    expect(moveFrame(1)).toEqual({ e: 1, newLight: 1, oldLight: 0, nested: 1, sky: 1 });
  });

  it('lights the new stars before the old ones go, and lets those go while still shrinking', () => {
    for (const p of steps) {
      const f = moveFrame(p);
      if (f.oldLight < 0.999) expect(f.nested).toBeGreaterThan(0.95);
      if (f.oldLight > 0.01 && f.oldLight < 0.99) expect(f.e).toBeLessThan(0.997);
    }
  });
});
