// scene/places/arm.ts — where the things are that the narrator speaks of in T4 (scene/whereabouts.ts).

import { armLook } from '../components/arm/armLook';
import { armPoint, globularAt, SGR_B2 } from '../components/arm/armMath';
import { CLOUDS } from '../components/arm/createArm';
import { at, ball, levels, owned, type Ball, type Places, type Things } from '../whereabouts';

const bulge: Things = () => [ball([0, 0, 0], armLook(levels()).bulge.radius)];
const arm: Things = () => Array.from({ length: 24 }, (_, i): Ball => {
  const s = -30 + i * 5;
  return [at(...armPoint(s, 0.2)), 0.125 * (58 - s * 0.34)];
});

export const places: Places = {
  things: {
    'Dust Lane Density': arm, 'HII Region': arm, 'Proper Motion': arm, 'Spiral Density Wave': arm,
    'High-Velocity Cloud': () => [ball(CLOUDS[0].at, 3)],
    'Galactic Bulge': bulge, 'Active Nucleus': bulge,
    'Sagittarius B2': () => [ball(SGR_B2, 2.2)],
    'Globular Cluster': (t) => [ball(globularAt(t), 2.8)],
  },
  heart: (t) => [...bulge(t), ...arm(t), ...(owned('Globular Cluster') ? [ball(globularAt(t), 2.2)] : [])],
};
