// The picture of the trial (src/trial/picture): what gravity has made of it still fits what is told about it, the dark comes from the
// one gap to the other and no farther, what is farther than Shapley goes before it, Shapley draws away, a hand takes only what it may of
// the mist, and the groups run where they should.

import { MathUtils, PerspectiveCamera, Vector3, type Mesh, type ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { seeded } from '../../scene/components/seeded';
import { UnderFinger } from '../../scene/feedback/touch';
import { FLASH, handOf } from '../../scene/feedback/handful';
import { Hands, reachOf, Resting } from '../../trial/hands';
import { Lens, upFor } from '../../trial/lens';
import { create, framing, shinesFor } from '../../trial/picture';
import { createGroups, lastWay, wayOf, ways } from '../../trial/picture/groups';
import { Mist, MOST, MOST_AT_FIRST, mostOf, softly, taken } from '../../trial/picture/mist';
import { beyond, drawnAway, edge, fallen, FATE, front, hanging, isOut, leaving, outOfReach, PATH, shared, tellPath } from '../../trial/picture/path';
import { PLACES, strands } from '../../trial/picture/strands';
import { ALL, CLUMPS, GAPS, knot, KNOTS, lights, OURS, SHAPLEY, TOUCHABLE, US, WOUND } from '../../trial/picture/web';
import { SHAPLEY as WANTED, WE, type Show } from '../../trial/scene';
import { LAST, momentOf, RECOMMENDED, shapleyOf, type Group } from '../../trial/story';
import { glassOf, OF_GROUPS, OF_SHAPLEY } from '../../trial/tones';
import { CARDS } from '../../trial/words';

// They work through all the lights or many whole evenings, and a busy or slow computer needs its time for that.
vi.setConfig({ testTimeout: 30_000 });

const last = ALL.path.length - 1;
const SHOW: Show = { dt: 0, time: 9, pull: 6, streams: 0, warning: 1, snap: 1, shapley: 1, dark: 0, far: 0, away: 0, mist: 1, thread: 1, tap: 0, group: null, ember: 0, less: false, taps: [], eye: new PerspectiveCamera(), width: 412, height: 915 };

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
  const SNAPPED = { shapley: 0, dark: 1, far: 1 };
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
  it('finds Shapley where it has drawn away to, and its motes go there', async () => {
    const there = drawnAway(SHAPLEY.at, 0.5), touched = await touch(there, { far: 1, away: 0.5 });
    expect(touched).toMatchObject({ what: 'knot', name: SHAPLEY.name, dark: false, lost: false });
    expect(touched.at).toEqual(there);
    expect(there.distanceTo(SHAPLEY.at)).toBeGreaterThan(5);
    const along = await touch(ALL.path[Math.round(0.35 * last)], { far: 1, away: 0.5 });
    expect(along.way.at(-1)!.distanceTo(there)).toBeLessThan(0.5);
  });
  it('throws motes of its own size and its own way, whatever those of T5 and T6 are', async () => {
    const hands = new Hands(), { aFrom, aLook, aThrown, aTime } = hands.drawn.mesh.geometry.attributes, finger = at(US.at);
    hands.touch(await touch(US.at), finger, true, { ...SHOW, eye });
    const all = Array.from({ length: aTime.count }, (_, i) => i).filter((i) => aTime.getX(i) > 0), hand = handOf(true, 412, 915) / finger.see(US.at).unit;
    expect(all).toHaveLength(8);
    for (const i of all) {
      expect(aLook.getW(i) / hand).toBeGreaterThan(0.045 - 1e-4);
      expect(aLook.getW(i) / hand).toBeLessThan(0.085 + 1e-4);
      expect(new Vector3().fromBufferAttribute(aThrown, i).length() / hand).toBeCloseTo(0.45, 2);
    }
    expect(new Vector3().fromBufferAttribute(aFrom, all[0]).distanceTo(US.at) / hand).toBeLessThan(1.35);
  });
  it('sends nothing any more that would arrive at what is just going out of reach, or finds only the void there', async () => {
    let some = 0;
    for (const far of [0.4, 0.5, 0.6, 0.65, 0.7, 0.8]) for (const { path } of TOUCHABLE.threads.slice(2)) for (const p of path) if (Math.abs(p.x) < 7 && Math.abs(p.y) < 14) {
      const touched = await touch(p, { far });
      if (touched.what !== 'void' && !OURS.includes(touched.name)) expect(outOfReach(touched.at, edge(far))).toBeLessThan(0.51);
      const goal = touched.way.at(-1);
      if (touched.what !== 'thread' || outOfReach(goal!, edge(far)) === 0) continue;
      expect(touched.lost).toBe(true);
      some++;
    }
    expect(some).toBeGreaterThan(5);
    // Not our own thread: Shapley is still there.
    expect((await touch(ALL.path[Math.round(0.35 * last)], { far: 1 })).lost).toBe(false);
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

describe('a hand in the mist', () => {
  const eye = new PerspectiveCamera(framing.tall.fov, 412 / 915, 0.1, 2000);
  eye.position.set(...framing.tall.position);
  eye.updateMatrixWorld();
  const REACH = reachOf(true, 412, 915), show: Show = { ...SHOW, pull: 1, streams: 1, time: 0, tap: 0.2, eye }, web = lights(seeded(5), () => Promise.resolve());
  const under = (x: number, y: number) => new UnderFinger<never>(eye, 412, 915, x, y, true);
  /** So many taps at a place, `every` so many seconds, and what they have taken of each light, 0 to 1. */
  async function thinned(finger: UnderFinger<never>, many: number, how: Partial<Show> = {}, every = 1): Promise<{ has: number[]; left: number; mist: Mist }> {
    const all = await web, mist = new Mist(all), now = { ...show, ...how };
    await mist.learn(() => Promise.resolve());
    let left = 1;
    for (let i = 0; i < many; i++) {
      left = mist.tap(finger, REACH, now);
      mist.step(every, now, true);
    }
    return { has: Array.from(mist.texture.image.data as Uint8Array).slice(0, all.many).map((n) => n / 255), left, mist };
  }
  it('takes most with the first tap and then ever less, never more than three quarters, and less than that before the first purchase', () => {
    const after = (taps: number, most = MOST) => { let had = 0; for (let i = 0; i < taps; i++) had = taken(had, 0.2, most); return Math.round(100 * (1 - had)); };
    expect([1, 2, 3, 5, 10, 20, 50].map((taps) => after(taps))).toEqual([80, 69, 62, 54, 43, 36, 30]);
    expect(after(100000)).toBe(25);
    expect([1, 5, 50, 100000].map((taps) => after(taps, mostOf(0)))).toEqual([80, 62, 48, 45]);
    expect([0, 0.5, 1, 6].map(mostOf)).toEqual([MOST_AT_FIRST, (MOST + MOST_AT_FIRST) / 2, MOST, MOST]);
    // However strong a tap is, and however weak.
    for (const share of [0.01, 0.4, 1]) for (const had of [0, 0.3, 0.54, 0.75]) {
      expect(taken(had, share)).toBeGreaterThanOrEqual(had);
      expect(taken(had, share)).toBeLessThanOrEqual(MOST);
    }
  });
  it('takes less and less toward its edge, without a step', () => {
    const across = Array.from({ length: 101 }, (_, i) => softly(i / 100));
    expect([across[0], across[100], softly(2)]).toEqual([1, 0, 0]);
    across.slice(1).forEach((now, i) => {
      expect(now).toBeLessThanOrEqual(across[i]);
      expect(across[i] - now).toBeLessThan(0.02);
    });
  });
  it('takes the same for everybody, and gives way unevenly', async () => {
    const [a, b] = [await thinned(under(140, 400), 3), await thinned(under(140, 400), 3)];
    expect(a.has.some(Boolean)).toBe(true);
    expect(a.has.filter((h, i) => h !== b.has[i])).toEqual([]);
  });
  it('takes it where the finger is and not elsewhere, softly toward the edge, and never more than it may', async () => {
    const { has, left } = await thinned(under(140, 400), 200, { pull: 0 }), { places } = await web, at = new Vector3(), finger = under(140, 400);
    const away = (i: number) => finger.see(at.fromArray(places, 16 * i).multiplyScalar(92 / 65535).addScalar(-46)).away;
    expect(REACH).toBeCloseTo(78, 0);
    expect(Math.max(...has.slice(0, 60000), 0)).toBeGreaterThan(MOST_AT_FIRST - 0.03);
    expect(has.filter((h) => h > MOST_AT_FIRST + 0.002)).toEqual([]);
    has.forEach((h, i) => { if (h > 0 && away(i) > 2.6 * REACH) throw new Error(`light ${i} is ${away(i)} points away`); });
    // At the edge there is always a little.
    expect(left).toBeLessThan(0.15);
    expect((await thinned(under(140, 400), 1)).left).toBeGreaterThan(0.6);
    // One tap is seen already, and stays.
    const once = await thinned(under(140, 400), 1);
    expect(Math.max(...once.has.slice(0, 60000), 0)).toBeCloseTo(0.2, 2);
    once.mist.step(60, show);
    expect(Math.max(...(once.mist.texture.image.data as Uint8Array).slice(0, 60000)) / 255).toBeCloseTo(0.2, 2);
  });
  it('takes no more by quick taps than by one a second', async () => {
    const most = ({ has }: { has: number[] }) => has.reduce((a, b) => Math.max(a, b), 0), slow = most(await thinned(under(140, 400), 4)), quick = most(await thinned(under(140, 400), 31, {}, 0.1));
    expect(quick).toBeLessThanOrEqual(slow + 0.01);
    expect(quick).toBeGreaterThan(0.6 * slow);
  });
  it('lets no knot come before its purchase, however often its place is tapped', async () => {
    for (const [i, name] of ['Shapley Supercluster', 'Coma Cluster', 'Perseus Cluster', 'Centaurus Cluster'].entries()) expect(shinesFor({ pull: i, shapley: 1, dark: 0, far: 0 })(name, knot(name).at)).toBe(false);
    // On the screen what belongs to a knot stays where it is under a hand, and a crowd draws together, shines and gets dense only by what
    // was bought.
    for (const by of ['* (1.0 - aMore.w) * hand', 'inKnot = smoothstep(0.45, 1.0, t0)', 'dense = denseAt(t0)', 'of = aWhat.y * smoothstep(0.35, 0.8, t0)']) expect(PATH).toContain(by);
  });
  it('makes no difference any more once all is bought', async () => {
    const { has } = await thinned(under(140, 400), 5, { pull: 6 });
    expect(has.some(Boolean)).toBe(false);
    // With less movement what is taken only pales.
    expect(PATH).toContain('fell = uStill > 0.5 ? bought : bought +');
    // And of what was taken before nothing is left to see: it counts only for the part of the way that is still to come.
    expect(PATH.match(/uHand/g)).toHaveLength(2);
    expect(PATH).toMatch(/hand = texelFetch\(uHand, .*\)\.r \* \(1\.0 - bought\);/);
    expect(fallen(new Vector3(-2.6, 5.5, 0), 6)).toBe(1);
  });
  it('is mended when all of it begins again', async () => {
    const { mist } = await thinned(under(140, 400), 5);
    mist.mend();
    mist.step(1, show);
    expect((mist.texture.image.data as Uint8Array).some(Boolean)).toBe(false);
  });

  const picture = create();
  /** The motes of a tap into a void. */
  async function motes(how: Partial<Show>, mist?: number, [x, y] = [140, 420]) {
    const hands = new Hands(), now = { ...show, ...how }, finger = under(x, y), touched = (await picture).touch(finger, now), { aLand, aTime, aThrown, aAge } = hands.drawn.mesh.geometry.attributes;
    hands.touch(touched, finger, true, now, mist);
    const sent = Array.from({ length: aTime.count }, (_, i) => i).filter((i) => aTime.getX(i) > 0);
    return { touched, sent: sent.map((i) => ({
      land: finger.see(new Vector3().fromBufferAttribute(aLand, i)), turn: Math.atan2(aThrown.getY(i), aThrown.getX(i)), far: Math.hypot(aThrown.getX(i), aThrown.getY(i)), seconds: aTime.getX(i) + FLASH - aAge.getX(i), flash: aTime.getZ(i),
    })) };
  }
  it('sends it out of the void to all sides, to what is nearest there, within three seconds', async () => {
    for (const pull of [0, 2, 4]) {
      const { touched, sent } = await motes({ pull }, 1);
      expect(touched.what).toBe('void');
      expect(sent.length).toBeGreaterThan(5);
      expect(new Set(sent.map(({ turn }) => Math.floor((turn / (2 * Math.PI) + 1) * 8) % 8)).size).toBe(sent.length);
      for (const { land, seconds } of sent) {
        expect(land.away).toBeGreaterThan(40);
        expect(land.away).toBeLessThan(290);
        expect(seconds).toBeLessThan(3.1);
      }
      // Nothing glimmers where nothing shines yet.
      if (!pull) expect(sent.every(({ flash }) => flash === 0)).toBe(true);
    }
    // Where nothing is seen yet they have a way to go, or they would go out where they were thrown to: 125 points, but by chance
    // each comes down up to 24 beside its place.
    for (const x of [100, 200, 300]) for (const y of [250, 400, 550]) for (const { land } of (await motes({ pull: 0 }, 1, [x, y])).sent) expect(land.away).toBeGreaterThan(100);
    expect((await motes({ pull: 4 }, 1)).sent.some(({ flash }) => flash > 0)).toBe(true);
  });
  it('throws each of them as far as it likes, so that they do not stand around the finger in a ring', async () => {
    // In one tap of about 1,600 all of them happen to go nearly as far.
    let rings = 0;
    for (let i = 0; i < 8; i++) {
      const far = (await motes({ pull: 0 }, 1)).sent.map((one) => one.far);
      if (Math.max(...far) / Math.min(...far) <= 1.3) rings++;
    }
    expect(rings).toBeLessThan(3);
  });
  it('sends fewer the less there is, but always one, and none with less movement', async () => {
    expect((await motes({}, 0.4)).sent.length).toBeLessThan((await motes({}, 1)).sent.length);
    expect((await motes({}, 0)).sent).toHaveLength(1);
    expect((await motes({ less: true }, 1)).sent).toEqual([]);
  });
  it('does as before if the panel lets a tap take nothing', async () => {
    const { touched, sent } = await motes({ pull: 4, tap: 0 }, undefined, [140, 330]);
    expect(touched.goals).toBeUndefined();
    expect(touched.way).toHaveLength(1);
    const goal = under(140, 330).see(touched.way[0]);
    for (const { land } of sent) expect(Math.hypot(land.sx - goal.sx, land.sy - goal.sy)).toBeLessThan(15);
  });
});

describe('the light under a finger that rests', () => {
  const here = new Vector3(1, 2, 3), there = new Vector3(7, 8, 9), step = (light: Resting, at: Vector3 | null, who: number, seconds: number) => { for (let t = 0; t < seconds; t += 1 / 60) light.rest(at, who, 1 / 60); return light.light(); };
  it('comes up, goes with the finger, and goes out', () => {
    const light = new Resting();
    expect(step(light, here, 1, 1)).toBeGreaterThan(0.95);
    step(light, there, 1, 0.02);
    expect(light.at[0]).toMatchObject({ x: 7, y: 8, z: 9 });
    expect(step(light, null, 1, 1.5)).toBeLessThan(0.01);
  });
  it('does not jump to another finger: it goes out under the one before it comes up under the other', () => {
    const light = new Resting();
    step(light, here, 1, 1);
    for (let t = 0; t < 3; t += 1 / 60) {
      const { x } = light.at[0], was = light.light();
      light.rest(there, 2, 1 / 60);
      if (light.at[0].x !== x) expect(was).toBeLessThan(0.05);
      expect(Math.abs(light.light() - was)).toBeLessThan(0.1);
    }
    expect(light.at[0].x).toBe(7);
    expect(light.light()).toBeGreaterThan(0.95);
  });
  it('is warm on a thing and cold in a void, and knows when the dark has gone by', async () => {
    const eye = new PerspectiveCamera(framing.tall.fov, 412 / 915, 0.1, 2000);
    eye.position.set(...framing.tall.position);
    eye.updateMatrixWorld();
    const picture = await create(), on = (p: Vector3, how: Partial<Show>) => {
      const { sx, sy } = new UnderFinger<never>(eye, 412, 915, 0, 0, true).see(p);
      return picture.restsOn(new UnderFinger<never>(eye, 412, 915, sx, sy, true), { ...SHOW, eye, shapley: 0, ...how });
    };
    const thread = ALL.path[Math.round(0.45 * last)];
    expect(on(thread, { dark: 0 })).toEqual({ thing: true, dark: false });
    expect(on(thread, { dark: 1 })).toEqual({ thing: true, dark: true });
    expect(on(new Vector3(-2.6, 5.5, 0), { dark: 0.5 })).toEqual({ thing: false, dark: false });
    expect(on(SHAPLEY.at, { dark: 0.5 }).thing).toBe(false);
  });
});

describe('a group', () => {
  const group = (n: number, bought: number, way = 0.4): Group => ({ n, bought, way, age: 9, caught: false, hurries: null, lit: -1, glow: 0 }), some = [1, 2, 3, 4, 5, 6].flatMap((bought) => Array.from({ length: 12 }, (_, n) => ({ n, bought })));
  const groups = createGroups();
  it('goes the same way for everybody, into a knot that has been bought, and never into us', () => {
    const names = CARDS.map(({ name }) => name);
    for (const { n, bought } of some) {
      const way = wayOf({ n, bought });
      expect(wayOf({ n, bought })).toBe(way);
      expect(names.indexOf(way.into.name)).toBeGreaterThanOrEqual(0);
      expect(names.indexOf(way.into.name)).toBeLessThan(bought);
      expect(way.into).not.toBe(US);
      expect(way.curve.getPointAt(1).distanceTo(way.into.at)).toBeLessThan(0.8);
      // Matter falls in there: the knot shines.
      expect(fallen(way.into.at, bought)).toBeGreaterThan(0.8);
    }
    expect(new Set(some.map((one) => wayOf(one))).size).toBe(ways.length);
  });
  it('looks the same for everybody', () => {
    const drawn = (n: number) => { const g = createGroups(); g.update({ ...SHOW, group: group(n, 3) }); return ['position', 'aLook', 'aTint'].map((name) => Array.from(g.points.geometry.getAttribute(name).array)); };
    expect(drawn(4)).toEqual(drawn(4));
    expect(drawn(4)).not.toEqual(drawn(5));
  });
  it('comes out of the void: it stands free of its thread for more than half of its time', () => {
    for (const { curve, length } of [...ways, lastWay]) for (const u of [0, 0.15, 0.3]) {
      const at = curve.getPointAt(u), beside = Math.min(...TOUCHABLE.threads.flatMap(({ path }) => path.map((p) => Math.hypot(p.x - at.x, p.y - at.y))));
      expect(beside).toBeGreaterThan(1);
      expect(length).toBeGreaterThan(6);
    }
  });
  it('is five to seven lights close together, all of the way inside the window of a phone', () => {
    const eye = new PerspectiveCamera(framing.tall.fov, 412 / 915, 0.1, 2000);
    eye.position.set(...framing.tall.position);
    eye.updateMatrixWorld();
    const { geometry } = groups.points, at = geometry.getAttribute('position');
    for (const { n, bought } of [...some, { n: LAST, bought: 6 }]) for (const way of [0, 0.3, 0.6, 0.95]) {
      groups.update({ ...SHOW, group: group(n, bought, way) });
      const { count } = geometry.drawRange, middle = groups.middle(group(n, bought, way), false);
      expect(count).toBeGreaterThanOrEqual(5);
      expect(count).toBeLessThanOrEqual(7);
      for (let i = 0; i < count; i++) expect(new Vector3().fromBufferAttribute(at, i).distanceTo(middle)).toBeLessThan(0.8);
      const { sx, sy } = new UnderFinger<never>(eye, 412, 915, 0, 0, true).see(middle);
      expect(Math.min(sx, 412 - sx, sy - 52, 915 - sy)).toBeGreaterThan(20);
    }
  });
  it('that is the last one rests where a finger can mean nothing else, on every window, and far from the thread that goes dark', () => {
    for (const [width, height] of [[412, 915], [360, 740], [1280, 800], [1920, 1080], [960, 1040]]) {
      const { eye, wide } = eyeFor(width, height), under = new UnderFinger<never>(eye, width, height, 0, 0, !wide), { sx, sy } = under.see(groups.middle(group(LAST, 6, 1), false));
      const away = (p: Vector3) => { const at = under.see(p); return Math.hypot(at.sx - sx, at.sy - sy); };
      expect(Math.min(sx, width - sx, sy, height - sy)).toBeGreaterThan(40);
      for (const { at } of TOUCHABLE.knots) expect(away(at)).toBeGreaterThan(70);
      for (const { path } of TOUCHABLE.threads) for (const p of path) expect(away(p)).toBeGreaterThan(60);
      for (const p of ALL.path) expect(away(p)).toBeGreaterThan(90);
    }
    // With less movement it stands there from the beginning.
    expect(groups.middle(group(LAST, 6, 0), true)).toEqual(groups.middle(group(LAST, 6, 1), false));
  });
  it('is found by a finger near it before anything else, and has a tone of its own', async () => {
    const eye = new PerspectiveCamera(framing.tall.fov, 412 / 915, 0.1, 2000);
    eye.position.set(...framing.tall.position);
    eye.updateMatrixWorld();
    const picture = await create(), g = group(0, 2, 0.9), show: Show = { ...SHOW, eye, pull: 2, streams: 1, tap: 0.05, group: g }, { sx, sy } = new UnderFinger<never>(eye, 412, 915, 0, 0, true).see(groups.middle(g, false));
    const touch = (off: number) => picture.touch(new UnderFinger<never>(eye, 412, 915, sx, sy + off, true), show);
    expect(touch(0).what).toBe('group');
    expect(touch(46).what).toBe('group');
    expect(touch(51).what).not.toBe('group');
    expect(glassOf(touch(0), 1)).toBe(OF_GROUPS);
    // The last one as well, long after all has come to rest, and once the dark has gone by.
    const stands = { ...show, pull: 6, streams: 0, shapley: 0, dark: 1, group: group(LAST, 6, 1) }, there = new UnderFinger<never>(eye, 412, 915, 0, 0, true).see(groups.middle(stands.group, false));
    expect(picture.touch(new UnderFinger<never>(eye, 412, 915, there.sx, there.sy, true), stands).what).toBe('group');
    const others = [...TOUCHABLE.knots.map(({ name }) => ({ what: 'knot' as const, name })), ...TOUCHABLE.threads.map(({ name }) => ({ what: 'thread' as const, name })), { what: 'void' as const, name: 'void' }];
    for (const one of others) for (const streams of [0, 1]) expect(glassOf(one, streams)).not.toBe(OF_GROUPS);
    expect(picture.arrived(g)).toMatchObject({ what: 'knot', name: wayOf(g).into.name });
  });
});

/** The eye as the page has it, in a window of any shape. */
function eyeFor(width: number, height: number): { eye: Lens; wide: boolean } {
  const { tall, wide, roll, down } = framing, w = MathUtils.smoothstep(width / height, 0.5, 1.5), eye = new Lens(MathUtils.lerp(tall.fov, wide.fov, w), width / height, 0.1, 2000);
  eye.position.set(...tall.position).lerp(new Vector3(...wide.position), w);
  upFor(roll, width / height, eye.up);
  eye.lookAt(new Vector3(...tall.target).lerp(new Vector3(...wide.target), w));
  eye.step(1, width, height, 0, down, true);
  eye.updateProjectionMatrix();
  eye.updateMatrixWorld();
  return { eye, wide: w > 0.5 };
}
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

/** What the graphics card does with a light far away: its own text, read as numbers. `gas`: as the gas has it. */
function onTheCard(show: Partial<Show>, gas = false) {
  tellPath({ ...SHOW, ...show });
  const { clamp, smoothstep, lerp } = MathUtils, text = FATE.replace(/\/\/.*/g, '').replace(/#ifdef GAS([^#]*)#endif/g, gas ? '$1' : '').replace('(at - uKnots[0].xyz) * vec3(', 'offBy(at - uKnots[0].xyz, '.replace('at - ', 'at, '));
  const knows = {
    clamp, exp: Math.exp, pow: Math.pow, mix: lerp, UPPER: GAPS.upper.at, uShapley: shared.uShapley.value, uEdge: shared.uEdge.value, uAway: shared.uAway.value, max: Math.max, distance: (a: Vector3, b: Vector3) => a.distanceTo(b), vec2: (x: number, y: number) => new Vector3(x, y, 0), uKnots: shared.uKnots.value.map(({ x, y, z }) => ({ x, y, z, xyz: new Vector3(x, y, z) })),
    smoothstep: (from: number, to: number, x: number) => smoothstep(x, from, to), step: (from: number, x: number) => +(x >= from), fract: (x: number) => x - Math.floor(x),
    vec3: (x: number, y: number, z: number) => new Vector3(x, y, z), dot: (a: Vector3, b: Vector3) => a.dot(b), length: (a: Vector3) => a.length(),
    offBy: (a: Vector3, b: Vector3, ...by: [number, number, number]) => a.clone().sub(b).multiply(new Vector3(...by)),
  };
  const read = (name: string) => {
    const [, takes, does] = new RegExp(`(?:float|vec3) ${name}\\((.*?)\\) {([^}]*)}`).exec(text)!;
    return `const ${name} = (${takes.replace(/\w+ (\w+)/g, '$1')}) => {${does.replace(/(?:float|vec3) (?=\w+ = )/g, 'let ')}};`;
  };
  // Of three numbers at once: one after the other.
  const each = (['x', 'y', 'z'] as const).map((of) => read('drawnAway').replace('drawnAway', `away_${of}`).replace(/{.*/, (does) => does.replace(/\.xyz/g, `.${of}`).replace(/\bat\b/g, `at.${of}`)));
  return new Function(...Object.keys(knows), `${[...['soft', 'besideShapley', 'hangsOn', 'leaving', 'leftOf', 'fromUs', 'beyond', 'beyondAll', 'weaker'].map(read), ...each].join('\n')}
    return { hangsOn, leaving, leftOf, beyond, beyondAll, weaker, drawnAway: (at, hangs) => vec3(away_x(at, hangs), away_y(at, hangs), away_z(at, hangs)) };`)(...Object.values(knows)) as {
    hangsOn(at: Vector3, s: number, of: number, chance: number): number; leaving(at: Vector3, hangs: number, chance: number, large: number): number; leftOf(leaves: number): number;
    beyond(at: Vector3, chance: number, thin: number): number; beyondAll(at: Vector3): number; weaker(hangs: number): number; drawnAway(at: Vector3, hangs: number): Vector3;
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
      const card = onTheCard({ shapley: left });
      crowd.forEach((at, i) => chances.forEach((chance) => expect(card.leaving(at, card.hangsOn(at, Math.max(0, i - 2) / last, 1, chance), chance, 0)).toBeCloseTo(leaving(at, left, chance), 2)));
    }
  });
  it('leaves nothing on the screen in the end, and never gets brighter on the way', () => {
    const { leftOf } = onTheCard({ shapley: 0 }), light = Array.from({ length: 21 }, (_, i) => leftOf(i / 20));
    expect([light[0], light[20]]).toEqual([1, 0]);
    light.slice(1).forEach((now, i) => expect(now).toBeLessThan(light[i]));
    for (const gas of [false, true]) for (const large of [0, 1]) for (const chance of chances) {
      const { hangsOn, leaving } = onTheCard({ shapley: 0 }, gas), left = (at: Vector3, s: number) => leaving(at, hangsOn(at, s, 1, chance), chance, large);
      crowd.forEach((at, i) => expect(left(at, Math.max(0, i - 2) / last)).toBe(1));
      // The thread behind the gap waits for the dark.
      ALL.path.forEach((at, i) => { if (i / last > GAPS.upper.at) expect(left(at, i / last)).toBe(0); });
    }
  });
  it('takes with it all that is drawn there, and what is farther goes as well, each of them redder first', async () => {
    const { root } = await create(), drawn: string[] = [PATH];
    root.traverse((it) => { if (((it as Mesh).material as ShaderMaterial | undefined)?.vertexShader.replace(FATE, '').includes('ours(')) drawn.push(((it as Mesh).material as ShaderMaterial).vertexShader); });
    // Galaxies, lines and runners; the gas has its points elsewhere, but is made from the same PATH. No group is ever on our thread then.
    expect(drawn).toHaveLength(4);
    const all: ReadonlyArray<string | RegExp> = ['light *= leftOf(leaves) * weaker(hangs);', /others\(.*\* leftOf\(far\)/, /= drawnAway\(at(\.xyz)?, hangs\);/];
    for (const shader of drawn) for (const by of all) expect(shader.replace(FATE, '')).toMatch(by);
    // Nothing of ours goes with the far ones.
    for (const by of ['leaves = max(leaves, far * (1.0 - of));', 'far = beyondAll(at.xyz) * (1.0 - hangs) * (1.0 - aLine.y)', 'far = isOurs ? 0.0 : beyond(']) expect(drawn.join()).toContain(by);
    // The lines and the runners; the gas and the galaxies have it from the first of those.
    expect(drawn.filter((shader) => /redder\(.*max\(leaves, far\)\)/.test(shader))).toHaveLength(2);
  });
  it('is found by a finger as long as it shines', () => {
    const still = { pull: 6, shapley: 0.9, dark: 0, far: 1 }, near = SHAPLEY.at.clone().add(new Vector3(1.5, 0, 0));
    expect(shinesFor(still)('thread 1', near)).toBe(true);
    expect(shinesFor({ ...still, shapley: 0 })('thread 1', near)).toBe(false);
    expect(hanging(near, 0.9, front(0), edge(1))).toBe(1);
  });
});

describe('what is farther than Shapley', () => {
  const chances = [0, 0.25, 0.5, 0.75, 1], places = [...WOUND.slice(1).flatMap(({ path }) => path), ...KNOTS.filter((k) => k !== SHAPLEY).map(({ at }) => at)], far = SHAPLEY.at.distanceTo(US.at);
  /** How far from Shapley, as the eye takes it: what lies within 2.8 hangs on it. */
  const aside = (p: Vector3) => Math.hypot(p.x - SHAPLEY.at.x, p.y - SHAPLEY.at.y, 0.4 * (p.z - SHAPLEY.at.z));
  const WINDOWS = [[412, 915], [360, 740], [1280, 800], [1920, 1080], [960, 1040]] as const;
  it('is all there until the warning, in every window', async () => {
    const { many, places: all } = await lights(seeded(5), () => Promise.resolve()), some = Array.from({ length: Math.floor(many / 9) }, (_, i) => new Vector3().fromArray(all, 144 * i + 12).multiplyScalar(92 / 65535).addScalar(-46));
    for (const [width, height] of WINDOWS) {
      const under = new UnderFinger<never>(eyeFor(width, height).eye, width, height, 0, 0, false);
      for (const p of some) {
        const { sx, sy } = under.see(p);
        if (p.z > -32 && p.z < 10 && sx > -20 && sy > -20 && sx < width + 20 && sy < height + 20) expect(beyond(p, edge(0), 0)).toBe(0);
      }
    }
  });
  it('is gone, all of it, when Shapley begins to go', () => {
    const gone = places.filter((p) => p.distanceTo(US.at) >= far);
    expect(gone.length).toBeGreaterThan(1000);
    const { beyondAll } = onTheCard({ far: 1 });
    for (const p of gone) for (const gone of [beyondAll(p), ...chances.map((chance) => beyond(p, edge(1), chance))]) expect(gone).toBe(1);
    // A finger finds nothing there, except what still hangs on Shapley.
    const shines = shinesFor({ ...SHOW, far: 1 });
    for (const { name, path } of TOUCHABLE.threads.slice(2)) for (const p of path) if (p.distanceTo(US.at) >= far && aside(p) > 2.9) expect(shines(name, p)).toBe(false);
  });
  it('is gone also if it only seems to be there, wherever the view sways', () => {
    for (const [width, height] of WINDOWS) for (const [x, y] of [[0, 0], [-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const { eye } = eyeFor(width, height), { azimuth, elevation, tall } = framing;
      // Around about the middle of the picture, as far as it ever goes.
      eye.position.applyAxisAngle(new Vector3(0, 1, 0), x * azimuth.degrees * MathUtils.DEG2RAD).applyAxisAngle(new Vector3(1, 0, 0), y * elevation.degrees * MathUtils.DEG2RAD);
      eye.lookAt(new Vector3(...tall.target));
      eye.updateMatrixWorld();
      const under = new UnderFinger<never>(eye, width, height, 0, 0, false), we = under.see(US.at), shapley = under.see(SHAPLEY.at), out = [shapley.sx - we.sx, shapley.sy - we.sy], long = Math.hypot(out[0], out[1]);
      for (const p of places) {
        const { sx, sy } = under.see(p), along = ((sx - we.sx) * out[0] + (sy - we.sy) * out[1]) / long ** 2;
        // What is left of it is not above Shapley.
        if (p.z < 10 && outOfReach(p, edge(1)) < 1 && aside(p) > 2.9) expect(along).toBeLessThan(1.06);
      }
    }
  });
  it('is not what is nearer: that keeps its light', () => {
    for (const name of ['Coma Cluster', 'Perseus Cluster', 'Centaurus Cluster', 'us']) for (const chance of chances) expect(beyond(knot(name).at, edge(1), chance)).toBe(0);
    const near = places.filter((p) => p.distanceTo(US.at) < 17 && p.distanceTo(SHAPLEY.at) > 8 && p.z < 3);
    expect(near.length).toBeGreaterThan(40);
    for (const p of near) expect(outOfReach(p, edge(1))).toBeLessThan(0.05);
    // Nor what goes with Shapley.
    for (const p of [SHAPLEY.at, ...ALL.path.slice(0, 10)]) expect(outOfReach(p, edge(1))).toBe(0);
  });
  const after = (p: Vector3, chance: number) => Array.from({ length: 401 }, (_, i) => i / 400).find((part) => beyond(p, edge(part), chance) > 0.5) ?? 2;
  it('leaves nothing alone in the dark beside Shapley: what is a little nearer has gone some time before', () => {
    // A small clump right beside the upper gap.
    for (const chance of chances) expect(after(new Vector3(7, 7.8, -5.5), chance)).toBeLessThan(0.95);
  });
  it('gets thinner along all of a thread, which does not burn down to its end like a fuse', () => {
    // Before the last lights far out have gone, the first ones next to Shapley have.
    const arms = WOUND.slice(1).filter(({ path }) => Math.min(...path.map(aside)) < 3).map(({ path }) => path.filter((p) => aside(p) > 3 && aside(p) < 10 && p.distanceTo(US.at) > far));
    expect(arms.filter((path) => path.length > 5).length).toBeGreaterThan(1);
    for (const path of arms) for (const p of path) for (const q of path) expect(after(p, 0)).toBeLessThan(after(q, 1));
  });
  it('goes light by light, the farthest first, and none comes back', () => {
    const outward = SHAPLEY.at.clone().sub(US.at).normalize(), at = (units: number) => US.at.clone().addScaledVector(outward, units);
    for (const chance of chances) for (let units = 26; units < 60; units += 2) expect(after(at(units), chance)).toBeLessThanOrEqual(after(at(units - 2), chance));
    // At one and the same place the last one goes well after the first.
    for (const units of [26, 35, 45]) expect(after(at(units), 1) - after(at(units), 0)).toBeGreaterThan(0.08);
    for (const p of places.slice(0, 400)) for (const chance of chances) for (let i = 0; i < 20; i++) expect(beyond(p, edge((i + 1) / 20), chance)).toBeGreaterThanOrEqual(beyond(p, edge(i / 20), chance));
  });
  it('goes on the screen as it does for a finger', () => {
    for (const part of [0, 0.3, 0.6, 0.8, 1]) {
      const card = onTheCard({ far: part });
      for (const p of places.filter((_, i) => i % 7 === 0)) for (const chance of chances) {
        expect(card.beyond(p, chance, 0)).toBeCloseTo(beyond(p, edge(part), chance), 2);
        // Thin gas goes sooner, never later.
        expect(card.beyond(p, chance, 7)).toBeGreaterThanOrEqual(card.beyond(p, chance, 0));
      }
      // A line is as weak as the lights beside it are few.
      for (const p of places.filter((_, i) => i % 7 === 0)) expect(Math.abs(card.beyondAll(p) - chances.reduce((sum, chance) => sum + card.beyond(p, chance, 0) / chances.length, 0))).toBeLessThan(0.25);
    }
  });
});

describe('Shapley, as it draws away', () => {
  const stump = ALL.path.slice(0, Math.floor(GAPS.upper.at * last)), body = [SHAPLEY.at, ...stump];
  it('stays where it is at 0', () => {
    const { drawnAway: moved, weaker } = onTheCard({ away: 0 });
    for (const p of body) {
      expect(drawnAway(p, 0)).toBe(p);
      expect(moved(p, 1)).toEqual(p);
    }
    expect(weaker(1)).toBe(1);
  });
  it('goes straight away from us, with all that hangs on it, and gets smaller', () => {
    const out = SHAPLEY.at.clone().sub(US.at).normalize();
    for (let away = 0; away < 1; away += 0.1) {
      const [now, then] = [drawnAway(SHAPLEY.at, away), drawnAway(SHAPLEY.at, away + 0.1)];
      expect(then.clone().sub(now).normalize().dot(out)).toBeCloseTo(1, 6);
      const long = (part: number) => drawnAway(stump.at(-1)!, part).distanceTo(drawnAway(SHAPLEY.at, part));
      expect(long(away + 0.1)).toBeLessThan(long(away));
    }
    for (const p of [US.at, knot('Coma Cluster').at, ALL.path[Math.ceil(GAPS.upper.at * last) + 1]]) expect(drawnAway(p, 1).distanceTo(p)).toBeLessThan(1e-9);
  });
  it('is on the screen where a finger finds it', () => {
    for (const away of [0.2, 0.6, 1]) {
      const card = onTheCard({ away });
      for (const p of body) expect(card.drawnAway(p, 1).distanceTo(drawnAway(p, away))).toBeLessThan(0.01);
      expect(card.drawnAway(US.at, 0)).toEqual(US.at);
    }
  });
  it('never runs out of the window or under the buttons before it has gone, however far the panel lets it', () => {
    for (const [width, height] of [[412, 915], [360, 740], [1280, 800], [1920, 1080]]) {
      const under = new UnderFinger<never>(eyeFor(width, height).eye, width, height, 0, 0, false);
      for (let t = 0; t < 6; t += 0.25) {
        const how = { ...RECOMMENDED, away: 1 }, s = momentOf('snap', t, how)!;
        for (const p of body) {
          if (leaving(p, shapleyOf(s, how), 0.8) > 0.8) continue;
          const { sx, sy } = under.see(drawnAway(p, s.away));
          expect(Math.min(sx, width - sx, sy - 52, height - sy)).toBeGreaterThan(10);
        }
      }
    }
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
