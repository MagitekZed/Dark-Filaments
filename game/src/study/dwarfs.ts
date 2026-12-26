// study/dwarfs.ts — the eight small galaxies one buys, NGC 147 first, then from us toward Andromeda. All of
// them are old and gold in truth; what tells them apart is shape, size, how crowded they are and
// what is in them. Before it is bought each is a single pale point, and it opens out of that point.
//
// `half`: half of its light lies within so many units. They are drawn about twelve times larger
// than life, the smallest ones more, or nobody could see them.

import * as THREE from 'three';
import { noiseTexture } from '../scene/components/arm/armTextures';
import * as G from '../scene/components/galaxy/galaxyShaders';
import { gaussian, seeded } from '../scene/components/seeded';
import { additive, Dots } from './disc';
import { longAxis } from './places';
import type { Row } from './table';

const val = <T>(value: T) => ({ value });
interface Look {
  half: number; ratio: number; color: string; /** Its soft light, and how tight the middle is. */ glow: number; dense: number;
  stars: number; star: number;
  /** Star clusters around it (Fornax has five that are long known). */
  clusters?: number; /** A few young stars in the middle. */ blue?: number; /** Dark clouds before its middle. */ dust?: boolean; /** Two thin tails of stars, one from each end, bent opposite ways (NGC 147). */ tails?: boolean;
}
/** Catalog name, name on the screen, the least it stands away from its large neighbor (units), the
 *  true angle of its long axis on the sky, and how it looks. NGC 147 is the first one
 *  bought: it stands in free sky in the first view, also over the open list of a phone, and the line beside it
 *  says "small, like this one". Then in order from us toward Andromeda. */
export const DWARFS: ReadonlyArray<{ row: string; /** Its stars are always the same, wherever it stands in the order. */ seed: number; name: string; least: number; pa: number; look: Look }> = [
  { row: 'NGC 147', seed: 5, name: 'NGC 147', least: 0, pa: 34.2, look: { half: 0.72, ratio: 0.42, color: '#ffcf98', glow: 0.4, dense: 2.0, stars: 1000, star: 0.8, tails: true } },
  // Nearly as wide as the Large Cloud and almost nothing: only single stars.
  { row: 'Antlia II', seed: 0, name: 'Antlia II', least: 13, pa: 156, look: { half: 1.75, ratio: 0.42, color: '#fff0da', glow: 0.022, dense: 0.9, stars: 1700, star: 1.25 } },
  { row: 'Fornax Dwarf', seed: 1, name: 'Fornax', least: 12.4, pa: 42.7, look: { half: 1.2, ratio: 0.7, color: '#ffdcae', glow: 0.5, dense: 1.1, stars: 1700, star: 1.0, clusters: 5 } },
  { row: 'Cassiopeia II (Andromeda XXX)', seed: 2, name: 'Cassiopeia II', least: 16, pa: 110, look: { half: 0.62, ratio: 0.45, color: '#ffc080', glow: 0.34, dense: 2.4, stars: 300, star: 0.8 } },
  { row: 'NGC 185', seed: 3, name: 'NGC 185', least: 16, pa: 45.9, look: { half: 0.62, ratio: 0.8, color: '#ffdca6', glow: 0.85, dense: 2.8, stars: 800, star: 0.75, blue: 14, dust: true } },
  { row: 'Andromeda IX', seed: 4, name: 'Andromeda IX', least: 16, pa: 41, look: { half: 0.8, ratio: 0.98, color: '#ffe8c8', glow: 0.14, dense: 1.3, stars: 900, star: 1.0 } },
  { row: 'Andromeda XXII', seed: 6, name: 'Andromeda XXII', least: 8, pa: 114, look: { half: 0.7, ratio: 0.24, color: '#ffe9d0', glow: 0.42, dense: 1.6, stars: 380, star: 1.15 } },
  { row: 'Messier 32', seed: 7, name: 'Messier 32', least: 9, pa: 159, look: { half: 0.3, ratio: 0.88, color: '#ffc98a', glow: 1.8, dense: 5, stars: 380, star: 0.9 } },
];

const VS = /* glsl */ `
uniform vec3 uLong; uniform vec2 uSize; uniform float uGrown; varying vec2 vAt;
void main() {
  vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec3 way = (viewMatrix * vec4(uLong, 0.0)).xyz, eye = normalize(mv.xyz);
  float off = dot(way, eye), reach = length(vec2(uSize.x * sqrt(max(0.0, 1.0 - off * off)), uSize.y * off));
  vec3 up = normalize(way - eye * off), side = cross(up, eye); vAt = position.xy * 8.0;
  mv.xyz += (up * vAt.x * reach + side * vAt.y * uSize.y) * uGrown; gl_Position = projectionMatrix * mv;
}`;
const FS = /* glsl */ `
uniform sampler2D uNoise; uniform vec3 uColor; uniform float uGain, uDense, uDust, uSeed; varying vec2 vAt;
void main() {
  vec4 n = texture2D(uNoise, vAt * 0.06 + uSeed * vec2(0.37, 0.21));
  float d = dot(vAt, vAt), body = pow(1.0 + d * (0.85 + 0.3 * n.b) * uDense, -1.8) * (1.0 - smoothstep(0.35, 1.0, sqrt(d) / 4.0));
  // Two dark clouds near the middle, a little to one side.
  vec2 a = (vAt - vec2(0.34, 0.16)) * vec2(1.5, 2.6), b = (vAt - vec2(-0.12, -0.42)) * vec2(2.6, 3.4);
  vec3 left = exp(-uDust * (1.5 * exp(-dot(a, a)) + 1.0 * exp(-dot(b, b))) * vec3(0.7, 1.0, 1.4));
  vec3 c = uColor * body * (0.8 + 0.4 * n.r) * uGain;
  gl_FragColor = vec4(c / (1.0 + dot(c, vec3(0.45, 0.45, 0.1)) * 0.9) * left, 1.0);
}`;

export interface Dwarf { name: string; group: THREE.Group; at: THREE.Vector3; reach: number; show: (k: number, light?: number) => void; /** A tap: how much brighter it is just now, 0 to 1. */ light: (k: number) => void; /** How much of it a galaxy in front leaves (veil.ts). */ seen: (k: number) => void }
export function createDwarfs(rows: readonly Row[], placeOf: (row: Row, least: number) => THREE.Vector3) {
  const group = new THREE.Group(), halfH = val(1), halfW = val(1);
  let count = 0;
  const all: Dwarf[] = DWARFS.map(({ row, seed, name, least, pa, look }) => {
    const rand = seeded(9100 + seed * 37), at = placeOf(rows.find((r) => r[0] === row)!, least), g = new THREE.Group(), body = new THREE.Group(), d = new Dots(), gain = val(1), grown = val(1), early = val(1);
    const here = rows.find((r) => r[0] === row)!, long = longAxis(here[1], here[2], pa), side = new THREE.Vector3(0.3, 0.5, 0.8).cross(long).normalize(), deep = long.clone().cross(side), p = new THREE.Vector3();
    g.name = name; g.position.copy(at); g.add(body);
    const c = new THREE.Color(look.color).multiplyScalar(look.glow);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), additive(VS, FS, { uNoise: val(noiseTexture()), uLong: val(long), uSize: val(new THREE.Vector2(look.half, look.half * look.ratio)), uColor: val(new THREE.Vector3(c.r, c.g, c.b)), uDense: val(look.dense), uDust: val(look.dust ? 0.75 : 0), uSeed: val(seed), uGain: gain, uGrown: grown }));
    const put = (far: number, hex: string, bright: number, size: number) => { const up = 2 * rand() - 1, turn = 6.2832 * rand(), flat = far * Math.sqrt(1 - up * up); p.set(0, 0, 0).addScaledVector(long, far * up * look.half).addScaledVector(side, flat * Math.cos(turn) * look.half * look.ratio).addScaledVector(deep, flat * Math.sin(turn) * look.half * look.ratio); d.add(p.x, p.y, p.z, hex, bright, size); };
    const hues = [look.color, look.color, '#fff0dc', '#ffab62'];
    for (let k = 0; k < look.stars; k++) { const far = Math.min(3.2, 1 / Math.sqrt(look.dense * (Math.max(rand(), 0.004) ** (-2 / 3) - 0.999))); put(far, hues[Math.floor(rand() * 4)], look.star * (0.16 + 0.5 * rand() ** 3 + 1.8 * rand() ** 20), 0.028); }
    for (let k = 0; k < (look.blue ?? 0); k++) put(0.12 + 0.35 * rand(), '#a9c8ff', 1.0 + rand(), 0.04);
    for (let k = 0; k < (look.clusters ?? 0); k++) { put(0.55 + 0.4 * k, '#ffe2b4', 2.6, 0.12); }
    // Its tails leave along the long axis and bend, each to its own side.
    if (look.tails) for (let k = 0; k < 520; k++) { const end = k % 2 ? 1 : -1, t = rand() ** 1.3, far = 1.2 + 4.6 * t, w = (0.1 + 0.22 * t) * look.half; p.set(0, 0, 0).addScaledVector(long, end * far * look.half).addScaledVector(side, end * 0.95 * t * t * 1.6 * look.half + gaussian(rand) * w).addScaledVector(deep, gaussian(rand) * w); d.add(p.x, p.y, p.z, rand() < 0.6 ? '#ffd9a0' : '#fff0dc', (0.3 + 0.5 * rand() ** 3) * (1 - 0.6 * t), 0.028); }
    const stars = new THREE.Points(d.geometry(), additive(G.VS_POINT, G.FS_STAR, { uHalfH: halfH, uGain: gain, uMinPx: val(2) }));
    // The pale point it is before.
    const e = new Dots(); e.add(0, 0, 0, '#ffeed8', 1, 0.05);
    const point = new THREE.Points(e.geometry(), additive(G.VS_POINT, G.FS_STAR, { uHalfH: halfH, uGain: early, uMinPx: halfW }));
    body.add(stars); g.add(glow, point); for (const o of [glow, stars, point]) o.frustumCulled = false; group.add(g); count += d.size.length;
    let own = 0, much = 1, touched = 0, past = 1;
    const shine = () => { gain.value = own * much * past * (1 + 2.4 * touched); early.value = 0.5 * (1 - 0.6 * own) * much * past * (1 + 1.5 * touched); };
    return { name, group: g, at, reach: look.half, light: (k: number) => { touched = k; shine(); }, seen: (k: number) => { past = k; shine(); }, show: (k: number, light = 1) => { const s = k * k * (3 - 2 * k); own = s; much = light; shine(); grown.value = 0.06 + 0.94 * s; body.scale.setScalar(grown.value); glow.visible = body.visible = k > 0.001; } };
  });
  return { group, all, count, setHeight: (h: number, pixels: number) => { halfH.value = h; halfW.value = 2.6 * Math.max(1, pixels); } };
}
