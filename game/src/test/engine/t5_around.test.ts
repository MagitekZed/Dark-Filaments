// T5: what stands around the disc (scene/components/galaxy).
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createDarkMatterHalo } from '../../scene/components/galaxy/darkMatterHalo';
import { LOBE, lobeRadius } from '../../scene/components/galaxy/fermiBubbles';
import { sharedUniforms } from '../../scene/components/galaxy/part';
import { DISTANCES, KPC, satelliteAt, SATELLITES } from '../../scene/components/galaxy/satellites';

describe('the small galaxies', () => {
  it('are drawn in their true order, and none farther away than it is', () => {
    const all = SATELLITES.map((s) => DISTANCES[s.name]);
    all.forEach(({ is, drawn }, i) => {
      expect(drawn).toBeLessThanOrEqual(is);
      if (i) expect(is).toBeGreaterThan(all[i - 1].is);
      if (i) expect(drawn).toBeGreaterThanOrEqual(all[i - 1].drawn);
      expect(satelliteAt(SATELLITES[i]).length() * KPC).toBeCloseTo(drawn, 6);
    });
  });
});

describe('the lobes', () => {
  it('leave the center narrow, open, and close at their measured height', () => {
    expect(lobeRadius(0)).toBeLessThan(0.15 * LOBE.wide);
    expect(Math.max(...Array.from({ length: 101 }, (_, i) => lobeRadius(i / 100)))).toBeCloseTo(LOBE.wide, 2);
    expect(lobeRadius(1)).toBe(0);
  });
});

describe('the bent light', () => {
  it('can be touched where it is seen from the eye that saw it last, one light for each', () => {
    const part = createDarkMatterHalo(sharedUniforms()), mesh = part.object.children[0], eye = new THREE.PerspectiveCamera();
    eye.position.set(0, 4, -20);
    eye.lookAt(0, 0, 0);
    eye.updateMatrixWorld();
    mesh.onBeforeRender(null as never, null as never, eye, null as never, null as never, null as never);
    const { spots, lit } = part.touch!, toEye = eye.position.clone().normalize();
    expect(spots()).toHaveLength(lit.value.length);
    spots().forEach(({ at, light }, i) => {
      expect(light).toBe(i);
      expect(Math.abs(at.dot(toEye))).toBeLessThan(1e-6);
      expect(at.length()).toBeGreaterThan(5);
    });
    part.dispose();
  });
});
