// The picture of the trial (src/trial/picture): what gravity has made of it still fits what is told about it, and the dark
// comes from the one gap to the other and no farther.

import { PerspectiveCamera, Vector3, type Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { seeded } from '../../scene/components/seeded';
import { UnderFinger } from '../../scene/feedback/touch';
import { find } from '../../trial/find';
import { Lens } from '../../trial/lens';
import { create, framing, shinesFor } from '../../trial/picture';
import { fallen, FATE, front, shared, tellPath } from '../../trial/picture/path';
import { PLACES, strands } from '../../trial/picture/strands';
import { ALL, CLUMPS, GAPS, isOut, knot, KNOTS, lights, SHAPLEY, TOUCHABLE, US } from '../../trial/picture/web';
import { SHAPLEY as WANTED, WE, type Show } from '../../trial/scene';
import { glassOf, OF_SHAPLEY } from '../../trial/tones';
import { CARDS } from '../../trial/words';

const last = ALL.path.length - 1;

describe('the web', () => {
  it('has fallen to where the camera looks for it', () => {
    expect(SHAPLEY.at.distanceTo(SHAPLEY.at.clone().set(...WANTED))).toBeLessThan(0.8);
    expect(US.at.distanceTo(US.at.clone().set(...WE))).toBeLessThan(2);
    expect(ALL.path[0].distanceTo(SHAPLEY.at)).toBeLessThan(0.5);
    expect(ALL.path[last].distanceTo(US.at)).toBeLessThan(0.5);
  });
  it('has a knot for each of the four clusters one buys, and a finger finds it', () => {
    for (const { name } of CARDS.slice(0, 4)) expect(TOUCHABLE.knots.some((k) => k.name === name)).toBe(true);
    // The shaders tell a knot that goes dark by 128 more.
    expect(KNOTS.length).toBeLessThan(127);
  });
  it('is wound the same way every time, ours of eight strands that lead to Shapley', () => {
    const [a, b] = [strands(), strands()], ours = a.filter(({ thread }) => !thread);
    expect(a.map(({ at }) => at[40].toArray())).toEqual(b.map(({ at }) => at[40].toArray()));
    expect(ours).toHaveLength(8);
    expect(ours.every(({ at, back }) => back && at.length === PLACES && at[0].distanceTo(SHAPLEY.at) < 0.6)).toBe(true);
  });
});

describe('the lights', () => {
  /** All numbers of all that is drawn. */
  async function all(): Promise<Buffer[]> {
    const { root } = await create(), found = new Map<string, Buffer>();
    root.traverse((it) => {
      for (const [name, { array }] of Object.entries((it as Mesh).geometry?.attributes ?? {})) found.set(`${it.id}${name}`, Buffer.from(array.buffer));
    });
    return [...found.values()];
  }
  it('are the same ones every time', async () => {
    const [a, b] = [await all(), await all()];
    expect(a.length).toBeGreaterThan(10);
    expect(a.map((list, i) => list.equals(b[i]))).toEqual(a.map(() => true));
  });
  it('most of all fall into Shapley', async () => {
    const { inKnots } = await lights(seeded(5), () => Promise.resolve()), shapley = inKnots[KNOTS.indexOf(SHAPLEY)];
    expect(shapley).toBe(Math.max(...inKnots));
    expect(shapley).toBeGreaterThan(2000);
  });
});

describe('a purchase', () => {
  it('draws its own knot together, and leaves those that come later', () => {
    CARDS.slice(0, 4).forEach(({ name }, i) => {
      expect(fallen(knot(name).at, i)).toBeLessThan(0.25);
      expect(fallen(knot(name).at, i + 1)).toBeGreaterThan(0.8);
    });
  });
  it('is the last one that empties the void beside us', () => {
    const beside = new Vector3(-2.6, 5.5, 0);
    expect(fallen(beside, 5)).toBeLessThan(0.4);
    expect(fallen(beside, 6)).toBe(1);
  });
  it('makes nothing fly if there is to be less movement', () => {
    const show = (less: boolean): Show => ({ dt: 0, time: 9, pull: 2.5, streams: 1, warning: 0, snap: -1, shapley: 1, dark: 0, mist: 1, thread: 1, less, taps: [], eye: new PerspectiveCamera(), width: 1, height: 1 });
    tellPath(show(true));
    expect([shared.uStreams.value, shared.uTime.value, shared.uSwarm.value, shared.uStill.value]).toEqual([0, 0, 0, 1]);
    tellPath(show(false));
    expect([shared.uStreams.value, shared.uTime.value, shared.uSwarm.value, shared.uStill.value]).toEqual([1, 9, 1, 0]);
  });
});

describe('a finger', () => {
  const eye = new PerspectiveCamera(framing.tall.fov, 412 / 915, 0.1, 2000);
  eye.position.set(...framing.tall.position);
  eye.updateMatrixWorld();
  const at = (place: Vector3) => {
    const { sx, sy } = new UnderFinger<never>(eye, 412, 915, 0, 0, true).see(place);
    return new UnderFinger<never>(eye, 412, 915, sx, sy, true);
  };
  const touch = (place: Vector3, show: { pull: number; shapley: number; dark: number }) => find(TOUCHABLE, at(place), (name) => name === SHAPLEY.name && !show.shapley, shinesFor(show));
  const FULL = { pull: 6, shapley: 1, dark: 0 }, SNAPPED = { pull: 6, shapley: 0, dark: 1 };
  it('finds the great knot, and it has a tone of its own', () => {
    const touched = touch(SHAPLEY.at, FULL);
    expect(touched).toMatchObject({ what: 'knot', name: SHAPLEY.name });
    expect(glassOf(touched, 0)).toBe(OF_SHAPLEY);
    const others = [...TOUCHABLE.knots.map(({ name }) => ({ what: 'knot' as const, name })), ...TOUCHABLE.threads.map(({ name }) => ({ what: 'thread' as const, name }))];
    for (const one of others) if (one.name !== SHAPLEY.name) expect(glassOf(one, 0)).not.toBe(OF_SHAPLEY);
  });
  it('finds only mist and us before anything is bought', () => {
    for (const place of [SHAPLEY.at, ALL.path[30], knot('Coma Cluster').at]) expect(touch(place, { ...FULL, pull: 0 }).what).toBe('void');
    expect(touch(US.at, { ...FULL, pull: 0 }).name).toBe(US.name);
    expect(touch(ALL.path[30], FULL).what).toBe('thread');
  });
  it('finds nothing around Shapley once it has gone, and all that is still there', () => {
    const shines = shinesFor(SNAPPED), near = (p: Vector3) => Math.hypot(p.x - SHAPLEY.at.x, p.y - SHAPLEY.at.y, 0.4 * (p.z - SHAPLEY.at.z)) < 5;
    for (const { name, path } of TOUCHABLE.threads.slice(2)) for (const p of path) if (near(p)) expect(shines(name, p)).toBe(false);
    expect(touch(SHAPLEY.at, SNAPPED)).toMatchObject({ what: 'knot', dark: true });
    for (const name of ['Coma Cluster', 'Perseus Cluster', 'Centaurus Cluster']) expect(touch(knot(name).at, SNAPPED).name).toBe(name);
  });
});

it('a very wide window sees no more to its sides than one of 16 to 9', () => {
  const across = (width: number, height: number) => {
    const eye = new Lens(36, width / height, 0.1, 2000);
    eye.step(1, width, height, 0, framing.down, true);
    eye.updateProjectionMatrix();
    return 1 / eye.projectionMatrix.elements[0];
  };
  expect(across(915, 412)).toBeCloseTo(across(1920, 1080), 5);
  expect(across(1280, 800)).toBeLessThan(across(1920, 1080));
});

describe('the dark', () => {
  it('begins to take the thread as it sets out, not later', () => {
    // Where on the screen the first light is, whatever the code calls it.
    const first = Math.round(0.33 * last);
    expect(isOut(first, 0, front(0.001))).toBe(false);
    expect(isOut(first, 0, front(0.08))).toBe(true);
  });
  it('waits and runs, but never goes back', () => {
    const steps = Array.from({ length: 200 }, (_, i) => front((i + 1) / 200) - front(i / 200)).slice(1);
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...steps)).toBeGreaterThan(4 * Math.min(...steps));
  });
  it('takes the thread from Shapley to the gap before the next knot, and nothing before it has begun', () => {
    const out = (shapley: number, dark: number) => ALL.path.map((_, i) => isOut(i, shapley, front(dark)));
    expect(out(1, 0).some(Boolean)).toBe(false);
    // With Shapley the stump that hangs on it.
    expect(out(0, 0).filter(Boolean)).toHaveLength(Math.ceil(GAPS.upper.at * last));
    out(0, 1).forEach((is, i) => expect(is).toBe(i / last < GAPS.lower.at));
  });
  it('leaves Centaurus to us, on the screen as well', () => {
    expect(FATE).toContain(`LOWER = ${GAPS.lower.at.toFixed(4)}`);
    expect(CLUMPS[1]).toBeGreaterThan(GAPS.lower.at + GAPS.lower.half + 0.02);
  });
});
