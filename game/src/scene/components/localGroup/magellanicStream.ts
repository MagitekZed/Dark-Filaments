// localGroup/magellanicStream.ts — Magellanic Stream: gas torn out of the two Clouds, seen in radio
// light and not by eye. The Bridge between them, the Stream behind them and the Leading Arm before them,
// one for each level.
//
// The way of the Stream follows its published coordinate system (Nidever 2010), that of the Leading Arm
// its three known pieces; how far away both are is hardly known. Each is a row of long soft torn clouds
// that lie along the line and turn their face to the eye. The Stream is two threads wound around each
// other, one from each Cloud, and breaks up into single clouds toward its end.
//
// The threads of the gas run along them at their true pace: in the Bridge from the Small Cloud to the Large
// one, with its young stars (114 km/s, Schölch 2026, arXiv 2604.25741), in the other two away from the Clouds
// (about 50 km/s, Nidever 2008, arXiv 0706.1578, for the Stream; for the Arm that is chosen).

import * as THREE from 'three';
import * as G from '../galaxy/galaxyShaders';
import { PointTable } from '../pointTable';
import { gaussian, seeded } from '../seeded';
import { IN_TURN, VS_ON_ITS_WAY, wayOf } from './flowing';
import { LARGE_CLOUD, SMALL_CLOUD } from './members';
import { paint, put, quads, rgb, val } from './paint';
import { drawnAt, placeOf } from './places';
import type { Shared } from './shared';
import { TAP_BETWEEN } from './tapLight';

interface Strand {
  name: string;
  path: THREE.Vector3[];
  /** Half the width of one thread at the start and at the end. */
  wide: readonly [number, number];
  light: number;
  color: string;
  /** Two threads: how far they stand apart at the start and at the end, and how often they wind around
   *  each other. */
  wound?: { apart: readonly [number, number]; times: number };
  /** 0: whole to its end. 1: only single clouds are left there. */
  breaks: number;
  /** Clouds in a thread. */
  many: number;
  /** How far a set of its threads runs, in half the width of a cloud, above 0 toward its end, and how many sets
   *  come one after the other in ROUND. */
  runs: readonly [far: number, sets: number];
  /** Young blue stars among the gas. */
  stars?: number;
  seed: number;
}

export const LARGE_CLOUD_AT = drawnAt(LARGE_CLOUD.from, 'ours', LARGE_CLOUD.least), SMALL_CLOUD_AT = drawnAt(SMALL_CLOUD.from, 'ours', SMALL_CLOUD.least);
/** `t` of the way from the Large Cloud to the Small one. */
const between = (t: number) => LARGE_CLOUD_AT.clone().lerp(SMALL_CLOUD_AT, t);
/** Longitude and latitude on the sky, and how far from us in units. As the Clouds, all of it stands a
 *  little farther out. */
const along = (way: ReadonlyArray<readonly [l: number, b: number, far: number]>) => way.map(([l, b, far]) => placeOf({ l, b, d: 50 }).setLength(far * 1.17));
export const STRANDS: readonly Strand[] = [
  {
    name: 'Bridge', path: [between(0.1), between(0.4).multiplyScalar(0.965), between(0.7).multiplyScalar(0.96), between(1)],
    wide: [1.05, 0.9], light: 0.13, color: '#a4c0f0', breaks: 0, many: 9, runs: [-1.8, 88], stars: 90, seed: 5,
  },
  {
    name: 'Stream', path: [between(0.6), ...along([[301, -60, 14.6], [315, -73, 15.2], [29, -82, 16], [70, -73, 17], [81, -62, 18.2], [88, -48, 19.6], [92, -37, 21], [95, -25, 22.6]])],
    wide: [0.85, 1.25], light: 0.09, color: '#9ab6e2', wound: { apart: [0.55, 1.35], times: 1.6 }, breaks: 1, many: 34, runs: [1.6, 38], seed: 2,
  },
  {
    name: 'Leading Arm', path: [between(0.2), ...along([[292, -26, 12.4], [303, -16, 13], [306, -2, 13.6], [298, 9, 14.2], [285, 18, 14.8], [268, 24, 15.6], [254, 26, 16.4]])],
    wide: [0.8, 1.0], light: 0.115, color: '#a2bde6', breaks: 1.25, many: 26, runs: [1.8, 38], seed: 8,
  },
];

const VERTEX = /* glsl */ `
attribute vec3 aAt, aAlong;
attribute vec4 aShape; // half its length and width, its light, a number of its own
attribute float aT;
uniform float uShown, uStill;
varying vec2 vAt;
varying float vLight, vSeed, vLong;
${TAP_BETWEEN}
void main() {
  vec4 mv = modelViewMatrix * vec4(aAt, 1.0);
  vec3 way = normalize((modelViewMatrix * vec4(aAlong, 0.0)).xyz), eye = normalize(mv.xyz);
  float off = dot(way, eye), across = sqrt(max(0.0, 1.0 - off * off)), reach = length(vec2(aShape.x * across, aShape.y * off));
  vec3 up = across > 0.02 ? normalize(way - eye * off) : normalize(cross(eye, vec3(0.0, 1.0, 0.0))), side = cross(up, eye);
  vAt = position.xy * 2.0;
  vSeed = aShape.w;
  vLong = reach / aShape.y;
  // Seen along its length it would pile up: then each cloud gives less. It grows from the Clouds on.
  vLight = aShape.z * (0.3 + 0.7 * across) * mix(1.0 - smoothstep(uShown * 1.25 - 0.25, uShown * 1.25, aT), uShown, uStill);
  vec2 tap = tapAlong(aAt);
  vLight *= 1.0 + 1.6 * tap.x + 2.0 * tap.y;
  mv.xyz += up * vAt.x * reach + side * vAt.y * aShape.y;
  gl_Position = projectionMatrix * mv;
}`;
const FRAGMENT = /* glsl */ `
uniform sampler2D uNoise;
uniform vec3 uColor;
uniform vec2 uRuns;
uniform float uGain;
${IN_TURN}
varying vec2 vAt;
varying float vLight, vSeed, vLong;
void main() {
  vec2 o = vec2(vSeed * 0.37, vSeed * 0.23), p = vec2(vAt.x * vLong, vAt.y);
  vec4 n = texture2D(uNoise, p * vec2(0.055, 0.13) + o);
  float gas = 0.2;
  for (int i = 0; i < 2; i++) {
    vec4 set = inTurn(uRuns.y + floor(vSeed * 0.5), float(i)), m = texture2D(uNoise, (p - vec2(uRuns.x * set.x, 0.0)) * vec2(0.12, 0.33) + o.yx + (n.rb - 0.5) * 0.12 + set.zw);
    gas += set.y * (1.15 * smoothstep(0.32, 0.8, m.r * 0.55 + n.b * 0.45) + 0.5 * m.g * m.g);
  }
  float y = vAt.y + (n.r - 0.5) * 0.9, d = y * y * 3.4 + vAt.x * vAt.x * 2.2;
  float body = exp(-d) * (1.0 - smoothstep(0.6, 1.0, abs(vAt.x))) * (1.0 - smoothstep(0.6, 1.0, abs(vAt.y)));
  gl_FragColor = vec4(uColor * uGain * vLight * body * gas, 1.0);
}`;

const TAU = 6.2832;
function clouds({ path, wide, light, wound, breaks, many, stars = 0, seed }: Strand) {
  const curve = new THREE.CatmullRomCurve3(path, false, 'centripetal'), long = curve.getLength(), rand = seeded(1300 + seed);
  const p = new THREE.Vector3(), way = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  /** Puts p and way at `t` of thread `k`, and answers how wide that is there. */
  const place = (t: number, k: number): number => {
    curve.getPointAt(t, p);
    curve.getTangentAt(t, way);
    if (wound) {
      a.set(0.3, 0.7, 0.2).cross(way).normalize();
      b.copy(way).cross(a);
      const turn = t * wound.times * TAU + k * Math.PI + seed, far = THREE.MathUtils.lerp(...wound.apart, t), round = far * wound.times * TAU;
      p.addScaledVector(a, Math.cos(turn) * far).addScaledVector(b, Math.sin(turn) * far);
      way.multiplyScalar(long).addScaledVector(a, -Math.sin(turn) * round).addScaledVector(b, Math.cos(turn) * round).normalize();
    }
    return THREE.MathUtils.lerp(...wide, t);
  };
  const near = (w: number) => ({ x: p.x + gaussian(rand) * w, y: p.y + gaussian(rand) * w, z: p.z + gaussian(rand) * w });
  const all: Array<{ at: number[]; along: number[]; shape: number[]; t: number }> = [];
  for (let k = 0; k < (wound ? 2 : 1); k++) {
    for (let i = 0; i < many; i++) {
      const t = Math.min(1, (i + 0.5 + (rand() - 0.5) * 0.7) / many), broken = breaks * THREE.MathUtils.smoothstep(t, 0.3, 0.95);
      if (rand() < broken * 0.55) continue;
      const w = place(t, k), { x, y, z } = near(w * 0.25);
      const bright = light * (0.55 + 0.9 * rand() * rand() + 0.5 * broken * rand()) * (k ? 0.75 : 1) * Math.min(1, 0.45 + 6 * (1 - t));
      all.push({ at: [x, y, z], along: way.toArray(), shape: [(long / many) * (1.5 - 0.6 * broken) * (0.8 + 0.6 * rand()), w * (0.75 + 0.6 * rand()), bright, rand() * 17], t });
    }
  }
  if (!stars) return { all };
  // They leave where the gas leaves, and take about two minutes at the pace of T5.
  const going = wayOf((t) => {
    const w = place(t, 0) * 0.45;
    return new THREE.Vector4(p.x, p.y, p.z, w);
  }, 'back'), dots = new PointTable(), go: number[] = [], own = seeded(1400 + seed);
  for (let i = 0; i < stars; i++) {
    const t = rand(), { x, y, z } = near(place(t, 0) * 0.45), middle = going.middle(t);
    dots.add(p.set(x - middle.x, y - middle.y, z - middle.z).divideScalar(middle.w), rand() < 0.6 ? '#a9c8ff' : '#e6efff', 0.2 + 0.8 * rand() ** 4, 0.03);
    go.push(...going.go(t, 120 * (0.9 + 0.2 * own())));
  }
  return { all, dots: { geometry: dots.geometry().setAttribute('aGo', new THREE.Float32BufferAttribute(go, 2)), way: going.uniforms } };
}

export function createMagellanicStream(into: THREE.Object3D, order: number, shared: Shared) {
  const uHalfH = val(1), uGain = val(1);
  const strands = STRANDS.map((s) => {
    const { all, dots } = clouds(s), uShown = val(0), uStars = val(0), group = new THREE.Group();
    group.name = s.name;
    group.renderOrder = order;
    into.add(group);
    put(group, new THREE.Mesh(quads(all, { aAt: (c) => c.at, aAlong: (c) => c.along, aShape: (c) => c.shape, aT: (c) => c.t }), paint(VERTEX, FRAGMENT, { ...shared, uColor: val(rgb(s.color)), uGain, uShown, uRuns: val(new THREE.Vector2(...s.runs)) })));
    if (dots) put(group, new THREE.Points(dots.geometry, paint(VS_ON_ITS_WAY, G.FS_STAR, { ...dots.way, uRound: shared.uRound, uThins: val(0), uHalf: shared.uHalf, uHalfH, uGain: uStars, uMinPx: val(2) })));
    return { group, uShown, uStars };
  });
  return {
    show(each: readonly number[], light: number) {
      uGain.value = light;
      strands.forEach(({ group, uShown, uStars }, i) => {
        uShown.value = each[i];
        uStars.value = each[i] * light;
        group.visible = each[i] > 0;
      });
    },
    sized(half: number) {
      uHalfH.value = half;
    },
  };
}
