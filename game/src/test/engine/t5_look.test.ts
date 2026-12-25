// T5: what is owned decides how far each part of the galaxy is there (scene/components/galaxy).
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { UPGRADES } from '../../engine/data';
import { createParts } from '../../scene/components/galaxy/parts';
import { satelliteAt, SATELLITES } from '../../scene/components/galaxy/satellites';
import { SATELLITE_LEVELS, t5Look, T5Shown, type T5Part } from '../../scene/components/galaxy/t5Look';
import { sceneParamsForTier } from '../../scene/sceneParams';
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

  it('each of the first ten levels shows, and none makes the picture poorer', () => {
    for (const [name, part] of Object.entries(MANY)) {
      const { maxLevels } = T5.find((u) => u.name === name)!;
      for (let l = 1; l <= maxLevels; l++) {
        const more = t5Look({ [name]: l })[part] - t5Look({ [name]: l - 1 })[part];
        expect(more, `${name} ${l}`).toBeGreaterThanOrEqual(l <= 10 ? 0.02 : 0);
      }
      expect(t5Look({ [name]: 99 })[part]).toBeCloseTo(1, 9);
    }
  });

  it('has one small galaxy for each level the engine sells', () => {
    expect(SATELLITES.length).toBe(SATELLITE_LEVELS);
    expect(T5.find((u) => u.name === 'Satellite Galaxies')!.maxLevels).toBe(SATELLITE_LEVELS);
  });
});

describe('T5Shown', () => {
  const run = (shown: T5Shown, levels: Record<string, number>, seconds: number) => {
    for (let t = 0; t < seconds; t += 0.05) shown.step(levels, 0.05);
  };

  it('has what a save brought along from the first frame, and notices none of it', () => {
    const shown = new T5Shown(), owned = { 'Fermi Bubbles': 1, 'Stellar Halo': 12, 'Satellite Galaxies': 3 };
    shown.step(owned, 0.016);
    expect(shown.look.bubbles).toEqual({ now: 1, before: 1, notice: 0 });
    expect(shown.look.halo.now).toBe(t5Look(owned).halo);
    expect(shown.look.satellites.now).toBe(3);
  });

  it('lets come what is bought, and gives it more light at first', () => {
    const shown = new T5Shown();
    shown.step({}, 0.016);
    run(shown, { 'Dark Matter Halo': 1, 'Galactic Rotation': 2 }, 1);
    expect(shown.look.bent.now).toBeGreaterThan(0.05);
    expect(shown.look.bent.now).toBeLessThan(0.2);
    expect(shown.look.rotation.before).toBe(0);
    expect(shown.look.rotation.notice).toBeGreaterThan(0.9);
    run(shown, { 'Dark Matter Halo': 1, 'Galactic Rotation': 2 }, 30);
    expect(shown.look.bent.now).toBe(1);
    expect(shown.look.rotation).toEqual({ now: t5Look({ 'Galactic Rotation': 2 }).rotation, before: 0, notice: 0 });
  });

  it('forgets what is lost at once', () => {
    const shown = new T5Shown();
    shown.step({ 'Fermi Bubbles': 1 }, 0.016);
    shown.step({}, 0.016);
    expect(shown.look.bubbles.now).toBe(0);
  });
});

function eyeOf(aspect: number): THREE.PerspectiveCamera {
  const { position, target, fov } = sceneParamsForTier(5).cameraSway![aspect > 1 ? 'wide' : 'tall'], eye = new THREE.PerspectiveCamera(fov, aspect, 0.1, 1000);
  eye.position.set(...position);
  eye.lookAt(...target);
  eye.updateMatrixWorld();
  return eye;
}

describe('the parts of T5', () => {
  it('are all built, each hung where it belongs', () => {
    const parts = createParts(), names = (['sky', 'axis', 'disc'] as const).map((w) => parts.those(w).map((o) => o.name).sort());
    expect(names).toEqual([
      ['dark-matter-halo', 'hot-coronal-halo', 'satellite-galaxies'], ['fermi-bubbles', 'stellar-halo'], ['galactic-fountain', 'galactic-rotation', 'outer-gas'],
    ]);
    parts.dispose();
  });

  it.each([['wide', 16 / 9], ['tall', 412 / 915]])('all five small galaxies are in a %s window', (_, aspect) => {
    const eye = eyeOf(aspect);
    for (const s of SATELLITES) {
      const p = satelliteAt(s).project(eye);
      expect(Math.max(Math.abs(p.x), Math.abs(p.y)), s.name).toBeLessThan(0.97);
      expect(p.z, s.name).toBeLessThan(1);
    }
  });

  it('a line about each finds its thing, but for the one that is everywhere', () => {
    lookThrough({ tier: 5, camera: eyeOf(16 / 9), clock: new THREE.Clock() });
    for (const { name } of T5) expect(whereabouts(name, 1280, 720).thing.length > 0, name).toBe(name !== 'Dark Matter Halo');
    lookThrough(null);
  });
});
