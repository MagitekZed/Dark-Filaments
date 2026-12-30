// trial/picture — the web as gravity makes it. Every light on the thread has truly come out of the mist beside it (make/web.mjs).
//
//   web.ts      what has fallen where: the lights, the knots, the threads      path.ts      where a light is right now, and
//   gas.ts      all matter as thin gas                                                      what the snap leaves of it
//   galaxies.ts a part of it as galaxies                                       strands.ts   how the threads are wound
//   lines.ts    a fine line along each strand                                  runners.ts   galaxies that run along them; we

import * as THREE from 'three';
import { disposeOf, put, val } from '../../scene/components/localGroup/paint';
import { seeded } from '../../scene/components/seeded';
import { circle, find, whereOf, type Dark, type Shines } from '../find';
import { FRAMING, type Framing, type Picture, type Show } from '../scene';
import { createGalaxies } from './galaxies';
import { createGas } from './gas';
import { createLines } from './lines';
import { balance, fallen, front, hanging, hasGone, isOut, tellPath } from './path';
import { createRunners } from './runners';
import { besideOurs, strands, strandTexture } from './strands';
import { ALL, AROUND, lights, OURS, SHAPLEY, TOUCHABLE, US } from './web';

/** Perseus lies below us and has to be seen over the open list and its label. */
export const framing: Framing = { ...FRAMING, down: [0.12, 0.93] };
export const bloom = { strength: 0.3, radius: 0.45, threshold: 0.7 };

const GALAXIES = 120000;

/** So far matter has to have fallen for a finger to find a knot or a thread there. Before that it is mist. */
const FORMED = 0.6;
/** Whether something is seen at a place: it has come there, and has not gone out with Shapley or our thread. What was ours itself
 *  is found also in the dark. */
export const shinesFor = ({ pull, shapley, dark }: Pick<Show, 'pull' | 'shapley' | 'dark'>): Shines => (name, at) => {
  if (name === US.name) return true;
  if (fallen(at, pull) < FORMED) return false;
  if (OURS.includes(name)) return true;
  const to = front(dark), s = besideOurs(at);
  return s !== -2 && hanging(at, shapley, to) > 0.5 && !(s >= 0 && isOut(Math.round(s * (ALL.path.length - 1)), shapley, to));
};

const breathe = () => new Promise<void>((go) => setTimeout(go));

export async function create(): Promise<Picture> {
  const { many, places, what, more, inKnots } = await lights(seeded(5), breathe);
  balance(inKnots);
  const geometry = new THREE.BufferGeometry(), four = new THREE.InterleavedBuffer(places, 16), two = [what, more];
  ['aA', 'aB', 'aC', 'aD'].forEach((name, i) => geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(four, 4, 4 * i, true)));
  ['aWhat', 'aMore'].forEach((name, i) => geometry.setAttribute(name, new THREE.BufferAttribute(two[i], 4, true)));
  geometry.setDrawRange(0, many);
  await breathe();
  const wound = strands(), uStrands = val(strandTexture(wound));
  await breathe();
  const gas = createGas(geometry), galaxies = createGalaxies(geometry, Math.min(many, GALAXIES)), lines = createLines(wound, uStrands), runners = createRunners(wound, uStrands), root = new THREE.Group();
  root.add(gas.mesh);
  put(root, lines.mesh, 1);
  put(root, galaxies.points, 2);
  put(root, runners.points, 3);

  const dark = (show: Show): Dark => {
    const to = front(show.dark);
    return (name, i = 0) => (name === SHAPLEY.name ? hasGone(SHAPLEY.at, show.shapley) : name === ALL.name && isOut(i, show.shapley, to));
  };
  return {
    root,
    update(show) {
      tellPath(show);
      lines.update();
      galaxies.update();
      runners.update(show);
    },
    touch(under, show) {
      const touched = find(TOUCHABLE, under, dark(show), shinesFor(show)), goal = touched.way.at(-1) ?? touched.at;
      return { ...touched, lost: show.shapley < 1 && goal.distanceTo(SHAPLEY.at) < SHAPLEY.reach };
    },
    where(under, show) {
      const shines = shinesFor(show);
      return whereOf(under, SHAPLEY, US, ALL, dark(show), AROUND.flatMap(({ name, path }) => path.filter((at) => shines(name, at)).map((at) => circle(under, at, 0.15))));
    },
    dispose() {
      gas.dispose();
      galaxies.dispose();
      geometry.dispose();
      disposeOf(lines.mesh);
      disposeOf(runners.points);
      uStrands.value.dispose();
    },
  };
}
