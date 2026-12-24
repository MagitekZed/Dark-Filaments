// T2: the stars around the player's sun, and where the camera goes among them.
import { describe, it, expect } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { BROWN_DWARFS, FIELD_STARS, motionOf, MOVING_GROUP, ROCHE_LOBE_HOST, SUN_MOTION, WOLF_RAYET_HOSTS } from '../../scene/components/neighbours';
import { OPEN_CLUSTER } from '../../scene/components/openClusterStars';
import { neighbourhoodFraming, SUN_IN_NEIGHBOURHOOD } from '../../scene/sceneParams';
import { UPGRADES } from '../../engine/data';

// Phone, tablet upright, tablet lying down, monitor, phone lying down.
const SHAPES = [0.45, 0.75, 1.33, 1.78, 2.16];

/** The camera at 360 points of its ring, for one screen shape. */
function ring(aspect: number): PerspectiveCamera[] {
  const { fov, baseDistance, height, lookAtY, center = [0, 0] } = neighbourhoodFraming(aspect);
  return Array.from({ length: 360 }, (_, i) => {
    const a = (i / 180) * Math.PI;
    const camera = new PerspectiveCamera(fov, aspect, 0.1, 1000);
    camera.position.set(center[0] + Math.sin(a) * baseDistance, height, center[1] + Math.cos(a) * baseDistance);
    camera.lookAt(center[0], lookAtY, center[1]);
    camera.updateMatrixWorld();
    return camera;
  });
}

describe('the T2 neighbourhood', () => {
  it.each(SHAPES)('keeps every star several units away from the camera at aspect %s', (aspect) => {
    const cameras = ring(aspect);
    for (const star of FIELD_STARS) {
      const at = new Vector3(...star.position);
      const nearest = Math.min(...cameras.map((c) => c.position.distanceTo(at)));
      expect(nearest, `star at ${star.position}`).toBeGreaterThan(4);
    }
  });

  it.each(SHAPES)('has what is bought beside the sun in the picture all the way round at aspect %s', (aspect) => {
    const beside = {
      'the sun': SUN_IN_NEIGHBOURHOOD.position,
      'the first Wolf-Rayet star': FIELD_STARS[WOLF_RAYET_HOSTS[0]].position,
      'the first Brown Dwarf': BROWN_DWARFS[0],
      'the Roche lobe pair': FIELD_STARS[ROCHE_LOBE_HOST].position,
      'the open cluster': OPEN_CLUSTER.center,
    };
    for (const camera of ring(aspect)) {
      for (const [name, position] of Object.entries(beside)) {
        const seen = new Vector3(...position).project(camera);
        expect(Math.max(Math.abs(seen.x), Math.abs(seen.y)), name).toBeLessThan(0.9);
      }
    }
  });

  it('has a star for every Wolf-Rayet level, and only real stars in its lists', () => {
    expect(WOLF_RAYET_HOSTS.length).toBe(UPGRADES.find((u) => u.name === 'Wolf-Rayet Star')!.maxLevels);
    for (const i of [...WOLF_RAYET_HOSTS, ...MOVING_GROUP, ROCHE_LOBE_HOST]) expect(FIELD_STARS[i]).toBeDefined();
  });
});

describe('the motions of its stars', () => {
  const stars = FIELD_STARS.map((_, i) => i);
  /** 1 for the same way, -1 for the opposite. */
  const alike = (a: number, b: number, kinematics: number, group: boolean) =>
    new Vector3(...motionOf(a, kinematics, group)!.way).dot(new Vector3(...motionOf(b, kinematics, group)!.way));

  it('do not show before they have been measured, and are drawn out farther at every level', () => {
    for (const i of stars) {
      expect(motionOf(i, 0, false)).toBeNull();
      for (const group of [false, true]) {
        for (let level = 1; level < 99; level++) expect(motionOf(i, level + 1, group)!.length).toBeGreaterThan(motionOf(i, level, group)!.length);
      }
    }
  });

  it('all differ, until the Moving Group is bought: then its seven are one, and longer', () => {
    for (const a of stars) for (const b of stars) if (a < b) expect(alike(a, b, 20, false)).toBeLessThan(0.98);
    for (const a of MOVING_GROUP) {
      for (const b of stars) {
        if (MOVING_GROUP.includes(b)) expect(alike(a, b, 0, true)).toBeCloseTo(1);
        else expect(alike(a, b, 20, true)).toBeLessThan(0.8);
      }
      for (const level of [1, 40, 99]) expect(motionOf(a, level, true)!.length).toBeGreaterThan(motionOf(a, level, false)!.length);
    }
  });

  it.each(SHAPES)('of the Moving Group can be seen from all around, and are not taken for the sun\'s, at aspect %s', (aspect) => {
    const way = new Vector3(...motionOf(MOVING_GROUP[0], 1, true)!.way), sun = new Vector3(...SUN_MOTION.way), sight = new Vector3();
    for (const camera of ring(aspect)) expect(Math.abs(way.dot(camera.getWorldDirection(sight)))).toBeLessThan(0.9);
    expect(Math.abs(way.dot(sun))).toBeLessThan(0.5);
  });
});
