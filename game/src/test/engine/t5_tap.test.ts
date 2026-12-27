// T5: what a tap touches, how that answers, and the motes it throws. The wave it sent through the disc before
// there were motes is still there for the dev panel.
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { globularAt, inGalaxy, SGR_B2 } from '../../scene/components/arm/armMath';
import type { GalaxyLook } from '../../scene/components/galaxy/createGalaxy';
import { pinkRegions } from '../../scene/components/galaxy/galaxyBuffers';
import { ARM_ENDS, BAR_ANGLE, mainArmPoint, minorArmPoint } from '../../scene/components/galaxy/galaxyMath';
import { createParts } from '../../scene/components/galaxy/parts';
import { satelliteAt, SATELLITES } from '../../scene/components/galaxy/satellites';
import { fullHandful, motesOf, type Throw } from '../../scene/components/galaxy/tapSends';
import { T5Shown, TOP } from '../../scene/components/galaxy/t5Look';
import { acrossArm, armAt, DiscAnswers, dustAcross, whatIsTouched, type Touch, type Touchable } from '../../scene/components/galaxy/tapTouches';
import { carried, DiscWaves } from '../../scene/components/galaxy/tapWaves';
import { seeded } from '../../scene/components/seeded';
import { wayAt, type Sent } from '../../scene/feedback/handful';
import { RECOMMENDED, tapWishes } from '../../scene/feedback/tapWishes';
import { restOfT5 } from '../../scene/moves/ways';
import { GALAXY_SPIN_RATE, GALAXY_VIEW_TILT, sceneParamsForTier } from '../../scene/sceneParams';

const DT = 1 / 60, W = 1280, H = 720;
const { position, target, fov } = sceneParamsForTier(5).cameraSway!.wide;
const eye = new THREE.PerspectiveCamera(fov, W / H, 0.1, 1000);
eye.position.set(...position);
eye.lookAt(...target);
eye.updateMatrixWorld();

const TURN = 2;
const turned = new THREE.Quaternion().setFromEuler(new THREE.Euler(...GALAXY_VIEW_TILT)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), TURN));
type Spot = { x: number; y: number; z: number };
const toScene = ({ x, y, z }: Spot) => new THREE.Vector3(x, y, z).applyQuaternion(turned);
const onScreen = (p: THREE.Vector3): [number, number] => {
  const q = p.clone().project(eye);
  return [(q.x * 0.5 + 0.5) * W, (0.5 - q.y * 0.5) * H];
};
const ALL: GalaxyLook = { bar: 1, ring: 1, sgrA: 1, nucleus: 0, globular: 1, sgrB2: 1 }, NONE: GalaxyLook = { bar: 0, ring: 0, sgrA: 0, nucleus: 0, globular: 0, sgrB2: 0 };
const at = (p: Spot, look = ALL, more: Partial<Touchable> = {}): Touch => whatIsTouched(eye, W, H, ...onScreen(toScene(p)), false, new THREE.Vector3(p.x, 0, p.z), { look, clock: 5, around: [], toScene, ...more });

describe('whatIsTouched in T5', () => {
  it('finds the arms, their dust and the pink regions where they are drawn', () => {
    for (const arm of [0, 1]) {
      const p = mainArmPoint(arm, 3.7, 0.9, 0), { n, r } = acrossArm(arm, p.x, p.z);
      expect(n).toBeCloseTo(0.9, 1);
      expect(r).toBeCloseTo(3.7, 1);
      expect(at(mainArmPoint(arm, 3.1, dustAcross(arm, 3.1), 0)).what, `dust of ${arm}`).toBe('dust');
    }
    const free = mainArmPoint(0, 4.4, 1.3, 0);
    expect(at(free).what).toBe('arm');
    for (const region of pinkRegions().slice(0, 12)) expect(at({ ...region, y: 0 }).what).toMatch(/region|globular|dwarf/);
  });

  it('finds what was bought, and nothing that was not', () => {
    const bar = { x: 1.3 * Math.cos(BAR_ANGLE), y: 0, z: 1.3 * Math.sin(BAR_ANGLE) };
    for (const [p, what] of [[inGalaxy(globularAt(5)), 'globular'], [inGalaxy(SGR_B2), 'sgrB2'], [bar, 'bar']] as const) {
      expect(at(p).what).toBe(what);
      expect(at(p, NONE).what).not.toBe(what);
    }
    expect(at({ x: 0, y: 0, z: 0 }).what).toBe('center');
  });

  it('is beside the disc out where nothing is, and in the disc between the arms', () => {
    expect(at({ x: 9, y: 0, z: 0 }).what).toBe('beside');
    expect(new Set(Array.from({ length: 40 }, (_, i) => at({ x: 3.6 * Math.cos(i), y: 0, z: 3.6 * Math.sin(i) }).what))).toContain('disc');
  });

  it('finds what stands before the disc, and what is behind it only where the disc is thin', () => {
    const place = toScene({ x: 3, y: 0, z: -3 }), around = [{ at: place, reach: 0.6, light: 1, of: 6, from: 0 }];
    expect(at({ x: 3, y: 0, z: -3 }, ALL, { around })).toEqual({ what: 'around', light: 1, of: 6 });
    expect(at({ x: 3, y: 0, z: -3 }, ALL, { around: [{ ...around[0], from: 4 }] }).what).toBe('around');
    expect(at({ x: 3, y: 0, z: -3 }, ALL, { around: [{ ...around[0], from: 5 }] }).what).not.toBe('around');
  });
});

it('armAt goes along the arm that passes a place, and is null between them', () => {
  for (const arm of [0, 1]) {
    const p = mainArmPoint(arm, 3.7, 0.4, 0), curve = armAt(p.x, p.z)!;
    expect(Math.hypot(curve(0, 0.4).x - p.x, curve(0, 0.4).z - p.z)).toBeLessThan(0.1);
    expect(Math.hypot(curve(1, 0).x, curve(1, 0).z)).toBeGreaterThan(Math.hypot(curve(-1, 0).x, curve(-1, 0).z) + 0.4);
    // It never leaves the arm.
    for (const s of [-9, 9]) expect(armAt(curve(s, 0).x, curve(s, 0).z)).not.toBeNull();
  }
  const broken = minorArmPoint(0, 4, 0, 0);
  expect(armAt(broken.x, broken.z)).not.toBeNull();
  expect(armAt(0.5, 0.5)).toBeNull();
});

describe('DiscAnswers', () => {
  const run = (answers: DiscAnswers, seconds: number, each?: () => void, still = false) => {
    for (let t = 0; t < seconds; t += DT) {
      each?.();
      answers.step(DT, 1, () => 0, still);
    }
  };

  it('lights up within a tenth of a second and is dark again some seconds later', () => {
    const answers = new DiscAnswers();
    answers.answer({ what: 'arm' }, new THREE.Vector3(3, 0, 1));
    run(answers, 0.1);
    expect(answers.places[0].z).toBeGreaterThan(0.7);
    run(answers, 8);
    expect(answers.places.every((p) => p.z === 0)).toBe(true);
  });

  it('lights the disc around a small thing as well, as an arm if it lies in one', () => {
    const inArm = mainArmPoint(0, 4.4, 0.6, 0);
    for (const [touch, place, kind] of [[{ what: 'globular' }, { x: 1.5, z: 0 }, 0], [{ what: 'dwarf' }, inArm, 1], [{ what: 'around', light: 0, of: 6 }, inArm, 1]] as const) {
      const answers = new DiscAnswers();
      answers.answer(touch, new THREE.Vector3(place.x, 0, place.z));
      run(answers, 0.1);
      expect(answers.places[0].z).toBeGreaterThan(0.7);
      expect(answers.places[0].w).toBe(kind);
    }
  });

  it('never gets brighter than one tap makes it, however fast the taps', () => {
    const answers = new DiscAnswers();
    let most = 0;
    run(answers, 3, () => {
      answers.answerAsBefore({ what: 'arm' }, new THREE.Vector3(3, 0, 1));
      answers.answerAsBefore({ what: 'bar' }, new THREE.Vector3(Math.cos(BAR_ANGLE), 0, Math.sin(BAR_ANGLE)));
      most = Math.max(most, ...answers.places.map((p) => p.z), ...answers.blobs);
    });
    expect(most).toBeLessThanOrEqual(1);
    expect(answers.places.filter((p) => p.z > 0)).toHaveLength(1);
  });

  it('shares out its light among many places', () => {
    const answers = new DiscAnswers();
    let i = 0;
    run(answers, 3, () => answers.answer({ what: 'arm' }, new THREE.Vector3(3 * Math.cos(++i % 5), 0, 3 * Math.sin(i % 5))));
    expect(answers.places.filter((p) => p.z > 0.1)).toHaveLength(5);
    expect(answers.places.reduce((sum, p) => sum + p.z, 0)).toBeLessThan(1.6);
  });

  it('lights the bar where it is touched, and the ring only when something arrives there', () => {
    const answers = new DiscAnswers();
    answers.answer({ what: 'bar' }, new THREE.Vector3(1.5 * Math.cos(BAR_ANGLE), 0, 1.5 * Math.sin(BAR_ANGLE)));
    run(answers, 0.12);
    expect(answers.places[0].z).toBeGreaterThan(0.7);
    expect(answers.ring.value).toBe(0);
  });

  it('lights the ring a little with every mote that comes down the bar, and never more than fully', () => {
    const answers = new DiscAnswers();
    answers.arrive();
    run(answers, 0.2);
    expect(answers.ring.value).toBeGreaterThan(0.08);
    expect(answers.ring.value).toBeLessThan(0.16);
    run(answers, 2, () => answers.arrive());
    expect(answers.ring.value).toBeGreaterThan(0.9);
    expect(answers.ring.value).toBeLessThanOrEqual(1);
    run(answers, 8);
    expect(answers.ring.value).toBeLessThan(0.01);
  });

  it('before the motes: sends light along the bar to the middle, where the ring lights; with less movement it stays', () => {
    const tip = new THREE.Vector3(1.8 * Math.cos(BAR_ANGLE), 0, 1.8 * Math.sin(BAR_ANGLE)), brightest = (a: DiscAnswers) => a.blobs.indexOf(Math.max(...a.blobs));
    for (const still of [false, true]) {
      const answers = new DiscAnswers();
      answers.answerAsBefore({ what: 'bar' }, tip);
      run(answers, 0.12, undefined, still);
      const outer = brightest(answers);
      expect(answers.ring.value).toBe(0);
      run(answers, 0.45, undefined, still);
      if (still) expect(brightest(answers)).toBe(outer);
      else expect(brightest(answers)).toBeLessThan(outer);
      run(answers, 0.4, undefined, still);
      expect(answers.ring.value).toBeGreaterThan(0.5);
    }
  });
});

describe('DiscWaves, the light from before the motes', () => {
  const made = () => {
    const out = Array.from({ length: 4 }, () => new THREE.Vector4());
    return { out, waves: new DiscWaves(out) };
  };

  it('Galactic Coupling carries a wave farther and keeps it brighter, up to beyond the rim', () => {
    const levels = [0, 1, 10, TOP.gas].map(carried);
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i].reach).toBeGreaterThan(levels[i - 1].reach + 0.8);
      expect(levels[i].keeps).toBeGreaterThan(levels[i - 1].keeps);
    }
    expect(levels[3].reach).toBeGreaterThan(9);
    expect([levels[1].second, levels[2].second > 0]).toEqual([0, true]);
  });

  it('comes up softly, runs out and is gone; none is cut off, however fast the taps', () => {
    for (const level of [0, 10, TOP.gas]) {
      const { out, waves } = made();
      const last = out.map(() => 0);
      let drop = 0, rise = 0, together = 0;
      for (let i = 0; i < 1200; i++) {
        if (i % 2 === 0) waves.tap(Math.sin(i), Math.cos(i));
        waves.step(DT, level, false);
        out.forEach((o, k) => {
          drop = Math.max(drop, last[k] - o.w);
          rise = Math.max(rise, o.w - last[k]);
          last[k] = o.w;
        });
        together = Math.max(together, out.reduce((sum, o) => sum + o.w, 0));
      }
      expect(rise).toBeLessThan(0.16);
      expect(drop).toBeLessThan(0.1);
      expect(together).toBeLessThan(1.5);
      for (let i = 0; i < 180; i++) waves.step(DT, level, false);
      expect(waves.lit).toBe(false);
    }
  });

  it('lights no place more than three times a second', () => {
    const { out, waves } = made();
    let passes = 0;
    for (let i = 0; i < 600; i++) {
      waves.tap(0, 0);
      const before = out.map((o) => o.z);
      waves.step(DT, TOP.gas, false);
      out.forEach((o, k) => { if (before[k] < 3 && o.z >= 3) passes++; });
    }
    expect(passes / 10).toBeLessThan(3);
  });

  it('with less movement no front runs: the place lights up, stays lit while tapped, and dims', () => {
    const { out, waves } = made();
    waves.step(DT, 5, true);
    waves.tap(2, 1);
    for (let i = 0; i < 120; i++) {
      if (i % 20 === 0) waves.tap(2, 1);
      waves.step(DT, 5, true);
      expect(out.every((o) => o.z === 0)).toBe(true);
    }
    expect(waves.at(2, 1)).toBeGreaterThan(0.7);
    for (let i = 0; i < 400; i++) waves.step(DT, 5, true);
    expect(waves.lit).toBe(false);
  });
});

describe('a tap in T5', () => {
  const EVERYTHING = { 'Satellite Galaxies': 5, 'Fermi Bubbles': 1, 'Hot Coronal Halo': 1, 'Dark Matter Halo': 1, 'Galactic Coupling': TOP.gas };
  const PHONE = { width: 412, height: 915, finger: true }, WIDE = { width: W, height: H, finger: false };
  const eyeOf = ({ width, height }: typeof PHONE) => {
    const view = restOfT5(width / height), camera = new THREE.PerspectiveCamera(view.fov, width / height, 0.1, 1000);
    camera.position.set(...view.eye);
    camera.lookAt(...view.to);
    camera.updateMatrixWorld();
    return camera;
  };
  /** T5 with this much bought, the disc turned so far. */
  const stage = (owned: Record<string, number>, { window = PHONE, turn = TURN, still = false, disc = ALL } = {}) => {
    const parts = createParts(), shown = new T5Shown(), camera = eyeOf(window), { motes } = parts.tap;
    const step = (seconds: number) => {
      for (let i = Math.round(seconds / DT); i > 0; i--) parts.update({ bufferHeight: window.height, pixelRatio: 1, outside: 1, turn, dt: DT, seconds: DT, sceneClock: 5, disc, still, look: shown.look });
    };
    const inScene = (p: Spot) => new THREE.Vector3(p.x, p.y, p.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn).applyEuler(new THREE.Euler(...GALAXY_VIEW_TILT));
    const pixel = (p: THREE.Vector3): [number, number] => {
      const q = p.clone().project(camera);
      return [(q.x * 0.5 + 0.5) * window.width, (0.5 - q.y * 0.5) * window.height];
    };
    shown.step(owned, DT);
    step(DT);
    return {
      parts, motes, step, inScene, pixel,
      tap: (x: number, y: number) => parts.touch({ screenX: x, screenY: y, touch: window.finger }, camera, window.width, window.height),
      /** Where on the screen the i-th is just now. */
      wayOf: (i: number) => {
        const v = (of: Float32Array, size = 3) => new THREE.Vector3().fromArray(of, size * i), [pow, k, near] = motes.kind.slice(4 * i);
        return pixel(inScene(wayAt({ from: v(motes.from), thrown: v(motes.thrown), drift: v(motes.drift), land: v(motes.land), slide: v(motes.slide, 4), seconds: motes.time[4 * i], pow, k, near } as Sent, motes.age[i])));
      },
      /** Where on the screen those land that become stars. */
      landings: () => Array.from(motes.age.keys()).filter((i) => motes.age[i] < 100 && motes.time[4 * i + 1] > 0).map((i) => pixel(inScene(new THREE.Vector3().fromArray(motes.land, 3 * i)))),
      /** As if no tap had been. */
      clear: () => void motes.age.fill(1e6),
    };
  };
  beforeEach(() => { vi.spyOn(Math, 'random').mockImplementation(seeded(11)); });
  afterEach(() => {
    vi.restoreAllMocks();
    Object.assign(tapWishes[5], RECOMMENDED);
  });

  it('throws a handful from whatever it touches: from under the finger, and nowhere without end', () => {
    const [x, y, z] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0)], from = new THREE.Vector3(3, 0, 1);
    const thrown: Omit<Throw, 'what'> = {
      from, goal: new THREE.Vector3(3, 1, 1), long: x, arm: 0, eye: [x, y, z], hand: 82, window: { width: 1e6, height: 1e6 }, many: 12, power: { full: 0.5, born: 1, hot: true, hole: true }, wishes: RECOMMENDED, onRing: () => {},
      see: (p) => ({ sx: 5e5 + 30 * p.x, sy: 5e5 - 30 * p.y, away: 30 * p.distanceTo(from), unit: 30 }),
    };
    for (const what of ['arm', 'region', 'dust', 'disc', 'bar', 'center', 'sgrB2', 'small', 'torn', 'bubble', 'sky'] as const) {
      const all = motesOf({ ...thrown, what });
      // Out of the hot halo come some only over the disc.
      expect(all, what).toHaveLength(['arm', 'region', 'dust', 'disc'].includes(what) ? 12 : 10);
      for (const m of all) {
        expect(m.from.distanceTo(from), what).toBeLessThan((1.5 * 82) / 30);
        for (const t of [0.1, 0.5, 1, 3]) expect(wayAt(m, t).distanceTo(from), what).toBeLessThan(9);
        expect(m.seconds).toBeLessThan(3.3);
        // Old stars collide with nothing, and what falls to the black hole is not seen to arrive.
        if (['center', 'small', 'torn', 'bubble'].includes(what)) expect([m.flash, m.star]).toEqual([0, 0]);
      }
    }
  });

  it('lands beside the thumb, at the near side of the disc and at its end, with and without Galactic Coupling', () => {
    for (const levels of [{}, EVERYTHING]) for (const turn of [0, 1.3, 2.6, 3.9, 5.2]) {
      const t5 = stage(levels, { turn }), beside: boolean[] = [];
      for (const arm of [0, 1]) for (const r of [2.7, 3.3, 3.9, 4.5, 5.1]) for (const n of [-0.24, 0.4, 1.1]) {
        const at = t5.pixel(t5.inScene(mainArmPoint(arm, r, n, 0)));
        t5.clear();
        t5.step(0.3);
        t5.tap(...at);
        beside.push(...t5.landings().map(([x, y]) => Math.hypot(x - at[0], y - at[1]) > 32));
      }
      expect(beside.length).toBeGreaterThan(100);
      expect(beside.filter(Boolean).length / beside.length).toBeGreaterThan(0.9);
      t5.parts.dispose();
    }
  });

  it('throws them to all sides, on an arm up to its very ends', () => {
    const t5 = stage(EVERYTHING);
    for (const arm of [0, 1]) for (const r of [2.23, 3.4, ARM_ENDS[arm] - 0.21, ARM_ENDS[arm] - 0.1, ARM_ENDS[arm] - 0.02]) {
      const at = mainArmPoint(arm, r, 0.4, 0);
      expect(armAt(at.x, at.z)).not.toBeNull();
      t5.clear();
      t5.step(0.3);
      const before = t5.motes.sent;
      t5.tap(...t5.pixel(t5.inScene(at)));
      const hangs = Array.from({ length: t5.motes.sent - before }, (_, i) => t5.pixel(t5.inScene(new THREE.Vector3().fromArray(t5.motes.from, 3 * i).add(new THREE.Vector3().fromArray(t5.motes.thrown, 3 * i))))[0]);
      expect(Math.max(...hangs) - Math.min(...hangs), `${arm} at ${r}`).toBeGreaterThan(55);
    }
    t5.parts.dispose();
  });

  it('keeps every mote moving, or a handful would stand in the air like confetti', () => {
    const t5 = stage(EVERYTHING), slow: number[] = [];
    t5.tap(...t5.pixel(t5.inScene(mainArmPoint(0, 4.4, 1.2, 0))));
    const at = () => Array.from({ length: t5.motes.sent }, (_, i) => t5.wayOf(i));
    for (let t = 0; t < 1; t += 0.1) {
      const was = at();
      t5.step(0.1);
      const speeds = at().map(([x, y], i) => Math.hypot(x - was[i][0], y - was[i][1]) / 0.1).sort((a, b) => a - b);
      slow.push(speeds[speeds.length >> 1]);
    }
    expect(Math.min(...slow)).toBeGreaterThan(18);
    t5.parts.dispose();
  });

  it('lets gas rise in a Fermi Bubble beside the thumb from the first moment on', () => {
    const t5 = stage(EVERYTHING), [x, y] = [229, 346];
    t5.tap(x, y);
    expect(t5.parts.all.find((p) => p.object.name === 'fermi-bubbles')!.touch!.lit.value.length).toBeGreaterThan(0);
    t5.step(0.15);
    const beside = Array.from({ length: t5.motes.sent }, (_, i) => t5.wayOf(i)).filter((p) => Math.hypot(p[0] - x, p[1] - y) > 28 && p[1] < y);
    expect(beside.length).toBeGreaterThan(9);
    t5.parts.dispose();
  });

  it('shows Galactic Coupling and the hot halo: more motes, longer tails, carried farther', () => {
    const at = mainArmPoint(0, 4.4, 1.2, 0), of = (levels: Record<string, number>) => {
      const t5 = stage(levels, { window: WIDE }), [x, y] = t5.pixel(t5.inScene(at));
      t5.tap(x, y);
      const far = t5.landings().map((p) => Math.hypot(p[0] - x, p[1] - y)).sort((a, b) => a - b);
      t5.parts.dispose();
      return { many: far.length, far: far[far.length >> 1], tail: t5.motes.kind[3] };
    };
    const none = of({}), some = of({ 'Galactic Coupling': 5 }), all = of({ 'Galactic Coupling': TOP.gas }), hot = of({ 'Galactic Coupling': TOP.gas, 'Hot Coronal Halo': 1 });
    expect([none.many, some.many, all.many, hot.many]).toEqual([10, 13, 15, 18]);
    expect(some.far).toBeGreaterThan(none.far + 8);
    expect(all.far).toBeGreaterThan(some.far);
    expect(all.tail).toBeGreaterThan(some.tail);
    expect(some.tail).toBeGreaterThan(none.tail);
    expect(fullHandful({ full: 1, hot: true })).toBe(18);
  });

  it('in the black sky lights nothing in the disc before something lands there', () => {
    const t5 = stage(EVERYTHING);
    t5.tap(110, 790);
    expect(t5.motes.sent).toBe(15);
    let first = Infinity;
    for (let t = DT; t < 4; t += DT) {
      t5.step(DT);
      if (t5.motes.age.some((age, i) => age < 100 && age >= t5.motes.time[4 * i])) first = Math.min(first, t);
      expect(t5.parts.light.uniforms.uAnswers.value).toBe(0);
    }
    expect(first).toBeGreaterThan(1.5);
    expect(first).toBeLessThan(2.8);
    // They come down at the rim.
    for (const [x, y] of t5.landings()) expect(Math.hypot(x - 110, y - 790)).toBeGreaterThan(80);
    t5.parts.dispose();
  });

  it('lights a small galaxy, and its stars fall back into it though the disc turns away', () => {
    const t5 = stage(EVERYTHING, { window: WIDE }), at = satelliteAt(SATELLITES[1]), lit = t5.parts.all.find((p) => p.object.name === 'satellite-galaxies')!.touch!.lit;
    t5.tap(...t5.pixel(at));
    for (let i = 0; i < t5.motes.sent; i++) {
      const later = new THREE.Vector3().fromArray(t5.motes.land, 3 * i).applyAxisAngle(new THREE.Vector3(0, 1, 0), GALAXY_SPIN_RATE * t5.motes.time[4 * i]);
      expect(t5.inScene(later).distanceTo(at)).toBeLessThan(0.3);
    }
    t5.step(0.15);
    expect(lit.value[1]).toBeGreaterThan(0.7);
    expect(lit.value[0]).toBe(0);
    t5.parts.dispose();
  });

  it('sends gas down the bar, and the ring lights as it arrives', () => {
    const t5 = stage({}), { ring } = t5.parts.light.answers;
    t5.tap(...t5.pixel(t5.inScene({ x: 1.3 * Math.cos(BAR_ANGLE), y: 0, z: 1.3 * Math.sin(BAR_ANGLE) })));
    t5.step(1);
    expect(ring.value).toBe(0);
    t5.step(0.9);
    expect(ring.value).toBeGreaterThan(0.4);
    t5.parts.dispose();
  });

  it('with less movement no mote flies: the stars come up where they would have landed', () => {
    const t5 = stage(EVERYTHING, { still: true });
    t5.tap(...t5.pixel(t5.inScene(mainArmPoint(0, 4.4, 1.2, 0))));
    const uniforms = (t5.parts.tap.mesh as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>).material.uniforms;
    t5.step(DT);
    expect(uniforms.uStill.value).toBe(1);
    const lands = Array.from({ length: t5.motes.sent }, (_, i) => t5.motes.time[4 * i]);
    expect(Math.min(...lands)).toBeGreaterThanOrEqual(0.6);
    expect(Math.max(...lands)).toBeLessThanOrEqual(1.2);
    t5.parts.dispose();
  });

  it('goes on in T6 as it was in T5: the motes fly on where they are', () => {
    const here = stage(EVERYTHING), there = stage(EVERYTHING);
    here.tap(...here.pixel(here.inScene(mainArmPoint(0, 4.4, 1.2, 0))));
    for (let i = 0; i < 30; i++) {
      here.step(DT);
      there.step(DT);
      there.parts.follow(here.parts);
      for (const key of ['from', 'thrown', 'drift', 'land', 'slide', 'look', 'time', 'kind', 'age'] as const) expect(there.motes[key]).toEqual(here.motes[key]);
    }
    expect(there.motes.alive).toBeGreaterThanOrEqual(15);
    for (const { parts } of [here, there]) parts.dispose();
  });

  it('sends no wave, but for as much of one as the dev panel asks for', () => {
    const at = mainArmPoint(0, 4.4, 1.2, 0), brightest = (wishes: Partial<typeof RECOMMENDED>) => {
      Object.assign(tapWishes[5], RECOMMENDED, wishes);
      const t5 = stage(EVERYTHING, { window: WIDE });
      t5.tap(...t5.pixel(t5.inScene(at)));
      t5.step(0.25);
      const { uWave } = t5.parts.light.uniforms, hot = t5.parts.all.find((p) => p.object.name === 'hot-coronal-halo')!.touch!.lit, now = { wave: uWave.value[0].w as number, sent: t5.motes.sent, hot: 0 };
      t5.step(1.2);
      now.hot = hot.value[0];
      t5.step(9);
      expect(t5.parts.light.uniforms.uAnswers.value).toBe(0);
      t5.parts.dispose();
      return now;
    };
    expect(brightest({})).toEqual({ wave: 0, sent: 18, hot: 0 });
    const some = brightest({ wave: 0.3 }), old = brightest({ old: true });
    expect(some.wave).toBeGreaterThan(0.02);
    expect(some.hot).toBeLessThan(old.hot);
    expect(old.wave).toBeGreaterThan(0.6);
    // The taps from before the motes, untouched.
    expect(old.sent).toBe(0);
    expect(old.hot).toBeGreaterThan(0.2);
  });
});
