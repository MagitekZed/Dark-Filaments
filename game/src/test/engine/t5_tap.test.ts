// T5: what a tap touches, how that answers, and the wave it sends through the disc.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { globularAt, inGalaxy, SGR_B2 } from '../../scene/components/arm/armMath';
import type { GalaxyLook } from '../../scene/components/galaxy/createGalaxy';
import { pinkRegions } from '../../scene/components/galaxy/galaxyBuffers';
import { BAR_ANGLE, mainArmPoint } from '../../scene/components/galaxy/galaxyMath';
import { createParts } from '../../scene/components/galaxy/parts';
import { satelliteAt, SATELLITES } from '../../scene/components/galaxy/satellites';
import { T5Shown, TOP } from '../../scene/components/galaxy/t5Look';
import { acrossArm, DiscAnswers, dustAcross, whatIsTouched, type Touch, type Touchable } from '../../scene/components/galaxy/tapTouches';
import { carried, DiscWaves } from '../../scene/components/galaxy/tapWaves';
import { GALAXY_VIEW_TILT, sceneParamsForTier } from '../../scene/sceneParams';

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
      answers.answer({ what: 'arm' }, new THREE.Vector3(3, 0, 1));
      answers.answer({ what: 'bar' }, new THREE.Vector3(Math.cos(BAR_ANGLE), 0, Math.sin(BAR_ANGLE)));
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

  it('sends light along the bar to the middle, where the ring lights; with less movement it stays', () => {
    const tip = new THREE.Vector3(1.8 * Math.cos(BAR_ANGLE), 0, 1.8 * Math.sin(BAR_ANGLE)), brightest = (a: DiscAnswers) => a.blobs.indexOf(Math.max(...a.blobs));
    for (const still of [false, true]) {
      const answers = new DiscAnswers();
      answers.answer({ what: 'bar' }, tip);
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

describe('DiscWaves', () => {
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
  const frame = { bufferHeight: H, pixelRatio: 1, outside: 1, turn: TURN, dt: DT, seconds: DT, sceneClock: 5, disc: ALL, still: false };
  const owned = { 'Satellite Galaxies': 5, 'Fermi Bubbles': 1, 'Hot Coronal Halo': 1, 'Galactic Coupling': TOP.gas };

  it('lights a small galaxy, and more quietly the disc; the hot gas answers once the wave is at the rim', () => {
    const parts = createParts(), shown = new T5Shown(), { uWave } = parts.light.uniforms;
    const lit = (name: string) => {
      const u = (parts.those('sky').find((o) => o.name === name)!.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>).material.uniforms;
      return u.uLit.value as number[];
    };
    const step = (n: number) => { for (let i = 0; i < n; i++) parts.update({ ...frame, look: shown.look }); };
    shown.step(owned, DT);
    step(1);
    const [x, y] = onScreen(satelliteAt(SATELLITES[1]));
    parts.touch({ screenX: x, screenY: y, touch: false }, eye, W, H);
    step(9);
    expect(lit('satellite-galaxies')[1]).toBeGreaterThan(0.7);
    expect(lit('satellite-galaxies')[0]).toBe(0);
    expect(uWave.value[0].w).toBeGreaterThan(0.5);
    expect(uWave.value[0].w).toBeLessThan(0.9);
    step(60);
    expect(lit('hot-coronal-halo')[0]).toBeGreaterThan(0.2);
    step(600);
    expect(lit('hot-coronal-halo')[0]).toBeLessThan(0.01);
    expect(parts.light.uniforms.uAnswers.value).toBe(0);
    parts.dispose();
  });
});
