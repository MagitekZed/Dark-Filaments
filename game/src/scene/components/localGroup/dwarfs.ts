// localGroup/dwarfs.ts — Dwarf Galaxies: eight real small galaxies, one for each level. All of them are
// mostly old and golden in truth; what tells them apart is shape, size, how crowded they are and what is
// in them. Before it is bought each is a single pale point, and it opens out of that point.
//
// They are drawn about twelve times larger than life, the smallest ones more, or nobody could see them.

import * as THREE from 'three';
import * as G from '../galaxy/galaxyShaders';
import { PointTable } from '../pointTable';
import { gaussian, seeded } from '../seeded';
import { eased, paint, put, inOneStep, rgb, val } from './paint';
import { drawnAt, longAxis } from './places';
import type { Shared } from './shared';
import { smallOne } from './smallOnes';

interface Dwarf {
  /** In the table of small ones. */
  name: string;
  /** Its stars are always the same, wherever it stands in the order. */
  seed: number;
  /** So many units from its large neighbor at the least. */
  least: number;
  /** The true angle of its long axis on the sky, degrees from north through east. */
  pa: number;
  /** Half of its light lies within so many units; how round it is. */
  half: number;
  ratio: number;
  color: string;
  /** Its soft light, and how tight the middle is. */
  glow: number;
  dense: number;
  stars: number;
  star: number;
  /** Star clusters around it. */
  clusters?: number;
  /** A few young stars in the middle. */
  blue?: number;
  /** Dark clouds before its middle. */
  dust?: boolean;
  /** Two thin tails of stars, one from each end, bent opposite ways. */
  tails?: boolean;
}
/** NGC 147 is the first one bought: it stands in free sky in the first view, also over the open list of
 *  a phone, and the line beside it says "small, like this one". Then in order from us toward Andromeda. */
export const DWARFS: readonly Dwarf[] = [
  { name: 'NGC 147', seed: 5, least: 0, pa: 34.2, half: 0.72, ratio: 0.42, color: '#ffcf98', glow: 0.4, dense: 2.0, stars: 1000, star: 0.8, tails: true },
  // Nearly as wide as the Large Cloud and almost nothing: only single stars.
  { name: 'Antlia II', seed: 0, least: 13, pa: 156, half: 1.75, ratio: 0.42, color: '#fff0da', glow: 0.022, dense: 0.9, stars: 1700, star: 1.25 },
  // Five of its clusters are long known.
  { name: 'Fornax Dwarf', seed: 1, least: 12.4, pa: 42.7, half: 1.2, ratio: 0.7, color: '#ffdcae', glow: 0.5, dense: 1.1, stars: 1700, star: 1.0, clusters: 5 },
  { name: 'Cassiopeia II (Andromeda XXX)', seed: 2, least: 16, pa: 110, half: 0.62, ratio: 0.45, color: '#ffc080', glow: 0.34, dense: 2.4, stars: 300, star: 0.8 },
  { name: 'NGC 185', seed: 3, least: 16, pa: 45.9, half: 0.62, ratio: 0.8, color: '#ffdca6', glow: 0.85, dense: 2.8, stars: 800, star: 0.75, blue: 14, dust: true },
  { name: 'Andromeda IX', seed: 4, least: 16, pa: 41, half: 0.8, ratio: 0.98, color: '#ffe8c8', glow: 0.14, dense: 1.3, stars: 900, star: 1.0 },
  { name: 'Andromeda XXII', seed: 6, least: 8, pa: 114, half: 0.7, ratio: 0.24, color: '#ffe9d0', glow: 0.42, dense: 1.6, stars: 380, star: 1.15 },
  { name: 'Messier 32', seed: 7, least: 9, pa: 159, half: 0.3, ratio: 0.88, color: '#ffc98a', glow: 1.8, dense: 5, stars: 380, star: 0.9 },
];
export const DWARFS_AT = DWARFS.map(({ name, least }) => {
  const { from, host } = smallOne(name);
  return drawnAt(from, host, least);
});

const VERTEX = /* glsl */ `
uniform vec3 uLong;
uniform vec2 uSize;
uniform float uGrown;
varying vec2 vAt;
void main() {
  // Turned to the eye about its long axis. Seen partly from its end it is shorter.
  vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vec3 way = (viewMatrix * vec4(uLong, 0.0)).xyz, eye = normalize(mv.xyz);
  float off = dot(way, eye), reach = length(vec2(uSize.x * sqrt(max(0.0, 1.0 - off * off)), uSize.y * off));
  vec3 up = normalize(way - eye * off), side = cross(up, eye);
  vAt = position.xy * 8.0;
  mv.xyz += (up * vAt.x * reach + side * vAt.y * uSize.y) * uGrown;
  gl_Position = projectionMatrix * mv;
}`;
const FRAGMENT = /* glsl */ `
uniform sampler2D uNoise;
uniform vec3 uColor;
uniform float uGain, uDense, uDust, uSeed;
varying vec2 vAt;
void main() {
  vec4 n = texture2D(uNoise, vAt * 0.06 + uSeed * vec2(0.37, 0.21));
  float d = dot(vAt, vAt), body = pow(1.0 + d * (0.85 + 0.3 * n.b) * uDense, -1.8) * (1.0 - smoothstep(0.35, 1.0, sqrt(d) / 4.0));
  // Two dark clouds near the middle, a little to one side.
  vec2 a = (vAt - vec2(0.34, 0.16)) * vec2(1.5, 2.6), b = (vAt - vec2(-0.12, -0.42)) * vec2(2.6, 3.4);
  vec3 left = exp(-uDust * (1.5 * exp(-dot(a, a)) + exp(-dot(b, b))) * vec3(0.7, 1.0, 1.4));
  vec3 c = uColor * body * (0.8 + 0.4 * n.r) * uGain;
  gl_FragColor = vec4(c / (1.0 + dot(c, vec3(0.45, 0.45, 0.1)) * 0.9) * left, 1.0);
}`;

function starsOf(d: Dwarf, long: THREE.Vector3): THREE.BufferGeometry {
  const rand = seeded(9100 + d.seed * 37), side = new THREE.Vector3(0.3, 0.5, 0.8).cross(long).normalize(), deep = long.clone().cross(side), t = new PointTable(), p = new THREE.Vector3();
  /** One so far out, any way round. */
  const add = (far: number, hex: string, bright: number, size: number) => {
    const up = 2 * rand() - 1, turn = 6.2832 * rand(), flat = far * Math.sqrt(1 - up * up) * d.half * d.ratio;
    p.set(0, 0, 0).addScaledVector(long, far * up * d.half).addScaledVector(side, flat * Math.cos(turn)).addScaledVector(deep, flat * Math.sin(turn));
    t.add(p, hex, bright, size);
  };
  const hues = [d.color, d.color, '#fff0dc', '#ffab62'];
  for (let i = 0; i < d.stars; i++) {
    const far = Math.min(3.2, 1 / Math.sqrt(d.dense * (Math.max(rand(), 0.004) ** (-2 / 3) - 0.999)));
    add(far, hues[Math.floor(rand() * 4)], d.star * (0.16 + 0.5 * rand() ** 3 + 1.8 * rand() ** 20), 0.028);
  }
  for (let i = 0; i < (d.blue ?? 0); i++) add(0.12 + 0.35 * rand(), '#a9c8ff', 1.0 + rand(), 0.04);
  for (let i = 0; i < (d.clusters ?? 0); i++) add(0.55 + 0.4 * i, '#ffe2b4', 2.6, 0.12);
  // Its tails leave along the long axis and bend, each to its own side.
  for (let i = 0; d.tails && i < 520; i++) {
    const end = i % 2 ? 1 : -1, out = rand() ** 1.3, far = 1.2 + 4.6 * out, w = (0.1 + 0.22 * out) * d.half;
    p.set(0, 0, 0).addScaledVector(long, end * far * d.half).addScaledVector(side, end * 1.52 * out * out * d.half + gaussian(rand) * w).addScaledVector(deep, gaussian(rand) * w);
    t.add(p, rand() < 0.6 ? '#ffd9a0' : '#fff0dc', (0.3 + 0.5 * rand() ** 3) * (1 - 0.6 * out), 0.028);
  }
  return t.geometry();
}
/** Which way each is drawn out. */
export const LONG = DWARFS.map((d) => longAxis(smallOne(d.name).from, d.pa));
export const DWARF_STARS = DWARFS.map((d, i) => inOneStep(() => starsOf(d, LONG[i])));

/** The pale point each is before. */
const EARLY = { light: 0.5, pixels: 2.6 };
interface DwarfShown {
  at: THREE.Vector3;
  /** `k`: 0 the pale point, 1 all of it. */
  show(k: number, light: number): void;
  /** How much brighter a tap makes it just now, 0 to 1. */
  touched(k: number): void;
  /** How much of it a galaxy in front leaves (veil.ts). */
  past(k: number): void;
}
export function createDwarfs(into: THREE.Object3D, order: number, { uNoise, uStill }: Shared) {
  const uHalfH = val(1), uPoint = val(1);
  const all = DWARFS.map((d, i): DwarfShown => {
    const group = new THREE.Group(), body = new THREE.Group(), uGain = val(0), uGrown = val(1), uEarly = val(1);
    group.name = d.name;
    group.position.copy(DWARFS_AT[i]);
    group.renderOrder = body.renderOrder = order;
    group.add(body);
    into.add(group);
    const glow = put(group, new THREE.Mesh(new THREE.PlaneGeometry(1, 1), paint(VERTEX, FRAGMENT, {
      uNoise, uGain, uGrown, uLong: val(LONG[i]), uSize: val(new THREE.Vector2(d.half, d.half * d.ratio)), uColor: val(rgb(d.color, d.glow)), uDense: val(d.dense), uDust: val(d.dust ? 0.75 : 0), uSeed: val(d.seed),
    })));
    put(body, new THREE.Points(DWARF_STARS[i].get(), paint(G.VS_POINT, G.FS_STAR, { uHalfH, uGain, uMinPx: val(2) })));
    const point = new PointTable();
    point.add({ x: 0, y: 0, z: 0 }, '#ffeed8', 1, 0.05);
    put(group, new THREE.Points(point.geometry(), paint(G.VS_POINT, G.FS_STAR, { uHalfH, uGain: uEarly, uMinPx: uPoint })));
    let own = 0, much = 1, touched = 0, past = 1;
    const shine = () => {
      uGain.value = own * much * past * (1 + 2.4 * touched);
      uEarly.value = EARLY.light * (1 - 0.6 * own) * much * past * (1 + 1.5 * touched);
    };
    return {
      at: DWARFS_AT[i],
      show(k, light) {
        own = eased(k);
        much = light;
        uGrown.value = uStill.value ? 1 : 0.06 + 0.94 * own;
        body.scale.setScalar(uGrown.value);
        glow.visible = body.visible = k > 0.001;
        shine();
      },
      touched(k) {
        touched = k;
        shine();
      },
      past(k) {
        past = k;
        shine();
      },
    };
  });
  return {
    all,
    sized(half: number, density: number) {
      uHalfH.value = half;
      uPoint.value = EARLY.pixels * Math.max(1, density);
    },
  };
}
