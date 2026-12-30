// trial/picture — the web as gravity makes it. Every light on the thread has truly come out of the mist beside it (make/web.mjs).
//
//   web.ts      what has fallen where: the lights, the knots, the threads      path.ts      where a light is right now, and
//   gas.ts      all matter as thin gas                                                      what the snap leaves of it
//   galaxies.ts a part of it as galaxies                                       strands.ts   how the threads are wound
//   lines.ts    a fine line along each strand                                  runners.ts   galaxies that run along them; we
//   mist.ts     what a hand has taken of the mist                              groups.ts    the group that falls into a knot
//   ember.ts    the last light, when all of this has gone

import * as THREE from 'three';
import { disposeOf, put, val } from '../../scene/components/localGroup/paint';
import { seeded } from '../../scene/components/seeded';
import { circle, find, whereOf, type Dark, type Moves, type Shines } from '../find';
import { flows, FRAMING, type Framing, type Picture, type Show } from '../scene';
import { createEmber } from './ember';
import { createGalaxies } from './galaxies';
import { createGas } from './gas';
import { createGroups, wayOf } from './groups';
import { createLines } from './lines';
import { Mist } from './mist';
import { balance, drawnAway, edge, fallen, front, hanging, hasGone, isOut, outOfReach, shared, tellPath } from './path';
import { createRunners } from './runners';
import { besideOurs, strands, strandTexture } from './strands';
import { ALL, AROUND, KNOTS, lights, OURS, SHAPLEY, TOUCHABLE, US, WOUND } from './web';

/** Perseus lies below us and has to be seen over the open list and its label. */
export const framing: Framing = { ...FRAMING, down: [0.12, 0.93] };
export const bloom = { strength: 0.3, radius: 0.45, threshold: 0.7 };

const GALAXIES = 120000;
/** In points: a group is easily caught. */
const CATCHES = 48;

/** So far matter has to have fallen for a finger to find a knot or a thread there. Before that it is mist. */
const FORMED = 0.6;
/** A mote is under way for so long that the edge of what is left (edge()) comes in by so much of its way meanwhile. */
const MEANWHILE = 0.12;
/** Whether something is seen at a place: it has come there, and has not gone out with what is far away, with Shapley or with our thread.
 *  What was ours itself is found also in the dark. */
export const shinesFor = ({ pull, shapley, dark, far }: Pick<Show, 'pull' | 'shapley' | 'dark' | 'far'>): Shines => (name, at) => {
  if (name === US.name) return true;
  if (fallen(at, pull) < FORMED) return false;
  if (OURS.includes(name)) return true;
  const to = front(dark), s = besideOurs(at);
  return s !== -2 && hanging(at, shapley, to, edge(far)) > 0.5 && !(s >= 0 && isOut(Math.round(s * (ALL.path.length - 1)), shapley, to));
};

const breathe = () => new Promise<void>((go) => setTimeout(go));

export async function create(): Promise<Picture> {
  const all = await lights(seeded(5), breathe), { many, places, what, more, inKnots } = all, mist = new Mist(all);
  balance(inKnots);
  await mist.learn(breathe);
  shared.uHand.value = mist.texture;
  const geometry = new THREE.BufferGeometry(), four = new THREE.InterleavedBuffer(places, 16), two = [what, more];
  ['aA', 'aB', 'aC', 'aD'].forEach((name, i) => geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(four, 4, 4 * i, true)));
  ['aWhat', 'aMore'].forEach((name, i) => geometry.setAttribute(name, new THREE.BufferAttribute(two[i], 4, true)));
  geometry.setDrawRange(0, many);
  await breathe();
  const wound = strands(), uStrands = val(strandTexture(wound));
  await breathe();
  const gas = createGas(geometry), galaxies = createGalaxies(geometry, Math.min(many, GALAXIES)), lines = createLines(wound, uStrands), runners = createRunners(wound, uStrands), groups = createGroups(), ember = createEmber(), web = new THREE.Group(), root = new THREE.Group();
  web.add(gas.mesh);
  put(web, lines.mesh, 1);
  put(web, galaxies.points, 2);
  put(web, runners.points, 3);
  put(web, groups.points, 4);
  root.add(web);
  put(root, ember.points);

  const dark = (show: Show): Dark => {
    const to = front(show.dark);
    return (name, i = 0) => (name === SHAPLEY.name ? hasGone(SHAPLEY.at, show.shapley) : name === ALL.name && isOut(i, show.shapley, to));
  };
  const movesFor = ({ away }: Show): Moves => (at) => drawnAway(at, away);
  return {
    root,
    update(show) {
      web.visible = !show.ember;
      ember.points.visible = !!show.ember;
      ember.update(show.ember);
      mist.step(show.dt, show);
      tellPath(show);
      lines.update();
      galaxies.update();
      runners.update(show);
      groups.update(show);
    },
    touch(under, show) {
      const group = show.group && groups.middle(show.group, show.less);
      if (group && under.see(group).away <= CATCHES) return { what: 'group', name: 'group', at: group, way: [] };
      const touched = find(TOUCHABLE, under, dark(show), shinesFor(show), movesFor(show), show.tap && flows(show.streams) ? { width: show.width, height: show.height, web: { knots: KNOTS, threads: WOUND } } : null), goal = touched.way.at(-1) ?? touched.at;
      const toShapley = goal.distanceTo(drawnAway(SHAPLEY.at, show.away)) < SHAPLEY.reach;
      return { ...touched, lost: toShapley ? show.shapley < 1 : outOfReach(goal, edge(Math.min(1, show.far + MEANWHILE))) > 0 };
    },
    thin(under, reach, show) {
      const left = mist.tap(under, reach, show);
      // A still picture has no time in which it could follow.
      if (!show.dt) mist.step(1, show, true);
      return left;
    },
    mend: () => mist.mend(),
    arrived(group) {
      const { name, at } = wayOf(group).into;
      return { what: 'knot', name, at: at.clone(), way: [] };
    },
    restsOn(under, show) {
      const { what, dark: isDark } = find(TOUCHABLE, under, dark(show), shinesFor(show), movesFor(show));
      return { thing: what !== 'void' && (what === 'thread' || !isDark), dark: what === 'thread' && !!isDark };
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
      disposeOf(groups.points);
      disposeOf(ember.points);
      mist.texture.dispose();
      uStrands.value.dispose();
    },
  };
}
