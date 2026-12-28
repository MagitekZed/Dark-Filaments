// T5: what flows at the pace of scene/components/flow.ts goes on without a jump, and nothing gathers or thins out by it.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { pace, ROUND } from '../../scene/components/flow';
import { haloWayAt } from '../../scene/components/galaxy/haloWays';
import { createParts, type PartsFrame } from '../../scene/components/galaxy/parts';
import { haloStarAt, haloStars, type HaloStar } from '../../scene/components/galaxy/stellarHalo';
import { GALAXY_VIEW_TILT, sceneParamsForTier } from '../../scene/sceneParams';

const STARS = haloStars(), TILT = new THREE.Euler(...GALAXY_VIEW_TILT);
const goes = ({ way: { axis, swing } }: HaloStar) => (axis[3] > 0 ? 'alone' : swing[3] < 0 ? 'stream' : swing[0] === 0 ? 'shell' : 'cloud');
const alone = STARS.filter((s) => goes(s) === 'alone');
/** Moments all over the hour, not evenly apart. */
const MOMENTS = Array.from({ length: 60 }, (_, i) => (i * 61.7) / ROUND);

describe('the stars of the halo', () => {
  it('begin where they were placed, the first by hand', () => {
    for (const [i, place] of [[0, [5.1, 5.3, 1]], [10, [8.3, 3.1, 1]], [18, [0.9, 8.8, 0]]] as const) expect(haloStarAt(STARS[i], 0).applyEuler(TILT).distanceTo(new THREE.Vector3(...place))).toBeLessThan(1e-6);
    for (const s of STARS) expect(haloWayAt(s.way, 0)).toEqual({ angle: 0, far: 1, light: 1 });
  });

  it('are back there after an hour, and none ever jumps while one can see it', () => {
    for (const s of STARS) {
      expect(haloStarAt(s, 1).distanceTo(haloStarAt(s, 0))).toBeLessThan(1e-5);
      for (const flow of MOMENTS) {
        const now = haloWayAt(s.way, flow).light, soon = haloWayAt(s.way, flow + 1 / ROUND).light, went = haloStarAt(s, flow).distanceTo(haloStarAt(s, flow + 1 / ROUND));
        if (Math.min(now, soon) > 0.02 || went < 1) expect(went, goes(s)).toBeLessThan(0.3);
        expect(Math.abs(now - soon)).toBeLessThan(0.25);
      }
    }
  });

  it('are spread as they were at every moment: as far out, and leaning as much', () => {
    const at = (flow: number) => alone.map((s) => haloStarAt(s, flow));
    /** Half of them are nearer than this; and how much farther they reach along x than along y. */
    const looks = (all: THREE.Vector3[]) => {
      const far = all.map((p) => p.length()).sort((a, b) => a - b), sum = (of: (p: THREE.Vector3) => number) => all.reduce((s, p) => s + of(p) / p.lengthSq(), 0) / all.length;
      return { half: far[Math.floor(far.length / 2)], inner: far[Math.floor(far.length * 0.2)], outer: far[Math.floor(far.length * 0.9)], leans: sum((p) => p.x * p.y), flat: sum((p) => p.y * p.y) };
    };
    const first = looks(at(0));
    for (const flow of MOMENTS) {
      const now = looks(at(flow));
      expect(now.half / first.half).toBeGreaterThan(0.75);
      expect(now.half / first.half).toBeLessThan(1.25);
      expect(now.outer / first.outer).toBeGreaterThan(0.75);
      expect(now.outer / first.outer).toBeLessThan(1.25);
      expect(now.inner).toBeGreaterThan(1.5);
      expect(Math.abs(now.leans - first.leans)).toBeLessThan(0.07);
      expect(Math.abs(now.flat - first.flat)).toBeLessThan(0.07);
    }
  });

  it.each([['wide', 16 / 9], ['tall', 412 / 915]])('leave fifteen clear ones of the first level beside the disc in a %s window, whenever one looks', (_, aspect) => {
    const { position, target, fov } = sceneParamsForTier(5).cameraSway![aspect > 1 ? 'wide' : 'tall'], eye = new THREE.PerspectiveCamera(fov, aspect, 0.1, 1000);
    eye.position.set(...position);
    eye.lookAt(...target);
    eye.updateMatrixWorld();
    const clear = STARS.filter((s) => s.level === 1 && s.bright > 0.5);
    for (const flow of MOMENTS) {
      const free = clear.filter((s) => {
        const p = haloStarAt(s, flow).applyEuler(TILT), beside = Math.hypot(p.x / 7.4, p.y / 4.6) > 1 && p.z > -10, seen = p.project(eye);
        return beside && Math.max(Math.abs(seen.x), Math.abs(seen.y)) < 0.95;
      });
      expect(free.length).toBeGreaterThanOrEqual(15);
    }
  });

  it('keep each group where it stands, and none of a shell gets beyond its edge', () => {
    for (let level = 2; level <= 35; level++) {
      const group = STARS.filter((s) => s.level === level && goes(s) !== 'alone'), middle = (flow: number) => group.reduce((sum, s) => sum.add(haloStarAt(s, flow)), new THREE.Vector3()).divideScalar(group.length);
      const first = middle(0);
      for (const flow of MOMENTS) expect(middle(flow).distanceTo(first), `level ${level}`).toBeLessThan(0.3 * first.length());
    }
    for (const s of STARS.filter((one) => goes(one) === 'shell')) {
      const [, out, begins] = s.way.swing, edge = (s.at.length() * (1 + out)) / (1 + out * Math.sin(begins));
      for (const flow of MOMENTS) expect(haloStarAt(s, flow).length()).toBeLessThan(edge + 1e-6);
    }
  });
});

describe('the pace', () => {
  afterEach(() => { pace.t5 = 1; });
  const frame = { dt: 0.1, still: false, look: {}, seconds: 0.1 } as unknown as PartsFrame;
  const parts = createParts(), look = Object.fromEntries(['rotation', 'halo', 'gas', 'fountain', 'satellites', 'bubbles', 'corona', 'bent'].map((k) => [k, { now: 1, settled: 1 }]));
  const step = (still: boolean) => {
    const before = parts.flow.value;
    parts.update({ ...frame, look, still, sceneClock: 0, turn: 0, bufferHeight: 720, pixelRatio: 1, outside: 1, disc: { bar: 0, ring: 0, sgrA: 0, nucleus: 0, globular: 0, sgrB2: 0 } } as unknown as PartsFrame);
    return parts.flow.value - before;
  };

  it('is that of the dev panel, and with less movement all of it stands', () => {
    expect(step(false) * ROUND).toBeCloseTo(0.1, 6);
    pace.t5 = 3;
    expect(step(false) * ROUND).toBeCloseTo(0.3, 6);
    pace.t5 = 0;
    expect(step(false)).toBe(0);
    pace.t5 = 1;
    expect(step(true)).toBe(0);
  });

  it('is carried over into T6: there all is as far round as in T5', () => {
    const there = createParts();
    there.follow(parts);
    expect(there.flow.value).toBe(parts.flow.value);
    there.dispose();
  });

  it('brings every star of the small galaxies back after an hour', () => {
    const small = parts.all.find((p) => p.object.name === 'satellite-galaxies')!, grains = small.object.children.filter((o) => (o as THREE.Points).isPoints) as THREE.Points[];
    expect(grains).toHaveLength(5);
    grains.forEach(({ geometry }, which) => {
      const round = geometry.getAttribute('aRound'), leaving = Array.from({ length: round.count }, (_, i) => round.getW(i)).filter((times, i) => {
        expect(Number.isInteger(times)).toBe(true);
        expect(times).not.toBe(0);
        // It goes round square to its axis, or it would not stay as far out.
        if (times > 0) expect(Math.abs(new THREE.Vector3().fromBufferAttribute(geometry.getAttribute('position'), i).dot(new THREE.Vector3(round.getX(i), round.getY(i), round.getZ(i))))).toBeLessThan(1e-5);
        return times < 0;
      });
      // Only the Sagittarius Dwarf is being pulled apart.
      expect(leaving.length > 0).toBe(which === 0);
    });
  });
});
