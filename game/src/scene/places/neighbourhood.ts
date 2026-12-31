// scene/places/neighbourhood.ts — where the things are that the narrator speaks of in T2 (scene/whereabouts.ts).

import { BROWN_DWARFS, FIELD_STARS, PARTNER, ROCHE_LOBE_HOST, WOLF_RAYET_HOSTS } from '../components/neighbours';
import { OPEN_CLUSTER } from '../components/openClusterStars';
import { SUN_IN_NEIGHBOURHOOD } from '../sceneParams';
import { ball, owned, type Places, type Things } from '../whereabouts';

const OUR_SUN = SUN_IN_NEIGHBOURHOOD.position;
const cluster: Things = () => [ball(OPEN_CLUSTER.center, 0.6 * OPEN_CLUSTER.radius)];

export const places: Places = {
  things: {
    'Binary Partner': () => [ball(PARTNER.position, 0.5)],
    'Roche Lobe Overflow': () => [ball(FIELD_STARS[ROCHE_LOBE_HOST].position, 1.6)],
    'Brown Dwarf': () => [ball(BROWN_DWARFS[0], 0.35)],
    'Peculiar Velocity': () => [ball(OUR_SUN, 2.6)],
    'Open Cluster': cluster,
    'Wolf-Rayet Star': () => [ball(FIELD_STARS[WOLF_RAYET_HOSTS[0]].position, 0.55)],
  },
  heart: (t) => [
    ball(OUR_SUN, 1.6), ball(PARTNER.position, 1.1), ball(BROWN_DWARFS[0], 0.35), ...(owned('Open Cluster') ? cluster(t) : []),
    ...FIELD_STARS.map((s) => ball(s.position, 0.2 + 2 * s.radius)),
  ],
  // Our sun and its partner: the dark behind the letters would put them out.
  kept: () => [ball(OUR_SUN, 1.1), ...(owned('Binary Partner') ? [ball(PARTNER.position, 0.5)] : [])],
};
