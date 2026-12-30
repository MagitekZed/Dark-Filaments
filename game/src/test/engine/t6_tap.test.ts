// The motes of a tap in T6: the handful it throws from whatever it touches, and what the other galaxies send.
// What is touched, and the faint wave that leaves it: t6_group.test.ts.
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { groupPrewarm, LocalGroup } from '../../scene/components/localGroup/createGroup';
import { seeded } from '../../scene/components/seeded';
import { CARDS, type Levels } from '../../scene/components/localGroup/groupLook';
import { DWARFS, DWARFS_AT } from '../../scene/components/localGroup/dwarfs';
import { lookFrom } from '../../scene/components/localGroup/onStage';
import { dustAt } from '../../scene/components/localGroup/tapDust';
import { whatIsTouched, type Lens, type Touched } from '../../scene/components/localGroup/tapFind';
import { FLASH, handOf, wayAt, type Sent } from '../../scene/feedback/handful';
import type { Place } from '../../scene/moves/moveState';
import { rest } from '../../scene/moves/ways';

const DT = 1 / 60;
const PHONE = { width: 412, height: 915, finger: true }, WIDE = { width: 1280, height: 720, finger: false }, WINDOWS = [PHONE, WIDE];
const EVERYTHING: Levels = { ...CARDS }, BEFORE: Levels = { ...CARDS, Andromeda: 0, Triangulum: 0, 'NGC 604': 0, 'Tidal Streams': 0, 'Council of Giants': 0 };
const VIEWS = [['P1', BEFORE], ['P2', EVERYTHING]] as const;
const gl = { getRenderTarget: () => null, setRenderTarget: () => {}, render: () => {}, properties: { has: () => true } } as unknown as THREE.WebGLRenderer;

// Here the discs stand still, or a place would have moved on until it is tapped. How they carry the motes along:
// t6_turning.test.ts.
vi.mock('../../scene/components/flow', async (flow) => ({ ...(await flow<typeof import('../../scene/components/flow')>()), FASTER_IN_T6: 0 }));
for (const _ of groupPrewarm());
const group = new LocalGroup(), { tapping } = group, { motes } = tapping, world = group.world();

/** The view from there, with this much bought, and no tap yet. */
function stage(place: Place, levels: Levels, { width, height, finger } = PHONE, still = false) {
  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 6000), lens: Lens = { camera, width, height };
  lookFrom(camera, rest(place, width / height));
  const step = (seconds: number, owned = levels, dt = DT, less = still) => {
    for (let i = Math.round(seconds / dt); i > 0; i--) group.step({ levels: owned, dt, sceneClock: 300, still: less, lens, bufferHeight: height, pixelRatio: 1, moving: false });
  };
  const pixel = (p: THREE.Vector3): [number, number] => {
    const { x, y } = p.clone().project(camera);
    return [((x + 1) / 2) * width, ((1 - y) / 2) * height];
  };
  const clear = () => {
    step(9, levels, 0.3);
    motes.age.fill(1e6);
    motes.alive = 0;
  };
  clear();
  group.before(gl, camera, height, 1);
  group.after();
  const every = (): Sent[] => {
    const v = (from: Float32Array, i: number, size = 3) => new THREE.Vector3().fromArray(from, size * i);
    return Array.from(motes.age.keys()).filter((i) => motes.age[i] < 1e5).map((i) => {
      const [seconds, star, flash, keeps] = motes.time.slice(4 * i), [pow, k, near, trail] = motes.kind.slice(4 * i);
      return { from: v(motes.from, i), thrown: v(motes.thrown, i), land: v(motes.land, i), slide: v(motes.slide, i, 4), seconds, star, flash, keepsColor: keeps === 1, pow, k, near, trail, wait: -motes.age[i], tint: [motes.look[4 * i], motes.look[4 * i + 1], motes.look[4 * i + 2]], size: motes.look[4 * i + 3] };
    });
  };
  /** What a tap there throws, and what the others send to it. */
  const tap = (x: number, y: number) => {
    clear();
    const touched = group.tapping.touch(x, y, finger, lens), all = every(), own = all.filter((m) => !m.keepsColor), theirs = all.filter((m) => m.keepsColor);
    return { touched, own, theirs, away: (p: THREE.Vector3) => Math.hypot(pixel(p)[0] - x, pixel(p)[1] - y) };
  };
  const places: Array<{ at: [number, number]; touched: Touched }> = [];
  /** Some places all over the window that touch it. */
  const where = (is: (t: Touched) => boolean, most = 8) => {
    const apart = finger ? 15 : 30;
    if (!places.length) for (let y = 45; y < height - 45; y += apart) for (let x = 60; x < width - 60; x += apart) places.push({ at: [x, y], touched: whatIsTouched(world, lens, x, y, finger, levels) });
    const all = places.filter(({ touched }) => is(touched)).map(({ at }) => at);
    return all.filter((_, i) => i % Math.ceil(all.length / most) === 0);
  };
  return { lens, step, pixel, clear, every, tap, where, width, height, finger };
}
const is = (...what: Array<Touched['what']>) => (t: Touched) => what.includes(t.what);

beforeEach(() => { vi.spyOn(Math, 'random').mockImplementation(seeded(11)); });
afterEach(() => { vi.restoreAllMocks(); });

describe('the handful in T6', () => {
  it('comes out from under the finger, whatever it touches, and nowhere without end', () => {
    const found = new Set<string>();
    for (const window of WINDOWS) for (const [place, levels] of VIEWS) {
      const t6 = stage(place, levels, window), hand = handOf(window.finger, window.width, window.height);
      for (const what of ['small', 'cloud', 'ours', 'pink', 'middle', 'star', 'dust', 'ring', 'arm', 'stranger', 'hydrogen', 'stream', 'gas'] as const) for (const [x, y] of t6.where(is(what), 3)) {
        const { own, away } = t6.tap(x, y);
        found.add(what);
        expect(own, what).toHaveLength(11);
        for (const m of own) {
          expect(away(m.from), what).toBeLessThan(2.4 * hand);
          expect(m.seconds, what).toBeLessThan(6.6);
          // Old stars collide with nothing.
          if (['small', 'middle', 'star'].includes(what)) expect([m.flash, m.star]).toEqual([0, 0]);
          for (const t of [0.3, 0.9, 1.5]) expect(away(wayAt(m, t)), what).toBeLessThan(6 * hand);
        }
      }
    }
    expect(found.size).toBe(13);
  });

  // They were 1.4 times as large before, and flew two thirds as far in two thirds of the time.
  it('is as small, as far and as slow as the owner chose, and what the others send as quick', () => {
    const t6 = stage('P1', BEFORE), hand = handOf(true, t6.width, t6.height), right = new THREE.Vector3().setFromMatrixColumn(t6.lens.camera.matrixWorld, 0), own: number[][] = [], others: number[] = [];
    for (const at of t6.where(is('ring'), 24)) {
      const { own: mine, theirs, away } = t6.tap(...at);
      for (const m of mine) {
        const [a, b] = [m.from, m.from.clone().add(right)].map(t6.pixel), hands = Math.hypot(a[0] - b[0], a[1] - b[1]) / hand;
        own.push([m.size * hands, m.thrown.length() * hands, away(m.land) / hand, m.seconds]);
      }
      others.push(...theirs.map((m) => m.seconds));
    }
    const mean = (all: readonly number[]) => all.reduce((sum, n) => sum + n, 0) / all.length;
    const [size, thrown, lands, seconds] = [0, 1, 2, 3].map((i) => mean(own.map((m) => m[i])));
    expect(own.length).toBeGreaterThan(200);
    expect(size).toBeCloseTo(0.051, 2);
    expect(thrown).toBeCloseTo(1.62, 1);
    expect(lands).toBeCloseTo(1.26, 1);
    expect(seconds).toBeCloseTo(2.55, 1);
    // They were a quarter slower.
    expect(mean(others)).toBeCloseTo(1.85, 1);
  });

  it('lands beside the thumb where there is room for it', () => {
    for (const [place, levels] of VIEWS) {
      const t6 = stage(place, levels), beside: boolean[] = [];
      for (const [x, y] of t6.where(is('ring', 'arm', 'pink', 'dust'), 24)) {
        const { own, away } = t6.tap(x, y);
        beside.push(...own.map((m) => away(m.land) > 32));
      }
      expect(beside.length).toBeGreaterThan(150);
      expect(beside.filter(Boolean).length / beside.length).toBeGreaterThan(0.9);
    }
  });

  it('lands in the window, and what falls out of the dust in the dust', () => {
    for (const [place, levels] of VIEWS) {
      const t6 = stage(place, levels), { drawn, frame } = world.large.find(({ name }) => name === 'andromeda')!, seen: boolean[] = [], dusty: boolean[] = [];
      for (const [x, y] of [...t6.where(is('ring', 'arm', 'pink'), 24), ...t6.where(is('dust'), 6)]) {
        const { own, touched } = t6.tap(x, y);
        for (const { land } of own) {
          const [sx, sy] = t6.pixel(land), { x: a, z: b } = frame.worldToLocal(land.clone());
          seen.push(sx > 0 && sx < t6.width && sy > 0 && sy < t6.height);
          if (touched.what === 'dust') dusty.push(dustAt(drawn!.spec!, a, b) > 0.5);
        }
      }
      expect(seen.filter(Boolean).length / seen.length).toBeGreaterThan(0.97);
      expect(dusty.filter(Boolean).length / dusty.length).toBeGreaterThan(0.85);
    }
  });

  it('is pale out of whatever was not bought, here or in T5, and gold out of an old middle', () => {
    const few: Levels = { Andromeda: 1 }, all: Levels = { ...EVERYTHING, 'Satellite Galaxies': 5 };
    const tints = (name: string, what: Touched['what'], levels: Levels) => {
      const t6 = stage('P2', levels, WIDE), { touched, own } = t6.tap(...t6.pixel([...world.large, ...world.small].find((one) => one.name === name)!.at));
      expect(touched.what).toBe(what);
      return own[0].tint;
    };
    for (const [name, what] of [['triangulum', 'middle'], ['Leo I', 'small']] as const) {
      const [red, , blue] = tints(name, what, few), [r, , b] = tints(name, what, all);
      expect(blue).toBeGreaterThan(red);
      expect(r).toBeGreaterThan(b);
    }
  });

  it('draws the dark gas into one drop beside the finger, and that falls to the nearest great galaxy', () => {
    const t6 = stage('P1', BEFORE);
    for (const [x, y] of t6.where(is('gas'), 5)) {
      const { own, theirs, away } = t6.tap(x, y), drop = own.at(-1)!;
      for (const m of own.slice(0, -1)) {
        expect(m.land.distanceTo(drop.from)).toBeLessThan(1.5);
        // It is seen to form while they arrive, and has hardly moved by then.
        expect(wayAt(drop, 1.05 - drop.wait!).distanceTo(drop.from)).toBeLessThan(0.2 * drop.land.distanceTo(drop.from));
      }
      // Not always at the same place, or the drops of quick taps would be a string of pearls.
      expect(away(drop.from)).toBeLessThan(0.86 * 82.4);
      expect([drop.flash, drop.star > 1]).toEqual([1, true]);
      // The others send theirs to where it lands, and that galaxy sends none to itself.
      expect(theirs).toHaveLength(12);
      for (const m of theirs) expect(Math.hypot(...t6.pixel(m.land).map((p, i) => p - t6.pixel(drop.land)[i]))).toBeLessThan(0.6 * 82.4);
    }
  });

  it("lets a nova flare in Andromeda's gold once the gas has fallen on it, beside a finger", () => {
    for (const window of WINDOWS) {
      const t6 = stage('P1', BEFORE, window), [[x, y]] = t6.where(is('star'), 1), { own, away } = t6.tap(x, y);
      const novae = tapping.drawn.mesh.parent!.children.find((o) => (o as THREE.Points).isPoints) as THREE.Points;
      const bright = () => Math.max(...(novae.geometry.getAttribute('aCol').array as Float32Array));
      expect(new Set(own.map((m) => m.land.toArray().join())).size).toBe(1);
      expect(away(own[0].land)).toBeCloseTo(window.finger ? 0.675 * 82.4 : 0, -1);
      t6.step(0.9);
      const before = bright();
      t6.step(0.2);
      expect(bright()).toBeGreaterThan(before + 0.5);
    }
  });

  it('puts no nova out for a new one, however fast the taps all over the gold', () => {
    const t6 = stage('P1', BEFORE), gold = t6.where(is('star'), 24), novae = tapping.drawn.mesh.parent!.children.find((o) => (o as THREE.Points).isPoints) as THREE.Points;
    const color = novae.geometry.getAttribute('aCol').array as Float32Array, lights = () => Array.from({ length: color.length / 3 }, (_, i) => Math.max(...color.subarray(3 * i, 3 * i + 3)));
    let flared = 0;
    for (const perSecond of [2, 5, 12]) for (let i = 0; i < 6 * 60; i++) {
      if (i % Math.round(60 / perSecond) === 0) tapping.touch(...gold[(i * 7) % gold.length], true, t6.lens);
      const was = lights();
      t6.step(DT);
      lights().forEach((now, nth) => {
        if (was[nth] > 0.05) expect(now).toBeGreaterThan(0.85 * was[nth]);
        if (now > was[nth] + 0.3) flared++;
      });
    }
    expect(flared).toBeGreaterThan(30);
  });

  it('has room for all of it, tap after tap', () => {
    const t6 = stage('P1', BEFORE), [[x, y]] = t6.where(is('ring'), 1);
    for (let i = 0; i < 10; i++) {
      const before = motes.sent;
      tapping.touch(x, y, true, t6.lens);
      expect(motes.sent - before).toBe(11 + 12);
      t6.step(1);
    }
  });
});

describe('what the other galaxies send', () => {
  it('is one mote more with each level of Local Group Coupling, and from the great ones two in file once Andromeda is ours', () => {
    const [x, y] = stage('P1', BEFORE).where(is('ring'), 1)[0], many = Array.from({ length: 10 }, (_, level) => stage('P1', { 'Local Group Coupling': level }).tap(x, y).theirs.length);
    expect(many).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 12]);
    const t6 = stage('P2', EVERYTHING), at = t6.where(is('ring'), 1)[0];
    expect(t6.tap(...at).theirs).toHaveLength(12 + 2);
    // Not again so soon after.
    t6.step(1.2);
    const before = motes.sent;
    tapping.touch(...at, true, t6.lens);
    expect(motes.sent - before).toBe(11 + 12);
  });

  it('comes from its own galaxy, stays in the picture, never races, and lands beside the others', () => {
    for (const window of WINDOWS) for (const [place, levels] of VIEWS) {
      const t6 = stage(place, levels, window), hand = handOf(window.finger, window.width, window.height), inside = ([x, y]: [number, number]) => x >= 0 && x <= window.width && y >= 0 && y <= window.height;
      const home = new Map([['andromeda', 11.6], ['milky-way', 5.6], ['triangulum', 5.2]]);
      let there = 0, parts = 0;
      for (const [x, y] of t6.where((t) => t.what !== 'stranger', 24)) {
        const { theirs } = t6.tap(x, y);
        for (const [i, m] of theirs.entries()) {
          expect(tapping.ones.some(({ name, at }) => m.from.distanceTo(at) < (home.get(name) ?? 2))).toBe(true);
          const seen = Array.from({ length: 81 }, (_, k) => t6.pixel(wayAt(m, (k / 80) * m.seconds)));
          if (inside(seen[0]) && inside(seen[80])) {
            there += seen.filter(inside).length;
            parts += seen.length;
          }
          const fastest = Math.max(...seen.slice(1).map((p, k) => (Math.hypot(p[0] - seen[k][0], p[1] - seen[k][1]) * 80) / m.seconds));
          expect(fastest).toBeLessThan(0.54 * Math.max(window.width, window.height));
          for (const o of theirs.slice(0, i)) expect(Math.hypot(...t6.pixel(o.land).map((p, k) => p - t6.pixel(m.land)[k]))).toBeGreaterThan(0.04 * hand);
        }
      }
      expect(there / parts).toBeGreaterThan(0.95);
    }
  });

  it('leaves at most once a second, and none is turned away, however fast the taps', () => {
    const t6 = stage('P2', EVERYTHING), spots = t6.where(is('ring', 'arm', 'star', 'gas'), 12);
    let theirs = 0, taps = 0;
    const send = vi.spyOn(motes, 'send').mockImplementation((m) => {
      const room = Object.getPrototypeOf(motes).send.call(motes, m) as boolean;
      if (m.keepsColor) {
        theirs++;
        expect(room).toBe(true);
      }
      return room;
    });
    for (let i = 0; i < 10 * 60; i++) {
      // 40 a second.
      for (let k = i % 3 ? 1 : 0; k > 0; k--) tapping.touch(...spots[taps++ % spots.length], true, t6.lens);
      t6.step(DT);
      expect(motes.alive).toBeLessThanOrEqual(226);
    }
    send.mockRestore();
    expect(theirs).toBeGreaterThan(9 * 12);
    expect(theirs).toBeLessThanOrEqual(11 * 13 + 4);
  });

  it('lifts the touched place as it lands, as the wave has done before, but only once Andromeda is ours', () => {
    const again = (levels: Levels) => {
      const t6 = stage('P2', levels), [at] = t6.where(is('ring'), 1), { theirs } = t6.tap(...at), lands = theirs.map((m) => m.wait! + m.seconds), first = Math.min(...lands), last = Math.max(...lands), { places } = tapping.ones.find(({ name }) => name === 'andromeda')!;
      const lifted = () => Math.max(...places.map((p) => p.again.value));
      t6.step(first);
      const before = lifted();
      t6.step(last + FLASH - first);
      return { before, after: lifted(), alone: 1.5 * Math.exp(-last) };
    };
    expect(again({ 'Local Group Coupling': 9 })).toMatchObject({ before: 0, after: 0 });
    const ours = again({ 'Local Group Coupling': 9, Andromeda: 1 });
    expect(ours.before).toBeGreaterThan(0.3);
    // By then what the wave has lifted would be gone.
    expect(ours.alone).toBeLessThan(0.1);
    expect(ours.after).toBeGreaterThan(0.25);
  });

  it('lifts that place though one has tapped elsewhere meanwhile, and not the new one', () => {
    const t6 = stage('P2', EVERYTHING), triangulum = tapping.ones.find(({ name }) => name === 'triangulum')!, arms = t6.where((t) => t.what === 'arm' && world.large[t.who].name === 'triangulum', 40);
    const [a] = arms, away = (p: [number, number]) => Math.hypot(p[0] - a[0], p[1] - a[1]), b = arms.reduce((x, y) => (away(y) > away(x) ? y : x));
    const first = t6.tap(...a), light = ({ x, z }: Touched) => Math.max(0, ...triangulum.places.filter((p) => Math.hypot(p.x - x, p.z - z) < 0.7).map((p) => p.again.value));
    t6.step(2);
    const second = tapping.touch(...b, true, t6.lens);
    t6.step(1.2);
    expect(light(first.touched)).toBeGreaterThan(0.2);
    // That has only begun to answer its own wave.
    expect(light(second)).toBeLessThan(0.1);
  });

  it('greets what is bought, with one mote from every other galaxy', () => {
    const t6 = stage('P1', { ...BEFORE, 'Dwarf Galaxies': 0 });
    t6.step(DT, { ...BEFORE, 'Dwarf Galaxies': 1 });
    const all = t6.every();
    expect(all).toHaveLength(12);
    for (const m of all) expect(t6.pixel(m.land).map((p, i) => Math.abs(p - t6.pixel(DWARFS_AT[0])[i])).every((off) => off < 40)).toBe(true);
    expect(DWARFS[0].name).toBe('NGC 147');
  });

  it('is only the light where they land with less movement, all of it soon', () => {
    const t6 = stage('P2', EVERYTHING, PHONE, true), [at] = t6.where(is('ring'), 1), { own, theirs, away } = t6.tap(...at);
    expect([own.length, theirs.length]).toEqual([11, 14]);
    for (const m of [...own, ...theirs]) {
      expect(m.wait).toBeCloseTo(0);
      expect(m.seconds).toBeGreaterThanOrEqual(0.6);
      expect(m.seconds).toBeLessThanOrEqual(1.2);
    }
    // The hand's own stand where they are, beside the thumb.
    expect(own.every((m) => m.trail === 0 && wayAt(m, 0.8 * m.seconds).distanceTo(m.from) < 1e-3)).toBe(true);
    expect(own.filter((m) => away(m.from) > 28).length).toBeGreaterThan(8);
    t6.step(DT);
    expect((tapping.drawn.mesh.material as THREE.ShaderMaterial).uniforms.uStill.value).toBe(1);
  });

  it('fades within half a second if less movement is chosen while it flies', () => {
    const t6 = stage('P2', EVERYTHING), [at] = t6.where(is('ring'), 1), { uStill } = (tapping.drawn.mesh.material as THREE.ShaderMaterial).uniforms;
    t6.tap(...at);
    t6.step(0.5);
    expect(uStill.value).toBe(0);
    t6.step(0.25, EVERYTHING, DT, true);
    expect(uStill.value).toBeCloseTo(0.5);
    t6.step(0.3, EVERYTHING, DT, true);
    expect(uStill.value).toBe(1);
  });

  it('is nothing for a galaxy that is not ours, though that brightens', () => {
    const t6 = stage('P2', EVERYTHING), [at] = t6.where(is('stranger'), 1), { own, theirs } = t6.tap(...at);
    expect([own.length, theirs.length]).toEqual([11, 0]);
    t6.step(2);
    expect(t6.every().some((m) => m.keepsColor)).toBe(false);
  });

  it('lights no galaxy as a whole, and little of the great ones where they set out', () => {
    const t6 = stage('P1', BEFORE), [at] = t6.where(is('ring'), 1);
    t6.tap(...at);
    let most = 0;
    for (let t = 0; t < 5; t += 0.1) {
      t6.step(0.1);
      for (const { great, all, fronts } of tapping.ones) if (great) {
        expect(all.value).toBe(0);
        // But for the faint wave of the tap itself.
        expect(fronts.every((f) => f === null || (f.own && f.peak <= 0.3))).toBe(true);
      }
      most = Math.max(most, ...tapping.ones.filter(({ great }) => !great).map(({ all }) => all.value));
    }
    expect(most).toBeGreaterThan(0.15);
    expect(most).toBeLessThanOrEqual(0.3);
  });
});
