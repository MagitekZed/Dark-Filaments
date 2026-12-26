// localGroup/farGalaxies.ts — the sky of T6: other galaxies far behind, points and the smallest
// smudges. They stand in groups and threads. However far the eye goes, it comes no nearer to them.

import * as THREE from 'three';
import * as G from '../galaxy/galaxyShaders';
import { PointTable } from '../pointTable';
import { seeded } from '../seeded';
import { inOneStep, paint, put, val } from './paint';

const MANY = 5200, FAR = 2400;
function galaxies(): THREE.BufferGeometry {
  const rand = seeded(909), t = new PointTable();
  for (let i = 0; i < MANY; i++) {
    const z = 2 * rand() - 1, a = 6.28318 * rand(), flat = Math.sqrt(1 - z * z), x = flat * Math.cos(a), y = flat * Math.sin(a), large = rand() ** 14;
    const lumpy = Math.sin(x * 9 + y * 5) * Math.cos(y * 8 - z * 6) + Math.sin(z * 11 + x * 4) * Math.cos(x * 7 - y * 9);
    if (rand() > 0.45 + 0.35 * lumpy) continue;
    const color = rand() < 0.55 ? '#ffdcb8' : rand() < 0.5 ? '#c8d6ff' : '#ffb98c';
    t.add({ x: x * FAR, y: y * FAR, z: z * FAR }, color, 0.05 + 0.35 * rand() ** 4 + 0.3 * large, FAR * (0.0013 + 0.006 * large));
  }
  return t.geometry();
}
export const FAR_POINTS = inOneStep(galaxies);

const VERTEX = G.VS_POINT.replace('vec4 mv = modelViewMatrix * vec4(P, 1.0);', 'vec4 mv = vec4(mat3(modelViewMatrix) * P, 1.0);');
export function createFarGalaxies() {
  const group = new THREE.Group(), uHalfH = val(1), uGain = val(1);
  put(group, new THREE.Points(FAR_POINTS.get(), paint(VERTEX, G.FS_GLOW, { uHalfH, uGain, uMinPx: val(1.6) })));
  return {
    group,
    show(light: number) {
      uGain.value = light;
    },
    sized(half: number) {
      uHalfH.value = half;
    },
  };
}
