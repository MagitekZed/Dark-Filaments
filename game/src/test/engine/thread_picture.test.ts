// The picture of the trial (src/trial/picture): what gravity has made of it still fits what is told about it, and the dark
// comes from the one gap to the other and no farther.

import { MathUtils, PerspectiveCamera, Vector3, type Mesh, type ShaderMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import { seeded } from '../../scene/components/seeded';
import { UnderFinger } from '../../scene/feedback/touch';
import { Hands } from '../../trial/hands';
import { Lens } from '../../trial/lens';
import { create, framing, shinesFor } from '../../trial/picture';
import { fallen, FATE, front, hanging, isOut, leaving, PATH, shared, tellPath } from '../../trial/picture/path';
import { PLACES, strands } from '../../trial/picture/strands';
import { ALL, CLUMPS, GAPS, knot, KNOTS, lights, SHAPLEY, TOUCHABLE, US } from '../../trial/picture/web';
import { SHAPLEY as WANTED, WE, type Show } from '../../trial/scene';
import { glassOf, OF_SHAPLEY } from '../../trial/tones';
import { CARDS } from '../../trial/words';

const last = ALL.path.length - 1;
const SHOW: Show = { dt: 0, time: 9, pull: 6, streams: 0, warning: 1, snap: 1, shapley: 1, dark: 0, mist: 1, thread: 1, less: false, taps: [], eye: new PerspectiveCamera(), width: 412, height: 915 };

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
    const show = { ...SHOW, pull: 2.5, streams: 1 };
    tellPath({ ...show, less: true });
    expect([shared.uStreams.value, shared.uTime.value, shared.uSwarm.value, shared.uStill.value]).toEqual([0, 0, 0, 1]);
    tellPath(show);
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
  const picture = create(), touch = async (place: Vector3, show: Partial<Show> = {}) => (await picture).touch(at(place), { ...SHOW, ...show });
  const SNAPPED = { shapley: 0, dark: 1 };
  it('finds the great knot, and it has a tone of its own', async () => {
    const touched = await touch(SHAPLEY.at);
    expect(touched).toMatchObject({ what: 'knot', name: SHAPLEY.name });
    expect(glassOf(touched, 0)).toBe(OF_SHAPLEY);
    const others = [...TOUCHABLE.knots.map(({ name }) => ({ what: 'knot' as const, name })), ...TOUCHABLE.threads.map(({ name }) => ({ what: 'thread' as const, name }))];
    for (const one of others) if (one.name !== SHAPLEY.name) expect(glassOf(one, 0)).not.toBe(OF_SHAPLEY);
  });
  it('finds only mist and us before anything is bought', async () => {
    for (const place of [SHAPLEY.at, ALL.path[30], knot('Coma Cluster').at]) expect((await touch(place, { pull: 0 })).what).toBe('void');
    expect((await touch(US.at, { pull: 0 })).name).toBe(US.name);
    expect((await touch(ALL.path[30])).what).toBe('thread');
  });
  it('finds nothing around Shapley once it has gone, and all that is still there', async () => {
    const shines = shinesFor({ ...SHOW, ...SNAPPED }), near = (p: Vector3) => Math.hypot(p.x - SHAPLEY.at.x, p.y - SHAPLEY.at.y, 0.4 * (p.z - SHAPLEY.at.z)) < 5;
    for (const { name, path } of TOUCHABLE.threads.slice(2)) for (const p of path) if (near(p)) expect(shines(name, p)).toBe(false);
    expect(await touch(SHAPLEY.at, SNAPPED)).toMatchObject({ what: 'knot', dark: true });
    for (const name of ['Coma Cluster', 'Perseus Cluster', 'Centaurus Cluster']) expect((await touch(knot(name).at, SNAPPED)).name).toBe(name);
  });
  it('finds what still shines of the thread beside the heart that has gone, and then that this has gone, too', async () => {
    const beside = ALL.path[7];
    expect(await touch(beside)).toMatchObject({ what: 'knot', dark: false });
    expect(await touch(beside, { shapley: 0.32 })).toMatchObject({ what: 'thread', dark: false });
    expect((await touch(beside, { shapley: 0 })).dark).toBe(true);
  });
  it('sends nothing any more that would arrive at Shapley once it has begun to go', async () => {
    /** How near to Shapley each mote of a tap there comes down. */
    const land = async (place: Vector3, shapley: number) => {
      const hands = new Hands(), { aLand, aTime } = hands.drawn.mesh.geometry.attributes;
      hands.touch(await touch(place, { shapley }), at(place), true, { ...SHOW, eye });
      return Array.from({ length: aTime.count }, (_, i) => i).filter((i) => aTime.getX(i) > 0).map((i) => new Vector3().fromBufferAttribute(aLand, i).distanceTo(SHAPLEY.at));
    };
    const below = ALL.path[Math.round(0.28 * last)];
    for (const place of [SHAPLEY.at, below]) {
      const all = await land(place, 1);
      expect(all.length).toBeGreaterThan(3);
      expect(Math.max(...all)).toBeLessThan(1);
    }
    // From what goes with it nothing sets out.
    for (const [place, left] of [[SHAPLEY.at, 0.5], [ALL.path[7], 0.32], [ALL.path[13], 0.32]] as const) expect(await land(place, left)).toEqual([]);
    const some = await land(below, 0.98);
    expect(some.length).toBeGreaterThan(3);
    expect(Math.min(...some)).toBeGreaterThan(SHAPLEY.reach);
    // What leads elsewhere arrives as ever.
    for (const place of [US.at, knot('Coma Cluster').at, ALL.path[Math.round(0.6 * last)]]) expect((await touch(place, { shapley: 0 })).lost).toBe(false);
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

/** leaving() and leftOf() as the graphics card has them: their own text, read as numbers. `gas`: as the gas has it. */
function onTheCard(shapley: number, gas = false) {
  tellPath({ ...SHOW, shapley });
  const { clamp, smoothstep, lerp } = MathUtils, text = FATE.replace(/\/\/.*/g, '').replace(/#ifdef GAS([^#]*)#endif/g, gas ? '$1' : '').replace('(at - uKnots[0].xyz) * vec3(', 'offBy(at - uKnots[0].xyz, '.replace('at - ', 'at, '));
  const knows = {
    clamp, exp: Math.exp, pow: Math.pow, mix: lerp, UPPER: GAPS.upper.at, uShapley: shared.uShapley.value, uKnots: shared.uKnots.value.map(({ x, y, z }) => ({ xyz: new Vector3(x, y, z) })),
    smoothstep: (from: number, to: number, x: number) => smoothstep(x, from, to), step: (from: number, x: number) => +(x >= from), fract: (x: number) => x - Math.floor(x),
    vec3: (x: number, y: number, z: number) => new Vector3(x, y, z), dot: (a: Vector3, b: Vector3) => a.dot(b), length: (a: Vector3) => a.length(),
    offBy: (a: Vector3, b: Vector3, ...by: [number, number, number]) => a.clone().sub(b).multiply(new Vector3(...by)),
  };
  const read = (name: string) => {
    const [, takes, does] = new RegExp(`(?:float|vec3) ${name}\\((.*?)\\) {([^}]*)}`).exec(text)!;
    return `const ${name} = (${takes.replace(/\w+ (\w+)/g, '$1')}) => {${does.replace(/(?:float|vec3) (?=\w+ = )/g, 'let ')}};`;
  };
  return new Function(...Object.keys(knows), `${['soft', 'besideShapley', 'leaving', 'leftOf'].map(read).join('\n')} return { leaving, leftOf };`)(...Object.values(knows)) as {
    leaving(at: Vector3, s: number, of: number, chance: number, large: number): number; leftOf(leaves: number): number;
  };
}

describe('Shapley', () => {
  /** The crowd, from beyond it to the thread, and what the upper gap leaves hanging on it. */
  const beyond = SHAPLEY.at.clone().add(new Vector3(1, 1.8, 0)), stump = ALL.path.slice(0, Math.ceil((GAPS.upper.at - GAPS.upper.half) * last));
  const crowd = [beyond, SHAPLEY.at, ...stump], chances = [0, 0.25, 0.5, 0.75, 1];
  const parts = (shapley: number) => crowd.flatMap((at) => chances.map((chance) => leaving(at, shapley, chance)));
  it('is all there until it goes, and then nothing is left of it', () => {
    expect(new Set(parts(1))).toEqual(new Set([0]));
    expect(new Set(parts(0))).toEqual(new Set([1]));
  });
  it('goes light by light, and none comes back', () => {
    // Half way through, some have gone, some have not begun, and few are just going.
    const half = parts(0.5);
    for (const all of [0, 1]) expect(half.filter((part) => part === all).length).toBeGreaterThan(0.15 * half.length);
    for (let left = 1, was = parts(1); left > 0; left -= 0.05) {
      const now = parts(left - 0.05);
      now.forEach((part, i) => expect(part).toBeGreaterThanOrEqual(was[i]));
      was = now;
    }
  });
  it('goes the way the dark then goes on: first what lies beyond, last what hangs there of our thread', () => {
    const gone = (at: Vector3) => Array.from({ length: 101 }, (_, i) => 1 - i / 100).find((left) => leaving(at, left) > 0.5)!;
    expect(gone(beyond)).toBeGreaterThan(gone(SHAPLEY.at) + 0.1);
    expect(gone(SHAPLEY.at)).toBeGreaterThan(gone(stump.at(-1)!) + 0.1);
  });
  it('goes on the screen as it does for a finger', () => {
    for (const left of [1, 0.9, 0.7, 0.5, 0.3, 0.1, 0]) {
      const card = onTheCard(left);
      crowd.forEach((at, i) => chances.forEach((chance) => expect(card.leaving(at, Math.max(0, i - 2) / last, 1, chance, 0)).toBeCloseTo(leaving(at, left, chance), 2)));
    }
  });
  it('leaves nothing on the screen in the end, and never gets brighter on the way', () => {
    const { leftOf } = onTheCard(0), light = Array.from({ length: 21 }, (_, i) => leftOf(i / 20));
    expect([light[0], light[20]]).toEqual([1, 0]);
    light.slice(1).forEach((now, i) => expect(now).toBeLessThan(light[i]));
    for (const gas of [false, true]) for (const large of [0, 1]) for (const chance of chances) {
      const { leaving } = onTheCard(0, gas);
      crowd.forEach((at, i) => expect(leaving(at, Math.max(0, i - 2) / last, 1, chance, large)).toBe(1));
      // The thread behind the gap waits for the dark.
      ALL.path.forEach((at, i) => { if (i / last > GAPS.upper.at) expect(leaving(at, i / last, 1, chance, large)).toBe(0); });
    }
  });
  it('takes with it all that is drawn there', async () => {
    const { root } = await create(), drawn: string[] = [PATH];
    root.traverse((it) => { if (((it as Mesh).material as ShaderMaterial | undefined)?.vertexShader.includes('ours(')) drawn.push(((it as Mesh).material as ShaderMaterial).vertexShader); });
    // Galaxies, lines and runners; the gas has its points elsewhere, but is made from the same PATH.
    expect(drawn).toHaveLength(4);
    for (const shader of drawn) expect(shader).toContain('light *= leftOf(leaves);');
  });
  it('is found by a finger as long as it shines', () => {
    const still = { pull: 6, shapley: 0.9, dark: 0 }, near = SHAPLEY.at.clone().add(new Vector3(1.5, 0, 0));
    expect(shinesFor(still)('thread 1', near)).toBe(true);
    expect(shinesFor({ ...still, shapley: 0 })('thread 1', near)).toBe(false);
    expect(hanging(near, 0.9, front(0))).toBe(1);
  });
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
