// scene/places/galaxy.ts — where the things are that the narrator speaks of in T5 (scene/whereabouts.ts).

import { Euler } from 'three';
import { LOBE, lobeRadius } from '../components/galaxy/fermiBubbles';
import { DISC } from '../components/galaxy/galaxyMath';
import { satelliteAt, SATELLITES } from '../components/galaxy/satellites';
import { GALAXY_VIEW_TILT } from '../sceneParams';
import { at, ball, ring, type Ball, type Places, type Things } from '../whereabouts';

const TILT = new Euler(...GALAXY_VIEW_TILT);
const disc: Things = () => [ball([0, 0, 0], 2.2), ...ring(3.6, 1.1), ...ring(DISC.end - 1.4, 1)].map(([p, r]): Ball => [p.applyEuler(TILT), r]);
/** The upper one, and the far end of the one behind the disc. */
const lobes: Things = () => [0.25, 0.45, 0.65, 0.85, -0.85].map((t): Ball => [at(0, t * LOBE.high, 0).applyEuler(TILT), lobeRadius(Math.abs(t))]);
/** The line comes with the first level. */
const satellite: Things = () => [[satelliteAt(SATELLITES[0]), 1.2 * SATELLITES[0].size[0]]];

export const places: Places = {
  // The bent light is on every side: Dark Matter Halo has no one place.
  things: {
    'Bar Structure': disc, 'Sagittarius A*': disc, 'Galactic Rotation': disc, 'Galactic Fountain': disc,
    'Stellar Halo': disc, 'Galactic Coupling': disc, 'Hot Coronal Halo': disc,
    'Fermi Bubbles': lobes, 'Satellite Galaxies': satellite,
  },
  heart: disc,
};
