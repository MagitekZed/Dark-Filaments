// What a tap tells the sound: the name of what it touched, and where on the screen that is. In T6 also when
// each of the other galaxies answers. That T1 to T3 say it, too, only a browser shows: their taps are
// answered in a component (feedback/PullParticles.tsx).
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HII } from '../../scene/components/arm/armBuffers';
import { ARM_HOME } from '../../scene/components/arm/armMath';
import { nameOf as nameInT4, type Touch as T4Touch } from '../../scene/components/arm/armTouches';
import { createArm } from '../../scene/components/arm/createArm';
import { nameOf as nameInT3, PULSATORS, type Touch as T3Touch } from '../../scene/components/dwarf/touches';
import { COMPANIONS, STREAMS } from '../../scene/components/dwarfStars';
import { pinkRegions } from '../../scene/components/galaxy/galaxyBuffers';
import { createParts } from '../../scene/components/galaxy/parts';
import { SATELLITES } from '../../scene/components/galaxy/satellites';
import { T5Shown } from '../../scene/components/galaxy/t5Look';
import { nameOf as nameInT5 } from '../../scene/components/galaxy/tap';
import type { Touch as T5Touch } from '../../scene/components/galaxy/tapTouches';
import { groupPrewarm, LocalGroup } from '../../scene/components/localGroup/createGroup';
import { CARDS, type Levels } from '../../scene/components/localGroup/groupLook';
import { lookFrom } from '../../scene/components/localGroup/onStage';
import { SMALL } from '../../scene/components/localGroup/smallOnes';
import { nameOf as nameInT6, whatIsTouched, type Lens, type Touched } from '../../scene/components/localGroup/tapFind';
import { STREAMS as GAS } from '../../scene/components/neighbourhood/gasStream';
import { LIGHTS, SUN_LIGHT } from '../../scene/components/neighbourhood/things';
import { nameOf as nameInT2, type Touch as T2Touch } from '../../scene/components/neighbourhood/touches';
import { seeded } from '../../scene/components/seeded';
import { ANSWERS, BELTS, nameOf as nameInT1, type Touch as T1Touch } from '../../scene/components/solar/touches';
import { listen, type Answer, type Heard } from '../../scene/feedback/heard';
import type { Sent } from '../../scene/feedback/handful';
import type { Place } from '../../scene/moves/moveState';
import { rest, restOfT5 } from '../../scene/moves/ways';
import { TIER_SCENE_PARAMS } from '../../scene/sceneParams';

// As in t6_tap.test.ts: the discs of T6 stand still, or a place would have moved on until it is tapped.
vi.mock('../../scene/components/flow', async (flow) => ({ ...(await flow<typeof import('../../scene/components/flow')>()), FASTER_IN_T6: 0 }));

const DT = 1 / 60;
const upTo = (n: number, name: string) => Array.from({ length: n }, (_, i) => `${name}${i}`);
/** Of a tier, one touch or more of every kind there is. The type checker says so if one is missing here. */
type OfEach<T extends { what: string }> = { [K in T['what']]: ReadonlyArray<Extract<T, { what: K }>> };
const all = <T extends { what: string }>(kinds: OfEach<T>) => Object.values<readonly T[]>(kinds).flat();

const at = new THREE.Vector3(), solar: OfEach<T1Touch> = {
  sun: [{ what: 'sun', at }], comet: [{ what: 'comet' }],
  body: ANSWERS.bodies.map((_, body) => ({ what: 'body', body })), belt: BELTS.map((_, belt) => ({ what: 'belt', belt: belt as 0 | 1, angle: 1 })),
};
const IN_T1 = ['sun', 'comet', ...upTo(8, 'body'), 'belt0', 'belt1'];

describe('the names of what one touches', () => {
  it('are those of the sun, its planets and its belts in T1, and the same ones in T2', () => {
    expect(all(solar).map(nameInT1)).toEqual(IN_T1);
    expect(nameInT1(null)).toBe('nothing');
    expect(all(solar).map((touch) => nameInT2({ what: 'solar', touch }))).toEqual(IN_T1);
  });

  it('are numbers for the stars around the sun', () => {
    const kinds: OfEach<T2Touch> = {
      solar: [], light: Array.from({ length: LIGHTS }, (_, light) => ({ what: 'light', light, at })), gas: GAS.map((_, stream) => ({ what: 'gas', stream, k: 0.5 })),
      cluster: [{ what: 'cluster', members: [3, 1] }], bubble: [{ what: 'bubble', at }], nothing: [{ what: 'nothing', from: new THREE.Ray(), start: 1 }],
    };
    expect(all(kinds).map(nameInT2)).toEqual([...upTo(22, 'light'), 'gas0', 'gas1', 'cluster', 'bubble', 'nothing']);
    // Our sun never comes as a star among others.
    expect(SUN_LIGHT).toBe(16);
  });

  it('are those of the companions and streams of T3', () => {
    const here = { from: at, at, inCloud: true, reach: 5 }, names = <K extends string>(of: Record<K, unknown>) => Object.keys(of) as K[];
    const kinds: OfEach<T3Touch> = {
      pulsator: PULSATORS.map((_, star) => ({ what: 'pulsator', star, ...here })), companion: names(COMPANIONS).map((name) => ({ what: 'companion', name, ...here })),
      stream: names(STREAMS).map((name) => ({ what: 'stream', name, cell: 3, ...here })), lens: [{ what: 'lens', angle: 1, ...here }], cloud: [{ what: 'cloud', ...here }], space: [{ what: 'space', ...here }],
    };
    expect(all(kinds).map(nameInT3).sort()).toEqual([...upTo(14, 'pulsator'), 'Sculptor Dwarf', 'Draco Dwarf', 'Orphan Stream', 'Sagittarius Stream', 'lens', 'cloud', 'space'].sort());
  });

  it('are what lies in the arm of T4', () => {
    const one = <K extends 'nucleus' | 'center' | 'sgrB2' | 'globular' | 'dwarf' | 'disc'>(what: K) => [{ what }] as unknown as OfEach<T4Touch>[K];
    const kinds: OfEach<T4Touch> = {
      nucleus: one('nucleus'), center: one('center'), sgrB2: one('sgrB2'), globular: one('globular'), dwarf: one('dwarf'), disc: one('disc'),
      cloud: Array.from({ length: 5 }, (_, cloud) => ({ what: 'cloud', cloud })), region: HII.map((_, region) => ({ what: 'region', region })),
      dust: [{ what: 'dust', s: 3 }] as unknown as OfEach<T4Touch>['dust'], arm: [{ what: 'arm', s: 3 }] as unknown as OfEach<T4Touch>['arm'],
    };
    expect(all(kinds).map(nameInT4)).toEqual(['nucleus', 'center', 'sgrB2', 'globular', 'dwarf', 'disc', ...upTo(5, 'cloud'), ...upTo(40, 'region'), 'dust', 'arm']);
  });

  it('are what lies in the galaxy of T5, and the small ones around it by name', () => {
    const { all: parts } = createParts(), of = (part: string) => parts.findIndex(({ object }) => object.name === part);
    const around = (part: string, light: number): T5Touch => ({ what: 'around', of: of(part), light });
    for (const what of ['center', 'globular', 'sgrB2', 'bar', 'arm', 'disc', 'beside', 'dwarf'] as const) expect(nameInT5({ what }, parts)).toBe(what);
    expect(nameInT5({ what: 'region', region: pinkRegions()[0] }, parts)).toBe('region');
    expect(nameInT5({ what: 'dust', arm: 1 }, parts)).toBe('dust');
    expect(SATELLITES.map((_, i) => nameInT5(around('satellite-galaxies', i), parts))).toEqual(['Sagittarius Dwarf', 'Ursa Minor', 'Carina', 'Canes Venatici I', 'Leo I']);
    for (const part of ['fermi-bubbles', 'dark-matter-halo']) expect(nameInT5(around(part, 1), parts)).toBe(part);
  });
});

// ── the taps themselves ──

const said: Heard[] = [], answers: Array<readonly Answer[]> = [];
beforeEach(() => {
  vi.spyOn(Math, 'random').mockImplementation(seeded(11));
  said.length = answers.length = 0;
  listen({ touched: (thing) => void said.push(thing), answered: (them) => void answers.push(them) });
});
afterEach(() => {
  listen(null);
  vi.restoreAllMocks();
});
const eyeFrom = (from: readonly number[], to: readonly number[], fov: number, width: number, height: number) => {
  const eye = new THREE.PerspectiveCamera(fov, width / height, 0.1, 1000);
  eye.position.set(from[0], from[1], from[2]);
  eye.lookAt(to[0], to[1], to[2]);
  eye.updateMatrixWorld();
  return eye;
};

it('a tap in T4 says once what it touched, and where on the screen', () => {
  const { position, target, fov } = TIER_SCENE_PARAMS[4].cameraSway!.wide, eye = eyeFrom(position, target, fov, 1280, 720), arm = createArm();
  arm.update({ dt: DT, sceneClock: 5, levels: {}, bufferHeight: 720, pixelRatio: 1 });
  const home = new THREE.Vector3(...ARM_HOME), p = home.clone().project(eye), screenX = (p.x * 0.5 + 0.5) * 1280;
  arm.touch({ screenX, screenY: (0.5 - p.y * 0.5) * 720, touch: false }, eye, 1280, 720, home, 0);
  arm.touch({ screenX: 320, screenY: 5, touch: false }, eye, 1280, 720, new THREE.Vector3(0, 0, -120), 0);
  expect(said).toEqual([{ of: 'dwarf', x: screenX / 1280 }, { of: 'disc', x: 0.25 }]);
  expect(answers).toEqual([]);
  arm.dispose();
});

it('a tap in T5 says once what it touched, and in the dark that a galaxy far behind is bent there, if one is near', () => {
  const view = restOfT5(412 / 915), eye = eyeFrom(view.eye, view.to, view.fov, 412, 915), parts = createParts(), shown = new T5Shown();
  const tap = (x: number, y: number) => parts.touch({ screenX: x, screenY: y, touch: true }, eye, 412, 915), middle = new THREE.Vector3().project(eye), center = [(middle.x * 0.5 + 0.5) * 412, (0.5 - middle.y * 0.5) * 915] as const;
  const show = (owned: Record<string, number>) => {
    shown.step(owned, 0.1);
    parts.update({ bufferHeight: 915, pixelRatio: 1, outside: 1, turn: 2, dt: 0.1, seconds: 0.1, sceneClock: 5, disc: { bar: 1, ring: 1, sgrA: 1, nucleus: 0, globular: 1, sgrB2: 1 }, still: false, look: shown.look });
  };
  // Before the first frame nothing can be found.
  tap(...center);
  expect(said).toEqual([]);
  show({});
  tap(...center);
  tap(103, 20);
  expect(said).toEqual([{ of: 'center', x: center[0] / 412 }, { of: 'beside', x: 0.25 }]);
  // All five have come by then.
  for (let i = 0; i < 600; i++) show({ 'Dark Matter Halo': 1, 'Satellite Galaxies': 5 });
  said.length = 0;
  for (let y = 15; y < 915; y += 15) for (let x = 10; x < 412; x += 15) tap(x, y);
  expect(said).toHaveLength(60 * 27);
  expect([...new Set(said.map(({ of }) => of))]).toEqual(expect.arrayContaining(['dark-matter-halo', 'beside', 'arm', 'disc', ...SATELLITES.map(({ name }) => name)]));
  expect(answers).toEqual([]);
});

describe('a tap in T6', () => {
  const PHONE = { width: 412, height: 915, finger: true }, WIDE = { width: 1280, height: 720, finger: false };
  const EVERYTHING: Levels = { ...CARDS }, BEFORE: Levels = { ...CARDS, Andromeda: 0, Triangulum: 0, 'NGC 604': 0, 'Tidal Streams': 0, 'Council of Giants': 0 };
  for (const _ of groupPrewarm());
  const group = new LocalGroup(), { tapping } = group, { motes } = tapping, world = group.world();
  const gl = { getRenderTarget: () => null, setRenderTarget: () => {}, render: () => {}, properties: { has: () => true } } as unknown as THREE.WebGLRenderer;

  function stage(place: Place, levels: Levels, { width, height, finger } = PHONE, still = false) {
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 6000), lens: Lens = { camera, width, height };
    lookFrom(camera, rest(place, width / height));
    const step = (seconds: number, owned = levels, dt = DT) => {
      for (let i = Math.round(seconds / dt); i > 0; i--) group.step({ levels: owned, dt, sceneClock: 300, still, lens, bufferHeight: height, pixelRatio: 1, moving: false });
    };
    step(9, levels, 0.3);
    motes.age.fill(1e6);
    group.before(gl, camera, height, 1);
    group.after();
    said.length = answers.length = 0;
    const find = (is: (t: Touched) => boolean) => {
      for (let y = 45; y < height - 45; y += 15) for (let x = 60; x < width - 60; x += 15) if (is(whatIsTouched(world, lens, x, y, finger, levels))) return [x, y] as const;
      throw new Error('It is nowhere on the screen.');
    };
    /** Taps there, and says which motes that sends. */
    const tap = ([x, y]: readonly [number, number]) => {
      const sent: Sent[] = [], send = vi.spyOn(motes, 'send').mockImplementation((m) => (sent.push(m), Object.getPrototypeOf(motes).send.call(motes, m) as boolean));
      group.touch(x, y, finger, lens);
      send.mockRestore();
      return sent;
    };
    const across = (p: THREE.Vector3) => p.clone().project(camera).x * 0.5 + 0.5;
    return { lens, step, find, tap, across, width, height, finger };
  }
  const VIEWS = [PHONE, WIDE].flatMap((window) => [['P1', BEFORE, window], ['P2', EVERYTHING, window]] as const);

  it('names every galaxy, wherever in it one taps, and what lies between them by what it is', () => {
    const named = (what: Touched['what'], who = -1) => nameInT6({ what, who, at, x: 0, z: 0 }, world), nth = (name: string) => world.large.findIndex((one) => one.name === name);
    expect(world.small.map((_, i) => named('small', i))).toEqual(SMALL.map(({ name }) => name));
    expect(new Set(SMALL.map(({ name }) => name)).size).toBe(57);
    expect(world.strangers.map((_, i) => named('stranger', i))).toEqual(['NGC 4945', 'Centaurus A', 'Circinus', 'Messier 83']);
    for (const what of ['middle', 'star', 'dust', 'ring', 'arm'] as const) expect(named(what, nth('andromeda'))).toBe('andromeda');
    for (const what of ['pink', 'middle', 'arm'] as const) expect(named(what, nth('triangulum'))).toBe('triangulum');
    expect(named('ours', nth('milky-way'))).toBe('milky-way');
    expect(world.large.flatMap(({ great }, i) => (great ? [] : [named('cloud', i)])).sort()).toEqual(['ic-10', 'large-cloud', 'ngc-6822', 'small-cloud']);
    for (const what of ['stream', 'hydrogen', 'gas'] as const) expect(named(what)).toBe(what);
  });

  it('says once what it touched and where on the screen, all over the window', () => {
    const kinds = new Set<string>();
    for (const [place, levels, window] of VIEWS) {
      const { lens, width, height, finger } = stage(place, levels, window);
      for (let y = 20; y < height; y += 40) for (let x = 20; x < width; x += 40) {
        const touched = whatIsTouched(world, lens, x, y, finger, levels);
        said.length = 0;
        group.touch(x, y, finger, lens);
        expect(said).toEqual([{ of: nameInT6(touched, world), x: x / width }]);
        kinds.add(touched.what);
      }
    }
    expect(kinds.size).toBeGreaterThan(10);
  });

  it('is answered by each of the others when its first mote is there, with less movement, too', () => {
    for (const still of [false, true]) for (const [place, levels, window] of VIEWS) {
      const t6 = stage(place, levels, window, still), sent = t6.tap(t6.find(({ what }) => what === 'ring')).filter((m) => m.keepsColor);
      expect(answers).toHaveLength(1);
      const [them] = answers, names = them.map(({ of }) => of), inFile = place === 'P2' ? 2 : 1;
      expect(names).toHaveLength(12);
      expect(new Set(names).size).toBe(12);
      expect(names).not.toContain('andromeda');
      // Which of the motes are whose: they are sent in the same order, and two by the great ones.
      const theirs = them.map(({ of }) => sent.splice(0, ['milky-way', 'triangulum'].includes(of) ? inFile : 1).map((m) => Array.from(motes.age.keys()).find((i) => motes.age[i] < 1e5 && m.from.distanceTo(new THREE.Vector3().fromArray(motes.from, 3 * i)) < 1e-4)!));
      expect(sent).toHaveLength(0);
      const there = them.map(() => Infinity);
      for (let t = DT; t < 6; t += DT) {
        t6.step(DT);
        theirs.forEach((slots, i) => {
          if (there[i] === Infinity && slots.some((slot) => motes.age[slot] >= motes.time[4 * slot])) there[i] = t;
        });
      }
      them.forEach(({ of, x, after }, i) => {
        expect(Math.abs(there[i] - after), of).toBeLessThan(1.5 * DT);
        expect(x).toBeCloseTo(t6.across(tapping.ones.find(({ name }) => name === of)!.at), 6);
        expect(x).toBeGreaterThan(-0.1);
        expect(x).toBeLessThan(1.1);
        if (still) expect(after).toBeLessThanOrEqual(1.2);
      });
    }
  });

  it('is heard at once however fast they come, and the others answer once a second', () => {
    const t6 = stage('P2', EVERYTHING), ring = t6.find(({ what }) => what === 'ring');
    for (let i = 0; i < 30; i++) {
      t6.tap(ring);
      expect(said).toHaveLength(i + 1);
      t6.step(0.1);
    }
    expect(answers.length).toBeGreaterThanOrEqual(3);
    expect(answers.length).toBeLessThanOrEqual(4);
  });

  it('is not answered by a galaxy that is not ours, nor by the one its gas falls into', () => {
    const t6 = stage('P2', EVERYTHING);
    t6.tap(t6.find(({ what }) => what === 'stranger'));
    t6.step(2);
    expect([said.length, answers.length]).toEqual([1, 0]);
    t6.tap(t6.find(({ what }) => what === 'gas'));
    expect(said[1].of).toBe('gas');
    expect(answers[0]).toHaveLength(12);
  });

  it('is not needed for the others to greet what is bought', () => {
    const t6 = stage('P1', { ...BEFORE, 'Dwarf Galaxies': 0 });
    t6.step(DT, { ...BEFORE, 'Dwarf Galaxies': 1 });
    expect(said).toEqual([]);
    expect(answers).toHaveLength(1);
    expect(answers[0]).toHaveLength(12);
    expect(answers[0].map(({ of }) => of)).not.toContain('NGC 147');
    expect(answers[0].every(({ after }) => after > 1 && after < 6)).toBe(true);
  });
});
