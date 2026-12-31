// scene/places/localGroup.ts — where the things are that the narrator speaks of in T6 (scene/whereabouts.ts).

import { Euler, Quaternion, type Vector3 } from 'three';
import { KPC } from '../components/galaxy/satellites';
import { EDGE } from '../components/localGroup/discPoints';
import { DWARFS, DWARFS_AT } from '../components/localGroup/dwarfs';
import { GIANTS } from '../components/localGroup/giants';
import { WISPS } from '../components/localGroup/hydrogen';
import { LARGE_CLOUD_AT, SMALL_CLOUD_AT } from '../components/localGroup/magellanicStream';
import { ANDROMEDA, LARGE_CLOUD, NGC604, SMALL_CLOUD, TRIANGULUM } from '../components/localGroup/members';
import { ANDROMEDA_AT, TRIANGULUM_AT } from '../components/localGroup/places';
import { TIDAL_LINES } from '../components/localGroup/tidalStreams';
import { lieAt, turnedIn } from '../components/localGroup/turning';
import { GALAXY_VIEW_TILT } from '../sceneParams';
import { at, ball, later, levels, low, owned, ring, wide, type Ball, type Places, type Things } from '../whereabouts';
import { ARRIVAL } from '../../ui/narratorQueue';

/** A ring of balls in the disc of one of the large galaxies: how far out, how many, how large. */
const around = (middle: Vector3, lie: Quaternion, radius: number, count: number, reach: number): Ball[] =>
  ring(radius, reach, count).map(([p]) => [p.applyQuaternion(lie).add(middle), reach]);
const OURS_LIES = new Quaternion().setFromEuler(new Euler(...GALAXY_VIEW_TILT));
const ours = (): Ball[] => [...around(at(0, 0, 0), OURS_LIES, 2.4, 10, 1.6), ...around(at(0, 0, 0), OURS_LIES, 4.2, 14, 0.9)];
/** Seen from beyond Andromeda it leans, so in a low window one ball would take twice the room it does. */
const triangulum = (): Ball[] => [[TRIANGULUM_AT, 3], ...around(TRIANGULUM_AT, TRIANGULUM.lie, 4.1, 12, 1.4)];
/** The small galaxies that were bought. */
const dwarfs = (): Ball[] => DWARFS_AT.slice(0, levels()['Dwarf Galaxies'] ?? 0).map((p, i) => [p, 0.9 * DWARFS[i].half]);
/** `rim`: how far a line keeps off its outermost arms. */
const andromeda = (rim: number): Things => () => (wide && !low ? [[ANDROMEDA_AT, 6], ...around(ANDROMEDA_AT, ANDROMEDA.lie, 9.5, 14, rim)] : []);
/** The first three lines speak of Andromeda, or of its light. On a wide window there is room beside it. A
 *  phone has none. Held upright, the first one stands beside its cloud and the others hang where they can.
 *  Held sideways, all three do. */
const besideAndromeda = andromeda(3.2);
const firstWisp: Things = () => [[WISPS[0].at, 1.3 * WISPS[0].size]];
const bothClouds = (large: number, small: number): Things => () => [[LARGE_CLOUD_AT, large], [SMALL_CLOUD_AT, small]];
/** It goes round with Triangulum. */
const ngc604: Things = () => [[at(NGC604.x, 0, NGC604.z).multiplyScalar(TRIANGULUM.reach / KPC / EDGE).applyQuaternion(lieAt(TRIANGULUM.lie, turnedIn('triangulum', later))).add(TRIANGULUM_AT), 1.4]];

export const places: Places = {
  // Each line comes with the first level. That of Andromeda has a place of its own (spotFor in ui/linePlace.ts).
  things: {
    'Local Group Coupling': (t) => (wide ? besideAndromeda(t) : firstWisp(t)), 'Circumgalactic Medium': besideAndromeda, 'Classical Novae': besideAndromeda,
    // When the view rests already. In its larger letters it may come nearer.
    [ARRIVAL]: andromeda(2.2),
    'Magellanic Clouds': bothClouds(3.4, 2.4), 'Magellanic Stream': bothClouds(2.2, 2.2),
    'Dwarf Galaxies': () => [[DWARFS_AT[0], 1.2 * DWARFS[0].half]],
    Triangulum: triangulum, 'NGC 604': ngc604,
    // On a phone its faint end runs through the one dark place that has room for the line.
    'Tidal Streams': () => TIDAL_LINES[0].line.slice(0, wide ? 5 : 3).map((p) => [p, 0.9]),
    'Council of Giants': () => [[GIANTS[0].at, GIANTS[0].reach]],
  },
  // A line about NGC 604 may lie over the galaxy that is in. That of the small galaxies says "like this
  // one", and on a phone there is room beside it only on Andromeda's dim rim.
  heart: (_, of) => [
    ...(of === 'Dwarf Galaxies' && (!wide || low) ? [[ANDROMEDA_AT, 2.5] as const] : [[ANDROMEDA_AT, 4] as const, ...around(ANDROMEDA_AT, ANDROMEDA.lie, 5, 10, 3)]),
    // Still pale, it counts where there is room beside it.
    ...(owned('Triangulum') || wide ? [[TRIANGULUM_AT, 3] as const] : []),
    ...(owned('Triangulum') && of !== 'NGC 604' ? around(TRIANGULUM_AT, TRIANGULUM.lie, 4.4, 10, 1.6) : []),
    ...around(LARGE_CLOUD_AT, LARGE_CLOUD.lie, 1.6, 8, 1.8), ...around(SMALL_CLOUD_AT, SMALL_CLOUD.lie, 1.1, 6, 1.3), ...dwarfs(),
  ],
  // Ours, which is so small that a line over it puts it out, and the bright middles of the two others. Only for
  // the line of the small galaxies it is more to stand beside its own, and that of NGC 604 may lie over the
  // galaxy that is in. The last words of the arrival's are "There is the other.": on a wide window it keeps well
  // away from ours and from pale Triangulum, or they would seem to be meant.
  kept: (of) => [
    ...ours(), ...(of === 'Dwarf Galaxies' ? [] : [[ANDROMEDA_AT, 2] as const]),
    ...(owned('Triangulum') && of !== 'NGC 604' ? [[TRIANGULUM_AT, 2] as const] : []),
    ...(of === ARRIVAL && wide ? [ball([0, 0, 0], 9), [TRIANGULUM_AT, 5] as const] : []),
  ],
};
