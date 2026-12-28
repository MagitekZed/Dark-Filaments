// galaxy/satellites.ts — Satellite Galaxies: five small galaxies that belong to ours, one for
// each level.
//
// Among the brightest there are, the nearest first. Which way each lies, how long and round it is
// and which way it is drawn out are true (Local Volume Database, 2025). All five are drawn nearer
// than they are, in their true order, or they would stand outside the window for a part or all
// of the time: DISTANCES. They do not turn with the disc: one round takes them about a billion
// years or more.
//
// Each is a glow of all the stars too faint to tell apart, and a grain of those one can. Those swarm: none
// has an order of turning, each star goes its own way round the middle, at a few km/s. In the middle of so
// small a galaxy that way is an ellipse. The Sagittarius Dwarf loses stars at both ends: they go out along
// its tails, slowly at first (how fast is chosen: 10 to 20 km/s).
//
// Not here: Andromeda, Triangulum and the Magellanic Clouds, which come in T6, and Sculptor and
// Draco, which are in T3.

import * as THREE from 'three';
import { HALF } from '../../stage/drawing';
import { ROUND } from '../flow';
import { gaussian, seeded } from '../seeded';
import { steady } from '../steady';
import { dots, light, linear, ORDER, SHARED, Workshop, type Part, type Shared } from './part';

/** One unit of T5, in kiloparsecs. */
export const KPC = 1.63;

/** From the middle of our galaxy, in kiloparsecs: how far each is, and how far it is drawn. The
 *  one place to change that. Where they are drawn, the Sagittarius Dwarf is somewhat
 *  smaller than it is, the next three have about their true size, and Leo I is larger. */
export const DISTANCES = {
  'Sagittarius Dwarf': { is: 19, drawn: 11.9 },
  'Ursa Minor': { is: 72, drawn: 12.0 },
  Carina: { is: 105, drawn: 12.2 },
  'Canes Venatici I': { is: 211, drawn: 12.6 },
  'Leo I': { is: 262, drawn: 114 },
} as const;

interface Satellite {
  name: keyof typeof DISTANCES;
  /** Which way it lies from the middle of our galaxy, and which way it is drawn out. */
  toward: readonly [number, number, number];
  long: readonly [number, number, number];
  /** How far most of it reaches along that and across, in units. */
  size: readonly [number, number];
  /** How bright the glow is, and how close together: 1 is loose, 3 is dense. */
  glow: number;
  dense: number;
  stars: number;
  star: number;
  /** Seconds for a star to go round its middle, at the pace of flow.ts. */
  round: number;
  colors: readonly string[];
  /** Pulled apart: how far its ends bend away from each other, and which share of its stars is
   *  already on the way out. */
  torn?: readonly [bend: number, share: number];
}

const OLD = ['#ffe4c4', '#fff0dc', '#ffcf9e', '#f6d9bd'] as const;
export const SATELLITES: readonly Satellite[] = [
  // Being pulled apart now: the largest, long and ragged. It stands on our side of the disc.
  { name: 'Sagittarius Dwarf', toward: [-0.375, -0.121, -0.919], long: [0.1, 0.95, -0.29], size: [0.56, 0.23], glow: 0.21, dense: 1.9, stars: 1100, star: 0.36, round: 618, colors: OLD, torn: [0.55, 0.42] },
  // The longest of the others, and all of its stars are old.
  { name: 'Ursa Minor', toward: [0.835, -0.518, 0.186], long: [0.53, 0.63, -0.57], size: [0.36, 0.12], glow: 0.17, dense: 1.3, stars: 380, star: 0.36, round: 114, colors: OLD },
  // It made most of its stars in two long times with a pause between, so not all of them are old.
  { name: 'Carina', toward: [-0.736, 0.496, 0.461], long: [0.02, -0.64, 0.77], size: [0.24, 0.15], glow: 0.15, dense: 1.7, stars: 340, star: 0.32, round: 124, colors: ['#fff0dc', '#ffe0c0', '#e9ecff', '#f4f2f4'] },
  // Wide and thin.
  { name: 'Canes Venatici I', toward: [0.317, -0.889, 0.331], long: [0.29, -0.22, -0.93], size: [0.44, 0.25], glow: 0.075, dense: 0.8, stars: 340, star: 0.32, round: 154, colors: OLD },
  // The faint smudge that was in the sky from the start. It made stars until about a billion years ago.
  { name: 'Leo I', toward: [-0.048, -0.41, 0.911], long: [0.08, -0.9, -0.43], size: [0.95, 0.7], glow: 0.24, dense: 2.6, stars: 260, star: 0.26, round: 80, colors: ['#fff2e2', '#e4ebff', '#ffe6cc'] },
];
export const satelliteAt = ({ name, toward }: Satellite): THREE.Vector3 => new THREE.Vector3(...toward).setLength(DISTANCES[name].drawn / KPC);

/** What is pulled out of one begins so far from its middle, and is gone so much farther out. It gets there in
 *  about TAIL seconds, comes up over the first share of the way, and goes out over the last. */
const TORN = { from: 0.6, over: 2.6 }, TAIL = 200, ENDS = 0.08;
/** About where the view stands. */
const EYE = new THREE.Vector3(0, 4, -24);
/** How far beyond its size the glow is drawn. */
const ROOM = 3.4;
const COMES = /* glsl */ `
uniform float uHere[${SATELLITES.length}], uLit[${SATELLITES.length}];
/** On its way each has more light than it will keep, or a faint one would not be seen to come. */
float coming(int which) { return 1.0 + 4.0 * uHere[which] * (1.0 - uHere[which]); }
/** The large one may stand before a bright arm, and would turn white. */
float touched(int which) { return 1.0 + (which == 0 ? 0.8 : 1.6) * uLit[which]; }
`;

// One quad for each, turned to the eye about the way it is drawn out.
const GLOW_VERTEX = /* glsl */ `
${SHARED}
${COMES}
attribute vec3 aAt, aLong, aColor;
attribute vec4 aShape; // along, across, how dense, which one
attribute vec2 aTorn;
varying vec2 vAt;
varying vec3 vC;
varying vec4 vKind; // how dense, how bent, how torn, which one
void main() {
  int which = int(aShape.w + 0.5);
  float there = uHere[which] * uOutside;
  vec4 mv = modelViewMatrix * vec4(aAt, 1.0);
  vec3 way = (modelViewMatrix * vec4(aLong, 0.0)).xyz, eye = normalize(mv.xyz);
  // Seen partly from its end it is shorter.
  float off = dot(way, eye), reach = length(vec2(aShape.x * sqrt(max(0.0, 1.0 - off * off)), aShape.y * off));
  vec3 up = normalize(way - eye * off), side = cross(up, eye);
  vAt = position.xy * ${(2 * ROOM).toFixed(1)};
  vC = aColor * there * coming(which) * touched(which);
  vKind = vec4(aShape.z, aTorn, aShape.w);
  mv.xyz += up * vAt.x * reach + side * vAt.y * aShape.y;
  gl_Position = there <= 0.0 ? NOWHERE : projectionMatrix * mv;
}`;
const GLOW_FRAGMENT = /* glsl */ `
uniform sampler2D uNoise;
varying vec2 vAt;
varying vec3 vC;
varying vec4 vKind;
void main() {
  vec2 p = vec2(vAt.x, vAt.y - vKind.y * vAt.x * abs(vAt.x));
  vec4 n = texture2D(uNoise, vAt * 0.07 + vKind.w * vec2(0.37, 0.21));
  // Brightest in the middle, thinner and thinner outward, and nowhere quite even.
  float r2 = dot(p, p) * (0.75 + 0.5 * n.b), body = pow(1.0 + r2 * vKind.x, -2.0);
  // What is pulled out of it.
  float torn = vKind.z * exp(-p.y * p.y * 1.6) * exp(-1.1 * abs(p.x)) * smoothstep(0.2, 0.75, n.r);
  float ends = 1.0 - smoothstep(0.45, 1.0, length(vAt) / ${ROOM.toFixed(1)});
  gl_FragColor = vec4(vC * (body + torn) * ends * (0.55 + 0.9 * n.r), 1.0);
}`;

// position is in sizes of its galaxy: along it, across, and into the picture.
const STAR_VERTEX = /* glsl */ `
${SHARED}
${COMES}
attribute vec4 aLight; // color, and which one it belongs to
attribute vec2 aOrder; // its place among the stars of that one, and how far the ends of that are bent
attribute vec4 aRound; // the axis it goes round, and how often in ROUND seconds; pulled out: how far it was, and how often it goes, below 0
varying vec3 vC;
${steady(16)}
float endsAt(float way) { return smoothstep(0.0, ${ENDS}, min(way, 1.0 - way)); }
void main() {
  int which = int(aLight.w + 0.5);
  float there = smoothstep(aOrder.x * 0.8, aOrder.x * 0.8 + 0.2, uHere[which]) * uOutside, a = 6.283185 * fract(uFlow * aRound.w);
  vec3 p = position * cos(a) + cross(aRound.xyz, position) * sin(a);
  if (aRound.w < 0.0) {
    float way = fract(aRound.x - uFlow * aRound.w);
    p = vec3(sign(position.x) * (${TORN.from} + ${TORN.over} * pow(way, 1.5)), position.yz);
    there *= min(1.0, endsAt(way) / endsAt(aRound.x));
  }
  p.y += aOrder.y * p.x * abs(p.x);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  // Smaller than two pixels it could fall between them and go out. So it is no smaller, but as much dimmer.
  float px = max(0.024 * unitAt(-mv.z), 1.3 * uDensity), wide = max(px, 2.0);
  vC = aLight.rgb * there * coming(which) * touched(which) * px * px / (wide * wide);
  gl_PointSize = wide;
  gl_Position = there <= 0.0 ? NOWHERE : projectionMatrix * mv;
  steady();
}`;
const STAR_FRAGMENT = /* glsl */ `
varying vec3 vC;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = dot(c, c) * 4.0;
  if (d > 1.0) discard;
  gl_FragColor = vec4(vC * (exp(-d * 4.0) - 0.0183), 1.0);
}`;

export function createSatellites(shared: Shared): Part {
  // How they move was added later, and must not move them: it has a row of chance of its own.
  const shop = new Workshop('satellite-galaxies'), rand = seeded(431), chance = seeded(433);
  const uHere = { value: new Array<number>(SATELLITES.length).fill(0) }, lit = { value: new Array<number>(SATELLITES.length).fill(0) };
  const glows = light(GLOW_VERTEX, GLOW_FRAGMENT, { ...shared, uHere, uLit: lit }), stars = light(STAR_VERTEX, STAR_FRAGMENT, { ...shared, uHalf: HALF, uHere, uLit: lit });
  SATELLITES.forEach((s, which) => {
    const middle = satelliteAt(s), order = middle.z < 0 ? ORDER.nearSatellites : ORDER.farSatellites; // before the disc or behind it, as the view stands
    const long = new THREE.Vector3(...s.long).normalize(), side = long.clone().cross(middle.clone().sub(EYE)).normalize(), deep = long.clone().cross(side);
    const [reach, across] = s.size, [bend, share] = s.torn ?? [0, 0];

    const quad = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(1, 1);
    quad.setIndex(plane.index);
    quad.setAttribute('position', plane.getAttribute('position'));
    const only = (name: string, values: number[]) => quad.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(values), values.length));
    only('aAt', middle.toArray());
    only('aLong', long.toArray());
    only('aColor', linear(s.colors[0], s.glow));
    only('aShape', [reach, across, s.dense, which]);
    only('aTorn', [bend, share]);
    quad.instanceCount = 1;
    shop.add(new THREE.Mesh(quad, glows), order);

    const position: number[] = [], aLight: number[] = [], aOrder: number[] = [], aRound: number[] = [];
    for (let i = 0; i < s.stars; i++) {
      let x: number, y: number, z: number;
      if (rand() < share) {
        // Already on the way out, ahead of it or behind.
        const ahead = rand() < 0.5 ? -1 : 1, way = rand();
        x = ahead * (TORN.from + TORN.over * way ** 1.5);
        y = 0.55 * gaussian(rand);
        z = 0.55 * gaussian(rand);
        aRound.push(way, 0, 0, -Math.round((ROUND / TAIL) * (0.75 + 0.5 * chance())));
      } else {
        // Thinning outward as the glow does.
        const far = Math.min(3.2, 1 / Math.sqrt(s.dense * (Math.max(rand(), 0.004) ** (-2 / 3) - 0.999))), up = 2 * rand() - 1, turn = 2 * Math.PI * rand(), flat = far * Math.sqrt(1 - up * up);
        [x, y, z] = [far * up, flat * Math.cos(turn), flat * Math.sin(turn)];
        // About equally long for all in its middle; farther out longer.
        const axis = new THREE.Vector3(gaussian(chance), gaussian(chance), gaussian(chance)).cross(new THREE.Vector3(x, y, z)).normalize();
        aRound.push(...axis.toArray(), Math.max(1, Math.round((ROUND / s.round) * (1.6 / Math.hypot(1, 1.25 * far)) * (0.75 + 0.5 * chance()))));
      }
      position.push(x, y, z);
      // Very unequal: a few clear ones, the rest hardly there.
      aLight.push(...linear(s.colors[Math.floor(rand() * s.colors.length)], s.star * (0.12 + 0.5 * rand() ** 3 + 2.6 * rand() ** 24)), which);
      aOrder.push(i / s.stars, bend);
    }
    const grain = shop.add(new THREE.Points(dots({
      position: { size: 3, values: position }, aLight: { size: 4, values: aLight }, aOrder: { size: 2, values: aOrder }, aRound: { size: 4, values: aRound },
    }), stars), order);
    grain.matrixAutoUpdate = false;
    grain.matrix.makeBasis(long.clone().multiplyScalar(reach), side.clone().multiplyScalar(across), deep.clone().multiplyScalar(across)).setPosition(middle);
  });
  const spots = SATELLITES.map((s, i) => ({ at: satelliteAt(s), reach: 1.6 * s.size[0], light: i }));
  return {
    object: shop.group, goesWith: 'sky', dispose: shop.dispose, touch: { spots: () => spots, lit },
    update({ look }) {
      const { now } = look.satellites;
      for (let i = 0; i < SATELLITES.length; i++) uHere.value[i] = Math.min(1, Math.max(0, now - i));
    },
  };
}
