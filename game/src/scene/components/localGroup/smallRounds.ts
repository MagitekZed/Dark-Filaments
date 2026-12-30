// localGroup/smallRounds.ts — the small galaxies one does not buy in T6: the five of T5's Satellite
// Galaxies in full light if they were bought there, and all others as faint patches, as a short
// photograph would show them. On the way from T5 those five go from where T5 draws them to where they
// are in T6. (The eight one buys: dwarfs.ts.) Their stars swarm as those of the eight do (flowing.ts).

import * as THREE from 'three';
import * as G from '../galaxy/galaxyShaders';
import { KPC, satelliteAt, SATELLITES } from '../galaxy/satellites';
import { KPC_PER_KMS } from '../flow';
import { PointTable } from '../pointTable';
import { seeded } from '../seeded';
import { STEADY } from '../steady';
import { DWARFS } from './dwarfs';
import { SWARM, swarming } from './flowing';
import { inOneStep, paint, put, quads, rgb, val } from './paint';
import { drawnAt } from './places';
import type { Shared } from './shared';
import { SMALL, smallOne, type Small } from './smallOnes';
import { TAP_SMALL } from './tapLight';
import { SEEN_PAST } from './veil';

/** So much larger than the large ones they are drawn, and no smaller than so many units. */
const LARGER = 1.5, LEAST = 0.14;
/** What T5 calls them. */
const SHORT: Record<string, string> = { 'Ursa Minor': 'Ursa Minor Dwarf', Carina: 'Carina Dwarf' };
export const FROM_T5 = SATELLITES.map((s) => smallOne(SHORT[s.name] ?? s.name)), MOVED = FROM_T5.length;

export interface Round {
  /** Its place in the table of small ones. */
  who: number;
  at: THREE.Vector3;
  /** The way it is drawn out. */
  long: THREE.Vector3;
  size: number;
  ratio: number;
  light: number;
  dense: number;
  color: string;
  stars: number;
  /** Seconds for one round of a star at half of its light, at the pace of T5, and never less than a minute and a half. */
  round: number;
}
/** What the short photograph leaves of their light, and one of so many of their single stars. */
const FAINT = 0.32, FEWER = 5;

export const ROUNDS: readonly Round[] = (() => {
  const rand = seeded(5), some = () => new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
  const roundOf = (s: Small, long: THREE.Vector3): Round => {
    const { half, ratio, suns, kind } = s, dense = Math.log10(suns / half ** 2), large = suns > 2e8;
    return {
      who: SMALL.indexOf(s), at: drawnAt(s.from, s.host), long, size: Math.max(LEAST, (half / KPC) * LARGER), ratio,
      light: 0.02 + 0.07 * Math.max(0, dense - 5) ** 1.5, dense: 1.6,
      color: kind === 'young' ? '#c4d2ff' : kind === 'mixed' ? '#fff0e0' : large ? '#ffd8a4' : '#ffe0bc',
      stars: Math.round(large ? 900 : Math.min(420, 40 + 90 * Math.max(0, Math.log10(suns) - 4.5))),
      // At 8 km/s, about what is measured in most of them, and at 30 in the largest.
      round: Math.max(90, (2 * Math.PI * half) / (Math.SQRT2 * (large ? 30 : 8) * KPC_PER_KMS)),
    };
  };
  const pale = (r: Round, kind: Small['kind']): Round => ({ ...r, light: r.light * (kind === 'young' ? 0.3 : 1), stars: Math.round(r.stars / (kind === 'young' ? 2 : FEWER)) });
  const rest = SMALL.filter((s) => !FROM_T5.includes(s) && !DWARFS.some(({ name }) => name === s.name));
  return [...FROM_T5.map((s, i) => roundOf(s, new THREE.Vector3(...SATELLITES[i].long).normalize())), ...rest.map((s) => pale(roundOf(s, some()), s.kind))];
})();
/** How far each of the five is from its place while T5 still has it, and how large it is there. */
const IN_T5 = FROM_T5.map((_, i) => ({ away: satelliteAt(SATELLITES[i]).sub(ROUNDS[i].at), size: Math.min(1, (0.75 * SATELLITES[i].size[0]) / ROUNDS[i].size) }));

/** Those five come first. Every other one stands where it is, and has the light of them all. */
const OF_T5 = /* glsl */ `
uniform vec4 uMoved[${MOVED}];
uniform float uBright[${MOVED}], uGain;
vec4 moved(float i) { int k = int(i + 0.5); return k < ${MOVED} ? uMoved[k] : vec4(0.0, 0.0, 0.0, 1.0); }
float bright(float i) { int k = int(i + 0.5); return k < ${MOVED} ? uBright[k] : uGain; }`;
const VERTEX = /* glsl */ `
attribute vec3 aAt, aLong, aColor;
attribute vec4 aShape; // along, across, how dense, which one
varying vec2 vAt, vKind;
varying vec3 vC;
${TAP_SMALL}
${OF_T5}
${SEEN_PAST}
void main() {
  vec4 there = moved(aShape.w), mv = modelViewMatrix * vec4(aAt + there.xyz, 1.0);
  vec3 way = (modelViewMatrix * vec4(aLong, 0.0)).xyz, eye = normalize(mv.xyz);
  float off = dot(way, eye), reach = length(vec2(aShape.x * sqrt(max(0.0, 1.0 - off * off)), aShape.y * off));
  vec3 up = normalize(way - eye * off), side = cross(up, eye);
  vAt = position.xy * 8.0;
  vC = aColor * bright(aShape.w) * (1.0 + 2.6 * tapSmall()) * seenPast(aAt + there.xyz);
  vKind = aShape.zw;
  mv.xyz += (up * vAt.x * reach + side * vAt.y * aShape.y) * there.w;
  gl_Position = projectionMatrix * mv;
}`;
const FRAGMENT = /* glsl */ `
uniform sampler2D uNoise;
varying vec2 vAt, vKind;
varying vec3 vC;
void main() {
  vec4 n = texture2D(uNoise, vAt * 0.06 + vKind.y * vec2(0.37, 0.21));
  float body = pow(1.0 + dot(vAt, vAt) * (0.8 + 0.4 * n.b) * vKind.x, -2.0);
  gl_FragColor = vec4(vC * body * (1.0 - smoothstep(0.4, 1.0, length(vAt) / 4.0)) * (0.7 + 0.6 * n.r), 1.0);
}`;
const VERTEX_STAR = G.VS_POINT.replace('uniform float uHalfH, uGain, uMinPx;', 'uniform float uHalfH, uMinPx;').replace('void main() { put(position, uGain); }', /* glsl */ `${TAP_SMALL}
${OF_T5}
${SEEN_PAST}
${SWARM}
${STEADY}
attribute float aNth;
attribute vec3 aMiddle;
void main() {
  vec4 there = moved(aNth);
  vec3 p = aMiddle + there.xyz + swarm(position) * there.w;
  put(p, bright(aNth) * (1.0 + 2.2 * tapSmall()) * max(0.001, seenPast(p)));
  steady();
}`);

function starsOf(all: readonly Round[]): THREE.BufferGeometry {
  const rand = seeded(77), t = new PointTable(), who: number[] = [], nth: number[] = [], middle: number[] = [], swarm: number[] = [], p = new THREE.Vector3();
  const own = seeded(78); // the places are drawn from `rand` alone, or every star would stand elsewhere
  for (const [index, r] of all.entries()) {
    const side = new THREE.Vector3(0.3, 0.5, 0.8).cross(r.long).normalize(), deep = r.long.clone().cross(side);
    const at = (x: number, y: number, z: number) => p.set(0, 0, 0).addScaledVector(r.long, x * r.size).addScaledVector(side, y * r.size * r.ratio).addScaledVector(deep, z * r.size * r.ratio);
    for (let i = 0; i < r.stars; i++) {
      // Thinning outward as the glow does.
      const far = Math.min(3.4, 1 / Math.sqrt(r.dense * (Math.max(rand(), 0.004) ** (-2 / 3) - 0.999))), up = 2 * rand() - 1, turn = 6.2832 * rand(), flat = Math.sqrt(1 - up * up), way = [up, flat * Math.cos(turn), flat * Math.sin(turn)] as const;
      t.add(at(far * way[0], far * way[1], far * way[2]), rand() < 0.75 ? r.color : '#fff0dc', 0.12 + 0.5 * rand() ** 3 + 2.2 * rand() ** 24, 0.03);
      who.push(r.who);
      nth.push(index);
      middle.push(...r.at.toArray());
      const [x, y, z, rounds] = swarming(own, way, far, r.round);
      swarm.push(...at(x, y, z).toArray(), rounds);
    }
  }
  const g = t.geometry();
  for (const [name, values, size] of [['aWho', who, 1], ['aNth', nth, 1], ['aMiddle', middle, 3], ['aSwarm', swarm, 4]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(values, size));
  return g;
}
export const ROUND_STARS = inOneStep(() => starsOf(ROUNDS));

export function createSmallRounds(into: THREE.Object3D, order: number, shared: Shared) {
  const group = new THREE.Group(), uHalfH = val(1), uGain = val(1), uMoved = val(IN_T5.map(() => new THREE.Vector4(0, 0, 0, 1))), uBright = val(IN_T5.map(() => 1));
  const uniforms = { ...shared, uHalfH, uGain, uMoved, uBright, uMinPx: val(2) };
  group.name = 'small-rounds';
  group.renderOrder = order;
  into.add(group);
  put(group, new THREE.Mesh(quads(ROUNDS, {
    aAt: (r) => r.at.toArray(), aLong: (r) => r.long.toArray(), aColor: (r) => rgb(r.color, r.light).toArray(), aShape: (r, i) => [r.size, r.size * r.ratio, r.dense, i], aWho: (r) => r.who,
  }), paint(VERTEX, FRAGMENT, uniforms)));
  put(group, new THREE.Points(ROUND_STARS.get(), paint(VERTEX_STAR, G.FS_STAR, uniforms)));
  return {
    /** @param owned how many of the five were bought in T5
     *  @param five how much there is of the bought ones, and `rest` of all others
     *  @param slid how far the five have come from their places in T5, 0 to 1 */
    show(owned: number, five: number, rest: number, slid: number) {
      uGain.value = rest * FAINT;
      IN_T5.forEach(({ away: { x, y, z }, size }, i) => {
        const back = i < owned ? 1 - slid : 0;
        uMoved.value[i].set(x * back, y * back, z * back, 1 + (size - 1) * back);
        uBright.value[i] = i < owned ? five : rest * FAINT;
      });
    },
    sized(half: number) {
      uHalfH.value = half;
    },
  };
}
