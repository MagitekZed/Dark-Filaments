// T5: what is owned decides how far each part of the galaxy is there (scene/components/galaxy).
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { UPGRADES } from '../../engine/data';
import { createParts } from '../../scene/components/galaxy/parts';
import { satelliteAt, SATELLITES } from '../../scene/components/galaxy/satellites';
import { comesWith, fullness, t5Look, T5Shown, TOP, type T5Part } from '../../scene/components/galaxy/t5Look';
import { sceneParamsForTier } from '../../scene/sceneParams';
import { places } from '../../scene/places/galaxy';
import { lookThrough, whereabouts } from '../../scene/whereabouts';

const T5 = UPGRADES.filter((u) => u.tier === 5);
/** The disc itself changes with these (components/Galaxy.tsx). */
const IN_THE_DISC = ['Bar Structure', 'Sagittarius A*'];
const MANY: Record<string, T5Part> = { 'Galactic Rotation': 'rotation', 'Stellar Halo': 'halo', 'Galactic Coupling': 'gas', 'Galactic Fountain': 'fountain' };

describe('t5Look', () => {
  it('every other upgrade of T5 changes something with its first level, and only its own part', () => {
    for (const { name } of T5) {
      const changed = Object.entries(t5Look({ [name]: 1 })).filter(([, v]) => v > 0);
      expect(changed.length, name).toBe(IN_THE_DISC.includes(name) ? 0 : 1);
    }
  });

  it('counts no level the engine does not sell', () => {
    for (const [name, part] of Object.entries(MANY)) {
      expect(TOP[part]).toBe(T5.find((u) => u.name === name)!.maxLevels);
      expect(t5Look({ [name]: 1000 })[part]).toBe(TOP[part]);
    }
  });

  it('has one small galaxy for each level the engine sells', () => {
    expect(SATELLITES.length).toBe(TOP.satellites);
  });
});

describe('comesWith', () => {
  it('brings something with every level, in order, and more of it early', () => {
    for (const part of Object.values(MANY)) {
      const comes = comesWith(part, 20, 20 + 3 * TOP[part]), at = (level: number) => comes.filter((l) => l === level).length;
      expect(comes).toHaveLength(20 + 3 * TOP[part]);
      expect(at(1)).toBe(20);
      for (let l = 2; l <= TOP[part]; l++) expect(at(l), `${part} ${l}`).toBeGreaterThanOrEqual(1);
      expect(comes).toEqual([...comes].sort((a, b) => a - b));
      expect(comes.filter((l) => l <= TOP[part] / 2).length).toBeGreaterThan(comes.length * 0.6);
    }
  });

  it('has one for every level even if there are hardly more pieces than levels', () => {
    expect(new Set(comesWith('fountain', 3, TOP.fountain + 2)).size).toBe(TOP.fountain);
  });
});

describe('fullness', () => {
  it('goes from 0 to 1 without a jump', () => {
    expect(fullness('gas', 0)).toBe(0);
    expect(fullness('gas', TOP.gas)).toBeCloseTo(1, 9);
    for (let l = 0; l < TOP.gas; l += 0.1) expect(fullness('gas', l + 0.1) - fullness('gas', l)).toBeLessThan(0.05);
  });
});

describe('T5Shown', () => {
  const run = (shown: T5Shown, levels: Record<string, number>, seconds: number) => {
    for (let t = 0; t < seconds; t += 0.05) shown.step(levels, 0.05);
  };

  it('has what a save brought along from the first frame, and none of it is new', () => {
    const shown = new T5Shown(), owned = { 'Fermi Bubbles': 1, 'Stellar Halo': 12, 'Satellite Galaxies': 3 };
    shown.step(owned, 0.016);
    expect(shown.look.bubbles).toEqual({ now: 1, settled: 1 });
    expect(shown.look.halo).toEqual({ now: 12, settled: 12 });
    expect(shown.look.satellites.now).toBe(3);
  });

  it('lets come what is bought, and it is new for a while', () => {
    const shown = new T5Shown();
    shown.step({}, 0.016);
    run(shown, { 'Dark Matter Halo': 1, 'Galactic Rotation': 2 }, 2);
    expect(shown.look.bent.now).toBeGreaterThan(0.15);
    expect(shown.look.bent.now).toBeLessThan(0.2);
    expect(shown.look.rotation.now).toBeGreaterThan(1.8);
    expect(shown.look.rotation.settled).toBeLessThan(0.7);
    run(shown, { 'Dark Matter Halo': 1, 'Galactic Rotation': 2 }, 30);
    expect(shown.look.bent.now).toBe(1);
    expect(shown.look.rotation).toEqual({ now: 2, settled: 2 });
  });

  it('forgets what is lost at once', () => {
    const shown = new T5Shown();
    shown.step({ 'Fermi Bubbles': 1 }, 0.016);
    shown.step({}, 0.016);
    expect(shown.look.bubbles.now).toBe(0);
  });
});

/** Where the view is while it sways, `right` and `up` from -1 to 1 (scene/cameraRig.tsx). */
function eyeOf(aspect: number, right = 0, up = 0): THREE.PerspectiveCamera {
  const sway = sceneParamsForTier(5).cameraSway!, { position, target, fov } = sway[aspect > 1 ? 'wide' : 'tall'], eye = new THREE.PerspectiveCamera(fov, aspect, 0.1, 1000);
  const middle = new THREE.Vector3(...target), from = new THREE.Spherical().setFromVector3(new THREE.Vector3(...position).sub(middle));
  from.theta += right * sway.azimuth.degrees * THREE.MathUtils.DEG2RAD;
  from.phi -= up * sway.elevation.degrees * THREE.MathUtils.DEG2RAD;
  eye.position.setFromSpherical(from).add(middle);
  eye.lookAt(middle);
  eye.updateMatrixWorld();
  return eye;
}

describe('the parts of T5', () => {
  it('are all built, each hung where it belongs', () => {
    const parts = createParts(), names = (['sky', 'axis', 'disc'] as const).map((w) => parts.those(w).map((o) => o.name).sort());
    expect(names).toEqual([
      ['dark-matter-halo', 'hot-coronal-halo', 'satellite-galaxies'], ['fermi-bubbles', 'stellar-halo'], ['galactic-fountain', 'galactic-rotation', 'handful', 'outer-gas'],
    ]);
    parts.dispose();
  });

  it.each([['wide', 16 / 9], ['tall', 412 / 915]])('all five small galaxies stay in a %s window while the view sways', (_, aspect) => {
    for (const right of [-1, -0.5, 0, 0.5, 1]) {
      for (const up of [-1, 0, 1]) {
        const eye = eyeOf(aspect, right, up);
        for (const s of SATELLITES) {
          const p = satelliteAt(s).project(eye);
          expect(Math.max(Math.abs(p.x), Math.abs(p.y)), s.name).toBeLessThan(0.97);
          expect(p.z, s.name).toBeLessThan(1);
        }
      }
    }
  });

  it('a line about each finds its thing, but for the one that is everywhere', () => {
    lookThrough({ tier: 5, camera: eyeOf(16 / 9), clock: new THREE.Clock(), places });
    for (const { name } of T5) expect(whereabouts(name, 1280, 720).thing.length > 0, name).toBe(name !== 'Dark Matter Halo');
    lookThrough(null);
  });
});
