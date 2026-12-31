// scene/places/dwarfSpheroidal.ts — where the things are that the narrator speaks of in T3 (scene/whereabouts.ts).

import { alongStream, COMPANIONS, DSPH_RADIUS, STREAMS } from '../components/dwarfStars';
import { at, ball, owned, type Places, type Things } from '../whereabouts';

const cloud: Things = () => [ball([0, 0, 0], 0.72 * DSPH_RADIUS)];
const stream = (name: keyof typeof STREAMS): Things => () => Array.from({ length: 14 }, (_, i) => [alongStream(STREAMS[name], i / 13, at(0, 0, 0)), 0.5 * STREAMS[name].width]);
const companion = (name: keyof typeof COMPANIONS): Things => () => [[at(...COMPANIONS[name].center), COMPANIONS[name].radius]];

const things: Places['things'] = {
  'Population II': cloud, 'RR Lyrae': cloud, 'Velocity Dispersion': cloud, Subhalo: cloud,
  'Orphan Stream': stream('Orphan Stream'), 'Sagittarius Stream': stream('Sagittarius Stream'),
  'Sculptor Dwarf': companion('Sculptor Dwarf'), 'Draco Dwarf': companion('Draco Dwarf'),
};

export const places: Places = {
  things,
  // Every third part of a stream: it is thin, and a line may cross one if it has to.
  heart: (t) => [
    ball([0, 0, 0], 0.5 * DSPH_RADIUS),
    ...[...Object.keys(STREAMS), ...Object.keys(COMPANIONS)].filter(owned).flatMap((name) => things[name](t).filter((_, i) => i % 3 === 0)),
  ],
};
