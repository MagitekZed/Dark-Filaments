// localGroup/clouds.ts — draws the two Magellanic Clouds. They are no spirals, so they are not made by
// disc.ts: a pale blue-white patch with a warm bar off its middle and one stubby arm (the Large one), a
// wedge with a wing toward its neighbor (the Small one). What stands where: members.ts.
//
// Own frame as in disc.ts: the disc in y = 0, EDGE units from the middle to where its light ends.

import * as THREE from 'three';
import { flatRound } from '../flatRound';
import * as G from '../galaxy/galaxyShaders';
import { PointTable } from '../pointTable';
import { gaussian, seeded } from '../seeded';
import { STEADY } from '../steady';
import type { Drawn } from './disc';
import { EDGE } from './discPoints';
import { createNebula } from './nebula';
import { paint, put, rgb, val } from './paint';
import type { Shared } from './shared';
import { discTap, TAP_DISC } from './tapLight';

type Place = readonly [x: number, z: number];
/** A drawn-out body of stars from one end to the other, with its width at both. */
interface Limb {
  from: Place;
  to: Place;
  wide: readonly [number, number];
  light: number;
  color: string;
}
interface Patch {
  at: Place;
  size: number;
  light: number;
  color: string;
}
export interface CloudSpec {
  name: string;
  seed: number;
  body: { at: Place; long: number; wide: number; turn: number; light: number; color: string };
  limbs: readonly Limb[];
  patches: readonly Patch[];
  pinks: ReadonlyArray<{ at: Place; size: number }>;
  /** The Tarantula. */
  great?: { at: Place; size: number };
  stars: number;
}

const LIMBS = 3, PATCHES = 8;
const FRAGMENT = /* glsl */ `
varying vec2 vX;
uniform sampler2D uNoise;
uniform vec4 uBody, uLimb[${LIMBS}], uPatch[${PATCHES}];
uniform vec3 uBodyCol, uLimbCol[${LIMBS}], uPatchCol[${PATCHES}];
uniform vec2 uLimbWide[${LIMBS}], uTurn;
uniform float uGain, uOpen, uSeed, uStill;
${TAP_DISC}
void main() {
  float rim = length(vX) / ${EDGE.toFixed(1)};
  if (rim > 1.15) discard;
  vec2 o = vec2(uSeed * 0.37, uSeed * 0.61);
  vec4 n = texture2D(uNoise, vX * 0.045 + o), m = texture2D(uNoise, vX * 0.12 + o.yx), f = texture2D(uNoise, vX * 0.33 + o);
  // Its outline wanders in large soft bays, nothing frayed.
  vec2 p = vX + (n.rb - 0.5) * 2.6 + (m.br - 0.5) * 0.7, q = p - uBody.xy;
  q = vec2(uTurn.x * q.x + uTurn.y * q.y, uTurn.x * q.y - uTurn.y * q.x) / uBody.zw;
  float d = dot(q, q), soft = 0.75 * exp(-d * 1.5) + 0.25 * exp(-sqrt(d) * 2.0);
  float patchy = 0.55 + 0.9 * smoothstep(0.25, 0.8, m.r * 0.6 + n.b * 0.4) + 0.35 * (f.r - 0.5);
  vec3 c = uBodyCol * soft * patchy;
  float whole = soft;
  for (int i = 0; i < ${LIMBS}; i++) {
    vec2 way = uLimb[i].zw - uLimb[i].xy, e = vX + (m.rb - 0.5) * 0.5 - uLimb[i].xy;
    float t = clamp(dot(e, way) / dot(way, way), 0.0, 1.0), w = mix(uLimbWide[i].x, uLimbWide[i].y, t), a = length(e - way * t) / w;
    float limb = (0.7 * exp(-a * a * 1.8) + 0.3 * exp(-a * a * 0.7)) * (0.55 + 0.6 * f.b + 0.4 * m.g) * (1.0 - 0.35 * pow(abs(t * 2.0 - 1.0), 3.0));
    c += uLimbCol[i] * limb;
    whole += limb * 0.6 * uLimbCol[i].g;
  }
  vec3 bright = vec3(0.0);
  for (int i = 0; i < ${PATCHES}; i++) {
    vec2 e = (vX - uPatch[i].xy + (f.rb - 0.5) * 0.5) / uPatch[i].z;
    bright += uPatchCol[i] * exp(-dot(e, e) * 1.6) * (0.5 + f.r);
  }
  // Before it is bought: a pale patch.
  float open = smoothstep(0.0, 1.0, clamp(mix(uOpen * 1.7 - rim * 0.7, uOpen, uStill), 0.0, 1.0));
  c = mix(vec3(0.8, 0.88, 1.0) * whole * 0.13, c + bright, open);
  // A tap: the whole Cloud shines from inside, most of all around the place touched.
  if (uTapOn > 0.0) {
    vec4 place = tapPlaces(vX, 0.0);
    c *= 1.0 + tapOwn(c + 0.002) * (1.5 * uTapAll + 1.3 * place.x + 1.6 * place.y);
  }
  gl_FragColor = vec4(c * uGain * (1.0 - smoothstep(0.8, 1.15, rim)), 1.0);
}`;
const VERTEX_DOT = G.VS_POINT.replace('void main() { put(position, uGain); }', /* glsl */ `${TAP_DISC}
${STEADY}
void main() {
  put(position, uGain);
  steady();
  if (uTapOn <= 0.0) return;
  vec4 place = tapPlaces(position.xz, 0.0);
  vC *= 1.0 + 1.6 * uTapAll + 1.5 * place.x + 2.4 * place.y;
}`);

const BLUE = ['#cfe0ff', '#a9c6ff', '#ffffff'], WARM = ['#ffe2b8', '#ffd09a', '#fff2de'];
/** Single bright stars, more of them where it is bright. Small and dim, or it would look frayed. */
function starsOf(s: CloudSpec, rand: () => number): THREE.BufferGeometry {
  const t = new PointTable(), c = Math.cos(s.body.turn), k = Math.sin(s.body.turn);
  for (let i = 0; i < s.stars; i++) {
    const which = rand();
    let x: number, z: number, hue = BLUE;
    if (which < 0.5) {
      const a = gaussian(rand) * s.body.long * 0.55, b = gaussian(rand) * s.body.wide * 0.55;
      [x, z] = [s.body.at[0] + c * a - k * b, s.body.at[1] + k * a + c * b];
      if (rand() < 0.4) hue = WARM;
    } else if (which < 0.75) {
      const { from, to, wide } = s.limbs[Math.floor(rand() * s.limbs.length)], along = rand(), w = (wide[0] + (wide[1] - wide[0]) * along) * 0.6;
      x = from[0] + (to[0] - from[0]) * along + gaussian(rand) * w;
      z = from[1] + (to[1] - from[1]) * along + gaussian(rand) * w;
      hue = rand() < 0.6 ? WARM : BLUE;
    } else {
      const { at, size } = s.patches[Math.floor(rand() * s.patches.length)];
      x = at[0] + gaussian(rand) * size * 0.6;
      z = at[1] + gaussian(rand) * size * 0.6;
    }
    t.add({ x, y: gaussian(rand) * 0.15, z }, hue[Math.floor(rand() * 3)], 0.10 + 0.9 * rand() ** 9, 0.05);
  }
  return t.geometry();
}
function pinksOf(s: CloudSpec): THREE.BufferGeometry {
  const t = new PointTable();
  for (const { at: [x, z], size } of s.pinks) {
    t.add({ x, y: 0, z }, '#ff4f86', 0.42, 0.62 * size);
    t.add({ x: x + 0.1, y: 0, z }, '#ff86a8', 0.75, 0.26 * size);
  }
  return t.geometry();
}

const NO_LIMB: Limb = { from: [0, 0], to: [1, 0], wide: [1, 1], light: 0, color: '#000' }, NO_PATCH: Patch = { at: [0, 0], size: 1, light: 0, color: '#000' };
export function createCloud(s: CloudSpec, shared: Shared): Drawn {
  const group = new THREE.Group(), tap = discTap(), { uNoise, uStill, uHalf } = shared;
  const uGain = val(1), uOpen = val(1), uStars = val(1), uPinks = val(1), uHalfH = val(1);
  const limbs = Array.from({ length: LIMBS }, (_, i) => s.limbs[i] ?? NO_LIMB), patches = Array.from({ length: PATCHES }, (_, i) => s.patches[i] ?? NO_PATCH);
  group.name = s.name;
  put(group, new THREE.Mesh(flatRound(1.15 * EDGE), paint(G.VS_PLANE, FRAGMENT, {
    uNoise, uStill, uGain, uOpen, uSeed: val(s.seed % 13), ...tap,
    uBody: val(new THREE.Vector4(...s.body.at, s.body.long, s.body.wide)), uTurn: val(new THREE.Vector2(Math.cos(s.body.turn), Math.sin(s.body.turn))), uBodyCol: val(rgb(s.body.color, s.body.light)),
    uLimb: val(limbs.map((l) => new THREE.Vector4(...l.from, ...l.to))), uLimbWide: val(limbs.map((l) => new THREE.Vector2(...l.wide))), uLimbCol: val(limbs.map((l) => rgb(l.color, l.light))),
    uPatch: val(patches.map((b) => new THREE.Vector4(...b.at, b.size, 0))), uPatchCol: val(patches.map((b) => rgb(b.color, b.light))),
  })), 1);
  const points = (g: THREE.BufferGeometry, order: number, gain: THREE.IUniform, fragment: string) =>
    put(group, new THREE.Points(g, paint(VERTEX_DOT, fragment, { uHalf, uHalfH, uGain: gain, uMinPx: val(2), ...tap })), order);
  points(starsOf(s, seeded(s.seed)), 3, uStars, G.FS_STAR);
  points(pinksOf(s), 4, uPinks, G.FS_GLOW);
  const [x, z] = (s.great ?? s.pinks[0]).at, great = s.great && createNebula(group, { x, z }, s.great.size, s.seed % 7, 5, tap, shared);
  let all = 1, much = 1;
  const light = () => {
    uGain.value = all;
    uStars.value = all * much * 0.42;
    uPinks.value = all * much;
    // The Tarantula lights last.
    great?.show(Math.max(0, much * 1.6 - 0.6), all * 1.15);
  };
  light();
  return {
    group, tap, pinks: [], heart: { x, z },
    gain(k) {
      all = k;
      light();
    },
    open(k) {
      uOpen.value = much = k;
      light();
    },
    face() {},
    sized(half) {
      uHalfH.value = half;
    },
  };
}
