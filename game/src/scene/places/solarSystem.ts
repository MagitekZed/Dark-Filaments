// scene/places/solarSystem.ts — where the things are that the narrator speaks of in T1 (scene/whereabouts.ts).

import { NEPTUNE, neptuneAngle, PLUTO_PATH, plutoAnomaly, pointOn, roundPath } from '../components/solar/orbits';
import { EARTH, orbitAngle } from '../components/solar/planets';
import { BELTS } from '../components/solar/touches';
import { at, ball, ring, type Places, type Things } from '../whereabouts';

const earth: Things = (t) => [[pointOn(roundPath(EARTH.orbitRadius), orbitAngle(EARTH, t), at(0, 0, 0)), 1.1]];
const sun: Things = () => [ball([0, 0, 0], 2.4)];

export const places: Places = {
  things: {
    'Solar Wind': sun, 'First Photons': sun,
    'Asteroid Belt': () => ring(BELTS[0].radius, 0.6),
    'Stellar Coupling': earth, Magnetosphere: earth,
    'Orbital Resonance': (t) => [
      [pointOn(roundPath(NEPTUNE.radius), neptuneAngle(t), at(0, 0, 0)), 0.6],
      [pointOn(PLUTO_PATH, plutoAnomaly(t), at(0, 0, 0)), 0.4],
    ],
  },
  heart: sun,
};
